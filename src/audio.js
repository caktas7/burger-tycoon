class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, duration, type = 'sine', gainVal = 0.14) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playCatch() {
    this.tone(320, 560, 0.09, 'triangle', 0.16);
  }

  playGenerous() {
    this.tone(520, 780, 0.12, 'sine', 0.15);
    setTimeout(() => this.tone(780, 1040, 0.14, 'sine', 0.14), 70);
  }

  playError() {
    this.tone(190, 110, 0.22, 'sawtooth', 0.14);
  }

  playTrash() {
    this.tone(240, 70, 0.26, 'square', 0.16);
    setTimeout(() => this.tone(420, 180, 0.18, 'triangle', 0.12), 90);
  }

  playWarning() {
    this.tone(880, 620, 0.12, 'square', 0.08);
  }

  playDing() {
    this.tone(1320, 1310, 0.45, 'sine', 0.18);
    setTimeout(() => this.tone(1980, 1960, 0.35, 'sine', 0.10), 40);
  }
}

export const soundEngine = new SoundEngine();
