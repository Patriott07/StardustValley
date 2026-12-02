export type AreaId = 1 | 2 | 3 | 4 | 5;

export type CameraMode = 'third-person' | 'first-person';

export type FishingHabitat = 'coast' | 'ocean' | 'lake' | 'underwater';

export type FishRarity = 'Umum' | 'Langka' | 'Epik' | 'Legendaris';

export type ChestRarity = 'normal' | 'rare' | 'legendary';

export interface FishSpecies {
  id: string;
  name: string;
  habitat: FishingHabitat;
  rarity: FishRarity;
  coinValue: number;
  stardustBonus: number;
  difficulty: number; // 1 (easy) to 4 (legendary)
  color: string;
  lore: string;
}

export interface CaughtFishItem {
  speciesId: string;
  weightKg: number;
  count: number;
}

export type FishingPhase =
  | 'idle'
  | 'charging'
  | 'casting'
  | 'waiting'
  | 'biting'
  | 'reeling'
  | 'caught'
  | 'escaped';

export interface FishingState {
  phase: FishingPhase;
  habitat: FishingHabitat;
  isHotspot: boolean;
  castPower: number;
  progress: number;
  tension: number;
  targetSweetSpot: number;
  sweetWidth: number;
  lastCatch?: {
    species: FishSpecies;
    weightKg: number;
    isNewSpecies: boolean;
  };
}

export interface DialogChoice {
  label: string;
  action:
    | 'close'
    | 'next'
    | 'give_fishing_rod'
    | 'give_boat_key'
    | 'claim_mission2_reward'
    | 'open_market'
    | 'trade_bandit'
    | 'brief_mission4'
    | 'open_wish_altar'
    | 'trade_npc_order';
  disabled?: boolean;
}

export interface DialogState {
  speaker: string;
  role: string;
  lines: string[];
  lineIndex: number;
  choices: DialogChoice[];
  orderId?: string;
}

export type RewardVisualType =
  | 'rod'
  | 'boat_key'
  | 'flashlight_badge'
  | 'diving_gear'
  | 'sacred_scroll'
  | 'gold_pile'
  | 'chest_normal'
  | 'chest_rare'
  | 'chest_legendary'
  | 'rune'
  | 'fish';

export interface RewardPopupState {
  title: string;
  subtitle: string;
  description: string;
  rarity: 'normal' | 'rare' | 'legendary' | 'story';
  visual?: RewardVisualType;
  accentColor?: string;
}

export interface CutsceneState {
  kind: 'intro' | 'ending' | 'prospect';
  title: string;
  caption: string;
  stepLabel: string;
  skippable: boolean;
}

export type GraphicsQualityPreset = 'low' | 'medium' | 'high';

export interface PostProcessSettings {
  biomeAutoTint: boolean;
  bloomEnabled: boolean;
  bloomStrength: number; // 0..1
  bloomRadius: number; // 0..1
  bloomThreshold: number; // 0.5..2.0
  exposure: number; // 0.6..1.5
  contrast: number; // 0.8..1.4
  saturation: number; // 0.5..1.6
  temperature: number; // -0.4..0.4
  tint: number; // -0.3..0.3
  splitStrength: number; // 0..0.5
  shadowTint: string;
  highlightTint: string;
  vignetteIntensity: number; // 0..0.6
  vignetteSmoothness: number; // 0.1..1.0
  vignetteColor: string;
}

export interface GraphicsSettings {
  preset: GraphicsQualityPreset | 'custom';
  renderScale: number; // 0.6..2.0
  shadowsEnabled: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  envLighting: boolean;
  fogEnabled: boolean;
  fogDensityScale: number; // 0.2..2.0
}

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  mouseSensitivity: number; // 0.5..2.0
  atmosphereFx: boolean; // Post-Processing master toggle (default false for fast load)
  graphics: GraphicsSettings;
  postProcess: PostProcessSettings;
}

export const DEFAULT_POST_PROCESS_SETTINGS: PostProcessSettings = {
  biomeAutoTint: true,
  bloomEnabled: true,
  bloomStrength: 0.16,
  bloomRadius: 0.32,
  bloomThreshold: 1.45,
  exposure: 0.98,
  contrast: 1.03,
  saturation: 1.05,
  temperature: 0.03,
  tint: 0.0,
  splitStrength: 0.06,
  shadowTint: '#2a4a63',
  highlightTint: '#fff6e0',
  vignetteIntensity: 0.09,
  vignetteSmoothness: 0.56,
  vignetteColor: '#0e1c2b',
};

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  preset: 'low',
  renderScale: 1.0,
  shadowsEnabled: false,
  shadowMapSize: 1024,
  envLighting: false,
  fogEnabled: true,
  fogDensityScale: 1.0,
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  musicVolume: 0.8,
  sfxVolume: 0.8,
  mouseSensitivity: 1.0,
  atmosphereFx: false,
  graphics: { ...DEFAULT_GRAPHICS_SETTINGS },
  postProcess: { ...DEFAULT_POST_PROCESS_SETTINGS },
};

export interface FeedbackDelta {
  id: number;
  text: string;
  tone: 'coin' | 'stardust' | 'warning';
}

export interface NpcOrderDefinition {
  id: string;
  npcName: string;
  npcRole: string;
  areaId: AreaId;
  pos: { x: number; z: number };
  rotY: number;
  isRaftOutpost?: boolean;
  accentColor: string;
  shirtHex: number;
  hatHex: number | null;
  pantsHex: number;
  targetSpeciesId: string;
  targetCount: number;
  rewardStardust: number;
  rewardCoins: number;
  hintLocation: string;
  dialogGreeting: string;
  dialogHint: string;
  dialogComplete: string;
  dialogAfter: string;
}

export interface ActiveEventInfo {
  areaId: AreaId;
  areaName: string;
  x: number;
  z: number;
  distanceMeters: number;
  secondsLeft: number;
}

export interface GameSnapshot {
  started: boolean;
  areaId: AreaId;
  areaName: string;
  areaSubtitle: string;
  beatIntensity: number;
  cameraMode: CameraMode;
  isOnBoat: boolean;
  isUnderwater: boolean;
  isInsideCave: boolean;
  flashlightOn: boolean;
  selectedSlot: number; // 0..5 Minecraft-style hotbar slot

  // Core GDD variables
  oxygen: number; // 0..100
  goldCoins: number;
  stardust: number; // target 100
  toolLevel: number;
  oxygenTankLevel: number;

  // Keys & Abilities
  hasFishingRod: boolean;
  hasBoatKey: boolean;
  hasFlashlight: boolean;
  hasMayorBadge: boolean;
  hasDivingTool: boolean;
  hasSacredScroll: boolean;

  // Mission Progression (1..5 + 6=done)
  missionStep: number;
  m1FishCaught: number;
  m1FishSold: number;
  m2BoatsFound: number;
  m3CaveCoins: number;
  m3BanditTraded: boolean;
  m4MayorTalked: boolean;
  m4UnderwaterChests: number;
  m5RunesSolved: number;
  wishText: string;
  endingCompleted: boolean;

  // Exploration discoveries
  discoveredFinger: boolean;
  discoveredProspect: boolean;
  discoveredLighthouse: boolean;
  discoveredLakes: number;

  // Inventory & Encyclopedia
  fishInventory: CaughtFishItem[];
  caughtSpeciesIds: string[];
  totalFishCaught: number;
  elapsedSeconds: number;

  // 12 NPC Sub-Missions, Milestones & Dynamic Ocean Events
  completedOrderIds: string[];
  discoveredOrderIds: string[];
  milestoneDustClaimed: number;
  activeMeteor: ActiveEventInfo | null;
  activeFrenzy: ActiveEventInfo | null;
  isGoldenFrenzySpot: boolean;

  // Active HUD context
  interactionPrompt: string | null;
  canFishHere: boolean;
  isEpicSpot: boolean;
  fishingZoneLabel: string | null;
  fishing: FishingState;
  isPlayerMoving: boolean;
  playerScreenPos: { x: number; y: number } | null;
  monologue: string | null;
  toast: string | null;
  feedbackDelta: FeedbackDelta | null;
  catchBanner: {
    id: number;
    name: string;
    weightKg: number;
    rarity: FishRarity;
    coinValue: number;
    bonusStardust?: number;
    color: string;
    isNew: boolean;
  } | null;
  flashVignette: {
    id: number;
    color: 'white' | 'sky' | 'purple' | 'gold';
  } | null;
  guardCooldown: number;
  traumaAlert: boolean;
  playerPos: { x: number; y: number; z: number };
}

export type ActiveModal =
  | 'none'
  | 'cutscene'
  | 'dialog'
  | 'market'
  | 'journal'
  | 'pause'
  | 'reward'
  | 'wish'
  | 'ending';
