/* =====================================================================
   game.js — Engine & orchestration.
   - requestAnimationFrame loop with a FIXED physics timestep (1/120 s)
     driven by real delta time → frame-rate independent movement.
   - Camera rendered with a single CSS transform on the world container.
   - Interactions between PING and the real DOM elements (terminals,
     portals, buttons, ladders, inputs, spans, paragraphs…).
   - Level flow, checkpoints, deaths, the final HUMAN INTELLIGENCE
     ANALYSIS stage, endings, saving.
   ===================================================================== */
(function () {
  'use strict';
  const { aabb, clamp, $, wait, h } = GH.util;
  const STEP = 1 / 120;
  const PHYS_ACTIONS = ['jump', 'attack', 'dash', 'freeze', 'shift']; // edges read inside the fixed step

  const G = {
    state: 'none',        // none | menu | play | paused | modal | cutscene | ending
    def: null, stats: null, run: null,
    cam: { x: 0, y: 0, s: 1, vw: 0, vh: 0 },
    checkpoint: null, objectiveText: '', viewingSite: false,
    acc: 0, last: 0, runId: 0, previewX: 0,

    init() {
      G.viewport = $('#viewport');
      G.worldEl = $('#world');
      // parallax layers: [element, depth factor, tile width in px] (tile = CSS background/mask repeat;
      // 0 = the sector's sky set piece, which never wraps and drifts very slowly)
      G.px = [['.px-sky', 0.03, 300], ['.px-set', 0.02, 0], ['.px-atmo', 0.05, 800], ['.px-far', 0.08, 1600], ['.px-mid', 0.2, 1400], ['.px-sea', 0.35, 1200], ['.px-snow', 0.5, 240]]
        .map(([sel, k, tile]) => ({ el: $(sel), k, tile }));

      GH.bus.on('world:switch', ({ it, ev }) => {
        if (G.state !== 'play') return;
        if (ev.isTrusted && G.dist(it) > 170) return G.toast('PING must be next to the button to press it.', 'bad');
        G.pressSwitch(it);
      });
      GH.bus.on('world:portal', ({ it, ev }) => {
        if (G.state !== 'play') return;
        if (ev.isTrusted && G.dist(it) > 150) return G.toast('Walk PING into the portal, then press ▲ / W.', 'bad');
        G.enterPortal(it);
      });
      GH.bus.on('world:terminalClick', ({ it, ev }) => {
        if (G.state !== 'play') return;
        if (ev.isTrusted && G.dist(it) > 160) return G.toast('Walk PING to the terminal first.', 'bad');
        G.openTerminal(it);
      });
      GH.bus.on('world:shiftClick', (it) => {
        if (G.state !== 'play') return;
        const sh = GH.World.shiftables.find((s) => s.it === it);
        if (sh && G.shiftDist(sh) <= GH.Player.C.SHIFT_RANGE) G.doShift(sh);
        else G.toast('Too far. DOM SHIFT range is limited: move closer.', 'bad');
      });
      // PING's evolution form (cinematic, gallery equip) dresses the world PING immediately
      GH.bus.on('evolution:change', ({ form }) => { if (GH.Player.el && GH.Player.form !== form) GH.Player.setForm(form); });
      GH.bus.on('world:logicSolved', (g) => {
        GH.Audio.sfx('success');
        G.toast(`Logic gate ${g.op} satisfied: door opened.`, 'good');
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { if (G.state === 'play') G.togglePause(); GH.Audio.suspend(); }
        else GH.Audio.resume();
      });
      window.addEventListener('resize', () => G.camera(0, true));
      requestAnimationFrame(G.frame);
    },

    /* =================== MAIN LOOP =================== */
    frame(ts) {
      requestAnimationFrame(G.frame);
      const dt = Math.min(0.05, (ts - (G.last || ts)) / 1000);
      G.last = ts;
      GH.Input.frame();
      try {
        if (G.state === 'play') G.play(dt);
        else if (G.state === 'paused') { if (GH.Input.pressed('pause')) G.togglePause(); }
        else if (G.state === 'menu') G.preview(dt);
        if (GH.World.section && G.state !== 'menu') G.render(dt);
      } catch (e) {
        console.error('[game] frame error', e);
      }
    },

    play(dt) {
      const I = GH.Input;
      if (I.pressed('pause')) { G.togglePause(); return; }
      G.acc += dt;
      let n = 0;
      while (G.acc >= STEP && n < 8) {
        GH.World.update(STEP);
        GH.Player.update(STEP);
        GH.Enemies.update(STEP, GH.World.frozen);
        G.acc -= STEP; n++;
      }
      if (n >= 8) G.acc = 0;
      // >120 Hz displays: a frame can run zero physics steps; don't lose its key presses
      if (n === 0) I.carry(PHYS_ACTIONS);
      G.stats.time += dt;
      G.interact(dt);
      GH.FX.update(dt);
    },

    render(dt) {
      GH.Player.render();
      GH.Enemies.render();
      G.camera(dt);
      GH.FX.render(G.cam);
      GH.HUD.update(G);
      GH.WebRepair.tick(G);
    },

    /* =================== CAMERA =================== */
    camera(dt, snap) {
      const W = innerWidth, H = innerHeight;
      let s = H / 900;
      const minW = H > W ? 560 : 760;   // portrait phones: zoom in so the world fills more of the screen
      if (W / s < minW) s = W / minW;
      const vw = W / s, vh = H / s;
      const c = G.cam;
      if (c.s !== s) G.viewport.style.setProperty('--vs', s.toFixed(4));   // scales the 1600×900 sky set piece
      c.s = s; c.vw = vw; c.vh = vh;
      if (!GH.World.section) return;
      const P = GH.Player;
      let tx, ty;
      if (G.state === 'menu') { tx = G.previewX; ty = GH.World.H - vh; }
      else {
        tx = P.cx - vw * 0.42 + P.face * 60;
        ty = P.cy - vh * 0.58;
      }
      const WW = GH.World.W, WH = GH.World.H;
      tx = WW <= vw ? (WW - vw) / 2 : clamp(tx, 0, WW - vw);
      ty = WH <= vh ? WH - vh : clamp(ty, 0, WH - vh);
      if (snap || !dt) { c.x = tx; c.y = ty; }
      else { const k = 1 - Math.exp(-dt * 7); c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; }
      const sx = GH.FX.shakeX, sy = GH.FX.shakeY;
      G.worldEl.style.transform = `translate3d(${(-c.x * s + sx).toFixed(1)}px, ${(-c.y * s + sy).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
      G.backdrop(c.x);
    },
    /** GPU-only parallax: each layer is one tile wider than the screen and wraps by its tile width. */
    backdrop(x) {
      const s = G.cam.s;
      for (const L of G.px) {
        const d = x * s * L.k;
        L.el.style.transform = `translate3d(${(-(L.tile ? d % L.tile : d)).toFixed(1)}px, 0, 0)`;
      }
    },
    toScreen(wx, wy) { return [(wx - G.cam.x) * G.cam.s, (wy - G.cam.y) * G.cam.s]; },

    /* =================== INTERACTIONS =================== */
    dist(it) {
      const P = GH.Player, r = it.rect;
      return Math.hypot(P.cx - (r.x + r.w / 2), P.cy - (r.y + r.h / 2));
    },
    shiftDist(sh) {
      const P = GH.Player;
      const ref = sh.it.body || sh.ladder;
      return Math.hypot(P.cx - (ref.x + ref.w / 2), P.cy - (ref.y + ref.h / 2));
    },

    interact(dt) {
      const P = GH.Player, W = GH.World, I = GH.Input, st = G.stats;
      const pr = P.rect();
      if (P.dead) { GH.HUD.prompt(null); return; }

      // collectibles (<span>)
      for (const f of W.fish) if (!f.got && aabb(pr, f.rect)) {
        f.got = true; f.el.classList.add('got'); st.fish++;
        GH.Audio.sfx('collect');
        GH.FX.burst(f.rect.x + 13, f.rect.y + 9, { n: 10, color: ['#ffb347', '#fff3d6', '#3ee6ff'], speed: 180, grav: 0 });
        setTimeout(() => f.el.remove(), 420);
      }
      for (const c of W.cores) if (!c.got && aabb(pr, c.rect)) {
        c.got = true; c.el.classList.add('got'); st.cores++;
        GH.Audio.sfx('datacore');
        GH.FX.burst(c.rect.x + 15, c.rect.y + 15, { n: 40, color: ['#ffb347', '#fff'], speed: 300, grav: 0 });
        G.toast('DATA CORE recovered (secret ' + st.cores + '/' + st.coresTotal + ')', 'good');
        setTimeout(() => c.el.remove(), 420);
      }
      // hazards (ice spikes, lasers)
      if (!P.invulnerable) for (const hz of W.hazards) {
        if (!hz.active) continue;
        const r = hz.rect;
        if (aabb(pr, r)) { P.damage(1, hz.laser ? P.cx - P.face : r.x + r.w / 2); break; }
      }
      // checkpoints (<aside>)
      for (const c of W.checkpoints) if (!c.active && aabb(pr, { x: c.rect.x - 10, y: c.rect.y, w: c.rect.w + 20, h: c.rect.h })) {
        W.checkpoints.forEach((o) => { o.active = false; o.el.classList.remove('active'); });
        c.active = true; c.el.classList.add('active');
        G.checkpoint = { x: c.rect.x, y: c.rect.y + c.rect.h };
        GH.Audio.sfx('checkpoint');
        G.toast('Checkpoint saved.');
      }
      // falling out of the world
      if (P.y > W.H + 60) G.fellOut();

      // DOM SHIFT highlighting (only toggles classes when state changes)
      for (const sh of W.shiftables) {
        const ready = G.shiftDist(sh) <= P.C.SHIFT_RANGE;
        if (ready !== sh.ready) { sh.ready = ready; sh.it.el.classList.toggle('shift-ready', ready); }
      }

      // elevators controlled by a real <input type="range">
      for (const e of W.elevators) {
        const on = P.onGround && P.ground === e.it.body;
        if (on === e.input.disabled) e.input.disabled = !on;
        if (on) {
          const d = (I.down('up') ? 1 : 0) - (I.down('down') ? 1 : 0);
          if (d) { e.value = clamp(e.value + d * 60 * dt, 0, 100); e.input.value = Math.round(e.value); }
          if (e.value >= 99 && !e.reached) { e.reached = true; G.puzzle(e.it.def.puzzle); }
        }
      }

      // nearest interactable → prompt + ▲/W/ENTER
      let target = null, text = '';
      for (const t of W.terminals) if (aabb(pr, { x: t.rect.x - 20, y: t.rect.y, w: t.rect.w + 40, h: t.rect.h })) { target = t; text = t.solved ? '✓ SOLVED' : '▲ ACCESS TERMINAL'; }
      if (!target) for (const p of W.portals) if (aabb(pr, p.rect)) { target = p; text = p.def.locked ? '🔒 SOLVE ALL TERMINALS' : '▲ ENTER PORTAL'; }
      if (!target) for (const s of W.switches) if (G.dist(s) < 70) { target = s; text = (s.def.once && s.on) ? '✓ ACTIVATED' : 'J / ▲ PRESS BUTTON'; }
      if (!target) for (const e of W.elevators) if (!e.input.disabled) { target = e.it; text = '▲ W / S ▼  MOVE ELEVATOR'; }
      W.terminals.forEach((t) => { const near = t === target; if (near !== t.near) { t.near = near; t.el.classList.toggle('near', near); } });
      if (target) {
        const [sx, sy] = G.toScreen(target.rect.x + target.rect.w / 2, target.rect.y - 8);
        GH.HUD.prompt(text, sx, sy);
        if (I.pressed('up') || I.pressed('interact')) {
          if (W.terminals.includes(target)) { if (!target.solved) G.openTerminal(target); }
          else if (W.portals.includes(target)) target.el.click();   // real anchor click
          else if (W.switches.includes(target)) target.el.click();  // real button click
        }
      } else {
        const sh = W.shiftables.find((s) => s.ready);
        if (sh && P.abilities.shift) {
          const ref = sh.it.body || sh.ladder;
          const [sx, sy] = G.toScreen(ref.x + ref.w / 2, ref.y - 26);
          GH.HUD.prompt('E  DOM SHIFT', sx, sy);
        } else GH.HUD.prompt(null);
      }
    },

    onAttack(hb) {
      GH.Enemies.hitRect(hb);
      for (const b of GH.World.breakables) if (b.body.active && aabb(hb, b.rect)) { GH.World.smash(b); G.stats.smashed = (G.stats.smashed || 0) + 1; }
      for (const s of GH.World.switches) if (aabb(hb, s.rect)) s.el.click();
    },

    pressSwitch(it) {
      const d = it.def;
      if (d.once && it.on) return G.toast('Already activated.');
      const gate = GH.World.logic.find((g) => g.inputs.includes(d.id));
      if (gate && gate.satisfied) return;
      it.on = d.once ? true : !it.on;
      it.el.classList.toggle('on', it.on);
      it.el.setAttribute('aria-pressed', String(it.on));
      GH.Audio.sfx('switch');
      GH.FX.burst(it.rect.x + it.rect.w / 2, it.rect.y, { n: 12, color: ['#fff', '#3cf2ff'], speed: 160 });
      if (d.msg) G.toast(d.msg);
      if (d.decision) G.decide(d.decision);
      if (d.trap) {
        G.toast('CORE ▸ "Excellent choice. Trust me."', 'bad');
        setTimeout(() => { if (G.state === 'play') G.toast('Bridge α was a hallucination. The sensor log was right.', 'bad', 3600); }, 1900);
      }
      if (d.targets && it.on) GH.World.trigger(d.targets);
      if (gate) { GH.World.evalLogic(); if (gate.satisfied) G.puzzle(gate.puzzle); }
    },

    enterPortal(it) {
      const d = it.def, P = GH.Player;
      if (d.locked) { GH.Audio.sfx('fail'); return G.toast('Exit locked: solve every terminal in this sector first.', 'bad'); }
      if (d.kind === 'exit') return G.completeLevel();
      GH.Audio.sfx('portal');
      GH.FX.burst(P.cx, P.cy, { n: 40, color: ['#3cf2ff', '#fff', '#9b5cff'], speed: 320, grav: 0 });
      if (d.decision) G.decide(d.decision);
      P.x = d.to.x; P.y = d.to.y - P.h; P.vx = 0; P.vy = 0;
      G.camera(0, true);
      GH.FX.burst(P.cx, P.cy, { n: 40, color: ['#3cf2ff', '#fff'], speed: 320, grav: 0 });
      if (d.phishing) {
        GH.Save.data.phishing++;
        P.inv = 0; P.damage(1, P.cx + 1);
        GH.FX.flash('red');
        G.toast(`PHISHING! "${d.url}" was a fake domain. Read URLs before you click.`, 'bad', 4200);
      } else if (d.decision && d.decision.good) G.toast('Legitimate link: real domain, HTTPS. Well spotted.', 'good');
    },

    /** Record an in-world decision (only the first choice per decision counts). */
    decide(dec) {
      if (G.run.decisions[dec.id]) return;
      G.run.decisions[dec.id] = { id: dec.id, good: !!dec.good, level: G.def.id };
    },
    puzzle(id) { if (id && !G.run.puzzles.has(id)) { G.run.puzzles.add(id); } },

    tryShift() {
      const P = GH.Player;
      let best = null, bd = Infinity;
      for (const sh of GH.World.shiftables) { const d = G.shiftDist(sh); if (d <= P.C.SHIFT_RANGE && d < bd) { bd = d; best = sh; } }
      if (!best) { GH.Audio.sfx('select'); G.toast('Nothing to DOM SHIFT nearby. Look for glowing dashed elements.'); return; }
      G.doShift(best);
    },
    doShift(sh) {
      const P = GH.Player;
      if (P.shiftCd > 0) return;
      if (!GH.World.shift(sh)) return;
      P.shiftT = 0.45; P.shiftCd = P.C.SHIFT_CD;
      GH.Audio.sfx('shift');
      const ref = sh.it.body || sh.ladder;
      GH.FX.burst(ref.x + ref.w / 2, ref.y + ref.h / 2, { n: 30, color: ['#3cf2ff', '#2f7bff', '#fff'], speed: 260, grav: 0 });
      G.puzzle(sh.it.def.puzzle);
    },

    onSecret(body) {
      const el = body.el;
      if (el.classList.contains('found')) return;
      el.classList.add('found');
      el.textContent = '<footer> hidden path';
      GH.Audio.sfx('checkpoint');
      G.toast('Hidden <footer> path discovered!', 'good');
    },

    /* =================== TERMINALS / CHALLENGES =================== */
    async openTerminal(it) {
      if (it.solved || G.state !== 'play') return;
      const d = it.def;
      G.state = 'modal';
      GH.HUD.prompt(null);
      GH.Audio.sfx('confirm');
      if (!it.challenge) {
        const used = G.run.records.map((r) => r.id).concat(G.run.served || []);
        it.challenge = GH.Challenges.pick(d.cat, d.tier || 1, used);
        G.run.served = (G.run.served || []).concat(it.challenge.id);
        it.cstate = null;
      }
      const opts = { cat: d.cat, title: 'TERMINAL ' + d.id, story: d.story };
      if (it.cstate) opts.state = it.cstate;
      const res = await GH.Challenges.run(it.el, it.challenge, opts);
      it.cstate = opts.state;
      if (res.record) {
        res.record.term = d.id;              // which terminal (WEB INTEGRITY node) this answer belongs to
        G.run.records.push(res.record);
        G.markSolved(it, res.record);
        GH.Restoration.onTerminal(it, res.record);   // correct answers repair the world (once); revealed ones don't
        GH.World.trigger(d.opens || []);
        G.stats.solved++;
        G.setObjective(G.def.objectives[Math.min(G.stats.solved, G.def.objectives.length - 1)]);
        if (G.stats.solved >= G.def.terminals) G.toast('All terminals solved. The exit portal is open!', 'good', 3200);
      }
      if (G.state === 'modal') G.state = 'play';
      GH.Input.clear();
    },
    markSolved(it, rec) {
      it.solved = true;
      it.el.classList.add('solved');
      const stEl = it.el.querySelector('.term-status');
      if (stEl) stEl.textContent = rec.correct ? 'SOLVED ✓' : 'REVEALED';
      GH.FX.burst(it.rect.x + it.rect.w / 2, it.rect.y + 30, { n: 30, color: ['#34f5a2', '#fff'], speed: 260 });
    },

    /* =================== FLOW =================== */
    setMode(mode) {
      document.body.className = document.body.className.replace(/mode-\w+/, 'mode-' + mode);
      G.applySettings();
    },

    teardown() {
      G.runId++;
      GH.Player.endFreeze(true);
      GH.Enemies.clear();
      GH.World.destroy();
      GH.FX.clear();
      GH.HUD.prompt(null);
    },

    buildLevel(def) {
      G.setMode('game');
      G.teardown();
      G.def = def;
      const sec = GH.World.build(def);
      GH.Player.create(sec);
      GH.Player.abilities = Object.assign({}, def.abilities);
      GH.Player.reset(def.spawn.x, def.spawn.y);
      GH.Enemies.spawnAll(sec, GH.World.enemySpawns);
      G.checkpoint = { x: def.spawn.x, y: def.spawn.y };
      G.stats = { time: 0, deaths: 0, fish: 0, fishTotal: GH.World.fish.length, cores: 0, coresTotal: GH.World.cores.length, solved: 0, terminals: def.terminals, kills: 0, dashes: 0 };
      G.run = { records: [], decisions: {}, puzzles: new Set(), served: [] };
      G.viewport.className = 'viewport theme-' + def.theme;
      GH.Restoration.enter(def.theme, def.id);       // the sector's cinematic backdrop, in its saved restoration state
      $('#modal-host').className = 'modal-host theme-' + def.theme;
      GH.HUD.setLevel(def);
      GH.WebRepair.sync();                            // the LIVE WEB REPAIR mini site, in its saved repair state
      G.setObjective(def.objectives[0]);
      G.acc = 0;
      G.camera(0, true);
      GH.Audio.music(def.music);
    },

    async startLevel(i) {
      GH.Menus.close();
      const def = GH.Levels.list[i]();
      G.buildLevel(def);
      GH.HUD.wipe(def);                                 // sector transition (visual only, never delays the build)
      const id = G.runId;
      G.state = 'cutscene';
      GH.HUD.banner(`SECTOR ${i + 1} · ${def.catLabel}`, def.name, 'ASSESSMENT: ' + def.catLabel);
      await wait(1500);
      if (id !== G.runId) return;
      await GH.Dialogue.play(def.intro);
      if (id !== G.runId) return;
      if (def.newAbility) {
        GH.HUD.banner('NEW ABILITY UNLOCKED', def.newAbility.name, `[ ${def.newAbility.key} ] ${def.newAbility.desc}`);
        GH.Audio.sfx('datacore');
      }
      G.state = 'play';
      GH.Input.clear();
    },

    continueGame() {
      const u = GH.Save.data.unlocked;
      GH.Menus.close();
      if (u >= 5) G.startAnalysis(); else G.startLevel(u - 1);
    },

    async completeLevel() {
      if (G.state !== 'play') return;
      const def = G.def, P = GH.Player, st = G.stats;
      G.state = 'cutscene';
      P.pose = 'victory'; P.vx = 0;
      GH.HUD.prompt(null);
      GH.Audio.sfx('victory');
      GH.FX.burst(P.cx, P.cy, { n: 80, color: [def.color, '#fff'], speed: 500, grav: 200 });
      GH.HUD.banner('SECTOR RESTORED', def.name, 'HUMAN THINKING +1');
      GH.Restoration.onSectorComplete(def);           // +5% WEB INTEGRITY: the sector's environment stabilises
      // commit this run's results to the save
      const save = GH.Save.data;
      save.challenges[def.id] = G.run.records;
      save.aiDecisions = save.aiDecisions.filter((d) => d.level !== def.id).concat(Object.values(G.run.decisions));
      save.levelStats[def.id] = { time: Math.round(st.time), deaths: st.deaths, fish: st.fish, fishTotal: st.fishTotal, cores: st.cores, coresTotal: st.coresTotal, par: def.par, kills: st.kills };
      save.completed[def.id] = true;
      save.unlocked = Math.max(save.unlocked, def.index + 2);
      GH.Save.write();
      // first completion of this sector: PING evolves. Saved right now (silently: the cinematic reveals it)
      const evo = GH.Evolution.pendingFor(def.id), evoFrom = GH.Evolution.current();
      if (evo > 0) GH.Evolution.commit(evo, true);
      const id = G.runId;
      await wait(1600);
      if (id !== G.runId) return;
      await GH.Dialogue.play(def.outro);
      if (id !== G.runId) return;
      if (evo > 0) { await GH.Evolve.play(evo, def, evoFrom); if (id !== G.runId) return; }
      G.state = 'ending';
      GH.Menus.levelComplete(def, save.levelStats[def.id], evo, () => {
        GH.Menus.close();
        if (def.index < 3) G.startLevel(def.index + 1); else G.startAnalysis();
      });
    },

    fellOut() {
      const P = GH.Player;
      if (P.dead) return;
      if (P.inv <= 0) { P.hp -= 1; GH.Audio.sfx('hurt'); GH.bus.emit('player:hp', { hp: P.hp, lost: true }); }
      if (P.hp <= 0) { P.dead = true; G.onPlayerDeath(); return; }
      const hp = P.hp;
      P.reset(G.checkpoint.x, G.checkpoint.y, false);
      P.hp = hp; P.inv = 1.2;
      GH.Audio.sfx('respawn');
      G.camera(0, true);
      G.toast('Fell into corrupted data. Back to the checkpoint.', 'bad');
    },

    onPlayerDeath() {
      const id = G.runId;
      G.stats.deaths++;
      GH.Audio.sfx('defeat');
      G.toast('PING CRASHED… rebooting at the last checkpoint.', 'bad');
      setTimeout(() => {
        if (id !== G.runId) return;
        GH.Player.reset(G.checkpoint.x, G.checkpoint.y, true);
        GH.Player.abilities = Object.assign({}, G.def.abilities);
        GH.Audio.sfx('respawn');
        G.camera(0, true);
      }, 1200);
    },

    /* ============ FINAL STAGE: HUMAN INTELLIGENCE ANALYSIS ============ */
    /** True when all four sectors have been completed (the analysis needs real data). */
    analysisReady() {
      const save = GH.Save.data;
      return save.unlocked >= 5 && GH.Save.LEVEL_IDS.every((id) => save.completed[id]);
    },

    /**
     * The final stage. Reads the player's real answers, attempts, clues,
     * response times, CORE interactions and in-world decisions (all already
     * in the save), runs the scoring engine, decides the ending, stores the
     * final results, then shows the ending and the results dashboard.
     */
    async startAnalysis() {
      if (!G.analysisReady()) { GH.Menus.levelSelect(); return; }
      G.teardown();
      G.def = null;
      G.setMode('menu');
      G.state = 'cutscene';
      const id = G.runId;
      const save = GH.Save.data;
      G.viewport.className = 'viewport theme-ai';
      GH.Restoration.enter('ai', 'ai');
      const preview = GH.Scoring.compute(save);
      await GH.Menus.analysisScan(preview);
      if (id !== G.runId) return;
      // commit: the ending is part of the result, so compute once more with it
      save.ending = preview.ending;
      const res = GH.Scoring.compute(save);
      save.analysis = GH.Scoring.snapshot(res);
      save.completed.analysis = true;
      GH.Save.recordAssessment(res.total);          // result + ending state saved before either ending plays
      G.state = 'ending';
      // the score decides the original website's fate (strictly above 50 restores it completely)
      if (GH.Integrity.passes(res.total)) {
        await GH.Restoration.restoreEnding(res);
        if (id !== G.runId) return;
        GH.Menus.ending(save.ending, () => GH.Dashboard.show(), res);
      } else G.notReady(res);
    },

    /** Score <= 50: the website stays partly broken; train, retake, or look at the full results. */
    async notReady(res) {
      const id = G.runId;
      const act = await GH.Restoration.notReadyEnding(res);
      if (id !== G.runId) return;
      if (act.type === 'train') G.startLevel(act.level);
      else if (act.type === 'retry') G.startAnalysis();
      else if (act.type === 'ending') GH.Menus.ending(GH.Save.data.ending, () => GH.Dashboard.show(), res, ['⟲ TRAINING PLAN & RETAKE', () => G.notReady(res)]);
      else GH.Menus.main();
    },

    /* =================== MENU / SITE =================== */
    toMenu() {
      G.teardown();
      G.state = 'menu';
      G.setMode('menu');
      G.def = null;
      // a living backdrop: LOGIC CITY built from real elements, slowly panning
      const def = GH.Levels.list[0]();
      def.elements = def.elements.filter((e) => e.t !== 'enemy');
      G.viewport.className = 'viewport theme-logic';
      GH.World.build(def);
      GH.Restoration.enter('logic', 'logic');
      G.previewX = 0;
      G.camera(0, true);
    },
    preview(dt) {
      if (!GH.World.section) return;
      G.previewX += 45 * dt;
      if (G.previewX > GH.World.W - G.cam.vw) G.previewX = 0;
      GH.World.update(dt);
      G.camera(dt);
      GH.FX.render(G.cam);
    },

    viewSite() {
      GH.Menus.close();
      G.teardown();
      G.state = 'none';
      G.viewingSite = true;
      GH.Intro.restoreSite();
      G.setMode('site');
      GH.Audio.music(null);
      const c = $('#consent');
      c.classList.remove('gone');
      c.innerHTML = '';
      c.append(
        h('div', { class: 'consent-text', html: '<strong>Original website restored.</strong> Nothing was harmed: the collapse was only an illusion.' }),
        h('div', { class: 'consent-actions' }, [h('button', { class: 'btn btn-primary btn-small', type: 'button', text: '↩ Return to the game', onclick: () => G.returnFromSite() })]),
      );
    },
    returnFromSite() {
      G.viewingSite = false;
      $('#consent').classList.add('gone');
      GH.Menus.main();
    },
    replayIntro() {
      G.teardown();
      G.state = 'none';
      G.viewingSite = false;
      GH.Intro.restoreSite();
      G.setMode('site');
      GH.Audio.music(null);
      window.scrollTo(0, 0);
      GH.Intro.start();
    },

    /* =================== HELPERS =================== */
    togglePause() {
      if (G.state === 'play') { G.state = 'paused'; GH.HUD.prompt(null); GH.Menus.pause(); }
      else if (G.state === 'paused') { GH.Menus.close(); G.state = 'play'; GH.Input.clear(); G.last = performance.now(); }
    },
    async cutscene(fn) {
      const prev = G.state;
      G.state = 'cutscene';
      try { await fn(); } finally { if (G.state === 'cutscene') G.state = prev === 'cutscene' ? 'play' : prev; GH.Input.clear(); }
    },
    say(lines) { return G.cutscene(() => GH.Dialogue.play(lines)); },
    toast(msg, kind, ms) { GH.HUD.toast(msg, kind, ms); },
    setObjective(t) { G.objectiveText = t; GH.HUD.objective(t); },

    applySettings() {
      const s = GH.Save.data.settings;
      document.body.classList.toggle('reduce-motion', !!s.reduceMotion);
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      document.body.classList.toggle('touch-on', s.touch === 'on' || (s.touch === 'auto' && coarse));
    },
  };

  GH.Game = G;
})();
