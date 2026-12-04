/* =====================================================================
   menus.js — Main menu, level select, dossier (character intro +
   controls), settings, pause, level summary, the final HUMAN
   INTELLIGENCE ANALYSIS sequence, endings. Every button does something real.
   ===================================================================== */
(function () {
  'use strict';
  const { h, $, $$, wait, escape } = GH.util;
  /** PING in his current evolution form, animated */
  const pingNow = (state = 'idle', cls = '') => GH.Sprites.pingFigure(GH.Evolution.current(), state, cls);

  let root;
  function screen(content, opts = {}) {
    root.innerHTML = '';
    const s = h('div', { class: 'screen' + (opts.transparent ? ' transparent' : ''), role: 'dialog', 'aria-modal': 'true' }, [h('div', { class: 'screen-inner' }, content)]);
    root.appendChild(s);
    root.classList.add('on');
    setTimeout(() => { const f = s.querySelector('button:not(:disabled), input'); if (f) f.focus({ preventScroll: true }); }, 30);
    return s;
  }
  function close() { root.classList.remove('on'); root.innerHTML = ''; }
  function btn(text, onClick, cls = '', disabled = false) {
    return h('button', { class: 'btn-game ' + cls, type: 'button', text, disabled, onclick: () => { GH.Audio.sfx('confirm'); onClick(); } });
  }

  /** Keyboard navigation with arrow keys for menu button lists */
  document.addEventListener('keydown', (e) => {
    if (!root || !root.classList.contains('on')) return;
    if (e.code !== 'ArrowDown' && e.code !== 'ArrowUp') return;
    const btns = $$('button:not(:disabled)', root);
    if (!btns.length) return;
    const i = btns.indexOf(document.activeElement);
    const n = e.code === 'ArrowDown' ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length;
    btns[n].focus();
    GH.Audio.sfx('select');
    e.preventDefault();
  });

  const Menus = {
    init() { root = document.getElementById('screens'); },
    close, screen, btn,
    get open() { return root.classList.contains('on'); },

    /* ---------------- MAIN MENU ---------------- */
    main() {
      GH.Game.toMenu();
      GH.Evolution.applyAccent();
      const save = GH.Save.data;
      const has = GH.Save.hasProgress();
      const hasResults = Object.keys(save.challenges).length > 0;
      const unlocked = save.unlocked;
      const nextName = GH.Levels.meta[Math.min(unlocked, 5) - 1].name;
      const retake = unlocked >= 5 && save.analysis && !save.webRestored;   // failed final assessment: train, then retake
      screen([
        h('div', { class: 'menu-wrap' }, [
          h('div', {}, [
            h('h1', { class: 'menu-title' }, [h('span', { class: 't1 glitch-text', 'data-text': 'GLITCH:', text: 'GLITCH:' }), h('span', { class: 't2', text: 'THE HUMAN.exe' })]),
            h('p', { class: 'menu-tag', text: 'AI IS YOUR TOOL, NOT YOUR BRAIN.' }),
            h('p', { class: 'menu-tag2', text: 'THINK · LEARN · CREATE · QUESTION' }),
            GH.HUD.meterEl('menu-int'),
            h('div', { class: 'menu-ping', html: pingNow('idle') }),
            h('p', { class: 'menu-form', style: { '--fc': GH.Evolution.form().color }, text: `◆ ${GH.Evolution.form().name} · ${GH.Evolution.count()}/5 FORMS` }),
          ]),
          h('div', {}, [
            h('div', { class: 'menu-list' }, [
              has ? btn(retake ? `⟲ RETAKE FINAL ASSESSMENT · BEST ${save.assessment.best}/100` : `▶ CONTINUE · ${nextName}`, () => GH.Game.continueGame()) : null,
              btn(has ? '✦ NEW GAME' : '▶ NEW GAME', () => Menus.confirmNew()),
              btn('☰ LEVEL SELECT', () => Menus.levelSelect()),
              btn(`✦ EVOLUTION GALLERY · ${GH.Evolution.count()}/5`, () => GH.Evolve.gallery(() => Menus.main())),
              btn('◉ DOSSIER: PING & CONTROLS', () => Menus.dossier(false)),
              hasResults ? btn(save.analysis ? `▤ ANALYSIS RESULTS · ${save.analysis.total}/100` : '▤ ANALYSIS (IN PROGRESS)', () => GH.Dashboard.show()) : null,
              btn('⚙ SETTINGS', () => Menus.settings(() => Menus.main())),
              btn('⟲ REPLAY INTRO', () => { close(); GH.Game.replayIntro(); }),
              btn('⌂ VIEW ORIGINAL WEBSITE', () => { close(); GH.Game.viewSite(); }),
            ]),
            h('p', { class: 'menu-foot', html: 'A DOM-based platformer: every platform, ladder, door and portal is a real HTML element.<br>Nuit de l\'Info · Educational game-based assessment, not an IQ test.' }),
          ]),
        ]),
      ]);
      GH.Audio.music('menu');
    },

    confirmNew() {
      if (!GH.Save.hasProgress()) { GH.Save.newRun(); Menus.dossier(true); return; }
      screen([
        h('h2', { class: 'scr-title', text: 'START A NEW GAME?' }),
        h('p', { class: 'scr-sub', text: 'Your current progress, scores and ending will be reset. Settings are kept.' }),
        h('div', { class: 'scr-actions' }, [
          btn('YES, NEW GAME', () => { GH.Save.newRun(); Menus.dossier(true); }, 'danger'),
          btn('CANCEL', () => Menus.main()),
        ]),
      ]);
    },

    /* ---------------- LEVEL SELECT ---------------- */
    levelSelect() {
      const save = GH.Save.data;
      const cards = GH.Levels.meta.map((m, i) => {
        const locked = i < 4 ? i + 1 > save.unlocked : !GH.Game.analysisReady();
        const done = save.completed[m.id];
        const st = save.levelStats[m.id];
        const card = h('button', { class: 'level-card', type: 'button', disabled: locked, style: { '--lc': m.color } }, [
          h('span', { class: 'lc-num', text: i < 4 ? `SECTOR ${i + 1}` : 'FINAL STAGE' }),
          h('span', { class: 'lc-name', text: m.name }),
          h('span', { class: 'lc-cat', text: m.cat }),
          h('span', { class: 'lc-status', text: locked ? (i < 4 ? '🔒 LOCKED' : '🔒 COMPLETE ALL 4 SECTORS') : i === 4 ? (save.analysis ? (save.webRestored ? `✓ ${save.analysis.total}/100 · WEB RESTORED · ANALYSE AGAIN` : `${save.analysis.total}/100 · NOT READY YET · RETAKE`) : '▶ READY') : done ? `✓ COMPLETE${st ? ' · ' + GH.util.fmtTime(st.time) : ''}` : '▶ AVAILABLE' }),
          h('span', { class: 'lc-int', text: i < 4 ? `WEB INTEGRITY ${GH.Integrity.levelValue(m.id)}/25%` : `WEB INTEGRITY ${GH.Integrity.value()}%` }),
          i < 4 ? h('span', { class: 'lc-evo' + (GH.Evolution.unlocked(i + 1) ? ' got' : ''), style: { '--fc': GH.Evolution.FORMS[i + 1].color } }, [
            h('span', { class: 'lc-evo-fig', html: GH.Sprites.pingFigure(i + 1, 'idle', GH.Evolution.unlocked(i + 1) ? '' : 'locked') }),
            h('span', { html: `EVOLUTION ▸ <b>${GH.Evolution.FORMS[i + 1].name}</b>${GH.Evolution.unlocked(i + 1) ? ' ✓' : ''}` }),
          ]) : h('span', { class: 'lc-evo final', html: `<span class="lc-evo-fig">${pingNow('idle')}</span><span>PING · <b>${GH.Evolution.form().name}</b></span>` }),
        ]);
        card.style.setProperty('--lc', m.color);
        card.addEventListener('click', () => { GH.Audio.sfx('confirm'); close(); if (i < 4) GH.Game.startLevel(i); else GH.Game.startAnalysis(); });
        return card;
      });
      screen([
        h('h2', { class: 'scr-title', text: 'LEVEL SELECT' }),
        h('p', { class: 'scr-sub', text: 'Complete a sector to unlock the next one. Replaying a sector replaces its scores, and lets you restore any area left corrupted.' }),
        h('div', { class: 'level-grid' }, cards),
        h('div', { class: 'scr-actions' }, [btn('◀ BACK', () => Menus.main())]),
      ]);
    },

    /* ---------------- DOSSIER (character introduction + controls) ---------------- */
    dossier(startAfter, onBack) {
      const back = onBack || (() => Menus.main());
      screen([
        h('h2', { class: 'scr-title', text: 'DOSSIER: PING' }),
        h('p', { class: 'scr-sub', text: 'STATUS: INDEPENDENT THINKING DETECTED · MISSION: RESTORE HUMAN INTELLIGENCE' }),
        h('div', { class: 'dossier' }, [
          h('div', { class: 'ping-big', html: pingNow('idle') }),
          h('div', {}, [
            h('p', { style: { margin: '0 0 14px', lineHeight: '1.6', fontSize: '13px', color: '#c9d2ff' }, html: 'A small penguin with a big habit: <b>asking questions</b>. Curious, brave, a bit of a joker, and the last mind in CYBER-ICE that still checks what CORE says. Armed with a hacker headset and a talent for bending the DOM. <b>Every world he restores makes him evolve</b>: five forms, from INITIAL to ULTIMATE (see the Evolution Gallery).' }),
            h('table', { class: 'controls-table' }, [h('tbody', { html: `
              <tr><td><kbd>A</kbd><kbd>D</kbd> / <kbd>◀</kbd><kbd>▶</kbd></td><td>Move (keep moving to run)</td></tr>
              <tr><td><kbd>SPACE</kbd></td><td>Jump · press again in mid-air to <b>double jump</b></td></tr>
              <tr><td><kbd>W</kbd>/<kbd>▲</kbd> · <kbd>ENTER</kbd></td><td>Climb ladders · enter portals · open terminals</td></tr>
              <tr><td><kbd>J</kbd></td><td><b>HTML SMASH</b>: attack enemies, break &lt;p&gt; walls, press &lt;button&gt;s</td></tr>
              <tr><td><kbd>E</kbd></td><td><b>DOM SHIFT</b>: move glowing elements (or click them)</td></tr>
              <tr><td><kbd>Q</kbd></td><td><b>TIME FREEZE</b>: stop enemies, moving platforms, lasers (unlocked in Sector 2)</td></tr>
              <tr><td><kbd>SHIFT</kbd></td><td><b>GLITCH DASH</b>: dash through firewalls (unlocked in Sector 3)</td></tr>
              <tr><td><kbd>R</kbd></td><td><b>LIVE WEB REPAIR</b>: show / hide the mini website you are rebuilding</td></tr>
              <tr><td><kbd>ESC</kbd></td><td>Pause / resume</td></tr>` })]),
            h('div', { class: 'elem-map', html: `
              <div><code>&lt;div&gt;</code> platforms, lifts</div><div><code>&lt;button&gt;</code> switches</div>
              <div><code>&lt;ul&gt;/&lt;li&gt;</code> ladders</div><div><code>&lt;p&gt;</code> breakable walls</div>
              <div><code>&lt;a&gt;</code> portals</div><div><code>&lt;span&gt;</code> fish &amp; data cores</div>
              <div><code>&lt;form&gt;</code> IT challenges</div><div><code>&lt;input&gt;</code> elevator controls</div>
              <div><code>&lt;article&gt;</code> doors</div><div><code>&lt;header&gt;</code> signs · <code>&lt;footer&gt;</code> hidden paths</div>` }),
          ]),
        ]),
        h('div', { class: 'scr-actions' }, [
          startAfter ? btn('▶ START MISSION', () => { close(); GH.Game.startLevel(0); }) : null,
          btn('◀ BACK', () => back()),
        ]),
      ]);
    },

    /* ---------------- SETTINGS ---------------- */
    settings(onBack) {
      const s = GH.Save.data.settings;
      const apply = () => { GH.Audio.setSettings(s); GH.Save.write(); GH.Game.applySettings(); };
      const check = (label, key) => {
        const id = 'set-' + key;
        const inp = h('input', { type: 'checkbox', id });
        inp.checked = !!s[key];
        inp.addEventListener('change', () => { s[key] = inp.checked; apply(); GH.Audio.sfx('select'); });
        return h('div', { class: 'setting' }, [h('label', { for: id, text: label }), inp]);
      };
      const range = (label, key) => {
        const id = 'set-' + key;
        const inp = h('input', { type: 'range', id, min: 0, max: 100, value: Math.round(s[key] * 100) });
        inp.addEventListener('input', () => { s[key] = inp.value / 100; apply(); });
        inp.addEventListener('change', () => GH.Audio.sfx('collect'));
        return h('div', { class: 'setting' }, [h('label', { for: id, text: label }), inp]);
      };
      const touchSel = h('select', { id: 'set-touch', style: { background: '#0a0f22', color: '#fff', border: '1px solid #3cf2ff', padding: '4px', font: 'inherit' } }, ['auto', 'on', 'off'].map((v) => { const o = h('option', { value: v, text: v.toUpperCase() }); if (s.touch === v) o.selected = true; return o; }));
      touchSel.addEventListener('change', () => { s.touch = touchSel.value; apply(); });
      screen([
        h('h2', { class: 'scr-title', text: 'SETTINGS' }),
        h('p', { class: 'scr-sub', text: 'Saved automatically on this device.' }),
        h('div', { class: 'settings-list' }, [
          check('Sound effects', 'sound'),
          check('Music', 'music'),
          range('Master volume', 'master'),
          range('Music volume', 'musicVol'),
          range('Effects volume', 'sfxVol'),
          check('Reduced motion (less shake, glitch & flashes)', 'reduceMotion'),
          h('div', { class: 'setting' }, [h('label', { for: 'set-touch', text: 'Touch controls' }), touchSel]),
        ]),
        h('div', { class: 'scr-actions' }, [
          btn('◀ BACK', () => onBack()),
          btn('RESET ALL PROGRESS', () => Menus.confirmReset(() => Menus.settings(onBack)), 'danger small'),
        ]),
      ]);
    },

    confirmReset(onBack) {
      screen([
        h('h2', { class: 'scr-title', text: 'RESET PROGRESS?' }),
        h('p', { class: 'scr-sub', text: 'Deletes unlocked levels, scores, achievements and endings from this browser.' }),
        h('div', { class: 'scr-actions' }, [btn('DELETE PROGRESS', () => { GH.Save.resetProgress(); GH.HUD.toast('Progress reset.'); Menus.main(); }, 'danger'), btn('CANCEL', onBack)]),
      ]);
    },

    /* ---------------- PAUSE ---------------- */
    pause() {
      screen([
        h('h2', { class: 'scr-title', text: 'PAUSED' }),
        h('p', { class: 'scr-sub', text: GH.World.def ? GH.World.def.name + ' · ' + (GH.Game.objectiveText || '') : '' }),
        h('div', { class: 'menu-list', style: { maxWidth: '420px' } }, [
          btn('▶ RESUME', () => GH.Game.togglePause()),
          GH.World.def ? btn('⟲ RESTART SECTOR', () => { close(); GH.Game.startLevel(GH.World.def.index); }) : null,
          btn('◉ CONTROLS', () => Menus.dossier(false, () => Menus.pause())),
          btn('✦ EVOLUTION GALLERY', () => GH.Evolve.gallery(() => Menus.pause())),
          btn('⚙ SETTINGS', () => Menus.settings(() => Menus.pause())),
          btn('⌂ QUIT TO MENU', () => { close(); Menus.main(); }, 'danger'),
        ]),
      ], { transparent: true });
    },

    /* ---------------- LEVEL COMPLETE ---------------- */
    levelComplete(def, st, evo, onNext) {
      if (typeof evo === 'function') { onNext = evo; evo = -1; }
      const form = GH.Evolution.FORMS.findIndex((f) => f.level === def.id);
      const recs = GH.Save.data.challenges[def.id] || [];
      const correct = recs.filter((r) => r.correct).length, first = recs.filter((r) => r.firstTry).length;
      const lv = GH.Integrity.levelValue(def.id), tot = GH.Integrity.value();
      const coreLocked = def.id + ':core' === GH.Integrity.ASSESS_NODE && !GH.Integrity.has(GH.Integrity.ASSESS_NODE);
      const s = screen([
        h('div', { class: 'summary', style: { '--lc': def.color } }, [
          h('div', { class: 'sum-head' }, [
            h('div', {}, [
              h('p', { class: 'scr-sub', style: { margin: 0, color: def.color }, text: `SECTOR ${def.index + 1} RESTORED` }),
              h('h2', { class: 'scr-title', text: def.name }),
              form > 0 ? h('p', { class: 'sum-evo', style: { '--fc': GH.Evolution.FORMS[form].color }, text: evo > 0 ? `✦ PING EVOLVED · ${GH.Evolution.FORMS[form].name}` : `✦ ${GH.Evolution.FORMS[form].name} UNLOCKED` }) : null,
            ]),
            h('div', { class: 'sum-ping', html: GH.Sprites.pingFigure(GH.Evolution.current(), 'victory') }),
          ]),
          h('dl', {}, [
            h('dt', { text: 'Time (par ' + GH.util.fmtTime(def.par) + ')' }), h('dd', { text: GH.util.fmtTime(st.time) + (st.time <= def.par ? ' ✓' : '') }),
            h('dt', { text: 'Terminals solved / first try' }), h('dd', { text: `${correct}/${recs.length} · ${first}` }),
            h('dt', { text: 'Clues used' }), h('dd', { text: String(recs.filter((r) => r.hint).length) }),
            h('dt', { text: 'CORE consulted' }), h('dd', { text: String(recs.filter((r) => r.askedCore && !r.coreClaim).length) }),
            h('dt', { text: 'Deaths' }), h('dd', { text: String(st.deaths) }),
            h('dt', { text: 'Data fish' }), h('dd', { text: `${st.fish}/${st.fishTotal}` }),
            h('dt', { text: 'Data cores (secrets)' }), h('dd', { text: `${st.cores}/${st.coresTotal}` }),
            h('dt', { text: 'Enemies deleted' }), h('dd', { text: String(st.kills) }),
            h('dt', { text: 'Web integrity (sector / total)' }), h('dd', { class: 'int-dd', text: `${lv}/25% · ${tot}%` }),
          ]),
          lv < (coreLocked ? 20 : 25) ? h('p', { class: 'int-note', text: 'A terminal whose solution was revealed leaves its area corrupted. Replay this sector and solve it yourself to restore it.' }) : null,
          coreLocked ? h('p', { class: 'int-note core', text: `The last 5% (the CORE system) is restored only by the final assessment: score above ${GH.Integrity.PASS_MARK}/100 to restore the whole website.` }) : null,
          h('div', { class: 'scr-actions' }, [
            btn(def.index < 3 ? '▶ NEXT SECTOR' : GH.Save.data.analysis ? '▶ RETAKE FINAL ASSESSMENT' : '▶ FINAL STAGE: HUMAN INTELLIGENCE ANALYSIS', onNext),
            btn('☰ LEVEL SELECT', () => Menus.levelSelect()),
            btn('⌂ MENU', () => Menus.main()),
          ]),
        ]),
      ]);
      s.querySelector('.summary').style.setProperty('--lc', def.color);
    },

    /* ------------- FINAL STAGE: HUMAN INTELLIGENCE ANALYSIS -------------
       A terminal-style scan that reads the player's REAL data aloud, line by
       line, before the ending. Skippable (button, Enter, Space or Esc). */
    analysisScan(res) {
      const st = res.stats;
      const n = (v, d = 0) => (v == null ? '—' : (+v).toFixed(d));
      const lines = [
        ['SESSION DATA', `${st.sectors} sectors · ${GH.util.fmtTime(st.playTime)} played`],
        ['ANSWERS ANALYSED', `${st.challenges} · ${st.correct} correct · ${st.firstTry} first try`],
        ['ATTEMPTS / CLUES', `${n(st.avgAttempts, 1)} attempts per terminal · ${st.hints} clue${st.hints === 1 ? '' : 's'}`],
        ['RESPONSE TIME', st.avgTime == null ? '—' : `${n(st.avgTime)} s average · fastest ${n(st.fastest)} s`],
        ['CORE CONSULTATIONS', `${st.coreAsked} asked · ${st.verified} verified · ${st.blindFollow} followed blindly`],
        ['INDEPENDENT DECISIONS', `${st.decisionsGood}/${st.decisionsTotal} made against bad advice or bait`],
        ['PERFORMANCE', `${st.deaths} crash${st.deaths === 1 ? '' : 'es'} · ${st.cores}/${st.coresTotal} data cores · ${st.fish}/${st.fishTotal} fish`],
        ['WEB INTEGRITY', `${GH.Integrity.value()}% restored${GH.Integrity.complete() ? ' · the web is back' : ` · full restoration needs a score above ${GH.Integrity.PASS_MARK}`}`],
        ...res.skills.map((s) => [s.name.toUpperCase(), `${s.points} / 20`]),
      ];
      const list = h('ol', { class: 'scan-log', 'aria-live': 'polite' });
      const bar = h('i');
      const verdict = h('div', { class: 'scan-verdict' });
      const skip = h('button', { class: 'btn-game small', type: 'button', text: 'SKIP ▸' });
      screen([h('div', { class: 'scan' }, [
        h('div', { class: 'scan-head' }, [
          h('div', { class: 'scan-eye', html: GH.Sprites.coreEye() }),
          h('div', {}, [
            h('p', { class: 'scan-kicker', text: 'FINAL STAGE' }),
            h('h2', { class: 'scr-title glitch-text', 'data-text': 'HUMAN INTELLIGENCE ANALYSIS', text: 'HUMAN INTELLIGENCE ANALYSIS' }),
            h('p', { class: 'scr-sub', text: 'CORE is reading every answer, attempt, clue, response time and decision you made.' }),
          ]),
          h('div', { class: 'scan-ping', html: pingNow('idle') }),
        ]),
        h('div', { class: 'scan-bar', role: 'progressbar', 'aria-label': 'Analysis progress' }, [bar]),
        list, verdict,
        h('div', { class: 'scr-actions', style: { justifyContent: 'flex-end' } }, [skip]),
      ])]);
      GH.Audio.music('ai');
      return new Promise((resolve) => {
        let skipped = false, done = false;
        const showLine = ([k, v], i) => {
          const isSkill = i >= lines.length - res.skills.length;
          list.appendChild(h('li', { class: isSkill ? 'skill' : '' }, [h('span', { class: 'k', text: k }), h('span', { class: 'dots' }), h('span', { class: 'v', text: v })]));
          bar.style.width = Math.round(((i + 1) / lines.length) * 100) + '%';
        };
        const finish = async () => {
          if (done) return; done = true;
          document.removeEventListener('keydown', onKey, true);
          while (list.children.length < lines.length) showLine(lines[list.children.length], list.children.length);
          verdict.innerHTML = `<span>CLASSIFICATION</span><b style="color:${res.cls.color}">${escape(res.cls.name)}</b><em>${res.total} / 100</em>`;
          verdict.classList.add('on');
          GH.Audio.sfx('victory');
          skip.textContent = 'CONTINUE ▸';
          skip.onclick = () => { GH.Audio.sfx('confirm'); resolve(); };
          document.addEventListener('keydown', function go(e) { if (['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); document.removeEventListener('keydown', go, true); resolve(); } }, true);
          skip.focus({ preventScroll: true });
        };
        const onKey = (e) => { if (['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); skipped = true; finish(); } };
        document.addEventListener('keydown', onKey, true);
        skip.onclick = () => { skipped = true; finish(); };
        (async () => {
          await wait(700);
          for (let i = 0; i < lines.length && !skipped; i++) {
            showLine(lines[i], i);
            GH.Audio.sfx('select');
            await wait(i < lines.length - res.skills.length ? 480 : 360);
          }
          if (!skipped) { await wait(300); finish(); }
        })();
      });
    },

    /* ---------------- ENDINGS (decided by the analysis) ---------------- */
    ending(kind, onResults, res, extra) {
      const E = {
        lost: { label: 'ENDING 1 / 3', title: 'LOST HUMANITY', color: '#ff3d6e',
          text: 'The analysis is clear: this time, CORE did most of the thinking. The digital world stays dependent on AI. People still ask CORE everything… and still understand nothing.<br><br><i>But every mind can learn again. Play once more, and this time, question everything.</i>',
          art: `<div class="end-ping lost">${pingNow('defeat')}</div><div style="width:90px;height:90px;align-self:center">${GH.Sprites.coreEye().replace('class="core-eye"', 'class="core-eye" style="width:90px;height:90px"')}</div>` },
        balanced: { label: 'ENDING 2 / 3', title: 'BALANCED FUTURE', color: '#3ee6ff',
          text: 'The analysis shows a mind that uses AI without surrendering to it. Humans and AI find a balance: people use AI, but they verify what it says, understand what it builds and keep the final decision for themselves.',
          art: `<div class="end-ping">${pingNow('idle')}</div><div style="width:90px;height:90px;align-self:center">${GH.Sprites.coreEye().replace('class="core-eye"', 'class="core-eye" style="width:90px;height:90px;filter:hue-rotate(160deg)"')}</div>` },
        human: { label: 'ENDING 3 / 3', title: 'HUMAN INTELLIGENCE', color: '#ffb347',
          text: 'The analysis finds strong independent thinking, real problem solving and responsible use of AI. PING frees humanity: people learn, build, question and create again. CORE becomes what it should always have been: a tool that supports people, not one that replaces them.',
          art: `<div class="end-ping hero">${pingNow('victory')}</div>` },
      }[kind];
      const s = screen([h('div', { class: 'ending', style: { '--end-c': E.color } }, [
        h('div', { class: 'end-art', html: E.art }),
        h('div', { class: 'end-label', text: E.label }),
        h('h2', { text: E.title }),
        res ? h('p', { class: 'end-score', html: `<b>${res.total}/100</b> · ${escape(res.cls.name)}` }) : null,
        h('p', { class: 'end-web ' + (GH.Save.data.webRestored ? 'ok' : 'bad'), text: GH.Save.data.webRestored
          ? '✓ THE ORIGINAL WEBSITE IS FULLY RESTORED · WEB INTEGRITY 100%'
          : `✕ THE ORIGINAL WEBSITE IS NOT FULLY RESTORED · WEB INTEGRITY ${GH.Integrity.value()}% · score above ${GH.Integrity.PASS_MARK} to restore it` }),
        h('p', { html: E.text }),
        h('div', { class: 'final-message' }, [h('div', { class: 'fm1', text: 'AI IS YOUR TOOL, NOT YOUR BRAIN.' }), h('div', { class: 'fm2', text: 'THINK. LEARN. CREATE. QUESTION.' })]),
        h('div', { class: 'scr-actions', style: { justifyContent: 'center' } }, [extra ? btn(extra[0], extra[1]) : null, btn('▤ VIEW FULL ANALYSIS', onResults), btn('⌂ MENU', () => Menus.main())]),
      ])]);
      s.querySelector('.ending').style.setProperty('--end-c', E.color);
      GH.Audio.music(kind === 'lost' ? 'dark' : 'ending');
      GH.Audio.sfx(kind === 'lost' ? 'defeat' : 'victory');
    },
  };

  GH.Menus = Menus;
})();
