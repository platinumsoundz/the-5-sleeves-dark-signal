import { FpsTarget, QualityTier } from '../types/game';

/**
 * Software WebGL detection (SwiftShader, llvmpipe, WARP) and dynamic quality governor.
 * Steps quality down/up with hysteresis when QualityTier === 'auto'.
 */
export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export type ResolvedQuality = 'high' | 'balanced' | 'low';

export interface QualityProfile {
  tier: ResolvedQuality;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  pixelRatioCap: number;
  grassDensity: number; // 0.35 .. 1.0
  particleDensity: number; // 0.35 .. 1.0
  fogMultiplier: number;
}

export const QUALITY_PROFILES: Record<ResolvedQuality, QualityProfile> = {
  high: {
    tier: 'high',
    shadowsEnabled: true,
    shadowMapSize: 1024,
    pixelRatioCap: 2.0,
    grassDensity: 1.0,
    particleDensity: 1.0,
    fogMultiplier: 1.0,
  },
  balanced: {
    tier: 'balanced',
    shadowsEnabled: true,
    shadowMapSize: 512,
    pixelRatioCap: 1.5,
    grassDensity: 0.72,
    particleDensity: 0.7,
    fogMultiplier: 1.0,
  },
  low: {
    tier: 'low',
    shadowsEnabled: false,
    shadowMapSize: 512,
    pixelRatioCap: 1.0,
    grassDensity: 0.4,
    particleDensity: 0.4,
    fogMultiplier: 1.15,
  },
};

export class QualityGovernor {
  public readonly isSoftwareGl: boolean;
  private currentResolved: ResolvedQuality = 'balanced';
  private emaFrameMs = 16.6;
  private sampleWindow = 0;
  private badFrames = 0;
  private goodFrames = 0;
  private lastFps = 60;
  private fpsAccumTime = 0;
  private fpsAccumFrames = 0;

  constructor(isSoftwareGl: boolean) {
    this.isSoftwareGl = isSoftwareGl;
    this.currentResolved = isSoftwareGl ? 'low' : 'balanced';
  }

  public recordFrame(dtSeconds: number, configuredTier: QualityTier, fpsTarget: FpsTarget): ResolvedQuality {
    const ms = Math.min(200, Math.max(1, dtSeconds * 1000));
    this.emaFrameMs = this.emaFrameMs * 0.9 + ms * 0.1;

    this.fpsAccumTime += dtSeconds;
    this.fpsAccumFrames += 1;
    if (this.fpsAccumTime >= 0.4) {
      this.lastFps = Math.round(this.fpsAccumFrames / this.fpsAccumTime);
      this.fpsAccumTime = 0;
      this.fpsAccumFrames = 0;
    }

    if (configuredTier !== 'auto') {
      this.currentResolved = configuredTier;
      return this.currentResolved;
    }

    if (this.isSoftwareGl) {
      this.currentResolved = 'low';
      return 'low';
    }

    const budgetMs = fpsTarget === 0 ? 16.7 : 1000 / fpsTarget;
    this.sampleWindow += dtSeconds;

    if (ms > budgetMs * 1.35) {
      this.badFrames += 1;
      this.goodFrames = Math.max(0, this.goodFrames - 1);
    } else if (ms < budgetMs * 0.82) {
      this.goodFrames += 1;
      this.badFrames = Math.max(0, this.badFrames - 1);
    }

    if (this.sampleWindow >= 2.2) {
      if (this.badFrames >= 25) {
        if (this.currentResolved === 'high') this.currentResolved = 'balanced';
        else if (this.currentResolved === 'balanced') this.currentResolved = 'low';
        this.badFrames = 0;
        this.goodFrames = 0;
      } else if (this.goodFrames >= 60) {
        if (this.currentResolved === 'low') this.currentResolved = 'balanced';
        else if (this.currentResolved === 'balanced') this.currentResolved = 'high';
        this.goodFrames = 0;
        this.badFrames = 0;
      }
      this.sampleWindow = 0;
    }

    return this.currentResolved;
  }

  public getProfile(configuredTier: QualityTier): QualityProfile {
    const resolved: ResolvedQuality =
      configuredTier === 'auto' ? this.currentResolved : configuredTier;
    return QUALITY_PROFILES[resolved];
  }

  public getStats(): { fps: number; frameMs: number; tier: ResolvedQuality } {
    return {
      fps: this.lastFps,
      frameMs: Math.round(this.emaFrameMs * 10) / 10,
      tier: this.currentResolved,
    };
  }
}
