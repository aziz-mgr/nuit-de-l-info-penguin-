/* =====================================================================
   main.js — Boot sequence.
   ===================================================================== */
(function () {
  'use strict';

  function boot() {
    const save = GH.Save.load();
    GH.Audio.setSettings(save.settings);
    GH.Evolution.applyAccent();
    GH.FX.init();
    GH.World.init();
    GH.Dialogue.init();
    GH.HUD.init();
    GH.WebRepair.init();
    GH.Menus.init();
    GH.Input.bindTouch();
    GH.Intro.bindSite();
    GH.Game.init();
    GH.Game.applySettings();

    // Any user gesture unlocks audio (browsers block autoplay until then).
    const unlock = () => { GH.Audio.unlock(); GH.Audio.resumeMusic(); };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    // ?play skips straight to the main menu (handy for judges & testing)
    const params = new URLSearchParams(location.search);
    if (params.has('play') || params.has('skip')) {
      document.getElementById('consent').classList.add('gone');
      GH.Menus.main();
      return;
    }
    // If the visitor just reads the perfect website, the glitch starts on its own.
    setTimeout(() => {
      if (document.body.classList.contains('mode-site') && !GH.Intro.running && !GH.Game.viewingSite) GH.Intro.start();
    }, 9000);
  }

  window.addEventListener('error', (e) => console.error('[GLITCH] uncaught:', e.message));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
