import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  type AIDifficulty,
  type AppPhase,
  type CameraMode,
  type CareerEvent,
  type ControlInput,
  type GameMode,
  type GarageLightingPreset,
  type GraphicsQuality,
  type PlayerSaveData,
  type RacerTelemetry,
  type RacingHudSnapshot,
  type ReplayFrame,
  type TimeOfDay,
  type TrackId,
  type VehicleBaseSpecs,
  type VehicleCustomization,
  type VehiclePhysicsState,
  type WeatherType,
} from "../types";
import { computeEffectiveSpecs, getVehicleById, VEHICLE_CATALOG } from "../data/vehicles";
import { getTrackById } from "../data/tracks";
import { buildTrackMath, type TrackMath } from "../utils/trackMath";
import { createDefaultCustomization } from "../utils/saveSystem";
import { createRacingTexturePack, type RacingTexturePack } from "./textures";
import { buildVehicleModel, type BuiltCarRig } from "./carBuilder";
import { buildTrackEnvironment, type BuiltTrackEnvironment } from "./trackBuilder";
import { createWeatherLightingController, type WeatherLightingController } from "./weatherSystem";
import { RacingAudioEngine } from "./audioEngine";
import {
  createInitialVehicleState,
  resolveVehicleCollisions,
  stepVehiclePhysics,
} from "./physics";
import { computeAIControl, createAIProfile, type AIDriverProfile } from "./aiDriver";

interface EngineCallbacks {
  onSnapshot: (snap: RacingHudSnapshot) => void;
  onSaveUpdate: (updater: (prev: PlayerSaveData) => PlayerSaveData) => void;
  onWebGLError: (message: string) => void;
}

interface RacerActor {
  id: string;
  name: string;
  isPlayer: boolean;
  isAI: boolean;
  vehicleId: string;
  specs: VehicleBaseSpecs;
  state: VehiclePhysicsState;
  rig: BuiltCarRig;
  aiProfile: AIDriverProfile | null;
}

export interface RaceLaunchOptions {
  mode: GameMode;
  trackId: TrackId;
  vehicleId: string;
  laps: number;
  aiCount: number;
  difficulty: AIDifficulty;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  careerEvent?: CareerEvent | null;
}

const _camDesiredPos = new THREE.Vector3();
const _camDesiredLook = new THREE.Vector3();
const _camCurrLook = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();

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

export class NeuroRacingEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private save: PlayerSaveData;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private garageControls!: OrbitControls;
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private textures!: RacingTexturePack;
  private weatherCtrl!: WeatherLightingController;
  private audio: RacingAudioEngine;

  // Showroom / Garage group
  private garageGroup = new THREE.Group();
  private showroomCar: BuiltCarRig | null = null;
  private garageLighting: GarageLightingPreset = "showroom";
  private garageFloorMat!: THREE.MeshStandardMaterial;

  // Active Track group
  private trackMath: TrackMath | null = null;
  private trackEnv: BuiltTrackEnvironment | null = null;
  private racers: RacerActor[] = [];
  private ghostRig: BuiltCarRig | null = null;
  private activeGhostFrames: ReplayFrame[] = [];
  private recordingFrames: ReplayFrame[] = [];
  private recordAccum = 0;

  // State machine
  private phase: AppPhase = "intro";
  private mode: GameMode = "quick_race";
  private trackId: TrackId = "neon-city";
  private vehicleId = "neuro-x9";
  private weather: WeatherType = "rain";
  private timeOfDay: TimeOfDay = "night";
  private difficulty: AIDifficulty = "professional";
  private lapsTotal = 3;
  private activeCareerEvent: CareerEvent | null = null;
  private cameraMode: CameraMode = "chase";
  private countdownTimer = 0;
  private countdownStep = 4;
  private elapsedRaceMs = 0;
  private driftRemainingMs = 120000;
  private rewardSummary: RacingHudSnapshot["rewardSummary"] = null;
  private headlightsOn = true;

  // Intro timeline
  private introElapsed = 0;
  private introRevPlayed = false;

  // Loop & performance
  private isSoftwareGl = true;
  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private hudEmitAccum = 0;
  private fpsSamples = 0;
  private fpsAccum = 0;
  private fpsDisplay = 60;
  private disposed = false;

  // Inputs
  private keys = new Set<string>();
  private touchInput: ControlInput = {
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
  };
  private tiltSteer = 0;
  private pendingGearUp = false;
  private pendingGearDown = false;
  private smoothSteer = 0;
  private camShake = 0;

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialSave: PlayerSaveData,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.save = initialSave;
    this.vehicleId = initialSave.selectedVehicleId;
    this.callbacks = callbacks;
    this.audio = new RacingAudioEngine();
    this.syncAudioSettings();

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
    this.renderer.toneMappingExposure = 1.14;
    this.applyQuality(this.save.settings.quality);

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.setAttribute("aria-label", "NEURO RACING 3D Engine");
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener("webglcontextlost", this.handleContextLost, false);
    this.renderer.domElement.addEventListener("webglcontextrestored", this.handleContextRestored, false);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06080e);
    this.scene.fog = new THREE.FogExp2(0x06080e, 0.015);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.15, 1600);
    this.camera.position.set(5.4, 2.0, 6.2);

    this.garageControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.garageControls.enableDamping = !this.isSoftwareGl;
    this.garageControls.dampingFactor = 0.06;
    this.garageControls.minDistance = 3.2;
    this.garageControls.maxDistance = 11.5;
    this.garageControls.minPolarAngle = 0.28;
    this.garageControls.maxPolarAngle = Math.PI * 0.48;
    this.garageControls.target.set(0, 0.72, 0);
    this.garageControls.enabled = false;

    // 3-point warm/cool studio rig
    this.hemiLight = new THREE.HemisphereLight(0x88b4f0, 0x26201c, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    this.keyLight.position.set(16, 26, 14);
    this.keyLight.castShadow = !this.isSoftwareGl && this.save.settings.quality !== "low";
    this.keyLight.shadow.mapSize.width = this.save.settings.quality === "ultra" ? 2048 : 1024;
    this.keyLight.shadow.mapSize.height = this.save.settings.quality === "ultra" ? 2048 : 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 120;
    const d = 32;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x22d3ee, 1.15);
    this.rimLight.position.set(-14, 10, -16);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createRacingTexturePack(maxAniso);
    this.weatherCtrl = createWeatherLightingController(this.textures);
    this.scene.add(this.weatherCtrl.skyDome);
    this.scene.add(this.weatherCtrl.rainPoints);
    this.scene.add(this.weatherCtrl.smokePool);

    this.buildGarageStage();
    this.scene.add(this.garageGroup);
    this.rebuildShowroomCar();
    this.applyGarageLighting("showroom");

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input listeners
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("deviceorientation", this.onDeviceOrientation);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.emitSnapshot();
    this.startLoop();
  }

  private buildGarageStage() {
    const floorGeo = new THREE.CircleGeometry(36, 48);
    floorGeo.rotateX(-Math.PI / 2);
    this.garageFloorMat = new THREE.MeshStandardMaterial({
      map: this.textures.garageFloorMap,
      roughnessMap: this.textures.garageFloorRoughness,
      roughness: 0.42,
      metalness: 0.35,
    });
    const floor = new THREE.Mesh(floorGeo, this.garageFloorMat);
    floor.receiveShadow = true;
    this.garageGroup.add(floor);

    // Subtle elevated turntable ring
    const ringGeo = new THREE.RingGeometry(3.05, 3.22, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.02;
    this.garageGroup.add(ring);

    // Overhead studio light bars
    const barGeo = new THREE.BoxGeometry(0.18, 0.08, 7.2);
    const barMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    for (const bx of [-2.4, 0, 2.4]) {
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(bx, 4.4, 0);
      this.garageGroup.add(bar);
    }

    // Back architectural wall backdrop panel
    const wallGeo = new THREE.CylinderGeometry(28, 28, 12, 32, 1, true);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x0c1018,
      roughness: 0.85,
      metalness: 0.25,
      side: THREE.BackSide,
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.y = 6;
    this.garageGroup.add(wall);
  }

  private applyGarageLighting(preset: GarageLightingPreset) {
    this.garageLighting = preset;
    this.weatherCtrl.skyDome.visible = false;
    this.weatherCtrl.rainPoints.visible = false;

    if (preset === "showroom") {
      this.scene.background = new THREE.Color(0x070a12);
      this.scene.fog = new THREE.FogExp2(0x070a12, 0.024);
      this.keyLight.color.setHex(0xfff5e6);
      this.keyLight.intensity = 2.4;
      this.keyLight.position.set(10, 14, 10);
      this.rimLight.color.setHex(0x06b6d4);
      this.rimLight.intensity = 1.4;
      this.hemiLight.intensity = 0.85;
    } else if (preset === "neon") {
      this.scene.background = new THREE.Color(0x060412);
      this.scene.fog = new THREE.FogExp2(0x060412, 0.028);
      this.keyLight.color.setHex(0x22d3ee);
      this.keyLight.intensity = 2.1;
      this.keyLight.position.set(-12, 10, 12);
      this.rimLight.color.setHex(0xf43f5e);
      this.rimLight.intensity = 1.8;
      this.hemiLight.intensity = 0.55;
    } else if (preset === "daylight") {
      this.scene.background = new THREE.Color(0x1e293b);
      this.scene.fog = new THREE.FogExp2(0x1e293b, 0.015);
      this.keyLight.color.setHex(0xffffff);
      this.keyLight.intensity = 2.8;
      this.keyLight.position.set(12, 22, 14);
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 1.1;
      this.hemiLight.intensity = 1.25;
    } else {
      this.scene.background = new THREE.Color(0x1a1014);
      this.scene.fog = new THREE.FogExp2(0x1a1014, 0.02);
      this.keyLight.color.setHex(0xfb923c);
      this.keyLight.intensity = 2.6;
      this.keyLight.position.set(-14, 8, 12);
      this.rimLight.color.setHex(0x38bdf8);
      this.rimLight.intensity = 1.2;
      this.hemiLight.intensity = 0.9;
    }
    this.emitSnapshot();
  }

  public setGarageLighting(preset: GarageLightingPreset) {
    this.applyGarageLighting(preset);
  }

  public rebuildShowroomCar(vehicleId?: string) {
    if (vehicleId) {
      this.vehicleId = vehicleId;
    }
    if (this.showroomCar) {
      this.garageGroup.remove(this.showroomCar.root);
      this.showroomCar.dispose();
      this.showroomCar = null;
    }
    const item = getVehicleById(this.vehicleId);
    const custom: VehicleCustomization =
      this.save.customizations[this.vehicleId] ?? createDefaultCustomization(this.vehicleId);
    this.showroomCar = buildVehicleModel(item, custom, this.textures, {
      enableSpotlight: true,
    });
    this.showroomCar.headlightMat.emissiveIntensity = this.phase === "intro" ? 0 : 2.2;
    if (this.showroomCar.headlightBeam) {
      this.showroomCar.headlightBeam.intensity = this.phase === "intro" ? 0 : 12;
    }
    this.garageGroup.add(this.showroomCar.root);
    this.emitSnapshot();
  }

  public syncSaveData(nextSave: PlayerSaveData) {
    const prevQuality = this.save.settings.quality;
    this.save = nextSave;
    this.syncAudioSettings();
    if (nextSave.settings.quality !== prevQuality) {
      this.applyQuality(nextSave.settings.quality);
    }
    if (this.phase === "garage" || this.phase === "menu") {
      this.rebuildShowroomCar(nextSave.selectedVehicleId);
    }
  }

  private syncAudioSettings() {
    const s = this.save.settings;
    this.audio.setVolumes(s.masterVolume, s.engineVolume, s.sfxVolume, s.muted);
  }

  public applyQuality(quality: GraphicsQuality) {
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (quality === "low") {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (quality === "medium") {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
    } else if (quality === "high") {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    if (this.keyLight) {
      this.keyLight.castShadow = !this.isSoftwareGl && quality !== "low";
    }
  }

  public unlockAudio() {
    this.audio.unlock();
  }

  public skipIntro() {
    if (this.phase === "intro") {
      this.phase = "menu";
      this.garageControls.enabled = false;
      if (this.showroomCar) {
        this.showroomCar.headlightMat.emissiveIntensity = 2.4;
        if (this.showroomCar.headlightBeam) this.showroomCar.headlightBeam.intensity = 14;
        this.showroomCar.flameCones.forEach((f) => (f.visible = false));
      }
      this.emitSnapshot();
    }
  }

  public setPhase(nextPhase: AppPhase) {
    if (nextPhase === "menu" || nextPhase === "garage" || nextPhase === "career_select" || nextPhase === "quick_setup" || nextPhase === "multiplayer_lobby") {
      this.clearTrackScene();
      this.garageGroup.visible = true;
      this.weatherCtrl.skyDome.visible = false;
      this.weatherCtrl.rainPoints.visible = false;
      this.applyGarageLighting(this.garageLighting);
      this.rebuildShowroomCar(this.save.selectedVehicleId);
      this.garageControls.enabled = nextPhase === "garage";
      if (nextPhase === "garage") {
        this.camera.position.set(4.8, 1.85, 5.2);
        this.garageControls.target.set(0, 0.65, 0);
        this.garageControls.update();
      }
      this.audio.updateTelemetry(false, 900, 8000, 0, 0, 1, 0, false, "asphalt", "clear");
    } else if (nextPhase === "paused" || nextPhase === "racing") {
      this.garageControls.enabled = false;
    }
    this.phase = nextPhase;
    this.emitSnapshot();
  }

  public cycleCamera() {
    const order: CameraMode[] = ["chase", "close", "hood", "cockpit", "trackside", "replay"];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    this.emitSnapshot();
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.emitSnapshot();
  }

  public setEnvironmentLive(weather: WeatherType, timeOfDay: TimeOfDay) {
    this.weather = weather;
    this.timeOfDay = timeOfDay;
    if (this.trackEnv) {
      this.trackEnv.setWeatherSurface(weather);
      const res = this.weatherCtrl.apply(
        this.scene,
        this.keyLight,
        this.hemiLight,
        weather,
        timeOfDay,
        this.save.settings.quality
      );
      this.headlightsOn = res.headlightsOn;
      for (const r of this.racers) {
        r.rig.headlightMat.emissiveIntensity = this.headlightsOn ? 2.6 : 0.35;
        if (r.rig.headlightBeam) {
          r.rig.headlightBeam.intensity = this.headlightsOn ? 26 : 0;
        }
      }
    }
    this.emitSnapshot();
  }

  public setTouchInput(patch: Partial<ControlInput>) {
    this.touchInput = { ...this.touchInput, ...patch };
  }

  public triggerManualGear(dir: "up" | "down") {
    if (dir === "up") this.pendingGearUp = true;
    else this.pendingGearDown = true;
  }

  public resetPlayerVehicle() {
    const player = this.racers.find((r) => r.isPlayer);
    if (!player || !this.trackMath) return;
    const s = this.trackMath.sampleAt(player.state.splineT);
    player.state.x = s.point.x;
    player.state.y = s.point.y;
    player.state.z = s.point.z;
    player.state.heading = Math.atan2(s.tangent.x, s.tangent.z);
    player.state.vx = 0;
    player.state.vz = 0;
    player.state.yawRate = 0;
    player.state.speedMs = 0;
    player.state.speedKmh = 0;
  }

  public startRace(opts: RaceLaunchOptions) {
    this.audio.unlock();
    this.clearTrackScene();
    this.garageGroup.visible = false;
    this.garageControls.enabled = false;
    this.weatherCtrl.skyDome.visible = true;

    this.mode = opts.mode;
    this.trackId = opts.trackId;
    this.vehicleId = opts.vehicleId;
    this.lapsTotal = Math.max(1, opts.laps);
    this.difficulty = opts.difficulty;
    this.weather = opts.weather;
    this.timeOfDay = opts.timeOfDay;
    this.activeCareerEvent = opts.careerEvent ?? null;
    this.rewardSummary = null;
    this.elapsedRaceMs = 0;
    this.driftRemainingMs = 120000;
    this.recordingFrames = [];
    this.recordAccum = 0;
    this.cameraMode = "chase";

    const trackDef = getTrackById(opts.trackId);
    this.trackMath = buildTrackMath(trackDef);
    this.trackEnv = buildTrackEnvironment(
      this.trackMath,
      this.textures,
      this.save.settings.quality
    );
    this.trackEnv.setWeatherSurface(this.weather);
    this.scene.add(this.trackEnv.group);

    const envLight = this.weatherCtrl.apply(
      this.scene,
      this.keyLight,
      this.hemiLight,
      this.weather,
      this.timeOfDay,
      this.save.settings.quality
    );
    this.headlightsOn = envLight.headlightsOn;

    // Spawn player + optional AI opponents
    const allowAI =
      opts.mode === "quick_race" ||
      opts.mode === "career" ||
      (opts.mode === "multiplayer" && opts.aiCount > 0);
    const totalAI = allowAI ? Math.min(5, Math.max(0, opts.aiCount)) : 0;

    // Place player near back/middle or slot 0 if solo
    const playerSlot = totalAI > 0 ? totalAI : 0;
    const totalGrid = totalAI + 1;

    for (let slot = 0; slot < totalGrid; slot++) {
      const grid = this.trackMath.getGridTransform(slot);
      const isPlayer = slot === playerSlot;

      if (isPlayer) {
        const item = getVehicleById(opts.vehicleId);
        const custom =
          this.save.customizations[opts.vehicleId] ??
          createDefaultCustomization(opts.vehicleId);
        const upg = this.save.upgrades[opts.vehicleId] ?? {
          engine: 0,
          turbo: 0,
          brakes: 0,
          tyres: 0,
          suspension: 0,
          transmission: 0,
          aero: 0,
        };
        const specs = computeEffectiveSpecs(item.specs, upg);
        const rig = buildVehicleModel(item, custom, this.textures, {
          enableSpotlight: true,
        });
        rig.headlightMat.emissiveIntensity = this.headlightsOn ? 2.6 : 0.35;
        if (rig.headlightBeam) rig.headlightBeam.intensity = this.headlightsOn ? 26 : 0;
        rig.root.position.set(grid.x, grid.y, grid.z);
        rig.root.rotation.y = grid.heading;
        this.scene.add(rig.root);

        this.racers.push({
          id: "player",
          name: "You",
          isPlayer: true,
          isAI: false,
          vehicleId: item.id,
          specs,
          state: createInitialVehicleState(
            grid.x,
            grid.y,
            grid.z,
            grid.heading,
            grid.splineT,
            specs.idleRpm
          ),
          rig,
          aiProfile: null,
        });
      } else {
        const aiPool = VEHICLE_CATALOG.filter((v) => v.classType !== "street");
        const aiCar = aiPool[slot % aiPool.length];
        const aiColors = ["#ef4444", "#f59e0b", "#3b82f6", "#10b981", "#a855f7"];
        const custom: VehicleCustomization = {
          paintColor: aiColors[slot % aiColors.length],
          accentColor: "#f8fafc",
          finish: "metallic",
          wheelStyle: aiCar.defaultWheel,
          spoilerStyle: aiCar.defaultSpoiler,
          bodyKit: "sport",
          livery: "racing",
        };
        const rig = buildVehicleModel(aiCar, custom, this.textures);
        rig.headlightMat.emissiveIntensity = this.headlightsOn ? 2.2 : 0.3;
        rig.root.position.set(grid.x, grid.y, grid.z);
        rig.root.rotation.y = grid.heading;
        this.scene.add(rig.root);
        const profile = createAIProfile(slot, opts.difficulty);

        this.racers.push({
          id: `ai_${slot}`,
          name: profile.name,
          isPlayer: false,
          isAI: true,
          vehicleId: aiCar.id,
          specs: aiCar.specs,
          state: createInitialVehicleState(
            grid.x,
            grid.y,
            grid.z,
            grid.heading,
            grid.splineT,
            aiCar.specs.idleRpm
          ),
          rig,
          aiProfile: profile,
        });
      }
    }

    // Time Attack Ghost Vehicle (only if saved ghost exists for this track)
    this.activeGhostFrames =
      opts.mode === "time_attack" && this.save.ghosts[opts.trackId]?.length > 10
        ? this.save.ghosts[opts.trackId]
        : [];
    if (this.activeGhostFrames.length > 0) {
      const ghostItem = getVehicleById(opts.vehicleId);
      this.ghostRig = buildVehicleModel(
        ghostItem,
        createDefaultCustomization(opts.vehicleId),
        this.textures,
        { isGhost: true }
      );
      this.scene.add(this.ghostRig.root);
    }

    // Initialize camera behind player immediately
    const pActor = this.racers.find((r) => r.isPlayer);
    if (pActor) {
      const ps = pActor.state;
      this.camera.position.set(
        ps.x - Math.sin(ps.heading) * 7.8,
        ps.y + 3.0,
        ps.z - Math.cos(ps.heading) * 7.8
      );
      _camCurrLook.set(ps.x, ps.y + 1.0, ps.z);
      this.camera.lookAt(_camCurrLook);
    }

    if (opts.mode === "free_drive") {
      this.phase = "racing";
      this.countdownTimer = 0;
    } else {
      this.phase = "countdown";
      this.countdownTimer = 3.2;
      this.countdownStep = 4;
    }
    this.emitSnapshot();
  }

  public restartRace() {
    this.startRace({
      mode: this.mode,
      trackId: this.trackId,
      vehicleId: this.vehicleId,
      laps: this.lapsTotal,
      aiCount: this.racers.filter((r) => r.isAI).length,
      difficulty: this.difficulty,
      weather: this.weather,
      timeOfDay: this.timeOfDay,
      careerEvent: this.activeCareerEvent,
    });
  }

  private clearTrackScene() {
    for (const r of this.racers) {
      this.scene.remove(r.rig.root);
      r.rig.dispose();
    }
    this.racers = [];
    if (this.ghostRig) {
      this.scene.remove(this.ghostRig.root);
      this.ghostRig.dispose();
      this.ghostRig = null;
    }
    if (this.trackEnv) {
      this.scene.remove(this.trackEnv.group);
      this.trackEnv.dispose();
      this.trackEnv = null;
    }
    this.trackMath = null;
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLError("WebGL rendering context interrupted.");
  };

  private handleContextRestored = () => {
    this.emitSnapshot();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
      if (this.phase === "racing" || this.phase === "countdown") {
        e.preventDefault();
      }
    }
    this.keys.add(e.code);

    if (this.phase === "intro" && (e.code === "Space" || e.code === "Enter" || e.code === "Escape")) {
      this.skipIntro();
      return;
    }
    if (e.code === "KeyC" && (this.phase === "racing" || this.phase === "countdown")) {
      this.cycleCamera();
    } else if (e.code === "KeyR" && this.phase === "racing") {
      this.resetPlayerVehicle();
    } else if ((e.code === "Escape" || e.code === "KeyP") && this.phase === "racing") {
      this.setPhase("paused");
    } else if ((e.code === "Escape" || e.code === "KeyP") && this.phase === "paused") {
      this.setPhase("racing");
    } else if (e.code === "KeyE" && this.save.settings.manualGearbox) {
      this.pendingGearUp = true;
    } else if (e.code === "KeyQ" && this.save.settings.manualGearbox) {
      this.pendingGearDown = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (!this.save.settings.tiltSteering || e.gamma === null) {
      this.tiltSteer = 0;
      return;
    }
    const maxTilt = 26;
    this.tiltSteer = THREE.MathUtils.clamp(e.gamma / maxTilt, -1, 1);
  };

  private readPlayerInput(dt: number): ControlInput {
    let throttle = this.touchInput.throttle;
    let brake = this.touchInput.brake;
    let steerRaw = this.touchInput.steer + this.tiltSteer;
    let handbrake = this.touchInput.handbrake;
    let nitro = this.touchInput.nitro;

    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) throttle = Math.max(throttle, 1);
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) brake = Math.max(brake, 1);
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) steerRaw -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) steerRaw += 1;
    if (this.keys.has("Space")) handbrake = true;
    if (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight")) nitro = true;

    // Optional Gamepad API support
    const pads = typeof navigator.getGamepads === "function" ? navigator.getGamepads() : [];
    const gp = pads?.[0];
    if (gp) {
      if (Math.abs(gp.axes[0]) > 0.08) steerRaw += gp.axes[0];
      if (gp.buttons[7]?.value > 0.05) throttle = Math.max(throttle, gp.buttons[7].value);
      if (gp.buttons[6]?.value > 0.05) brake = Math.max(brake, gp.buttons[6].value);
      if (gp.buttons[0]?.pressed) handbrake = true;
      if (gp.buttons[2]?.pressed || gp.buttons[1]?.pressed) nitro = true;
    }

    steerRaw = THREE.MathUtils.clamp(steerRaw * this.save.settings.steeringSensitivity, -1, 1);
    this.smoothSteer = THREE.MathUtils.damp(this.smoothSteer, steerRaw, 12, dt);

    const gearUp = this.pendingGearUp;
    const gearDown = this.pendingGearDown;
    this.pendingGearUp = false;
    this.pendingGearDown = false;

    return {
      throttle,
      brake,
      steer: this.smoothSteer,
      handbrake,
      nitro,
      gearUp,
      gearDown,
    };
  }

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
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      // FPS tracker
      this.fpsAccum += dt;
      this.fpsSamples++;
      if (this.fpsAccum >= 0.5) {
        this.fpsDisplay = Math.round(this.fpsSamples / this.fpsAccum);
        this.fpsAccum = 0;
        this.fpsSamples = 0;
      }

      if (this.phase === "intro") {
        this.updateIntro(dt);
      } else if (this.phase === "menu" || this.phase === "career_select" || this.phase === "quick_setup" || this.phase === "multiplayer_lobby") {
        this.updateMenuShowroom(dt);
      } else if (this.phase === "garage") {
        this.garageControls.update();
      } else if (this.phase === "countdown" || this.phase === "racing" || this.phase === "finished") {
        this.updateRace(dt);
      }

      this.renderer.render(this.scene, this.camera);

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.06 && this.phase !== "garage") {
        this.hudEmitAccum = 0;
        this.emitSnapshot();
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

  private updateIntro(dt: number) {
    this.introElapsed += dt;
    const t = this.introElapsed;

    if (t > 0.7 && !this.introRevPlayed) {
      this.introRevPlayed = true;
      this.audio.playStartupRoar();
    }

    if (this.showroomCar) {
      // Dramatic headlight reveal at 1.1s
      const hl = THREE.MathUtils.clamp((t - 1.0) * 1.4, 0, 1);
      this.showroomCar.headlightMat.emissiveIntensity = hl * 3.0;
      if (this.showroomCar.headlightBeam) {
        this.showroomCar.headlightBeam.intensity = hl * 28;
      }
      // Subtle rev exhaust flare at 2.6..3.2s
      const revFlare = t > 2.55 && t < 3.25;
      this.showroomCar.flameCones.forEach((f) => {
        f.visible = revFlare;
        if (revFlare) f.scale.setScalar(0.8 + Math.random() * 0.45);
      });
    }

    // Slow sweeping camera approach around the hypercar
    const p = Math.min(1, t / 4.2);
    const ease = 1 - Math.pow(1 - p, 3);
    const angle = THREE.MathUtils.lerp(-0.95, 0.58, ease);
    const radius = THREE.MathUtils.lerp(9.6, 5.4, ease);
    const height = THREE.MathUtils.lerp(1.25, 1.85, ease);
    this.camera.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
    this.camera.lookAt(0, 0.72, 0);

    if (t >= 4.9) {
      this.skipIntro();
    }
  }

  private updateMenuShowroom(dt: number) {
    const angle = this.elapsed * 0.22;
    this.camera.position.set(Math.sin(angle) * 6.4, 2.05, Math.cos(angle) * 6.4);
    this.camera.lookAt(0, 0.7, 0);
    if (this.showroomCar) {
      this.showroomCar.wheelSpinners.forEach((w) => (w.rotation.x += dt * 0.4));
    }
  }

  private updateRace(dt: number) {
    if (!this.trackMath || !this.trackEnv) return;

    // Handle 3-2-1-GO countdown
    const raceStarted = this.phase === "racing" || this.phase === "finished";
    if (this.phase === "countdown") {
      this.countdownTimer -= dt;
      const step = Math.ceil(this.countdownTimer);
      if (step < this.countdownStep && step >= 0) {
        this.countdownStep = step;
        this.audio.playCountdownBeep(step === 0);
        // Update gantry lights
        this.trackEnv.gantryLights.forEach((mat, i) => {
          if (step === 0) {
            mat.emissive.setHex(0x22c55e);
          } else if (i < 4 - step) {
            mat.emissive.setHex(0xef4444);
          } else {
            mat.emissive.setHex(0x000000);
          }
        });
      }
      if (this.countdownTimer <= 0) {
        this.phase = "racing";
      }
    }

    if (raceStarted && this.phase === "racing") {
      this.elapsedRaceMs += dt * 1000;
      if (this.mode === "drift") {
        this.driftRemainingMs = Math.max(0, this.driftRemainingMs - dt * 1000);
        if (this.driftRemainingMs <= 0) {
          this.completePlayerFinish();
        }
      }
    }

    const playerInput = this.readPlayerInput(dt);
    const states = this.racers.map((r) => r.state);
    const radii = this.racers.map((r) => r.specs.width * 0.65);

    for (const r of this.racers) {
      const inp: ControlInput = r.isPlayer
        ? this.phase === "finished"
          ? { throttle: 0, brake: 0.6, steer: 0, handbrake: false, nitro: false }
          : playerInput
        : computeAIControl(
            r.state,
            r.specs,
            r.aiProfile!,
            states,
            this.trackMath,
            this.difficulty,
            dt
          );

      stepVehiclePhysics(r.state, r.specs, inp, dt, {
        track: this.trackMath,
        weather: this.weather,
        lapsTotal: this.mode === "free_drive" ? 999 : this.lapsTotal,
        manualGearbox: r.isPlayer ? this.save.settings.manualGearbox : false,
        assistAbs: r.isPlayer ? this.save.settings.assistAbs : true,
        assistTcs: r.isPlayer ? this.save.settings.assistTcs : true,
        raceStarted,
        isDriftMode: this.mode === "drift" || this.mode === "free_drive",
      });

      // Sync 3D visual rig from physics
      r.rig.root.position.set(r.state.x, r.state.y, r.state.z);
      r.rig.root.rotation.y = r.state.heading;
      r.rig.chassisGroup.rotation.x = r.state.pitch;
      r.rig.chassisGroup.rotation.z = r.state.roll;
      r.rig.steeringWheel.rotation.z = -r.state.steerAngle * 2.4;

      r.rig.wheelPivots[0].rotation.y = r.state.steerAngle;
      r.rig.wheelPivots[1].rotation.y = r.state.steerAngle;
      for (let wi = 0; wi < 4; wi++) {
        r.rig.wheelPivots[wi].position.y =
          r.specs.wheelRadius + r.state.suspensionOffset[wi];
        r.rig.wheelSpinners[wi].rotation.x = r.state.wheelSpin[wi];
      }

      r.rig.brakeLightMat.emissiveIntensity = r.state.braking ? 3.2 : 0.7;
      const showFlame = r.state.nitroActive || r.state.exhaustPop > 0.25;
      r.rig.flameCones.forEach((f) => {
        f.visible = showFlame;
        if (showFlame) {
          const s = r.state.nitroActive ? 1.0 + Math.random() * 0.6 : 0.55;
          f.scale.set(0.9, s, s);
        }
      });

      // Tire smoke / dust particles
      if (r.state.isDrifting || (r.state.offTrack && r.state.speedKmh > 25)) {
        if (Math.random() < 0.45) {
          const backX = r.state.x - Math.sin(r.state.heading) * (r.specs.wheelbase * 0.48);
          const backZ = r.state.z - Math.cos(r.state.heading) * (r.specs.wheelbase * 0.48);
          const smokeCol = r.state.surface === "sand" ? 0xd2a878 : r.state.surface === "wet" ? 0xcfe8ff : 0xe2e8f0;
          this.weatherCtrl.spawnSmoke(backX, r.state.y, backZ, smokeCol);
        }
      }
    }

    resolveVehicleCollisions(states, radii);

    const player = this.racers.find((r) => r.isPlayer);
    if (player) {
      // Impact audio & camera shake
      if (player.state.lastImpactStrength > 0.28 && this.camShake < 0.2) {
        this.audio.playCollision(player.state.lastImpactStrength);
        this.camShake = Math.max(this.camShake, player.state.lastImpactStrength * 0.42);
      }

      // Dynamic key light follows player for sharp local shadows
      this.keyLight.target.position.set(player.state.x, player.state.y, player.state.z);
      this.keyLight.position.set(
        player.state.x + 22,
        player.state.y + 38,
        player.state.z + 18
      );

      // Update Web Audio engine synth
      this.audio.updateTelemetry(
        true,
        player.state.rpm,
        player.specs.redlineRpm,
        playerInput.throttle,
        player.state.speedKmh,
        player.state.gear,
        player.state.slipAngleDeg,
        player.state.nitroActive,
        player.state.surface,
        this.weather
      );

      // Record Time Attack Ghost frame
      if (this.mode === "time_attack" && this.phase === "racing") {
        this.recordAccum += dt;
        if (this.recordAccum >= 0.12 && this.recordingFrames.length < 1500) {
          this.recordAccum = 0;
          this.recordingFrames.push({
            t: player.state.raceTimeMs,
            x: player.state.x,
            y: player.state.y,
            z: player.state.z,
            heading: player.state.heading,
            pitch: player.state.pitch,
            roll: player.state.roll,
            steer: player.state.steerAngle,
          });
        }
        this.updateGhostPlayback(player.state.raceTimeMs);
      }

      if (player.state.finished && this.phase === "racing") {
        this.completePlayerFinish();
      }

      this.updateCamera(player, dt);
    }

    this.trackEnv.update(this.elapsed);
    this.weatherCtrl.update(dt, this.camera.position, this.weather);
  }

  private updateGhostPlayback(timeMs: number) {
    if (!this.ghostRig || this.activeGhostFrames.length < 2) return;
    const frames = this.activeGhostFrames;
    let i = 0;
    while (i < frames.length - 2 && frames[i + 1].t < timeMs) i++;
    const a = frames[i];
    const b = frames[i + 1];
    const span = Math.max(1, b.t - a.t);
    const alpha = THREE.MathUtils.clamp((timeMs - a.t) / span, 0, 1);
    this.ghostRig.root.position.set(
      THREE.MathUtils.lerp(a.x, b.x, alpha),
      THREE.MathUtils.lerp(a.y, b.y, alpha),
      THREE.MathUtils.lerp(a.z, b.z, alpha)
    );
    this.ghostRig.root.rotation.y = THREE.MathUtils.lerp(a.heading, b.heading, alpha);
  }

  private updateCamera(player: RacerActor, dt: number) {
    const ps = player.state;
    const fwdX = Math.sin(ps.heading);
    const fwdZ = Math.cos(ps.heading);
    const rightX = Math.cos(ps.heading);
    const rightZ = -Math.sin(ps.heading);

    // Dynamic high-speed FOV widening
    const speedRatio = THREE.MathUtils.clamp(ps.speedKmh / 340, 0, 1);
    const targetFov =
      this.cameraMode === "cockpit"
        ? 62 + speedRatio * 10
        : this.cameraMode === "hood"
        ? 58 + speedRatio * 14
        : 52 + speedRatio * 18 + (ps.nitroActive ? 6 : 0);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    if (this.cameraMode === "chase" || this.cameraMode === "close") {
      const dist = this.cameraMode === "close" ? 5.6 : 7.8;
      const height = this.cameraMode === "close" ? 2.15 : 3.05;
      _camDesiredPos.set(
        ps.x - fwdX * dist,
        ps.y + height + (ps.nitroActive ? -0.15 : 0),
        ps.z - fwdZ * dist
      );
      _camDesiredLook.set(ps.x + fwdX * 4.5, ps.y + 1.0, ps.z + fwdZ * 4.5);
      const lambda = this.cameraMode === "close" ? 11 : 7.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesiredPos.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesiredPos.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesiredPos.z, lambda, dt);
      _camCurrLook.lerp(_camDesiredLook, 1 - Math.exp(-10 * dt));
      this.camera.lookAt(_camCurrLook);
    } else if (this.cameraMode === "hood") {
      const anchor = player.rig.hoodAnchor;
      this.camera.position.set(
        ps.x + fwdX * anchor.z + rightX * anchor.x,
        ps.y + anchor.y + 0.16,
        ps.z + fwdZ * anchor.z + rightZ * anchor.x
      );
      this.camera.lookAt(ps.x + fwdX * 28, ps.y + 0.9, ps.z + fwdZ * 28);
    } else if (this.cameraMode === "cockpit") {
      const anchor = player.rig.cockpitAnchor;
      this.camera.position.set(
        ps.x + fwdX * anchor.z + rightX * anchor.x,
        ps.y + anchor.y + 0.12,
        ps.z + fwdZ * anchor.z + rightZ * anchor.x
      );
      this.camera.lookAt(ps.x + fwdX * 30, ps.y + 0.85, ps.z + fwdZ * 30);
    } else if (this.cameraMode === "trackside" && this.trackMath) {
      const ahead = this.trackMath.sampleAt((ps.splineT + 0.04) % 1);
      _tmpVec.set(
        ahead.point.x + ahead.right.x * (this.trackMath.halfWidth + 10),
        ahead.point.y + 5.5,
        ahead.point.z + ahead.right.z * (this.trackMath.halfWidth + 10)
      );
      this.camera.position.lerp(_tmpVec, 1 - Math.exp(-2.8 * dt));
      this.camera.lookAt(ps.x, ps.y + 0.9, ps.z);
    } else {
      // Cinematic Replay / Hero Orbit
      const ang = this.elapsed * 0.55;
      this.camera.position.set(
        ps.x + Math.sin(ang) * 7.2,
        ps.y + 2.4,
        ps.z + Math.cos(ang) * 7.2
      );
      this.camera.lookAt(ps.x, ps.y + 0.9, ps.z);
    }

    // Impact shake decay
    if (this.camShake > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake * 0.7;
      this.camShake = Math.max(0, this.camShake - dt * 1.9);
    }
  }

  private completePlayerFinish() {
    this.phase = "finished";
    this.cameraMode = "replay";
    this.audio.playFinishFanfare();

    const standings = this.buildStandings();
    const playerRow = standings.find((r) => r.isPlayer);
    const pos = playerRow?.position ?? 1;
    const player = this.racers.find((r) => r.isPlayer);

    // Flush active drift combo
    if (player && player.state.driftScoreCurrent > 0) {
      player.state.driftScoreTotal += Math.round(
        player.state.driftScoreCurrent * player.state.driftCombo
      );
      player.state.driftScoreCurrent = 0;
    }

    const baseCredits =
      this.mode === "drift"
        ? Math.max(1500, Math.round((player?.state.driftScoreTotal ?? 0) * 0.65))
        : Math.max(2500, (7 - Math.min(6, pos)) * 2600);
    const careerBonus = this.activeCareerEvent ? this.activeCareerEvent.rewardCredits : 0;
    const creditsEarned = baseCredits + careerBonus;
    const xpEarned =
      Math.max(120, (7 - Math.min(6, pos)) * 110) +
      (this.activeCareerEvent?.rewardXp ?? 0);

    let unlockedCarName: string | undefined;
    const unlockId = this.activeCareerEvent?.unlockVehicleId;
    if (unlockId && !this.save.unlockedVehicleIds.includes(unlockId)) {
      unlockedCarName = getVehicleById(unlockId).name;
    }

    const bestLapCandidate = player?.state.bestLapMs ?? null;
    const prevBestLap = this.save.bestLapTimes[this.trackId];
    const isNewBestLap =
      bestLapCandidate !== null && (!prevBestLap || bestLapCandidate < prevBestLap);

    const driftScore = player?.state.driftScoreTotal ?? 0;
    const prevBestDrift = this.save.bestDriftScores[this.trackId] ?? 0;
    const isNewBestDrift = this.mode === "drift" && driftScore > prevBestDrift;

    this.rewardSummary = {
      creditsEarned,
      xpEarned,
      unlockedCarName,
      isNewBestLap,
      isNewBestDrift,
    };

    const recordedGhost = this.recordingFrames;
    this.callbacks.onSaveUpdate((prev) => {
      const nextXp = prev.xp + xpEarned;
      const nextUnlocked =
        unlockId && !prev.unlockedVehicleIds.includes(unlockId)
          ? [...prev.unlockedVehicleIds, unlockId]
          : prev.unlockedVehicleIds;
      const nextCompleted =
        this.activeCareerEvent &&
        !prev.completedCareerIds.includes(this.activeCareerEvent.id)
          ? [...prev.completedCareerIds, this.activeCareerEvent.id]
          : prev.completedCareerIds;

      return {
        ...prev,
        credits: prev.credits + creditsEarned,
        xp: nextXp,
        level: 1 + Math.floor(nextXp / 1000),
        totalRaces: prev.totalRaces + 1,
        totalWins: prev.totalWins + (pos === 1 ? 1 : 0),
        totalDistanceKm:
          prev.totalDistanceKm + (player?.state.distanceDrivenM ?? 0) / 1000,
        unlockedVehicleIds: nextUnlocked,
        completedCareerIds: nextCompleted,
        bestLapTimes: isNewBestLap && bestLapCandidate
          ? { ...prev.bestLapTimes, [this.trackId]: bestLapCandidate }
          : prev.bestLapTimes,
        bestDriftScores: isNewBestDrift
          ? { ...prev.bestDriftScores, [this.trackId]: driftScore }
          : prev.bestDriftScores,
        ghosts:
          isNewBestLap && recordedGhost.length > 10
            ? { ...prev.ghosts, [this.trackId]: recordedGhost }
            : prev.ghosts,
      };
    });

    this.emitSnapshot();
  }

  private buildStandings(): RacerTelemetry[] {
    const sorted = [...this.racers].sort((a, b) => {
      if (this.mode === "drift") {
        return (
          b.state.driftScoreTotal +
          b.state.driftScoreCurrent -
          (a.state.driftScoreTotal + a.state.driftScoreCurrent)
        );
      }
      if (a.state.finished && b.state.finished) {
        return a.state.raceTimeMs - b.state.raceTimeMs;
      }
      if (a.state.finished) return -1;
      if (b.state.finished) return 1;
      return b.state.totalProgress - a.state.totalProgress;
    });

    const leaderProgress = sorted[0]?.state.totalProgress ?? 0;
    return sorted.map((r, idx) => ({
      id: r.id,
      name: r.name,
      isPlayer: r.isPlayer,
      isAI: r.isAI,
      vehicleId: r.vehicleId,
      color:
        r.isPlayer
          ? this.save.customizations[r.vehicleId]?.paintColor ?? "#06b6d4"
          : (r.rig.paintMat.color.getStyle() as string),
      position: idx + 1,
      lap: Math.min(this.lapsTotal, r.state.lap),
      totalProgress: r.state.totalProgress,
      speedKmh: Math.round(r.state.speedKmh),
      gapMs: Math.round(Math.max(0, (leaderProgress - r.state.totalProgress) * 16000)),
      finished: r.state.finished,
      raceTimeMs: r.state.raceTimeMs,
      bestLapMs: r.state.bestLapMs,
      driftScore: Math.round(r.state.driftScoreTotal + r.state.driftScoreCurrent),
    }));
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private emitSnapshot() {
    const standings = this.buildStandings();
    const playerActor = this.racers.find((r) => r.isPlayer);
    const fallbackState = createInitialVehicleState(0, 0, 0, 0, 0, 1000);
    const pState = playerActor ? { ...playerActor.state } : fallbackState;
    const playerPos = standings.find((s) => s.isPlayer)?.position ?? 1;

    this.callbacks.onSnapshot({
      phase: this.phase,
      mode: this.mode,
      trackId: this.trackId,
      vehicleId: this.vehicleId,
      cameraMode: this.cameraMode,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
      weather: this.weather,
      timeOfDay: this.timeOfDay,
      lapsTotal: this.lapsTotal,
      player: pState,
      racers: standings,
      playerPosition: playerPos,
      totalRacers: Math.max(1, standings.length),
      elapsedRaceMs: this.elapsedRaceMs,
      driftRemainingMs: this.driftRemainingMs,
      minimapPoints: this.trackMath?.minimapPoints ?? [],
      minimapRacers: this.racers.map((r) => ({
        x: r.state.x,
        z: r.state.z,
        isPlayer: r.isPlayer,
        color: r.isPlayer ? "#06b6d4" : "#f59e0b",
      })),
      garageLighting: this.garageLighting,
      fps: this.fpsDisplay,
      rewardSummary: this.rewardSummary,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("deviceorientation", this.onDeviceOrientation);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener("webglcontextlost", this.handleContextLost);
      this.renderer.domElement.removeEventListener("webglcontextrestored", this.handleContextRestored);
    }

    this.clearTrackScene();
    if (this.showroomCar) {
      this.showroomCar.dispose();
      this.showroomCar = null;
    }
    this.weatherCtrl?.dispose();
    this.textures?.dispose();
    this.garageFloorMat?.dispose();
    this.audio.dispose();
    this.garageControls?.dispose();
    this.renderer?.dispose();

    if (this.renderer?.domElement?.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
