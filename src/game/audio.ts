import { AreaId, FishRarity } from './types';

// Beat-chart tuned progressions & timbres per area:
// Area 1 (Beat 1 - Peaceful Warm Cozy): Cmaj7 -> Fmaj7 -> Am7 -> G6 kalimba/harp
// Area 2 (Beat 2 - Breezy Sea): Gmaj7 -> D -> Em7 -> Cmaj7 maritime marimba
// Area 3 (Beat 3 - Cozy Mysterious): Am9 -> Dm7 -> Fmaj7#11 -> E7sus4 forest/cave celesta
// Area 4 (Beat 2 - Ethereal Underwater): Fmaj9 -> G6sus -> Em9 -> Dm9 glass harp
// Area 5 (Beat 4 - Sacred Climax): Em7 -> Gmaj7 -> Am7 -> Bm7 solemn chimes -> Radiant Cmaj9 on ending

type MusicContextKey =
  | 'intro_happy'
  | 'intro_tense'
  | 'beat1'
  | 'beat2'
  | 'beat3'
  | 'beat2_uw'
  | 'beat4'
  | 'ending';

interface MusicThemeConfig {
  chords: number[][];
  tempoMs: number;
  wave: OscillatorType;
  padWave: OscillatorType;
  filterHz: number;
  harmonicMix: number;
  notePeak: number;
  padPeak: number;
  decaySec: number;
}

const MUSIC_THEMES: Record<MusicContextKey, MusicThemeConfig> = {
  intro_happy: {
    chords: [
      [261.63, 329.63, 392.0, 523.25, 659.25, 523.25],
      [196.0, 293.66, 392.0, 493.88, 587.33, 493.88],
      [220.0, 329.63, 440.0, 523.25, 659.25, 523.25],
      [174.61, 261.63, 349.23, 440.0, 523.25, 440.0],
    ],
    tempoMs: 360,
    wave: 'sine',
    padWave: 'sine',
    filterHz: 3100,
    harmonicMix: 0.3,
    notePeak: 0.24,
    padPeak: 0.09,
    decaySec: 0.85,
  },
  intro_tense: {
    chords: [
      [110.0, 164.81, 220.0, 261.63, 220.0, 164.81],
      [116.54, 174.61, 233.08, 261.63, 233.08, 174.61],
      [98.0, 146.83, 196.0, 233.08, 196.0, 146.83],
      [82.41, 123.47, 164.81, 207.65, 164.81, 123.47],
    ],
    tempoMs: 310,
    wave: 'triangle',
    padWave: 'triangle',
    filterHz: 960,
    harmonicMix: 0.14,
    notePeak: 0.23,
    padPeak: 0.11,
    decaySec: 0.62,
  },
  beat1: {
    chords: [
      [261.63, 329.63, 392.0, 493.88, 523.25, 659.25],
      [349.23, 440.0, 523.25, 659.25, 523.25, 440.0],
      [220.0, 261.63, 329.63, 392.0, 440.0, 523.25],
      [196.0, 246.94, 293.66, 329.63, 392.0, 493.88],
    ],
    tempoMs: 520,
    wave: 'sine',
    padWave: 'sine',
    filterHz: 2500,
    harmonicMix: 0.24,
    notePeak: 0.22,
    padPeak: 0.085,
    decaySec: 1.15,
  },
  beat2: {
    chords: [
      [196.0, 246.94, 293.66, 369.99, 392.0, 493.88],
      [293.66, 369.99, 440.0, 587.33, 440.0, 369.99],
      [329.63, 392.0, 493.88, 587.33, 493.88, 392.0],
      [261.63, 329.63, 392.0, 493.88, 392.0, 329.63],
    ],
    tempoMs: 490,
    wave: 'triangle',
    padWave: 'sine',
    filterHz: 2200,
    harmonicMix: 0.18,
    notePeak: 0.2,
    padPeak: 0.08,
    decaySec: 1.0,
  },
  beat2_uw: {
    chords: [
      [174.61, 220.0, 261.63, 329.63, 392.0, 440.0],
      [196.0, 246.94, 293.66, 392.0, 440.0, 493.88],
      [164.81, 196.0, 246.94, 293.66, 369.99, 440.0],
    ],
    tempoMs: 740,
    wave: 'sine',
    padWave: 'sine',
    filterHz: 1100,
    harmonicMix: 0.3,
    notePeak: 0.2,
    padPeak: 0.09,
    decaySec: 1.8,
  },
  beat3: {
    chords: [
      [220.0, 261.63, 329.63, 392.0, 493.88, 329.63],
      [146.83, 220.0, 261.63, 349.23, 440.0, 349.23],
      [174.61, 220.0, 261.63, 329.63, 493.88, 392.0],
      [164.81, 220.0, 246.94, 329.63, 392.0, 293.66],
    ],
    tempoMs: 680,
    wave: 'triangle',
    padWave: 'triangle',
    filterHz: 1380,
    harmonicMix: 0.12,
    notePeak: 0.19,
    padPeak: 0.08,
    decaySec: 1.55,
  },
  beat4: {
    chords: [
      [164.81, 196.0, 246.94, 293.66, 392.0, 493.88],
      [196.0, 246.94, 293.66, 369.99, 440.0, 493.88],
      [220.0, 261.63, 329.63, 392.0, 493.88, 523.25],
      [246.94, 293.66, 369.99, 440.0, 587.33, 493.88],
    ],
    tempoMs: 620,
    wave: 'triangle',
    padWave: 'sine',
    filterHz: 1750,
    harmonicMix: 0.28,
    notePeak: 0.21,
    padPeak: 0.095,
    decaySec: 1.6,
  },
  ending: {
    chords: [
      [261.63, 329.63, 392.0, 493.88, 587.33, 659.25],
      [349.23, 440.0, 523.25, 659.25, 783.99, 659.25],
      [196.0, 293.66, 392.0, 493.88, 587.33, 783.99],
    ],
    tempoMs: 500,
    wave: 'sine',
    padWave: 'sine',
    filterHz: 2900,
    harmonicMix: 0.34,
    notePeak: 0.23,
    padPeak: 0.1,
    decaySec: 1.45,
  },
};

type AudioBus = 'alert' | 'feedback';

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private musicVolume = 0.8;
  private sfxVolume = 0.8;

  // Strict 4-Tier Audio Bus Hierarchy: Alert > Feedback > Ambience > Music
  private alertGain: GainNode | null = null;
  private feedbackGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicCrossfadeGain: GainNode | null = null;

  private ambientFilter: BiquadFilterNode | null = null;
  private ambientRunning = false;
  private currentArea: AreaId = 1;
  private endingResolved = false;
  private activeThemeKey: MusicContextKey = 'beat1';
  private pendingThemeKey: MusicContextKey | null = null;
  private crossfadeTimer: number | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private chordIdx = 0;
  private lastStepAt = 0;

  private ensureContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.ensureBuses();
    return this.ctx;
  }

  private ensureBuses(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    if (!this.alertGain) {
      this.alertGain = ctx.createGain();
      this.alertGain.gain.value = Math.max(0.2, this.sfxVolume * 1.15);
      this.alertGain.connect(ctx.destination);
    }
    if (!this.feedbackGain) {
      this.feedbackGain = ctx.createGain();
      this.feedbackGain.gain.value = this.sfxVolume * 0.92;
      this.feedbackGain.connect(ctx.destination);
    }
    if (!this.ambienceGain) {
      this.ambienceGain = ctx.createGain();
      this.ambienceGain.gain.value = 0.085 * Math.max(0.25, this.musicVolume);
      this.ambienceGain.connect(ctx.destination);
    }
    if (!this.musicGain) {
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.42 * this.musicVolume;
      this.musicGain.connect(ctx.destination);
    }
    if (!this.musicCrossfadeGain) {
      this.musicCrossfadeGain = ctx.createGain();
      this.musicCrossfadeGain.gain.value = 1.0;
      this.musicCrossfadeGain.connect(this.musicGain);
    }
  }

  public setVolumes(musicVol: number, sfxVol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, musicVol));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVol));
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Hierarchy: Alert (1.15x) > Feedback (0.92x) > Ambience (0.085x) & Music (0.42x)
    this.alertGain?.gain.setTargetAtTime(
      this.sfxVolume <= 0.01 ? 0 : Math.max(0.25, this.sfxVolume * 1.15),
      t,
      0.12
    );
    this.feedbackGain?.gain.setTargetAtTime(this.sfxVolume * 0.92, t, 0.12);
    this.ambienceGain?.gain.setTargetAtTime(
      this.musicVolume <= 0.01 ? 0 : 0.085 * Math.max(0.25, this.musicVolume),
      t,
      0.2
    );
    this.musicGain?.gain.setTargetAtTime(0.42 * this.musicVolume, t, 0.18);
  }

  public setEnvironmentAudio(mode: 'open' | 'cave' | 'underwater'): void {
    if (!this.ambientFilter || !this.ctx) return;
    const targetFreq = mode === 'underwater' ? 140 : mode === 'cave' ? 220 : 440;
    this.ambientFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.35);
  }

  private resolveThemeKey(areaId: AreaId, endingCompleted: boolean): MusicContextKey {
    if (endingCompleted && areaId === 5) return 'ending';
    if (areaId === 1) return 'beat1';
    if (areaId === 2) return 'beat2';
    if (areaId === 3) return 'beat3';
    if (areaId === 4) return 'beat2_uw';
    return 'beat4';
  }

  private transitionToTheme(nextTheme: MusicContextKey, immediate = false): void {
    if (nextTheme === this.activeThemeKey && this.pendingThemeKey === null) return;

    if (this.crossfadeTimer !== null) {
      clearTimeout(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }

    const ctx = this.ctx;
    if (immediate || !ctx || !this.musicCrossfadeGain) {
      this.activeThemeKey = nextTheme;
      this.pendingThemeKey = null;
      this.stepIdx = 0;
      this.chordIdx = 0;
      if (ctx && this.musicCrossfadeGain) {
        this.musicCrossfadeGain.gain.cancelScheduledValues(ctx.currentTime);
        this.musicCrossfadeGain.gain.setValueAtTime(1.0, ctx.currentTime);
      }
      return;
    }

    // Smooth musical crossfade transition (~1.1s fade out + fade in)
    this.pendingThemeKey = nextTheme;
    const now = ctx.currentTime;
    this.musicCrossfadeGain.gain.cancelScheduledValues(now);
    this.musicCrossfadeGain.gain.setTargetAtTime(0.02, now, 0.24);
    this.crossfadeTimer = window.setTimeout(() => {
      this.activeThemeKey = nextTheme;
      this.pendingThemeKey = null;
      this.stepIdx = 0;
      this.chordIdx = 0;
      if (this.ctx && this.musicCrossfadeGain) {
        this.musicCrossfadeGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.35);
      }
    }, 550);
  }

  public setIntroMusicPhase(phase: 'happy' | 'tense', immediate = false): void {
    this.transitionToTheme(phase === 'happy' ? 'intro_happy' : 'intro_tense', immediate);
  }

  public setAreaMusic(areaId: AreaId, endingCompleted: boolean): void {
    this.currentArea = areaId;
    this.endingResolved = endingCompleted;
    const nextTheme = this.resolveThemeKey(areaId, endingCompleted);
    this.transitionToTheme(nextTheme, false);
  }

  public startAmbient(): void {
    if (this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ambientRunning = true;
    this.ensureBuses();

    // Gentle ocean breeze noise routed into ambienceGain bus
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 440;
    this.ambientFilter = filter;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(this.ambienceGain!);

    noise.start();
    lfo.start();

    const scheduleNextNote = () => {
      if (!this.ambientRunning) return;
      this.playMusicBeat();
      const theme = MUSIC_THEMES[this.activeThemeKey];
      this.musicTimer = window.setTimeout(scheduleNextNote, theme.tempoMs);
    };
    scheduleNextNote();
  }

  private playMusicBeat(): void {
    if (this.musicVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicCrossfadeGain) return;

    const theme = MUSIC_THEMES[this.activeThemeKey];
    const chord = theme.chords[this.chordIdx % theme.chords.length];
    const now = ctx.currentTime;

    // Warm harmonic pad on measure start
    if (this.stepIdx === 0) {
      const padNotes =
        this.activeThemeKey === 'beat3' || this.activeThemeKey === 'beat4'
          ? [chord[0] * 0.5, chord[1], chord[2]]
          : [chord[0], chord[1], chord[2]];
      padNotes.forEach((pFreq) => {
        const pOsc = ctx.createOscillator();
        const pFilt = ctx.createBiquadFilter();
        const pGain = ctx.createGain();
        pOsc.type = theme.padWave;
        pOsc.frequency.setValueAtTime(pFreq, now);
        pFilt.type = 'lowpass';
        pFilt.frequency.value = Math.min(1300, theme.filterHz);

        pGain.gain.setValueAtTime(0.0005, now);
        pGain.gain.linearRampToValueAtTime(theme.padPeak, now + 0.35);
        pGain.gain.exponentialRampToValueAtTime(0.0005, now + 2.8);

        pOsc.connect(pFilt);
        pFilt.connect(pGain);
        pGain.connect(this.musicCrossfadeGain!);
        pOsc.start(now);
        pOsc.stop(now + 2.9);
      });
    }

    // Plucked melody voice tailored per Beat intensity
    const freq = chord[this.stepIdx % chord.length];
    const osc = ctx.createOscillator();
    const harmOsc = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = theme.wave;
    osc.frequency.setValueAtTime(freq, now);

    harmOsc.type = 'sine';
    harmOsc.frequency.setValueAtTime(freq * 2, now);
    harmGain.gain.value = theme.harmonicMix;

    filter.type = 'lowpass';
    filter.frequency.value = theme.filterHz;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(theme.notePeak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + theme.decaySec);

    osc.connect(filter);
    harmOsc.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicCrossfadeGain);

    osc.start(now);
    harmOsc.start(now);
    osc.stop(now + theme.decaySec + 0.1);
    harmOsc.stop(now + theme.decaySec + 0.1);

    this.stepIdx = (this.stepIdx + 1) % chord.length;
    if (this.stepIdx === 0) {
      this.chordIdx = (this.chordIdx + 1) % theme.chords.length;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideTo?: number,
    delay = 0,
    bus: AudioBus = 'feedback'
  ): void {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuses();
    const targetBus = bus === 'alert' ? this.alertGain : this.feedbackGain;
    if (!targetBus) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(targetBus);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playFilteredNoiseBurst(
    duration: number,
    startFreq: number,
    endFreq: number,
    volume: number,
    bus: AudioBus = 'feedback'
  ): void {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuses();
    const targetBus = bus === 'alert' ? this.alertGain : this.feedbackGain;
    if (!targetBus) return;

    const len = Math.max(128, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.4;
    const now = ctx.currentTime;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(targetBus);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playFootstep(surface: 'sand' | 'grass' | 'wood' | 'stone' | 'water'): void {
    const now = performance.now();
    if (now - this.lastStepAt < 380) return;
    this.lastStepAt = now;

    if (surface === 'water') {
      this.playTone(210 + Math.random() * 60, 0.14, 'sine', 0.08, 120);
      return;
    }
    const baseFreq =
      surface === 'wood'
        ? 155
        : surface === 'stone'
          ? 250
          : surface === 'sand'
            ? 115
            : 138;
    this.playTone(baseFreq + Math.random() * 25, 0.07, 'triangle', 0.065, baseFreq * 0.6);
  }

  public playJump(): void {
    this.playTone(240, 0.13, 'sine', 0.13, 440);
  }

  public playLand(surface: 'sand' | 'grass' | 'wood' | 'stone' | 'water'): void {
    if (surface === 'water') {
      this.playSplash();
      return;
    }
    const base = surface === 'wood' ? 130 : surface === 'stone' ? 175 : 100;
    this.playTone(base, 0.12, 'triangle', 0.12, base * 0.45);
  }

  public playUiClick(): void {
    this.playTone(640, 0.055, 'sine', 0.09, 800);
  }

  public playCastChargeTick(power01: number): void {
    const freq = 320 + power01 * 420;
    this.playTone(freq, 0.045, 'triangle', 0.075, freq + 45);
  }

  public playLineCastWhir(power01 = 0.5): void {
    // Crisp rod whip + spinning reel whir!
    this.playTone(240, 0.16, 'triangle', 0.18, 620 + power01 * 260);
    this.playFilteredNoiseBurst(0.45 + power01 * 0.25, 1900 + power01 * 900, 620, 0.22);
    this.playTone(760 + power01 * 220, 0.36, 'sine', 0.09, 340, 0.06);
  }

  public playCast(): void {
    this.playLineCastWhir(0.5);
  }

  public playSplash(): void {
    this.playFilteredNoiseBurst(0.24, 950, 260, 0.24);
    this.playTone(360, 0.22, 'sine', 0.18, 110);
    this.playTone(580, 0.15, 'triangle', 0.11, 210, 0.04);
  }

  public playBite(): void {
    // Priority ALERT bus — punchy water tug + high alert chime!
    this.playFilteredNoiseBurst(0.14, 720, 260, 0.22, 'alert');
    this.playTone(175, 0.14, 'triangle', 0.24, 92, 0, 'alert');
    this.playTone(740, 0.12, 'sine', 0.28, undefined, 0.02, 'alert');
    this.playTone(1108.73, 0.22, 'sine', 0.3, undefined, 0.09, 'alert');
  }

  public playReelTick(inSweetSpot = true): void {
    this.playTone(
      inSweetSpot ? 560 + Math.random() * 90 : 275 + Math.random() * 45,
      0.048,
      'triangle',
      inSweetSpot ? 0.105 : 0.08
    );
  }

  public playFishEscape(): void {
    this.playTone(410, 0.19, 'sine', 0.16, 220);
    this.playTone(270, 0.25, 'triangle', 0.13, 145, 0.12);
  }

  public playCatch(rarity: FishRarity = 'Umum'): void {
    // 1. Immediate physical water-breach whip & splash (shared tactile foundation scaled by tier)
    const isLeg = rarity === 'Legendaris';
    const isEpic = rarity === 'Epik';
    const isRare = rarity === 'Langka';

    this.playFilteredNoiseBurst(
      isLeg ? 0.55 : isEpic ? 0.42 : isRare ? 0.32 : 0.24,
      isLeg ? 1900 : 1450,
      isLeg ? 210 : 320,
      isLeg ? 0.34 : isEpic ? 0.28 : 0.22,
      isLeg || isEpic ? 'alert' : 'feedback'
    );

    // 2. Sub-bass impact punch so every catch has weight
    this.playTone(
      isLeg ? 115 : isEpic ? 135 : isRare ? 155 : 175,
      isLeg ? 0.45 : isEpic ? 0.34 : 0.2,
      'triangle',
      isLeg ? 0.34 : isEpic ? 0.27 : isRare ? 0.2 : 0.16,
      isLeg ? 38 : isEpic ? 48 : 78,
      0,
      isLeg || isEpic ? 'alert' : 'feedback'
    );

    // 3. Tiered melodic & harmonic signature
    if (isLeg) {
      // Majestic soaring golden fanfare + octave chime resonance
      const fanfare = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
      fanfare.forEach((f, idx) => {
        this.playTone(f, 0.48, 'sine', 0.26, undefined, 0.04 + idx * 0.075, 'alert');
      });
      this.playTone(1046.5, 0.85, 'triangle', 0.2, undefined, 0.32, 'alert');
      this.playTone(2093.0, 0.65, 'sine', 0.16, undefined, 0.44, 'alert');
    } else if (isEpic) {
      // Lush mystic violet arpeggio + glittering fifth chime
      const notes = [392.0, 493.88, 587.33, 739.99, 987.77, 1174.66];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.4, 'sine', 0.23, undefined, 0.03 + idx * 0.07, 'alert');
      });
      this.playTone(1479.98, 0.52, 'triangle', 0.14, undefined, 0.34);
    } else if (isRare) {
      // Crisp bright sky-blue sparkle climb
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.32, 'sine', 0.21, undefined, 0.02 + idx * 0.068);
      });
      this.playTone(1567.98, 0.36, 'triangle', 0.12, undefined, 0.28);
    } else {
      // Snappy cheerful cozy pop
      const notes = [440.0, 554.37, 659.25, 880.0];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.24, 'sine', 0.19, undefined, 0.02 + idx * 0.065);
      });
    }
  }

  public playChestOpen(rarity: 'normal' | 'rare' | 'legendary' = 'normal'): void {
    // Rich latch pop + triumphant chime chord
    this.playTone(185, 0.12, 'triangle', 0.2, 310);
    const notes =
      rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
        : rarity === 'rare'
          ? [440, 554.37, 659.25, 880, 1108.73]
          : [392, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      this.playTone(f, 0.38, 'sine', 0.21, undefined, 0.07 + i * 0.065);
    });
  }

  public playCaveTransition(entering: boolean): void {
    if (entering) {
      this.playTone(260, 0.38, 'sine', 0.15, 110);
      this.playTone(185, 0.45, 'triangle', 0.12, 92, 0.1);
    } else {
      this.playTone(220, 0.28, 'sine', 0.15, 440);
      this.playTone(330, 0.3, 'sine', 0.12, 523.25, 0.08);
    }
  }

  public playLowOxygenBeep(): void {
    this.playTone(580, 0.12, 'sine', 0.24, undefined, 0, 'alert');
  }

  public playGuardAlert(): void {
    this.playTone(440, 0.14, 'triangle', 0.26, 660, 0, 'alert');
    this.playTone(660, 0.22, 'triangle', 0.28, 520, 0.11, 'alert');
  }

  public playCoin(): void {
    this.playTone(987.77, 0.09, 'sine', 0.18);
    this.playTone(1318.51, 0.24, 'sine', 0.18, undefined, 0.07);
  }

  public playStardust(): void {
    [587.33, 783.99, 987.77, 1174.66].forEach((f, idx) => {
      this.playTone(f, 0.34, 'triangle', 0.16, undefined, idx * 0.07);
    });
  }

  public playTrauma(): void {
    this.playTone(155, 0.36, 'triangle', 0.26, 78, 0, 'alert');
    this.playTone(110, 0.28, 'sine', 0.22, 65, 0.06, 'alert');
  }

  public playRune(): void {
    this.playTone(392, 0.35, 'triangle', 0.2);
    this.playTone(587.33, 0.45, 'sine', 0.2, undefined, 0.1);
  }

  public playWishFinale(): void {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.playTone(f, 1.4, 'sine', 0.18, undefined, i * 0.14);
    });
  }

  public playStormWaveCrash(): void {
    this.playFilteredNoiseBurst(1.45, 780, 120, 0.34, 'alert');
    this.playTone(135, 0.9, 'triangle', 0.28, 48, 0, 'alert');
    this.playTone(88, 1.1, 'sine', 0.26, 38, 0.08, 'alert');
  }

  public dispose(): void {
    this.ambientRunning = false;
    if (this.musicTimer !== null) clearTimeout(this.musicTimer);
    if (this.crossfadeTimer !== null) clearTimeout(this.crossfadeTimer);
  }
}

export const cozyAudio = new CozyAudioEngine();
