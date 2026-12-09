/**
 * Procedural Web Audio API sound and ambience synthesizer.
 * Operates gracefully without external audio files and remains safe
 * when AudioContext is unavailable or muted.
 */
export class AudioManager {
  /**
   * @param {import('./progression.js').ProgressionManager} progression
   */
  constructor(progression) {
    this.progression = progression;
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this._ambienceNodes = [];
    this._ambienceMode = null;
    this._lastBubbleAt = 0;
    this._lastWarningAt = 0;
  }

  _ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.syncSettings();
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    if (this._ensureContext() && this._ambienceMode) {
      this.startAmbience(this._ambienceMode);
    }
  }

  syncSettings() {
    const s = this.progression?.getSettings() || { musicEnabled: true, sfxEnabled: true, volume: 0.7 };
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(s.volume, now, 0.04);
    this.musicGain.gain.setTargetAtTime(s.musicEnabled ? 0.18 : 0, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(s.sfxEnabled ? 0.55 : 0, now, 0.03);
  }

  startAmbience(mode = 'menu') {
    this._ambienceMode = mode;
    if (!this._ensureContext()) return;
    this.syncSettings();

    this._stopAmbienceNodes();
    const s = this.progression?.getSettings();
    if (s && !s.musicEnabled) return;

    const freqs = mode === 'cavern' ? [98, 146.83, 196] : [110, 164.81, 220];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      gain.gain.value = idx === 0 ? 0.14 : 0.05;
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start();
      this._ambienceNodes.push(osc);
    });
  }

  _stopAmbienceNodes() {
    for (const node of this._ambienceNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    }
    this._ambienceNodes = [];
  }

  _playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', gainVal = 0.2 }) {
    const s = this.progression?.getSettings();
    if (s && !s.sfxEnabled) return;
    if (!this._ensureContext()) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playRotate() {
    this._playTone({ freq: 320, endFreq: 490, duration: 0.09, type: 'triangle', gainVal: 0.2 });
  }

  playFlowToggle(active) {
    this._playTone({
      freq: active ? 220 : 380,
      endFreq: active ? 520 : 180,
      duration: 0.18,
      type: 'sine',
      gainVal: 0.22,
    });
  }

  playBubble() {
    const now = performance.now();
    if (now - this._lastBubbleAt < 420) return;
    this._lastBubbleAt = now;
    const base = 360 + Math.random() * 140;
    this._playTone({ freq: base, endFreq: base * 1.45, duration: 0.08, type: 'sine', gainVal: 0.08 });
  }

  playGravityShift() {
    this._playTone({ freq: 180, endFreq: 95, duration: 0.34, type: 'sawtooth', gainVal: 0.18 });
    setTimeout(() => {
      this._playTone({ freq: 270, endFreq: 405, duration: 0.22, type: 'triangle', gainVal: 0.14 });
    }, 90);
  }

  playResinImpact() {
    this._playTone({ freq: 145, endFreq: 65, duration: 0.15, type: 'square', gainVal: 0.14 });
  }

  playWarning() {
    const now = performance.now();
    if (now - this._lastWarningAt < 1100) return;
    this._lastWarningAt = now;
    this._playTone({ freq: 620, endFreq: 520, duration: 0.18, type: 'triangle', gainVal: 0.18 });
  }

  playLevelComplete() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this._playTone({ freq: n, duration: 0.22, type: 'triangle', gainVal: 0.22 });
      }, idx * 85);
    });
  }

  playVictory() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this._playTone({ freq: n, duration: 0.32, type: 'sine', gainVal: 0.24 });
      }, idx * 105);
    });
  }
}
