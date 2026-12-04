/* =====================================================================
   evolve.js — PING's evolution cinematic and the EVOLUTION GALLERY.

   Cinematic (after a sector is completed for the first time):
     gather  — the restored world's energy streams into PING (old form)
     morph   — a scan line rebuilds PING from the feet up in the new form
     reveal  — flash, light rays, particles, form name + unlocked features
   ~3 s to the reveal, skippable at any point (button, Enter, Space, Esc),
   instant with reduced motion. The evolution is saved BEFORE it plays.

   Gallery: all five forms, locked forms as silhouettes with their unlock
   requirement, animation previews, equip, and the dated evolution history.
   ===================================================================== */
(function () {
  'use strict';
  const { h, escape } = GH.util;
  const EV = () => GH.Evolution;

  // energy glyphs of each completed world (what PING absorbs)
  const GLYPHS = {
    logic: ['∧', '∨', '¬', '⊕', 'Σ', '≡', '∴', 'π'],
    buglab: ['{ }', '</>', 'if', '++', '=>', '0x', 'fn', '[ ]'],
    cyber: ['SSL', '2FA', 'AES', '#', '✓', '◈', '▣', '⬡'],
    ai: ['◎', '⟁', '∿', '◇', 'NN', '∞', '⌬', '✦'],
  };
  const ANIMS = [['idle', 'IDLE'], ['walk', 'WALK'], ['run', 'RUN'], ['jump', 'JUMP'], ['double', 'DOUBLE JUMP'], ['fall', 'FALL'], ['land', 'LAND'],
    ['attack', 'ATTACK'], ['shift', 'DOM SHIFT'], ['dash', 'GLITCH DASH'], ['freeze', 'TIME FREEZE'], ['hurt', 'DAMAGE'], ['victory', 'VICTORY'], ['defeat', 'DEFEAT']];
  // one-shot animations replay on a loop in the preview (ms per cycle)
  const ONE_SHOT = { jump: 900, double: 900, land: 700, attack: 650, hurt: 800, freeze: 1000 };

  const reduced = () => GH.Save.data.settings.reduceMotion || GH.prefersReducedMotion;

  const Evolve = {
    /**
     * Play the evolution from form `from` into form `to` after sector `def`.
     * Resolves when the player continues. The caller has already saved the
     * evolution (GH.Evolution.commit); if not, it is committed here.
     */
    play(to, def, from) {
      if (from == null) from = EV().current() === to ? Math.max(0, to - 1) : EV().current();
      if (!GH.Save.data.evolution.seen.includes(to)) EV().commit(to, true);
      const F = EV().FORMS[to];
      const glyphs = GLYPHS[def.theme] || GLYPHS.logic;
      const parts = [];
      for (let k = 0; k < 28; k++) {
        parts.push(`<i class="evo-p" style="--a:${Math.round((k / 28) * 360 + (k % 3) * 7)}deg;--r:${38 + (k % 5) * 6}vmin;--d:${((k * 0.137) % 1.3).toFixed(2)}s;--s:${3 + (k % 4)}px"></i>`);
      }
      const ring = glyphs.map((g, k) => `<b style="--a:${k * 45}deg">${escape(g)}</b>`).join('');
      const feats = F.features.map((t, k) => `<li style="--k:${k}">${escape(t)}</li>`).join('');
      const pips = EV().FORMS.map((_, k) => `<i class="${k <= to ? 'on' : ''}${k === to ? ' new' : ''}"></i>`).join('');

      const root = h('div', { class: 'evo ph-gather', role: 'dialog', 'aria-modal': 'true', 'aria-label': `PING evolves into the ${F.name}` });
      root.style.setProperty('--ec', F.color);
      root.style.setProperty('--wc', def.color || '#3ee6ff');
      root.innerHTML = `
        <div class="evo-bg"></div>
        <div class="evo-stage">
          <div class="evo-rays"></div>
          <div class="evo-glyphs"><div class="evo-gring">${ring}</div></div>
          <div class="evo-energy">${parts.join('')}</div>
          <div class="evo-floor"></div>
          <div class="evo-ping old">${GH.Sprites.pingFigure(from, 'shift')}</div>
          <div class="evo-ping new">${GH.Sprites.pingFigure(to, 'idle')}</div>
          <div class="evo-scan"></div>
          <div class="evo-flash"></div>
        </div>
        <div class="evo-text">
          <p class="evo-kicker">SECTOR RESTORED · ${escape(def.name)}</p>
          <p class="evo-status"><span class="s-g">ABSORBING ${escape(def.name)} ENERGY…</span><span class="s-m">EVOLUTION IN PROGRESS…</span><span class="s-r">EVOLUTION COMPLETE · FORM ${to + 1}/5</span></p>
          <h2 class="evo-name">${escape(F.name)}</h2>
          <p class="evo-tag">${escape(F.tag)}</p>
          <ul class="evo-feats" aria-label="Unlocked visual features">${feats}</ul>
          <div class="evo-pips" aria-hidden="true">${pips}</div>
          <div class="evo-actions"></div>
        </div>`;
      const skip = h('button', { class: 'btn-game small evo-skip', type: 'button', text: 'SKIP ⏭' });
      const cont = h('button', { class: 'btn-game evo-cont', type: 'button', text: 'CONTINUE ▸', hidden: true });
      root.querySelector('.evo-actions').append(cont);
      root.appendChild(skip);
      const newFig = root.querySelector('.evo-ping.new .ping-fig');
      document.body.appendChild(root);
      GH.Audio.sfx('evoCharge');

      return new Promise((resolve) => {
        const timers = [];
        let phase = 0, done = false;
        const at = (ms, fn) => timers.push(setTimeout(fn, ms));
        const reveal = (instant) => {
          if (phase >= 2) return;
          phase = 2;
          timers.forEach(clearTimeout);
          root.className = 'evo ph-reveal' + (instant ? ' instant' : '');
          skip.hidden = true; cont.hidden = false;
          cont.focus({ preventScroll: true });
          GH.Audio.sfx('evolve');
          if (!instant) {   // the new form celebrates, then settles into its idle
            newFig.className = newFig.className.replace(/\bst-\w+/, 'st-victory');
            timers.push(setTimeout(() => { newFig.className = newFig.className.replace(/\bst-\w+/, 'st-idle'); }, 1300));
          }
          GH.bus.emit('evolution:change', { form: to });   // HUD chip + the world PING wear the new form too
        };
        const finish = () => {
          if (done) return;
          done = true;
          timers.forEach(clearTimeout);
          document.removeEventListener('keydown', onKey, true);
          root.classList.add('out');
          setTimeout(() => root.remove(), 320);
          resolve();
        };
        const onKey = (e) => {
          if (!['Enter', 'Space', 'Escape', 'NumpadEnter'].includes(e.code)) return;
          e.preventDefault(); e.stopPropagation();
          if (phase < 2) reveal(true); else finish();
        };
        document.addEventListener('keydown', onKey, true);
        skip.onclick = () => { GH.Audio.sfx('confirm'); reveal(true); };
        cont.onclick = () => { GH.Audio.sfx('confirm'); finish(); };
        if (reduced()) { reveal(true); return; }
        skip.focus({ preventScroll: true });
        at(1600, () => { phase = 1; root.className = 'evo ph-morph'; GH.Audio.sfx('shift'); });
        at(2900, () => reveal(false));
      });
    },

    /* ---------------- EVOLUTION GALLERY ---------------- */
    gallery(onBack) {
      const M = GH.Menus, E = EV(), FORMS = E.FORMS;
      const back = onBack || (() => M.main());
      let sel = E.current(), anim = 'idle', loop = 0;

      const stage = h('div', { class: 'gal-stage' });
      const info = h('div', { class: 'gal-info' });
      const chips = h('div', { class: 'gal-anims', role: 'group', 'aria-label': 'Preview an animation' });
      const strip = h('div', { class: 'gal-strip', role: 'group', 'aria-label': 'Evolution forms' });
      const hist = h('ol', { class: 'gal-hist' });

      const setAnim = () => {
        clearInterval(loop);
        const fig = stage.querySelector('.ping-fig');
        if (!fig) return;
        const apply = () => { fig.className = fig.className.replace(/\bst-\w+/, 'st-' + anim); };
        apply();
        if (ONE_SHOT[anim] && !reduced()) {
          loop = setInterval(() => {
            if (!stage.isConnected) { clearInterval(loop); return; }
            fig.className = fig.className.replace(/\bst-\w+/, 'st-idle');
            void fig.offsetWidth;
            apply();
          }, ONE_SHOT[anim]);
        }
      };

      const render = () => {
        const f = FORMS[sel], un = E.unlocked(sel), cur = E.current() === sel;
        const rec = E.history().find((x) => x.form === sel);
        const gal = stage.closest('.gal');
        if (gal) gal.style.setProperty('--fc', f.color);
        stage.innerHTML = `<div class="gal-glow"></div><div class="gal-floor"></div>${GH.Sprites.pingFigure(sel, un ? anim : 'idle', un ? '' : 'locked')}${un ? '' : '<span class="gal-lock">🔒</span>'}`;
        info.innerHTML = '';
        info.append(
          h('p', { class: 'gal-kicker', text: `FORM ${sel + 1} / ${FORMS.length}` }),
          h('h3', { class: 'gal-name', text: un ? f.name : `${f.name} · LOCKED` }),
          h('p', { class: 'gal-status ' + (un ? (cur ? 'cur' : 'ok') : 'lock'), text: !un
            ? `Complete ${f.levelName} to unlock this form.`
            : cur ? '◆ EQUIPPED · PING wears this form in every sector'
              : sel === 0 ? '✓ UNLOCKED · mission start' : `✓ UNLOCKED${rec && rec.date ? ' · ' + rec.date : ''} · after ${f.levelName}` }),
          h('p', { class: 'gal-tag', text: un ? f.tag : 'Its armour, colours and effects stay hidden until PING restores this world.' }),
          h('ul', { class: 'gal-feats' }, f.features.map((t) => h('li', { class: un ? '' : 'lock', text: un ? t : '??? ' + '·'.repeat(Math.min(12, t.length / 2 | 0)) }))),
          h('p', { class: 'gal-note', text: 'Visual only: every form keeps the same speed, jump, hitbox and abilities.' }),
          un && !cur ? M.btn('◆ EQUIP THIS FORM', () => { E.equip(sel); GH.HUD.toast(`PING now wears the ${f.name}.`, 'good'); render(); }) : null,
        );
        chips.querySelectorAll('button').forEach((b) => { b.disabled = !un; b.setAttribute('aria-pressed', String(b.dataset.a === anim)); });
        strip.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('sel', i === sel); b.setAttribute('aria-pressed', String(i === sel)); b.classList.toggle('cur', i === E.current()); });
        if (un) setAnim(); else clearInterval(loop);
      };

      ANIMS.forEach(([a, label]) => {
        const b = h('button', { class: 'gal-chip', type: 'button', text: label, dataset: { a } });
        b.addEventListener('click', () => { GH.Audio.sfx('select'); anim = a; render(); });
        chips.appendChild(b);
      });
      FORMS.forEach((f, i) => {
        const un = E.unlocked(i);
        const b = h('button', { class: 'gal-thumb' + (un ? '' : ' locked'), type: 'button', style: { '--fc': f.color }, 'aria-label': un ? f.name : `${f.name}, locked: complete ${f.levelName}` }, [
          h('span', { class: 'gal-thumb-fig', html: GH.Sprites.pingFigure(i, 'idle', un ? '' : 'locked') }),
          h('span', { class: 'gal-thumb-name', text: f.short }),
          h('span', { class: 'gal-thumb-req', text: un ? (i === 0 ? 'START' : '✓ ' + f.levelName) : '🔒 ' + f.levelName }),
        ]);
        b.addEventListener('click', () => { GH.Audio.sfx('select'); sel = i; if (!un) anim = 'idle'; render(); });
        strip.appendChild(b);
      });
      E.history().forEach((x) => {
        hist.appendChild(h('li', { style: { '--fc': x.f.color } }, [
          h('b', { text: x.f.name }),
          h('span', { text: x.form === 0 ? 'Mission start' : `Unlocked after ${x.f.levelName}${x.date ? ' · ' + x.date : ' · earlier save'}` }),
        ]));
      });
      FORMS.forEach((f, i) => { if (!E.unlocked(i)) hist.appendChild(h('li', { class: 'lock' }, [h('b', { text: f.name }), h('span', { text: `Locked · complete ${f.levelName}` })])); });

      M.screen([
        h('div', { class: 'gal' }, [
          h('div', { class: 'gal-head' }, [
            h('div', {}, [
              h('h2', { class: 'scr-title', text: 'EVOLUTION GALLERY' }),
              h('p', { class: 'scr-sub', text: `${E.count()}/${FORMS.length} FORMS UNLOCKED · PING EVOLVES EACH TIME HE RESTORES A WORLD` }),
            ]),
          ]),
          h('div', { class: 'gal-main' }, [h('div', { class: 'gal-left' }, [stage, chips]), info]),
          strip,
          h('div', { class: 'gal-history' }, [h('h3', { text: 'EVOLUTION HISTORY' }), hist]),
          h('div', { class: 'scr-actions' }, [M.btn('◀ BACK', () => { clearInterval(loop); back(); })]),
        ]),
      ]);
      render();
    },
  };

  GH.Evolve = Evolve;
})();
