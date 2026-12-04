/* =====================================================================
   dialogue.js — Animated dialogue box with typewriter text, speaker
   portraits and synthesized "voices". Returns Promises so story beats
   can be scripted with async/await.
   ===================================================================== */
(function () {
  'use strict';

  const SPEAKERS = {
    ping:   { name: 'PING', color: '#3cf2ff', portrait: () => GH.Sprites.penguin(GH.Evolution.current()) },
    core:   { name: 'CORE', color: '#ff2d55', portrait: () => GH.Sprites.coreEye() },
    system: { name: 'SYSTEM', color: '#ffc24b', portrait: () => '<div style="font:800 28px monospace;color:#ffc24b">!</div>' },
  };

  let box, nameEl, textEl, portraitEl;
  let resolveLine = null, typing = false, full = '', timer = null;

  function init() {
    box = document.getElementById('dialogue');
    nameEl = document.getElementById('dlg-name');
    textEl = document.getElementById('dlg-text');
    portraitEl = document.getElementById('dlg-portrait');
    box.addEventListener('click', advance);
  }

  function advance() {
    if (!resolveLine) return;
    if (typing) { finishTyping(); return; }
    const r = resolveLine; resolveLine = null;
    GH.Audio.sfx('select');
    r();
  }

  function finishTyping() {
    clearInterval(timer);
    typing = false;
    textEl.textContent = full;
    portraitEl.classList.remove('talking');
  }

  function onKey(e) {
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter' || e.code === 'KeyJ') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) advance();
    } else if (e.code === 'Escape') {
      // ESC skips the whole conversation
      e.preventDefault(); e.stopPropagation();
      skipAll = true; advance(); if (resolveLine) advance();
    }
  }
  let skipAll = false;

  function line(speaker, text) {
    return new Promise((resolve) => {
      const sp = SPEAKERS[speaker] || SPEAKERS.system;
      box.style.setProperty('--dlg-c', sp.color);
      nameEl.textContent = sp.name;
      portraitEl.innerHTML = sp.portrait();
      portraitEl.classList.add('talking');
      full = text;
      textEl.textContent = '';
      typing = true;
      let i = 0;
      const speed = GH.Save.data.settings.reduceMotion ? 8 : 24;
      clearInterval(timer);
      timer = setInterval(() => {
        i += 1;
        textEl.textContent = full.slice(0, i);
        if (i % 2 === 0 && full[i] !== ' ') GH.Audio.voice(speaker);
        if (i >= full.length) finishTyping();
      }, speed);
      resolveLine = resolve;
    });
  }

  const Dialogue = {
    init,
    active: false,
    /** lines: [[speaker, text], ...] */
    async play(lines) {
      if (!lines || !lines.length) return;
      Dialogue.active = true;
      skipAll = false;
      box.classList.add('on');
      document.addEventListener('keydown', onKey, true);
      try {
        for (const [sp, txt] of lines) {
          if (skipAll) break;
          await line(sp, txt);
        }
      } finally {
        document.removeEventListener('keydown', onKey, true);
        box.classList.remove('on');
        clearInterval(timer);
        typing = false; resolveLine = null;
        Dialogue.active = false;
        GH.Input.clear();
      }
    },
  };

  GH.Dialogue = Dialogue;
})();
