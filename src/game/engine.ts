import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AREAS,
  FISH_SPECIES,
  FRENZY_SPOTS,
  MAX_TOOL_LEVEL,
  METEOR_SPOTS,
  NPC_ORDERS,
  ROD_UPGRADE_COSTS,
  STARDUST_COIN_RATE,
  WATER_TRAUMA_LINES,
} from './data';
import { GAME_TEXTS, formatText } from './textStore';
import {
  ActiveEventInfo,
  ActiveModal,
  AreaId,
  CameraMode,
  CaughtFishItem,
  CutsceneState,
  DEFAULT_GAME_SETTINGS,
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_POST_PROCESS_SETTINGS,
  DialogChoice,
  DialogState,
  FeedbackDelta,
  FishRarity,
  FishSpecies,
  FishingHabitat,
  FishingState,
  GameSettings,
  GameSnapshot,
  RewardPopupState,
} from './types';
import { cozyAudio } from './audio';
import { IntroSceneHandle, createIntroCutsceneScene } from './introScene';
import { AtmospherePostPipeline } from './postprocessing';
import { BurstVfxSystem } from './vfx';
import {
  AREA5_CENTER,
  CAVE_CENTER,
  CAVE_INTERIOR_CENTER,
  CAVE_INTERIOR_RADIUS,
  LAKES,
  LIGHTHOUSE_BASE_Y,
  LIGHTHOUSE_CENTER,
  LIGHTHOUSE_FLOOR3_Y,
  LIGHTHOUSE_R_INNER,
  LIGHTHOUSE_R_OUTER,
  WATER_Y,
  WorldHandles,
  buildArchipelagoWorld,
  constrainLighthousePosition,
  getAreaAt,
  getStructureFloorY,
  getTerrainHeight,
  getWaterWaveHeight,
  isInsideCave,
  resolveSolidCollisions,
  setChestOpenedState,
} from './world';

const SAVE_KEY = 'stardust_island_save_v2';

// Module-scope reusable math helpers (zero GC inside tick)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _v5 = new THREE.Vector3();
const _v6 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _colA = new THREE.Color();
const _colB = new THREE.Color();

export interface EngineCallbacks {
  onSnapshot: (snap: GameSnapshot) => void;
  onDialog: (dialog: DialogState | null) => void;
  onModal: (modal: ActiveModal) => void;
  onReward: (reward: RewardPopupState | null) => void;
  onCutscene: (cutscene: CutsceneState | null) => void;
  onTransition: () => void;
  onPostIntroPhase?: (phase: 'none' | 'loading' | 'fading') => void;
}

export class StardustGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: WorldHandles;
  private postPipeline: AtmospherePostPipeline;
  private vfx: BurstVfxSystem;
  private isSoftwareGl: boolean;
  private envTexture: THREE.Texture | null = null;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Input state
  private keys: Record<string, boolean> = {};
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Camera state: comfortable V1 chase distance & natural horizon framing
  private cameraMode: CameraMode = 'third-person';
  private camYaw = 0; // 0 looks toward -Z (North, straight at Village & Grand Tree Weenie)
  private camPitchOffset = 0;
  private camZoomMult = 1.0;
  private currentCamPos = new THREE.Vector3(30, 4.8, 206.5);
  private currentLookAt = new THREE.Vector3(30, 2.5, 193);
  private currentFov = 62;
  private fovKick = 0;
  private hitStopTimer = 0;
  private rodWhipTimer = 0;
  private shakeTrauma = 0;
  private shockSpike = 0;
  private bloomBoost = 0;
  private raycaster = new THREE.Raycaster();
  private clearSkyColor = new THREE.Color('#dff0f8');
  private caveBgColor = new THREE.Color('#040507');

  // Settings (lightweight fast-loading defaults)
  private settings: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    graphics: { ...DEFAULT_GRAPHICS_SETTINGS },
    postProcess: { ...DEFAULT_POST_PROCESS_SETTINGS },
  };

  // Player & Boat Physics + Game Feel Kinematics
  private playerVelY = 0;
  private onGround = true;
  private wasOnGround = true;
  private isOnBoat = false;
  private isUnderwater = false;
  private wasInsideCave = false;
  private wasUnderwater = false;
  private boatHeading = 0;
  private boatSpeedSmooth = 0;
  private walkPhase = 0;
  private footstepVfxTimer = 0;
  private boatVfxTimer = 0;
  private reelTickTimer = 0;
  private lowOxygenBeepTimer = 0;
  private squashY = 1.0;
  private visualLeanX = 0;
  private visualLeanZ = 0;
  private lastTraumaAt = 0;
  private traumaAlertTimer = 0;
  private endingLerp = 0;

  // Gameplay State
  private started = false;
  private pausedForModal = false;
  private isDialogOpen = false;
  private flashlightOn = false;
  private selectedSlot = 0;
  private oxygen = 100;
  private goldCoins = 0;
  private stardust = 0;
  private toolLevel = 1;
  private oxygenTankLevel = 1;

  private hasFishingRod = false;
  private hasBoatKey = false;
  private hasFlashlight = false;
  private hasMayorBadge = false;
  private hasDivingTool = false;
  private hasSacredScroll = false;

  private missionStep = 1;
  private m1FishCaught = 0;
  private m1FishSold = 0;
  private m2BoatsFound = 0;
  private m3CaveCoins = 0;
  private m3BanditTraded = false;
  private m4MayorTalked = false;
  private m4UnderwaterChests = 0;
  private m5RunesSolved = 0;
  private wishText = '';
  private endingCompleted = false;

  private discoveredFinger = false;
  private discoveredProspect = false;
  private discoveredLighthouse = false;
  private discoveredLakeIds = new Set<string>();
  private collectedIds = new Set<string>();

  private fishInventory: CaughtFishItem[] = [];
  private caughtSpeciesIds = new Set<string>();
  private totalFishCaught = 0;
  private elapsedSeconds = 0;
  private lastAreaId: AreaId = 1;

  // 12 NPC Orders, Species Milestones & Dynamic World Events
  private completedOrderIds = new Set<string>();
  private discoveredOrderIds = new Set<string>();
  private milestoneDustClaimed = 0;
  private activeMeteor: { x: number; z: number; areaId: AreaId; timeLeft: number } | null = null;
  private meteorCooldown = 16;
  private meteorSpotIdx = 0;
  private activeFrenzy: {
    x: number;
    z: number;
    areaId: AreaId;
    habitat: 'coast' | 'ocean' | 'underwater';
    timeLeft: number;
  } | null = null;
  private frenzyCooldown = 28;
  private frenzySpotIdx = 0;

  private monologue: string | null = null;
  private monologueTimer = 0;
  private toast: string | null = null;
  private toastTimer = 0;
  private feedbackDelta: FeedbackDelta | null = null;
  private feedbackDeltaTimer = 0;
  private nextDeltaId = 1;
  private catchBanner: GameSnapshot['catchBanner'] = null;
  private catchBannerTimer = 0;
  private nextCatchBannerId = 1;
  private flashVignette: GameSnapshot['flashVignette'] = null;
  private flashVignetteTimer = 0;
  private nextFlashId = 1;
  private isPlayerMoving = false;
  private guardCooldownTimer = 0;

  // Fishing State
  private fishing: FishingState = {
    phase: 'idle',
    habitat: 'coast',
    isHotspot: false,
    castPower: 0,
    progress: 0,
    tension: 35,
    targetSweetSpot: 55,
    sweetWidth: 28,
  };
  private fishingTimer = 0;
  private castDirFactor = 1;
  private castChargeTick = 0;
  private castStartPos = new THREE.Vector3();
  private castEndPos = new THREE.Vector3();
  private bobberPos = new THREE.Vector3();
  private fishBiteDuration = 0;
  private hookedSpecies: FishSpecies | null = null;
  private catchFishAnim: {
    active: boolean;
    age: number;
    duration: number;
    startX: number;
    startY: number;
    startZ: number;
    arcHeight: number;
    targetScale: number;
    lightPeak: number;
    rarity: FishRarity;
    midBurstDone: boolean;
  } = {
    active: false,
    age: 0,
    duration: 0.5,
    startX: 0,
    startY: 0,
    startZ: 0,
    arcHeight: 2.5,
    targetScale: 1,
    lightPeak: 0,
    rarity: 'Umum',
    midBurstDone: false,
  };
  private activeDialog: DialogState | null = null;
  private activeCutscene: {
    kind: 'intro' | 'ending';
    timer: number;
    duration: number;
    lastSceneIdx: number;
  } | null = null;
  private introScene: IntroSceneHandle | null = null;
  private postIntroLoadingTimer: number | null = null;
  private postIntroFadeTimer: number | null = null;
  private pendingRewardTimer: number | null = null;
  private prospectAnim: {
    kind: 'cliff' | 'lighthouse';
    timer: number;
    duration: number;
    startPos: THREE.Vector3;
    startLook: THREE.Vector3;
    lastStage: number;
  } | null = null;
  private snapshotTick = 0;
  private bubbleSeeds: { ventIdx: number; phase: number; ox: number; oz: number }[] = [];

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.setPixelRatio(this.getEffectivePixelRatio());
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.15,
      2400
    );

    this.world = buildArchipelagoWorld(this.scene, this.renderer, this.isSoftwareGl);
    this.vfx = new BurstVfxSystem(this.scene);
    this.postPipeline = new AtmospherePostPipeline(
      this.renderer,
      this.scene,
      this.camera,
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
      this.isSoftwareGl
    );

    for (let i = 0; i < 75; i++) {
      this.bubbleSeeds.push({
        ventIdx: i % this.world.bubbleVents.length,
        phase: Math.random() * 6,
        ox: (Math.random() - 0.5) * 2.2,
        oz: (Math.random() - 0.5) * 2.2,
      });
    }

    localStorage.removeItem(SAVE_KEY);
    this.resetToFreshSession();
    this.applySettings(this.settings);
    // Pre-compile cave meshes once at init so entering the cave causes zero shader-compile freeze
    this.world.caveInteriorGroup.visible = true;
    this.renderer.compile(this.scene, this.camera);
    this.world.caveInteriorGroup.visible = false;
    this.bindEvents();
    this.emitSnapshot();
    this.tick();
  }

  private getEffectivePixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    const base = Math.min(window.devicePixelRatio || 1, 1.25);
    return THREE.MathUtils.clamp(base * this.settings.graphics.renderScale, 0.5, 2.0);
  }

  private setEnvLighting(enabled: boolean): void {
    if (!enabled || this.isSoftwareGl) {
      this.scene.environment = null;
      return;
    }
    if (!this.envTexture) {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    }
    this.scene.environment = this.envTexture;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr = this.getEffectivePixelRatio();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.introScene) {
      this.introScene.camera.aspect = w / h;
      this.introScene.camera.updateProjectionMatrix();
    }
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h);
    this.postPipeline.setSize(w, h, pr);
  };

  private tryLockPointer(): void {
    if (!this.started || this.pausedForModal) return;
    const dom = this.renderer.domElement;
    if (document.pointerLockElement !== dom) {
      try {
        const res = dom.requestPointerLock?.() as unknown as Promise<void> | undefined;
        res?.catch?.(() => {});
      } catch {
        // Fallback gracefully if pointer lock is unavailable
      }
    }
  }

  private releasePointerLock(): void {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.started || this.activeCutscene || this.prospectAnim) return;
    cozyAudio.startAmbient();
    if (!this.pausedForModal) {
      this.tryLockPointer();
    }
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (
      !this.started ||
      this.activeCutscene ||
      this.prospectAnim ||
      (this.pausedForModal && !this.isDialogOpen)
    ) {
      return;
    }

    const locked = document.pointerLockElement === this.renderer.domElement;
    let dx = 0;
    let dy = 0;
    if (locked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.isDragging) {
      dx = e.clientX - this.lastPointerX;
      dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else {
      return;
    }

    const sens = this.settings.mouseSensitivity;
    this.camYaw -= dx * 0.0048 * sens;
    this.camPitchOffset = THREE.MathUtils.clamp(
      this.camPitchOffset + dy * 0.0036 * sens,
      -0.45,
      0.55
    );
  };

  private onPointerUp = (): void => {
    this.isDragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.cameraMode === 'third-person') {
      this.camZoomMult = THREE.MathUtils.clamp(this.camZoomMult + e.deltaY * 0.0012, 0.85, 2.2);
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

    if (e.code === 'Tab') {
      e.preventDefault();
      if (this.started && !this.pausedForModal && !this.activeCutscene && !this.prospectAnim) {
        this.toggleCameraMode();
      }
      return;
    }

    if (this.activeCutscene || this.prospectAnim) {
      return;
    }

    this.keys[e.code] = true;

    if (!this.started || this.pausedForModal) return;

    if (e.code === 'KeyE') {
      if (e.repeat) return;
      this.handleInteract();
    } else if (e.code === 'KeyF') {
      if (e.repeat) return;
      // State-aware F: dive down when underwater, hold-to-charge cast when idle, pull when biting/reeling
      if (!this.isUnderwater) {
        if (
          this.fishing.phase === 'idle' ||
          this.fishing.phase === 'caught' ||
          this.fishing.phase === 'escaped'
        ) {
          this.startCastCharge();
        } else {
          this.handleFishingAction();
        }
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
    if (
      e.code === 'KeyF' &&
      this.fishing.phase === 'charging' &&
      this.started &&
      !this.pausedForModal &&
      !this.activeCutscene &&
      !this.prospectAnim
    ) {
      this.launchCast(this.fishing.castPower);
    }
  };

  public startGame(): void {
    this.callbacks.onTransition();
    this.resetToFreshSession();
    this.started = true;
    this.lastAreaId = 1;
    cozyAudio.setIntroMusicPhase('happy', true);
    cozyAudio.startAmbient();
    this.startIntroCutscene();
    this.emitSnapshot();
  }

  private clearPostIntroTimers(): void {
    if (this.postIntroLoadingTimer !== null) {
      clearTimeout(this.postIntroLoadingTimer);
      this.postIntroLoadingTimer = null;
    }
    if (this.postIntroFadeTimer !== null) {
      clearTimeout(this.postIntroFadeTimer);
      this.postIntroFadeTimer = null;
    }
    if (this.pendingRewardTimer !== null) {
      clearTimeout(this.pendingRewardTimer);
      this.pendingRewardTimer = null;
    }
  }

  private disposeIntroScene(): void {
    if (this.introScene) {
      this.introScene.dispose();
      this.introScene = null;
    }
  }

  private startIntroCutscene(): void {
    this.clearPostIntroTimers();
    this.callbacks.onPostIntroPhase?.('none');
    this.disposeIntroScene();
    this.introScene = createIntroCutsceneScene(this.camera.aspect);
    this.activeCutscene = {
      kind: 'intro',
      timer: 0,
      duration: 24.0,
      lastSceneIdx: -1,
    };
    this.setModalPaused(true, false);
    this.callbacks.onModal('cutscene');
    this.updateIntroCutscene(0, 0);
  }

  private finishIntroWithBlackout(): void {
    this.clearPostIntroTimers();
    this.activeCutscene = null;
    this.disposeIntroScene();
    this.callbacks.onCutscene(null);
    this.callbacks.onPostIntroPhase?.('loading');

    this.currentCamPos.set(30, 4.8, 206.5);
    this.currentLookAt.set(30, 2.5, 193);
    this.callbacks.onModal('none');
    this.setModalPaused(true, false);
    cozyAudio.setAreaMusic(1, false);
    this.emitSnapshot();

    this.postIntroLoadingTimer = window.setTimeout(() => {
      this.postIntroLoadingTimer = null;
      if (this.disposed || !this.started) return;
      this.callbacks.onPostIntroPhase?.('fading');
      this.closeModals();
      this.showMonologue(GAME_TEXTS.storyMonologues.introComplete);
      this.emitSnapshot();

      this.postIntroFadeTimer = window.setTimeout(() => {
        this.postIntroFadeTimer = null;
        if (this.disposed) return;
        this.callbacks.onPostIntroPhase?.('none');
      }, 1050);
    }, 2000);
  }

  public skipCutscene(): void {
    if (!this.activeCutscene) return;
    const kind = this.activeCutscene.kind;
    if (kind === 'intro') {
      this.finishIntroWithBlackout();
      return;
    }
    this.activeCutscene = null;
    this.disposeIntroScene();
    this.callbacks.onCutscene(null);
    this.callbacks.onTransition();
    this.endingLerp = 1;
    this.setModalPaused(true, false);
    this.callbacks.onModal('ending');
    this.emitSnapshot();
  }

  public backToTitle(): void {
    this.callbacks.onTransition();
    this.clearPostIntroTimers();
    this.callbacks.onPostIntroPhase?.('none');
    this.releasePointerLock();
    this.activeCutscene = null;
    this.disposeIntroScene();
    this.prospectAnim = null;
    this.callbacks.onCutscene(null);
    this.closeModals();
    this.started = false;
    this.keys = {};
    this.emitSnapshot();
  }

  public teleportToArea(areaId: AreaId): void {
    if (!this.started) return;
    this.clearPostIntroTimers();
    this.callbacks.onPostIntroPhase?.('none');
    if (this.activeCutscene) {
      this.activeCutscene = null;
      this.disposeIntroScene();
      this.callbacks.onCutscene(null);
    }
    if (this.prospectAnim) {
      this.prospectAnim = null;
      this.callbacks.onCutscene(null);
    }
    if (this.pausedForModal) {
      this.closeModals();
    }
    this.callbacks.onTransition();
    this.resetFishing();
    this.isUnderwater = false;
    this.playerVelY = 0;
    this.onGround = true;

    const p = this.world.player.group.position;
    if (areaId === 1) {
      this.isOnBoat = false;
      p.set(30, getTerrainHeight(30, 194) + 0.1, 194);
    } else if (areaId === 2) {
      // Spawn safely aboard the boat in Area 2 Ocean
      this.hasBoatKey = true;
      this.isOnBoat = true;
      this.boatHeading = 0;
      this.world.boatGroup.position.set(-20, WATER_Y, 15);
      this.world.boatGroup.rotation.set(0, 0, 0);
      p.set(-20, WATER_Y + 0.75, 15);
    } else if (areaId === 3) {
      this.isOnBoat = false;
      p.set(-84, getTerrainHeight(-84, 10) + 0.2, 10);
    } else if (areaId === 4) {
      this.isOnBoat = false;
      p.set(148, getTerrainHeight(148, -98) + 0.2, -98);
    } else if (areaId === 5) {
      this.isOnBoat = false;
      p.set(10, getTerrainHeight(10, -104) + 0.2, -104);
    }

    this.lastAreaId = areaId;
    cozyAudio.setAreaMusic(areaId, this.endingCompleted);
    this.showToast(formatText(GAME_TEXTS.toasts.teleport, { area: AREAS[areaId].name }));
    this.emitSnapshot();
  }

  public setModalPaused(paused: boolean, isDialog = false): void {
    this.pausedForModal = paused;
    this.isDialogOpen = isDialog;
    if (paused) {
      this.keys = {};
      this.isDragging = false;
      this.releasePointerLock();
    }
  }

  public selectHotbarSlot(slotIndex: number): void {
    this.selectedSlot = Math.max(0, Math.min(5, slotIndex));
    // Clicking Flashlight slot (index 2) toggles flashlight manually if owned
    if (this.selectedSlot === 2 && this.hasFlashlight) {
      this.flashlightOn = !this.flashlightOn;
      this.showToast(
        this.flashlightOn ? GAME_TEXTS.toasts.flashlightOn : GAME_TEXTS.toasts.flashlightOff
      );
    } else if (this.selectedSlot === 0 && this.hasFishingRod && !this.pausedForModal) {
      this.showToast(GAME_TEXTS.toasts.rodSelected);
    }
    this.emitSnapshot();
  }

  public applySettings(next: GameSettings): void {
    this.settings = {
      ...next,
      graphics: { ...next.graphics },
      postProcess: { ...next.postProcess },
    };

    cozyAudio.setVolumes(this.settings.musicVolume, this.settings.sfxVolume);

    this.postPipeline.setConfig(this.settings.postProcess);
    this.postPipeline.setEnabled(!this.isSoftwareGl && this.settings.atmosphereFx);

    const pr = this.getEffectivePixelRatio();
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h);
    this.postPipeline.setSize(w, h, pr);

    const shadowsOn = !this.isSoftwareGl && this.settings.graphics.shadowsEnabled;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.world.sunLight.castShadow = shadowsOn;
    const sz = this.settings.graphics.shadowMapSize;
    if (this.world.sunLight.shadow.mapSize.x !== sz) {
      this.world.sunLight.shadow.mapSize.set(sz, sz);
      this.world.sunLight.shadow.map?.dispose();
      this.world.sunLight.shadow.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;

    this.setEnvLighting(!this.isSoftwareGl && this.settings.graphics.envLighting);
  }

  public getSettings(): GameSettings {
    return {
      ...this.settings,
      graphics: { ...this.settings.graphics },
      postProcess: { ...this.settings.postProcess },
    };
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'third-person' ? 'first-person' : 'third-person';
    this.camPitchOffset = 0;
    this.showToast(
      this.cameraMode === 'first-person'
        ? GAME_TEXTS.toasts.cameraFp
        : GAME_TEXTS.toasts.cameraTp
    );
    this.emitSnapshot();
  }

  public resetProgress(): void {
    localStorage.removeItem(SAVE_KEY);
    this.resetToFreshSession();
    this.closeModals();
    this.started = false;
    this.emitSnapshot();
  }

  private resetToFreshSession(): void {
    localStorage.removeItem(SAVE_KEY);
    this.goldCoins = 0;
    this.stardust = 0;
    this.toolLevel = 1;
    this.oxygenTankLevel = 1;
    this.hasFishingRod = false;
    this.hasBoatKey = false;
    this.hasFlashlight = false;
    this.hasMayorBadge = false;
    this.hasDivingTool = false;
    this.hasSacredScroll = false;
    this.flashlightOn = false;
    this.selectedSlot = 0;
    this.oxygen = 100;

    this.missionStep = 1;
    this.m1FishCaught = 0;
    this.m1FishSold = 0;
    this.m2BoatsFound = 0;
    this.m3CaveCoins = 0;
    this.m3BanditTraded = false;
    this.m4MayorTalked = false;
    this.m4UnderwaterChests = 0;
    this.m5RunesSolved = 0;
    this.wishText = '';
    this.endingCompleted = false;
    this.endingLerp = 0;
    this.clearPostIntroTimers();
    this.callbacks.onPostIntroPhase?.('none');
    this.activeCutscene = null;
    this.disposeIntroScene();
    this.prospectAnim = null;
    this.callbacks.onCutscene(null);

    this.discoveredFinger = false;
    this.discoveredProspect = false;
    this.discoveredLighthouse = false;
    this.discoveredLakeIds.clear();
    this.collectedIds.clear();
    this.fishInventory = [];
    this.caughtSpeciesIds.clear();
    this.totalFishCaught = 0;
    this.elapsedSeconds = 0;
    this.lastAreaId = 1;

    this.completedOrderIds.clear();
    this.discoveredOrderIds.clear();
    this.milestoneDustClaimed = 0;
    this.activeMeteor = null;
    this.meteorCooldown = 16;
    this.meteorSpotIdx = 0;
    this.activeFrenzy = null;
    this.frenzyCooldown = 28;
    this.frenzySpotIdx = 0;
    this.world.meteorVisual.group.visible = false;
    this.world.meteorVisual.interactable.collected = true;
    this.world.frenzyVisual.group.visible = false;

    this.isOnBoat = false;
    this.isUnderwater = false;
    this.wasInsideCave = false;
    this.wasUnderwater = false;
    this.playerVelY = 0;
    this.onGround = true;
    this.wasOnGround = true;
    this.boatHeading = 0;
    this.boatSpeedSmooth = 0;
    this.shakeTrauma = 0;
    this.shockSpike = 0;
    this.bloomBoost = 0;
    this.fovKick = 0;
    this.hitStopTimer = 0;
    this.rodWhipTimer = 0;
    this.catchFishAnim.active = false;
    this.world.catchFishGroup.visible = false;
    this.world.catchBurstLight.intensity = 0;
    this.squashY = 1.0;
    this.visualLeanX = 0;
    this.visualLeanZ = 0;
    this.traumaAlertTimer = 0;
    this.monologue = null;
    this.monologueTimer = 0;
    this.toast = null;
    this.toastTimer = 0;
    this.feedbackDelta = null;
    this.feedbackDeltaTimer = 0;
    this.catchBanner = null;
    this.catchBannerTimer = 0;
    this.flashVignette = null;
    this.flashVignetteTimer = 0;
    this.hookedSpecies = null;
    this.isPlayerMoving = false;
    this.guardCooldownTimer = 0;
    this.resetFishing();
    cozyAudio.setEnvironmentAudio('open');

    this.camYaw = 0;
    this.camPitchOffset = 0;
    this.camZoomMult = 1.0;
    const spawnY = getTerrainHeight(30, 198);
    this.world.player.group.position.set(30, spawnY, 198);
    this.world.player.group.rotation.set(0, 0, 0);
    this.world.boatGroup.position.set(-15, WATER_Y, 63.5);
    this.world.boatGroup.rotation.set(0, 0, 0);
    this.currentCamPos.set(30, 4.8, 206.5);
    this.currentLookAt.set(30, 2.5, 193);

    for (const item of this.world.interactables) {
      if (item.type === 'stardust_meteor') {
        item.collected = true;
        item.mesh.visible = false;
        continue;
      }
      item.collected = false;
      item.mesh.visible = true;
      setChestOpenedState(item, false);
      if (item.type === 'tree_rune') {
        const rune = this.world.runeMeshes[item.index ?? 0];
        if (rune) {
          (rune.material as THREE.MeshStandardMaterial).emissive.set('#ef4444');
        }
      }
    }

    this.world.puzzleBridgeSteps.children.forEach((child) => {
      const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.opacity = 0.25;
      m.emissive.set('#d97706');
    });

    this.scene.background = this.clearSkyColor;
    this.world.caveInteriorGroup.visible = false;
    this.world.waterMesh.visible = true;
    this.world.skyMesh.visible = true;
    this.world.clouds.forEach((c) => {
      c.visible = true;
    });
    this.world.hemiLight.intensity = 1.28;
    this.world.sunLight.intensity = 2.05;
  }

  private saveProgress(): void {
    // Session always starts fresh on Play; progress stays active during current session
  }

  private unlockArea5BridgeVisuals(): void {
    this.world.puzzleBridgeSteps.children.forEach((child) => {
      const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.opacity = 0.92;
      m.emissive.set('#38bdf8');
    });
  }

  private addCameraShake(trauma: number, shock = 0, bloom = 0, fovPunch = 0): void {
    this.shakeTrauma = Math.min(1.0, Math.max(this.shakeTrauma, trauma));
    if (shock > 0) this.shockSpike = Math.min(1.0, Math.max(this.shockSpike, shock));
    if (bloom > 0) this.bloomBoost = Math.min(1.0, Math.max(this.bloomBoost, bloom));
    if (fovPunch !== 0) this.fovKick = fovPunch;
  }

  private emitDelta(text: string, tone: FeedbackDelta['tone']): void {
    this.feedbackDelta = { id: this.nextDeltaId++, text, tone };
    this.feedbackDeltaTimer = 2.2;
    this.emitSnapshot();
  }

  private triggerFlashVignette(
    color: 'white' | 'sky' | 'purple' | 'gold',
    duration = 0.55
  ): void {
    this.flashVignette = { id: this.nextFlashId++, color };
    this.flashVignetteTimer = duration;
    this.emitSnapshot();
  }

  private showMonologue(text: string, duration = 5.5): void {
    this.monologue = text;
    this.monologueTimer = duration;
    this.emitSnapshot();
  }

  private showToast(text: string, duration = 3.6): void {
    this.toast = text;
    this.toastTimer = duration;
    this.emitSnapshot();
  }

  private showReward(reward: RewardPopupState): void {
    this.activeDialog = null;
    this.callbacks.onDialog(null);
    this.setModalPaused(true, false);
    this.callbacks.onReward(reward);
    this.callbacks.onModal('reward');
  }

  private getNearestInteractable(): typeof this.world.interactables[number] | null {
    const px = this.world.player.group.position.x;
    const py = this.world.player.group.position.y;
    const pz = this.world.player.group.position.z;

    let best: typeof this.world.interactables[number] | null = null;
    let bestDist = Infinity;

    for (const item of this.world.interactables) {
      if (item.collected) continue;
      const dist = Math.hypot(px - item.position.x, py - item.position.y, pz - item.position.z);
      if (dist <= item.radius && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  private getBoatInteraction(): string | null {
    const px = this.world.player.group.position.x;
    const py = this.world.player.group.position.y;
    const pz = this.world.player.group.position.z;
    if (this.isOnBoat) {
      const nearGround =
        getTerrainHeight(px, pz) > -1.2 || getStructureFloorY(px, pz, 1.5) !== null;
      return nearGround
        ? GAME_TEXTS.interactables.boat_disembark
        : GAME_TEXTS.interactables.boat_sailing;
    }
    const distBoat = Math.hypot(
      px - this.world.boatGroup.position.x,
      pz - this.world.boatGroup.position.z
    );
    if (distBoat < 8.8 && py < 3.5) {
      return this.hasBoatKey
        ? GAME_TEXTS.interactables.boat_board
        : GAME_TEXTS.interactables.boat_locked;
    }
    return null;
  }

  public handleInteract(): void {
    if (!this.started || this.pausedForModal) return;

    const item = this.getNearestInteractable();
    if (item) {
      switch (item.type) {
        case 'story_wreck': {
          cozyAudio.playStardust();
          this.showMonologue(GAME_TEXTS.storyMonologues.wreck, 6.5);
          return;
        }
        case 'story_board': {
          cozyAudio.playCoin();
          this.showMonologue(GAME_TEXTS.storyMonologues.board, 7.0);
          return;
        }
        case 'story_villager': {
          cozyAudio.playCoin();
          if (item.id.startsWith('area5_villager_')) {
            const idx = Number(item.id.replace('area5_villager_', '')) || 0;
            const lines = GAME_TEXTS.storyMonologues.area5VillagerLines;
            this.showMonologue(lines[idx % lines.length], 6.4);
            return;
          }
          const msg =
            item.id === 'story_villager_well'
              ? GAME_TEXTS.storyMonologues.villagerWell
              : GAME_TEXTS.storyMonologues.villagerPier;
          this.showMonologue(msg, 6.2);
          return;
        }
        case 'npc_mayor': {
          this.openMayorDialog();
          return;
        }
        case 'npc_market': {
          this.setModalPaused(true);
          this.callbacks.onModal('market');
          return;
        }
        case 'npc_bandit': {
          this.openBanditDialog();
          return;
        }
        case 'npc_guardian': {
          this.openGuardianDialog();
          return;
        }
        case 'npc_order': {
          if (item.orderId) {
            this.openNpcOrderDialog(item.orderId);
          }
          return;
        }
        case 'stardust_meteor': {
          if (!this.activeMeteor) return;
          item.collected = true;
          item.mesh.visible = false;
          const mx = this.activeMeteor.x;
          const mz = this.activeMeteor.z;
          this.activeMeteor = null;
          this.meteorCooldown = 55;
          this.stardust = Math.min(200, this.stardust + 5);
          this.goldCoins += 15;
          cozyAudio.playChestOpen('legendary');
          cozyAudio.playStardust();
          this.vfx.spawnBurst(mx, WATER_Y + 1.2, mz, 'sparkle_gold', 28);
          this.addCameraShake(0.36, 0.22, 0.8);
          this.triggerFlashVignette('gold', 0.65);
          this.emitDelta('+5 Stardust · +15 Coin', 'stardust');
          this.showToast(GAME_TEXTS.toasts.meteorCollected, 4.2);
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'cave_enter': {
          this.callbacks.onTransition();
          this.resetFishing();
          this.playerVelY = 0;
          this.onGround = true;
          this.isUnderwater = false;
          this.world.caveInteriorGroup.visible = true;
          const enterX = CAVE_INTERIOR_CENTER.x - 98;
          const enterZ = CAVE_INTERIOR_CENTER.y;
          const enterY = getTerrainHeight(enterX, enterZ) + 0.35;
          this.world.player.group.position.set(enterX, enterY, enterZ);
          this.camYaw = -Math.PI / 2;
          this.camPitchOffset = 0;
          this.currentCamPos.set(enterX - 8.4, enterY + 3.5, enterZ);
          this.currentLookAt.set(enterX + 4.5, enterY + 1.75, enterZ);
          cozyAudio.playCaveTransition(true);
          this.addCameraShake(0.24, 0.16, 0);
          this.showMonologue(
            this.hasFlashlight
              ? GAME_TEXTS.storyMonologues.caveEnterFlashlight
              : GAME_TEXTS.storyMonologues.caveEnterDark,
            6.0
          );
          this.emitSnapshot();
          return;
        }
        case 'cave_exit': {
          this.callbacks.onTransition();
          this.resetFishing();
          this.playerVelY = 0;
          this.onGround = true;
          this.isUnderwater = false;
          const exitX = CAVE_CENTER.x + 8.0;
          const exitZ = CAVE_CENTER.y;
          const outY = getTerrainHeight(exitX, exitZ) + 0.3;
          this.world.player.group.position.set(exitX, outY, exitZ);
          this.camYaw = -Math.PI / 2;
          this.camPitchOffset = 0;
          this.currentCamPos.set(exitX - 8.4, outY + 3.5, exitZ);
          this.currentLookAt.set(exitX + 4.5, outY + 1.75, exitZ);
          cozyAudio.playCaveTransition(false);
          this.showToast(GAME_TEXTS.toasts.caveExit);
          this.emitSnapshot();
          return;
        }
        case 'finger_chest': {
          item.collected = true;
          setChestOpenedState(item, true);
          this.collectedIds.add(item.id);
          this.discoveredFinger = true;
          this.stardust = Math.min(200, this.stardust + 2);
          this.goldCoins += 10;
          cozyAudio.playChestOpen('rare');
          this.vfx.spawnBurst(item.position.x, item.position.y + 0.6, item.position.z, 'sparkle_purple');
          this.addCameraShake(0.32, 0.15, 0.65);
          this.triggerFlashVignette('purple', 0.6);
          this.showReward({
            title: GAME_TEXTS.rewards.fingerChest.title,
            subtitle: GAME_TEXTS.rewards.fingerChest.subtitle,
            description: GAME_TEXTS.rewards.fingerChest.description,
            rarity: 'rare',
            visual: 'chest_rare',
          });
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'prospect_chest': {
          item.collected = true;
          setChestOpenedState(item, true);
          this.collectedIds.add(item.id);
          if (item.id === 'bandit_chest') {
            this.stardust = Math.min(200, this.stardust + 2);
            this.goldCoins += 15;
            cozyAudio.playChestOpen('rare');
            this.vfx.spawnBurst(item.position.x, item.position.y + 0.6, item.position.z, 'sparkle_purple');
            this.addCameraShake(0.32, 0.15, 0.65);
            this.triggerFlashVignette('purple', 0.6);
            this.showReward({
              title: GAME_TEXTS.rewards.banditChest.title,
              subtitle: GAME_TEXTS.rewards.banditChest.subtitle,
              description: GAME_TEXTS.rewards.banditChest.description,
              rarity: 'rare',
              visual: 'chest_rare',
            });
            this.saveProgress();
            this.emitSnapshot();
            return;
          }
          this.discoveredProspect = true;
          this.stardust = Math.min(200, this.stardust + 2);
          this.goldCoins += 12;
          cozyAudio.playChestOpen('rare');
          this.vfx.spawnBurst(item.position.x, item.position.y + 0.6, item.position.z, 'sparkle_purple');
          this.addCameraShake(0.32, 0.15, 0.65);
          this.triggerFlashVignette('purple', 0.6);
          this.showReward({
            title: GAME_TEXTS.rewards.prospectChest.title,
            subtitle: GAME_TEXTS.rewards.prospectChest.subtitle,
            description: GAME_TEXTS.rewards.prospectChest.description,
            rarity: 'rare',
            visual: 'chest_rare',
          });
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'lighthouse_chest': {
          item.collected = true;
          setChestOpenedState(item, true);
          this.collectedIds.add(item.id);
          this.discoveredLighthouse = true;
          this.stardust = Math.min(200, this.stardust + 4);
          this.goldCoins += 16;
          cozyAudio.playChestOpen('legendary');
          this.vfx.spawnBurst(item.position.x, item.position.y + 0.6, item.position.z, 'sparkle_gold');
          this.addCameraShake(0.42, 0.2, 0.85);
          this.triggerFlashVignette('gold', 0.7);
          this.showReward({
            title: GAME_TEXTS.rewards.lighthouseChest.title,
            subtitle: GAME_TEXTS.rewards.lighthouseChest.subtitle,
            description: GAME_TEXTS.rewards.lighthouseChest.description,
            rarity: 'legendary',
            visual: 'chest_legendary',
          });
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'ghost_boat': {
          item.collected = true;
          setChestOpenedState(item, true);
          this.collectedIds.add(item.id);
          this.m2BoatsFound = Math.min(3, this.m2BoatsFound + 1);
          this.goldCoins += 10;
          cozyAudio.playChestOpen(item.rarity === 'rare' ? 'rare' : 'normal');
          this.vfx.spawnBurst(
            item.position.x,
            item.position.y + 0.8,
            item.position.z,
            item.rarity === 'rare' ? 'sparkle_purple' : 'sparkle_teal'
          );
          this.addCameraShake(0.24, 0, 0.35);
          if (item.rarity === 'rare') {
            this.triggerFlashVignette('purple', 0.55);
          }
          this.showReward({
            title: formatText(GAME_TEXTS.rewards.ghostBoat.title, { count: this.m2BoatsFound }),
            subtitle: GAME_TEXTS.rewards.ghostBoat.subtitle,
            description:
              this.m2BoatsFound >= 3
                ? GAME_TEXTS.rewards.ghostBoat.descComplete
                : GAME_TEXTS.rewards.ghostBoat.descProgress,
            rarity: item.rarity === 'rare' ? 'rare' : 'normal',
            visual: item.rarity === 'rare' ? 'chest_rare' : 'chest_normal',
          });
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'cave_treasure': {
          item.collected = true;
          item.mesh.visible = false;
          this.collectedIds.add(item.id);
          this.m3CaveCoins = Math.min(5, this.m3CaveCoins + 1);
          this.goldCoins += 8;
          cozyAudio.playCoin();
          if (this.m3CaveCoins >= 5) {
            cozyAudio.playStardust();
          }
          this.vfx.spawnBurst(item.position.x, item.position.y + 0.4, item.position.z, 'sparkle_gold', 16);
          this.addCameraShake(0.18, 0, 0.32);
          this.emitDelta(
            formatText(GAME_TEXTS.toasts.caveTreasureProgress, { count: this.m3CaveCoins }),
            'coin'
          );
          this.showToast(
            this.m3CaveCoins >= 5
              ? GAME_TEXTS.toasts.caveTreasureComplete
              : formatText(GAME_TEXTS.toasts.caveTreasureProgress, { count: this.m3CaveCoins }),
            4.2
          );
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'underwater_treasure': {
          item.collected = true;
          setChestOpenedState(item, true);
          this.collectedIds.add(item.id);
          this.m4UnderwaterChests += 1;
          const isLeg = item.rarity === 'legendary';
          const coinGain = isLeg ? 18 : 12;
          const dustGain = isLeg ? 4 : 2;
          this.goldCoins += coinGain;
          this.stardust = Math.min(200, this.stardust + dustGain);
          cozyAudio.playChestOpen(isLeg ? 'legendary' : 'rare');
          this.vfx.spawnBurst(
            item.position.x,
            item.position.y + 0.6,
            item.position.z,
            isLeg ? 'sparkle_gold' : 'sparkle_purple'
          );
          this.addCameraShake(isLeg ? 0.42 : 0.3, 0.15, 0.75);
          this.triggerFlashVignette(isLeg ? 'gold' : 'purple', 0.68);
          this.showReward({
            title: isLeg
              ? GAME_TEXTS.rewards.uwChest.titleLegendary
              : GAME_TEXTS.rewards.uwChest.titleRare,
            subtitle: formatText(GAME_TEXTS.rewards.uwChest.subtitle, {
              dust: dustGain,
              coins: coinGain,
            }),
            description: GAME_TEXTS.rewards.uwChest.description,
            rarity: isLeg ? 'legendary' : 'rare',
            visual: isLeg ? 'chest_legendary' : 'chest_rare',
          });
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'sacred_scroll': {
          item.collected = true;
          item.mesh.visible = false;
          this.collectedIds.add(item.id);
          this.hasSacredScroll = true;
          cozyAudio.playChestOpen('legendary');
          this.vfx.spawnBurst(item.position.x, item.position.y + 0.6, item.position.z, 'sparkle_gold', 30);
          this.addCameraShake(0.45, 0.25, 0.9);
          this.triggerFlashVignette('gold', 0.75);
          if (this.missionStep < 5) this.missionStep = 5;
          this.showReward({
            title: GAME_TEXTS.rewards.sacredScroll.title,
            subtitle: GAME_TEXTS.rewards.sacredScroll.subtitle,
            description: GAME_TEXTS.rewards.sacredScroll.description,
            rarity: 'legendary',
            visual: 'sacred_scroll',
          });
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'tree_rune': {
          item.collected = true;
          this.collectedIds.add(item.id);
          this.m5RunesSolved = Math.min(3, this.m5RunesSolved + 1);
          const rune = this.world.runeMeshes[item.index ?? 0];
          if (rune) {
            (rune.material as THREE.MeshStandardMaterial).emissive.set('#38bdf8');
          }
          cozyAudio.playRune();
          this.vfx.spawnBurst(item.position.x, item.position.y + 1.1, item.position.z, 'sparkle_cyan', 28);
          this.addCameraShake(0.48, 0.3, 0.85);
          this.emitDelta(
            formatText(GAME_TEXTS.deltas.runeSolved, { count: this.m5RunesSolved }),
            'stardust'
          );
          if (this.m5RunesSolved >= 3) {
            this.unlockArea5BridgeVisuals();
          }
          this.showReward({
            title: formatText(GAME_TEXTS.rewards.treeRune.title, { count: this.m5RunesSolved }),
            subtitle:
              this.m5RunesSolved >= 3
                ? GAME_TEXTS.rewards.treeRune.subtitleComplete
                : GAME_TEXTS.rewards.treeRune.subtitleProgress,
            description:
              this.m5RunesSolved >= 3
                ? GAME_TEXTS.rewards.treeRune.descComplete
                : GAME_TEXTS.rewards.treeRune.descProgress,
            rarity: 'rare',
            visual: 'rune',
          });
          this.saveProgress();
          this.emitSnapshot();
          return;
        }
        case 'wish_altar': {
          if (this.endingCompleted) {
            this.setModalPaused(true);
            this.callbacks.onModal('ending');
            return;
          }
          if (this.stardust < 100 || !this.hasSacredScroll) {
            this.showToast(
              formatText(GAME_TEXTS.toasts.altarRequirements, {
                stardust: this.stardust,
                scroll: this.hasSacredScroll ? 1 : 0,
              })
            );
            return;
          }
          this.setModalPaused(true);
          this.callbacks.onModal('wish');
          return;
        }
      }
    }

    // Boat boarding / disembarking
    const px = this.world.player.group.position.x;
    const pz = this.world.player.group.position.z;
    if (this.isOnBoat) {
      const structY = getStructureFloorY(px, pz, 1.5);
      if (getTerrainHeight(px, pz) > -1.2 || structY !== null) {
        this.isOnBoat = false;
        this.world.player.group.position.y = Math.max(
          WATER_Y + 0.5,
          getTerrainHeight(px, pz),
          structY ?? -99
        );
        this.showToast(GAME_TEXTS.toasts.disembark);
        this.emitSnapshot();
      } else {
        this.showToast(GAME_TEXTS.toasts.needShore);
      }
      return;
    }

    const distBoat = Math.hypot(
      px - this.world.boatGroup.position.x,
      pz - this.world.boatGroup.position.z
    );
    if (distBoat < 8.8) {
      if (!this.hasBoatKey) {
        cozyAudio.playTrauma();
        this.showMonologue(GAME_TEXTS.storyMonologues.needBoatKey);
        return;
      }
      this.isOnBoat = true;
      this.isUnderwater = false;
      this.world.player.group.position.set(
        this.world.boatGroup.position.x,
        WATER_Y + 0.75,
        this.world.boatGroup.position.z
      );
      this.showToast(GAME_TEXTS.toasts.sailingStart);
      this.emitSnapshot();
    }
  }

  // --- Dialog Builders (Live Player Camera stays active + [[keyword]] visual cues!) ---
  private openMayorDialog(): void {
    const tMayor = GAME_TEXTS.dialogs.mayor;
    let lines: string[] = [];
    let choices: DialogChoice[] = [{ label: tMayor.close, action: 'close' }];

    if (this.missionStep === 1) {
      if (!this.hasFishingRod) {
        lines = tMayor.m1_needRod.lines;
        choices = [{ label: tMayor.m1_needRod.choice, action: 'give_fishing_rod' }];
      } else if (this.m1FishSold < 1) {
        lines = tMayor.m1_needFish.lines;
        choices = [
          { label: tMayor.m1_needFish.choiceMarket, action: 'open_market' },
          { label: tMayor.m1_needFish.choiceClose, action: 'close' },
        ];
      } else {
        lines = tMayor.m1_giveBoatKey.lines;
        choices = [{ label: tMayor.m1_giveBoatKey.choice, action: 'give_boat_key' }];
      }
    } else if (this.missionStep === 2) {
      if (this.m2BoatsFound < 3) {
        lines = tMayor.m2_inProgress.lines.map((l) =>
          formatText(l, { count: this.m2BoatsFound })
        );
      } else {
        lines = tMayor.m2_complete.lines;
        choices = [{ label: tMayor.m2_complete.choice, action: 'claim_mission2_reward' }];
      }
    } else if (this.missionStep === 3) {
      lines = tMayor.m3_guide.lines;
    } else if (this.missionStep === 4 && !this.m4MayorTalked) {
      lines = tMayor.m4_brief.lines;
      choices = [{ label: tMayor.m4_brief.choice, action: 'brief_mission4' }];
    } else {
      lines = tMayor.m5_ready.lines.map((l) =>
        formatText(l, {
          stardust: this.stardust,
          scrollStatus: this.hasSacredScroll
            ? tMayor.m5_ready.scrollFound
            : tMayor.m5_ready.scrollMissing,
        })
      );
    }

    this.activeDialog = {
      speaker: tMayor.speaker,
      role: tMayor.role,
      lines,
      lineIndex: 0,
      choices,
    };
    this.setModalPaused(true, true);
    this.callbacks.onDialog({ ...this.activeDialog });
    this.callbacks.onModal('dialog');
  }

  private openBanditDialog(): void {
    const tBandit = GAME_TEXTS.dialogs.bandit;
    let lines: string[] = [];
    let choices: DialogChoice[] = [{ label: tBandit.close, action: 'close' }];

    if (this.m3BanditTraded) {
      lines = tBandit.traded.lines;
      choices = [{ label: tBandit.traded.choice, action: 'close' }];
    } else if (!this.hasMayorBadge) {
      lines = tBandit.noBadge.lines;
    } else if (this.m3CaveCoins < 5 && this.goldCoins < 35) {
      lines = tBandit.needCoins.lines.map((l) =>
        formatText(l, { caveCoins: this.m3CaveCoins })
      );
    } else {
      lines = tBandit.readyTrade.lines;
      choices = [{ label: tBandit.readyTrade.choice, action: 'trade_bandit' }];
    }

    this.activeDialog = {
      speaker: tBandit.speaker,
      role: tBandit.role,
      lines,
      lineIndex: 0,
      choices,
    };
    this.setModalPaused(true, true);
    this.callbacks.onDialog({ ...this.activeDialog });
    this.callbacks.onModal('dialog');
  }

  private openGuardianDialog(): void {
    const tGuard = GAME_TEXTS.dialogs.guardian;
    this.activeDialog = {
      speaker: tGuard.speaker,
      role: tGuard.role,
      lines: tGuard.lines,
      lineIndex: 0,
      choices: [{ label: tGuard.choice, action: 'close' }],
    };
    this.setModalPaused(true, true);
    this.callbacks.onDialog({ ...this.activeDialog });
    this.callbacks.onModal('dialog');
  }

  private openGuardCatchDialog(): void {
    if (this.pausedForModal || this.activeDialog) return;
    const tGuard = GAME_TEXTS.dialogs.area5Guard;
    cozyAudio.playGuardAlert();
    this.addCameraShake(0.32, 0.25, 0);
    this.guardCooldownTimer = 10.0;
    this.activeDialog = {
      speaker: tGuard.speaker,
      role: tGuard.role,
      lines: tGuard.lines,
      lineIndex: 0,
      choices: [{ label: tGuard.choice, action: 'close' }],
    };
    this.setModalPaused(true, true);
    this.callbacks.onDialog({ ...this.activeDialog });
    this.callbacks.onModal('dialog');
    this.emitSnapshot();
  }

  private openNpcOrderDialog(orderId: string): void {
    const order = NPC_ORDERS.find((o) => o.id === orderId);
    if (!order) return;
    this.discoveredOrderIds.add(order.id);
    const sp = FISH_SPECIES.find((f) => f.id === order.targetSpeciesId);
    const fishName = sp?.name ?? order.targetSpeciesId;
    const completed = this.completedOrderIds.has(order.id);

    if (completed) {
      this.activeDialog = {
        speaker: order.npcName,
        role: order.npcRole,
        lines: [order.dialogAfter],
        lineIndex: 0,
        choices: [{ label: GAME_TEXTS.dialogs.mayor.close, action: 'close' }],
        orderId: order.id,
      };
    } else {
      const invItem = this.fishInventory.find((i) => i.speciesId === order.targetSpeciesId);
      const haveCount = invItem?.count ?? 0;
      const ready = haveCount >= order.targetCount;
      const tradeLabel = ready
        ? formatText(GAME_TEXTS.dialogs.orderActions.tradeReady, {
            fish: fishName,
            count: order.targetCount,
            dust: order.rewardStardust,
            coins: order.rewardCoins,
          })
        : formatText(GAME_TEXTS.dialogs.orderActions.tradeMissing, {
            fish: fishName,
            have: haveCount,
            count: order.targetCount,
          });
      this.activeDialog = {
        speaker: order.npcName,
        role: order.npcRole,
        lines: [order.dialogGreeting, order.dialogHint],
        lineIndex: 0,
        choices: [
          { label: tradeLabel, action: 'trade_npc_order', disabled: !ready },
          { label: GAME_TEXTS.dialogs.orderActions.close, action: 'close' },
        ],
        orderId: order.id,
      };
    }

    this.setModalPaused(true, true);
    this.callbacks.onDialog({ ...this.activeDialog });
    this.callbacks.onModal('dialog');
    this.emitSnapshot();
  }

  public advanceDialog(): void {
    if (!this.activeDialog) return;
    if (this.activeDialog.lineIndex < this.activeDialog.lines.length - 1) {
      this.activeDialog.lineIndex += 1;
      this.callbacks.onDialog({ ...this.activeDialog });
    }
  }

  public executeDialogAction(action: DialogChoice['action']): void {
    if (action === 'close') {
      this.closeModals();
      return;
    }
    if (action === 'open_market') {
      this.activeDialog = null;
      this.callbacks.onDialog(null);
      this.setModalPaused(true, false);
      this.callbacks.onModal('market');
      return;
    }
    if (action === 'trade_npc_order' && this.activeDialog?.orderId) {
      const order = NPC_ORDERS.find((o) => o.id === this.activeDialog?.orderId);
      if (!order || this.completedOrderIds.has(order.id)) return;
      const idx = this.fishInventory.findIndex((i) => i.speciesId === order.targetSpeciesId);
      if (idx === -1 || this.fishInventory[idx].count < order.targetCount) return;

      this.fishInventory[idx].count -= order.targetCount;
      if (this.fishInventory[idx].count <= 0) {
        this.fishInventory.splice(idx, 1);
      }
      this.completedOrderIds.add(order.id);
      this.stardust = Math.min(200, this.stardust + order.rewardStardust);
      this.goldCoins += order.rewardCoins;

      cozyAudio.playChestOpen('rare');
      cozyAudio.playStardust();
      const p = this.world.player.group.position;
      this.vfx.spawnBurst(p.x, p.y + 1.5, p.z, 'sparkle_gold', 24);
      this.addCameraShake(0.3, 0.14, 0.55);
      this.triggerFlashVignette('gold', 0.6);
      this.emitDelta(`+${order.rewardStardust} Stardust · +${order.rewardCoins} Coin`, 'stardust');
      this.showToast(
        formatText(GAME_TEXTS.toasts.orderCompleted, {
          npc: order.npcName,
          dust: order.rewardStardust,
          coins: order.rewardCoins,
        }),
        4.2
      );

      this.activeDialog = {
        speaker: order.npcName,
        role: order.npcRole,
        lines: [order.dialogComplete],
        lineIndex: 0,
        choices: [{ label: GAME_TEXTS.dialogs.mayor.close, action: 'close' }],
        orderId: order.id,
      };
      this.callbacks.onDialog({ ...this.activeDialog });
      this.saveProgress();
      this.emitSnapshot();
      return;
    }
    if (action === 'give_fishing_rod') {
      this.hasFishingRod = true;
      this.selectedSlot = 0;
      cozyAudio.playStardust();
      this.showReward({
        title: GAME_TEXTS.rewards.rod.title,
        subtitle: GAME_TEXTS.rewards.rod.subtitle,
        description: GAME_TEXTS.rewards.rod.description,
        rarity: 'story',
        visual: 'rod',
      });
    } else if (action === 'give_boat_key') {
      this.hasBoatKey = true;
      this.missionStep = 2;
      cozyAudio.playStardust();
      this.showReward({
        title: GAME_TEXTS.rewards.boatKey.title,
        subtitle: GAME_TEXTS.rewards.boatKey.subtitle,
        description: GAME_TEXTS.rewards.boatKey.description,
        rarity: 'story',
        visual: 'boat_key',
      });
    } else if (action === 'claim_mission2_reward') {
      this.stardust = Math.min(200, this.stardust + 6);
      this.hasFlashlight = true;
      this.flashlightOn = true;
      this.hasMayorBadge = true;
      this.missionStep = 3;
      cozyAudio.playStardust();
      this.showReward({
        title: GAME_TEXTS.rewards.mission2.title,
        subtitle: GAME_TEXTS.rewards.mission2.subtitle,
        description: GAME_TEXTS.rewards.mission2.description,
        rarity: 'rare',
        visual: 'flashlight_badge',
      });
    } else if (action === 'trade_bandit') {
      this.goldCoins = Math.max(0, this.goldCoins - 30);
      this.m3BanditTraded = true;
      this.hasDivingTool = true;
      this.missionStep = 4;
      cozyAudio.playWishFinale();
      this.showReward({
        title: GAME_TEXTS.rewards.banditDiving.title,
        subtitle: GAME_TEXTS.rewards.banditDiving.subtitle,
        description: GAME_TEXTS.rewards.banditDiving.description,
        rarity: 'legendary',
        visual: 'diving_gear',
      });
    } else if (action === 'brief_mission4') {
      this.m4MayorTalked = true;
      cozyAudio.playCoin();
      this.showToast(GAME_TEXTS.toasts.mission4Start);
      this.closeModals();
    }
    this.saveProgress();
    this.emitSnapshot();
  }

  public closeModals(): void {
    this.activeDialog = null;
    this.callbacks.onDialog(null);
    this.callbacks.onReward(null);
    this.callbacks.onModal('none');
    this.setModalPaused(false, false);
    this.tryLockPointer();
  }

  // --- Market & Economy Handlers (Selling Fish -> Gold Coin ONLY, 20 Coin = 1 Stardust) ---
  public sellFish(speciesId: string, count = 1): void {
    const idx = this.fishInventory.findIndex((i) => i.speciesId === speciesId);
    if (idx === -1) return;
    const item = this.fishInventory[idx];
    const sellCount = Math.min(item.count, Math.max(1, count));
    const sp = FISH_SPECIES.find((f) => f.id === speciesId);
    const earnedCoins = sp ? sp.coinValue * sellCount : 0;

    item.count -= sellCount;
    if (item.count <= 0) {
      this.fishInventory.splice(idx, 1);
    }
    this.goldCoins += earnedCoins;

    if (this.missionStep === 1 && this.m1FishSold === 0) {
      this.m1FishSold = 1;
      this.showToast(formatText(GAME_TEXTS.toasts.fishSoldM1, { coins: earnedCoins }));
    } else {
      this.showToast(
        formatText(GAME_TEXTS.toasts.fishSoldOne, {
          name: sp?.name ?? speciesId,
          count: sellCount,
          coins: earnedCoins,
        })
      );
    }
    cozyAudio.playCoin();
    this.saveProgress();
    this.emitSnapshot();
  }

  public sellAllFish(): void {
    if (this.fishInventory.length === 0) return;
    let earnedCoins = 0;
    for (const item of this.fishInventory) {
      const sp = FISH_SPECIES.find((f) => f.id === item.speciesId);
      if (sp) {
        earnedCoins += sp.coinValue * item.count;
      }
    }
    this.fishInventory = [];
    this.goldCoins += earnedCoins;
    if (this.missionStep === 1 && this.m1FishSold === 0) {
      this.m1FishSold = 1;
      this.showToast(formatText(GAME_TEXTS.toasts.fishSoldM1, { coins: earnedCoins }));
    } else {
      this.showToast(formatText(GAME_TEXTS.toasts.fishSoldAll, { coins: earnedCoins }));
    }
    cozyAudio.playCoin();
    this.saveProgress();
    this.emitSnapshot();
  }

  public exchangeCoinsForStardust(coinsToSpend = STARDUST_COIN_RATE): void {
    const gainedDust = Math.floor(coinsToSpend / STARDUST_COIN_RATE);
    const actualCost = gainedDust * STARDUST_COIN_RATE;
    if (gainedDust <= 0 || this.goldCoins < actualCost) {
      this.showToast(GAME_TEXTS.toasts.notEnoughCoinsExchange);
      return;
    }
    this.goldCoins -= actualCost;
    this.stardust = Math.min(200, this.stardust + gainedDust);
    cozyAudio.playStardust();
    this.showToast(formatText(GAME_TEXTS.toasts.exchanged, { cost: actualCost, dust: gainedDust }));
    this.saveProgress();
    this.emitSnapshot();
  }

  public upgradeFishingRod(): void {
    if (this.toolLevel >= MAX_TOOL_LEVEL) return;
    const cost = ROD_UPGRADE_COSTS[this.toolLevel];
    const nextLevel = this.toolLevel + 1;
    if (this.goldCoins < cost) {
      this.showToast(formatText(GAME_TEXTS.toasts.notEnoughCoinsRod, { cost, level: nextLevel }));
      return;
    }
    this.goldCoins -= cost;
    this.toolLevel = nextLevel;
    cozyAudio.playStardust();
    this.showToast(formatText(GAME_TEXTS.toasts.rodUpgraded, { level: this.toolLevel }));
    this.saveProgress();
    this.emitSnapshot();
  }

  public upgradeOxygenTank(): void {
    if (!this.hasDivingTool || this.oxygenTankLevel >= 2) return;
    if (this.goldCoins < 35) {
      this.showToast(GAME_TEXTS.toasts.notEnoughCoinsTank);
      return;
    }
    this.goldCoins -= 35;
    this.oxygenTankLevel = 2;
    cozyAudio.playStardust();
    this.showToast(GAME_TEXTS.toasts.tankUpgraded);
    this.saveProgress();
    this.emitSnapshot();
  }

  public completeWishRitual(wish: string): void {
    this.callbacks.onTransition();
    this.wishText = wish.trim() || GAME_TEXTS.meta.defaultWish;
    this.endingCompleted = true;
    this.missionStep = 6;
    cozyAudio.setAreaMusic(5, true);
    cozyAudio.playWishFinale();
    this.vfx.spawnBurst(AREA5_CENTER.x, 36, AREA5_CENTER.y, 'sparkle_cyan', 40);
    this.addCameraShake(0.6, 0.35, 1.0);
    this.saveProgress();
    this.activeCutscene = {
      kind: 'ending',
      timer: 0,
      duration: 5.2,
      lastSceneIdx: -1,
    };
    this.setModalPaused(true, false);
    this.callbacks.onModal('cutscene');
    this.updateEndingCutscene(0);
    this.emitSnapshot();
  }

  private isNearActiveFrenzy(x: number, z: number): boolean {
    return (
      this.activeFrenzy !== null &&
      Math.hypot(x - this.activeFrenzy.x, z - this.activeFrenzy.z) <= 13.5
    );
  }

  // --- Fishing Logic ---
  private detectFishingZone(): {
    canFish: boolean;
    habitat: FishingHabitat;
    isHotspot: boolean;
    label: string;
  } {
    const px = this.world.player.group.position.x;
    const pz = this.world.player.group.position.z;

    if (this.isUnderwater) {
      return { canFish: false, habitat: 'underwater', isHotspot: false, label: '' };
    }

    for (const lake of LAKES) {
      const d = Math.hypot(px - lake.center.x, pz - lake.center.y);
      if (d > lake.radius - 2.5 && d < lake.radius + 7.0) {
        return {
          canFish: true,
          habitat: 'lake',
          isHotspot: true,
          label: formatText(GAME_TEXTS.zones.lakeFish, { name: lake.name }),
        };
      }
    }

    if (this.isOnBoat) {
      if (this.isNearActiveFrenzy(px, pz) && this.activeFrenzy) {
        return {
          canFish: true,
          habitat: this.activeFrenzy.habitat,
          isHotspot: true,
          label: GAME_TEXTS.zones.goldenFrenzy,
        };
      }
      for (const hs of this.world.hotspots) {
        if (Math.hypot(px - hs.position.x, pz - hs.position.z) <= hs.radius) {
          return {
            canFish: true,
            habitat: 'ocean',
            isHotspot: true,
            label: GAME_TEXTS.zones.oceanEpic,
          };
        }
      }
      const area = getAreaAt(px, pz);
      return {
        canFish: true,
        habitat: area === 4 ? 'underwater' : 'ocean',
        isHotspot: area === 4,
        label: area === 4 ? GAME_TEXTS.zones.aboveTrench : GAME_TEXTS.zones.oceanArea2,
      };
    }

    const py = this.world.player.group.position.y;
    const h = getTerrainHeight(px, pz);
    const onPier =
      getStructureFloorY(px, pz, py) !== null &&
      Math.hypot(px - LIGHTHOUSE_CENTER.x, pz - LIGHTHOUSE_CENTER.y) > 8;
    if (onPier || (h >= -1.2 && h <= 3.2)) {
      let nearWater = onPier;
      if (!nearWater) {
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          if (getTerrainHeight(px + Math.cos(ang) * 7.0, pz + Math.sin(ang) * 7.0) < -0.25) {
            nearWater = true;
            break;
          }
        }
      }
      if (nearWater) {
        if (this.isNearActiveFrenzy(px, pz) && this.activeFrenzy) {
          return {
            canFish: true,
            habitat: this.activeFrenzy.habitat,
            isHotspot: true,
            label: GAME_TEXTS.zones.goldenFrenzy,
          };
        }
        const area = getAreaAt(px, pz);
        const habitat: FishingHabitat = area === 4 ? 'underwater' : area === 1 ? 'coast' : 'ocean';
        return {
          canFish: true,
          habitat,
          isHotspot: area === 4,
          label:
            area === 1
              ? GAME_TEXTS.zones.coastArea1
              : area === 4
                ? GAME_TEXTS.zones.aboveTrench
                : GAME_TEXTS.zones.coastOther,
        };
      }
    }

    return { canFish: false, habitat: 'coast', isHotspot: false, label: '' };
  }

  private startCastCharge(): void {
    if (!this.started || this.pausedForModal || this.isUnderwater) return;
    if (!this.hasFishingRod) {
      this.showToast(GAME_TEXTS.toasts.needFishingRod);
      return;
    }
    const zone = this.detectFishingZone();
    if (!zone.canFish) {
      this.showToast(GAME_TEXTS.toasts.needWaterEdge);
      return;
    }
    this.selectedSlot = 0;
    this.hookedSpecies = null;
    this.castDirFactor = 1;
    this.castChargeTick = 0;
    this.fishing = {
      phase: 'charging',
      habitat: zone.habitat,
      isHotspot: zone.isHotspot,
      castPower: 0.14,
      progress: 0,
      tension: 45,
      targetSweetSpot: 50,
      sweetWidth: Math.min(44, 26 + (this.toolLevel - 1) * 3),
    };
    this.emitSnapshot();
  }

  private launchCast(power: number): void {
    const zone = this.detectFishingZone();
    if (!zone.canFish) {
      this.resetFishing();
      this.showToast(GAME_TEXTS.toasts.needWaterEdge);
      return;
    }
    const p01 = THREE.MathUtils.clamp(power, 0.1, 1.0);
    this.selectedSlot = 0;
    this.hookedSpecies = null;
    this.fishing = {
      phase: 'casting',
      habitat: zone.habitat,
      isHotspot: zone.isHotspot,
      castPower: p01,
      progress: 25,
      tension: 45,
      targetSweetSpot: 50,
      sweetWidth: Math.min(44, 26 + (this.toolLevel - 1) * 3),
    };
    this.fishingTimer = 0.52;
    cozyAudio.playLineCastWhir(p01);

    this.world.player.group.updateMatrixWorld(true);
    this.castStartPos.set(0.42, 2.0, -1.6).applyMatrix4(this.world.player.group.matrixWorld);

    const dirX = -Math.sin(this.world.player.group.rotation.y);
    const dirZ = -Math.cos(this.world.player.group.rotation.y);
    const px = this.world.player.group.position.x;
    const pz = this.world.player.group.position.z;
    const castDist = 4.5 + p01 * 13.5;
    const waterSurface = zone.habitat === 'lake' ? 0.75 : WATER_Y;
    this.castEndPos.set(px + dirX * castDist, waterSurface, pz + dirZ * castDist);

    this.bobberPos.copy(this.castStartPos);
    this.world.bobberMesh.position.copy(this.bobberPos);
    this.world.bobberMesh.visible = true;
    this.world.fishingLine.visible = true;
    this.emitSnapshot();
  }

  public handleFishingAction(): void {
    if (!this.started || this.pausedForModal) return;

    if (!this.hasFishingRod) {
      this.showToast(GAME_TEXTS.toasts.needFishingRod);
      return;
    }

    if (
      this.fishing.phase === 'idle' ||
      this.fishing.phase === 'caught' ||
      this.fishing.phase === 'escaped'
    ) {
      this.launchCast(0.55);
      return;
    }

    if (this.fishing.phase === 'waiting') {
      this.resetFishing();
      return;
    }

    if (this.fishing.phase === 'biting') {
      if (!this.hookedSpecies) {
        this.hookedSpecies = this.pickFish(this.fishing.habitat, this.fishing.isHotspot);
      }
      const r = this.hookedSpecies.rarity;
      const rodBonus = this.toolLevel - 1;
      const sweetWidth =
        r === 'Legendaris'
          ? 10 + rodBonus * 1.8
          : r === 'Epik'
            ? 14 + rodBonus * 2.2
            : r === 'Langka'
              ? 22 + rodBonus * 2.5
              : 28 + rodBonus * 3.0;
      this.fishing.phase = 'reeling';
      this.fishing.progress = r === 'Legendaris' ? 20 : r === 'Epik' ? 24 : 28;
      this.fishing.tension = 50;
      this.fishing.targetSweetSpot = 50;
      this.fishing.sweetWidth = Math.min(46, sweetWidth);
      cozyAudio.playReelTick();
      this.emitSnapshot();
      return;
    }

    if (this.fishing.phase === 'reeling') {
      this.fishing.tension = Math.min(100, this.fishing.tension + 15);
      cozyAudio.playReelTick();
    }
  }

  private resetFishing(): void {
    this.fishing.phase = 'idle';
    this.fishing.castPower = 0;
    this.hookedSpecies = null;
    this.world.bobberMesh.visible = false;
    this.world.fishingLine.visible = false;
    this.emitSnapshot();
  }

  private pickFish(habitat: FishingHabitat, isHotspot: boolean): FishSpecies {
    const habitatPool = FISH_SPECIES.filter((f) => f.habitat === habitat);
    const pool = habitatPool.length > 0 ? habitatPool : FISH_SPECIES;

    // Silent hidden rod-level gating: Epik requires Lv >= 2, Legendaris requires Lv >= 4
    const allowed = pool.filter((f) => {
      if (f.rarity === 'Legendaris' && this.toolLevel < 4) return false;
      if (f.rarity === 'Epik' && this.toolLevel < 2) return false;
      return true;
    });
    const candidates = allowed.length > 0 ? allowed : pool.filter((f) => f.rarity === 'Umum');

    const rodBonus = Math.max(0, this.toolLevel - 1);
    const spotMult = isHotspot ? 1.85 : 1.0;

    let totalWeight = 0;
    const weights = candidates.map((sp) => {
      let w = 100;
      if (sp.rarity === 'Langka') {
        w = (26 + rodBonus * 11) * spotMult;
      } else if (sp.rarity === 'Epik') {
        w = (7 + Math.max(0, this.toolLevel - 2) * 7) * spotMult;
      } else if (sp.rarity === 'Legendaris') {
        w = (2.8 + Math.max(0, this.toolLevel - 4) * 4.5) * spotMult;
      }
      totalWeight += w;
      return w;
    });

    let r = Math.random() * totalWeight;
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }

  private updateFishing(dt: number, elapsed: number): void {
    if (this.fishing.phase === 'idle') return;

    if (this.fishing.phase === 'charging') {
      this.fishing.castPower += this.castDirFactor * 1.15 * dt;
      if (this.fishing.castPower >= 1.0) {
        this.fishing.castPower = 1.0;
        this.castDirFactor = -1;
      } else if (this.fishing.castPower <= 0.12) {
        this.fishing.castPower = 0.12;
        this.castDirFactor = 1;
      }
      this.castChargeTick -= dt;
      if (this.castChargeTick <= 0) {
        this.castChargeTick = 0.14;
        cozyAudio.playCastChargeTick(this.fishing.castPower);
      }
      return;
    }

    const rodTip = _v1.set(0.42, 2.0, -1.6).applyMatrix4(this.world.player.group.matrixWorld);
    const linePos = this.world.fishingLine.geometry.attributes.position as THREE.BufferAttribute;
    linePos.setXYZ(0, rodTip.x, rodTip.y, rodTip.z);
    linePos.setXYZ(1, this.bobberPos.x, this.bobberPos.y, this.bobberPos.z);
    linePos.needsUpdate = true;

    if (this.fishing.phase === 'casting') {
      this.fishingTimer -= dt;
      const t = THREE.MathUtils.clamp(1 - this.fishingTimer / 0.52, 0, 1);
      this.bobberPos.lerpVectors(this.castStartPos, this.castEndPos, t);
      this.bobberPos.y += Math.sin(t * Math.PI) * (2.0 + this.fishing.castPower * 3.6);
      this.world.bobberMesh.position.copy(this.bobberPos);

      if (this.fishingTimer <= 0) {
        this.bobberPos.copy(this.castEndPos);
        this.world.bobberMesh.position.copy(this.bobberPos);
        this.fishing.phase = 'waiting';
        const inFrenzy =
          this.isNearActiveFrenzy(this.bobberPos.x, this.bobberPos.z) ||
          this.isNearActiveFrenzy(
            this.world.player.group.position.x,
            this.world.player.group.position.z
          );
        this.fishingTimer = inFrenzy ? 0.65 + Math.random() * 0.75 : 1.3 + Math.random() * 1.7;
        cozyAudio.playSplash();
        this.vfx.spawnBurst(this.bobberPos.x, this.bobberPos.y, this.bobberPos.z, 'splash', 14);
        this.vfx.spawnRing(this.bobberPos.x, this.bobberPos.y + 0.06, this.bobberPos.z, 0xe0f2fe, 0.35, 2.2, 0.65);
        this.addCameraShake(0.14);
        this.emitSnapshot();
      }
      return;
    }

    if (this.fishing.phase === 'waiting') {
      this.world.bobberMesh.position.y = this.bobberPos.y + Math.sin(elapsed * 3.2) * 0.08;
      this.fishingTimer -= dt;
      if (this.fishingTimer <= 0) {
        this.hookedSpecies = this.pickFish(this.fishing.habitat, this.fishing.isHotspot);
        this.fishing.phase = 'biting';
        this.fishBiteDuration = this.hookedSpecies.rarity === 'Legendaris' ? 2.1 : 2.5;
        cozyAudio.playBite();
        this.vfx.spawnBurst(this.bobberPos.x, this.bobberPos.y, this.bobberPos.z, 'splash', 16);
        this.addCameraShake(0.28, 0.08);
        this.emitSnapshot();
      }
      return;
    }

    if (this.fishing.phase === 'biting') {
      this.world.bobberMesh.position.y =
        this.bobberPos.y - 0.16 + Math.sin(elapsed * 22) * 0.12;
      this.fishBiteDuration -= dt;
      if (this.fishBiteDuration <= 0) {
        this.fishing.phase = 'escaped';
        this.hookedSpecies = null;
        cozyAudio.playFishEscape();
        this.showToast(GAME_TEXTS.toasts.fishMissedBite);
        this.world.bobberMesh.visible = false;
        this.world.fishingLine.visible = false;
        this.emitSnapshot();
      }
      return;
    }

    if (this.fishing.phase === 'reeling') {
      this.world.bobberMesh.position.y = this.bobberPos.y + Math.sin(elapsed * 16) * 0.1;

      if (this.keys['Space'] || this.keys['KeyF']) {
        this.fishing.tension = Math.min(100, this.fishing.tension + 58 * dt);
      } else {
        this.fishing.tension = Math.max(0, this.fishing.tension - 32 * dt);
      }

      const species = this.hookedSpecies ?? this.pickFish(this.fishing.habitat, this.fishing.isHotspot);
      const r = species.rarity;
      const rodBonus = this.toolLevel - 1;

      const waveCenter =
        r === 'Legendaris'
          ? 50 + Math.sin(elapsed * 3.55) * 30 + Math.cos(elapsed * 5.6) * 9
          : r === 'Epik'
            ? 50 + Math.sin(elapsed * 2.7) * 27 + Math.cos(elapsed * 4.3) * 6
            : r === 'Langka'
              ? 50 + Math.sin(elapsed * 1.85) * 24
              : 50 + Math.sin(elapsed * 1.2) * 18;
      this.fishing.targetSweetSpot = THREE.MathUtils.clamp(waveCenter, 12, 88);

      const diff = Math.abs(this.fishing.tension - this.fishing.targetSweetSpot);
      const inZone = diff <= this.fishing.sweetWidth * 0.52;

      this.reelTickTimer -= dt;
      if ((this.keys['Space'] || this.keys['KeyF']) && this.reelTickTimer <= 0) {
        this.reelTickTimer = 0.22;
        cozyAudio.playReelTick(inZone);
      }

      const progressGain =
        r === 'Legendaris'
          ? 8 + rodBonus * 2.0
          : r === 'Epik'
            ? 14 + rodBonus * 2.5
            : r === 'Langka'
              ? 24 + rodBonus * 3.0
              : 34 + rodBonus * 4.0;
      const slackDrain =
        r === 'Legendaris' ? 20 : r === 'Epik' ? 15 : r === 'Langka' ? 11 : 8;

      if (inZone) {
        this.fishing.progress += progressGain * dt;
      } else {
        this.fishing.progress -= slackDrain * dt;
        if (Math.random() < dt * 2.8) {
          this.addCameraShake(r === 'Legendaris' ? 0.16 : 0.1);
        }
      }

      if (this.fishing.progress >= 100) {
        const weightKg = Number(
          (
            (r === 'Legendaris' ? 6.5 : r === 'Epik' ? 3.2 : r === 'Langka' ? 1.6 : 0.6) +
            Math.random() * 4.2
          ).toFixed(1)
        );
        const isNew = !this.caughtSpeciesIds.has(species.id);
        this.caughtSpeciesIds.add(species.id);
        this.totalFishCaught += 1;
        if (this.missionStep === 1 && this.m1FishCaught === 0) {
          this.m1FishCaught = 1;
        }

        const existing = this.fishInventory.find((i) => i.speciesId === species.id);
        if (existing) existing.count += 1;
        else this.fishInventory.push({ speciesId: species.id, weightKg, count: 1 });

        const inFrenzy =
          this.isNearActiveFrenzy(this.bobberPos.x, this.bobberPos.z) ||
          this.isNearActiveFrenzy(
            this.world.player.group.position.x,
            this.world.player.group.position.z
          );
        if (inFrenzy) {
          this.goldCoins += species.coinValue;
          this.stardust = Math.min(200, this.stardust + 2);
          this.emitDelta(`+2 Stardust · +${species.coinValue} Coin`, 'stardust');
        }

        // Species collection milestone: +3 Stardust every 5 unique species caught
        const earnedMilestones = Math.floor(this.caughtSpeciesIds.size / 5);
        if (earnedMilestones > this.milestoneDustClaimed) {
          const diff = earnedMilestones - this.milestoneDustClaimed;
          this.milestoneDustClaimed = earnedMilestones;
          this.stardust = Math.min(200, this.stardust + diff * 3);
          cozyAudio.playStardust();
          if (!inFrenzy) {
            this.emitDelta(`+${diff * 3} Stardust`, 'stardust');
          }
          this.showToast(
            formatText(GAME_TEXTS.toasts.speciesMilestone, { count: this.caughtSpeciesIds.size }),
            4.5
          );
        }

        this.fishing.phase = 'caught';
        this.fishing.lastCatch = { species, weightKg, isNewSpecies: isNew };
        this.hookedSpecies = null;
        this.world.bobberMesh.visible = false;
        this.world.fishingLine.visible = false;

        // Tiered Game Feel & Atmosphere Polish per Rarity (Biasa / Langka / Epik / Legendaris)
        const isLeg = r === 'Legendaris';
        const isEpic = r === 'Epik';
        const isRare = r === 'Langka';

        cozyAudio.playCatch(r);

        const bx = this.bobberPos.x;
        const by = this.bobberPos.y;
        const bz = this.bobberPos.z;
        const px = this.world.player.group.position.x;
        const py = this.world.player.group.position.y;
        const pz = this.world.player.group.position.z;

        // 1. Water breach splash + tiered sparkle fountains + concentric shockwave rings
        this.vfx.spawnBurst(bx, by + 0.2, bz, 'splash', isLeg ? 36 : isEpic ? 28 : isRare ? 20 : 14);
        if (isLeg) {
          this.vfx.spawnBurst(bx, by + 0.35, bz, 'sparkle_gold', 38);
          this.vfx.spawnBurst(px, py + 1.85, pz, 'sparkle_gold', 32);
          this.vfx.spawnBurst(px, py + 2.0, pz, 'sparkle_cyan', 20);
          this.vfx.spawnRing(bx, by + 0.1, bz, 0xfbbf24, 0.5, 7.2, 1.05);
          this.vfx.spawnRing(bx, by + 0.14, bz, 0xfef08a, 0.35, 5.0, 0.85);
          this.vfx.spawnRing(px, py + 0.2, pz, 0xfbbf24, 0.45, 5.8, 0.9);
        } else if (isEpic) {
          this.vfx.spawnBurst(bx, by + 0.3, bz, 'sparkle_purple', 28);
          this.vfx.spawnBurst(px, py + 1.8, pz, 'sparkle_purple', 28);
          this.vfx.spawnRing(bx, by + 0.1, bz, 0xc084fc, 0.45, 5.4, 0.88);
          this.vfx.spawnRing(px, py + 0.2, pz, 0xe879f9, 0.4, 4.2, 0.72);
        } else if (isRare) {
          this.vfx.spawnBurst(bx, by + 0.25, bz, 'sparkle_sky', 22);
          this.vfx.spawnBurst(px, py + 1.75, pz, 'sparkle_sky', 18);
          this.vfx.spawnRing(bx, by + 0.1, bz, 0x38bdf8, 0.4, 3.8, 0.72);
        } else {
          this.vfx.spawnBurst(px, py + 1.65, pz, 'sparkle_teal', 12);
          this.vfx.spawnRing(bx, by + 0.08, bz, 0x2dd4bf, 0.35, 2.8, 0.58);
        }

        // 2. Physical 3D leaping fish arc + dynamic splash flash light + character/rod recoil
        this.world.catchFishMat.color.set(species.color);
        this.world.catchFishMat.emissive.set(
          isLeg ? '#fbbf24' : isEpic ? '#c084fc' : isRare ? '#38bdf8' : '#0f172a'
        );
        this.world.catchFishMat.emissiveIntensity = isLeg ? 1.65 : isEpic ? 0.95 : isRare ? 0.45 : 0.08;
        this.world.catchBurstLight.color.set(
          isLeg ? '#fbbf24' : isEpic ? '#c084fc' : isRare ? '#38bdf8' : '#99f6e4'
        );
        const lightPeak = isLeg ? 11.0 : isEpic ? 6.5 : isRare ? 3.8 : 1.5;
        this.world.catchBurstLight.intensity = lightPeak;
        this.world.catchBurstLight.position.set(bx, by + 1.2, bz);

        this.catchFishAnim.active = true;
        this.catchFishAnim.age = 0;
        this.catchFishAnim.duration = isLeg ? 0.86 : isEpic ? 0.68 : isRare ? 0.54 : 0.42;
        this.catchFishAnim.startX = bx;
        this.catchFishAnim.startY = by + 0.15;
        this.catchFishAnim.startZ = bz;
        this.catchFishAnim.arcHeight = isLeg ? 6.3 : isEpic ? 4.7 : isRare ? 3.4 : 2.3;
        this.catchFishAnim.targetScale = isLeg ? 2.2 : isEpic ? 1.6 : isRare ? 1.22 : 0.9;
        this.catchFishAnim.lightPeak = lightPeak;
        this.catchFishAnim.rarity = r;
        this.catchFishAnim.midBurstDone = false;

        this.rodWhipTimer = isLeg ? 0.58 : isEpic ? 0.48 : 0.38;
        this.squashY = isLeg ? 1.34 : isEpic ? 1.26 : isRare ? 1.2 : 1.14;

        // 3. Hit-stop micro freeze + quadratic trauma shake + FOV punch + chromatic/bloom spike
        this.hitStopTimer = isLeg ? 0.135 : isEpic ? 0.095 : isRare ? 0.055 : 0.03;
        this.addCameraShake(
          isLeg ? 1.0 : isEpic ? 0.86 : isRare ? 0.7 : 0.52,
          isLeg ? 0.98 : isEpic ? 0.74 : isRare ? 0.46 : 0.24,
          isLeg ? 1.0 : isEpic ? 0.85 : isRare ? 0.55 : 0.25,
          isLeg ? -12.8 : isEpic ? -9.0 : isRare ? -6.2 : -3.6
        );

        // 4. Tiered edge vignette flash (white / sky / purple / gold)
        const vigColor: 'white' | 'sky' | 'purple' | 'gold' = isLeg
          ? 'gold'
          : isEpic
            ? 'purple'
            : isRare
              ? 'sky'
              : inFrenzy
                ? 'gold'
                : 'white';
        this.triggerFlashVignette(
          vigColor,
          isLeg ? 0.95 : isEpic ? 0.68 : isRare ? 0.52 : 0.42
        );

        this.catchBanner = {
          id: this.nextCatchBannerId++,
          name: species.name,
          weightKg,
          rarity: species.rarity,
          coinValue: inFrenzy ? species.coinValue * 2 : species.coinValue,
          bonusStardust: inFrenzy ? 2 : undefined,
          color: species.color,
          isNew,
        };
        this.catchBannerTimer = 4.2;

        // Single popup ONLY if this fish is newly added to the Fish Book collection
        // Wait briefly so 3D leaping fish, hit-stop, trauma shake & FOV kick play out cleanly!
        if (isNew) {
          if (this.pendingRewardTimer !== null) {
            clearTimeout(this.pendingRewardTimer);
          }
          const delayMs = isLeg ? 720 : isEpic ? 560 : isRare ? 460 : 380;
          const rewardPayload: RewardPopupState = {
            title: formatText(GAME_TEXTS.rewards.fishCatch.title, {
              name: species.name,
              weight: weightKg,
            }),
            subtitle: formatText(GAME_TEXTS.rewards.fishCatch.subtitle, {
              rarity: species.rarity,
              coins: species.coinValue,
              newTag: GAME_TEXTS.rewards.fishCatch.newTag,
            }),
            description: species.lore,
            rarity:
              species.rarity === 'Legendaris' || species.rarity === 'Epik'
                ? 'legendary'
                : species.rarity === 'Langka'
                  ? 'rare'
                  : 'normal',
            visual: 'fish',
            accentColor: species.color,
          };
          this.pendingRewardTimer = window.setTimeout(() => {
            this.pendingRewardTimer = null;
            if (this.disposed || !this.started || this.pausedForModal) return;
            this.showReward(rewardPayload);
          }, delayMs);
        }

        this.saveProgress();
        this.emitSnapshot();
        return;
      }

      if (this.fishing.progress <= 0) {
        this.fishing.phase = 'escaped';
        this.hookedSpecies = null;
        cozyAudio.playFishEscape();
        this.world.bobberMesh.visible = false;
        this.world.fishingLine.visible = false;
        this.showToast(GAME_TEXTS.toasts.fishSlackEscape);
        this.emitSnapshot();
      }
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.world.waterUniforms.uTime.value = elapsed;

    // Wave-synced drifting fleet (10 boats, 3 with chests), buoys, sea creatures & hotspots
    for (const db of this.world.driftingBoats) {
      const ang = elapsed * db.speed + db.phase;
      const bx = db.baseX + Math.cos(ang) * db.driftRadius;
      const bz = db.baseZ + Math.sin(ang * 0.85) * db.driftRadius;
      const waveY = getWaterWaveHeight(bx, bz, elapsed);
      db.group.position.set(bx, WATER_Y + waveY, bz);
      db.group.rotation.y = db.heading + Math.sin(elapsed * 0.4 + db.phase) * 0.14;
      db.group.rotation.z = Math.sin(elapsed * 1.35 + db.phase) * 0.08;
      db.group.rotation.x = Math.cos(elapsed * 1.1 + db.phase) * 0.055;
      if (db.interactable) {
        db.interactable.position.set(bx, WATER_Y + waveY, bz);
      }
    }
    for (const buoy of this.world.buoys) {
      const waveY = getWaterWaveHeight(buoy.bx, buoy.bz, elapsed);
      buoy.group.position.y = WATER_Y + waveY;
      buoy.group.rotation.z = Math.sin(elapsed * 1.6 + buoy.phase) * 0.12;
      buoy.group.rotation.x = Math.cos(elapsed * 1.3 + buoy.phase) * 0.09;
    }
    for (const sc of this.world.seaCreatures) {
      const ang = elapsed * sc.speed + sc.phase;
      const sx = sc.cx + Math.cos(ang) * sc.radius;
      const sz = sc.cz + Math.sin(ang) * sc.radius;
      if (sc.kind === 'dolphin') {
        const arc = Math.sin(elapsed * 2.2 + sc.phase);
        const waveY = getWaterWaveHeight(sx, sz, elapsed);
        sc.group.position.set(sx, WATER_Y + waveY + Math.max(-0.7, arc * 1.7), sz);
        sc.group.rotation.y = -ang;
        sc.group.rotation.x = Math.cos(elapsed * 2.2 + sc.phase) * 0.55;
      } else if (sc.kind === 'manta') {
        sc.group.position.set(sx, sc.baseY + Math.sin(elapsed * 0.9 + sc.phase) * 1.1, sz);
        sc.group.rotation.y = -ang;
        sc.group.rotation.x = Math.cos(elapsed * 0.9 + sc.phase) * 0.1;
      } else if (sc.kind === 'turtle') {
        const waveY = getWaterWaveHeight(sx, sz, elapsed);
        const swimY = Math.min(
          WATER_Y + waveY - 0.35,
          sc.baseY + Math.sin(elapsed * 1.1 + sc.phase) * 0.45
        );
        sc.group.position.set(sx, swimY, sz);
        sc.group.rotation.y = -ang;
        sc.group.rotation.x = Math.cos(elapsed * 1.1 + sc.phase) * 0.08;
        sc.group.rotation.z = Math.sin(elapsed * 0.9 + sc.phase) * 0.06;
        if (sc.limbs && sc.limbs.length >= 4) {
          const flap = Math.sin(elapsed * 3.2 + sc.phase) * 0.46;
          sc.limbs[0].rotation.z = flap;
          sc.limbs[1].rotation.z = -flap;
          sc.limbs[2].rotation.z = -flap * 0.55;
          sc.limbs[3].rotation.z = flap * 0.55;
        }
      } else {
        const pulse = Math.sin(elapsed * 1.5 + sc.phase);
        sc.group.position.set(sx, sc.baseY + pulse * 1.8, sz);
        sc.group.scale.set(1 - pulse * 0.08, 1 + pulse * 0.12, 1 - pulse * 0.08);
      }
    }
    this.world.hotspots.forEach((hs, idx) => {
      const s = 1 + Math.sin(elapsed * 2.2 + idx) * 0.1;
      hs.ringMesh.scale.set(s, s, 1);
      hs.ringMesh.position.y = WATER_Y + getWaterWaveHeight(hs.position.x, hs.position.z, elapsed) + 0.14;
    });
    this.world.stardustParticles.rotation.y = elapsed * 0.015;
    this.world.sacredPetals.rotation.y = -elapsed * 0.035;
    this.world.sacredPetals.position.y = Math.sin(elapsed * 0.7) * 0.45;

    // Thin Flowing Wind Wisps & Peaceful Drifting Clouds VFX
    for (const w of this.world.windWisps) {
      w.mesh.position.x += w.speed * dt;
      w.mesh.position.y = w.baseY + Math.sin(elapsed * 1.4 + w.phase) * 0.9;
      if (w.mesh.position.x > 210) {
        w.mesh.position.x = -210;
      }
    }
    for (let i = 0; i < this.world.clouds.length; i++) {
      const c = this.world.clouds[i];
      c.position.x += (1.6 + (i % 3) * 0.5) * dt;
      if (c.position.x > 280) c.position.x = -280;
    }

    // Living World Animations: Seagulls, Butterflies, Fish Schools, Chimney Smoke & Chest Sparkles
    for (const b of this.world.birds) {
      const ang = elapsed * b.speed + b.phase;
      const nx = b.cx + Math.cos(ang) * b.radius;
      const nz = b.cz + Math.sin(ang) * b.radius;
      b.group.position.set(nx, b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 1.6, nz);
      b.group.rotation.y = -ang;
      const flap = Math.sin(elapsed * 7.5 + b.phase) * 0.45;
      b.wingL.rotation.z = -flap;
      b.wingR.rotation.z = flap;
    }
    for (const bf of this.world.butterflies) {
      bf.group.position.set(
        bf.bx + Math.sin(elapsed * 1.4 + bf.phase) * 2.1,
        bf.by + Math.cos(elapsed * 2.2 + bf.phase) * 0.55,
        bf.bz + Math.cos(elapsed * 1.1 + bf.phase) * 2.1
      );
      bf.group.rotation.y = Math.sin(elapsed * 0.9 + bf.phase) * 1.8;
      const bFlap = Math.sin(elapsed * 16 + bf.phase) * 0.85;
      bf.wingL.rotation.y = bFlap;
      bf.wingR.rotation.y = -bFlap;
    }
    for (const fs of this.world.fishSchools) {
      const ang = elapsed * fs.speed + fs.phase;
      fs.group.position.set(
        fs.cx + Math.cos(ang) * fs.radius,
        fs.cy + Math.sin(elapsed * 2.0 + fs.phase) * 0.16,
        fs.cz + Math.sin(ang) * fs.radius
      );
      fs.group.rotation.y = -ang;
    }
    for (const sm of this.world.smokePuffs) {
      const t = (elapsed * 0.48 + sm.phase) % 3.0;
      sm.mesh.position.set(
        sm.bx + Math.sin(elapsed * 1.2 + sm.phase) * 0.45 + t * 0.35,
        sm.by + t * 2.1,
        sm.bz + Math.cos(elapsed * 0.9 + sm.phase) * 0.25
      );
      sm.mesh.scale.setScalar(0.55 + t * 0.55);
    }
    for (let i = 0; i < this.world.chestSparkles.length; i++) {
      const sp = this.world.chestSparkles[i];
      sp.rotation.y = elapsed * 1.35 + i;
      sp.position.y = Math.sin(elapsed * 2.6 + i) * 0.14;
    }

    // Real-World Dynamic Motion: Rotating Lighthouse Beacon, Fluttering Village Bunting,
    // Hanging Drying Fish, Living Idle NPCs, Floating Gems/Runes, Flickering Flames & Waterfall Splash
    this.world.lighthouseBeaconGroup.rotation.y += dt * 0.68;

    for (const bf of this.world.buntingFlags) {
      bf.mesh.rotation.x = Math.sin(elapsed * 3.8 + bf.phase) * 0.26;
      bf.mesh.rotation.z = Math.cos(elapsed * 2.9 + bf.phase) * 0.14;
    }
    for (const df of this.world.dryingFish) {
      df.group.rotation.z = Math.sin(elapsed * 1.9 + df.phase) * 0.14;
      df.group.rotation.x = Math.cos(elapsed * 1.45 + df.phase) * 0.08;
    }
    for (const npc of this.world.animatedNpcs) {
      npc.group.position.y = npc.baseY + Math.sin(elapsed * 2.1 + npc.phase) * 0.035;
      npc.group.scale.y = 1 + Math.sin(elapsed * 2.4 + npc.phase) * 0.015;
      npc.group.rotation.y = npc.baseRotY + Math.sin(elapsed * 0.72 + npc.phase) * 0.18;
    }
    for (const gem of this.world.floatingGems) {
      gem.mesh.position.y = gem.baseY + Math.sin(elapsed * gem.speed + gem.phase) * 0.18;
      gem.mesh.rotation.y += dt * gem.speed * 0.85;
    }
    for (const fv of this.world.flameVisuals) {
      const flicker = 0.88 + Math.sin(elapsed * 14.0 + fv.phase) * 0.12 + Math.cos(elapsed * 23.0 + fv.phase) * 0.07;
      fv.mesh.scale.set(
        fv.baseScale * (0.94 + Math.sin(elapsed * 11.0 + fv.phase) * 0.08),
        fv.baseScale * flicker,
        fv.baseScale * (0.94 + Math.cos(elapsed * 12.5 + fv.phase) * 0.08)
      );
      if (fv.light) {
        fv.light.intensity = fv.baseIntensity * flicker;
      }
    }
    {
      const splashPulse = 0.88 + Math.sin(elapsed * 4.4) * 0.16;
      this.world.waterfallSplash.scale.set(splashPulse, splashPulse, 1);
      this.world.waterfallSplash.rotation.z += dt * 0.5;
    }

    // Bubble air vents animation
    for (let i = 0; i < this.bubbleSeeds.length; i++) {
      const seed = this.bubbleSeeds[i];
      const vent = this.world.bubbleVents[seed.ventIdx];
      const cycle = (elapsed * 1.6 + seed.phase) % 6.0;
      _v1.set(
        vent.position.x + seed.ox + Math.sin(elapsed * 2 + i) * 0.25,
        vent.position.y + 0.4 + cycle * 2.1,
        vent.position.z + seed.oz
      );
      _quat.identity();
      _scale.setScalar(0.6 + (cycle / 6) * 0.65);
      _mat4.compose(_v1, _quat, _scale);
      this.world.bubbleParticles.setMatrixAt(i, _mat4);
    }
    this.world.bubbleParticles.instanceMatrix.needsUpdate = true;

    // Subtle Grand Tree Vein Pulse & Ending Red -> Luminous Blue Transition
    if (this.endingCompleted && this.endingLerp < 1) {
      this.endingLerp = Math.min(1, this.endingLerp + dt * 0.35);
    }
    const veinPulse = 1 + Math.sin(elapsed * 2.1) * 0.22;
    if (this.endingLerp > 0) {
      _colA.set('#ff2a3c').lerp(_colB.set('#38bdf8'), this.endingLerp);
      for (let i = 0; i < this.world.grandTreeCrackMats.length; i++) {
        const m = this.world.grandTreeCrackMats[i];
        m.emissive.copy(_colA);
        m.emissiveIntensity = (i === 0 ? 3.0 : 4.6) * veinPulse;
      }
      for (const bm of this.world.grandTreeBasicVeins) {
        bm.color.copy(_colA);
      }
      (this.world.grandTreeBeaconMesh.material as THREE.MeshBasicMaterial).color.copy(_colA);
      for (const l of this.world.underwaterCrackLights) {
        l.color.copy(_colA);
      }
      _colA.set('#5ca34b').lerp(_colB.set('#4ade80'), this.endingLerp);
      for (const fm of this.world.grandTreeFoliageMats) {
        fm.color.copy(_colA);
        fm.emissive.set('#15803d').multiplyScalar(this.endingLerp * 0.65);
      }
    } else {
      for (let i = 0; i < this.world.grandTreeCrackMats.length; i++) {
        this.world.grandTreeCrackMats[i].emissiveIntensity = (i === 0 ? 3.0 : 4.6) * veinPulse;
      }
    }

    // Decay transient Game Juice timers & update pooled particle bursts
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.65);
    this.shockSpike = Math.max(0, this.shockSpike - dt * 2.4);
    this.bloomBoost = Math.max(0, this.bloomBoost - dt * 1.35);
    this.fovKick = THREE.MathUtils.damp(this.fovKick, 0, 8.5, dt);
    if (this.rodWhipTimer > 0) {
      this.rodWhipTimer = Math.max(0, this.rodWhipTimer - dt);
    }
    if (this.traumaAlertTimer > 0) {
      this.traumaAlertTimer = Math.max(0, this.traumaAlertTimer - dt);
    }

    let simDt = dt;
    if (this.hitStopTimer > 0 && this.started && (!this.pausedForModal || this.isDialogOpen)) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      simDt = dt * 0.08;
    }

    this.vfx.update(simDt);
    this.updateCatchFishVisual(simDt, elapsed);

    if (this.activeCutscene) {
      this.activeCutscene.timer += dt;
      if (this.activeCutscene.kind === 'intro') {
        this.updateIntroCutscene(this.activeCutscene.timer, dt);
      } else {
        this.updateEndingCutscene(this.activeCutscene.timer);
      }
      if (this.activeCutscene && this.activeCutscene.timer >= this.activeCutscene.duration) {
        this.skipCutscene();
      }
    } else if (this.prospectAnim) {
      this.elapsedSeconds += dt;
      this.updateProspectCamera(dt);
      this.updateTimersAndSnapshot(dt);
    } else if (this.started && (!this.pausedForModal || this.isDialogOpen)) {
      if (!this.isDialogOpen) {
        this.elapsedSeconds += dt;
        if (this.guardCooldownTimer > 0) {
          this.guardCooldownTimer = Math.max(0, this.guardCooldownTimer - dt);
        }
        this.updateWorldEvents(simDt, elapsed, true);
        this.updatePlayerAndCamera(simDt, elapsed);
        this.updateArea5Guards(simDt, elapsed);
        this.updateFishing(simDt, elapsed);
      } else {
        // Keep player camera live & event visuals gently pulsing during dialog!
        this.updateWorldEvents(dt, elapsed, false);
        this.updateCameraTransform(dt, elapsed);
      }
      this.updateTimersAndSnapshot(dt);
    } else if (!this.started) {
      // Home Screen gentle camera framing Area 1 Spawn & distant glowing Red Grand Tree Weenie
      const titleAngle = Math.sin(elapsed * 0.18) * 0.14;
      this.camera.position.set(30 + Math.sin(titleAngle) * 16, 11.5, 212);
      this.camera.lookAt(14, 34, -80);
    }

    if (this.activeCutscene?.kind === 'intro' && this.introScene) {
      this.renderer.toneMappingExposure = 0.98;
      this.renderer.render(this.introScene.scene, this.introScene.camera);
    } else {
      // Dynamic FOV Juice (widens gently while sailing, narrows on focus, punches cleanly on catch)
      const baseTargetFov = this.activeCutscene || this.prospectAnim
        ? 58
        : this.isDialogOpen
          ? 57.5
          : this.fishing.phase === 'reeling' || this.fishing.phase === 'biting'
            ? 56.5
            : this.isOnBoat
              ? 62 + Math.min(4.5, Math.abs(this.boatSpeedSmooth) * 0.28)
              : 62;
      const targetFov = THREE.MathUtils.clamp(baseTargetFov + this.fovKick, 44, 74);
      const fovDamp = Math.abs(this.fovKick) > 0.35 ? 14.0 : 6.0;
      this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, fovDamp, dt);
      if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
      }

      const px = this.world.player.group.position.x;
      const pz = this.world.player.group.position.z;
      const insideCaveNow = isInsideCave(px, pz);

      this.world.skyMesh.position.copy(this.camera.position);
      this.world.caveInteriorGroup.visible = insideCaveNow;

      this.renderer.toneMappingExposure = this.settings.atmosphereFx
        ? 0.98
        : this.settings.postProcess.exposure;

      const currentArea = this.isUnderwater ? 4 : getAreaAt(px, pz);
      this.postPipeline.update(dt, elapsed, {
        areaId: currentArea,
        isInsideCave: insideCaveNow,
        isUnderwater: this.isUnderwater,
        isDialogOrCutscene: Boolean(this.activeCutscene || this.prospectAnim || this.isDialogOpen),
        endingCompleted: this.endingCompleted,
        oxygen: this.oxygen,
        shockSpike: this.shockSpike,
        bloomBoost: this.bloomBoost,
      });
      this.postPipeline.render(this.renderer, this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateWorldEvents(dt: number, elapsed: number, advanceTimers: boolean): void {
    if (advanceTimers) {
      if (this.activeMeteor) {
        this.activeMeteor.timeLeft -= dt;
        if (this.activeMeteor.timeLeft <= 0) {
          this.activeMeteor = null;
          this.meteorCooldown = 48;
          this.world.meteorVisual.group.visible = false;
          this.world.meteorVisual.interactable.collected = true;
        }
      } else {
        this.meteorCooldown -= dt;
        if (this.meteorCooldown <= 0) {
          const spot = METEOR_SPOTS[this.meteorSpotIdx % METEOR_SPOTS.length];
          this.meteorSpotIdx += 1;
          this.activeMeteor = {
            x: spot.x,
            z: spot.z,
            areaId: spot.areaId,
            timeLeft: 105,
          };
          this.world.meteorVisual.interactable.position.set(spot.x, WATER_Y, spot.z);
          this.world.meteorVisual.interactable.collected = false;
          this.world.meteorVisual.group.visible = true;
          cozyAudio.playStardust();
          this.showToast(
            formatText(GAME_TEXTS.toasts.meteorSpawned, { area: AREAS[spot.areaId].name }),
            4.8
          );
        }
      }

      if (this.activeFrenzy) {
        this.activeFrenzy.timeLeft -= dt;
        if (this.activeFrenzy.timeLeft <= 0) {
          this.activeFrenzy = null;
          this.frenzyCooldown = 42;
          this.world.frenzyVisual.group.visible = false;
        }
      } else {
        this.frenzyCooldown -= dt;
        if (this.frenzyCooldown <= 0) {
          const spot = FRENZY_SPOTS[this.frenzySpotIdx % FRENZY_SPOTS.length];
          this.frenzySpotIdx += 1;
          this.activeFrenzy = {
            x: spot.x,
            z: spot.z,
            areaId: spot.areaId,
            habitat: spot.habitat,
            timeLeft: 115,
          };
          this.world.frenzyVisual.group.visible = true;
          cozyAudio.playCoin();
          this.showToast(
            formatText(GAME_TEXTS.toasts.frenzySpawned, { area: AREAS[spot.areaId].name }),
            4.8
          );
        }
      }
    }

    if (this.activeMeteor) {
      const m = this.activeMeteor;
      const waveY = getWaterWaveHeight(m.x, m.z, elapsed);
      const mv = this.world.meteorVisual;
      mv.group.position.set(m.x, WATER_Y + waveY, m.z);
      mv.crystal.rotation.y = elapsed * 1.8;
      mv.crystal.position.y = 1.45 + Math.sin(elapsed * 2.6) * 0.25;
      const rs = 1 + Math.sin(elapsed * 3.2) * 0.14;
      mv.ring.scale.set(rs, rs, 1);
      mv.interactable.position.set(m.x, WATER_Y + waveY, m.z);
    }

    if (this.activeFrenzy) {
      const f = this.activeFrenzy;
      const waveY = getWaterWaveHeight(f.x, f.z, elapsed);
      const fv = this.world.frenzyVisual;
      fv.group.position.set(f.x, WATER_Y + waveY, f.z);
      const s1 = 1 + Math.sin(elapsed * 2.4) * 0.08;
      const s2 = 1 + Math.cos(elapsed * 2.8) * 0.12;
      fv.outerRing.scale.set(s1, s1, 1);
      fv.innerRing.scale.set(s2, s2, 1);
      fv.motes.rotation.y = elapsed * 1.45;
    }
  }

  private updateTimersAndSnapshot(dt: number): void {
    if (this.monologueTimer > 0) {
      this.monologueTimer -= dt;
      if (this.monologueTimer <= 0) {
        this.monologue = null;
        this.emitSnapshot();
      }
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitSnapshot();
      }
    }
    if (this.feedbackDeltaTimer > 0) {
      this.feedbackDeltaTimer -= dt;
      if (this.feedbackDeltaTimer <= 0) {
        this.feedbackDelta = null;
        this.emitSnapshot();
      }
    }
    if (this.catchBannerTimer > 0) {
      this.catchBannerTimer -= dt;
      if (this.catchBannerTimer <= 0) {
        this.catchBanner = null;
        this.emitSnapshot();
      }
    }
    if (this.flashVignetteTimer > 0) {
      this.flashVignetteTimer -= dt;
      if (this.flashVignetteTimer <= 0) {
        this.flashVignette = null;
        this.emitSnapshot();
      }
    }

    const highFreqFishing =
      this.fishing.phase === 'charging' ||
      this.fishing.phase === 'casting' ||
      this.fishing.phase === 'reeling';
    this.snapshotTick += dt;
    if (highFreqFishing || this.snapshotTick >= 0.16) {
      this.snapshotTick = 0;
      this.emitSnapshot();
    }
  }

  private updateIntroCutscene(t: number, dt = 0): void {
    if (!this.activeCutscene || !this.introScene) return;
    const res = this.introScene.update(t, dt);
    if (res.waveCrashNow) {
      cozyAudio.playStormWaveCrash();
    }

    if (res.sceneIdx !== this.activeCutscene.lastSceneIdx) {
      this.activeCutscene.lastSceneIdx = res.sceneIdx;
      if (res.sceneIdx === 1) {
        cozyAudio.setIntroMusicPhase('tense', false);
      }
      const introScenes = GAME_TEXTS.cutscenes.intro;
      const sc = introScenes[res.sceneIdx] ?? introScenes[0];
      this.callbacks.onCutscene({
        kind: 'intro',
        stepLabel: sc.stepLabel,
        title: sc.title,
        caption: sc.caption,
        skippable: true,
      });
    }

    if (res.waveHitPlayerNow) {
      this.finishIntroWithBlackout();
    }
  }

  private updateEndingCutscene(t: number): void {
    if (!this.activeCutscene) return;
    const u = Math.min(1, t / this.activeCutscene.duration);
    const angle = -0.6 + u * 1.9;
    this.camera.position.set(
      AREA5_CENTER.x + Math.sin(angle) * 58,
      58 + Math.sin(u * Math.PI) * 10,
      AREA5_CENTER.y + Math.cos(angle) * 58
    );
    this.camera.lookAt(AREA5_CENTER.x, 52, AREA5_CENTER.y);

    if (this.activeCutscene.lastSceneIdx !== 0) {
      this.activeCutscene.lastSceneIdx = 0;
      const endCut = GAME_TEXTS.cutscenes.ending;
      this.callbacks.onCutscene({
        kind: 'ending',
        stepLabel: endCut.stepLabel,
        title: endCut.title,
        caption: endCut.caption,
        skippable: true,
      });
    }
  }

  private startProspectCamera(kind: 'cliff' | 'lighthouse'): void {
    this.keys = {};
    this.isDragging = false;
    this.prospectAnim = {
      kind,
      timer: 0,
      duration: 12.0,
      startPos: this.currentCamPos.clone(),
      startLook: this.currentLookAt.clone(),
      lastStage: -1,
    };
  }

  private updateProspectCamera(dt: number): void {
    if (!this.prospectAnim) return;
    this.prospectAnim.timer += dt;
    const t = this.prospectAnim.timer;
    const p = this.world.player.group.position;

    // Anchor vantage slightly behind & above player
    const baseVantageX = p.x + (this.prospectAnim.kind === 'cliff' ? 14 : 10);
    const baseVantageY = p.y + (this.prospectAnim.kind === 'cliff' ? 12 : 8.5);
    const baseVantageZ = p.z + (this.prospectAnim.kind === 'cliff' ? 14 : 10);

    // Focal targets across the archipelago: Area 4 Red Trench -> Area 2 Ocean & Area 3 -> Area 5 Grand Tree
    const focusA = _v1.set(120, 4, -45); // Area 4 red trench
    const focusB = _v2.set(-25, 4, 12); // Area 2 ocean & Area 3 forest
    const focusC = _v3.set(AREA5_CENTER.x, 58, AREA5_CENTER.y); // Area 5 Grand Tree Weenie

    let stage = 0;
    if (t < 2.4) {
      // Phase 1 (2.4s): Slowly pull away from player's position
      stage = 0;
      const u = t / 2.4;
      const ease = u * u * (3 - 2 * u);
      _v4.set(baseVantageX, baseVantageY, baseVantageZ);
      this.camera.position.lerpVectors(this.prospectAnim.startPos, _v4, ease);
      _v5.lerpVectors(this.prospectAnim.startLook, focusA, ease);
      this.camera.lookAt(_v5);
    } else if (t < 9.6) {
      // Phase 2 (7.2s): Slow smooth rotation focusing sequentially on key archipelago landmarks
      stage = t < 4.8 ? 1 : t < 7.2 ? 2 : 3;
      const u = (t - 2.4) / 7.2;
      const rot = (u - 0.5) * 1.1;
      const radius = this.prospectAnim.kind === 'cliff' ? 18 : 12;
      this.camera.position.set(
        p.x + Math.sin(rot) * radius + 6,
        baseVantageY + Math.sin(u * Math.PI) * 3.2,
        p.z + Math.cos(rot) * radius + 6
      );
      if (u < 0.38) {
        _v4.lerpVectors(focusA, focusB, u / 0.38);
      } else {
        _v4.lerpVectors(focusB, focusC, (u - 0.38) / 0.62);
      }
      this.camera.lookAt(_v4);
    } else {
      // Phase 3 (2.4s): Smoothly glide back to normal gameplay camera behind player
      stage = 4;
      const u = Math.min(1, (t - 9.6) / 2.4);
      const ease = u * u * (3 - 2 * u);
      const endRot = 0.55;
      const radius = this.prospectAnim.kind === 'cliff' ? 18 : 12;
      _v4.set(
        p.x + Math.sin(endRot) * radius + 6,
        baseVantageY,
        p.z + Math.cos(endRot) * radius + 6
      );
      this.camera.position.lerpVectors(_v4, this.currentCamPos, ease);
      _v5.lerpVectors(focusC, this.currentLookAt, ease);
      this.camera.lookAt(_v5);
    }

    if (stage !== this.prospectAnim.lastStage) {
      this.prospectAnim.lastStage = stage;
      const prospectText = GAME_TEXTS.cutscenes.prospect;
      this.callbacks.onCutscene({
        kind: 'prospect',
        stepLabel:
          this.prospectAnim.kind === 'cliff'
            ? prospectText.cliffStepLabel
            : prospectText.lighthouseStepLabel,
        title:
          this.prospectAnim.kind === 'cliff'
            ? prospectText.cliffTitle
            : prospectText.lighthouseTitle,
        caption: prospectText.stages[stage] ?? prospectText.stages[0],
        skippable: false,
      });
    }

    if (t >= this.prospectAnim.duration) {
      this.prospectAnim = null;
      this.callbacks.onCutscene(null);
      this.emitSnapshot();
    }
  }

  private updatePlayerAndCamera(dt: number, elapsed: number): void {
    // Arrow keys also rotate camera gently for laptop trackpads
    if (this.keys['ArrowLeft']) this.camYaw += 1.8 * dt;
    if (this.keys['ArrowRight']) this.camYaw -= 1.8 * dt;
    if (this.keys['ArrowUp'])
      this.camPitchOffset = THREE.MathUtils.clamp(this.camPitchOffset - 1.0 * dt, -0.45, 0.55);
    if (this.keys['ArrowDown'])
      this.camPitchOffset = THREE.MathUtils.clamp(this.camPitchOffset + 1.0 * dt, -0.45, 0.55);

    const forwardInput = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0);
    const strafeInput = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0);

    const p = this.world.player.group.position;
    let isMoving = false;

    if (this.isOnBoat) {
      if ((forwardInput !== 0 || strafeInput !== 0) && this.fishing.phase !== 'idle') {
        this.resetFishing();
      }
      this.boatHeading -= strafeInput * 1.5 * dt;
      const targetBoatSpeed = forwardInput * 14.4; // reduced 40% for relaxed sailing
      this.boatSpeedSmooth = THREE.MathUtils.damp(this.boatSpeedSmooth, targetBoatSpeed, 5.5, dt);
      const boatSpeed = this.boatSpeedSmooth;
      const rawBoatX = p.x - Math.sin(this.boatHeading) * boatSpeed * dt;
      const rawBoatZ = p.z - Math.cos(this.boatHeading) * boatSpeed * dt;
      const boatSolidPos = resolveSolidCollisions(
        rawBoatX,
        rawBoatZ,
        WATER_Y,
        2.35,
        this.world.solidColliders,
        true
      );
      const nx = boatSolidPos.x;
      const nz = boatSolidPos.z;

      if (getTerrainHeight(nx, nz) < -0.45 && Math.abs(nx) < 280 && Math.abs(nz) < 280) {
        p.x = nx;
        p.z = nz;
      }
      const waveY = getWaterWaveHeight(p.x, p.z, elapsed);
      const rollWave = Math.sin(p.x * 0.08 + elapsed * 1.45) * 0.065 + strafeInput * 0.075;
      const pitchWave = Math.cos(p.z * 0.095 + elapsed * 1.15) * 0.055 - forwardInput * 0.035;

      p.y = WATER_Y + 0.75 + waveY;
      this.world.boatGroup.position.set(p.x, WATER_Y + waveY, p.z);
      this.world.boatGroup.rotation.set(pitchWave, this.boatHeading, rollWave);
      this.world.player.group.rotation.y = this.boatHeading;
      this.isUnderwater = false;
      this.oxygen = Math.min(100, this.oxygen + 25 * dt);

      const boatMoving = Math.abs(boatSpeed) > 2.2;
      if (boatMoving) {
        this.boatVfxTimer -= dt;
        if (this.boatVfxTimer <= 0) {
          this.boatVfxTimer = 0.24;
          const bowX = p.x - Math.sin(this.boatHeading) * 3.1;
          const bowZ = p.z - Math.cos(this.boatHeading) * 3.1;
          this.vfx.spawnBurst(bowX, WATER_Y + waveY + 0.15, bowZ, 'splash', 5);
        }
      }
      this.world.boatWakeRings.forEach((wr, i) => {
        wr.visible = boatMoving;
        if (boatMoving) {
          const cycle = (elapsed * 1.8 + i * 0.25) % 1;
          const backDist = 3.2 + cycle * 6.5;
          const wx = p.x + Math.sin(this.boatHeading) * backDist;
          const wz = p.z + Math.cos(this.boatHeading) * backDist;
          wr.position.set(wx, WATER_Y + getWaterWaveHeight(wx, wz, elapsed) + 0.14, wz);
          wr.scale.setScalar(0.8 + cycle * 2.1);
        }
      });
    } else {
      this.boatSpeedSmooth = 0;
      this.world.boatWakeRings.forEach((wr) => {
        wr.visible = false;
      });
      // Even when docked/idle, the boat gently bobs & rolls with the ocean waves
      {
        const bx = this.world.boatGroup.position.x;
        const bz = this.world.boatGroup.position.z;
        const idleWaveY = getWaterWaveHeight(bx, bz, elapsed);
        this.world.boatGroup.position.y = WATER_Y + idleWaveY;
        this.world.boatGroup.rotation.z = Math.sin(elapsed * 1.35 + bx * 0.1) * 0.055;
        this.world.boatGroup.rotation.x = Math.cos(elapsed * 1.1 + bz * 0.1) * 0.04;
      }
      const moveAngle = this.camYaw;
      _v2.set(
        -Math.sin(moveAngle) * forwardInput + Math.cos(moveAngle) * strafeInput,
        0,
        -Math.cos(moveAngle) * forwardInput - Math.sin(moveAngle) * strafeInput
      );
      if (_v2.lengthSq() > 0.001) {
        _v2.normalize();
        isMoving = true;
        if (this.fishing.phase !== 'idle') {
          this.resetFishing();
        }
      }

      // Movement speed reduced 40% for calm cozy exploration
      const moveSpeed = this.isUnderwater ? 7.5 : 8.7;
      let nx = p.x + _v2.x * moveSpeed * dt;
      let nz = p.z + _v2.z * moveSpeed * dt;

      if (p.x > 2500) {
        const cdx = nx - CAVE_INTERIOR_CENTER.x;
        const cdz = nz - CAVE_INTERIOR_CENTER.y;
        const cdist = Math.hypot(cdx, cdz);
        const maxR = CAVE_INTERIOR_RADIUS - 3.5;
        if (cdist > maxR && cdist > 0.001) {
          nx = CAVE_INTERIOR_CENTER.x + (cdx / cdist) * maxR;
          nz = CAVE_INTERIOR_CENTER.y + (cdz / cdist) * maxR;
        }
      } else {
        nx = THREE.MathUtils.clamp(nx, -275, 275);
        nz = THREE.MathUtils.clamp(nz, -275, 275);
      }

      // Solid collision against rocks, fences, houses, trees, stalagmites & structures
      const solidPos = resolveSolidCollisions(nx, nz, p.y, 0.56, this.world.solidColliders, false);
      nx = solidPos.x;
      nz = solidPos.z;

      // Constrain cleanly inside/outside Doorless Lighthouse cylinder & core pillar
      const lhConstrained = constrainLighthousePosition(p.x, p.z, nx, nz, p.y);
      nx = lhConstrained.x;
      nz = lhConstrained.z;

      const nextGround = getTerrainHeight(nx, nz);
      const nextStructY = getStructureFloorY(nx, nz, p.y);

      let inLakeWater = false;
      let lakeDepth = 0;
      for (const lake of LAKES) {
        if (Math.hypot(nx - lake.center.x, nz - lake.center.y) < lake.radius - 0.8) {
          inLakeWater = true;
          lakeDepth = lake.waterY - nextGround;
          if (!this.discoveredLakeIds.has(lake.id)) {
            this.discoveredLakeIds.add(lake.id);
            this.showToast(formatText(GAME_TEXTS.toasts.lakeFound, { name: lake.name }));
          }
        }
      }

      // Auto-discover Area 1 Prospect Terrace overlooking Area 2, Area 4 & Grand Tree Weenie
      if (!this.discoveredProspect && Math.hypot(nx - 75, nz - 90) < 12 && p.y > 18) {
        this.discoveredProspect = true;
        this.stardust = Math.min(200, this.stardust + 3);
        cozyAudio.playStardust();
        this.showToast(GAME_TEXTS.toasts.prospectFound);
        this.startProspectCamera('cliff');
        this.saveProgress();
      }

      // Auto-discover Lighthouse 3rd-Floor Refuge (looking out to Area 3 & Area 5!)
      if (
        !this.discoveredLighthouse &&
        Math.hypot(nx - LIGHTHOUSE_CENTER.x, nz - LIGHTHOUSE_CENTER.y) < 5.0 &&
        p.y >= LIGHTHOUSE_FLOOR3_Y - 0.6
      ) {
        this.discoveredLighthouse = true;
        this.stardust = Math.min(200, this.stardust + 3);
        cozyAudio.playStardust();
        this.showToast(GAME_TEXTS.toasts.lighthouseFound);
        this.startProspectCamera('lighthouse');
        this.saveProgress();
      }

      // Area 5 Guardian Front Gate Block (steer toward western secret gap!)
      const guardianBlock =
        Math.hypot(nx - 10, nz + 116) < 10.0 && p.y < 12.0 && this.m5RunesSolved < 3;
      const cliffSummitBlock =
        Math.hypot(nx - AREA5_CENTER.x, nz - AREA5_CENTER.y) < 25.0 &&
        p.y < 29.0 &&
        this.m5RunesSolved < 3;

      // Water collision: allow wading into shallows, stop ONLY at neck depth (~1.55 below surface) unless on a pier/bridge or inside dry cave!
      const nextInsideCave = isInsideCave(nx, nz);
      const isNeckDeepOcean = !nextInsideCave && nextStructY === null && WATER_Y - nextGround >= 1.55;
      const isNeckDeepLake = !nextInsideCave && inLakeWater && lakeDepth >= 1.45;

      if (guardianBlock || cliffSummitBlock) {
        this.showMonologue(GAME_TEXTS.storyMonologues.guardianBlock);
      } else if (!this.hasDivingTool && (isNeckDeepOcean || isNeckDeepLake)) {
        if (elapsed - this.lastTraumaAt > 2.8) {
          this.lastTraumaAt = elapsed;
          this.traumaAlertTimer = 1.3;
          const line =
            WATER_TRAUMA_LINES[Math.floor(Math.random() * WATER_TRAUMA_LINES.length)];
          this.showMonologue(line, 4.2);
          this.emitDelta(GAME_TEXTS.deltas.trauma, 'warning');
          cozyAudio.playTrauma();
          this.addCameraShake(0.45, 0.85, 0);
          this.vfx.spawnBurst(p.x, p.y + 0.5, p.z, 'trauma', 16);
        }
      } else {
        p.x = nx;
        p.z = nz;
      }

      const groundY = getTerrainHeight(p.x, p.z);
      const structY = getStructureFloorY(p.x, p.z, p.y);
      const insideCaveAtPos = isInsideCave(p.x, p.z);

      if (!insideCaveAtPos && this.hasDivingTool && structY === null && groundY < -1.4 && p.y < WATER_Y + 0.35) {
        this.isUnderwater = true;
      } else if (insideCaveAtPos || (p.y >= WATER_Y + 0.35 && (groundY >= -1.4 || structY !== null))) {
        this.isUnderwater = false;
      }

      if (this.isUnderwater) {
        // Space swims up, F dives down underwater!
        const vertInput =
          (this.keys['Space'] ? 1 : 0) - (this.keys['KeyF'] ? 1 : 0);
        p.y = THREE.MathUtils.clamp(
          p.y + vertInput * 4.8 * dt,
          groundY + 0.7,
          WATER_Y + 0.5
        );
        if (p.y > WATER_Y + 0.1) {
          this.oxygen = Math.min(100, this.oxygen + 35 * dt);
          if (groundY >= -1.4) this.isUnderwater = false;
        } else {
          let nearVent = false;
          for (const vent of this.world.bubbleVents) {
            if (p.distanceTo(vent.position) < vent.radius + 2.0) {
              nearVent = true;
              break;
            }
          }
          if (nearVent) {
            this.oxygen = Math.min(100, this.oxygen + 48 * dt);
          } else {
            const drainRate = this.oxygenTankLevel >= 2 ? 1.0 : 2.0;
            this.oxygen = Math.max(0, this.oxygen - drainRate * dt);
            if (this.oxygen < 28) {
              this.lowOxygenBeepTimer -= dt;
              if (this.lowOxygenBeepTimer <= 0) {
                this.lowOxygenBeepTimer = 1.1;
                cozyAudio.playLowOxygenBeep();
              }
            }
            if (this.oxygen <= 0) {
              p.y = WATER_Y + 0.8;
              this.isUnderwater = false;
              this.oxygen = 100;
              this.addCameraShake(0.35, 0.5, 0);
              this.showMonologue(GAME_TEXTS.storyMonologues.oxygenEmpty);
            }
          }
        }
      } else {
        if (this.keys['Space'] && this.onGround) {
          this.playerVelY = 8.4;
          this.onGround = false;
          this.squashY = 1.15;
          cozyAudio.playJump();
          const surfPreset =
            insideCaveAtPos || structY !== null
              ? 'dust'
              : groundY < 0.05
                ? 'splash'
                : groundY < 1.65
                  ? 'sand'
                  : 'dust';
          this.vfx.spawnBurst(p.x, p.y + 0.1, p.z, surfPreset, 6);
        }
        const preLandVelY = this.playerVelY;
        this.playerVelY -= 20.5 * dt;
        p.y += this.playerVelY * dt;
        const floorY = Math.max(groundY, structY ?? -99);
        if (p.y <= floorY) {
          p.y = floorY;
          if (!this.wasOnGround && preLandVelY < -3.5) {
            const impactStrength = Math.min(1, Math.abs(preLandVelY) / 14);
            this.squashY = 1.0 - 0.18 * impactStrength;
            const surf =
              insideCaveAtPos || structY !== null
                ? 'stone'
                : groundY < 0.05
                  ? 'water'
                  : groundY < 1.65
                    ? 'sand'
                    : 'grass';
            cozyAudio.playLand(surf);
            this.vfx.spawnBurst(
              p.x,
              p.y + 0.08,
              p.z,
              surf === 'water' ? 'splash' : surf === 'sand' ? 'sand' : 'dust',
              Math.round(5 + impactStrength * 8)
            );
            if (impactStrength > 0.45) {
              this.addCameraShake(0.18 * impactStrength);
            }
          }
          this.playerVelY = 0;
          this.onGround = true;
        }
        this.wasOnGround = this.onGround;
        this.oxygen = Math.min(100, this.oxygen + 30 * dt);
      }

      // Face player FORWARD away from camera (-Z local faces forward along _v2!)
      if (isMoving) {
        const targetYaw = Math.atan2(-_v2.x, -_v2.z);
        const curYaw = this.world.player.group.rotation.y;
        let diff = targetYaw - curYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.world.player.group.rotation.y = curYaw + diff * Math.min(1, 12 * dt);

        if (this.onGround || this.isUnderwater) {
          const surface = this.isUnderwater
            ? 'water'
            : insideCaveAtPos || structY !== null
              ? 'stone'
              : groundY < 0.05
                ? 'water'
                : groundY < 1.65
                  ? 'sand'
                  : 'grass';
          cozyAudio.playFootstep(surface);

          this.footstepVfxTimer -= dt;
          if (this.footstepVfxTimer <= 0) {
            this.footstepVfxTimer = 0.36;
            if (surface === 'water' && !this.isUnderwater) {
              this.vfx.spawnRing(p.x, WATER_Y + 0.08, p.z, 0xe0f7fa, 0.25, 1.35, 0.45);
            } else if (!this.isUnderwater) {
              this.vfx.spawnBurst(
                p.x,
                p.y + 0.05,
                p.z,
                surface === 'sand' ? 'sand' : 'dust',
                3
              );
            }
          }
        }
      }
    }

    this.isPlayerMoving = isMoving;

    // Articulated Walk / Idle / Boat Sitting Pose + Squash & Stretch + Movement Lean + Rod Flex
    this.squashY = THREE.MathUtils.damp(this.squashY, 1.0, 14, dt);
    const invXZ = 1 / Math.sqrt(Math.max(0.7, this.squashY));
    this.world.player.visuals.scale.set(invXZ, this.squashY, invXZ);
    this.world.player.visuals.position.y = THREE.MathUtils.damp(
      this.world.player.visuals.position.y,
      this.isOnBoat ? -0.34 : 0,
      14,
      dt
    );

    const targetLeanX = isMoving && !this.isOnBoat ? -0.09 : 0;
    const targetLeanZ = isMoving && !this.isOnBoat ? -strafeInput * 0.05 : 0;
    this.visualLeanX = THREE.MathUtils.damp(this.visualLeanX, targetLeanX, 10, dt);
    this.visualLeanZ = THREE.MathUtils.damp(this.visualLeanZ, targetLeanZ, 10, dt);
    this.world.player.visuals.rotation.x = this.visualLeanX;
    this.world.player.visuals.rotation.z = this.visualLeanZ;

    if (this.rodWhipTimer > 0) {
      this.world.player.rod.rotation.x = THREE.MathUtils.damp(this.world.player.rod.rotation.x, -0.95, 22, dt);
    } else if (this.fishing.phase === 'charging') {
      this.world.player.rod.rotation.x = THREE.MathUtils.damp(
        this.world.player.rod.rotation.x,
        0.22 + this.fishing.castPower * 0.45,
        14,
        dt
      );
    } else if (this.fishing.phase === 'casting') {
      this.world.player.rod.rotation.x = THREE.MathUtils.damp(this.world.player.rod.rotation.x, -0.58, 16, dt);
    } else if (this.fishing.phase === 'biting') {
      this.world.player.rod.rotation.x = -0.25 + Math.sin(elapsed * 28) * 0.14;
    } else if (this.fishing.phase === 'reeling') {
      const pull = this.keys['Space'] || this.keys['KeyF'] ? -0.42 : -0.15;
      this.world.player.rod.rotation.x = THREE.MathUtils.damp(
        this.world.player.rod.rotation.x,
        pull + Math.sin(elapsed * 16) * 0.05,
        14,
        dt
      );
    } else {
      this.world.player.rod.rotation.x = THREE.MathUtils.damp(this.world.player.rod.rotation.x, 0, 10, dt);
    }

    if (this.isOnBoat) {
      // Realistic boat sitting posture: legs bent forward, hands resting on oars/tiller
      this.world.player.legL.rotation.x = THREE.MathUtils.damp(
        this.world.player.legL.rotation.x,
        1.28,
        12,
        dt
      );
      this.world.player.legR.rotation.x = THREE.MathUtils.damp(
        this.world.player.legR.rotation.x,
        1.28,
        12,
        dt
      );
      const boatArmSway = Math.abs(this.boatSpeedSmooth) > 1.5 ? Math.sin(elapsed * 4.5) * 0.08 : Math.sin(elapsed * 2.0) * 0.03;
      this.world.player.armL.rotation.x = THREE.MathUtils.damp(
        this.world.player.armL.rotation.x,
        0.62 + boatArmSway,
        10,
        dt
      );
      this.world.player.armR.rotation.x = THREE.MathUtils.damp(
        this.world.player.armR.rotation.x,
        0.62 - boatArmSway,
        10,
        dt
      );
      this.world.player.scarfTail.rotation.x = 0.35 + Math.sin(elapsed * 4.0) * 0.12;
    } else if (isMoving) {
      this.walkPhase += dt * 7.5;
      const swing = Math.sin(this.walkPhase) * 0.48;
      this.world.player.legL.rotation.x = swing;
      this.world.player.legR.rotation.x = -swing;
      this.world.player.armL.rotation.x = -swing * 0.65;
      this.world.player.armR.rotation.x = swing * 0.45;
      this.world.player.scarfTail.rotation.x = 0.4 + Math.sin(this.walkPhase * 2) * 0.12;
    } else {
      this.world.player.legL.rotation.x = THREE.MathUtils.damp(
        this.world.player.legL.rotation.x,
        0,
        10,
        dt
      );
      this.world.player.legR.rotation.x = THREE.MathUtils.damp(
        this.world.player.legR.rotation.x,
        0,
        10,
        dt
      );
      this.world.player.armL.rotation.x = THREE.MathUtils.damp(
        this.world.player.armL.rotation.x,
        0,
        10,
        dt
      );
      this.world.player.armR.rotation.x = THREE.MathUtils.damp(
        this.world.player.armR.rotation.x,
        0,
        10,
        dt
      );
      this.world.player.scarfTail.rotation.x = 0.25 + Math.sin(elapsed * 2.5) * 0.06;
    }

    // State-driven Flashlight & Dark Cavern Atmosphere + Audio Environment Mode
    const insideCave = isInsideCave(p.x, p.z);
    if (insideCave !== this.wasInsideCave) {
      this.wasInsideCave = insideCave;
      this.callbacks.onTransition();
    }
    if (this.isUnderwater !== this.wasUnderwater) {
      this.wasUnderwater = this.isUnderwater;
      this.callbacks.onTransition();
      if (this.isUnderwater) {
        cozyAudio.playSplash();
        this.vfx.spawnBurst(p.x, WATER_Y, p.z, 'splash', 14);
      }
    }
    cozyAudio.setEnvironmentAudio(
      insideCave ? 'cave' : this.isUnderwater ? 'underwater' : 'open'
    );

    const shouldLight =
      this.hasFlashlight && (this.flashlightOn || this.isUnderwater || insideCave);
    this.world.player.flashlightSpot.intensity = shouldLight ? (insideCave ? 18 : 11) : 0;
    this.world.player.ambientGlowLight.intensity = insideCave
      ? shouldLight
        ? 2.8
        : 0.85
      : this.isUnderwater && this.hasFlashlight
        ? 1.5
        : 0;

    // Area Music Sync
    const currentArea = this.isUnderwater ? 4 : getAreaAt(p.x, p.z);
    if (currentArea !== this.lastAreaId) {
      this.lastAreaId = currentArea;
      cozyAudio.setAreaMusic(currentArea, this.endingCompleted);
    }

    // Atmosphere Fog, Sky & Cavern Darkness
    const fog = this.scene.fog as THREE.FogExp2;
    this.world.waterMesh.visible = !insideCave;
    this.world.skyMesh.visible = !insideCave;
    for (const c of this.world.clouds) {
      c.visible = !insideCave;
    }

    if (insideCave) {
      this.scene.background = this.caveBgColor;
      this.world.hemiLight.intensity = THREE.MathUtils.damp(this.world.hemiLight.intensity, 0.14, 6, dt);
      this.world.sunLight.intensity = THREE.MathUtils.damp(this.world.sunLight.intensity, 0.0, 6, dt);
      fog.color.lerp(_colA.set('#05070d'), 8 * dt);
      const targetCaveFog = shouldLight ? 0.0095 : 0.036;
      fog.density = THREE.MathUtils.damp(fog.density, targetCaveFog, 6, dt);
    } else if (this.isUnderwater) {
      this.scene.background = this.clearSkyColor;
      this.world.hemiLight.intensity = THREE.MathUtils.damp(this.world.hemiLight.intensity, 0.85, 5, dt);
      this.world.sunLight.intensity = THREE.MathUtils.damp(this.world.sunLight.intensity, 0.9, 5, dt);
      fog.color.lerp(_colA.set('#133b4d'), 5 * dt);
      const uwFogTarget = this.settings.graphics.fogEnabled
        ? 0.015 * this.settings.graphics.fogDensityScale
        : 0;
      fog.density = THREE.MathUtils.damp(fog.density, uwFogTarget, 5, dt);
    } else {
      this.scene.background = this.clearSkyColor;
      this.world.hemiLight.intensity = THREE.MathUtils.damp(this.world.hemiLight.intensity, 1.28, 4, dt);
      this.world.sunLight.intensity = THREE.MathUtils.damp(this.world.sunLight.intensity, 2.05, 4, dt);
      fog.color.lerp(_colA.set('#dff0f8'), 4 * dt);
      const openFogTarget = this.settings.graphics.fogEnabled
        ? 0.0011 * this.settings.graphics.fogDensityScale
        : 0;
      fog.density = THREE.MathUtils.damp(fog.density, openFogTarget, 4, dt);
    }

    // Held Item Switching synced with active Hotbar slot & active fishing state
    const hi = this.world.player.heldItems;
    const isFishingActive = this.fishing.phase !== 'idle' && this.fishing.phase !== 'caught' && this.fishing.phase !== 'escaped';
    hi.rod.visible = this.hasFishingRod && !this.isUnderwater && (this.selectedSlot === 0 || isFishingActive);
    hi.key.visible = this.hasBoatKey && this.selectedSlot === 1 && !isFishingActive && !this.isUnderwater;
    hi.flashlight.visible = this.hasFlashlight && this.selectedSlot === 2 && !isFishingActive;
    hi.diving.visible = this.hasDivingTool && this.selectedSlot === 3 && !isFishingActive;
    hi.fish.visible = this.fishInventory.length > 0 && this.selectedSlot === 4 && !isFishingActive && !this.isUnderwater;
    hi.scroll.visible = this.hasSacredScroll && this.selectedSlot === 5 && !isFishingActive && !this.isUnderwater;

    this.updateCameraTransform(dt, elapsed);
  }

  private updateArea5Guards(dt: number, elapsed: number): void {
    const p = this.world.player.group.position;
    const inArea5Lowlands = getAreaAt(p.x, p.z) === 5 && !this.isOnBoat && !this.isUnderwater && p.y < 28;
    const canChase =
      inArea5Lowlands &&
      !this.endingCompleted &&
      this.m5RunesSolved < 3 &&
      this.guardCooldownTimer <= 0;

    for (const guard of this.world.guards) {
      const gp = guard.group.position;
      const distPlayer = Math.hypot(p.x - gp.x, p.z - gp.z);

      let spotted = false;
      if (canChase && distPlayer < 22) {
        if (distPlayer < 8.5) {
          spotted = true;
        } else {
          // Guard forward is local -Z!
          const fwdX = -Math.sin(guard.group.rotation.y);
          const fwdZ = -Math.cos(guard.group.rotation.y);
          const toPlayerX = (p.x - gp.x) / distPlayer;
          const toPlayerZ = (p.z - gp.z) / distPlayer;
          const dot = fwdX * toPlayerX + fwdZ * toPlayerZ;
          if (dot > 0.38) {
            spotted = true;
          }
        }
      }

      if (spotted) {
        const dx = p.x - gp.x;
        const dz = p.z - gp.z;
        const d = Math.max(0.001, Math.hypot(dx, dz));
        const targetYaw = Math.atan2(-dx, -dz);
        let diff = targetYaw - guard.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        guard.group.rotation.y += diff * Math.min(1, 10 * dt);

        if (d < 3.6) {
          this.openGuardCatchDialog();
          return;
        }

        const speed = 5.6;
        gp.x += (dx / d) * speed * dt;
        gp.z += (dz / d) * speed * dt;
        gp.y = getTerrainHeight(gp.x, gp.z);

        guard.walkPhase += dt * 11.0;
        const swing = Math.sin(guard.walkPhase) * 0.58;
        guard.legL.rotation.x = swing;
        guard.legR.rotation.x = -swing;
        guard.armL.rotation.x = -swing * 0.65;
        guard.armR.rotation.x = 0.4 + swing * 0.35;
      } else if (guard.mode === 'roaming' && guard.waypoints.length > 1) {
        const wp = guard.waypoints[guard.waypointIdx];
        const dx = wp.x - gp.x;
        const dz = wp.z - gp.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.2) {
          guard.waypointIdx = (guard.waypointIdx + 1) % guard.waypoints.length;
        } else {
          const targetYaw = Math.atan2(-dx, -dz);
          let diff = targetYaw - guard.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          guard.group.rotation.y += diff * Math.min(1, 6 * dt);

          const speed = 2.6;
          gp.x += (dx / d) * speed * dt;
          gp.z += (dz / d) * speed * dt;
          gp.y = getTerrainHeight(gp.x, gp.z);

          guard.walkPhase += dt * 6.0;
          const swing = Math.sin(guard.walkPhase) * 0.4;
          guard.legL.rotation.x = swing;
          guard.legR.rotation.x = -swing;
          guard.armL.rotation.x = -swing * 0.55;
          guard.armR.rotation.x = swing * 0.35;
        }
      } else {
        // Static guard returns gently to post if previously pulled
        const dx = guard.homePos.x - gp.x;
        const dz = guard.homePos.z - gp.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.6) {
          const targetYaw = Math.atan2(-dx, -dz);
          guard.group.rotation.y = targetYaw;
          gp.x += (dx / d) * 2.4 * dt;
          gp.z += (dz / d) * 2.4 * dt;
          gp.y = getTerrainHeight(gp.x, gp.z);
          guard.walkPhase += dt * 5.5;
          const swing = Math.sin(guard.walkPhase) * 0.35;
          guard.legL.rotation.x = swing;
          guard.legR.rotation.x = -swing;
        } else {
          let diff = guard.homeYaw - guard.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          guard.group.rotation.y += diff * Math.min(1, 4 * dt) + Math.sin(elapsed * 0.5 + guard.homeYaw) * 0.002;
          guard.legL.rotation.x = THREE.MathUtils.damp(guard.legL.rotation.x, 0, 8, dt);
          guard.legR.rotation.x = THREE.MathUtils.damp(guard.legR.rotation.x, 0, 8, dt);
          guard.armL.rotation.x = THREE.MathUtils.damp(guard.armL.rotation.x, 0, 8, dt);
          guard.armR.rotation.x = THREE.MathUtils.damp(guard.armR.rotation.x, 0, 8, dt);
        }
      }
    }
  }

  private updateCameraTransform(dt: number, elapsed = 0): void {
    const p = this.world.player.group.position;

    if (this.cameraMode === 'first-person') {
      const eyeHeight = this.isOnBoat ? 2.0 : 2.05;
      _v1.set(p.x, p.y + eyeHeight, p.z);
      this.currentCamPos.lerp(_v1, 1 - Math.exp(-14 * dt));
      this.camera.position.copy(this.currentCamPos);

      const fpPitch = THREE.MathUtils.clamp(this.camPitchOffset, -0.6, 0.6);
      _v3.set(
        p.x - Math.sin(this.camYaw) * Math.cos(fpPitch) * 14,
        p.y + eyeHeight - Math.sin(fpPitch) * 14,
        p.z - Math.cos(this.camYaw) * Math.cos(fpPitch) * 14
      );
      this.currentLookAt.lerp(_v3, 1 - Math.exp(-16 * dt));
      this.camera.lookAt(this.currentLookAt);

      this.world.player.visuals.visible = this.currentCamPos.distanceTo(_v1) > 0.7;
    } else {
      this.world.player.visuals.visible = true;
      const insideLighthouse =
        Math.hypot(p.x - LIGHTHOUSE_CENTER.x, p.z - LIGHTHOUSE_CENTER.y) <= LIGHTHOUSE_R_INNER + 0.3 &&
        p.y >= LIGHTHOUSE_BASE_Y - 0.5 &&
        p.y < 16.5;

      const baseBackDist = (this.isOnBoat ? 11.0 : 8.4) * this.camZoomMult;
      const backDist = insideLighthouse ? Math.min(baseBackDist, 3.2) : baseBackDist;
      const baseOy = (this.isOnBoat ? 4.4 : 3.5) + this.camPitchOffset * 5.0;
      const oy = insideLighthouse ? Math.min(baseOy, 2.35) : baseOy;

      const ox = Math.sin(this.camYaw) * backDist;
      const oz = Math.cos(this.camYaw) * backDist;

      const minGround = insideLighthouse ? p.y + 1.4 : getTerrainHeight(p.x + ox, p.z + oz) + 1.2;
      _v1.set(p.x + ox, Math.max(minGround, p.y + oy), p.z + oz);
      if (this.isUnderwater) _v1.y = Math.min(_v1.y, WATER_Y - 0.35);
      const inCaveCam = isInsideCave(p.x, p.z);
      if (inCaveCam) _v1.y = Math.min(_v1.y, 60);

      // Raycast anti-clipping: use tiny 6-box caveOccluders inside cave (zero dome raycast!), cameraOccluders outdoors
      const focusY = p.y + 1.85;
      _v2.set(p.x, focusY, p.z);
      _v3.subVectors(_v1, _v2);
      const desiredDist = _v3.length();
      if (desiredDist > 0.2) {
        _v3.divideScalar(desiredDist);
        this.raycaster.set(_v2, _v3);
        this.raycaster.near = 0.45;
        this.raycaster.far = desiredDist;
        const occluderList = inCaveCam ? this.world.caveOccluders : this.world.cameraOccluders;
        const hits = this.raycaster.intersectObjects(occluderList, true);
        if (hits.length > 0 && hits[0].distance < desiredDist) {
          const safeDist = Math.max(1.15, hits[0].distance - 0.55);
          _v1.copy(_v2).addScaledVector(_v3, safeDist);
        }
      }

      this.currentCamPos.lerp(_v1, 1 - Math.exp(-14 * dt));
      this.camera.position.copy(this.currentCamPos);

      const lookAhead = insideLighthouse ? 6.0 : 4.5;
      _v3.set(
        p.x - Math.sin(this.camYaw) * lookAhead,
        p.y + 1.75,
        p.z - Math.cos(this.camYaw) * lookAhead
      );
      this.currentLookAt.lerp(_v3, 1 - Math.exp(-14 * dt));
      this.camera.lookAt(this.currentLookAt);
    }

    // Apply decaying quadratic Trauma Camera Shake + micro roll kick AFTER smoothing so damping never fights shake!
    if (this.shakeTrauma > 0.002) {
      const shakePower = this.shakeTrauma * this.shakeTrauma;
      const amp = (this.cameraMode === 'first-person' ? 0.26 : 0.62) * shakePower;
      this.camera.position.x += Math.sin(elapsed * 43.0) * amp;
      this.camera.position.y += Math.cos(elapsed * 57.0) * amp * 0.85;
      this.camera.position.z += Math.sin(elapsed * 37.0 + 1.3) * amp * 0.55;
      this.camera.rotation.z += Math.sin(elapsed * 51.0) * 0.026 * shakePower;
    }
  }

  private updateCatchFishVisual(dt: number, elapsed: number): void {
    const cf = this.catchFishAnim;
    if (!cf.active) {
      if (this.world.catchBurstLight.intensity > 0.01) {
        this.world.catchBurstLight.intensity = THREE.MathUtils.damp(
          this.world.catchBurstLight.intensity,
          0,
          7,
          dt
        );
      } else {
        this.world.catchBurstLight.intensity = 0;
      }
      return;
    }

    cf.age += dt;
    const u = THREE.MathUtils.clamp(cf.age / cf.duration, 0, 1);
    const p = this.world.player.group.position;
    const targetX = p.x;
    const targetY = p.y + 1.45;
    const targetZ = p.z;

    const x = THREE.MathUtils.lerp(cf.startX, targetX, u);
    const z = THREE.MathUtils.lerp(cf.startZ, targetZ, u);
    const y = THREE.MathUtils.lerp(cf.startY, targetY, u) + Math.sin(u * Math.PI) * cf.arcHeight;

    const fg = this.world.catchFishGroup;
    fg.visible = true;
    fg.position.set(x, y, z);

    const dx = targetX - cf.startX;
    const dz = targetZ - cf.startZ;
    fg.rotation.y = Math.atan2(-dx, -dz) + Math.sin(elapsed * 26) * 0.25;
    fg.rotation.x = Math.cos(u * Math.PI) * 1.15;
    fg.rotation.z = Math.sin(u * Math.PI * 3) * 0.35;

    const popScale = cf.targetScale * (u < 0.15 ? u / 0.15 : 1 - Math.max(0, u - 0.8) / 0.2 * 0.35);
    fg.scale.setScalar(Math.max(0.15, popScale));

    this.world.catchBurstLight.position.set(x, y + 0.5, z);
    this.world.catchBurstLight.intensity = cf.lightPeak * (1 - u * 0.7);

    if (!cf.midBurstDone && u >= 0.45) {
      cf.midBurstDone = true;
      if (cf.rarity === 'Legendaris') {
        this.vfx.spawnBurst(x, y, z, 'sparkle_gold', 24);
      } else if (cf.rarity === 'Epik') {
        this.vfx.spawnBurst(x, y, z, 'sparkle_purple', 18);
      } else if (cf.rarity === 'Langka') {
        this.vfx.spawnBurst(x, y, z, 'sparkle_sky', 12);
      }
    }

    if (u >= 1) {
      cf.active = false;
      fg.visible = false;
    }
  }

  private emitSnapshot(): void {
    const p = this.world.player.group.position;
    const areaId = this.isUnderwater ? 4 : getAreaAt(p.x, p.z);
    const area = AREAS[areaId];
    const nearest = this.getNearestInteractable();
    const boatPrompt = this.getBoatInteraction();
    const fishZone = this.detectFishingZone();

    // Project Andy's shoulder position to screen percentage for contextual [F] float prompt
    let playerScreenPos: { x: number; y: number } | null = null;
    if (this.started && this.cameraMode === 'third-person') {
      _v6.set(p.x, p.y + 1.55, p.z).project(this.camera);
      if (_v6.z > -1 && _v6.z < 1) {
        const sx = THREE.MathUtils.clamp((_v6.x * 0.5 + 0.5) * 100 + 4.5, 10, 88);
        const sy = THREE.MathUtils.clamp((-_v6.y * 0.5 + 0.5) * 100 - 2.0, 14, 82);
        playerScreenPos = { x: sx, y: sy };
      }
    } else if (this.started && this.cameraMode === 'first-person') {
      playerScreenPos = { x: 50, y: 58 };
    }

    const snap: GameSnapshot = {
      started: this.started,
      areaId,
      areaName: area.name,
      areaSubtitle: area.subtitle,
      beatIntensity: area.beatIntensity,
      cameraMode: this.cameraMode,
      isOnBoat: this.isOnBoat,
      isUnderwater: this.isUnderwater,
      isInsideCave: isInsideCave(p.x, p.z),
      flashlightOn: this.flashlightOn,
      selectedSlot: this.selectedSlot,

      oxygen: Math.round(this.oxygen),
      goldCoins: this.goldCoins,
      stardust: this.stardust,
      toolLevel: this.toolLevel,
      oxygenTankLevel: this.oxygenTankLevel,

      hasFishingRod: this.hasFishingRod,
      hasBoatKey: this.hasBoatKey,
      hasFlashlight: this.hasFlashlight,
      hasMayorBadge: this.hasMayorBadge,
      hasDivingTool: this.hasDivingTool,
      hasSacredScroll: this.hasSacredScroll,

      missionStep: this.missionStep,
      m1FishCaught: this.m1FishCaught,
      m1FishSold: this.m1FishSold,
      m2BoatsFound: this.m2BoatsFound,
      m3CaveCoins: this.m3CaveCoins,
      m3BanditTraded: this.m3BanditTraded,
      m4MayorTalked: this.m4MayorTalked,
      m4UnderwaterChests: this.m4UnderwaterChests,
      m5RunesSolved: this.m5RunesSolved,
      wishText: this.wishText,
      endingCompleted: this.endingCompleted,

      discoveredFinger: this.discoveredFinger,
      discoveredProspect: this.discoveredProspect,
      discoveredLighthouse: this.discoveredLighthouse,
      discoveredLakes: this.discoveredLakeIds.size,

      fishInventory: this.fishInventory.map((f) => ({ ...f })),
      caughtSpeciesIds: Array.from(this.caughtSpeciesIds),
      totalFishCaught: this.totalFishCaught,
      elapsedSeconds: Math.floor(this.elapsedSeconds),

      completedOrderIds: Array.from(this.completedOrderIds),
      discoveredOrderIds: Array.from(this.discoveredOrderIds),
      milestoneDustClaimed: this.milestoneDustClaimed,
      activeMeteor: this.activeMeteor
        ? {
            areaId: this.activeMeteor.areaId,
            areaName: AREAS[this.activeMeteor.areaId].name,
            x: this.activeMeteor.x,
            z: this.activeMeteor.z,
            distanceMeters: Math.round(
              Math.hypot(p.x - this.activeMeteor.x, p.z - this.activeMeteor.z)
            ),
            secondsLeft: Math.max(0, Math.ceil(this.activeMeteor.timeLeft)),
          }
        : null,
      activeFrenzy: this.activeFrenzy
        ? {
            areaId: this.activeFrenzy.areaId,
            areaName: AREAS[this.activeFrenzy.areaId].name,
            x: this.activeFrenzy.x,
            z: this.activeFrenzy.z,
            distanceMeters: Math.round(
              Math.hypot(p.x - this.activeFrenzy.x, p.z - this.activeFrenzy.z)
            ),
            secondsLeft: Math.max(0, Math.ceil(this.activeFrenzy.timeLeft)),
          }
        : null,
      isGoldenFrenzySpot: this.isNearActiveFrenzy(p.x, p.z),

      interactionPrompt: nearest ? `[E] ${nearest.label}` : boatPrompt,
      canFishHere: fishZone.canFish,
      fishingZoneLabel: fishZone.label || null,
      isEpicSpot: fishZone.isHotspot,
      fishing: { ...this.fishing },
      isPlayerMoving: this.isPlayerMoving,
      playerScreenPos,
      monologue: this.monologue,
      toast: this.toast,
      feedbackDelta: this.feedbackDelta,
      catchBanner: this.catchBanner,
      flashVignette: this.flashVignette,
      guardCooldown: Math.ceil(this.guardCooldownTimer),
      traumaAlert: this.traumaAlertTimer > 0 || (this.isUnderwater && this.oxygen < 30),
      playerPos: { x: p.x, y: p.y, z: p.z },
    };
    this.callbacks.onSnapshot(snap);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    cozyAudio.dispose();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    this.clearPostIntroTimers();
    this.disposeIntroScene();
    this.vfx.dispose();
    this.postPipeline.dispose();
    this.envTexture?.dispose();
    this.envTexture = null;
    this.world.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
