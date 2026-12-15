/**
 * Dual-channel offline Web Audio engine (separate Music & SFX volume controls).
 * - Generates cozy bistro Menu music, upbeat Gameplay music (with low-time rush),
 *   and context-aware kitchen SFX completely offline with zero external dependencies.
 * - Automatically pauses audio when the Android app moves to the background.
 * - Optional upgrade: drop public/audio/menu.mp3 and public/audio/game.mp3 later
 *   and this engine will automatically play those instead of the synth loops.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicVolume = 0.55;
    this.sfxVolume = 0.85;
    this.muted = false;

    this.currentMode = 'none'; // 'none' | 'menu' | 'game'
    this.isUrgent = false;
    this.isPaused = false;

    // Procedural music sequencer state
    this.seqTimer = null;
    this.stepIndex = 0;

    // Optional custom MP3 buffers if user later adds public/audio/menu.mp3 or game.mp3
    this.customTracks = { menu: null, game: null };
    this.customTracksChecked = false;
    this.activeTrackSource = null;

    // Auto-suspend when switching apps on Android
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (!this.muted) {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      this._syncGains();
      this._probeOptionalAudioFiles();
    }

    if (this.ctx && this.ctx.state === 'suspended' && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }

    // Start music if a mode was requested before first touch unlocked AudioContext
    if (this.currentMode !== 'none' && !this.seqTimer && !this.activeTrackSource) {
      this._startMusicPlayback();
    }
  }

  applySettings(settings = {}) {
    if (typeof settings.musicVolume === 'number') {
      this.musicVolume = Math.max(0, Math.min(1, settings.musicVolume));
    }
    if (typeof settings.sfxVolume === 'number') {
      this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume));
    }
    this._syncGains();
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._syncGains();
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._syncGains();
  }

  toggleMute() {
    this.muted = !this.muted;
    this._syncGains();
    return this.muted;
  }

  _syncGains() {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const mVol = this.muted ? 0 : this.musicVolume * 0.42;
    const sVol = this.muted ? 0 : this.sfxVolume;
    this.musicGain.gain.setTargetAtTime(mVol, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.02);
  }

  // --- Music Mode Control ('menu' | 'game' | 'none') ---

  setMusicMode(mode) {
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    this.isUrgent = false;
    this._stopMusicPlayback();
    if (mode !== 'none' && this.ctx) {
      this._startMusicPlayback();
    }
  }

  setUrgent(urgent) {
    if (this.isUrgent === urgent) return;
    this.isUrgent = urgent;
    // Update tempo smoothly on the procedural sequencer
    if (this.currentMode === 'game' && this.seqTimer) {
      this._restartSequencerTimer();
    }
    if (this.activeTrackSource && this.currentMode === 'game') {
      this.activeTrackSource.playbackRate.setTargetAtTime(urgent ? 1.12 : 1.0, this.ctx.currentTime, 0.15);
    }
  }

  setPaused(paused) {
    this.isPaused = paused;
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted ? 0 : this.musicVolume * (paused ? 0.16 : 0.42);
    this.musicGain.gain.setTargetAtTime(target, now, 0.08);
  }

  async _probeOptionalAudioFiles() {
    if (this.customTracksChecked || !this.ctx) return;
    this.customTracksChecked = true;

    for (const key of ['menu', 'game']) {
      try {
        const res = await fetch(`./audio/${key}.mp3`);
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 1024) continue;
        const decoded = await this.ctx.decodeAudioData(buf);
        this.customTracks[key] = decoded;
        if (this.currentMode === key) {
          this._stopMusicPlayback();
          this._startMusicPlayback();
        }
      } catch {
        // No custom MP3 present; keep procedural bistro music
      }
    }
  }

  _stopMusicPlayback() {
    if (this.seqTimer) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    if (this.activeTrackSource) {
      try { this.activeTrackSource.stop(); } catch { /* ignore */ }
      this.activeTrackSource.disconnect();
      this.activeTrackSource = null;
    }
  }

  _startMusicPlayback() {
    if (!this.ctx || this.currentMode === 'none') return;

    const customBuf = this.customTracks[this.currentMode];
    if (customBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = customBuf;
      src.loop = true;
      src.connect(this.musicGain);
      src.start(0);
      this.activeTrackSource = src;
      return;
    }

    this.stepIndex = 0;
    this._restartSequencerTimer();
  }

  _restartSequencerTimer() {
    if (this.seqTimer) clearInterval(this.seqTimer);
    // Menu: relaxed 104 BPM eighth notes (~288ms). Game: lively 124 BPM (~242ms) or 142 BPM when urgent (~210ms)
    const intervalMs = this.currentMode === 'menu'
      ? 288
      : (this.isUrgent ? 205 : 242);

    this.seqTimer = setInterval(() => this._playMusicStep(), intervalMs);
  }

  _playMusicStep() {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicVolume <= 0.005) return;
    if (this.isPaused && this.currentMode === 'game') return;

    const step = this.stepIndex % 16;
    this.stepIndex += 1;

    // Warm bistro Cmaj7 -> Am7 -> Dm7 -> G7 chord cycle (4 steps per chord)
    const chordIdx = Math.floor(step / 4);
    const bassNotes = [130.81, 110.00, 146.83, 98.00]; // C3, A2, D3, G2
    const chordTones = [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [293.66, 349.23, 440.00, 523.25], // Dm7
      [246.94, 293.66, 349.23, 392.00]  // G7
    ];

    const sub = step % 4;

    if (this.currentMode === 'menu') {
      // Cozy gentle electric-piano arpeggio
      if (sub === 0) {
        this._musicNote(bassNotes[chordIdx], 0.55, 'sine', 0.22);
      }
      const tone = chordTones[chordIdx][sub];
      this._musicNote(tone, 0.36, 'triangle', 0.10);
      return;
    }

    // Gameplay mode: upbeat kitchen groove (walking bass + marimba melody + light shaker)
    if (sub === 0 || sub === 2) {
      const bFreq = sub === 0 ? bassNotes[chordIdx] : bassNotes[chordIdx] * 1.5;
      this._musicNote(bFreq, 0.22, 'triangle', 0.26);
    }

    // Syncopated bright marimba/kitchen bounce
    const melodyPattern = [0, -1, 2, 3, 1, -1, 3, 2, 0, 2, -1, 3, 2, 1, 3, -1];
    const mIdx = melodyPattern[step];
    if (mIdx >= 0) {
      const mFreq = chordTones[chordIdx][mIdx] * 2;
      this._musicNote(mFreq, 0.16, 'sine', 0.11);
    }

    // Subtle hi-hat / kitchen shaker on off-beats
    if (sub === 1 || sub === 3) {
      this._noiseBurst(0.035, 5200, 0.045, this.musicGain);
    }
  }

  _musicNote(freq, duration, type, volume) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // --- Core SFX Helpers ---

  _sfxTone(freq, endFreq, duration, type = 'sine', volume = 0.20, delay = 0) {
    if (!this.ctx || this.muted || this.sfxVolume <= 0.005) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), start + duration);

    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(volume, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  _noiseBurst(duration, highpassHz, volume, destNode, delay = 0) {
    if (!this.ctx || this.muted) return;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;

    const g = this.ctx.createGain();
    const start = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(volume, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(destNode || this.sfxGain);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  // --- Context-Aware Kitchen SFX ---

  /** Crisp warm wooden click for Menu, Pause & Settings buttons */
  playUiClick() {
    this._sfxTone(540, 380, 0.055, 'triangle', 0.16);
  }

  /** Soft juicy pop for normal/extra edible toppings */
  playCatch() {
    this._sfxTone(290, 520, 0.085, 'triangle', 0.18);
  }

  /**
   * Rewarding positive ascending chime when hitting an active order goal
   * (e.g., grabbing Chicken for the first time on a Chicken Burger, or finishing Mushroom 2/2).
   * Higher comboStep subtly raises pitch for a satisfying progression feel.
   */
  playRequirementHit(comboStep = 0) {
    const semitones = Math.min(8, comboStep);
    const base = 523.25 * Math.pow(2, semitones / 12); // Starts at C5
    this._sfxTone(base, base * 1.02, 0.12, 'triangle', 0.22, 0);
    this._sfxTone(base * 1.25, base * 1.26, 0.16, 'sine', 0.22, 0.065);
    this._sfxTone(base * 1.5, base * 1.51, 0.22, 'sine', 0.16, 0.125);
  }

  /** Bright sparkle cue when all order requirements are checked off -> ready for Top Bun */
  playTopBunReady() {
    this._sfxTone(880, 880, 0.12, 'sine', 0.15, 0);
    this._sfxTone(1174.66, 1174.66, 0.15, 'sine', 0.16, 0.07);
    this._sfxTone(1567.98, 1567.98, 0.24, 'sine', 0.18, 0.14);
  }

  /** Classic metallic kitchen service bell ("DING!") on Burger 1/3 or 2/3 completion */
  playBurgerComplete() {
    this._sfxTone(1396.91, 1390, 0.52, 'sine', 0.24, 0);
    this._sfxTone(2093.00, 2085, 0.42, 'sine', 0.13, 0.02);
    this._sfxTone(2793.83, 2785, 0.28, 'sine', 0.07, 0.03);
    // Warm happy triad underneath
    this._sfxTone(523.25, 523.25, 0.22, 'triangle', 0.12, 0.05);
    this._sfxTone(659.25, 659.25, 0.26, 'triangle', 0.12, 0.09);
  }

  /** Celebratory victory jingle + double service bell when all 3 burgers pass the level */
  playLevelWin() {
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5 - E5 - G5 - C6
    notes.forEach((n, idx) => {
      this._sfxTone(n, n * 1.01, 0.24, 'triangle', 0.22, idx * 0.09);
      this._sfxTone(n * 2, n * 2, 0.18, 'sine', 0.08, idx * 0.09);
    });
    // Double kitchen bell finale
    this._sfxTone(1567.98, 1560, 0.45, 'sine', 0.20, 0.36);
    this._sfxTone(2093.00, 2085, 0.55, 'sine', 0.22, 0.48);
  }

  /** Metallic trash lid slam + descending fail melody when a burger fails & hits the trash */
  playTrashFail() {
    // Trash can clatter
    this._noiseBurst(0.16, 900, 0.28, this.sfxGain, 0);
    this._sfxTone(220, 75, 0.20, 'square', 0.18, 0);
    this._sfxTone(360, 140, 0.15, 'triangle', 0.14, 0.07);
    // Descending fail trombone-like notes
    this._sfxTone(311.13, 293.66, 0.22, 'sawtooth', 0.15, 0.18);
    this._sfxTone(277.18, 246.94, 0.24, 'sawtooth', 0.15, 0.36);
    this._sfxTone(220.00, 164.81, 0.42, 'sawtooth', 0.16, 0.54);
  }

  /** Countdown timeout fail cue */
  playTimeOutFail() {
    this._sfxTone(440, 420, 0.18, 'sawtooth', 0.16, 0);
    this._sfxTone(349.23, 330, 0.20, 'sawtooth', 0.16, 0.20);
    this._sfxTone(261.63, 196, 0.45, 'sawtooth', 0.18, 0.42);
  }

  // Backwards-compatible aliases
  playGenerous() { this.playRequirementHit(2); }
  playDing() { this.playBurgerComplete(); }
  playTrash() { this.playTrashFail(); }
  playError() { this._sfxTone(200, 115, 0.22, 'sawtooth', 0.16); }
}

export const soundEngine = new SoundEngine();
