import { GAME_TEXTS } from './textStore';
import { AreaId, FishRarity, FishSpecies, NpcOrderDefinition } from './types';

export interface AreaDefinition {
  id: AreaId;
  name: string;
  subtitle: string;
  beatIntensity: number;
  center: { x: number; z: number };
  radius: number;
  mapCoord: { x: number; y: number };
  description: string;
}

export const ROD_UPGRADE_COSTS = [0, 25, 90, 140, 230, 300] as const;
export const MAX_TOOL_LEVEL = 6;
export const STARDUST_COIN_RATE = 20;

// World scaled 2.5x larger across all 5 archipelago areas; all labels & lore read from texts.json
export const AREAS: Record<AreaId, AreaDefinition> = {
  1: {
    id: 1,
    name: GAME_TEXTS.areas['1'].name,
    subtitle: GAME_TEXTS.areas['1'].subtitle,
    beatIntensity: 1,
    center: { x: 30, z: 145 },
    radius: 92,
    mapCoord: { x: 54, y: 74 },
    description: GAME_TEXTS.areas['1'].description,
  },
  2: {
    id: 2,
    name: GAME_TEXTS.areas['2'].name,
    subtitle: GAME_TEXTS.areas['2'].subtitle,
    beatIntensity: 2,
    center: { x: -25, z: -30 },
    radius: 105,
    mapCoord: { x: 40, y: 26 },
    description: GAME_TEXTS.areas['2'].description,
  },
  3: {
    id: 3,
    name: GAME_TEXTS.areas['3'].name,
    subtitle: GAME_TEXTS.areas['3'].subtitle,
    beatIntensity: 3,
    center: { x: -160, z: 5 },
    radius: 98,
    mapCoord: { x: 18, y: 46 },
    description: GAME_TEXTS.areas['3'].description,
  },
  4: {
    id: 4,
    name: GAME_TEXTS.areas['4'].name,
    subtitle: GAME_TEXTS.areas['4'].subtitle,
    beatIntensity: 2,
    center: { x: 120, z: -50 },
    radius: 95,
    mapCoord: { x: 76, y: 34 },
    description: GAME_TEXTS.areas['4'].description,
  },
  5: {
    id: 5,
    name: GAME_TEXTS.areas['5'].name,
    subtitle: GAME_TEXTS.areas['5'].subtitle,
    beatIntensity: 4,
    center: { x: 10, z: -170 },
    radius: 80,
    mapCoord: { x: 56, y: 18 },
    description: GAME_TEXTS.areas['5'].description,
  },
};

type FishDef = [
  id: keyof typeof GAME_TEXTS.fishSpecies,
  habitat: FishSpecies['habitat'],
  rarity: FishRarity,
  coinValue: number,
  difficulty: number,
  color: string,
];

const FISH_DEFS: FishDef[] = [
  // --- COAST (13 species) ---
  ['teri_perak', 'coast', 'Umum', 8, 1, '#cbd5e1'],
  ['kembung_senja', 'coast', 'Umum', 12, 1, '#f59e0b'],
  ['belanak_ombak', 'coast', 'Umum', 14, 1, '#94a3b8'],
  ['kepiting_batu_senja', 'coast', 'Umum', 15, 1, '#fb923c'],
  ['selar_kuning', 'coast', 'Umum', 16, 1, '#fde047'],
  ['kakap_karang', 'coast', 'Umum', 18, 1, '#fb7185'],
  ['ikan_layur_senja', 'coast', 'Langka', 28, 2, '#f97316'],
  ['baronang_rumput', 'coast', 'Langka', 30, 2, '#4ade80'],
  ['kakap_merah_karang', 'coast', 'Langka', 34, 2, '#ef4444'],
  ['bawal_ambon', 'coast', 'Langka', 36, 2, '#38bdf8'],
  ['kerapu_pasir_emas', 'coast', 'Epik', 62, 3, '#eab308'],
  ['ikan_kupu_terumbu', 'coast', 'Epik', 68, 3, '#facc15'],
  ['ikan_badut_senja', 'coast', 'Epik', 72, 3, '#fb7185'],

  // --- OCEAN (14 species) ---
  ['ikan_terbang_biru', 'ocean', 'Umum', 18, 1, '#38bdf8'],
  ['tuna_emas', 'ocean', 'Umum', 22, 1, '#eab308'],
  ['tongkol_samudra', 'ocean', 'Umum', 24, 1, '#60a5fa'],
  ['cakalang_angin', 'ocean', 'Umum', 26, 1, '#818cf8'],
  ['tenggiri_perak', 'ocean', 'Langka', 40, 2, '#cbd5e1'],
  ['lentera_laut', 'ocean', 'Langka', 45, 2, '#f97316'],
  ['lemadang_emas', 'ocean', 'Langka', 52, 2, '#fbbf24'],
  ['barakuda_senja', 'ocean', 'Langka', 55, 2, '#64748b'],
  ['pari_bintang', 'ocean', 'Epik', 82, 3, '#a855f7'],
  ['marlin_stardust', 'ocean', 'Epik', 95, 3, '#38bdf8'],
  ['ikan_layaran_angin', 'ocean', 'Epik', 105, 3, '#6366f1'],
  ['hiu_karang_jinak', 'ocean', 'Epik', 115, 3, '#475569'],
  ['paus_mini_bintang', 'ocean', 'Legendaris', 210, 4, '#f59e0b'],
  ['leviathan_kecil_senja', 'ocean', 'Legendaris', 250, 4, '#fbbf24'],

  // --- LAKE (14 species) ---
  ['sepat_rimba', 'lake', 'Umum', 15, 1, '#86efac'],
  ['mujair_danau', 'lake', 'Umum', 18, 1, '#a3e635'],
  ['nila_amber', 'lake', 'Umum', 20, 1, '#f59e0b'],
  ['koi_zamrud', 'lake', 'Umum', 24, 1, '#10b981'],
  ['wader_batu', 'lake', 'Umum', 22, 1, '#93c5fd'],
  ['patin_hutan', 'lake', 'Langka', 38, 2, '#94a3b8'],
  ['gabus_lumut', 'lake', 'Langka', 42, 2, '#4d7c0f'],
  ['lele_kristal', 'lake', 'Langka', 48, 2, '#67e8f9'],
  ['belida_perak', 'lake', 'Langka', 54, 2, '#e2e8f0'],
  ['arwana_rimba', 'lake', 'Epik', 85, 3, '#ef4444'],
  ['koi_sakura_rimba', 'lake', 'Epik', 92, 3, '#f472b6'],
  ['toman_merah', 'lake', 'Epik', 102, 3, '#dc2626'],
  ['naga_danau_kuno', 'lake', 'Legendaris', 195, 4, '#fbbf24'],
  ['baung_emas_rimba', 'lake', 'Legendaris', 225, 4, '#f59e0b'],

  // --- UNDERWATER / AREA 4 (14 species) ---
  ['ikan_kardinal_laut', 'underwater', 'Umum', 28, 1, '#fb7185'],
  ['ikan_mandarin_biru', 'underwater', 'Umum', 32, 1, '#2dd4bf'],
  ['belut_pita_merah', 'underwater', 'Langka', 48, 2, '#f43f5e'],
  ['kerapu_retakan', 'underwater', 'Langka', 56, 2, '#e11d48'],
  ['nautilus_kuno', 'underwater', 'Langka', 65, 2, '#fb923c'],
  ['ikan_singa_terumbu', 'underwater', 'Langka', 70, 2, '#ef4444'],
  ['gurita_lentera', 'underwater', 'Epik', 98, 3, '#c084fc'],
  ['cupang_astral', 'underwater', 'Epik', 108, 3, '#60a5fa'],
  ['naga_laut_senja', 'underwater', 'Epik', 118, 3, '#fbbf24'],
  ['coelacanth_senja', 'underwater', 'Epik', 125, 3, '#38bdf8'],
  ['oarfish_merah', 'underwater', 'Legendaris', 230, 4, '#f43f5e'],
  ['pari_manta_suci', 'underwater', 'Legendaris', 245, 4, '#38bdf8'],
  ['ikan_kaisar_emas', 'underwater', 'Legendaris', 275, 4, '#fbbf24'],
  ['naga_abys_legendaris', 'underwater', 'Legendaris', 320, 4, '#f59e0b'],
];

export const FISH_SPECIES: FishSpecies[] = FISH_DEFS.map(
  ([id, habitat, rarity, coinValue, difficulty, color]) => ({
    id,
    name: GAME_TEXTS.fishSpecies[id].name,
    habitat,
    rarity,
    coinValue,
    stardustBonus: 0,
    difficulty,
    color,
    lore: GAME_TEXTS.fishSpecies[id].lore,
  })
);

export const WATER_TRAUMA_LINES: string[] = GAME_TEXTS.waterTraumaLines;

export interface MissionDescriptor {
  step: number;
  title: string;
  objective: string;
  hint: string;
}

export const MISSIONS: MissionDescriptor[] = GAME_TEXTS.missions;

type OrderSeed = {
  id: keyof typeof GAME_TEXTS.npcOrders;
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
};

const ORDER_SEEDS: OrderSeed[] = [
  // Area 1 (3 NPCs: Coastline, SW Cove, North Lighthouse)
  {
    id: 'order_1',
    areaId: 1,
    pos: { x: 46, z: 186 },
    rotY: -0.5,
    accentColor: '#fb923c',
    shirtHex: 0xea580c,
    hatHex: 0xfef3c7,
    pantsHex: 0x334155,
    targetSpeciesId: 'kembung_senja',
    targetCount: 2,
    rewardStardust: 4,
    rewardCoins: 20,
  },
  {
    id: 'order_2',
    areaId: 1,
    pos: { x: -28, z: 176 },
    rotY: 0.65,
    accentColor: '#34d399',
    shirtHex: 0x059669,
    hatHex: 0xfde68a,
    pantsHex: 0x3f3f46,
    targetSpeciesId: 'baronang_rumput',
    targetCount: 1,
    rewardStardust: 5,
    rewardCoins: 28,
  },
  {
    id: 'order_3',
    areaId: 1,
    pos: { x: -8, z: 129 },
    rotY: -0.25,
    accentColor: '#f87171',
    shirtHex: 0xb91c1c,
    hatHex: 0x1e293b,
    pantsHex: 0x1e293b,
    targetSpeciesId: 'kakap_merah_karang',
    targetCount: 1,
    rewardStardust: 5,
    rewardCoins: 30,
  },
  // Area 2 (3 NPCs on Wooden Floating Raft Outposts!)
  {
    id: 'order_4',
    areaId: 2,
    pos: { x: -42, z: 24 },
    rotY: 0.4,
    isRaftOutpost: true,
    accentColor: '#38bdf8',
    shirtHex: 0x0284c7,
    hatHex: 0xfef08a,
    pantsHex: 0x1e293b,
    targetSpeciesId: 'ikan_terbang_biru',
    targetCount: 2,
    rewardStardust: 5,
    rewardCoins: 25,
  },
  {
    id: 'order_5',
    areaId: 2,
    pos: { x: 38, z: -22 },
    rotY: -0.8,
    isRaftOutpost: true,
    accentColor: '#fbbf24',
    shirtHex: 0xb45309,
    hatHex: 0x78350f,
    pantsHex: 0x27272a,
    targetSpeciesId: 'lentera_laut',
    targetCount: 1,
    rewardStardust: 6,
    rewardCoins: 35,
  },
  {
    id: 'order_6',
    areaId: 2,
    pos: { x: -18, z: -68 },
    rotY: 0.25,
    isRaftOutpost: true,
    accentColor: '#c084fc',
    shirtHex: 0x6d28d9,
    hatHex: 0xe9d5ff,
    pantsHex: 0x1e1b4b,
    targetSpeciesId: 'pari_bintang',
    targetCount: 1,
    rewardStardust: 7,
    rewardCoins: 45,
  },
  // Area 3 (3 NPCs: North Lake, South Lake, Cave Mouth)
  {
    id: 'order_7',
    areaId: 3,
    pos: { x: -118, z: -42 },
    rotY: -1.1,
    accentColor: '#4ade80',
    shirtHex: 0x15803d,
    hatHex: 0xd97706,
    pantsHex: 0x292524,
    targetSpeciesId: 'sepat_rimba',
    targetCount: 2,
    rewardStardust: 4,
    rewardCoins: 22,
  },
  {
    id: 'order_8',
    areaId: 3,
    pos: { x: -134, z: 48 },
    rotY: -1.4,
    accentColor: '#22d3ee',
    shirtHex: 0x0e7490,
    hatHex: null,
    pantsHex: 0x334155,
    targetSpeciesId: 'lele_kristal',
    targetCount: 1,
    rewardStardust: 5,
    rewardCoins: 32,
  },
  {
    id: 'order_9',
    areaId: 3,
    pos: { x: -136, z: -12 },
    rotY: 0.55,
    accentColor: '#f87171',
    shirtHex: 0x991b1b,
    hatHex: 0xfbbf24,
    pantsHex: 0x1c1917,
    targetSpeciesId: 'arwana_rimba',
    targetCount: 1,
    rewardStardust: 7,
    rewardCoins: 48,
  },
  // Area 4 (1 NPC: Northeast Isle beside Trench)
  {
    id: 'order_10',
    areaId: 4,
    pos: { x: 146, z: -102 },
    rotY: -0.7,
    accentColor: '#2dd4bf',
    shirtHex: 0x0f766e,
    hatHex: 0x99f6e4,
    pantsHex: 0x1e293b,
    targetSpeciesId: 'nautilus_kuno',
    targetCount: 1,
    rewardStardust: 6,
    rewardCoins: 40,
  },
  // Area 5 (2 NPCs: South Shore & West Terrace)
  {
    id: 'order_11',
    areaId: 5,
    pos: { x: 25, z: -103 },
    rotY: -0.45,
    accentColor: '#facc15',
    shirtHex: 0xa16207,
    hatHex: 0xfef3c7,
    pantsHex: 0x27272a,
    targetSpeciesId: 'tuna_emas',
    targetCount: 1,
    rewardStardust: 5,
    rewardCoins: 28,
  },
  {
    id: 'order_12',
    areaId: 5,
    pos: { x: -32, z: -138 },
    rotY: 0.9,
    accentColor: '#60a5fa',
    shirtHex: 0x1d4ed8,
    hatHex: 0xbae6fd,
    pantsHex: 0x1e293b,
    targetSpeciesId: 'coelacanth_senja',
    targetCount: 1,
    rewardStardust: 8,
    rewardCoins: 55,
  },
];

export const NPC_ORDERS: NpcOrderDefinition[] = ORDER_SEEDS.map((seed) => {
  const txt = GAME_TEXTS.npcOrders[seed.id];
  return {
    ...seed,
    npcName: txt.npcName,
    npcRole: txt.npcRole,
    hintLocation: txt.hintLocation,
    dialogGreeting: txt.dialogGreeting,
    dialogHint: txt.dialogHint,
    dialogComplete: txt.dialogComplete,
    dialogAfter: txt.dialogAfter,
  };
});

export const METEOR_SPOTS: { x: number; z: number; areaId: AreaId }[] = [
  { x: 6, z: 68, areaId: 2 },
  { x: -56, z: 8, areaId: 2 },
  { x: 48, z: -62, areaId: 2 },
  { x: -18, z: -112, areaId: 2 },
  { x: -58, z: 122, areaId: 1 },
  { x: 88, z: 120, areaId: 1 },
  { x: -72, z: -48, areaId: 3 },
  { x: 92, z: -18, areaId: 4 },
];

export const FRENZY_SPOTS: { x: number; z: number; areaId: AreaId; habitat: 'coast' | 'ocean' | 'underwater' }[] = [
  { x: -8, z: 48, areaId: 2, habitat: 'ocean' },
  { x: 26, z: 8, areaId: 2, habitat: 'ocean' },
  { x: -48, z: -32, areaId: 2, habitat: 'ocean' },
  { x: -6, z: 196, areaId: 1, habitat: 'coast' },
  { x: 78, z: 158, areaId: 1, habitat: 'coast' },
  { x: -76, z: 26, areaId: 3, habitat: 'ocean' },
  { x: 108, z: -72, areaId: 4, habitat: 'underwater' },
  { x: 42, z: -98, areaId: 5, habitat: 'ocean' },
];
