/**
 * Dual-channel offline Web Audio + Mobile Haptics engine.
 * - Music bus routes through a warm low-pass filter so Rhodes chords, plucked bass,
 *   brushed bossa percussion, and the 8-bar marimba melody stay warm and cozy.
 * - Supports live tempo boosts for Urgent (<10s) and x2 Turbo Joker states.
 * - Includes Chef Shop, 3-Star reveal, VIP Boss, Endless Rush, and 3-Joker SFX.
 * - Safe cross-platform Haptics helper (Capacitor Haptics plugin + navigator.vibrate fallback).
 * - Optional: drop public/audio/menu.mp3 and public/audio/game.mp3 to auto-override.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.musicFilter = null;
    this.sfxGain = null;

    this.musicVolume = 0.55;
    this.sfxVolume = 0.85;
    this.hapticsEnabled = true;
    this.muted = false;

    this.currentMode = 'none'; // 'none' | 'menu' | 'game'
    this.isUrgent = false;
    this.isTurbo = false;
    this.isPaused = false;

    this.seqTimer = null;
    this.stepIndex = 0;

    this.customTracks = { menu: null, game: null };
    this.customTracksChecked = false;
    this.activeTrackSource = null;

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

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 2400;
      this.musicFilter.Q.value = 0.7;

      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      this._syncGains();
      this._probeOptionalAudioFiles();
    }

    if (this.ctx && this.ctx.state === 'suspended' && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }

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
    if (typeof settings.hapticsEnabled === 'boolean') {
      this.hapticsEnabled = settings.hapticsEnabled;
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

  setHapticsEnabled(enabled) {
    this.hapticsEnabled = Boolean(enabled);
  }

  toggleMute() {
    this.muted = !this.muted;
    this._syncGains();
    return this.muted;
  }

  /**
   * Mobile haptic feedback helper.
   * Prefers Capacitor Haptics plugin if installed, falls back cleanly to navigator.vibrate.
   */
  triggerHaptic(kind = 'tap') {
    if (!this.hapticsEnabled) return;

    try {
      const capHaptics = window?.Capacitor?.Plugins?.Haptics;
      if (capHaptics) {
        if (kind === 'fail') {
          capHaptics.notification({ type: 'ERROR' }).catch(() => {});
          return;
        }
        if (kind === 'win' || kind === 'boss' || kind === 'shop') {
          capHaptics.notification({ type: 'SUCCESS' }).catch(() => {});
          return;
        }
        if (kind === 'joker' || kind === 'req') {
          capHaptics.impact({ style: 'MEDIUM' }).catch(() => {});
          return;
        }
        capHaptics.impact({ style: 'LIGHT' }).catch(() => {});
        return;
      }

      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const patterns = {
          tap:   10,
          catch: 12,
          req:   [16, 24, 18],
          joker: [20, 30, 28],
          boss:  [22, 35, 32],
          shop:  [14, 24, 22],
          win:   [22, 35, 22, 35, 45],
          fail:  [65, 40, 85]
        };
        navigator.vibrate(patterns[kind] ?? 12);
      }
    } catch {
      // Ignore on browsers/WebViews that block vibration
    }
  }

  _syncGains() {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const pauseMult = this.isPaused ? 0.32 : 1.0;
    const mVol = this.muted ? 0 : this.musicVolume * 0.52 * pauseMult;
    const sVol = this.muted ? 0 : this.sfxVolume;
    this.musicGain.gain.setTargetAtTime(mVol, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.02);

    if (this.musicFilter) {
      const targetCutoff = this.isTurbo ? 3400 : 2400;
      this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.08);
    }
  }

  // --- Music Mode & Tempo Control ---

  setMusicMode(mode) {
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    this.isUrgent = false;
    this.isTurbo = false;
    this._stopMusicPlayback();
    if (mode !== 'none' && this.ctx) {
      this._syncGains();
      this._startMusicPlayback();
    }
  }

  setUrgent(urgent) {
    if (this.isUrgent === urgent) return;
    this.isUrgent = urgent;
    this._refreshGameTempo();
  }

  setTurbo(turbo) {
    if (this.isTurbo === turbo) return;
    this.isTurbo = turbo;
    this._syncGains();
    this._refreshGameTempo();
  }

  _refreshGameTempo() {
    if (this.currentMode !== 'game') return;
    if (this.seqTimer) {
      this._restartSequencerTimer();
    }
    if (this.activeTrackSource && this.ctx) {
      const rate = this.isTurbo ? 1.18 : (this.isUrgent ? 1.10 : 1.0);
      this.activeTrackSource.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.12);
    }
  }

  setPaused(paused) {
    this.isPaused = paused;
    this._syncGains();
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
        // Keep built-in procedural bistro music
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
      src.connect(this.musicFilter);
      src.start(0);
      this.activeTrackSource = src;
      this._refreshGameTempo();
      return;
    }

    this.stepIndex = 0;
    this._restartSequencerTimer();
  }

  _restartSequencerTimer() {
    if (this.seqTimer) clearInterval(this.seqTimer);
    let intervalMs = 254;
    if (this.currentMode === 'menu') {
      intervalMs = 312;
    } else if (this.isTurbo) {
      intervalMs = 205;
    } else if (this.isUrgent) {
      intervalMs = 224;
    }

    this.seqTimer = setInterval(() => this._playMusicStep(), intervalMs);
  }

  _playMusicStep() {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicVolume <= 0.005) return;
    if (this.isPaused && this.currentMode === 'game') return;

    if (this.currentMode === 'menu') {
      this._playMenuStep(this.stepIndex % 32);
    } else {
      this._playGameStep(this.stepIndex % 64);
    }
    this.stepIndex += 1;
  }

  /**
   * Relaxed 4-bar cozy bistro lounge loop (Fmaj7 -> Dm7 -> Gm7 -> C9).
   */
  _playMenuStep(step) {
    const bar = Math.floor(step / 8);
    const sub = step % 8;

    const roots = [87.31, 73.42, 98.00, 65.41];
    const voicings = [
      [220.00, 261.63, 329.63, 349.23],
      [220.00, 261.63, 293.66, 349.23],
      [196.00, 233.08, 293.66, 349.23],
      [196.00, 233.08, 293.66, 329.63]
    ];

    if (sub === 0) this._playBass(roots[bar], 0.55, 0.24);
    if (sub === 5) this._playBass(roots[bar] * 1.5, 0.30, 0.14);

    if (sub === 0) this._playRhodesChord(voicings[bar], 1.15, 0.075);
    if (sub === 6) this._playRhodesChord(voicings[bar], 0.45, 0.042);

    const chillLead = [
      523.25, 0, 0, 440.00, 0, 0, 392.00, 0,
      349.23, 0, 0, 0,      440.00, 0, 0, 0,
      392.00, 0, 0, 349.23, 0, 0, 329.63, 0,
      293.66, 0, 329.63, 0, 392.00, 0, 0, 0
    ];
    const leadFreq = chillLead[step];
    if (leadFreq > 0) {
      this._playMarimba(leadFreq, 0.42, 0.085);
    }

    if (sub === 2 || sub === 6) {
      this._playBrush(0.055, 0.025);
    }
  }

  /**
   * Catchy 8-bar upbeat Bossa/Bistro arcade groove with natural rests.
   */
  _playGameStep(step) {
    const bar = Math.floor(step / 8);
    const sub = step % 8;

    const roots = [87.31, 73.42, 98.00, 65.41, 87.31, 110.00, 98.00, 65.41];
    const fifths = [130.81, 110.00, 146.83, 98.00, 130.81, 164.81, 146.83, 98.00];
    const chords = [
      [220.00, 261.63, 329.63],
      [220.00, 293.66, 369.99],
      [196.00, 233.08, 293.66],
      [196.00, 233.08, 329.63],
      [220.00, 261.63, 329.63],
      [220.00, 261.63, 329.63],
      [196.00, 233.08, 293.66],
      [196.00, 261.63, 329.63]
    ];

    if (sub === 0 || sub === 3 || sub === 4) {
      this._playSoftKick(sub === 3 ? 0.14 : 0.22);
    }
    if (sub === 2 || sub === 5) {
      this._playRimshot(0.08);
    }
    this._playBrush(0.032, sub % 2 === 0 ? 0.036 : 0.018);

    if (sub === 0) this._playBass(roots[bar], 0.34, 0.28);
    if (sub === 3) this._playBass(fifths[bar], 0.20, 0.18);
    if (sub === 4) this._playBass(fifths[bar], 0.30, 0.24);
    if (sub === 7) this._playBass(roots[(bar + 1) % 8] * 0.94, 0.16, 0.16);

    if (sub === 0 || sub === 3 || sub === 6) {
      this._playRhodesChord(chords[bar], sub === 3 ? 0.36 : 0.24, 0.072);
    }

    const melody = [
      523.25, 0, 587.33, 659.25, 0, 523.25, 440.00, 0,
      587.33, 0, 0, 440.00, 0, 0, 0, 0,
      466.16, 0, 523.25, 587.33, 0, 466.16, 392.00, 0,
      523.25, 0, 440.00, 392.00, 0, 0, 0, 0,
      659.25, 0, 698.46, 783.99, 0, 659.25, 523.25, 0,
      659.25, 0, 587.33, 523.25, 0, 0, 440.00, 0,
      466.16, 0, 523.25, 587.33, 0, 523.25, 466.16, 0,
      440.00, 0, 392.00, 0, 523.25, 0, 0, 0
    ];

    const mFreq = melody[step];
    if (mFreq > 0) {
      this._playMarimba(mFreq, 0.26, 0.13);
    }
  }

  // --- Warm Instrument Synthesizers ---

  _playRhodesChord(freqs, duration, volume) {
    const now = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      const start = now + idx * 0.012;
      g.gain.setValueAtTime(0.0008, start);
      g.gain.linearRampToValueAtTime(volume, start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0008, start + duration);

      osc.connect(g);
      g.connect(this.musicFilter);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    });
  }

  _playBass(freq, duration, volume) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + duration);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playMarimba(freq, duration, volume) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const og = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 4, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    og.gain.setValueAtTime(volume * 0.22, now);
    og.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);

    osc.connect(g);
    overtone.connect(og);
    g.connect(this.musicFilter);
    og.connect(this.musicFilter);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.02);
    overtone.stop(now + 0.05);
  }

  _playSoftKick(volume) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);

    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  _playRimshot(volume) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.028);

    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  _playBrush(duration, volume) {
    this._noiseBurst(duration, 4800, volume, this.musicFilter, 0);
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

  // --- Context-Aware Kitchen, Scoring, Shop, Boss & Joker SFX ---

  playUiClick() {
    this._sfxTone(560, 390, 0.055, 'triangle', 0.16);
    this.triggerHaptic('tap');
  }

  playSplashChime() {
    [349.23, 440.00, 523.25, 698.46].forEach((n, idx) => {
      this._sfxTone(n, n * 1.005, 0.30, 'sine', 0.14, idx * 0.075);
    });
  }

  playCatch() {
    this._sfxTone(300, 540, 0.085, 'triangle', 0.17);
    this.triggerHaptic('catch');
  }

  playRelatedCatch() {
    this._sfxTone(420, 640, 0.09, 'triangle', 0.18, 0);
    this._sfxTone(660, 880, 0.12, 'sine', 0.15, 0.045);
    this.triggerHaptic('catch');
  }

  playRepeatCatch(isZero = false) {
    if (isZero) {
      this._sfxTone(220, 175, 0.08, 'triangle', 0.12);
    } else {
      this._sfxTone(270, 390, 0.08, 'triangle', 0.13);
    }
    this.triggerHaptic('tap');
  }

  playRequirementHit(comboStep = 0) {
    const semitones = Math.min(8, comboStep);
    const base = 523.25 * Math.pow(2, semitones / 12);
    this._sfxTone(base, base * 1.01, 0.13, 'triangle', 0.22, 0);
    this._sfxTone(base * 1.25, base * 1.26, 0.17, 'sine', 0.22, 0.06);
    this._sfxTone(base * 1.5, base * 1.51, 0.24, 'sine', 0.17, 0.12);
    this.triggerHaptic('req');
  }

  playTopBunReady() {
    this._sfxTone(880, 880, 0.12, 'sine', 0.15, 0);
    this._sfxTone(1174.66, 1174.66, 0.16, 'sine', 0.16, 0.065);
    this._sfxTone(1567.98, 1567.98, 0.26, 'sine', 0.18, 0.13);
  }

  playJokerTime() {
    this._sfxTone(587.33, 880, 0.11, 'triangle', 0.20, 0);
    this._sfxTone(880, 1174.66, 0.14, 'sine', 0.21, 0.07);
    this._sfxTone(1318.51, 1760, 0.24, 'sine', 0.18, 0.14);
    this.triggerHaptic('joker');
  }

  playJokerTurbo() {
    this._sfxTone(260, 920, 0.22, 'sawtooth', 0.14, 0);
    this._sfxTone(523.25, 1046.5, 0.20, 'triangle', 0.20, 0.08);
    this._sfxTone(783.99, 1567.98, 0.26, 'sine', 0.18, 0.15);
    this.triggerHaptic('joker');
  }

  playJokerClean() {
    this._noiseBurst(0.22, 2600, 0.18, this.sfxGain, 0);
    [659.25, 783.99, 1046.50, 1318.51, 1567.98].forEach((n, i) => {
      this._sfxTone(n, n * 1.03, 0.18, 'sine', 0.15, i * 0.045);
    });
    this.triggerHaptic('joker');
  }

  /** Chef Shop purchase / upgrade sparkle register chime */
  playShopBuy() {
    [587.33, 739.99, 880.00, 1174.66].forEach((n, idx) => {
      this._sfxTone(n, n * 1.01, 0.18, 'triangle', 0.19, idx * 0.055);
    });
    this._sfxTone(1760, 1750, 0.28, 'sine', 0.15, 0.22);
    this.triggerHaptic('shop');
  }

  /** Chef Shop plate equip ceramic/metallic snap */
  playShopEquip() {
    this._sfxTone(640, 960, 0.09, 'triangle', 0.18, 0);
    this._sfxTone(1280, 1260, 0.12, 'sine', 0.12, 0.05);
    this.triggerHaptic('tap');
  }

  /** Soft denied double-thud when balance is too low */
  playShopDenied() {
    this._sfxTone(210, 160, 0.10, 'triangle', 0.16, 0);
    this._sfxTone(175, 130, 0.12, 'triangle', 0.16, 0.09);
    this.triggerHaptic('tap');
  }

  /** VIP Boss Burger #1 cleared -> transitions into Burger #2 */
  playBossStageClear() {
    this._sfxTone(1396.91, 1390, 0.35, 'sine', 0.22, 0);
    [523.25, 659.25, 783.99].forEach((n, i) => {
      this._sfxTone(n, n * 1.01, 0.18, 'triangle', 0.18, 0.06 + i * 0.06);
    });
    this.triggerHaptic('boss');
  }

  /** Endless Rush wave cleared -> +12s clock boost chime */
  playEndlessWaveUp() {
    this._sfxTone(1396.91, 1390, 0.32, 'sine', 0.21, 0);
    this._sfxTone(659.25, 987.77, 0.14, 'triangle', 0.18, 0.05);
    this._sfxTone(987.77, 1318.51, 0.22, 'sine', 0.18, 0.12);
    this.triggerHaptic('boss');
  }

  /** Escalating sparkle ping for 1★, 2★, 3★ result animations */
  playStarReveal(starIndex = 1) {
    const freqs = [659.25, 880.00, 1174.66];
    const f = freqs[Math.max(0, Math.min(2, starIndex - 1))];
    this._sfxTone(f, f * 1.01, 0.18, 'triangle', 0.18, 0);
    this._sfxTone(f * 2, f * 2, 0.16, 'sine', 0.10, 0.03);
    this.triggerHaptic('tap');
  }

  playBurgerComplete() {
    this._sfxTone(1396.91, 1390, 0.50, 'sine', 0.24, 0);
    this._sfxTone(2093.00, 2085, 0.40, 'sine', 0.13, 0.02);
    this.triggerHaptic('boss');
  }

  playLevelWin() {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((n, idx) => {
      this._sfxTone(n, n * 1.01, 0.25, 'triangle', 0.22, idx * 0.085);
      this._sfxTone(n * 2, n * 2, 0.18, 'sine', 0.08, idx * 0.085);
    });
    this._sfxTone(1567.98, 1560, 0.46, 'sine', 0.21, 0.34);
    this._sfxTone(2093.00, 2085, 0.58, 'sine', 0.23, 0.46);
    this.triggerHaptic('win');
  }

  playTrashFail() {
    this._noiseBurst(0.16, 900, 0.28, this.sfxGain, 0);
    this._sfxTone(220, 72, 0.20, 'square', 0.17, 0);
    this._sfxTone(360, 140, 0.14, 'triangle', 0.14, 0.07);
    this._sfxTone(311.13, 293.66, 0.22, 'sawtooth', 0.14, 0.18);
    this._sfxTone(277.18, 246.94, 0.24, 'sawtooth', 0.14, 0.36);
    this._sfxTone(220.00, 164.81, 0.42, 'sawtooth', 0.15, 0.54);
    this.triggerHaptic('fail');
  }

  playTimeOutFail() {
    this._sfxTone(440, 420, 0.18, 'sawtooth', 0.15, 0);
    this._sfxTone(349.23, 330, 0.20, 'sawtooth', 0.15, 0.20);
    this._sfxTone(261.63, 196, 0.45, 'sawtooth', 0.17, 0.42);
    this.triggerHaptic('fail');
  }

  playGenerous() { this.playRequirementHit(2); }
  playDing() { this.playBurgerComplete(); }
  playTrash() { this.playTrashFail(); }
  playError() { this._sfxTone(200, 115, 0.22, 'sawtooth', 0.16); }
}

export const soundEngine = new SoundEngine();
