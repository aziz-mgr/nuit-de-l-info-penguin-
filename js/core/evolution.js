/* =====================================================================
   evolution.js — PING's five forms and the saved evolution state.
   A form is unlocked by completing its sector (the real `completed`
   flags in the save), so evolution can never drift from progress.
   The save stores which forms PING wears, which evolution cinematics
   were already played (`seen`) and a dated history.
   Purely visual: no form changes speed, gravity, collisions or damage.
   ===================================================================== */
(function () {
  'use strict';

  const FORMS = [
    { id: 'initial', name: 'INITIAL FORM', short: 'INITIAL', level: null, levelName: null, color: '#5fd8f0',
      tag: 'The last free-thinking penguin in CYBER-ICE. Small, curious, and not done asking questions.',
      features: ['Deep navy & electric-blue body', 'Basic hacker headset', 'Low-power cyan eyes', 'Dormant chest energy core'] },
    { id: 'logic', name: 'LOGIC FORM', short: 'LOGIC', level: 'logic', levelName: 'LOGIC CITY', color: '#3ee6ff',
      tag: 'Reasoning made visible: every step checked, every conclusion earned.',
      features: ['Neural-network circuitry', 'Glowing geometric hex armour', 'Orbiting logic halo', 'Brighter cyan eyes'] },
    { id: 'cyber', name: 'CYBER FORM', short: 'CYBER', level: 'buglab', levelName: 'THE BUG LAB', color: '#34f5a2',
      tag: 'Reads code like a native language, and debugs it before it runs.',
      features: ['Hacker hood with neon-green trim', 'HUD monocle, mic & wrist terminal', 'Animated code stream', 'Reinforced code plate'] },
    { id: 'guardian', name: 'GUARDIAN FORM', short: 'GUARDIAN', level: 'cyber', levelName: 'CYBER WAR', color: '#ff3d6e',
      tag: 'Nothing gets past this firewall: not phishing, not malware, not lies.',
      features: ['Crested defence helmet', 'Hexagonal energy shield', 'Armoured pauldrons & boots', 'Defence ring'] },
    { id: 'ultimate', name: 'ULTIMATE FORM', short: 'ULTIMATE', level: 'ai', levelName: 'AI CONTROL', color: '#b48bff',
      tag: 'A human mind, fully restored. Uses AI as a tool, never as a brain.',
      features: ['Digital energy wings', 'Prism crown & halo', 'Violet neural armour', 'Logic, code & shield tech combined'] },
  ];

  function state() {
    const d = GH.Save.data;
    if (!d.evolution) d.evolution = { current: 0, seen: [0], history: [] };
    return d.evolution;
  }

  const Evolution = {
    FORMS,
    /** Form i is unlocked once its sector has been completed (form 0 always). */
    unlocked(i) { return i === 0 || (i > 0 && i < FORMS.length && !!GH.Save.data.completed[FORMS[i].level]); },
    count() { return FORMS.filter((_, i) => Evolution.unlocked(i)).length; },
    highest() { let n = 0; FORMS.forEach((_, i) => { if (Evolution.unlocked(i)) n = i; }); return n; },
    /** The form PING wears: the equipped one if still unlocked, else the strongest unlocked. */
    current() {
      const c = state().current;
      return Number.isInteger(c) && Evolution.unlocked(c) ? c : Evolution.highest();
    },
    form(i) { return FORMS[i == null ? Evolution.current() : i]; },
    /** The UI accent follows PING's current form (css/polish.css: --form-c). */
    applyAccent() { document.documentElement.style.setProperty('--form-c', Evolution.form().color); },
    equip(i) {
      if (!Evolution.unlocked(i)) return false;
      state().current = i;
      GH.Save.write();
      Evolution.applyAccent();
      GH.bus.emit('evolution:change', { form: i });
      return true;
    },
    /** Index of the form this sector unlocks if its evolution cinematic has not been played yet, else -1. */
    pendingFor(levelId) {
      const i = FORMS.findIndex((f) => f.level === levelId);
      return i > 0 && Evolution.unlocked(i) && !state().seen.includes(i) ? i : -1;
    },
    /** Record an evolution (saved before the cinematic plays, so it can never be lost).
        silent: don't announce it yet (the cinematic reveals the new form). */
    commit(i, silent) {
      const e = state();
      if (!e.seen.includes(i)) e.seen.push(i);
      e.history = e.history.filter((x) => x.form !== i).concat({ form: i, level: FORMS[i].level, date: new Date().toISOString().slice(0, 10) }).slice(-20);
      e.current = i;
      GH.Save.write();
      Evolution.applyAccent();
      if (!silent) GH.bus.emit('evolution:change', { form: i });
    },
    /** Every unlocked form in order, with the date it was earned (null for saves older than this system). */
    history() {
      const e = state();
      return FORMS.map((f, i) => {
        if (!Evolution.unlocked(i)) return null;
        const rec = e.history.find((x) => x.form === i);
        return { form: i, f, date: rec ? rec.date : null };
      }).filter(Boolean);
    },
  };

  GH.Evolution = Evolution;
})();
