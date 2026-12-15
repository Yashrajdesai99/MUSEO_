'use client';

import { useCallback } from 'react';
import { useAppStore } from '@/stores/useAppStore';

/* ═════════════════════════════════════════════════════════════════════
   MUSEO MASTER HIGH-FIDELITY SONORIC ARCHITECTURE (V4 FLAWLESS EDITION)
   Awwwards-Tier Cinematic Audio Engine & Tactile Haptic System:
   - Purposeful, selective audio design: SFX only where intentionally needed.
   - Multi-Layered Real Studio Acoustic Foley (CC0 1.0 Universal)
   - Studio-Recorded Cinematic Ambient Drones with Dynamic Crossfades
   - Real Tactile Clicks (Crisp 115ms Studio Switch Transient)
   - Organic Stereo Velvet Hover Ticks with ±3% Humanized Pitch Drift
   - Universal Web Audio Decoder (Promise + Callback Support for Safari/Firefox)
   - Bespoke Curatorial Sound Effects:
     • playInspect: Precision optical lens / specimen focus
     • playMintCert: Layered parchment rustle + physical wax stamp
     • playBookmark: Crystalline double-bell discovery harmonic
     • playEpochShift: Space-time cosmic time dilation + sub-boom
     • playScannerBeam: Spectral radiometric laser sweep
     • playCaliperMeasure: Precision dimensional caliper tick
   ═════════════════════════════════════════════════════════════════════ */

interface SoundConfig {
  url: string;
  volume: number;
  pitchVar?: number; // Random pitch variation (e.g. 0.03 = +/- 3%)
}

interface AmbientConfig {
  url: string;
  volume: number;
  baseCutoff: number;
}

const SOUND_LIBRARY: Record<string, SoundConfig> = {
  click:        { url: '/audio/click_004.wav',       volume: 0.76, pitchVar: 0.020 },
  click_snap:   { url: '/audio/click_004.wav',       volume: 0.76, pitchVar: 0.020 },
  click_tick:   { url: '/audio/tick_002.wav',        volume: 0.76, pitchVar: 0.020 },
  click_tactile:{ url: '/audio/click_003.wav',       volume: 0.76, pitchVar: 0.020 },
  click_micro:  { url: '/audio/test_switch13.wav',   volume: 0.74, pitchVar: 0.020 },
  click_001:    { url: '/audio/click_001.wav',       volume: 0.72, pitchVar: 0.025 },
  click_002:    { url: '/audio/click_002.wav',       volume: 0.75, pitchVar: 0.020 },
  click_003:    { url: '/audio/click_003.wav',       volume: 0.76, pitchVar: 0.020 },
  click_004:    { url: '/audio/click_004.wav',       volume: 0.76, pitchVar: 0.025 },
  click_005:    { url: '/audio/click_005.wav',       volume: 0.75, pitchVar: 0.020 },
  real_switch:  { url: '/audio/real_switch.wav',     volume: 0.78, pitchVar: 0.020 },
  hover:        { url: '/audio/hover.wav',           volume: 0.38, pitchVar: 0.035 },
  select:       { url: '/audio/calibrate.wav',       volume: 0.75, pitchVar: 0.020 },
  confirm:      { url: '/audio/unlock.wav',          volume: 0.78, pitchVar: 0.020 },
  stamp:        { url: '/audio/stamp.wav',           volume: 0.88, pitchVar: 0.020 },
  tear:         { url: '/audio/tear.wav',            volume: 0.72, pitchVar: 0.030 },
  laser:        { url: '/audio/laser.wav',           volume: 0.70, pitchVar: 0.020 },
  footstep:     { url: '/audio/footstep_marble.wav', volume: 0.65, pitchVar: 0.050 },
  footstep_l:   { url: '/audio/footstep_l.wav',      volume: 0.62, pitchVar: 0.050 },
  footstep_r:   { url: '/audio/footstep_r.wav',      volume: 0.62, pitchVar: 0.050 },
  chime:        { url: '/audio/chime.wav',           volume: 0.78, pitchVar: 0.010 },
  bell:         { url: '/audio/real_bell.wav',       volume: 0.78, pitchVar: 0.010 },
  singing_bowl: { url: '/audio/singing_bowl.mp3',    volume: 0.76, pitchVar: 0.010 },
  shatter:      { url: '/audio/shatter.wav',         volume: 0.75, pitchVar: 0.040 },
  warp:         { url: '/audio/warp.wav',            volume: 0.78, pitchVar: 0.020 },
  calibrate:    { url: '/audio/calibrate.wav',       volume: 0.72, pitchVar: 0.020 },
  seismic:      { url: '/audio/seismic.wav',         volume: 0.88, pitchVar: 0.020 },
  unlock:       { url: '/audio/unlock.wav',          volume: 0.76, pitchVar: 0.020 },
  toggle_on:    { url: '/audio/toggle_on.wav',       volume: 0.74, pitchVar: 0.020 },
  toggle_off:   { url: '/audio/toggle_off.wav',      volume: 0.72, pitchVar: 0.020 },
  drawer_open:  { url: '/audio/drawer_open.wav',     volume: 0.72, pitchVar: 0.020 },
  drawer_close: { url: '/audio/drawer_close.wav',    volume: 0.72, pitchVar: 0.020 },
  typewriter:   { url: '/audio/real_typewriter.mp3', volume: 0.70, pitchVar: 0.040 },
  tick:         { url: '/audio/tick_001.wav',        volume: 0.65, pitchVar: 0.020 },
  tick_002:     { url: '/audio/tick_002.wav',        volume: 0.70, pitchVar: 0.020 },
  swipe:        { url: '/audio/swipe.wav',           volume: 0.58, pitchVar: 0.030 },
  impact:       { url: '/audio/impact.wav',          volume: 0.92, pitchVar: 0.020 },
  glass:        { url: '/audio/glass.wav',           volume: 0.70, pitchVar: 0.020 },
  whoosh:       { url: '/audio/cinema_whoosh.wav',   volume: 0.68, pitchVar: 0.020 },
  gate_echo:    { url: '/audio/gate_echo.wav',       volume: 0.82, pitchVar: 0.030 },
};

const AMBIENT_CATALOG: Record<string, AmbientConfig> = {
  '01-hadean':     { url: '/audio/deep_tones.mp3',              volume: 0.15, baseCutoff: 320 },
  'hadean':        { url: '/audio/deep_tones.mp3',              volume: 0.15, baseCutoff: 320 },
  '02-archean':    { url: '/audio/binaural_theta.wav',          volume: 0.13, baseCutoff: 360 },
  'archean':       { url: '/audio/binaural_theta.wav',          volume: 0.13, baseCutoff: 360 },
  '03-proterozoic':{ url: '/audio/alien_spaceship_ambient.mp3', volume: 0.14, baseCutoff: 400 },
  'proterozoic':   { url: '/audio/alien_spaceship_ambient.mp3', volume: 0.14, baseCutoff: 400 },
  '04-paleozoic':  { url: '/audio/temple_ambience.mp3',         volume: 0.14, baseCutoff: 460 },
  'paleozoic':     { url: '/audio/temple_ambience.mp3',         volume: 0.14, baseCutoff: 460 },
  'classical':     { url: '/audio/temple_ambience.mp3',         volume: 0.14, baseCutoff: 460 },
  '05-mesozoic':   { url: '/audio/deep_tones.mp3',              volume: 0.15, baseCutoff: 500 },
  'mesozoic':      { url: '/audio/deep_tones.mp3',              volume: 0.15, baseCutoff: 500 },
  '06-cenozoic':   { url: '/audio/library_ambience.mp3',        volume: 0.15, baseCutoff: 620 },
  'cenozoic':      { url: '/audio/library_ambience.mp3',        volume: 0.15, baseCutoff: 620 },
  'interstellar':  { url: '/audio/alien_spaceship_ambient.mp3', volume: 0.14, baseCutoff: 440 },
  'space':         { url: '/audio/alien_spaceship_ambient.mp3', volume: 0.14, baseCutoff: 440 },
  'default':       { url: '/audio/deep_tones.mp3',              volume: 0.15, baseCutoff: 380 },
};

class MasterSoundEngine {
  private ctx: AudioContext | null = null;
  private bufferCache: Map<string, AudioBuffer> = new Map();
  private pendingFetches: Map<string, Promise<AudioBuffer | null>> = new Map();
  private lastHoverTime = 0;
  private lastClickTime = 0;
  private footstepToggle = false;
  private hasPreloaded = false;
  private clickRoundRobin = 0;
  private isBoostEnabled = true;
  private isMuted = false;

  // Mastering & Dynamics Processing Chain Nodes
  private masterGain: GainNode | null = null;
  private bodyFilter: BiquadFilterNode | null = null;
  private airFilter: BiquadFilterNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;

  // Pre-Synthesized Zero-Latency RAM Buffers (Immediate Tactile Playback)
  private proceduralClickBuffer: AudioBuffer | null = null;
  private proceduralHoverBuffer: AudioBuffer | null = null;
  private proceduralSnapBuffer: AudioBuffer | null = null;

  // Curated Multi-Sample Round-Robin Click Pool (Acoustically Matched 19ms-45ms Detents)
  private clickPool = [
    { key: 'click_snap', vol: 0.85, pitchVar: 0.020 },
    { key: 'click_tick', vol: 0.85, pitchVar: 0.020 },
    { key: 'click_tactile', vol: 0.85, pitchVar: 0.020 },
    { key: 'click_micro', vol: 0.82, pitchVar: 0.020 },
  ];

  // Generative & Recorded Ambient Atmosphere Nodes
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientTrackGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientPanner: StereoPannerNode | null = null;
  private isAmbientRunning = false;
  private currentBaseCutoff = 380;
  private currentEpoch = 'default';
  private targetAmbientVolume = 0.15;
  private ambientLoadSeq = 0;
  private stopAmbientTimer: ReturnType<typeof setTimeout> | null = null;
  private crossfadeTimers: Set<ReturnType<typeof setTimeout>> = new Set();

  constructor() {
    // Intentionally defer AudioContext creation and sample preloading until
    // unlockAudio() runs after a user gesture (respects autoplay & mute prefs).
  }

  // Pre-synthesize high-definition tactile click and hover buffers into RAM (0ms latency, zero DC offset)
  private initProceduralBuffers(ctx: AudioContext) {
    if (this.proceduralClickBuffer && this.proceduralHoverBuffer && this.proceduralSnapBuffer) return;
    const sampleRate = ctx.sampleRate || 44100;

    // 1. Tactile Click Buffer (45ms composite haptic detent: snap + resonance + phase-continuous sub)
    const clickDur = 0.045;
    const clickLen = Math.floor(sampleRate * clickDur);
    const clickLeft = new Float32Array(clickLen);
    const clickRight = new Float32Array(clickLen);

    for (let i = 0; i < clickLen; i++) {
      const t = i / sampleRate;
      // 0.8ms micro-attack envelope guarantees sample 0 starts strictly at 0.0000 (no DC pop)
      const attack = Math.min(1.0, i / (sampleRate * 0.0008));
      const snap = Math.sin(2 * Math.PI * 4200 * t) * Math.exp(-t * 420) * 0.45;
      const resonance = Math.sin(2 * Math.PI * 820 * t) * Math.exp(-t * 160) * 0.35;
      // Phase integral f(t)=55 + 85*exp(-120*t) ensures zero phase offset at t=0
      const phase = 2 * Math.PI * (55 * t + (85 / 120) * (1 - Math.exp(-t * 120)));
      const sub = Math.sin(phase) * Math.exp(-t * 100) * 0.28;
      const texture = (Math.random() * 2 - 1) * Math.exp(-t * 320) * 0.18;

      const raw = Math.tanh((snap + resonance + sub + texture) * 1.25);
      const fadeOut = i > clickLen - 60 ? (clickLen - i) / 60 : 1.0;
      const val = i === 0 ? 0 : raw * attack * fadeOut * 0.90;
      clickLeft[i] = val;
      clickRight[i] = val;
    }
    const cBuf = ctx.createBuffer(2, clickLen, sampleRate);
    cBuf.getChannelData(0).set(clickLeft);
    cBuf.getChannelData(1).set(clickRight);
    this.proceduralClickBuffer = cBuf;

    // 2. Silky Velvet Hover Tick (20ms wide decorrelated spatial air + warm wooden body)
    const hoverDur = 0.020;
    const hoverLen = Math.floor(sampleRate * hoverDur);
    const hoverLeft = new Float32Array(hoverLen);
    const hoverRight = new Float32Array(hoverLen);

    for (let i = 0; i < hoverLen; i++) {
      const t = i / sampleRate;
      const attack = Math.min(1.0, i / (sampleRate * 0.0008));
      const noiseL = (Math.random() * 2 - 1) * Math.exp(-t * 380) * 0.25;
      const noiseR = (Math.random() * 2 - 1) * Math.exp(-t * 380) * 0.25;
      const tone = Math.sin(2 * Math.PI * 2800 * t) * Math.exp(-t * 400) * 0.35;
      const body = Math.sin(2 * Math.PI * 920 * t) * Math.exp(-t * 240) * 0.22;
      const fadeOut = i > hoverLen - 40 ? (hoverLen - i) / 40 : 1.0;

      hoverLeft[i] = i === 0 ? 0 : (noiseL + tone + body) * attack * fadeOut * 0.65;
      hoverRight[i] = i === 0 ? 0 : (noiseR + tone + body) * attack * fadeOut * 0.65;
    }
    const hBuf = ctx.createBuffer(2, hoverLen, sampleRate);
    hBuf.getChannelData(0).set(hoverLeft);
    hBuf.getChannelData(1).set(hoverRight);
    this.proceduralHoverBuffer = hBuf;

    // 3. Precision Snap / Detent Buffer (28ms)
    const snapDur = 0.028;
    const snapLen = Math.floor(sampleRate * snapDur);
    const snapLeft = new Float32Array(snapLen);
    const snapRight = new Float32Array(snapLen);

    for (let i = 0; i < snapLen; i++) {
      const t = i / sampleRate;
      const attack = Math.min(1.0, i / (sampleRate * 0.0008));
      const pulse = Math.sin(2 * Math.PI * 3600 * t) * Math.exp(-t * 360) * 0.55;
      const detent = Math.sin(2 * Math.PI * 1150 * t) * Math.exp(-t * 160) * 0.35;
      const raw = Math.tanh((pulse + detent) * 1.2);
      const fadeOut = i > snapLen - 40 ? (snapLen - i) / 40 : 1.0;
      const val = i === 0 ? 0 : raw * attack * fadeOut * 0.85;
      snapLeft[i] = val;
      snapRight[i] = val;
    }
    const sBuf = ctx.createBuffer(2, snapLen, sampleRate);
    sBuf.getChannelData(0).set(snapLeft);
    sBuf.getChannelData(1).set(snapRight);
    this.proceduralSnapBuffer = sBuf;
  }

  // Initialize Master Channel Strip (Master Bus -> EQ -> Compressor -> Limiter -> Destination)
  private initMasterBus() {
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;

      // Master gain node for all SFX (with 10x Boost headroom)
      this.masterGain = ctx.createGain();
      const initialGain = this.isMuted ? 0 : this.isBoostEnabled ? 1.30 : 1.0;
      this.masterGain.gain.setValueAtTime(initialGain, ctx.currentTime);

      // Low-shelf Filter (Body, Warmth & Low-End Punch at 120Hz)
      this.bodyFilter = ctx.createBiquadFilter();
      this.bodyFilter.type = 'lowshelf';
      this.bodyFilter.frequency.setValueAtTime(120, ctx.currentTime);
      this.bodyFilter.gain.setValueAtTime(this.isBoostEnabled ? 2.5 : 0, ctx.currentTime);

      // High-shelf Filter (Crisp Attack, Presence & Air at 5500Hz)
      this.airFilter = ctx.createBiquadFilter();
      this.airFilter.type = 'highshelf';
      this.airFilter.frequency.setValueAtTime(5500, ctx.currentTime);
      this.airFilter.gain.setValueAtTime(this.isBoostEnabled ? 3.2 : 0, ctx.currentTime);

      // Master Dynamics Compressor (Broadcast punch & cohesion)
      this.masterCompressor = ctx.createDynamicsCompressor();
      this.masterCompressor.threshold.setValueAtTime(this.isBoostEnabled ? -13 : -8, ctx.currentTime);
      this.masterCompressor.knee.setValueAtTime(8, ctx.currentTime);
      this.masterCompressor.ratio.setValueAtTime(this.isBoostEnabled ? 3.5 : 2.0, ctx.currentTime);
      this.masterCompressor.attack.setValueAtTime(0.003, ctx.currentTime);
      this.masterCompressor.release.setValueAtTime(0.10, ctx.currentTime);

      // Master Brickwall Limiter to guarantee zero digital clipping
      this.masterLimiter = ctx.createDynamicsCompressor();
      this.masterLimiter.threshold.setValueAtTime(-0.5, ctx.currentTime);
      this.masterLimiter.knee.setValueAtTime(0, ctx.currentTime);
      this.masterLimiter.ratio.setValueAtTime(20.0, ctx.currentTime);
      this.masterLimiter.attack.setValueAtTime(0.001, ctx.currentTime);
      this.masterLimiter.release.setValueAtTime(0.04, ctx.currentTime);

      // Audio Graph Connection:
      this.masterGain.connect(this.bodyFilter);
      this.bodyFilter.connect(this.airFilter);
      this.airFilter.connect(this.masterCompressor);
      this.masterCompressor.connect(this.masterLimiter);
      this.masterLimiter.connect(ctx.destination);
    } catch {}
  }

  public setBoost(enabled: boolean) {
    this.isBoostEnabled = enabled;
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const targetGain = this.isMuted ? 0 : enabled ? 1.30 : 1.0;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.05);

      if (this.bodyFilter) {
        this.bodyFilter.gain.setTargetAtTime(enabled ? 2.5 : 0, now, 0.05);
      }
      if (this.airFilter) {
        this.airFilter.gain.setTargetAtTime(enabled ? 3.2 : 0, now, 0.05);
      }
      if (this.masterCompressor) {
        this.masterCompressor.threshold.setTargetAtTime(enabled ? -13 : -8, now, 0.05);
        this.masterCompressor.ratio.setTargetAtTime(enabled ? 3.5 : 2.0, now, 0.05);
      }
    } catch {}
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopAmbient(true);
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(0, now);
      }
    } else {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        const targetGain = this.isBoostEnabled ? 1.30 : 1.0;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(targetGain, now);
      }
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
          this.initMasterBus();
          this.initProceduralBuffers(this.ctx);
        } catch {
          return null;
        }
      }
    }
    return this.ctx;
  }

  public async unlockAudio(): Promise<AudioContext | null> {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {}
    }
    this.preloadEssentialSounds();
    return ctx;
  }

  public getCurrentEpoch(): string {
    return this.currentEpoch;
  }

  public hasRunningAmbient(): boolean {
    return this.isAmbientRunning;
  }

  // Preload only core tactile cues on unlock; heavier samples lazy-load on demand
  private preloadEssentialSounds() {
    if (this.hasPreloaded) return;
    this.hasPreloaded = true;

    const primaryKeys = [
      'click_snap',
      'hover',
      'toggle_on',
      'toggle_off',
      'drawer_open',
      'drawer_close',
    ];

    primaryKeys.forEach((key) => {
      this.loadBuffer(key).catch(() => {});
    });
  }

  // Load and decode an audio asset by sound key
  private async loadBuffer(key: string): Promise<AudioBuffer | null> {
    if (this.bufferCache.has(key)) {
      return this.bufferCache.get(key)!;
    }
    const config = SOUND_LIBRARY[key];
    if (!config) return null;
    return this.loadBufferFromUrl(config.url, key);
  }

  // Load and decode directly from URL with canonical URL cache and cross-browser safety
  private async loadBufferFromUrl(url: string, cacheKey?: string): Promise<AudioBuffer | null> {
    if (cacheKey && this.bufferCache.has(cacheKey)) {
      return this.bufferCache.get(cacheKey)!;
    }
    if (this.bufferCache.has(url)) {
      const buf = this.bufferCache.get(url)!;
      if (cacheKey) this.bufferCache.set(cacheKey, buf);
      return buf;
    }
    if (this.pendingFetches.has(url)) {
      const buf = await this.pendingFetches.get(url)!;
      if (buf && cacheKey) this.bufferCache.set(cacheKey, buf);
      return buf;
    }

    const ctx = this.getContext();
    if (!ctx) return null;

    const fetchPromise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arrayBuf = await res.arrayBuffer();
        const bufferCopy = arrayBuf.slice(0);

        // Universal Promise + Callback decoder safe across all browsers
        const decoded = await new Promise<AudioBuffer>((resolve, reject) => {
          try {
            const ret = ctx.decodeAudioData(bufferCopy, resolve, reject);
            if (ret && typeof ret.then === 'function') {
              ret.then(resolve).catch(reject);
            }
          } catch (e) {
            reject(e);
          }
        });

        this.bufferCache.set(url, decoded);
        if (cacheKey) this.bufferCache.set(cacheKey, decoded);
        return decoded;
      } catch (err) {
        return null;
      } finally {
        this.pendingFetches.delete(url);
      }
    })();

    this.pendingFetches.set(url, fetchPromise);
    return fetchPromise;
  }

  // Play synthesized tactile haptic layer with 0ms latency and non-blocking context resume
  private playSynthesizedTactileLayer(type: 'click' | 'hover' | 'snap', multiplier = 1.0) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || ctx.state === 'closed') return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    let buf: AudioBuffer | null = null;
    if (type === 'click') buf = this.proceduralClickBuffer;
    else if (type === 'hover') buf = this.proceduralHoverBuffer;
    else if (type === 'snap') buf = this.proceduralSnapBuffer;

    if (!buf) {
      this.initProceduralBuffers(ctx);
      buf = type === 'click' ? this.proceduralClickBuffer : type === 'hover' ? this.proceduralHoverBuffer : this.proceduralSnapBuffer;
    }
    if (!buf) return;

    try {
      const source = ctx.createBufferSource();
      source.buffer = buf;
      const pitchDrift = 1.0 + (Math.random() * 2 - 1) * 0.015;
      source.playbackRate.setValueAtTime(pitchDrift, ctx.currentTime);

      const gainNode = ctx.createGain();
      const targetVol = (type === 'click' ? 0.65 : type === 'hover' ? 0.35 : 0.60) * multiplier * (this.isBoostEnabled ? 1.15 : 1.0);
      gainNode.gain.setValueAtTime(targetVol, ctx.currentTime);

      source.connect(gainNode);
      gainNode.connect(this.masterGain || ctx.destination);
      source.start(ctx.currentTime);
    } catch {}
  }

  // Play pre-rendered studio sample with sub-millisecond precision
  public async playSample(key: string, customVolMultiplier = 1.0) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx || ctx.state === 'closed') return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    const config = SOUND_LIBRARY[key];
    if (!config) return;

    let buffer = this.bufferCache.get(key);
    if (!buffer) {
      buffer = (await this.loadBuffer(key)) || undefined;
    }

    if (buffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = buffer;

        // Apply natural humanized micro-pitch drift
        if (config.pitchVar) {
          const delta = (Math.random() * 2 - 1) * config.pitchVar;
          source.playbackRate.setValueAtTime(1.0 + delta, ctx.currentTime);
        }

        const gainNode = ctx.createGain();
        const boostMultiplier = this.isBoostEnabled ? 1.15 : 1.0;
        const targetVol = config.volume * customVolMultiplier * boostMultiplier;
        gainNode.gain.setValueAtTime(targetVol, ctx.currentTime);

        source.connect(gainNode);
        gainNode.connect(this.masterGain || ctx.destination);
        source.start(ctx.currentTime);
        return;
      } catch {
        // Fallback below
      }
    }

    this.proceduralFallback(key, ctx);
  }

  // 10x Master Layered Click: Instant Haptic Snap + Round-Robin Mechanical Switch
  public playClick(customVolMultiplier: number | unknown = 1.0) {
    if (this.isMuted) return;
    const now = performance.now();
    if (now - this.lastClickTime < 25) return;
    this.lastClickTime = now;

    const vol = typeof customVolMultiplier === 'number' && !isNaN(customVolMultiplier) ? customVolMultiplier : 1.0;
    const ctx = this.getContext();
    if (!ctx || ctx.state === 'closed') return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // 1. Instant zero-latency tactile haptic layer (guaranteed 0ms response, zero DC offset)
    this.playSynthesizedTactileLayer('click', vol);

    // 2. Cohesive multi-sample round-robin studio switch layer with natural humanized pitch drift
    const variant = this.clickPool[this.clickRoundRobin % this.clickPool.length];
    this.clickRoundRobin++;

    this.playSample(variant.key, variant.vol * vol);
  }

  // Primary Heavy Click for high-importance interactions & modal confirmations
  public playHeavyClick(customVolMultiplier: number | unknown = 1.0) {
    if (this.isMuted) return;
    const vol = typeof customVolMultiplier === 'number' && !isNaN(customVolMultiplier) ? customVolMultiplier : 1.0;
    this.playClick(vol * 1.15);
    setTimeout(() => {
      this.playSample('click_tick', 0.55 * vol);
    }, 24);
  }

  // Pure Haptic Tactile Click (rapid micro-interactions)
  public playHapticClick(customVolMultiplier: number | unknown = 1.0) {
    if (this.isMuted) return;
    const vol = typeof customVolMultiplier === 'number' && !isNaN(customVolMultiplier) ? customVolMultiplier : 1.0;
    this.playSynthesizedTactileLayer('click', vol * 0.9);
  }

  // Precision Snap Detent
  public playSnap(customVolMultiplier: number | unknown = 1.0) {
    if (this.isMuted) return;
    const vol = typeof customVolMultiplier === 'number' && !isNaN(customVolMultiplier) ? customVolMultiplier : 1.0;
    this.playSynthesizedTactileLayer('snap', vol);
  }

  // Velvet hover tick (debounced to 45ms for smooth, responsive cursor gliding)
  public playHover(customVolMultiplier: number | unknown = 1.0) {
    if (this.isMuted) return;
    const now = performance.now();
    if (now - this.lastHoverTime < 45) return;
    this.lastHoverTime = now;

    const vol = typeof customVolMultiplier === 'number' && !isNaN(customVolMultiplier) ? customVolMultiplier : 1.0;
    const ctx = this.getContext();
    if (!ctx || ctx.state === 'closed') return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Play silky tactile hover micro-tick with ±3.5% random pitch drift
    this.playSynthesizedTactileLayer('hover', vol);
  }

  // High-Fidelity Studio-Grade Procedural Synthesis Fallback
  private proceduralFallback(key: string, ctx: AudioContext) {
    try {
      const now = ctx.currentTime;
      const dest = this.masterGain || ctx.destination;

      switch (key) {
        case 'click':
        case 'click_001':
        case 'click_002':
        case 'click_004':
        case 'real_switch':
          this.playSynthesizedTactileLayer('click', 1.0);
          break;

        case 'hover':
          this.playSynthesizedTactileLayer('hover', 1.0);
          break;

        case 'select':
        case 'calibrate': {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();
          osc1.type = 'triangle';
          osc2.type = 'sine';
          osc1.frequency.setValueAtTime(523.25, now);
          osc2.frequency.setValueAtTime(659.25, now + 0.02);
          gain.gain.setValueAtTime(0.28, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(dest);
          osc1.start(now);
          osc2.start(now + 0.02);
          osc1.stop(now + 0.14);
          osc2.stop(now + 0.14);
          break;
        }

        case 'confirm':
        case 'unlock': {
          const notes = [523.25, 659.25, 783.99];
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const noteStart = now + idx * 0.045;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, noteStart);
            gain.gain.setValueAtTime(0.30, noteStart);
            gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.30);
            osc.connect(gain);
            gain.connect(dest);
            osc.start(noteStart);
            osc.stop(noteStart + 0.30);
          });
          break;
        }

        case 'toggle_on': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(360, now);
          osc.frequency.exponentialRampToValueAtTime(740, now + 0.045);
          gain.gain.setValueAtTime(0.32, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.09);
          break;
        }

        case 'toggle_off': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(680, now);
          osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
          gain.gain.setValueAtTime(0.30, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.09);
          break;
        }

        case 'laser': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(2400, now);
          osc.frequency.exponentialRampToValueAtTime(320, now + 0.18);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(3200, now);
          filter.frequency.exponentialRampToValueAtTime(600, now + 0.18);
          gain.gain.setValueAtTime(0.34, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.18);
          break;
        }

        case 'stamp':
        case 'impact': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
          gain.gain.setValueAtTime(0.60, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.28);
          break;
        }

        case 'chime':
        case 'bell': {
          [1046.5, 2888.3, 5651.1].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            const initialGain = 0.35 / (idx + 1);
            gain.gain.setValueAtTime(initialGain, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65 / (idx + 1));
            osc.connect(gain);
            gain.connect(dest);
            osc.start(now);
            osc.stop(now + 0.65);
          });
          break;
        }

        default: {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(480, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.04);
          gain.gain.setValueAtTime(0.24, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.04);
          break;
        }
      }
    } catch {}
  }

  // ── Public SFX Playback Triggers ─────────────────────────────

  private parseVol(arg?: number | unknown): number {
    return typeof arg === 'number' && !isNaN(arg) ? arg : 1.0;
  }

  playSelect(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('select', this.parseVol(arg));
  }

  playConfirm(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('confirm', this.parseVol(arg));
  }

  playStamp(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('stamp', this.parseVol(arg));
  }

  playTear(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('tear', this.parseVol(arg));
  }

  playLaser(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('laser', this.parseVol(arg));
  }

  playFootstep(arg?: number | unknown) {
    if (this.isMuted) return;
    this.footstepToggle = !this.footstepToggle;
    this.playSample(this.footstepToggle ? 'footstep_l' : 'footstep_r', this.parseVol(arg));
  }

  playToggle(isOn?: boolean | unknown) {
    if (this.isMuted) return;
    const flag = typeof isOn === 'boolean' ? isOn : true;
    this.playSample(flag ? 'toggle_on' : 'toggle_off');
  }

  playDrawerOpen(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('drawer_open', this.parseVol(arg));
  }

  playDrawerClose(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('drawer_close', this.parseVol(arg));
  }

  playTypewriter(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('typewriter', this.parseVol(arg));
  }

  playSwipe(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('swipe', this.parseVol(arg));
  }

  playImpact(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('impact', this.parseVol(arg));
  }

  playBell(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('bell', this.parseVol(arg));
  }

  playSingingBowl(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('singing_bowl', this.parseVol(arg));
  }

  playGlass(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('glass', this.parseVol(arg));
  }

  playWhoosh(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('whoosh', this.parseVol(arg));
  }

  playGateEcho(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('gate_echo', this.parseVol(arg));
  }

  playChime(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('chime', this.parseVol(arg));
  }

  playShatter(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('shatter', this.parseVol(arg));
  }

  playWarp(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('warp', this.parseVol(arg));
  }

  playCalibrate(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('calibrate', this.parseVol(arg));
  }

  playTick(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('tick', this.parseVol(arg));
  }

  playSeismicRumble(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('seismic', this.parseVol(arg));
  }

  playUnlock(arg?: number | unknown) {
    if (this.isMuted) return;
    this.playSample('unlock', this.parseVol(arg));
  }

  // ── Bespoke Curatorial Sound Effects (Added for High-Value Moments) ──

  // Precision optical lens / specimen focus click (glass tap + shutter snap + harmonic shimmer)
  playInspect(arg?: number | unknown) {
    if (this.isMuted) return;
    const vol = this.parseVol(arg);
    this.playSample('glass', 0.95 * vol);
    setTimeout(() => {
      this.playClick(0.9 * vol);
    }, 35);
    setTimeout(() => {
      this.playSample('chime', 0.55 * vol);
    }, 75);
  }

  // Physical wax seal stamp + parchment slide rustle (Certificate / Ticket Mint)
  playMintCert(arg?: number | unknown) {
    if (this.isMuted) return;
    const vol = this.parseVol(arg);
    this.playSample('tear', 0.95 * vol);
    setTimeout(() => {
      this.playSample('stamp', 1.0 * vol);
    }, 160);
    setTimeout(() => {
      this.playSample('chime', 0.85 * vol);
    }, 420);
    setTimeout(() => {
      this.playSample('typewriter', 0.65 * vol);
    }, 540);
  }

  // Crystalline discovery double-harmonic (Bookmark / Passport Stamp)
  playBookmark(arg?: number | unknown) {
    if (this.isMuted) return;
    const vol = this.parseVol(arg);
    this.playSample('select', 1.0 * vol);
    setTimeout(() => {
      this.playSample('singing_bowl', 0.85 * vol);
    }, 90);
    setTimeout(() => {
      this.playSample('chime', 0.60 * vol);
    }, 240);
  }

  // Space-time cosmic time dilation + sub-boom (Geological Epoch Shift)
  playEpochShift(arg?: number | unknown) {
    if (this.isMuted) return;
    const vol = this.parseVol(arg);
    this.playSample('whoosh', 0.85 * vol);
    setTimeout(() => {
      this.playSample('warp', 1.0 * vol);
    }, 80);
    setTimeout(() => {
      this.playSample('seismic', 0.90 * vol);
    }, 240);
  }

  // High-tech spectral radiometric laser sweep
  playScannerBeam(arg?: number | unknown) {
    if (this.isMuted) return;
    const vol = this.parseVol(arg);
    this.playSample('laser', 1.0 * vol);
    setTimeout(() => {
      this.playSample('calibrate', 0.70 * vol);
    }, 120);
  }

  // Precision dimensional caliper tick
  playCaliperMeasure(arg?: number | unknown) {
    if (this.isMuted) return;
    const vol = this.parseVol(arg);
    this.playSample('calibrate', 0.95 * vol);
    setTimeout(() => {
      this.playSample('tick', 0.85 * vol);
    }, 60);
  }

  // ─── Dual-Engine Cinematic Ambient Soundscape ───

  public async startAmbient(epochId = '01-hadean') {
    if (this.isAmbientRunning && this.currentEpoch === epochId) {
      return;
    }
    const ctx = this.getContext();
    if (!ctx || ctx.state === 'closed') return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }
    if (ctx.state !== 'running') return;

    this.currentEpoch = epochId;
    const config = AMBIENT_CATALOG[epochId] || AMBIENT_CATALOG['default'];
    this.targetAmbientVolume = config.volume;
    this.currentBaseCutoff = config.baseCutoff;

    if (this.stopAmbientTimer) {
      clearTimeout(this.stopAmbientTimer);
      this.stopAmbientTimer = null;
    }

    try {
      // 1. If already running, perform smooth crossfade
      if (this.isAmbientRunning && this.ambientGain && this.ambientFilter) {
        this.crossfadeAmbientTrack(config);
        return;
      }

      // 2. Setup Audio Graph
      // Master Ambient Gain Node
      const masterGain = ctx.createGain();
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(this.targetAmbientVolume, now + 1.8);
      masterGain.connect(ctx.destination);
      this.ambientGain = masterGain;

      // Resonant Lowpass Filter (Warm acoustic air without harshness)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(config.baseCutoff, now);
      filter.Q.setValueAtTime(1.2, now);
      this.ambientFilter = filter;

      // Stereo Field Panner
      if (ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(0, now);
        filter.connect(panner);
        panner.connect(masterGain);
        this.ambientPanner = panner;
      } else {
        filter.connect(masterGain);
      }

      this.isAmbientRunning = true;

      // 3. Load & Loop the Cinematic Studio Recording (No synthetic buzzing)
      const seq = ++this.ambientLoadSeq;
      this.playAmbientBuffer(config.url, filter, seq);
    } catch {
      // Safe fallback on restricted audio contexts
    }
  }

  private async playAmbientBuffer(url: string, destinationNode: AudioNode, seq: number) {
    const ctx = this.getContext();
    if (!ctx || ctx.state === 'closed') return;

    try {
      const buffer = await this.loadBufferFromUrl(url);
      if (!buffer || !this.isAmbientRunning || seq !== this.ambientLoadSeq) return;

      // Stop previous source & track gain if any
      if (this.ambientSource) {
        try {
          this.ambientSource.stop();
          this.ambientSource.disconnect();
        } catch {}
      }
      if (this.ambientTrackGain) {
        try {
          this.ambientTrackGain.disconnect();
        } catch {}
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const trackGain = ctx.createGain();
      trackGain.gain.setValueAtTime(1.0, ctx.currentTime);
      source.connect(trackGain);
      trackGain.connect(destinationNode);
      source.start();

      this.ambientSource = source;
      this.ambientTrackGain = trackGain;
    } catch {}
  }

  private async crossfadeAmbientTrack(config: AmbientConfig) {
    const ctx = this.getContext();
    if (!ctx || !this.ambientFilter || ctx.state !== 'running') return;

    const seq = ++this.ambientLoadSeq;

    try {
      const now = ctx.currentTime;
      // Morph filter cutoff smoothly to new epoch aesthetic
      this.ambientFilter.frequency.setTargetAtTime(config.baseCutoff, now, 0.8);
      this.currentBaseCutoff = config.baseCutoff;

      // Load new buffer
      const newBuffer = await this.loadBufferFromUrl(config.url);
      if (!newBuffer || !this.isAmbientRunning || !this.ambientFilter || seq !== this.ambientLoadSeq) return;

      const fadeNow = ctx.currentTime;
      const oldSource = this.ambientSource;
      const oldTrackGain = this.ambientTrackGain;

      // Create new buffer source with its own fade-in gain
      const newSource = ctx.createBufferSource();
      newSource.buffer = newBuffer;
      newSource.loop = true;

      const newTrackGain = ctx.createGain();
      newTrackGain.gain.setValueAtTime(0.0001, fadeNow);
      newTrackGain.gain.linearRampToValueAtTime(1.0, fadeNow + 1.4);

      newSource.connect(newTrackGain);
      newTrackGain.connect(this.ambientFilter);
      newSource.start(fadeNow);
      this.ambientSource = newSource;
      this.ambientTrackGain = newTrackGain;

      // Smoothly ramp down old track gain before stopping & disconnecting both nodes
      if (oldTrackGain) {
        const curVal = Math.max(0.0001, oldTrackGain.gain.value);
        oldTrackGain.gain.cancelScheduledValues(fadeNow);
        oldTrackGain.gain.setValueAtTime(curVal, fadeNow);
        oldTrackGain.gain.linearRampToValueAtTime(0.0001, fadeNow + 1.4);
      }

      if (oldSource || oldTrackGain) {
        const timer = setTimeout(() => {
          this.crossfadeTimers.delete(timer);
          try {
            oldSource?.stop();
            oldSource?.disconnect();
          } catch {}
          try {
            oldTrackGain?.disconnect();
          } catch {}
        }, 1500);
        this.crossfadeTimers.add(timer);
      }
    } catch {}
  }

  public setAmbientEpoch(epochId: string) {
    if (!this.isAmbientRunning) {
      this.startAmbient(epochId);
      return;
    }
    const config = AMBIENT_CATALOG[epochId] || AMBIENT_CATALOG['default'];
    this.currentEpoch = epochId;
    this.crossfadeAmbientTrack(config);
  }

  public stopAmbient(immediate = false) {
    if (!this.isAmbientRunning || !this.ctx) return;

    // Mark stopped immediately so a rapid Mute -> Unmute restarts cleanly
    this.isAmbientRunning = false;
    this.ambientLoadSeq++;

    for (const t of this.crossfadeTimers) {
      clearTimeout(t);
    }
    this.crossfadeTimers.clear();

    if (this.stopAmbientTimer) {
      clearTimeout(this.stopAmbientTimer);
      this.stopAmbientTimer = null;
    }

    const gainToFade = this.ambientGain;
    const sourceToStop = this.ambientSource;
    const trackGainToDisconnect = this.ambientTrackGain;
    const filterToDisconnect = this.ambientFilter;
    const pannerToDisconnect = this.ambientPanner;

    this.ambientGain = null;
    this.ambientSource = null;
    this.ambientTrackGain = null;
    this.ambientFilter = null;
    this.ambientPanner = null;

    if (!gainToFade) {
      try {
        sourceToStop?.stop();
        sourceToStop?.disconnect();
        trackGainToDisconnect?.disconnect();
      } catch {}
      return;
    }

    try {
      const now = this.ctx.currentTime;
      const currentVal = Math.max(0.0001, gainToFade.gain.value);
      gainToFade.gain.cancelScheduledValues(now);
      gainToFade.gain.setValueAtTime(currentVal, now);
      const fadeTime = immediate ? 0.05 : 0.6;
      gainToFade.gain.linearRampToValueAtTime(0.0001, now + fadeTime);

      this.stopAmbientTimer = setTimeout(() => {
        try {
          sourceToStop?.stop();
          sourceToStop?.disconnect();
        } catch {}
        try {
          trackGainToDisconnect?.disconnect();
          filterToDisconnect?.disconnect();
          pannerToDisconnect?.disconnect();
          gainToFade.disconnect();
        } catch {}
        this.stopAmbientTimer = null;
      }, fadeTime * 1000 + 50);
    } catch {}
  }

  // Interactive Sonoric Landscape modulation via cursor dynamics
  public modulateAmbientWithCursor(normX: number, normY: number, velocity: number) {
    if (!this.isAmbientRunning || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      // Stereo Field Panning (-0.45 to +0.45)
      if (this.ambientPanner) {
        this.ambientPanner.pan.setTargetAtTime(Math.max(-0.45, Math.min(0.45, normX * 0.4)), now, 0.12);
      }
      // Dynamic Filter Air & Brightness
      if (this.ambientFilter) {
        const targetFreq = Math.max(160, Math.min(1100, this.currentBaseCutoff + normY * 360));
        this.ambientFilter.frequency.setTargetAtTime(targetFreq, now, 0.14);
      }
    } catch {}
  }

  // Duck ambient volume when tab is blurred or during high-impact sequences
  public duckAmbient(isDucked: boolean) {
    if (!this.isAmbientRunning || !this.ctx || !this.ambientGain || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const target = isDucked ? 0.0001 : this.targetAmbientVolume;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(target, now, 0.35);
    } catch {}
  }
}

// Global Singleton Instance
export const soundEngine = new MasterSoundEngine();

export function useGlobalSound() {
  const audioMuted = useAppStore((s) => s.audioMuted);
  const soundBoost = useAppStore((s) => s.soundBoost);
  const toggleSoundBoost = useAppStore((s) => s.toggleSoundBoost);
  const setSoundBoost = useAppStore((s) => s.setSoundBoost);

  const playClick = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playClick(arg);
    },
    [audioMuted]
  );

  const playHeavyClick = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playHeavyClick(arg);
    },
    [audioMuted]
  );

  const playHapticClick = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playHapticClick(arg);
    },
    [audioMuted]
  );

  const playSnap = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playSnap(arg);
    },
    [audioMuted]
  );

  const playHover = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playHover(arg);
    },
    [audioMuted]
  );

  const playSelect = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playSelect(arg);
    },
    [audioMuted]
  );

  const playConfirm = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playConfirm(arg);
    },
    [audioMuted]
  );

  const playStamp = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playStamp(arg);
    },
    [audioMuted]
  );

  const playLaser = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playLaser(arg);
    },
    [audioMuted]
  );

  const playFootstep = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playFootstep(arg);
    },
    [audioMuted]
  );

  const playChime = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playChime(arg);
    },
    [audioMuted]
  );

  const playSingingBowl = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playSingingBowl(arg);
    },
    [audioMuted]
  );

  const playShatter = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playShatter(arg);
    },
    [audioMuted]
  );

  const playWarp = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playWarp(arg);
    },
    [audioMuted]
  );

  const playCalibrate = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playCalibrate(arg);
    },
    [audioMuted]
  );

  const playTick = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playTick(arg);
    },
    [audioMuted]
  );

  const playSeismicRumble = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playSeismicRumble(arg);
    },
    [audioMuted]
  );

  const playUnlock = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playUnlock(arg);
    },
    [audioMuted]
  );

  const playToggle = useCallback(
    (isOn?: boolean | unknown) => {
      if (!audioMuted) soundEngine.playToggle(isOn);
    },
    [audioMuted]
  );

  const playDrawerOpen = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playDrawerOpen(arg);
    },
    [audioMuted]
  );

  const playDrawerClose = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playDrawerClose(arg);
    },
    [audioMuted]
  );

  const playTypewriter = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playTypewriter(arg);
    },
    [audioMuted]
  );

  const playSwipe = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playSwipe(arg);
    },
    [audioMuted]
  );

  const playImpact = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playImpact(arg);
    },
    [audioMuted]
  );

  const playBell = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playBell(arg);
    },
    [audioMuted]
  );

  const playGlass = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playGlass(arg);
    },
    [audioMuted]
  );

  const playWhoosh = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playWhoosh(arg);
    },
    [audioMuted]
  );

  const playGateEcho = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playGateEcho(arg);
    },
    [audioMuted]
  );

  // ── Bespoke Handlers ──
  const playInspect = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playInspect(arg);
    },
    [audioMuted]
  );

  const playMintCert = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playMintCert(arg);
    },
    [audioMuted]
  );

  const playBookmark = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playBookmark(arg);
    },
    [audioMuted]
  );

  const playEpochShift = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playEpochShift(arg);
    },
    [audioMuted]
  );

  const playScannerBeam = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playScannerBeam(arg);
    },
    [audioMuted]
  );

  const playCaliperMeasure = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playCaliperMeasure(arg);
    },
    [audioMuted]
  );

  const startAmbient = useCallback(
    (epochId?: string) => {
      if (!audioMuted) soundEngine.startAmbient(epochId);
    },
    [audioMuted]
  );

  const setAmbientEpoch = useCallback((epochId: string) => {
    soundEngine.setAmbientEpoch(epochId);
  }, []);

  const stopAmbient = useCallback((immediate?: boolean) => {
    soundEngine.stopAmbient(immediate);
  }, []);

  const playTear = useCallback(
    (arg?: number | unknown) => {
      if (!audioMuted) soundEngine.playTear(arg);
    },
    [audioMuted]
  );

  const unlockAudio = useCallback(() => {
    soundEngine.unlockAudio();
  }, []);

  const modulateAmbientWithCursor = useCallback(
    (normX: number, normY: number, velocity: number) => {
      if (!audioMuted) soundEngine.modulateAmbientWithCursor(normX, normY, velocity);
    },
    [audioMuted]
  );

  return {
    playClick,
    playHeavyClick,
    playHapticClick,
    playSnap,
    playHover,
    playSelect,
    playConfirm,
    playStamp,
    playTear,
    playLaser,
    playFootstep,
    playChime,
    playSingingBowl,
    playShatter,
    playWarp,
    playCalibrate,
    playTick,
    playSeismicRumble,
    playUnlock,
    playToggle,
    playDrawerOpen,
    playDrawerClose,
    playTypewriter,
    playSwipe,
    playImpact,
    playBell,
    playGlass,
    playWhoosh,
    playGateEcho,
    // Bespoke actions
    playInspect,
    playMintCert,
    playBookmark,
    playEpochShift,
    playScannerBeam,
    playCaliperMeasure,
    // Ambient controls
    startAmbient,
    setAmbientEpoch,
    stopAmbient,
    unlockAudio,
    modulateAmbientWithCursor,
    // 10x Boost State & Controls
    soundBoost,
    toggleSoundBoost,
    setSoundBoost,
  };
}
