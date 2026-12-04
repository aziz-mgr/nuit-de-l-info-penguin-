/* =====================================================================
   enemies.js — Zone-specific digital enemies + projectile pool.
     null   (Logic City)  : patrolling NULL-pointer drones
     bug    (Bug Lab)     : crawling bugs that hop
     virus  (Cyber War)   : sine-wave flying malware
     turret (AI Control)  : AI sentinels that fire aimed shots
     drone  (AI Control)  : hovering seekers
   All enemies freeze during TIME FREEZE.
   ===================================================================== */
(function () {
  'use strict';
  const { h, aabb, clamp } = GH.util;

  const TYPES = {
    null:   { w: 40, h: 40, hp: 1, speed: 70, score: 'NULL' },
    bug:    { w: 46, h: 30, hp: 1, speed: 95, score: 'BUG' },
    virus:  { w: 40, h: 40, hp: 2, speed: 80, score: 'VIRUS' },
    turret: { w: 44, h: 50, hp: 3, speed: 0, score: 'SENTINEL' },
    drone:  { w: 44, h: 32, hp: 2, speed: 110, score: 'DRONE' },
  };

  const E = {
    list: [], projs: [], container: null,

    spawnAll(container, spawns) {
      E.clear();
      E.container = container;
      spawns.forEach((s) => E.spawn(s));
    },

    spawn(s) {
      const T = TYPES[s.kind] || TYPES.null;
      const el = h('div', { class: 'enemy ' + s.kind, style: { width: T.w + 'px', height: T.h + 'px' }, 'aria-hidden': 'true' },
        [h('div', { class: 'e-inner', html: GH.Sprites.ENEMIES[s.kind] || GH.Sprites.ENEMIES.null })]);
      E.container.appendChild(el);
      const flying = s.kind === 'virus' || s.kind === 'drone';
      const en = {
        kind: s.kind, el, w: T.w, h: T.h, hp: T.hp, speed: s.speed || T.speed,
        x: s.x, y: flying ? s.y : s.y - T.h, baseY: flying ? s.y : s.y - T.h,
        x1: s.x1 != null ? s.x1 : s.x - 150, x2: s.x2 != null ? s.x2 : s.x + 150,
        dir: 1, t: Math.random() * 6, dead: false, hitT: 0, fireT: 1 + Math.random() * 1.5, vy: 0, hopT: 1 + Math.random() * 2,
        amp: s.amp || 50, range: s.range || 620,
      };
      E.list.push(en);
      return en;
    },

    clear() {
      E.list.forEach((e) => e.el.remove());
      E.projs.forEach((p) => p.el.remove());
      E.list = []; E.projs = [];
    },

    shoot(x, y, vx, vy, o = {}) {
      const el = h('i', { class: 'proj ' + (o.cls || ''), 'aria-hidden': 'true' });
      E.container.appendChild(el);
      const r = o.r || 8;
      E.projs.push({ x, y, vx, vy, r, el, life: o.life || 5, grav: o.grav || 0, dmg: o.dmg || 1 });
    },

    /** Melee/attack hitbox from PING. Returns number of enemies hit. */
    hitRect(rect, dmg = 1) {
      let n = 0;
      for (const e of E.list) {
        if (e.dead || e.hitT > 0) continue;
        if (aabb(rect, e)) { E.hurt(e, dmg); n++; }
      }
      return n;
    },

    hurt(e, dmg) {
      e.hp -= dmg; e.hitT = 0.25;
      e.el.classList.add('hit');
      GH.FX.burst(e.x + e.w / 2, e.y + e.h / 2, { n: 12, color: ['#fff', '#ff2d55'], speed: 220 });
      if (e.hp <= 0) {
        e.dead = true;
        e.el.classList.add('dead');
        GH.Audio.sfx('kill');
        GH.FX.burst(e.x + e.w / 2, e.y + e.h / 2, { n: 30, color: ['#ff2d55', '#3cf2ff', '#fff'], speed: 340 });
        GH.FX.text(e.x + e.w / 2, e.y - 6, TYPES[e.kind].score + ' DELETED', '#ffb3c4');
        if (GH.Game.stats) GH.Game.stats.kills++;
        setTimeout(() => e.el.remove(), 420);
      } else GH.Audio.sfx('hit');
    },

    update(dt, frozen) {
      const P = GH.Player;
      const pr = P.rect();
      for (const e of E.list) {
        if (e.dead) continue;
        if (e.hitT > 0) { e.hitT -= dt; if (e.hitT <= 0) e.el.classList.remove('hit'); }
        if (!frozen) {
          e.t += dt;
          switch (e.kind) {
            case 'null':
            case 'bug':
              e.x += e.dir * e.speed * dt;
              if (e.x < e.x1) { e.x = e.x1; e.dir = 1; }
              if (e.x + e.w > e.x2) { e.x = e.x2 - e.w; e.dir = -1; }
              if (e.kind === 'bug') {
                e.hopT -= dt;
                if (e.hopT <= 0 && e.y >= e.baseY) { e.vy = -420; e.hopT = 1.5 + Math.random() * 2; }
                e.vy += 1800 * dt; e.y += e.vy * dt;
                if (e.y > e.baseY) { e.y = e.baseY; e.vy = 0; }
              }
              break;
            case 'virus':
              e.x += e.dir * e.speed * dt;
              if (e.x < e.x1) { e.x = e.x1; e.dir = 1; }
              if (e.x + e.w > e.x2) { e.x = e.x2 - e.w; e.dir = -1; }
              e.y = e.baseY + Math.sin(e.t * 2.4) * e.amp;
              break;
            case 'drone': {
              const near = Math.abs(P.cx - (e.x + e.w / 2)) < e.range;
              const tx = near ? clamp(P.cx - e.w / 2, e.x1, e.x2 - e.w) : (e.x1 + e.x2) / 2;
              e.x += clamp(tx - e.x, -e.speed * dt, e.speed * dt);
              e.dir = tx >= e.x ? 1 : -1;
              e.y = e.baseY + Math.sin(e.t * 3) * 14;
              if (near) {
                e.fireT -= dt;
                if (e.fireT <= 0) { e.fireT = 2.4; E.shoot(e.x + e.w / 2, e.y + e.h, 0, 360, { cls: 'cyan' }); GH.Audio.sfx('shoot'); }
              }
              break;
            }
            case 'turret': {
              const dx = P.cx - (e.x + e.w / 2), dy = P.cy - (e.y + 14);
              e.dir = dx >= 0 ? 1 : -1;
              if (Math.hypot(dx, dy) < e.range) {
                e.fireT -= dt;
                if (e.fireT <= 0) {
                  e.fireT = 2.1;
                  const d = Math.hypot(dx, dy) || 1, sp = 330;
                  E.shoot(e.x + e.w / 2, e.y + 14, (dx / d) * sp, (dy / d) * sp);
                  GH.Audio.sfx('shoot');
                }
              }
              break;
            }
          }
        }
        // contact with PING
        if (!P.dead && aabb(pr, e)) {
          const stomp = P.vy > 50 && (pr.y + pr.h) - P.vy * dt <= e.y + 12 && e.kind !== 'turret';
          if (stomp) {
            E.hurt(e, 2);
            P.vy = -620; P.airJumps = 0;
          } else if (!P.invulnerable) {
            P.damage(1, e.x + e.w / 2);
          }
        }
      }
      // projectiles
      for (let i = E.projs.length - 1; i >= 0; i--) {
        const p = E.projs[i];
        if (!frozen) {
          p.vy += p.grav * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        }
        let kill = p.life <= 0 || p.y > GH.World.H + 50 || p.x < -50 || p.x > GH.World.W + 50;
        if (!kill && !P.dead && aabb(pr, { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 })) {
          if (P.damage(p.dmg, p.x)) kill = true;
        }
        // projectiles stop on solid walls
        if (!kill && !frozen) {
          const q = { x: p.x - 2, y: p.y - 2, w: 4, h: 4 };
          for (const b of GH.World.query(q)) if (!b.oneway && aabb(q, b)) { kill = true; break; }
        }
        if (kill) { p.el.remove(); E.projs.splice(i, 1); }
      }
    },

    render() {
      for (const e of E.list) {
        if (e.dead) continue;
        e.el.style.transform = `translate3d(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px, 0)`;
        const fl = e.dir < 0;
        if (fl !== e._fl) { e.el.classList.toggle('face-left', fl); e._fl = fl; }
      }
      for (const p of E.projs) p.el.style.transform = `translate3d(${(p.x - p.r).toFixed(1)}px, ${(p.y - p.r).toFixed(1)}px, 0)`;
    },
  };

  GH.Enemies = E;
})();
