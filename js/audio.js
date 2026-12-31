// Real-time procedural Web Audio composer for MIDNIGHT IS ALIVE
// Felt piano, bowed glass harmonica, winter hush, distant fireworks, soft clock, and warm heartbeat.

export class Soundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.reverbGain = null;
    this.dryGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.droneGain = null;
    this.droneFilter = null;
    this.glassGain = null;
    this.glassOscs = [];
    this.hissGain = null;
    this.enabled = false;
    this.muted = false;
    this.initialized = false;
    this.frozen = false;
    this.currentMood = 'night';
    this.heartbeatTimer = null;
    this.scoreTimer = null;
    this.scoreStep = 0;
    this.tickTimeout = null;
  }

  async init(muted = false) {
    this.muted = muted;
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume().catch(() => {});
      }
      this.setMuted(muted);
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Gentle master dynamics chain
    const master = ctx.createGain();
    master.gain.value = muted ? 0.0001 : 0.72;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.35;

    master.connect(compressor);
    compressor.connect(ctx.destination);
    this.master = master;

    // Warm convolution hall reverb (4.6s stereo impulse)
    const reverb = ctx.createConvolver();
    reverb.buffer = this._createHallImpulse(ctx, 4.6, 2.7);
    const reverbLP = ctx.createBiquadFilter();
    reverbLP.type = 'lowpass';
    reverbLP.frequency.value = 2600;
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.62;

    reverb.connect(reverbLP);
    reverbLP.connect(reverbGain);
    reverbGain.connect(master);

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.72;
    dryGain.connect(master);

    this.reverb = reverb;
    this.reverbGain = reverbGain;
    this.dryGain = dryGain;

    // Subtle analog warmth / winter air layers
    this._setupAtmosphere(ctx);
    this._setupGlassHarmonica(ctx);
    this._setupMidnightDrone(ctx);

    this.initialized = true;
    this.enabled = !muted;

    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
  }

  _createHallImpulse(ctx, duration, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (rate * 0.025)));
        const white = (Math.random() * 2 - 1);
        // Smooth velvet tail
        prev = prev * 0.56 + white * 0.44;
        data[i] = prev * env * 0.65;
      }
    }
    return impulse;
  }

  _createNoiseBuffer(ctx, seconds, type = 'pink') {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buffer.getChannelData(0);
    if (type === 'brown') {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (last + 0.02 * white) / 1.02;
        last = out[i];
        out[i] *= 2.8;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  _setupAtmosphere(ctx) {
    // Distant muted winter wind outside the apartment glass
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this._createNoiseBuffer(ctx, 6, 'brown');
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 185;
    windFilter.Q.value = 0.8;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.07;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 55;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = 0.085;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.reverb);
    windGain.connect(this.dryGain);
    windSrc.start();

    this.windGain = windGain;
    this.windFilter = windFilter;

    // Barely perceptible tape room tone
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = this._createNoiseBuffer(ctx, 4, 'pink');
    hissSrc.loop = true;
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.value = 1600;
    hissFilter.Q.value = 0.5;
    const hissGain = ctx.createGain();
    hissGain.gain.value = 0.004;
    hissSrc.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(this.master);
    hissSrc.start();
    this.hissGain = hissGain;
  }

  _setupMidnightDrone(ctx) {
    // Deep velvet harmonic pad anchored in F1 / C2 / F2
    const freqs = [43.65, 65.41, 87.31];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.001;

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = idx === 0 ? 0.36 : idx === 1 ? 0.14 : 0.09;
      osc.connect(og);
      og.connect(filter);
      osc.start();
    });

    filter.connect(gain);
    gain.connect(this.reverb);
    gain.connect(this.dryGain);

    this.droneGain = gain;
    this.droneFilter = filter;
  }

  _setupGlassHarmonica(ctx) {
    // Ethereal shimmer when Midnight is close or glass is warmed
    const freqs = [523.25, 622.25, 783.99, 1046.5]; // C5, Eb5, G5, C6
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.18 + idx * 0.05;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 1.1;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();

      const og = ctx.createGain();
      og.gain.value = idx === 0 ? 0.08 : idx === 1 ? 0.045 : idx === 2 ? 0.05 : 0.025;
      osc.connect(og);
      og.connect(gain);
      osc.start();
      this.glassOscs.push({ osc, baseFreq: f });
    });

    gain.connect(this.reverb);
    this.glassGain = gain;
  }

  setMuted(muted) {
    this.muted = muted;
    this.enabled = !muted;
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(muted ? 0.0001 : 0.72, now, 0.25);
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return !this.muted;
  }

  // Felt piano note with soft hammer transient & intimate damping
  playFeltNote(freq, { velocity = 0.18, duration = 4.2, pan = 0, brightness = 900 } = {}) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, now);
    out.gain.linearRampToValueAtTime(velocity, now + 0.024);
    out.gain.exponentialRampToValueAtTime(velocity * 0.56, now + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(brightness + velocity * 1400, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, brightness * 0.42), now + duration * 0.75);

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) panner.pan.value = Math.max(-0.7, Math.min(0.7, pan));

    // Fundamental + soft warm 2nd harmonic + gentle detuned body
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.detune.value = (Math.random() - 0.5) * 4;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.detune.value = 3.5;

    const g1 = ctx.createGain();
    g1.gain.value = 0.74;
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;

    // Subtle felt hammer thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(freq * 0.5, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.06);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(velocity * 0.22, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc1.connect(g1); g1.connect(filter);
    osc2.connect(g2); g2.connect(filter);
    thump.connect(tg); tg.connect(filter);
    filter.connect(out);

    if (panner) {
      out.connect(panner);
      panner.connect(this.dryGain);
      panner.connect(this.reverb);
    } else {
      out.connect(this.dryGain);
      out.connect(this.reverb);
    }

    osc1.start(now);
    osc2.start(now);
    thump.start(now);
    const stopAt = now + duration + 0.15;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    thump.stop(now + 0.1);
  }

  // Soft wooden clock tick behind winter glass
  playClockTick(accent = false) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.0032));
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = accent ? 880 : 720;
    bp.Q.value = 3.6;

    const g = ctx.createGain();
    g.gain.value = accent ? 0.16 : 0.11;

    src.connect(bp);
    bp.connect(g);
    g.connect(this.dryGain);
    g.connect(this.reverb);
    src.start(now);
  }

  // Deep distant warm double-pulse heartbeat ("lub-dub")
  playHeartbeat(strength = 0.24) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const pulse = (offset, freqStart, amp, len) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + len);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(amp, now + offset + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + len);
      osc.connect(g);
      g.connect(this.dryGain);
      g.connect(this.reverb);
      osc.start(now + offset);
      osc.stop(now + offset + len + 0.05);
    };

    pulse(0, 68, strength, 0.24);
    pulse(0.24, 58, strength * 0.66, 0.28);
  }

  // Distant velvet muffled firework boom behind thick glass
  playDistantBoom() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running' || this.frozen) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(74 + Math.random() * 18, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.9);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

    osc.connect(g);
    g.connect(this.reverb);
    osc.start(now);
    osc.stop(now + 1.2);
  }

  // Soft golden chime when touching the warm mark or releasing an unfinished feeling
  playWarmTouch(pitch = 523.25, vel = 0.1) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    this.playFeltNote(pitch, { velocity: vel, duration: 5.2, brightness: 1300, pan: (Math.random() - 0.5) * 0.25 });
    this.playFeltNote(pitch * 1.5, { velocity: vel * 0.38, duration: 4.5, brightness: 1600, pan: 0.1 });
  }

  // Subtle crystalline shimmer sweep when Midnight exhales at midnight
  playMidnightRelease() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const notes = [349.23, 415.30, 523.25, 622.25, 783.99]; // Fm7 shimmer
    notes.forEach((n, i) => {
      setTimeout(() => {
        this.playFeltNote(n, { velocity: 0.09 - i * 0.008, duration: 6.5, brightness: 1200, pan: (i - 2) * 0.22 });
      }, i * 240);
    });
  }

  // Continuous glass-warmth modulation from interactive touch/proximity
  setGlassWarmth(amount) {
    if (!this.ctx || !this.glassGain) return;
    const now = this.ctx.currentTime;
    const target = Math.max(0.0001, Math.min(0.22, amount * 0.18));
    this.glassGain.gain.setTargetAtTime(target, now, 0.32);
  }

  // Transition the entire acoustic world smoothly per movement
  setMood(mood) {
    this.currentMood = mood;
    this.frozen = (mood === 'hesitation');
    this._stopScoreLoops();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const presets = {
      prelude:    { wind: 0.06,  windHz: 165, drone: 0.035, droneHz: 140, rev: 0.65, glass: 0.015 },
      window:     { wind: 0.085, windHz: 185, drone: 0.055, droneHz: 165, rev: 0.65, glass: 0.01  },
      gathering:  { wind: 0.11,  windHz: 245, drone: 0.095, droneHz: 215, rev: 0.78, glass: 0.055 },
      whisper:    { wind: 0.048, windHz: 150, drone: 0.045, droneHz: 150, rev: 0.72, glass: 0.045 },
      invitation: { wind: 0.04,  windHz: 140, drone: 0.06,  droneHz: 180, rev: 0.75, glass: 0.08  },
      hesitation: { wind: 0.008, windHz: 95,  drone: 0.038, droneHz: 120, rev: 0.88, glass: 0.095 },
      release:    { wind: 0.055, windHz: 175, drone: 0.065, droneHz: 220, rev: 0.78, glass: 0.04  },
      dawn:       { wind: 0.042, windHz: 210, drone: 0.048, droneHz: 245, rev: 0.70, glass: 0.025 },
      epilogue:   { wind: 0.032, windHz: 185, drone: 0.028, droneHz: 205, rev: 0.68, glass: 0.015 },
    };
    const p = presets[mood] || presets.window;

    this.windGain?.gain.setTargetAtTime(p.wind, now, 1.4);
    this.windFilter?.frequency.setTargetAtTime(p.windHz, now, 1.6);
    this.droneGain?.gain.setTargetAtTime(p.drone, now, 1.8);
    this.droneFilter?.frequency.setTargetAtTime(p.droneHz, now, 1.8);
    this.reverbGain?.gain.setTargetAtTime(p.rev, now, 1.2);
    this.glassGain?.gain.setTargetAtTime(p.glass, now, 1.4);

    // Retune glass harmonica gently from F minor mystery toward Ab major light at dawn
    const glassNotes = (mood === 'dawn' || mood === 'epilogue' || mood === 'release')
      ? [415.30, 523.25, 622.25, 830.61] // Ab4, C5, Eb5, Ab5
      : [349.23, 415.30, 523.25, 698.46]; // F4, Ab4, C5, F5
    this.glassOscs.forEach((item, i) => {
      item.osc.frequency.setTargetAtTime(glassNotes[i], now, 2.8);
    });

    this._startScoreForMood(mood);
  }

  _stopScoreLoops() {
    if (this.scoreTimer) {
      clearInterval(this.scoreTimer);
      this.scoreTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  _startScoreForMood(mood) {
    // Sparse, aching felt-piano motifs in F minor / Ab major
    const scores = {
      window: [
        [174.61, 261.63], // F3, C4
        [207.65],         // Ab3
        [196.00],         // G3
        [174.61],         // F3
      ],
      gathering: [
        [138.59, 261.63, 311.13], // Dbmaj7
        [207.65, 349.23],         // Ab/F
        [155.56, 233.08, 311.13], // Eb
        [174.61, 261.63, 415.30], // Fm
      ],
      whisper: [
        [261.63],         // C4
        [233.08],         // Bb3
        [207.65, 174.61], // Ab3, F3
        [261.63],
      ],
      invitation: [
        [138.59, 207.65, 311.13], // Dbmaj9
        [174.61, 261.63, 349.23], // Fm
        [155.56, 233.08, 293.66], // Ebsus
        [207.65, 311.13, 392.00], // Abmaj7
      ],
      release: [
        [207.65, 311.13, 523.25], // Abmaj
        [261.63, 392.00],         // C / G
        [174.61, 349.23, 415.30], // Fm7
        [207.65, 311.13, 622.25], // Ab high
      ],
      dawn: [
        [207.65, 311.13, 415.30], // Ab
        [261.63, 392.00, 523.25], // C add
        [138.59, 261.63, 415.30], // Dbmaj7
        [207.65, 349.23, 523.25], // Ab6/9
      ],
    };

    const seq = scores[mood];
    if (seq) {
      this.scoreStep = 0;
      const playChord = () => {
        if (this.muted || !this.ctx) return;
        const notes = seq[this.scoreStep % seq.length];
        notes.forEach((n, idx) => {
          setTimeout(() => {
            this.playFeltNote(n, {
              velocity: 0.082 - idx * 0.012,
              duration: 5.4,
              brightness: mood === 'dawn' ? 1150 : 780,
              pan: (idx - 1) * 0.22,
            });
          }, idx * 210);
        });
        this.scoreStep++;
      };
      // Gentle initial breath before first chord
      setTimeout(playChord, mood === 'dawn' ? 600 : 1200);
      const interval = mood === 'gathering' ? 5200 : mood === 'invitation' ? 4900 : 5800;
      this.scoreTimer = setInterval(playChord, interval);
    }

    // Subtle heartbeat in Hesitation (very faint) & Dawn Epilogue (warm, human)
    if (mood === 'hesitation') {
      this.heartbeatTimer = setInterval(() => {
        this.playHeartbeat(0.085);
      }, 2800);
    } else if (mood === 'epilogue') {
      this.playHeartbeat(0.18);
      this.heartbeatTimer = setInterval(() => {
        this.playHeartbeat(0.15);
      }, 2150);
    }
  }

  destroy() {
    this._stopScoreLoops();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}
