/* =====================================================================
   save.js — LocalStorage persistence with schema validation.
   Never stores personal information: only progress, stats, settings.
   ===================================================================== */
(function () {
  'use strict';
  const KEY = 'glitch-human-exe:v1';
  const LEVEL_IDS = ['logic', 'buglab', 'cyber', 'ai'];
  // WEB INTEGRITY restoration nodes: two terminals + the stabilised sector, per level
  const NODE_KEYS = ['T1', 'T2', 'core'];
  const NODE_IDS = LEVEL_IDS.flatMap((l) => NODE_KEYS.map((k) => l + ':' + k));
  // The final assessment decides the full restoration: a score strictly above PASS_MARK restores
  // the whole website. ASSESS_NODE (the CORE system, last 5%) is only ever restored that way.
  const PASS_MARK = 50;
  const ASSESS_NODE = 'ai:core';
  const passes = (total) => Number.isFinite(total) && total > PASS_MARK;
  // PING's evolution forms: 0 = INITIAL, then one per completed sector (in sector order)
  const FORM_LEVELS = [null].concat(LEVEL_IDS);

  function defaults() {
    return {
      version: 1,
      unlocked: 1,               // stages unlocked (1..5; 5 = final HUMAN INTELLIGENCE ANALYSIS)
      completed: {},             // levelId -> true
      levelStats: {},            // levelId -> {time, deaths, fish, fishTotal, cores, coresTotal, puzzles, puzzlesTotal, par}
      challenges: {},            // levelId -> [challenge records]
      aiDecisions: [],           // in-world CORE trust decisions
      phishing: 0,               // phishing portals entered
      analysis: null,            // final results: {total, cls, ending, skills, stats, date}
      ending: null,              // 'lost' | 'balanced' | 'human' (decided by the analysis)
      integrity: [],             // restored WEB INTEGRITY node ids, e.g. 'logic:T1' (each rewarded once)
      webRestored: false,        // the website was completely restored by a final assessment score > 50
      assessment: { attempts: 0, best: null, last: null, history: [] },   // every final assessment taken (real scores only)
      evolution: { current: 0, seen: [0], history: [] },   // PING's equipped form, evolution cinematics played, dated unlocks
      achievements: {},
      seen: [],                  // challenge ids already served (variety)
      settings: { sound: true, music: true, master: 0.8, musicVol: 0.5, sfxVol: 0.8, reduceMotion: false, touch: 'auto', repairPanel: 'auto' },
    };
  }

  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }

  /** Merge stored data onto defaults, discarding anything malformed. */
  function sanitize(raw) {
    const d = defaults();
    if (!isObj(raw) || raw.version !== 1) return d;
    if (Number.isInteger(raw.unlocked)) d.unlocked = Math.min(5, Math.max(1, raw.unlocked));
    if (isObj(raw.completed)) LEVEL_IDS.concat('analysis').forEach((id) => { if (raw.completed[id] === true) d.completed[id] = true; });
    if (isObj(raw.levelStats)) LEVEL_IDS.forEach((id) => { if (isObj(raw.levelStats[id])) d.levelStats[id] = raw.levelStats[id]; });
    if (isObj(raw.challenges)) LEVEL_IDS.forEach((id) => { if (Array.isArray(raw.challenges[id])) d.challenges[id] = raw.challenges[id].filter(isObj).slice(0, 12); });
    if (Array.isArray(raw.aiDecisions)) d.aiDecisions = raw.aiDecisions.filter(isObj).slice(0, 30);
    if (Number.isFinite(raw.phishing)) d.phishing = raw.phishing;
    if (isObj(raw.analysis) && Number.isFinite(raw.analysis.total)) d.analysis = raw.analysis;
    if (['lost', 'balanced', 'human'].includes(raw.ending)) d.ending = raw.ending;
    if (Array.isArray(raw.integrity)) d.integrity = NODE_IDS.filter((id) => raw.integrity.includes(id));
    else d.integrity = migrateIntegrity(d);
    if (isObj(raw.assessment)) {
      const a = raw.assessment, num = (v) => (Number.isFinite(v) ? v : null);
      d.assessment = {
        attempts: Number.isInteger(a.attempts) ? Math.max(0, a.attempts) : 0,
        best: num(a.best), last: num(a.last),
        history: Array.isArray(a.history) ? a.history.filter((x) => isObj(x) && Number.isFinite(x.total)).slice(-10) : [],
      };
      d.webRestored = raw.webRestored === true && passes(d.assessment.best);
    } else if (d.analysis) {
      // saves from before the assessment decided the restoration: their stored result decides it now
      const t = d.analysis.total;
      d.assessment = { attempts: 1, best: t, last: t, history: [{ total: t, date: d.analysis.date || null }] };
      d.webRestored = passes(t);
    }
    // WEB INTEGRITY stays consistent with the result: 100% only after a passing assessment,
    // and the CORE node is never restored by gameplay alone
    d.integrity = d.webRestored ? NODE_IDS.slice() : d.integrity.filter((id) => id !== ASSESS_NODE);
    // evolution: forms come from completed sectors; the save only adds the equipped form + history
    const forms = FORM_LEVELS.map((l, i) => (i === 0 || d.completed[l] ? i : -1)).filter((i) => i >= 0);
    if (isObj(raw.evolution)) {
      const e = raw.evolution;
      const seen = Array.isArray(e.seen) ? forms.filter((i) => e.seen.includes(i)) : [];
      d.evolution = {
        current: Number.isInteger(e.current) && forms.includes(e.current) ? e.current : forms[forms.length - 1],
        seen: seen.includes(0) ? seen : [0].concat(seen),
        history: Array.isArray(e.history) ? e.history.filter((x) => isObj(x) && forms.includes(x.form) && x.form > 0).slice(-20) : [],
      };
    } else {
      // saves from before the evolution system: forms already earned, their cinematics are not replayed
      d.evolution = { current: forms[forms.length - 1], seen: forms, history: forms.filter((i) => i > 0).map((i) => ({ form: i, level: FORM_LEVELS[i], date: null })) };
    }
    if (isObj(raw.achievements)) d.achievements = raw.achievements;
    if (Array.isArray(raw.seen)) d.seen = raw.seen.filter((s) => typeof s === 'string').slice(-80);
    if (isObj(raw.settings)) {
      const s = raw.settings;
      ['sound', 'music', 'reduceMotion'].forEach((k) => { if (typeof s[k] === 'boolean') d.settings[k] = s[k]; });
      ['master', 'musicVol', 'sfxVol'].forEach((k) => { if (Number.isFinite(s[k])) d.settings[k] = Math.min(1, Math.max(0, s[k])); });
      if (['auto', 'on', 'off'].includes(s.touch)) d.settings.touch = s.touch;
      if (['auto', 'open', 'closed'].includes(s.repairPanel)) d.settings.repairPanel = s.repairPanel;
    }
    return d;
  }

  /** Saves from before WEB INTEGRITY existed: rebuild the nodes from the
      real results already stored (correct terminals, completed sectors). */
  function migrateIntegrity(d) {
    const out = [];
    LEVEL_IDS.forEach((l) => {
      (d.challenges[l] || []).forEach((r, i) => {
        const key = r.term === 'T1' || r.term === 'T2' ? r.term : i < 2 ? 'T' + (i + 1) : null;
        if (key && r.correct === true && !out.includes(l + ':' + key)) out.push(l + ':' + key);
      });
      if (d.completed[l]) out.push(l + ':core');
    });
    return NODE_IDS.filter((id) => out.includes(id));
  }

  let data = defaults();
  let storageOk = true;

  const Save = {
    LEVEL_IDS, NODE_IDS, FORM_LEVELS, PASS_MARK, ASSESS_NODE, passes,
    /** Store one final assessment result (attempts, best, last, short history). Real scores only. */
    recordAssessment(total) {
      const a = data.assessment;
      a.attempts++;
      a.last = total;
      a.best = a.best == null ? total : Math.max(a.best, total);
      a.history = a.history.concat({ total, date: new Date().toISOString().slice(0, 10) }).slice(-10);
      if (passes(total)) data.webRestored = true;   // once restored, the web stays restored
      Save.write();
    },
    load() {
      try {
        const txt = localStorage.getItem(KEY);
        data = txt ? sanitize(JSON.parse(txt)) : defaults();
      } catch (e) {
        console.warn('[save] could not read save, starting fresh', e);
        storageOk = false;
        data = defaults();
      }
      return data;
    },
    get data() { return data; },
    write() {
      if (!storageOk) return;
      try { localStorage.setItem(KEY, JSON.stringify(data)); }
      catch (e) { console.warn('[save] write failed', e); storageOk = false; }
    },
    hasProgress() { return data.unlocked > 1 || Object.keys(data.challenges).length > 0; },
    /** Reset game progress but keep settings. */
    resetProgress() {
      const settings = data.settings;
      data = defaults();
      data.settings = settings;
      Save.write();
    },
    /** Clear the run-specific stats for a fresh New Game */
    newRun() { Save.resetProgress(); },
  };

  GH.Save = Save;
})();
