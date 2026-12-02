import type { AudioSettings } from '../types/game';

class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private stepIdx = 0;
  private settings: AudioSettings = {
    bgmEnabled: true,
    bgmVolume: 0.35,
    sfxEnabled: true,
    sfxVolume: 0.5
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (this.settings.bgmEnabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
  }

  unlockAndStart(): void {
    this.ensureContext();
    if (this.settings.bgmEnabled) {
      this.startBgm();
    }
  }

  startBgm(): void {
    if (!this.settings.bgmEnabled) return;
    if (this.bgmTimer !== null) return;

    // Warm Stardew-inspired cozy Fmaj7 -> G6 -> Em7 -> Am9 gentle music-box arpeggio
    const melodyHz = [
      349.23, 440.0, 523.25, 659.25,
      392.0, 493.88, 587.33, 659.25,
      329.63, 392.0, 493.88, 587.33,
      440.0, 523.25, 659.25, 783.99,
      349.23, 440.0, 523.25, 587.33,
      392.0, 493.88, 587.33, 493.88,
      329.63, 440.0, 523.25, 493.88,
      293.66, 392.0, 440.0, 523.25
    ];

    this.bgmTimer = window.setInterval(() => {
      if (!this.settings.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const freq = melodyHz[this.stepIdx % melodyHz.length];
      this.stepIdx++;
      const now = ctx.currentTime;
      const vol = Math.max(0.01, this.settings.bgmVolume * 0.08);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    }, 520);
  }

  stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playTone(freq: number, dur: number, type: OscillatorType, volumeScale: number): void {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const vol = Math.max(0.005, this.settings.sfxVolume * volumeScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playStep(): void {
    this.playTone(135 + Math.random() * 25, 0.055, 'sine', 0.08);
  }

  playUiClick(): void {
    this.playTone(580, 0.06, 'triangle', 0.14);
  }

  playRoomChime(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.12);
    setTimeout(() => this.playTone(659.25, 0.22, 'triangle', 0.12), 75);
  }

  playDialogueOpen(): void {
    this.playTone(587.33, 0.11, 'sine', 0.16);
    setTimeout(() => this.playTone(880, 0.18, 'sine', 0.14), 60);
  }

  playReplyChime(): void {
    this.playTone(659.25, 0.12, 'triangle', 0.15);
    setTimeout(() => this.playTone(783.99, 0.18, 'triangle', 0.13), 70);
  }
}

export const soundEngine = new CozySoundEngine();
