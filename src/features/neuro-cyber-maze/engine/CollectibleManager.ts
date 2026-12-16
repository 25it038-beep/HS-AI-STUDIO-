import * as THREE from "three";
import {
  CELL_SIZE,
  CollectibleItem,
  EnergyStation,
  HiddenPassage,
  LaserTrap,
  MazeData,
  MazeDoor,
  SecurityCheckpoint,
  WALL_HEIGHT,
} from "../utils/gameConfig";
import { gridToWorld } from "./MazeGenerator";
import { AudioManager } from "./AudioManager";

interface DoorVisual {
  data: MazeDoor;
  leftPanel: THREE.Mesh;
  rightPanel: THREE.Mesh;
  statusMat: THREE.MeshBasicMaterial;
  baseX: number;
  baseZ: number;
}

interface HiddenVisual {
  data: HiddenPassage;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
}

interface CollectibleVisual {
  data: CollectibleItem;
  group: THREE.Group;
}

interface StationVisual {
  data: EnergyStation;
  ring: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
}

interface CheckpointVisual {
  data: SecurityCheckpoint;
  screenMat: THREE.MeshBasicMaterial;
  beacon: THREE.Mesh;
}

interface LaserVisual {
  data: LaserTrap;
  beamGroup: THREE.Group;
  beamMat: THREE.MeshBasicMaterial;
}

export class CollectibleManager {
  private maze: MazeData;
  private parentGroup: THREE.Group;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];

  private doorVisuals: DoorVisual[] = [];
  private hiddenVisuals: HiddenVisual[] = [];
  private collectibleVisuals: CollectibleVisual[] = [];
  private stationVisuals: StationVisual[] = [];
  private checkpointVisuals: CheckpointVisual[] = [];
  private laserVisuals: LaserVisual[] = [];

  private exitGroup!: THREE.Group;
  private exitOuterRing!: THREE.Mesh;
  private exitInnerRing!: THREE.Mesh;
  private exitWorldPos: THREE.Vector3;

  private laserHitCooldown = 0;

  constructor(scene: THREE.Scene, maze: MazeData) {
    this.maze = maze;
    const exitWorld = gridToWorld(maze.exit.x, maze.exit.z);
    this.exitWorldPos = new THREE.Vector3(exitWorld.x, 0, exitWorld.z);

    this.parentGroup = new THREE.Group();
    scene.add(this.parentGroup);
    this.buildAll();
  }

  private buildAll(): void {
    this.exitGroup = new THREE.Group();
    this.parentGroup.add(this.exitGroup);

    this.buildDoors(this.maze.doors);
    this.buildHiddenPassages(this.maze.hiddenPassages);
    this.buildCollectibles(this.maze.collectibles);
    this.buildStations(this.maze.stations);
    this.buildCheckpoints(this.maze.checkpoints);
    this.buildLasers(this.maze.lasers);
    this.buildExitPortal();
  }

  /**
   * Rebuilds all meshes, textures, and materials onto a restored/recreated WebGL scene
   * while preserving every door, hidden passage, collectible, station, and checkpoint state.
   */
  public rebuildMeshes(scene: THREE.Scene): void {
    this.dispose();
    this.parentGroup = new THREE.Group();
    scene.add(this.parentGroup);
    this.buildAll();
  }

  private createHologramTexture(label: string, color: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "rgba(6, 14, 28, 0.9)";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 120);

    ctx.fillStyle = color;
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("HS AI SOLUTIONS", 128, 42);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "14px monospace";
    ctx.fillText(label, 128, 72);
    ctx.fillStyle = "rgba(56, 189, 248, 0.65)";
    ctx.font = "11px monospace";
    ctx.fillText("NEURO-GRID VERIFIED", 128, 100);

    const tex = new THREE.CanvasTexture(canvas);
    this.textures.push(tex);
    return tex;
  }

  private buildDoors(doors: MazeDoor[]): void {
    const panelGeo = new THREE.BoxGeometry(CELL_SIZE * 0.48, WALL_HEIGHT * 0.92, 0.34);
    const frameGeo = new THREE.BoxGeometry(CELL_SIZE * 0.98, 0.24, 0.48);
    const stripGeo = new THREE.BoxGeometry(CELL_SIZE * 0.84, 0.1, 0.42);
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.82,
      roughness: 0.3,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.88,
      roughness: 0.24,
    });

    this.geometries.push(panelGeo, frameGeo, stripGeo);
    this.materials.push(doorMat, frameMat);

    for (const d of doors) {
      const w = gridToWorld(d.gx, d.gz);
      const group = new THREE.Group();
      group.position.set(w.x, 0, w.z);
      if (d.orientation === "z") {
        group.rotation.y = Math.PI * 0.5;
      }

      const openOffset = d.openProgress * (CELL_SIZE * 0.44);
      const leftPanel = new THREE.Mesh(panelGeo, doorMat);
      leftPanel.position.set(-CELL_SIZE * 0.24 - openOffset, WALL_HEIGHT * 0.46, 0);

      const rightPanel = new THREE.Mesh(panelGeo, doorMat);
      rightPanel.position.set(CELL_SIZE * 0.24 + openOffset, WALL_HEIGHT * 0.46, 0);

      const topFrame = new THREE.Mesh(frameGeo, frameMat);
      topFrame.position.set(0, WALL_HEIGHT - 0.12, 0);

      const statusMat = new THREE.MeshBasicMaterial({
        color: d.unlocked ? 0x10b981 : 0xf43f5e,
      });
      this.materials.push(statusMat);
      const statusStrip = new THREE.Mesh(stripGeo, statusMat);
      statusStrip.position.set(0, WALL_HEIGHT * 0.72, 0);

      group.add(leftPanel, rightPanel, topFrame, statusStrip);
      this.parentGroup.add(group);

      this.doorVisuals.push({
        data: d,
        leftPanel,
        rightPanel,
        statusMat,
        baseX: w.x,
        baseZ: w.z,
      });
    }
  }

  private buildHiddenPassages(passages: HiddenPassage[]): void {
    const geo = new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE);
    this.geometries.push(geo);

    for (const hp of passages) {
      const w = gridToWorld(hp.gx, hp.gz);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x13192c,
        metalness: 0.7,
        roughness: 0.3,
        emissive: new THREE.Color(0x6d28d9),
        emissiveIntensity: 0.32,
        transparent: hp.discovered,
        opacity: hp.discovered ? 1 - hp.openProgress : 1,
      });
      this.materials.push(mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        w.x,
        WALL_HEIGHT * 0.5 - hp.openProgress * (WALL_HEIGHT + 0.2),
        w.z
      );
      mesh.visible = !(hp.discovered && hp.openProgress >= 1);
      this.parentGroup.add(mesh);

      this.hiddenVisuals.push({
        data: hp,
        mesh,
        mat,
      });
    }
  }

  private buildCollectibles(items: CollectibleItem[]): void {
    const coreGeo = new THREE.OctahedronGeometry(0.36, 0);
    const ringGeo = new THREE.TorusGeometry(0.52, 0.035, 8, 22);
    const keyGeo = new THREE.BoxGeometry(0.55, 0.34, 0.08);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.4,
      metalness: 0.4,
      roughness: 0.18,
    });
    const coreRingMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      metalness: 0.8,
      roughness: 0.22,
    });

    this.geometries.push(coreGeo, ringGeo, keyGeo);
    this.materials.push(coreMat, coreRingMat, keyMat);

    for (const item of items) {
      const w = gridToWorld(item.gx, item.gz);
      const group = new THREE.Group();
      group.position.set(w.x, 1.15, w.z);
      group.visible = !item.collected;

      if (item.type === "core") {
        const core = new THREE.Mesh(coreGeo, coreMat);
        const ring = new THREE.Mesh(ringGeo, coreRingMat);
        ring.rotation.x = Math.PI * 0.35;
        group.add(core, ring);
      } else {
        const card = new THREE.Mesh(keyGeo, keyMat);
        const ring = new THREE.Mesh(ringGeo, keyMat);
        ring.scale.setScalar(0.85);
        group.add(card, ring);
      }

      this.parentGroup.add(group);
      this.collectibleVisuals.push({ data: item, group });
    }
  }

  private buildStations(stations: EnergyStation[]): void {
    const baseGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.26, 16);
    const pillarGeo = new THREE.CylinderGeometry(0.28, 0.28, 2.2, 12);
    const ringGeo = new THREE.TorusGeometry(0.56, 0.05, 8, 22);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.82,
      roughness: 0.28,
    });

    this.geometries.push(baseGeo, pillarGeo, ringGeo);
    this.materials.push(baseMat);

    for (const st of stations) {
      const w = gridToWorld(st.gx, st.gz);
      const group = new THREE.Group();
      group.position.set(w.x, 0, w.z);

      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.13;

      const coreMat = new THREE.MeshBasicMaterial({
        color: st.cooldown > 0 ? 0x64748b : 0x10b981,
        transparent: true,
        opacity: 0.75,
      });
      this.materials.push(coreMat);

      const pillar = new THREE.Mesh(pillarGeo, coreMat);
      pillar.position.y = 1.25;

      const ring = new THREE.Mesh(ringGeo, coreMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 1.1;

      group.add(base, pillar, ring);
      this.parentGroup.add(group);

      this.stationVisuals.push({ data: st, ring, coreMat });
    }
  }

  private buildCheckpoints(checkpoints: SecurityCheckpoint[]): void {
    const pedestalGeo = new THREE.BoxGeometry(0.7, 1.1, 0.45);
    const screenGeo = new THREE.PlaneGeometry(1.35, 0.72);
    const beaconGeo = new THREE.OctahedronGeometry(0.18, 0);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x161b2e,
      metalness: 0.8,
      roughness: 0.3,
    });

    const holoTex = this.createHologramTexture("CHECKPOINT NODE", "#38bdf8");
    this.geometries.push(pedestalGeo, screenGeo, beaconGeo);
    this.materials.push(pedMat);

    for (const cp of checkpoints) {
      const w = gridToWorld(cp.gx, cp.gz);
      const group = new THREE.Group();
      group.position.set(w.x, 0, w.z);

      const ped = new THREE.Mesh(pedestalGeo, pedMat);
      ped.position.y = 0.55;

      const screenMat = new THREE.MeshBasicMaterial({
        map: holoTex,
        color: cp.activated ? 0x10b981 : 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      });
      this.materials.push(screenMat);

      const screen = new THREE.Mesh(screenGeo, screenMat);
      screen.position.y = 1.62;

      const beacon = new THREE.Mesh(beaconGeo, screenMat);
      beacon.position.y = 2.25;

      group.add(ped, screen, beacon);
      this.parentGroup.add(group);

      this.checkpointVisuals.push({
        data: cp,
        screenMat,
        beacon,
      });
    }
  }

  private buildLasers(lasers: LaserTrap[]): void {
    const emitterGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.3, 8);
    const beamGeo = new THREE.CylinderGeometry(0.055, 0.055, CELL_SIZE * 0.94, 8);
    const emitterMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      metalness: 0.85,
      roughness: 0.25,
    });

    this.geometries.push(emitterGeo, beamGeo);
    this.materials.push(emitterMat);

    for (const l of lasers) {
      const w = gridToWorld(l.gx, l.gz);
      const group = new THREE.Group();
      group.position.set(w.x, 0, w.z);
      if (l.orientation === "z") {
        group.rotation.y = Math.PI * 0.5;
      }

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.92,
      });
      this.materials.push(beamMat);

      const beamGroup = new THREE.Group();
      const beamHeights = l.lowBeam ? [0.58] : [0.72, 1.38, 2.04];

      for (const h of beamHeights) {
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.rotation.z = Math.PI * 0.5;
        beam.position.y = h;

        const leftEm = new THREE.Mesh(emitterGeo, emitterMat);
        leftEm.rotation.z = Math.PI * 0.5;
        leftEm.position.set(-CELL_SIZE * 0.46, h, 0);

        const rightEm = new THREE.Mesh(emitterGeo, emitterMat);
        rightEm.rotation.z = Math.PI * 0.5;
        rightEm.position.set(CELL_SIZE * 0.46, h, 0);

        beamGroup.add(beam);
        group.add(leftEm, rightEm);
      }

      group.add(beamGroup);
      this.parentGroup.add(group);

      this.laserVisuals.push({
        data: l,
        beamGroup,
        beamMat,
      });
    }
  }

  private buildExitPortal(): void {
    const padGeo = new THREE.CylinderGeometry(1.35, 1.5, 0.16, 24);
    const outerGeo = new THREE.TorusGeometry(1.18, 0.08, 10, 32);
    const innerGeo = new THREE.TorusGeometry(0.84, 0.06, 8, 28);
    const pillarGeo = new THREE.CylinderGeometry(0.75, 0.75, 3.2, 20, 1, true);

    const padMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.25,
    });
    const outerMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.geometries.push(padGeo, outerGeo, innerGeo, pillarGeo);
    this.materials.push(padMat, outerMat, innerMat, pillarMat);

    this.exitGroup.position.copy(this.exitWorldPos);

    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.08;

    this.exitOuterRing = new THREE.Mesh(outerGeo, outerMat);
    this.exitOuterRing.position.y = 1.65;

    this.exitInnerRing = new THREE.Mesh(innerGeo, innerMat);
    this.exitInnerRing.position.y = 1.65;

    const beam = new THREE.Mesh(pillarGeo, pillarMat);
    beam.position.y = 1.6;

    // Single lightweight exit portal beacon light
    const light = new THREE.PointLight(0x22d3ee, 2.8, 12);
    light.position.y = 1.8;

    this.exitGroup.add(pad, this.exitOuterRing, this.exitInnerRing, beam, light);
  }

  public getNearestInteractPrompt(
    playerPos: THREE.Vector3,
    keysHeld: number
  ): string | null {
    for (const d of this.doorVisuals) {
      if (d.data.unlocked) continue;
      const dist = Math.hypot(playerPos.x - d.baseX, playerPos.z - d.baseZ);
      if (dist < 2.8) {
        return keysHeld > 0
          ? "[E] Unlock Secured Door (Uses 1 Access Key)"
          : "Secured Door Locked — Find an Access Key";
      }
    }

    for (const hp of this.hiddenVisuals) {
      if (hp.data.discovered) continue;
      const w = gridToWorld(hp.data.gx, hp.data.gz);
      const dist = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
      if (dist < 2.95) {
        return "[E] Breach Phase-Wall (Hidden Passage)";
      }
    }

    for (const st of this.stationVisuals) {
      const w = gridToWorld(st.data.gx, st.data.gz);
      const dist = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
      if (dist < 2.5) {
        return st.data.cooldown <= 0
          ? "[E] Activate Energy Station (+Health & +Energy)"
          : `Energy Station Recharging (${Math.ceil(st.data.cooldown)}s)`;
      }
    }

    for (const cp of this.checkpointVisuals) {
      if (cp.data.activated) continue;
      const w = gridToWorld(cp.data.gx, cp.data.gz);
      const dist = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
      if (dist < 2.5) {
        return "[E] Sync Security Checkpoint (+150 Score)";
      }
    }

    return null;
  }

  public tryInteract(
    playerPos: THREE.Vector3,
    keysHeld: number,
    audio: AudioManager
  ): {
    consumedKey: boolean;
    unlockedDoor: boolean;
    discoveredHidden: boolean;
    rechargedStation: boolean;
    activatedCheckpoint: boolean;
    scoreDelta: number;
    healthDelta: number;
    energyDelta: number;
    banner: string | null;
  } {
    for (const d of this.doorVisuals) {
      if (d.data.unlocked) continue;
      const dist = Math.hypot(playerPos.x - d.baseX, playerPos.z - d.baseZ);
      if (dist < 2.9) {
        if (keysHeld > 0) {
          d.data.unlocked = true;
          d.statusMat.color.setHex(0x10b981);
          audio.playDoorUnlock();
          return {
            consumedKey: true,
            unlockedDoor: true,
            discoveredHidden: false,
            rechargedStation: false,
            activatedCheckpoint: false,
            scoreDelta: 200,
            healthDelta: 0,
            energyDelta: 0,
            banner: "SECURED DOOR UNLOCKED (+200 PTS)",
          };
        } else {
          audio.playDoorLocked();
          return {
            consumedKey: false,
            unlockedDoor: false,
            discoveredHidden: false,
            rechargedStation: false,
            activatedCheckpoint: false,
            scoreDelta: 0,
            healthDelta: 0,
            energyDelta: 0,
            banner: "ACCESS DENIED — COLLECT AN ACCESS KEY FIRST",
          };
        }
      }
    }

    for (const hp of this.hiddenVisuals) {
      if (hp.data.discovered) continue;
      const w = gridToWorld(hp.data.gx, hp.data.gz);
      const dist = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
      if (dist < 3.0) {
        hp.data.discovered = true;
        hp.mat.transparent = true;
        audio.playHiddenPassage();
        return {
          consumedKey: false,
          unlockedDoor: false,
          discoveredHidden: true,
          rechargedStation: false,
          activatedCheckpoint: false,
          scoreDelta: 250,
          healthDelta: 0,
          energyDelta: 0,
          banner: "HIDDEN PASSAGE DISCOVERED (+250 PTS)",
        };
      }
    }

    for (const st of this.stationVisuals) {
      const w = gridToWorld(st.data.gx, st.data.gz);
      const dist = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
      if (dist < 2.6 && st.data.cooldown <= 0) {
        st.data.cooldown = 25;
        audio.playEnergyRecharge();
        return {
          consumedKey: false,
          unlockedDoor: false,
          discoveredHidden: false,
          rechargedStation: true,
          activatedCheckpoint: false,
          scoreDelta: 75,
          healthDelta: 45,
          energyDelta: 100,
          banner: "ENERGY STATION SYNCED (+45 HP, FULL ENERGY)",
        };
      }
    }

    for (const cp of this.checkpointVisuals) {
      if (cp.data.activated) continue;
      const w = gridToWorld(cp.data.gx, cp.data.gz);
      const dist = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
      if (dist < 2.6) {
        cp.data.activated = true;
        cp.screenMat.color.setHex(0x10b981);
        audio.playCheckpoint();
        return {
          consumedKey: false,
          unlockedDoor: false,
          discoveredHidden: false,
          rechargedStation: false,
          activatedCheckpoint: true,
          scoreDelta: 150,
          healthDelta: 10,
          energyDelta: 30,
          banner: "SECURITY CHECKPOINT LOGGED (+150 PTS)",
        };
      }
    }

    return {
      consumedKey: false,
      unlockedDoor: false,
      discoveredHidden: false,
      rechargedStation: false,
      activatedCheckpoint: false,
      scoreDelta: 0,
      healthDelta: 0,
      energyDelta: 0,
      banner: null,
    };
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    audio: AudioManager
  ): {
    collectedCore: boolean;
    collectedKey: boolean;
    laserHit: boolean;
    reachedExit: boolean;
  } {
    if (this.laserHitCooldown > 0) {
      this.laserHitCooldown = Math.max(0, this.laserHitCooldown - dt);
    }

    let collectedCore = false;
    let collectedKey = false;
    let laserHit = false;

    for (const item of this.collectibleVisuals) {
      if (item.data.collected) continue;
      item.group.rotation.y += dt * 1.9;
      item.group.position.y = 1.15 + Math.sin(elapsed * 2.8 + item.data.gx) * 0.14;

      const dist = Math.hypot(
        playerPos.x - item.group.position.x,
        playerPos.z - item.group.position.z
      );
      if (dist < 1.35) {
        item.data.collected = true;
        item.group.visible = false;
        if (item.data.type === "core") {
          collectedCore = true;
          audio.playCorePickup();
        } else {
          collectedKey = true;
          audio.playKeyPickup();
        }
      }
    }

    for (const d of this.doorVisuals) {
      if (d.data.unlocked && d.data.openProgress < 1) {
        d.data.openProgress = Math.min(1, d.data.openProgress + dt * 1.8);
        const offset = d.data.openProgress * (CELL_SIZE * 0.44);
        d.leftPanel.position.x = -CELL_SIZE * 0.24 - offset;
        d.rightPanel.position.x = CELL_SIZE * 0.24 + offset;
      }
    }

    for (const hp of this.hiddenVisuals) {
      if (!hp.data.discovered) {
        hp.mat.emissiveIntensity = 0.25 + Math.sin(elapsed * 3.5) * 0.14;
      } else if (hp.data.openProgress < 1) {
        hp.data.openProgress = Math.min(1, hp.data.openProgress + dt * 1.9);
        hp.mesh.position.y = WALL_HEIGHT * 0.5 - hp.data.openProgress * (WALL_HEIGHT + 0.2);
        hp.mat.opacity = 1 - hp.data.openProgress;
        if (hp.data.openProgress >= 1) {
          hp.mesh.visible = false;
        }
      }
    }

    for (const st of this.stationVisuals) {
      if (st.data.cooldown > 0) {
        st.data.cooldown = Math.max(0, st.data.cooldown - dt);
        st.coreMat.color.setHex(0x64748b);
      } else {
        st.coreMat.color.setHex(0x10b981);
      }
      st.ring.position.y = 0.7 + ((elapsed * 0.9) % 1.4);
    }

    for (const cp of this.checkpointVisuals) {
      cp.beacon.rotation.y += dt * 1.6;
      cp.beacon.position.y = 2.22 + Math.sin(elapsed * 2.4) * 0.08;
    }

    for (const l of this.laserVisuals) {
      const phase = ((elapsed + l.data.cycleOffset) % l.data.period) / l.data.period;
      const active = phase < l.data.activeRatio;
      l.data.currentlyActive = active;
      l.beamGroup.visible = active;

      if (active && this.laserHitCooldown <= 0) {
        const w = gridToWorld(l.data.gx, l.data.gz);
        const dist = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
        const clearedLowBeam = l.data.lowBeam && playerPos.y > 0.72;
        if (dist < 0.72 && !clearedLowBeam) {
          this.laserHitCooldown = 1.1;
          laserHit = true;
          audio.playLaserHit();
        }
      }
    }

    this.exitOuterRing.rotation.z += dt * 1.1;
    this.exitOuterRing.rotation.y += dt * 0.5;
    this.exitInnerRing.rotation.z -= dt * 1.8;
    this.exitInnerRing.rotation.x += dt * 0.7;

    const distExit = Math.hypot(
      playerPos.x - this.exitWorldPos.x,
      playerPos.z - this.exitWorldPos.z
    );
    const reachedExit = distExit < 1.35;

    return { collectedCore, collectedKey, laserHit, reachedExit };
  }

  public dispose(): void {
    this.parentGroup.parent?.remove(this.parentGroup);
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.geometries = [];
    this.materials = [];
    this.textures = [];
    this.doorVisuals = [];
    this.hiddenVisuals = [];
    this.collectibleVisuals = [];
    this.stationVisuals = [];
    this.checkpointVisuals = [];
    this.laserVisuals = [];
  }
}
