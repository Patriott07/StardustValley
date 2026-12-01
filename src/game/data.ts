import { GAME_TEXTS } from './textStore';
import { AreaId, FishRarity, FishSpecies } from './types';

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
