import type { AudioSettings, PowerUpKind } from './types';

export class ParkourAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private playingMusic = false;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings = {
    muted: false,
    sfxVolume: 0.75,
    musicVolume: 0.45,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const sfx = this.settings.muted ? 0 : this.settings.sfxVolume;
    const mus = this.settings.muted ? 0 : this.settings.musicVolume;
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.02);
    this.musicGain.gain.setTargetAtTime(mus * 0.28, now, 0.03);
  }

  public startMusic(): void {
    if (this.playingMusic) return;
    this.playingMusic = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stepIdx = 0;

    const bassNotes = [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 196.0, 220.0];
    const leadNotes = [
      523.25, 0, 659.25, 587.33, 523.25, 659.25, 783.99, 0,
      587.33, 0, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33,
    ];

    const stepMs = 113;
    this.musicTimer = window.setInterval(() => {
      if (!this.playingMusic || !this.ctx || !this.musicGain) return;
      if (this.settings.muted || this.settings.musicVolume <= 0.01) return;
      if (this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime;
      const idx = this.stepIdx++;

      if (idx % 2 === 0) {
        const freq = bassNotes[(idx / 2) % bassNotes.length];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.18);
      }

      const lead = leadNotes[idx % leadNotes.length];
      if (lead > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(lead, now);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    }, stepMs);
  }

  public stopMusic(): void {
    this.playingMusic = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const jitter = 0.96 + Math.random() * 0.08;
    osc.frequency.setValueAtTime(freqStart * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * jitter), now + duration);
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playCoin(): void { this.playTone(987.77, 1318.51, 0.12, 'sine', 0.22); }
  public playJump(): void {
    this.playTone(235, 520, 0.13, 'triangle', 0.22);
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.ensurePinkNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.12);
    bp.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 1.1, 0.16);
    src.stop(now + 0.16);
  }
  public playDoubleJump(): void {
    this.playTone(390, 880, 0.16, 'triangle', 0.24);
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.ensurePinkNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    bp.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 1.1, 0.2);
    src.stop(now + 0.2);
  }
  public playSlide(): void { this.playTone(320, 110, 0.2, 'sawtooth', 0.14); }
  public playLaneSwitch(): void { this.playTone(340, 470, 0.075, 'sine', 0.15); }
  public playTurn90(): void { this.playTone(380, 740, 0.15, 'triangle', 0.25); }
  public playSpeedBoost(): void { this.playTone(330, 1100, 0.28, 'sawtooth', 0.2); }
  public playLand(): void {
    this.playTone(125, 48, 0.095, 'triangle', 0.26);
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.ensurePinkNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(740, now);
    bp.frequency.exponentialRampToValueAtTime(260, now + 0.075);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 1.1, 0.095);
    src.stop(now + 0.095);
  }

  public playPickupItem(): void {
    this.playTone(587.33, 880, 0.1, 'triangle', 0.24);
    window.setTimeout(() => this.playTone(880, 1318.5, 0.14, 'sine', 0.26), 65);
  }

  public playUsePowerUp(kind: PowerUpKind): void {
    switch (kind) {
      case 'nitro':
        this.playTone(220, 1280, 0.35, 'sawtooth', 0.24);
        break;
      case 'magnet':
        this.playTone(440, 880, 0.22, 'sine', 0.24);
        break;
      case 'jetpack':
        this.playTone(180, 620, 0.32, 'sawtooth', 0.22);
        break;
      case 'shield':
        this.playTone(520, 980, 0.25, 'triangle', 0.26);
        break;
      case 'rocket':
        this.playTone(620, 180, 0.28, 'sawtooth', 0.24);
        break;
      case 'freeze':
        this.playTone(1180, 760, 0.22, 'sine', 0.26);
        break;
      case 'slime':
        this.playTone(280, 130, 0.18, 'triangle', 0.24);
        break;
    }
  }

  public playShieldBlock(): void {
    this.playTone(720, 320, 0.2, 'triangle', 0.28);
  }

  public playExplosion(): void {
    this.playTone(160, 48, 0.3, 'sawtooth', 0.3);
  }

  public playFreezeHit(): void {
    this.playTone(1320, 1760, 0.24, 'sine', 0.26);
  }

  public playSlimeHit(): void {
    this.playTone(360, 120, 0.24, 'sawtooth', 0.22);
  }

  public playRespawn(): void {
    this.playTone(280, 110, 0.22, 'sawtooth', 0.24);
    window.setTimeout(() => {
      this.playTone(440, 660, 0.18, 'sine', 0.2);
    }, 90);
  }

  public playCountdownBeep(isHigh: boolean): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const baseFreq = isHigh ? 659.25 : 440.0;
    const dur = isHigh ? 0.23 : 0.19;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq * 2, now);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.32, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isHigh ? 0.34 : 0.3, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.015);
    osc2.stop(now + dur + 0.015);
  }

  public playRefereeWhistle(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const dur = 0.48;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.32, now + 0.018);
    master.gain.setValueAtTime(0.3, now + dur - 0.09);
    master.gain.exponentialRampToValueAtTime(0.001, now + dur);
    master.connect(this.sfxGain);

    // Dual metallic whistle tones (~2880Hz + ~3140Hz)
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(2880, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(3140, now);

    const gainB = ctx.createGain();
    gainB.gain.setValueAtTime(0.28, now);

    // Classic referee pea-whistle trill/vibrato LFO (~29Hz)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(29, now);

    const lfoFreqDepth = ctx.createGain();
    lfoFreqDepth.gain.setValueAtTime(135, now);
    lfo.connect(lfoFreqDepth);
    lfoFreqDepth.connect(oscA.frequency);
    lfoFreqDepth.connect(oscB.frequency);

    const lfoAmpDepth = ctx.createGain();
    lfoAmpDepth.gain.setValueAtTime(0.09, now);
    lfo.connect(lfoAmpDepth);
    lfoAmpDepth.connect(master.gain);

    // Breathy air hiss through bandpass filter
    const bufferLen = Math.floor(ctx.sampleRate * dur);
    const noiseBuf = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3000, now);
    bp.Q.setValueAtTime(3.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);

    oscA.connect(master);
    oscB.connect(gainB);
    gainB.connect(master);
    noise.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(master);

    oscA.start(now);
    oscB.start(now);
    lfo.start(now);
    noise.start(now);

    const stopAt = now + dur + 0.02;
    oscA.stop(stopAt);
    oscB.stop(stopAt);
    lfo.stop(stopAt);
    noise.stop(stopAt);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => {
        this.playTone(n, n * 1.02, 0.24, 'triangle', 0.28);
      }, idx * 95);
    });
  }

  public playWorldUnlock(): void {
    const notes = [587.33, 880, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      window.setTimeout(() => {
        this.playTone(n, n * 1.04, 0.2, 'triangle', 0.26);
        this.playTone(n * 2, n * 2.02, 0.14, 'sine', 0.12);
      }, idx * 70);
    });
  }

  public playErrorBuzz(): void {
    this.playTone(190, 145, 0.11, 'sawtooth', 0.18);
    window.setTimeout(() => {
      this.playTone(150, 115, 0.14, 'sawtooth', 0.18);
    }, 85);
  }

  private ensurePinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.pinkNoiseBuffer && this.pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 2.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = buf.getChannelData(0);
    // Paul Kellet's 7-stage pink noise filter for warm, natural human breath texture
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }
    this.pinkNoiseBuffer = buf;
    return buf;
  }

  /**
   * Realistic dynamic human athletic breathing & panting ("hafani awaj").
   * Soft rhythmic inhale/exhale at low exertion; sharper, faster "huff-puff" panting at high exertion.
   */
  public playBreathCycle(exertion01: number, isInhale: boolean): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;

    const e = Math.max(0, Math.min(1, exertion01));
    const now = ctx.currentTime;
    const dur = isInhale ? 0.22 - e * 0.07 : 0.27 - e * 0.09;
    const peakGain = (isInhale ? 0.13 : 0.19) + e * (isInhale ? 0.14 : 0.22);

    const src = ctx.createBufferSource();
    src.buffer = this.ensurePinkNoiseBuffer(ctx);
    const offset = Math.random() * Math.max(0.1, src.buffer.duration - dur - 0.1);

    // Primary vocal-tract bandpass formant
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    const baseFreq = isInhale ? 1120 + e * 240 : 610 + e * 180;
    const endFreq = isInhale ? baseFreq * 1.14 : baseFreq * 0.78;
    bp.frequency.setValueAtTime(baseFreq * (0.95 + Math.random() * 0.1), now);
    bp.frequency.exponentialRampToValueAtTime(Math.max(220, endFreq), now + dur);
    bp.Q.setValueAtTime(isInhale ? 2.4 : 1.85, now);

    // Gentle low-pass smoothing to keep breath warm and organic (zero harsh hiss)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400 + e * 650, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0008, now);
    const attack = isInhale ? dur * 0.38 : dur * 0.22;
    env.gain.linearRampToValueAtTime(peakGain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(env);
    env.connect(this.sfxGain);

    // Secondary airy mouth-panting overtone when tired/sprinting hard (50%-100% progress)
    if (!isInhale && e > 0.42) {
      const airBp = ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.setValueAtTime(1480, now);
      airBp.Q.setValueAtTime(3.2, now);
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0006, now);
      airGain.gain.linearRampToValueAtTime(0.075 * e, now + dur * 0.25);
      airGain.gain.exponentialRampToValueAtTime(0.0006, now + dur * 0.92);
      src.connect(airBp);
      airBp.connect(airGain);
      airGain.connect(this.sfxGain);
    }

    src.start(now, offset, dur + 0.02);
    src.stop(now + dur + 0.02);
  }

  /**
   * Short, punchy athletic exertion grunt / sharp breath ("huh!" / "hyah!") on Jump & Double Jump.
   */
  public playExertionGrunt(isDoubleJump: boolean): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const dur = isDoubleJump ? 0.145 : 0.115;

    // Vocalized glottal formant
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const fStart = isDoubleJump ? 215 : 178;
    const fEnd = isDoubleJump ? 142 : 124;
    osc.frequency.setValueAtTime(fStart * (0.96 + Math.random() * 0.08), now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + dur);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(isDoubleJump ? 560 : 490, now);
    formant.Q.setValueAtTime(2.6, now);

    const vocalEnv = ctx.createGain();
    vocalEnv.gain.setValueAtTime(0.001, now);
    vocalEnv.gain.linearRampToValueAtTime(isDoubleJump ? 0.18 : 0.14, now + 0.018);
    vocalEnv.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(formant);
    formant.connect(vocalEnv);
    vocalEnv.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.015);

    // Crisp outward air puff blended with grunt
    const puff = ctx.createBufferSource();
    puff.buffer = this.ensurePinkNoiseBuffer(ctx);
    const puffBp = ctx.createBiquadFilter();
    puffBp.type = 'bandpass';
    puffBp.frequency.setValueAtTime(isDoubleJump ? 980 : 820, now);
    puffBp.Q.setValueAtTime(1.6, now);

    const puffEnv = ctx.createGain();
    puffEnv.gain.setValueAtTime(0.001, now);
    puffEnv.gain.linearRampToValueAtTime(isDoubleJump ? 0.24 : 0.18, now + 0.015);
    puffEnv.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.03);

    puff.connect(puffBp);
    puffBp.connect(puffEnv);
    puffEnv.connect(this.sfxGain);
    puff.start(now, Math.random() * 1.2, dur + 0.04);
    puff.stop(now + dur + 0.04);
  }

  /**
   * Weighty leather hiking/parkour boot footstep thud + stone grit scuff synced to stride.
   */
  public playBootFootstep(isRight: boolean, speedRatio = 1): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const pitchBias = isRight ? 1.05 : 0.94;
    const volScale = Math.min(1.2, 0.78 + speedRatio * 0.24);

    // Solid heel-strike sub-thud on stone/wood
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(104 * pitchBias, now);
    osc.frequency.exponentialRampToValueAtTime(42 * pitchBias, now + 0.072);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.21 * volScale, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.076);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.084);

    // Crisp stone-grit boot scuff using pink noise bandpass
    const scuff = ctx.createBufferSource();
    scuff.buffer = this.ensurePinkNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1220 * pitchBias, now);
    bp.Q.setValueAtTime(1.75, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.115 * volScale, now + 0.007);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
    scuff.connect(bp);
    bp.connect(sg);
    sg.connect(this.sfxGain);
    scuff.start(now, Math.random() * 1.4, 0.06);
    scuff.stop(now + 0.06);
  }

  /**
   * Heavy stone footstep impact thud paired with a forceful landing exhale.
   */
  public playHeavyLandExhale(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;

    // Deep grounded boot landing impact
    this.playTone(116, 42, 0.12, 'triangle', 0.34);
    this.playBootFootstep(true, 1.25);
    // Sharp compressed exhale ("hff!")
    this.playBreathCycle(0.72, false);
  }

  /**
   * Deep, relieved post-sprint exhale sigh when crossing the Finish Line.
   */
  public playRelievedBreath(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.12;
    const dur = 0.78;
    const src = ctx.createBufferSource();
    src.buffer = this.ensurePinkNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(760, now);
    bp.frequency.exponentialRampToValueAtTime(380, now + dur);
    bp.Q.setValueAtTime(1.9, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 0.14);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.sfxGain);
    src.start(now, 0.25, dur + 0.03);
    src.stop(now + dur + 0.03);
  }

  /**
   * Crisp metallic-gold swipe & grab chime when snatching the Golden Phone/Relic from the Guard.
   */
  public playSnatchWhoosh(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Fast air swipe
    const src = ctx.createBufferSource();
    src.buffer = this.ensurePinkNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
    bp.Q.setValueAtTime(2.0, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now, 0.1, 0.2);
    src.stop(now + 0.2);

    // Metallic golden relic shimmer glint
    this.playTone(1046.5, 1567.98, 0.12, 'triangle', 0.24);
    window.setTimeout(() => this.playTone(1567.98, 2093.0, 0.16, 'sine', 0.22), 55);
  }

  /**
   * Angry Guard shout formant burst ("HEY!!") followed by a sharp security whistle blast.
   */
  public playGuardShoutAlert(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Vocalized angry shout formant ("HEY!")
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(168, now);
    osc.frequency.exponentialRampToValueAtTime(225, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(132, now + 0.26);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(780, now);
    formant.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
    formant.Q.setValueAtTime(2.8, now);

    const vocalGain = ctx.createGain();
    vocalGain.gain.setValueAtTime(0.001, now);
    vocalGain.gain.linearRampToValueAtTime(0.34, now + 0.025);
    vocalGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(formant);
    formant.connect(vocalGain);
    vocalGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);

    // Sharp security whistle alert right after shout
    window.setTimeout(() => {
      this.playRefereeWhistle();
    }, 130);
  }

  /**
   * Heavy approaching pursuer combat-boot footstep thump scaled by proximity (0 = far, 1 = right behind).
   */
  public playPursuerFootstep(proximity01: number, isRight: boolean): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const prox = Math.max(0.1, Math.min(1, proximity01));
    const now = ctx.currentTime;
    const pitch = isRight ? 74 : 66;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.095);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28 * prox, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.115);
  }

  /**
   * Heavy trip/scuff impact thud + startled gasp when clipping an obstacle (1st stumble).
   */
  public playStumbleImpact(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(155, 52, 0.18, 'sawtooth', 0.32);
    this.playTone(220, 95, 0.14, 'triangle', 0.24);
    this.playExertionGrunt(false);
  }

  /**
   * Dramatic arrest / capture low-brass sting when the Guard tackles and catches the player.
   */
  public playBustedSting(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    // Heavy impact slam + ominous descending arrest chord
    this.playTone(130, 42, 0.34, 'sawtooth', 0.36);
    this.playTone(293.66, 220.0, 0.26, 'sawtooth', 0.24);
    window.setTimeout(() => {
      this.playTone(220.0, 146.83, 0.42, 'sawtooth', 0.28);
      this.playTone(110.0, 82.41, 0.48, 'triangle', 0.3);
    }, 140);
  }

  public playCrystalChime(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(987.77, 1318.5, 0.14, 'sine', 0.2);
    window.setTimeout(() => {
      this.playTone(1318.5, 1975.5, 0.18, 'triangle', 0.18);
    }, 55);
  }

  public playSlideWhoosh(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const buf = this.ensurePinkNoiseBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.36);
    filter.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.42);
  }

  public playWallRunAttach(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(260, 120, 0.09, 'triangle', 0.24);
    this.playTone(440, 620, 0.11, 'sine', 0.12);
  }

  public playBouncePad(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(180, 680, 0.22, 'sine', 0.28);
    this.playTone(260, 880, 0.26, 'triangle', 0.2);
  }

  public playCheckpointChime(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(523.25, 659.25, 0.16, 'triangle', 0.22);
    window.setTimeout(() => this.playTone(659.25, 783.99, 0.18, 'triangle', 0.22), 70);
    window.setTimeout(() => this.playTone(783.99, 1046.5, 0.28, 'sine', 0.24), 140);
  }

  public playGoalPortal(): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      window.setTimeout(() => this.playTone(f, f * 1.03, 0.45, 'triangle', 0.24), i * 80);
    });
  }

  public dispose(): void {
    this.stopMusic();
    this.pinkNoiseBuffer = null;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
