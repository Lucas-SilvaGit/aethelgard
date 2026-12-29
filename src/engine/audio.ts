class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume = 0.08,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playClick(): void {
    this.playTone(520, 680, 0.06, 'triangle', 0.05);
  }

  public playAttack(): void {
    this.playTone(260, 90, 0.11, 'sawtooth', 0.07);
  }

  public playArrow(): void {
    this.playTone(680, 240, 0.09, 'triangle', 0.06);
  }

  public playMagic(): void {
    this.playTone(380, 880, 0.18, 'sine', 0.08);
    this.playTone(540, 1080, 0.14, 'triangle', 0.05, 0.04);
  }

  public playHit(isCrit = false): void {
    if (isCrit) {
      this.playTone(440, 140, 0.16, 'square', 0.09);
      this.playTone(720, 320, 0.12, 'sawtooth', 0.06, 0.03);
      return;
    }
    this.playTone(190, 75, 0.1, 'square', 0.06);
  }

  public playHeal(): void {
    this.playTone(440, 660, 0.14, 'sine', 0.07);
    this.playTone(660, 880, 0.18, 'sine', 0.07, 0.09);
  }

  public playLoot(): void {
    this.playTone(660, 880, 0.08, 'triangle', 0.07);
    this.playTone(880, 1320, 0.12, 'triangle', 0.07, 0.07);
  }

  public playChest(): void {
    this.playTone(330, 440, 0.1, 'triangle', 0.08);
    this.playTone(440, 554, 0.1, 'triangle', 0.08, 0.09);
    this.playTone(554, 660, 0.18, 'triangle', 0.08, 0.18);
  }

  public playLevelUp(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.18, 'triangle', 0.09, idx * 0.1);
    });
  }

  public playError(): void {
    this.playTone(170, 120, 0.12, 'sawtooth', 0.06);
  }
}

export const sound = new SoundEngine();
