export type MarioSfx =
  | 'jump'
  | 'bigJump'
  | 'tripleJump'
  | 'spin'
  | 'wallJump'
  | 'groundPound'
  | 'propeller'
  | 'coin'
  | 'starCoin'
  | 'powerup'
  | 'stomp'
  | 'kick'
  | 'fireball'
  | 'iceball'
  | 'freeze'
  | 'pow'
  | 'brickBreak'
  | 'bump'
  | 'hurt'
  | 'flagpole'
  | 'stageClear'
  | 'gameOver'
  | 'pause'
  | 'oneUp'
  | 'boost'
  | 'spring';

class MarioAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMuted(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.play('coin');
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.015);
  }

  public play(sfx: MarioSfx): void {
    if (this.muted) return;
    const jitter = 0.96 + Math.random() * 0.08;

    switch (sfx) {
      case 'jump':
        this.tone(290 * jitter, 0.13, 'square', 0.05, 0, 590 * jitter);
        break;
      case 'bigJump':
        this.tone(220 * jitter, 0.15, 'square', 0.05, 0, 490 * jitter);
        break;
      case 'tripleJump':
        this.tone(360, 0.08, 'triangle', 0.06, 0, 620);
        this.tone(540, 0.14, 'square', 0.055, 0.05, 920);
        break;
      case 'spin':
        this.tone(520 * jitter, 0.12, 'triangle', 0.06, 0, 880 * jitter);
        break;
      case 'wallJump':
        this.tone(340, 0.06, 'square', 0.05, 0, 660);
        this.tone(660, 0.08, 'triangle', 0.05, 0.04, 880);
        break;
      case 'groundPound':
        this.tone(160, 0.16, 'sawtooth', 0.08, 0, 48);
        this.tone(95, 0.18, 'triangle', 0.07, 0.02, 42);
        break;
      case 'propeller':
        this.tone(320, 0.14, 'sawtooth', 0.045, 0, 860);
        this.tone(440, 0.18, 'triangle', 0.055, 0.08, 980);
        break;
      case 'coin':
        this.tone(987.77, 0.065, 'square', 0.05, 0);
        this.tone(1318.51, 0.22, 'square', 0.05, 0.065);
        break;
      case 'starCoin':
        this.tone(783.99, 0.07, 'triangle', 0.065, 0);
        this.tone(1046.5, 0.08, 'triangle', 0.065, 0.06);
        this.tone(1567.98, 0.24, 'square', 0.05, 0.12);
        break;
      case 'powerup': {
        const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
        arp.forEach((f, i) => this.tone(f, 0.075, 'triangle', 0.065, i * 0.05));
        break;
      }
      case 'stomp':
        this.tone(360 * jitter, 0.09, 'triangle', 0.075, 0, 120);
        break;
      case 'kick':
        this.tone(480 * jitter, 0.08, 'square', 0.055, 0, 220);
        break;
      case 'fireball':
        this.tone(760 * jitter, 0.08, 'sawtooth', 0.045, 0, 260);
        break;
      case 'iceball':
        this.tone(1120 * jitter, 0.09, 'sine', 0.055, 0, 620);
        break;
      case 'freeze':
        this.tone(1380, 0.08, 'sine', 0.05, 0, 1960);
        this.tone(1760, 0.12, 'triangle', 0.05, 0.05, 1240);
        break;
      case 'pow':
        this.tone(130, 0.26, 'sawtooth', 0.09, 0, 45);
        this.tone(240, 0.22, 'square', 0.06, 0.03, 70);
        break;
      case 'brickBreak':
        this.tone(180, 0.08, 'sawtooth', 0.07, 0, 65);
        this.tone(130, 0.1, 'square', 0.05, 0.03, 50);
        break;
      case 'bump':
        this.tone(140, 0.07, 'triangle', 0.065, 0, 95);
        break;
      case 'hurt':
        this.tone(420, 0.12, 'sawtooth', 0.065, 0, 160);
        this.tone(240, 0.18, 'square', 0.05, 0.1, 110);
        break;
      case 'flagpole':
        this.tone(523.25, 0.1, 'square', 0.05, 0);
        this.tone(659.25, 0.1, 'square', 0.05, 0.09);
        this.tone(783.99, 0.14, 'square', 0.055, 0.18);
        break;
      case 'stageClear': {
        const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
        const times = [0, 0.1, 0.2, 0.3, 0.45, 0.58];
        notes.forEach((n, i) => this.tone(n, 0.16, 'square', 0.055, times[i]));
        break;
      }
      case 'gameOver': {
        const notes = [392.0, 349.23, 329.63, 261.63];
        notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.07, i * 0.2));
        break;
      }
      case 'oneUp': {
        const notes = [659.25, 783.99, 1318.51, 1046.5, 1174.66, 1567.98];
        notes.forEach((n, i) => this.tone(n, 0.08, 'square', 0.05, i * 0.065));
        break;
      }
      case 'pause':
        this.tone(659.25, 0.06, 'square', 0.045, 0);
        this.tone(523.25, 0.08, 'square', 0.045, 0.06);
        break;
      case 'boost':
        this.tone(380, 0.09, 'triangle', 0.06, 0, 960);
        this.tone(560, 0.14, 'sine', 0.05, 0.04, 1280);
        break;
      case 'spring':
        this.tone(240, 0.12, 'triangle', 0.065, 0, 880);
        this.tone(360, 0.14, 'square', 0.045, 0.03, 1080);
        break;
    }
  }
}

export const marioAudio = new MarioAudioEngine();
