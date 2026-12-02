/**
 * Lightweight procedural Web Audio API synthesizer.
 * Zero external audio assets; all sounds are synthesized on demand.
 */
export class AudioSynth {
  private ctx: AudioContext | null = null;
  private muted = false;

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

  public setMuted(muted: boolean): void {
    this.muted = muted;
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
