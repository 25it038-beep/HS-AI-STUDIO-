import * as THREE from "three";
import gsap from "gsap";
import type { WarriorRig } from "./characters";
import { createShockwaveMaterial } from "./materials";
import type { BattleAudioEngine } from "./audioEngine";

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class CombatSystem {
  private scene: THREE.Scene;
  private audio: BattleAudioEngine;
  private sparkGeo: THREE.OctahedronGeometry;
  private sparkMatGold: THREE.MeshBasicMaterial;
  private sparkMatArcane: THREE.MeshBasicMaterial;
  private sparkMatCrimson: THREE.MeshBasicMaterial;
  private shockwaveGeo: THREE.PlaneGeometry;
  private activeSparks: SparkParticle[] = [];
  private activeShockwaves: Array<{ mesh: THREE.Mesh; mat: THREE.ShaderMaterial; progress: number }> = [];
  private activeProjectiles: Array<{ mesh: THREE.Mesh; start: THREE.Vector3; end: THREE.Vector3; t: number }> = [];
  public shakeIntensity = 0;

  constructor(scene: THREE.Scene, audio: BattleAudioEngine) {
    this.scene = scene;
    this.audio = audio;
    this.sparkGeo = new THREE.OctahedronGeometry(0.052, 0);
    this.sparkMatGold = new THREE.MeshBasicMaterial({ color: 0xffd570 });
    this.sparkMatArcane = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    this.sparkMatCrimson = new THREE.MeshBasicMaterial({ color: 0xff6b4a });
    this.shockwaveGeo = new THREE.PlaneGeometry(2.3, 2.3);
  }

  public spawnSparks(pos: THREE.Vector3, colorType: "gold" | "arcane" | "crimson", count = 22) {
    const mat =
      colorType === "arcane"
        ? this.sparkMatArcane
        : colorType === "crimson"
        ? this.sparkMatCrimson
        : this.sparkMatGold;

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      const scale = 0.55 + Math.random() * 0.9;
      m.scale.setScalar(scale);
      this.scene.add(m);

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 4.2;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        1.8 + Math.random() * 4.2,
        Math.sin(angle) * speed
      );

      this.activeSparks.push({
        mesh: m,
        vel,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.35,
      });
    }
  }

  public spawnShockwave(pos: THREE.Vector3, colorHex: string, scale = 1.0) {
    const mat = createShockwaveMaterial(colorHex);
    const mesh = new THREE.Mesh(this.shockwaveGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.05, pos.z);
    mesh.scale.setScalar(scale);
    this.scene.add(mesh);
    this.activeShockwaves.push({ mesh, mat, progress: 0 });
  }

  public spawnArcaneBolt(start: THREE.Vector3, end: THREE.Vector3, colorHex: string) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mat);
    mesh.position.copy(start);
    this.scene.add(mesh);
    this.activeProjectiles.push({ mesh, start: start.clone(), end: end.clone(), t: 0 });
  }

  public triggerShake(amount: number) {
    this.shakeIntensity = Math.max(this.shakeIntensity, amount);
  }

  public update(delta: number) {
    // Sparks physics
    for (let i = this.activeSparks.length - 1; i >= 0; i--) {
      const s = this.activeSparks[i];
      s.life += delta;
      if (s.life >= s.maxLife) {
        this.scene.remove(s.mesh);
        this.activeSparks.splice(i, 1);
        continue;
      }
      s.vel.y -= 9.8 * delta;
      s.mesh.position.addScaledVector(s.vel, delta);
      s.mesh.rotation.x += delta * 9;
      s.mesh.rotation.y += delta * 7;
      const ratio = 1 - s.life / s.maxLife;
      s.mesh.scale.setScalar(ratio * 0.9);
    }

    // Shockwaves
    for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
      const sw = this.activeShockwaves[i];
      sw.progress += delta * 1.9;
      if (sw.progress >= 1) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.activeShockwaves.splice(i, 1);
        continue;
      }
      sw.mat.uniforms.uProgress.value = sw.progress;
    }

    // Projectiles (Bishop arcane blast)
    for (let i = this.activeProjectiles.length - 1; i >= 0; i--) {
      const p = this.activeProjectiles[i];
      p.t += delta * 4.2;
      if (p.t >= 1) {
        this.scene.remove(p.mesh);
        (p.mesh.geometry as THREE.BufferGeometry).dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.activeProjectiles.splice(i, 1);
        continue;
      }
      p.mesh.position.lerpVectors(p.start, p.end, p.t);
      p.mesh.position.y += Math.sin(p.t * Math.PI) * 0.35;
    }

    // Decay camera shake smoothly
    if (this.shakeIntensity > 0.001) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - delta * 1.8);
    } else {
      this.shakeIntensity = 0;
    }
  }

  /**
   * Animate a non-capture move with piece-appropriate locomotion (walk / hop / gallop).
   */
  public animateMove(
    rig: WarriorRig,
    targetX: number,
    targetZ: number,
    onDone: () => void
  ) {
    const startX = rig.root.position.x;
    const startZ = rig.root.position.z;
    const dx = targetX - startX;
    const dz = targetZ - startZ;
    const dist = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const panX = THREE.MathUtils.clamp((targetX / 4) * 0.65, -0.7, 0.7);
    const duration = rig.type === "n" ? 0.56 : Math.min(0.68, 0.28 + dist * 0.09);

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.to(rig.model.rotation, { y: rig.baseFacingY, duration: 0.22, ease: "power2.out" });
        this.audio.playMoveStep(rig.type, panX);
        onDone();
      },
    });

    // Turn smoothly to travel direction
    tl.to(rig.model.rotation, { y: angle, duration: 0.14, ease: "power2.out" }, 0);

    // Move along XZ
    tl.to(
      rig.root.position,
      {
        x: targetX,
        z: targetZ,
        duration,
        ease: rig.type === "n" ? "power2.inOut" : "power1.inOut",
      },
      0.06
    );

    if (rig.type === "n" && rig.horseBody) {
      // Galloping horse arc jump over obstacles
      tl.to(rig.model.position, { y: 0.95, duration: duration * 0.5, ease: "power2.out" }, 0.06);
      tl.to(rig.model.position, { y: 0, duration: duration * 0.5, ease: "power2.in" }, 0.06 + duration * 0.5);
      tl.to(rig.horseBody.rotation, { x: -0.32, duration: duration * 0.35 }, 0.06);
      tl.to(rig.horseBody.rotation, { x: 0.2, duration: duration * 0.35 }, 0.06 + duration * 0.45);
      tl.to(rig.horseBody.rotation, { x: 0, duration: 0.2 }, 0.06 + duration * 0.85);
      if (rig.horseLegs) {
        rig.horseLegs.forEach((leg, i) => {
          const swing = i < 2 ? -0.75 : 0.75;
          tl.to(leg.rotation, { x: swing, duration: duration * 0.45 }, 0.06);
          tl.to(leg.rotation, { x: 0, duration: duration * 0.45 }, 0.06 + duration * 0.5);
        });
      }
    } else if (rig.leftLeg && rig.rightLeg) {
      // Armored stride swing
      const steps = Math.max(2, Math.round(dist * 1.4));
      const stepDur = duration / steps;
      for (let i = 0; i < steps; i++) {
        const s = i % 2 === 0 ? 1 : -1;
        tl.to(rig.leftLeg.rotation, { x: s * 0.38, duration: stepDur * 0.5 }, 0.06 + i * stepDur);
        tl.to(rig.rightLeg.rotation, { x: -s * 0.38, duration: stepDur * 0.5 }, 0.06 + i * stepDur);
        tl.to(rig.model.position, { y: 0.055, duration: stepDur * 0.4 }, 0.06 + i * stepDur);
        tl.to(rig.model.position, { y: 0, duration: stepDur * 0.4 }, 0.06 + (i + 0.5) * stepDur);
      }
      tl.to(rig.leftLeg.rotation, { x: 0, duration: 0.14 }, 0.06 + duration);
      tl.to(rig.rightLeg.rotation, { x: 0, duration: 0.14 }, 0.06 + duration);
    } else {
      // Floating glide for Bishop & Queen
      tl.to(rig.model.position, { y: 0.16, duration: duration * 0.45, ease: "sine.out" }, 0.06);
      tl.to(rig.model.position, { y: 0, duration: duration * 0.45, ease: "sine.in" }, 0.06 + duration * 0.55);
    }
  }

  /**
   * Perform full cinematic weapon-based combat choreography between attacker and defender.
   * Strictly visual — chess.js has already validated & committed the legal capture.
   */
  public animateCombatCapture(
    attacker: WarriorRig,
    defender: WarriorRig,
    targetX: number,
    targetZ: number,
    onDefeatedCleanup: () => void,
    onDone: () => void
  ) {
    const startX = attacker.root.position.x;
    const startZ = attacker.root.position.z;
    const dx = targetX - startX;
    const dz = targetZ - startZ;
    const dist = Math.hypot(dx, dz);
    const dirX = dist > 0.001 ? dx / dist : 0;
    const dirZ = dist > 0.001 ? dz / dist : 1;
    const attackAngle = Math.atan2(dx, dz);
    const defAngle = Math.atan2(-dx, -dz);
    const panX = THREE.MathUtils.clamp((targetX / 4) * 0.65, -0.7, 0.7);

    // Stop slightly in front of defender to duel face-to-face
    const standDist = attacker.type === "b" ? Math.min(dist, 2.2) : 0.72;
    const duelX = targetX - dirX * standDist;
    const duelZ = targetZ - dirZ * standDist;
    const contactPos = new THREE.Vector3(targetX, 0.92, targetZ);

    const isWhite = attacker.color === "w";
    const shockColor =
      attacker.type === "b"
        ? isWhite
          ? "#38bdf8"
          : "#f97316"
        : isWhite
        ? "#f5c26b"
        : "#ef4444";

    const tl = gsap.timeline({
      onComplete: () => {
        onDefeatedCleanup();
        gsap.to(attacker.model.rotation, { y: attacker.baseFacingY, duration: 0.28, ease: "power2.out" });
        onDone();
      },
    });

    // Face each other
    tl.to(attacker.model.rotation, { y: attackAngle, duration: 0.16 }, 0);
    tl.to(defender.model.rotation, { y: defAngle, duration: 0.18 }, 0);

    // Approach target
    const approachDur = attacker.type === "n" ? 0.52 : attacker.type === "b" ? 0.22 : 0.38;
    tl.to(
      attacker.root.position,
      { x: duelX, z: duelZ, duration: approachDur, ease: attacker.type === "n" ? "power2.in" : "power2.out" },
      0.08
    );

    if (attacker.type === "n" && attacker.horseBody) {
      // Horse rears & charges
      tl.to(attacker.horseBody.rotation, { x: -0.46, duration: 0.2 }, 0);
      tl.to(attacker.model.position, { y: 0.75, duration: 0.22, ease: "power2.out" }, 0.14);
      tl.to(attacker.model.position, { y: 0, duration: 0.26, ease: "power3.in" }, 0.34);
      tl.to(attacker.horseBody.rotation, { x: 0.22, duration: 0.22 }, 0.38);
      if (attacker.horseLegs) {
        attacker.horseLegs.forEach((leg, i) => {
          tl.to(leg.rotation, { x: i < 2 ? -0.9 : 0.7, duration: 0.22 }, 0.14);
          tl.to(leg.rotation, { x: 0, duration: 0.25 }, 0.45);
        });
      }
    }

    const strikeStart = 0.08 + approachDur;

    // Class-specific weapon attack choreography
    if (attacker.type === "b") {
      // Bishop arcane ranged strike
      tl.to(attacker.model.position, { y: 0.24, duration: 0.24, ease: "sine.out" }, strikeStart);
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -1.15, z: -0.1, duration: 0.24 }, strikeStart);
      }
      tl.call(
        () => {
          const tipPos = new THREE.Vector3();
          attacker.weaponTip.getWorldPosition(tipPos);
          this.spawnArcaneBolt(tipPos, contactPos, shockColor);
          this.audio.playCombat("b", panX);
        },
        [],
        strikeStart + 0.12
      );
      tl.call(
        () => {
          this.spawnSparks(contactPos, isWhite ? "arcane" : "crimson", 28);
          this.spawnShockwave(contactPos, shockColor, 1.15);
          this.triggerShake(0.2);
        },
        [],
        strikeStart + 0.34
      );
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -0.18, z: -0.12, duration: 0.26 }, strikeStart + 0.4);
      }
      tl.to(attacker.model.position, { y: 0, duration: 0.28 }, strikeStart + 0.42);
    } else if (attacker.type === "q") {
      // Queen advanced 2-hit sword combo
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -1.45, z: -0.65, duration: 0.18 }, strikeStart);
        tl.to(attacker.rightArm.rotation, { x: 0.25, z: 0.55, duration: 0.14, ease: "power3.in" }, strikeStart + 0.18);
        tl.to(attacker.body.rotation, { y: 0.45, duration: 0.14 }, strikeStart + 0.18);
        tl.call(() => {
          this.spawnSparks(contactPos, "gold", 16);
          this.audio.playCombat("q", panX);
          this.triggerShake(0.14);
        }, [], strikeStart + 0.22);
        tl.to(attacker.rightArm.rotation, { x: -1.65, z: 0.2, duration: 0.16 }, strikeStart + 0.32);
        tl.to(attacker.rightArm.rotation, { x: 0.35, z: -0.45, duration: 0.14, ease: "power3.in" }, strikeStart + 0.48);
        tl.to(attacker.body.rotation, { y: 0, duration: 0.18 }, strikeStart + 0.48);
        tl.call(() => {
          this.spawnSparks(contactPos, isWhite ? "arcane" : "crimson", 26);
          this.spawnShockwave(contactPos, shockColor, 1.2);
          this.triggerShake(0.24);
        }, [], strikeStart + 0.52);
        tl.to(attacker.rightArm.rotation, { x: -0.32, z: -0.2, duration: 0.26 }, strikeStart + 0.64);
      }
    } else if (attacker.type === "r") {
      // Rook heavy warhammer smash
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -1.75, duration: 0.26, ease: "power2.out" }, strikeStart);
        tl.to(attacker.body.rotation, { x: -0.2, duration: 0.22 }, strikeStart);
        tl.to(attacker.rightArm.rotation, { x: 0.55, duration: 0.14, ease: "power4.in" }, strikeStart + 0.26);
        tl.to(attacker.body.rotation, { x: 0.25, duration: 0.14 }, strikeStart + 0.26);
        tl.call(() => {
          this.audio.playCombat("r", panX);
          this.spawnSparks(contactPos, "gold", 28);
          this.spawnShockwave(contactPos, shockColor, 1.38);
          this.triggerShake(0.32);
        }, [], strikeStart + 0.36);
        tl.to(attacker.rightArm.rotation, { x: -0.25, duration: 0.28 }, strikeStart + 0.52);
        tl.to(attacker.body.rotation, { x: 0, duration: 0.24 }, strikeStart + 0.52);
      }
    } else if (attacker.type === "k") {
      // King powerful royal strike
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -1.8, z: -0.2, duration: 0.28 }, strikeStart);
        tl.to(attacker.model.position, { y: 0.18, duration: 0.26 }, strikeStart);
        tl.to(attacker.rightArm.rotation, { x: 0.48, z: 0.2, duration: 0.15, ease: "power4.in" }, strikeStart + 0.28);
        tl.to(attacker.model.position, { y: 0, duration: 0.12 }, strikeStart + 0.28);
        tl.call(() => {
          this.audio.playCombat("k", panX);
          this.spawnSparks(contactPos, "gold", 34);
          this.spawnShockwave(contactPos, shockColor, 1.45);
          this.triggerShake(0.34);
        }, [], strikeStart + 0.38);
        tl.to(attacker.rightArm.rotation, { x: -0.28, z: -0.18, duration: 0.28 }, strikeStart + 0.56);
      }
    } else if (attacker.type === "n") {
      // Knight lance impact
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -0.5, duration: 0.16 }, strikeStart - 0.1);
        tl.to(attacker.rightArm.rotation, { x: 0.2, duration: 0.12 }, strikeStart + 0.04);
      }
      tl.call(() => {
        this.audio.playCombat("n", panX);
        this.spawnSparks(contactPos, "gold", 26);
        this.spawnShockwave(contactPos, shockColor, 1.15);
        this.triggerShake(0.26);
      }, [], strikeStart + 0.02);
      if (attacker.horseBody) {
        tl.to(attacker.horseBody.rotation, { x: 0, duration: 0.3 }, strikeStart + 0.12);
      }
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: 0, duration: 0.25 }, strikeStart + 0.2);
      }
    } else {
      // Pawn disciplined broadsword slash + shield brace
      if (attacker.leftArm) {
        tl.to(attacker.leftArm.rotation, { x: -0.75, duration: 0.16 }, strikeStart);
      }
      if (attacker.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -1.45, z: -0.35, duration: 0.18 }, strikeStart);
        tl.to(attacker.rightArm.rotation, { x: 0.3, z: 0.3, duration: 0.13, ease: "power3.in" }, strikeStart + 0.18);
        tl.call(() => {
          this.audio.playCombat("p", panX);
          this.spawnSparks(contactPos, "gold", 18);
          this.spawnShockwave(contactPos, shockColor, 0.85);
          this.triggerShake(0.15);
        }, [], strikeStart + 0.26);
        tl.to(attacker.rightArm.rotation, { x: -0.35, z: -0.16, duration: 0.22 }, strikeStart + 0.38);
      }
      if (attacker.leftArm) {
        tl.to(attacker.leftArm.rotation, { x: -0.28, duration: 0.22 }, strikeStart + 0.38);
      }
    }

    // Defender recoil & dramatic defeat collapse
    const hitTime =
      attacker.type === "b"
        ? strikeStart + 0.34
        : attacker.type === "q"
        ? strikeStart + 0.52
        : attacker.type === "n"
        ? strikeStart + 0.04
        : attacker.type === "r" || attacker.type === "k"
        ? strikeStart + 0.36
        : strikeStart + 0.26;

    tl.to(
      defender.model.rotation,
      { x: -1.35, z: (Math.random() > 0.5 ? 1 : -1) * 0.45, duration: 0.36, ease: "power2.in" },
      hitTime
    );
    tl.to(
      defender.root.position,
      {
        x: targetX + dirX * 0.36,
        z: targetZ + dirZ * 0.36,
        duration: 0.34,
        ease: "power2.out",
      },
      hitTime
    );
    tl.to(
      defender.root.scale,
      { x: 0.01, y: 0.01, z: 0.01, duration: 0.34, ease: "power2.in" },
      hitTime + 0.22
    );

    // Winner claims the captured square
    tl.to(
      attacker.root.position,
      { x: targetX, z: targetZ, duration: 0.28, ease: "power2.out" },
      hitTime + 0.28
    );
  }

  public spawnPromotionFlash(x: number, z: number) {
    const p = new THREE.Vector3(x, 0.9, z);
    this.spawnSparks(p, "gold", 34);
    this.spawnShockwave(p, "#f5c26b", 1.45);
    this.triggerShake(0.14);
  }

  public dispose() {
    this.activeSparks.forEach((s) => this.scene.remove(s.mesh));
    this.activeShockwaves.forEach((sw) => {
      this.scene.remove(sw.mesh);
      sw.mat.dispose();
    });
    this.activeProjectiles.forEach((p) => {
      this.scene.remove(p.mesh);
      (p.mesh.geometry as THREE.BufferGeometry).dispose();
      (p.mesh.material as THREE.Material).dispose();
    });
    this.sparkGeo.dispose();
    this.sparkMatGold.dispose();
    this.sparkMatArcane.dispose();
    this.sparkMatCrimson.dispose();
    this.shockwaveGeo.dispose();
  }
}
