/* =====================================================================
   dashboard.js — Results of the final HUMAN INTELLIGENCE ANALYSIS:
   hero score ring, single-series radar, per-skill bars (labelled, with
   hover tooltips), session statistics, learning progress per sector,
   strengths, areas to improve, personalised recommendations,
   achievements, the scoring formula and a shareable text summary.
   Everything is read from GH.Scoring.compute(): no second scoring path.
   ===================================================================== */
(function () {
  'use strict';
  const { h, escape } = GH.util;

  const ENDING_NAMES = { lost: ['LOST HUMANITY', '#ff3d6e'], balanced: ['BALANCED FUTURE', '#3ee6ff'], human: ['HUMAN INTELLIGENCE', '#ffb347'] };
  const pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%');

  function ring(total, color) {
    const r = 92, c = 2 * Math.PI * r, off = c * (1 - total / 100);
    return `<svg class="score-ring" viewBox="0 0 220 220" role="img" aria-label="Overall score ${total} out of 100">
      <circle cx="110" cy="110" r="${r}" fill="none" stroke="rgba(191,239,255,.12)" stroke-width="12"/>
      <circle class="ring-val" cx="110" cy="110" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"
        stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" transform="rotate(-90 110 110)" style="transition:stroke-dashoffset 1.6s cubic-bezier(.2,.9,.2,1)" data-off="${off.toFixed(1)}"/>
      <text x="110" y="112" text-anchor="middle" font-family="Segoe UI, sans-serif" font-weight="900" font-size="58" fill="#efefef">${total}</text>
      <text x="110" y="142" text-anchor="middle" font-family="Consolas, monospace" font-size="12" fill="#9c9c9c" letter-spacing="3">/ 100 POINTS</text>
    </svg>`;
  }

  /** One series (the player) on five axes: single hue, axes named in text. */
  function radar(skills) {
    const cx = 150, cy = 140, R = 100, n = skills.length;
    const pt = (i, v) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
    let grid = '';
    [0.25, 0.5, 0.75, 1].forEach((k) => { grid += `<polygon points="${skills.map((_, i) => pt(i, k).join(',')).join(' ')}" fill="none" stroke="#2a3150" stroke-width="1"/>`; });
    const axes = skills.map((s, i) => { const [x, y] = pt(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#2a3150"/>`; }).join('');
    const labels = skills.map((s, i) => { const [x, y] = pt(i, 1.2); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-family="Consolas, monospace" font-size="10" fill="#c9d2ff">${escape(s.name.split(' ')[0])}</text>`; }).join('');
    const poly = skills.map((s, i) => pt(i, Math.max(0.02, s.value)).join(',')).join(' ');
    const dots = skills.map((s, i) => { const [x, y] = pt(i, Math.max(0.02, s.value)); return `<circle cx="${x}" cy="${y}" r="5" fill="#3ee6ff" stroke="#08091a" stroke-width="2"><title>${escape(s.name)}: ${s.points}/20</title></circle>`; }).join('');
    return `<svg class="radar" viewBox="0 0 300 290" role="img" aria-label="Skill profile radar chart">${grid}${axes}
      <polygon points="${poly}" fill="rgba(62,230,255,.18)" stroke="#3ee6ff" stroke-width="2" stroke-linejoin="round"/>${dots}${labels}</svg>`;
  }

  /** Stat tile: one number, one label, one optional context line. */
  function tile(value, label, sub) {
    return h('div', { class: 'stat-tile' }, [h('b', { text: value }), h('span', { text: label }), sub ? h('small', { text: sub }) : null]);
  }

  /** Learning progress: one bar per sector (terminal score %), labelled directly. */
  function progressChart(sectors) {
    return h('div', { class: 'prog-chart', role: 'img', 'aria-label': 'Terminal score per sector: ' + sectors.map((x) => `${x.short} ${x.score == null ? 'not played' : pct(x.score)}`).join(', ') },
      sectors.map((x) => {
        const v = x.score == null ? 0 : x.score;
        const meta = x.time == null ? 'not played' : `${GH.util.fmtTime(x.time)}${x.par && x.time <= x.par ? ' ✓ par' : ''} · ${x.deaths} crash${x.deaths === 1 ? '' : 'es'}`;
        return h('div', { class: 'prog-col' + (x.score == null ? ' empty' : ''), title: `${x.name}: ${x.score == null ? 'not played' : pct(x.score) + ' terminal score, ' + x.firstTry + '/' + x.count + ' first try'}` }, [
          h('span', { class: 'prog-val', text: x.score == null ? '—' : pct(x.score) }),
          h('div', { class: 'prog-track' }, [h('i', { 'data-h': (v * 100).toFixed(1) + '%' })]),
          h('span', { class: 'prog-name', text: x.short }),
          h('small', { text: meta }),
        ]);
      }));
  }

  const Dashboard = {
    show() {
      const save = GH.Save.data;
      const res = GH.Scoring.compute(save);
      const st = res.stats;
      const final = !!(save.completed.analysis && save.ending);
      const end = final ? ENDING_NAMES[save.ending] : null;
      const root = document.getElementById('screens');
      root.innerHTML = '';

      const bars = res.skills.map((s) => {
        const row = h('div', { class: 'skill-row', title: `${s.name}: ${s.points} / 20 (${Math.round(s.value * 100)}%)` }, [
          h('span', { text: s.name }),
          h('div', { class: 'bar', role: 'img', 'aria-label': `${s.name} ${s.points} of 20` }, [h('i', { 'data-w': (s.value * 100).toFixed(1) + '%' })]),
          h('span', { class: 'val', text: s.played ? `${s.points}/20` : '—' }),
          h('span', { class: 'detail', text: s.detail }),
        ]);
        row.style.setProperty('--sk-c', s.color);
        return row;
      });

      const shareText = () => [
        'GLITCH: THE HUMAN.exe · Human Intelligence Analysis',
        `Score: ${res.total}/100 · ${res.cls.name}`,
        ...res.skills.map((s) => `${s.name}: ${s.points}/20`),
        `${st.correct}/${st.challenges} answers correct · ${st.firstTry} first try · ${st.hints} clues · ${st.avgTime == null ? '—' : Math.round(st.avgTime) + ' s'} avg response`,
        end ? `Ending: ${end[0]}` : '',
        `Web integrity restored: ${GH.Integrity.value()}%${save.webRestored ? ' · website fully restored' : ''}`,
        'AI IS YOUR TOOL, NOT YOUR BRAIN.',
      ].filter(Boolean).join('\n');

      const copyBtn = h('button', { class: 'btn-game small', type: 'button', text: '⧉ COPY RESULTS' });
      copyBtn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(shareText()); copyBtn.textContent = '✓ COPIED'; }
        catch (e) {
          const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }); ta.value = shareText(); document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); copyBtn.textContent = '✓ COPIED'; } catch (e2) { copyBtn.textContent = 'COPY FAILED'; }
          ta.remove();
        }
      });

      const s = h('div', { class: 'screen', role: 'dialog', 'aria-label': 'Human intelligence analysis results' }, [h('div', { class: 'dash' }, [
        h('div', { class: 'dash-head', style: { '--end-c': end ? end[1] : '#3ee6ff' } }, [
          h('div', {}, [
            h('div', { class: 'ending-name', text: final ? `FINAL STAGE · ENDING: ${end[0]}${save.analysis && save.analysis.date ? ' · ' + save.analysis.date : ''}` : 'ANALYSIS IN PROGRESS · COMPLETE ALL 4 SECTORS FOR THE FINAL RESULT' }),
            h('h2', { text: 'HUMAN INTELLIGENCE ANALYSIS' }),
            GH.HUD.meterEl('dash-int'),
            final ? h('p', { class: 'end-web ' + (save.webRestored ? 'ok' : 'bad'), text: save.webRestored
              ? `✓ WEBSITE FULLY RESTORED · best final assessment ${save.assessment.best}/100`
              : `✕ HUMAN INTELLIGENCE IS NOT READY YET · ${save.assessment.attempts} attempt${save.assessment.attempts === 1 ? '' : 's'}, best ${save.assessment.best}/100 · a score above ${GH.Integrity.PASS_MARK} restores the website` }) : null,
          ]),
          h('div', { class: 'scr-actions', style: { marginTop: 0 } }, [copyBtn, h('button', { class: 'btn-game small', type: 'button', text: '⌂ MENU', onclick: () => GH.Menus.main() })]),
        ]),
        h('div', { class: 'dash-grid' }, [
          h('div', { class: 'dash-card' }, [
            h('h3', { text: 'OVERALL' }),
            h('div', { html: ring(res.total, res.cls.color) }),
            h('div', { class: 'score-class', style: { '--class-c': res.cls.color }, text: res.cls.name }),
            h('div', { html: radar(res.skills) }),
          ]),
          h('div', { class: 'dash-card' }, [
            h('h3', { text: 'FIVE SKILLS · 20 POINTS EACH' }),
            ...bars,
            h('div', { class: 'dash-formula', html: `
              <b>How it is scored</b>: each terminal earns <code>1.00</code> (first try), <code>0.60</code> (2nd), <code>0.35</code> (3rd), <code>0</code> (revealed), ×<code>0.9</code> if a clue was used.
              Cybersecurity adds your portal choice (15%). AI Independence = 60% evaluations of CORE's answers + 40% how you <i>used</i> CORE: following verified correct advice and rejecting wrong advice both score; following wrong advice blindly scores 0.
              Problem Solving = 30% time vs par + 20% survival + 20% first-try rate + 15% exploration + 15% response time (full up to 45 s per terminal, never below 50%).` }),
          ]),
        ]),
        h('div', { class: 'dash-card', style: { marginTop: '22px' } }, [
          h('h3', { text: 'SESSION STATISTICS' }),
          h('div', { class: 'stat-grid' }, [
            tile(`${st.correct}/${st.challenges}`, 'answers correct', `${st.challenges} analysed`),
            tile(st.challenges ? pct(st.firstTry / st.challenges) : '—', 'first-try accuracy', `${st.firstTry} first try`),
            tile(st.avgAttempts == null ? '—' : st.avgAttempts.toFixed(1), 'attempts per terminal', 'lower is better'),
            tile(String(st.hints), 'clues used', st.challenges ? `${pct(st.hints / st.challenges)} of terminals` : null),
            tile(st.avgTime == null ? '—' : Math.round(st.avgTime) + ' s', 'avg response time', st.fastest == null ? null : `fastest ${st.fastest} s · slowest ${st.slowest} s`),
            tile(`${st.verified}/${st.coreAsked}`, 'CORE answers verified', `${st.blindFollow} followed blindly · ${st.rejectedWrong} wrong ones rejected`),
            tile(`${st.decisionsGood}/${st.decisionsTotal}`, 'independent decisions', 'bridge & portal choices'),
            tile(GH.util.fmtTime(st.playTime), 'play time', `${st.deaths} crash${st.deaths === 1 ? '' : 'es'} · ${st.cores}/${st.coresTotal} data cores`),
          ]),
        ]),
        h('div', { class: 'dash-cols' }, [
          h('div', { class: 'dash-card' }, [
            h('h3', { text: 'LEARNING PROGRESS · TERMINAL SCORE PER SECTOR' }),
            progressChart(res.progress.sectors),
            h('ul', { class: 'dash-list insights' }, res.progress.insights.map((t) => h('li', { text: t }))),
          ]),
          h('div', { class: 'dash-card' }, [
            h('h3', { text: 'PERSONALISED RECOMMENDATIONS' }),
            h('ol', { class: 'recs' }, res.recommendations.map((r) => h('li', {}, [h('b', { text: r.title }), h('span', { text: r.text })]))),
          ]),
        ]),
        h('div', { class: 'dash-cols' }, [
          h('div', { class: 'dash-card' }, [h('h3', { text: 'STRENGTHS' }), h('ul', { class: 'dash-list' }, (res.strengths.length ? res.strengths : ['Keep playing to reveal your strengths.']).map((t) => h('li', { class: 'good', text: t })))]),
          h('div', { class: 'dash-card' }, [h('h3', { text: 'AREAS TO IMPROVE' }), h('ul', { class: 'dash-list' }, (res.weak.length ? res.weak : ['Nothing major. Try a harder run with no clues!']).map((t) => h('li', { class: 'weak', text: t })))]),
        ]),
        h('div', { class: 'dash-card', style: { marginTop: '22px' } }, [
          h('h3', { text: `ACHIEVEMENTS · ${res.achievements.filter((a) => a.got).length}/${res.achievements.length}` }),
          h('div', { class: 'ach-grid' }, res.achievements.map((a) => h('div', { class: 'ach' + (a.got ? ' got' : '') }, [h('b', { text: (a.got ? '★ ' : '☆ ') + a.name }), document.createTextNode(a.desc)]))),
        ]),
        h('div', { class: 'final-message' }, [
          h('div', { class: 'fm1', text: 'AI IS YOUR TOOL, NOT YOUR BRAIN.' }),
          h('div', { class: 'fm2', text: 'THINK. LEARN. CREATE. QUESTION.' }),
          h('p', { class: 'fm3', text: 'The best results here came from asking, checking and deciding for yourself, not from refusing help. Use AI to go further, never to stop thinking.' }),
        ]),
        h('p', { class: 'dash-note', text: `This is an educational, game-based assessment of ${res.challengeCount} challenges and your in-game decisions. It is NOT a scientifically validated IQ or aptitude test. Scores reflect this play session only.` }),
      ])]);
      root.appendChild(s);
      root.classList.add('on');
      // animate bars, columns and ring after insertion
      requestAnimationFrame(() => requestAnimationFrame(() => {
        s.querySelectorAll('.skill-row .bar i').forEach((i) => (i.style.width = i.dataset.w));
        s.querySelectorAll('.prog-track i').forEach((i) => (i.style.height = i.dataset.h));
        const rv = s.querySelector('.ring-val'); if (rv) rv.style.strokeDashoffset = rv.dataset.off;
      }));
      setTimeout(() => copyBtn.focus({ preventScroll: true }), 50);
    },
  };

  GH.Dashboard = Dashboard;
})();
