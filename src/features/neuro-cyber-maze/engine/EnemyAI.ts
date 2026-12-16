import * as THREE from "three";
import {
  CELL_SIZE,
  DroneSpawn,
  HiddenPassage,
  LevelConfig,
  MazeData,
  MazeDoor,
} from "../utils/gameConfig";
import { CollisionSystem } from "./CollisionSystem";
import { gridToWorld, worldToGrid } from "./MazeGenerator";
import { AudioManager } from "./AudioManager";

export type DroneState = "patrol" | "chase" | "return";

export interface DroneRuntime {
  id: string;
  mesh: THREE.Group;
  eyeMat: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  light: THREE.PointLight;
  position: THREE.Vector3;
  waypoints: THREE.Vector3[];
  currentWaypoint: number;
  state: DroneState;
  lastKnownPlayerPos: THREE.Vector3 | null;
  lostSightTimer: number;
  hoverSeed: number;
}

export class EnemyAI {
  private drones: DroneRuntime[] = [];
  private sharedGeo: THREE.BufferGeometry[] = [];
  private sharedMat: THREE.Material[] = [];
  private maze: MazeData;
  private config: LevelConfig;
  private parentGroup: THREE.Group;
  private contactCooldown = 0;

  constructor(
    scene: THREE.Scene,
    maze: MazeData,
    config: LevelConfig
  ) {
    this.maze = maze;
    this.config = config;
    this.parentGroup = new THREE.Group();
    scene.add(this.parentGroup);
    this.spawnDrones(maze.drones);
  }

  private spawnDrones(spawns: DroneSpawn[]): void {
    const bodyGeo = new THREE.OctahedronGeometry(0.46, 1);
    const ringGeo = new THREE.TorusGeometry(0.7, 0.045, 8, 28);
    const wingGeo = new THREE.BoxGeometry(1.15, 0.08, 0.24);
    const eyeGeo = new THREE.SphereGeometry(0.16, 12, 12);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x161a28,
      metalness: 0.85,
      roughness: 0.25,
      emissive: 0x0d111d,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x22293e,
      metalness: 0.9,
      roughness: 0.2,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
    });

    this.sharedGeo.push(bodyGeo, ringGeo, wingGeo, eyeGeo);
    this.sharedMat.push(bodyMat, wingMat, ringMat);

    spawns.forEach((spawn, idx) => {
      const worldWaypoints = spawn.waypoints.map((wp) => {
        const w = gridToWorld(wp.x, wp.z);
        return new THREE.Vector3(w.x, 1.55, w.z);
      });

      const group = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      const wing = new THREE.Mesh(wingGeo, wingMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.5;

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      this.sharedMat.push(eyeMat);
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(0, 0, 0.4);

      const light = new THREE.PointLight(0xf43f5e, 1.8, 7.5, 1.8);
      light.position.set(0, 0.2, 0.2);

      group.add(body, wing, ring, eye, light);
      const startPos = worldWaypoints[0].clone();
      group.position.copy(startPos);
      this.parentGroup.add(group);

      this.drones.push({
        id: spawn.id,
        mesh: group,
        eyeMat,
        ringMesh: ring,
        light,
        position: startPos,
        waypoints: worldWaypoints,
        currentWaypoint: worldWaypoints.length > 1 ? 1 : 0,
        state: "patrol",
        lastKnownPlayerPos: null,
        lostSightTimer: 0,
        hoverSeed: idx * 1.7,
      });
    });
  }

  /**
   * Computes next grid cell along shortest path to target so drones navigate maze walls cleanly.
   */
  private getNextStepWorldTarget(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    doors: MazeDoor[],
    hiddenPassages: HiddenPassage[],
    collision: CollisionSystem
  ): THREE.Vector3 {
    const start = worldToGrid(fromPos.x, fromPos.z);
    const goal = worldToGrid(toPos.x, toPos.z);
    if (start.x === goal.x && start.z === goal.z) {
      return toPos;
    }

    const dirs = [
      { x: 0, z: -1 },
      { x: 1, z: 0 },
      { x: 0, z: 1 },
      { x: -1, z: 0 },
    ];
    const key = (x: number, z: number) => `${x},${z}`;
    const parent = new Map<string, { x: number; z: number } | null>();
    const queue = [start];
    parent.set(key(start.x, start.z), null);

    let head = 0;
    let found = false;
    while (head < queue.length && head < 220) {
      const cur = queue[head++];
      if (cur.x === goal.x && cur.z === goal.z) {
        found = true;
        break;
      }
      for (const d of dirs) {
        const nx = cur.x + d.x;
        const nz = cur.z + d.z;
        const k = key(nx, nz);
        if (parent.has(k)) continue;
        if (collision.isCellBlocked(nx, nz, doors, hiddenPassages)) continue;
        parent.set(k, cur);
        queue.push({ x: nx, z: nz });
      }
    }

    if (!found) return toPos;

    let step = goal;
    let prev = parent.get(key(step.x, step.z));
    while (prev && !(prev.x === start.x && prev.z === start.z)) {
      step = prev;
      prev = parent.get(key(step.x, step.z));
    }

    const w = gridToWorld(step.x, step.z);
    return new THREE.Vector3(w.x, 1.55, w.z);
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    collision: CollisionSystem,
    doors: MazeDoor[],
    hiddenPassages: HiddenPassage[],
    audio: AudioManager
  ): {
    anyChasing: boolean;
    hitPlayer: boolean;
    hitSourcePos: THREE.Vector3 | null;
    dronePositions: { x: number; z: number; chasing: boolean }[];
  } {
    if (this.contactCooldown > 0) {
      this.contactCooldown = Math.max(0, this.contactCooldown - dt);
    }

    let anyChasing = false;
    let hitPlayer = false;
    let hitSourcePos: THREE.Vector3 | null = null;
    const dronePositions: { x: number; z: number; chasing: boolean }[] = [];

    for (const drone of this.drones) {
      const distToPlayer = Math.hypot(
        playerPos.x - drone.position.x,
        playerPos.z - drone.position.z
      );

      const canSeePlayer =
        distToPlayer <= this.config.droneDetectionRange &&
        collision.hasLineOfSight(
          drone.position.x,
          drone.position.z,
          playerPos.x,
          playerPos.z,
          doors,
          hiddenPassages
        );

      if (canSeePlayer) {
        if (drone.state !== "chase") {
          audio.playDroneAlert();
        }
        drone.state = "chase";
        drone.lastKnownPlayerPos = playerPos.clone();
        drone.lostSightTimer = 0;
      } else if (drone.state === "chase") {
        drone.lostSightTimer += dt;
        if (drone.lostSightTimer > 4.2 || distToPlayer > this.config.droneDetectionRange * 1.45) {
          drone.state = "return";
          drone.lastKnownPlayerPos = null;
        }
      }

      // Movement target & speed
      let targetPoint: THREE.Vector3;
      let moveSpeed = this.config.droneSpeed;

      if (drone.state === "chase") {
        anyChasing = true;
        moveSpeed = this.config.droneSpeed * 1.25;
        const goal = canSeePlayer
          ? playerPos
          : drone.lastKnownPlayerPos ?? drone.waypoints[0];
        targetPoint = canSeePlayer
          ? goal
          : this.getNextStepWorldTarget(
              drone.position,
              goal,
              doors,
              hiddenPassages,
              collision
            );
        drone.eyeMat.color.setHex(0xff2a55);
        drone.light.color.setHex(0xff2a55);
        drone.light.intensity = 2.8;
      } else if (drone.state === "return") {
        const home = drone.waypoints[drone.currentWaypoint];
        const distHome = Math.hypot(home.x - drone.position.x, home.z - drone.position.z);
        if (distHome < 0.45) {
          drone.state = "patrol";
        }
        targetPoint = this.getNextStepWorldTarget(
          drone.position,
          home,
          doors,
          hiddenPassages,
          collision
        );
        drone.eyeMat.color.setHex(0xf59e0b);
        drone.light.color.setHex(0xf59e0b);
        drone.light.intensity = 1.9;
      } else {
        targetPoint = drone.waypoints[drone.currentWaypoint];
        const distWp = Math.hypot(
          targetPoint.x - drone.position.x,
          targetPoint.z - drone.position.z
        );
        if (distWp < 0.35 && drone.waypoints.length > 1) {
          drone.currentWaypoint = (drone.currentWaypoint + 1) % drone.waypoints.length;
          targetPoint = drone.waypoints[drone.currentWaypoint];
        }
        drone.eyeMat.color.setHex(0x22d3ee);
        drone.light.color.setHex(0x22d3ee);
        drone.light.intensity = 1.5;
      }

      const dx = targetPoint.x - drone.position.x;
      const dz = targetPoint.z - drone.position.z;
      const dLen = Math.hypot(dx, dz);

      if (dLen > 0.05) {
        const nx = dx / dLen;
        const nz = dz / dLen;
        const nextX = drone.position.x + nx * moveSpeed * dt;
        const nextZ = drone.position.z + nz * moveSpeed * dt;
        const resolved = collision.resolveHorizontalMovement(
          drone.position.x,
          drone.position.z,
          nextX,
          nextZ,
          0.48,
          doors,
          hiddenPassages
        );
        drone.position.x = resolved.x;
        drone.position.z = resolved.z;

        const targetYaw = Math.atan2(nx, nz);
        drone.mesh.rotation.y = targetYaw;
      }

      // Hover & gyro ring animation
      const bobY = 1.55 + Math.sin(elapsed * 3.1 + drone.hoverSeed) * 0.18;
      drone.mesh.position.set(drone.position.x, bobY, drone.position.z);
      drone.ringMesh.rotation.z += dt * (drone.state === "chase" ? 5.5 : 2.2);

      // Contact damage check
      const contactDist = Math.hypot(
        playerPos.x - drone.position.x,
        playerPos.z - drone.position.z
      );
      if (contactDist < 1.05 && this.contactCooldown <= 0) {
        this.contactCooldown = 1.15;
        hitPlayer = true;
        hitSourcePos = drone.position.clone();
      }

      dronePositions.push({
        x: drone.position.x / CELL_SIZE,
        z: drone.position.z / CELL_SIZE,
        chasing: drone.state === "chase",
      });
    }

    return { anyChasing, hitPlayer, hitSourcePos, dronePositions };
  }

  public dispose(): void {
    this.parentGroup.parent?.remove(this.parentGroup);
    for (const g of this.sharedGeo) g.dispose();
    for (const m of this.sharedMat) m.dispose();
    this.drones = [];
  }
}
