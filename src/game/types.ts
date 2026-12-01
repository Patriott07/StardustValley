export type AreaId = 1 | 2 | 3 | 4 | 5;

export type CameraMode = 'third-person' | 'first-person';

export type FishingHabitat = 'coast' | 'ocean' | 'lake' | 'underwater';

export type FishRarity = 'Umum' | 'Langka' | 'Epik';

export type ChestRarity = 'normal' | 'rare' | 'legendary';

export interface FishSpecies {
  id: string;
  name: string;
  habitat: FishingHabitat;
  rarity: FishRarity;
  coinValue: number;
  stardustBonus: number;
  difficulty: number; // 1 (easy) to 3 (epic)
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
    | 'open_wish_altar';
  disabled?: boolean;
}

export interface DialogState {
  speaker: string;
  role: string;
  lines: string[];
  lineIndex: number;
  choices: DialogChoice[];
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

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  mouseSensitivity: number; // 0.5..2.0
  atmosphereFx: boolean;
}

export interface FeedbackDelta {
  id: number;
  text: string;
  tone: 'coin' | 'stardust' | 'warning';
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

  // Active HUD context
  interactionPrompt: string | null;
  canFishHere: boolean;
  isEpicSpot: boolean;
  fishingZoneLabel: string | null;
  fishing: FishingState;
  monologue: string | null;
  toast: string | null;
  feedbackDelta: FeedbackDelta | null;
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
