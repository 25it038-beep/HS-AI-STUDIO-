import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import gsap from "gsap";
import {
  type BattleChessSettings,
  type BattleChessSnapshot,
  type CameraPreset,
  type CapturedSummary,
  type ChessMoveRecord,
  type GameOutcome,
  type GraphicsQuality,
  type PendingPromotion,
  PIECE_VALUES,
  squareToWorld,
} from "../types";
import { computeSreeMove } from "../utils/chessAI";
import { createProceduralTexturePack, type ProceduralTexturePack } from "./textures";
import { createBattleMaterialLibrary, type BattleMaterialLibrary } from "./materials";
import { createWarriorPiece, type WarriorRig } from "./characters";
import { createBattlefieldArena, type BattlefieldArena } from "./arena";
import { CombatSystem } from "./combatSystem";
import { BattleAudioEngine } from "./audioEngine";

interface EngineCallbacks {
  onSnapshot: (snap: BattleChessSnapshot) => void;
  onPromotionNeeded: (promo: PendingPromotion) => void;
  onWebGLError: (message: string) => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  classic: { pos: [0, 8.6, 10.6], target: [0, 0.25, 0] },
  side: { pos: [11.2, 6.2, 0], target: [0, 0.35, 0] },
  top: { pos: [0, 14.5, 1.8], target: [0, 0, 0] },
  hero: { pos: [6.4, 3.3, 8.2], target: [0, 0.75, 0] },
};

const _raycaster = new THREE.Raycaster();
const _pieceRaycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _camOffset = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BattleChessEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private game: Chess;
  private settings: BattleChessSettings;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private textures!: ProceduralTexturePack;
  private materials!: BattleMaterialLibrary;
  private arena!: BattlefieldArena;
  private combat!: CombatSystem;
  private audio: BattleAudioEngine;

  private keyLight!: THREE.DirectionalLight;
  private isSoftwareGl = true;
  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private disposed = false;

  // Board piece tracking
  private piecesBySquare = new Map<Square, WarriorRig>();
  private pieceIdSeq = 0;

  // Game state
  private selectedSquare: Square | null = null;
  private legalTargets: Square[] = [];
  private captureTargets = new Set<Square>();
  private lastMove: { from: Square; to: Square } | null = null;
  private history: ChessMoveRecord[] = [];
  private isAnimating = false;
  private isAIThinking = false;
  private activeCombatLabel: string | null = null;
  private boardOrientation: Color = "w";
  private matchActive = false;

  // Timers
  private whiteTimeMs = 0;
  private blackTimeMs = 0;
  private lastTimerTick = 0;
  private aiTimer: number | null = null;

  // Camera transition & shake
  private camTween: gsap.core.Tween | null = null;
  private targetTween: gsap.core.Tween | null = null;
  private lastCamPos = new THREE.Vector3();
  private lastCamTarget = new THREE.Vector3();

  private resizeObserver: ResizeObserver | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(
    container: HTMLElement,
    initialSettings: BattleChessSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.boardOrientation = initialSettings.playerColor;
    this.callbacks = callbacks;
    this.game = new Chess();
    this.audio = new BattleAudioEngine();
    this.audio.setEnabled(initialSettings.soundEnabled);
    this.audio.setVolume(initialSettings.volume);

    this.initScene();
  }

  private initScene() {
    try {
      this.isSoftwareGl = detectSoftwareWebGL();
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      this.callbacks.onWebGLError("WebGL is unavailable on this device.");
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.setAttribute("aria-label", "HS AI Battle Chess 3D Arena");
    this.container.appendChild(this.renderer.domElement);

    // Context loss safety
    this.renderer.domElement.addEventListener("webglcontextlost", this.handleContextLost, false);
    this.renderer.domElement.addEventListener("webglcontextrestored", this.handleContextRestored, false);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0f16);
    this.scene.fog = new THREE.FogExp2(0x0c0f16, 0.022);

    // Mandatory studio environment map for realistic PBR metal reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 160);
    const basePreset = CAMERA_PRESETS.classic;
    const zSign = this.boardOrientation === "w" ? 1 : -1;
    this.camera.position.set(basePreset.pos[0], basePreset.pos[1], basePreset.pos[2] * zSign);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 24;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.target.set(0, 0.25, 0);
    this.controls.addEventListener("start", () => this.cancelCameraTweens());
    this.controls.update();

    // 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(0x9fb8df, 0x3b2c20, 0.92);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff0d4, 2.3);
    this.keyLight.position.set(8, 14, 7);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 36;
    this.keyLight.shadow.camera.left = -7.5;
    this.keyLight.shadow.camera.right = 7.5;
    this.keyLight.shadow.camera.top = 7.5;
    this.keyLight.shadow.camera.bottom = -7.5;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x6da6f2, 1.05);
    rimLight.position.set(-9, 8, -10);
    this.scene.add(rimLight);

    // Procedural PBR textures, materials, battlefield arena & combat system
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTexturePack(maxAniso);
    this.materials = createBattleMaterialLibrary(this.textures);
    this.arena = createBattlefieldArena(this.materials, this.textures);
    this.arena.setQuality(this.settings.quality);
    this.scene.add(this.arena.group);

    this.combat = new CombatSystem(this.scene, this.audio);

    this.rebuildBoardPieces();
    this.applyQuality(this.settings.quality);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input listeners
    _raycaster.layers.set(1);
    this.renderer.domElement.style.cursor = "grab";
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.addEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.addEventListener("pointerup", this.onPointerUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTimerTick = performance.now();
    this.emitSnapshot();
    this.startLoop();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLError("WebGL rendering context was interrupted.");
  };

  private handleContextRestored = () => {
    this.rebuildBoardPieces();
    this.emitSnapshot();
  };

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        this.frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const delta = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += delta;

      this.updateMatchTimers();
      this.arena.update(this.elapsed);
      this.materials.white.magicOrb.uniforms.uTime.value = this.elapsed;
      this.materials.black.magicOrb.uniforms.uTime.value = this.elapsed;
      this.updatePieceIdles();
      this.combat.update(delta);

      if (!this.isSoftwareGl) {
        this.controls.update();
      }

      // Apply subtle camera shake during combat contact
      const shake = this.combat.shakeIntensity;
      if (shake > 0.002) {
        this.lastCamPos.copy(this.camera.position);
        this.lastCamTarget.copy(this.controls.target);
        _camOffset.set(
          (Math.random() - 0.5) * shake,
          (Math.random() - 0.5) * shake * 0.7,
          (Math.random() - 0.5) * shake
        );
        this.camera.position.add(_camOffset);
        this.renderer.render(this.scene, this.camera);
        this.camera.position.copy(this.lastCamPos);
        this.controls.target.copy(this.lastCamTarget);
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateMatchTimers() {
    const now = performance.now();
    const dt = now - this.lastTimerTick;
    this.lastTimerTick = now;

    if (!this.matchActive || this.game.isGameOver() || dt <= 0 || dt > 1000) return;
    if (this.game.turn() === "w") {
      this.whiteTimeMs += dt;
    } else {
      this.blackTimeMs += dt;
    }
  }

  private updatePieceIdles() {
    this.piecesBySquare.forEach((rig) => {
      const t = this.elapsed * 1.8 + rig.idlePhase;
      // Subtle heroic breathing & cape flutter
      if (rig.head) {
        rig.head.rotation.y = Math.sin(t * 0.6) * 0.06;
      }
      if (rig.cape) {
        rig.cape.rotation.x = Math.sin(t * 1.4) * 0.055;
      }
      if (rig.magicOrb) {
        rig.magicOrb.rotation.y = this.elapsed * 2.1 + rig.idlePhase;
        rig.magicOrb.position.y = 0.92 + Math.sin(t * 1.7) * 0.032;
      }
    });
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private cancelCameraTweens() {
    if (this.camTween) {
      this.camTween.kill();
      this.camTween = null;
    }
    if (this.targetTween) {
      this.targetTween.kill();
      this.targetTween = null;
    }
  }

  public setCameraPreset(preset: CameraPreset) {
    this.cancelCameraTweens();
    const def = CAMERA_PRESETS[preset];
    const zSign = this.boardOrientation === "w" ? 1 : -1;
    const tx = preset === "side" ? def.pos[0] * zSign : def.pos[0];
    const tz = preset === "side" ? 0 : def.pos[2] * zSign;

    this.camTween = gsap.to(this.camera.position, {
      x: tx,
      y: def.pos[1],
      z: tz,
      duration: 0.95,
      ease: "power3.inOut",
      onUpdate: () => this.controls.update(),
    });
    this.targetTween = gsap.to(this.controls.target, {
      x: def.target[0],
      y: def.target[1],
      z: def.target[2],
      duration: 0.95,
      ease: "power3.inOut",
    });
  }

  public flipBoard() {
    this.boardOrientation = this.boardOrientation === "w" ? "b" : "w";
    this.cancelCameraTweens();
    this.camTween = gsap.to(this.camera.position, {
      x: -this.camera.position.x,
      z: -this.camera.position.z,
      duration: 0.9,
      ease: "power3.inOut",
      onUpdate: () => this.controls.update(),
    });
    this.emitSnapshot();
  }

  public applyQuality(quality: GraphicsQuality) {
    this.settings.quality = quality;
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (quality === "low") {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
    } else if (quality === "medium") {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
    }
    this.arena.setQuality(quality);
  }

  public updateSettings(next: Partial<BattleChessSettings>) {
    const prevMode = this.settings.mode;
    const prevColor = this.settings.playerColor;
    this.settings = { ...this.settings, ...next };
    this.audio.setEnabled(this.settings.soundEnabled);
    this.audio.setVolume(this.settings.volume);
    if (next.quality) {
      this.applyQuality(next.quality);
    }
    if (next.playerColor && next.playerColor !== prevColor) {
      this.boardOrientation = next.playerColor;
      this.setCameraPreset("classic");
    }
    if (next.mode !== undefined || next.playerColor !== prevColor || next.difficulty) {
      if (this.matchActive && (prevMode !== this.settings.mode || prevColor !== this.settings.playerColor)) {
        this.restartGame(true);
        return;
      }
      this.maybeTriggerSree();
    }
    this.emitSnapshot();
  }

  public startGame(opts?: Partial<BattleChessSettings>) {
    if (opts) {
      this.settings = { ...this.settings, ...opts };
      this.audio.setEnabled(this.settings.soundEnabled);
      this.audio.setVolume(this.settings.volume);
      if (opts.quality) this.applyQuality(opts.quality);
      this.boardOrientation = this.settings.mode === "ai" ? this.settings.playerColor : "w";
    }
    this.matchActive = true;
    this.restartGame(true);
  }

  public restartGame(keepActive = true) {
    if (this.aiTimer !== null) {
      clearTimeout(this.aiTimer);
      this.aiTimer = null;
    }
    this.game.reset();
    this.selectedSquare = null;
    this.legalTargets = [];
    this.captureTargets.clear();
    this.lastMove = null;
    this.history = [];
    this.isAnimating = false;
    this.isAIThinking = false;
    this.activeCombatLabel = null;
    this.whiteTimeMs = 0;
    this.blackTimeMs = 0;
    this.lastTimerTick = performance.now();
    this.matchActive = keepActive;

    this.rebuildBoardPieces();
    this.updateHighlights();
    this.setCameraPreset("classic");
    this.emitSnapshot();

    if (this.matchActive) {
      this.maybeTriggerSree();
    }
  }

  public undoMove() {
    if (this.isAnimating || this.isAIThinking || this.game.history().length === 0) return;
    if (this.aiTimer !== null) {
      clearTimeout(this.aiTimer);
      this.aiTimer = null;
    }

    // In AI mode vs Sree, undo both Sree's reply and the player's move when possible
    if (this.settings.mode === "ai" && this.game.turn() === this.settings.playerColor && this.game.history().length >= 2) {
      this.game.undo();
      this.game.undo();
      this.history = this.history.slice(0, -2);
    } else {
      this.game.undo();
      this.history = this.history.slice(0, -1);
    }

    const last = this.history[this.history.length - 1];
    this.lastMove = last ? { from: last.from, to: last.to } : null;
    this.selectedSquare = null;
    this.legalTargets = [];
    this.captureTargets.clear();
    this.rebuildBoardPieces();
    this.updateHighlights();
    this.emitSnapshot();
  }

  public completePromotion(promoPiece: PieceSymbol, from: Square, to: Square) {
    this.executeMove(from, to, promoPiece);
  }

  private clearBoardPieces() {
    this.piecesBySquare.forEach((rig) => {
      gsap.killTweensOf(rig.root.position);
      gsap.killTweensOf(rig.root.scale);
      gsap.killTweensOf(rig.model.position);
      gsap.killTweensOf(rig.model.rotation);
      this.scene.remove(rig.root);
    });
    this.piecesBySquare.clear();
  }

  private rebuildBoardPieces() {
    this.clearBoardPieces();
    const board = this.game.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p) continue;
        const sq = p.square;
        const mats = p.color === "w" ? this.materials.white : this.materials.black;
        const rig = createWarriorPiece(
          `p_${++this.pieceIdSeq}`,
          p.color,
          p.type,
          mats,
          this.textures.contactShadowTex
        );
        const { x, z } = squareToWorld(sq);
        rig.root.position.set(x, 0, z);
        rig.root.userData.square = sq;
        this.scene.add(rig.root);
        this.piecesBySquare.set(sq, rig);
      }
    }
  }

  private findKingSquare(color: Color): Square | null {
    const board = this.game.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === "k" && p.color === color) return p.square;
      }
    }
    return null;
  }

  private updateHighlights() {
    const checkSq = this.game.inCheck() ? this.findKingSquare(this.game.turn()) : null;
    this.arena.setHighlightSquares(
      this.selectedSquare,
      this.legalTargets,
      this.captureTargets,
      this.lastMove,
      checkSq
    );
  }

  private findSquareFromObject(obj: THREE.Object3D | null): Square | null {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr.userData && typeof curr.userData.square === "string") {
        return curr.userData.square as Square;
      }
      curr = curr.parent;
    }
    return null;
  }

  private pickSquare(clientX: number, clientY: number): Square | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.camera.updateMatrixWorld();

    // 1. Check actual 3D piece meshes first so clicking on a warrior's body/head/weapon
    //    always picks THAT piece's square instead of the empty tile behind it.
    const pieceRoots: THREE.Object3D[] = [];
    this.piecesBySquare.forEach((rig) => pieceRoots.push(rig.root));
    if (pieceRoots.length > 0) {
      _pieceRaycaster.setFromCamera(_pointer, this.camera);
      const pieceHits = _pieceRaycaster.intersectObjects(pieceRoots, true);
      if (pieceHits.length > 0) {
        const pieceSq = this.findSquareFromObject(pieceHits[0].object);
        if (pieceSq) return pieceSq;
      }
    }

    // 2. Fallback to the flat board square hitboxes for empty destination squares.
    _raycaster.setFromCamera(_pointer, this.camera);
    const tileHits = _raycaster.intersectObjects(this.arena.squareHitboxes, false);
    if (tileHits.length > 0) {
      return (tileHits[0].object.userData.square as Square) ?? null;
    }

    return null;
  }

  private setSelectionLift(nextSq: Square | null, prevSq: Square | null) {
    if (prevSq && prevSq !== nextSq) {
      const prevRig = this.piecesBySquare.get(prevSq);
      if (prevRig) {
        gsap.to(prevRig.model.position, { y: 0, duration: 0.16, ease: "power2.out" });
      }
    }
    if (nextSq) {
      const rig = this.piecesBySquare.get(nextSq);
      if (rig) {
        gsap.to(rig.model.position, { y: 0.16, duration: 0.18, ease: "power2.out" });
      }
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.matchActive || this.isAnimating || this.isAIThinking || this.game.isGameOver()) {
      this.renderer.domElement.style.cursor = "grab";
      return;
    }
    if (e.buttons !== 0) {
      this.renderer.domElement.style.cursor = "grabbing";
      return;
    }
    if (this.settings.mode === "ai" && this.game.turn() !== this.settings.playerColor) {
      this.renderer.domElement.style.cursor = "grab";
      return;
    }
    const sq = this.pickSquare(e.clientX, e.clientY);
    if (!sq) {
      this.renderer.domElement.style.cursor = "grab";
      return;
    }
    const isTarget = this.selectedSquare !== null && this.legalTargets.includes(sq);
    const piece = this.game.get(sq);
    const isMovable = Boolean(piece && piece.color === this.game.turn());
    this.renderer.domElement.style.cursor = isTarget || isMovable ? "pointer" : "grab";
  };

  private onPointerUp = (e: PointerEvent) => {
    // Only treat primary click / touch tap as a board interaction
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    const maxDrag = e.pointerType === "touch" ? 18 : 14;
    if (dist > maxDrag) return;
    if (!this.matchActive || this.isAnimating || this.isAIThinking || this.game.isGameOver()) return;
    if (this.settings.mode === "ai" && this.game.turn() !== this.settings.playerColor) return;

    const sq = this.pickSquare(e.clientX, e.clientY);
    if (!sq) {
      const prev = this.selectedSquare;
      this.selectedSquare = null;
      this.legalTargets = [];
      this.captureTargets.clear();
      this.setSelectionLift(null, prev);
      this.updateHighlights();
      this.emitSnapshot();
      return;
    }

    this.handleSquareClick(sq);
  };

  private handleSquareClick(sq: Square) {
    const prevSelected = this.selectedSquare;

    // If clicking a valid destination for currently selected piece
    if (this.selectedSquare && this.legalTargets.includes(sq)) {
      const from = this.selectedSquare;
      const legalMoves = this.game.moves({ square: from, verbose: true });
      const promoMoves = legalMoves.filter((m) => m.to === sq && m.promotion);
      if (promoMoves.length > 0) {
        this.callbacks.onPromotionNeeded({
          from,
          to: sq,
          color: this.game.turn(),
        });
        return;
      }
      this.setSelectionLift(null, from);
      this.executeMove(from, sq);
      return;
    }

    const piece = this.game.get(sq);
    if (piece && piece.color === this.game.turn()) {
      this.selectedSquare = sq;
      const moves = this.game.moves({ square: sq, verbose: true });
      this.legalTargets = moves.map((m) => m.to);
      this.captureTargets = new Set(
        moves.filter((m) => m.captured || m.flags.includes("e")).map((m) => m.to)
      );
      this.setSelectionLift(sq, prevSelected);
      const { x } = squareToWorld(sq);
      this.audio.playSelect(THREE.MathUtils.clamp((x / 4) * 0.65, -0.7, 0.7));
    } else {
      this.selectedSquare = null;
      this.legalTargets = [];
      this.captureTargets.clear();
      this.setSelectionLift(null, prevSelected);
    }

    this.updateHighlights();
    this.emitSnapshot();
  }

  private executeMove(from: Square, to: Square, promotion?: PieceSymbol) {
    let move: Move | null = null;
    try {
      move = this.game.move({ from, to, promotion });
    } catch {
      return;
    }
    if (!move) return;

    this.selectedSquare = null;
    this.legalTargets = [];
    this.captureTargets.clear();
    this.lastMove = { from: move.from, to: move.to };
    this.isAnimating = true;

    const record: ChessMoveRecord = {
      san: move.san,
      from: move.from,
      to: move.to,
      color: move.color,
      piece: move.piece,
      captured: move.captured,
      promotion: move.promotion,
      flags: move.flags,
      ply: this.history.length + 1,
    };
    this.history.push(record);

    const attacker = this.piecesBySquare.get(from);
    if (!attacker) {
      this.rebuildBoardPieces();
      this.isAnimating = false;
      this.emitSnapshot();
      return;
    }

    const targetWorld = squareToWorld(to);
    const isEnPassant = move.flags.includes("e");
    const isCastleKing = move.flags.includes("k");
    const isCastleQueen = move.flags.includes("q");
    const capturedSq: Square = isEnPassant
      ? (`${to[0]}${from[1]}` as Square)
      : to;
    const defender = move.captured ? this.piecesBySquare.get(capturedSq) : undefined;

    const finishMove = () => {
      // Handle promotion replacement
      if (move!.promotion) {
        this.scene.remove(attacker.root);
        const mats = move!.color === "w" ? this.materials.white : this.materials.black;
        const promotedRig = createWarriorPiece(
          `p_${++this.pieceIdSeq}`,
          move!.color,
          move!.promotion,
          mats,
          this.textures.contactShadowTex
        );
        promotedRig.root.position.set(targetWorld.x, 0, targetWorld.z);
        promotedRig.root.userData.square = to;
        this.scene.add(promotedRig.root);
        this.piecesBySquare.set(to, promotedRig);
        this.combat.spawnPromotionFlash(targetWorld.x, targetWorld.z);
      } else {
        attacker.root.userData.square = to;
        this.piecesBySquare.set(to, attacker);
      }

      // Check/Checkmate feedback
      if (this.game.isCheckmate()) {
        const winner = this.game.turn() === "w" ? "b" : "w";
        const isPlayerWin = this.settings.mode === "pvp" || winner === this.settings.playerColor;
        this.audio.playVictory(isPlayerWin);
      } else if (this.game.inCheck()) {
        this.audio.playCheck();
      }

      this.isAnimating = false;
      this.activeCombatLabel = null;
      this.updateHighlights();
      this.emitSnapshot();
      this.maybeTriggerSree();
    };

    // Move piece reference immediately from origin
    this.piecesBySquare.delete(from);
    this.updateHighlights();

    if (defender && move.captured) {
      this.piecesBySquare.delete(capturedSq);
      const actorName =
        this.settings.mode === "ai" && move.color !== this.settings.playerColor
          ? "Sree"
          : move.color === "w"
          ? "White"
          : "Black";
      this.activeCombatLabel = `${actorName} ${move.piece.toUpperCase()} strikes ${move.captured.toUpperCase()} at ${to}`;
      this.emitSnapshot();

      // Cinematic camera zoom toward duel if enabled & not on software WebGL
      const prevCamPos = this.camera.position.clone();
      const prevTarget = this.controls.target.clone();
      if (this.settings.cinematicCam && !this.isSoftwareGl) {
        this.cancelCameraTweens();
        const midX = targetWorld.x;
        const midZ = targetWorld.z;
        const zSign = this.boardOrientation === "w" ? 1 : -1;
        this.camTween = gsap.to(this.camera.position, {
          x: midX + 2.8,
          y: 3.1,
          z: midZ + 4.2 * zSign,
          duration: 0.48,
          ease: "power2.out",
          onUpdate: () => this.controls.update(),
        });
        this.targetTween = gsap.to(this.controls.target, {
          x: midX,
          y: 0.85,
          z: midZ,
          duration: 0.48,
          ease: "power2.out",
        });
      }

      this.combat.animateCombatCapture(
        attacker,
        defender,
        targetWorld.x,
        targetWorld.z,
        () => {
          this.scene.remove(defender.root);
        },
        () => {
          if (this.settings.cinematicCam && !this.isSoftwareGl) {
            this.cancelCameraTweens();
            this.camTween = gsap.to(this.camera.position, {
              x: prevCamPos.x,
              y: prevCamPos.y,
              z: prevCamPos.z,
              duration: 0.65,
              ease: "power2.inOut",
              onUpdate: () => this.controls.update(),
            });
            this.targetTween = gsap.to(this.controls.target, {
              x: prevTarget.x,
              y: prevTarget.y,
              z: prevTarget.z,
              duration: 0.65,
              ease: "power2.inOut",
            });
          }
          finishMove();
        }
      );
      return;
    }

    // Castling slides rook concurrently
    if (isCastleKing || isCastleQueen) {
      const rank = from[1];
      const rookFrom = (isCastleKing ? `h${rank}` : `a${rank}`) as Square;
      const rookTo = (isCastleKing ? `f${rank}` : `d${rank}`) as Square;
      const rookRig = this.piecesBySquare.get(rookFrom);
      if (rookRig) {
        this.piecesBySquare.delete(rookFrom);
        rookRig.root.userData.square = rookTo;
        this.piecesBySquare.set(rookTo, rookRig);
        const rw = squareToWorld(rookTo);
        this.combat.animateMove(rookRig, rw.x, rw.z, () => {});
      }
    }

    this.emitSnapshot();
    this.combat.animateMove(attacker, targetWorld.x, targetWorld.z, finishMove);
  }

  private maybeTriggerSree() {
    if (
      !this.matchActive ||
      this.settings.mode !== "ai" ||
      this.game.isGameOver() ||
      this.isAnimating ||
      this.game.turn() === this.settings.playerColor
    ) {
      return;
    }

    this.isAIThinking = true;
    this.emitSnapshot();

    const fen = this.game.fen();
    const diff = this.settings.difficulty;
    this.aiTimer = window.setTimeout(() => {
      this.aiTimer = null;
      if (this.disposed || this.game.isGameOver()) {
        this.isAIThinking = false;
        this.emitSnapshot();
        return;
      }
      const sreeMove = computeSreeMove(fen, diff);
      this.isAIThinking = false;
      if (sreeMove) {
        this.executeMove(sreeMove.from, sreeMove.to, sreeMove.promotion);
      } else {
        this.emitSnapshot();
      }
    }, 360);
  }

  private getCapturedSummary(): CapturedSummary {
    const byWhite: PieceSymbol[] = [];
    const byBlack: PieceSymbol[] = [];
    for (const m of this.history) {
      if (!m.captured) continue;
      if (m.color === "w") byWhite.push(m.captured);
      else byBlack.push(m.captured);
    }
    const sum = (arr: PieceSymbol[]) =>
      arr.reduce((acc, p) => acc + PIECE_VALUES[p], 0);
    return {
      byWhite,
      byBlack,
      advantage: sum(byWhite) - sum(byBlack),
    };
  }

  private getOutcome(): GameOutcome {
    if (this.game.isCheckmate()) {
      return {
        type: "checkmate",
        winner: this.game.turn() === "w" ? "b" : "w",
      };
    }
    if (this.game.isStalemate()) {
      return { type: "stalemate" };
    }
    if (this.game.isDraw()) {
      const reason = this.game.isThreefoldRepetition()
        ? "Threefold repetition"
        : this.game.isInsufficientMaterial()
        ? "Insufficient material"
        : "50-move rule";
      return { type: "draw", reason };
    }
    return { type: "ongoing" };
  }

  private emitSnapshot() {
    this.callbacks.onSnapshot({
      fen: this.game.fen(),
      turn: this.game.turn(),
      inCheck: this.game.inCheck(),
      isAnimating: this.isAnimating,
      isAIThinking: this.isAIThinking,
      selectedSquare: this.selectedSquare,
      legalTargets: [...this.legalTargets],
      lastMove: this.lastMove,
      history: [...this.history],
      captured: this.getCapturedSummary(),
      outcome: this.getOutcome(),
      whiteTimeMs: this.whiteTimeMs,
      blackTimeMs: this.blackTimeMs,
      canUndo: this.history.length > 0 && !this.isAnimating && !this.isAIThinking,
      activeCombatLabel: this.activeCombatLabel,
      boardOrientation: this.boardOrientation,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.aiTimer !== null) clearTimeout(this.aiTimer);
    this.cancelCameraTweens();
    if (this.resizeObserver) this.resizeObserver.disconnect();

    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
      this.renderer.domElement.removeEventListener("pointermove", this.onPointerMove);
      this.renderer.domElement.removeEventListener("pointerup", this.onPointerUp);
      this.renderer.domElement.removeEventListener("webglcontextlost", this.handleContextLost);
      this.renderer.domElement.removeEventListener("webglcontextrestored", this.handleContextRestored);
    }

    this.clearBoardPieces();
    this.combat?.dispose();
    this.arena?.dispose();
    this.materials?.dispose();
    this.textures?.dispose();
    this.audio.dispose();
    this.controls?.dispose();
    this.renderer?.dispose();

    if (this.renderer?.domElement?.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
