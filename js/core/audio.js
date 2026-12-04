/* =====================================================================
   audio.js — Fully synthesized audio (Web Audio API). No files needed.
   - SFX: oscillators + filtered noise
   - Music: a tiny look-ahead step sequencer with per-zone themes
   - Respects autoplay rules: nothing plays until unlock() on a gesture.
   ===================================================================== */
(function () {
  'use strict';

  let ctx = null, master, sfxBus, musicBus, noiseBuf, crusher;
  let settings = { sound: true, music: true, master: 0.8, musicVol: 0.5, sfxVol: 0.8 };

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
    } catch (e) { return false; }
    master = ctx.createGain();
    sfxBus = ctx.createGain();
    musicBus = ctx.createGain();
    // gentle compressor keeps things from clipping
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    sfxBus.connect(master); musicBus.connect(master);
    master.connect(comp); comp.connect(ctx.destination);
    // white noise buffer reused by all noise-based sounds
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // waveshaper used for the "glitch / shadow" grit
    crusher = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.round(x * 4) / 4; }
    crusher.curve = curve;
    crusher.connect(sfxBus);
    applyLevels();
    return true;
  }

  function applyLevels() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(settings.master, t, 0.05);
    sfxBus.gain.setTargetAtTime(settings.sound ? settings.sfxVol : 0, t, 0.05);
    musicBus.gain.setTargetAtTime(settings.music ? settings.musicVol * 0.55 : 0, t, 0.08);
  }

  /* ---------- primitive voices ---------- */
  function tone({ f = 440, f2 = null, dur = 0.15, type = 'square', vol = 0.2, attack = 0.005, at = 0, dest = null, detune = 0 }) {
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise({ dur = 0.2, vol = 0.2, freq = 2000, q = 1, type = 'bandpass', at = 0, f2 = null, dest = null }) {
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(freq, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  /* ---------- SFX library ---------- */
  const SFX = {
    jump: () => tone({ f: 320, f2: 640, dur: 0.14, type: 'square', vol: 0.12 }),
    djump: () => { tone({ f: 480, f2: 980, dur: 0.16, type: 'square', vol: 0.1 }); tone({ f: 720, f2: 1400, dur: 0.12, type: 'triangle', vol: 0.08, at: 0.03 }); },
    land: () => noise({ dur: 0.06, vol: 0.12, freq: 400, type: 'lowpass' }),
    attack: () => { noise({ dur: 0.1, vol: 0.18, freq: 3000, f2: 800, q: 2 }); tone({ f: 900, f2: 300, dur: 0.08, type: 'sawtooth', vol: 0.05 }); },
    smash: () => { noise({ dur: 0.35, vol: 0.35, freq: 1200, f2: 200, q: 0.7 }); tone({ f: 140, f2: 50, dur: 0.3, type: 'square', vol: 0.15 }); },
    hit: () => { tone({ f: 600, f2: 120, dur: 0.12, type: 'square', vol: 0.15 }); noise({ dur: 0.08, vol: 0.15, freq: 2500 }); },
    kill: () => { tone({ f: 880, f2: 110, dur: 0.25, type: 'sawtooth', vol: 0.1 }); noise({ dur: 0.25, vol: 0.12, freq: 1500, f2: 300 }); },
    hurt: () => { tone({ f: 220, f2: 70, dur: 0.3, type: 'sawtooth', vol: 0.18 }); noise({ dur: 0.2, vol: 0.2, freq: 900, dest: crusher }); },
    collect: () => { tone({ f: 1046, dur: 0.07, type: 'square', vol: 0.08 }); tone({ f: 1568, dur: 0.12, type: 'square', vol: 0.08, at: 0.06 }); },
    datacore: () => [0, 4, 7, 12, 16].forEach((s, i) => tone({ f: mtof(76 + s), dur: 0.18, type: 'triangle', vol: 0.12, at: i * 0.06 })),
    switch: () => { tone({ f: 200, dur: 0.05, type: 'square', vol: 0.15 }); tone({ f: 1200, dur: 0.05, type: 'square', vol: 0.08, at: 0.04 }); },
    door: () => { tone({ f: 90, f2: 180, dur: 0.6, type: 'sawtooth', vol: 0.1 }); noise({ dur: 0.6, vol: 0.1, freq: 600, f2: 2400, q: 3 }); },
    portal: () => { tone({ f: 200, f2: 1600, dur: 0.4, type: 'sine', vol: 0.18 }); tone({ f: 300, f2: 2400, dur: 0.4, type: 'triangle', vol: 0.08, at: 0.05 }); },
    shift: () => { tone({ f: 260, f2: 520, dur: 0.35, type: 'sine', vol: 0.2 }); tone({ f: 390, f2: 780, dur: 0.35, type: 'sine', vol: 0.1, detune: 8 }); noise({ dur: 0.3, vol: 0.06, freq: 4000, q: 4 }); },
    freeze: () => { [0, 3, 7, 10].forEach((s, i) => tone({ f: mtof(84 + s), dur: 0.5, type: 'sine', vol: 0.08, at: i * 0.04 })); noise({ dur: 0.6, vol: 0.12, freq: 6000, f2: 2000, q: 6 }); },
    unfreeze: () => tone({ f: 1200, f2: 300, dur: 0.3, type: 'sine', vol: 0.1 }),
    dash: () => { noise({ dur: 0.18, vol: 0.25, freq: 800, f2: 5000, q: 1.5 }); tone({ f: 120, f2: 900, dur: 0.15, type: 'sawtooth', vol: 0.06, dest: crusher }); },
    success: () => [0, 4, 7, 12].forEach((s, i) => tone({ f: mtof(72 + s), dur: 0.22, type: 'triangle', vol: 0.14, at: i * 0.08 })),
    fail: () => { tone({ f: 180, dur: 0.18, type: 'square', vol: 0.12 }); tone({ f: 140, dur: 0.3, type: 'square', vol: 0.12, at: 0.15 }); },
    error: () => { tone({ f: 880, dur: 0.09, type: 'square', vol: 0.12 }); tone({ f: 660, dur: 0.14, type: 'square', vol: 0.12, at: 0.1 }); },
    glitch: () => { noise({ dur: 0.18, vol: 0.25, freq: Math.random() * 3000 + 500, q: 8, dest: crusher }); tone({ f: Math.random() * 800 + 100, dur: 0.08, type: 'square', vol: 0.06, dest: crusher }); },
    bigglitch: () => { noise({ dur: 0.9, vol: 0.35, freq: 300, f2: 6000, q: 2, dest: crusher }); tone({ f: 60, f2: 30, dur: 1, type: 'sawtooth', vol: 0.2 }); },
    boom: () => { noise({ dur: 1.2, vol: 0.5, freq: 900, f2: 40, type: 'lowpass' }); tone({ f: 70, f2: 25, dur: 1, type: 'sine', vol: 0.4 }); },
    type: () => tone({ f: 1800 + Math.random() * 400, dur: 0.02, type: 'square', vol: 0.03 }),
    select: () => tone({ f: 660, dur: 0.05, type: 'square', vol: 0.07 }),
    confirm: () => { tone({ f: 660, dur: 0.06, type: 'square', vol: 0.08 }); tone({ f: 990, dur: 0.1, type: 'square', vol: 0.08, at: 0.06 }); },
    checkpoint: () => [0, 7, 12].forEach((s, i) => tone({ f: mtof(79 + s), dur: 0.15, type: 'square', vol: 0.07, at: i * 0.07 })),
    shoot: () => tone({ f: 1400, f2: 300, dur: 0.12, type: 'sawtooth', vol: 0.06 }),
    shield: () => { tone({ f: 200, f2: 400, dur: 0.6, type: 'sine', vol: 0.15, detune: 12 }); tone({ f: 203, f2: 405, dur: 0.6, type: 'sine', vol: 0.15 }); },
    // PING evolution: energy gathers (rising sweep + shimmer), then the new form's chord
    evoCharge: () => { tone({ f: 110, f2: 880, dur: 1.4, type: 'sawtooth', vol: 0.05, attack: 0.3 }); noise({ dur: 1.4, vol: 0.05, freq: 600, f2: 6000, q: 3 }); },
    evolve: () => { noise({ dur: 0.5, vol: 0.18, freq: 3000, f2: 300, type: 'lowpass' }); [0, 7, 12, 16, 19, 24].forEach((s, i) => tone({ f: mtof(64 + s), dur: 0.9, type: 'triangle', vol: 0.11, at: 0.05 + i * 0.07 })); },
    victory: () => [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => tone({ f: mtof(67 + s), dur: 0.3, type: 'triangle', vol: 0.13, at: i * 0.12 })),
    defeat: () => [12, 10, 7, 3, 0].forEach((s, i) => tone({ f: mtof(55 + s), dur: 0.5, type: 'sawtooth', vol: 0.08, at: i * 0.22 })),
    respawn: () => tone({ f: 200, f2: 1200, dur: 0.4, type: 'triangle', vol: 0.12 }),
    // WEB RESTORATION: a rising shimmer + a warm swell as broken code turns clean
    restore: () => {
      [0, 4, 7, 11, 14, 19].forEach((s, i) => tone({ f: mtof(72 + s), dur: 0.42, type: 'sine', vol: 0.09, at: i * 0.07 }));
      tone({ f: 110, f2: 220, dur: 0.9, type: 'triangle', vol: 0.12 });
      noise({ dur: 0.9, vol: 0.07, freq: 1500, f2: 9000, q: 3 });
    },
  };

  /* Speaker "voices" for the dialogue typewriter */
  const VOICES = {
    core: () => { tone({ f: 80 + Math.random() * 40, dur: 0.07, type: 'sawtooth', vol: 0.07, dest: crusher }); tone({ f: 160 + Math.random() * 60, dur: 0.06, type: 'square', vol: 0.025 }); },
    ping: () => tone({ f: 620 + Math.random() * 180, dur: 0.045, type: 'triangle', vol: 0.07 }),
    shadow: () => { tone({ f: 140 + Math.random() * 50, dur: 0.06, type: 'square', vol: 0.06, dest: crusher }); tone({ f: 600 + Math.random() * 120, dur: 0.04, type: 'square', vol: 0.02 }); },
    system: () => tone({ f: 1400 + Math.random() * 200, dur: 0.025, type: 'square', vol: 0.035 }),
  };

  /* ---------- Music sequencer ---------- */
  const THEMES = {
    menu:   { bpm: 76,  root: 45, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], arp: [0, 2, 4, 6, 4, 2, 0, 2], arpEvery: 2, lead: 'sine', bass: 'triangle', kick: false, hat: false, pad: true },
    logic:  { bpm: 112, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 4, 2], arp: [0, 2, 4, 7, 4, 2, 7, 9], arpEvery: 1, lead: 'triangle', bass: 'triangle', kick: true, hat: true, pad: true },
    buglab: { bpm: 122, root: 52, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 0, 5, 6], arp: [0, 4, 2, 7, 0, 4, 9, 7], arpEvery: 1, lead: 'square', bass: 'square', kick: true, hat: true, pad: false, glitch: true },
    cyber:  { bpm: 134, root: 48, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 5, 6, 4], arp: [0, 0, 7, 0, 3, 0, 7, 5], arpEvery: 1, lead: 'sawtooth', bass: 'sawtooth', kick: true, hat: true, snare: true, pad: false },
    ai:     { bpm: 96,  root: 54, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 2, 4], arp: [0, 4, 7, 11, 7, 4, 2, 4], arpEvery: 1, lead: 'sine', bass: 'triangle', kick: true, hat: false, pad: true },
    dark:   { bpm: 60,  root: 38, scale: [0, 1, 3, 5, 6, 8, 10], prog: [0, 1], arp: [0, 3, 6], arpEvery: 4, lead: 'sine', bass: 'sawtooth', kick: false, hat: false, pad: true },
    ending: { bpm: 84,  root: 48, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], arp: [0, 2, 4, 7, 9, 7, 4, 2], arpEvery: 2, lead: 'triangle', bass: 'triangle', kick: false, hat: false, pad: true },
  };
  let theme = null, themeGain = null, step = 0, nextTime = 0, timer = null;

  function degMidi(th, deg, oct = 0) {
    const n = th.scale.length;
    const o = Math.floor(deg / n);
    return th.root + th.scale[((deg % n) + n) % n] + 12 * (o + oct);
  }

  function scheduleStep(th, s, t) {
    const bar = Math.floor(s / 16), pos = s % 16;
    const chord = th.prog[bar % th.prog.length];
    const dest = themeGain;
    const voice = (f, dur, type, vol, at) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(dest); o.start(at); o.stop(at + dur + 0.05);
    };
    const stepDur = 60 / th.bpm / 4;
    // bass
    if (pos % 8 === 0 || (th.kick && pos === 10)) voice(mtof(degMidi(th, chord, -1)), stepDur * 3.5, th.bass, 0.16, t);
    // arpeggio lead
    if (pos % th.arpEvery === 0) {
      const a = th.arp[(pos / th.arpEvery) % th.arp.length];
      voice(mtof(degMidi(th, chord + a, 1)), stepDur * (th.arpEvery > 1 ? 2 : 0.9), th.lead, th.lead === 'sawtooth' ? 0.035 : 0.06, t);
    }
    // pad (long chord at bar start)
    if (th.pad && pos === 0) {
      [0, 2, 4].forEach((d) => voice(mtof(degMidi(th, chord + d)), stepDur * 16, 'sine', 0.03, t));
    }
    // drums (noise-based)
    const drum = (freq, dur, vol, type = 'bandpass') => {
      const sN = ctx.createBufferSource(); sN.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      sN.connect(f); f.connect(g); g.connect(dest); sN.start(t, Math.random()); sN.stop(t + dur + 0.02);
    };
    if (th.kick && pos % 4 === 0) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.2);
    }
    if (th.hat && pos % 2 === 1) drum(8000, 0.04, 0.05, 'highpass');
    if (th.snare && (pos === 4 || pos === 12)) drum(1800, 0.14, 0.14);
    if (th.glitch && Math.random() < 0.06) drum(Math.random() * 4000 + 400, 0.05, 0.06);
  }

  function tick() {
    if (!ctx || !theme) return;
    const th = THEMES[theme];
    const stepDur = 60 / th.bpm / 4;
    while (nextTime < ctx.currentTime + 0.12) {
      scheduleStep(th, step, nextTime);
      nextTime += stepDur; step++;
    }
  }

  const Audio = {
    get ready() { return !!ctx && ctx.state === 'running'; },
    /** Must be called from a user gesture. */
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setSettings(s) { Object.assign(settings, s); applyLevels(); },
    sfx(name) {
      if (!ctx || !settings.sound || ctx.state !== 'running') return;
      const fn = SFX[name];
      if (fn) { try { fn(); } catch (e) { /* audio must never break the game */ } }
    },
    voice(speaker) {
      if (!ctx || !settings.sound || ctx.state !== 'running') return;
      (VOICES[speaker] || VOICES.system)();
    },
    music(name) {
      if (theme === name) return;
      theme = name;
      if (!ctx) return;
      const t = ctx.currentTime;
      if (themeGain) {
        const old = themeGain;
        old.gain.setTargetAtTime(0, t, 0.3);
        setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 2000);
      }
      themeGain = null;
      if (!name || !THEMES[name]) return;
      themeGain = ctx.createGain();
      themeGain.gain.setValueAtTime(0, t);
      themeGain.gain.setTargetAtTime(1, t, 0.4);
      themeGain.connect(musicBus);
      step = 0; nextTime = t + 0.05;
      if (!timer) timer = setInterval(tick, 25);
    },
    /** Re-attach the requested theme once the context exists (after unlock). */
    resumeMusic() {
      if (!ctx) return;
      const n = theme; theme = null; Audio.music(n);
    },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
  };

  GH.Audio = Audio;
})();
