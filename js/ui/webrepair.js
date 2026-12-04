/* =====================================================================
   webrepair.js — LIVE WEB REPAIR: a real miniature website that the
   player rebuilds, challenge by challenge.

   - The mini site ("OpenMind", fictional) is a real DOM tree with its
     own stylesheet and its own scripts (navigation, buttons, likes,
     search filter, a live feed). It lives in a Shadow DOM, so it is
     isolated from the game: game CSS / selectors can't reach it and its
     CSS can't leak into the world.
   - Its state is never stored separately: it is DERIVED from the WEB
     INTEGRITY nodes in the save (GH.Integrity). Each of the 12 nodes is
     one concrete repair (HTML structure, navigation, CSS layout, render
     errors, colours, HTTPS, network, scripts, misleading content…), so
     the site, the meter and the save can never disagree, and a node that
     is rewarded once can only repair once.
   - New nodes (bus 'integrity:change') play a visible repair: a scan
     sweeps the page, the changed elements glitch into their clean
     version, the console error disappears and the monitor updates.
   - No challenge content ever reaches the mini site: every string it
     shows is defined here and inserted as text (no innerHTML from data,
     no eval), so nothing from a challenge can execute inside it.
   ===================================================================== */
(function () {
  'use strict';
  const { h } = GH.util;

  /* ---------- the 12 repairs: one per WEB INTEGRITY node ---------- */
  const REPAIRS = {
    'logic:T1': { f: 'html', title: 'HTML STRUCTURE REBUILT', detail: '6 unclosed tags closed · <header>, <main>, <footer> back in order', to: 'top', err: 'SyntaxError: unclosed <section> · document order broken' },
    'logic:T2': { f: 'nav', title: 'NAVIGATION RECONNECTED', detail: 'nav links re-linked to their sections', to: 'top', err: '404 · nav link target "#learn" is undefined' },
    'logic:core': { f: 'sections', title: 'MISSING SECTIONS RESTORED', detail: '<section id="community"> and footer links rebuilt', to: 'community', err: 'DOMException: <section id="community"> not found' },
    'buglab:T1': { f: 'css', title: 'CSS LAYOUT REPAIRED', detail: 'stylesheet reloaded: flexbox, grid, alignment, typography', to: 'top', err: 'Failed to load stylesheet layout.css (corrupted)' },
    'buglab:T2': { f: 'comp', title: 'COMPONENTS & IMAGES RENDERED', detail: 'render() TypeError fixed · 5 images and 4 cards drawn', to: 'learn', err: "TypeError: cannot read properties of undefined (reading 'render')" },
    'buglab:core': { f: 'color', title: 'COLOURS & CONTRAST RESTORED', detail: 'theme palette reloaded · distortion removed', to: 'top', err: 'CSS: --brand is NaN · contrast 1.2:1' },
    'cyber:T1': { f: 'https', title: 'SECURE CONNECTION RESTORED', detail: 'HTTPS enforced · mixed content blocked', to: 'top', err: 'Mixed content: insecure http:// request' },
    'cyber:T2': { f: 'net', title: 'NETWORK RECONNECTED', detail: 'live community feed back online', to: 'community', err: 'net::ERR_CONNECTION_RESET · /api/feed' },
    'cyber:core': { f: 'js', title: 'SCRIPTS VERIFIED · INTERACTIONS ONLINE', detail: 'integrity check passed · buttons, likes and search work', to: 'learn', err: 'Refused to run script: integrity hash mismatch' },
    'ai:T1': { f: 'truth', title: 'MISLEADING CONTENT REMOVED', detail: 'fake CORE banner and false claims deleted', to: 'top', err: 'WARN: unverified claim "99.9% accurate"' },
    'ai:T2': { f: 'sources', title: 'ACCURATE DATA RESTORED', detail: 'statistics corrected · sources cited', to: 'stats', err: 'WARN: statistic "87%" has no source' },
    'ai:core': { f: 'final', title: 'WEBSITE FULLY RESTORED', detail: 'final assessment passed · every system green · verified by humans', to: 'top', err: 'Human verification pending: final assessment must score above 50' },
  };
  const ORDER = Object.keys(REPAIRS);

  /* ---------- the five systems of the REPAIR MONITOR ---------- */
  const cnt = (f, ks) => ks.filter((k) => f[k]).length;
  const SYSTEMS = [
    { id: 'html', label: 'HTML', keys: ['html', 'nav', 'sections'], state: (f, n) => (n === 0 ? 'CORRUPTED' : n === 3 ? 'VALID' : 'REBUILDING') },
    { id: 'css', label: 'CSS', keys: ['css', 'color'], state: (f) => (f.css && f.color ? 'STABLE' : f.css ? 'LAYOUT OK' : f.color ? 'NO LAYOUT' : 'NOT LOADED') },
    { id: 'js', label: 'JAVASCRIPT', keys: ['comp', 'js'], state: (f) => (f.comp && f.js ? 'RUNNING' : f.comp ? 'BLOCKED' : f.js ? 'RENDER ERROR' : 'CRASHED') },
    { id: 'net', label: 'NETWORK', keys: ['https', 'net'], state: (f) => (f.https && f.net ? 'ONLINE' : f.https ? 'SECURE · NO LINK' : f.net ? 'INSECURE' : 'OFFLINE') },
    { id: 'content', label: 'CONTENT', keys: ['truth', 'sources', 'final'], state: (f, n) => (n === 0 ? 'MISLEADING' : n === 3 ? 'ACCURATE' : 'VERIFYING') },
  ];

  /* ---------- images: real <img> elements, real SVG files once repaired ---------- */
  const svg = (body, bg = '#0a1a33') => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="${bg}"/>${body}</svg>`);
  const IMG = {
    hero: svg('<defs><radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3ee6ff" stop-opacity=".55"/><stop offset="1" stop-color="#3ee6ff" stop-opacity="0"/></radialGradient></defs><circle cx="80" cy="45" r="44" fill="url(#g)"/><circle cx="80" cy="45" r="26" fill="none" stroke="#3ee6ff" stroke-width="2"/><ellipse cx="80" cy="45" rx="26" ry="10" fill="none" stroke="#34f5a2" stroke-width="1.4"/><ellipse cx="80" cy="45" rx="10" ry="26" fill="none" stroke="#34f5a2" stroke-width="1.4"/><g fill="#fff"><circle cx="34" cy="22" r="3"/><circle cx="128" cy="20" r="3"/><circle cx="132" cy="70" r="3"/><circle cx="28" cy="68" r="3"/></g><g stroke="#3ee6ff" stroke-width="1" opacity=".7"><path d="M34 22 L60 32 M128 20 L102 32 M132 70 L104 58 M28 68 L58 58"/></g>'),
    logic: svg('<g fill="none" stroke="#3ee6ff" stroke-width="3"><path d="M50 62 L66 30 L82 62 Z"/><rect x="92" y="32" width="28" height="28" transform="rotate(45 106 46)"/></g><circle cx="38" cy="28" r="4" fill="#34f5a2"/><circle cx="128" cy="66" r="4" fill="#34f5a2"/>', '#0a2140'),
    code: svg('<text x="80" y="58" text-anchor="middle" font-family="monospace" font-size="38" font-weight="700" fill="#34f5a2">&lt;/&gt;</text><rect x="30" y="68" width="100" height="4" rx="2" fill="#34f5a2" opacity=".4"/>', '#08261c'),
    safe: svg('<path d="M80 14 L108 25 V46 C108 62 96 72 80 78 C64 72 52 62 52 46 V25 Z" fill="none" stroke="#3ee6ff" stroke-width="3"/><path d="M68 45 L77 54 L94 36" fill="none" stroke="#34f5a2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', '#0b1b3b'),
    ai: svg('<ellipse cx="80" cy="45" rx="40" ry="20" fill="none" stroke="#b48bff" stroke-width="3"/><circle cx="80" cy="45" r="11" fill="#b48bff"/><circle cx="80" cy="45" r="4" fill="#120a26"/><path d="M110 68 L118 76 L134 58" fill="none" stroke="#34f5a2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', '#160d33'),
  };
  const CARDS = [
    { id: 'logic', img: 'logic', title: 'Logic Lab', text: 'Puzzles that train your reasoning.', likes: 41 },
    { id: 'code', img: 'code', title: 'Code Club', text: 'Build and debug real web pages.', likes: 58 },
    { id: 'safe', img: 'safe', title: 'Safe Web', text: 'Spot phishing, protect your data.', likes: 37 },
    { id: 'ai', img: 'ai', title: 'Ask Better', text: 'Use AI as a tool, and verify it.', likes: 46 },
  ];
  const FEED = [
    ['Lina', 'fixed her first CSS grid 🎉'], ['Omar', 'found a phishing link and reported it'], ['Yuki', 'checked an AI answer: it was wrong!'],
    ['Sam', 'solved the binary search puzzle'], ['Ines', 'shared a project: weather dashboard'], ['Noah', 'turned on 2FA for the club account'],
    ['Aya', 'wrote a test that caught a bug'], ['Leo', 'asked a better question, got a better answer'],
  ];

  /* deterministic glitch (no random: re-renders don't count as changes) */
  const NOISE = '▒░▓#%&@$01<>/';
  const sc = (s) => s.replace(/[^\s]/g, (c, i) => ((i * 7 + s.length) % 4 === 0 ? NOISE[(i * 13 + s.length) % NOISE.length] : c));
  let fast = false;   // skipped cinematic: repairs apply instantly
  const reduce = () => fast || GH.Save.data.settings.reduceMotion || GH.prefersReducedMotion;

  /** Text decode effect for repaired text (falls back to instant). */
  function decode(el, dur = 600) {
    const target = el.textContent;
    if (reduce() || !target.trim()) return;
    const t0 = performance.now();
    const step = (t) => {
      if (!el.isConnected) return;
      const k = Math.min(1, (t - t0) / dur), n = Math.floor(target.length * k);
      let s = target.slice(0, n);
      for (let i = n; i < target.length; i++) s += target[i] === ' ' ? ' ' : NOISE[(Math.random() * NOISE.length) | 0];
      el.textContent = s;
      if (k < 1) requestAnimationFrame(step); else el.textContent = target;
    };
    requestAnimationFrame(step);
  }

  let host, root, els = {};
  let applied = new Set();          // nodes currently shown as repaired
  let open = false, temp = false;   // panel expanded / expanded only for a repair "peek"
  let queue = Promise.resolve(), pending = 0;
  let feedTimer = 0, logTimer = 0, peekTimer = 0;
  let rect = null, behind = false, frameN = 0, staged = false;
  // the visitor's own interactions with the site (never saved: it's a live page)
  const ui = { joined: false, liked: {}, query: '', feed: [0, 1, 2], feedN: 3, active: 'top', log: null };

  const flags = () => {
    const f = {};
    applied.forEach((id) => (f[REPAIRS[id].f] = true));
    return f;
  };

  /* =================== RENDERERS (state → real DOM) =================== */
  function renderSite() {
    const f = flags(), s = els.site;
    const cls = ['ms'];
    ORDER.forEach((id) => { if (applied.has(id)) cls.push('f-' + REPAIRS[id].f); });
    if (applied.size <= 2) cls.push('sev');
    s.className = cls.join(' ');
    els.screen.style.setProperty('--cor', ((12 - applied.size) / 12).toFixed(3));

    const txt = (t, ok) => (ok ? t : sc(t));
    // ---- header
    const head = h('header', { class: 'ms-head', 'data-k': 'head' }, [
      h('a', { class: 'ms-logo', role: 'link', tabindex: '0', 'aria-label': 'OpenMind home', 'data-act': 'logo', 'data-k': 'logo' }, [h('i', { class: 'ms-mark' }), h('b', { 'data-k': 'name', text: txt('OpenMind', f.html) })]),
      h('nav', { class: 'ms-nav', 'aria-label': 'Mini site' }, [['learn', 'Projects'], ['community', 'Live'], ['stats', 'About']].map(([to, t]) =>
        h('a', { class: (f.nav ? '' : 'dead ') + (f.nav && ui.active === to ? 'on' : ''), role: 'link', tabindex: '0', 'aria-disabled': f.nav ? null : 'true', 'data-act': 'nav', 'data-to': to, 'data-k': 'nav-' + to, text: txt(t, f.nav) }))),
      h('span', { class: 'ms-sec ' + (f.https ? 'ok' : 'bad'), 'data-k': 'sec', role: 'img', 'aria-label': f.https ? 'Secure connection' : 'Not secure', title: f.https ? 'Secure connection' : 'Not secure' }, [f.https ? '🔒' : '⚠', h('span', { class: 'ms-sec-t', text: f.https ? ' Secure' : ' Not secure' })]),
    ]);
    // ---- misleading banner (deleted by ai:T1)
    const ad = f.truth ? null : h('div', { class: 'ms-ad', 'data-k': 'ad' }, [h('b', { text: 'SPONSORED · CORE v9' }), ' Stop thinking. Let AI decide for you.']);
    // ---- hero
    const img = (key, alt, k) => h('figure', { class: 'ms-img' + (f.comp ? '' : ' broken'), 'data-k': k }, f.comp
      ? [h('img', { src: IMG[key], alt, width: '160', height: '90', decoding: 'async' })]
      : [h('img', { alt }), h('figcaption', { text: '⊘ ' + key + '.png' })]);
    const hero = h('section', { class: 'ms-hero', 'data-s': 'top' }, [
      h('div', { class: 'ms-hero-txt' }, [
        h('small', { 'data-k': 'kicker', text: f.truth ? 'COMMUNITY LEARNING HUB' : 'POWERED BY CORE · 99.9% ACCURATE' }),
        h('h1', { 'data-k': 'h1', text: txt(f.truth ? 'Think. Build. Share.' : 'Stop thinking. CORE knows.', f.html) }),
        h('p', { 'data-k': 'lead', text: f.truth ? 'A community where people learn to code, question and create, with AI as a tool, not a brain.' : 'Humans no longer need to learn. Every answer is generated for you.' }),
        h('div', { class: 'ms-cta' }, [
          h('button', { type: 'button', class: 'ms-btn pri' + (ui.joined && f.js ? ' done' : ''), 'data-act': 'join', 'data-k': 'join', text: f.comp ? (ui.joined && f.js ? '✓ Joined' : 'Join the club') : 'undefined' }),
          h('button', { type: 'button', class: 'ms-btn ghost', 'data-act': 'explore', 'data-k': 'explore', text: f.comp ? 'Explore ▸' : 'null' }),
        ]),
      ]),
      img('hero', 'A glowing globe of connected people', 'img-hero'),
    ]);
    // ---- stats (misleading until ai:T2)
    const learners = 1240 + (ui.joined && f.js ? 1 : 0);
    const stats = h('section', { class: 'ms-stats', 'data-s': 'stats' }, [
      h('div', { class: 'ms-stat-row' }, (f.sources
        ? [[learners.toLocaleString('en'), 'learners'], ['86', 'projects'], ['4.8★', 'member rating']]
        : [['87%', 'never read docs'], ['99.9%', 'CORE accuracy'], ['0', 'humans needed']]).map(([v, l], i) =>
        h('div', { class: 'ms-stat', 'data-k': 'stat' + i }, [h('b', { text: v }), h('span', { text: l })]))),
      h('small', { class: 'ms-src ' + (f.sources ? 'ok' : 'bad'), 'data-k': 'src', text: f.sources ? '✓ source: member survey, 2087' : '⚠ source: none' }),
    ]);
    // ---- projects (components + scripts)
    const q = f.js ? ui.query.trim().toLowerCase() : '';
    const shown = CARDS.filter((c) => !q || (c.title + ' ' + c.text).toLowerCase().includes(q));
    const learn = h('section', { class: 'ms-learn', 'data-s': 'learn' }, [
      h('div', { class: 'ms-row' }, [
        h('h2', { 'data-k': 'h-learn', text: txt('Projects', f.html) }),
        h('input', { class: 'ms-search', type: 'search', 'aria-label': 'Filter projects', placeholder: f.js ? 'Filter projects…' : 'script blocked', disabled: !f.js, value: f.js ? ui.query : '', 'data-k': 'search' }),
      ]),
      h('div', { class: 'ms-cards' }, shown.length ? shown.map((c) => h('article', { class: 'ms-card', 'data-k': 'card-' + c.id }, [
        img(c.img, c.title + ' illustration', 'img-' + c.id),
        h('b', { 'data-k': 'ct-' + c.id, text: f.comp ? c.title : '[object Object]' }),
        h('p', { 'data-k': 'cp-' + c.id, text: f.comp ? c.text : 'undefined' }),
        h('div', { class: 'ms-card-foot' }, [
          h('button', { type: 'button', class: 'ms-like' + (ui.liked[c.id] && f.js ? ' on' : ''), 'data-act': 'like', 'data-id': c.id, 'aria-label': 'Like ' + c.title, 'data-k': 'like-' + c.id,
            text: f.comp ? '♥ ' + (c.likes + (ui.liked[c.id] && f.js ? 1 : 0)) : 'NaN' }),
          f.sources ? h('span', { class: 'ms-chk', 'data-k': 'chk-' + c.id, text: '✓ checked' }) : null,
        ]),
      ])) : [h('p', { class: 'ms-empty', text: 'No project matches "' + ui.query + '".' })]),
    ]);
    // ---- community (missing until logic:core, live once the network is back)
    const comm = f.sections
      ? h('section', { class: 'ms-comm', 'data-s': 'community', 'data-k': 'comm' }, [
        h('div', { class: 'ms-row' }, [
          h('h2', { text: 'Community' }),
          h('span', { class: 'ms-live ' + (f.net ? 'ok' : f.https ? 'warn' : 'bad'), 'data-k': 'live', text: f.net ? '● LIVE · 24 ms' : f.https ? '◌ reconnecting…' : '✕ ERR_CONNECTION_RESET' }),
        ]),
        h('ul', { class: 'ms-feed', 'data-k': 'feed' }, f.net
          ? ui.feed.map((i) => h('li', {}, [h('b', { text: FEED[i][0] }), ' ' + FEED[i][1]]))
          : [0, 1, 2].map(() => h('li', { class: 'sk' }, [h('i'), h('i')]))),
      ])
      : h('div', { class: 'ms-missing', 'data-s': 'community', 'data-k': 'comm' }, '404 · <section id="community"> not found');
    // ---- footer
    const foot = h('footer', { class: 'ms-foot', 'data-k': 'foot' }, [
      f.sections ? h('nav', { 'data-k': 'flinks' }, ['About', 'Privacy', 'Contact'].map((t) => h('a', { role: 'link', tabindex: '0', 'data-act': 'nav', 'data-to': 'top', text: t }))) : h('span', { class: 'ms-junk', 'data-k': 'flinks', text: '<a href=undefined>' }),
      h('p', { 'data-k': 'copy', text: f.final ? '© 2087 OpenMind · built, verified and secured by humans' : f.truth ? '© 2087 OpenMind' : '© 2087 C0RE · human input rejected' }),
      h('span', { class: 'ms-sec ' + (f.https ? 'ok' : 'bad'), 'data-k': 'fsec', text: f.https ? '🔒 HTTPS · CSP on' : '⚠ http · unprotected' }),
    ]);
    const main = h('main', { class: 'ms-main' }, [hero, stats, learn, comm]);
    // broken HTML: the document is out of order and raw tags leak into the page
    const parts = f.html
      ? [head, ad, main, foot]
      : [foot, h('span', { class: 'ms-junk', text: '</div></div>' }), main, h('span', { class: 'ms-junk', text: '<section class="' }), head, ad];
    s.replaceChildren(...parts.filter(Boolean));
  }

  function renderChrome() {
    const f = flags(), n = applied.size, val = GH.Integrity.value();
    // toolbar: address bar, security, reload, error badge
    els.lock.textContent = f.https ? '🔒' : '⚠';
    els.lock.className = 'wr-lock ' + (f.https ? 'ok' : 'bad');
    els.addr.textContent = f.https ? 'https://openmind.web/' : 'http://0penm1nd.web/?err=500';
    els.addr.title = f.https ? 'Connection is secure' : 'Not secure';
    els.reload.classList.toggle('spin', !f.net);
    els.errs.textContent = n >= 12 ? '✓ 0' : '⚠ ' + (12 - n);
    els.errs.className = 'wr-errs ' + (n >= 12 ? 'ok' : 'bad');
    els.errs.title = (12 - n) + ' errors in the console';
    // monitor
    els.prog.style.transform = `scaleX(${n / 12})`;
    els.progN.textContent = n + '/12 REPAIRS';
    els.pct.textContent = Math.round(val) + '%';
    els.intVal.textContent = Math.round(val) + '%';
    els.mon.setAttribute('aria-valuenow', String(n));
    els.stage.textContent = stage(f, n);
    SYSTEMS.forEach((sy) => {
      const r = els.sys[sy.id], k = cnt(f, sy.keys);
      r.state.textContent = sy.state(f, k);
      r.el.className = 'wr-sys ' + (k === sy.keys.length ? 'ok' : k ? 'warn' : 'bad');
      r.pips.forEach((p, i) => p.classList.toggle('on', i < k));
    });
    const last = ORDER.filter((id) => applied.has(id)).pop();
    els.latest.textContent = last ? REPAIRS[last].title + ' · ' + REPAIRS[last].detail : 'No repairs yet · solve terminals to rebuild the site';
    renderConsole();
    host.classList.toggle('done', n >= 12);
    host.dataset.lv = n >= 12 ? 'ok' : n ? 'warn' : 'bad';
    host.classList.toggle('rm', !!reduce());
  }

  function stage(f, n) {
    if (n >= 12) return 'FULLY RESTORED';
    if (f.js && f.net) return 'INTERACTIVE · NETWORK ONLINE';
    if (f.css && f.comp) return 'LAYOUT & COMPONENTS ONLINE';
    if (f.html || f.nav || f.sections) return 'HTML STRUCTURE RECOVERING';
    return n ? 'PARTIALLY REPAIRED' : 'SEVERELY CORRUPTED';
  }

  /** One-line devtools console: a fresh log message, else the worst remaining error. */
  function renderConsole() {
    const c = els.console;
    if (ui.log) { c.textContent = ui.log.text; c.className = 'wr-console ' + ui.log.kind; return; }
    const left = ORDER.filter((id) => !applied.has(id));
    if (!left.length) { c.textContent = '✓ 0 errors · all systems operational'; c.className = 'wr-console ok'; return; }
    c.textContent = '✕ ' + REPAIRS[left[0]].err + (left.length > 1 ? `  (+${left.length - 1})` : '');
    c.className = 'wr-console bad';
  }
  function log(text, kind, ms = 2600) {
    ui.log = { text, kind };
    renderConsole();
    clearTimeout(logTimer);
    logTimer = setTimeout(() => { ui.log = null; renderConsole(); }, ms);
  }

  /* =================== THE SITE'S OWN SCRIPTS =================== */
  function scrollTo(to, smooth) {
    const sec = els.site.querySelector(`[data-s="${to}"]`);
    if (!sec) return;
    const top = to === 'top' ? 0 : sec.offsetTop - 6;
    els.view.scrollTo({ top, behavior: smooth && !reduce() ? 'smooth' : 'auto' });
  }

  function onSiteClick(e) {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    if (e.detail > 0 && t.blur) t.blur();   // a mouse click must not leave focus (Space would re-press it while playing)
    const f = flags(), act = t.dataset.act;
    if (act === 'nav' || act === 'logo') {
      if (!f.nav) { log('✕ 404 · link target is undefined (navigation corrupted)', 'bad'); shake(t); return; }
      const to = act === 'logo' ? 'top' : t.dataset.to;
      ui.active = to;
      els.site.querySelectorAll('.ms-nav a').forEach((a) => a.classList.toggle('on', a.dataset.to === to));
      scrollTo(to, true);
      return;
    }
    // interactive components need the render fix (buglab:T2) and the verified scripts (cyber:core)
    if (!f.comp) { log("✕ TypeError: cannot read properties of undefined (reading 'onclick')", 'bad'); shake(t); return; }
    if (!f.js) { log('✕ Refused to run script: integrity hash mismatch', 'warn'); shake(t); return; }
    if (act === 'join') {
      if (!ui.joined) { ui.joined = true; renderSite(); log('✓ Welcome to OpenMind! learners: 1,241', 'ok'); GH.Audio.sfx('confirm'); }
      else log('✓ You are already a member', 'ok');
    } else if (act === 'explore') { ui.active = 'learn'; renderSite(); scrollTo('learn', true); }
    else if (act === 'like') {
      const id = t.dataset.id;
      ui.liked[id] = !ui.liked[id];
      const c = CARDS.find((x) => x.id === id);
      t.classList.toggle('on', ui.liked[id]);
      t.textContent = '♥ ' + (c.likes + (ui.liked[id] ? 1 : 0));
      if (ui.liked[id]) GH.Audio.sfx('fish');
    }
  }
  function onSiteInput(e) {
    if (!e.target.classList.contains('ms-search') || !flags().js) return;
    ui.query = e.target.value.slice(0, 24);
    const q = ui.query.trim().toLowerCase();
    let n = 0;
    els.site.querySelectorAll('.ms-card').forEach((card, i) => {
      const c = CARDS.find((x) => 'card-' + x.id === card.dataset.k) || CARDS[i];
      const hit = !q || (c.title + ' ' + c.text).toLowerCase().includes(q);
      card.hidden = !hit;
      if (hit) n++;
    });
    log(n ? `✓ ${n} project${n > 1 ? 's' : ''} found` : '✓ no project matches', 'ok', 1400);
  }
  function shake(el) { el.classList.remove('ms-shake'); void el.offsetWidth; el.classList.add('ms-shake'); }

  /** Live feed: only runs while the network is restored and the panel is visible. */
  function feedTick() {
    if (!flags().net || !visible()) return;
    ui.feed = [ui.feedN % FEED.length, ...ui.feed.slice(0, 2)];
    ui.feedN++;
    const ul = els.site.querySelector('.ms-feed');
    if (!ul) return;
    const i = ui.feed[0];
    const li = h('li', { class: reduce() ? '' : 'new' }, [h('b', { text: FEED[i][0] }), ' ' + FEED[i][1]]);
    ul.prepend(li);
    while (ul.children.length > 3) ul.lastElementChild.remove();
  }
  const visible = () => open && (staged || document.body.classList.contains('mode-game')) && !document.hidden;
  function syncFeed() {
    const want = flags().net && open;
    if (want && !feedTimer) feedTimer = setInterval(feedTick, 3400);
    if (!want && feedTimer) { clearInterval(feedTimer); feedTimer = 0; }
  }

  /* =================== REPAIR ANIMATION =================== */
  const sig = (el) => el.className + '|' + el.textContent + '|' + ((el.querySelector('img') || {}).src || '') + '|' + el.childElementCount;
  function snapshot() {
    const m = new Map();
    els.site.querySelectorAll('[data-k]').forEach((el) => m.set(el.dataset.k, sig(el)));
    return m;
  }

  /** Play one node's repair on the live page. */
  async function play(id) {
    const r = REPAIRS[id];
    if (!r || applied.has(id)) return;
    peek();
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    if (!reduce()) {
      scrollTo(r.to, true);
      host.classList.add('repairing');
      els.sweep.classList.remove('go'); void els.sweep.offsetWidth; els.sweep.classList.add('go');
      await wait(380);
    }
    const before = snapshot();
    applied.add(id);
    renderSite();
    renderChrome();
    syncFeed();
    // every element whose content/state changed glitches into its repaired version
    const changed = [];
    els.site.querySelectorAll('[data-k]').forEach((el) => { if (before.get(el.dataset.k) !== sig(el)) changed.push(el); });
    if (!reduce()) {
      changed.forEach((el, i) => {
        el.style.setProperty('--d', Math.min(i, 10) * 45 + 'ms');
        el.classList.add('ms-new');
        if (!el.children.length) setTimeout(() => decode(el), Math.min(i, 10) * 45);
      });
      scrollTo(r.to, false);
    }
    const row = els.sys[SYSTEMS.find((s) => s.keys.includes(r.f)).id].el;
    row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash');
    els.latest.classList.remove('flash'); void els.latest.offsetWidth; els.latest.classList.add('flash');
    log('✓ fixed: ' + r.title.toLowerCase(), 'ok', 3200);
    if (!reduce()) await wait(1300);
    host.classList.remove('repairing');
    changed.forEach((el) => el.classList.remove('ms-new'));
  }

  /* =================== PANEL =================== */
  function setOpen(v, o = {}) {
    open = !!v;
    temp = !!o.temp && open;
    host.classList.toggle('collapsed', !open);
    els.toggle.setAttribute('aria-expanded', String(open));
    els.toggle.title = (open ? 'Collapse' : 'Expand') + ' the live web repair panel (R)';
    els.body.hidden = !open;
    if (o.save) { GH.Save.data.settings.repairPanel = open ? 'open' : 'closed'; GH.Save.write(); }
    rect = null;
    if (!open && behind) { behind = false; host.classList.remove('behind'); }
    syncFeed();
  }
  /** Stage mode (final assessment endings): the same panel, centred and enlarged. */
  function fit() {
    if (!staged) return;
    const narrow = innerWidth < 900;
    host.classList.toggle('narrow', narrow);
    host.style.setProperty('--st-s', '1');
    const r = host.getBoundingClientRect();
    const s = narrow
      ? Math.max(0.6, Math.min(1.15, (innerHeight * 0.48) / r.height, (innerWidth - 24) / r.width))
      : Math.max(0.7, Math.min(1.55, (innerHeight - 48) / r.height, (innerWidth * 0.44) / r.width));
    host.style.setProperty('--st-s', s.toFixed(3));
    if (!narrow) host.style.setProperty('--st-l', Math.max(innerWidth * 0.03, (innerWidth - (r.width * s + 500)) / 2) + 'px');
  }
  function autoOpen() {
    const pref = GH.Save.data.settings.repairPanel;
    if (pref === 'open' || pref === 'closed') return pref === 'open';
    return innerWidth >= 1100 && innerHeight >= 600 && !document.body.classList.contains('touch-on');
  }
  /** A collapsed panel opens briefly so the repair is seen, then folds back. */
  function peek() {
    clearTimeout(peekTimer);
    if (!open) setOpen(true, { temp: true });
    if (temp) peekTimer = setTimeout(function fold() {
      if (pending > 0) { peekTimer = setTimeout(fold, 800); return; }
      if (temp) setOpen(false);
    }, 5200);
  }

  const WR = {
    REPAIRS, SYSTEMS,
    get applied() { return Array.from(applied); },
    get open() { return open; },

    init() {
      host = document.getElementById('webrepair');
      if (!host || !host.attachShadow) return;
      host.style.visibility = 'hidden';                      // until its own stylesheet has loaded (no unstyled flash)
      root = host.attachShadow({ mode: 'open' });
      const css = h('link', { rel: 'stylesheet', href: 'css/webrepair.css' });
      const show = () => { host.style.visibility = ''; };
      css.addEventListener('load', show);
      css.addEventListener('error', show);
      const sys = {};
      const sysEls = SYSTEMS.map((sy) => {
        const pips = sy.keys.map(() => h('i'));
        const state = h('em');
        const el = h('div', { class: 'wr-sys bad' }, [h('span', { class: 'wr-sys-l', text: sy.label }), h('span', { class: 'wr-pips' }, pips), state]);
        sys[sy.id] = { el, state, pips };
        return el;
      });
      els = {
        sys,
        toggle: h('button', { class: 'wr-head', type: 'button', 'aria-controls': 'wr-body', 'aria-expanded': 'false' }, [
          h('i', { class: 'wr-led' }), h('b', { text: 'LIVE WEB REPAIR' }), h('span', { class: 'wr-pct', text: '0%' }), h('span', { class: 'wr-key', text: 'R' }), h('span', { class: 'wr-chev', 'aria-hidden': 'true', text: '▾' }),
        ]),
        lock: h('span', { class: 'wr-lock' }), addr: h('span', { class: 'wr-addr' }),
        reload: h('button', { class: 'wr-reload', type: 'button', 'aria-label': 'Reload the mini site', text: '⟳' }),
        errs: h('span', { class: 'wr-errs' }),
        site: h('div', { class: 'ms' }),
        sweep: h('div', { class: 'wr-sweep', 'aria-hidden': 'true' }),
        console: h('div', { class: 'wr-console', role: 'log', 'aria-label': 'Mini site console' }),
        prog: h('i'), progN: h('span', { class: 'wr-prog-n' }), stage: h('span', { class: 'wr-stage' }),
        intVal: h('b', { class: 'wr-int-v' }),
        latest: h('p', { class: 'wr-latest', 'aria-live': 'polite' }),
      };
      els.pct = els.toggle.querySelector('.wr-pct');
      els.view = h('div', { class: 'wr-view', tabindex: '0', 'aria-label': 'Mini website being repaired' }, [els.site]);
      els.screen = h('div', { class: 'wr-screen' }, [els.view, h('div', { class: 'wr-glitch', 'aria-hidden': 'true' }, [h('i'), h('i')]), els.sweep]);
      els.mon = h('div', { class: 'wr-mon', role: 'meter', 'aria-label': 'Web repair progress', 'aria-valuemin': '0', 'aria-valuemax': '12', 'aria-valuenow': '0' }, [
        h('div', { class: 'wr-prog-head' }, [h('span', { text: 'WEB REPAIR PROGRESS' }), h('span', { class: 'wr-int-l' }, ['WEB INTEGRITY ', els.intVal])]),
        h('div', { class: 'wr-prog' }, [els.prog, h('span', { class: 'wr-ticks' })]),
        h('div', { class: 'wr-int' }, [els.stage, els.progN]),
        h('div', { class: 'wr-grid' }, sysEls),
        h('div', { class: 'wr-last' }, [h('span', { text: 'LATEST REPAIR ▸' }), els.latest]),
      ]);
      els.body = h('div', { class: 'wr-body', id: 'wr-body' }, [
        h('div', { class: 'wr-browser' }, [
          h('div', { class: 'wr-tool' }, [h('span', { class: 'wr-dots', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]), els.reload, h('div', { class: 'wr-url' }, [els.lock, els.addr]), els.errs]),
          els.screen,
          els.console,
        ]),
        els.mon,
      ]);
      root.append(css, h('div', { class: 'wr' }, [els.toggle, els.body]));

      els.toggle.addEventListener('click', (e) => { if (e.detail > 0) els.toggle.blur(); setOpen(!open, { save: true }); GH.Audio.sfx('confirm'); });
      els.reload.addEventListener('click', (e) => {
        if (e.detail > 0) els.reload.blur();
        const f = flags();
        els.view.classList.remove('reloading'); void els.view.offsetWidth; els.view.classList.add('reloading');
        log(f.net ? '✓ 200 OK · page reloaded' : '✕ net::ERR_CONNECTION_RESET', f.net ? 'ok' : 'bad');
      });
      els.site.addEventListener('click', onSiteClick);
      els.site.addEventListener('input', onSiteInput);
      // keyboard users: Enter activates the site's links (anchors without href, so the game URL never changes)
      els.site.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.getAttribute('role') === 'link') { e.preventDefault(); e.stopPropagation(); e.target.click(); } });
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'KeyR' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.composedPath()[0];
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        if (!document.body.classList.contains('mode-game') || !GH.Game || GH.Game.state !== 'play') return;
        setOpen(!open, { save: true });
      });
      window.addEventListener('resize', () => { rect = null; });
      document.addEventListener('visibilitychange', syncFeed);
      GH.bus.on('integrity:change', ({ node }) => {
        pending++;
        queue = queue.then(() => new Promise((r) => setTimeout(r, fast ? 0 : 450))).then(() => play(node.id)).catch((e) => console.error('[webrepair]', e)).then(() => { pending--; });
      });
      WR.sync();
      setOpen(autoOpen());
    },

    /**
     * Rebuild the site from the saved WEB INTEGRITY nodes (instant). Called
     * when a level is built, so a reload, a replay or a progress reset
     * always shows exactly the saved repair state.
     */
    sync() {
      if (!root) return;
      const want = new Set(GH.Save.data.integrity.filter((id) => REPAIRS[id]));
      const same = want.size === applied.size && [...want].every((id) => applied.has(id));
      if (!same || !els.site.childElementCount) {
        const shrank = [...applied].some((id) => !want.has(id));   // progress was reset: a fresh visit
        applied = want;
        if (shrank || !want.size) Object.assign(ui, { joined: false, liked: {}, query: '', active: 'top' });
        renderSite();
      }
      renderChrome();
      syncFeed();
      if (GH.Save.data.settings.repairPanel === 'auto' || !GH.Save.data.settings.repairPanel) setOpen(autoOpen());
      els.view.scrollTop = 0;
    },

    toggle(v) { if (!staged) setOpen(v == null ? !open : v, { save: true }); },

    /** Resolves once every queued repair has finished playing. */
    idle() { return queue; },
    /** Skip mode: remaining repairs apply instantly. */
    fast(v) { fast = !!v; },

    /**
     * Stage the panel for a final assessment ending: the exact same mini
     * website, brought to the centre of the screen. Returns its rectangle.
     */
    stage(on) {
      if (!host || !root) return null;
      staged = !!on;
      clearTimeout(peekTimer); temp = false;
      behind = false;
      host.classList.remove('behind', 'failed', 'celebrate');
      if (staged) {
        WR.sync();
        host.classList.add('stage');
        setOpen(true);
        fit();
        window.addEventListener('resize', fit);
        els.view.scrollTop = 0;
        return host.getBoundingClientRect();
      }
      window.removeEventListener('resize', fit);
      host.classList.remove('stage', 'narrow');
      host.style.removeProperty('--st-s'); host.style.removeProperty('--st-l');
      clearTimeout(logTimer); ui.log = null; renderConsole();
      setOpen(autoOpen());
      return null;
    },
    rect() { return host ? host.getBoundingClientRect() : null; },

    /** The assessment verdict, as the live site reports it. */
    verdict(pass, total) {
      if (!host) return;
      if (pass) { log(`✓ HUMAN VERIFICATION PASSED · ${total}/100 · restoring every system`, 'ok', 5000); return; }
      host.classList.remove('failed'); void host.offsetWidth; host.classList.add('failed');
      els.screen.classList.remove('surge'); void els.screen.offsetWidth; els.screen.classList.add('surge');
      log(`✕ HUMAN VERIFICATION FAILED · ${total}/100 (needs more than ${GH.Integrity.PASS_MARK}) · ${12 - applied.size} errors remain`, 'bad', 600000);
    },
    /** Every system green: glow, then prove it works by using the real page. */
    async celebrate() {
      if (!host) return;
      host.classList.add('celebrate');
      log('✓ 0 errors · all systems operational · HUMAN INTELLIGENCE RESTORED', 'ok', 600000);
      const pause = (ms) => new Promise((r) => setTimeout(r, reduce() ? 0 : ms));
      const q = (s) => els.site.querySelector(s);
      // a short live demo through the site's own handlers (no synthetic state)
      const steps = [
        () => q('[data-act="join"]'),
        () => q('.ms-nav a[data-to="learn"]'),
        () => q('[data-act="like"][data-id="logic"]'),
        () => q('.ms-nav a[data-to="community"]'),
        () => q('[data-act="logo"]'),
      ];
      for (const s of steps) {
        await pause(1100);
        if (!staged) return;
        const el = s();
        if (!el) continue;
        el.classList.add('ms-tap'); el.click();
        setTimeout(() => el.classList.remove('ms-tap'), 500);
      }
    },

    /** Called by the render loop: fade the panel while the player is behind it. */
    tick(G) {
      if (!open || !host || staged || (++frameN % 6)) return;
      if (!rect || frameN % 120 === 0) rect = host.getBoundingClientRect();
      const P = GH.Player, s = G.cam.s;
      const [x, y] = G.toScreen(P.x, P.y);
      const b = x + P.w * s + 40 > rect.left && x - 40 < rect.right && y + P.h * s + 40 > rect.top && y - 40 < rect.bottom;
      if (b !== behind) { behind = b; host.classList.toggle('behind', b); }
    },
  };

  GH.WebRepair = WR;
})();
