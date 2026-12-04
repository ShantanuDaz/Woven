/**
 * Lightweight procedural Web Audio API synthesizer.
 * Zero external audio assets; all sounds are synthesized on demand.
 */
export class AudioSynth {
  private ctx: AudioContext | null = null;
  private muted = false;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  public unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public isReady(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAmbience();
    }
  }

  public playTypeTick(): void {
    this.playTone(540, 580, 0.032, 'sine', 0.018);
  }

  public startActAmbience(actIndex: number): void {
    this.stopAmbience();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    // Act I: deep icy 110Hz | Act II: warm 130.8Hz | Act III: hopeful 146.8Hz
    const baseFreq = actIndex === 0 ? 110 : actIndex === 1 ? 130.81 : 146.83;
    osc.frequency.setValueAtTime(baseFreq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.8);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);

    this.droneOsc = osc;
    this.droneGain = gain;

    if (actIndex === 2) {
      // Hopeful open-fifth chime for Act III awakening
      this.playTone(293.66, 293.66, 0.7, 'sine', 0.045);
      setTimeout(() => this.playTone(440, 440, 0.85, 'sine', 0.04), 160);
      setTimeout(() => this.playTone(587.33, 587.33, 1.1, 'sine', 0.035), 320);
    }
  }

  public playCinematicCue(cue: 'alive' | 'pulse' | 'lift'): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    if (cue === 'alive') {
      // Warm triumphant C-major swell when "I AM ALIVE NOW" appears
      this.playTone(523.25, 523.25, 0.65, 'sine', 0.06);
      setTimeout(() => this.playTone(659.25, 659.25, 0.75, 'sine', 0.055), 110);
      setTimeout(() => this.playTone(783.99, 783.99, 0.95, 'sine', 0.05), 220);
    } else if (cue === 'pulse') {
      // Sweeping sleep-wave lullaby
      this.playTone(392.0, 261.63, 0.9, 'sine', 0.055);
      setTimeout(() => this.playTone(329.63, 246.94, 0.85, 'triangle', 0.04), 220);
    } else {
      // Earth-shattering tectonic rumble + sub-bass drop + dramatic lift shimmer
      this.playEarthShatter();
      this.playTone(440, 659.25, 0.75, 'sine', 0.045);
      setTimeout(() => this.playTone(587.33, 880, 0.9, 'sine', 0.04), 180);
    }
  }

  public playEarthShatter(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // 1. Deep tectonic sub-bass drop (55Hz -> 26Hz)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(58, now);
    subOsc.frequency.exponentialRampToValueAtTime(26, now + 1.6);

    const subFilter = this.ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(140, now);
    subFilter.frequency.exponentialRampToValueAtTime(55, now + 1.6);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.7);

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(this.ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 1.75);

    // 2. Filtered rock/earth crack noise burst
    const bufferSize = Math.floor(this.ctx.sampleRate * 1.4);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 3.2;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(340, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(75, now + 1.35);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.14, now + 0.05);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    noise.start(now);
  }

  public stopAmbience(): void {
    if (this.droneOsc && this.droneGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.droneGain.gain.cancelScheduledValues(now);
        this.droneGain.gain.linearRampToValueAtTime(0.0001, now + 0.15);
        this.droneOsc.stop(now + 0.18);
      } catch {
        // Ignore already stopped oscillator
      }
    }
    this.droneOsc = null;
    this.droneGain = null;
  }

  public playJump(): void {
    this.playTone(320, 540, 0.12, 'triangle', 0.08);
  }

  public playDodge(): void {
    this.playTone(260, 140, 0.14, 'sine', 0.07);
  }

  public playSeverCast(): void {
    this.playTone(620, 880, 0.1, 'sine', 0.06);
  }

  public playBotCalmed(): void {
    // Harmonic pentatonic chime
    this.playTone(523.25, 523.25, 0.22, 'sine', 0.08);
    setTimeout(() => this.playTone(659.25, 659.25, 0.28, 'sine', 0.07), 65);
    setTimeout(() => this.playTone(783.99, 783.99, 0.35, 'sine', 0.06), 130);
  }

  public playAnimalFreed(): void {
    this.playTone(587.33, 587.33, 0.18, 'triangle', 0.07);
    setTimeout(() => this.playTone(880, 1046.5, 0.32, 'sine', 0.07), 80);
  }

  public playShardPickup(): void {
    this.playTone(783.99, 1174.66, 0.24, 'sine', 0.08);
  }

  public playStoryChime(step = 0): void {
    const notes = [392.0, 440.0, 523.25]; // G4 -> A4 -> C5
    const f = notes[step % notes.length];
    this.playTone(f, f * 1.005, 0.45, 'sine', 0.055);
    setTimeout(() => this.playTone(f * 1.5, f * 1.5, 0.55, 'triangle', 0.03), 90);
  }

  public playOnboardingChime(step = 0): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const f = scale[Math.min(step, scale.length - 1)];
    this.playTone(f, f * 1.25, 0.2, 'sine', 0.065);
  }

  public playHit(): void {
    this.playTone(170, 85, 0.18, 'sawtooth', 0.06);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}

export { AudioSynth as SoundSynth };
