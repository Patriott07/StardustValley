import * as THREE from 'three';

export type BurstPreset =
  | 'dust'
  | 'sand'
  | 'splash'
  | 'sparkle_gold'
  | 'sparkle_purple'
  | 'sparkle_sky'
  | 'sparkle_teal'
  | 'sparkle_crimson'
  | 'sparkle_cyan'
  | 'trauma';

const MAX_PARTICLES = 240;
const MAX_RINGS = 20;

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _col = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  drag: number;
  age: number;
  life: number;
  baseScale: number;
  spinSpeed: number;
  colorHex: number;
}

interface RingSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  mesh: THREE.Mesh;
}

export class BurstVfxSystem {
  private group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private particleGeo: THREE.OctahedronGeometry;
  private particleMat: THREE.MeshBasicMaterial;
  private ringGeo: THREE.RingGeometry;
  private particles: ParticleSlot[] = [];
  private rings: RingSlot[] = [];
  private nextParticleCursor = 0;
  private nextRingCursor = 0;

  constructor(scene: THREE.Scene) {
    this.particleGeo = new THREE.OctahedronGeometry(0.16, 0);
    this.particleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });
    this.mesh = new THREE.InstancedMesh(this.particleGeo, this.particleMat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 9.8,
        drag: 1.5,
        age: 0,
        life: 0.5,
        baseScale: 1,
        spinSpeed: 2,
        colorHex: 0xffffff,
      });
      this.mesh.setMatrixAt(i, zeroMat);
      this.mesh.setColorAt(i, _col.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.group.add(this.mesh);

    this.ringGeo = new THREE.RingGeometry(0.65, 0.95, 24);
    this.ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_RINGS; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(this.ringGeo, rMat);
      rMesh.visible = false;
      this.group.add(rMesh);
      this.rings.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        age: 0,
        life: 0.6,
        startScale: 0.5,
        endScale: 3.0,
        mesh: rMesh,
      });
    }

    scene.add(this.group);
  }

  public spawnRing(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    startScale = 0.45,
    endScale = 3.2,
    life = 0.65
  ): void {
    const slot = this.rings[this.nextRingCursor];
    this.nextRingCursor = (this.nextRingCursor + 1) % MAX_RINGS;

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
    const m = slot.mesh.material as THREE.MeshBasicMaterial;
    m.color.setHex(colorHex);
    m.opacity = 0.85;
  }

  public spawnBurst(x: number, y: number, z: number, preset: BurstPreset, count?: number): void {
    let n = count ?? 14;
    let speedMin = 2.0;
    let speedMax = 5.5;
    let upMin = 2.5;
    let upMax = 6.5;
    let gravity = 11.0;
    let drag = 1.6;
    let lifeMin = 0.35;
    let lifeMax = 0.72;
    let scaleMin = 0.65;
    let scaleMax = 1.35;
    let palette: number[] = [0xffffff];

    if (preset === 'dust' || preset === 'sand') {
      n = count ?? 7;
      speedMin = 0.8;
      speedMax = 2.4;
      upMin = 0.9;
      upMax = 2.2;
      gravity = 3.8;
      drag = 3.4;
      lifeMin = 0.25;
      lifeMax = 0.48;
      scaleMin = 0.65;
      scaleMax = 1.25;
      palette = preset === 'sand' ? [0xf4e3c1, 0xe7cca0, 0xfff5e1] : [0xd9e8c8, 0xb8d49c, 0xf3f6ec];
    } else if (preset === 'splash') {
      n = count ?? 14;
      speedMin = 1.6;
      speedMax = 4.6;
      upMin = 3.5;
      upMax = 7.4;
      gravity = 14.5;
      drag = 1.2;
      lifeMin = 0.35;
      lifeMax = 0.68;
      scaleMin = 0.55;
      scaleMax = 1.15;
      palette = [0xe0f7fa, 0x7dd3fc, 0xffffff, 0x38bdf8];
      this.spawnRing(x, y + 0.08, z, 0xe0f7fa, 0.35, 3.0, 0.68);
    } else if (preset === 'sparkle_gold') {
      n = count ?? 24;
      speedMin = 2.2;
      speedMax = 6.2;
      upMin = 3.2;
      upMax = 8.4;
      gravity = 7.5;
      drag = 1.8;
      lifeMin = 0.55;
      lifeMax = 1.05;
      scaleMin = 0.7;
      scaleMax = 1.55;
      palette = [0xfbbf24, 0xfef08a, 0xf59e0b, 0xffffff];
      this.spawnRing(x, y + 0.2, z, 0xfbbf24, 0.5, 4.4, 0.72);
    } else if (preset === 'sparkle_purple') {
      n = count ?? 20;
      speedMin = 2.0;
      speedMax = 5.6;
      upMin = 3.0;
      upMax = 7.8;
      gravity = 7.2;
      drag = 1.8;
      lifeMin = 0.5;
      lifeMax = 0.95;
      scaleMin = 0.7;
      scaleMax = 1.45;
      palette = [0xc084fc, 0xe879f9, 0xa855f7, 0xfef08a];
      this.spawnRing(x, y + 0.2, z, 0xc084fc, 0.5, 4.0, 0.68);
    } else if (preset === 'sparkle_sky') {
      n = count ?? 22;
      speedMin = 2.0;
      speedMax = 5.4;
      upMin = 2.9;
      upMax = 7.2;
      gravity = 7.4;
      drag = 1.85;
      lifeMin = 0.48;
      lifeMax = 0.9;
      scaleMin = 0.68;
      scaleMax = 1.38;
      palette = [0x38bdf8, 0x7dd3fc, 0x0ea5e9, 0xffffff];
      this.spawnRing(x, y + 0.2, z, 0x38bdf8, 0.45, 3.6, 0.64);
    } else if (preset === 'sparkle_teal') {
      n = count ?? 16;
      speedMin = 1.8;
      speedMax = 4.8;
      upMin = 2.6;
      upMax = 6.6;
      gravity = 7.5;
      drag = 1.9;
      lifeMin = 0.45;
      lifeMax = 0.85;
      scaleMin = 0.65;
      scaleMax = 1.3;
      palette = [0x2dd4bf, 0x5eead4, 0x38bdf8, 0xffffff];
      this.spawnRing(x, y + 0.2, z, 0x2dd4bf, 0.4, 3.2, 0.6);
    } else if (preset === 'sparkle_cyan') {
      n = count ?? 26;
      speedMin = 2.4;
      speedMax = 6.8;
      upMin = 3.6;
      upMax = 9.0;
      gravity = 6.0;
      drag = 1.5;
      lifeMin = 0.6;
      lifeMax = 1.15;
      scaleMin = 0.8;
      scaleMax = 1.65;
      palette = [0x38bdf8, 0x7dd3fc, 0x4ade80, 0xffffff];
      this.spawnRing(x, y + 0.25, z, 0x38bdf8, 0.6, 5.5, 0.85);
    } else if (preset === 'sparkle_crimson' || preset === 'trauma') {
      n = count ?? 18;
      speedMin = 2.2;
      speedMax = 5.8;
      upMin = 2.2;
      upMax = 6.0;
      gravity = 9.0;
      drag = 2.0;
      lifeMin = 0.35;
      lifeMax = 0.72;
      scaleMin = 0.7;
      scaleMax = 1.4;
      palette = [0xf87171, 0xef4444, 0xfb923c, 0xfef08a];
      this.spawnRing(x, y + 0.15, z, 0xef4444, 0.45, 3.6, 0.55);
    }

    for (let i = 0; i < n; i++) {
      const slot = this.particles[this.nextParticleCursor];
      this.nextParticleCursor = (this.nextParticleCursor + 1) % MAX_PARTICLES;

      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.45;
      slot.y = y + Math.random() * 0.3;
      slot.z = z + (Math.random() - 0.5) * 0.45;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = upMin + Math.random() * (upMax - upMin);
      slot.vz = Math.sin(ang) * spd;
      slot.gravity = gravity;
      slot.drag = drag;
      slot.age = 0;
      slot.life = lifeMin + Math.random() * (lifeMax - lifeMin);
      slot.baseScale = scaleMin + Math.random() * (scaleMax - scaleMin);
      slot.spinSpeed = (Math.random() - 0.5) * 10;
      slot.colorHex = palette[i % palette.length];
    }
  }

  public update(dt: number): void {
    let anyColor = false;
    let anyMatrix = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      anyMatrix = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _scale.set(0, 0, 0);
        _pos.set(0, -999, 0);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        this.mesh.setMatrixAt(i, _mat4);
        continue;
      }

      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vz *= damp;
      p.vy -= p.gravity * dt;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const u = p.age / p.life;
      const s = p.baseScale * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85);
      _pos.set(p.x, p.y, p.z);
      _euler.set(p.age * p.spinSpeed, p.age * p.spinSpeed * 0.7, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(Math.max(0.001, s));
      _mat4.compose(_pos, _quat, _scale);
      this.mesh.setMatrixAt(i, _mat4);

      _col.setHex(p.colorHex);
      this.mesh.setColorAt(i, _col);
      anyColor = true;
    }

    if (anyMatrix) this.mesh.instanceMatrix.needsUpdate = true;
    if (anyColor && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    for (let i = 0; i < MAX_RINGS; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const u = r.age / r.life;
      const ease = 1 - (1 - u) * (1 - u);
      const s = r.startScale + (r.endScale - r.startScale) * ease;
      r.mesh.scale.setScalar(s);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8;
    }
  }

  public dispose(): void {
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.ringGeo.dispose();
    for (const r of this.rings) {
      (r.mesh.material as THREE.Material).dispose();
    }
  }
}
