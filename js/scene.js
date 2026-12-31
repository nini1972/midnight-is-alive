// High-craft cinematic Canvas 2D visual engine for MIDNIGHT IS ALIVE
// Layers: Starfield -> City Skyline -> Restrained Painterly Fireworks -> 3-Plane Snow
//         -> Unfinished Feeling Embers -> Midnight's Tiny Golden Light -> Condensation & Frost Glass
//         -> Apartment Window Frame, Curtain, Ceramic Cup, Steam & Faded Old Photograph -> Dynamic Rim Lighting

const UNFINISHED_FEELINGS = [
  'the courage never found',
  'the words never spoken',
  'the dreams that survived',
  'the love left unexpressed',
  'an apology folded in a pocket',
  'a goodbye postponed till spring',
  'the laugh i still hear at night',
  'the train i almost boarded',
  'the forgiveness i kept waiting for',
  'the door i left unlocked',
  'the song we never finished',
  'a promise made in quiet snow',
  'the version of me that stayed brave',
  'the call i almost made',
  'all the things we meant to say',
  'hope kept warm inside a coat',
];

export class CinematicScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = 1;
    this.height = 1;
    this.dpr = 1;

    // Offscreen condensation / frost canvas that melts organically under human touch
    this.frostCanvas = document.createElement('canvas');
    this.frostCtx = this.frostCanvas.getContext('2d');
    this.frostBuilt = false;

    // Vintage photograph resting on the windowsill
    this.photoImg = new Image();
    this.photoLoaded = false;
    this.photoImg.onload = () => { this.photoLoaded = true; };
    this.photoImg.src = 'assets/memory-photo.jpg';

    // Entities
    this.stars = [];
    this.buildings = [];
    this.snow = [];
    this.fireworks = [];
    this.embers = [];
    this.steam = [];
    this.ripples = [];
    this.morningDust = [];
    this.userEmbers = [];

    // Continuous scene state directed by story.js
    this.time = 0;
    this.simTime = 0;
    this.timeScale = 1.0;
    this.targetTimeScale = 1.0;
    this.dawn = 0.0;
    this.targetDawn = 0.0;
    this.windowAlpha = 1.0;
    this.targetWindowAlpha = 1.0;
    this.cameraZoom = 1.0;
    this.targetCameraZoom = 1.0;
    this.cameraOffsetY = 0.0;
    this.targetCameraOffsetY = 0.0;
    this.presence = 0.0;
    this.targetPresence = 0.0;
    this.horizonGlow = 0.0;
    this.targetHorizonGlow = 0.0;
    this.emberVisibility = 0.0;
    this.targetEmberVisibility = 0.0;
    this.fireworkRate = 0.0;
    this.frostStrength = 0.65;
    this.targetFrostStrength = 0.65;

    // Midnight's golden light (single tiny luminous presence)
    this.glow = {
      x: 0.52,
      y: 0.44,
      homeX: 0.52,
      homeY: 0.44,
      alpha: 0.25,
      targetAlpha: 0.25,
      size: 1.0,
      targetSize: 1.0,
      pulse: 0,
      warmth: 0,
      shyness: 0.5,
      heartbeatBoost: 0,
    };

    // Tiny golden mark left on the morning glass
    this.mark = {
      x: 0.54,
      y: 0.47,
      alpha: 0,
      targetAlpha: 0,
      warmth: 0,
      glowPulse: 0,
      hasHovered: false,
    };

    // Pointer state (normalized 0..1)
    this.pointer = {
      x: 0.5,
      y: 0.5,
      smoothX: 0.5,
      smoothY: 0.5,
      vx: 0,
      vy: 0,
      speed: 0,
      down: false,
      inside: false,
      stillTime: 0,
      lastMoveTime: 0,
    };

    this.parallax = { x: 0, y: 0 };
    this.mood = 'prelude';
    this.hoveredEmber = null;
    this.revisitMemory = false;

    this._initEntities();
  }

  _initEntities() {
    // Spectral stars with subtle blue-white & warm cream tints
    const starTints = [
      [226, 236, 255],
      [204, 222, 255],
      [246, 240, 232],
      [255, 236, 204],
    ];
    this.stars = Array.from({ length: 340 }, (_, i) => {
      const special = i === 0; // One faithful morning star that lingers at dawn
      return {
        x: special ? 0.66 : Math.random(),
        y: special ? 0.24 : Math.pow(Math.random(), 1.25) * 0.72,
        r: special ? 2.1 : Math.random() < 0.08 ? 1.5 + Math.random() * 0.9 : 0.45 + Math.random() * 1.05,
        baseAlpha: special ? 0.92 : 0.2 + Math.random() * 0.68,
        twinkleSpeed: 0.7 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        tint: special ? [255, 236, 188] : starTints[i % starTints.length],
        depth: 0.2 + Math.random() * 0.8,
        special,
      };
    });

    // Multi-plane timeless European city skyline silhouettes
    this.buildings = [];
    for (let layer = 0; layer < 2; layer++) {
      let x = -0.08;
      const list = [];
      while (x < 1.12) {
        const w = (layer === 0 ? 0.032 : 0.045) + Math.random() * (layer === 0 ? 0.055 : 0.075);
        const h = (layer === 0 ? 0.14 : 0.085) + Math.random() * (layer === 0 ? 0.13 : 0.15);
        const roofType = Math.random();
        const windows = [];
        const cols = Math.max(2, Math.floor(w * 95));
        const rows = Math.max(3, Math.floor(h * 58));
        for (let r = 1; r < rows; r++) {
          for (let c = 1; c < cols; c++) {
            if (Math.random() < (layer === 0 ? 0.18 : 0.26)) {
              windows.push({
                rx: (c + 0.5) / (cols + 0.5),
                ry: (r + 0.5) / (rows + 0.5),
                lit: Math.random(),
                warm: Math.random() < 0.82,
                blinkOffAt: 0.1 + Math.random() * 0.78,
                phase: Math.random() * Math.PI * 2,
              });
            }
          }
        }
        list.push({
          x,
          w,
          h,
          roofType,
          windows,
          layer,
          hasChimney: Math.random() < 0.35,
          chimneyX: 0.2 + Math.random() * 0.6,
        });
        x += w * (0.86 + Math.random() * 0.18);
      }
      this.buildings.push(list);
    }

    // 3-plane parallax snowfall
    this.snow = Array.from({ length: 175 }, () => {
      const plane = Math.random() < 0.16 ? 2 : Math.random() < 0.55 ? 1 : 0;
      return {
        x: Math.random() * 1.2 - 0.1,
        y: Math.random() * 1.15 - 0.08,
        plane,
        r: plane === 2 ? 2.6 + Math.random() * 2.4 : plane === 1 ? 1.25 + Math.random() * 1.2 : 0.6 + Math.random() * 0.7,
        speedY: plane === 2 ? 0.055 + Math.random() * 0.032 : plane === 1 ? 0.028 + Math.random() * 0.02 : 0.014 + Math.random() * 0.01,
        driftX: (Math.random() - 0.32) * 0.016,
        phase: Math.random() * Math.PI * 2,
        alpha: plane === 2 ? 0.26 + Math.random() * 0.2 : plane === 1 ? 0.48 + Math.random() * 0.34 : 0.24 + Math.random() * 0.26,
      };
    });

    // Unfinished feeling embers rising during Movement II
    this.embers = Array.from({ length: 34 }, (_, i) => ({
      x: 0.12 + Math.random() * 0.76,
      y: 0.25 + Math.random() * 0.75,
      vy: 0.014 + Math.random() * 0.022,
      sway: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      r: 1.8 + Math.random() * 2.6,
      alpha: 0.35 + Math.random() * 0.5,
      phrase: UNFINISHED_FEELINGS[i % UNFINISHED_FEELINGS.length],
      reveal: 0,
      isUser: false,
      warm: i % 3 === 0,
    }));

    // Steam wisps from ceramic cup on sill
    this.steam = Array.from({ length: 12 }, (_, i) => ({
      age: i / 12,
      speed: 0.11 + Math.random() * 0.06,
      sway: Math.random() * Math.PI * 2,
      offset: (Math.random() - 0.5) * 0.6,
    }));
  }

  resize(width, height, dpr) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = Math.min(dpr || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Rebuild frost condensation layer at comfortable resolution
    const fw = Math.min(960, Math.floor(this.width * 0.65));
    const fh = Math.min(600, Math.floor(this.height * 0.65));
    this.frostCanvas.width = Math.max(1, fw);
    this.frostCanvas.height = Math.max(1, fh);
    this._buildFrostLayer();
  }

  _buildFrostLayer() {
    const fctx = this.frostCtx;
    const fw = this.frostCanvas.width;
    const fh = this.frostCanvas.height;
    fctx.clearRect(0, 0, fw, fh);

    // Delicate cold edge condensation halo (center stays invitingly clear)
    const grad = fctx.createRadialGradient(
      fw * 0.52, fh * 0.46, Math.min(fw, fh) * 0.22,
      fw * 0.52, fh * 0.46, Math.max(fw, fh) * 0.68
    );
    grad.addColorStop(0, 'rgba(205, 222, 245, 0)');
    grad.addColorStop(0.55, 'rgba(195, 214, 240, 0.08)');
    grad.addColorStop(0.84, 'rgba(186, 208, 236, 0.30)');
    grad.addColorStop(1, 'rgba(175, 200, 232, 0.48)');
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, fw, fh);

    // Subtle procedural frost fern crystals anchored along edges and corners
    const drawFern = (x, y, angle, len, depth) => {
      if (depth <= 0 || len < 3) return;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;
      fctx.beginPath();
      fctx.moveTo(x, y);
      fctx.lineTo(nx, ny);
      fctx.strokeStyle = `rgba(222, 235, 252, ${0.06 + depth * 0.032})`;
      fctx.lineWidth = Math.max(0.5, depth * 0.45);
      fctx.stroke();

      const spread = 0.52 + Math.random() * 0.25;
      drawFern(nx, ny, angle + spread, len * 0.62, depth - 1);
      drawFern(nx, ny, angle - spread, len * 0.62, depth - 1);
      if (depth > 2) {
        drawFern(nx, ny, angle + (Math.random() - 0.5) * 0.22, len * 0.78, depth - 1);
      }
    };

    const seeds = [
      [0, 0, 0.65], [fw * 0.14, 0, 1.35], [fw, 0, 2.48], [fw * 0.85, 0, 1.78],
      [0, fh * 0.82, -0.58], [fw * 0.08, fh * 0.86, -1.0],
      [fw, fh * 0.78, -2.55], [fw * 0.9, fh * 0.86, -2.1],
      [0, fh * 0.35, 0.15], [fw, fh * 0.38, Math.PI - 0.18],
    ];
    fctx.save();
    seeds.forEach(([sx, sy, ang]) => {
      drawFern(sx, sy, ang, Math.min(fw, fh) * (0.09 + Math.random() * 0.055), 4);
    });
    fctx.restore();

    // Fine frozen moisture speckles along perimeter
    for (let i = 0; i < 420; i++) {
      const side = i % 4;
      let x, y;
      if (side === 0) { x = Math.random() * fw; y = Math.random() * fh * 0.16; }
      else if (side === 1) { x = Math.random() * fw; y = fh * (0.82 + Math.random() * 0.18); }
      else if (side === 2) { x = Math.random() * fw * 0.14; y = Math.random() * fh; }
      else { x = fw * (0.86 + Math.random() * 0.14); y = Math.random() * fh; }
      fctx.fillStyle = `rgba(232, 240, 255, ${0.06 + Math.random() * 0.14})`;
      fctx.beginPath();
      fctx.arc(x, y, 0.5 + Math.random() * 1.4, 0, Math.PI * 2);
      fctx.fill();
    }

    this.frostBuilt = true;
  }

  // Gently melt a warm circular patch in the window condensation where the user touches or Midnight rests
  warmGlassAt(normX, normY, radiusNorm = 0.085, strength = 0.09) {
    if (!this.frostBuilt) return;
    const fctx = this.frostCtx;
    const fw = this.frostCanvas.width;
    const fh = this.frostCanvas.height;
    const cx = normX * fw;
    const cy = normY * fh;
    const r = radiusNorm * Math.min(fw, fh);

    fctx.save();
    fctx.globalCompositeOperation = 'destination-out';
    const g = fctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.5})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = g;
    fctx.beginPath();
    fctx.arc(cx, cy, r, 0, Math.PI * 2);
    fctx.fill();
    fctx.restore();
  }

  // Trigger a delicate golden ripple across the glass (used at Midnight's exhale and morning mark touch)
  triggerRipple(normX, normY, color = 'gold', maxR = 0.95) {
    this.ripples.push({
      x: normX,
      y: normY,
      r: 0.008,
      maxR,
      alpha: 0.72,
      color,
    });
  }

  // Release a single personal unfinished feeling as a uniquely luminous golden ember
  addUserFeeling(text) {
    const clean = text.trim();
    if (!clean) return;
    const ember = {
      x: 0.5 + (Math.random() - 0.5) * 0.14,
      y: 0.74,
      vy: 0.022,
      sway: 0.009,
      phase: Math.random() * Math.PI * 2,
      r: 3.8,
      alpha: 0.96,
      phrase: clean,
      reveal: 1.0,
      isUser: true,
      warm: true,
    };
    this.embers.push(ember);
    this.userEmbers.push(clean);
    this.triggerRipple(ember.x, ember.y, 'gold', 0.42);
  }

  // Spawn a restrained, painterly distant firework behind winter haze
  spawnFirework(xNorm = null, yNorm = null, preset = false) {
    const fx = xNorm ?? (0.18 + Math.random() * 0.64);
    const fy = yNorm ?? (0.16 + Math.random() * 0.25);
    const palettes = [
      [[255, 230, 168], [236, 178, 92]],  // muted champagne gold
      [[228, 238, 255], [164, 194, 242]], // pale starlight silver
      [[252, 218, 182], [218, 158, 112]], // soft warm ivory
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const count = preset ? 42 : 34;
    const scale = preset ? (0.072 + Math.random() * 0.038) : (0.048 + Math.random() * 0.038);
    const particles = [];
    for (let i = 0; i < count; i++) {
      // Multi-ring organic dandelion bloom
      const ring = i % 2 === 0 ? 1.0 : 0.62;
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const spd = scale * ring * (0.72 + Math.random() * 0.42);
      const col = Math.random() < 0.72 ? pal[0] : pal[1];
      const p = {
        x: fx,
        y: fy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.92,
        size: preset ? (1.0 + Math.random() * 1.4) : (1.0 + Math.random() * 1.3),
        col,
        trail: [],
      };
      if (preset) {
        // Long graceful weeping-willow silk arcs frozen mid-bloom
        const steps = 26;
        for (let s = 0; s < steps; s++) {
          p.trail.push([p.x, p.y]);
          p.x += p.vx * 0.036;
          p.y += p.vy * 0.036;
          p.vx *= 0.955;
          p.vy *= 0.955;
          p.vy += 0.00125;
        }
      }
      particles.push(p);
    }

    this.fireworks.push({
      x: fx,
      y: fy,
      age: preset ? 0.9 : 0,
      life: 5.4 + Math.random() * 1.8,
      particles,
      haloAlpha: preset ? 0.28 : 0.32,
      col: pal[0],
    });

    if (!preset && this.callbacks.onDistantBoom) {
      this.callbacks.onDistantBoom();
    }
  }

  // Stage a breathtaking suspended tableau of distant fireworks for Movement V
  seedSuspendedFireworks() {
    this.fireworks = [];
    this.spawnFirework(0.24, 0.23, true);
    this.spawnFirework(0.69, 0.20, true);
    this.spawnFirework(0.47, 0.27, true);
    this.spawnFirework(0.84, 0.31, true);
  }

  setPointer(normX, normY, inside = true) {
    const dx = normX - this.pointer.x;
    const dy = normY - this.pointer.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.002) {
      this.pointer.lastMoveTime = this.time;
      this.pointer.stillTime = 0;
    }
    this.pointer.vx = dx;
    this.pointer.vy = dy;
    this.pointer.speed = dist;
    this.pointer.x = normX;
    this.pointer.y = normY;
    this.pointer.inside = inside;
  }

  setPointerDown(down) {
    this.pointer.down = down;
    if (down && this.mark.alpha > 0.2) {
      const dist = Math.hypot(this.pointer.x - this.mark.x, this.pointer.y - this.mark.y);
      if (dist < 0.095) {
        this.mark.warmth = Math.min(1, this.mark.warmth + 0.85);
        this.triggerRipple(this.mark.x, this.mark.y, 'gold', 0.45);
        this._spawnMorningDust(this.mark.x, this.mark.y, 12);
        this.callbacks.onMarkTouch?.();
      }
    }
  }

  _spawnMorningDust(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.006 + Math.random() * 0.022;
      this.morningDust.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.012,
        r: 1.0 + Math.random() * 1.8,
        alpha: 0.72 + Math.random() * 0.25,
        age: 0,
        life: 2.2 + Math.random() * 1.8,
      });
    }
  }

  isNearMark() {
    return this.mark.alpha > 0.2 && Math.hypot(this.pointer.smoothX - this.mark.x, this.pointer.smoothY - this.mark.y) < 0.075;
  }

  update(dt) {
    this.time += dt;

    // Smooth cinematic parameter transitions
    const lerp = (a, b, k) => a + (b - a) * Math.min(1, k * dt);
    this.timeScale = lerp(this.timeScale, this.targetTimeScale, this.targetTimeScale < this.timeScale ? 1.8 : 0.72);
    this.dawn = lerp(this.dawn, this.targetDawn, 0.36);
    this.windowAlpha = lerp(this.windowAlpha, this.targetWindowAlpha, 0.65);
    this.cameraZoom = lerp(this.cameraZoom, this.targetCameraZoom, 0.55);
    this.cameraOffsetY = lerp(this.cameraOffsetY, this.targetCameraOffsetY, 0.55);
    this.presence = lerp(this.presence, this.targetPresence, 0.55);
    this.horizonGlow = lerp(this.horizonGlow, this.targetHorizonGlow, 0.45);
    this.emberVisibility = lerp(this.emberVisibility, this.targetEmberVisibility, this.targetEmberVisibility < this.emberVisibility ? 1.8 : 0.6);
    this.frostStrength = lerp(this.frostStrength, this.targetFrostStrength, 0.45);

    this.simTime += dt * this.timeScale;

    // Smooth pointer & stillness detection
    this.pointer.smoothX = lerp(this.pointer.smoothX, this.pointer.x, 4.5);
    this.pointer.smoothY = lerp(this.pointer.smoothY, this.pointer.y, 4.5);
    this.pointer.speed = lerp(this.pointer.speed, 0, 6);
    if (this.pointer.inside) {
      this.pointer.stillTime += dt;
    }

    // Subtle organic camera parallax (gentler breathing even when idle)
    const targetPx = this.pointer.inside ? (this.pointer.smoothX - 0.5) * 2 : Math.sin(this.time * 0.14) * 0.25;
    const targetPy = this.pointer.inside ? (this.pointer.smoothY - 0.5) * 2 : Math.cos(this.time * 0.11) * 0.2;
    this.parallax.x = lerp(this.parallax.x, targetPx, 2.2);
    this.parallax.y = lerp(this.parallax.y, targetPy, 2.2);

    // Warm glass gently under user pointer in window scenes
    if (this.pointer.inside && this.windowAlpha > 0.35 && this.frostStrength > 0.08) {
      const r = this.pointer.down ? 0.105 : 0.058;
      const s = this.pointer.down ? 0.11 : 0.032;
      this.warmGlassAt(this.pointer.smoothX, this.pointer.smoothY, r, s);
    }

    // Midnight's living golden light physics — shy, curious, leaning toward stillness
    this.glow.alpha = lerp(this.glow.alpha, this.glow.targetAlpha, 0.85);
    this.glow.size = lerp(this.glow.size, this.glow.targetSize, 1.1);
    this.glow.pulse = Math.sin(this.time * 1.45) * 0.5 + 0.5;
    this.glow.heartbeatBoost = lerp(this.glow.heartbeatBoost, 0, 1.8);

    let gtx = this.glow.homeX + Math.sin(this.time * 0.34) * 0.012;
    let gty = this.glow.homeY + Math.cos(this.time * 0.27) * 0.010;

    if (this.glow.alpha > 0.05 && this.pointer.inside && (this.mood === 'whisper' || this.mood === 'invitation' || this.mood === 'hesitation')) {
      const dx = this.pointer.smoothX - this.glow.homeX;
      const dy = this.pointer.smoothY - this.glow.homeY;
      const dist = Math.hypot(dx, dy);

      // Shy retreat if pointer rushes quickly straight toward it; tender lean if viewer stays still
      if (this.pointer.speed > 0.025 && dist < 0.24) {
        gtx -= dx * 0.16;
        gty -= dy * 0.16;
        this.glow.warmth = lerp(this.glow.warmth, 0.1, 3.0);
      } else if (dist < 0.34) {
        const pull = this.pointer.down ? 0.42 : (this.pointer.stillTime > 1.2 ? 0.28 : 0.12);
        gtx += dx * pull;
        gty += dy * pull;
        this.glow.warmth = lerp(this.glow.warmth, this.pointer.down ? 1.0 : 0.58, 2.2);
      } else {
        this.glow.warmth = lerp(this.glow.warmth, 0.12, 1.2);
      }
    } else {
      this.glow.warmth = lerp(this.glow.warmth, 0, 1.4);
    }

    this.glow.x = lerp(this.glow.x, gtx, 1.9);
    this.glow.y = lerp(this.glow.y, gty, 1.9);

    // Midnight keeps a warm clear halo around itself on the pane
    if (this.glow.alpha > 0.25 && this.windowAlpha > 0.4) {
      this.warmGlassAt(this.glow.x, this.glow.y, 0.085, 0.015);
    }

    // Morning golden mark warmth & gentle hover wake
    this.mark.alpha = lerp(this.mark.alpha, this.mark.targetAlpha, 0.52);
    this.mark.glowPulse = Math.sin(this.time * 1.15) * 0.5 + 0.5;
    if (this.isNearMark()) {
      this.mark.warmth = lerp(this.mark.warmth, 0.85, 2.8);
      if (!this.mark.hasHovered) {
        this.mark.hasHovered = true;
        this._spawnMorningDust(this.mark.x, this.mark.y, 6);
        this.callbacks.onMarkTouch?.(true);
      }
    } else {
      this.mark.hasHovered = false;
      this.mark.warmth = lerp(this.mark.warmth, 0.08, 0.7);
    }

    // Acoustic glass warmth coupling
    const acousticWarmth = Math.max(
      this.glow.warmth * this.glow.alpha,
      this.mark.warmth * this.mark.alpha * 0.65,
      this.pointer.down && this.mood === 'hesitation' ? 0.92 : 0
    );
    this.callbacks.onWarmthChange?.(acousticWarmth);

    // Snowfall physics (literally freezes at timeScale === 0!)
    const effDt = dt * this.timeScale;
    this.snow.forEach((f) => {
      const sway = Math.sin(this.simTime * 0.85 + f.phase) * 0.008 * (f.plane + 0.5);
      f.y += f.speedY * effDt;
      f.x += (f.driftX + sway) * effDt;
      if (f.y > 1.12) { f.y = -0.06; f.x = Math.random() * 1.2 - 0.1; }
      if (f.x > 1.15) f.x = -0.1;
      if (f.x < -0.15) f.x = 1.1;
    });

    // Distant restrained fireworks
    if (this.fireworkRate > 0 && this.timeScale > 0.2 && Math.random() < this.fireworkRate * dt) {
      this.spawnFirework();
    }
    this.fireworks.forEach((fw) => {
      fw.age += effDt;
      fw.particles.forEach((p) => {
        if (this.timeScale > 0.01) {
          p.trail.push([p.x, p.y]);
          if (p.trail.length > 14) p.trail.shift();
          p.x += p.vx * effDt;
          p.y += p.vy * effDt;
          p.vx *= Math.pow(0.45, effDt);
          p.vy *= Math.pow(0.45, effDt);
          p.vy += 0.016 * effDt;
        }
      });
    });
    this.fireworks = this.fireworks.filter((fw) => fw.age < fw.life);

    // Unfinished feeling embers drifting toward the unseen presence
    let closestEmber = null;
    let closestDist = 0.08;
    const presencePullX = 0.5;
    const presencePullY = 0.26;
    this.embers.forEach((e) => {
      e.y -= e.vy * dt * Math.max(0.2, this.timeScale);
      // Gently bend toward the unseen sky presence during Movement II
      if (this.presence > 0.2) {
        e.x += (presencePullX - e.x) * 0.09 * dt * this.presence;
      }
      e.x += Math.sin(this.time * 0.6 + e.phase) * e.sway * dt;
      if (e.y < 0.06) {
        if (e.isUser) {
          e.y = 0.88;
          e.x = 0.5 + (Math.random() - 0.5) * 0.28;
        } else {
          e.y = 0.96 + Math.random() * 0.1;
          e.x = 0.1 + Math.random() * 0.8;
        }
      }
      if (this.emberVisibility > 0.3 && this.pointer.inside) {
        const d = Math.hypot(this.pointer.smoothX - e.x, this.pointer.smoothY - e.y);
        if (d < closestDist) {
          closestDist = d;
          closestEmber = e;
        }
      }
      e.reveal = lerp(e.reveal, closestEmber === e || e.isUser ? 1 : 0, 2.8);
    });
    this.hoveredEmber = closestEmber;
    this.callbacks.onEmberHover?.(closestEmber);

    // Steam wisps
    this.steam.forEach((s) => {
      s.age += dt * s.speed * Math.max(0.12, this.timeScale);
      if (s.age > 1) {
        s.age -= 1;
        s.offset = (Math.random() - 0.5) * 0.6;
      }
    });

    // Ripples & morning dust
    this.ripples.forEach((rp) => {
      rp.r += dt * (rp.color === 'gold' ? 0.22 : 0.16);
      rp.alpha = Math.max(0, 0.72 * (1 - rp.r / rp.maxR));
    });
    this.ripples = this.ripples.filter((rp) => rp.r < rp.maxR && rp.alpha > 0.005);

    this.morningDust.forEach((p) => {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    });
    this.morningDust = this.morningDust.filter((p) => p.age < p.life);
  }

  getShaderState() {
    return {
      time: this.time,
      dawn: this.dawn,
      freeze: 1 - Math.min(1, this.timeScale),
      glowX: this.glow.x,
      glowY: this.glow.y,
      glowStrength: this.glow.alpha * (0.75 + this.glow.pulse * 0.25 + this.glow.warmth * 0.45),
      presenceX: 0.5 + this.parallax.x * 0.015,
      presenceY: 0.27 + this.parallax.y * 0.01,
      presence: this.presence,
      horizonGlow: this.horizonGlow,
      parallaxX: this.parallax.x,
      parallaxY: this.parallax.y,
    };
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    // Apply subtle cinematic camera drift / zoom around center
    ctx.save();
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.translate(cx, cy + this.cameraOffsetY * h);
    ctx.scale(this.cameraZoom, this.cameraZoom);
    ctx.translate(-cx, -cy);

    this._drawStars(ctx, w, h);
    this._drawFireworks(ctx, w, h);
    this._drawSkyline(ctx, w, h);
    this._drawEmbers(ctx, w, h);
    this._drawSnow(ctx, w, h, 0);
    this._drawSnow(ctx, w, h, 1);

    // Midnight's tiny golden light (behind the pane or hovering against glass)
    if (this.glow.alpha > 0.01) {
      this._drawMidnightLight(ctx, w, h);
    }

    this._drawSnow(ctx, w, h, 2);

    ctx.restore();

    // Screen-space glass & apartment window interior
    if (this.windowAlpha > 0.02) {
      this._drawWindowFrost(ctx, w, h);
      this._drawGlassRipples(ctx, w, h);
      this._drawMorningMark(ctx, w, h);
      this._drawMorningDust(ctx, w, h);
      this._drawApartmentInterior(ctx, w, h);
    } else {
      this._drawGlassRipples(ctx, w, h);
    }
  }

  _drawStars(ctx, w, h) {
    const starVis = 1 - Math.min(1, Math.max(0, (this.dawn - 0.18) / 0.62));
    this.stars.forEach((s) => {
      let sx = s.x * w - this.parallax.x * 8 * s.depth;
      let sy = s.y * h - this.parallax.y * 5 * s.depth;

      // Subtle poetic curvature toward Midnight's unseen stillness in Movement II
      if (this.presence > 0.05 && !s.special) {
        const px = 0.5 * w;
        const py = 0.27 * h;
        const dx = sx - px;
        const dy = sy - py;
        const d = Math.hypot(dx, dy);
        const pull = this.presence * Math.exp(-(d * d) / (w * w * 0.09)) * 0.08;
        sx -= dx * pull;
        sy -= dy * pull;
      }

      const twinkle = 0.72 + Math.sin(this.time * s.twinkleSpeed + s.phase) * 0.28;
      let alpha = s.baseAlpha * twinkle * (s.special ? Math.max(0.28, starVis) : starVis);
      if (alpha < 0.02) return;

      const [r, g, b] = s.tint;
      if (s.special && this.dawn > 0.55) {
        // Gentle last morning star glow
        const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 9);
        halo.addColorStop(0, `rgba(255, 240, 200, ${alpha * 0.55})`);
        halo.addColorStop(1, 'rgba(255, 240, 200, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * 9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  _drawSkyline(ctx, w, h) {
    const horizonBase = h * 0.86;
    const dawn = this.dawn;

    this.buildings.forEach((layerList, lIdx) => {
      const pxShift = this.parallax.x * (lIdx === 0 ? -12 : -22);
      const pyShift = this.parallax.y * (lIdx === 0 ? -4 : -7);

      // Soft mist separating far and near city planes
      if (lIdx === 1) {
        const mist = ctx.createLinearGradient(0, h * 0.58, 0, h * 0.9);
        if (dawn < 0.5) {
          mist.addColorStop(0, 'rgba(20, 32, 62, 0)');
          mist.addColorStop(1, `rgba(24, 38, 72, ${0.24 * (1 - dawn)})`);
        } else {
          mist.addColorStop(0, 'rgba(220, 206, 206, 0)');
          mist.addColorStop(1, `rgba(235, 214, 202, ${0.26 * dawn})`);
        }
        ctx.fillStyle = mist;
        ctx.fillRect(0, h * 0.58, w, h * 0.34);
      }

      const bCol = lIdx === 0
        ? this._mixRGB([8, 13, 27], [116, 122, 138], dawn)
        : this._mixRGB([5, 8, 18], [76, 84, 102], dawn);

      layerList.forEach((b) => {
        const bx = b.x * w + pxShift;
        const bw = b.w * w;
        const bh = b.h * h;
        const by = horizonBase - bh + pyShift;

        ctx.fillStyle = bCol;
        ctx.fillRect(bx, by, bw + 1, bh + h * 0.2);

        // Classic subtle European gabled / mansard rooflines
        if (b.roofType < 0.45) {
          ctx.beginPath();
          ctx.moveTo(bx - 1, by + 1);
          ctx.lineTo(bx + bw * 0.14, by - bh * 0.14);
          ctx.lineTo(bx + bw * 0.86, by - bh * 0.14);
          ctx.lineTo(bx + bw + 1, by + 1);
          ctx.closePath();
          ctx.fill();
        } else if (b.roofType < 0.72) {
          ctx.beginPath();
          ctx.moveTo(bx - 1, by + 1);
          ctx.lineTo(bx + bw * 0.5, by - bh * 0.18);
          ctx.lineTo(bx + bw + 1, by + 1);
          ctx.closePath();
          ctx.fill();
        }

        if (b.hasChimney) {
          // Anchor chimney solidly down into the roof so it never floats
          const chW = Math.max(4, bw * 0.09);
          const chTop = b.roofType < 0.72 ? by - bh * 0.24 : by - bh * 0.14;
          const chBot = by + 6;
          ctx.fillRect(bx + bw * b.chimneyX, chTop, chW, chBot - chTop);
        }

        // Delicate pale sunrise/moonlight roof edge kiss
        ctx.strokeStyle = dawn > 0.45
          ? `rgba(255, 224, 192, ${0.22 * dawn})`
          : `rgba(148, 178, 228, ${0.075 * (1 - dawn)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bw, by);
        ctx.stroke();

        // Warm out-of-focus tungsten apartment windows
        b.windows.forEach((win) => {
          const stayLit = dawn < win.blinkOffAt ? 1 : Math.max(0, 1 - (dawn - win.blinkOffAt) * 4);
          if (stayLit < 0.04) return;
          const breathe = 0.76 + Math.sin(this.time * 0.4 + win.phase) * 0.24;
          const wx = bx + win.rx * bw;
          const wy = by + win.ry * bh;
          const size = lIdx === 0 ? 2.1 : 2.9;
          const a = (lIdx === 0 ? 0.34 : 0.48) * breathe * stayLit;
          ctx.fillStyle = win.warm
            ? `rgba(235, 176, 98, ${a})`
            : `rgba(176, 204, 240, ${a * 0.7})`;
          ctx.fillRect(wx - size * 0.5, wy - size * 0.65, size, size * 1.3);

          // Faint window glow bokeh
          if (win.warm && lIdx === 1) {
            ctx.fillStyle = `rgba(242, 180, 92, ${a * 0.16})`;
            ctx.beginPath();
            ctx.arc(wx, wy, size * 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      });
    });
  }

  _drawFireworks(ctx, w, h) {
    if (!this.fireworks.length) return;
    const isFrozen = this.timeScale < 0.12;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    this.fireworks.forEach((fw) => {
      const lifeFade = Math.max(0, 1 - Math.pow(fw.age / fw.life, 2.2));
      const freezeLift = isFrozen ? 1.15 : 1.0;

      // Soft hazy atmospheric bloom behind burst
      const hx = fw.x * w - this.parallax.x * 10;
      const hy = fw.y * h - this.parallax.y * 6;
      const hr = Math.min(w, h) * 0.18;
      const [cr, cg, cb] = fw.col;
      const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
      hg.addColorStop(0, `rgba(${cr},${cg},${cb},${fw.haloAlpha * lifeFade * 0.65})`);
      hg.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();

      fw.particles.forEach((p) => {
        const px = p.x * w - this.parallax.x * 10;
        const py = p.y * h - this.parallax.y * 6;
        const [r, g, b] = p.col;

        // Silk-thin tapering trailing arc (fades gracefully from head toward burst center)
        if (p.trail.length > 1) {
          for (let i = 1; i < p.trail.length; i++) {
            const [x0, y0] = p.trail[i - 1];
            const [x1, y1] = p.trail[i];
            const tNorm = i / p.trail.length;
            ctx.beginPath();
            ctx.moveTo(x0 * w - this.parallax.x * 10, y0 * h - this.parallax.y * 6);
            ctx.lineTo(x1 * w - this.parallax.x * 10, y1 * h - this.parallax.y * 6);
            ctx.strokeStyle = `rgba(${r},${g},${b},${0.46 * tNorm * tNorm * lifeFade * freezeLift})`;
            ctx.lineWidth = Math.max(0.5, p.size * tNorm * 1.15);
            ctx.stroke();
          }
          const [lx, ly] = p.trail[p.trail.length - 1];
          ctx.beginPath();
          ctx.moveTo(lx * w - this.parallax.x * 10, ly * h - this.parallax.y * 6);
          ctx.lineTo(px, py);
          ctx.strokeStyle = `rgba(${r},${g},${b},${0.58 * lifeFade * freezeLift})`;
          ctx.lineWidth = p.size * 1.1;
          ctx.stroke();
        }

        // Delicate dandelion head spark
        const shimmer = isFrozen ? (0.8 + Math.sin(this.time * 2.5 + p.x * 80) * 0.2) : 1;
        ctx.fillStyle = `rgba(${r},${g},${b},${0.86 * lifeFade * shimmer})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * (isFrozen ? 1.25 : 1.0), 0, Math.PI * 2);
        ctx.fill();
      });
    });

    ctx.restore();
  }

  _drawEmbers(ctx, w, h) {
    if (this.emberVisibility < 0.02 && this.userEmbers.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    this.embers.forEach((e) => {
      const vis = e.isUser ? 1.0 : this.emberVisibility;
      if (vis < 0.02) return;
      const ex = e.x * w - this.parallax.x * 16;
      const ey = e.y * h - this.parallax.y * 9;
      const pulse = 0.78 + Math.sin(this.time * 2.1 + e.phase) * 0.22;
      const a = e.alpha * pulse * vis * (this.dawn > 0.7 ? 0.55 : 1.0);
      const radius = e.r * (e.isUser ? 1.6 : 1.0 + e.reveal * 0.45);

      const halo = ctx.createRadialGradient(ex, ey, 0, ex, ey, radius * 6.5);
      if (e.warm || e.isUser) {
        halo.addColorStop(0, `rgba(255, 232, 168, ${a * 0.92})`);
        halo.addColorStop(0.32, `rgba(242, 180, 88, ${a * 0.42})`);
        halo.addColorStop(1, 'rgba(242, 180, 88, 0)');
      } else {
        halo.addColorStop(0, `rgba(220, 234, 255, ${a * 0.85})`);
        halo.addColorStop(0.35, `rgba(156, 190, 240, ${a * 0.28})`);
        halo.addColorStop(1, 'rgba(156, 190, 240, 0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ex, ey, radius * 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = e.warm || e.isUser
        ? `rgba(255, 246, 220, ${Math.min(1, a * 1.15)})`
        : `rgba(235, 244, 255, ${Math.min(1, a)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  _drawSnow(ctx, w, h, targetPlane) {
    const isFrozen = this.timeScale < 0.1;
    const parallaxScale = targetPlane === 2 ? -30 : targetPlane === 1 ? -18 : -10;
    const dawnTint = this.dawn > 0.55;

    this.snow.forEach((f) => {
      if (f.plane !== targetPlane) return;
      const sx = f.x * w + this.parallax.x * parallaxScale;
      const sy = f.y * h + this.parallax.y * (parallaxScale * 0.45);
      const distGlow = Math.hypot(f.x - this.glow.x, f.y - this.glow.y);
      const litByMidnight = this.glow.alpha * Math.exp(-distGlow * distGlow * 28);
      const freezeSparkle = isFrozen ? (0.85 + Math.sin(this.time * 3.1 + f.phase) * 0.25) : 1;
      const a = Math.min(0.95, f.alpha * freezeSparkle + litByMidnight * 0.35);

      if (targetPlane === 2) {
        // Out-of-focus foreground snow bokeh
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, f.r * 2.2);
        if (litByMidnight > 0.14) {
          g.addColorStop(0, `rgba(255, 232, 182, ${a * 0.85})`);
        } else if (dawnTint) {
          g.addColorStop(0, `rgba(255, 248, 240, ${a * 0.65})`);
        } else {
          g.addColorStop(0, `rgba(220, 234, 252, ${a * 0.68})`);
        }
        g.addColorStop(1, 'rgba(220, 234, 252, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, f.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = litByMidnight > 0.12
          ? `rgba(255, 234, 184, ${a})`
          : dawnTint
            ? `rgba(255, 248, 240, ${a * 0.78})`
            : `rgba(228, 238, 252, ${a})`;
        ctx.beginPath();
        ctx.arc(sx, sy, f.r * (isFrozen ? 1.15 : 1), 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // The single recurring golden light — restrained, tender, alive, never a face or creature
  _drawMidnightLight(ctx, w, h) {
    const gx = this.glow.x * w;
    const gy = this.glow.y * h;
    const pulse = 1 + this.glow.pulse * 0.16 + this.glow.warmth * 0.28 + this.glow.heartbeatBoost * 0.42;
    const baseR = Math.min(w, h) * 0.011 * this.glow.size * pulse;
    const a = this.glow.alpha;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Wide tender atmosphere bloom
    const r4 = baseR * 18;
    const g4 = ctx.createRadialGradient(gx, gy, 0, gx, gy, r4);
    g4.addColorStop(0, `rgba(242, 180, 82, ${a * (0.20 + this.glow.warmth * 0.16)})`);
    g4.addColorStop(0.45, `rgba(196, 126, 46, ${a * 0.065})`);
    g4.addColorStop(1, 'rgba(196, 126, 46, 0)');
    ctx.fillStyle = g4;
    ctx.beginPath();
    ctx.arc(gx, gy, r4, 0, Math.PI * 2);
    ctx.fill();

    // Soft glass refraction ring
    const r3 = baseR * 6.5;
    const g3 = ctx.createRadialGradient(gx, gy, 0, gx, gy, r3);
    g3.addColorStop(0, `rgba(255, 224, 152, ${a * 0.46})`);
    g3.addColorStop(0.5, `rgba(242, 178, 82, ${a * 0.16})`);
    g3.addColorStop(1, 'rgba(242, 178, 82, 0)');
    ctx.fillStyle = g3;
    ctx.beginPath();
    ctx.arc(gx, gy, r3, 0, Math.PI * 2);
    ctx.fill();

    // Delicate inner living mote
    const r2 = baseR * 2.2;
    const g2 = ctx.createRadialGradient(gx, gy, 0, gx, gy, r2);
    g2.addColorStop(0, `rgba(255, 250, 232, ${Math.min(1, a * 0.96)})`);
    g2.addColorStop(0.42, `rgba(255, 222, 148, ${a * 0.72})`);
    g2.addColorStop(1, 'rgba(242, 178, 82, 0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(gx, gy, r2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle vertical/horizontal glass flare hairlines when close/warm
    if (this.glow.warmth > 0.25 || a > 0.65) {
      const len = baseR * (7.5 + this.glow.warmth * 7);
      const flareA = a * (0.14 + this.glow.warmth * 0.2);
      const fg = ctx.createLinearGradient(gx - len, gy, gx + len, gy);
      fg.addColorStop(0, 'rgba(255, 228, 163, 0)');
      fg.addColorStop(0.5, `rgba(255, 238, 194, ${flareA})`);
      fg.addColorStop(1, 'rgba(255, 228, 163, 0)');
      ctx.strokeStyle = fg;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx - len, gy);
      ctx.lineTo(gx + len, gy);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawWindowFrost(ctx, w, h) {
    if (!this.frostBuilt || this.frostStrength < 0.02) return;
    ctx.save();
    ctx.globalAlpha = this.frostStrength * this.windowAlpha * (1 - this.dawn * 0.36);
    ctx.drawImage(this.frostCanvas, 0, 0, w, h);
    ctx.restore();
  }

  _drawGlassRipples(ctx, w, h) {
    if (!this.ripples.length) return;
    const minDim = Math.min(w, h);
    ctx.save();
    this.ripples.forEach((rp) => {
      const x = rp.x * w;
      const y = rp.y * h;
      const r = rp.r * minDim;
      ctx.strokeStyle = rp.color === 'gold'
        ? `rgba(255, 226, 158, ${rp.alpha * 0.6})`
        : `rgba(220, 234, 255, ${rp.alpha * 0.45})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 236, 188, ${rp.alpha * 0.22})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  // The tiny golden mark that remains on the morning glass — still warm
  _drawMorningMark(ctx, w, h) {
    if (this.mark.alpha < 0.01) return;
    const mx = this.mark.x * w;
    const my = this.mark.y * h;
    const a = this.mark.alpha;
    const wBoost = this.mark.warmth;
    const breathe = 0.88 + this.mark.glowPulse * 0.14;
    const baseR = Math.min(w, h) * 0.019 * breathe * (1 + wBoost * 0.35);

    ctx.save();
    // Warm amber bloom radiating through morning condensation
    const g = ctx.createRadialGradient(mx, my, 0, mx, my, baseR * 5.2);
    g.addColorStop(0, `rgba(255, 220, 140, ${a * (0.45 + wBoost * 0.35)})`);
    g.addColorStop(0.32, `rgba(234, 168, 72, ${a * (0.24 + wBoost * 0.22)})`);
    g.addColorStop(1, 'rgba(234, 168, 72, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, baseR * 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Organic smudged warm thumbprint-like golden mark
    ctx.translate(mx, my);
    ctx.rotate(-0.22);
    ctx.scale(0.86, 1.12);
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, baseR);
    core.addColorStop(0, `rgba(255, 240, 194, ${a * (0.72 + wBoost * 0.25)})`);
    core.addColorStop(0.55, `rgba(236, 174, 80, ${a * 0.48})`);
    core.addColorStop(1, 'rgba(218, 146, 52, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle delicate rim catching sunrise
    ctx.strokeStyle = `rgba(255, 232, 174, ${a * (0.26 + wBoost * 0.3)})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawMorningDust(ctx, w, h) {
    if (!this.morningDust.length) return;
    ctx.save();
    this.morningDust.forEach((p) => {
      const fade = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = `rgba(255, 224, 152, ${p.alpha * fade})`;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _drawApartmentInterior(ctx, w, h) {
    const wa = this.windowAlpha;
    const dawn = this.dawn;
    const px = this.parallax.x * 12;
    const py = this.parallax.y * 5;
    const frameW = Math.max(18, w * 0.028);
    const sillH = Math.max(46, h * 0.095);
    const sillY = h - sillH + py * 0.4;

    // Proximity of Midnight's light or morning mark casts dynamic warm rim light onto interior!
    const lightX = this.mark.alpha > this.glow.alpha ? this.mark.x * w : this.glow.x * w;
    const lightY = this.mark.alpha > this.glow.alpha ? this.mark.y * h : this.glow.y * h;
    const lightAmt = Math.max(this.glow.alpha * (0.65 + this.glow.warmth * 0.65), this.mark.alpha * (0.35 + this.mark.warmth * 0.55));

    ctx.save();
    ctx.globalAlpha = wa;

    // Subtle glass interior reflection slash
    const refGrad = ctx.createLinearGradient(w * 0.25 + px, 0, w * 0.58 + px, h);
    refGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    refGrad.addColorStop(0.45, `rgba(220, 232, 252, ${0.018 + dawn * 0.022})`);
    refGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = refGrad;
    ctx.fillRect(0, 0, w, h);

    // Outer window wooden frame color adapts gracefully from deep charcoal-brown to soft morning umber
    const frameCol = this._mixRGB([8, 10, 16], [56, 48, 46], dawn);
    const sillTopCol = this._mixRGB([20, 18, 22], [116, 98, 86], dawn);
    const sillFrontCol = this._mixRGB([10, 10, 14], [64, 52, 46], dawn);

    // Side and top frame edges
    ctx.fillStyle = frameCol;
    ctx.fillRect(0, 0, frameW, h);
    ctx.fillRect(w - frameW, 0, frameW, h);
    ctx.fillRect(0, 0, w, Math.max(12, h * 0.024));

    // Slender vertical center-left mullion (creates classic poetic apartment composition)
    const mulX = w * 0.30 + px * 0.35;
    const mulW = Math.max(8, w * 0.0085);
    ctx.fillStyle = frameCol;
    ctx.fillRect(mulX, 0, mulW, sillY);

    // Subtle warm golden rim on mullion edge facing Midnight
    if (lightAmt > 0.05) {
      const mRim = ctx.createLinearGradient(0, Math.max(0, lightY - h * 0.35), 0, Math.min(sillY, lightY + h * 0.35));
      mRim.addColorStop(0, 'rgba(255, 214, 138, 0)');
      mRim.addColorStop(0.5, `rgba(255, 214, 138, ${0.42 * lightAmt})`);
      mRim.addColorStop(1, 'rgba(255, 214, 138, 0)');
      ctx.fillStyle = mRim;
      const edgeX = lightX > mulX ? mulX + mulW - 2 : mulX;
      ctx.fillRect(edgeX, 0, 2, sillY);
    }

    // Soft translucent linen curtain draping quietly on the left side
    const curtainSway = Math.sin(this.time * 0.55) * 6;
    const curtainW = Math.min(180, w * 0.145);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(curtainW + curtainSway * 0.35, 0);
    ctx.bezierCurveTo(
      curtainW * 0.72 + curtainSway, h * 0.32,
      curtainW * 0.88 - curtainSway * 0.4, h * 0.68,
      curtainW * 0.96 + curtainSway * 0.5, sillY + 12
    );
    ctx.lineTo(0, sillY + 12);
    ctx.closePath();

    const cGrad = ctx.createLinearGradient(0, 0, curtainW, 0);
    if (dawn < 0.5) {
      cGrad.addColorStop(0, `rgba(12, 16, 26, ${0.92 - dawn * 0.12})`);
      cGrad.addColorStop(0.7, 'rgba(20, 26, 42, 0.78)');
      cGrad.addColorStop(1, `rgba(38, 48, 72, ${0.38})`);
    } else {
      cGrad.addColorStop(0, 'rgba(186, 174, 168, 0.84)');
      cGrad.addColorStop(0.68, 'rgba(218, 206, 198, 0.72)');
      cGrad.addColorStop(1, 'rgba(246, 232, 218, 0.42)');
    }
    ctx.fillStyle = cGrad;
    ctx.fill();

    // Soft curtain fold shadows
    for (let f = 0; f < 3; f++) {
      const fx = curtainW * (0.24 + f * 0.24);
      ctx.strokeStyle = dawn > 0.5
        ? `rgba(110, 96, 92, ${0.14})`
        : `rgba(4, 6, 12, ${0.28})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.quadraticCurveTo(fx - 8 + curtainSway * 0.4, h * 0.5, fx + curtainSway * 0.3, sillY + 10);
      ctx.stroke();
    }

    // Wooden windowsill — top bevel & warm dynamic pool from Midnight
    const sillGrad = ctx.createLinearGradient(0, sillY, 0, sillY + 18);
    sillGrad.addColorStop(0, sillTopCol);
    sillGrad.addColorStop(1, sillFrontCol);
    ctx.fillStyle = sillGrad;
    ctx.fillRect(0, sillY, w, sillH + 20);

    // Subtle specular rim line across sill
    ctx.fillStyle = dawn > 0.45
      ? `rgba(255, 232, 204, ${0.35 * dawn})`
      : `rgba(128, 152, 198, ${0.14})`;
    ctx.fillRect(0, sillY, w, 1.5);

    // Dynamic warm pool reflected onto the wooden sill beneath Midnight's light!
    if (lightAmt > 0.04) {
      const pool = ctx.createRadialGradient(lightX, sillY + 4, 4, lightX, sillY + 8, w * 0.26);
      pool.addColorStop(0, `rgba(255, 208, 128, ${0.28 * lightAmt})`);
      pool.addColorStop(0.45, `rgba(222, 154, 66, ${0.10 * lightAmt})`);
      pool.addColorStop(1, 'rgba(222, 154, 66, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(0, sillY, w, 34);
    }

    // The quiet old photograph resting gently on the right side of the sill
    this._drawOldPhotograph(ctx, w, h, sillY, lightX, lightAmt, dawn, px);

    // Small stoneware ceramic cup with delicate curling steam
    this._drawCupAndSteam(ctx, w, h, sillY, dawn, px, lightAmt);

    // Subtle revisit golden ember resting faithfully beside the photograph
    if (this.revisitMemory) {
      const rx = w * 0.89 + px * 0.35;
      const ry = sillY - 3;
      const rp = 0.75 + Math.sin(this.time * 1.6) * 0.25;
      const rg = ctx.createRadialGradient(rx, ry, 0, rx, ry, 18);
      rg.addColorStop(0, `rgba(255, 234, 174, ${0.72 * rp})`);
      rg.addColorStop(1, 'rgba(242, 180, 82, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rx, ry, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawOldPhotograph(ctx, w, h, sillY, lightX, lightAmt, dawn, px) {
    const pw = Math.min(134, Math.max(82, w * 0.1));
    const ph = pw * 0.78;
    const x = w * 0.835 + px * 0.35;
    const y = sillY - ph * 0.44;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.065);

    // Soft resting contact shadow on sill
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(-pw * 0.5 + 4, -ph * 0.5 + 6, pw, ph);

    // Aged vintage cream photo border
    const borderCol = this._mixRGB([112, 108, 104], [234, 224, 206], dawn * 0.75 + lightAmt * 0.35);
    ctx.fillStyle = borderCol;
    ctx.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);

    // Inner photograph plate
    const pad = Math.max(4, pw * 0.05);
    const iw = pw - pad * 2;
    const ih = ph - pad * 2.4;
    if (this.photoLoaded) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-pw * 0.5 + pad, -ph * 0.5 + pad, iw, ih);
      ctx.clip();
      ctx.drawImage(this.photoImg, -pw * 0.5 + pad, -ph * 0.5 + pad, iw, ih);

      // Tint softly so photo belongs realistically inside the dim room before dawn
      const darkness = Math.max(0.12, 0.74 - dawn * 0.52 - lightAmt * 0.28);
      ctx.fillStyle = `rgba(10, 14, 26, ${darkness})`;
      ctx.fillRect(-pw * 0.5 + pad, -ph * 0.5 + pad, iw, ih);

      // Warm golden light kiss when Midnight leans near
      if (lightAmt > 0.1) {
        const wg = ctx.createLinearGradient(-iw * 0.5, -ih * 0.5, iw * 0.5, ih * 0.5);
        wg.addColorStop(0, `rgba(255, 222, 154, ${lightAmt * 0.26})`);
        wg.addColorStop(1, 'rgba(255, 222, 154, 0)');
        ctx.fillStyle = wg;
        ctx.fillRect(-pw * 0.5 + pad, -ph * 0.5 + pad, iw, ih);
      }
      ctx.restore();
    } else {
      // Seamless painted fallback if photo hasn't arrived yet
      const fg = ctx.createLinearGradient(0, -ih * 0.5, 0, ih * 0.5);
      fg.addColorStop(0, '#44506a');
      fg.addColorStop(0.55, '#8c7d78');
      fg.addColorStop(1, '#2a3348');
      ctx.fillStyle = fg;
      ctx.fillRect(-pw * 0.5 + pad, -ph * 0.5 + pad, iw, ih);
    }

    // Subtle paper edge catchlight
    ctx.strokeStyle = `rgba(255, 232, 188, ${0.14 + dawn * 0.25 + lightAmt * 0.28})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-pw * 0.5, -ph * 0.5);
    ctx.lineTo(pw * 0.5, -ph * 0.5);
    ctx.stroke();

    ctx.restore();
  }

  _drawCupAndSteam(ctx, w, h, sillY, dawn, px, lightAmt) {
    const cx = w * 0.21 + px * 0.35;
    const cy = sillY + 2;
    const cw = Math.max(28, Math.min(44, w * 0.032));
    const ch = cw * 0.86;

    // Cup shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 1, cw * 0.58, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handle
    ctx.strokeStyle = this._mixRGB([34, 34, 42], [176, 160, 148], dawn);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx - cw * 0.44, cy - ch * 0.48, cw * 0.22, Math.PI * 0.55, Math.PI * 1.48);
    ctx.stroke();

    // Cup body
    const bodyGrad = ctx.createLinearGradient(cx - cw * 0.5, 0, cx + cw * 0.5, 0);
    bodyGrad.addColorStop(0, this._mixRGB([18, 20, 28], [134, 122, 114], dawn));
    bodyGrad.addColorStop(0.75, this._mixRGB([36, 36, 44], [206, 192, 178], dawn));
    bodyGrad.addColorStop(1, this._mixRGB([52, 48, 52], [234, 218, 200], dawn + lightAmt * 0.3));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(cx - cw * 0.48, cy - ch);
    ctx.lineTo(cx + cw * 0.48, cy - ch);
    ctx.quadraticCurveTo(cx + cw * 0.44, cy, cx + cw * 0.34, cy);
    ctx.lineTo(cx - cw * 0.34, cy);
    ctx.quadraticCurveTo(cx - cw * 0.44, cy, cx - cw * 0.48, cy - ch);
    ctx.closePath();
    ctx.fill();

    // Rim highlight
    ctx.fillStyle = this._mixRGB([72, 78, 94], [244, 232, 218], dawn);
    ctx.beginPath();
    ctx.ellipse(cx, cy - ch, cw * 0.48, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate curling wisps of warm steam rising from the cup
    ctx.save();
    this.steam.forEach((s) => {
      const fade = Math.sin(s.age * Math.PI) * 0.14;
      const sx = cx + s.offset * cw * 0.5 + Math.sin(s.age * 5.2 + s.sway) * 14 * s.age;
      const sy = cy - ch - 6 - s.age * (ch * 2.9);
      const sr = 5 + s.age * 16;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, dawn > 0.5
        ? `rgba(255, 246, 234, ${fade * 0.9})`
        : `rgba(220, 230, 246, ${fade * 0.65})`);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _mixRGB(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * k);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * k);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * k);
    return `rgb(${r},${g},${b})`;
  }
}
