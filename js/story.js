import { Soundscape } from './audio.js';
import { SkyShader } from './sky-shader.js';
import { CinematicScene } from './scene.js';

const STORAGE_KEY = 'midnight_is_alive_memory_v1';

const CHAPTERS = [
  { id: 'window',     label: 'I — 23:59:58',       clock: 'Dec 31, 2026 · 23:59:58' },
  { id: 'gathering',  label: 'II — The Gathering', clock: '23:59:59' },
  { id: 'whisper',    label: 'III — The Whisper',  clock: '23:59:59' },
  { id: 'invitation', label: 'IV — The Invitation',clock: '23:59:59' },
  { id: 'hesitation', label: 'V — The Hesitation', clock: '00:00:00' },
  { id: 'release',    label: 'VI — The Release',   clock: '00:00:00' },
  { id: 'dawn',       label: 'VII — Morning',      clock: 'Jan 1, 2027 · Morning' },
];

class MidnightDirector {
  constructor() {
    this.stage = document.getElementById('stage');
    this.skyCanvas = document.getElementById('sky-canvas');
    this.sceneCanvas = document.getElementById('scene-canvas');
    this.prelude = document.getElementById('prelude');
    this.clockWhisper = document.getElementById('clock-whisper');
    this.poetryLayer = document.getElementById('poetry-layer');
    this.poetryLine = document.getElementById('poetry-line');
    this.poetrySub = document.getElementById('poetry-sub');
    this.touchCue = document.getElementById('touch-cue');
    this.touchCueLabel = document.getElementById('touch-cue-label');
    this.offeringLayer = document.getElementById('offering-layer');
    this.offeringTrigger = document.getElementById('offering-trigger');
    this.offeringForm = document.getElementById('offering-form');
    this.offeringInput = document.getElementById('offering-input');
    this.offeringCancel = document.getElementById('offering-cancel');
    this.emberWhisper = document.getElementById('ember-whisper');
    this.closingWhisper = document.getElementById('closing-whisper');
    this.ghostControls = document.getElementById('ghost-controls');
    this.realMidnightBtn = document.getElementById('real-midnight-toggle');
    this.realMidnightLabel = document.getElementById('real-midnight-label');
    this.btnPause = document.getElementById('btn-pause');
    this.btnAudio = document.getElementById('btn-audio');
    this.btnText = document.getElementById('btn-text');
    this.btnReplay = document.getElementById('btn-replay');
    this.chapterDots = Array.from(document.querySelectorAll('.chapter-dot'));

    this.sound = new Soundscape();
    this.sky = new SkyShader(this.skyCanvas);
    this.scene = new CinematicScene(this.sceneCanvas, {
      onDistantBoom: () => this.sound.playDistantBoom(),
      onWarmthChange: (w) => this.sound.setGlassWarmth(w),
      onEmberHover: (ember) => this._handleEmberHover(ember),
      onMarkTouch: (soft) => {
        if (!soft) {
          this.sound.playWarmTouch(523.25, 0.11);
        } else {
          this.sound.playWarmTouch(622.25, 0.045);
        }
      },
    });

    this.started = false;
    this.paused = false;
    this.showWords = true;
    this.currentChapter = -1;
    this.chapterRunId = 0;
    this.timers = [];
    this.lastFrame = performance.now();
    this.waitingForRelease = false;
    this.hesitationReleased = false;
    this.showRealCountdown = false;
    this.realCountdownInterval = null;
    this.controlsTimer = null;
    this.lastEmberPhrase = '';

    this._loadMemory();
    this._bindEvents();
    this._handleResize();
    this._applyPreludeState();
    this._loop(performance.now());
  }

  _loadMemory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data?.visited) {
        this.scene.revisitMemory = true;
        const note = document.getElementById('prelude-note');
        if (note && data.lastFeeling) {
          note.textContent = 'Something warm is still waiting beside the photograph.';
        } else if (note) {
          note.textContent = 'Welcome back to the quiet window.';
        }
      }
      if (data?.lastFeeling) {
        this.savedFeeling = data.lastFeeling;
      }
    } catch (_) { /* ignore storage errors */ }
  }

  _saveMemory(extra = {}) {
    try {
      const prev = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...prev, visited: true, ...extra }));
    } catch (_) { /* ignore storage errors */ }
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._handleResize());

    document.getElementById('start-sound').addEventListener('click', () => this.start(false));
    document.getElementById('start-silent').addEventListener('click', () => this.start(true));

    // Pointer warmth & subtle presence tracking
    const onMove = (x, y) => {
      const nx = x / Math.max(1, window.innerWidth);
      const ny = y / Math.max(1, window.innerHeight);
      this.scene.setPointer(nx, ny, true);
      this._updateControlsReveal(y);
    };

    window.addEventListener('pointermove', (e) => onMove(e.clientX, e.clientY));
    window.addEventListener('pointerleave', () => this.scene.setPointer(0.5, 0.5, false));

    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, form, .prelude')) return;
      onMove(e.clientX, e.clientY);
      this.scene.setPointerDown(true);
      this.touchCue.classList.add('is-active');

      // Gentle subtle ripple when touching the window during intimate chapters
      if (this.currentChapter === 3) {
        this.scene.triggerRipple(e.clientX / window.innerWidth, e.clientY / window.innerHeight, 'gold', 0.32);
        this.sound.playWarmTouch(415.30, 0.06);
      }
    });

    window.addEventListener('pointerup', () => {
      const wasDown = this.scene.pointer.down;
      this.scene.setPointerDown(false);
      this.touchCue.classList.remove('is-active');

      // In Movement V, letting go after holding softly releases Midnight into Dawn
      if (this.waitingForRelease && wasDown && !this.hesitationReleased) {
        this._releaseHesitation();
      }
    });

    // Optional unfinished feeling offering in Movement II
    this.offeringTrigger.addEventListener('click', () => {
      this.offeringLayer.classList.add('is-open');
      this.stage.classList.add('is-offering');
      this.offeringInput.focus();
    });

    this.offeringCancel.addEventListener('click', () => {
      this.offeringLayer.classList.remove('is-open');
      this.stage.classList.remove('is-offering');
    });

    this.offeringForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = this.offeringInput.value.trim();
      if (val) {
        this.scene.addUserFeeling(val);
        this.sound.playWarmTouch(523.25, 0.09);
        this._saveMemory({ lastFeeling: val });
        this.offeringInput.value = '';
        this.offeringLayer.classList.remove('is-open', 'visible');
        this.stage.classList.remove('is-offering');
        this._showPoetry('Carried gently into the dark.', 'Midnight will keep it warm.', { italic: true, warm: true });
        this._schedule(() => this._hidePoetry(), 4600);
      }
    });

    // Ghost bottom controls
    this.btnPause.addEventListener('click', () => this.togglePause());
    this.btnAudio.addEventListener('click', () => {
      const on = this.sound.toggleMute();
      this.btnAudio.textContent = on ? 'Sound on' : 'Sound off';
    });
    this.btnText.addEventListener('click', () => {
      this.showWords = !this.showWords;
      this.poetryLayer.classList.toggle('is-hidden', !this.showWords);
      this.btnText.textContent = this.showWords ? 'Words on' : 'Words off';
    });
    this.btnReplay.addEventListener('click', () => {
      this.closingWhisper.classList.remove('visible');
      this.stage.classList.remove('is-dawn', 'is-epilogue');
      this.scene.mark.targetAlpha = 0;
      this.scene.dawn = 0;
      this.scene.targetDawn = 0;
      this.scene.horizonGlow = 0;
      this.scene.targetHorizonGlow = 0;
      this.scene._buildFrostLayer();
      this.goToChapter(0);
    });

    this.chapterDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.dataset.chapter);
        if (Number.isFinite(idx)) this.goToChapter(idx);
      });
    });

    // Ambient real-midnight countdown toggle
    this.realMidnightBtn.addEventListener('click', () => {
      this.showRealCountdown = !this.showRealCountdown;
      this._updateRealMidnightText();
    });

    // Spacebar gently pauses/resumes; Esc closes offering input
    window.addEventListener('keydown', (e) => {
      if (e.target === this.offeringInput) {
        if (e.key === 'Escape') {
          this.offeringLayer.classList.remove('is-open');
          this.stage.classList.remove('is-offering');
        }
        return;
      }
      if (!this.started) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePause();
      }
    });
  }

  _updateControlsReveal(pointerY) {
    if (!this.started) return;
    const nearBottom = pointerY > window.innerHeight - 108;
    this.ghostControls.classList.toggle('visible', nearBottom);
    this.stage.classList.toggle('is-ui-hover', nearBottom);
    clearTimeout(this.controlsTimer);
    if (!nearBottom) {
      this.controlsTimer = setTimeout(() => {
        if (this.currentChapter < 6) {
          this.ghostControls.classList.remove('visible');
        }
      }, 2400);
    }
  }

  _handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    this.sky.resize(w, h, dpr);
    this.scene.resize(w, h, dpr);
  }

  _applyPreludeState() {
    this.scene.mood = 'prelude';
    this.scene.targetDawn = 0;
    this.scene.targetWindowAlpha = 1;
    this.scene.targetCameraZoom = 1.0;
    this.scene.targetCameraOffsetY = 0;
    this.scene.targetPresence = 0;
    this.scene.targetEmberVisibility = 0;
    this.scene.targetFrostStrength = 0.72;
    this.scene.fireworkRate = 0.04;
    this.scene.glow.homeX = 0.54;
    this.scene.glow.homeY = 0.44;
    this.scene.glow.targetAlpha = 0.36;
    this.scene.glow.targetSize = 0.85;
    document.documentElement.style.setProperty('--letterbox', '0vh');
  }

  async start(silent = false) {
    if (this.started) return;
    this.started = true;
    await this.sound.init(silent);
    this.btnAudio.textContent = silent ? 'Sound off' : 'Sound on';
    this.prelude.classList.add('is-gone');
    this.stage.classList.add('is-playing');
    this.realMidnightBtn.classList.add('visible');
    this._startRealMidnightWhisper();

    // Gently re-seed any remembered personal feeling
    if (this.savedFeeling && this.scene.userEmbers.length === 0) {
      this.scene.userEmbers.push(this.savedFeeling);
    }

    document.documentElement.style.setProperty('--letterbox', '4.2vh');
    this.goToChapter(0);
  }

  togglePause() {
    this.paused = !this.paused;
    this.stage.classList.toggle('is-paused', this.paused);
    this.btnPause.textContent = this.paused ? 'Resume' : 'Pause';
    this.scene.targetTimeScale = this.paused ? 0 : (this.currentChapter === 4 ? 0 : 1);
  }

  _clearTimers() {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
  }

  _schedule(fn, delay) {
    const runId = this.chapterRunId;
    const t = setTimeout(() => {
      if (this.chapterRunId !== runId || this.paused) {
        if (this.paused && this.chapterRunId === runId) {
          // Wait politely while paused
          const wait = setInterval(() => {
            if (this.chapterRunId !== runId) { clearInterval(wait); return; }
            if (!this.paused) {
              clearInterval(wait);
              fn();
            }
          }, 250);
        }
        return;
      }
      fn();
    }, delay);
    this.timers.push(t);
    return t;
  }

  _showPoetry(line, sub = '', { italic = false, warm = false, high = false } = {}) {
    this.poetryLayer.classList.toggle('center-high', high);
    this.poetryLine.classList.remove('visible', 'italic', 'warm');
    this.poetrySub.classList.remove('visible');
    // Force gentle reflow for crisp poetic dissolve
    void this.poetryLine.offsetWidth;
    this.poetryLine.textContent = line;
    if (italic) this.poetryLine.classList.add('italic');
    if (warm) this.poetryLine.classList.add('warm');
    this.poetryLine.classList.add('visible');

    if (sub) {
      this.poetrySub.textContent = sub;
      setTimeout(() => {
        if (this.poetryLine.classList.contains('visible')) {
          this.poetrySub.classList.add('visible');
        }
      }, 650);
    } else {
      this.poetrySub.textContent = '';
    }
  }

  _hidePoetry() {
    this.poetryLine.classList.remove('visible');
    this.poetrySub.classList.remove('visible');
  }

  _showCue(xNorm, yNorm, label) {
    this.touchCue.style.left = `${xNorm * 100}%`;
    this.touchCue.style.top = `${yNorm * 100}%`;
    this.touchCueLabel.textContent = label;
    this.touchCue.classList.add('visible');
  }

  _hideCue() {
    this.touchCue.classList.remove('visible');
  }

  _setClock(text) {
    this.clockWhisper.classList.remove('visible');
    setTimeout(() => {
      this.clockWhisper.textContent = text;
      if (text) this.clockWhisper.classList.add('visible');
    }, 380);
  }

  _handleEmberHover(ember) {
    if (!ember || this.currentChapter !== 1) {
      this.emberWhisper.classList.remove('visible');
      this.lastEmberPhrase = '';
      return;
    }
    const x = ember.x * window.innerWidth;
    const y = ember.y * window.innerHeight;
    this.emberWhisper.style.left = `${x}px`;
    this.emberWhisper.style.top = `${y}px`;
    if (this.lastEmberPhrase !== ember.phrase) {
      this.lastEmberPhrase = ember.phrase;
      this.emberWhisper.textContent = ember.phrase;
    }
    this.emberWhisper.classList.add('visible');
  }

  _startRealMidnightWhisper() {
    const update = () => this._updateRealMidnightText();
    update();
    if (this.realCountdownInterval) clearInterval(this.realCountdownInterval);
    this.realCountdownInterval = setInterval(update, 1000);
  }

  _updateRealMidnightText() {
    const now = new Date();
    const targetYear = now.getMonth() === 11 && now.getDate() === 31 ? now.getFullYear() : 2026;
    const target = new Date(targetYear, 11, 31, 23, 59, 58, 0);
    const diff = target - now;

    if (!this.showRealCountdown) {
      this.realMidnightLabel.textContent = diff > 0 ? 'until real midnight' : '2027';
      return;
    }

    if (diff <= 0 && diff > -86400000) {
      this.realMidnightLabel.textContent = 'midnight has arrived';
      return;
    }
    if (diff <= -86400000) {
      const next = new Date(now.getFullYear() + 1, 11, 31, 23, 59, 58, 0);
      const d = Math.floor((next - now) / 86400000);
      this.realMidnightLabel.textContent = `${d}d to next midnight`;
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    this.realMidnightLabel.textContent = `${pad(hrs)}:${pad(mins)}:${pad(secs)} to midnight`;
  }

  goToChapter(idx) {
    this._clearTimers();
    this.chapterRunId++;
    this.currentChapter = idx;
    this.waitingForRelease = false;
    this.hesitationReleased = false;
    this._hideCue();
    this._hidePoetry();
    this.offeringLayer.classList.remove('visible', 'is-open');
    this.stage.classList.remove('is-offering');
    this.emberWhisper.classList.remove('visible');
    this.closingWhisper.classList.remove('visible');

    this.chapterDots.forEach((d, i) => d.classList.toggle('is-active', i === idx));

    const ch = CHAPTERS[idx];
    if (ch) this._setClock(ch.clock);

    // Cleanly reset transient states so jumping between movements never bleeds embers/presence/dawn
    this.scene.targetPresence = 0.0;
    this.scene.targetEmberVisibility = 0.0;
    this.scene.targetHorizonGlow = 0.0;
    this.scene.targetDawn = 0.0;
    this.scene.mark.targetAlpha = 0.0;

    switch (idx) {
      case 0: this._runWindow(); break;
      case 1: this._runGathering(); break;
      case 2: this._runWhisper(); break;
      case 3: this._runInvitation(); break;
      case 4: this._runHesitation(); break;
      case 5: this._runRelease(); break;
      case 6: this._runDawn(); break;
    }
  }

  // Movement I — December 31, 2026 · 23:59:58
  _runWindow() {
    this.stage.classList.remove('is-dawn', 'is-epilogue');
    document.documentElement.style.setProperty('--letterbox', '4.6vh');
    this.scene.mood = 'window';
    this.scene.targetTimeScale = 1.0;
    this.scene.targetDawn = 0.0;
    this.scene.targetWindowAlpha = 1.0;
    this.scene.targetCameraZoom = 1.0;
    this.scene.targetCameraOffsetY = 0;
    this.scene.targetPresence = 0.0;
    this.scene.targetHorizonGlow = 0.0;
    this.scene.targetEmberVisibility = 0.0;
    this.scene.targetFrostStrength = 0.72;
    this.scene.fireworkRate = 0.09;
    this.scene.glow.targetAlpha = 0.0;
    this.scene.mark.targetAlpha = 0.0;
    this.sound.setMood('window');

    // Soft acoustic wooden clock ticks behind double-pane winter glass
    this._schedule(() => this.sound.playClockTick(false), 1200);
    this._schedule(() => {
      this.sound.playClockTick(true);
      this._setClock('Dec 31, 2026 · 23:59:59');
    }, 3400);

    this._schedule(() => {
      this._showPoetry('December 31, 2026.', 'Outside, the world begins to count.');
    }, 1600);

    this._schedule(() => this._hidePoetry(), 6200);

    this._schedule(() => {
      this.scene.spawnFirework(0.28, 0.28, false);
      this._showPoetry('For sixty seconds between two years,');
    }, 7600);

    this._schedule(() => {
      this._showPoetry('something ancient wakes.');
    }, 12200);

    this._schedule(() => {
      this._showPoetry('Neither god nor ghost.', 'Only the quiet between stars—listening.', { italic: true });
    }, 17200);

    this._schedule(() => this._hidePoetry(), 22600);
    this._schedule(() => this.goToChapter(1), 24800);
  }

  // Movement II — The Gathering (Wonder → Loneliness)
  _runGathering() {
    this.stage.classList.remove('is-dawn', 'is-epilogue');
    document.documentElement.style.setProperty('--letterbox', '6.2vh');
    this.scene.mood = 'gathering';
    this.scene.targetTimeScale = 1.0;
    this.scene.targetDawn = 0.0;
    this.scene.targetWindowAlpha = 0.0; // Float cleanly out into the vast night sky
    this.scene.targetCameraZoom = 1.1;
    this.scene.targetCameraOffsetY = 0.03;
    this.scene.targetPresence = 0.88;
    this.scene.targetEmberVisibility = 1.0;
    this.scene.targetFrostStrength = 0.1;
    this.scene.fireworkRate = 0.05;
    this.scene.glow.targetAlpha = 0.08;
    this.scene.glow.homeX = 0.5;
    this.scene.glow.homeY = 0.27;
    this.sound.setMood('gathering');

    this._schedule(() => {
      this._showPoetry('Every year, it gathers humanity’s unfinished feelings.', '', { high: true });
    }, 2000);

    this._schedule(() => {
      this._showPoetry('The courage never found. The words never spoken.', 'Move gently through the drifting embers.');
    }, 7600);

    // Optional delicate frost-writing offering
    this._schedule(() => {
      this.offeringLayer.classList.add('visible');
    }, 10500);

    this._schedule(() => {
      this._showPoetry('The dreams that survived. The love left unexpressed.');
    }, 14800);

    this._schedule(() => {
      this._showPoetry('And then, it must forget every one.', '', { italic: true });
    }, 21200);

    this._schedule(() => {
      this._showPoetry('No one ever remembers meeting it.', 'All it has ever wanted is to matter after it is gone.');
    }, 27000);

    this._schedule(() => {
      // Allow extra time gently if user is actively writing on the glass
      if (this.offeringLayer.classList.contains('is-open')) {
        this._schedule(() => {
          this.offeringLayer.classList.remove('visible', 'is-open');
          this.stage.classList.remove('is-offering');
          this.goToChapter(2);
        }, 12000);
        return;
      }
      this.offeringLayer.classList.remove('visible');
      this._hidePoetry();
      this._schedule(() => this.goToChapter(2), 1800);
    }, 34500);
  }

  // Movement III — The Whisper (Loneliness → First Connection)
  _runWhisper() {
    this.stage.classList.remove('is-dawn', 'is-epilogue');
    document.documentElement.style.setProperty('--letterbox', '4.2vh');
    this.scene.mood = 'whisper';
    this.scene.targetTimeScale = 0.85;
    this.scene.targetDawn = 0.0;
    this.scene.targetWindowAlpha = 1.0;
    this.scene.targetCameraZoom = 1.01;
    this.scene.targetCameraOffsetY = 0;
    this.scene.targetPresence = 0.0;
    this.scene.targetEmberVisibility = 0.0;
    this.scene.targetFrostStrength = 0.78;
    this.scene.fireworkRate = 0.03;
    this.scene.glow.homeX = 0.54;
    this.scene.glow.homeY = 0.45;
    this.scene.glow.targetAlpha = 0.0;
    this.sound.setMood('whisper');

    this._schedule(() => {
      this._showPoetry('Somewhere on Earth, a person sits alone beside a window.', 'Holding an old photograph.');
    }, 2000);

    this._schedule(() => this._hidePoetry(), 7600);

    this._schedule(() => {
      this._showPoetry('“I hope you know I still remember.”', '', { italic: true, warm: true });
      // Brief breathless hesitation in snow
      this.scene.targetTimeScale = 0.25;
      this.sound.playClockTick(false);
    }, 9600);

    // Midnight appears against the glass — tiny, golden, stunned
    this._schedule(() => {
      this.scene.targetTimeScale = 0.88;
      this.scene.glow.targetAlpha = 0.86;
      this.scene.glow.targetSize = 0.95;
      this.scene.triggerRipple(0.54, 0.45, 'gold', 0.34);
      this.sound.playWarmTouch(523.25, 0.08);
    }, 14400);

    this._schedule(() => {
      this._showPoetry('A tiny golden light appears against the glass.', 'For the first time in eternity, it wonders if the words were meant for it.');
    }, 16800);

    this._schedule(() => this._hidePoetry(), 24000);
    this._schedule(() => this.goToChapter(3), 26200);
  }

  // Movement IV — The Invitation (Connection)
  _runInvitation() {
    this.stage.classList.remove('is-dawn', 'is-epilogue');
    document.documentElement.style.setProperty('--letterbox', '3.4vh');
    this.scene.mood = 'invitation';
    this.scene.targetTimeScale = 0.72;
    this.scene.targetWindowAlpha = 1.0;
    this.scene.targetCameraZoom = 1.06;
    this.scene.targetCameraOffsetY = -0.01;
    this.scene.targetFrostStrength = 0.72;
    this.scene.fireworkRate = 0.02;
    this.scene.glow.homeX = 0.54;
    this.scene.glow.homeY = 0.46;
    this.scene.glow.targetAlpha = 0.98;
    this.scene.glow.targetSize = 1.18;
    this.sound.setMood('invitation');

    this._schedule(() => {
      this._showPoetry('“Are you lost?”', '', { italic: true });
    }, 1600);

    // Answering shy twin pulse — no words needed
    this._schedule(() => {
      this.scene.glow.heartbeatBoost = 1.0;
      this.sound.playFeltNote(415.30, { velocity: 0.09, duration: 4.0, brightness: 1100 });
    }, 5200);
    this._schedule(() => {
      this.scene.glow.heartbeatBoost = 0.85;
      this.sound.playFeltNote(523.25, { velocity: 0.08, duration: 4.6, brightness: 1200 });
    }, 5800);

    this._schedule(() => {
      this._showPoetry('“It’s alright. You can stay a little.”', '', { italic: true, warm: true });
    }, 8200);

    this._schedule(() => {
      this._showCue(0.54, 0.46, 'hold to warm the glass');
    }, 11500);

    this._schedule(() => {
      this._showPoetry('For the first time, it knows what it feels like to be invited.');
    }, 15200);

    this._schedule(() => {
      this._hideCue();
      this._hidePoetry();
      this._schedule(() => this.goToChapter(4), 1600);
    }, 22800);
  }

  // Movement V — The Hesitation of Twelve (The Impossible Choice)
  _runHesitation() {
    this.stage.classList.remove('is-dawn', 'is-epilogue');
    document.documentElement.style.setProperty('--letterbox', '6.8vh');
    this.scene.mood = 'hesitation';
    this.scene.targetTimeScale = 0.0; // Everything freezes in time
    this.scene.targetWindowAlpha = 1.0;
    this.scene.targetCameraZoom = 1.03;
    this.scene.targetCameraOffsetY = 0;
    this.scene.targetFrostStrength = 0.82;
    this.scene.fireworkRate = 0.0;
    this.scene.seedSuspendedFireworks();
    this.scene.glow.homeX = 0.54;
    this.scene.glow.homeY = 0.46;
    this.scene.glow.targetAlpha = 1.0;
    this.scene.glow.targetSize = 1.26;
    this.sound.setMood('hesitation');
    this.sound.playClockTick(true);

    this._schedule(() => {
      this._showPoetry('At the stroke of twelve, time hesitates.', 'Snow stops falling. The world waits.');
    }, 2200);

    this._schedule(() => {
      this._showPoetry('To remain—and perhaps, at last, be remembered.');
    }, 9000);

    this._schedule(() => {
      this._showPoetry('Or to leave—so the one who showed it kindness may see another sunrise.', '', { italic: true, warm: true });
    }, 15600);

    this._schedule(() => {
      this.waitingForRelease = true;
      this._showCue(0.54, 0.46, 'hold to linger — or let go');
    }, 20500);

    // Passive viewers are never stranded; after tender silence, the night exhales quietly
    this._schedule(() => {
      if (this.waitingForRelease && !this.scene.pointer.down && !this.hesitationReleased) {
        this._releaseHesitation();
      }
    }, 34000);
  }

  _releaseHesitation() {
    if (this.hesitationReleased) return;
    this.hesitationReleased = true;
    this.waitingForRelease = false;
    this._hideCue();
    this._hidePoetry();
    this.sound.playMidnightRelease();
    this.scene.triggerRipple(this.scene.glow.x, this.scene.glow.y, 'gold', 1.18);
    this._schedule(() => this.goToChapter(5), 2200);
  }

  // Movement VI — The Release (Ambiguous transition to Dawn)
  _runRelease() {
    document.documentElement.style.setProperty('--letterbox', '3.0vh');
    this.scene.mood = 'release';
    this.scene.targetTimeScale = 1.0;
    this.scene.targetDawn = 0.56;
    this.scene.targetHorizonGlow = 0.65;
    this.scene.targetWindowAlpha = 1.0;
    this.scene.targetCameraZoom = 1.0;
    this.scene.targetFrostStrength = 0.46;
    this.scene.fireworkRate = 0.0;
    this.scene.glow.targetAlpha = 0.0; // Thins softly into starlight without explanation
    this.scene.mark.targetAlpha = 0.34;
    this.sound.setMood('release');

    this._schedule(() => {
      this.scene.triggerRipple(0.54, 0.46, 'silver', 0.92);
    }, 800);

    this._schedule(() => {
      this._showPoetry('Somewhere, a single snowflake begins to fall again.');
    }, 4400);

    this._schedule(() => this._hidePoetry(), 11000);
    this._schedule(() => this.goToChapter(6), 14200);
  }

  // Movement VII — Morning, The Tiny Golden Mark & Closing Whisper
  _runDawn() {
    this.stage.classList.add('is-dawn');
    document.documentElement.style.setProperty('--letterbox', '0vh');
    this.scene.mood = 'dawn';
    this.scene.targetTimeScale = 0.78;
    this.scene.targetDawn = 1.0;
    this.scene.targetHorizonGlow = 0.95;
    this.scene.targetWindowAlpha = 1.0;
    this.scene.targetCameraZoom = 1.0;
    this.scene.targetCameraOffsetY = 0;
    this.scene.targetPresence = 0.0;
    this.scene.targetFrostStrength = 0.34;
    this.scene.fireworkRate = 0.0;
    this.scene.glow.targetAlpha = 0.0;
    this.scene.mark.targetAlpha = 0.94;
    this.sound.setMood('dawn');
    this._saveMemory({ completed: true });

    this._schedule(() => {
      this._showPoetry('Morning arrives.', 'The world continues.');
    }, 2400);

    this._schedule(() => {
      this._showPoetry('On the window remains a tiny golden mark—still warm.', 'You may touch it.', { warm: true });
      this._showCue(this.scene.mark.x, this.scene.mark.y, 'touch the warm mark');
    }, 8600);

    this._schedule(() => {
      this._hideCue();
      this._showPoetry('The person touches it and smiles without understanding why.');
    }, 15800);

    this._schedule(() => {
      this._showPoetry('Somewhere beyond the stars,', 'something ancient experiences peace.', { italic: true });
    }, 22800);

    this._schedule(() => {
      this._showPoetry('Perhaps being remembered does not require someone to know your name.');
    }, 30200);

    this._schedule(() => {
      this._showPoetry('Perhaps it means leaving something beautiful behind.', '', { warm: true });
    }, 36800);

    this._schedule(() => this._hidePoetry(), 43200);

    // Final Closing Whisper & Heartbeat Epilogue
    this._schedule(() => {
      this.scene.mood = 'epilogue';
      this.sound.setMood('epilogue');
      this.closingWhisper.classList.add('visible');
      this.stage.classList.add('is-epilogue');
      this.ghostControls.classList.add('soft');
    }, 45600);

    // Fade quote gently after 14s so the living sunlit morning room remains yours to linger in
    this._schedule(() => {
      this.closingWhisper.classList.remove('visible');
      this.scene.mark.targetAlpha = 0.88;
    }, 61000);
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (!this.paused) {
      this.scene.update(dt);
    }

    this.sky.render(this.scene.getShaderState());
    this.scene.render();

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MidnightDirector();
});
