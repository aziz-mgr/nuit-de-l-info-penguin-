/* =====================================================================
   input.js — Keyboard + touch → abstract actions, with per-frame
   edge detection ("pressed this frame") for responsive controls.
   ===================================================================== */
(function () {
  'use strict';

  const KEYMAP = {
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    Space: 'jump',
    KeyJ: 'attack',
    KeyE: 'shift',
    KeyQ: 'freeze',
    ShiftLeft: 'dash', ShiftRight: 'dash',
    Escape: 'pause', KeyP: 'pause',
    Enter: 'interact', NumpadEnter: 'interact',
  };
  // keys whose default browser behaviour (scrolling) we block during play
  const BLOCK = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

  const held = new Set();
  let queue = new Set();     // pressed since last frame()
  let releasedQ = new Set();
  let pressed = new Set();   // snapshot for the current frame
  let released = new Set();
  let enabled = true;

  function isFormTarget(t) {
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  }

  function press(action) {
    if (!held.has(action)) queue.add(action);
    held.add(action);
    GH.bus.emit('input:press', action);
  }
  function release(action) {
    held.delete(action);
    releasedQ.add(action);
  }

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    const inGame = document.body.classList.contains('mode-game');
    // Let real form controls (challenge inputs, the site's form) behave normally
    // (composedPath: inside a Shadow DOM, like the LIVE WEB REPAIR mini site, e.target is retargeted to the host)
    if (isFormTarget(e.composedPath ? e.composedPath()[0] : e.target) && action !== 'pause') return;
    if (inGame && BLOCK.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    press(action);
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) release(action);
  });
  window.addEventListener('blur', () => { held.forEach((a) => releasedQ.add(a)); held.clear(); });

  /* ---------- touch buttons ---------- */
  function bindTouch() {
    GH.util.$$('#touch [data-key]').forEach((btn) => {
      const map = { left: 'left', right: 'right', up: 'up', down: 'down', jump: 'jump', attack: 'attack', shift: 'shift', freeze: 'freeze', dash: 'dash' };
      const action = map[btn.dataset.key];
      const on = (e) => { e.preventDefault(); btn.classList.add('pressed'); press(action); };
      const off = (e) => { e.preventDefault(); btn.classList.remove('pressed'); release(action); };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  GH.Input = {
    bindTouch,
    /** Call once at the start of each rendered frame. */
    frame() {
      pressed = queue; queue = new Set();
      released = releasedQ; releasedQ = new Set();
    },
    down: (a) => enabled && held.has(a),
    pressed: (a) => enabled && pressed.has(a),
    released: (a) => released.has(a),
    /** Remove an edge so it is not handled twice in one frame. */
    consume(a) { pressed.delete(a); },
    /** Keep unhandled edges for the next frame. Used when a short frame (high refresh rate)
        ran no fixed physics step, so presses are not silently dropped. */
    carry(actions) {
      for (const a of actions) {
        if (pressed.has(a)) queue.add(a);
        if (released.has(a)) releasedQ.add(a);
      }
    },
    clear() { held.clear(); queue.clear(); pressed.clear(); },
    set enabled(v) { enabled = v; if (!v) GH.Input.clear(); },
    get enabled() { return enabled; },
  };
})();
