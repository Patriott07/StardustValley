import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { AreaId } from './types';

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

/**
 * Lightweight, cozy-first Atmosphere Polishing Pass:
 * - Clean Color Adjustments (Exposure / Contrast / Saturation)
 * - Gentle White Balance (Temperature / Tint)
 * - Soft Split Toning (Shadows / Highlights)
 * - Subtle Edge Vignette (stronger only inside dark cave or low-oxygen alert)
 * Intentionally omits Grain, Lens Distortion, Chromatic Aberration, and Edge Blur
 * so stylized low-poly visuals stay razor-sharp and comfortable to play.
 */
const AtmospherePolishingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uExposure: { value: 0.98 },
    uContrast: { value: 1.03 },
    uSaturation: { value: 1.05 },
    uTemperature: { value: 0.03 },
    uTint: { value: 0.0 },
    uShadowTint: { value: new THREE.Color('#27475e') },
    uHighlightTint: { value: new THREE.Color('#fff4dc') },
    uSplitStrength: { value: 0.07 },
    uVignetteIntensity: { value: 0.1 },
    uVignetteSmoothness: { value: 0.56 },
    uVignetteColor: { value: new THREE.Color('#0c1724') },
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
    varying vec2 vUv;

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // 1. Subtle White Balance
      col.r *= 1.0 + uTemperature * 0.09 + uTint * 0.03;
      col.g *= 1.0 + uTemperature * 0.02 - uTint * 0.04;
      col.b *= 1.0 - uTemperature * 0.09 + uTint * 0.03;

      // 2. Clean Color Adjustments (Exposure, Contrast, Saturation)
      col *= uExposure;
      col = (col - 0.5) * uContrast + 0.5;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // 3. Soft Split Toning (non-destructive blend without blowing out highlights)
      float shadowMask = 1.0 - smoothstep(0.06, 0.48, luma);
      float highlightMask = smoothstep(0.52, 0.96, luma);
      col = mix(col, mix(col, col * uShadowTint * 1.15, 0.65), shadowMask * uSplitStrength);
      col = mix(col, mix(col, col * uHighlightTint, 0.55), highlightMask * uSplitStrength);

      // 4. Gentle Vignette
      float d = length((vUv - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0));
      float vig = smoothstep(0.92 - uVignetteSmoothness * 0.35, 0.3, d);
      col = mix(mix(col, uVignetteColor, clamp(uVignetteIntensity, 0.0, 0.72)), col, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export class AtmospherePostPipeline {
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private polishPass: ShaderPass | null = null;
  private enabled = true;
  private isSoftwareGl: boolean;

  private targetShadowColor = new THREE.Color('#27475e');
  private targetHighlightColor = new THREE.Color('#fff4dc');
  private targetVignetteColor = new THREE.Color('#0c1724');

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    isSoftwareGl: boolean
  ) {
    this.isSoftwareGl = isSoftwareGl;
    if (isSoftwareGl) {
      return;
    }

    const rt = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      type: THREE.HalfFloatType,
      samples: 0,
    });
    const composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    // High-threshold selective bloom: threshold 1.45 skips bright sand, cottages, and sky,
    // giving ONLY true glowing emissives (lanterns, Grand Tree cracks, runes, chests) a delicate halo.
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
      0.16,
      0.32,
      1.45
    );
    composer.addPass(bloomPass);

    // ACESFilmic Tonemapping + sRGB Output
    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    // Subtle Cozy Color Polish Pass
    const polishPass = new ShaderPass(AtmospherePolishingShader);
    polishPass.uniforms.uResolution.value.set(width, height);
    composer.addPass(polishPass);

    this.composer = composer;
    this.bloomPass = bloomPass;
    this.polishPass = polishPass;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public update(dt: number, elapsed: number, state: AtmosphereTargetState): void {
    if (!this.composer || !this.bloomPass || !this.polishPass || !this.enabled) return;

    const u = this.polishPass.uniforms;

    // Area 1 Default: Bright, clean, comfortable daytime cozy island
    let targetBloom = 0.14;
    let targetBloomThreshold = 1.45;
    let targetExposure = 0.98;
    let targetContrast = 1.03;
    let targetSaturation = 1.05;
    let targetTemp = 0.03;
    let targetTint = 0.0;
    let targetSplit = 0.06;
    let targetVigInt = 0.09;
    let targetVigSmooth = 0.56;

    this.targetShadowColor.set('#2a4a63');
    this.targetHighlightColor.set('#fff6e0');
    this.targetVignetteColor.set('#0e1c2b');

    if (state.isInsideCave) {
      // Area 3 Cave: Crisp dark rock + warm torchlight glow
      targetBloom = 0.22;
      targetBloomThreshold = 1.18;
      targetExposure = 0.98;
      targetContrast = 1.06;
      targetSaturation = 1.02;
      targetTemp = -0.09;
      targetSplit = 0.12;
      targetVigInt = 0.34;
      targetVigSmooth = 0.46;
      this.targetShadowColor.set('#182036');
      this.targetHighlightColor.set('#ffe3b3');
      this.targetVignetteColor.set('#03050a');
    } else if (state.isUnderwater) {
      // Area 4 Underwater: Clear cool turquoise depth + crimson vein glow
      targetBloom = 0.2;
      targetBloomThreshold = 1.22;
      targetExposure = 0.97;
      targetContrast = 1.04;
      targetSaturation = 1.08;
      targetTemp = -0.12;
      targetTint = -0.02;
      targetSplit = 0.14;
      targetVigInt = 0.2;
      targetVigSmooth = 0.5;
      this.targetShadowColor.set('#103c52');
      this.targetHighlightColor.set('#fecaca');
      this.targetVignetteColor.set('#061b26');

      if (state.oxygen < 30) {
        const lowPulse = (1 - state.oxygen / 30) * (0.65 + 0.35 * Math.sin(elapsed * 5.5));
        targetVigInt += lowPulse * 0.22;
        this.targetVignetteColor.set('#6b111c');
      }
    } else if (state.areaId === 2) {
      // Area 2 Open Sea: Fresh airy sea clarity
      targetBloom = 0.14;
      targetExposure = 0.98;
      targetContrast = 1.03;
      targetSaturation = 1.06;
      targetTemp = 0.0;
      targetVigInt = 0.08;
      this.targetShadowColor.set('#22536b');
      this.targetHighlightColor.set('#fff8e6');
    } else if (state.areaId === 3) {
      // Area 3 Forest: Calm emerald woodland
      targetBloom = 0.15;
      targetExposure = 0.97;
      targetContrast = 1.04;
      targetSaturation = 1.06;
      targetTemp = -0.04;
      targetVigInt = 0.12;
      this.targetShadowColor.set('#1d443f');
      this.targetHighlightColor.set('#feebc8');
    } else if (state.areaId === 5) {
      if (state.endingCompleted) {
        // Sacred Blue Liberation Finale
        targetBloom = 0.24;
        targetBloomThreshold = 1.22;
        targetExposure = 1.0;
        targetContrast = 1.04;
        targetSaturation = 1.09;
        targetTemp = 0.02;
        targetVigInt = 0.1;
        this.targetShadowColor.set('#164e63');
        this.targetHighlightColor.set('#e0f2fe');
      } else {
        // Sacred Crimson Grand Tree
        targetBloom = 0.21;
        targetBloomThreshold = 1.26;
        targetExposure = 0.98;
        targetContrast = 1.05;
        targetSaturation = 1.08;
        targetTemp = 0.06;
        targetSplit = 0.1;
        targetVigInt = 0.14;
        this.targetShadowColor.set('#471923');
        this.targetHighlightColor.set('#fde68a');
      }
    }

    if (state.isDialogOrCutscene) {
      targetVigInt = Math.max(targetVigInt, 0.16);
    }

    if (state.shockSpike > 0.001) {
      targetVigInt += state.shockSpike * 0.14;
    }
    if (state.bloomBoost > 0.001) {
      targetBloom += state.bloomBoost * 0.14;
    }

    const k = 5.5;
    this.bloomPass.strength = THREE.MathUtils.damp(this.bloomPass.strength, targetBloom, k, dt);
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

    const colStep = 1 - Math.exp(-5 * dt);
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
    if (!this.composer || !this.bloomPass || !this.polishPass) return;
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
    this.polishPass.uniforms.uResolution.value.set(width, height);
  }

  public dispose(): void {
    this.bloomPass?.dispose();
    this.composer?.dispose();
  }
}
