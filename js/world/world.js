/* =====================================================================
   world.js — Builds each level out of REAL semantic HTML elements and
   turns them into physics bodies.

     div      → platforms, walls, moving platforms, elevators, bridges
     button   → switches (real click events, also triggered by PING)
     ul / li  → ladders (each <li> is a rung)
     p        → breakable paragraph walls (HTML SMASH)
     a        → portals (real anchors with real hrefs, click = teleport)
     span     → collectibles (fish, data cores)
     form     → challenge terminals (the form itself becomes the puzzle)
     input    → elevator controls (range inputs)
     article  → doors / gates
     header   → zone signs, footer → hidden paths, aside → checkpoints

   Collision rectangles come from the elements' actual measured layout
   (offsetLeft/Top/Width/Height), read ONCE after build, then kept in a
   spatial grid. Moving things update their cached rect from JS state and
   are rendered with CSS transforms, so the game loop never forces layout.
   ===================================================================== */
(function () {
  'use strict';
  const { h, clamp } = GH.util;
  const CELL = 200;

  let stamp = 0;

  const World = {
    root: null, section: null, def: null,
    W: 0, H: 0,
    bodies: [], staticGrid: new Map(), dynamic: [],
    byId: {},
    ladders: [], hazards: [], fish: [], cores: [], portals: [], terminals: [],
    switches: [], shiftables: [], movers: [], lasers: [], elevators: [], checkpoints: [],
    secrets: [], breakables: [], logic: [], fakeBridges: [], enemySpawns: [],
    frozen: false,

    init() { World.root = document.getElementById('world'); },

    /* ------------------------------------------------------------ */
    build(def) {
      World.destroy();
      World.def = def;
      World.W = def.width; World.H = def.height;
      const sec = h('section', {
        class: `level theme-${def.theme}`, id: `level-${def.id}`,
        'aria-label': def.name, style: { width: def.width + 'px', height: def.height + 'px' },
      });
      World.section = sec;
      const pending = [];
      def.elements.forEach((e) => {
        const items = World.make(e);
        (Array.isArray(items) ? items : [items]).forEach((it) => {
          if (!it) return;
          sec.appendChild(it.el);
          pending.push(it);
        });
      });
      World.root.appendChild(sec);
      // ---- single layout read pass: measure real element geometry ----
      pending.forEach((it) => {
        const el = it.el;
        const w = el.offsetWidth || it.def.w || 0, hh = el.offsetHeight || it.def.h || 0;
        it.rect = { x: el.offsetLeft || it.def.x, y: el.offsetTop || it.def.y, w, h: hh };
        World.register(it);
      });
      // WEB INTEGRITY: corrupted zones, broken web pages, saved restoration state
      if (GH.Restoration) GH.Restoration.attach(def, pending);
      return sec;
    },

    destroy() {
      if (World.section) World.section.remove();
      World.section = null;
      World.bodies = []; World.staticGrid = new Map(); World.dynamic = [];
      World.byId = {};
      ['ladders', 'hazards', 'fish', 'cores', 'portals', 'terminals', 'switches', 'shiftables', 'movers',
        'lasers', 'elevators', 'checkpoints', 'secrets', 'breakables', 'logic', 'fakeBridges', 'enemySpawns'].forEach((k) => (World[k] = []));
      World.frozen = false;
    },

    /* ------------------------------------------------------------ */
    /** Create the DOM for one element definition. Returns {el, def, kind}. */
    make(e) {
      const pos = (extra = {}) => Object.assign({ left: e.x + 'px', top: e.y + 'px' }, e.w ? { width: e.w + 'px' } : {}, e.h ? { height: e.h + 'px' } : {}, extra);
      switch (e.t) {
        case 'ground':
        case 'plat':
        case 'wall': {
          const cls = ['plat', e.t === 'ground' ? 'ground' : '', e.t === 'wall' ? 'wall' : '', e.cls || ''].join(' ').trim();
          return { el: h('div', { class: cls, style: pos(), text: e.text || null }), def: e, kind: 'solid' };
        }
        case 'clone': {
          // Re-use the actual elements of the "perfect AI website"
          const src = document.querySelector(e.src);
          let el;
          if (src) {
            el = src.cloneNode(true);
            el.removeAttribute('id');
            el.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
            el.removeAttribute('href');
          } else {
            el = h(e.as === 'switch' ? 'button' : 'div', { text: e.text || 'CORE' });
          }
          if (e.as === 'switch') {
            const btn = el.tagName === 'BUTTON' ? el : h('button', { text: el.textContent });
            btn.className = 'switch cta-clone';
            btn.type = 'button';
            Object.assign(btn.style, pos({ height: '40px' }));
            return { el: btn, def: Object.assign({ label: btn.textContent }, e), kind: 'switch' };
          }
          el.className = 'plat cloned ' + (e.cls || '');
          Object.assign(el.style, pos());
          return { el, def: e, kind: 'solid' };
        }
        case 'move':
          return { el: h('div', { class: 'plat moving' + (e.dy ? ' vertical' : '') + ' ' + (e.cls || ''), style: pos(), text: e.text || null }), def: e, kind: 'mover' };
        case 'elevator': {
          const input = h('input', { type: 'range', min: 0, max: 100, value: 0, step: 1, 'aria-label': 'Elevator height', disabled: true });
          const el = h('div', { class: 'plat elevator', style: pos() }, [h('span', { class: 'elev-label', text: e.label || '▲ W / S ▼  ELEVATOR' }), input]);
          return { el, def: e, kind: 'elevator', input };
        }
        case 'shift':
          return { el: h('div', { class: 'plat shiftable ' + (e.cls || ''), style: pos(), text: e.text || 'DOM SHIFT', 'data-shift': '1' }), def: e, kind: 'shift' };
        case 'ladder': {
          const n = Math.max(3, Math.floor(e.h / 26));
          const ul = h('ul', { class: 'ladder' + (e.shift ? ' shiftable' : ''), style: pos({ width: '46px' }), 'aria-label': 'Ladder' });
          for (let i = 0; i < n; i++) ul.appendChild(h('li', { text: 'rung ' + (i + 1) }));
          return { el: ul, def: Object.assign({ w: 46 }, e), kind: 'ladder' };
        }
        case 'breakable':
          return { el: h('p', { class: 'breakable', style: pos(), text: e.text || 'THINKING IS DEPRECATED. THINKING IS DEPRECATED.' }), def: e, kind: 'breakable' };
        case 'door': {
          const el = h('article', { class: 'door', style: pos(), 'aria-label': 'Locked door' }, [
            h('span', { class: 'lock', text: '❄', 'aria-hidden': 'true' }), h('h4', { text: e.label || 'LOCKED' }),
          ]);
          return { el, def: e, kind: 'door' };
        }
        case 'switch': {
          const el = h('button', { class: 'switch' + (e.trap ? ' trap' : ''), type: 'button', style: pos({ top: (e.y - 40) + 'px' }), text: e.label || 'ON', 'aria-pressed': 'false' });
          return { el, def: Object.assign({}, e, { y: e.y - 40 }), kind: 'switch' };
        }
        case 'portal': {
          const exit = e.kind === 'exit';
          const href = e.url ? e.url : '#' + (e.toId || 'next');
          const el = h('a', { class: 'portal' + (exit ? ' exit' : '') + (e.locked ? ' locked' : ''), href, style: pos({ top: (e.y - (exit ? 120 : 100)) + 'px' }), 'aria-label': e.label || 'Portal' },
            [h('span', { class: 'url', html: (e.url && e.url.startsWith('https') ? '<span class="lock-ico">🔒</span>' : '') + GH.util.escape(e.display || e.url || e.label || 'PORTAL') })]);
          return { el, def: Object.assign({}, e, { y: e.y - (exit ? 120 : 100) }), kind: 'portal' };
        }
        case 'fish': {
          const out = [];
          const n = e.n || 1;
          for (let i = 0; i < n; i++) {
            const x = e.x + i * (e.gap || 40), y = e.y - (e.arc ? Math.sin((i / Math.max(1, n - 1)) * Math.PI) * e.arc : 0);
            const el = h('span', { class: 'fish', style: { left: x + 'px', top: y + 'px' }, html: GH.Sprites.FISH, title: 'Data fish' });
            out.push({ el, def: { x, y, w: 26, h: 18 }, kind: 'fish' });
          }
          return out;
        }
        case 'core':
          return { el: h('span', { class: 'datacore', style: pos({ width: '30px', height: '30px' }), title: 'Data core (secret)' }), def: Object.assign({ w: 30, h: 30 }, e), kind: 'core' };
        case 'terminal': {
          const el = h('form', { class: 'terminal', style: pos({ top: (e.y - 112) + 'px' }), 'aria-label': 'Challenge terminal', novalidate: true }, [
            h('div', { class: 'term-screen' }, [h('span', { class: 'term-cat', text: e.catLabel || e.cat.toUpperCase() }), h('span', { class: 'term-status', text: 'LOCKED' })]),
            h('div', { class: 'term-base' }),
          ]);
          return { el, def: Object.assign({}, e, { y: e.y - 112 }), kind: 'terminal' };
        }
        case 'hazard':
          return { el: h('div', { class: 'hazard ' + (e.cls || ''), style: pos(), text: e.text || 'ERR ERR ERR' }), def: e, kind: 'hazard' };
        case 'firewall':
          return { el: h('div', { class: 'firewall', style: pos({ width: '60px' }) }, [h('span', { text: 'FIREWALL' })]), def: Object.assign({ w: 60 }, e), kind: 'firewall' };
        case 'laser': {
          const el = h('div', { class: 'laser off', style: pos({ width: '10px' }) });
          const em = h('div', { class: 'laser-emitter', style: { left: (e.x - 10) + 'px', top: (e.y - 14) + 'px' } });
          return [{ el: em, def: e, kind: 'deco' }, { el, def: Object.assign({ w: 10 }, e), kind: 'laser' }];
        }
        case 'sign': {
          const el = h('header', { class: 'zone-sign ' + (e.cls || ''), style: pos() }, [h('h2', { text: e.title || '' }), h('p', { html: e.html || '' })]);
          return { el, def: e, kind: 'deco' };
        }
        case 'secret':
          return { el: h('footer', { class: 'secret', style: pos({ height: (e.h || 20) + 'px' }), text: 'hidden path' }), def: Object.assign({ h: 20 }, e), kind: 'secret' };
        case 'checkpoint':
          return { el: h('aside', { class: 'checkpoint', style: pos({ top: (e.y - 90) + 'px' }), 'aria-label': 'Checkpoint' }, [h('span', { text: 'CHECKPOINT' })]), def: Object.assign({}, e, { y: e.y - 90, w: 26, h: 90 }), kind: 'checkpoint' };
        case 'bridge':
          return { el: h('div', { class: 'bridge', style: pos({ height: '18px' }), text: e.text || 'bridge.connect() — OFFLINE' }), def: Object.assign({ h: 18 }, e), kind: 'bridge' };
        case 'broken':
          return { el: h('div', { class: 'plat broken', style: pos(), text: e.text || 'undefined' }), def: e, kind: 'broken' };
        case 'logic':
          World.logic.push(Object.assign({ satisfied: false }, e));
          return null;
        case 'enemy':
          World.enemySpawns.push(e);
          return null;
        case 'deco': {
          const el = h(e.tag || 'div', { class: e.cls || '', style: pos(), html: e.html || '' });
          return { el, def: e, kind: 'deco' };
        }
        case 'webfrag':   // a broken web page that WEB RESTORATION rebuilds (decor, no hitbox)
          return { el: GH.Restoration.fragment(e, World.def.id), def: e, kind: 'deco' };
        default:
          console.warn('[world] unknown element type', e.t);
          return null;
      }
    },

    /* ------------------------------------------------------------ */
    addBody(it, opts) {
      const r = it.rect;
      const b = Object.assign({ el: it.el, x: r.x, y: r.y, w: r.w, h: r.h, bx: r.x, by: r.y, dx: 0, dy: 0, active: true, oneway: false, dashable: false, dynamic: false, ref: it }, opts);
      World.bodies.push(b);
      if (b.dynamic) World.dynamic.push(b);
      else World.gridInsert(b);
      it.body = b;
      return b;
    },
    gridInsert(b) {
      const x0 = Math.floor(b.x / CELL), x1 = Math.floor((b.x + b.w) / CELL);
      const y0 = Math.floor(b.y / CELL), y1 = Math.floor((b.y + b.h) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        const k = cx + ',' + cy;
        let arr = World.staticGrid.get(k);
        if (!arr) World.staticGrid.set(k, (arr = []));
        arr.push(b);
      }
    },

    register(it) {
      const d = it.def;
      if (d.id) World.byId[d.id] = it;
      switch (it.kind) {
        case 'solid': World.addBody(it, { oneway: !!d.oneway }); break;
        case 'mover':
          World.addBody(it, { dynamic: true });
          World.movers.push({ it, dx: d.dx || 0, dy: d.dy || 0, period: d.period || 4, t: (d.phase || 0) * (d.period || 4), active: d.active !== false });
          break;
        case 'elevator':
          World.addBody(it, { dynamic: true });
          World.elevators.push({ it, value: 0, rise: d.rise || 300, input: it.input });
          it.input.addEventListener('input', () => { World.elevators.find((e) => e.it === it).value = +it.input.value; });
          break;
        case 'shift': {
          World.addBody(it, { dynamic: true });
          World.shiftables.push({ it, from: { x: it.rect.x, y: it.rect.y }, to: d.to, state: 0, anim: 1, sx: it.rect.x, sy: it.rect.y, tx: it.rect.x, ty: it.rect.y });
          it.el.addEventListener('click', () => GH.bus.emit('world:shiftClick', it));
          break;
        }
        case 'ladder': {
          const lad = { it, x: it.rect.x, y: it.rect.y, w: it.rect.w, h: it.rect.h };
          World.ladders.push(lad);
          if (d.shift) {
            World.shiftables.push({ it, ladder: lad, from: { x: it.rect.x, y: it.rect.y }, to: d.shift, state: 0, anim: 1, sx: it.rect.x, sy: it.rect.y, tx: it.rect.x, ty: it.rect.y });
            it.el.addEventListener('click', () => GH.bus.emit('world:shiftClick', it));
          }
          break;
        }
        case 'breakable': World.addBody(it, {}); World.breakables.push(it); break;
        case 'door': World.addBody(it, {}); break;
        case 'firewall': World.addBody(it, { dashable: true }); break;
        case 'switch':
          World.switches.push(it);
          it.on = false;
          it.el.addEventListener('click', (ev) => GH.bus.emit('world:switch', { it, ev }));
          break;
        case 'portal':
          World.portals.push(it);
          it.el.addEventListener('click', (ev) => { ev.preventDefault(); GH.bus.emit('world:portal', { it, ev }); });
          break;
        case 'fish': World.fish.push(it); break;
        case 'core': World.cores.push(it); break;
        case 'terminal':
          World.terminals.push(it);
          it.solved = false;
          it.el.addEventListener('submit', (ev) => ev.preventDefault());
          it.el.addEventListener('click', (ev) => { if (!it.el.classList.contains('terminal-open')) GH.bus.emit('world:terminalClick', { it, ev }); });
          break;
        case 'hazard': World.hazards.push({ it, rect: it.rect, active: true }); break;
        case 'laser': {
          const lz = { it, rect: it.rect, active: false, on: d.on || 1.4, off: d.off || 1.4, t: d.offset || 0, laser: true };
          World.lasers.push(lz); World.hazards.push(lz);
          break;
        }
        case 'secret': World.addBody(it, { oneway: true, secret: true }); World.secrets.push(it); break;
        case 'checkpoint': World.checkpoints.push(it); break;
        case 'bridge': World.addBody(it, { active: false }); break;
        case 'broken': World.addBody(it, { active: false }); break;
        default: break;
      }
    },

    /* ------------------------------------------------------------ */
    /** All active solid bodies that may overlap rect (grid + dynamic). */
    query(rect) {
      stamp++;
      const out = [];
      const x0 = Math.floor(rect.x / CELL), x1 = Math.floor((rect.x + rect.w) / CELL);
      const y0 = Math.floor(rect.y / CELL), y1 = Math.floor((rect.y + rect.h) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        const arr = World.staticGrid.get(cx + ',' + cy);
        if (!arr) continue;
        for (const b of arr) if (b.active && b._s !== stamp) { b._s = stamp; out.push(b); }
      }
      for (const b of World.dynamic) if (b.active) out.push(b);
      return out;
    },

    ladderAt(rect) {
      for (const l of World.ladders) {
        // centre of player must be within the ladder's horizontal span
        const cx = rect.x + rect.w / 2;
        if (cx > l.x - 8 && cx < l.x + l.w + 8 && rect.y + rect.h > l.y && rect.y < l.y + l.h) return l;
      }
      return null;
    },

    /* ------------------------------------------------------------ */
    /** Activate targets by id: doors open, bridges connect, broken platforms restore, portals unlock, movers start. */
    trigger(ids, source) {
      (Array.isArray(ids) ? ids : [ids]).forEach((id) => {
        const it = World.byId[id];
        if (!it) return console.warn('[world] trigger: unknown id', id);
        switch (it.kind) {
          case 'door':
            if (it.el.classList.contains('open')) return;
            it.el.classList.add('open');
            it.el.setAttribute('aria-label', 'Open door');
            it.body.active = false;
            GH.Audio.sfx('door');
            GH.FX.burst(it.rect.x + it.rect.w / 2, it.rect.y + it.rect.h / 2, { n: 30, color: ['#bfefff', '#3ee6ff', '#fff'], speed: 300 });
            break;
          case 'bridge':
            it.el.classList.add('active');
            it.el.textContent = 'bridge.connect() — ONLINE';
            it.body.active = true;
            GH.Audio.sfx('success');
            GH.FX.burst(it.rect.x + it.rect.w / 2, it.rect.y, { n: 30, color: ['#34f5a2', '#fff'], speed: 260 });
            if (it.def.fake) World.fakeBridges.push({ it, t: it.def.fake });
            break;
          case 'broken':
            it.el.classList.add('restored');
            it.el.textContent = it.def.fixedText || 'platform = new Platform()';
            it.body.active = true;
            GH.Audio.sfx('success');
            GH.FX.burst(it.rect.x + it.rect.w / 2, it.rect.y, { n: 20, color: ['#34f5a2', '#b4ff4b'], speed: 220 });
            break;
          case 'portal':
            it.el.classList.remove('locked');
            it.def.locked = false;
            GH.Audio.sfx('portal');
            break;
          case 'mover': {
            const m = World.movers.find((mm) => mm.it === it);
            if (m) m.active = true;
            break;
          }
          default: break;
        }
      });
    },

    /** Evaluate logic gates (AND/OR/XOR) after a switch changes. */
    evalLogic() {
      World.logic.forEach((g) => {
        if (g.satisfied) return;
        const vals = g.inputs.map((id) => !!(World.byId[id] && World.byId[id].on));
        let ok = false;
        if (g.op === 'AND') ok = vals.every(Boolean);
        else if (g.op === 'OR') ok = vals.some(Boolean);
        else if (g.op === 'XOR') ok = vals.filter(Boolean).length === 1;
        if (ok) {
          g.satisfied = true;
          World.trigger(g.targets);
          GH.bus.emit('world:logicSolved', g);
        }
      });
    },

    smash(it) {
      if (!it.body.active) return;
      it.body.active = false;
      const el = it.el;
      // Split the paragraph's REAL text into flying letter <span>s
      const text = el.textContent.replace(/\s+/g, ' ').slice(0, 40);
      const r = it.rect;
      for (let i = 0; i < text.length; i++) {
        if (text[i] === ' ') continue;
        const s = h('span', { class: 'debris', text: text[i], style: { left: (r.x + Math.random() * r.w) + 'px', top: (r.y + Math.random() * r.h) + 'px' } });
        World.section.appendChild(s);
        requestAnimationFrame(() => {
          s.style.transform = `translate(${(Math.random() - 0.3) * 260}px, ${Math.random() * 200 - 120}px) rotate(${Math.random() * 720 - 360}deg)`;
          s.style.opacity = '0';
        });
        setTimeout(() => s.remove(), 1000);
      }
      el.classList.add('smashed');
      GH.Audio.sfx('smash');
      GH.FX.shake(10);
      GH.FX.burst(r.x + r.w / 2, r.y + r.h / 2, { n: 40, color: ['#bfefff', '#3ee6ff', '#fff', '#ff3d6e'], speed: 380 });
    },

    /** Toggle a DOM SHIFT element between its two positions. */
    shift(sh) {
      if (sh.anim < 1) return false;
      sh.state = 1 - sh.state;
      const target = sh.state ? sh.to : sh.from;
      sh.sx = sh.it.body ? sh.it.body.x : sh.ladder.x;
      sh.sy = sh.it.body ? sh.it.body.y : sh.ladder.y;
      sh.tx = target.x; sh.ty = target.y;
      sh.anim = 0;
      sh.it.el.classList.add('shifting');
      return true;
    },

    /* ------------------------------------------------------------ */
    update(dt) {
      const frozen = World.frozen;
      // moving platforms (stopped by TIME FREEZE)
      for (const m of World.movers) {
        const b = m.it.body;
        const ox = b.x, oy = b.y;
        if (!frozen && m.active) m.t += dt;
        const k = (1 - Math.cos((m.t / m.period) * Math.PI * 2)) / 2;
        b.x = b.bx + m.dx * k; b.y = b.by + m.dy * k;
        b.dx = b.x - ox; b.dy = b.y - oy;
        m.it.el.style.transform = `translate3d(${(b.x - b.bx).toFixed(2)}px, ${(b.y - b.by).toFixed(2)}px, 0)`;
      }
      // elevators controlled by real <input type="range">
      for (const e of World.elevators) {
        const b = e.it.body;
        const ox = b.x, oy = b.y;
        const ty = b.by - (e.value / 100) * e.rise;
        b.y += clamp(ty - b.y, -260 * dt, 260 * dt);
        b.dx = 0; b.dy = b.y - oy;
        e.it.el.style.transform = `translate3d(0, ${(b.y - b.by).toFixed(2)}px, 0)`;
      }
      // DOM SHIFT animations
      for (const sh of World.shiftables) {
        if (sh.anim >= 1) { if (sh.it.body) { sh.it.body.dx = 0; sh.it.body.dy = 0; } continue; }
        sh.anim = Math.min(1, sh.anim + dt / 0.45);
        const k = sh.anim < 0.5 ? 4 * sh.anim ** 3 : 1 - Math.pow(-2 * sh.anim + 2, 3) / 2;
        const nx = sh.sx + (sh.tx - sh.sx) * k, ny = sh.sy + (sh.ty - sh.sy) * k;
        const ref = sh.it.body || sh.ladder;
        const ox = ref.x, oy = ref.y;
        ref.x = nx; ref.y = ny;
        if (sh.it.body) { sh.it.body.dx = nx - ox; sh.it.body.dy = ny - oy; }
        sh.it.el.style.transform = `translate3d(${(nx - sh.from.x).toFixed(2)}px, ${(ny - sh.from.y).toFixed(2)}px, 0)`;
        if (sh.anim >= 1) sh.it.el.classList.remove('shifting');
      }
      // lasers (cycle stopped by TIME FREEZE)
      for (const lz of World.lasers) {
        if (!frozen) lz.t += dt;
        const cyc = lz.on + lz.off, p = lz.t % cyc;
        const on = p < lz.on;
        const warn = !on && p > cyc - 0.35;
        if (on !== lz.active || warn !== lz.warn) {
          lz.active = on; lz.warn = warn;
          lz.it.el.classList.toggle('off', !on && !warn);
          lz.it.el.classList.toggle('warn', warn);
        }
      }
      // fake bridges collapse (CORE's untrustworthy suggestion)
      for (let i = World.fakeBridges.length - 1; i >= 0; i--) {
        const f = World.fakeBridges[i];
        f.t -= dt;
        if (f.t < 0.6) f.it.el.style.opacity = (Math.random() > 0.5 ? 1 : 0.2);
        if (f.t <= 0) {
          f.it.body.active = false;
          f.it.el.classList.remove('active');
          f.it.el.style.opacity = '';
          f.it.el.textContent = 'bridge.connect() — HALLUCINATED';
          GH.Audio.sfx('glitch');
          World.fakeBridges.splice(i, 1);
        }
      }
    },
  };

  GH.World = World;
})();
