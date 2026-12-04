/* =====================================================================
   fx.js — SECONDARY visual effects only (particles, popups, shake,
   flashes). The game world itself is the DOM; this canvas just adds
   sparks on top.
   ===================================================================== */
(function () {
  'use strict';
  const { rand } = GH.util;

  let canvas, g, dpr = 1, W = 0, H = 0;
  const parts = [];
  const texts = [];
  const MAX = 600;
  let shakeAmt = 0, shakeX = 0, shakeY = 0;

  function resize() {
    if (!canvas) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const FX = {
    init() {
      canvas = document.getElementById('fx');
      g = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
    },
    get reduce() { return GH.Save && GH.Save.data.settings.reduceMotion; },

    /** Burst of particles in WORLD coordinates. */
    burst(x, y, o = {}) {
      const n = Math.round((o.n || 14) * (FX.reduce ? 0.4 : 1));
      for (let i = 0; i < n && parts.length < MAX; i++) {
        const a = o.angle != null ? o.angle + rand(-(o.spread || 0.6), o.spread || 0.6) : rand(0, Math.PI * 2);
        const sp = rand((o.speed || 260) * 0.3, o.speed || 260);
        parts.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 0, max: rand(0.35, o.life || 0.8), size: rand(2, o.size || 5),
          color: Array.isArray(o.color) ? o.color[i % o.color.length] : (o.color || '#3cf2ff'),
          grav: o.grav != null ? o.grav : 600, shape: o.shape || 'sq', drag: o.drag || 0.9,
        });
      }
    },
    /** Floating text popup in world coords. */
    text(x, y, str, color = '#fff') {
      texts.push({ x, y, str, color, life: 0, max: 1 });
    },
    shake(amount = 8) {
      if (FX.reduce) amount *= 0.25;
      shakeAmt = Math.max(shakeAmt, amount);
    },
    flash(kind = '') {
      const f = document.getElementById('flash');
      if (!f || FX.reduce) return;
      f.className = 'flash on ' + kind;
      requestAnimationFrame(() => requestAnimationFrame(() => { f.className = 'flash ' + kind; }));
    },
    get shakeX() { return shakeX; },
    get shakeY() { return shakeY; },
    clear() { parts.length = 0; texts.length = 0; if (g) g.clearRect(0, 0, W, H); },

    update(dt) {
      if (shakeAmt > 0.1) {
        shakeX = rand(-shakeAmt, shakeAmt); shakeY = rand(-shakeAmt, shakeAmt);
        shakeAmt *= Math.pow(0.0008, dt);
      } else { shakeX = shakeY = 0; shakeAmt = 0; }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        if (p.life >= p.max) { parts.splice(i, 1); continue; }
        p.vy += p.grav * dt;
        const d = Math.pow(p.drag, dt * 10);
        p.vx *= d; p.vy *= d;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.life += dt; t.y -= 40 * dt;
        if (t.life >= t.max) texts.splice(i, 1);
      }
    },

    /** cam = {x, y, s} : world -> screen = (wx - cam.x) * s */
    render(cam) {
      if (!g) return;
      g.clearRect(0, 0, W, H);
      if (!parts.length && !texts.length) return;
      const s = cam.s;
      g.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        const k = 1 - p.life / p.max;
        const sx = (p.x - cam.x) * s, sy = (p.y - cam.y) * s;
        if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
        g.globalAlpha = k;
        g.fillStyle = p.color;
        const sz = p.size * s * (0.5 + k * 0.5);
        if (p.shape === 'spark') {
          g.strokeStyle = p.color; g.lineWidth = Math.max(1, sz * 0.4);
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - p.vx * 0.03 * s, sy - p.vy * 0.03 * s); g.stroke();
        } else {
          g.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        }
      }
      g.globalCompositeOperation = 'source-over';
      g.textAlign = 'center';
      for (const t of texts) {
        g.globalAlpha = 1 - t.life / t.max;
        g.font = `700 ${Math.round(14 * s)}px Consolas, monospace`;
        g.fillStyle = t.color;
        g.fillText(t.str, (t.x - cam.x) * s, (t.y - cam.y) * s);
      }
      g.globalAlpha = 1;
    },
  };

  GH.FX = FX;
})();
