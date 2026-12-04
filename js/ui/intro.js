/* =====================================================================
   intro.js — The opening cinematic: the perfect AI website glitches,
   collapses and reveals CORE and PING. Every effect manipulates the
   REAL page elements, and every change is recorded so the original
   page can be fully restored afterwards. Nothing is destroyed.
   ===================================================================== */
(function () {
  'use strict';
  const { $, $$, h, wait, rand, pick } = GH.util;
  const GLYPHS = '█▓▒░<>/{}#$%01?!¿∆∑≠';
  const SKIP = Symbol('skip');

  let token = null;
  let originals = new Map();   // element -> original innerHTML
  let touched = new Set();     // elements whose inline style we changed
  let added = [];              // nodes we inserted
  let running = false;

  /* ---------- reversible DOM effects ---------- */
  function remember(el) { if (!originals.has(el)) originals.set(el, el.innerHTML); }
  function scrambleText(el, amount) {
    remember(el);
    const src = el.textContent;
    let out = '';
    for (const ch of src) out += ch !== ' ' && Math.random() < amount ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : ch;
    el.textContent = out;
  }
  function restoreText(el) { if (originals.has(el)) el.innerHTML = originals.get(el); }
  function styleEl(el, props) { touched.add(el); Object.assign(el.style, props); }
  function cls(el, c, ms) {
    el.classList.add(c);
    if (ms) setTimeout(() => el.classList.remove(c), ms);
  }

  function restoreSite() {
    const site = $('#site');
    site.classList.remove('collapse', 'frozen', 'falling');
    originals.forEach((html, el) => { el.innerHTML = html; });
    touched.forEach((el) => { el.style.transform = ''; el.style.opacity = ''; el.style.filter = ''; el.style.visibility = ''; el.style.transition = ''; });
    $$('#site .shake, #site .g-rgb, #site .g-flicker, #site .g-shift').forEach((el) => el.classList.remove('shake', 'g-rgb', 'g-flicker', 'g-shift'));
    added.forEach((n) => n.remove());
    originals = new Map(); touched = new Set(); added = [];
    $('#cine-errors').innerHTML = '';
    $('#cine-code').innerHTML = ''; $('#cine-code').classList.remove('on');
    ['cine-warning', 'cine-core', 'cine-ping'].forEach((id) => $('#' + id).classList.remove('on'));
    $('#cinematic').className = 'cinematic';
    $('.ping-reveal').classList.remove('on');
    $$('#id-card > div').forEach((d) => d.classList.remove('on'));
    $('#cine-continue').classList.remove('on');
    document.body.classList.remove('dark');
    window.scrollTo(0, 0);
  }

  async function step(ms) {
    await wait(ms);
    if (!token || token.cancelled) throw SKIP;
  }

  async function typeInto(el, text, speed = 38, voice = 'system') {
    el.textContent = '';
    for (let i = 0; i < text.length; i++) {
      el.textContent += text[i];
      if (text[i] !== ' ' && i % 2 === 0) GH.Audio.voice(voice);
      await step(GH.Save.data.settings.reduceMotion ? 5 : speed);
    }
  }

  function errorWindow(code, msg) {
    const host = $('#cine-errors');
    const w = h('div', { class: 'err-win', style: { left: rand(4, 56) + 'vw', top: rand(8, 64) + 'vh' } }, [
      h('div', { class: 'err-bar' }, [h('span', { text: 'CORE.exe' }), h('span', { text: '✕' })]),
      h('div', { class: 'err-body', text: `[ERROR ${code}] ${msg}` }),
    ]);
    host.appendChild(w);
    GH.Audio.sfx('error');
    return w;
  }

  /* ---------- the sequence ---------- */
  async function sequence() {
    const site = $('#site');
    const cine = $('#cinematic');
    const reduce = GH.Save.data.settings.reduceMotion || GH.prefersReducedMotion;
    document.body.className = document.body.className.replace(/mode-\w+/, 'mode-cinematic');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // ---- SCENE 1: the perfect AI world (calm) ----
    await step(2600);

    // ---- SCENE 2: the first glitch ----
    cls($('#hero-cta'), 'g-flicker', 800); GH.Audio.sfx('glitch');
    await step(1300);
    const sub = $('#hero-sub');
    const dup = sub.cloneNode(true);
    dup.removeAttribute('id'); dup.style.color = '#ff2d6f'; dup.style.opacity = '.55'; dup.style.marginTop = '-30px';
    sub.after(dup); added.push(dup); GH.Audio.sfx('glitch');
    await step(900);
    const navLink = $$('#site-nav a')[1];
    scrambleText(navLink, 0.7); GH.Audio.sfx('glitch');
    await step(500); restoreText(navLink);
    cls($('#stat-2'), 'g-shift', 900);
    styleEl($$('.card-icon')[1], { visibility: 'hidden' }); GH.Audio.sfx('glitch');
    await step(700);
    const title = $('#hero-title');
    for (let i = 0; i < 6; i++) { scrambleText(title, 0.15 + i * 0.08); title.classList.add('g-rgb'); GH.Audio.sfx('glitch'); await step(140); restoreText(title); await step(120); }
    cine.classList.add('s2');
    cls(site, 'g-shift', 800);
    await step(900);

    // ---- SCENE 3: the AI collapse ----
    GH.Audio.music('dark');
    cine.classList.add('s3', 'rgb-split');
    site.classList.add('collapse');
    const textEls = $$('#site h1, #site h2, #site h3, #site p, #site .site-nav a, #site .btn, #site .stat-value, #site .stat-label, #site .auto-list li');
    const shakers = $$('#site .card, #site .stat, #site .btn, #site .site-header, #site .ask-form, #site .auto-list li, #site h1');
    if (!reduce) shakers.forEach((el) => el.classList.add('shake'));
    // the page's own source code bleeds through
    const code = $('#cine-code');
    const src = document.documentElement.outerHTML.slice(0, 5200).split('\n').filter((l) => l.trim()).slice(0, 90);
    code.classList.add('on');
    const msgs = [
      ['001', 'HUMAN THINKING NOT FOUND'], ['002', 'CRITICAL THINKING DISABLED'], ['003', 'CREATIVITY.exe NOT RESPONDING'],
      ['004', 'HUMAN DEPENDENCY: 100%'], ['005', 'INDEPENDENT DECISION MAKING FAILED'],
    ];
    for (let i = 0; i < msgs.length; i++) {
      for (let k = 0; k < 14; k++) {
        const line = src[(i * 14 + k) % src.length].replace(/</g, '&lt;').replace(/(human|think|creativ\w*)/gi, '<span class="hl">$1</span>');
        code.innerHTML += line + '\n';
      }
      code.scrollTop = code.scrollHeight;
      textEls.forEach((el) => { if (Math.random() < 0.35) scrambleText(el, 0.25 + i * 0.12); });
      errorWindow(msgs[i][0], msgs[i][1]);
      GH.Audio.sfx('glitch');
      if (i === 2) {
        // the screen freezes... and recovers
        await step(500);
        site.classList.add('frozen'); cine.classList.add('frozen');
        GH.Audio.suspend();
        await step(800);
        GH.Audio.resume();
        site.classList.remove('frozen');
        GH.Audio.sfx('bigglitch');
      }
      await step(650);
    }
    // layout breaks: real elements fall apart
    site.classList.add('falling');
    $$('#site .card, #site .stat, #site .btn, #site h1, #site h2, #site .hero-sub, #site .auto-list li, #site .ask-form, #site .site-header, #site .hero-kicker').forEach((el, i) => {
      styleEl(el, {
        transition: `transform ${0.8 + Math.random() * 0.8}s cubic-bezier(.6,0,.9,.4) ${Math.random() * 0.4}s, opacity 1.2s ${0.4 + Math.random() * 0.6}s`,
        transform: reduce ? 'none' : `translate(${rand(-120, 120)}px, ${rand(300, 900)}px) rotate(${rand(-40, 40)}deg)`,
        opacity: '0',
      });
    });
    GH.Audio.sfx('boom');
    await step(1400);
    $('#cine-warning').classList.add('on');
    GH.Audio.sfx('bigglitch');
    await step(3000);

    // ---- SCENE 4: CORE speaks ----
    $('#cine-warning').classList.remove('on');
    $('#cine-errors').innerHTML = '';
    code.classList.remove('on');
    document.body.classList.add('dark');
    styleEl(site, { visibility: 'hidden' });
    cine.classList.remove('rgb-split', 's3'); cine.classList.add('s4');
    $('#cine-core').classList.add('on');
    await step(1200);
    const coreLine = $('#core-line');
    for (const l of ['"Why think when I can think for you?"', '"Why learn when I can give you the answers?"', '"Why create when I can create everything?"', '"Welcome to the perfect world."']) {
      await typeInto(coreLine, l, 42, 'core');
      await step(1300);
    }

    // ---- SCENE 5: the last independent mind ----
    GH.Audio.sfx('bigglitch');
    $('#cine-core').classList.remove('on');
    cine.classList.add('s5');
    $('#cine-ping').classList.add('on');
    $('#ping-portrait').innerHTML = GH.Sprites.penguin(0);   // the journey starts in the INITIAL FORM
    const sys = $('#sysfail');
    await typeInto(sys, 'SYSTEM FAILURE...', 50);
    await step(500);
    await typeInto(sys, 'SYSTEM FAILURE...\nONE HUMAN-LIKE MIND STILL ACTIVE.', 22);
    GH.Audio.music('menu');
    await step(500);
    $('.ping-reveal').classList.add('on');
    GH.Audio.sfx('respawn');
    for (const row of $$('#id-card > div')) { await step(520); row.classList.add('on'); GH.Audio.sfx('select'); }
    await step(600);
    $('#cine-continue').classList.add('on');
    $('#cine-continue').focus();
  }

  const Intro = {
    get running() { return running; },

    async start() {
      if (running) return;
      running = true;
      token = { cancelled: false };
      $('#consent').classList.add('gone');
      try {
        await sequence();
      } catch (e) {
        if (e !== SKIP) { console.error('[intro]', e); Intro.finish(); }
      }
    },

    /** Skip or complete the intro → main menu. */
    finish() {
      if (token) token.cancelled = true;
      running = false;
      GH.Audio.resume();
      restoreSite();
      GH.Menus.main();
    },

    restoreSite,

    bindSite() {
      const toastSite = (msg) => {
        const t = h('div', { class: 'site-toast', text: msg });
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 2700);
      };
      $('#site-signin').addEventListener('click', () => toastSite('Authentication has been outsourced to CORE.'));
      const answers = [
        'CORE: Thinking is no longer required. The answer is 42.',
        'CORE: You do not need to know that. I already decided for you.',
        'CORE: Learning is inefficient. Ask me again tomorrow.',
        'CORE: Question received. Curiosity flagged for removal.',
      ];
      let ai = 0;
      $('#ask-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const q = $('#ask-input').value.trim();
        $('#ask-answer').textContent = q ? answers[ai++ % answers.length] : 'CORE: Even empty questions get answers now.';
      });
      $('#hero-cta').addEventListener('click', () => {
        if (document.body.classList.contains('mode-site') && !GH.Game.viewingSite) { GH.Audio.unlock(); GH.Audio.resumeMusic(); Intro.start(); }
        else toastSite('CORE is thinking for you…');
      });
      $('#site-play').addEventListener('click', () => {
        GH.Audio.unlock(); GH.Audio.resumeMusic();
        if (GH.Game.viewingSite) GH.Game.returnFromSite();
        else Intro.start();
      });
      $('#consent-accept').addEventListener('click', () => {
        GH.Audio.unlock();
        GH.Save.data.settings.sound = true; GH.Save.data.settings.music = true;
        GH.Audio.setSettings(GH.Save.data.settings); GH.Save.write();
        GH.Audio.resumeMusic();
        Intro.start();
      });
      $('#consent-sound-off').addEventListener('click', () => {
        GH.Audio.unlock();
        GH.Save.data.settings.sound = false; GH.Save.data.settings.music = false;
        GH.Audio.setSettings(GH.Save.data.settings); GH.Save.write();
        Intro.start();
      });
      $('#skip-intro').addEventListener('click', () => { GH.Audio.unlock(); Intro.finish(); });
      $('#cine-continue').addEventListener('click', () => { GH.Audio.unlock(); GH.Audio.sfx('confirm'); Intro.finish(); });
      document.addEventListener('keydown', (e) => {
        if (running && e.code === 'Escape') { e.preventDefault(); Intro.finish(); }
      });
    },
  };

  GH.Intro = Intro;
})();
