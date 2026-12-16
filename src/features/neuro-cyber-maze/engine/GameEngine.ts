import {
  AudioSettings,
  CELL_SIZE,
  GamePhase,
  GameTelemetry,
  GraphicsSettings,
  LEVEL_CONFIGS,
  LevelConfig,
  MazeData,
} from "../utils/gameConfig";
import { AudioManager } from "./AudioManager";
import { CollectibleManager } from "./CollectibleManager";
import { CollisionSystem } from "./CollisionSystem";
import { EnemyAI } from "./EnemyAI";
import { gridToWorld, MazeGenerator } from "./MazeGenerator";
import { PlayerController } from "./PlayerController";
import { SceneManager } from "./SceneManager";
import { recordLevelCompletion } from "../utils/saveManager";

export interface MinimapSnapshot {
  maze: MazeData;
  playerGridX: number;
  playerGridZ: number;
  playerYaw: number;
  drones: { x: number; z: number; chasing: boolean }[];
}

export class GameEngine {
  private sceneManager: SceneManager;
  private audioManager: AudioManager;
  private mazeData!: MazeData;
  private collision!: CollisionSystem;
  private player!: PlayerController;
  private enemyAI: EnemyAI | null = null;
  private collectibles: CollectibleManager | null = null;

  private phase: GamePhase = "menu";
  private phaseBeforeContextLoss: GamePhase | null = null;
  private levelIndex = 0;
  private levelConfig: LevelConfig = LEVEL_CONFIGS[0];

  private health = 100;
  private maxHealth = 100;
  private score = 0;
  private elapsedSeconds = 0;
  private keysHeld = 0;
  private keysCollected = 0;
  private coresCollected = 0;
  private doorsUnlocked = 0;
  private hiddenPassagesFound = 0;
  private checkpointsActivated = 0;
  private damageFlash = 0;
  private pickupFlash = 0;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;
  private failureReason: string | null = null;
  private dronePositions: { x: number; z: number; chasing: boolean }[] = [];
  private droneAlertActive = false;

  private rafId: number | null = null;
  private autoRecoveryTimer: number | null = null;
  private lastTimestamp = 0;
  private telemetryTimer = 0;
  private slowFrameStreak = 0;
  private tabHidden = false;
  private contextLost = false;
  private disposed = false;

  private graphicsSettings: GraphicsSettings;
  private onTelemetry: (t: GameTelemetry, minimap: MinimapSnapshot) => void;
  private onContextIssue: (lost: boolean, autoDowngraded?: GraphicsSettings) => void;
  private boundVisibilityChange: () => void;

  constructor(
    container: HTMLElement,
    audioSettings: AudioSettings,
    graphicsSettings: GraphicsSettings,
    callbacks: {
      onTelemetry: (t: GameTelemetry, minimap: MinimapSnapshot) => void;
      onContextIssue: (lost: boolean, autoDowngraded?: GraphicsSettings) => void;
    }
  ) {
    this.graphicsSettings = { ...graphicsSettings };
    this.onTelemetry = callbacks.onTelemetry;
    this.onContextIssue = callbacks.onContextIssue;

    this.audioManager = new AudioManager(audioSettings);
    this.sceneManager = new SceneManager(container, graphicsSettings, {
      onContextLost: () => this.handleContextLost(),
      onContextRestored: () => this.handleContextRestored(),
    });

    // Build initial Sector-01 backdrop for live 3D menu preview
    this.loadLevel(0, "menu", graphicsSettings.mouseSensitivity);

    this.boundVisibilityChange = this.handleVisibilityChange.bind(this);
    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    this.startLoop();
  }

  private handleContextLost(): void {
    this.contextLost = true;
    this.stopLoop();

    if (this.phase === "playing") {
      this.phaseBeforeContextLoss = "playing";
      this.phase = "paused";
      this.player?.setActive(false);
    } else {
      this.phaseBeforeContextLoss = this.phase;
    }

    this.onContextIssue(true);
    this.emitTelemetry();

    // Attempt automatic safe-mode recovery if browser does not restore context within 1.8s
    if (this.autoRecoveryTimer !== null) {
      window.clearTimeout(this.autoRecoveryTimer);
    }
    this.autoRecoveryTimer = window.setTimeout(() => {
      this.autoRecoveryTimer = null;
      if (!this.disposed && this.contextLost) {
        this.retryRendering(true);
      }
    }, 1800);
  }

  private handleContextRestored(): void {
    if (this.disposed) return;
    if (this.autoRecoveryTimer !== null) {
      window.clearTimeout(this.autoRecoveryTimer);
      this.autoRecoveryTimer = null;
    }
    this.contextLost = false;

    // Rebuild environment & entity meshes from preserved mazeData & state
    this.sceneManager.buildMazeEnvironment(this.mazeData, this.levelConfig);
    this.collectibles?.rebuildMeshes(this.sceneManager.scene);
    this.enemyAI?.rebuildMeshes(this.sceneManager.scene);

    this.onContextIssue(false);
    this.startLoop();
    this.emitTelemetry();
  }

  /**
   * Manually or automatically recreates the WebGLRenderer and rebuilds all GPU resources
   * while preserving the exact level, maze, player coordinates, score, and inventory.
   */
  public retryRendering(useSafeLowMode = false): void {
    if (this.disposed) return;
    if (this.autoRecoveryTimer !== null) {
      window.clearTimeout(this.autoRecoveryTimer);
      this.autoRecoveryTimer = null;
    }

    let downgraded: GraphicsSettings | undefined;
    if (useSafeLowMode && this.graphicsSettings.quality !== "low") {
      downgraded = {
        ...this.graphicsSettings,
        quality: "low",
        bloomEnabled: false,
      };
      this.graphicsSettings = downgraded;
    }

    const newCanvas = this.sceneManager.recreateRenderer(useSafeLowMode);
    this.player?.attachCanvas(newCanvas);

    this.contextLost = false;
    this.sceneManager.buildMazeEnvironment(this.mazeData, this.levelConfig);
    this.collectibles?.rebuildMeshes(this.sceneManager.scene);
    this.enemyAI?.rebuildMeshes(this.sceneManager.scene);

    this.onContextIssue(false, downgraded);
    this.startLoop();

    if (this.phaseBeforeContextLoss === "playing") {
      this.phaseBeforeContextLoss = null;
      this.statusBanner = "GRAPHICS PIPELINE RESTORED — CLICK RESUME";
      this.statusBannerTimer = 3.0;
    }
    this.emitTelemetry();
  }

  private handleVisibilityChange(): void {
    this.tabHidden = document.hidden;
    if (document.hidden) {
      this.stopLoop();
      if (this.phase === "playing") {
        this.pauseGame();
      }
    } else if (!this.contextLost && !this.disposed) {
      this.startLoop();
    }
  }

  public loadLevel(
    levelIdx: number,
    targetPhase: GamePhase = "playing",
    sensitivity = 1.0
  ): void {
    this.levelIndex = Math.max(0, Math.min(LEVEL_CONFIGS.length - 1, levelIdx));
    this.levelConfig = LEVEL_CONFIGS[this.levelIndex];

    this.enemyAI?.dispose();
    this.collectibles?.dispose();

    this.mazeData = MazeGenerator.generate(this.levelConfig);
    this.collision = new CollisionSystem(this.mazeData);
    this.sceneManager.buildMazeEnvironment(this.mazeData, this.levelConfig);

    this.collectibles = new CollectibleManager(
      this.sceneManager.scene,
      this.mazeData
    );
    this.enemyAI = new EnemyAI(
      this.sceneManager.scene,
      this.mazeData,
      this.levelConfig
    );

    const spawnWorld = gridToWorld(
      this.mazeData.spawn.x,
      this.mazeData.spawn.z
    );

    if (!this.player) {
      this.player = new PlayerController(
        this.sceneManager.renderer.domElement,
        this.sceneManager.camera,
        this.audioManager,
        spawnWorld,
        sensitivity,
        {
          onInteract: () => this.handlePlayerInteract(),
          onPauseToggle: () => {
            if (this.phase === "playing") this.pauseGame();
            else if (this.phase === "paused") this.resumeGame();
          },
          onPointerLockChange: () => this.emitTelemetry(),
        }
      );
    } else {
      this.player.reset(spawnWorld);
      this.player.setSensitivity(sensitivity);
    }

    this.health = 100;
    this.maxHealth = 100;
    this.score = 0;
    this.elapsedSeconds = 0;
    this.keysHeld = 0;
    this.keysCollected = 0;
    this.coresCollected = 0;
    this.doorsUnlocked = 0;
    this.hiddenPassagesFound = 0;
    this.checkpointsActivated = 0;
    this.damageFlash = 0;
    this.pickupFlash = 0;
    this.failureReason = null;
    this.droneAlertActive = false;
    this.dronePositions = [];
    this.statusBanner =
      targetPhase === "playing"
        ? `${this.levelConfig.code}: ${this.levelConfig.name.toUpperCase()}`
        : null;
    this.statusBannerTimer = targetPhase === "playing" ? 3.5 : 0;

    this.phase = targetPhase;
    this.player.setActive(targetPhase === "playing");

    if (targetPhase === "playing") {
      this.audioManager.unlock();
      this.audioManager.startAmbience();
      this.player.requestPointerLock();
    } else {
      this.audioManager.stopAmbience();
    }

    this.emitTelemetry();
  }

  public startMission(levelIdx: number, sensitivity: number): void {
    this.audioManager.unlock();
    this.loadLevel(levelIdx, "playing", sensitivity);
  }

  public pauseGame(): void {
    if (this.phase !== "playing") return;
    this.phase = "paused";
    this.player.setActive(false);
    this.emitTelemetry();
  }

  public resumeGame(): void {
    if (this.phase !== "paused" || this.contextLost) return;
    this.audioManager.unlock();
    this.phase = "playing";
    this.player.setActive(true);
    this.player.requestPointerLock();
    this.emitTelemetry();
  }

  public returnToMenu(): void {
    this.phase = "menu";
    this.player.setActive(false);
    this.audioManager.stopAmbience();
    this.emitTelemetry();
  }

  public updateAudioSettings(next: AudioSettings): void {
    this.audioManager.updateSettings(next);
  }

  public updateGraphicsSettings(next: GraphicsSettings): void {
    this.graphicsSettings = { ...next };
    this.slowFrameStreak = 0;
    this.sceneManager.updateGraphics(next);
    this.player?.setSensitivity(next.mouseSensitivity);
  }

  private handlePlayerInteract(): void {
    if (this.phase !== "playing" || !this.collectibles) return;
    const res = this.collectibles.tryInteract(
      this.player.position,
      this.keysHeld,
      this.audioManager
    );

    if (res.consumedKey) this.keysHeld = Math.max(0, this.keysHeld - 1);
    if (res.unlockedDoor) this.doorsUnlocked += 1;
    if (res.discoveredHidden) this.hiddenPassagesFound += 1;
    if (res.activatedCheckpoint) this.checkpointsActivated += 1;

    if (res.scoreDelta > 0) this.score += res.scoreDelta;
    if (res.healthDelta > 0) {
      this.health = Math.min(this.maxHealth, this.health + res.healthDelta);
      this.pickupFlash = 1;
    }
    if (res.energyDelta > 0) {
      this.player.energy = Math.min(
        this.player.maxEnergy,
        this.player.energy + res.energyDelta
      );
    }
    if (res.banner) {
      this.statusBanner = res.banner;
      this.statusBannerTimer = 2.8;
    }

    this.emitTelemetry();
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private startLoop(): void {
    if (this.rafId !== null || this.disposed || this.contextLost || this.tabHidden) {
      return;
    }
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.disposed || this.contextLost || this.tabHidden) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);

      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const frameStart = performance.now();
      this.update(dt, now / 1000);
      this.sceneManager.render();
      const renderCostMs = performance.now() - frameStart;

      // Adaptive performance guard: if GPU consistently takes >36ms/frame, step down to protect driver stability
      if (this.graphicsSettings.quality === "high" && renderCostMs > 36) {
        this.slowFrameStreak++;
        if (this.slowFrameStreak >= 45) {
          this.slowFrameStreak = 0;
          const adaptive: GraphicsSettings = {
            ...this.graphicsSettings,
            quality: "medium",
            bloomEnabled: false,
          };
          this.graphicsSettings = adaptive;
          this.sceneManager.updateGraphics(adaptive);
          this.onContextIssue(false, adaptive);
        }
      } else {
        this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number, elapsed: number): void {
    this.sceneManager.updateEffects(dt, elapsed);

    if (this.phase === "menu") {
      const spawnW = gridToWorld(
        this.mazeData.spawn.x,
        this.mazeData.spawn.z
      );
      this.sceneManager.camera.position.set(
        spawnW.x + Math.sin(elapsed * 0.25) * 0.6,
        2.1 + Math.sin(elapsed * 0.4) * 0.15,
        spawnW.z + Math.cos(elapsed * 0.25) * 0.6
      );
      this.sceneManager.camera.rotation.set(
        -0.06,
        elapsed * 0.22,
        0,
        "YXZ"
      );
      return;
    }

    if (this.phase !== "playing") return;

    this.elapsedSeconds += dt;
    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer = Math.max(0, this.statusBannerTimer - dt);
      if (this.statusBannerTimer === 0) this.statusBanner = null;
    }

    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    }
    if (this.pickupFlash > 0) {
      this.pickupFlash = Math.max(0, this.pickupFlash - dt * 2.5);
    }

    if (this.elapsedSeconds >= this.levelConfig.timeLimitSeconds) {
      this.triggerGameOver("Neural Link Timeout — Sector Purge Initiated");
      return;
    }

    this.player.update(
      dt,
      this.collision,
      this.mazeData.doors,
      this.mazeData.hiddenPassages
    );

    if (this.collectibles) {
      const colRes = this.collectibles.update(
        dt,
        elapsed,
        this.player.position,
        this.audioManager
      );

      if (colRes.collectedCore) {
        this.coresCollected += 1;
        this.score += 120;
        this.player.energy = Math.min(
          this.player.maxEnergy,
          this.player.energy + 25
        );
        this.pickupFlash = 0.85;
        this.statusBanner = `ENERGY CORE ACQUIRED (${this.coresCollected}/${this.levelConfig.coreCount})`;
        this.statusBannerTimer = 2.2;
      }

      if (colRes.collectedKey) {
        this.keysCollected += 1;
        this.keysHeld += 1;
        this.score += 180;
        this.pickupFlash = 1.0;
        this.statusBanner = "ACCESS KEY DECRYPTED — UNLOCK A SECURED DOOR [E]";
        this.statusBannerTimer = 2.8;
      }

      if (colRes.laserHit) {
        this.applyDamage(24, "Vaporized by High-Energy Laser Grid");
      }

      if (colRes.reachedExit) {
        const minCoresRequired = Math.ceil(this.levelConfig.coreCount * 0.5);
        if (this.coresCollected >= minCoresRequired) {
          this.triggerVictory();
          return;
        } else {
          this.statusBanner = `COLLECT AT LEAST ${minCoresRequired} ENERGY CORES TO ACTIVATE PORTAL (${this.coresCollected}/${minCoresRequired})`;
          this.statusBannerTimer = 2.5;
        }
      }
    }

    if (this.enemyAI) {
      const enemyRes = this.enemyAI.update(
        dt,
        elapsed,
        this.player.position,
        this.collision,
        this.mazeData.doors,
        this.mazeData.hiddenPassages,
        this.audioManager
      );
      this.droneAlertActive = enemyRes.anyChasing;
      this.dronePositions = enemyRes.dronePositions;

      if (enemyRes.hitPlayer && enemyRes.hitSourcePos) {
        this.player.applyImpulseAwayFrom(
          enemyRes.hitSourcePos.x,
          enemyRes.hitSourcePos.z,
          this.collision,
          this.mazeData.doors,
          this.mazeData.hiddenPassages
        );
        this.audioManager.playDamage();
        this.applyDamage(28, "Neutralized by Autonomous Security Drone");
      }
    }

    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.05) {
      this.telemetryTimer = 0;
      this.emitTelemetry();
    }
  }

  private applyDamage(amount: number, reason: string): void {
    if (this.phase !== "playing") return;
    this.health = Math.max(0, this.health - amount);
    this.damageFlash = 1.0;
    if (this.health <= 0) {
      this.triggerGameOver(reason);
    } else {
      this.emitTelemetry();
    }
  }

  private triggerVictory(): void {
    this.phase = "victory";
    this.player.setActive(false);
    this.audioManager.stopAmbience();
    this.audioManager.playVictory();

    const timeBonus = Math.max(
      0,
      Math.round(this.levelConfig.timeLimitSeconds - this.elapsedSeconds) * 4
    );
    const healthBonus = Math.round(this.health * 3);
    this.score += 500 + timeBonus + healthBonus;

    recordLevelCompletion(
      this.levelConfig.id,
      this.score,
      this.elapsedSeconds
    );
    this.emitTelemetry();
  }

  private triggerGameOver(reason: string): void {
    this.phase = "gameover";
    this.failureReason = reason;
    this.player.setActive(false);
    this.audioManager.stopAmbience();
    this.audioManager.playFailure();
    this.emitTelemetry();
  }

  private computeObjectiveText(): string {
    const minCores = Math.ceil(this.levelConfig.coreCount * 0.5);
    if (this.coresCollected < minCores) {
      return `Collect Energy Cores (${this.coresCollected}/${minCores} min required) & locate Access Keys`;
    }
    if (this.doorsUnlocked < this.mazeData.doors.length && this.keysHeld > 0) {
      return `Use Access Key [E] on Secured Door and reach the Exit Portal`;
    }
    return `Proceed to the Cyan Exit Portal to breach ${this.levelConfig.code}`;
  }

  private emitTelemetry(): void {
    if (this.disposed) return;
    const totalCores = this.mazeData.collectibles.filter(
      (c) => c.type === "core"
    ).length;
    const totalKeys = this.mazeData.collectibles.filter(
      (c) => c.type === "key"
    ).length;

    const interactPrompt =
      this.phase === "playing" && this.collectibles
        ? this.collectibles.getNearestInteractPrompt(
            this.player.position,
            this.keysHeld
          )
        : null;

    const telemetry: GameTelemetry = {
      phase: this.phase,
      levelIndex: this.levelIndex,
      levelConfig: this.levelConfig,
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      energy: Math.round(this.player?.energy ?? 100),
      maxEnergy: this.player?.maxEnergy ?? 100,
      score: Math.round(this.score),
      elapsedSeconds: this.elapsedSeconds,
      timeRemaining: Math.max(
        0,
        this.levelConfig.timeLimitSeconds - this.elapsedSeconds
      ),
      coresCollected: this.coresCollected,
      totalCores,
      keysHeld: this.keysHeld,
      keysCollected: this.keysCollected,
      totalKeys,
      doorsUnlocked: this.doorsUnlocked,
      totalDoors: this.mazeData.doors.length,
      hiddenPassagesFound: this.hiddenPassagesFound,
      totalHiddenPassages: this.mazeData.hiddenPassages.length,
      checkpointsActivated: this.checkpointsActivated,
      interactPrompt,
      objectiveText: this.computeObjectiveText(),
      droneAlertActive: this.droneAlertActive,
      pointerLocked: this.player?.pointerLocked ?? false,
      damageFlash: this.damageFlash,
      pickupFlash: this.pickupFlash,
      failureReason: this.failureReason,
      statusBanner: this.statusBanner,
    };

    const minimap: MinimapSnapshot = {
      maze: this.mazeData,
      playerGridX: (this.player?.position.x ?? CELL_SIZE) / CELL_SIZE,
      playerGridZ: (this.player?.position.z ?? CELL_SIZE) / CELL_SIZE,
      playerYaw: this.player?.yaw ?? 0,
      drones: this.dronePositions,
    };

    this.onTelemetry(telemetry, minimap);
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    if (this.autoRecoveryTimer !== null) {
      window.clearTimeout(this.autoRecoveryTimer);
      this.autoRecoveryTimer = null;
    }
    document.removeEventListener(
      "visibilitychange",
      this.boundVisibilityChange
    );
    this.player?.dispose();
    this.enemyAI?.dispose();
    this.collectibles?.dispose();
    this.audioManager.dispose();
    this.sceneManager.dispose();
  }
}
