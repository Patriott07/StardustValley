import { GAME_TEXTS } from './textStore';
import { AreaId, FishSpecies } from './types';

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
    radius: 85,
    mapCoord: { x: 76, y: 34 },
    description: GAME_TEXTS.areas['4'].description,
  },
  5: {
    id: 5,
    name: GAME_TEXTS.areas['5'].name,
    subtitle: GAME_TEXTS.areas['5'].subtitle,
    beatIntensity: 4,
    center: { x: 10, z: -170 },
    radius: 75,
    mapCoord: { x: 56, y: 18 },
    description: GAME_TEXTS.areas['5'].description,
  },
};

export const FISH_SPECIES: FishSpecies[] = [
  {
    id: 'kembung_senja',
    name: GAME_TEXTS.fishSpecies.kembung_senja.name,
    habitat: 'coast',
    rarity: 'Umum',
    coinValue: 15,
    stardustBonus: 0,
    difficulty: 1,
    color: '#f59e0b',
    lore: GAME_TEXTS.fishSpecies.kembung_senja.lore,
  },
  {
    id: 'kakap_karang',
    name: GAME_TEXTS.fishSpecies.kakap_karang.name,
    habitat: 'coast',
    rarity: 'Umum',
    coinValue: 20,
    stardustBonus: 0,
    difficulty: 1,
    color: '#fb7185',
    lore: GAME_TEXTS.fishSpecies.kakap_karang.lore,
  },
  {
    id: 'bawal_ambon',
    name: GAME_TEXTS.fishSpecies.bawal_ambon.name,
    habitat: 'coast',
    rarity: 'Langka',
    coinValue: 35,
    stardustBonus: 0,
    difficulty: 2,
    color: '#38bdf8',
    lore: GAME_TEXTS.fishSpecies.bawal_ambon.lore,
  },
  {
    id: 'tuna_emas',
    name: GAME_TEXTS.fishSpecies.tuna_emas.name,
    habitat: 'ocean',
    rarity: 'Umum',
    coinValue: 25,
    stardustBonus: 0,
    difficulty: 1,
    color: '#eab308',
    lore: GAME_TEXTS.fishSpecies.tuna_emas.lore,
  },
  {
    id: 'lentera_laut',
    name: GAME_TEXTS.fishSpecies.lentera_laut.name,
    habitat: 'ocean',
    rarity: 'Langka',
    coinValue: 45,
    stardustBonus: 0,
    difficulty: 2,
    color: '#f97316',
    lore: GAME_TEXTS.fishSpecies.lentera_laut.lore,
  },
  {
    id: 'pari_bintang',
    name: GAME_TEXTS.fishSpecies.pari_bintang.name,
    habitat: 'ocean',
    rarity: 'Epik',
    coinValue: 75,
    stardustBonus: 0,
    difficulty: 3,
    color: '#a855f7',
    lore: GAME_TEXTS.fishSpecies.pari_bintang.lore,
  },
  {
    id: 'marlin_stardust',
    name: GAME_TEXTS.fishSpecies.marlin_stardust.name,
    habitat: 'ocean',
    rarity: 'Epik',
    coinValue: 95,
    stardustBonus: 0,
    difficulty: 3,
    color: '#38bdf8',
    lore: GAME_TEXTS.fishSpecies.marlin_stardust.lore,
  },
  {
    id: 'koi_zamrud',
    name: GAME_TEXTS.fishSpecies.koi_zamrud.name,
    habitat: 'lake',
    rarity: 'Umum',
    coinValue: 25,
    stardustBonus: 0,
    difficulty: 1,
    color: '#10b981',
    lore: GAME_TEXTS.fishSpecies.koi_zamrud.lore,
  },
  {
    id: 'nila_amber',
    name: GAME_TEXTS.fishSpecies.nila_amber.name,
    habitat: 'lake',
    rarity: 'Umum',
    coinValue: 22,
    stardustBonus: 0,
    difficulty: 1,
    color: '#f59e0b',
    lore: GAME_TEXTS.fishSpecies.nila_amber.lore,
  },
  {
    id: 'lele_kristal',
    name: GAME_TEXTS.fishSpecies.lele_kristal.name,
    habitat: 'lake',
    rarity: 'Langka',
    coinValue: 50,
    stardustBonus: 0,
    difficulty: 2,
    color: '#67e8f9',
    lore: GAME_TEXTS.fishSpecies.lele_kristal.lore,
  },
  {
    id: 'arwana_rimba',
    name: GAME_TEXTS.fishSpecies.arwana_rimba.name,
    habitat: 'lake',
    rarity: 'Epik',
    coinValue: 80,
    stardustBonus: 0,
    difficulty: 3,
    color: '#ef4444',
    lore: GAME_TEXTS.fishSpecies.arwana_rimba.lore,
  },
  {
    id: 'kerapu_retakan',
    name: GAME_TEXTS.fishSpecies.kerapu_retakan.name,
    habitat: 'underwater',
    rarity: 'Langka',
    coinValue: 55,
    stardustBonus: 0,
    difficulty: 2,
    color: '#f43f5e',
    lore: GAME_TEXTS.fishSpecies.kerapu_retakan.lore,
  },
  {
    id: 'nautilus_kuno',
    name: GAME_TEXTS.fishSpecies.nautilus_kuno.name,
    habitat: 'underwater',
    rarity: 'Langka',
    coinValue: 65,
    stardustBonus: 0,
    difficulty: 2,
    color: '#fb923c',
    lore: GAME_TEXTS.fishSpecies.nautilus_kuno.lore,
  },
  {
    id: 'naga_laut_senja',
    name: GAME_TEXTS.fishSpecies.naga_laut_senja.name,
    habitat: 'underwater',
    rarity: 'Epik',
    coinValue: 110,
    stardustBonus: 0,
    difficulty: 3,
    color: '#fbbf24',
    lore: GAME_TEXTS.fishSpecies.naga_laut_senja.lore,
  },
  {
    id: 'cupang_astral',
    name: GAME_TEXTS.fishSpecies.cupang_astral.name,
    habitat: 'underwater',
    rarity: 'Epik',
    coinValue: 100,
    stardustBonus: 0,
    difficulty: 3,
    color: '#60a5fa',
    lore: GAME_TEXTS.fishSpecies.cupang_astral.lore,
  },
];

export const WATER_TRAUMA_LINES: string[] = GAME_TEXTS.waterTraumaLines;

export interface MissionDescriptor {
  step: number;
  title: string;
  objective: string;
  hint: string;
}

export const MISSIONS: MissionDescriptor[] = GAME_TEXTS.missions;
