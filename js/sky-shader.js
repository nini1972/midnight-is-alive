// Real-time WebGL atmospheric sky shader for MIDNIGHT IS ALIVE
// Continuous transition: obsidian midnight -> timeless sapphire -> twilight lavender -> pearlescent winter dawn.
// Includes organic cirrus clouds, subtle gravitational light-bend around Midnight's presence, and silver-halide grain.

export class SkyShader {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.fallbackCtx = null;
    this.width = 1;
    this.height = 1;
    this._init();
  }

  _init() {
    const gl = this.canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      this.fallbackCtx = this.canvas.getContext('2d');
      return;
    }

    const vertSrc = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      varying vec2 vUv;

      uniform vec2 uRes;
      uniform float uTime;
      uniform float uDawn;           // 0 = deep midnight, 0.5 = pre-dawn, 1.0 = morning light
      uniform float uFreeze;         // 1 = time suspended
      uniform vec2 uGlowPos;         // normalized 0..1 position of Midnight's golden glow
      uniform float uGlowStrength;   // 0..1
      uniform vec2 uPresencePos;     // unseen ancient presence during Gathering
      uniform float uPresence;       // 0..1 gentle sky bending / darkening awe
      uniform float uHorizonGlow;    // subtle golden horizon kiss during Release/Dawn
      uniform vec2 uParallax;        // -1..1 pointer parallax

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.03 + vec2(13.1, 7.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float aspect = uRes.x / max(uRes.y, 1.0);

        // Subtle atmospheric lensing around Midnight's unseen stillness in Act II
        vec2 pVec = uv - uPresencePos;
        pVec.x *= aspect;
        float pDist = length(pVec);
        float lens = uPresence * exp(-pDist * pDist * 6.5);
        vec2 sampleUv = uv - normalize(pVec + vec2(0.0001)) * lens * 0.018;
        sampleUv += uParallax * 0.008;

        // Vertical sky gradient across 4 poetic phases
        float y = clamp(sampleUv.y, 0.0, 1.0);

        // Phase A: Deep midnight (23:59:58)
        vec3 nBot = vec3(0.055, 0.088, 0.175);
        vec3 nMid = vec3(0.022, 0.042, 0.105);
        vec3 nTop = vec3(0.008, 0.014, 0.042);

        // Phase B: Pre-dawn indigo-lavender
        vec3 tBot = vec3(0.36, 0.34, 0.44);
        vec3 tMid = vec3(0.16, 0.21, 0.34);
        vec3 tTop = vec3(0.075, 0.105, 0.205);

        // Phase C: Quiet winter morning — pearlescent slate, pale rose, warm horizon
        vec3 dBot = vec3(0.95, 0.85, 0.77);
        vec3 dMid = vec3(0.68, 0.73, 0.82);
        vec3 dTop = vec3(0.42, 0.52, 0.68);

        vec3 bot, mid, top;
        if (uDawn < 0.5) {
          float k = smoothstep(0.0, 0.5, uDawn);
          bot = mix(nBot, tBot, k);
          mid = mix(nMid, tMid, k);
          top = mix(nTop, tTop, k);
        } else {
          float k = smoothstep(0.5, 1.0, uDawn);
          bot = mix(tBot, dBot, k);
          mid = mix(tMid, dMid, k);
          top = mix(tTop, dTop, k);
        }

        vec3 col = mix(bot, mid, smoothstep(0.0, 0.48, y));
        col = mix(col, top, smoothstep(0.35, 1.0, y));

        // Delicate high-altitude cirrus cloud veil
        float cloudTime = uTime * mix(0.008, 0.0004, uFreeze);
        vec2 cUv = vec2(sampleUv.x * aspect * 1.15 + cloudTime, sampleUv.y * 2.4 - 0.1);
        float c1 = fbm(cUv + vec2(0.0, cloudTime * 0.2));
        float c2 = fbm(cUv * 1.9 - vec2(cloudTime * 0.35, 1.3));
        float cloud = smoothstep(0.46, 0.86, c1 * 0.68 + c2 * 0.38);
        cloud *= smoothstep(0.05, 0.38, y) * smoothstep(1.0, 0.48, y);

        vec3 cloudNight = vec3(0.07, 0.11, 0.21);
        vec3 cloudDawn = vec3(0.98, 0.91, 0.86);
        vec3 cloudCol = mix(cloudNight, cloudDawn, smoothstep(0.25, 0.95, uDawn));
        col = mix(col, cloudCol, cloud * mix(0.26, 0.38, uDawn));

        // Subtle unseen nebula / Milky Way whisper at high night
        float mwBand = exp(-pow((sampleUv.x * 0.8 + sampleUv.y * 0.62 - 0.82), 2.0) * 14.0);
        float mwTex = fbm(vec2(sampleUv.x * 4.2, sampleUv.y * 3.1));
        vec3 mwCol = vec3(0.11, 0.16, 0.30) * mwBand * smoothstep(0.35, 0.88, mwTex);
        col += mwCol * (1.0 - smoothstep(0.15, 0.72, uDawn)) * 0.65;

        // Subtle presence void (deepens dark slightly with gossamer rim of indigo/gold)
        float presenceCore = uPresence * exp(-pDist * pDist * 11.0);
        float presenceRim = uPresence * exp(-pow(pDist - 0.26, 2.0) * 34.0);
        col *= (1.0 - presenceCore * 0.42);
        col += vec3(0.20, 0.26, 0.46) * presenceRim * 0.18;

        // Horizon sunrise warmth kiss
        float horizonX = exp(-pow((uv.x - 0.62), 2.0) * 2.2);
        float horizonY = exp(-pow((y - 0.16), 2.0) * 24.0);
        vec3 riseGold = vec3(1.0, 0.78, 0.56);
        col += riseGold * horizonX * horizonY * uHorizonGlow * 0.52;

        // Soft volumetric winter sunlight shafts in late dawn
        if (uDawn > 0.62) {
          float sStrength = smoothstep(0.62, 1.0, uDawn);
          float rayPos = (uv.x - 0.68) * 1.4 + (uv.y - 0.15) * 0.45;
          float rays = smoothstep(0.42, 0.92, sin(rayPos * 12.0 + 0.6) * 0.5 + 0.5);
          rays *= exp(-length(vec2((uv.x - 0.68) * aspect, uv.y - 0.18)) * 1.55);
          col += vec3(1.0, 0.89, 0.74) * rays * sStrength * 0.14;
        }

        // Atmospheric scattering halo around Midnight's tiny golden light
        vec2 gVec = uv - uGlowPos;
        gVec.x *= aspect;
        float gDist = length(gVec);
        float gHalo = exp(-gDist * gDist * 14.0) * 0.16 + exp(-gDist * 4.2) * 0.12;
        col += vec3(0.98, 0.76, 0.40) * gHalo * uGlowStrength * mix(1.0, 0.35, uDawn);

        // Restrained cinema lens vignette (opens softly at dawn)
        vec2 vc = uv - 0.5;
        float vig = 1.0 - smoothstep(0.32, 0.98, length(vc * vec2(1.05, 1.18))) * mix(0.56, 0.20, uDawn);
        col *= vig;

        // Subtle fine silver-halide film grain
        float grain = (hash(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * 0.022;
        col += grain;

        // Soft cinematic tone roll-off
        col = clamp(col, 0.0, 1.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const vs = this._compile(gl, gl.VERTEX_SHADER, vertSrc);
    const fs = this._compile(gl, gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      this.fallbackCtx = this.canvas.getContext('2d');
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      this.fallbackCtx = this.canvas.getContext('2d');
      return;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1,  1, 1, -1,  1, 1,
    ]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    this.gl = gl;
    this.program = prog;
    const names = ['uRes', 'uTime', 'uDawn', 'uFreeze', 'uGlowPos', 'uGlowStrength', 'uPresencePos', 'uPresence', 'uHorizonGlow', 'uParallax'];
    names.forEach((n) => {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    });
  }

  _compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  resize(width, height, dpr) {
    // Sky shader renders beautifully at capped DPR for silk-smooth 60fps
    const scale = Math.min(dpr, 1.5);
    this.width = Math.max(1, Math.floor(width * scale));
    this.height = Math.max(1, Math.floor(height * scale));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    if (this.gl) {
      this.gl.viewport(0, 0, this.width, this.height);
    }
  }

  render(state) {
    if (this.gl && this.program) {
      const gl = this.gl;
      gl.useProgram(this.program);
      gl.uniform2f(this.uniforms.uRes, this.width, this.height);
      gl.uniform1f(this.uniforms.uTime, state.time);
      gl.uniform1f(this.uniforms.uDawn, state.dawn);
      gl.uniform1f(this.uniforms.uFreeze, state.freeze);
      gl.uniform2f(this.uniforms.uGlowPos, state.glowX, 1.0 - state.glowY);
      gl.uniform1f(this.uniforms.uGlowStrength, state.glowStrength);
      gl.uniform2f(this.uniforms.uPresencePos, state.presenceX, 1.0 - state.presenceY);
      gl.uniform1f(this.uniforms.uPresence, state.presence);
      gl.uniform1f(this.uniforms.uHorizonGlow, state.horizonGlow);
      gl.uniform2f(this.uniforms.uParallax, state.parallaxX, state.parallaxY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return;
    }

    // Graceful Canvas 2D fallback if WebGL is unavailable
    const ctx = this.fallbackCtx;
    if (!ctx) return;
    const w = this.width;
    const h = this.height;
    const d = state.dawn;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (d < 0.5) {
      grad.addColorStop(0, '#02050d');
      grad.addColorStop(0.55, '#091228');
      grad.addColorStop(1, '#142140');
    } else {
      grad.addColorStop(0, '#6a83a8');
      grad.addColorStop(0.55, '#aeb8c9');
      grad.addColorStop(1, '#f0d8c4');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}
