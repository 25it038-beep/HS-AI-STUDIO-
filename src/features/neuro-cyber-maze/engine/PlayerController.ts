import * as THREE from "three";
import { CollisionSystem } from "./CollisionSystem";
import { AudioManager } from "./AudioManager";
import {
  HiddenPassage,
  MazeDoor,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
} from "../utils/gameConfig";

export interface PlayerUpdateResult {
  position: THREE.Vector3;
  yaw: number;
  energy: number;
  sprinting: boolean;
  isMoving: boolean;
}

export class PlayerController {
  public position: THREE.Vector3;
  public velocityY = 0;
  public yaw = 0;
  public pitch = 0;
  public isGrounded = true;
  public energy = 100;
  public maxEnergy = 100;
  public pointerLocked = false;

  private keys = new Set<string>();
  private isDraggingLook = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private sensitivity = 1.0;
  private active = false;
  private headBobTime = 0;
  private lastStepPhase = 0;

  private canvas: HTMLElement;
  private camera: THREE.PerspectiveCamera;
  private audio: AudioManager;
  private onInteract: () => void;
  private onPauseToggle: () => void;
  private onPointerLockChange: (locked: boolean) => void;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: () => void;
  private boundPointerLockChange: () => void;
  private boundPointerLockError: () => void;
  private boundBlur: () => void;

  constructor(
    canvas: HTMLElement,
    camera: THREE.PerspectiveCamera,
    audio: AudioManager,
    spawnPos: { x: number; z: number },
    sensitivity: number,
    callbacks: {
      onInteract: () => void;
      onPauseToggle: () => void;
      onPointerLockChange: (locked: boolean) => void;
    }
  ) {
    this.canvas = canvas;
    this.camera = camera;
    this.audio = audio;
    this.sensitivity = sensitivity;
    this.onInteract = callbacks.onInteract;
    this.onPauseToggle = callbacks.onPauseToggle;
    this.onPointerLockChange = callbacks.onPointerLockChange;

    this.position = new THREE.Vector3(spawnPos.x, 0, spawnPos.z);
    this.syncCamera(0);

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundPointerLockChange = this.handlePointerLockChange.bind(this);
    this.boundPointerLockError = this.handlePointerLockError.bind(this);
    this.boundBlur = this.handleWindowBlur.bind(this);

    window.addEventListener("keydown", this.boundKeyDown, { passive: false });
    window.addEventListener("keyup", this.boundKeyUp);
    window.addEventListener("mousemove", this.boundMouseMove);
    this.canvas.addEventListener("mousedown", this.boundMouseDown);
    window.addEventListener("mouseup", this.boundMouseUp);
    document.addEventListener("pointerlockchange", this.boundPointerLockChange);
    document.addEventListener("pointerlockerror", this.boundPointerLockError);
    window.addEventListener("blur", this.boundBlur);
  }

  public attachCanvas(newCanvas: HTMLElement): void {
    if (this.canvas === newCanvas) return;
    this.canvas.removeEventListener("mousedown", this.boundMouseDown);
    this.canvas = newCanvas;
    this.canvas.addEventListener("mousedown", this.boundMouseDown);
  }

  public setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.keys.clear();
      this.isDraggingLook = false;
      this.releasePointerLock();
    }
  }

  public setSensitivity(sensitivity: number): void {
    this.sensitivity = sensitivity;
  }

  public reset(spawnPos: { x: number; z: number }): void {
    this.position.set(spawnPos.x, 0, spawnPos.z);
    this.velocityY = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.isGrounded = true;
    this.energy = this.maxEnergy;
    this.keys.clear();
    this.syncCamera(0);
  }

  public requestPointerLock(): void {
    try {
      if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
        const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === "function") {
          res.catch(() => {
            // Pointer lock denied (e.g. sandboxed iframe); drag-look remains active
          });
        }
      }
    } catch {
      // Graceful fallback to drag look
    }
  }

  public releasePointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  private handlePointerLockChange(): void {
    const locked = document.pointerLockElement === this.canvas;
    this.pointerLocked = locked;
    this.onPointerLockChange(locked);
  }

  private handlePointerLockError(): void {
    this.pointerLocked = false;
    this.onPointerLockChange(false);
  }

  private handleWindowBlur(): void {
    this.keys.clear();
    this.isDraggingLook = false;
  }

  private handleMouseDown(e: MouseEvent): void {
    if (!this.active) return;
    this.audio.unlock();
    this.isDraggingLook = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    if (!this.pointerLocked) {
      this.requestPointerLock();
    }
  }

  private handleMouseUp(): void {
    this.isDraggingLook = false;
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.active) return;
    const sensFactor = 0.0022 * this.sensitivity;

    if (this.pointerLocked) {
      this.yaw -= e.movementX * sensFactor;
      this.pitch -= e.movementY * sensFactor;
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.yaw -= dx * sensFactor * 1.4;
      this.pitch -= dy * sensFactor * 1.4;
    } else {
      return;
    }

    const maxPitch = Math.PI * 0.44;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      this.active &&
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(code)
    ) {
      e.preventDefault();
    }

    if (code === "Escape" || code === "KeyP") {
      if (this.active) {
        e.preventDefault();
        this.onPauseToggle();
      }
      return;
    }

    if (!this.active) return;

    if (code === "KeyE" && !e.repeat) {
      this.onInteract();
      return;
    }

    if (code === "Space" && !e.repeat && this.isGrounded) {
      this.velocityY = 6.4;
      this.isGrounded = false;
      this.audio.playJump();
    }

    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  public update(
    dt: number,
    collision: CollisionSystem,
    doors: MazeDoor[],
    hiddenPassages: HiddenPassage[]
  ): PlayerUpdateResult {
    if (!this.active) {
      return {
        position: this.position,
        yaw: this.yaw,
        energy: this.energy,
        sprinting: false,
        isMoving: false,
      };
    }

    // Keyboard turn fallback (Q / ArrowLeft / ArrowRight)
    const turnSpeed = 2.0 * dt;
    if (this.keys.has("KeyQ")) this.yaw += turnSpeed;
    if (this.keys.has("KeyR")) this.yaw -= turnSpeed;

    let forwardInput = 0;
    let strafeInput = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) forwardInput += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) forwardInput -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) strafeInput += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) strafeInput -= 1;

    const wantsMove = forwardInput !== 0 || strafeInput !== 0;
    const wantsSprint =
      wantsMove &&
      (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight")) &&
      this.energy > 4;

    if (wantsSprint) {
      this.energy = Math.max(0, this.energy - 22 * dt);
    } else {
      this.energy = Math.min(this.maxEnergy, this.energy + 14 * dt);
    }

    const baseSpeed = 4.9;
    const sprintMultiplier = 1.6;
    const speed = wantsSprint ? baseSpeed * sprintMultiplier : baseSpeed;

    const forwardVec = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const rightVec = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const moveDir = new THREE.Vector3();
    moveDir.addScaledVector(forwardVec, forwardInput);
    moveDir.addScaledVector(rightVec, strafeInput);

    if (moveDir.lengthSq() > 0.0001) {
      moveDir.normalize();
      const targetX = this.position.x + moveDir.x * speed * dt;
      const targetZ = this.position.z + moveDir.z * speed * dt;
      const resolved = collision.resolveHorizontalMovement(
        this.position.x,
        this.position.z,
        targetX,
        targetZ,
        PLAYER_RADIUS,
        doors,
        hiddenPassages
      );
      this.position.x = resolved.x;
      this.position.z = resolved.z;
    }

    // Vertical physics (gravity + jump)
    if (!this.isGrounded || this.position.y > 0) {
      this.velocityY -= 17.5 * dt;
      this.position.y += this.velocityY * dt;
      if (this.position.y <= 0) {
        this.position.y = 0;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    }

    // Head bob & footstep audio
    let bobOffset = 0;
    if (wantsMove && this.isGrounded) {
      const bobFreq = wantsSprint ? 12.5 : 8.5;
      this.headBobTime += dt * bobFreq;
      bobOffset = Math.sin(this.headBobTime) * (wantsSprint ? 0.065 : 0.04);

      const stepCycle = Math.floor(this.headBobTime / Math.PI);
      if (stepCycle !== this.lastStepPhase) {
        this.lastStepPhase = stepCycle;
        this.audio.playFootstep(wantsSprint);
      }
    }

    this.syncCamera(bobOffset);

    return {
      position: this.position,
      yaw: this.yaw,
      energy: this.energy,
      sprinting: wantsSprint,
      isMoving: wantsMove,
    };
  }

  public applyImpulseAwayFrom(sourceX: number, sourceZ: number, collision: CollisionSystem, doors: MazeDoor[], hiddenPassages: HiddenPassage[]): void {
    const dx = this.position.x - sourceX;
    const dz = this.position.z - sourceZ;
    const len = Math.hypot(dx, dz) || 1;
    const targetX = this.position.x + (dx / len) * 0.9;
    const targetZ = this.position.z + (dz / len) * 0.9;
    const resolved = collision.resolveHorizontalMovement(
      this.position.x,
      this.position.z,
      targetX,
      targetZ,
      PLAYER_RADIUS,
      doors,
      hiddenPassages
    );
    this.position.x = resolved.x;
    this.position.z = resolved.z;
  }

  private syncCamera(bobOffset: number): void {
    this.camera.position.set(
      this.position.x,
      this.position.y + PLAYER_EYE_HEIGHT + bobOffset,
      this.position.z
    );
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, "YXZ");
    this.camera.quaternion.setFromEuler(euler);
  }

  public dispose(): void {
    this.setActive(false);
    window.removeEventListener("keydown", this.boundKeyDown);
    window.removeEventListener("keyup", this.boundKeyUp);
    window.removeEventListener("mousemove", this.boundMouseMove);
    this.canvas.removeEventListener("mousedown", this.boundMouseDown);
    window.removeEventListener("mouseup", this.boundMouseUp);
    document.removeEventListener("pointerlockchange", this.boundPointerLockChange);
    document.removeEventListener("pointerlockerror", this.boundPointerLockError);
    window.removeEventListener("blur", this.boundBlur);
  }
}
