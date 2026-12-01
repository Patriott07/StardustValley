import { AreaId } from './types';

// Beat-chart tuned progressions per area:
// Area 1 (Beat 1 - Peaceful Warm Cozy): Bright Cmaj7 -> Fmaj7 -> Am7 -> G6 kalimba/harp
// Area 2 (Beat 2 - Breezy Sea): Airy Gmaj7 -> Dmaj7 sailing chimes
// Area 3 (Beat 3 - Cozy Mysterious): D Dorian / Am7 forest & cave mystery
// Area 4 (Beat 2 - Ethereal Underwater): F Lydian suspended bell pads
// Area 5 (Beat 4 - Sacred Climax): E minor solemn -> Cmaj9 radiant when ending!

const AREA_PROGRESSIONS: Record<AreaId, number[][]> = {
  // Bright, peaceful, warm cozy chord arpeggios (no spooky bass!)
  1: [
    [261.63, 329.63, 392.0, 493.88, 523.25, 659.25], // Cmaj7
    [349.23, 440.0, 523.25, 659.25, 523.25, 440.0], // Fmaj7
    [220.0, 261.63, 329.63, 392.0, 440.0, 523.25], // Am7
    [196.0, 246.94, 293.66, 329.63, 392.0, 493.88], // G6
  ],
  // Breezy cheerful sea chimes
  2: [
    [196.0, 246.94, 293.66, 369.99, 392.0, 493.88], // Gmaj7
    [293.66, 369.99, 440.0, 587.33, 440.0, 369.99], // D
    [329.63, 392.0, 493.88, 587.33, 493.88, 392.0], // Em7
    [261.63, 329.63, 392.0, 493.88, 392.0, 329.63], // Cmaj7
  ],
  // Cozy mysterious forest & cave (Beat 3)
  3: [
    [220.0, 261.63, 329.63, 392.0, 440.0, 329.63], // Am7
    [293.66, 349.23, 440.0, 523.25, 440.0, 349.23], // Dm7
    [246.94, 293.66, 349.23, 440.0, 349.23, 293.66], // Bm7b5 soft
    [220.0, 293.66, 329.63, 392.0, 329.63, 261.63], // Asus4
  ],
  // Ethereal dreamy underwater (Beat 2)
  4: [
    [174.61, 220.0, 261.63, 329.63, 392.0, 440.0], // Fmaj9
    [196.0, 246.94, 293.66, 392.0, 440.0, 493.88], // G6sus
  ],
  // Sacred Grand Tree solemn -> radiant Cmaj9 finale (Beat 4)
  5: [
    [164.81, 196.0, 246.94, 293.66, 329.63, 392.0], // Em7
    [196.0, 246.94, 293.66, 369.99, 392.0, 493.88], // Gmaj7
    [220.0, 261.63, 329.63, 392.0, 440.0, 523.25], // Am7
    [246.94, 293.66, 369.99, 440.0, 493.88, 587.33], // Bm7
  ],
};

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private musicVolume = 0.8;
  private sfxVolume = 0.8;
  private masterMusicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientRunning = false;
  private currentArea: AreaId = 1;
  private endingResolved = false;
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
    return this.ctx;
  }

  public setVolumes(musicVol: number, sfxVol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, musicVol));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVol));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0.045 * this.musicVolume, this.ctx.currentTime, 0.2);
    }
    if (this.masterMusicGain && this.ctx) {
      this.masterMusicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.15);
    }
  }

  public setEnvironmentAudio(mode: 'open' | 'cave' | 'underwater'): void {
    if (!this.ambientFilter || !this.ctx) return;
    const targetFreq = mode === 'underwater' ? 130 : mode === 'cave' ? 210 : 420;
    this.ambientFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.25);
  }

  public setAreaMusic(areaId: AreaId, endingCompleted: boolean): void {
    this.currentArea = areaId;
    this.endingResolved = endingCompleted;
  }

  public startAmbient(): void {
    if (this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ambientRunning = true;

    this.masterMusicGain = ctx.createGain();
    this.masterMusicGain.gain.value = this.musicVolume;
    this.masterMusicGain.connect(ctx.destination);

    // Gentle sunlit ocean breeze
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.ambientFilter = filter;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.value = 0.045 * this.musicVolume;
    this.ambientGain = gain;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
    lfo.start();

    const scheduleNextNote = () => {
      if (!this.ambientRunning) return;
      this.playMusicBeat();
      const tempoMs =
        this.currentArea === 1
          ? 520
          : this.currentArea === 2
            ? 560
            : this.currentArea === 3
              ? 760
              : this.currentArea === 4
                ? 820
                : 700;
      this.musicTimer = window.setTimeout(scheduleNextNote, tempoMs);
    };
    scheduleNextNote();
  }

  private playMusicBeat(): void {
    if (this.musicVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterMusicGain) return;

    const chords =
      this.endingResolved && this.currentArea === 5
        ? AREA_PROGRESSIONS[1]
        : AREA_PROGRESSIONS[this.currentArea];

    const chord = chords[this.chordIdx % chords.length];
    const now = ctx.currentTime;

    // On beat 0 of each 6-note measure, play a warm cozy chord pad!
    if (this.stepIdx === 0) {
      const padNotes =
        this.currentArea === 1 || this.currentArea === 2 || this.endingResolved
          ? [chord[0], chord[1], chord[2]]
          : [chord[0] * 0.5, chord[1], chord[2]];
      padNotes.forEach((pFreq) => {
        const pOsc = ctx.createOscillator();
        const pFilt = ctx.createBiquadFilter();
        const pGain = ctx.createGain();
        pOsc.type = 'sine';
        pOsc.frequency.setValueAtTime(pFreq, now);
        pFilt.type = 'lowpass';
        pFilt.frequency.value = 1200;

        pGain.gain.setValueAtTime(0.0005, now);
        pGain.gain.linearRampToValueAtTime(0.065, now + 0.35);
        pGain.gain.exponentialRampToValueAtTime(0.0005, now + 2.8);

        pOsc.connect(pFilt);
        pFilt.connect(pGain);
        pGain.connect(this.masterMusicGain!);
        pOsc.start(now);
        pOsc.stop(now + 2.9);
      });
    }

    // Play plucked kalimba / acoustic harp melody note clearly & warmly
    const isMysterious = (this.currentArea === 3 || this.currentArea === 5) && !this.endingResolved;
    const freq = chord[this.stepIdx % chord.length];

    const osc = ctx.createOscillator();
    const harmOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = isMysterious ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Subtle acoustic overtone for crispness and pleasant presence
    harmOsc.type = 'sine';
    harmOsc.frequency.setValueAtTime(freq * 2, now);
    const harmGain = ctx.createGain();
    harmGain.gain.value = isMysterious ? 0.14 : 0.24;

    filter.type = 'lowpass';
    filter.frequency.value = this.currentArea === 4 ? 1300 : isMysterious ? 1450 : 2600;

    const peak = isMysterious ? 0.15 : 0.17;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + (isMysterious ? 1.5 : 1.15));

    osc.connect(filter);
    harmOsc.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterMusicGain);

    osc.start(now);
    harmOsc.start(now);
    osc.stop(now + 1.6);
    harmOsc.stop(now + 1.6);

    this.stepIdx = (this.stepIdx + 1) % chord.length;
    if (this.stepIdx === 0) {
      this.chordIdx = (this.chordIdx + 1) % chords.length;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    slideTo?: number,
    delay = 0
  ): void {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    const v = volume * this.sfxVolume;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(v, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  public playFootstep(surface: 'sand' | 'grass' | 'wood' | 'stone' | 'water'): void {
    const now = performance.now();
    if (now - this.lastStepAt < 380) return;
    this.lastStepAt = now;

    if (surface === 'water') {
      this.playTone(190 + Math.random() * 60, 0.14, 'sine', 0.03, 120);
      return;
    }
    const baseFreq =
      surface === 'wood'
        ? 145
        : surface === 'stone'
          ? 240
          : surface === 'sand'
            ? 110
            : 130;
    this.playTone(baseFreq + Math.random() * 25, 0.07, 'triangle', 0.024, baseFreq * 0.6);
  }

  public playJump(): void {
    this.playTone(230, 0.12, 'sine', 0.055, 420);
  }

  public playLand(surface: 'sand' | 'grass' | 'wood' | 'stone' | 'water'): void {
    if (surface === 'water') {
      this.playSplash();
      return;
    }
    const base = surface === 'wood' ? 125 : surface === 'stone' ? 165 : 95;
    this.playTone(base, 0.11, 'triangle', 0.055, base * 0.45);
  }

  public playUiClick(): void {
    this.playTone(620, 0.055, 'sine', 0.035, 760);
  }

  public playCast(): void {
    this.playTone(260, 0.22, 'triangle', 0.075, 560);
    this.playTone(420, 0.18, 'sine', 0.045, 160, 0.16);
  }

  public playSplash(): void {
    this.playTone(340, 0.2, 'sine', 0.075, 105);
    this.playTone(560, 0.14, 'triangle', 0.04, 200, 0.04);
  }

  public playBite(): void {
    this.playTone(680, 0.12, 'sine', 0.11);
    this.playTone(940, 0.18, 'sine', 0.11, undefined, 0.08);
  }

  public playReelTick(inSweetSpot = true): void {
    this.playTone(
      inSweetSpot ? 520 + Math.random() * 90 : 280 + Math.random() * 45,
      0.045,
      'triangle',
      inSweetSpot ? 0.038 : 0.03
    );
  }

  public playFishEscape(): void {
    this.playTone(390, 0.18, 'sine', 0.065, 220);
    this.playTone(260, 0.24, 'triangle', 0.05, 150, 0.12);
  }

  public playCatch(rare = false): void {
    const notes = rare ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.28, 'sine', 0.085, undefined, idx * 0.09);
    });
  }

  public playChestOpen(rarity: 'normal' | 'rare' | 'legendary' = 'normal'): void {
    // Wood creak pop
    this.playTone(170, 0.11, 'triangle', 0.06, 260);
    const notes =
      rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : rarity === 'rare'
          ? [440, 554.37, 659.25, 880]
          : [392, 493.88, 587.33];
    notes.forEach((f, i) => {
      this.playTone(f, 0.34, 'sine', 0.075, undefined, 0.07 + i * 0.07);
    });
  }

  public playCaveTransition(entering: boolean): void {
    if (entering) {
      this.playTone(260, 0.38, 'sine', 0.065, 110);
      this.playTone(185, 0.45, 'triangle', 0.05, 92, 0.1);
    } else {
      this.playTone(220, 0.28, 'sine', 0.06, 440);
      this.playTone(330, 0.3, 'sine', 0.05, 523.25, 0.08);
    }
  }

  public playLowOxygenBeep(): void {
    this.playTone(540, 0.1, 'sine', 0.055);
  }

  public playCoin(): void {
    this.playTone(987.77, 0.09, 'sine', 0.07);
    this.playTone(1318.51, 0.22, 'sine', 0.07, undefined, 0.07);
  }

  public playStardust(): void {
    [587.33, 783.99, 987.77, 1174.66].forEach((f, idx) => {
      this.playTone(f, 0.32, 'triangle', 0.06, undefined, idx * 0.07);
    });
  }

  public playTrauma(): void {
    this.playTone(145, 0.36, 'triangle', 0.085, 78);
    this.playTone(110, 0.28, 'sine', 0.075, 65, 0.06);
  }

  public playRune(): void {
    this.playTone(392, 0.35, 'triangle', 0.08);
    this.playTone(587.33, 0.45, 'sine', 0.08, undefined, 0.1);
  }

  public playWishFinale(): void {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.playTone(f, 1.4, 'sine', 0.065, undefined, i * 0.14);
    });
  }

  public dispose(): void {
    this.ambientRunning = false;
    if (this.musicTimer !== null) clearTimeout(this.musicTimer);
  }
}

export const cozyAudio = new CozyAudioEngine();
