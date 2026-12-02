import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { AreaId, DEFAULT_POST_PROCESS_SETTINGS, PostProcessSettings } from './types';

export interface AtmosphereTargetState {
  areaId: AreaId;
  isInsideCave: boolean;
  isUnderwater: boolean;
  isDialogOrCutscene: boolean;
  endingCompleted: boolean;
  oxygen: number; // 0..100
  shockSpike: number; // 0..1 subtle trauma vignette flash
  bloomBoost: number; // 0..1 subtle bloom boost on rare discoveries
}

const AtmospherePolishingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uExposure: { value: 0.98 },
    uContrast: { value: 1.03 },
    uSaturation: { value: 1.05 },
    uTemperature: { value: 0.03 },
    uTint: { value: 0.0 },
    uShadowTint: { value: new THREE.Color('#2a4a63') },
    uHighlightTint: { value: new THREE.Color('#fff6e0') },
    uSplitStrength: { value: 0.06 },
    uVignetteIntensity: { value: 0.09 },
    uVignetteSmoothness: { value: 0.56 },
    uVignetteColor: { value: new THREE.Color('#0e1c2b') },
    uChromatic: { value: 0.0 },
    uLensDistort: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uExposure;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uTemperature;
    uniform float uTint;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uSplitStrength;
    uniform float uVignetteIntensity;
    uniform float uVignetteSmoothness;
    uniform vec3 uVignetteColor;
    uniform float uChromatic;
    uniform float uLensDistort;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      vec2 baseUv = clamp(0.5 + centered * (1.0 + uLensDistort * r2), 0.001, 0.999);
      vec2 caOffset = centered * (uChromatic * 0.012);
      vec3 col;
      if (uChromatic > 0.0005) {
        col.r = texture2D(tDiffuse, clamp(baseUv + caOffset, 0.001, 0.999)).r;
        col.g = texture2D(tDiffuse, baseUv).g;
        col.b = texture2D(tDiffuse, clamp(baseUv - caOffset, 0.001, 0.999)).b;
      } else {
        col = texture2D(tDiffuse, baseUv).rgb;
      }

      // 1. White Balance (Temperature & Tint)
      col.r *= 1.0 + uTemperature * 0.14 + uTint * 0.05;
      col.g *= 1.0 + uTemperature * 0.02 - uTint * 0.07;
      col.b *= 1.0 - uTemperature * 0.14 + uTint * 0.05;

      // 2. Color Adjustments (Exposure, Contrast, Saturation)
      col *= uExposure;
      col = (col - 0.5) * uContrast + 0.5;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // 3. Split Toning (Shadows / Highlights)
      float shadowMask = 1.0 - smoothstep(0.06, 0.48, luma);
      float highlightMask = smoothstep(0.52, 0.96, luma);
      col = mix(col, mix(col, col * uShadowTint * 1.15, 0.65), shadowMask * uSplitStrength);
      col = mix(col, mix(col, col * uHighlightTint, 0.55), highlightMask * uSplitStrength);

      // 4. Vignette
      float d = length((vUv - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0));
      float vig = smoothstep(0.92 - uVignetteSmoothness * 0.35, 0.3, d);
      col = mix(mix(col, uVignetteColor, clamp(uVignetteIntensity, 0.0, 0.8)), col, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export class AtmospherePostPipeline {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private width: number;
  private height: number;
  private pixelRatio = 1;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private polishPass: ShaderPass | null = null;
  private enabled = false;
  private isSoftwareGl: boolean;
  private config: PostProcessSettings = { ...DEFAULT_POST_PROCESS_SETTINGS };

  private targetShadowColor = new THREE.Color('#2a4a63');
  private targetHighlightColor = new THREE.Color('#fff6e0');
  private targetVignetteColor = new THREE.Color('#0e1c2b');
  private tmpColor = new THREE.Color();

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    isSoftwareGl: boolean
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.pixelRatio = renderer.getPixelRatio();
    this.isSoftwareGl = isSoftwareGl;
    // Lazy initialization: do NOT allocate HalfFloat RenderTarget or compile Bloom shaders
    // unless the user enables Post-Processing in Settings.
  }

  private ensureInitialized(): void {
    if (this.isSoftwareGl || this.composer) return;

    const rt = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.HalfFloatType,
      samples: 0,
    });
    const composer = new EffectComposer(this.renderer, rt);
    composer.setPixelRatio(this.pixelRatio);
    composer.setSize(this.width, this.height);

    const renderPass = new RenderPass(this.scene, this.camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(this.width / 2)),
        Math.max(1, Math.floor(this.height / 2))
      ),
      this.config.bloomStrength,
      this.config.bloomRadius,
      this.config.bloomThreshold
    );
    bloomPass.enabled = this.config.bloomEnabled;
    composer.addPass(bloomPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const polishPass = new ShaderPass(AtmospherePolishingShader);
    polishPass.uniforms.uResolution.value.set(this.width, this.height);
    polishPass.uniforms.uExposure.value = this.config.exposure;
    polishPass.uniforms.uContrast.value = this.config.contrast;
    polishPass.uniforms.uSaturation.value = this.config.saturation;
    polishPass.uniforms.uTemperature.value = this.config.temperature;
    polishPass.uniforms.uTint.value = this.config.tint;
    polishPass.uniforms.uSplitStrength.value = this.config.splitStrength;
    polishPass.uniforms.uVignetteIntensity.value = this.config.vignetteIntensity;
    polishPass.uniforms.uVignetteSmoothness.value = this.config.vignetteSmoothness;
    (polishPass.uniforms.uShadowTint.value as THREE.Color).set(this.config.shadowTint);
    (polishPass.uniforms.uHighlightTint.value as THREE.Color).set(this.config.highlightTint);
    (polishPass.uniforms.uVignetteColor.value as THREE.Color).set(this.config.vignetteColor);
    composer.addPass(polishPass);

    this.composer = composer;
    this.bloomPass = bloomPass;
    this.polishPass = polishPass;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled && !this.isSoftwareGl;
    if (this.enabled) {
      this.ensureInitialized();
    }
  }

  public setConfig(next: PostProcessSettings): void {
    this.config = { ...next };
  }

  public update(dt: number, elapsed: number, state: AtmosphereTargetState): void {
    if (!this.enabled || this.isSoftwareGl) return;
    this.ensureInitialized();
    if (!this.composer || !this.bloomPass || !this.polishPass) return;

    const u = this.polishPass.uniforms;
    const cfg = this.config;

    let targetBloom = cfg.bloomEnabled ? cfg.bloomStrength : 0;
    let targetBloomThreshold = cfg.bloomThreshold;
    const targetExposure = cfg.exposure;
    let targetContrast = cfg.contrast;
    let targetSaturation = cfg.saturation;
    let targetTemp = cfg.temperature;
    let targetTint = cfg.tint;
    let targetSplit = cfg.splitStrength;
    let targetVigInt = cfg.vignetteIntensity;
    let targetVigSmooth = cfg.vignetteSmoothness;

    this.targetShadowColor.set(cfg.shadowTint || '#2a4a63');
    this.targetHighlightColor.set(cfg.highlightTint || '#fff6e0');
    this.targetVignetteColor.set(cfg.vignetteColor || '#0e1c2b');

    if (cfg.biomeAutoTint) {
      if (state.isInsideCave) {
        if (cfg.bloomEnabled) targetBloom += 0.06;
        targetBloomThreshold -= 0.22;
        targetContrast += 0.03;
        targetTemp -= 0.1;
        targetSplit += 0.05;
        targetVigInt += 0.22;
        targetVigSmooth -= 0.08;
        this.targetShadowColor.lerp(this.tmpColor.set('#182036'), 0.65);
        this.targetHighlightColor.lerp(this.tmpColor.set('#ffe3b3'), 0.6);
        this.targetVignetteColor.lerp(this.tmpColor.set('#03050a'), 0.75);
      } else if (state.isUnderwater) {
        if (cfg.bloomEnabled) targetBloom += 0.04;
        targetBloomThreshold -= 0.18;
        targetTemp -= 0.12;
        targetTint -= 0.02;
        targetSplit += 0.06;
        targetVigInt += 0.1;
        this.targetShadowColor.lerp(this.tmpColor.set('#103c52'), 0.6);
        this.targetHighlightColor.lerp(this.tmpColor.set('#fecaca'), 0.45);
        this.targetVignetteColor.lerp(this.tmpColor.set('#061b26'), 0.65);
      } else if (state.areaId === 2) {
        targetTemp -= 0.02;
        targetSaturation += 0.02;
        this.targetShadowColor.lerp(this.tmpColor.set('#22536b'), 0.45);
      } else if (state.areaId === 3) {
        targetTemp -= 0.05;
        targetVigInt += 0.02;
        this.targetShadowColor.lerp(this.tmpColor.set('#1d443f'), 0.5);
      } else if (state.areaId === 5) {
        if (state.endingCompleted) {
          if (cfg.bloomEnabled) targetBloom += 0.07;
          targetBloomThreshold -= 0.2;
          targetSaturation += 0.04;
          this.targetShadowColor.lerp(this.tmpColor.set('#164e63'), 0.55);
          this.targetHighlightColor.lerp(this.tmpColor.set('#e0f2fe'), 0.55);
        } else {
          if (cfg.bloomEnabled) targetBloom += 0.05;
          targetBloomThreshold -= 0.16;
          targetTemp += 0.03;
          targetSplit += 0.04;
          targetVigInt += 0.04;
          this.targetShadowColor.lerp(this.tmpColor.set('#471923'), 0.5);
          this.targetHighlightColor.lerp(this.tmpColor.set('#fde68a'), 0.45);
        }
      }
    }

    if (state.isUnderwater && state.oxygen < 30) {
      const lowPulse = (1 - state.oxygen / 30) * (0.65 + 0.35 * Math.sin(elapsed * 5.5));
      targetVigInt += lowPulse * 0.22;
      this.targetVignetteColor.lerp(this.tmpColor.set('#6b111c'), 0.8);
    }

    if (state.isDialogOrCutscene) {
      targetVigInt = Math.max(targetVigInt, cfg.vignetteIntensity + 0.05);
    }
    if (state.shockSpike > 0.001) {
      targetVigInt += state.shockSpike * 0.14;
    }
    if (cfg.bloomEnabled && state.bloomBoost > 0.001) {
      targetBloom += state.bloomBoost * 0.14;
    }

    targetBloom = THREE.MathUtils.clamp(targetBloom, 0, 1.5);
    targetBloomThreshold = THREE.MathUtils.clamp(targetBloomThreshold, 0.3, 2.2);
    targetVigInt = THREE.MathUtils.clamp(targetVigInt, 0, 0.78);
    targetVigSmooth = THREE.MathUtils.clamp(targetVigSmooth, 0.05, 1.0);

    const k = 7.5;
    this.bloomPass.enabled =
      cfg.bloomEnabled && (targetBloom > 0.002 || this.bloomPass.strength > 0.002);
    this.bloomPass.strength = THREE.MathUtils.damp(this.bloomPass.strength, targetBloom, k, dt);
    this.bloomPass.radius = THREE.MathUtils.damp(this.bloomPass.radius, cfg.bloomRadius, k, dt);
    this.bloomPass.threshold = THREE.MathUtils.damp(
      this.bloomPass.threshold,
      targetBloomThreshold,
      k,
      dt
    );

    u.uExposure.value = THREE.MathUtils.damp(u.uExposure.value, targetExposure, k, dt);
    u.uContrast.value = THREE.MathUtils.damp(u.uContrast.value, targetContrast, k, dt);
    u.uSaturation.value = THREE.MathUtils.damp(u.uSaturation.value, targetSaturation, k, dt);
    u.uTemperature.value = THREE.MathUtils.damp(u.uTemperature.value, targetTemp, k, dt);
    u.uTint.value = THREE.MathUtils.damp(u.uTint.value, targetTint, k, dt);
    u.uSplitStrength.value = THREE.MathUtils.damp(u.uSplitStrength.value, targetSplit, k, dt);
    u.uVignetteIntensity.value = THREE.MathUtils.damp(
      u.uVignetteIntensity.value,
      targetVigInt,
      k + 2,
      dt
    );
    u.uVignetteSmoothness.value = THREE.MathUtils.damp(
      u.uVignetteSmoothness.value,
      targetVigSmooth,
      k,
      dt
    );

    const targetChromatic =
      state.shockSpike * 0.85 + (state.isUnderwater && state.oxygen < 30 ? 0.32 : 0.0);
    const targetLensDistort =
      (state.isUnderwater ? -0.14 : 0.0) - state.shockSpike * 0.22;
    u.uChromatic.value = THREE.MathUtils.damp(u.uChromatic.value, targetChromatic, 14, dt);
    u.uLensDistort.value = THREE.MathUtils.damp(u.uLensDistort.value, targetLensDistort, 12, dt);

    const colStep = 1 - Math.exp(-7 * dt);
    (u.uShadowTint.value as THREE.Color).lerp(this.targetShadowColor, colStep);
    (u.uHighlightTint.value as THREE.Color).lerp(this.targetHighlightColor, colStep);
    (u.uVignetteColor.value as THREE.Color).lerp(this.targetVignetteColor, colStep);
  }

  public render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    if (this.isSoftwareGl || !this.composer || !this.enabled) {
      renderer.render(scene, camera);
      return;
    }
    this.composer.render();
  }

  public setSize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.pixelRatio = pixelRatio;
    if (!this.composer || !this.bloomPass || !this.polishPass) return;
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.bloomPass.resolution.set(
      Math.max(1, Math.floor(this.width / 2)),
      Math.max(1, Math.floor(this.height / 2))
    );
    this.polishPass.uniforms.uResolution.value.set(this.width, this.height);
  }

  public dispose(): void {
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.polishPass = null;
  }
}
