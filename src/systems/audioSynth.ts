import { ElementType, GameSettings, KaelState, KaelVoiceLine } from '../types/game';

/**
 * Pure WebAudio Procedural Synthesizer — zero external audio files.
 * Manages master/music/heartbeat/voice/sfx gain buses, mono toggle, music ducking,
 * pause silencing, ambient drones ("Sakura Haze" mood for haven/menu,
 * "Darkness Awaits" mood for night/hunt), wind gusts, windmill creak, frogs,
 * Kael formant-filtered whispers, heartbeat, footsteps, and ability effects.
 */
export class AudioSynth {
  private ctx: AudioContext | null = null;
  private masterGain!: GainNode;
  private musicGain!: GainNode;
  private heartbeatGain!: GainNode;
  private voiceGain!: GainNode;
  private sfxGain!: GainNode;
  private mergerNode: ChannelMergerNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private initialized = false;
  private paused = false;
  private currentMood: 'none' | 'menu' | 'night' | 'haven' = 'none';

  // Continuous ambience nodes
  private padOscs: OscillatorNode[] = [];
  private padGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private heartbeatTimer = 0;
  private frogTimer = 3;
  private millCreakTimer = 5;
  private duckFactor = 1.0;
  private lastSettings: GameSettings | null = null;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.heartbeatGain = this.ctx.createGain();
    this.voiceGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.heartbeatGain.connect(this.masterGain);
    this.voiceGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 2s filtered white noise buffer
    const sr = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.initialized = true;
    if (this.lastSettings) {
      this.applySettings(this.lastSettings);
    }
    if (this.currentMood !== 'none') {
      const m = this.currentMood;
      this.currentMood = 'none';
      this.setMood(m);
    }
  }

  public applySettings(s: GameSettings): void {
    this.lastSettings = s;
    if (!this.initialized || !this.ctx) return;

    const t = this.ctx.currentTime;
    const mVol = s.muted ? 0 : s.masterVolume;
    this.masterGain.gain.setTargetAtTime(mVol, t, 0.04);

    const worldScale = this.paused ? 0.0001 : 1.0;
    this.musicGain.gain.setTargetAtTime(s.musicVolume * this.duckFactor * worldScale, t, 0.08);
    this.heartbeatGain.gain.setTargetAtTime(s.heartbeatVolume * worldScale, t, 0.05);
    this.voiceGain.gain.setTargetAtTime(s.voiceVolume * worldScale, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(s.sfxVolume, t, 0.04);

    this.masterGain.channelCountMode = s.monoAudio ? 'explicit' : 'max';
    this.masterGain.channelCount = s.monoAudio ? 1 : 2;
    void this.mergerNode;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.lastSettings) this.applySettings(this.lastSettings);
  }

  public setMood(mood: 'none' | 'menu' | 'night' | 'haven'): void {
    if (this.currentMood === mood && this.initialized) return;
    this.currentMood = mood;
    if (!this.initialized || !this.ctx) return;

    this.stopContinuous();
    const t = this.ctx.currentTime;

    if (mood === 'menu' || mood === 'haven') {
      // Warm calm pad ("Sakura Haze mood" — original synth voicings)
      this.padGain = this.ctx.createGain();
      this.padGain.gain.setValueAtTime(0.001, t);
      this.padGain.gain.linearRampToValueAtTime(mood === 'haven' ? 0.12 : 0.16, t + 1.4);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 680;
      this.padGain.connect(filter);
      filter.connect(this.musicGain);

      // Gentle minor-9th/sus2 calm chord: D3, A3, E4, F#4
      const freqs = [146.83, 220.0, 329.63, 369.99];
      this.padOscs = freqs.map((f, idx) => {
        const osc = this.ctx!.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        osc.detune.setValueAtTime((idx - 1.5) * 4, t);
        const g = this.ctx!.createGain();
        g.gain.value = 0.25;
        osc.connect(g);
        g.connect(this.padGain!);
        osc.start(t);
        return osc;
      });
    } else if (mood === 'night') {
      // Low dark drone ("Darkness Awaits mood" — original minor drone + slow pulse)
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.setValueAtTime(0.001, t);
      this.droneGain.gain.linearRampToValueAtTime(0.2, t + 1.8);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      this.droneGain.connect(filter);
      filter.connect(this.musicGain);

      const freqs = [55.0, 82.41, 110.0, 130.81]; // A1, E2, A2, C3
      this.droneOscs = freqs.map((f, idx) => {
        const osc = this.ctx!.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx!.createGain();
        g.gain.value = idx === 0 ? 0.22 : 0.18;
        osc.connect(g);
        g.connect(this.droneGain!);
        osc.start(t);
        return osc;
      });

      // Continuous wind filtered noise
      if (this.noiseBuffer) {
        this.windSource = this.ctx.createBufferSource();
        this.windSource.buffer = this.noiseBuffer;
        this.windSource.loop = true;

        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'bandpass';
        this.windFilter.frequency.value = 420;
        this.windFilter.Q.value = 2.5;

        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0.05;

        this.windSource.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(this.musicGain);
        this.windSource.start(t);
      }
    }
  }

  private stopContinuous(): void {
    for (const o of this.padOscs) {
      try { o.stop(); o.disconnect(); } catch {}
    }
    this.padOscs = [];
    this.padGain?.disconnect();
    this.padGain = null;

    for (const o of this.droneOscs) {
      try { o.stop(); o.disconnect(); } catch {}
    }
    this.droneOscs = [];
    this.droneGain?.disconnect();
    this.droneGain = null;

    try { this.windSource?.stop(); this.windSource?.disconnect(); } catch {}
    this.windSource = null;
    this.windFilter = null;
    this.windGain = null;
  }

  /**
   * Called each frame during gameplay to drive wind gusts, music ducking near Kael,
   * heartbeat pulses, distant windmill creaks, and pond frogs.
   */
  public updateGameplay(
    dt: number,
    kaelDist: number,
    kaelState: KaelState,
    windStrength: number,
    inHaven: boolean,
    nearPond: boolean,
    heartbeatBpm: number,
    heartbeatIntensity: number
  ): void {
    if (!this.initialized || !this.ctx || this.paused) return;

    // Switch music mood seamlessly when entering/leaving haven
    if (inHaven && this.currentMood !== 'haven') {
      this.setMood('haven');
    } else if (!inHaven && this.currentMood !== 'night') {
      this.setMood('night');
    }

    // Music ducks when Kael is within 24m; wind drops out within 12m
    const kaelProximity = Math.max(0, Math.min(1, 1 - (kaelDist - 8) / 22));
    this.duckFactor = 1.0 - kaelProximity * 0.68;

    const t = this.ctx.currentTime;
    if (this.lastSettings) {
      const worldScale = this.paused ? 0.0001 : 1.0;
      this.musicGain.gain.setTargetAtTime(
        this.lastSettings.musicVolume * this.duckFactor * worldScale,
        t,
        0.12
      );
    }

    if (this.windGain && this.windFilter) {
      const windDrop = kaelDist < 12 ? Math.max(0, (kaelDist - 5) / 7) : 1;
      const targetWind = (0.025 + windStrength * 0.09) * windDrop;
      this.windGain.gain.setTargetAtTime(targetWind, t, 0.25);
      this.windFilter.frequency.setTargetAtTime(320 + windStrength * 540, t, 0.3);
    }

    // Heartbeat two-thump synth
    if (heartbeatIntensity > 0.03) {
      const interval = 60 / Math.max(48, Math.min(140, heartbeatBpm));
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = interval;
        this.playHeartbeatThump(heartbeatIntensity);
      }
    }

    // Pond frogs stop when Kael is within 22m
    if (nearPond && kaelDist > 22) {
      this.frogTimer -= dt;
      if (this.frogTimer <= 0) {
        this.frogTimer = 2.4 + Math.random() * 3.2;
        this.playFrogCroak();
      }
    }

    // Distant windmill wooden creak
    if (!inHaven && kaelState !== 'HUNTING') {
      this.millCreakTimer -= dt;
      if (this.millCreakTimer <= 0) {
        this.millCreakTimer = 6.5 + Math.random() * 5;
        this.playWindmillCreak();
      }
    }
  }

  private playHeartbeatThump(intensity: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const thump = (delay: number, peakFreq: number, gainAmp: number) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(peakFreq, t + delay);
      osc.frequency.exponentialRampToValueAtTime(32, t + delay + 0.13);
      g.gain.setValueAtTime(0.001, t + delay);
      g.gain.linearRampToValueAtTime(gainAmp * intensity, t + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.15);
      osc.connect(g);
      g.connect(this.heartbeatGain);
      osc.start(t + delay);
      osc.stop(t + delay + 0.16);
    };
    thump(0, 68, 0.55);
    thump(0.16, 56, 0.36);
  }

  public playUiClick(pitch = 620): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.35, t + 0.045);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  public playFootstep(surface: 'grass' | 'stone' | 'wood' | 'water', speedNorm: number): void {
    if (!this.initialized || !this.ctx || !this.noiseBuffer || this.paused) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    if (surface === 'water') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, t);
      filter.frequency.exponentialRampToValueAtTime(380, t + 0.16);
      filter.Q.value = 1.6;
      g.gain.setValueAtTime(0.18 * speedNorm, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    } else if (surface === 'stone') {
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 2.2;
      g.gain.setValueAtTime(0.13 * speedNorm, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    } else if (surface === 'wood') {
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      g.gain.setValueAtTime(0.16 * speedNorm, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    } else {
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      g.gain.setValueAtTime(0.07 * speedNorm, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    }

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 0.5, 0.2);
  }

  public playLanternPickup(): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    [660, 990, 1320].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, t + idx * 0.05);
      g.gain.linearRampToValueAtTime(0.14 / (idx + 1), t + idx * 0.05 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.05 + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 0.6);
    });
  }

  public playLanternBank(): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.08);
      g.gain.setValueAtTime(0.001, t + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.16, t + idx * 0.08 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.9);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.95);
    });
  }

  public playRelayRestore(): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.45);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.8);
  }

  public playDoorCreak(quiet: boolean): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(quiet ? 190 : 280, t);
    osc.frequency.linearRampToValueAtTime(quiet ? 155 : 420, t + 0.35);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 600;
    filter.Q.value = 5;
    g.gain.setValueAtTime(quiet ? 0.035 : 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  public playPropKnock(): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.14);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playAbilityCast(element: ElementType): void {
    if (!this.initialized || !this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    if (element === 'wind') {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(1600, t + 0.28);
      f.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      src.start(t, 0, 0.55);
    } else if (element === 'water') {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(900, t);
      f.frequency.exponentialRampToValueAtTime(240, t + 0.6);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      src.start(t, 0, 0.7);
    } else if (element === 'earth') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(85, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.55);
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 220;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.62);
    } else {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 1100;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      src.start(t, 0, 0.5);
    }
  }

  public playKaelVoice(line: KaelVoiceLine, state: KaelState, distance: number, pan: number): void {
    if (!this.initialized || !this.ctx || this.paused) return;
    const t = this.ctx.currentTime;
    const distAtten = Math.max(0.18, Math.min(1, 1 - distance / 65));
    const stateDepth = state === 'HUNTING' ? 0.84 : state === 'STALKING' ? 0.9 : 1.0;

    // Formant-filtered dual-oscillator demon whisper
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    const baseF = line.pitchBase * stateDepth;
    osc1.frequency.setValueAtTime(baseF, t);
    osc1.frequency.linearRampToValueAtTime(baseF * 0.82, t + 1.4);
    osc2.frequency.setValueAtTime(baseF * 1.48, t);

    const formant1 = this.ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(420, t);
    formant1.frequency.linearRampToValueAtTime(290, t + 1.2);
    formant1.Q.value = 3.5;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24 * distAtten, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.45);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));

    osc1.connect(formant1);
    osc2.connect(formant1);
    formant1.connect(g);
    g.connect(panner);
    panner.connect(this.voiceGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 1.5);
    osc2.stop(t + 1.5);

    // Optional buried human whisper harmonic
    if (line.humanWhisper) {
      const wOsc = this.ctx.createOscillator();
      const wg = this.ctx.createGain();
      wOsc.type = 'sine';
      wOsc.frequency.setValueAtTime(310, t + 0.35);
      wOsc.frequency.linearRampToValueAtTime(260, t + 0.95);
      wg.gain.setValueAtTime(0.001, t + 0.35);
      wg.gain.linearRampToValueAtTime(0.06 * distAtten, t + 0.5);
      wg.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
      wOsc.connect(wg);
      wg.connect(panner);
      wOsc.start(t + 0.35);
      wOsc.stop(t + 1.1);
    }
  }

  public playSurvivorPanic(pan: number): void {
    if (!this.initialized || !this.ctx || this.paused) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-0.9, Math.min(0.9, pan));
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(290, t + 0.25);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.1, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(p);
    p.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playCaptureSwell(reducedScare: boolean): void {
    if (!this.initialized || !this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(reducedScare ? 600 : 1800, t);
    const g = this.ctx.createGain();
    const peak = reducedScare ? 0.18 : 0.36;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.22);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t, 0, 1.25);
  }

  public playResultsSting(won: boolean): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = won ? [293.66, 369.99, 440, 587.33] : [220, 196, 146.83];
    notes.forEach((n, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = won ? 'triangle' : 'sawtooth';
      osc.frequency.value = n;
      const f = this.ctx!.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = won ? 1800 : 500;
      g.gain.setValueAtTime(0.001, t + idx * 0.14);
      g.gain.linearRampToValueAtTime(0.14, t + idx * 0.14 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.14 + 1.1);
      osc.connect(f);
      f.connect(g);
      g.connect(this.musicGain);
      osc.start(t + idx * 0.14);
      osc.stop(t + idx * 0.14 + 1.15);
    });
  }

  private playFrogCroak(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.06);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 380;
    f.Q.value = 4;
    g.gain.setValueAtTime(0.025, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  private playWindmillCreak(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.linearRampToValueAtTime(98, t + 0.45);
    g.gain.setValueAtTime(0.028, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.52);
  }
}

export const audioSynth = new AudioSynth();
