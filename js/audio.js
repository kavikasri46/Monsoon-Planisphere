(() => {
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.ambienceGain = null;
      this.rainFilter = null;
      this.rainSource = null;
      this.muted = false;
      this.sfxVolume = 0.8;
      this.ambienceVolume = 0.65;
      this.rainIntensity = 0.35;
      this.unlocked = false;
    }

    applySettings(settings) {
      this.muted = Boolean(settings.muted);
      this.ambienceVolume = Number.isFinite(settings.ambienceVolume) ? settings.ambienceVolume : 0.65;
      this.sfxVolume = Number.isFinite(settings.sfxVolume) ? settings.sfxVolume : 0.8;
      this._syncGains();
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.ambienceGain = this.ctx.createGain();

        this.sfxGain.connect(this.masterGain);
        this.ambienceGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this._initRainLoop();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      this._syncGains();
    }

    _syncGains() {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
      this.ambienceGain.gain.setTargetAtTime(this.ambienceVolume * this.rainIntensity * 0.28, now, 0.25);
      if (this.rainFilter) {
        const freq = 650 + this.rainIntensity * 950;
        this.rainFilter.frequency.setTargetAtTime(freq, now, 0.3);
      }
    }

    setRainIntensity(intensity) {
      this.rainIntensity = Math.max(0.15, Math.min(1, intensity));
      this._syncGains();
    }

    _initRainLoop() {
      if (!this.ctx || this.rainSource) return;
      const bufferSize = this.ctx.sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.65;

      source.connect(filter);
      filter.connect(this.ambienceGain);
      source.start();

      this.rainSource = source;
      this.rainFilter = filter;
    }

    _tone(freq, duration, type = 'sine', gainVal = 0.18, delay = 0, slideTo = null) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    _noiseBurst(duration, filterFreq = 800, gainVal = 0.12, delay = 0) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const size = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
      const ch = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playClick() {
      this.unlock();
      this._tone(520, 0.07, 'triangle', 0.11, 0, 340);
    }

    playRotate(step = 0) {
      this.unlock();
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
      const note = scale[((step % 8) + 8) % 8];
      this._tone(135, 0.075, 'triangle', 0.13, 0, 95);
      this._tone(note, 0.16, 'sine', 0.08, 0.01);
    }

    playAligned() {
      this.unlock();
      this._tone(523.25, 0.3, 'sine', 0.12, 0);
      this._tone(659.25, 0.35, 'sine', 0.11, 0.06);
      this._tone(783.99, 0.42, 'triangle', 0.09, 0.12);
    }

    playError() {
      this.unlock();
      this._tone(160, 0.14, 'sawtooth', 0.08, 0, 115);
    }

    playConfirm() {
      this.unlock();
      this._tone(196, 0.22, 'triangle', 0.18, 0, 130);
      this._tone(523.25, 0.45, 'sine', 0.16, 0.03);
      this._tone(783.99, 0.5, 'sine', 0.14, 0.09);
      this._tone(1046.5, 0.6, 'sine', 0.12, 0.15);
    }

    playLeverPull() {
      this.unlock();
      this._tone(140, 0.18, 'square', 0.08, 0, 80);
      this._noiseBurst(0.32, 1100, 0.14, 0.05);
      this._tone(440, 0.25, 'sine', 0.1, 0.1, 587.33);
    }

    playWaterRise(isDanger = false) {
      this.unlock();
      this._noiseBurst(0.55, isDanger ? 1400 : 850, isDanger ? 0.19 : 0.12, 0);
      this._tone(isDanger ? 220 : 174.61, 0.42, 'sine', isDanger ? 0.18 : 0.11, 0.05, isDanger ? 261.63 : 196);
      if (isDanger) {
        this._tone(440, 0.25, 'triangle', 0.11, 0.18, 392);
      }
    }

    playSubmerged() {
      this.unlock();
      this._noiseBurst(0.45, 550, 0.22, 0);
      this._tone(240, 0.35, 'sine', 0.15, 0.04, 90);
      this._tone(130, 0.4, 'sawtooth', 0.07, 0.08, 70);
    }

    playPortalOpen() {
      this.unlock();
      const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
      notes.forEach((n, idx) => {
        this._tone(n, 0.65, 'sine', 0.12, idx * 0.08);
      });
    }

    playLevelComplete() {
      this.unlock();
      const notes = [261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99];
      notes.forEach((n, idx) => {
        this._tone(n, 0.55, idx % 2 === 0 ? 'sine' : 'triangle', 0.14, idx * 0.09);
      });
    }

    playThunder() {
      if (!this.ctx || this.muted) return;
      this._noiseBurst(1.1, 210, 0.14, 0.08);
      this._tone(68, 0.85, 'sine', 0.09, 0.08, 42);
    }

    playGameOver() {
      this.unlock();
      this._noiseBurst(0.85, 420, 0.2, 0);
      [261.63, 220.0, 174.61, 130.81].forEach((n, idx) => {
        this._tone(n, 0.45, 'triangle', 0.14, idx * 0.15, n * 0.85);
      });
    }
  }

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.Audio = new AudioEngine();
})();
