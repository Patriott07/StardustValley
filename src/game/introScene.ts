import * as THREE from 'three';

export interface IntroSceneUpdateResult {
  sceneIdx: number;
  waveCrashNow: boolean;
  waveHitPlayerNow: boolean;
  shakeAmount: number;
}

export interface IntroSceneHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (t: number, dt: number) => IntroSceneUpdateResult;
  dispose: () => void;
}

const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _colC = new THREE.Color();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();

/**
 * Dedicated pre-tragedy Intro Cutscene Scene (~24s):
 * Andy & Claire sailing calmly on a sunny picnic boat, laughing together,
 * before dark storm clouds gather and a towering rogue wave engulfs the boat.
 */
export function createIntroCutsceneScene(aspect: number): IntroSceneHandle {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, aspect, 0.2, 1200);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Dynamic Sky Dome (Warm Afternoon -> Gathering Storm -> Dark Tempest) ---
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#64b5f6') },
    uMidColor: { value: new THREE.Color('#c7e6fb') },
    uHorizonColor: { value: new THREE.Color('#ffe8c2') },
    uSunStrength: { value: 1.0 },
    uSunDir: { value: new THREE.Vector3(-0.32, 0.34, -0.88).normalize() },
  };
  const skyGeo = track(new THREE.SphereGeometry(520, 28, 18));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform float uSunStrength;
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
          float sunDot = max(dot(d, uSunDir), 0.0);
          col += vec3(1.0, 0.9, 0.7) * pow(sunDot, 18.0) * 0.42 * uSunStrength;
          col += vec3(1.0, 0.97, 0.88) * pow(sunDot, 160.0) * 0.85 * uSunStrength;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  const fog = new THREE.FogExp2('#d8eef9', 0.0022);
  scene.fog = fog;
  scene.background = new THREE.Color('#d8eef9');

  // --- Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight('#fffaf0', '#2b6b78', 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#ffefc2', 2.25);
  keyLight.position.set(-45, 58, -80);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#bae6fd', 0.7);
  rimLight.position.set(40, 22, 55);
  scene.add(rimLight);

  // --- Animated Storm-Responsive Ocean ---
  const waterUniforms = {
    uTime: { value: 0 },
    uStorm: { value: 0 },
    uDeepColor: { value: new THREE.Color('#1f9bb0') },
    uCrestColor: { value: new THREE.Color('#d8f4fb') },
  };
  const oceanGeo = track(new THREE.PlaneGeometry(460, 460, 88, 88));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1f9bb0',
      roughness: 0.18,
      metalness: 0.22,
    })
  );
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.uniforms.uStorm = waterUniforms.uStorm;
    shader.uniforms.uDeepColor = waterUniforms.uDeepColor;
    shader.uniforms.uCrestColor = waterUniforms.uCrestColor;

    shader.vertexShader =
      `uniform float uTime;\nuniform float uStorm;\nvarying float vCrest;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float amp = mix(0.26, 1.85, uStorm);
         float spd = mix(1.35, 2.85, uStorm);
         float w1 = sin(transformed.x * 0.11 + uTime * spd) * 0.52;
         float w2 = cos(transformed.z * 0.13 + uTime * (spd * 1.15)) * 0.42;
         float w3 = sin((transformed.x + transformed.z) * 0.08 - uTime * (spd * 0.85)) * 0.28;
         float yOff = (w1 + w2 + w3) * amp;
         transformed.y += yOff;
         vCrest = smoothstep(0.25 * amp, 0.92 * amp, yOff);`
      );
    shader.fragmentShader =
      `uniform float uStorm;\nuniform vec3 uDeepColor;\nuniform vec3 uCrestColor;\nvarying float vCrest;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         diffuseColor.rgb = mix(uDeepColor, uCrestColor, vCrest * mix(0.32, 0.72, uStorm));`
      );
  };
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  scene.add(oceanMesh);

  // --- Drifting Clouds ---
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fff9eb',
      emissiveIntensity: 0.2,
      roughness: 0.94,
      flatShading: true,
    })
  );
  const cloudGeo = track(new THREE.IcosahedronGeometry(6.8, 1));
  const clouds: { group: THREE.Group; baseX: number; baseZ: number; spd: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const m1 = new THREE.Mesh(cloudGeo, cloudMat);
    const m2 = new THREE.Mesh(cloudGeo, cloudMat);
    m2.position.set(5.4, -0.9, 1.0);
    m2.scale.setScalar(0.75);
    const m3 = new THREE.Mesh(cloudGeo, cloudMat);
    m3.position.set(-5.2, -1.1, -0.6);
    m3.scale.setScalar(0.68);
    cg.add(m1, m2, m3);
    const bx = -130 + (i % 7) * 44 + (Math.random() - 0.5) * 14;
    const bz = -140 + Math.floor(i / 7) * 80 + (Math.random() - 0.5) * 20;
    cg.position.set(bx, 42 + (i % 3) * 8, bz);
    cg.scale.set(1.2 + (i % 3) * 0.35, 0.55, 0.9);
    scene.add(cg);
    clouds.push({ group: cg, baseX: bx, baseZ: bz, spd: 2.2 + (i % 4) * 0.7 });
  }

  // --- Hero Boat & Picnic Setup ---
  const boatGroup = new THREE.Group();
  scene.add(boatGroup);

  const woodMat = track(new THREE.MeshStandardMaterial({ color: '#8c5a38', roughness: 0.78 }));
  const darkWoodMat = track(new THREE.MeshStandardMaterial({ color: '#4f311f', roughness: 0.85 }));
  const blanketMat = track(new THREE.MeshStandardMaterial({ color: '#e76f51', roughness: 0.88 }));
  const creamMat = track(new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.75 }));
  const basketMat = track(new THREE.MeshStandardMaterial({ color: '#c68b59', roughness: 0.82 }));
  const strapMat = track(new THREE.MeshStandardMaterial({ color: '#5c3720', roughness: 0.7 }));
  const glowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffd166',
      emissive: '#ff9f1c',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  // Boat hull & rails
  const hull = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.72, 6.0)), woodMat);
  hull.position.y = 0.24;
  const prow = new THREE.Mesh(track(new THREE.ConeGeometry(1.55, 1.9, 4)), woodMat);
  prow.rotation.x = -Math.PI / 2;
  prow.rotation.z = Math.PI / 4;
  prow.scale.set(1, 1, 0.52);
  prow.position.set(0, 0.38, -3.7);
  const railL = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.48, 6.0)), darkWoodMat);
  railL.position.set(-1.44, 0.68, 0);
  const railR = railL.clone();
  railR.position.x = 1.44;
  const benchBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.2, 0.82)), darkWoodMat);
  benchBack.position.set(0, 0.62, 1.35);
  const benchFront = benchBack.clone();
  benchFront.position.z = -1.35;
  const lanternPost = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.07, 0.09, 1.9, 6)),
    darkWoodMat
  );
  lanternPost.position.set(0, 1.35, -2.55);
  const lanternOrb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.27, 0)), glowMat);
  lanternOrb.position.set(0, 2.25, -2.55);
  boatGroup.add(hull, prow, railL, railR, benchBack, benchFront, lanternPost, lanternOrb);

  // Embedded Story Picnic Props inside Boat (matches Area 1 wreckage!)
  const blanket = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 0.07, 1.55)), blanketMat);
  blanket.position.set(0, 0.63, 0.0);
  const blanketStripe = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.08, 0.38)), creamMat);
  blanketStripe.position.set(0, 0.635, 0.0);
  const basket = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.46, 0.54)), basketMat);
  basket.position.set(-0.46, 0.88, 0.12);
  const basketLid = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.08, 0.58)), strapMat);
  basketLid.position.set(-0.46, 1.12, 0.12);
  const mug1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8)), creamMat);
  mug1.position.set(0.32, 0.74, -0.15);
  const mug2 = mug1.clone();
  mug2.position.set(0.55, 0.74, 0.12);
  boatGroup.add(blanket, blanketStripe, basket, basketLid, mug1, mug2);

  // --- Shared Character Materials ---
  const skinMat = track(new THREE.MeshStandardMaterial({ color: '#f3c6a5', roughness: 0.72 }));
  const eyeMat = track(new THREE.MeshBasicMaterial({ color: 0x1b1410 }));

  // --- Andy Rig (Seated on Stern Bench facing Forward -Z toward Claire) ---
  const andyGroup = new THREE.Group();
  andyGroup.position.set(0.35, 0.68, 1.32);
  const coatMat = track(new THREE.MeshStandardMaterial({ color: '#2a9d8f', roughness: 0.7 }));
  const vestMat = track(new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.8 }));
  const pantsMat = track(new THREE.MeshStandardMaterial({ color: '#2f2c38', roughness: 0.85 }));
  const scarfMat = track(new THREE.MeshStandardMaterial({ color: '#e76f51', roughness: 0.65 }));
  const hatMat = track(new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.65 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.8 }));

  const andyLegs = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.24, 0.56)), pantsMat);
  andyLegs.position.set(0, 0.1, -0.22);
  const andyUpper = new THREE.Group();
  andyUpper.position.set(0, 0.22, 0);
  const andyTorso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.31, 0.28, 0.66, 8)), coatMat);
  andyTorso.position.y = 0.34;
  const andyVest = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.29, 0.44, 8)), vestMat);
  andyVest.position.y = 0.31;
  const andyScarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.08, 6, 12)), scarfMat);
  andyScarf.rotation.x = Math.PI / 2;
  andyScarf.position.y = 0.68;

  const andyHead = new THREE.Group();
  andyHead.position.set(0, 0.94, 0);
  const aHeadSphere = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.29, 2)), skinMat);
  const aEyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 6, 6)), eyeMat);
  aEyeL.position.set(-0.1, 0.02, -0.25);
  const aEyeR = aEyeL.clone();
  aEyeR.position.x = 0.1;
  const aHair = new THREE.Mesh(track(new THREE.SphereGeometry(0.3, 8, 8)), hairMat);
  aHair.position.set(0, 0.03, 0.05);
  const aBrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.49, 0.07, 10)), hatMat);
  aBrim.position.y = 0.2;
  const aCrown = new THREE.Mesh(track(new THREE.ConeGeometry(0.3, 0.38, 8)), hatMat);
  aCrown.position.y = 0.4;
  andyHead.add(aHeadSphere, aEyeL, aEyeR, aHair, aBrim, aCrown);

  const andyArmL = new THREE.Group();
  andyArmL.position.set(-0.38, 0.58, 0);
  const aArmLMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 7)), coatMat);
  aArmLMesh.position.y = -0.26;
  andyArmL.add(aArmLMesh);

  const andyArmR = new THREE.Group();
  andyArmR.position.set(0.38, 0.58, 0);
  const aArmRMesh = aArmLMesh.clone();
  andyArmR.add(aArmRMesh);

  andyUpper.add(andyTorso, andyVest, andyScarf, andyHead, andyArmL, andyArmR);
  andyGroup.add(andyLegs, andyUpper);
  boatGroup.add(andyGroup);

  // --- Claire Rig (Seated on Bow Bench facing +Z toward Andy, with Iconic Blue Ribbon!) ---
  const claireGroup = new THREE.Group();
  claireGroup.position.set(-0.28, 0.68, -1.28);
  claireGroup.rotation.y = Math.PI; // Faces +Z (toward Andy!)
  const dressMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.78 }));
  const cardiganMat = track(new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.72 }));
  const claireHairMat = track(new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.78 }));
  const ribbonMat = track(
    new THREE.MeshStandardMaterial({
      color: '#60a5fa',
      emissive: '#38bdf8',
      emissiveIntensity: 0.55,
      roughness: 0.35,
    })
  );

  const claireSkirt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.42, 0.38, 9)),
    dressMat
  );
  claireSkirt.position.set(0, 0.14, -0.14);

  const claireUpper = new THREE.Group();
  claireUpper.position.set(0, 0.24, 0);
  const claireTorso = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.26, 0.25, 0.62, 8)),
    cardiganMat
  );
  claireTorso.position.y = 0.32;
  const claireCollar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.22, 0.06, 6, 12)),
    ribbonMat
  );
  claireCollar.rotation.x = Math.PI / 2;
  claireCollar.position.y = 0.63;

  const claireHead = new THREE.Group();
  claireHead.position.set(0, 0.89, 0);
  const cHeadSphere = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.275, 2)), skinMat);
  const cEyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 6, 6)), eyeMat);
  cEyeL.position.set(-0.095, 0.02, -0.24);
  const cEyeR = cEyeL.clone();
  cEyeR.position.x = 0.095;
  const cHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.295, 9, 9)), claireHairMat);
  cHairCap.position.set(0, 0.04, 0.06);
  const cHairBack = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.25, 0.31, 0.48, 8)),
    claireHairMat
  );
  cHairBack.position.set(0, -0.16, 0.16);
  cHairBack.rotation.x = 0.18;

  // Claire's Blue Ribbon tied in her hair (visual anchor echoed on Spawn Beach!)
  const ribbonKnot = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.11, 0)), ribbonMat);
  ribbonKnot.position.set(0.18, 0.18, 0.16);
  const ribbonTailL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.34, 0.05)), ribbonMat);
  ribbonTailL.position.set(0.14, 0.02, 0.24);
  ribbonTailL.rotation.z = 0.22;
  const ribbonTailR = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.3, 0.05)), ribbonMat);
  ribbonTailR.position.set(0.26, 0.04, 0.22);
  ribbonTailR.rotation.z = -0.35;

  claireHead.add(
    cHeadSphere,
    cEyeL,
    cEyeR,
    cHairCap,
    cHairBack,
    ribbonKnot,
    ribbonTailL,
    ribbonTailR
  );

  const claireArmL = new THREE.Group();
  claireArmL.position.set(-0.32, 0.54, 0);
  const cArmLMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.075, 0.068, 0.5, 7)),
    cardiganMat
  );
  cArmLMesh.position.y = -0.23;
  claireArmL.add(cArmLMesh);

  const claireArmR = new THREE.Group();
  claireArmR.position.set(0.32, 0.54, 0);
  const cArmRMesh = cArmLMesh.clone();
  claireArmR.add(cArmRMesh);

  claireUpper.add(claireTorso, claireCollar, claireHead, claireArmL, claireArmR);
  claireGroup.add(claireSkirt, claireUpper);
  boatGroup.add(claireGroup);

  // --- Playful Background Dolphins (Phase 1 peaceful picnic) ---
  const dolphinMat = track(
    new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.1 })
  );
  const dolphins: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const dg = new THREE.Group();
    const body = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.28, 1.25, 4, 8)), dolphinMat);
    body.rotation.x = Math.PI / 2;
    const fin = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 0.5, 4)), dolphinMat);
    fin.position.set(0, 0.36, -0.1);
    dg.add(body, fin);
    scene.add(dg);
    dolphins.push(dg);
  }

  // --- Storm Rain & Sea Spray Streaks (InstancedMesh) ---
  const RAIN_COUNT = 240;
  const rainGeo = track(new THREE.CylinderGeometry(0.022, 0.014, 1.9, 4));
  const rainMat = track(
    new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.0 })
  );
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
  rainMesh.frustumCulled = false;
  const rainSeeds: { x: number; y: number; z: number; spd: number }[] = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainSeeds.push({
      x: (Math.random() - 0.5) * 48,
      y: Math.random() * 26,
      z: (Math.random() - 0.5) * 48,
      spd: 22 + Math.random() * 14,
    });
  }
  scene.add(rainMesh);

  // --- Giant Towering Rogue Wave (Phase 3 climax!) ---
  const waveWallGroup = new THREE.Group();
  waveWallGroup.visible = false;
  const waveBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: '#0f4c5c',
      roughness: 0.25,
      metalness: 0.12,
      flatShading: true,
    })
  );
  const waveFoamMat = track(
    new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: '#7dd3fc',
      emissiveIntensity: 0.25,
      roughness: 0.65,
      flatShading: true,
    })
  );

  // Sculpted 3-tier towering curved wave wall
  const waveMain = new THREE.Mesh(
    track(new THREE.CylinderGeometry(11.5, 16.5, 110, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9)),
    waveBodyMat
  );
  waveMain.rotation.z = Math.PI / 2;
  waveMain.position.set(0, 4.5, 0);
  const waveCurl = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.2, 5.4, 108, 10)),
    waveBodyMat
  );
  waveCurl.rotation.z = Math.PI / 2;
  waveCurl.position.set(0, 13.5, 6.2);
  waveWallGroup.add(waveMain, waveCurl);

  const foamGeo = track(new THREE.IcosahedronGeometry(2.6, 1));
  for (let i = 0; i < 24; i++) {
    const f = new THREE.Mesh(foamGeo, waveFoamMat);
    const fx = -48 + (i / 23) * 96;
    const fy = 12.2 + Math.sin(i * 1.3) * 1.4;
    const fz = 7.6 + Math.cos(i * 0.9) * 1.2;
    f.position.set(fx, fy, fz);
    f.scale.set(1.4, 0.9 + (i % 3) * 0.35, 1.3);
    waveWallGroup.add(f);
  }
  waveWallGroup.position.set(0, -4, -95);
  scene.add(waveWallGroup);

  let crashed = false;
  let hitPlayer = false;

  const update = (t: number, dt: number): IntroSceneUpdateResult => {
    waterUniforms.uTime.value = t;

    // 3-Stage Timeline (max 24s):
    // 0..8.5s   : Calm sunny picnic boat & joking together
    // 8.5..16.5s: Storm clouds gather, wind & waves pick up
    // 16.5..24s : Giant rogue wave crashes over the boat
    const sceneIdx = t < 8.5 ? 0 : t < 16.5 ? 1 : 2;
    const storm = THREE.MathUtils.smoothstep(t, 7.0, 18.5);
    waterUniforms.uStorm.value = storm;

    // Sky & Fog Shift (Warm Sunny Afternoon -> Dramatic Tempest)
    skyUniforms.uTopColor.value.copy(_colA.set('#64b5f6')).lerp(_colB.set('#1e293b'), storm);
    skyUniforms.uMidColor.value.copy(_colA.set('#c7e6fb')).lerp(_colB.set('#334155'), storm);
    skyUniforms.uHorizonColor.value.copy(_colA.set('#ffe8c2')).lerp(_colB.set('#475569'), storm);
    skyUniforms.uSunStrength.value = 1.0 - storm * 0.92;

    _colC.copy(_colA.set('#d8eef9')).lerp(_colB.set('#2b3c4d'), storm);
    fog.color.copy(_colC);
    fog.density = THREE.MathUtils.lerp(0.0022, 0.0115, storm);
    (scene.background as THREE.Color).copy(_colC);

    waterUniforms.uDeepColor.value.copy(_colA.set('#1f9bb0')).lerp(_colB.set('#103042'), storm);
    waterUniforms.uCrestColor.value.copy(_colA.set('#d8f4fb')).lerp(_colB.set('#94a3b8'), storm);

    cloudMat.color.copy(_colA.set('#ffffff')).lerp(_colB.set('#475569'), storm);
    cloudMat.emissiveIntensity = THREE.MathUtils.lerp(0.2, 0.02, storm);

    // Subtle dramatic lightning pulse during storm climax
    const lightning =
      t > 14.5 && (Math.abs(t - 15.8) < 0.14 || Math.abs(t - 19.6) < 0.16) ? 1.8 : 0;
    hemiLight.intensity = THREE.MathUtils.lerp(1.35, 0.58, storm) + lightning * 0.6;
    keyLight.intensity = THREE.MathUtils.lerp(2.25, 0.72, storm) + lightning * 1.4;
    keyLight.color.copy(_colA.set('#ffefc2')).lerp(_colB.set('#94a3b8'), storm);

    // Clouds drift
    for (const c of clouds) {
      c.group.position.x += c.spd * (1 + storm * 2.2) * dt;
      if (c.group.position.x > 160) c.group.position.x = -160;
    }

    // Boat buoyant wave rocking
    const amp = THREE.MathUtils.lerp(0.26, 1.75, storm);
    const waveTilt = storm * 0.22;
    const boatY = Math.sin(t * 1.45) * 0.35 * amp;
    let boatPitch = Math.cos(t * 1.25) * (0.045 + waveTilt * 0.65);
    const boatRoll = Math.sin(t * 1.7) * (0.04 + waveTilt);

    if (t > 19.8) {
      const climbU = THREE.MathUtils.clamp((t - 19.8) / 2.2, 0, 1);
      boatPitch += climbU * 0.42;
    }
    boatGroup.position.set(0, boatY, 0);
    boatGroup.rotation.set(boatPitch, Math.sin(t * 0.5) * 0.08, boatRoll);

    // Character Expressive Acting: Happy Laughing Picnic -> Alarmed Bracing
    if (storm < 0.35) {
      // Calm joyful chatting & laughing!
      andyUpper.rotation.x = Math.sin(t * 2.2) * 0.07;
      andyHead.rotation.y = Math.sin(t * 1.5) * 0.18;
      andyHead.rotation.x = Math.sin(t * 4.4) * 0.06;
      andyArmL.rotation.set(-0.65 + Math.sin(t * 2.8) * 0.22, 0, 0.18);
      andyArmR.rotation.set(-0.55 + Math.cos(t * 3.1) * 0.25, 0, -0.2);

      claireUpper.rotation.x = Math.cos(t * 2.4) * 0.08;
      claireHead.rotation.y = -Math.sin(t * 1.6) * 0.2;
      claireHead.rotation.z = Math.sin(t * 2.6) * 0.09;
      claireArmL.rotation.set(-0.85 + Math.sin(t * 3.8) * 0.35, 0, 0.24);
      claireArmR.rotation.set(-0.45, 0, -0.15);
    } else {
      // Storm hits: holding boat rails & shielding against spray!
      const panicOsc = Math.sin(t * 7.2) * 0.05 * storm;
      andyUpper.rotation.x = THREE.MathUtils.lerp(andyUpper.rotation.x, -0.2 + panicOsc, 6 * dt);
      andyHead.rotation.y = THREE.MathUtils.lerp(andyHead.rotation.y, 0.15, 5 * dt);
      andyHead.rotation.x = THREE.MathUtils.lerp(andyHead.rotation.x, 0.22, 5 * dt);
      andyArmL.rotation.set(-0.95, 0, 0.35);
      andyArmR.rotation.set(-0.95, 0, -0.35);

      claireUpper.rotation.x = THREE.MathUtils.lerp(claireUpper.rotation.x, -0.24 + panicOsc, 6 * dt);
      claireHead.rotation.y = THREE.MathUtils.lerp(claireHead.rotation.y, -0.18, 5 * dt);
      claireHead.rotation.x = THREE.MathUtils.lerp(claireHead.rotation.x, 0.2, 5 * dt);
      claireArmL.rotation.set(-1.35, 0, 0.25); // clutching ribbon/hair!
      claireArmR.rotation.set(-0.8, 0, -0.38);
    }
    ribbonTailL.rotation.x = 0.25 + storm * 0.75 + Math.sin(t * (3.5 + storm * 12)) * 0.28;
    ribbonTailR.rotation.x = 0.3 + storm * 0.8 + Math.cos(t * (3.9 + storm * 12)) * 0.3;

    // Dolphins leap playfully during Phase 1, then dive deep before storm
    dolphins.forEach((dg, idx) => {
      const visible = t < 9.5;
      dg.visible = visible;
      if (visible) {
        const ang = t * 0.65 + idx * 1.4;
        const r = 11 + idx * 3.5;
        const dx = (idx === 0 ? -9 : 10) + Math.cos(ang) * r * 0.35;
        const dz = -6 + Math.sin(ang) * r * 0.5;
        const arc = Math.sin(t * 2.6 + idx * 2.1);
        dg.position.set(dx, -0.55 + Math.max(-1.2, arc * 1.9), dz);
        dg.rotation.y = Math.cos(ang) * 0.45;
        dg.rotation.x = Math.cos(t * 2.6 + idx * 2.1) * 0.55;
      }
    });

    // Storm Rain Streaks
    const rainVis = storm > 0.25;
    rainMesh.visible = rainVis;
    if (rainVis) {
      rainMat.opacity = (storm - 0.25) * 0.62;
      _euler.set(0.28, 0, 0.14);
      _quat.setFromEuler(_euler);
      _scale.set(1, 1 + storm * 0.6, 1);
      for (let i = 0; i < RAIN_COUNT; i++) {
        const rs = rainSeeds[i];
        const fallY = ((rs.y - t * rs.spd) % 26 + 26) % 26 - 1;
        const driftX = ((rs.x - t * 6.5) % 48 + 72) % 48 - 24;
        _pos.set(driftX, fallY, rs.z);
        _mat4.compose(_pos, _quat, _scale);
        rainMesh.setMatrixAt(i, _mat4);
      }
      rainMesh.instanceMatrix.needsUpdate = true;
    }

    // Giant Rogue Wave Surge (t = 16.5s .. 24.0s)
    let waveCrashNow = false;
    let waveHitPlayerNow = false;
    if (t >= 16.2) {
      waveWallGroup.visible = true;
      const u = THREE.MathUtils.clamp((t - 16.2) / 7.2, 0, 1);
      const ease = u * u * (1.55 - 0.55 * u);
      const wz = THREE.MathUtils.lerp(-92, 10.5, ease);
      const wy = THREE.MathUtils.lerp(-3.5, 2.2, Math.min(1, u * 1.25));
      waveWallGroup.position.set(0, wy, wz);
      waveWallGroup.scale.set(1, THREE.MathUtils.lerp(0.65, 1.48, u), THREE.MathUtils.lerp(0.7, 1.35, u));

      if (!crashed && wz >= -18.0) {
        crashed = true;
        waveCrashNow = true;
      }
      if (!hitPlayer && wz >= -9.5) {
        hitPlayer = true;
        waveHitPlayerNow = true;
      }
    } else {
      waveWallGroup.visible = false;
    }

    // Cinematic Camera Choreography
    if (t < 8.5) {
      // Phase 1: Warm close-medium side orbit capturing Andy & Claire + picnic blanket + sparkling sea
      const u = t / 8.5;
      const ang = THREE.MathUtils.lerp(0.72, 1.22, u);
      const dist = THREE.MathUtils.lerp(7.6, 5.4, u);
      camera.position.set(
        Math.sin(ang) * dist,
        THREE.MathUtils.lerp(3.2, 2.35, u) + boatY * 0.4,
        Math.cos(ang) * dist * 0.85
      );
      camera.lookAt(0, 1.35 + boatY * 0.5, -0.15);
    } else if (t < 16.5) {
      // Phase 2: Pull wider & slightly low over rolling swells as storm clouds & rain roll in
      const u = (t - 8.5) / 8.0;
      camera.position.set(
        THREE.MathUtils.lerp(5.0, -5.6, u),
        THREE.MathUtils.lerp(2.4, 3.6, u) + boatY * 0.5,
        THREE.MathUtils.lerp(2.5, 7.8, u)
      );
      camera.lookAt(0, 1.7 + boatY * 0.35, -3.5 * u);
    } else {
      // Phase 3: Dramatic low-angle over-the-stern shot watching the giant rogue wave tower & slam!
      const u = Math.min(1, (t - 16.5) / 7.5);
      camera.position.set(
        THREE.MathUtils.lerp(-4.6, 1.8, u),
        THREE.MathUtils.lerp(3.2, 2.5, u) + boatY * 0.6,
        THREE.MathUtils.lerp(7.6, 8.8, u)
      );
      camera.lookAt(0, THREE.MathUtils.lerp(2.4, 6.2, u), THREE.MathUtils.lerp(-6, -14, u));
    }

    const shakeAmount = storm * 0.14 + (t > 21.4 ? 0.55 : 0);
    if (shakeAmount > 0.01) {
      const s = shakeAmount * 0.28;
      camera.position.x += Math.sin(t * 39) * s;
      camera.position.y += Math.cos(t * 47) * s * 0.8;
    }

    return { sceneIdx, waveCrashNow, waveHitPlayerNow, shakeAmount };
  };

  const dispose = () => {
    for (const d of disposables) {
      d.dispose();
    }
  };

  return { scene, camera, update, dispose };
}
