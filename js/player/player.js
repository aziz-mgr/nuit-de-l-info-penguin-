/* =====================================================================
   player.js — PING. Fixed-timestep platformer physics against the DOM
   world's cached rectangles, 15 visual states, five evolution forms
   (visual only, see evolution.js) and the five abilities:
   DOUBLE JUMP, HTML SMASH (J), DOM SHIFT (E), TIME FREEZE (Q),
   GLITCH DASH (SHIFT).
   ===================================================================== */
(function () {
  'use strict';
  const { clamp, aabb, h } = GH.util;
  const I = GH.Input;

  const C = {
    GRAV: 2600, MAX_FALL: 1150,
    WALK: 250, RUN: 350, RUN_AFTER: 0.55,
    ACC_GROUND: 2600, ACC_AIR: 1700, DEC_GROUND: 3200, DEC_AIR: 900,
    JUMP: 900, DJUMP: 800, COYOTE: 0.1, BUFFER: 0.12,
    CLIMB: 210,
    DASH_SPEED: 980, DASH_TIME: 0.17, DASH_CD: 0.7,
    ATTACK_TIME: 0.2, ATTACK_CD: 0.32,
    SHIFT_CD: 0.8, SHIFT_RANGE: 280,
    FREEZE_TIME: 4.5, FREEZE_CD: 12,
    INV_TIME: 1.2, MAX_HP: 5,
  };

  const P = {
    C,
    el: null, spriteEl: null,
    x: 0, y: 0, w: 34, h: 52, vx: 0, vy: 0, face: 1,
    onGround: false, ground: null, coyote: 0, jumpBuf: 0, airJumps: 0,
    hp: C.MAX_HP, inv: 0, hurtT: 0, attackT: 0, attackCd: 0,
    dashT: 0, dashCd: 0, airDash: true, dashExtra: 0, ghostT: 0,
    shiftT: 0, shiftCd: 0, freezeT: 0, freezeCd: 0,
    dblT: 0, runT: 0, climbing: false, ladder: null,
    landT: 0, castT: 0, form: 0,   // visual-only timers (landing squash, TIME FREEZE cast pose) + evolution form
    dead: false, controllable: true, pose: null, // pose: 'victory' | 'defeat' (forced)
    abilities: { double: true, smash: true, shift: true, freeze: false, dash: false },
    stateClass: '',

    create(container) {
      if (P.el) P.el.remove();
      P.el = h('div', { class: 'actor st-idle', id: 'ping', 'aria-label': 'PING', style: { width: P.w + 'px', height: P.h + 'px' } });
      P.spriteEl = h('div', { class: 'sprite' }, [h('div', { class: 'flip' })]);
      P.el.appendChild(P.spriteEl);
      container.appendChild(P.el);
      P.stateClass = '';
      P.setForm(GH.Evolution.current());
    },

    /** Dress PING in an evolution form. Visual only: the 34×52 physics box never changes. */
    setForm(i) {
      P.form = i;
      if (!P.spriteEl) return;
      P.spriteEl.firstChild.innerHTML = GH.Sprites.penguin(i);
      P.el.style.setProperty('--fx-c', GH.Evolution.FORMS[i].color);
    },

    reset(x, y, full = true) {
      P.x = x; P.y = y - P.h; P.vx = 0; P.vy = 0;
      P.onGround = false; P.ground = null; P.airJumps = 0; P.climbing = false;
      P.dashT = 0; P.attackT = 0; P.hurtT = 0; P.shiftT = 0; P.dblT = 0; P.landT = 0; P.castT = 0;
      P.dead = false; P.pose = null; P.controllable = true;
      if (full) { P.hp = C.MAX_HP; P.dashCd = 0; P.shiftCd = 0; P.freezeCd = 0; P.endFreeze(true); }
      P.inv = 1.0;
    },

    rect() { return { x: P.x, y: P.y, w: P.w, h: P.h }; },
    get cx() { return P.x + P.w / 2; },
    get cy() { return P.y + P.h / 2; },
    get invulnerable() { return P.inv > 0 || P.dashT > 0 || P.dead; },

    /* ---------------- fixed-step update ---------------- */
    update(dt) {
      if (P.dead) { P.vy += C.GRAV * dt; return; }
      const ctl = P.controllable;
      const left = ctl && I.down('left'), right = ctl && I.down('right');
      const up = ctl && I.down('up'), down = ctl && I.down('down');
      const dir = (right ? 1 : 0) - (left ? 1 : 0);

      // timers
      P.inv = Math.max(0, P.inv - dt);
      P.hurtT = Math.max(0, P.hurtT - dt);
      P.attackT = Math.max(0, P.attackT - dt);
      P.attackCd = Math.max(0, P.attackCd - dt);
      P.dashCd = Math.max(0, P.dashCd - dt);
      P.shiftCd = Math.max(0, P.shiftCd - dt);
      P.shiftT = Math.max(0, P.shiftT - dt);
      P.dblT = Math.max(0, P.dblT - dt);
      P.landT = Math.max(0, P.landT - dt);
      P.castT = Math.max(0, P.castT - dt);
      P.coyote = Math.max(0, P.coyote - dt);
      P.jumpBuf = Math.max(0, P.jumpBuf - dt);
      if (P.freezeT > 0) { P.freezeT -= dt; if (P.freezeT <= 0) P.endFreeze(); }
      else P.freezeCd = Math.max(0, P.freezeCd - dt);

      // carried by moving platform / elevator / shifting element
      if (P.onGround && P.ground && P.ground.active && (P.ground.dx || P.ground.dy)) {
        P.x += P.ground.dx; P.y += P.ground.dy;
      }

      // ---- ladders (ul/li) ----
      const lad = GH.World.ladderAt(P.rect());
      if (!P.climbing && lad && (up || (down && !P.onGround)) && P.dashT <= 0) {
        P.climbing = true; P.ladder = lad; P.airJumps = 0; P.vx = 0;
        P.x = lad.x + lad.w / 2 - P.w / 2; // snap to the ladder so ledges beside it don't block the climb
      }
      if (P.climbing) {
        if (!lad) {
          // climbed past the top: small hop so PING can step onto the ledge
          P.climbing = false;
          if (up) P.vy = -420;
        } else {
          P.ladder = lad;
          P.vy = ((down ? 1 : 0) - (up ? 1 : 0)) * C.CLIMB;
          P.vx = dir * 140;
          if (dir) P.face = dir;
          // reached the top while pressing up
          if (up && P.y + P.h <= lad.y + 6) { P.climbing = false; P.vy = -420; }
        }
      }

      // ---- horizontal ----
      if (P.dashT > 0) {
        P.dashT -= dt;
        P.vx = P.face * C.DASH_SPEED; P.vy = 0;
        P.ghostT -= dt;
        if (P.ghostT <= 0) { P.ghostT = 0.028; P.spawnGhost(); }
        if (P.dashT <= 0) {
          // never end a dash inside a firewall
          if (P.overlapsDashable() && P.dashExtra < 0.4) { P.dashT = dt; P.dashExtra += dt; }
          else { P.vx = P.face * C.RUN * 0.8; P.dashExtra = 0; }
        }
      } else if (!P.climbing) {
        if (dir !== 0) {
          P.face = dir;
          P.runT += dt;
          const max = P.runT > C.RUN_AFTER ? C.RUN : C.WALK;
          const acc = P.onGround ? C.ACC_GROUND : C.ACC_AIR;
          if (P.hurtT <= 0.15) P.vx = approach(P.vx, dir * max, acc * dt * (Math.sign(P.vx) !== dir ? 1.6 : 1));
        } else {
          P.runT = 0;
          const dec = P.onGround ? C.DEC_GROUND : C.DEC_AIR;
          P.vx = approach(P.vx, 0, dec * dt);
        }
        P.vy = Math.min(C.MAX_FALL, P.vy + C.GRAV * dt);
      }

      // ---- jump: buffer + coyote time + double jump ----
      if (ctl && I.pressed('jump')) { P.jumpBuf = C.BUFFER; I.consume('jump'); }
      if (P.jumpBuf > 0 && P.dashT <= 0) {
        if (P.onGround || P.coyote > 0 || P.climbing) {
          P.vy = -C.JUMP; P.jumpBuf = 0; P.coyote = 0; P.onGround = false; P.climbing = false;
          GH.Audio.sfx('jump');
          GH.FX.burst(P.cx, P.y + P.h, { n: 8, color: ['#eefaff', '#bfefff'], speed: 120, grav: 200, angle: -Math.PI / 2, spread: 1.4 });
        } else if (P.abilities.double && P.airJumps < 1) {
          P.vy = -C.DJUMP; P.jumpBuf = 0; P.airJumps++; P.dblT = 0.38;
          GH.Audio.sfx('djump');
          GH.FX.burst(P.cx, P.y + P.h, { n: 16, color: ['#3cf2ff', '#9b5cff'], speed: 220, grav: 0 });
        }
      }
      // variable jump height
      if (I.released('jump') && P.vy < -320 && !P.climbing) P.vy = -320;

      // ---- abilities ----
      if (ctl) {
        if (I.pressed('attack') && P.attackCd <= 0 && P.abilities.smash) { I.consume('attack'); P.attack(); }
        if (I.pressed('dash') && P.abilities.dash && P.dashCd <= 0 && (P.onGround || P.airDash || P.climbing)) { I.consume('dash'); P.dash(); }
        if (I.pressed('freeze') && P.abilities.freeze) { I.consume('freeze'); P.freeze(); }
        if (I.pressed('shift') && P.abilities.shift) { I.consume('shift'); if (P.shiftCd <= 0) GH.Game.tryShift(); else GH.Audio.sfx('select'); }
      }

      // ---- integrate with collision ----
      const wasGround = P.onGround;
      P.moveX(P.vx * dt);
      P.moveY(P.vy * dt);
      P.depenetrate();
      if (P.onGround) { P.coyote = C.COYOTE; P.airJumps = 0; P.airDash = true; if (!wasGround && P.vyLand > 300) P.landT = 0.14; if (!wasGround && P.vyLand > 500) { GH.Audio.sfx('land'); GH.FX.burst(P.cx, P.y + P.h, { n: 6, color: ['#eefaff', '#bfefff'], speed: 100, grav: 300 }); } }

      // keep inside level horizontally
      if (P.x < 0) { P.x = 0; P.vx = 0; }
      if (P.x + P.w > GH.World.W) { P.x = GH.World.W - P.w; P.vx = 0; }
    },

    moveX(dx) {
      if (!dx) return;
      P.x += dx;
      const r = P.rect();
      const list = GH.World.query(r);
      for (const b of list) {
        if (b.oneway) continue;
        if (b.dashable && P.dashT > 0) continue;
        if (!aabb(r, b)) continue;
        if (dx > 0) P.x = b.x - P.w - 0.01; else P.x = b.x + b.w + 0.01;
        r.x = P.x;
        P.vx = 0;
      }
    },

    moveY(dy) {
      const prevBottom = P.y + P.h;
      P.y += dy;
      P.onGround = false;
      const r = P.rect();
      const list = GH.World.query(r);
      for (const b of list) {
        if (b.dashable && P.dashT > 0) continue;
        if (!aabb(r, b)) continue;
        if (b.oneway) {
          if (dy < 0 || prevBottom > b.y - (b.dy || 0) + 4 || P.climbing) continue;
        }
        if (dy > 0) {
          P.vyLand = P.vy;
          P.y = b.y - P.h; P.vy = 0; P.onGround = true; P.ground = b;
          if (b.secret) GH.Game.onSecret(b);
        } else if (dy < 0) {
          P.y = b.y + b.h + 0.01; P.vy = 0;
        }
        r.y = P.y;
      }
      if (!P.onGround) {
        // standing still on a platform: probe 1px below so ground isn't lost between steps
        if (dy === 0) {
          const probe = { x: P.x, y: P.y + P.h, w: P.w, h: 1 };
          for (const b of list) if (aabb(probe, b) && !(b.dashable && P.dashT > 0)) { P.onGround = true; P.ground = b; break; }
        }
      }
      if (!P.onGround) P.ground = null;
    },

    /** Push PING out of any solid (e.g. after a DOM SHIFT or a moving platform pushes him). */
    depenetrate() {
      const r = P.rect();
      for (const b of GH.World.query(r)) {
        if (b.oneway || (b.dashable && P.dashT > 0) || !aabb(r, b)) continue;
        if (b.dashable) continue; // handled by dash extension
        const pushL = r.x + r.w - b.x, pushR = b.x + b.w - r.x, pushU = r.y + r.h - b.y, pushD = b.y + b.h - r.y;
        const m = Math.min(pushL, pushR, pushU, pushD);
        if (m === pushU) { P.y -= pushU; P.vy = Math.min(P.vy, 0); P.onGround = true; P.ground = b; }
        else if (m === pushD) { P.y += pushD; P.vy = Math.max(P.vy, 0); }
        else if (m === pushL) P.x -= pushL;
        else P.x += pushR;
        r.x = P.x; r.y = P.y;
      }
    },

    overlapsDashable() {
      const r = P.rect();
      return GH.World.query(r).some((b) => b.dashable && aabb(r, b));
    },

    /* ---------------- abilities ---------------- */
    attack() {
      P.attackT = C.ATTACK_TIME; P.attackCd = C.ATTACK_CD;
      GH.Audio.sfx('attack');
      const hb = { x: P.face > 0 ? P.x + P.w - 6 : P.x - 52, y: P.y - 4, w: 58, h: P.h + 8 };
      const fx = h('div', { class: 'slash-fx' + (P.face < 0 ? ' left' : ''), style: { left: (P.face > 0 ? P.x + P.w - 18 : P.x - 52) + 'px', top: (P.y - 2) + 'px' } });
      P.el.parentNode.appendChild(fx);
      setTimeout(() => fx.remove(), 220);
      GH.Game.onAttack(hb);
    },

    dash() {
      P.dashT = C.DASH_TIME; P.dashCd = C.DASH_CD; P.dashExtra = 0; P.ghostT = 0;
      if (!P.onGround) P.airDash = false;
      P.climbing = false;
      GH.Audio.sfx('dash');
      GH.FX.burst(P.cx, P.cy, { n: 18, color: ['#3cf2ff', '#9b5cff', '#fff'], speed: 200, grav: 0, angle: P.face > 0 ? Math.PI : 0, spread: 0.6 });
      GH.Game.stats && GH.Game.stats.dashes++;
    },

    freeze() {
      if (P.freezeT > 0 || P.freezeCd > 0) { GH.Audio.sfx('select'); return; }
      P.freezeT = C.FREEZE_TIME; P.freezeCd = C.FREEZE_CD; P.castT = 0.42;
      GH.World.frozen = true;
      GH.World.root.classList.add('time-frozen');
      document.getElementById('viewport').classList.add('frozen-fx');
      GH.Audio.sfx('freeze');
      GH.FX.flash('blue');
      GH.FX.burst(P.cx, P.cy, { n: 50, color: ['#3cf2ff', '#fff'], speed: 500, grav: 0, life: 1 });
    },
    endFreeze(silent) {
      P.freezeT = 0;
      if (GH.World.root) GH.World.root.classList.remove('time-frozen');
      GH.World.frozen = false;
      const vp = document.getElementById('viewport');
      if (vp) vp.classList.remove('frozen-fx');
      if (!silent) GH.Audio.sfx('unfreeze');
    },

    spawnGhost() {
      const g = h('div', { class: 'ghost' + (P.face < 0 ? ' left' : ''), style: { left: P.x + 'px', top: P.y + 'px', width: P.w + 'px', height: P.h + 'px' } });
      g.appendChild(P.spriteEl.cloneNode(true));
      P.el.parentNode.appendChild(g);
      setTimeout(() => g.remove(), 320);
    },

    damage(amount, fromX) {
      if (P.invulnerable) return false;
      P.hp = Math.max(0, P.hp - amount);
      P.inv = C.INV_TIME; P.hurtT = 0.35;
      const away = fromX != null ? Math.sign(P.cx - fromX) || -P.face : -P.face;
      P.vx = away * 380; P.vy = -480; P.climbing = false;
      GH.Audio.sfx('hurt');
      GH.FX.shake(9); GH.FX.flash('red');
      GH.FX.burst(P.cx, P.cy, { n: 20, color: ['#ff2d55', '#fff'], speed: 300 });
      GH.bus.emit('player:hp', { hp: P.hp, lost: true });
      if (P.hp <= 0) { P.dead = true; P.vy = -600; GH.Game.onPlayerDeath(); }
      return true;
    },

    /* ---------------- render (DOM writes only) ---------------- */
    render() {
      let st;
      if (P.pose) st = P.pose;
      else if (P.dead) st = 'defeat';
      else if (P.hurtT > 0) st = 'hurt';
      else if (P.dashT > 0) st = 'dash';
      else if (P.shiftT > 0) st = 'shift';
      else if (P.castT > 0) st = 'freeze';
      else if (P.attackT > 0) st = 'attack';
      else if (P.climbing) st = 'climb';
      else if (!P.onGround) st = P.dblT > 0 ? 'double' : P.vy < 0 ? 'jump' : 'fall';
      else if (P.landT > 0 && Math.abs(P.vx) <= 290) st = 'land';
      else if (Math.abs(P.vx) > 290) st = 'run';
      else if (Math.abs(P.vx) > 20) st = 'walk';
      else st = 'idle';
      const cls = 'actor st-' + st + (P.face < 0 ? ' face-left' : '') + (P.inv > 0 && !P.dead && !P.pose ? ' blink' : '');
      if (cls !== P.stateClass) { P.el.className = cls; P.stateClass = cls; }
      P.el.style.transform = `translate3d(${P.x.toFixed(1)}px, ${P.y.toFixed(1)}px, 0)`;
      P.state = st;
    },
  };

  function approach(v, target, step) {
    if (v < target) return Math.min(v + step, target);
    if (v > target) return Math.max(v - step, target);
    return v;
  }

  GH.Player = P;
})();
