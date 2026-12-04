/* =====================================================================
   restoration.js — The cinematic WEB RESTORATION system.

   Each sector starts corrupted. Every restored WEB INTEGRITY node
   (GH.Integrity) visibly repairs the world that belongs to it:

   - <section class="webfrag"> broken web pages in the level (real HTML:
     address bar, nav, heading, section, button) reassemble: misaligned
     pieces snap back, scrambled text decodes, missing sections are
     rebuilt, error messages disappear and the dead button starts working.
   - the platforms of the node's zone heal in a wave from the terminal.
   - level texts and the website ruins change to their repaired versions.
   - the sky set piece reconnects (scenery.js) and the glitch overlay fades.

   The same functions apply the SAVED state instantly when a level is
   entered, so the environment always matches the meter. It also runs
   the two final assessment endings, played on the LIVE WEB REPAIR
   website (score > 50: complete restoration; <= 50: not ready yet).
   ===================================================================== */
(function () {
  'use strict';
  const { h, escape, wait } = GH.util;

  /* --------- broken web pages, one per terminal (content per sector) --------- */
  const FRAGS = {
    logic: {
      T1: { url: ['htp:/l0gic.c1ty/p@tt%rns', 'https://logic.city/patterns'], title: ['P@TT3RN ▒NG1NE', 'PATTERN ENGINE'], nav: ['Home', 'Patterns', 'Gates'],
        sec: '<div class="wf-tiles"><span>△<small>3</small></span><span>◇<small>4</small></span><span>⬠<small>5</small></span><span>⬡<small>6</small></span><span>○<small>∞</small></span></div><p class="wf-line">sides: 3 · 4 · 5 · 6 · … ✓ ordered</p>',
        btn: 'Run deduction ▸', err: 'ERR: PATTERN NOT FOUND', ok: '✓ PATTERNS ORGANISED' },
      T2: { url: ['logic.c1ty/c0re?=NaN', 'https://logic.city/core'], title: ['L0G1C C▒RE', 'LOGIC CORE'], nav: ['Gates', 'Proofs', 'About'],
        sec: '<div class="wf-gate"><b>A</b><b>B</b><i>∧</i><em>1</em></div><pre class="wf-code">IF human.thinks()\n  THEN world.restore()</pre>',
        btn: 'Reactivate ▸', err: 'ERR: GATE OFFLINE', ok: '✓ MECHANISMS ACTIVE' },
    },
    buglab: {
      T1: { url: ['buglab.dev/ui/undefined', 'https://buglab.dev/ui'], title: ['C0MP0N3NT L▒B', 'COMPONENT LIBRARY'], nav: ['Docs', 'Components', 'Tests'],
        sec: '<div class="wf-card"><i></i><div><b></b><b></b><b class="s"></b></div><span>Start</span></div><pre class="wf-code">&lt;button class="btn"&gt;Start&lt;/button&gt;</pre>',
        btn: 'Render ▸', err: 'Uncaught TypeError: render', ok: '✓ COMPONENTS REBUILT' },
      T2: { url: ['buglab.dev/c0ns0le#ERR', 'https://buglab.dev/console'], title: ['D3BUG C0NS▒LE', 'DEBUG CONSOLE'], nav: ['Console', 'Sources', 'Network'],
        sec: '<pre class="wf-code">let platform = new Platform();\nplatform.render();</pre><p class="wf-line">✓ 12 passed · 0 failed · 0 bugs</p>',
        btn: 'Deploy ▸', err: 'ReferenceError: platform', ok: '✓ CODE REPAIRED' },
    },
    cyber: {
      T1: { url: ['http://ma1l.cyber-ice.xyz', 'https://mail.cyber-ice.local'], title: ['S3CURE M▒IL', 'SECURE MAIL'], nav: ['Inbox', 'Spam', 'Settings'],
        sec: '<ul class="wf-list"><li>✓ Teacher · homework</li><li class="warn">⚠ "Verify your password" · BLOCKED</li><li>✓ Club · meeting at 5</li></ul>',
        btn: 'Report phishing ▸', err: 'NOT SECURE · VULNERABILITY OPEN', ok: '🔒 HTTPS · 2FA ON' },
      T2: { url: ['fw.cyber-ice.local:23', 'https://fw.cyber-ice.local'], title: ['F1REW▒LL', 'FIREWALL CONSOLE'], nav: ['Rules', 'Threats', 'Logs'],
        sec: '<ul class="wf-list mono"><li>DENY  :23  telnet ✓</li><li>ALLOW :443 https  ✓</li><li>THREATS · 0 · QUARANTINED</li></ul>',
        btn: 'Shields up ▸', err: 'THREATS: 47 · PORT 23 OPEN', ok: '✓ FIREWALL RESTORED' },
    },
    ai: {
      T1: { url: ['core.ai/answer?trust=blind', 'https://core.ai/answer'], title: ['ANSW3R CH▒CKER', 'ANSWER CHECKER'], nav: ['Ask', 'Verify', 'Sources'],
        sec: '<p class="wf-line bad">CORE: 2 + 2 × 3 = 12 ✗</p><p class="wf-line">VERIFIED: 2 + 2 × 3 = 8 ✓</p><p class="wf-line dim">source: order of operations</p>',
        btn: 'Verify ▸', err: 'UNVERIFIED OUTPUT · 99.9%', ok: '✓ MISINFORMATION CORRECTED' },
      T2: { url: ['core.ai/status?data=p0is0n', 'https://core.ai/status'], title: ['C0RE ST▒TUS', 'CORE STATUS'], nav: ['Status', 'Data', 'Audit'],
        sec: '<div class="wf-bars"><i style="--v:.92"></i><i style="--v:.75"></i><i style="--v:1"></i><i style="--v:.86"></i><i style="--v:.97"></i></div><p class="wf-line">DATA NETWORK · 42/42 NODES ONLINE</p>',
        btn: 'Stabilise ▸', err: 'MISLEADING DATA DETECTED', ok: '✓ DATA NETWORK RESTORED' },
    },
  };
  const NOISE = '▒░▓#%&@$01<>/\\?';
  const scramble = (s, k = 0.55) => s.replace(/[^\s]/g, (c) => (Math.random() < k ? NOISE[Math.floor(Math.random() * NOISE.length)] : c));
  const off = () => ({ '--dx': (Math.random() * 60 - 30).toFixed(0) + 'px', '--dy': (Math.random() * 30 - 12).toFixed(0) + 'px', '--r': (Math.random() * 14 - 7).toFixed(1) + 'deg' });
  const reduce = () => GH.Save.data.settings.reduceMotion || GH.prefersReducedMotion;

  /** Text decode effect: random glyphs resolve into the repaired text. */
  function decode(el, target, dur = 750) {
    if (reduce()) { el.textContent = target; return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), n = Math.floor(target.length * k);
      let s = target.slice(0, n);
      for (let i = n; i < target.length; i++) s += target[i] === ' ' || target[i] === '\n' ? target[i] : NOISE[Math.floor(Math.random() * NOISE.length)];
      el.textContent = s;
      if (k < 1) requestAnimationFrame(step); else el.textContent = target;
    };
    requestAnimationFrame(step);
  }

  /** Sector that trains a skill (problem solving: the sector played least efficiently). */
  function trainingSector(key) {
    const map = { logic: 0, prog: 1, cyber: 2, ai: 3 };
    if (key in map) return map[key];
    const st = GH.Save.data.levelStats;
    let best = 0, worst = -1;
    GH.Save.LEVEL_IDS.forEach((id, i) => {
      const s = st[id];
      if (!s) return;
      const v = s.time / Math.max(1, s.par || 1) + 0.3 * (s.deaths || 0);
      if (v > worst) { worst = v; best = i; }
    });
    return best;
  }

  function meterHTML() {
    return `<div class="ae-meter" role="meter" aria-label="Web integrity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <span>WEB INTEGRITY</span><b class="ae-val">0%</b>
      <div class="int-bar">${GH.Levels.meta.slice(0, 4).map((m) => `<span class="seg" style="--sc:${m.color}"><i></i></span>`).join('')}</div></div>`;
  }
  function meterSetter(col) {
    const m = col.querySelector('.ae-meter'), segs = m.querySelectorAll('.seg i');
    return (v) => {
      m.querySelector('.ae-val').textContent = v + '%';
      m.setAttribute('aria-valuenow', v);
      GH.Levels.meta.slice(0, 4).forEach((lv, i) => (segs[i].style.transform = `scaleX(${GH.Integrity.levelValue(lv.id) / 25})`));
    };
  }

  /** Full-screen layer for an ending; its text column sits beside the staged website panel. */
  function overlay(kind, label) {
    const root = h('div', { class: 'aend ' + kind, role: 'dialog', 'aria-modal': 'true', 'aria-label': label });
    const col = h('div', { class: 'aend-col' });
    root.appendChild(col);
    const place = () => {
      const r = GH.WebRepair.rect();
      if (!r) return;
      if (innerWidth < 900) { root.style.paddingLeft = ''; root.style.paddingTop = Math.round(r.bottom + 14) + 'px'; }
      else { root.style.paddingTop = ''; root.style.paddingLeft = Math.round(r.right + 36) + 'px'; }
    };
    const onResize = () => requestAnimationFrame(place);
    return {
      root, col,
      show() {
        GH.Menus.close();
        document.body.appendChild(root);
        GH.WebRepair.stage(true);
        place();
        window.addEventListener('resize', onResize);
        requestAnimationFrame(() => root.classList.add('on'));
      },
      async close() {
        window.removeEventListener('resize', onResize);
        root.classList.remove('on');
        await wait(420);
        GH.WebRepair.stage(false);
        root.remove();
      },
    };
  }

  const R = {
    level: null, zones: { T1: [], T2: [] }, frags: { T1: [], T2: [] }, texts: { T1: [], T2: [], core: [] },

    /** Build the DOM of one broken web page (a level element of type 'webfrag'). */
    fragment(e, level) {
      const f = (FRAGS[level] || FRAGS.logic)[e.node];
      const p = (cls, i, kids, extra = {}) => h('div', Object.assign({ class: 'wf-p ' + cls, style: Object.assign({ '--i': i }, off()) }, extra), kids);
      const el = h('section', { class: 'webfrag wf-' + level, 'data-node': e.node, 'aria-label': 'Corrupted web page: ' + f.title[1].toLowerCase(), style: { left: e.x + 'px', top: e.y + 'px', width: (e.w || 300) + 'px' } }, [
        p('wf-bar', 0, [h('i'), h('i'), h('i'), h('span', { class: 'wf-url', 'data-fix': f.url[1], text: f.url[0] })]),
        p('wf-nav', 1, f.nav.map((n, i) => h('a', { text: i === 1 ? scramble(n, 0.6) : n }))),
        p('wf-title', 2, [h('h3', { 'data-fix': f.title[1], text: f.title[0] })]),
        h('div', { class: 'wf-body' }, [p('wf-sec', 3, null, { html: f.sec }), h('div', { class: 'wf-missing', text: '404 · SECTION MISSING' })]),
        p('wf-foot', 4, [
          h('button', { class: 'wf-btn', type: 'button', tabindex: '-1', disabled: true, 'data-fix': f.btn, text: 'undefined' }),
          h('span', { class: 'wf-state', 'data-fix': f.ok, text: f.err }),
        ]),
      ]);
      const btn = el.querySelector('.wf-btn');
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        btn.blur();
        if (!el.classList.contains('restored')) return;
        GH.Audio.sfx('confirm');
        el.classList.remove('wf-ping'); void el.offsetWidth; el.classList.add('wf-ping');
        GH.HUD.toast(`✓ "${f.btn.replace(' ▸', '')}" works again: repaired by a human mind.`, 'good');
      });
      return el;
    },

    /**
     * Called by World.build once the level is measured: collect what each
     * node repairs, then show the saved restoration state instantly.
     */
    attach(def, items) {
      R.level = def.id;
      R.zones = { T1: [], T2: [] }; R.frags = { T1: [], T2: [] }; R.texts = { T1: [], T2: [], core: [] };
      const zones = def.rzones || {};
      items.forEach((it) => {
        const el = it.el;
        if (el.classList.contains('webfrag')) R.frags[el.dataset.node].push(el);
        if (it.def.rs) {
          const rs = it.def.rs;
          R.texts[rs.node].push({ it, rs, orig: { text: el.textContent, html: el.innerHTML, msg: it.def.msg } });
        }
        if (el.classList.contains('plat') && !el.classList.contains('broken')) {
          const cx = it.rect.x + it.rect.w / 2;
          const k = zones.T2 && cx >= zones.T2[0] ? 'T2' : 'T1';
          el.classList.add('rz');
          R.zones[k].push({ el, cx });
        }
      });
      const st = GH.Integrity.levelNodes(def.id);
      ['T1', 'T2', 'core'].forEach((k) => { if (st[k]) R.apply(k, { instant: true }); });
    },

    /** Repair everything that belongs to one node of the current level. */
    apply(key, o = {}) {
      const instant = !!o.instant || reduce();
      // 1) web pages reassemble
      (R.frags[key] || []).forEach((el, n) => {
        if (el.classList.contains('restored')) return;
        if (instant) el.classList.add('wf-instant');
        setTimeout(() => {
          el.classList.add('restored');
          el.setAttribute('aria-label', 'Restored web page: ' + el.querySelector('h3').dataset.fix.toLowerCase());
          el.querySelectorAll('[data-fix]').forEach((x, i) => (instant ? (x.textContent = x.dataset.fix) : setTimeout(() => decode(x, x.dataset.fix), 250 + i * 160)));
          el.querySelectorAll('.wf-nav a').forEach((a, i) => { a.textContent = FRAGS[R.level][key].nav[i]; });
          el.querySelector('.wf-btn').disabled = false;
          if (instant) requestAnimationFrame(() => el.classList.remove('wf-instant'));
        }, instant ? 0 : 200 + n * 200);
      });
      // 2) the zone's platforms heal as the shockwave from the terminal reaches them.
      //    Each one switches once (no animated filter: two repaints per platform, not ~80).
      const ox = o.originX;
      (R.zones[key] || []).forEach((z) => {
        const el = z.el;
        if (!el.classList.contains('rz')) return;
        if (instant) { el.classList.remove('rz'); return; }
        const d = ox == null ? 0 : Math.min(1500, Math.abs(z.cx - ox) * 0.9);
        setTimeout(() => {
          el.classList.remove('rz');
          el.classList.add('rz-lit');
          setTimeout(() => el.classList.remove('rz-lit'), 420);
        }, d);
      });
      // 3) texts and website ruins switch to their repaired versions
      (R.texts[key] || []).forEach(({ it, rs }) => {
        const el = it.el;
        if (el.classList.contains('rs-done')) return;
        el.classList.add('rs-done');
        if (rs.msg) it.def.msg = rs.msg;
        if (rs.html) { el.innerHTML = rs.html; if (!instant) { el.classList.remove('rs-flash'); void el.offsetWidth; el.classList.add('rs-flash'); } }
        else if (rs.text) instant ? (el.textContent = rs.text) : decode(el, rs.text, 900);
      });
      // 4) sky set piece + glitch overlay
      if (!o.instant && GH.Scenery.theme) GH.Scenery.state(GH.Integrity.levelNodes(R.level), instant);
    },

    /** Called when a level/menu backdrop is shown: build its scenery in the saved state. */
    enter(theme, level) {
      GH.Scenery.build(theme);
      GH.Scenery.state(level ? GH.Integrity.levelNodes(level) : {}, true);
    },

    /**
     * A terminal was finished. Correct answers restore their node (once);
     * revealed answers restore nothing. Returns the integrity gained.
     */
    onTerminal(term, record) {
      const level = R.level, key = term.def.id;
      if (key !== 'T1' && key !== 'T2') return 0;
      if (!record.correct) {
        GH.HUD.integrityPop(0, 'SOLUTION REVEALED · AREA STILL CORRUPTED', 'bad');
        GH.Audio.sfx('error');
        return 0;
      }
      const gained = GH.Integrity.award(level + ':' + key);
      if (!gained) { GH.HUD.integrityPop(0, 'AREA ALREADY RESTORED', ''); return 0; }
      R.event(key, term.rect.x + term.rect.w / 2, term.rect.y + 40, gained);
      return gained;
    },

    /** The sector is complete: its environment stabilises (core node). */
    onSectorComplete(def) {
      const id = def.id + ':core';
      if (id === GH.Integrity.ASSESS_NODE && !GH.Integrity.has(id)) {
        GH.HUD.integrityPop(0, `CORE SYSTEM LOCKED · ONLY A FINAL ASSESSMENT ABOVE ${GH.Integrity.PASS_MARK}/100 RESTORES IT`, '');
        return 0;
      }
      const gained = GH.Integrity.award(id);
      if (gained) R.event('core', GH.Player.cx, GH.Player.cy, gained);
      return gained;
    },

    /** The visible restoration event: wave, particles, light, sound, meter. */
    event(key, x, y, gained) {
      const n = GH.Integrity.node(R.level + ':' + key);
      GH.Audio.sfx('restore');
      GH.HUD.integrityPop(gained, n.label, 'good');
      if (GH.World.section && !reduce()) {
        const wave = h('div', { class: 'rs-wave', style: { left: x + 'px', top: y + 'px' } });
        GH.World.section.appendChild(wave);
        setTimeout(() => wave.remove(), 1600);
      }
      const c = getComputedStyle(GH.World.section || document.body).getPropertyValue('--c1').trim() || '#3ee6ff';
      GH.FX.burst(x, y, { n: 60, color: [c, '#ffffff', '#bfefff'], speed: 420, grav: 0 });
      GH.FX.flash('blue');
      R.apply(key, { originX: x });
    },

    /* ============ FINAL ASSESSMENT → THE WEBSITE'S FATE ============
       The final score decides what happens to the ORIGINAL website, the
       one in the LIVE WEB REPAIR panel (staged in the centre, never a copy):
         > 50   every remaining node is restored there, live, then the web
                is shown fully working: "HUMAN INTELLIGENCE RESTORED".
         <= 50  nothing is restored: its errors stay, integrity is kept as
                earned, and the skills to train are shown. */

    /** Score > 50: the complete restoration ending. Resolves when the player continues. */
    async restoreEnding(res) {
      const G = GH.Game, vp = G.viewport, I = GH.Integrity, WR = GH.WebRepair;
      const o = overlay('pass', 'Final assessment passed: complete web restoration');
      const missing = I.missing();
      o.col.innerHTML = `
        <p class="ae-kicker">FINAL ASSESSMENT · RESULT</p>
        <div class="ae-score"><b>${res.total}</b><span>/100</span><em>&gt; ${I.PASS_MARK} · RESTORATION AUTHORISED</em></div>
        ${meterHTML()}
        <ol class="ae-log" aria-live="polite"></ol>
        <div class="ae-msg" aria-live="polite"><h2 class="m1">WEB INTEGRITY: 100%</h2><h3 class="m2">HUMAN INTELLIGENCE RESTORED — THE WEB IS BACK.</h3>
          <p class="m3">The original website works again: every page, script and connection repaired by human minds.</p></div>
        <div class="ae-actions"><button class="btn-game small ae-btn" type="button">SKIP ▸</button></div>`;
      const $ = (q) => o.col.querySelector(q), log = $('.ae-log');
      const setMeter = meterSetter(o.col);
      setMeter(I.value());
      let skipped = false, release;
      const skipP = new Promise((r) => (release = r));
      const sleep = (ms) => (skipped ? Promise.resolve() : Promise.race([wait(ms), skipP]));
      const doSkip = () => { if (!skipped) { skipped = true; WR.fast(true); release(); } };
      const onKey = (e) => { if (['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); doSkip(); } };
      const btn = $('.ae-btn');
      btn.onclick = () => { GH.Audio.sfx('confirm'); doSkip(); };
      document.addEventListener('keydown', onKey, true);
      GH.Audio.music('ending');
      o.show();
      WR.verdict(true, res.total);
      await sleep(1300);

      // 1) every remaining error of the original website is repaired, live, in the panel
      let lvl = null;
      if (!missing.length) log.appendChild(h('li', { class: 'done', text: '✓ The website was already fully restored. Verification confirmed.' }));
      for (const n of missing) {
        if (n.level !== lvl) {                      // the backdrop shows the world that this repair belongs to
          lvl = n.level;
          GH.Scenery.build(lvl);
          vp.className = 'viewport theme-' + lvl + ' finale-on';
          GH.Scenery.state(I.levelNodes(lvl), true);
        }
        I.award(n.id);                              // the real node: saved, meter + panel update, never twice
        GH.Scenery.state(I.levelNodes(lvl), skipped);
        GH.Audio.sfx('restore');
        log.appendChild(h('li', {}, [h('b', { text: `+${n.w}%` }), ' ' + WR.REPAIRS[n.id].title]));
        log.scrollTop = log.scrollHeight;
        setMeter(I.value());
        await WR.idle();
        await sleep(200);
      }
      WR.fast(false);
      setMeter(I.value());

      // 2) the clean web, proven working
      vp.className = 'viewport theme-final finale-on';
      GH.Scenery.clear();
      o.root.classList.add('msgs');
      GH.Audio.sfx('victory');
      WR.celebrate();
      btn.textContent = 'CONTINUE ▸';
      document.removeEventListener('keydown', onKey, true);
      btn.onclick = null;
      if (skipped) await wait(450);                 // absorb the key that skipped
      btn.focus({ preventScroll: true });
      await new Promise((resolve) => {
        const go = () => { document.removeEventListener('keydown', key, true); resolve(); };
        const key = (e) => { if (['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); go(); } };
        document.addEventListener('keydown', key, true);
        btn.onclick = () => { GH.Audio.sfx('confirm'); go(); };
      });
      await o.close();
    },

    /**
     * Score <= 50: the website is NOT restored. Its remaining errors stay
     * visible, integrity keeps its earned value, and the weakest skills are
     * listed with a training exercise each. Resolves with the player's choice:
     * { type: 'train', level } | { type: 'retry' } | { type: 'ending' } | { type: 'menu' }
     */
    async notReadyEnding(res) {
      const I = GH.Integrity, WR = GH.WebRepair, save = GH.Save.data;
      const o = overlay('fail', 'Final assessment: human intelligence is not ready yet');
      const left = I.missing().length;              // errors still in the original website (= unrestored nodes)
      // the weakest skills (all below 60%, at least the two weakest), each with a training exercise
      const sorted = res.skills.slice().sort((a, b) => a.value - b.value);
      const weak = sorted.filter((s) => !s.played || s.value < 0.6);
      const focus = (weak.length >= 2 ? weak : sorted.slice(0, 2)).slice(0, 3);
      const tipOf = (s) => { const w = res.weak.find((x) => x.startsWith(s.name + ':')); return w ? w.slice(s.name.length + 1).trim() : 'Keep practising this skill.'; };
      const a = save.assessment;
      o.col.innerHTML = `
        <p class="ae-kicker">FINAL ASSESSMENT · RESULT</p>
        <div class="ae-score bad"><b>${res.total}</b><span>/100</span><em>NEEDS MORE THAN ${I.PASS_MARK}</em></div>
        <h2 class="ae-title">HUMAN INTELLIGENCE IS NOT READY YET.</h2>
        <p class="ae-sub">${save.webRestored
          ? `This attempt scored ${res.total}. The original website stays restored: your best final assessment (${a.best}/100) already restored it.`
          : `The original website stays partly corrupted: <b>${left} error${left === 1 ? '' : 's'}</b> remain and its last systems are still broken. Your WEB INTEGRITY is kept exactly as you earned it.`}</p>
        ${meterHTML()}
        <h3 class="ae-h">SKILLS TO IMPROVE</h3>
        <ul class="ae-skills"></ul>
        <p class="ae-enc">Complete these personalised training exercises: each one replays the sector that trains the skill, with fresh questions,
          and your new answers replace the old ones in the analysis. Then retake the final assessment: <b>a score above ${I.PASS_MARK} restores the whole website.</b></p>
        <p class="ae-att">Attempts: ${a.attempts} · best ${a.best == null ? '—' : a.best}/100 · your score comes from your latest answers in each sector</p>
        <div class="ae-actions"></div>`;
      meterSetter(o.col)(I.value());
      const ul = o.col.querySelector('.ae-skills'), actions = o.col.querySelector('.ae-actions');
      let resolve;
      const done = new Promise((r) => (resolve = r));
      const pick = (v) => { GH.Audio.sfx('confirm'); resolve(v); };
      focus.forEach((s) => {
        const lv = trainingSector(s.key);
        ul.appendChild(h('li', { style: { '--sk': s.color } }, [
          h('div', { class: 'ae-sk-head' }, [h('b', { text: s.name }), h('span', { text: s.played ? `${s.points}/20` : 'not assessed' })]),
          h('div', { class: 'ae-sk-bar', role: 'img', 'aria-label': `${s.name}: ${s.points} of 20` }, [h('i', { style: { width: Math.round(s.value * 100) + '%' } })]),
          h('p', { text: tipOf(s) }),
          h('button', { class: 'btn-game small ae-train', type: 'button', text: `TRAIN ▸ SECTOR ${lv + 1} · ${GH.Levels.meta[lv].name}`, onclick: () => pick({ type: 'train', level: lv }) }),
        ]));
      });
      actions.append(
        h('button', { class: 'btn-game small', type: 'button', text: '⟲ RETAKE FINAL ASSESSMENT', onclick: () => pick({ type: 'retry' }) }),
        h('button', { class: 'btn-game small', type: 'button', text: '▤ ENDING & FULL ANALYSIS', onclick: () => pick({ type: 'ending' }) }),
        h('button', { class: 'btn-game small', type: 'button', text: '⌂ MENU', onclick: () => pick({ type: 'menu' }) }),
      );
      GH.Audio.music('dark');
      GH.Audio.sfx('defeat');
      o.show();
      WR.verdict(false, res.total);
      const first = ul.querySelector('button');
      if (first) first.focus({ preventScroll: true });
      const choice = await done;
      await o.close();
      return choice;
    },
  };

  GH.Restoration = R;
})();
