import * as THREE from 'three';
import { GAME_TEXTS, formatText } from './textStore';
import { AreaId, ChestRarity } from './types';
import {
  createContactShadowTexture,
  createGrainTexture,
  createTreeCrackEmissiveTexture,
  createWoodPlankTexture,
} from './textures';

export const WATER_Y = 0;

export interface ChestVisualRefs {
  lidPivot: THREE.Group;
  sparkleHolder: THREE.Group;
  auraLight: THREE.PointLight;
  haloGroup: THREE.Group;
  beamMesh?: THREE.Mesh;
  baseIntensity: number;
}

export interface InteractableItem {
  id: string;
  type:
    | 'story_wreck'
    | 'story_board'
    | 'story_villager'
    | 'lighthouse_chest'
    | 'cave_enter'
    | 'cave_exit'
    | 'npc_mayor'
    | 'npc_market'
    | 'npc_bandit'
    | 'npc_guardian'
    | 'boat_dock'
    | 'ghost_boat'
    | 'cave_treasure'
    | 'underwater_treasure'
    | 'sacred_scroll'
    | 'finger_chest'
    | 'prospect_chest'
    | 'tree_rune'
    | 'wish_altar';
  label: string;
  position: THREE.Vector3;
  radius: number;
  mesh: THREE.Object3D;
  collected?: boolean;
  index?: number;
  rarity?: ChestRarity;
  chestVisuals?: ChestVisualRefs;
}

export function setChestOpenedState(item: InteractableItem, opened: boolean): void {
  const cv = item.chestVisuals;
  if (!cv) return;
  cv.lidPivot.rotation.x = opened ? -1.78 : 0;
  cv.sparkleHolder.visible = !opened;
  cv.haloGroup.visible = !opened;
  cv.auraLight.intensity = opened ? 0 : cv.baseIntensity;
  if (cv.beamMesh) {
    cv.beamMesh.visible = !opened;
  }
}

export interface FishingHotspot {
  id: string;
  position: THREE.Vector3;
  radius: number;
  habitat: 'ocean' | 'lake' | 'underwater';
  ringMesh: THREE.Mesh;
}

export interface BubbleVent {
  position: THREE.Vector3;
  radius: number;
}

export interface LakeZone {
  id: string;
  name: string;
  center: THREE.Vector2;
  radius: number;
  waterY: number;
}

export interface WindWisp {
  mesh: THREE.Mesh;
  baseY: number;
  speed: number;
  phase: number;
}

export interface DriftingBoat {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  heading: number;
  driftRadius: number;
  speed: number;
  phase: number;
  interactable?: InteractableItem;
}

export interface SeaCreature {
  group: THREE.Group;
  cx: number;
  cz: number;
  radius: number;
  speed: number;
  phase: number;
}

// 2.5x scaled coordinates matching the 5-dot archipelago sketch
export const LAKES: LakeZone[] = [
  { id: 'lake_north', name: GAME_TEXTS.lakes.lake_north, center: new THREE.Vector2(-140, -45), radius: 19, waterY: 0.75 },
  { id: 'lake_south', name: GAME_TEXTS.lakes.lake_south, center: new THREE.Vector2(-156, 45), radius: 17, waterY: 0.75 },
];

export const CAVE_CENTER = new THREE.Vector2(-146, -5);
export const CAVE_INTERIOR_CENTER = new THREE.Vector2(3000, 3000);
export const CAVE_INTERIOR_RADIUS = 66;

export const TRENCH_CENTER = new THREE.Vector2(110, -35);
export const TRENCH_RADIUS = 46;

export const AREA5_CENTER = new THREE.Vector2(10, -170);

export const LIGHTHOUSE_CENTER = new THREE.Vector2(-4, 118);
export const LIGHTHOUSE_BASE_Y = 3.0;
export const LIGHTHOUSE_FLOOR3_Y = 14.0;
export const LIGHTHOUSE_R_INNER = 4.6;
export const LIGHTHOUSE_R_OUTER = 5.4;

export function getWaterWaveHeight(x: number, z: number, time: number): number {
  const w1 = Math.sin(x * 0.08 + time * 1.45) * 0.34;
  const w2 = Math.cos(z * 0.095 + time * 1.15) * 0.28;
  const w3 = Math.sin((x + z) * 0.055 + time * 0.9) * 0.16;
  return w1 + w2 + w3;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getTerrainHeight(x: number, z: number): number {
  // Separate Expansive Dark Cavern Interior Floor (isolated far outside archipelago)
  if (x > 2500) {
    const cd = Math.hypot(x - CAVE_INTERIOR_CENTER.x, z - CAVE_INTERIOR_CENTER.y);
    if (cd < CAVE_INTERIOR_RADIUS + 12) {
      return Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.35;
    }
    return 0;
  }

  let h = -5.5;

  // 1. Area 1: Spawn Island (30, 145)
  {
    const dx = (x - 30) / 85;
    const dz = (z - 145) / 75;
    const d = Math.hypot(dx, dz);
    if (d < 1.25) {
      const mound = (1 - smoothstep(0.2, 1.12, d)) * 4.0;
      h = Math.max(h, -2.0 + mound * 1.4);

      // Spawn beach south slope (30, 198)
      const beachDist = Math.hypot((x - 30) / 34, (z - 198) / 24);
      if (beachDist < 1) {
        h = Math.max(h, 0.8 + (1 - beachDist) * 1.1);
      }

      // Dry sandy peninsula connecting directly to Area 1 NW Pier (-15, 96 -> -15, 86)
      const pierBeachDist = Math.hypot((x + 15) / 14, (z - 97) / 14);
      if (pierBeachDist < 1) {
        h = Math.max(h, 0.65 + (1 - pierBeachDist) * 1.1);
      }

      // SW Finger cove (-35, 180)
      const fingerDist = Math.hypot((x + 35) / 26, (z - 180) / 22);
      if (fingerDist < 1) {
        h = Math.max(h, 0.5 + (1 - fingerDist) * 2.5);
      }

      // Flat stone pad for Doorless Lighthouse (-4, 118)
      const lhDist = Math.hypot(x - LIGHTHOUSE_CENTER.x, z - LIGHTHOUSE_CENTER.y);
      if (lhDist < 9.5) {
        const f = 1 - smoothstep(5.5, 9.5, lhDist);
        h = THREE.MathUtils.lerp(h, LIGHTHOUSE_BASE_Y, f);
      }

      // MUCH HIGHER NE Prospect & Refuge Cliff (75, 90 -> y = 22!) with walkable ridge from village
      const prospectDist = Math.hypot((x - 75) / 34, (z - 90) / 32);
      if (prospectDist < 1) {
        h = Math.max(h, 2.5 + (1 - smoothstep(0.14, 0.96, prospectDist)) * 19.5);
      }
      const ridgeDist = Math.hypot((x - 58) / 22, (z - 108) / 22);
      if (ridgeDist < 1) {
        h = Math.max(h, 2.2 + (1 - smoothstep(0.08, 0.96, ridgeDist)) * 11.2);
      }
    }
  }

  // 2. Area 3: Forest, Lakes, Cave Entrance & Bandit Island (-160, 5)
  {
    const dx = (x + 160) / 90;
    const dz = (z - 5) / 95;
    const d = Math.hypot(dx, dz);
    if (d < 1.25) {
      let islandH = -2.0 + (1 - smoothstep(0.22, 1.1, d)) * 7.2;
      islandH += Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.4 * (1 - smoothstep(0.5, 1.0, d));

      // Bandit camp clearing (-205, 60)
      const banditDist = Math.hypot(x + 205, z - 60);
      if (banditDist < 24) {
        const f = 1 - smoothstep(10, 24, banditDist);
        islandH = THREE.MathUtils.lerp(islandH, 3.2, f);
      }

      // Compact Cave Mouth clearing (-146, -5)
      const caveDist = Math.hypot(x - CAVE_CENTER.x, z - CAVE_CENTER.y);
      if (caveDist < 14) {
        const f = 1 - smoothstep(6, 14, caveDist);
        islandH = THREE.MathUtils.lerp(islandH, 3.5, f);
      }

      // 2 Inland Lakes
      for (const lake of LAKES) {
        const ld = Math.hypot(x - lake.center.x, z - lake.center.y);
        if (ld < lake.radius + 7) {
          const bowl = 1 - smoothstep(lake.radius * 0.35, lake.radius + 5, ld);
          islandH = THREE.MathUtils.lerp(islandH, -2.0, bowl);
        }
      }

      h = Math.max(h, islandH);
    }
  }

  // 3. Area 4: Northeast Isle (145, -80) & Deep Underwater Trench (110, -35)
  {
    const dx = (x - 145) / 42;
    const dz = (z + 80) / 38;
    const d = Math.hypot(dx, dz);
    if (d < 1.25) {
      h = Math.max(h, -2.0 + (1 - smoothstep(0.2, 1.1, d)) * 6.0);
    }

    const td = Math.hypot((x - TRENCH_CENTER.x) / 48, (z - TRENCH_CENTER.y) / 42);
    if (td < 1.1) {
      const dip = (1 - smoothstep(0.15, 1.05, td)) * 8.5;
      h = Math.min(h, -5.0 - dip);
    }
  }

  // 4. Area 5: High-Cliff Sacred Grand Tree Island (10, -170)
  {
    const dx = (x - AREA5_CENTER.x) / 72;
    const dz = (z - AREA5_CENTER.y) / 68;
    const d = Math.hypot(dx, dz);
    if (d < 1.2) {
      // Base coastal shelf
      let treeIslandH = -2.2 + (1 - smoothstep(0.22, 1.1, d)) * 7.2;

      // High plateau rising sharply to y = 34!
      const innerD = Math.hypot(x - AREA5_CENTER.x, z - AREA5_CENTER.y);
      if (innerD < 44) {
        treeIslandH = Math.max(treeIslandH, 5.0 + (1 - smoothstep(18, 43, innerD)) * 29.0);
      }

      // Western secret ascending ramp (-42..-8, -168..-146)
      const rampD = Math.hypot((x + 28) / 22, (z + 158) / 16);
      if (rampD < 1) {
        const rampProgress = smoothstep(-48, -10, x);
        treeIslandH = Math.max(treeIslandH, 4.2 + rampProgress * 22.0);
      }

      h = Math.max(h, treeIslandH);
    }
  }

  return h;
}

export function getAreaAt(x: number, z: number): AreaId {
  if (x > 2500) return 3; // Dark Cavern Interior belongs to Area 3!
  if (Math.hypot(x - AREA5_CENTER.x, z - AREA5_CENTER.y) < 76) return 5;
  if (
    Math.hypot(x - TRENCH_CENTER.x, z - TRENCH_CENTER.y) < 58 ||
    Math.hypot(x - 145, z + 80) < 48
  ) {
    return 4;
  }
  if (Math.hypot(x + 160, z - 5) < 100) return 3;
  if (Math.hypot(x - 30, z - 145) < 94) return 1;
  return 2;
}

export function isInsideCave(x: number, _z: number): boolean {
  return x > 2500;
}

/**
 * Returns walkable structure deck/stair height (Piers & Lighthouse Spiral Staircase / 3rd Floor Refuge)
 */
export function getStructureFloorY(x: number, z: number, curY: number): number | null {
  // 1. Area 1 NW Boat Pier (-15, 66.5..96.5)
  if (x >= -17.4 && x <= -12.6 && z >= 66.5 && z <= 96.5) {
    return 0.98;
  }
  // 2. Area 1 Spawn Jetty (30, 184.5..196.5)
  if (x >= 28.0 && x <= 32.0 && z >= 184.5 && z <= 196.5) {
    return 1.08;
  }
  // 3. Area 3 East Pier (-75.5..-59.5, 10)
  if (x >= -75.5 && x <= -59.5 && z >= 7.8 && z <= 12.2) {
    return 0.98;
  }

  // 4. Area 1 Doorless Lighthouse Interior + Spiral Staircase + Floor 3 Refuge
  const ldx = x - LIGHTHOUSE_CENTER.x;
  const ldz = z - LIGHTHOUSE_CENTER.y;
  const lr = Math.hypot(ldx, ldz);
  if (lr <= LIGHTHOUSE_R_INNER + 0.35) {
    let bestY = LIGHTHOUSE_BASE_Y;
    const rawAngle = Math.atan2(ldx, ldz); // 0 = South (+Z), -PI/2 = West (-X), PI = North (-Z)
    const cwAngle = ((rawAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); // 0..2PI

    // Floor 3 Refuge deck (y = 14.0), leaving stair landing hole around angle 0.15..0.85
    if (curY >= LIGHTHOUSE_FLOOR3_Y - 1.5 && lr <= LIGHTHOUSE_R_INNER + 0.1) {
      const inStairHole = cwAngle > 0.1 && cwAngle < 0.85 && lr > 1.7;
      if (!inStairHole) {
        bestY = Math.max(bestY, LIGHTHOUSE_FLOOR3_Y);
      }
    }

    // 32 spiral steps winding 2 full turns from y=3.0 up to y=14.0
    if (lr >= 1.35 && lr <= LIGHTHOUSE_R_INNER + 0.15) {
      for (let i = 0; i < 32; i++) {
        const stepAngle = (0.65 + (i / 32) * Math.PI * 4.0) % (Math.PI * 2);
        let aDiff = Math.abs(cwAngle - stepAngle);
        if (aDiff > Math.PI) aDiff = Math.PI * 2 - aDiff;
        if (aDiff < 0.36) {
          const stepTop = LIGHTHOUSE_BASE_Y + ((i + 1) / 32) * (LIGHTHOUSE_FLOOR3_Y - LIGHTHOUSE_BASE_Y);
          if (stepTop <= curY + 1.45 && stepTop > bestY) {
            bestY = stepTop;
          }
        }
      }
    }
    return bestY;
  }

  return null;
}

/**
 * Keeps player cleanly inside/outside the cylindrical Doorless Lighthouse walls,
 * allowing free passage through the doorless South (+Z) ground archway!
 */
export function constrainLighthousePosition(
  prevX: number,
  prevZ: number,
  nx: number,
  nz: number,
  y: number
): { x: number; z: number } {
  const pdx = prevX - LIGHTHOUSE_CENTER.x;
  const pdz = prevZ - LIGHTHOUSE_CENTER.y;
  const prevR = Math.hypot(pdx, pdz);

  const ndx = nx - LIGHTHOUSE_CENTER.x;
  const ndz = nz - LIGHTHOUSE_CENTER.y;
  const nextR = Math.hypot(ndx, ndz);

  if (nextR > LIGHTHOUSE_R_OUTER + 1.5 && prevR > LIGHTHOUSE_R_OUTER + 1.5) {
    return { x: nx, z: nz };
  }

  const angle = Math.atan2(ndx, ndz); // 0 is South (+Z)
  const inDoorArchway = Math.abs(angle) < 0.44 && y < LIGHTHOUSE_BASE_Y + 3.6;

  // Central spiral core pillar collision (radius 1.25)
  if (nextR < 1.28 && nextR > 0.001) {
    const push = 1.28 / nextR;
    return {
      x: LIGHTHOUSE_CENTER.x + ndx * push,
      z: LIGHTHOUSE_CENTER.y + ndz * push,
    };
  }

  // Crossing tower shell
  if (!inDoorArchway) {
    if (prevR <= LIGHTHOUSE_R_INNER && nextR > LIGHTHOUSE_R_INNER - 0.35) {
      const clampR = (LIGHTHOUSE_R_INNER - 0.35) / Math.max(0.01, nextR);
      return {
        x: LIGHTHOUSE_CENTER.x + ndx * clampR,
        z: LIGHTHOUSE_CENTER.y + ndz * clampR,
      };
    }
    if (prevR >= LIGHTHOUSE_R_OUTER && nextR < LIGHTHOUSE_R_OUTER + 0.35) {
      const clampR = (LIGHTHOUSE_R_OUTER + 0.35) / Math.max(0.01, nextR);
      return {
        x: LIGHTHOUSE_CENTER.x + ndx * clampR,
        z: LIGHTHOUSE_CENTER.y + ndz * clampR,
      };
    }
  }

  return { x: nx, z: nz };
}

export interface PlayerRig {
  group: THREE.Group;
  visuals: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  scarfTail: THREE.Mesh;
  rod: THREE.Group;
  flashlightSpot: THREE.SpotLight;
  ambientGlowLight: THREE.PointLight;
}

export interface AnimatedBird {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  cx: number;
  cz: number;
  radius: number;
  baseY: number;
  speed: number;
  phase: number;
}

export interface AnimatedButterfly {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  bx: number;
  by: number;
  bz: number;
  phase: number;
}

export interface AnimatedFish {
  group: THREE.Group;
  cx: number;
  cz: number;
  cy: number;
  radius: number;
  speed: number;
  phase: number;
}

export type SolidCollider =
  | {
      kind: 'circle';
      x: number;
      z: number;
      radius: number;
      minY?: number;
      maxY?: number;
      boatSolid?: boolean;
    }
  | {
      kind: 'box';
      x: number;
      z: number;
      halfW: number;
      halfD: number;
      rotY: number;
      minY?: number;
      maxY?: number;
      boatSolid?: boolean;
    };

export function resolveSolidCollisions(
  x: number,
  z: number,
  y: number,
  entityRadius: number,
  colliders: SolidCollider[],
  isBoat = false
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (isBoat && !c.boatSolid) continue;
      if (c.minY !== undefined && y < c.minY) continue;
      if (c.maxY !== undefined && y > c.maxY) continue;

      if (c.kind === 'circle') {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const minDist = c.radius + entityRadius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          if (d > 0.0001) {
            const push = (minDist - d) / d;
            rx += dx * push;
            rz += dz * push;
          } else {
            rx += minDist;
          }
        }
      } else {
        const cos = Math.cos(-c.rotY);
        const sin = Math.sin(-c.rotY);
        const dx = rx - c.x;
        const dz = rz - c.z;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const hw = c.halfW + entityRadius;
        const hd = c.halfD + entityRadius;
        if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
          const penX = hw - Math.abs(lx);
          const penZ = hd - Math.abs(lz);
          let nlx = lx;
          let nlz = lz;
          if (penX < penZ) {
            nlx = lx >= 0 ? hw : -hw;
          } else {
            nlz = lz >= 0 ? hd : -hd;
          }
          const wCos = Math.cos(c.rotY);
          const wSin = Math.sin(c.rotY);
          rx = c.x + (nlx * wCos - nlz * wSin);
          rz = c.z + (nlx * wSin + nlz * wCos);
        }
      }
    }
  }
  return { x: rx, z: rz };
}

export interface WorldHandles {
  root: THREE.Group;
  skyMesh: THREE.Mesh;
  caveInteriorGroup: THREE.Group;
  waterMesh: THREE.Mesh;
  waterUniforms: { uTime: { value: number } };
  player: PlayerRig;
  boatGroup: THREE.Group;
  boatWakeRings: THREE.Mesh[];
  bobberMesh: THREE.Mesh;
  fishingLine: THREE.Line;
  interactables: InteractableItem[];
  solidColliders: SolidCollider[];
  hotspots: FishingHotspot[];
  bubbleVents: BubbleVent[];
  driftingBoats: DriftingBoat[];
  buoys: { group: THREE.Group; bx: number; bz: number; phase: number }[];
  seaCreatures: SeaCreature[];
  runeMeshes: THREE.Mesh[];
  puzzleBridgeSteps: THREE.Group;
  grandTreeCrackMats: THREE.MeshStandardMaterial[];
  grandTreeBasicVeins: THREE.MeshBasicMaterial[];
  grandTreeFoliageMats: THREE.MeshStandardMaterial[];
  grandTreeBeaconMesh: THREE.Mesh;
  stardustParticles: THREE.Points;
  sacredPetals: THREE.Points;
  windWisps: WindWisp[];
  clouds: THREE.Group[];
  birds: AnimatedBird[];
  butterflies: AnimatedButterfly[];
  fishSchools: AnimatedFish[];
  smokePuffs: { mesh: THREE.Mesh; bx: number; by: number; bz: number; phase: number }[];
  chestSparkles: THREE.Group[];
  lighthouseBeaconGroup: THREE.Group;
  buntingFlags: { mesh: THREE.Mesh; phase: number }[];
  dryingFish: { group: THREE.Group; phase: number }[];
  animatedNpcs: { group: THREE.Object3D; baseY: number; baseRotY: number; phase: number }[];
  floatingGems: { mesh: THREE.Object3D; baseY: number; speed: number; phase: number }[];
  flameVisuals: {
    mesh: THREE.Mesh;
    light?: THREE.PointLight;
    baseIntensity: number;
    baseScale: number;
    phase: number;
  }[];
  waterfallSplash: THREE.Mesh;
  underwaterCrackLights: THREE.PointLight[];
  bubbleParticles: THREE.InstancedMesh;
  cameraOccluders: THREE.Object3D[];
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  dispose: () => void;
}

function buildCottage(
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  woodMat: THREE.Material,
  glowMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.5, 4.6), woodMat);
  base.position.y = 0.25;
  base.receiveShadow = true;
  g.add(base);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.1, 4.0), wallMat);
  walls.position.y = 2.05;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 2.5, 4), roofMat);
  roof.position.y = 4.75;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.18), woodMat);
  door.position.set(0, 1.4, 2.04);
  g.add(door);

  const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.14), glowMat);
  win1.position.set(-1.35, 2.2, 2.02);
  const win2 = win1.clone();
  win2.position.x = 1.35;
  g.add(win1, win2);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.8, 0.65), woodMat);
  chimney.position.set(1.3, 4.8, -0.9);
  g.add(chimney);

  return g;
}

/**
 * Builds Andy with expressive low-poly anatomy facing LOCAL -Z (forward)
 * so when rotated toward movement direction, the camera behind him sees his back/backpack!
 */
function buildPlayerCharacter(
  skinMat: THREE.Material,
  woodMat: THREE.Material,
  contactShadowTex: THREE.Texture
): PlayerRig {
  const group = new THREE.Group();
  const visuals = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({ color: '#2a9d8f', roughness: 0.7 });
  const vestMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#2f2c38', roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: 0.75 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#e76f51', roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.8 });
  const hatMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.65 });
  const goldBuckleMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    metalness: 0.85,
    roughness: 0.25,
  });

  // Articulated Left & Right Legs (pivoted at hip y = 0.88)
  const makeLeg = (xOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.44, 7), pantsMat);
    thigh.position.y = -0.22;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.36, 7), pantsMat);
    shin.position.y = -0.58;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.36), bootMat);
    boot.position.set(0, -0.78, -0.05); // toe faces -Z!
    legPivot.add(thigh, shin, boot);
    return legPivot;
  };
  const legL = makeLeg(-0.18);
  const legR = makeLeg(0.18);
  visuals.add(legL, legR);

  // Pelvis & Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.29, 0.24, 8), pantsMat);
  pelvis.position.y = 0.94;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 8), bootMat);
  belt.position.y = 1.04;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), goldBuckleMat);
  buckle.position.set(0, 1.04, -0.31);
  visuals.add(pelvis, belt, buckle);

  // Sculpted Torso / Jacket
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.29, 0.72, 8), coatMat);
  torso.position.y = 1.42;
  torso.castShadow = true;
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.31, 0.5, 8), vestMat);
  vest.position.y = 1.38;
  visuals.add(torso, vest);

  // Cozy Scarf + Fluttering Tail on Back (+Z)
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.085, 6, 12), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.76;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.08), scarfMat);
  scarfTail.position.set(0.1, 1.54, 0.36);
  scarfTail.rotation.x = 0.28;
  visuals.add(scarfRing, scarfTail);

  // Backpack on Back (+Z)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.28), bootMat);
  pack.position.set(0, 1.42, 0.36);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 8), hatMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.73, 0.36);
  visuals.add(pack, bedroll);

  // Articulated Arms (pivoted at shoulders y = 1.68)
  const makeArm = (xOff: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOff, 1.68, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 7), coatMat);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.36, 7), coatMat);
    upper.position.y = -0.2;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 7), coatMat);
    forearm.position.y = -0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 7), skinMat);
    hand.position.y = -0.68;
    armPivot.add(shoulder, upper, forearm, hand);
    return armPivot;
  };
  const armL = makeArm(-0.42);
  const armR = makeArm(0.42);
  visuals.add(armL, armR);

  // Neck & Head facing -Z (Forward)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 7), skinMat);
  neck.position.y = 1.82;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.31, 2), skinMat);
  head.position.y = 2.08;
  head.castShadow = true;
  visuals.add(neck, head);

  // Eyes facing -Z
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1410 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
  eyeL.position.set(-0.11, 2.09, -0.27);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.11;
  visuals.add(eyeL, eyeR);

  // Hair & Cozy Adventurer Hat
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), hairMat);
  hairBack.position.set(0, 2.1, 0.06);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.53, 0.07, 10), hatMat);
  brim.position.y = 2.28;
  brim.rotation.x = 0.08;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 8), hatMat);
  crown.position.set(0, 2.5, 0.03);
  crown.rotation.x = 0.1;
  visuals.add(hairBack, brim, crown);

  // Fishing Rod attached to Right Arm pointing forward (-Z)
  const rod = new THREE.Group();
  rod.position.set(0, -0.64, -0.1);
  const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, 2.4, 6), woodMat);
  rodShaft.rotation.x = -Math.PI / 3;
  rodShaft.position.set(0, 0.55, -0.85);
  rod.add(rodShaft);
  armR.add(rod);

  // Contact shadow disc grounded under Andy
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.04;
  visuals.add(contactShadow);

  // Flashlight / Underwater Torch pointing -Z (forward) + subtle close personal glow
  const flashlightSpot = new THREE.SpotLight('#fff3c4', 0, 68, Math.PI / 3.6, 0.42, 1.0);
  flashlightSpot.position.set(0, 1.75, -0.35);
  flashlightSpot.target.position.set(0, 1.15, -20);
  const ambientGlowLight = new THREE.PointLight('#fffbeb', 0, 16);
  ambientGlowLight.position.set(0, 2.0, -0.6);
  group.add(flashlightSpot, flashlightSpot.target, ambientGlowLight);

  group.add(visuals);
  return {
    group,
    visuals,
    legL,
    legR,
    armL,
    armR,
    scarfTail,
    rod,
    flashlightSpot,
    ambientGlowLight,
  };
}

function buildNpc(
  skinMat: THREE.Material,
  shirtColor: number,
  hatColor: number | null,
  accentColor: number
): THREE.Group {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b332d, roughness: 0.85 });

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.78, 7), pantsMat);
  legL.position.set(-0.18, 0.39, 0);
  const legR = legL.clone();
  legR.position.x = 0.18;
  g.add(legL, legR);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.95, 8), shirtMat);
  torso.position.y = 1.2;
  torso.castShadow = true;
  g.add(torso);

  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.08, 6, 10),
    new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.7 })
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.66;
  g.add(scarf);

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 2), skinMat);
  head.position.y = 2.02;
  head.castShadow = true;
  g.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1410 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
  eyeL.position.set(-0.12, 2.05, 0.28);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.12;
  g.add(eyeL, eyeR);

  if (hatColor !== null) {
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.65 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.08, 8), hatMat);
    brim.position.y = 2.28;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.46, 7), hatMat);
    crown.position.y = 2.52;
    g.add(brim, crown);
  }

  return g;
}

function buildWoodenBoat(
  woodMat: THREE.Material,
  trimMat: THREE.Material,
  hasLantern: boolean
): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 5.4), woodMat);
  hull.position.y = 0.22;
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.7, 4), woodMat);
  prow.rotation.x = -Math.PI / 2;
  prow.rotation.z = Math.PI / 4;
  prow.scale.set(1, 1, 0.5);
  prow.position.set(0, 0.35, -3.3);
  g.add(prow);

  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 5.4), trimMat);
  railL.position.set(-1.3, 0.65, 0);
  const railR = railL.clone();
  railR.position.x = 1.3;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.75), trimMat);
  seat.position.set(0, 0.55, 0.4);
  g.add(railL, railR, seat);

  if (hasLantern) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.8, 5), trimMat);
    post.position.set(0, 1.2, -2.0);
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff9f1c,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      })
    );
    lantern.position.set(0, 2.05, -2.0);
    g.add(post, lantern);
  }

  return g;
}

export function buildArchipelagoWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): WorldHandles {
  const root = new THREE.Group();
  scene.add(root);

  const cameraOccluders: THREE.Object3D[] = [];
  const solidColliders: SolidCollider[] = [];

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Serene Calm Bright Afternoon Sky Dome (Follows camera, well inside far plane!) ---
  const skyGeo = track(new THREE.SphereGeometry(900, 32, 20));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#6fb8e8') },
        uMidColor: { value: new THREE.Color('#c8e6fa') },
        uHorizonColor: { value: new THREE.Color('#fff2d6') },
        uSunDir: { value: new THREE.Vector3(-0.35, 0.36, -0.86).normalize() },
      },
      vertexShader: `
        varying vec3 vSkyDir;
        void main() {
          vSkyDir = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        varying vec3 vSkyDir;
        void main() {
          vec3 dir = normalize(vSkyDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.25, h));
          col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));
          float sunDot = max(dot(dir, uSunDir), 0.0);
          col += vec3(1.0, 0.92, 0.72) * pow(sunDot, 20.0) * 0.45;
          col += vec3(1.0, 0.98, 0.9) * pow(sunDot, 180.0) * 0.9;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  root.add(skyMesh);

  // Fluffy Drifting Low-Poly Clouds for a Serene Cozy Atmosphere
  const clouds: THREE.Group[] = [];
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fff9eb',
      emissiveIntensity: 0.22,
      roughness: 0.95,
      flatShading: true,
    })
  );
  const cloudGeo = track(new THREE.IcosahedronGeometry(7.5, 1));
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(cloudGeo, cloudMat);
    const p2 = new THREE.Mesh(cloudGeo, cloudMat);
    p2.position.set(6.5, -1.2, 1.2);
    p2.scale.setScalar(0.75);
    const p3 = new THREE.Mesh(cloudGeo, cloudMat);
    p3.position.set(-6.5, -1.5, -0.8);
    p3.scale.setScalar(0.7);
    cg.add(p1, p2, p3);
    cg.position.set(
      (Math.random() - 0.5) * 520,
      78 + Math.random() * 42,
      (Math.random() - 0.5) * 520
    );
    cg.scale.set(1.3 + Math.random() * 0.8, 0.55 + Math.random() * 0.2, 0.9 + Math.random() * 0.4);
    root.add(cg);
    clouds.push(cg);
  }

  // Airy calm horizon mist so the 2.5x Grand Tree Weenie remains luminous & clear
  scene.fog = new THREE.FogExp2('#dff0f8', 0.0011);

  // --- Bright Cozy Sunlit Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight('#fffaf0', '#79ad72', 1.28);
  root.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff1d0', 2.05);
  sunLight.position.set(-110, 125, -190);
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 650;
    const d = 270;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
  }
  root.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#bae6fd', 0.65);
  rimLight.position.set(140, 65, 180);
  root.add(rimLight);

  // --- Shared Materials ---
  const grassTex = track(createGrainTexture('#6ea157', '#4e7a3d', maxAniso, 380));
  grassTex.repeat.set(48, 48);
  const woodTex = track(createWoodPlankTexture('#8c5a38', '#52311c', maxAniso));
  woodTex.repeat.set(2, 2);
  const barkCrackTex = track(createTreeCrackEmissiveTexture(maxAniso));
  barkCrackTex.repeat.set(3, 5);
  const contactShadowTex = track(createContactShadowTexture());

  const woodMat = track(
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.05 })
  );
  const darkWoodMat = track(
    new THREE.MeshStandardMaterial({ color: '#4f311f', roughness: 0.85, metalness: 0.05 })
  );
  const rockMat = track(
    new THREE.MeshStandardMaterial({ color: '#6b6562', roughness: 0.92, flatShading: true })
  );
  const cottageWallMat = track(
    new THREE.MeshStandardMaterial({ color: '#f3e7d3', roughness: 0.85 })
  );
  const roofAmberMat = track(
    new THREE.MeshStandardMaterial({ color: '#c85a3a', roughness: 0.72, flatShading: true })
  );
  const roofTealMat = track(
    new THREE.MeshStandardMaterial({ color: '#2b6f75', roughness: 0.72, flatShading: true })
  );
  const warmGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffe599',
      emissive: '#ff9f1c',
      emissiveIntensity: 1.5,
      roughness: 0.25,
    })
  );
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#b45309',
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.2,
    })
  );
  const skinMat = track(new THREE.MeshStandardMaterial({ color: '#f3c6a5', roughness: 0.72 }));

  // --- Terrain Mesh (640 x 640 for 2.5x Archipelago) ---
  const terrainGeo = track(new THREE.PlaneGeometry(640, 640, 210, 210));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cSand = new THREE.Color('#f2dcb3');
  const cGrass = new THREE.Color('#7cc05b');
  const cForest = new THREE.Color('#477c4e');
  const cRock = new THREE.Color('#8c827b');
  const cSeafloor = new THREE.Color('#274046');
  const cRedCrackFloor = new THREE.Color('#991b26');
  const cSacredCrimson = new THREE.Color('#9b2c2e');
  const cSacredRuby = new THREE.Color('#b83b36');
  const cSacredIvory = new THREE.Color('#dad1c6');
  const cSacredVein = new THREE.Color('#ff7b54');
  const cSacredSand = new THREE.Color('#eeddc1');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = getTerrainHeight(vx, vz);
    posAttr.setY(i, vy);

    const isArea5Biome = Math.hypot(vx - AREA5_CENTER.x, vz - AREA5_CENTER.y) < 74;

    if (vy < -2.6) {
      const trenchDist = Math.hypot(vx - TRENCH_CENTER.x, vz - TRENCH_CENTER.y);
      const crackWave =
        Math.abs(Math.sin(vx * 0.14 + vz * 0.11) * Math.cos(vx * 0.08 - vz * 0.15));
      if (trenchDist < TRENCH_RADIUS && crackWave < 0.24) {
        tmpColor.copy(cRedCrackFloor);
      } else {
        tmpColor.copy(cSeafloor);
      }
    } else if (isArea5Biome) {
      const veinWave =
        Math.abs(Math.sin(vx * 0.17 + vz * 0.13) * Math.cos(vx * 0.1 - vz * 0.16));
      if (vy < 1.65) {
        tmpColor.copy(cSacredSand);
      } else if (veinWave < 0.12 && vy > 2.2) {
        tmpColor.copy(cSacredVein);
      } else if (vy > 26.5) {
        // Sacred summit terrace: ivory stone & crimson moss blend
        tmpColor.copy((Math.sin(vx * 0.25) + Math.cos(vz * 0.25)) > 0.3 ? cSacredIvory : cSacredCrimson);
      } else if (vy > 11.5 && veinWave < 0.42) {
        tmpColor.copy(cSacredIvory);
      } else {
        tmpColor.copy(Math.sin(vx * 0.2 + vz * 0.2) > 0 ? cSacredCrimson : cSacredRuby);
      }
    } else if (vy < 1.65) {
      tmpColor.copy(cSand);
    } else if (vy < 8.5) {
      const isArea3 = Math.hypot(vx + 160, vz - 5) < 98;
      tmpColor.copy(isArea3 ? cForest : cGrass);
    } else {
      tmpColor.copy(cRock);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);
  cameraOccluders.push(terrainMesh);

  // --- Animated Rolling Swell Ocean with Foam Shimmer ---
  const waterUniforms = { uTime: { value: 0 } };
  const waterGeo = track(new THREE.PlaneGeometry(1300, 1300, 180, 180));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#259eb3',
      roughness: 0.14,
      metalness: 0.16,
      transparent: true,
      opacity: 0.84,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
    })
  );
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying float vWaveCrest;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
         float w1 = sin(wp.x * 0.08 + uTime * 1.45) * 0.34;
         float w2 = cos(wp.z * 0.095 + uTime * 1.15) * 0.28;
         float w3 = sin((wp.x + wp.z) * 0.055 + uTime * 0.9) * 0.16;
         float waveY = w1 + w2 + w3;
         transformed.y += waveY;
         vWaveCrest = smoothstep(0.32, 0.78, waveY);`
      );
    shader.fragmentShader =
      `varying float vWaveCrest;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.95, 0.99), vWaveCrest * 0.38);`
      );
  };
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_Y;
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // Reusable GPU Wind/Current Sway Injector (zero CPU overhead across hundreds of trees, grass & kelp!)
  const applySwayShader = (
    mat: THREE.MeshStandardMaterial,
    amplitude: number,
    speed: number,
    minHeight: number,
    invertPendulum = false
  ) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms.uTime;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           #ifdef USE_INSTANCING
             vec2 swaySeed = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
           #else
             vec2 swaySeed = vec2(modelMatrix[3].x, modelMatrix[3].z);
           #endif
           float swayFactor = ${
             invertPendulum
               ? `max(0.0, (${minHeight.toFixed(2)}) - transformed.y)`
               : `max(0.0, transformed.y - (${minHeight.toFixed(2)}))`
           };
           float swayWave = sin(uTime * ${speed.toFixed(2)} + swaySeed.x * 0.28 + swaySeed.y * 0.22);
           float swayWaveZ = cos(uTime * ${(speed * 0.82).toFixed(2)} + swaySeed.y * 0.31);
           transformed.x += swayWave * swayFactor * ${amplitude.toFixed(4)};
           transformed.z += swayWaveZ * swayFactor * ${(amplitude * 0.72).toFixed(4)};`
        );
    };
  };

  // --- Area 3 Inland Lakes ---
  const lakeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#2aa198',
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.84,
    })
  );
  for (const lake of LAKES) {
    const disc = new THREE.Mesh(track(new THREE.CircleGeometry(lake.radius, 28)), lakeMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(lake.center.x, lake.waterY, lake.center.y);
    root.add(disc);
  }

  // --- Area 1: Dense Cozy Coastal Village, Fences, Barrels, Piers, Gazebo ---
  const villageCottages = [
    { x: 24, z: 124, rot: 0.2, roof: roofAmberMat },
    { x: 46, z: 138, rot: -0.55, roof: roofTealMat },
    { x: 4, z: 136, rot: 0.75, roof: roofAmberMat },
    { x: 52, z: 158, rot: -1.1, roof: roofAmberMat },
    { x: 14, z: 154, rot: 0.35, roof: roofTealMat },
    { x: 40, z: 118, rot: -0.25, roof: roofAmberMat },
    { x: -2, z: 152, rot: 1.0, roof: roofTealMat },
  ];
  for (const p of villageCottages) {
    const c = buildCottage(cottageWallMat, p.roof, woodMat, warmGlowMat);
    const cy = getTerrainHeight(p.x, p.z);
    c.position.set(p.x, cy - 0.15, p.z);
    c.rotation.y = p.rot;
    root.add(c);
    cameraOccluders.push(c);
    solidColliders.push({
      kind: 'box',
      x: p.x,
      z: p.z,
      halfW: 2.75,
      halfD: 2.35,
      rotY: p.rot,
      minY: cy - 1,
      maxY: cy + 5.5,
    });
  }

  // Village wooden fences & crates
  for (let i = 0; i < 16; i++) {
    const fx = 16 + (i % 8) * 3.5;
    const fz = 165 + Math.floor(i / 8) * 14;
    const fy = getTerrainHeight(fx, fz);
    if (fy > 1.2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 5), darkWoodMat);
      post.position.set(fx, fy + 0.55, fz);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.1), woodMat);
      rail.position.set(fx + 1.7, fy + 0.8, fz);
      root.add(post, rail);
      solidColliders.push({
        kind: 'box',
        x: fx + 1.65,
        z: fz,
        halfW: 1.8,
        halfD: 0.25,
        rotY: 0,
        minY: fy - 0.8,
        maxY: fy + 1.5,
      });
    }
  }

  // Market Stall (Area 1)
  const marketGroup = new THREE.Group();
  const marketY = getTerrainHeight(10, 146);
  marketGroup.position.set(10, marketY, 146);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.8), woodMat);
  counter.position.y = 0.55;
  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.0, 5), darkWoodMat);
  poleL.position.set(-1.8, 1.5, -0.6);
  const poleR = poleL.clone();
  poleR.position.x = 1.8;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 2.6), roofAmberMat);
  awning.position.set(0, 2.95, 0.15);
  awning.rotation.x = 0.18;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.9, 8), darkWoodMat);
  barrel.position.set(2.5, 0.45, 0.2);
  marketGroup.add(counter, poleL, poleR, awning, barrel);
  root.add(marketGroup);
  solidColliders.push({
    kind: 'box',
    x: 10,
    z: 146,
    halfW: 2.25,
    halfD: 1.05,
    rotY: 0,
    minY: marketY - 1,
    maxY: marketY + 3.5,
  });
  solidColliders.push({
    kind: 'circle',
    x: 12.5,
    z: 146.2,
    radius: 0.55,
    minY: marketY - 1,
    maxY: marketY + 1.8,
  });

  // NW Boat Pier in Area 1 (-15, 95 -> -15, 67) connected to dry peninsula!
  for (let i = 0; i < 14; i++) {
    const pz = 95 - i * 2.1;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 1.95), woodMat);
    plank.position.set(-15, 0.84, pz);
    plank.receiveShadow = true;
    root.add(plank);
    if (i % 2 === 0) {
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.8, 6), darkWoodMat);
      postL.position.set(-16.9, 0.0, pz);
      const postR = postL.clone();
      postR.position.x = -13.1;
      root.add(postL, postR);
    }
  }

  // Spawn Beach Jetty (30, 185 -> 30, 196)
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 1.8), woodMat);
    plank.position.set(30, 0.94, 185 + i * 2.0);
    root.add(plank);
  }

  // --- DOORLESS COASTAL LIGHTHOUSE (MERCUSUAR) WITH SPIRAL STAIRS & 3RD-FLOOR REFUGE (-4, 118) ---
  const lhGroup = new THREE.Group();
  lhGroup.position.set(LIGHTHOUSE_CENTER.x, LIGHTHOUSE_BASE_Y, LIGHTHOUSE_CENTER.y);
  const lhWallMat = track(
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.82, side: THREE.DoubleSide })
  );
  const lhStripeMat = track(
    new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.72, side: THREE.DoubleSide })
  );

  // Stone foundation plinth
  const lhBasePad = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.8, 0.6, 16), rockMat);
  lhBasePad.position.y = -0.2;
  lhGroup.add(lhBasePad);

  // Build 18 segmented tower columns around circumference, leaving:
  // 1) Doorless South archway (+Z, angle ~ 0) on Ground Floor (y = 0..4.2)
  // 2) Panoramic West window (-X, angle ~ -PI/2) facing Area 3 on Floor 3 (y = 11.4..14.6)
  // 3) Panoramic North window (-Z, angle ~ PI) facing Area 5 Grand Tree on Floor 3 (y = 11.4..14.6)
  const segCount = 18;
  const rMid = (LIGHTHOUSE_R_INNER + LIGHTHOUSE_R_OUTER) * 0.5;
  const segWidth = (2 * Math.PI * rMid) / segCount + 0.16;
  const wallThick = 0.75;

  const angleDiff = (a: number, b: number) => {
    let d = Math.abs(a - b) % (Math.PI * 2);
    if (d > Math.PI) d = Math.PI * 2 - d;
    return d;
  };

  for (let i = 0; i < segCount; i++) {
    const a = -Math.PI + (i / segCount) * Math.PI * 2;
    const wx = Math.sin(a) * rMid;
    const wz = Math.cos(a) * rMid;

    const isDoorway = angleDiff(a, 0) < 0.38; // South +Z doorless entry!
    const isWestWin = angleDiff(a, -Math.PI / 2) < 0.42; // West -X window to Area 3!
    const isNorthWin = angleDiff(a, Math.PI) < 0.42; // North -Z window to Area 5!

    // Lower tier (y: 0..5.5)
    if (!isDoorway) {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 5.5, wallThick), lhWallMat);
      m1.position.set(wx, 2.75, wz);
      m1.rotation.y = a;
      m1.castShadow = true;
      lhGroup.add(m1);
    } else {
      // Top lintel above doorless archway
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 1.5, wallThick), lhStripeMat);
      lintel.position.set(wx, 4.75, wz);
      lintel.rotation.y = a;
      lhGroup.add(lintel);
    }

    // Middle tier (y: 5.5..11.0)
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 5.5, wallThick), lhStripeMat);
    m2.position.set(wx, 8.25, wz);
    m2.rotation.y = a;
    m2.castShadow = true;
    lhGroup.add(m2);

    // 3rd Floor Refuge tier (y: 11.0..15.5) with wide open windows facing Area 3 & Area 5
    if (isWestWin || isNorthWin) {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 1.1, wallThick), lhWallMat);
      sill.position.set(wx, 11.55, wz);
      sill.rotation.y = a;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 1.1, wallThick), lhWallMat);
      topBar.position.set(wx, 14.95, wz);
      topBar.rotation.y = a;
      lhGroup.add(sill, topBar);
    } else {
      const m3 = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 4.5, wallThick), lhWallMat);
      m3.position.set(wx, 13.25, wz);
      m3.rotation.y = a;
      m3.castShadow = true;
      lhGroup.add(m3);
    }
  }

  // Central spiral core pillar & 32 spiral steps up to Floor 3 Refuge (y = 11.0 local -> 14.0 world)
  const corePillar = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 16.0, 10), darkWoodMat);
  corePillar.position.y = 8.0;
  lhGroup.add(corePillar);

  for (let i = 0; i < 32; i++) {
    const stepA = 0.65 + (i / 32) * Math.PI * 4.0;
    const stepY = ((i + 1) / 32) * (LIGHTHOUSE_FLOOR3_Y - LIGHTHOUSE_BASE_Y);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.25, 1.15), woodMat);
    step.position.set(Math.sin(stepA) * 2.85, stepY - 0.12, Math.cos(stepA) * 2.85);
    step.rotation.y = stepA + Math.PI / 2;
    step.receiveShadow = true;
    lhGroup.add(step);
  }

  // Floor 3 Refuge platform (leaving hole over stair top)
  for (let i = 0; i < 16; i++) {
    const fa = (i / 16) * Math.PI * 2;
    if (fa > 0.1 && fa < 0.85) continue;
    const wedge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 1.85), woodMat);
    wedge.position.set(Math.sin(fa) * 2.9, 10.85, Math.cos(fa) * 2.9);
    wedge.rotation.y = fa + Math.PI / 2;
    wedge.receiveShadow = true;
    lhGroup.add(wedge);
  }

  // Refuge props inside Floor 3 (cozy rug, warm lantern, viewing bench)
  const refugeLantern = new THREE.PointLight('#ffd166', 10, 18);
  refugeLantern.position.set(0, 13.2, 0);
  const refugeOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), warmGlowMat);
  refugeOrb.position.set(0, 14.2, 0);
  lhGroup.add(refugeLantern, refugeOrb);

  // Lighthouse Lantern Room & Beacon Dome at Top (y = 15.5..20)
  const topFloor = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.4, 0.5, 16), darkWoodMat);
  topFloor.position.y = 15.6;
  const beaconGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 2.8, 12),
    track(
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 1.8,
        transparent: true,
        opacity: 0.88,
      })
    )
  );
  beaconGlass.position.y = 17.2;
  const lighthouseBeaconGroup = new THREE.Group();
  lighthouseBeaconGroup.position.set(0, 17.2, 0);
  const beaconBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const beaconBeamGeo = track(new THREE.ConeGeometry(4.5, 42, 12, 1, true));
  beaconBeamGeo.translate(0, -21, 0);
  beaconBeamGeo.rotateX(Math.PI / 2);
  const beamFwd = new THREE.Mesh(beaconBeamGeo, beaconBeamMat);
  beamFwd.position.z = 1.6;
  const beamBack = new THREE.Mesh(beaconBeamGeo, beaconBeamMat);
  beamBack.rotation.y = Math.PI;
  beamBack.position.z = -1.6;
  const prismCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), warmGlowMat);
  lighthouseBeaconGroup.add(prismCore, beamFwd, beamBack);

  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.8, 12), roofTealMat);
  lhRoof.position.y = 19.8;
  lhGroup.add(topFloor, beaconGlass, lighthouseBeaconGroup, lhRoof);
  root.add(lhGroup);
  cameraOccluders.push(lhGroup);

  // Village Cozy Props: Stone Well, Drying Fish Rack & Festive Village Bunting
  const wellGroup = new THREE.Group();
  const wellY = getTerrainHeight(27, 144);
  wellGroup.position.set(27, wellY, 144);
  const wellRing = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 1.0, 10), rockMat);
  wellRing.position.y = 0.5;
  const wellPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 6), darkWoodMat);
  wellPostL.position.set(-1.1, 1.6, 0);
  const wellPostR = wellPostL.clone();
  wellPostR.position.x = 1.1;
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.1, 4), roofTealMat);
  wellRoof.position.y = 3.0;
  wellRoof.rotation.y = Math.PI / 4;
  wellGroup.add(wellRing, wellPostL, wellPostR, wellRoof);
  root.add(wellGroup);
  solidColliders.push({ kind: 'circle', x: 27, z: 144, radius: 1.7, minY: wellY - 1, maxY: wellY + 4 });

  // Festive colorful bunting pennants across the village square (fluttering in breeze!)
  const buntingFlags: { mesh: THREE.Mesh; phase: number }[] = [];
  const flagColors = ['#f59e0b', '#0d9488', '#38bdf8', '#fb7185'];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const fx = THREE.MathUtils.lerp(12, 34, t);
    const fz = THREE.MathUtils.lerp(144, 134, t);
    const fy = getTerrainHeight(fx, fz) + 4.2 - Math.sin(t * Math.PI) * 0.8;
    const pennant = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.65, 3),
      track(new THREE.MeshStandardMaterial({ color: flagColors[i % flagColors.length], roughness: 0.6 }))
    );
    pennant.rotation.x = Math.PI;
    pennant.position.set(fx, fy, fz);
    root.add(pennant);
    buntingFlags.push({ mesh: pennant, phase: i * 0.85 });
  }

  // Drying rack with swaying village fish + cozy props
  const rackGroup = new THREE.Group();
  const rackY = getTerrainHeight(4, 156);
  rackGroup.position.set(4, rackY, 156);
  const rPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 5), darkWoodMat);
  rPostL.position.set(-1.4, 1.1, 0);
  const rPostR = rPostL.clone();
  rPostR.position.x = 1.4;
  const rBar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 5), woodMat);
  rBar.rotation.z = Math.PI / 2;
  rBar.position.y = 2.05;
  rackGroup.add(rPostL, rPostR, rBar);
  const dryingFish: { group: THREE.Group; phase: number }[] = [];
  const dryFishMat = track(new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.65 }));
  for (let i = 0; i < 3; i++) {
    const dfPivot = new THREE.Group();
    dfPivot.position.set(-0.8 + i * 0.8, 2.05, 0);
    const fCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 4), woodMat);
    fCord.position.y = -0.18;
    const fBody = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.52, 5), dryFishMat);
    fBody.position.y = -0.55;
    dfPivot.add(fCord, fBody);
    rackGroup.add(dfPivot);
    dryingFish.push({ group: dfPivot, phase: i * 1.4 });
  }
  root.add(rackGroup);
  solidColliders.push(
    { kind: 'circle', x: 2.6, z: 156, radius: 0.35, minY: rackY - 1, maxY: rackY + 3 },
    { kind: 'circle', x: 5.4, z: 156, radius: 0.35, minY: rackY - 1, maxY: rackY + 3 }
  );

  // HIGH NE Prospect & Refuge Cliff Terrace on Area 1 (75, 90 -> y ~ 22!) + Guided Lantern Stone Path
  const prospectY = getTerrainHeight(75, 90);
  for (let s = 0; s < 14; s++) {
    const t = s / 13;
    const sx = THREE.MathUtils.lerp(46, 70, t);
    const sz = THREE.MathUtils.lerp(122, 95, t);
    const sy = getTerrainHeight(sx, sz);
    const stepStone = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.4, 1.8), rockMat);
    stepStone.position.set(sx, sy + 0.12, sz);
    stepStone.rotation.y = -0.7;
    root.add(stepStone);
    if (s % 4 === 0) {
      const pLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.2, 5), darkWoodMat);
      pLantern.position.set(sx + 1.6, sy + 1.1, sz + 1.1);
      const pBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), warmGlowMat);
      pBulb.position.set(sx + 1.6, sy + 2.2, sz + 1.1);
      root.add(pLantern, pBulb);
    }
  }

  const refugeGroup = new THREE.Group();
  refugeGroup.position.set(75, prospectY, 90);
  const stoneFloor = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.6, 8), rockMat);
  stoneFloor.position.y = 0.3;
  refugeGroup.add(stoneFloor);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.35, 5.5), woodMat);
  deck.position.set(-3.2, 0.48, -3.2);
  deck.rotation.y = 0.45;
  refugeGroup.add(deck);
  const scopeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.5, 6), darkWoodMat);
  scopeStand.position.set(-4.2, 1.25, -4.2);
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 1.4, 8), goldMat);
  scopeTube.position.set(-4.2, 2.0, -4.2);
  scopeTube.rotation.set(-Math.PI / 2.3, 0, 0.28);
  refugeGroup.add(scopeStand, scopeTube);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const px = Math.cos(a) * 3.4;
    const pz = Math.sin(a) * 3.4;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 6), woodMat);
    pillar.position.set(px, 1.9, pz);
    refugeGroup.add(pillar);
    solidColliders.push({
      kind: 'circle',
      x: 75 + px,
      z: 90 + pz,
      radius: 0.42,
      minY: prospectY - 0.5,
      maxY: prospectY + 4.5,
    });
  }
  solidColliders.push({
    kind: 'circle',
    x: 75 - 4.2,
    z: 90 - 4.2,
    radius: 0.45,
    minY: prospectY - 0.5,
    maxY: prospectY + 3.5,
  });
  const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.2, 8), roofTealMat);
  gazeboRoof.position.y = 4.6;
  refugeGroup.add(gazeboRoof);
  root.add(refugeGroup);
  cameraOccluders.push(refugeGroup);

  // --- Area 3: Compact Visible Cave Mouth Entrance (-146, -5) + Campfire Beacon ---
  const caveMouthGroup = new THREE.Group();
  const mouthY = getTerrainHeight(CAVE_CENTER.x, CAVE_CENTER.y);
  caveMouthGroup.position.set(CAVE_CENTER.x, mouthY, CAVE_CENTER.y);
  const darkCavernMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1b1715',
      roughness: 0.96,
      flatShading: true,
      side: THREE.DoubleSide,
    })
  );
  // Natural low rocky outcrop (~7 units tall, 8 wide) facing East (+X) toward Area 3 Pier!
  const mouthArchL = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), rockMat);
  mouthArchL.position.set(0, 2.2, -3.2);
  const mouthArchR = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), rockMat);
  mouthArchR.position.set(0, 2.2, 3.2);
  const mouthCap = new THREE.Mesh(new THREE.DodecahedronGeometry(4.4, 0), rockMat);
  mouthCap.position.set(-1.5, 4.6, 0);
  mouthCap.scale.set(1.2, 0.72, 1.35);
  const mouthBackWall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 5.5, 6.8), darkCavernMat);
  mouthBackWall.position.set(-2.4, 2.5, 0);
  const mouthPortalGlow = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 14),
    track(
      new THREE.MeshBasicMaterial({
        color: '#07080c',
        side: THREE.DoubleSide,
      })
    )
  );
  mouthPortalGlow.rotation.y = Math.PI / 2;
  mouthPortalGlow.position.set(-1.2, 2.1, 0);
  const flameVisuals: {
    mesh: THREE.Mesh;
    light?: THREE.PointLight;
    baseIntensity: number;
    baseScale: number;
    phase: number;
  }[] = [];

  // Bright Beacon Torch outside the cave entrance so player finds it easily!
  const caveSignPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.4, 6), darkWoodMat);
  caveSignPost.position.set(4.5, 1.7, 3.6);
  const caveTorchFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), warmGlowMat);
  caveTorchFlame.position.set(4.5, 3.6, 3.6);
  const caveEntranceLight = new THREE.PointLight('#fb923c', 9, 26);
  caveEntranceLight.position.set(4.5, 3.8, 3.6);
  flameVisuals.push({
    mesh: caveTorchFlame,
    light: caveEntranceLight,
    baseIntensity: 9,
    baseScale: 1.0,
    phase: 0.4,
  });
  caveMouthGroup.add(
    mouthArchL,
    mouthArchR,
    mouthCap,
    mouthBackWall,
    mouthPortalGlow,
    caveSignPost,
    caveTorchFlame,
    caveEntranceLight
  );
  root.add(caveMouthGroup);
  cameraOccluders.push(caveMouthGroup);
  solidColliders.push(
    { kind: 'circle', x: CAVE_CENTER.x, z: CAVE_CENTER.y - 3.2, radius: 2.35, minY: mouthY - 1, maxY: mouthY + 6 },
    { kind: 'circle', x: CAVE_CENTER.x, z: CAVE_CENTER.y + 3.2, radius: 2.35, minY: mouthY - 1, maxY: mouthY + 6 },
    { kind: 'circle', x: CAVE_CENTER.x - 2.4, z: CAVE_CENTER.y, radius: 2.1, minY: mouthY - 1, maxY: mouthY + 6 },
    { kind: 'circle', x: CAVE_CENTER.x + 4.5, z: CAVE_CENTER.y + 3.6, radius: 0.35, minY: mouthY - 1, maxY: mouthY + 4 }
  );

  // --- SEPARATE HUGE DARK CAVERN INTERIOR (3000, 3000 — Completely hidden from archipelago!) ---
  const caveInteriorGroup = new THREE.Group();
  caveInteriorGroup.position.set(CAVE_INTERIOR_CENTER.x, 0, CAVE_INTERIOR_CENTER.y);

  const cavernDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(CAVE_INTERIOR_RADIUS + 4, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    darkCavernMat
  );
  cavernDome.scale.set(1, 0.42, 1);
  cavernDome.position.y = -2;
  caveInteriorGroup.add(cavernDome);

  const cavernFloor = new THREE.Mesh(
    track(new THREE.CircleGeometry(CAVE_INTERIOR_RADIUS + 6, 36)),
    track(new THREE.MeshStandardMaterial({ color: '#272320', roughness: 0.94, flatShading: true }))
  );
  cavernFloor.rotation.x = -Math.PI / 2;
  cavernFloor.position.y = 0;
  caveInteriorGroup.add(cavernFloor);

  // Stalagmites, rock pillars & stalactites inside the expansive dark cavern
  const stalMat = track(new THREE.MeshStandardMaterial({ color: '#3b3532', roughness: 0.92, flatShading: true }));
  const crystalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.85,
      roughness: 0.35,
    })
  );
  for (let i = 0; i < 20; i++) {
    const a = i * 2.399;
    const r = 16 + ((i * 19) % 44);
    const sx = Math.cos(a) * r;
    const sz = Math.sin(a) * r;
    const h = 6 + (i % 5) * 3.5;
    const rad = 2.2 + (i % 3) * 0.8;
    const stalagmite = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6), stalMat);
    stalagmite.position.set(sx, h * 0.45, sz);
    caveInteriorGroup.add(stalagmite);
    solidColliders.push({
      kind: 'circle',
      x: CAVE_INTERIOR_CENTER.x + sx,
      z: CAVE_INTERIOR_CENTER.y + sz,
      radius: rad * 0.72,
      minY: -2,
      maxY: h,
    });

    const stalactite = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5 + (i % 3) * 2.0, 5), stalMat);
    stalactite.rotation.x = Math.PI;
    stalactite.position.set(sx * 0.85, 22 - (i % 4) * 1.5, sz * 0.85);
    caveInteriorGroup.add(stalactite);

    if (i % 4 === 0) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), crystalMat);
      crystal.position.set(sx + 1.8, 1.1, sz);
      const cLight = new THREE.PointLight('#38bdf8', 1.5, 11);
      cLight.position.set(sx + 1.8, 1.8, sz);
      caveInteriorGroup.add(crystal, cLight);
    }
  }

  // Exit Archway on the West side of Cavern
  const exitArch = new THREE.Group();
  exitArch.position.set(-58, 0, 0);
  const exitLight = new THREE.PointLight('#fef3c7', 8, 22);
  exitLight.position.set(2, 3.0, 0);
  const exitGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 5.2),
    track(new THREE.MeshBasicMaterial({ color: '#fef3c7', side: THREE.DoubleSide, transparent: true, opacity: 0.72 }))
  );
  exitGlow.rotation.y = Math.PI / 2;
  exitGlow.position.set(-0.5, 2.6, 0);
  exitArch.add(exitLight, exitGlow);
  caveInteriorGroup.add(exitArch);

  caveInteriorGroup.visible = false;
  root.add(caveInteriorGroup);
  cameraOccluders.push(caveInteriorGroup);

  // Area 3 East Pier (-72, 10)
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, 3.6), woodMat);
    plank.position.set(-72 + i * 2.0, 0.85, 10);
    root.add(plank);
  }

  // Area 3 Bandit Camp (-205, 60)
  const banditCamp = new THREE.Group();
  const campY = getTerrainHeight(-205, 60);
  banditCamp.position.set(-205, campY, 60);
  const tentMat = track(new THREE.MeshStandardMaterial({ color: '#8f2d2d', roughness: 0.85 }));
  const tent1 = new THREE.Mesh(new THREE.ConeGeometry(4.5, 3.8, 5), tentMat);
  tent1.position.set(-6, 1.9, -4);
  const tent2 = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.0, 5), tentMat);
  tent2.position.set(-8, 1.5, 5);
  banditCamp.add(tent1, tent2);
  const campfireLight = new THREE.PointLight('#ff8c42', 6, 32);
  campfireLight.position.set(2, 1.6, 2);
  banditCamp.add(campfireLight);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.3, 6), warmGlowMat);
  flame.position.set(2, 0.65, 2);
  banditCamp.add(flame);
  flameVisuals.push({
    mesh: flame,
    light: campfireLight,
    baseIntensity: 6,
    baseScale: 1.0,
    phase: 2.1,
  });
  solidColliders.push(
    { kind: 'circle', x: -205 - 6, z: 60 - 4, radius: 4.1, minY: campY - 1, maxY: campY + 4 },
    { kind: 'circle', x: -205 - 8, z: 60 + 5, radius: 3.1, minY: campY - 1, maxY: campY + 4 },
    { kind: 'circle', x: -205 + 2, z: 60 + 2, radius: 0.8, minY: campY - 1, maxY: campY + 2 }
  );
  for (let i = 0; i < 12; i++) {
    const angle = 1.6 + i * 0.34;
    const sx = Math.cos(angle) * 12;
    const sz = Math.sin(angle) * 12;
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 3.4, 5), darkWoodMat);
    stake.position.set(sx, 1.6, sz);
    banditCamp.add(stake);
    solidColliders.push({
      kind: 'circle',
      x: -205 + sx,
      z: 60 + sz,
      radius: 0.42,
      minY: campY - 1,
      maxY: campY + 4,
    });
  }
  root.add(banditCamp);

  // --- Area 4: Red-Cracked Underwater Trench & Sunken Ruins ---
  const underwaterCrackLights: THREE.PointLight[] = [];
  const grandTreeCrackMats: THREE.MeshStandardMaterial[] = [];
  const grandTreeBasicVeins: THREE.MeshBasicMaterial[] = [];

  const crackMat = track(
    new THREE.MeshStandardMaterial({
      color: '#4a0d14',
      emissive: '#ff2a3c',
      emissiveIntensity: 3.0,
      roughness: 0.35,
    })
  );
  grandTreeCrackMats.push(crackMat);

  const veinPaths = [
    [
      new THREE.Vector3(126, -12.2, -24),
      new THREE.Vector3(110, -13.1, -38),
      new THREE.Vector3(88, -10.5, -62),
      new THREE.Vector3(58, -6.5, -98),
    ],
    [
      new THREE.Vector3(94, -12.0, -16),
      new THREE.Vector3(116, -12.8, -48),
      new THREE.Vector3(92, -9.8, -82),
    ],
  ];
  for (const pts of veinPaths) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = track(new THREE.TubeGeometry(curve, 32, 1.1, 6, false));
    const tube = new THREE.Mesh(tubeGeo, crackMat);
    root.add(tube);
  }
  const uLight1 = new THREE.PointLight('#ff334b', 16, 65);
  uLight1.position.set(112, -9.0, -38);
  const uLight2 = new THREE.PointLight('#ff334b', 12, 55);
  uLight2.position.set(94, -8.5, -58);
  root.add(uLight1, uLight2);
  underwaterCrackLights.push(uLight1, uLight2);

  // Sunken Ancient Ruins Pedestal in Area 4 (120, -45)
  const ruinsY = getTerrainHeight(120, -45);
  const ruinsGroup = new THREE.Group();
  ruinsGroup.position.set(120, ruinsY, -45);
  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.8, 8), rockMat);
  altarBase.position.y = 0.4;
  ruinsGroup.add(altarBase);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    const cx = Math.cos(a) * 6.2;
    const cz = Math.sin(a) * 6.2;
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 5.5 + (i % 2) * 1.8, 6),
      rockMat
    );
    col.position.set(cx, 2.7, cz);
    ruinsGroup.add(col);
    solidColliders.push({
      kind: 'circle',
      x: 120 + cx,
      z: -45 + cz,
      radius: 0.72,
      minY: ruinsY - 1,
      maxY: ruinsY + 8,
    });
  }
  solidColliders.push({
    kind: 'circle',
    x: 120,
    z: -45,
    radius: 2.2,
    minY: ruinsY - 1,
    maxY: ruinsY + 2,
  });
  root.add(ruinsGroup);

  // Bubble Air Vents (Area 4)
  const bubbleVents: BubbleVent[] = [
    { position: new THREE.Vector3(100, getTerrainHeight(100, -25), -25), radius: 5.0 },
    { position: new THREE.Vector3(122, getTerrainHeight(122, -38), -38), radius: 5.0 },
    { position: new THREE.Vector3(105, getTerrainHeight(105, -56), -56), radius: 5.0 },
  ];
  const bubbleGeo = track(new THREE.SphereGeometry(0.24, 6, 6));
  const bubbleMat = track(
    new THREE.MeshStandardMaterial({
      color: '#a5f3fc',
      emissive: '#38bdf8',
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.78,
    })
  );
  const bubbleParticles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, 60);
  bubbleParticles.frustumCulled = false;
  root.add(bubbleParticles);

  // --- Area 5: SACRED CRIMSON-STONE SANCTUARY & MONUMENTAL BRANCHING GRAND TREE (Weenie!) ---
  const summitY = getTerrainHeight(AREA5_CENTER.x, AREA5_CENTER.y); // ~34!
  const grandTree = new THREE.Group();
  grandTree.position.set(AREA5_CENTER.x, summitY - 0.8, AREA5_CENTER.y);

  const trunkCrackMat = track(
    new THREE.MeshStandardMaterial({
      color: '#3a231c',
      emissive: '#ff3342',
      emissiveMap: barkCrackTex,
      emissiveIntensity: 4.6,
      roughness: 0.76,
    })
  );
  grandTreeCrackMats.push(trunkCrackMat);

  // Luminous golden-red vein ribbons climbing trunk, cliff slopes, AND sprawling branches!
  const brightVeinMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ff6a4d',
      fog: false,
    })
  );
  grandTreeBasicVeins.push(brightVeinMat);

  // Monumental Gnarled Trunk + Root Buttress Colliders
  const mainTrunk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.6, 9.2, 50, 12)),
    trunkCrackMat
  );
  mainTrunk.position.y = 24;
  mainTrunk.castShadow = true;
  grandTree.add(mainTrunk);
  solidColliders.push({
    kind: 'circle',
    x: AREA5_CENTER.x,
    z: AREA5_CENTER.y,
    radius: 9.0,
    minY: summitY - 4,
    maxY: summitY + 50,
  });

  // Spiraling glowing veins up the trunk
  for (let i = 0; i < 7; i++) {
    const pts: THREE.Vector3[] = [];
    const baseAngle = (i / 7) * Math.PI * 2;
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const r = THREE.MathUtils.lerp(9.4, 4.7, t);
      const ang = baseAngle + t * 1.6;
      pts.push(new THREE.Vector3(Math.cos(ang) * r, t * 44, Math.sin(ang) * r));
    }
    const veinCurve = new THREE.CatmullRomCurve3(pts);
    const veinMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(veinCurve, 22, 0.45, 5, false)),
      brightVeinMat
    );
    grandTree.add(veinMesh);
  }

  // Giant Flaring Root Buttresses hugging the sacred plateau & cliffside
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rootLeg = new THREE.Mesh(
      track(new THREE.ConeGeometry(3.8, 24, 6)),
      trunkCrackMat
    );
    rootLeg.position.set(Math.cos(a) * 8.6, 6.8, Math.sin(a) * 8.6);
    rootLeg.rotation.z = -Math.cos(a) * 0.52;
    rootLeg.rotation.x = Math.sin(a) * 0.52;
    grandTree.add(rootLeg);
    solidColliders.push({
      kind: 'circle',
      x: AREA5_CENTER.x + Math.cos(a) * 8.6,
      z: AREA5_CENTER.y + Math.sin(a) * 8.6,
      radius: 2.3,
      minY: summitY - 4,
      maxY: summitY + 12,
    });
  }

  // 12 Sweeping Primary Branches + 12 Secondary Forked Branches + Luminous Branch Veins!
  const branchTips: [number, number, number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (i % 2) * 0.14;
    const spreadR = 20 + (i % 3) * 5.5;
    const startY = 30 + (i % 4) * 3.8;
    const midY = 44 + (i % 3) * 3.5;
    const endY = 50 + (i % 3) * 4.5;

    const p0 = new THREE.Vector3(Math.cos(ang) * 3.2, startY, Math.sin(ang) * 3.2);
    const p1 = new THREE.Vector3(Math.cos(ang + 0.12) * (spreadR * 0.52), midY, Math.sin(ang + 0.12) * (spreadR * 0.52));
    const p2 = new THREE.Vector3(Math.cos(ang) * spreadR, endY, Math.sin(ang) * spreadR);

    const bCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const bGeo = track(new THREE.TubeGeometry(bCurve, 12, 1.55 - (i % 2) * 0.25, 7, false));
    const bMesh = new THREE.Mesh(bGeo, trunkCrackMat);
    bMesh.castShadow = true;
    grandTree.add(bMesh);

    // Luminous vein along branch underside/side
    const vCurve = new THREE.CatmullRomCurve3([
      p0.clone().add(new THREE.Vector3(0, 0.7, 0)),
      p1.clone().add(new THREE.Vector3(0, 0.85, 0)),
      p2.clone().add(new THREE.Vector3(0, 0.5, 0)),
    ]);
    const vMesh = new THREE.Mesh(track(new THREE.TubeGeometry(vCurve, 10, 0.26, 4, false)), brightVeinMat);
    grandTree.add(vMesh);

    branchTips.push([p2.x, p2.y + 3.0, p2.z, 1.35 + (i % 2) * 0.2]);

    // Secondary forked sub-branch reaching higher & wider
    const subAng = ang + (i % 2 === 0 ? 0.36 : -0.36);
    const subEnd = new THREE.Vector3(
      Math.cos(subAng) * (spreadR + 7.5),
      endY + 5.5,
      Math.sin(subAng) * (spreadR + 7.5)
    );
    const subCurve = new THREE.CatmullRomCurve3([p1, subEnd]);
    const subMesh = new THREE.Mesh(track(new THREE.TubeGeometry(subCurve, 8, 0.85, 6, false)), trunkCrackMat);
    grandTree.add(subMesh);
    branchTips.push([subEnd.x, subEnd.y + 2.5, subEnd.z, 1.15]);
  }

  // Lush NATURAL GREEN Foliage Canopy from the start (stays green & flourishes even brighter at ending!)
  const grandTreeFoliageMats: THREE.MeshStandardMaterial[] = [];
  const canopyMat1 = track(
    new THREE.MeshStandardMaterial({
      color: '#5ca34b',
      emissive: '#1d4a1f',
      emissiveIntensity: 0.22,
      roughness: 0.82,
      flatShading: true,
    })
  );
  const canopyMat2 = track(
    new THREE.MeshStandardMaterial({
      color: '#76b958',
      emissive: '#285926',
      emissiveIntensity: 0.18,
      roughness: 0.82,
      flatShading: true,
    })
  );
  grandTreeFoliageMats.push(canopyMat1, canopyMat2);

  const canopyGeo = track(new THREE.IcosahedronGeometry(7.8, 1));
  const crownOffsets: [number, number, number, number][] = [
    [0, 58, 0, 2.0],
    [0, 65, 2, 1.65],
    [-10, 61, -6, 1.55],
    [11, 61, 7, 1.5],
    [-9, 59, 9, 1.45],
    [10, 60, -8, 1.45],
    ...branchTips,
  ];
  crownOffsets.forEach(([ox, oy, oz, sc], idx) => {
    const puff = new THREE.Mesh(canopyGeo, idx % 2 === 0 ? canopyMat1 : canopyMat2);
    puff.position.set(ox, oy, oz);
    puff.scale.set(sc * 1.12, sc * 0.78, sc * 1.12);
    puff.castShadow = true;
    grandTree.add(puff);
  });

  // Hanging Sacred Vines & Glowing Moss Strands swaying gently beneath wide canopy!
  const vineMat = track(
    new THREE.MeshStandardMaterial({
      color: '#84cc16',
      emissive: '#3f6212',
      emissiveIntensity: 0.35,
      roughness: 0.85,
    })
  );
  applySwayShader(vineMat, 0.08, 1.4, 3.0, true);
  branchTips.slice(0, 14).forEach(([bx, by, bz], idx) => {
    const vLen = 5.5 + (idx % 4) * 2.4;
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, vLen, 5), vineMat);
    vine.position.set(bx * 0.94, by - vLen * 0.5 - 2.2, bz * 0.94);
    grandTree.add(vine);
  });

  // Glowing Weenie Aura Column (visible from Spawn Beach across the sea!)
  const grandTreeBeaconMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.2, 12.0, 92, 12, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: '#ff3b4e',
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      })
    )
  );
  grandTreeBeaconMesh.position.y = 46;
  grandTree.add(grandTreeBeaconMesh);

  const treeGlowLight = new THREE.PointLight('#ff3b4e', 34, 150);
  treeGlowLight.position.set(0, 38, 0);
  grandTree.add(treeGlowLight);
  underwaterCrackLights.push(treeGlowLight);
  root.add(grandTree);

  // --- AREA 5 SACRED SANCTUARY: TILES, ARCHES, WATERFALL & UNIQUE BLOSSOM TREES ---
  const sacredStoneMat = track(
    new THREE.MeshStandardMaterial({ color: '#ece6dc', roughness: 0.72, flatShading: true })
  );
  const sacredTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: '#9f1239',
      emissive: '#881337',
      emissiveIntensity: 0.35,
      roughness: 0.65,
    })
  );
  const sacredGoldInlayMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#d97706',
      emissiveIntensity: 0.7,
      metalness: 0.7,
      roughness: 0.3,
    })
  );

  // Ornate Sacred Mosaic Tile Plaza around Wish Altar & Cliff Trails
  const sacredTileGroup = new THREE.Group();
  const altarPlaza = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.5, 0.45, 16), sacredStoneMat);
  altarPlaza.position.set(10, summitY - 0.1, -154);
  altarPlaza.receiveShadow = true;
  const altarRing = new THREE.Mesh(new THREE.RingGeometry(8.2, 9.0, 24), sacredGoldInlayMat);
  altarRing.rotation.x = -Math.PI / 2;
  altarRing.position.set(10, summitY + 0.16, -154);
  sacredTileGroup.add(altarPlaza, altarRing);

  // Radial carved sacred tiles around the summit sanctuary & southern gate
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const tx = 10 + Math.cos(a) * 6.4;
    const tz = -154 + Math.sin(a) * 6.4;
    const tile = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 1.9), i % 2 === 0 ? sacredStoneMat : sacredTrimMat);
    tile.position.set(tx, summitY + 0.12, tz);
    tile.rotation.y = -a;
    sacredTileGroup.add(tile);
  }
  // Stepped Sacred Stone Path from Southern Dock up to Guardian Gate (z = -102 -> -124)
  for (let i = 0; i < 11; i++) {
    const tz = -102 - i * 2.1;
    const ty = getTerrainHeight(10, tz);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 1.75), i % 2 === 0 ? sacredStoneMat : sacredTrimMat);
    tile.position.set(10, ty + 0.1, tz);
    tile.receiveShadow = true;
    sacredTileGroup.add(tile);
  }
  // Carved Stone Stepping Tiles along Western Secret Cliff Trail
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const tx = THREE.MathUtils.lerp(-46, -10, t);
    const tz = THREE.MathUtils.lerp(-150, -158, t);
    const ty = getTerrainHeight(tx, tz);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 2.4), i % 2 === 0 ? sacredStoneMat : sacredTrimMat);
    tile.position.set(tx, ty + 0.12, tz);
    tile.rotation.y = 0.25;
    sacredTileGroup.add(tile);
  }
  root.add(sacredTileGroup);

  // 2 Sacred Sanctuary Torii-Inspired Stone Arches
  const buildSanctuaryArch = (ax: number, az: number, rotY: number) => {
    const ag = new THREE.Group();
    const ay = getTerrainHeight(ax, az);
    ag.position.set(ax, ay, az);
    ag.rotation.y = rotY;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 6.2, 8), sacredTrimMat);
    pL.position.set(-2.9, 3.1, 0);
    const pR = pL.clone();
    pR.position.x = 2.9;
    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.65, 0.9), sacredTrimMat);
    beamTop.position.set(0, 6.1, 0);
    const beamSub = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 0.6), sacredStoneMat);
    beamSub.position.set(0, 5.1, 0);
    const lOrb1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), warmGlowMat);
    lOrb1.position.set(-2.9, 4.4, 0.65);
    const lOrb2 = lOrb1.clone();
    lOrb2.position.x = 2.9;
    ag.add(pL, pR, beamTop, beamSub, lOrb1, lOrb2);
    root.add(ag);
    cameraOccluders.push(ag);
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    solidColliders.push(
      {
        kind: 'circle',
        x: ax - 2.9 * cosR,
        z: az + 2.9 * sinR,
        radius: 0.72,
        minY: ay - 1,
        maxY: ay + 7,
      },
      {
        kind: 'circle',
        x: ax + 2.9 * cosR,
        z: az - 2.9 * sinR,
        radius: 0.72,
        minY: ay - 1,
        maxY: ay + 7,
      }
    );
  };
  buildSanctuaryArch(10, -110, 0);
  buildSanctuaryArch(-42, -152, Math.PI / 2.2);

  // Sacred Flowing Golden-Amber Waterfall cascading down the East Cliff of Area 5
  const waterfallGroup = new THREE.Group();
  const wfMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.45,
      transparent: true,
      opacity: 0.86,
      roughness: 0.15,
    })
  );
  wfMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      `varying float vWfY;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n vWfY = position.y;`
      );
    shader.fragmentShader =
      `uniform float uTime;\nvarying float vWfY;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float streamBand = 0.5 + 0.5 * sin(vWfY * 1.4 + uTime * 7.5);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.86), streamBand * 0.42);`
      );
  };
  const wfRibbon = new THREE.Mesh(new THREE.BoxGeometry(4.2, 26, 1.4), wfMat);
  wfRibbon.position.set(44, 13.0, -162);
  wfRibbon.rotation.z = -0.34;
  const waterfallSplash = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 5.6, 18),
    track(new THREE.MeshBasicMaterial({ color: '#fef3c7', side: THREE.DoubleSide, transparent: true, opacity: 0.65 }))
  );
  waterfallSplash.rotation.x = -Math.PI / 2;
  waterfallSplash.position.set(50, WATER_Y + 0.28, -162);
  waterfallGroup.add(wfRibbon, waterfallSplash);
  root.add(waterfallGroup);

  // 18 Unique Sacred Blossom Trees in Area 5 swaying gently in the sacred wind!
  const sacredTrunkMat = track(new THREE.MeshStandardMaterial({ color: '#c4a484', roughness: 0.78 }));
  const sacredLeafMat = track(
    new THREE.MeshStandardMaterial({ color: '#78b84e', roughness: 0.78, flatShading: true })
  );
  applySwayShader(sacredLeafMat, 0.055, 1.4, -1.6);
  const blossomPinkMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f9a8d4',
      emissive: '#db2777',
      emissiveIntensity: 0.25,
      roughness: 0.7,
      flatShading: true,
    })
  );
  applySwayShader(blossomPinkMat, 0.06, 1.5, -1.5);
  const blossomGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.4,
      roughness: 0.6,
      flatShading: true,
    })
  );
  applySwayShader(blossomGoldMat, 0.06, 1.6, -1.5);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996 + 0.4;
    const r = 20 + ((i * 17) % 36);
    const tx = AREA5_CENTER.x + Math.cos(a) * r;
    const tz = AREA5_CENTER.y + Math.sin(a) * r;
    const ty = getTerrainHeight(tx, tz);
    if (ty < 2.0) continue;
    const stg = new THREE.Group();
    stg.position.set(tx, ty - 0.2, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 4.2, 6), sacredTrunkMat);
    trunk.position.y = 2.1;
    const crownA = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5, 1), sacredLeafMat);
    crownA.position.set(0, 4.9, 0);
    crownA.scale.set(1.2, 0.85, 1.2);
    const crownB = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 0), blossomPinkMat);
    crownB.position.set(1.25, 5.2, 0.8);
    const crownC = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), i % 3 === 0 ? blossomGoldMat : blossomPinkMat);
    crownC.position.set(-1.3, 4.7, -0.7);
    stg.add(trunk, crownA, crownB, crownC);
    const sc = 0.85 + (i % 4) * 0.16;
    stg.scale.setScalar(sc);
    root.add(stg);
    solidColliders.push({
      kind: 'circle',
      x: tx,
      z: tz,
      radius: 0.62 * sc,
      minY: ty - 1,
      maxY: ty + 6,
    });
  }

  // Floating Sacred Blossom & Golden Petals orbiting Area 5
  const petalGeo = track(new THREE.BufferGeometry());
  const petalPos = new Float32Array(180 * 3);
  for (let i = 0; i < 180; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 8 + Math.random() * 58;
    petalPos[i * 3] = AREA5_CENTER.x + Math.cos(a) * r;
    petalPos[i * 3 + 1] = 10 + Math.random() * 68;
    petalPos[i * 3 + 2] = AREA5_CENTER.y + Math.sin(a) * r;
  }
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalMat = track(
    new THREE.PointsMaterial({ color: '#fbcfe8', size: 0.72, transparent: true, opacity: 0.85 })
  );
  const sacredPetals = new THREE.Points(petalGeo, petalMat);
  root.add(sacredPetals);

  // Puzzle Spirit Bridge Steps on Area 5 West Flank (leading up to y = 34 plateau!)
  const puzzleBridgeSteps = new THREE.Group();
  const bridgeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#d97706',
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.25,
    })
  );
  for (let i = 0; i < 8; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.5, 3.2), bridgeMat);
    step.position.set(-22 + i * 2.4, 18.5 + i * 2.0, -158 + i * 0.6);
    puzzleBridgeSteps.add(step);
  }
  root.add(puzzleBridgeSteps);

  // --- DENSE COZY ENVIRONMENT: Trees, Rocks, Wildflowers, Reeds, Underwater Kelp ---
  // 1. Pine & Fantasy Trees for Areas 1, 3 & 4 (Area 5 has its own Sacred Blossom Trees!)
  const pineTrunkGeo = track(new THREE.CylinderGeometry(0.24, 0.42, 2.8, 6));
  pineTrunkGeo.translate(0, 1.4, 0);
  const pineLeafGeo = track(new THREE.ConeGeometry(2.1, 5.6, 6));
  pineLeafGeo.translate(0, 4.8, 0);
  const pineLeafMat = track(
    new THREE.MeshStandardMaterial({ color: '#3b6e3e', roughness: 0.82, flatShading: true })
  );
  applySwayShader(pineLeafMat, 0.042, 1.35, 2.2);

  const treeCoords: [number, number, number][] = [];
  // Area 3 dense forest
  for (let i = 0; i < 140; i++) {
    const a = i * 2.39996;
    const r = 12 + ((i * 29) % 68);
    const tx = -160 + Math.cos(a) * r;
    const tz = 5 + Math.sin(a) * r;
    const ty = getTerrainHeight(tx, tz);
    if (
      ty > 2.2 &&
      Math.hypot(tx - CAVE_CENTER.x, tz - CAVE_CENTER.y) > 12 &&
      Math.hypot(tx + 205, tz - 60) > 18
    ) {
      treeCoords.push([tx, ty, tz]);
    }
  }
  // Area 1 & Area 4 surrounding groves
  for (let i = 0; i < 65; i++) {
    const a = i * 2.39996;
    const r = 24 + ((i * 19) % 50);
    const base = i < 45 ? { x: 30, z: 145 } : { x: 145, z: -80 };
    const tx = base.x + Math.cos(a) * r;
    const tz = base.z + Math.sin(a) * r;
    const ty = getTerrainHeight(tx, tz);
    if (
      ty > 1.8 &&
      Math.hypot(tx - 30, tz - 145) > 22 // keep village plaza open
    ) {
      treeCoords.push([tx, ty, tz]);
    }
  }

  const pineTrunks = new THREE.InstancedMesh(pineTrunkGeo, darkWoodMat, treeCoords.length);
  const pineLeaves = new THREE.InstancedMesh(pineLeafGeo, pineLeafMat, treeCoords.length);
  pineLeaves.castShadow = true;
  const dummy = new THREE.Object3D();
  const leafTint = new THREE.Color();
  treeCoords.forEach(([tx, ty, tz], idx) => {
    dummy.position.set(tx, ty - 0.2, tz);
    dummy.rotation.y = idx * 1.1;
    const sc = 0.85 + (idx % 5) * 0.18;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    pineTrunks.setMatrixAt(idx, dummy.matrix);
    pineLeaves.setMatrixAt(idx, dummy.matrix);
    leafTint.setHSL(0.3 + (idx % 4) * 0.02, 0.38, 0.3 + (idx % 3) * 0.05);
    pineLeaves.setColorAt(idx, leafTint);
    solidColliders.push({
      kind: 'circle',
      x: tx,
      z: tz,
      radius: 0.46 * sc,
      minY: ty - 1,
      maxY: ty + 6 * sc,
    });
  });
  pineTrunks.instanceMatrix.needsUpdate = true;
  pineLeaves.instanceMatrix.needsUpdate = true;
  if (pineLeaves.instanceColor) pineLeaves.instanceColor.needsUpdate = true;
  pineTrunks.computeBoundingSphere();
  pineLeaves.computeBoundingSphere();
  root.add(pineTrunks, pineLeaves);

  // 2. Stylized Coastal & Cliff Boulders (130 instances with solid stone collision!)
  const boulderGeo = track(new THREE.DodecahedronGeometry(1.4, 0));
  const boulderMat = track(
    new THREE.MeshStandardMaterial({ color: '#77716b', roughness: 0.9, flatShading: true })
  );
  const boulderCoords: [number, number, number][] = [];
  const islandAnchors = [
    { x: 30, z: 145, rMin: 35, rMax: 78 },
    { x: -160, z: 5, rMin: 38, rMax: 84 },
    { x: 145, z: -80, rMin: 18, rMax: 38 },
    { x: 10, z: -170, rMin: 26, rMax: 65 },
  ];
  for (let i = 0; i < 130; i++) {
    const isl = islandAnchors[i % islandAnchors.length];
    const a = i * 1.91;
    const r = isl.rMin + ((i * 13) % (isl.rMax - isl.rMin));
    const rx = isl.x + Math.cos(a) * r;
    const rz = isl.z + Math.sin(a) * r;
    const ry = getTerrainHeight(rx, rz);
    if (
      ry > -1.0 &&
      Math.hypot(rx - 30, rz - 198) > 6 &&
      Math.hypot(rx - 75, rz - 90) > 8 &&
      Math.hypot(rx + 35, rz - 180) > 5
    ) {
      boulderCoords.push([rx, ry, rz]);
    }
  }
  const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCoords.length);
  boulderCoords.forEach(([rx, ry, rz], idx) => {
    const sx = 1 + (idx % 3) * 0.4;
    const sy = 0.7 + (idx % 2) * 0.4;
    const sz = 1 + (idx % 4) * 0.3;
    dummy.position.set(rx, ry + 0.1, rz);
    dummy.rotation.set(idx * 0.3, idx * 0.7, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    boulders.setMatrixAt(idx, dummy.matrix);
    solidColliders.push({
      kind: 'circle',
      x: rx,
      z: rz,
      radius: 1.15 * Math.max(sx, sz),
      minY: ry - 1.2,
      maxY: ry + 2.2 * sy,
    });
  });
  boulders.instanceMatrix.needsUpdate = true;
  boulders.computeBoundingSphere();
  root.add(boulders);
  cameraOccluders.push(boulders);

  // 3. Lush Grass Clumps & Wildflowers (850 instances — extra dense in Area 1!)
  const tuftGeo = track(new THREE.ConeGeometry(0.42, 1.05, 4));
  tuftGeo.translate(0, 0.5, 0);
  const tuftMat = track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }));
  applySwayShader(tuftMat, 0.16, 2.45, 0.06);
  const tuftCoords: [number, number, number][] = [];
  // 480 lush grass clumps across Area 1 meadow, paths & hills
  for (let i = 0; i < 480; i++) {
    const a = i * 2.39996;
    const r = 4 + Math.sqrt((i + 1) / 480) * 68;
    const gx = 30 + Math.cos(a) * r;
    const gz = 145 + Math.sin(a) * r * 0.9;
    const gy = getTerrainHeight(gx, gz);
    if (gy > 1.55 && gy < 16) tuftCoords.push([gx, gy, gz]);
  }
  // 370 across Areas 3, 4 & 5
  for (let i = 0; i < 370; i++) {
    const isl = islandAnchors[1 + (i % 3)];
    const a = i * 2.399;
    const r = 10 + ((i * 11) % (isl.rMax - 12));
    const gx = isl.x + Math.cos(a) * r;
    const gz = isl.z + Math.sin(a) * r;
    const gy = getTerrainHeight(gx, gz);
    if (gy > 1.6 && gy < 18) tuftCoords.push([gx, gy, gz]);
  }
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCoords.length);
  const flowerTint = new THREE.Color();
  tuftCoords.forEach(([gx, gy, gz], idx) => {
    dummy.position.set(gx, gy - 0.05, gz);
    dummy.rotation.y = idx * 0.8;
    dummy.scale.set(0.8 + (idx % 3) * 0.25, 0.65 + (idx % 4) * 0.28, 0.8 + (idx % 3) * 0.25);
    dummy.updateMatrix();
    tufts.setMatrixAt(idx, dummy.matrix);
    if (idx % 7 === 0) flowerTint.set('#fde047'); // sunlit buttercup
    else if (idx % 11 === 0) flowerTint.set('#fda4af'); // soft rose blossom
    else if (idx % 13 === 0) flowerTint.set('#93c5fd'); // forget-me-not blue
    else if (idx % 2 === 0) flowerTint.set('#74b855');
    else flowerTint.set('#5fa146');
    tufts.setColorAt(idx, flowerTint);
  });
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  tufts.computeBoundingSphere();
  root.add(tufts);

  // 4. Cozy Layered Shrubs & Flowering Bushes (165 instances — concentrated in Area 1 & groves)
  const bushGeo = track(new THREE.IcosahedronGeometry(1.15, 1));
  const bushMat = track(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, flatShading: true })
  );
  applySwayShader(bushMat, 0.055, 1.85, -0.35);
  const bushCoords: [number, number, number][] = [];
  for (let i = 0; i < 120; i++) {
    const a = i * 2.13;
    const r = 10 + ((i * 17) % 62);
    const bx = 30 + Math.cos(a) * r;
    const bz = 145 + Math.sin(a) * r * 0.88;
    const by = getTerrainHeight(bx, bz);
    if (by > 1.7 && by < 14 && Math.hypot(bx - 30, bz - 144) > 8) {
      bushCoords.push([bx, by, bz]);
    }
  }
  for (let i = 0; i < 45; i++) {
    const a = i * 2.4;
    const r = 16 + ((i * 19) % 58);
    const bx = -160 + Math.cos(a) * r;
    const bz = 5 + Math.sin(a) * r;
    const by = getTerrainHeight(bx, bz);
    if (by > 2.0) bushCoords.push([bx, by, bz]);
  }
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCoords.length);
  bushes.castShadow = true;
  const bushTint = new THREE.Color();
  bushCoords.forEach(([bx, by, bz], idx) => {
    dummy.position.set(bx, by + 0.45, bz);
    dummy.rotation.set((idx % 3) * 0.2, idx * 0.9, 0);
    const s = 0.75 + (idx % 4) * 0.28;
    dummy.scale.set(s * 1.15, s * 0.78, s * 1.1);
    dummy.updateMatrix();
    bushes.setMatrixAt(idx, dummy.matrix);
    if (idx % 6 === 0) bushTint.set('#6ca956');
    else if (idx % 4 === 0) bushTint.set('#4c8c42');
    else bushTint.set('#5c9d4a');
    bushes.setColorAt(idx, bushTint);
  });
  bushes.instanceMatrix.needsUpdate = true;
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  bushes.computeBoundingSphere();
  root.add(bushes);

  // 5. Underwater Kelp Stalks in Area 4 Trench (45 instances)
  const kelpGeo = track(new THREE.CylinderGeometry(0.12, 0.22, 4.5, 5));
  kelpGeo.translate(0, 2.25, 0);
  const kelpMat = track(
    new THREE.MeshStandardMaterial({ color: '#1b6b5a', emissive: '#0f3d33', roughness: 0.7 })
  );
  applySwayShader(kelpMat, 0.14, 1.45, 0.18);
  const kelpMesh = new THREE.InstancedMesh(kelpGeo, kelpMat, 45);
  for (let i = 0; i < 45; i++) {
    const a = i * 2.4;
    const r = 6 + (i % 34);
    const kx = TRENCH_CENTER.x + Math.cos(a) * r;
    const kz = TRENCH_CENTER.y + Math.sin(a) * r;
    const ky = getTerrainHeight(kx, kz);
    dummy.position.set(kx, ky, kz);
    dummy.rotation.set(Math.sin(i) * 0.1, i, Math.cos(i) * 0.1);
    dummy.scale.setScalar(0.8 + (i % 4) * 0.3);
    dummy.updateMatrix();
    kelpMesh.setMatrixAt(i, dummy.matrix);
  }
  kelpMesh.instanceMatrix.needsUpdate = true;
  kelpMesh.computeBoundingSphere();
  root.add(kelpMesh);

  // --- VFX: Thin Flowing Wind Wisps ---
  const windWisps: WindWisp[] = [];
  const wispCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4, 0, 0),
    new THREE.Vector3(-1.5, 0.3, 0.4),
    new THREE.Vector3(1.5, -0.2, -0.3),
    new THREE.Vector3(4, 0.1, 0),
  ]);
  const wispGeo = track(new THREE.TubeGeometry(wispCurve, 14, 0.045, 4, false));
  const wispMat = track(
    new THREE.MeshBasicMaterial({
      color: '#fff4dc',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  for (let i = 0; i < 28; i++) {
    const wMesh = new THREE.Mesh(wispGeo, wispMat);
    const wx = (Math.random() - 0.5) * 380;
    const wy = 4 + Math.random() * 24;
    const wz = (Math.random() - 0.5) * 380;
    wMesh.position.set(wx, wy, wz);
    wMesh.scale.set(1.2 + Math.random() * 1.4, 1, 1);
    root.add(wMesh);
    windWisps.push({
      mesh: wMesh,
      baseY: wy,
      speed: 7 + Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // --- Floating Golden Stardust Motes ---
  const starGeo = track(new THREE.BufferGeometry());
  const starPos = new Float32Array(320 * 3);
  for (let i = 0; i < 320; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 440;
    starPos[i * 3 + 1] = 2 + Math.random() * 55;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 440;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({ color: '#fde68a', size: 0.65, transparent: true, opacity: 0.78 })
  );
  const stardustParticles = new THREE.Points(starGeo, starMat);
  root.add(stardustParticles);

  // --- LIVING WORLD WILDLIFE: Seagulls, Butterflies, Fish Schools & Chimney Smoke ---
  const birds: AnimatedBird[] = [];
  const birdBodyMat = track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }));
  const birdWingGeo = track(new THREE.BoxGeometry(0.8, 0.06, 0.32));
  birdWingGeo.translate(0.4, 0, 0);
  for (let i = 0; i < 14; i++) {
    const bg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 5), birdBodyMat);
    body.rotation.x = Math.PI / 2;
    const wingL = new THREE.Mesh(birdWingGeo, birdBodyMat);
    wingL.scale.x = -1;
    const wingR = new THREE.Mesh(birdWingGeo, birdBodyMat);
    bg.add(body, wingL, wingR);
    root.add(bg);
    birds.push({
      group: bg,
      wingL,
      wingR,
      cx: i < 7 ? 20 + (i % 3) * 15 : -30 + (i % 4) * 20,
      cz: i < 7 ? 130 - (i % 3) * 20 : -20 + (i % 3) * 25,
      radius: 22 + (i % 5) * 9,
      baseY: 20 + (i % 4) * 5.5,
      speed: 0.32 + (i % 3) * 0.08,
      phase: i * 1.3,
    });
  }

  const butterflies: AnimatedButterfly[] = [];
  const bflyPalette = ['#fde047', '#f9a8d4', '#93c5fd', '#fed7aa'];
  const bflyWingGeo = track(new THREE.PlaneGeometry(0.26, 0.32));
  for (let i = 0; i < 26; i++) {
    const bf = new THREE.Group();
    const wMat = track(
      new THREE.MeshBasicMaterial({
        color: bflyPalette[i % bflyPalette.length],
        side: THREE.DoubleSide,
      })
    );
    const wingL = new THREE.Mesh(bflyWingGeo, wMat);
    wingL.position.x = -0.13;
    const wingR = new THREE.Mesh(bflyWingGeo, wMat);
    wingR.position.x = 0.13;
    bf.add(wingL, wingR);
    const a = i * 2.39;
    const r = 12 + (i % 8) * 5.5;
    const bx = 30 + Math.cos(a) * r;
    const bz = 145 + Math.sin(a) * r * 0.85;
    const by = Math.max(1.8, getTerrainHeight(bx, bz)) + 1.3;
    bf.position.set(bx, by, bz);
    root.add(bf);
    butterflies.push({ group: bf, wingL, wingR, bx, by, bz, phase: i * 0.9 });
  }

  const fishSchools: AnimatedFish[] = [];
  const fishMat = track(
    new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#f59e0b', emissiveIntensity: 0.2 })
  );
  for (let i = 0; i < 36; i++) {
    const fg = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 5), fishMat);
    fBody.rotation.x = Math.PI / 2;
    fg.add(fBody);
    root.add(fg);
    const zone = i < 14 ? { x: 25, z: 212 } : i < 26 ? { x: -20, z: 30 } : { x: 110, z: -35 };
    fishSchools.push({
      group: fg,
      cx: zone.x + ((i * 7) % 16) - 8,
      cz: zone.z + ((i * 11) % 16) - 8,
      cy: i >= 26 ? -5.0 - (i % 4) : -0.45,
      radius: 3.0 + (i % 4) * 1.4,
      speed: 0.9 + (i % 3) * 0.35,
      phase: i * 0.7,
    });
  }

  const smokePuffs: { mesh: THREE.Mesh; bx: number; by: number; bz: number; phase: number }[] = [];
  const smokeMat = track(
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 })
  );
  const smokeGeo = track(new THREE.IcosahedronGeometry(0.42, 0));
  villageCottages.slice(0, 4).forEach((vc, idx) => {
    const cy = getTerrainHeight(vc.x, vc.z) + 5.6;
    for (let p = 0; p < 3; p++) {
      const sm = new THREE.Mesh(smokeGeo, smokeMat);
      sm.position.set(vc.x + 1.1, cy, vc.z - 0.8);
      root.add(sm);
      smokePuffs.push({ mesh: sm, bx: vc.x + 1.1, by: cy, bz: vc.z - 0.8, phase: idx * 1.2 + p * 2.1 });
    }
  });

  // --- OCEAN LANDMARKS & LIFE (Sea Stacks, Floating Buoys & Leaping Sea Creatures) ---
  const seaStackCoords: [number, number, number][] = [
    [-68, 72, 1.3],
    [76, 36, 1.5],
    [-82, -88, 1.6],
    [62, -108, 1.4],
    [-12, -46, 1.1],
    [82, -6, 1.2],
    [-98, 108, 1.4],
    [118, 62, 1.5],
  ];
  for (const [sx, sz, sc] of seaStackCoords) {
    const sg = new THREE.Group();
    const stack = new THREE.Mesh(new THREE.ConeGeometry(4.2 * sc, 9.5 * sc, 7), rockMat);
    stack.position.y = 3.2 * sc;
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 * sc, 0), pineLeafMat);
    cap.position.y = 7.4 * sc;
    cap.scale.set(1.2, 0.55, 1.2);
    const foamRing = new THREE.Mesh(
      new THREE.RingGeometry(4.3 * sc, 5.4 * sc, 18),
      track(new THREE.MeshBasicMaterial({ color: '#e0f2fe', side: THREE.DoubleSide, transparent: true, opacity: 0.45 }))
    );
    foamRing.rotation.x = -Math.PI / 2;
    foamRing.position.y = 0.25;
    sg.add(stack, cap, foamRing);
    sg.position.set(sx, WATER_Y - 0.8, sz);
    root.add(sg);
    cameraOccluders.push(sg);
    solidColliders.push({
      kind: 'circle',
      x: sx,
      z: sz,
      radius: 4.1 * sc,
      boatSolid: true,
    });
  }

  const buoys: { group: THREE.Group; bx: number; bz: number; phase: number }[] = [];
  const buoyCoords: [number, number][] = [
    [-25, 42],
    [12, 54],
    [-46, -18],
    [35, -35],
    [-10, -102],
    [64, 14],
    [-70, 38],
    [95, -5],
  ];
  const buoyRedMat = track(new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.6 }));
  buoyCoords.forEach(([bx, bz], i) => {
    const bg = new THREE.Group();
    const floatRing = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.55, 8), buoyRedMat);
    floatRing.position.y = 0.15;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.7, 5), woodMat);
    mast.position.y = 1.1;
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), warmGlowMat);
    lamp.position.y = 2.05;
    bg.add(floatRing, mast, lamp);
    bg.position.set(bx, WATER_Y, bz);
    root.add(bg);
    buoys.push({ group: bg, bx, bz, phase: i * 1.1 });
  });

  const seaCreatures: SeaCreature[] = [];
  const dolphinMat = track(new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 }));
  const creatureCenters: [number, number][] = [
    [-35, 25],
    [18, 10],
    [-18, -58],
    [52, -45],
    [-55, -28],
    [72, 42],
  ];
  creatureCenters.forEach(([cx, cz], i) => {
    const dg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 6), dolphinMat);
    body.rotation.x = Math.PI / 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.4), dolphinMat);
    fin.position.set(0, 0.28, 0.1);
    dg.add(body, fin);
    root.add(dg);
    seaCreatures.push({
      group: dg,
      cx,
      cz,
      radius: 8 + (i % 3) * 4,
      speed: 0.75 + (i % 2) * 0.25,
      phase: i * 1.5,
    });
  });

  // --- Player Character (Andy - Upgraded Anatomy, -Z forward!) ---
  const player = buildPlayerCharacter(skinMat, woodMat, contactShadowTex);
  const spawnY = getTerrainHeight(30, 198);
  player.group.position.set(30, spawnY, 198);
  root.add(player.group);

  // --- Player Boat & Trailing Foam Wake Rings ---
  const boatGroup = buildWoodenBoat(woodMat, darkWoodMat, true);
  boatGroup.position.set(-15, WATER_Y, 63.5);
  root.add(boatGroup);

  const boatWakeRings: THREE.Mesh[] = [];
  const wakeMat = track(
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    })
  );
  for (let i = 0; i < 4; i++) {
    const wr = new THREE.Mesh(track(new THREE.RingGeometry(0.6, 1.15, 16)), wakeMat);
    wr.rotation.x = -Math.PI / 2;
    wr.visible = false;
    root.add(wr);
    boatWakeRings.push(wr);
  }

  // --- Bobber & Fishing Line ---
  const bobberMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.22, 10, 10)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#f59e0b',
        emissiveIntensity: 0.6,
      })
    )
  );
  bobberMesh.visible = false;
  root.add(bobberMesh);

  const lineGeo = track(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])
  );
  const fishingLine = new THREE.Line(
    lineGeo,
    track(new THREE.LineBasicMaterial({ color: '#faf3e0', transparent: true, opacity: 0.82 }))
  );
  fishingLine.visible = false;
  root.add(fishingLine);

  // --- Interactables Registry (Scaled 2.5x) ---
  const interactables: InteractableItem[] = [];
  const registerInteractable = (
    item: Omit<InteractableItem, 'mesh'>,
    mesh: THREE.Object3D
  ): void => {
    mesh.position.copy(item.position);
    root.add(mesh);
    interactables.push({ ...item, mesh });
  };

  const floatingGems: { mesh: THREE.Object3D; baseY: number; speed: number; phase: number }[] = [];
  const animatedNpcs: { group: THREE.Object3D; baseY: number; baseRotY: number; phase: number }[] = [];

  // --- Embedded Story 1: Washed-Up Wreck & Claire's Picnic Basket on Spawn Beach ---
  const wreckGroup = new THREE.Group();
  const brokenHull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 4.2), darkWoodMat);
  brokenHull.position.set(0, 0.3, 0);
  brokenHull.rotation.set(0.22, 0.55, -0.32);
  const brokenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.8, 6), woodMat);
  brokenMast.position.set(0.8, 1.0, -0.5);
  brokenMast.rotation.z = -0.65;
  const picnicBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 1.8),
    track(new THREE.MeshStandardMaterial({ color: '#e76f51', roughness: 0.9 }))
  );
  picnicBlanket.position.set(2.4, 0.12, 0.9);
  const ribbonGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    track(
      new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        emissive: '#38bdf8',
        emissiveIntensity: 1.5,
      })
    )
  );
  ribbonGlow.position.set(2.4, 0.65, 0.9);
  floatingGems.push({ mesh: ribbonGlow, baseY: 0.65, speed: 1.5, phase: 0.2 });
  wreckGroup.add(brokenHull, brokenMast, picnicBlanket, ribbonGlow);
  const wreckY = getTerrainHeight(21, 192);
  registerInteractable(
    {
      id: 'story_wreck',
      type: 'story_wreck',
      label: GAME_TEXTS.interactables.story_wreck,
      position: new THREE.Vector3(21, wreckY, 192),
      radius: 4.5,
    },
    wreckGroup
  );
  solidColliders.push({ kind: 'circle', x: 21, z: 192, radius: 1.65, minY: wreckY - 1, maxY: wreckY + 3 });

  // --- Embedded Story 2: Village Legend Notice Board (Hari ke-995) ---
  const boardGroup = new THREE.Group();
  const bPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 6), darkWoodMat);
  bPostL.position.set(-1.0, 1.1, 0);
  const bPostR = bPostL.clone();
  bPostR.position.x = 1.0;
  const bPanel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.14), woodMat);
  bPanel.position.y = 1.65;
  const bPaper = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.85, 0.17),
    track(new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.25 }))
  );
  bPaper.position.y = 1.65;
  boardGroup.add(bPostL, bPostR, bPanel, bPaper);
  const boardY = getTerrainHeight(25, 162);
  registerInteractable(
    {
      id: 'story_board',
      type: 'story_board',
      label: GAME_TEXTS.interactables.story_board,
      position: new THREE.Vector3(25, boardY, 162),
      radius: 4.2,
    },
    boardGroup
  );
  solidColliders.push({
    kind: 'box',
    x: 25,
    z: 162,
    halfW: 1.2,
    halfD: 0.3,
    rotY: 0,
    minY: boardY - 1,
    maxY: boardY + 3,
  });

  // NPCs (with living idle breath & gentle look-around motion)
  const addLivingNpc = (
    id: string,
    type: InteractableItem['type'],
    label: string,
    pos: THREE.Vector3,
    radius: number,
    mesh: THREE.Group,
    rotY: number,
    phase: number
  ) => {
    mesh.rotation.y = rotY;
    registerInteractable({ id, type, label, position: pos, radius }, mesh);
    animatedNpcs.push({ group: mesh, baseY: pos.y, baseRotY: rotY, phase });
  };

  addLivingNpc(
    'npc_mayor',
    'npc_mayor',
    GAME_TEXTS.interactables.npc_mayor,
    new THREE.Vector3(33, getTerrainHeight(33, 134), 134),
    4.5,
    buildNpc(skinMat, 0x3d405b, 0xf4a261, 0xfbbf24),
    0.15,
    0.0
  );

  addLivingNpc(
    'npc_market',
    'npc_market',
    GAME_TEXTS.interactables.npc_market,
    new THREE.Vector3(10, marketY, 149),
    4.5,
    buildNpc(skinMat, 0xe76f51, null, 0xf4d35e),
    0.25,
    1.1
  );

  addLivingNpc(
    'npc_bandit',
    'npc_bandit',
    GAME_TEXTS.interactables.npc_bandit,
    new THREE.Vector3(-200, campY, 60),
    4.8,
    buildNpc(skinMat, 0x5c2020, 0x1e1e1e, 0xd97706),
    1.2,
    2.2
  );

  addLivingNpc(
    'npc_guardian',
    'npc_guardian',
    GAME_TEXTS.interactables.npc_guardian,
    new THREE.Vector3(10, getTerrainHeight(10, -112), -112),
    5.5,
    buildNpc(skinMat, 0x264653, 0xe9c46a, 0xef233c),
    0.0,
    3.1
  );

  addLivingNpc(
    'story_villager_well',
    'story_villager',
    GAME_TEXTS.interactables.story_villager_well,
    new THREE.Vector3(24, getTerrainHeight(24, 145), 145),
    4.0,
    buildNpc(skinMat, 0x0d9488, 0xfde68a, 0xffffff),
    -0.4,
    4.0
  );

  addLivingNpc(
    'story_villager_pier',
    'story_villager',
    GAME_TEXTS.interactables.story_villager_pier,
    new THREE.Vector3(-12, getTerrainHeight(-12, 102), 102),
    4.2,
    buildNpc(skinMat, 0x0284c7, 0xd97706, 0xfef08a),
    -0.6,
    5.2
  );

  // Cave Entrance & Exit Portals
  registerInteractable(
    {
      id: 'cave_enter',
      type: 'cave_enter',
      label: GAME_TEXTS.interactables.cave_enter,
      position: new THREE.Vector3(CAVE_CENTER.x + 2.5, mouthY + 0.6, CAVE_CENTER.y),
      radius: 4.8,
    },
    new THREE.Group()
  );

  registerInteractable(
    {
      id: 'cave_exit',
      type: 'cave_exit',
      label: GAME_TEXTS.interactables.cave_exit,
      position: new THREE.Vector3(CAVE_INTERIOR_CENTER.x - 55, 0.8, CAVE_INTERIOR_CENTER.y),
      radius: 5.5,
    },
    new THREE.Group()
  );

  // --- Rarity-Coded Hinged Chests with Heboh Visual Cues (Lid Opens & Sparkles Hide when Opened!) ---
  const chestSparkles: THREE.Group[] = [];
  const makeChest = (rarity: ChestRarity = 'normal'): { group: THREE.Group; visuals: ChestVisualRefs } => {
    const cg = new THREE.Group();
    const scaleMult = rarity === 'legendary' ? 1.42 : rarity === 'rare' ? 1.18 : 1.0;
    const trimHex = rarity === 'legendary' ? 0xfbbf24 : rarity === 'rare' ? 0xc084fc : 0xf1f5f9;
    const sparkleHex = rarity === 'legendary' ? 0xfde047 : rarity === 'rare' ? 0xd8b4fe : 0xffffff;

    const chestBody = new THREE.Group();
    chestBody.scale.setScalar(scaleMult);

    // Lower chest base
    const baseBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.66, 1.0),
      rarity === 'legendary' ? goldMat : woodMat
    );
    baseBox.position.y = 0.33;
    const trimBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.46, 0.14, 1.04),
      new THREE.MeshStandardMaterial({
        color: trimHex,
        metalness: 0.8,
        roughness: 0.2,
        emissive: trimHex,
        emissiveIntensity: rarity === 'normal' ? 0.3 : 1.1,
      })
    );
    trimBase.position.y = 0.6;
    // Treasure glow revealed inside when lid opens
    const innerTreasure = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.18, 0.72),
      new THREE.MeshStandardMaterial({
        color: '#fde047',
        emissive: '#f59e0b',
        emissiveIntensity: 1.4,
      })
    );
    innerTreasure.position.y = 0.62;
    chestBody.add(baseBox, trimBase, innerTreasure);

    // Hinged Lid Pivot at back top edge (-Z) so rotating X = -1.78 opens the lid!
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.66, -0.5);
    const lidMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.32, 1.02),
      rarity === 'legendary' ? goldMat : woodMat
    );
    lidMesh.position.set(0, 0.16, 0.5);
    const lidBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.46, 0.12, 1.05),
      trimBase.material
    );
    lidBand.position.set(0, 0.22, 0.5);
    const clasp = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.1),
      trimBase.material
    );
    clasp.position.set(0, 0.04, 1.03);
    lidPivot.add(lidMesh, lidBand, clasp);
    chestBody.add(lidPivot);
    cg.add(chestBody);

    // Orbiting Sparkles (heboh!)
    const sparkleHolder = new THREE.Group();
    const sCount = rarity === 'legendary' ? 12 : rarity === 'rare' ? 8 : 5;
    const sGeo = new THREE.OctahedronGeometry(rarity === 'legendary' ? 0.22 : rarity === 'rare' ? 0.16 : 0.13, 0);
    const sMat = new THREE.MeshBasicMaterial({ color: sparkleHex });
    for (let i = 0; i < sCount; i++) {
      const a = (i / sCount) * Math.PI * 2;
      const r = (1.15 + (i % 2) * 0.28) * scaleMult;
      const sp = new THREE.Mesh(sGeo, sMat);
      sp.position.set(Math.cos(a) * r, 1.15 + (i % 3) * 0.48, Math.sin(a) * r);
      sparkleHolder.add(sp);
    }
    cg.add(sparkleHolder);
    chestSparkles.push(sparkleHolder);

    // Strong Aura PointLight + Double Ground Halos + Vertical Light Beam
    const auraColor = rarity === 'legendary' ? '#fbbf24' : rarity === 'rare' ? '#c084fc' : '#f8fafc';
    const baseIntensity = rarity === 'legendary' ? 18 : rarity === 'rare' ? 11 : 4;
    const auraLight = new THREE.PointLight(
      auraColor,
      baseIntensity,
      rarity === 'legendary' ? 32 : rarity === 'rare' ? 22 : 11
    );
    auraLight.position.y = 2.1;
    cg.add(auraLight);

    const haloGroup = new THREE.Group();
    const halo1 = new THREE.Mesh(
      new THREE.RingGeometry(1.0 * scaleMult, 1.45 * scaleMult, 24),
      new THREE.MeshBasicMaterial({
        color: auraColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: rarity === 'legendary' ? 0.72 : rarity === 'rare' ? 0.56 : 0.3,
      })
    );
    halo1.rotation.x = -Math.PI / 2;
    halo1.position.y = 0.08;
    haloGroup.add(halo1);
    cg.add(haloGroup);

    let beamMesh: THREE.Mesh | undefined;
    if (rarity !== 'normal') {
      const beamH = rarity === 'legendary' ? 12 : 8;
      beamMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 1.05 * scaleMult, beamH, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: auraColor,
          transparent: true,
          opacity: rarity === 'legendary' ? 0.24 : 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beamMesh.position.y = beamH * 0.5 + 0.5;
      cg.add(beamMesh);
    }

    return {
      group: cg,
      visuals: { lidPivot, sparkleHolder, auraLight, haloGroup, beamMesh, baseIntensity },
    };
  };

  // SW Finger Chest (Rare), NE Prospect Chest (Rare), & Lighthouse 3rd Floor Refuge Chest (Legendary!)
  {
    const c = makeChest('rare');
    registerInteractable(
      {
        id: 'finger_chest',
        type: 'finger_chest',
        rarity: 'rare',
        label: GAME_TEXTS.interactables.finger_chest,
        position: new THREE.Vector3(-35, getTerrainHeight(-35, 180), 180),
        radius: 4.2,
        chestVisuals: c.visuals,
      },
      c.group
    );
  }

  {
    const c = makeChest('rare');
    registerInteractable(
      {
        id: 'prospect_chest',
        type: 'prospect_chest',
        rarity: 'rare',
        label: GAME_TEXTS.interactables.prospect_chest,
        position: new THREE.Vector3(75, prospectY + 0.5, 90),
        radius: 4.5,
        chestVisuals: c.visuals,
      },
      c.group
    );
  }

  {
    const c = makeChest('legendary');
    registerInteractable(
      {
        id: 'lighthouse_chest',
        type: 'lighthouse_chest',
        rarity: 'legendary',
        label: GAME_TEXTS.interactables.lighthouse_chest,
        position: new THREE.Vector3(
          LIGHTHOUSE_CENTER.x - 1.2,
          LIGHTHOUSE_FLOOR3_Y + 0.05,
          LIGHTHOUSE_CENTER.y - 2.6
        ),
        radius: 4.5,
        chestVisuals: c.visuals,
      },
      c.group
    );
  }

  // Area 2: Randomized Drifting Ocean Fleet (3 Chest Boats + 7 Empty Boats = 10 Drifting Boats!)
  const driftingBoats: DriftingBoat[] = [];
  const candidateOceanSpots: [number, number][] = [
    [-55, 15],
    [25, -20],
    [-30, -80],
    [-42, 48],
    [52, 22],
    [-68, -42],
    [15, -52],
    [68, -18],
    [-12, 24],
    [45, 58],
    [-88, -15],
    [82, -55],
  ];
  // Shuffle candidate spots cleanly each new game session!
  for (let i = candidateOceanSpots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = candidateOceanSpots[i];
    candidateOceanSpots[i] = candidateOceanSpots[j];
    candidateOceanSpots[j] = tmp;
  }
  const fleetSpots = candidateOceanSpots.slice(0, 10);
  fleetSpots.forEach(([gx, gz], idx) => {
    const hasChest = idx < 3;
    const gb = buildWoodenBoat(darkWoodMat, rockMat, hasChest);
    const heading = (idx * 1.37 + Math.random() * 0.8) % (Math.PI * 2);
    gb.rotation.y = heading;

    if (hasChest) {
      const c = makeChest(idx === 2 ? 'rare' : 'normal');
      c.group.position.set(0, 0.65, 0.4);
      gb.add(c.group);
      const item: InteractableItem = {
        id: `ghost_boat_${idx}`,
        type: 'ghost_boat',
        rarity: idx === 2 ? 'rare' : 'normal',
        label: formatText(GAME_TEXTS.interactables.ghost_boat, { num: idx + 1 }),
        position: new THREE.Vector3(gx, WATER_Y, gz),
        radius: 7.8,
        mesh: gb,
        index: idx,
        chestVisuals: c.visuals,
      };
      gb.position.copy(item.position);
      root.add(gb);
      interactables.push(item);
      driftingBoats.push({
        group: gb,
        baseX: gx,
        baseZ: gz,
        heading,
        driftRadius: 3.2 + (idx % 3) * 1.4,
        speed: 0.25 + (idx % 3) * 0.08,
        phase: idx * 1.7,
        interactable: item,
      });
    } else {
      gb.position.set(gx, WATER_Y, gz);
      root.add(gb);
      driftingBoats.push({
        group: gb,
        baseX: gx,
        baseZ: gz,
        heading,
        driftRadius: 3.8 + (idx % 4) * 1.2,
        speed: 0.2 + (idx % 4) * 0.06,
        phase: idx * 1.1,
      });
    }
  });

  // Area 3: 5 Cave Gold Coin Treasures INSIDE the Huge Dark Cavern (3000, 3000)
  const caveTreasureCoords: [number, number][] = [
    [CAVE_INTERIOR_CENTER.x - 24, CAVE_INTERIOR_CENTER.y - 22],
    [CAVE_INTERIOR_CENTER.x + 6, CAVE_INTERIOR_CENTER.y - 38],
    [CAVE_INTERIOR_CENTER.x + 36, CAVE_INTERIOR_CENTER.y - 6],
    [CAVE_INTERIOR_CENTER.x + 22, CAVE_INTERIOR_CENTER.y + 32],
    [CAVE_INTERIOR_CENTER.x - 18, CAVE_INTERIOR_CENTER.y + 34],
  ];
  caveTreasureCoords.forEach(([cx, cz], idx) => {
    const pile = new THREE.Group();
    const coin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.36, 8), goldMat);
    coin1.position.y = 0.18;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), warmGlowMat);
    gem.position.y = 0.78;
    floatingGems.push({ mesh: gem, baseY: 0.78, speed: 1.8, phase: idx * 0.9 });
    const cGlow = new THREE.PointLight('#fbbf24', 2.2, 10);
    cGlow.position.y = 1.0;
    pile.add(coin1, gem, cGlow);
    registerInteractable(
      {
        id: `cave_treasure_${idx}`,
        type: 'cave_treasure',
        label: GAME_TEXTS.interactables.cave_treasure,
        position: new THREE.Vector3(cx, getTerrainHeight(cx, cz), cz),
        radius: 4.2,
        index: idx,
      },
      pile
    );
  });

  // Area 4: Underwater Treasures (Rare Purple & Legendary Gold!) + Sacred Scroll
  const uwCoords: [number, number][] = [
    [98, -28],
    [110, -22],
    [128, -32],
    [108, -52],
    [92, -45],
  ];
  uwCoords.forEach(([ux, uz], idx) => {
    const rarity: ChestRarity = idx >= 3 ? 'legendary' : 'rare';
    const c = makeChest(rarity);
    registerInteractable(
      {
        id: `uw_treasure_${idx}`,
        type: 'underwater_treasure',
        rarity,
        label:
          rarity === 'legendary'
            ? GAME_TEXTS.interactables.uw_treasure_legendary
            : GAME_TEXTS.interactables.uw_treasure_rare,
        position: new THREE.Vector3(ux, getTerrainHeight(ux, uz), uz),
        radius: 4.6,
        index: idx,
        chestVisuals: c.visuals,
      },
      c.group
    );
  });

  // Sacred Scroll (Paper Suci) at Area 4 Ruins (120, -45)
  const scrollGroup = new THREE.Group();
  const scrollCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 1.4, 8),
    track(
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: '#38bdf8',
        emissiveIntensity: 1.8,
        roughness: 0.3,
      })
    )
  );
  scrollCylinder.rotation.z = Math.PI / 2;
  scrollCylinder.position.y = 1.6;
  floatingGems.push({ mesh: scrollCylinder, baseY: 1.6, speed: 1.2, phase: 1.5 });
  const scrollAura = new THREE.PointLight('#38bdf8', 9, 25);
  scrollAura.position.y = 2.0;
  scrollGroup.add(scrollCylinder, scrollAura);
  registerInteractable(
    {
      id: 'sacred_scroll',
      type: 'sacred_scroll',
      label: GAME_TEXTS.interactables.sacred_scroll,
      position: new THREE.Vector3(120, ruinsY + 0.5, -45),
      radius: 4.8,
    },
    scrollGroup
  );

  // Area 5: 3 Root Runes (Puzzle along western ascent!) & Summit Wish Altar
  const runeMeshes: THREE.Mesh[] = [];
  const runeCoords: [number, number][] = [
    [-34, -154],
    [-22, -158],
    [-10, -156],
  ];
  runeCoords.forEach(([rx, rz], idx) => {
    const rMat = track(
      new THREE.MeshStandardMaterial({
        color: '#3b2f2f',
        emissive: '#ef4444',
        emissiveIntensity: 1.4,
        roughness: 0.5,
      })
    );
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), rMat);
    rune.position.y = 1.7;
    floatingGems.push({ mesh: rune, baseY: 1.7, speed: 1.35, phase: idx * 1.1 });
    const rGroup = new THREE.Group();
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 1.1, 6), rockMat);
    ped.position.y = 0.55;
    rGroup.add(ped, rune);
    runeMeshes.push(rune);
    registerInteractable(
      {
        id: `tree_rune_${idx}`,
        type: 'tree_rune',
        label: formatText(GAME_TEXTS.interactables.tree_rune, { num: idx + 1 }),
        position: new THREE.Vector3(rx, getTerrainHeight(rx, rz), rz),
        radius: 4.4,
        index: idx,
      },
      rGroup
    );
  });

  // Magic Altar (Meja Sihir) at Area 5 Summit
  const altarGroup = new THREE.Group();
  const altarTable = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, 1.4, 8), rockMat);
  altarTable.position.y = 0.7;
  const altarCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 0),
    track(
      new THREE.MeshStandardMaterial({
        color: '#fde68a',
        emissive: '#f59e0b',
        emissiveIntensity: 2.0,
      })
    )
  );
  altarCrystal.position.y = 2.15;
  floatingGems.push({ mesh: altarCrystal, baseY: 2.15, speed: 1.1, phase: 0.7 });
  altarGroup.add(altarTable, altarCrystal);
  registerInteractable(
    {
      id: 'wish_altar',
      type: 'wish_altar',
      label: GAME_TEXTS.interactables.wish_altar,
      position: new THREE.Vector3(10, summitY, -154),
      radius: 5.0,
    },
    altarGroup
  );
  solidColliders.push({
    kind: 'circle',
    x: 10,
    z: -154,
    radius: 2.1,
    minY: summitY - 1,
    maxY: summitY + 4,
  });

  // --- Ocean Fishing Hotspots (Area 2) ---
  const hotspots: FishingHotspot[] = [];
  const hotspotData: { id: string; x: number; z: number; habitat: 'ocean' | 'lake' | 'underwater' }[] = [
    { id: 'hs_ocean_1', x: -20, z: 30, habitat: 'ocean' },
    { id: 'hs_ocean_2', x: 40, z: -5, habitat: 'ocean' },
    { id: 'hs_ocean_3', x: -50, z: -60, habitat: 'ocean' },
  ];
  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  for (const hs of hotspotData) {
    const ring = new THREE.Mesh(track(new THREE.RingGeometry(4.2, 5.2, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(hs.x, 0.18, hs.z);
    root.add(ring);
    hotspots.push({
      id: hs.id,
      position: new THREE.Vector3(hs.x, 0, hs.z),
      radius: 9.0,
      habitat: hs.habitat,
      ringMesh: ring,
    });
  }

  // --- Cozy Island Signposts & Lanterns ---
  const lanternCoords: [number, number][] = [
    [32, 165],
    [25, 140],
    [-12, 96],
    [-75, 10],
    [-196, 56],
    [136, -70],
    [10, -118],
  ];
  for (const [lx, lz] of lanternCoords) {
    const ly = getTerrainHeight(lx, lz);
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.0, 5), darkWoodMat);
    lPost.position.set(lx, ly + 1.5, lz);
    const lBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), warmGlowMat);
    lBulb.position.set(lx, ly + 3.0, lz);
    root.add(lPost, lBulb);
    solidColliders.push({ kind: 'circle', x: lx, z: lz, radius: 0.32, minY: ly - 1, maxY: ly + 4 });
  }

  return {
    root,
    skyMesh,
    caveInteriorGroup,
    waterMesh,
    waterUniforms,
    player,
    boatGroup,
    boatWakeRings,
    bobberMesh,
    fishingLine,
    interactables,
    solidColliders,
    hotspots,
    bubbleVents,
    driftingBoats,
    buoys,
    seaCreatures,
    runeMeshes,
    puzzleBridgeSteps,
    grandTreeCrackMats,
    grandTreeBasicVeins,
    grandTreeFoliageMats,
    grandTreeBeaconMesh,
    stardustParticles,
    sacredPetals,
    windWisps,
    clouds,
    birds,
    butterflies,
    fishSchools,
    smokePuffs,
    chestSparkles,
    lighthouseBeaconGroup,
    buntingFlags,
    dryingFish,
    animatedNpcs,
    floatingGems,
    flameVisuals,
    waterfallSplash,
    underwaterCrackLights,
    bubbleParticles,
    cameraOccluders,
    sunLight,
    hemiLight,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
