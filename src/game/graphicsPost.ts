import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ResolvedQuality } from '../systems/qualityGovernor';

/**
 * Post-processing pipeline adapted from The 5 Sleeves (Three.js) graphicsPost.ts:
 * - Subtle UnrealBloomPass for Soul Lanterns, Sleeve glow, and Spirit Tower
 * - Night horror color-grade ShaderPass (cool shadows, warm highlights, soft vignette)
 * - Safely bypassed on software WebGL, Low quality tier, or Flashing Reduction mode
 */

const NightGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uSaturation: { value: 1.06 },
    uContrast: { value: 1.05 },
    uVignette: { value: 0.22 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      col = (col - 0.5) * uContrast + 0.5;
      // Subtle warm highlight / cool moonlit shadow split
      col += vec3(0.025, 0.01, -0.02) * smoothstep(0.5, 1.0, luma);
      col += vec3(-0.01, 0.005, 0.028) * (1.0 - smoothstep(0.0, 0.45, luma));
      vec2 centred = vUv - 0.5;
      float vig = 1.0 - dot(centred, centred) * uVignette * 2.1;
      col *= clamp(vig, 0.68, 1.0);
      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

export class GraphicsPostPipeline {
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private gradePass: ShaderPass;
  private active = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number
  ) {
    this.composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, width), Math.max(1, height)),
      0.34,
      0.45,
      0.78
    );
    this.gradePass = new ShaderPass(NightGradeShader);
    const outputPass = new OutputPass();

    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(outputPass);
  }

  public setSize(width: number, height: number, pixelRatio: number): void {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(Math.max(1, width), Math.max(1, height));
  }

  public configure(
    tier: ResolvedQuality,
    isSoftwareGl: boolean,
    flashingReduction: boolean
  ): void {
    if (isSoftwareGl || tier === 'low' || flashingReduction) {
      this.active = false;
      return;
    }
    this.active = true;
    this.bloomPass.enabled = tier === 'high';
    this.bloomPass.strength = tier === 'high' ? 0.36 : 0.22;
    this.gradePass.enabled = true;
  }

  public render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.active) {
      renderer.render(scene, camera);
      return;
    }
    this.composer.render();
  }

  public dispose(): void {
    this.bloomPass.dispose();
    this.composer.dispose();
  }
}
