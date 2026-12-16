import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  CELL_SIZE,
  GraphicsSettings,
  LevelConfig,
  MazeData,
  WALL_HEIGHT,
} from "../utils/gameConfig";
import { gridToWorld } from "./MazeGenerator";

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private container: HTMLElement;
  private mazeGroup: THREE.Group;
  private particles: THREE.Points | null = null;
  private holoScreens: THREE.Mesh[] = [];

  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];

  private graphics: GraphicsSettings;
  private contextLost = false;
  private onContextLostCallback?: () => void;
  private onContextRestoredCallback?: () => void;

  private boundResize: () => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(
    container: HTMLElement,
    graphics: GraphicsSettings,
    callbacks?: {
      onContextLost?: () => void;
      onContextRestored?: () => void;
    }
  ) {
    this.container = container;
    this.graphics = { ...graphics };
    this.onContextLostCallback = callbacks?.onContextLost;
    this.onContextRestoredCallback = callbacks?.onContextRestored;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x03050a);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(
      this.graphics.fov,
      width / Math.max(1, height),
      0.1,
      90
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.graphics.quality !== "low",
      powerPreference: "high-performance",
      stencil: false,
    });
    this.renderer.setSize(width, height);
    this.applyQualitySettings();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    container.appendChild(this.renderer.domElement);

    this.mazeGroup = new THREE.Group();
    this.scene.add(this.mazeGroup);

    this.setupPostProcessing(width, height);

    this.boundResize = this.handleResize.bind(this);
    this.boundContextLost = this.handleContextLost.bind(this);
    this.boundContextRestored = this.handleContextRestored.bind(this);

    window.addEventListener("resize", this.boundResize);
    this.renderer.domElement.addEventListener(
      "webglcontextlost",
      this.boundContextLost,
      false
    );
    this.renderer.domElement.addEventListener(
      "webglcontextrestored",
      this.boundContextRestored,
      false
    );
  }

  private setupPostProcessing(width: number, height: number): void {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
    }

    if (!this.graphics.bloomEnabled || this.graphics.quality === "low") {
      return;
    }

    const composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    const bloomStrength = this.graphics.quality === "high" ? 0.55 : 0.38;
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      bloomStrength,
      0.42,
      0.62
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    this.composer = composer;
    this.bloomPass = bloomPass;
  }

  public updateGraphics(next: GraphicsSettings): void {
    const needComposerRebuild =
      next.bloomEnabled !== this.graphics.bloomEnabled ||
      next.quality !== this.graphics.quality;
    this.graphics = { ...next };
    this.camera.fov = next.fov;
    this.camera.updateProjectionMatrix();
    this.applyQualitySettings();

    if (needComposerRebuild) {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.setupPostProcessing(width, height);
    }
  }

  private applyQualitySettings(): void {
    const dprCap =
      this.graphics.quality === "high"
        ? 1.75
        : this.graphics.quality === "medium"
        ? 1.25
        : 1.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  }

  private handleResize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLostCallback?.();
  }

  private handleContextRestored(): void {
    this.contextLost = false;
    this.onContextRestoredCallback?.();
  }

  private createFloorGridTexture(accentHex: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#060912";
    ctx.fillRect(0, 0, 256, 256);

    // Subtle secondary grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }

    // Bright primary cell border
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.globalAlpha = 1;

    // Corner node dot
    ctx.fillStyle = "#a855f7";
    ctx.fillRect(0, 0, 10, 10);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.textures.push(tex);
    return tex;
  }

  private createWallTechTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#0c111e";
    ctx.fillRect(0, 0, 256, 256);

    // Metallic panel seams
    ctx.strokeStyle = "#1a243d";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.beginPath();
    ctx.moveTo(128, 8);
    ctx.lineTo(128, 248);
    ctx.stroke();

    // Circuit trace accent
    ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 180);
    ctx.lineTo(80, 180);
    ctx.lineTo(100, 140);
    ctx.lineTo(180, 140);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    this.textures.push(tex);
    return tex;
  }

  private createHoloBannerTexture(config: LevelConfig): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "rgba(4, 10, 22, 0.88)";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = config.accentColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = config.accentColor;
    ctx.font = "bold 26px monospace";
    ctx.fillText(`HS AI SOLUTIONS // ${config.code}`, 28, 56);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(config.name.toUpperCase(), 28, 112);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "20px monospace";
    ctx.fillText("NEURO CYBER MAZE — ACTIVE GRID", 28, 162);

    ctx.fillStyle = "#a855f7";
    ctx.font = "18px monospace";
    ctx.fillText("INTELLIGENCE THAT POWERS POSSIBILITY", 28, 212);

    const tex = new THREE.CanvasTexture(canvas);
    this.textures.push(tex);
    return tex;
  }

  public clearMaze(): void {
    while (this.mazeGroup.children.length > 0) {
      this.mazeGroup.remove(this.mazeGroup.children[0]);
    }
    this.holoScreens = [];
    this.particles = null;

    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.geometries = [];
    this.materials = [];
    this.textures = [];
  }

  public buildMazeEnvironment(maze: MazeData, config: LevelConfig): void {
    this.clearMaze();

    this.scene.fog = new THREE.FogExp2(0x03050c, config.fogDensity);

    // Lighting
    const ambient = new THREE.AmbientLight(0x88b4ff, 0.7);
    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x1e1b4b, 0.85);
    const dir = new THREE.DirectionalLight(0xa5f3fc, 0.75);
    dir.position.set(18, 28, 14);
    this.mazeGroup.add(ambient, hemi, dir);

    const worldWidth = maze.width * CELL_SIZE;
    const worldDepth = maze.height * CELL_SIZE;
    const centerX = ((maze.width - 1) * CELL_SIZE) / 2;
    const centerZ = ((maze.height - 1) * CELL_SIZE) / 2;

    // 1. Floor with repeating neon grid texture
    const floorTex = this.createFloorGridTexture(config.accentColor);
    floorTex.repeat.set(maze.width, maze.height);

    const floorGeo = new THREE.PlaneGeometry(worldWidth, worldDepth);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.35,
      metalness: 0.72,
    });
    this.geometries.push(floorGeo);
    this.materials.push(floorMat);

    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(centerX, 0, centerZ);
    this.mazeGroup.add(floor);

    // 2. Ceiling frame plane
    const ceilGeo = new THREE.PlaneGeometry(worldWidth, worldDepth);
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0x05070e,
      roughness: 0.8,
      metalness: 0.4,
    });
    this.geometries.push(ceilGeo);
    this.materials.push(ceilMat);
    const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
    ceiling.rotation.x = Math.PI * 0.5;
    ceiling.position.set(centerX, WALL_HEIGHT, centerZ);
    this.mazeGroup.add(ceiling);

    // 3. Instanced Walls + Glowing Cyan & Violet Trim Strips (super efficient!)
    const wallCells: { gx: number; gz: number }[] = [];
    for (let gz = 0; gz < maze.height; gz++) {
      for (let gx = 0; gx < maze.width; gx++) {
        if (maze.grid[gz][gx] === 1) {
          wallCells.push({ gx, gz });
        }
      }
    }

    if (wallCells.length > 0) {
      const wallTex = this.createWallTechTexture();
      const wallGeo = new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE);
      const wallMat = new THREE.MeshStandardMaterial({
        map: wallTex,
        color: 0x111726,
        metalness: 0.82,
        roughness: 0.32,
      });

      const bottomTrimGeo = new THREE.BoxGeometry(
        CELL_SIZE + 0.04,
        0.1,
        CELL_SIZE + 0.04
      );
      const bottomTrimMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(config.accentColor),
      });

      const topTrimGeo = new THREE.BoxGeometry(
        CELL_SIZE + 0.04,
        0.09,
        CELL_SIZE + 0.04
      );
      const topTrimMat = new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
      });

      this.geometries.push(wallGeo, bottomTrimGeo, topTrimGeo);
      this.materials.push(wallMat, bottomTrimMat, topTrimMat);

      const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, wallCells.length);
      const bottomInst = new THREE.InstancedMesh(
        bottomTrimGeo,
        bottomTrimMat,
        wallCells.length
      );
      const topInst = new THREE.InstancedMesh(
        topTrimGeo,
        topTrimMat,
        wallCells.length
      );

      const dummy = new THREE.Object3D();
      wallCells.forEach((cell, i) => {
        const w = gridToWorld(cell.gx, cell.gz);
        dummy.position.set(w.x, WALL_HEIGHT * 0.5, w.z);
        dummy.updateMatrix();
        wallInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(w.x, 0.06, w.z);
        dummy.updateMatrix();
        bottomInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(w.x, WALL_HEIGHT - 0.08, w.z);
        dummy.updateMatrix();
        topInst.setMatrixAt(i, dummy.matrix);
      });

      wallInst.instanceMatrix.needsUpdate = true;
      bottomInst.instanceMatrix.needsUpdate = true;
      topInst.instanceMatrix.needsUpdate = true;

      this.mazeGroup.add(wallInst, bottomInst, topInst);
    }

    // 4. Holographic Banners near Spawn & Key Landmarks
    const holoTex = this.createHoloBannerTexture(config);
    const holoGeo = new THREE.PlaneGeometry(2.8, 1.35);
    const holoMat = new THREE.MeshBasicMaterial({
      map: holoTex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.geometries.push(holoGeo);
    this.materials.push(holoMat);

    const spawnW = gridToWorld(maze.spawn.x, maze.spawn.z);
    const spawnBanner = new THREE.Mesh(holoGeo, holoMat);
    spawnBanner.position.set(spawnW.x, 2.75, spawnW.z);
    this.mazeGroup.add(spawnBanner);
    this.holoScreens.push(spawnBanner);

    // Spawn beacon light
    const spawnLight = new THREE.PointLight(0x38bdf8, 2.2, 11);
    spawnLight.position.set(spawnW.x, 3.0, spawnW.z);
    this.mazeGroup.add(spawnLight);

    // 5. Ambient Data Particle Field (optimized count based on quality)
    const particleCount =
      this.graphics.quality === "high"
        ? 450
        : this.graphics.quality === "medium"
        ? 240
        : 120;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = Math.random() * worldWidth - CELL_SIZE * 0.5;
      positions[i * 3 + 1] = 0.25 + Math.random() * (WALL_HEIGHT - 0.6);
      positions[i * 3 + 2] = Math.random() * worldDepth - CELL_SIZE * 0.5;
    }

    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const partMat = new THREE.PointsMaterial({
      color: new THREE.Color(config.accentColor),
      size: 0.08,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.geometries.push(partGeo);
    this.materials.push(partMat);

    this.particles = new THREE.Points(partGeo, partMat);
    this.mazeGroup.add(this.particles);
  }

  public updateEffects(dt: number, elapsed: number): void {
    for (const holo of this.holoScreens) {
      holo.rotation.y = Math.sin(elapsed * 0.55) * 0.35;
      holo.position.y = 2.75 + Math.sin(elapsed * 1.6) * 0.08;
    }

    if (this.particles) {
      const posAttr = this.particles.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + dt * 0.28;
        if (y > WALL_HEIGHT - 0.35) y = 0.25;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }
  }

  public render(): void {
    if (this.contextLost) return;
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public dispose(): void {
    this.clearMaze();
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    window.removeEventListener("resize", this.boundResize);
    this.renderer.domElement.removeEventListener(
      "webglcontextlost",
      this.boundContextLost
    );
    this.renderer.domElement.removeEventListener(
      "webglcontextrestored",
      this.boundContextRestored
    );
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
