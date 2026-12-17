import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { audioSynth } from '../systems/audioSynth';
import { InputManager, UnifiedInputFrame } from '../systems/inputManager';
import { detectSoftwareWebGL, QualityGovernor } from '../systems/qualityGovernor';
import { loadProgress, saveCheckpoint, saveProgress } from '../systems/saveSystem';
import {
  ACHIEVEMENTS,
  AchievementDef,
  CameraMode,
  CIPHER_FRAGMENTS,
  CipherFragment,
  ConcealmentState,
  DIFFICULTIES,
  DifficultyLevel,
  ELEMENTS,
  ElementType,
  GameSettings,
  HidingType,
  HudSnapshot,
  KaelSense,
  MidRunCheckpoint,
  RunResults,
  ScreenState,
} from '../types/game';
import {
  createFirstPersonArmRig,
  createKaelModel,
  createOperativeModel,
  createSurvivorModel,
  FirstPersonArmRig,
  KaelRig,
  OperativeRig,
  SurvivorRig,
} from '../world/characterModels';
import { createProceduralTextures, ProceduralTextureSet } from '../world/proceduralTextures';
import {
  buildWindSettlement,
  HidingSpot,
  SettlementWorld,
  SoulLanternEntity,
} from '../world/settlementBuilder';
import { GraphicsPostPipeline } from './graphicsPost';
import {
  collidesWithWorld,
  createInitialKaelState,
  hasLineOfSight,
  KaelControllerState,
  notifyKaelPing,
  stepKaelAI,
} from './sensesAndKael';
import { createWorldAtmosphere, WorldAtmosphereRig } from './worldAtmosphere';

interface SurvivorRuntime {
  id: 'A' | 'B';
  name: string;
  pos: THREE.Vector3;
  yaw: number;
  status: 'waiting' | 'trapped' | 'following' | 'rescued' | 'taken';
  panicking: boolean;
  calmProgress: number;
  panicSoundCooldown: number;
  rig: SurvivorRig;
}

export interface RunConfig {
  seed: string;
  element: ElementType;
  outfitVariant: number;
  hoodUp: boolean;
  skinTone?: number;
  difficulty: DifficultyLevel;
  cameraDefault: CameraMode;
  checkpoint?: MidRunCheckpoint | null;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onPauseRequest: () => void;
  onQuickSettingsRequest: () => void;
  onTogglePerfHud: () => void;
  onRunComplete: (results: RunResults) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export class DarkSignalEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private qualityGov: QualityGovernor;
  private input: InputManager;
  private callbacks: EngineCallbacks;
  private settings: GameSettings;

  private moonLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private torchLight: THREE.SpotLight;
  private torchTarget: THREE.Object3D;
  private sleevePointLight: THREE.PointLight;
  private flareMesh: THREE.Mesh | null = null;
  private flareLight: THREE.PointLight | null = null;
  private flarePos = new THREE.Vector3();
  private flareTimer = 0;

  private world: SettlementWorld | null = null;
  private atmosphere: WorldAtmosphereRig;
  private postPipeline: GraphicsPostPipeline;
  private playerRig: OperativeRig | null = null;
  private fpRig: FirstPersonArmRig | null = null;
  private kaelRig: KaelRig | null = null;
  private kaelAI: KaelControllerState | null = null;
  private survivors: SurvivorRuntime[] = [];

  // Run state
  private screenState: ScreenState = 'startup';
  private runConfig: RunConfig = {
    seed: 'WIND-104',
    element: 'wind',
    outfitVariant: 0,
    hoodUp: true,
    skinTone: 0,
    difficulty: 'standard',
    cameraDefault: 'third',
  };

  // Player physics & vitals
  private playerPos = new THREE.Vector3(0, 0, 56);
  private playerVelY = 0;
  private playerYaw = Math.PI; // facing north toward settlement
  private camYaw = Math.PI;
  private camPitch = -0.18;
  private cameraMode: CameraMode = 'third';
  private usedCameras = new Set<CameraMode>();
  private shoulderRight = true;
  private camDistanceCurrent = 4.2;
  private headBobPhase = 0;
  private walkAnimPhase = 0;
  private footstepAccum = 0;
  private shakeTimer = 0;
  private shakeStrength = 0;

  private stamina = 100;
  private staminaLockTimer = 0;
  private sprintToggleArmed = false;
  private crouching = false;
  private energy = 100;
  private energyRegenDelay = 0;
  private fatigue = 0;
  private spiritRestLock = false;
  private torchOn = false;
  private torchAimed = false;

  // Abilities & cooldowns
  private ab1Cd = 0;
  private ab1Active = 0;
  private ab2Cd = 0;
  private ab2Active = 0;
  private signalTrailMaskedTimer = 0;
  private vibrationSenseTimer = 0;
  private earthCoverTimer = 0;
  private earthCoverSpotId: string | null = null;
  private earthCoverMesh: THREE.Mesh | null = null;
  private consumables = { signalTonic: 0, quietCloth: 0, quietClothArmed: false };

  // Hiding & climbing
  private hidingSpot: HidingSpot | null = null;
  private hidingQuietSeconds = 0;
  private holdBreathProgress = 0.7;
  private holdBreathNeeded = false;
  private holdBreathSuccess = false;
  private climbCooldown = 0;
  private onWatchPlatform = false;

  // Interaction & objectives
  private interactHoldTime = 0;
  private interactHoldTargetId: string | null = null;
  private requiredLanterns = 3;
  private bankedCount = 0;
  private carriedLanterns: SoulLanternEntity[] = [];
  private carriedPeak = 0;
  private lanternPingTimer = 6.0;
  private huntActive = false;
  private possession = 0;
  private elapsedTime = 0;
  private capturesThisNight = 0;
  private captureSeqTimer = 0;
  private capturePendingLose = false;

  // Weather / ambiance
  private windAngleRad = 0.4;
  private windStrength = 0.55;
  private cloudDipTimer = 0;
  private subtitleState: { text: string; whisper?: string; dirArrow: string; distLabel: string; timer: number } | null = null;
  private statusBanner: { text: string; timer: number } | null = null;
  private tutorialStep = 0;
  private tutorialTimer = 0;

  // Loop
  private rafId = 0;
  private lastTimestamp = performance.now();
  private hudEmitAccum = 0;
  private previewTime = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = initialSettings;
    this.callbacks = callbacks;

    const isSoftwareGl = detectSoftwareWebGL();
    this.qualityGov = new QualityGovernor(isSoftwareGl);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1 * initialSettings.brightness;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5)
    );
    this.renderer.shadowMap.enabled = !isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050814);
    this.scene.fog = new THREE.FogExp2(0x060a18, 0.026);

    // Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      360
    );
    this.scene.add(this.camera);

    // Night lighting: cool blue-silver moon + hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0x283c66, 0x0b0f18, 0.68);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight(0x8fb4ff, 0.72);
    this.moonLight.position.set(35, 65, -25);
    this.moonLight.castShadow = !isSoftwareGl;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 5;
    this.moonLight.shadow.camera.far = 160;
    const d = 55;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0005;
    this.moonLight.shadow.normalBias = 0.02;
    this.scene.add(this.moonLight);

    // Player Torch SpotLight
    this.torchTarget = new THREE.Object3D();
    this.scene.add(this.torchTarget);
    this.torchLight = new THREE.SpotLight(0xfff1d6, 0, 36, Math.PI / 5.5, 0.48, 1.6);
    this.torchLight.target = this.torchTarget;
    this.scene.add(this.torchLight);

    // Left Sleeve subtle glow
    this.sleevePointLight = new THREE.PointLight(0x34d399, 0.5, 5, 2);
    this.scene.add(this.sleevePointLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.input = new InputManager();
    this.input.setCallbacks({
      onDisconnectPause: () => {
        if (this.screenState === 'playing') {
          this.callbacks.onPauseRequest();
        }
      },
      onPointerUnlockPause: () => {
        if (this.screenState === 'playing' && this.input.lastInput === 'keyboard') {
          this.callbacks.onPauseRequest();
        }
      },
    });

    // Procedural night atmosphere (starfield dome, moon, drifting wind leaves, Spirit Tower motes)
    this.atmosphere = createWorldAtmosphere();
    this.scene.add(this.atmosphere.group);

    // Post-processing pipeline (UnrealBloom + NightGrade + OutputPass; safe bypass on low/softwareGL)
    const initW = container.clientWidth || window.innerWidth;
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    this.postPipeline = new GraphicsPostPipeline(this.renderer, this.scene, this.camera, initW, initH);

    // Build initial vista world for preview/title backdrop
    this.rebuildWorldOnly('WIND-104');
    this.applyQualityProfile();

    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  public getInputManager(): InputManager {
    return this.input;
  }

  public updateSettings(s: GameSettings): void {
    this.settings = s;
    this.renderer.toneMappingExposure = 1.1 * s.brightness;
    audioSynth.applySettings(s);
    this.applyQualityProfile();
  }

  public setScreenState(state: ScreenState): void {
    this.screenState = state;
    if (state === 'paused') {
      audioSynth.setPaused(true);
      this.input.exitPointerLock();
      this.input.clearAllInputs();
    } else if (state === 'playing') {
      audioSynth.setPaused(false);
    } else {
      audioSynth.setPaused(false);
      this.input.exitPointerLock();
      if (state === 'title' || state === 'setup') {
        audioSynth.setMood('menu');
      } else if (state === 'preview') {
        audioSynth.setMood('night');
      }
    }
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.usedCameras.add(mode);
    if (this.playerRig && this.fpRig) {
      this.playerRig.root.visible = mode === 'third' && !this.hidingSpot;
      this.fpRig.root.visible = mode === 'first' && !this.hidingSpot;
    }
  }

  public toggleCameraMode(): void {
    this.setCameraMode(this.cameraMode === 'third' ? 'first' : 'third');
  }

  public lockPointerForPlay(): void {
    if (this.screenState === 'playing' && this.input.lastInput !== 'touch') {
      this.input.requestPointerLock(this.renderer.domElement);
    }
  }

  private applyQualityProfile(): void {
    const prof = this.qualityGov.getProfile(this.settings.quality);
    const scale = this.settings.resolutionScale;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const pixelRatio = this.qualityGov.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio, prof.pixelRatioCap) * scale;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = prof.shadowsEnabled && !this.qualityGov.isSoftwareGl;
    this.moonLight.castShadow = this.renderer.shadowMap.enabled;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.024 * prof.fogMultiplier;
    }
    this.postPipeline.setSize(w, h, pixelRatio);
    this.postPipeline.configure(prof.tier, this.qualityGov.isSoftwareGl, this.settings.flashingReduction);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.postPipeline.setSize(w, h, this.renderer.getPixelRatio());
  };

  private clearRunActors(): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      this.playerRig = null;
    }
    if (this.fpRig) {
      this.camera.remove(this.fpRig.root);
      this.fpRig = null;
    }
    if (this.kaelRig) {
      this.scene.remove(this.kaelRig.root);
      this.kaelRig = null;
    }
    for (const s of this.survivors) {
      this.scene.remove(s.rig.root);
    }
    this.survivors = [];
    if (this.flareMesh) {
      this.scene.remove(this.flareMesh);
      this.flareMesh = null;
    }
    if (this.flareLight) {
      this.scene.remove(this.flareLight);
      this.flareLight = null;
    }
    if (this.earthCoverMesh) {
      this.scene.remove(this.earthCoverMesh);
      this.earthCoverMesh = null;
    }
  }

  private rebuildWorldOnly(seed: string): void {
    if (this.world) {
      this.scene.remove(this.world.root);
      this.world.dispose();
    }
    const prof = this.qualityGov.getProfile(this.settings.quality);
    this.world = buildWindSettlement(seed, this.textures, prof.grassDensity);
    this.scene.add(this.world.root);
  }

  public startNight(config: RunConfig): void {
    this.runConfig = config;
    this.clearRunActors();
    this.rebuildWorldOnly(config.seed);

    const world = this.world!;
    const cp = config.checkpoint;

    // Player setup at Haven
    this.playerPos.copy(world.havenPos).add(new THREE.Vector3(0, 0, -1));
    this.playerVelY = 0;
    this.playerYaw = Math.PI;
    this.camYaw = Math.PI;
    this.camPitch = -0.15;
    this.cameraMode = config.cameraDefault;
    this.usedCameras = new Set([config.cameraDefault]);
    this.shoulderRight = true;
    this.camDistanceCurrent = this.settings.thirdPersonDist;

    this.stamina = 100;
    this.staminaLockTimer = 0;
    this.sprintToggleArmed = false;
    this.crouching = false;
    this.energy = 100;
    this.energyRegenDelay = 0;
    this.fatigue = 0;
    this.spiritRestLock = false;
    this.torchOn = false;
    this.torchAimed = false;
    this.ab1Cd = 0;
    this.ab1Active = 0;
    this.ab2Cd = 0;
    this.ab2Active = 0;
    this.signalTrailMaskedTimer = 0;
    this.vibrationSenseTimer = 0;
    this.earthCoverTimer = 0;
    this.earthCoverSpotId = null;
    this.consumables = { signalTonic: 0, quietCloth: 0, quietClothArmed: false };
    this.hidingSpot = null;
    this.hidingQuietSeconds = 0;
    this.holdBreathProgress = 0.7;
    this.holdBreathNeeded = false;
    this.holdBreathSuccess = false;
    this.onWatchPlatform = false;
    this.interactHoldTime = 0;
    this.interactHoldTargetId = null;

    this.requiredLanterns = cp ? cp.requiredLanterns : 3;
    this.bankedCount = cp ? cp.bankedCount : 0;
    this.carriedLanterns = [];
    this.carriedPeak = cp ? cp.carriedPeak : 0;
    this.lanternPingTimer = 6.0;
    this.huntActive = false;
    this.possession = 0;
    this.elapsedTime = cp ? cp.elapsedTime : 0;
    this.capturesThisNight = cp ? cp.capturesThisNight : 0;
    this.captureSeqTimer = 0;
    this.capturePendingLose = false;
    this.tutorialStep = cp ? 99 : 0;
    this.tutorialTimer = 0;

    // Restore checkpoint lanterns/relays if resuming
    if (cp) {
      for (const l of world.lanterns) {
        if (cp.bankedLanternIds.includes(l.id)) {
          l.state = 'banked';
          l.group.visible = false;
          if (l.light) l.light.intensity = 0;
        }
      }
      for (const r of world.relays) {
        if (cp.restoredRelayIds.includes(r.id)) {
          this.activateRelayVisuals(r, world);
        }
      }
      world.windmillUsed = cp.windmillUsed;
    }

    // Create Operative + FP left arm
    const skinToneIdx = config.skinTone ?? 0;
    this.playerRig = createOperativeModel(config.element, config.outfitVariant, config.hoodUp, skinToneIdx);
    this.scene.add(this.playerRig.root);
    this.fpRig = createFirstPersonArmRig(config.element, skinToneIdx);
    this.camera.add(this.fpRig.root);
    this.setCameraMode(this.cameraMode);

    const elemMeta = ELEMENTS[config.element];
    this.sleevePointLight.color.setHex(elemMeta.hex);

    // Create Kael
    this.kaelRig = createKaelModel();
    this.scene.add(this.kaelRig.root);
    this.kaelAI = createInitialKaelState(world);
    if (cp) {
      this.kaelAI.timesSpotted = cp.timesSpotted;
      this.kaelAI.closestApproach = cp.closestApproach;
    }

    // Create Survivors A & B
    const statusA = cp?.survivorStatuses['A'] || 'waiting';
    const statusB = cp?.survivorStatuses['B'] || 'trapped';

    const rigA = createSurvivorModel(0x2e4a3d);
    rigA.root.position.copy(world.survivorASpawn);
    if (statusA === 'rescued') rigA.root.visible = false;
    this.scene.add(rigA.root);

    const rigB = createSurvivorModel(0x4b3b2e);
    rigB.root.position.copy(world.survivorBSpawn);
    if (statusB === 'rescued') rigB.root.visible = false;
    this.scene.add(rigB.root);

    this.survivors = [
      {
        id: 'A',
        name: 'Scout Mara',
        pos: world.survivorASpawn.clone(),
        yaw: 0,
        status: statusA === 'following' ? 'waiting' : statusA,
        panicking: false,
        calmProgress: 0,
        panicSoundCooldown: 0,
        rig: rigA,
      },
      {
        id: 'B',
        name: 'Runner Tomas',
        pos: world.survivorBSpawn.clone(),
        yaw: 0,
        status: statusB === 'following' ? 'waiting' : statusB,
        panicking: false,
        calmProgress: 0,
        panicSoundCooldown: 0,
        rig: rigB,
      },
    ];

    this.setScreenState('playing');
    audioSynth.setMood('haven');
    this.showBanner('Night falls on the Wind Spoke. Recover 3 Soul Lanterns.', 4.5);
    this.persistCheckpoint();
  }

  private activateRelayVisuals(r: SettlementWorld['relays'][0], world: SettlementWorld): void {
    r.restored = true;
    r.coreMat.emissiveIntensity = 2.6;
    r.light.intensity = 2.2;
    for (const lamp of r.linkedLampLights) {
      lamp.intensity = 1.6;
    }
    world.havenRadius += 2.0;
    world.havenRingMesh.scale.setScalar(world.havenRadius / 4.0);
  }

  private showBanner(text: string, duration = 3.2): void {
    this.statusBanner = { text, timer: duration };
  }

  private persistCheckpoint(): void {
    if (!this.world || !this.kaelAI) return;
    const bankedIds = this.world.lanterns.filter((l) => l.state === 'banked').map((l) => l.id);
    const takenIds = this.world.lanterns
      .filter((l) => l.state === 'carried' || l.state === 'dropped')
      .map((l) => l.id);
    const restoredRelayIds = this.world.relays.filter((r) => r.restored).map((r) => r.id);
    const survivorStatuses: Record<string, 'waiting' | 'following' | 'rescued' | 'taken'> = {};
    for (const s of this.survivors) {
      survivorStatuses[s.id] = s.status === 'trapped' ? 'waiting' : s.status;
    }

    saveCheckpoint({
      seed: this.runConfig.seed,
      element: this.runConfig.element,
      outfitVariant: this.runConfig.outfitVariant,
      hoodUp: this.runConfig.hoodUp,
      skinTone: this.runConfig.skinTone ?? 0,
      difficulty: this.runConfig.difficulty,
      bankedCount: this.bankedCount,
      requiredLanterns: this.requiredLanterns,
      bankedLanternIds: bankedIds,
      takenLanternIds: takenIds,
      restoredRelayIds,
      survivorStatuses,
      windmillUsed: this.world.windmillUsed,
      elapsedTime: this.elapsedTime,
      timesSpotted: this.kaelAI.timesSpotted,
      closestApproach: this.kaelAI.closestApproach,
      capturesThisNight: this.capturesThisNight,
      carriedPeak: this.carriedPeak,
    });
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.08, Math.max(0.001, rawDt));

      this.qualityGov.recordFrame(dt, this.settings.quality, this.settings.fpsTarget);

      if (this.screenState === 'playing') {
        this.stepGameplay(dt);
      } else if (this.screenState === 'preview' || this.screenState === 'title' || this.screenState === 'setup') {
        this.stepVistaCamera(dt);
      }

      this.postPipeline.render(this.renderer, this.scene, this.camera);

      if (this.qualityGov.isSoftwareGl) {
        this.afterDraw(() => {
          this.rafId = requestAnimationFrame(tick);
        });
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          window.setTimeout(cb, 80);
        }
      };
      window.setTimeout(poll, 5);
    } else {
      window.setTimeout(cb, 80);
    }
  }

  private stepVistaCamera(dt: number): void {
    if (!this.world) return;
    this.previewTime += dt;
    this.world.windmillBlades.rotation.z += dt * 0.45;
    this.animateFlickerAndWind(dt);

    const angle = this.previewTime * 0.08;
    const radius = this.screenState === 'preview' ? 42 : 48;
    this.camera.position.set(
      Math.sin(angle) * radius,
      14 + Math.sin(this.previewTime * 0.25) * 2.5,
      Math.cos(angle) * radius + 8
    );
    this.camera.lookAt(0, 2.5, -4);
  }

  private animateFlickerAndWind(dt: number): void {
    if (!this.world) return;
    const t = performance.now() * 0.001;
    // Wind shifts slowly
    this.windAngleRad = Math.sin(t * 0.07) * 1.4 + 0.4;
    this.windStrength = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.23));

    // Moon cloud dip + world atmosphere update
    this.cloudDipTimer += dt;
    const cloudDip = 0.86 + 0.14 * Math.sin(this.cloudDipTimer * 0.18);
    this.moonLight.intensity = 0.72 * cloudDip;
    const prof = this.qualityGov.getProfile(this.settings.quality);
    this.atmosphere.update(dt, t, this.windAngleRad, this.windStrength, cloudDip, prof.particleDensity);

    // Street lamp flicker (dimmed if Kael near)
    const kaelDist = this.kaelAI ? this.kaelAI.pos.distanceTo(this.playerPos) : 99;
    const kaelFlickerBoost = kaelDist < 15 ? 0.55 : 0.12;
    for (let i = 0; i < this.world.flickerLamps.length; i++) {
      const l = this.world.flickerLamps[i];
      const n = Math.sin(t * 17 + i * 3.1) * Math.cos(t * 29);
      l.intensity = n > 0.7 - kaelFlickerBoost ? 0.2 : 1.15;
    }

    // Wind banners flutter
    for (const b of this.world.windBanners) {
      b.rotation.y = this.windAngleRad + Math.sin(t * 4.5) * 0.15;
      b.rotation.z = Math.sin(t * 3.2) * 0.08 * this.windStrength;
    }

    // Windmill speed
    const millSpeed = this.world.windmillActiveTimer > 0 ? 2.6 : 0.38;
    this.world.windmillBlades.rotation.z += dt * millSpeed;
    if (this.world.windmillActiveTimer > 0) {
      this.world.windmillActiveTimer = Math.max(0, this.world.windmillActiveTimer - dt);
    }

    // Open/close door animations
    for (const d of this.world.doors) {
      const targetRot = d.isOpen ? d.openRotY : d.closedRotY;
      d.pivot.rotation.y = THREE.MathUtils.damp(d.pivot.rotation.y, targetRot, 8, dt);
    }
  }

  private stepGameplay(dt: number): void {
    const world = this.world;
    const kael = this.kaelAI;
    const playerRig = this.playerRig;
    const kaelRig = this.kaelRig;
    if (!world || !kael || !playerRig || !kaelRig) return;

    const frame: UnifiedInputFrame = this.input.pollFrame(dt, this.settings);

    // Handle capture static transition sequence
    if (this.capturePendingLose) {
      this.captureSeqTimer += dt;
      this.emitHud(frame);
      if (this.captureSeqTimer >= 1.25) {
        this.capturePendingLose = false;
        this.finishRun(false);
      }
      return;
    }

    if (frame.pausePressed) {
      this.callbacks.onPauseRequest();
      return;
    }
    if (frame.quickSettingsPressed) {
      this.callbacks.onQuickSettingsRequest();
      return;
    }
    if (frame.perfHudPressed) {
      this.callbacks.onTogglePerfHud();
    }
    if (frame.cameraTogglePressed) {
      this.toggleCameraMode();
      audioSynth.playUiClick(520);
    }
    if (frame.swapShoulderPressed && this.cameraMode === 'third') {
      this.shoulderRight = !this.shoulderRight;
    }

    this.elapsedTime += dt;
    this.animateFlickerAndWind(dt);

    // Timers
    if (this.ab1Cd > 0) this.ab1Cd = Math.max(0, this.ab1Cd - dt);
    if (this.ab1Active > 0) this.ab1Active = Math.max(0, this.ab1Active - dt);
    if (this.ab2Cd > 0) this.ab2Cd = Math.max(0, this.ab2Cd - dt);
    if (this.ab2Active > 0) this.ab2Active = Math.max(0, this.ab2Active - dt);
    if (this.signalTrailMaskedTimer > 0) this.signalTrailMaskedTimer = Math.max(0, this.signalTrailMaskedTimer - dt);
    if (this.vibrationSenseTimer > 0) this.vibrationSenseTimer = Math.max(0, this.vibrationSenseTimer - dt);
    if (this.climbCooldown > 0) this.climbCooldown = Math.max(0, this.climbCooldown - dt);
    if (this.statusBanner) {
      this.statusBanner.timer -= dt;
      if (this.statusBanner.timer <= 0) this.statusBanner = null;
    }
    if (this.subtitleState) {
      this.subtitleState.timer -= dt;
      if (this.subtitleState.timer <= 0) this.subtitleState = null;
    }

    // Temporary Earth Cover crumble after 20s
    if (this.earthCoverTimer > 0) {
      this.earthCoverTimer -= dt;
      if (this.earthCoverTimer <= 0) {
        if (this.earthCoverMesh) {
          this.scene.remove(this.earthCoverMesh);
          this.earthCoverMesh = null;
        }
        if (this.earthCoverSpotId) {
          const idx = world.hidingSpots.findIndex((h) => h.id === this.earthCoverSpotId);
          if (idx >= 0) world.hidingSpots.splice(idx, 1);
          if (this.hidingSpot?.id === this.earthCoverSpotId) this.hidingSpot = null;
          this.earthCoverSpotId = null;
        }
      }
    }

    // Decoy Flare timer
    if (this.flareTimer > 0) {
      this.flareTimer -= dt;
      if (this.flareLight) {
        this.flareLight.intensity = 2.6 + Math.sin(this.elapsedTime * 24) * 0.5;
      }
      if (this.flareTimer <= 0) {
        if (this.flareMesh) { this.scene.remove(this.flareMesh); this.flareMesh = null; }
        if (this.flareLight) { this.scene.remove(this.flareLight); this.flareLight = null; }
      }
    }

    // Torch toggle & aim
    if (frame.torchPressed && !this.hidingSpot) {
      this.torchOn = !this.torchOn;
      audioSynth.playUiClick(this.torchOn ? 760 : 480);
    }
    this.torchAimed = frame.torchAimHeld && this.torchOn;

    // Consumables (1 = Signal Tonic, 2 = Quiet Cloth)
    if (frame.consumable1Pressed && this.consumables.signalTonic > 0) {
      this.consumables.signalTonic -= 1;
      this.energy = Math.min(100, this.energy + 40);
      this.fatigue = Math.max(0, this.fatigue - 20);
      if (this.fatigue < 60) this.spiritRestLock = false;
      this.showBanner('Signal Tonic used (+40 Energy)', 2.2);
      audioSynth.playUiClick(820);
    }
    if (frame.consumable2Pressed && this.consumables.quietCloth > 0 && !this.consumables.quietClothArmed) {
      this.consumables.quietCloth -= 1;
      this.consumables.quietClothArmed = true;
      this.showBanner('Quiet Cloth ready — next door/prop silent', 2.4);
      audioSynth.playUiClick(680);
    }

    // Camera look & zoom
    this.camYaw -= frame.lookDeltaX;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch - frame.lookDeltaY, -0.85, 0.72);
    if (Math.abs(frame.pinchZoomDelta) > 0.01) {
      if (this.cameraMode === 'third') {
        this.settings.thirdPersonDist = THREE.MathUtils.clamp(
          this.settings.thirdPersonDist + frame.pinchZoomDelta * 0.5,
          2.5,
          6.0
        );
      } else {
        this.settings.fov = THREE.MathUtils.clamp(this.settings.fov + frame.pinchZoomDelta * 4, 60, 90);
      }
    }

    // Energy & Fatigue regeneration + Spirit Consent lock
    if (this.energyRegenDelay > 0) {
      this.energyRegenDelay = Math.max(0, this.energyRegenDelay - dt);
    } else {
      this.energy = Math.min(100, this.energy + 6 * dt);
    }
    this.fatigue = Math.max(0, this.fatigue - 4.2 * dt);
    if (this.spiritRestLock && this.fatigue < 60) {
      this.spiritRestLock = false;
      this.showBanner('Your spirit is rested.', 2.0);
    }

    // Check if in Haven, Mist, Grass, Pond, Indoors
    const distHaven = this.playerPos.distanceTo(world.havenPos);
    const inHaven = distHaven <= world.havenRadius;
    const inMist = world.mistPatches.some((m) => this.playerPos.distanceTo(m.pos) <= m.radius);
    const inGrass = world.grassPatches.some((g) => this.playerPos.distanceTo(g.pos) <= g.radius);
    const inPond = Math.hypot(this.playerPos.x - world.pondZone.x, this.playerPos.z - world.pondZone.z) <= world.pondZone.radius;
    const inIndoors = world.indoorZones.some(
      (z) =>
        this.playerPos.x >= z.minX &&
        this.playerPos.x <= z.maxX &&
        this.playerPos.z >= z.minZ &&
        this.playerPos.z <= z.maxZ
    );

    // Drop Lantern
    if (frame.dropLanternPressed && !this.hidingSpot && this.carriedLanterns.length > 0) {
      const dropped = this.carriedLanterns.pop()!;
      dropped.state = 'dropped';
      dropped.pos.copy(this.playerPos);
      dropped.group.position.copy(this.playerPos);
      dropped.group.visible = true;
      if (dropped.light) dropped.light.intensity = 1.8;
      this.showBanner('Dropped Soul Lantern (glow remains visible)', 2.2);
      audioSynth.playUiClick(410);
    }

    // Crouch handling
    if (!this.hidingSpot) {
      if (this.settings.crouchMode === 'toggle') {
        if (frame.crouchTogglePressed) this.crouching = !this.crouching;
      } else {
        this.crouching = frame.crouchHeld;
      }
    }

    // Sprint handling (hold + L3 click-to-toggle + stationary arm)
    const moveMag = Math.hypot(frame.moveX, frame.moveY);
    if (frame.sprintTogglePressed) {
      this.sprintToggleArmed = !this.sprintToggleArmed;
    }
    const wantsSprint =
      !this.hidingSpot &&
      this.staminaLockTimer <= 0 &&
      (this.settings.sprintMode === 'hold'
        ? frame.sprintHeld
        : this.settings.sprintMode === 'toggle'
        ? this.sprintToggleArmed
        : frame.sprintHeld || this.sprintToggleArmed);

    if (this.sprintToggleArmed && moveMag < 0.08 && !frame.sprintTogglePressed && this.stamina < 99) {
      // Stop moving cancels active sprint toggle (unless freshly armed while stationary)
      if (this.footstepAccum > 0.01) this.sprintToggleArmed = false;
    }

    const actuallySprinting = wantsSprint && moveMag > 0.15 && !this.crouching && !this.torchAimed;
    if (actuallySprinting) {
      this.stamina = Math.max(0, this.stamina - 18 * dt);
      if (this.stamina <= 0) {
        this.staminaLockTimer = 2.0;
        this.sprintToggleArmed = false;
        this.showBanner('Exhausted — forced walk', 1.8);
      }
    } else {
      if (this.staminaLockTimer > 0) this.staminaLockTimer = Math.max(0, this.staminaLockTimer - dt);
      this.stamina = Math.min(100, this.stamina + 14 * dt);
    }

    // Movement speed calculation
    const elem = this.runConfig.element;
    const carryMult = Math.max(0.55, 1 - this.carriedLanterns.length * 0.12);
    let baseSpeed = 3.2; // walk default
    if (this.crouching) baseSpeed = 1.6;
    else if (actuallySprinting) baseSpeed = 6.4;
    else if (moveMag > 0.72 && !this.torchAimed) baseSpeed = 4.6; // run

    if (inPond) baseSpeed *= 0.72;
    const moveSpeed = baseSpeed * carryMult;

    let soundRadius = 0;
    let lightRadius = 0;
    let signalPingRadius = 0;

    // Player Movement or Hiding logic
    if (this.hidingSpot) {
      this.hidingQuietSeconds += dt;
      // Hold-breath minigame inside wardrobe when Kael is within 6m
      const kaelDist = kael.pos.distanceTo(this.playerPos);
      if (this.hidingSpot.type === 'wardrobe' && kaelDist <= 6.5) {
        this.holdBreathNeeded = true;
        if (this.settings.holdBreathTapMode) {
          if (frame.holdBreathPressed) {
            this.holdBreathProgress = Math.min(1, this.holdBreathProgress + 0.28);
          } else {
            this.holdBreathProgress = Math.max(0, this.holdBreathProgress - 0.25 * dt);
          }
        } else {
          if (frame.holdBreathHeld) {
            this.holdBreathProgress = Math.min(1, this.holdBreathProgress + 0.5 * dt);
          } else {
            this.holdBreathProgress = Math.max(0, this.holdBreathProgress - 0.45 * dt);
          }
        }
        this.holdBreathSuccess = this.holdBreathProgress > 0.25;
        if (this.holdBreathProgress <= 0.05) {
          soundRadius = Math.max(soundRadius, 12);
          this.showBanner('You gasped for air!', 1.6);
        }
      } else {
        this.holdBreathNeeded = false;
        this.holdBreathProgress = Math.min(1, this.holdBreathProgress + 0.4 * dt);
        this.holdBreathSuccess = true;
      }

      if (this.hidingQuietSeconds > 45) {
        // Gentle anti-infinite-camp pressure
        if (Math.floor(this.hidingQuietSeconds) === 46) {
          this.showBanner('He is listening to the quiet.', 3.0);
        }
        signalPingRadius = Math.max(signalPingRadius, 18);
      }

      // Exit hiding spot on interact
      if (frame.interactPressed) {
        this.exitHidingSpot();
      }
    } else {
      this.hidingQuietSeconds = 0;
      this.holdBreathNeeded = false;

      // Move vector relative to camera yaw
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      // Forward is (-sinY, -cosY)
      const worldMoveX = -sinY * frame.moveY + cosY * frame.moveX;
      const worldMoveZ = -cosY * frame.moveY - sinY * frame.moveX;

      if (moveMag > 0.08 && !this.onWatchPlatform) {
        const nx = this.playerPos.x + worldMoveX * moveSpeed * dt;
        const nz = this.playerPos.z + worldMoveZ * moveSpeed * dt;
        if (!collidesWithWorld(nx, this.playerPos.z, 0.34, world)) {
          this.playerPos.x = nx;
        }
        if (!collidesWithWorld(this.playerPos.x, nz, 0.34, world)) {
          this.playerPos.z = nz;
        }

        // Character turns toward movement (or faces camera when torch aimed)
        const targetYaw = this.torchAimed
          ? this.camYaw + Math.PI
          : Math.atan2(worldMoveX, worldMoveZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 11);

        // Footsteps & sound radius
        this.walkAnimPhase += dt * moveSpeed * 2.5;
        this.footstepAccum += dt * moveSpeed;
        if (this.footstepAccum >= 1.55) {
          this.footstepAccum = 0;
          const surf = inPond ? 'water' : inIndoors ? 'wood' : Math.abs(this.playerPos.x) < 4.5 ? 'stone' : 'grass';
          audioSynth.playFootstep(surf, Math.min(1, moveSpeed / 5));
          // Knock nearby props if sprinting close
          if (actuallySprinting) {
            for (const kp of world.knockProps) {
              if (!kp.knocked && kp.pos.distanceTo(this.playerPos) < 1.1) {
                kp.knocked = true;
                kp.mesh.rotation.z = 1.25;
                kp.mesh.position.y = 0.28;
                soundRadius = Math.max(soundRadius, 15);
                audioSynth.playPropKnock();
                this.showBanner('Knocked barrel! (15m noise)', 1.8);
              }
            }
          }
        }

        if (this.crouching) soundRadius = 3;
        else if (actuallySprinting) soundRadius = 18;
        else if (baseSpeed > 4.0) soundRadius = 12;
        else soundRadius = 7;

        // Surface modifiers
        if (inPond) soundRadius = Math.max(soundRadius, elem === 'water' ? 6 : 12);
        else if (inIndoors || Math.abs(this.playerPos.x) < 4.5) soundRadius *= 1.2;
        else if (inGrass) soundRadius *= 0.7;

        // Grass rustle masked by wind gusts
        if (inGrass && this.windStrength > 0.65) {
          soundRadius *= 0.5;
        }
      } else if (this.onWatchPlatform) {
        // Clamp player on 3.2m x 3.2m watch platform
        const wp = world.watchLadderTop;
        const nx = THREE.MathUtils.clamp(this.playerPos.x + worldMoveX * moveSpeed * dt, wp.x - 1.35, wp.x + 1.35);
        const nz = THREE.MathUtils.clamp(this.playerPos.z + worldMoveZ * moveSpeed * dt, wp.z - 1.35, wp.z + 1.35);
        this.playerPos.x = nx;
        this.playerPos.z = nz;
        this.playerPos.y = wp.y;
      }

      // Small hop (0.5m) for crates/ditch
      if (frame.hopPressed && this.playerPos.y <= (this.onWatchPlatform ? 3.31 : 0.01)) {
        this.playerVelY = 3.2;
      }
      if (this.playerVelY !== 0 || this.playerPos.y > (this.onWatchPlatform ? 3.3 : 0)) {
        const floorY = this.onWatchPlatform ? world.watchLadderTop.y : 0;
        this.playerPos.y += this.playerVelY * dt;
        this.playerVelY -= 12 * dt;
        if (this.playerPos.y <= floorY) {
          this.playerPos.y = floorY;
          if (this.playerVelY < -2.2 && elem !== 'wind') {
            soundRadius = Math.max(soundRadius, 9);
            audioSynth.playFootstep('stone', 0.9);
          }
          this.playerVelY = 0;
        }
      }

      // Abilities (Primary & Secondary)
      if (frame.ability1Pressed) {
        this.tryCastAbility(1, inGrass, world, kael, (r, ping) => {
          soundRadius = Math.max(soundRadius, r);
          signalPingRadius = Math.max(signalPingRadius, ping);
        });
      }
      if (frame.ability2Pressed) {
        this.tryCastAbility(2, inGrass, world, kael, (r, ping) => {
          soundRadius = Math.max(soundRadius, r);
          signalPingRadius = Math.max(signalPingRadius, ping);
        });
      }

      // Apply active ability effects
      if (elem === 'wind' && this.ab1Active > 0) soundRadius *= 0.2;
      if (elem === 'water' && this.ab1Active > 0) soundRadius *= 0.5;
      if (elem === 'fire' && this.ab1Active > 0) lightRadius = Math.max(lightRadius, 35);
    }

    // Carried lanterns stack penalties & 6s signal ping
    if (this.carriedLanterns.length > 0) {
      lightRadius = Math.max(lightRadius, 18 * this.carriedLanterns.length);
      soundRadius = Math.max(soundRadius, 4 + this.carriedLanterns.length * 2.5);
      this.lanternPingTimer -= dt;
      if (this.lanternPingTimer <= 0) {
        this.lanternPingTimer = 6.0;
        if (this.signalTrailMaskedTimer <= 0) {
          const pingR = 15 + (this.carriedLanterns.length - 1) * 5;
          signalPingRadius = Math.max(signalPingRadius, pingR);
          notifyKaelPing(kael, this.playerPos, pingR, 'signal', DIFFICULTIES[this.runConfig.difficulty]);
        }
      }
    }

    // Interactables handling (Doors, Lanterns, Relays, Survivors, Hiding Spots, Market Loot, Windmill Lever, Ladder, Burn Barrier, Haven Bank)
    this.handleInteractions(frame, dt, world, kael, inHaven, (sR, pR) => {
      soundRadius = Math.max(soundRadius, sR);
      signalPingRadius = Math.max(signalPingRadius, pR);
    });

    // Update Survivors A & B
    this.updateSurvivors(dt, world, kael);

    // Hunt Phase & Possession Meter
    const diffCfg = DIFFICULTIES[this.runConfig.difficulty];
    if (this.huntActive) {
      if (!inHaven) {
        const los = hasLineOfSight(kael.pos, this.playerPos, world);
        const canSeeApprox = los.clear && kael.pos.distanceTo(this.playerPos) < 28 && !this.hidingSpot;
        let fillRate = 100 / diffCfg.possessionSeconds;
        if (canSeeApprox) fillRate *= 1.65;
        else if (this.hidingSpot || (!this.torchOn && soundRadius < 5)) fillRate *= 0.55;
        this.possession = Math.min(100, this.possession + fillRate * dt);
      }
    }

    // Step Kael AI
    const kaelRes = stepKaelAI(
      kael,
      world,
      {
        dt,
        playerPos: this.playerPos,
        playerHiddenSpotId: this.hidingSpot?.id || null,
        playerHiddenType: this.hidingSpot?.type || null,
        playerCrouching: this.crouching,
        playerMoving: moveMag > 0.1 && !this.hidingSpot,
        playerTorchOn: this.torchOn && !this.hidingSpot,
        playerCarriedLanterns: this.carriedLanterns.length,
        playerInHaven: inHaven,
        playerInMist: inMist,
        playerInGrass: inGrass,
        soundRadius,
        lightRadius,
        windAngleRad: this.windAngleRad,
        windStrength: this.windStrength,
        windActiveMasking: world.windmillActiveTimer > 0,
        huntActive: this.huntActive,
        possessionFull: this.possession >= 100,
        difficulty: diffCfg,
        reducedScare: this.settings.jumpScareIntensity !== 'full',
      },
      this.holdBreathSuccess
    );

    if (kaelRes.openedDoor) {
      audioSynth.playDoorCreak(false);
    }
    if (kaelRes.voiceLineTriggered) {
      const dx = kael.pos.x - this.playerPos.x;
      const dz = kael.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const angleToKael = Math.atan2(dx, dz);
      let rel = angleToKael - (this.camYaw + Math.PI);
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      const pan = Math.sin(rel);
      audioSynth.playKaelVoice(kaelRes.voiceLineTriggered, kael.state, dist, pan);
      const dirArrow = Math.abs(rel) < 0.5 ? '▲' : Math.abs(rel) > 2.5 ? '▼' : rel > 0 ? '▶' : '◀';
      this.subtitleState = {
        text: kaelRes.voiceLineTriggered.demonText,
        whisper: kaelRes.voiceLineTriggered.humanWhisper,
        dirArrow,
        distLabel: dist < 16 ? 'Near' : 'Far',
        timer: 3.4,
      };
    }

    if (kaelRes.triggerCapture || this.possession >= 100) {
      this.triggerCaptureSequence();
      return;
    }

    // Update 3D Visuals: Player rig, Kael rig, Torch, Camera
    this.syncVisuals(dt, frame, moveMag, actuallySprinting, soundRadius, signalPingRadius, inHaven, inPond, world, kael);
    this.emitHud(frame, soundRadius, signalPingRadius, inHaven, inMist, inGrass, world);
  }

  private tryCastAbility(
    slot: 1 | 2,
    inGrass: boolean,
    world: SettlementWorld,
    kael: KaelControllerState,
    emitNoise: (sR: number, pR: number) => void
  ): void {
    const elem = this.runConfig.element;
    if (this.spiritRestLock) {
      this.showBanner('Your spirit needs rest (Fatigue lock)', 2.0);
      return;
    }
    if (slot === 1 && this.ab1Cd > 0) return;
    if (slot === 2 && this.ab2Cd > 0) return;

    const cost = slot === 1 ? (elem === 'water' || elem === 'earth' ? 25 : 20) : (elem === 'earth' ? 20 : 30);
    if (this.energy < cost) {
      this.showBanner('Not enough Sleeve energy', 1.6);
      return;
    }

    if (elem === 'fire' && inGrass) {
      this.showBanner('Fire refused — would ignite tall grass!', 2.2);
      return;
    }

    this.energy -= cost;
    this.energyRegenDelay = 2.0;
    this.fatigue = Math.min(100, this.fatigue + (slot === 1 ? 10 : 14));
    if (this.fatigue >= 100) {
      this.spiritRestLock = true;
      this.showBanner('Your spirit needs rest', 2.6);
    }

    audioSynth.playAbilityCast(elem);
    const diffCfg = DIFFICULTIES[this.runConfig.difficulty];
    let pingR = slot === 1 ? 20 : 35;

    if (elem === 'wind') {
      if (slot === 1) {
        this.ab1Cd = 14;
        this.ab1Active = 8;
        this.showBanner('Silent Steps active (8s)', 2.0);
      } else {
        this.ab2Cd = 12;
        const fwdX = -Math.sin(this.camYaw);
        const fwdZ = -Math.cos(this.camYaw);
        for (let step = 0; step < 12; step++) {
          const nx = this.playerPos.x + fwdX * 0.5;
          const nz = this.playerPos.z + fwdZ * 0.5;
          if (!collidesWithWorld(nx, nz, 0.36, world) && Math.hypot(nx - kael.pos.x, nz - kael.pos.z) > 1.5) {
            this.playerPos.x = nx;
            this.playerPos.z = nz;
          } else break;
        }
        const onGrass = world.grassPatches.some((g) => this.playerPos.distanceTo(g.pos) <= g.radius);
        if (!onGrass) emitNoise(12, pingR);
        this.showBanner('Gale Dash!', 1.5);
      }
    } else if (elem === 'water') {
      if (slot === 1) {
        this.ab1Cd = 16;
        this.ab1Active = 10;
        for (const s of this.survivors) {
          if (s.pos.distanceTo(this.playerPos) <= 6.5) s.panicking = false;
        }
        this.showBanner('Muffle Zone active (10s)', 2.0);
      } else {
        this.ab2Cd = 20;
        this.signalTrailMaskedTimer = 15;
        this.torchOn = false;
        this.showBanner('Douse + Wash: signal trail erased (15s)', 2.2);
      }
    } else if (elem === 'earth') {
      if (slot === 1) {
        this.ab1Cd = 22;
        const fwdX = -Math.sin(this.camYaw);
        const fwdZ = -Math.cos(this.camYaw);
        const coverPos = new THREE.Vector3(this.playerPos.x + fwdX * 1.8, 0, this.playerPos.z + fwdZ * 1.8);
        if (this.earthCoverMesh) this.scene.remove(this.earthCoverMesh);
        this.earthCoverMesh = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.6, 0.65),
          new THREE.MeshStandardMaterial({ color: 0x5c4328, roughness: 0.92 })
        );
        this.earthCoverMesh.position.set(coverPos.x, 0.8, coverPos.z);
        this.earthCoverMesh.rotation.y = this.camYaw;
        this.scene.add(this.earthCoverMesh);

        this.earthCoverSpotId = `earth_cover_${Date.now()}`;
        this.earthCoverTimer = 20;
        world.hidingSpots.push({
          id: this.earthCoverSpotId,
          type: 'earth_cover',
          label: 'Earth Cover',
          riskText: 'Temporary directional cover (20s)',
          pos: coverPos.clone(),
          peekPos: coverPos.clone().add(new THREE.Vector3(0, 1.0, 0)),
          peekYaw: this.camYaw,
          isIndoors: false,
          allowMultipleLanterns: true,
        });
        this.showBanner('Raised Earth Cover (20s)', 2.0);
      } else {
        this.ab2Cd = 14;
        this.vibrationSenseTimer = 6;
        this.showBanner('Vibration Sense active (6s)', 2.0);
      }
    } else if (elem === 'fire') {
      if (slot === 1) {
        this.ab1Cd = 16;
        this.ab1Active = 12;
        pingR = 55; // Large ping!
        this.showBanner('Sleeve Light blazing (55m signal ping!)', 2.4);
      } else {
        this.ab2Cd = 18;
        const fwdX = -Math.sin(this.camYaw);
        const fwdZ = -Math.cos(this.camYaw);
        this.flarePos.set(
          THREE.MathUtils.clamp(this.playerPos.x + fwdX * 14, -60, 60),
          0.2,
          THREE.MathUtils.clamp(this.playerPos.z + fwdZ * 14, -60, 60)
        );
        if (this.flareMesh) this.scene.remove(this.flareMesh);
        if (this.flareLight) this.scene.remove(this.flareLight);
        this.flareMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff6b35 })
        );
        this.flareMesh.position.copy(this.flarePos);
        this.flareLight = new THREE.PointLight(0xff5522, 3.0, 16, 2);
        this.flareLight.position.copy(this.flarePos).add(new THREE.Vector3(0, 0.5, 0));
        this.scene.add(this.flareMesh, this.flareLight);
        this.flareTimer = 8.0;
        // Large ping at flare landing point, NOT at player!
        notifyKaelPing(kael, this.flarePos, 55, 'light', diffCfg);
        this.showBanner('Decoy Flare thrown — Kael drawn to flare', 2.4);
        return;
      }
    }

    emitNoise(10, pingR);
    if (this.signalTrailMaskedTimer <= 0) {
      notifyKaelPing(kael, this.playerPos, pingR, 'signal', diffCfg);
    }
  }

  private enterHidingSpot(spot: HidingSpot): void {
    if (!spot.allowMultipleLanterns && this.carriedLanterns.length > 1) {
      this.showBanner('Too bright! Drop extra lanterns (max 1 inside wardrobe)', 2.4);
      return;
    }
    this.hidingSpot = spot;
    this.hidingQuietSeconds = 0;
    this.torchOn = false;

    // Check if Kael had line of sight at exact enter moment
    if (this.kaelAI && this.world) {
      const los = hasLineOfSight(this.kaelAI.pos, this.playerPos, this.world);
      if (los.clear && this.kaelAI.pos.distanceTo(this.playerPos) < 28) {
        this.kaelAI.seenEnterSpotId = spot.id;
        this.kaelAI.seenEnterSearchTimer = 3.5 + Math.random() * 2.0;
      }
    }

    if (this.playerRig) this.playerRig.root.visible = false;
    if (this.fpRig) this.fpRig.root.visible = false;
    audioSynth.playDoorCreak(true);
  }

  private exitHidingSpot(): void {
    if (!this.hidingSpot) return;
    this.hidingSpot = null;
    this.holdBreathNeeded = false;
    if (this.playerRig) this.playerRig.root.visible = this.cameraMode === 'third';
    if (this.fpRig) this.fpRig.root.visible = this.cameraMode === 'first';
    audioSynth.playDoorCreak(true);
  }

  private getNearestInteractable(world: SettlementWorld): {
    id: string;
    prompt: string;
    risk: string | null;
    holdDuration: number;
    action: () => void;
  } | null {
    if (this.hidingSpot) {
      return {
        id: 'exit_hide',
        prompt: `Exit ${this.hidingSpot.label}`,
        risk: this.hidingSpot.riskText,
        holdDuration: 0,
        action: () => this.exitHidingSpot(),
      };
    }

    const p = this.playerPos;

    // 1. Bank lanterns at Haven
    if (p.distanceTo(world.havenPos) <= world.havenRadius && this.carriedLanterns.length > 0) {
      return {
        id: 'bank_haven',
        prompt: `Bank ${this.carriedLanterns.length} Soul Lantern${this.carriedLanterns.length > 1 ? 's' : ''}`,
        risk: 'Frees souls & saves checkpoint',
        holdDuration: 0,
        action: () => this.bankCarriedLanterns(),
      };
    }

    // 2. Pick up Soul Lantern
    for (const l of world.lanterns) {
      if ((l.state === 'plinth' || l.state === 'dropped') && p.distanceTo(l.pos) < 2.3) {
        return {
          id: l.id,
          prompt: 'Take Soul Lantern',
          risk: 'Carry penalty: -12% speed, +glow, +signal ping',
          holdDuration: 0,
          action: () => this.pickUpLantern(l),
        };
      }
    }

    // 3. Survivors
    for (const s of this.survivors) {
      if (s.status === 'waiting' && p.distanceTo(s.pos) < 2.4) {
        return {
          id: `surv_${s.id}`,
          prompt: `Lead ${s.name}`,
          risk: 'Follows you · Calms near Water or Quiet',
          holdDuration: 0,
          action: () => {
            s.status = 'following';
            this.showBanner(`${s.name} is following you to the haven.`, 2.6);
            audioSynth.playUiClick(720);
          },
        };
      }
      if (s.status === 'trapped' && p.distanceTo(s.pos) < 2.6) {
        return {
          id: `free_${s.id}`,
          prompt: `Hold to Free ${s.name} (5s)`,
          risk: 'Loud beam creak halfway!',
          holdDuration: 5.0,
          action: () => {
            s.status = 'following';
            this.showBanner(`${s.name} freed! Escort to haven.`, 2.6);
            audioSynth.playPropKnock();
          },
        };
      }
      if (s.status === 'following' && s.panicking && p.distanceTo(s.pos) < 2.4) {
        return {
          id: `calm_${s.id}`,
          prompt: `Hold to Calm ${s.name} (3s)`,
          risk: 'Stops panic breathing noise',
          holdDuration: 3.0,
          action: () => {
            s.panicking = false;
            this.showBanner(`${s.name} calmed down.`, 2.0);
          },
        };
      }
    }

    // 4. Relays (4s hold)
    for (const r of world.relays) {
      if (!r.restored && p.distanceTo(r.pos) < 2.6) {
        return {
          id: r.id,
          prompt: 'Hold to Restore Relay (4s)',
          risk: 'Loud hum & bright pulse alerts Kael · Reveals lanterns',
          holdDuration: 4.0,
          action: () => {
            this.activateRelayVisuals(r, world);
            audioSynth.playRelayRestore();
            if (this.kaelAI) {
              notifyKaelPing(this.kaelAI, r.pos, 25, 'sound', DIFFICULTIES[this.runConfig.difficulty]);
            }
            this.showBanner('Relay restored! Lantern directions on Signal Meter.', 3.2);
            this.persistCheckpoint();
          },
        };
      }
    }

    // 5. Watch Post Ladder
    if (!this.onWatchPlatform && p.distanceTo(world.watchLadderBottom) < 2.0 && this.climbCooldown <= 0) {
      return {
        id: 'ladder_up',
        prompt: 'Climb Watch Post Ladder',
        risk: 'Audible climb · High vantage',
        holdDuration: 0,
        action: () => {
          this.onWatchPlatform = true;
          this.playerPos.copy(world.watchLadderTop);
          this.climbCooldown = 0.6;
          audioSynth.playFootstep('wood', 0.8);
        },
      };
    }
    if (this.onWatchPlatform && p.distanceTo(world.watchLadderTop) < 2.2 && this.climbCooldown <= 0) {
      return {
        id: 'ladder_down',
        prompt: 'Climb Down Ladder',
        risk: null,
        holdDuration: 0,
        action: () => {
          this.onWatchPlatform = false;
          this.playerPos.copy(world.watchLadderBottom);
          this.climbCooldown = 0.6;
          audioSynth.playFootstep('wood', 0.8);
        },
      };
    }

    // 6. Hiding Spots
    let bestHide: HidingSpot | null = null;
    let bestHideDist = 2.2;
    for (const h of world.hidingSpots) {
      if (h.type === 'tall_grass' || h.type === 'watch_roof') continue; // automatic crouch or ladder
      const d = p.distanceTo(h.pos);
      if (d < bestHideDist) {
        bestHideDist = d;
        bestHide = h;
      }
    }
    if (bestHide) {
      return {
        id: bestHide.id,
        prompt: `Hide in ${bestHide.label}`,
        risk: bestHide.riskText,
        holdDuration: 0,
        action: () => this.enterHidingSpot(bestHide!),
      };
    }

    // 7. Doors & Gates (Tap = fast creak, Hold = quiet open)
    for (const d of world.doors) {
      if (p.distanceTo(d.pos) < 2.2) {
        return {
          id: d.id,
          prompt: d.isOpen ? 'Close Door' : 'Open Door (Hold = Quiet)',
          risk: this.consumables.quietClothArmed ? 'Quiet Cloth active (Silent)' : 'Fast open makes creak noise',
          holdDuration: 0,
          action: () => {
            d.isOpen = !d.isOpen;
            const quiet = this.consumables.quietClothArmed;
            this.consumables.quietClothArmed = false;
            audioSynth.playDoorCreak(quiet);
            if (!quiet && this.kaelAI) {
              notifyKaelPing(this.kaelAI, d.pos, 9, 'sound', DIFFICULTIES[this.runConfig.difficulty]);
            }
          },
        };
      }
    }

    // 8. Market Stall Goods
    for (const ml of world.marketLoots) {
      if (!ml.searched && p.distanceTo(ml.pos) < 2.1) {
        return {
          id: ml.id,
          prompt: 'Search Stall Goods',
          risk: null,
          holdDuration: 0,
          action: () => {
            ml.searched = true;
            ml.mesh.visible = false;
            if (ml.reward === 'signalTonic' && this.consumables.signalTonic < 2) {
              this.consumables.signalTonic += 1;
              this.showBanner('Found Signal Tonic (Key 1)', 2.2);
            } else if (this.consumables.quietCloth < 1) {
              this.consumables.quietCloth += 1;
              this.showBanner('Found Quiet Cloth (Key 2)', 2.2);
            } else {
              this.energy = Math.min(100, this.energy + 25);
              this.showBanner('Recovered +25 Sleeve Energy', 2.0);
            }
            audioSynth.playUiClick(780);
          },
        };
      }
    }

    // 9. Windmill Lever
    if (!world.windmillUsed && p.distanceTo(world.windmillLeverPos) < 2.3) {
      return {
        id: 'windmill_lever',
        prompt: 'Pull Windmill Lever',
        risk: 'Loud 20s noise mask · Draws Kael here (once per night)',
        holdDuration: 0,
        action: () => {
          world.windmillUsed = true;
          world.windmillActiveTimer = 20;
          audioSynth.playRelayRestore();
          if (this.kaelAI) {
            notifyKaelPing(this.kaelAI, world.windmillLeverPos, 45, 'sound', DIFFICULTIES[this.runConfig.difficulty]);
          }
          this.showBanner('Windmill roaring! Footsteps masked for 20s.', 3.0);
        },
      };
    }

    // 10. Burnable Wooden Barriers (Fire passive only)
    for (const b of world.burnBarriers) {
      if (!b.burned && p.distanceTo(b.pos) < 2.4) {
        return {
          id: b.id,
          prompt: this.runConfig.element === 'fire' ? 'Burn Wooden Barrier' : 'Blocked Barrier (Fire Sleeve only)',
          risk: this.runConfig.element === 'fire' ? 'Opens shortcut · Loud burn noise' : null,
          holdDuration: 0,
          action: () => {
            if (this.runConfig.element !== 'fire') {
              this.showBanner('Only a Fire Sleeve can burn this barrier.', 2.0);
              return;
            }
            b.burned = true;
            b.mesh.visible = false;
            b.collider.blocksMove = false;
            audioSynth.playAbilityCast('fire');
            if (this.kaelAI) {
              notifyKaelPing(this.kaelAI, b.pos, 25, 'light', DIFFICULTIES[this.runConfig.difficulty]);
            }
            this.showBanner('Shortcut burned open!', 2.0);
          },
        };
      }
    }

    return null;
  }

  private handleInteractions(
    frame: UnifiedInputFrame,
    dt: number,
    world: SettlementWorld,
    kael: KaelControllerState,
    _inHaven: boolean,
    emitNoise: (sR: number, pR: number) => void
  ): void {
    const target = this.getNearestInteractable(world);
    if (!target) {
      this.interactHoldTime = 0;
      this.interactHoldTargetId = null;
      return;
    }

    if (target.holdDuration > 0) {
      if (frame.interactHeld) {
        if (this.interactHoldTargetId !== target.id) {
          this.interactHoldTargetId = target.id;
          this.interactHoldTime = 0;
        }
        const prevPct = this.interactHoldTime / target.holdDuration;
        this.interactHoldTime += dt;
        const nextPct = this.interactHoldTime / target.holdDuration;
        if (target.id.startsWith('free_') && prevPct < 0.5 && nextPct >= 0.5) {
          emitNoise(18, 0);
          notifyKaelPing(kael, this.playerPos, 18, 'sound', DIFFICULTIES[this.runConfig.difficulty]);
          audioSynth.playPropKnock();
          this.showBanner('Beam creaked loudly!', 1.8);
        }
        if (this.interactHoldTime >= target.holdDuration) {
          this.interactHoldTime = 0;
          this.interactHoldTargetId = null;
          target.action();
        }
      } else {
        this.interactHoldTime = 0;
        this.interactHoldTargetId = null;
      }
    } else if (frame.interactPressed) {
      target.action();
    }
  }

  private pickUpLantern(l: SoulLanternEntity): void {
    l.state = 'carried';
    l.group.visible = false;
    if (l.light) l.light.intensity = 0;
    this.carriedLanterns.push(l);
    this.carriedPeak = Math.max(this.carriedPeak, this.carriedLanterns.length);
    audioSynth.playLanternPickup();

    // Check if this triggers The Hunt (picking up final required lantern when rest banked)
    if (!this.huntActive && this.bankedCount + this.carriedLanterns.length >= this.requiredLanterns) {
      this.triggerHuntPhase();
    } else {
      this.showBanner(`Carrying ${this.carriedLanterns.length} Soul Lantern — slower & brighter!`, 2.8);
    }
  }

  private bankCarriedLanterns(): void {
    const count = this.carriedLanterns.length;
    if (count === 0) return;
    for (const l of this.carriedLanterns) {
      l.state = 'banked';
    }
    this.carriedLanterns = [];
    this.bankedCount += count;
    audioSynth.playLanternBank();

    if (this.bankedCount >= this.requiredLanterns) {
      this.finishRun(true);
      return;
    }

    // Also rescue any following survivors automatically inside haven
    this.rescueFollowingSurvivorsInHaven();
    this.persistCheckpoint();
    this.showBanner(`Souls freed (${this.bankedCount}/${this.requiredLanterns}). Checkpoint saved.`, 3.0);
  }

  private triggerHuntPhase(): void {
    if (this.huntActive) return;
    this.huntActive = true;
    this.showBanner('THE HUNT BEGINS — Return to the Haven!', 4.0);
    if (this.kaelAI) {
      this.kaelAI.state = 'STALKING';
      this.kaelAI.investigateTarget = this.playerPos.clone();
      this.kaelAI.investigateTimer = 6;
    }
  }

  private rescueFollowingSurvivorsInHaven(): void {
    if (!this.world) return;
    for (const s of this.survivors) {
      if (s.status === 'following' && s.pos.distanceTo(this.world.havenPos) <= this.world.havenRadius + 1.0) {
        s.status = 'rescued';
        s.panicking = false;
        s.rig.root.visible = false;
        audioSynth.playLanternBank();
        this.showBanner(`${s.name} safely reached the Haven!`, 2.6);
      }
    }
  }

  private updateSurvivors(dt: number, world: SettlementWorld, kael: KaelControllerState): void {
    const diffCfg = DIFFICULTIES[this.runConfig.difficulty];
    const inHaven = this.playerPos.distanceTo(world.havenPos) <= world.havenRadius;
    if (inHaven) this.rescueFollowingSurvivorsInHaven();

    for (const s of this.survivors) {
      if (s.status === 'rescued' || s.status === 'taken') continue;

      if (s.status === 'following') {
        const kaelDist = s.pos.distanceTo(kael.pos);
        const muffleProtected = this.runConfig.element === 'water' && this.ab1Active > 0;
        if (kaelDist < diffCfg.survivorPanicRange && !muffleProtected) {
          s.panicking = true;
          s.panicSoundCooldown -= dt;
          if (s.panicSoundCooldown <= 0) {
            s.panicSoundCooldown = 2.6;
            audioSynth.playSurvivorPanic(0);
            notifyKaelPing(kael, s.pos, 14, 'sound', diffCfg);
          }
        } else if (kaelDist > diffCfg.survivorPanicRange + 4) {
          s.panicking = false;
        }

        const speed = s.id === 'A' ? 2.2 : 1.8;
        const target = this.playerPos.clone().add(new THREE.Vector3(s.id === 'A' ? -1.1 : 1.1, 0, 1.1));
        const d = s.pos.distanceTo(target);
        if (d > 1.5) {
          _vec3A.copy(target).sub(s.pos).setY(0).normalize();
          const nx = s.pos.x + _vec3A.x * speed * dt;
          const nz = s.pos.z + _vec3A.z * speed * dt;
          if (!collidesWithWorld(nx, nz, 0.3, world)) {
            s.pos.set(nx, 0, nz);
          }
          s.yaw = Math.atan2(_vec3A.x, _vec3A.z);
        }
        s.rig.root.position.copy(s.pos);
        s.rig.root.rotation.y = s.yaw;
        s.rig.bodyPivot.scale.y = this.crouching ? 0.65 : 1.0;

        // Kael takes survivor soul if he reaches them (no gore — soul lantern created)
        if (kaelDist < 1.5 && s.pos.distanceTo(world.havenPos) > world.havenRadius) {
          s.status = 'taken';
          s.panicking = false;
          s.rig.bodyPivot.rotation.x = Math.PI / 2;
          s.rig.bodyPivot.position.y = 0.25;
          (s.rig.soulOrb.material as THREE.MeshBasicMaterial).opacity = 0.9;
          if (this.requiredLanterns < 5) {
            this.requiredLanterns += 1;
            this.spawnExtraSoulLantern(s.pos, world);
          }
          this.showBanner(`Kael took ${s.name}'s soul into a new lantern!`, 3.4);
        }
      }
    }
  }

  private spawnExtraSoulLantern(pos: THREE.Vector3, world: SettlementWorld): void {
    const lg = new THREE.Group();
    lg.position.copy(pos);
    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0x0b0e16, roughness: 0.25, metalness: 0.75 })
    );
    cage.position.y = 0.45;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff3d6 })
    );
    orb.position.y = 0.45;
    lg.add(cage, orb);
    world.root.add(lg);
    world.lanterns.push({
      id: `lantern_taken_${world.lanterns.length}`,
      homePos: pos.clone(),
      pos: pos.clone(),
      state: 'dropped',
      group: lg,
      light: null,
    });
  }

  private triggerCaptureSequence(): void {
    this.capturesThisNight += 1;
    this.capturePendingLose = true;
    this.captureSeqTimer = 0;
    const reduced = this.settings.jumpScareIntensity !== 'full';
    audioSynth.playCaptureSwell(reduced);
    if (!reduced) {
      this.shakeTimer = 0.7;
      this.shakeStrength = 0.18;
    }
    this.persistCheckpoint();
  }

  private finishRun(won: boolean): void {
    this.input.exitPointerLock();
    audioSynth.playResultsSting(won);

    const progress = loadProgress();
    const survivorsRescued = this.survivors.filter((s) => s.status === 'rescued').length;
    const survivorsTaken = this.survivors.filter((s) => s.status === 'taken').length;
    const survivorsLeft = 2 - survivorsRescued - survivorsTaken;
    const relaysRestored = this.world ? this.world.relays.filter((r) => r.restored).length : 0;

    let newlyUnlockedFragment: CipherFragment | null = null;
    const newlyEarnedAchievements: AchievementDef[] = [];

    if (won) {
      progress.nightsCompleted += 1;
      progress.survivorsRescuedTotal += survivorsRescued;
      progress.checkpoint = null;

      // Unlock next Cipher Fragment in order
      const nextFrag = CIPHER_FRAGMENTS.find((f) => !progress.unlockedFragments.includes(f.id));
      if (nextFrag) {
        progress.unlockedFragments.push(nextFrag.id);
        newlyUnlockedFragment = nextFrag;
      }

      const prevBest = progress.bestByDifficulty[this.runConfig.difficulty];
      if (!prevBest || this.elapsedTime < prevBest.bestTime) {
        progress.bestByDifficulty[this.runConfig.difficulty] = {
          bestTime: this.elapsedTime,
          mostSouls: this.bankedCount,
        };
      }

      if (!progress.seedHistory.includes(this.runConfig.seed)) {
        progress.seedHistory = [this.runConfig.seed, ...progress.seedHistory].slice(0, 12);
      }

      const earn = (id: string) => {
        if (!progress.achievements.includes(id)) {
          progress.achievements.push(id);
          const def = ACHIEVEMENTS.find((a) => a.id === id);
          if (def) newlyEarnedAchievements.push(def);
        }
      };
      earn('first_soul');
      if (this.kaelAI && this.kaelAI.timesSpotted === 0) earn('ghost_night');
      if (this.carriedPeak >= 3) earn('greed');
      if (survivorsRescued >= 2) earn('shepherd');
      if (relaysRestored >= 2) earn('relay_runner');
      if (this.runConfig.difficulty === 'descent') earn('descent_clear');

      saveProgress(progress);
    }

    const cameraUsed: CameraMode | 'both' =
      this.usedCameras.size > 1 ? 'both' : this.cameraMode;

    const results: RunResults = {
      won,
      seed: this.runConfig.seed,
      element: this.runConfig.element,
      difficulty: this.runConfig.difficulty,
      cameraUsed,
      soulsFreed: this.bankedCount,
      requiredLanterns: this.requiredLanterns,
      survivorsRescued,
      survivorsLeft,
      survivorsTaken,
      relaysRestored,
      elapsedTime: this.elapsedTime,
      timesSpotted: this.kaelAI?.timesSpotted || 0,
      closestApproach: Math.round((this.kaelAI?.closestApproach || 99) * 10) / 10,
      capturesThisNight: this.capturesThisNight,
      newlyUnlockedFragment,
      newlyEarnedAchievements,
    };

    this.setScreenState(won ? 'results_win' : 'results_lose');
    this.callbacks.onRunComplete(results);
  }

  private syncVisuals(
    dt: number,
    frame: UnifiedInputFrame,
    moveMag: number,
    sprinting: boolean,
    soundRadius: number,
    _signalPing: number,
    inHaven: boolean,
    inPond: boolean,
    world: SettlementWorld,
    kael: KaelControllerState
  ): void {
    const rig = this.playerRig!;
    const fp = this.fpRig!;
    const kaelRig = this.kaelRig!;

    // Update Player Rig
    rig.root.position.copy(this.playerPos);
    rig.root.rotation.y = this.playerYaw;
    rig.bodyPivot.position.y = this.crouching ? -0.35 : 0;
    rig.bodyPivot.scale.y = this.crouching ? 0.78 : 1.0;

    const swing = moveMag > 0.1 ? Math.sin(this.walkAnimPhase) * (sprinting ? 0.65 : 0.4) : 0;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.7;
    rig.rightArm.rotation.x = this.torchOn ? -1.15 : swing * 0.7;

    // Backpack lantern slots
    rig.backpackLanternSlots.forEach((slot, i) => {
      slot.visible = i < this.carriedLanterns.length;
    });

    // Sleeve emissive pulse
    const sleeveBright = this.ab1Active > 0 || this.ab2Active > 0 ? 2.2 : 0.65 + (this.carriedLanterns.length * 0.25);
    rig.sleeveMat.emissiveIntensity = sleeveBright;
    fp.sleeveMat.emissiveIntensity = sleeveBright;
    this.sleevePointLight.position.copy(this.playerPos).add(new THREE.Vector3(0, 1.15, 0));
    this.sleevePointLight.intensity = this.ab1Active > 0 && this.runConfig.element === 'fire' ? 3.2 : 0.45;
    this.sleevePointLight.distance = this.ab1Active > 0 && this.runConfig.element === 'fire' ? 14 : 4.5;

    // First-person lantern glow strip
    (fp.lanternGlowStrip.material as THREE.MeshBasicMaterial).opacity =
      this.carriedLanterns.length > 0 ? 0.18 * this.carriedLanterns.length : 0;

    // Update Kael Rig
    kaelRig.root.position.copy(kael.pos);
    kaelRig.root.rotation.y = kael.yaw;
    const kaelSpeedAnim = kael.state === 'HUNTING' ? 9 : 4.5;
    const kaelSwing = Math.sin(this.elapsedTime * kaelSpeedAnim) * 0.45;
    kaelRig.leftLeg.rotation.x = kaelSwing;
    kaelRig.rightLeg.rotation.x = -kaelSwing;
    kaelRig.eyeLight.intensity = kael.state === 'HUNTING' ? 2.5 : 1.2;
    kaelRig.auraPoints.rotation.y += dt * 0.9;

    // Camera positioning (Third-Person default vs First-Person optional vs Hiding Peek)
    const targetFov =
      (this.cameraMode === 'third' ? 62 : this.settings.fov) +
      (sprinting && !this.settings.reduceMotion ? 4 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 8, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.hidingSpot) {
      // Hiding Peek Camera
      const leanOffset = frame.leanInput * 0.28;
      this.camera.position.copy(this.hidingSpot.peekPos);
      this.camera.position.x += Math.cos(this.camYaw) * leanOffset;
      this.camera.position.z -= Math.sin(this.camYaw) * leanOffset;
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.camYaw;
      this.camera.rotation.x = this.camPitch;
      this.camera.rotation.z = -frame.leanInput * 0.06;
    } else if (this.cameraMode === 'first') {
      const eyeH = this.crouching ? 1.05 : 1.65;
      let bobY = 0;
      if (this.settings.headBob && !this.settings.reduceMotion && moveMag > 0.1) {
        this.headBobPhase += dt * (sprinting ? 14 : 9);
        bobY = Math.sin(this.headBobPhase) * 0.045;
      }
      const leanX = frame.leanInput * 0.35;
      this.camera.position.set(
        this.playerPos.x + Math.cos(this.camYaw) * leanX,
        this.playerPos.y + eyeH + bobY,
        this.playerPos.z - Math.sin(this.camYaw) * leanX
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.camYaw;
      this.camera.rotation.x = this.camPitch;
      this.camera.rotation.z = -frame.leanInput * 0.08;
    } else {
      // Third-Person Over-Shoulder Camera with wall collision pull-in
      const targetHeight = this.crouching ? 1.15 : 1.65;
      const shoulderSide = this.shoulderRight ? 1 : -1;
      const shoulderOffset = 0.55 * shoulderSide + frame.leanInput * 0.35;

      const anchor = _vec3A.set(
        this.playerPos.x + Math.cos(this.camYaw) * shoulderOffset,
        this.playerPos.y + targetHeight,
        this.playerPos.z - Math.sin(this.camYaw) * shoulderOffset
      );

      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const cosP = Math.cos(this.camPitch);
      const sinP = Math.sin(this.camPitch);
      // Camera sits behind player along (+sinY * cosP, -sinP, +cosY * cosP)
      const camDir = _vec3B.set(sinY * cosP, -sinP, cosY * cosP).normalize();

      let desiredDist = this.settings.thirdPersonDist;
      _raycaster.set(anchor, camDir);
      _raycaster.far = desiredDist;
      const hits = _raycaster.intersectObjects(world.root.children, true);
      if (hits.length > 0 && hits[0].distance < desiredDist) {
        desiredDist = Math.max(0.75, hits[0].distance - 0.25);
      }
      this.camDistanceCurrent = THREE.MathUtils.damp(this.camDistanceCurrent, desiredDist, 14, dt);

      this.camera.position.copy(anchor).addScaledVector(camDir, this.camDistanceCurrent);
      this.camera.position.y = Math.max(0.35, this.camera.position.y);
      this.camera.lookAt(
        anchor.x - sinY * 6,
        anchor.y + sinP * 6,
        anchor.z - cosY * 6
      );
    }

    // Screen shake (disabled under Reduce Motion)
    if (this.shakeTimer > 0 && !this.settings.reduceMotion && this.settings.screenShake > 0) {
      this.shakeTimer -= dt;
      const s = this.shakeStrength * this.settings.screenShake;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }

    // Torch positioning
    if (this.torchOn && !this.hidingSpot) {
      this.torchLight.intensity = 3.2;
      this.torchLight.angle = this.torchAimed ? Math.PI / 8.5 : Math.PI / 5.2;
      this.torchLight.position.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);
      this.torchTarget.position.set(
        this.playerPos.x - Math.sin(this.camYaw) * 10,
        this.playerPos.y + 1.3 + Math.sin(this.camPitch) * 6,
        this.playerPos.z - Math.cos(this.camYaw) * 10
      );
    } else {
      this.torchLight.intensity = 0;
    }

    // Audio & Rumble proximity
    const kaelDist = kael.pos.distanceTo(this.playerPos);
    const hbIntensity = Math.max(0, Math.min(1, 1 - (kaelDist - 5) / 28));
    const hbBpm = THREE.MathUtils.lerp(50, 130, hbIntensity);
    audioSynth.updateGameplay(
      dt,
      kaelDist,
      kael.state,
      this.windStrength,
      inHaven,
      inPond,
      hbBpm,
      hbIntensity
    );
    if (kaelDist < 22) {
      this.input.pulseRumble(dt, hbIntensity * 0.85, this.settings);
    }
  }

  private emitHud(
    frame: UnifiedInputFrame,
    soundRadius = 0,
    signalPing = 0,
    inHaven = false,
    inMist = false,
    inGrass = false,
    world = this.world
  ): void {
    this.hudEmitAccum += 0.016;
    if (this.hudEmitAccum < 0.05 && !this.capturePendingLose) return;
    this.hudEmitAccum = 0;

    if (!world || !this.kaelAI) return;
    const kael = this.kaelAI;
    const kaelDist = kael.pos.distanceTo(this.playerPos);

    // Concealment status
    let concealment: ConcealmentState = 'exposed';
    if (inHaven || (this.hidingSpot && (this.hidingSpot.type !== 'wardrobe' || this.carriedLanterns.length <= 1))) {
      concealment = 'hidden';
    } else if (
      this.crouching &&
      !this.torchOn &&
      this.carriedLanterns.length === 0 &&
      (inGrass || inMist || this.runConfig.element === 'earth')
    ) {
      concealment = 'partial';
    }

    // Signal level (0..100)
    const rawSignal = Math.min(
      100,
      Math.round(
        this.carriedLanterns.length * 24 +
          (this.torchOn ? 16 : 0) +
          (soundRadius > 10 ? 22 : soundRadius > 4 ? 10 : 0) +
          (signalPing > 0 ? 30 : 0)
      )
    );
    const signalLevel = this.signalTrailMaskedTimer > 0 ? Math.round(rawSignal * 0.25) : rawSignal;

    // Relative bearing helper (-180 .. +180 deg)
    const relDegTo = (target: THREE.Vector3): number => {
      const dx = target.x - this.playerPos.x;
      const dz = target.z - this.playerPos.z;
      const worldAngle = Math.atan2(-dx, -dz);
      let deg = THREE.MathUtils.radToDeg(worldAngle - this.camYaw);
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      return deg;
    };

    // Directional ticks when relays restored, for dropped lanterns, or Earth Vibration Sense
    const revealedTicks: HudSnapshot['revealedTicks'] = [];
    const relaysRestored = world.relays.filter((r) => r.restored).length;
    if (this.settings.objectiveMarkers) {
      if (this.huntActive || this.carriedLanterns.length > 0) {
        revealedTicks.push({
          id: 'haven_tick',
          kind: 'haven',
          relDeg: relDegTo(world.havenPos),
          dist: Math.round(this.playerPos.distanceTo(world.havenPos)),
        });
      }
      for (const l of world.lanterns) {
        if (l.state === 'dropped' || (l.state === 'plinth' && relaysRestored > 0)) {
          revealedTicks.push({
            id: l.id,
            kind: l.state === 'dropped' ? 'dropped' : 'lantern',
            relDeg: relDegTo(l.pos),
            dist: Math.round(this.playerPos.distanceTo(l.pos)),
          });
        }
      }
      if (this.vibrationSenseTimer > 0) {
        revealedTicks.push({
          id: 'kael_ripple',
          kind: 'kael_ripple',
          relDeg: relDegTo(kael.pos),
          dist: Math.round(kaelDist),
        });
      }
    }

    const nearest = this.getNearestInteractable(world);
    const holdPct =
      nearest && nearest.holdDuration > 0 && this.interactHoldTargetId === nearest.id
        ? Math.min(1, this.interactHoldTime / nearest.holdDuration)
        : 0;

    // Tutorial progression hints (non-intrusive, skippable)
    let tutorialHint: string | null = null;
    if (this.tutorialStep === 0 && this.elapsedTime > 1) {
      tutorialHint = 'Explore the darkened Wind settlement. Torch light attracts Kael up to 30m.';
      if (this.elapsedTime > 8) this.tutorialStep = 1;
    } else if (this.tutorialStep === 1 && this.carriedLanterns.length > 0) {
      tutorialHint = 'Each carried Soul Lantern slows you 12% and pings your Sleeve signal every 6s.';
      this.tutorialTimer += 0.05;
      if (this.tutorialTimer > 6) this.tutorialStep = 2;
    } else if (this.tutorialStep === 2 && kael.alertSense !== 'none') {
      tutorialHint = 'Watch the top-center sense icon (Ear / Eye / Signal) to know how Kael detected you.';
      this.tutorialTimer += 0.05;
      if (this.tutorialTimer > 12) this.tutorialStep = 3;
    }

    const hbIntensity = Math.max(0, Math.min(1, 1 - (kaelDist - 5) / 28));
    const hbBpm = Math.round(THREE.MathUtils.lerp(50, 130, hbIntensity));

    const objectiveText = this.huntActive
      ? 'THE HUNT: Escape to Haven and bank the final Soul Lantern!'
      : `Recover ${this.requiredLanterns} Soul Lanterns (${this.bankedCount}/${this.requiredLanterns} banked)`;

    const elemMeta = ELEMENTS[this.runConfig.element];
    void elemMeta;

    const snapshot: HudSnapshot = {
      objectiveText,
      lanternsBanked: this.bankedCount,
      lanternsCarried: this.carriedLanterns.length,
      lanternsTotal: this.requiredLanterns,
      relaysRestored,
      relaysTotal: world.relays.length,
      survivorsRescued: this.survivors.filter((s) => s.status === 'rescued').length,
      survivorsFollowing: this.survivors.filter((s) => s.status === 'following').length,
      survivorsTaken: this.survivors.filter((s) => s.status === 'taken').length,
      survivorPanic: this.survivors.some((s) => s.panicking),
      stamina: Math.round(this.stamina),
      staminaLocked: this.staminaLockTimer > 0,
      energy: Math.round(this.energy),
      fatigue: Math.round(this.fatigue),
      spiritRestLock: this.spiritRestLock,
      signalLevel,
      signalTrailMasked: this.signalTrailMaskedTimer > 0,
      possession: Math.round(this.possession),
      huntActive: this.huntActive,
      kaelState: kael.state,
      kaelEyeFill: kael.eyeFill,
      kaelAlertSense: kael.alertSense as KaelSense,
      kaelDistance: Math.round(kaelDist),
      kaelBearingDeg: relDegTo(kael.pos),
      concealment,
      inHaven,
      torchOn: this.torchOn,
      torchAimed: this.torchAimed,
      cameraMode: this.cameraMode,
      shoulderSide: this.shoulderRight ? 'right' : 'left',
      hidingType: this.hidingSpot ? (this.hidingSpot.type as HidingType) : null,
      holdBreathNeeded: this.holdBreathNeeded,
      holdBreathProgress: this.holdBreathProgress,
      holdBreathWarning: this.holdBreathNeeded && this.holdBreathProgress < 0.35,
      hidingQuietSeconds: this.hidingQuietSeconds,
      interactPrompt: nearest?.prompt || null,
      interactRisk: nearest?.risk || null,
      interactHoldProgress: holdPct,
      ability1Cooldown: Math.ceil(this.ab1Cd),
      ability1MaxCooldown: 16,
      ability1Active: Math.ceil(this.ab1Active),
      ability2Cooldown: Math.ceil(this.ab2Cd),
      ability2MaxCooldown: 20,
      ability2Active: Math.ceil(this.ab2Active),
      consumables: { ...this.consumables },
      windAngleDeg: Math.round(THREE.MathUtils.radToDeg(this.windAngleRad)),
      windStrength: this.windStrength,
      subtitle: this.subtitleState
        ? {
            text: this.subtitleState.text,
            whisper: this.subtitleState.whisper,
            dirArrow: this.subtitleState.dirArrow,
            distLabel: this.subtitleState.distLabel,
          }
        : null,
      tutorialHint,
      statusBanner: this.statusBanner?.text || null,
      heartbeatRateBpm: hbBpm,
      heartbeatIntensity: hbIntensity,
      captureCorruption: this.capturePendingLose ? Math.min(1, this.captureSeqTimer / 1.1) : 0,
      revealedTicks,
      elapsedMinutes: Math.floor(this.elapsedTime / 60),
      elapsedSeconds: Math.floor(this.elapsedTime % 60),
      gamepadConnected: frame.gamepadConnected,
      gamepadBrand: frame.gamepadBrand,
      lastInput: frame.lastInput,
      perfStats: this.qualityGov.getStats(),
    };

    this.callbacks.onHudUpdate(snapshot);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.input.dispose();
    if (this.world) this.world.dispose();
    this.atmosphere.dispose();
    this.postPipeline.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
