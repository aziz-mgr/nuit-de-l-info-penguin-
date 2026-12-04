/* =====================================================================
   hud.js — Health, level, objective, stats, ability cooldowns, prompts,
   toasts and banners. Only touches the DOM when values change.
   ===================================================================== */
(function () {
  'use strict';
  const { h, $ } = GH.util;

  // ability icons: 24×24 line art (stroke = currentColor)
  const ABILITIES = [
    { id: 'double', key: '␣␣', name: 'DOUBLE', icon: '<path d="M6 12.5 L12 6.5 L18 12.5 M6 18.5 L12 12.5 L18 18.5"/>' },
    { id: 'smash', key: 'J', name: 'SMASH', icon: '<path d="M8 6 L3.5 12 L8 18 M16 6 L20.5 12 L16 18 M14 4 L10 20"/>' },
    { id: 'shift', key: 'E', name: 'SHIFT', icon: '<rect x="3.5" y="8" width="7" height="8" rx="1.2"/><path d="M13.5 9.5 H20 M17.5 7 L20 9.5 L17.5 12 M20 14.5 H13.5 M16 12 L13.5 14.5 L16 17"/>' },
    { id: 'freeze', key: 'Q', name: 'FREEZE', icon: '<path d="M12 3 V21 M4.2 7.5 L19.8 16.5 M19.8 7.5 L4.2 16.5 M9.6 4.6 L12 7 L14.4 4.6 M9.6 19.4 L12 17 L14.4 19.4"/>' },
    { id: 'dash', key: '⇧', name: 'DASH', icon: '<path d="M2.5 8 H8.5 M1.5 12 H7.5 M2.5 16 H8.5 M11 5.5 L20 12 L11 18.5 L13 12 Z"/>' },
  ];

  let els = {}, last = {}, toastTimer = null, popTimer = null;
  let shown = null, tween = 0;   // WEB INTEGRITY number currently displayed (animated towards the real value)

  /** A WEB INTEGRITY meter: one segment per sector (25% each), filled by that sector's restored nodes. */
  function meter(cls) {
    const segs = GH.Levels.meta.slice(0, 4).map((m) => {
      const fill = h('i');
      const seg = h('span', { class: 'seg', title: m.name, style: { '--sc': m.color } }, [fill]);
      seg.style.setProperty('--sc', m.color);
      return { seg, fill, id: m.id };
    });
    const val = h('b', { class: 'int-val', text: '0%' });
    const el = h('div', { class: 'integrity ' + (cls || ''), role: 'meter', 'aria-label': 'Web integrity', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, [
      h('div', { class: 'int-head' }, [h('span', { class: 'int-label', text: 'WEB INTEGRITY' }), val]),
      h('div', { class: 'int-bar' }, segs.map((x) => x.seg)),
    ]);
    const set = (v) => {
      val.textContent = Math.round(v) + '%';
      el.setAttribute('aria-valuenow', String(Math.round(v)));
    };
    const fillAll = () => segs.forEach((x) => (x.fill.style.transform = `scaleX(${GH.Integrity.levelValue(x.id) / 25})`));
    return { el, segs, val, set, fillAll };
  }

  const HUD = {
    init() {
      els = {
        level: $('#hud-level'), hearts: $('#hud-hearts'), objective: $('#hud-objective'),
        fish: $('#hud-fish'), terms: $('#hud-terms'), time: $('#hud-time'), abilities: $('#hud-abilities'),
        prompt: $('#prompt'), toast: $('#toast'), banner: $('#banner'), hud: $('#hud'),
      };
      els.meter = meter('hud-int');
      els.pop = h('div', { class: 'int-pop', 'aria-live': 'polite' });
      els.meter.el.appendChild(els.pop);
      $('.hud-center').appendChild(els.meter.el);
      els.abilityEls = {};
      ABILITIES.forEach((a) => {
        const el = h('div', { class: 'ability', title: a.name }, [
          h('i', { class: 'ab-cd' }),
          h('span', { class: 'ab-ico', html: `<svg viewBox="0 0 24 24" aria-hidden="true">${a.icon}</svg>` }),
          h('span', { class: 'ab-key', text: a.key }), h('span', { class: 'ab-name', text: a.name }),
        ]);
        els.abilities.appendChild(el);
        els.abilityEls[a.id] = el;
      });
      // PING's evolution form, under the sector name
      els.form = h('div', { class: 'hud-form' });
      els.level.after(els.form);
      GH.bus.on('evolution:change', () => HUD.form());
      document.getElementById('hud-pause').addEventListener('click', () => GH.Game.togglePause());
      GH.bus.on('player:hp', () => HUD.hearts(true));
    },

    setLevel(def) {
      els.level.textContent = def.name;
      document.documentElement.style.setProperty('--hud-c', def.color || '#3cf2ff');
      last = {};
      HUD.hearts();
      els.meter.segs.forEach((x) => x.seg.classList.toggle('cur', x.id === def.id));
      HUD.integrity(false);
      HUD.form();
    },

    /** The evolution form chip (small PING head + form name, in the form's colour). */
    form() {
      const f = GH.Evolution.form();
      els.form.style.setProperty('--fc', f.color);
      els.form.innerHTML = `<span class="hf-fig">${GH.Sprites.pingFigure(GH.Evolution.current(), 'idle')}</span><span>${f.name}</span>`;
    },

    /** Sector transition: shutters in the sector's colour open over the freshly built world. */
    wipe(def) {
      const old = document.querySelector('.lvl-wipe');
      if (old) old.remove();
      if (GH.Save.data.settings.reduceMotion) return;
      const w = h('div', { class: 'lvl-wipe', 'aria-hidden': 'true', style: { '--wc': def.color || '#3ee6ff' } }, [
        h('i', { class: 'lw-a' }), h('i', { class: 'lw-b' }),
        h('div', { class: 'lw-label' }, [h('span', { text: `SECTOR ${def.index + 1}` }), h('b', { text: def.name })]),
      ]);
      document.body.appendChild(w);
      setTimeout(() => w.remove(), 1300);
    },

    /** Sync the WEB INTEGRITY meter with the save (animated count-up when animate). */
    integrity(animate) {
      const m = els.meter, target = GH.Integrity.value();
      m.fillAll();
      cancelAnimationFrame(tween);
      if (!animate || shown == null || GH.Save.data.settings.reduceMotion) { shown = target; m.set(target); return; }
      const from = shown, t0 = performance.now(), dur = 1100;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        shown = from + (target - from) * e;
        m.set(shown);
        if (k < 1) tween = requestAnimationFrame(step); else shown = target;
      };
      tween = requestAnimationFrame(step);
    },

    /** "+10% WEB INTEGRITY" notification under the meter (gained 0 = info only). */
    integrityPop(gained, label, kind) {
      HUD.integrity(true);
      const p = els.pop;
      p.innerHTML = (gained ? `<b>+${gained}% WEB INTEGRITY</b>` : '') + `<span>${GH.util.escape(label)}</span>`;
      p.className = 'int-pop ' + (kind || '');
      void p.offsetWidth;
      p.classList.add('on');
      if (gained) { els.meter.el.classList.remove('surge'); void els.meter.el.offsetWidth; els.meter.el.classList.add('surge'); }
      clearTimeout(popTimer);
      popTimer = setTimeout(() => p.classList.remove('on'), gained ? 3200 : 2600);
    },

    /** A static meter for menus. */
    meterEl(cls) { const m = meter(cls); m.fillAll(); m.set(GH.Integrity.value()); return m.el; },

    hearts(lostAnim) {
      const P = GH.Player;
      if (last.hp === P.hp && !lostAnim) return;
      const prev = last.hp;
      last.hp = P.hp;
      els.hearts.innerHTML = '';
      for (let i = 0; i < P.C.MAX_HP; i++) {
        const s = h('span', { class: i < P.hp ? '' : 'empty' });
        if (lostAnim && prev != null && i === P.hp && prev > P.hp) s.classList.add('lost');
        els.hearts.appendChild(s);
      }
      els.hearts.setAttribute('aria-label', `Health ${P.hp} of ${P.C.MAX_HP}`);
    },

    objective(text) { if (last.obj !== text) { last.obj = text; els.objective.textContent = text; } },

    update(game) {
      const P = GH.Player, C = P.C;
      HUD.hearts();
      const st = game.stats;
      if (!st) return;
      const fishTxt = st.fish + '/' + st.fishTotal;
      if (last.fish !== fishTxt) { last.fish = fishTxt; els.fish.textContent = fishTxt; }
      const termTxt = st.solved + '/' + st.terminals;
      if (last.terms !== termTxt) { last.terms = termTxt; els.terms.textContent = termTxt; }
      const tm = GH.util.fmtTime(st.time);
      if (last.time !== tm) { last.time = tm; els.time.textContent = tm; }
      // ability cooldown wheels
      const cds = {
        double: [0, 1], smash: [P.attackCd, C.ATTACK_CD], shift: [P.shiftCd, C.SHIFT_CD],
        freeze: P.freezeT > 0 ? [0, 1] : [P.freezeCd, C.FREEZE_CD], dash: [P.dashCd, C.DASH_CD],
      };
      ABILITIES.forEach((a) => {
        const el = els.abilityEls[a.id];
        const unlocked = !!P.abilities[a.id];
        const [cd, max] = cds[a.id];
        const pct = unlocked ? Math.round((cd / max) * 100) : 0;
        const active = (a.id === 'freeze' && P.freezeT > 0) || (a.id === 'dash' && P.dashT > 0) || (a.id === 'shift' && P.shiftT > 0);
        const key = unlocked + '|' + pct + '|' + active;
        if (el._k !== key) {
          if (el._pct > 0 && pct === 0 && unlocked) { el.classList.remove('ready-flash'); void el.offsetWidth; el.classList.add('ready-flash'); }
          el._k = key; el._pct = pct;
          el.classList.toggle('locked', !unlocked);
          el.classList.toggle('active', active);
          el.style.setProperty('--cd', pct + '%');
        }
      });
    },

    /** Context prompt above a world position (screen coords supplied by the game). */
    prompt(text, sx, sy) {
      if (!text) { if (last.prompt) { els.prompt.classList.remove('on'); last.prompt = ''; } return; }
      if (last.prompt !== text) { els.prompt.textContent = text; last.prompt = text; }
      els.prompt.classList.add('on');
      els.prompt.style.left = sx + 'px';
      els.prompt.style.top = sy + 'px';
    },

    toast(text, kind = '', ms = 2600) {
      els.toast.textContent = text;
      els.toast.className = 'toast on ' + kind;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => (els.toast.className = 'toast ' + kind), ms);
    },

    banner(small, big, sub) {
      els.banner.innerHTML = `<span class="b-small">${small || ''}</span><span class="b-big">${big || ''}</span>${sub ? `<span class="b-sub">${sub}</span>` : ''}`;
      els.banner.classList.remove('on');
      void els.banner.offsetWidth;
      els.banner.classList.add('on');
    },
  };

  GH.HUD = HUD;
})();
