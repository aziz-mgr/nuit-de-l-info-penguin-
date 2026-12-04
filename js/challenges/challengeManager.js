/* =====================================================================
   challengeManager.js — Turns a world <form class="terminal"> into a
   live challenge. The SAME form element is lifted out of the level into
   the modal layer, filled with real <input type="radio"> controls,
   then put back in the world (marked SOLVED) when done.

   Tracks per challenge: attempts, hints, whether CORE was consulted,
   whether its claim was verified, whether its answer was followed, time.
   ===================================================================== */
(function () {
  'use strict';
  const { h, escape, shuffle } = GH.util;

  const CAT_LABEL = { logic: 'LOGICAL THINKING', prog: 'PROGRAMMING', cyber: 'CYBERSECURITY', ai: 'AI INDEPENDENCE' };
  const MAX_ATTEMPTS = 3;

  /** Minimal JS syntax highlighter with line numbers. */
  function highlight(code) {
    const re = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(function|return|let|const|var|if|else|for|while|of|new|true|false|null|undefined)\b|\b(\d+(?:\.\d+)?)\b/gm;
    return code.split('\n').map((line, i) => {
      let out = '', last = 0, m;
      re.lastIndex = 0;
      while ((m = re.exec(line))) {
        out += escape(line.slice(last, m.index));
        const cls = m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'kw' : 'num';
        out += `<span class="${cls}">${escape(m[0])}</span>`;
        last = m.index + m[0].length;
      }
      out += escape(line.slice(last));
      return `<span class="ln">${i + 1}</span>${out}`;
    }).join('\n');
  }

  /** Choose a challenge of a category, preferring unseen ones and the requested tier. */
  function pick(cat, tier, exclude) {
    const pool = GH.Bank[cat] || [];
    const seen = new Set(GH.Save.data.seen);
    const ex = new Set(exclude || []);
    const candidates = pool.filter((c) => !ex.has(c.id));
    const score = (c) => (seen.has(c.id) ? 10 : 0) + Math.abs((c.tier || 1) - tier) * 3 + Math.random();
    const sorted = candidates.sort((a, b) => score(a) - score(b));
    const ch = sorted[0] || pool[0];
    GH.Save.data.seen.push(ch.id);
    return ch;
  }

  const CM = {
    open: false,
    highlight,
    pick,
    CAT_LABEL,

    /**
     * Run a challenge inside a form element.
     * @param form    the <form> element (a world terminal, or a new one)
     * @param ch      challenge definition
     * @param o       { cat, state (persisted per-terminal), onSolve, title, story, allowClose }
     * @returns Promise<{done:boolean, record}>
     */
    run(form, ch, o = {}) {
      return new Promise((resolve) => {
        const host = document.getElementById('modal-host');
        const cat = o.cat || 'logic';
        const st = o.state || (o.state = { attempts: 0, wrong: [], askedCore: false, verified: false, hint: false, followedCore: null, start: performance.now(), elapsed: 0 });
        st.openedAt = performance.now();
        CM.open = true;

        // --- lift the real form out of the world into the modal layer ---
        let placeholder = null;
        const savedHTML = form.innerHTML;
        if (form.parentNode && form.classList.contains('terminal')) {
          placeholder = h('div', { class: 'terminal-ghost', style: { left: form.style.left, top: form.style.top } });
          form.replaceWith(placeholder);
          form.classList.add('terminal-open');
        }
        form.innerHTML = '';
        host.appendChild(form);
        host.classList.add('on');

        // --- build the challenge UI with real form controls ---
        const name = 'answer-' + ch.id;
        const opts = ch.options.map((txt, i) => {
          const input = h('input', { type: 'radio', name, value: String(i), id: name + '-' + i });
          const label = h('label', { class: 'opt', for: name + '-' + i }, [input, h('span', { class: 'key', text: String(i + 1) }), h('span', { text: txt })]);
          if (st.wrong.includes(i)) { label.classList.add('chosen-wrong'); input.disabled = true; }
          return label;
        });
        const fieldset = h('fieldset', {}, [
          h('legend', { text: ch.q || ch.title }),
          o.story ? h('p', { class: 'ch-story', text: o.story }) : null,
          ch.msg ? h('div', { class: 'msg-card', html: `<div class="from">From: ${escape(ch.msg.from)} · Subject: ${escape(ch.msg.subject)}</div>${escape(ch.msg.body)} <u>[ Click here ]</u>` }) : null,
          ch.code ? h('pre', { class: 'code', html: highlight(ch.code), 'aria-label': 'Code snippet' }) : null,
          h('div', { class: 'ch-options', role: 'radiogroup' }, opts),
        ]);
        const coreSay = h('div', { class: 'core-say', text: ch.coreClaim ? 'CORE has already answered. Your job: evaluate it.' : (o.noCore ? '' : 'Stuck? CORE can suggest an answer… but can you trust it?') });
        const clue = h('div', { class: 'clue', html: '🧠 ' + escape(ch.clue || 'Re-read the question carefully.') });
        const askBtn = h('button', { type: 'button', class: 'ch-btn core', text: 'ASK CORE' });
        const verifyBtn = h('button', { type: 'button', class: 'ch-btn verify', text: ch.coreClaim ? 'VERIFY (CLUE)' : 'THINK (CLUE)' });
        const coreRow = h('div', { class: 'ch-core' }, [h('div', { class: 'core-mini' }), coreSay, ch.coreClaim || o.noCore ? null : askBtn, ch.clue ? verifyBtn : null, clue]);
        const feedback = h('div', { class: 'ch-feedback', 'aria-live': 'polite' });
        const explain = h('div', { class: 'ch-explain' });
        const attemptsEl = h('span', { class: 'attempts' });
        const submit = h('button', { type: 'submit', class: 'btn-game small', text: 'EXECUTE ▶' });
        const closeBtn = h('button', { type: 'button', class: 'ch-close', text: 'ESC ✕', 'aria-label': 'Leave terminal' });

        form.append(
          h('div', { class: 'ch-head' }, [
            h('span', { class: 'ch-cat', text: CAT_LABEL[cat] || cat.toUpperCase() }),
            h('span', { class: 'ch-meta', text: `TIER ${ch.tier || 1} · ${o.title || 'TERMINAL'}` }),
            o.allowClose === false ? null : closeBtn,
          ]),
          h('div', { class: 'ch-body' }, [fieldset]),
          coreRow, feedback, explain,
          h('div', { class: 'ch-foot' }, [attemptsEl, h('span', { class: 'hint-keys', text: 'Keys 1-4 select · Enter execute' }), submit]),
        );

        const updateAttempts = () => { attemptsEl.textContent = `ATTEMPTS ${st.attempts}/${MAX_ATTEMPTS}`; };
        updateAttempts();
        if (st.askedCore && ch.core) showCore(false);
        if (st.hint) clue.classList.add('on');

        let finished = false, result = null;

        function showCore(sound = true) {
          st.askedCore = true;
          askBtn.disabled = true;
          verifyBtn.textContent = 'VERIFY CORE\'S CLAIM';
          coreSay.textContent = 'CORE ▸ "' + ch.core.say + '"';
          opts.forEach((l, i) => l.classList.toggle('core-pick', i === ch.core.pick));
          if (sound) GH.Audio.voice('core');
        }
        askBtn.addEventListener('click', () => { showCore(); GH.Audio.sfx('glitch'); });
        verifyBtn.addEventListener('click', () => {
          st.hint = true;
          if (st.askedCore && st.attempts === 0) st.verified = true;
          if (ch.coreClaim && st.attempts === 0) st.verified = true;
          clue.classList.add('on');
          verifyBtn.disabled = true;
          GH.Audio.sfx('select');
        });

        function finish(correct) {
          finished = true;
          const firstPick = st.firstPick;
          const record = {
            id: ch.id, cat, tier: ch.tier || 1,
            correct, attempts: st.attempts, firstTry: correct && st.attempts === 1,
            hint: st.hint, askedCore: st.askedCore || !!ch.coreClaim,
            coreRight: ch.coreClaim ? null : (ch.core ? ch.core.pick === ch.answer : null),
            followedCore: st.askedCore && ch.core ? firstPick === ch.core.pick : null,
            verified: st.verified,
            coreClaim: !!ch.coreClaim,
            time: Math.round((st.elapsed + (performance.now() - st.openedAt)) / 1000),
          };
          result = record;
          explain.innerHTML = `<b>${correct ? '✔ SOLVED.' : '✖ SOLUTION REVEALED.'}</b> ${ch.explain}`;
          explain.classList.add('on');
          opts.forEach((l, i) => { l.querySelector('input').disabled = true; if (i === ch.answer) l.classList.add('correct'); });
          askBtn.disabled = true; verifyBtn.disabled = true;
          submit.textContent = 'CONTINUE ▶';
          submit.focus();
          if (o.onSolve) o.onSolve(record);
        }

        form.onsubmit = (ev) => {
          ev.preventDefault();
          if (finished) return close(true);
          const sel = form.querySelector(`input[name="${name}"]:checked`);
          if (!sel) { feedback.className = 'ch-feedback bad'; feedback.textContent = 'Select an answer first (keys 1-4).'; GH.Audio.sfx('select'); return; }
          const v = +sel.value;
          st.attempts++;
          if (st.attempts === 1) st.firstPick = v;
          updateAttempts();
          if (v === ch.answer) {
            feedback.className = 'ch-feedback good';
            feedback.textContent = st.attempts === 1 ? 'Correct on the first try. Independent thinking confirmed.' : 'Correct. Persistence is a skill too.';
            GH.Audio.sfx('success');
            finish(true);
          } else {
            st.wrong.push(v);
            const lab = opts[v];
            lab.classList.add('chosen-wrong'); sel.disabled = true; sel.checked = false;
            GH.Audio.sfx('fail');
            const followed = st.askedCore && ch.core && v === ch.core.pick;
            if (st.attempts >= MAX_ATTEMPTS) {
              feedback.className = 'ch-feedback bad';
              feedback.textContent = 'Out of attempts. Study the explanation; understanding still counts for next time.';
              finish(false);
            } else {
              feedback.className = 'ch-feedback bad';
              feedback.textContent = (followed ? 'CORE\'s suggestion was wrong. ' : 'Incorrect. ') + `${MAX_ATTEMPTS - st.attempts} attempt(s) left. Try the clue?`;
            }
          }
        };

        function close(done) {
          document.removeEventListener('keydown', onKey, true);
          st.elapsed += performance.now() - st.openedAt;
          host.classList.remove('on');
          form.onsubmit = null;
          if (placeholder) {
            form.classList.remove('terminal-open');
            form.innerHTML = savedHTML;
            placeholder.replaceWith(form);
          } else form.remove();
          CM.open = false;
          GH.Input.clear();
          resolve({ done: !!done && finished, record: result });
        }
        closeBtn.addEventListener('click', () => { if (finished) close(true); else close(false); });

        function onKey(e) {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (o.allowClose !== false || finished) close(finished); return; }
          if (/^[1-9]$/.test(e.key) && !finished) {
            const i = +e.key - 1;
            const inp = opts[i] && opts[i].querySelector('input');
            if (inp && !inp.disabled) { inp.checked = true; inp.focus(); GH.Audio.sfx('select'); }
            e.preventDefault();
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (form.requestSubmit) form.requestSubmit(); else form.onsubmit(new Event('submit'));
          }
        }
        document.addEventListener('keydown', onKey, true);
        setTimeout(() => { const first = form.querySelector('input:not(:disabled)'); if (first) first.focus({ preventScroll: true }); }, 50);
      });
    },

    shuffle,
  };

  GH.Challenges = CM;
})();
