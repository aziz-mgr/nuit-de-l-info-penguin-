/* =====================================================================
   scoring.js — Transparent IT skill assessment (educational, not an IQ
   test). Five skills × 20 points = 100.

   CHALLENGE POINTS (per terminal, 0..1)
     correct 1st try = 1.00 · 2nd = 0.60 · 3rd = 0.35 · failed = 0
     × 0.90 if the clue was used
   LOGIC / PROGRAMMING   = average challenge points of that category
   CYBERSECURITY         = 85% challenge avg + 15% portal choice
   AI INDEPENDENCE       = 60% AI-evaluation challenges
                         + 40% quality of every CORE interaction:
                             followed CORE & it was right & verified → 1.0
                             followed CORE & right, not verified     → 0.7
                             rejected wrong CORE advice              → 1.0
                             followed WRONG CORE advice              → 0.0
                             in-world trust decisions (bridge)
   PROBLEM SOLVING       = 30% time efficiency vs par
                         + 20% survival (deaths)
                         + 20% first-try rate (no clue) on all terminals
                         + 15% exploration (data cores + good decisions)
                         + 15% response time per terminal
                             (≤ 45 s = full, then down to a 50% floor at 120 s:
                              careful reading is never punished hard)

   The final stage (HUMAN INTELLIGENCE ANALYSIS) reads everything from
   compute(): skills, classification, session statistics, learning
   progress, recommendations and the ending.
   ===================================================================== */
(function () {
  'use strict';
  const { clamp } = GH.util;
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  const LEVELS = [
    { id: 'logic', name: 'LOGIC CITY', short: 'Logic' },
    { id: 'buglab', name: 'THE BUG LAB', short: 'Bug Lab' },
    { id: 'cyber', name: 'CYBER WAR', short: 'Cyber War' },
    { id: 'ai', name: 'AI CONTROL', short: 'AI Control' },
  ];

  /** Response-time score for one terminal (seconds → 0.5..1). */
  function speedScore(t) { return t <= 45 ? 1 : clamp(1 - (t - 45) / 150, 0.5, 1); }

  function challengePoints(r) {
    if (!r || !r.correct) return 0;
    let p = r.attempts <= 1 ? 1 : r.attempts === 2 ? 0.6 : 0.35;
    if (r.hint) p *= 0.9;
    return p;
  }

  /** Quality of a CORE consultation (only when the player asked CORE). */
  function interactionScore(r) {
    if (!r.askedCore || r.coreClaim || r.coreRight == null) return null;
    if (r.coreRight) {
      if (r.followedCore) return r.verified ? 1 : 0.7;
      return r.correct ? 0.6 : 0.3; // ignored good advice
    }
    if (r.followedCore) return 0;
    return r.verified ? 1 : 0.9;
  }

  const CLASSES = [
    { min: 95, name: 'HUMAN INTELLIGENCE MASTER', color: '#ffb347' },
    { min: 80, name: 'ADVANCED DIGITAL THINKER', color: '#34f5a2' },
    { min: 60, name: 'SMART PROBLEM SOLVER', color: '#3ee6ff' },
    { min: 40, name: 'TECH EXPLORER', color: '#b48bff' },
    { min: 0, name: 'DIGITAL BEGINNER', color: '#ff8a3c' },
  ];

  const SKILLS = [
    // validated categorical palette (dark surface): lightness band, CVD & contrast checks pass
    { key: 'logic', name: 'Logical Thinking', color: '#338ced' },
    { key: 'prog', name: 'Programming', color: '#e76624' },
    { key: 'cyber', name: 'Cybersecurity', color: '#00a888' },
    { key: 'ps', name: 'Problem Solving', color: '#d28e05' },
    { key: 'ai', name: 'AI Independence', color: '#e24d8b' },
  ];

  function compute(save) {
    // records in play order (sector order, then the order they were answered)
    const all = [];
    LEVELS.forEach((L) => (save.challenges[L.id] || []).forEach((r) => all.push(Object.assign({ level: L.id }, r))));
    const byCat = (c) => all.filter((r) => r.cat === c);

    // ---- Logic / Programming ----
    const logicPts = byCat('logic').map(challengePoints);
    const progPts = byCat('prog').map(challengePoints);
    const logic = avg(logicPts);
    const prog = avg(progPts);

    // ---- Cybersecurity ----
    const cyberPts = byCat('cyber').map(challengePoints);
    const portal = save.aiDecisions.find((d) => d.id === 'portal-choice');
    let cyber = avg(cyberPts);
    if (cyber != null && portal) cyber = 0.85 * cyber + 0.15 * (portal.good ? 1 : 0);
    else if (cyber == null && portal) cyber = portal.good ? 1 : 0;

    // ---- AI independence ----
    const aiEval = avg(byCat('ai').map(challengePoints));
    const inter = all.map(interactionScore).filter((v) => v != null);
    const bridge = save.aiDecisions.find((d) => d.id === 'bridge');
    if (bridge) inter.push(bridge.good ? 1 : 0);
    const interAvg = avg(inter);
    let ai = null;
    if (aiEval != null && interAvg != null) ai = 0.6 * aiEval + 0.4 * interAvg;
    else ai = aiEval != null ? aiEval : interAvg;

    // ---- Problem solving ----
    const stats = Object.keys(save.levelStats).map((k) => save.levelStats[k]);
    const eff = avg(stats.map((s) => { const r = s.time / Math.max(1, s.par); return r <= 1 ? 1 : clamp(1 - (r - 1) * 0.4, 0.4, 1); }));
    const surv = avg(stats.map((s) => Math.max(0, 1 - 0.15 * (s.deaths || 0))));
    const firstTry = all.length ? all.filter((r) => r.firstTry && !r.hint).length / all.length : null;
    const coresFound = stats.reduce((a, s) => a + (s.cores || 0), 0);
    const coresTotal = stats.reduce((a, s) => a + (s.coresTotal || 0), 0);
    const goodDec = save.aiDecisions.filter((d) => d.good).length;
    const explore = coresTotal + save.aiDecisions.length ? (coresFound + goodDec) / (coresTotal + save.aiDecisions.length) : null;
    const times = all.map((r) => r.time).filter((t) => Number.isFinite(t) && t >= 0);
    const speed = avg(times.map(speedScore));
    const parts = [[eff, 0.3], [surv, 0.2], [firstTry, 0.2], [explore, 0.15], [speed, 0.15]].filter((p) => p[0] != null);
    const wsum = parts.reduce((a, p) => a + p[1], 0);
    const ps = parts.length ? parts.reduce((a, p) => a + p[0] * p[1], 0) / wsum : null;

    const raw = { logic, prog, cyber, ps, ai };
    const skills = SKILLS.map((s) => {
      const v = raw[s.key];
      return Object.assign({}, s, { value: v == null ? 0 : clamp(v, 0, 1), played: v != null, points: Math.round((v == null ? 0 : clamp(v, 0, 1)) * 20 * 10) / 10 });
    });
    const total = Math.round(skills.reduce((a, s) => a + s.points, 0));
    const cls = CLASSES.find((c) => total >= c.min);

    // detail lines (transparency)
    const det = {
      logic: `${byCat('logic').filter((r) => r.correct).length}/${byCat('logic').length} solved · ${byCat('logic').filter((r) => r.firstTry).length} first try`,
      prog: `${byCat('prog').filter((r) => r.correct).length}/${progPts.length} repaired · ${byCat('prog').filter((r) => r.firstTry).length} first try`,
      cyber: `${byCat('cyber').filter((r) => r.correct).length}/${cyberPts.length} threats identified · portal: ${portal ? (portal.good ? 'legit ✓' : 'phishing ✗') : '—'}`,
      ps: `efficiency ${pct(eff)} · survival ${pct(surv)} · first-try ${pct(firstTry)} · exploration ${pct(explore)} · response time ${pct(speed)}`,
      ai: `evaluations ${pct(aiEval)} · CORE interactions ${pct(interAvg)} (${inter.length})`,
    };
    skills.forEach((s) => (s.detail = det[s.key]));

    // ---- strengths / areas to improve ----
    const tips = {
      logic: 'Practise sequences and deductions: write down differences and fixed constraints first.',
      prog: 'Trace code line by line with tiny inputs; watch for off-by-one, = vs ===, and missing returns.',
      cyber: 'Always read the real domain, distrust urgency, and never share passwords.',
      ps: 'Plan before acting: scout the level, use abilities deliberately, and fail less by thinking first.',
      ai: 'Use AI, but verify: test its code, check its sources, and keep the final decision yours.',
    };
    const praise = {
      logic: 'Sharp pattern recognition and sound deductions.',
      prog: 'You read and debug code instead of trusting it blindly.',
      cyber: 'You spot phishing, fake URLs and weak security habits.',
      ps: 'Efficient, careful and curious. You explore and adapt.',
      ai: 'You use AI responsibly: you verify claims instead of accepting or rejecting them blindly.',
    };
    const strengths = skills.filter((s) => s.played && s.value >= 0.75).map((s) => `${s.name}: ${praise[s.key]}`);
    const weak = skills.filter((s) => !s.played || s.value < 0.6).map((s) => `${s.name}: ${s.played ? tips[s.key] : 'not assessed yet. Play its sector.'}`);

    // ---- achievements ----
    const lvlStats = save.levelStats;
    const ach = [
      { id: 'first', name: 'First Thought', desc: 'Solve your first terminal', got: all.some((r) => r.correct) },
      { id: 'logic', name: 'Flawless Logic', desc: 'All logic terminals first try', got: byCat('logic').length >= 2 && byCat('logic').every((r) => r.firstTry) },
      { id: 'bug', name: 'Bug Hunter', desc: 'All programming terminals first try', got: byCat('prog').length >= 2 && byCat('prog').every((r) => r.firstTry) },
      { id: 'fw', name: 'Human Firewall', desc: 'All cyber terminals first try', got: byCat('cyber').length >= 2 && byCat('cyber').every((r) => r.firstTry) },
      { id: 'verify', name: 'Verifier', desc: 'Verify CORE\'s claims 3 times', got: all.filter((r) => r.verified).length >= 3 },
      { id: 'notfooled', name: 'Not Fooled', desc: 'Reject wrong CORE advice', got: all.some((r) => r.askedCore && r.coreRight === false && !r.followedCore && r.correct) },
      { id: 'phish', name: 'Phishing-Proof', desc: 'Pick the legit portal first', got: !!(portal && portal.good) },
      { id: 'bridge', name: 'Read The Logs', desc: 'Ignore CORE\'s bridge α', got: !!(bridge && bridge.good) },
      { id: 'cores', name: 'Data Archaeologist', desc: 'Find all 4 data cores', got: coresFound >= 4 },
      { id: 'untouch', name: 'Untouchable', desc: 'Finish a sector with 0 deaths', got: stats.some((s) => s.deaths === 0) },
      { id: 'speed', name: 'Fast Thinker', desc: 'Finish a sector under par time', got: stats.some((s) => s.time <= s.par) },
      { id: 'human', name: 'Human Intelligence', desc: 'Reach the best ending', got: save.ending === 'human' },
    ];

    // ---- session statistics (what the final analysis reads) ----
    const consulted = all.filter((r) => r.askedCore && !r.coreClaim);
    const stat = {
      challenges: all.length,
      correct: all.filter((r) => r.correct).length,
      firstTry: all.filter((r) => r.firstTry).length,
      avgAttempts: all.length ? all.reduce((a, r) => a + (r.attempts || 1), 0) / all.length : null,
      hints: all.filter((r) => r.hint).length,
      avgTime: avg(times),
      fastest: times.length ? Math.min(...times) : null,
      slowest: times.length ? Math.max(...times) : null,
      coreAsked: consulted.length,
      verified: all.filter((r) => r.verified).length,
      blindFollow: all.filter((r) => r.askedCore && r.coreRight === false && r.followedCore).length,
      rejectedWrong: all.filter((r) => r.askedCore && r.coreRight === false && !r.followedCore).length,
      decisionsGood: goodDec,
      decisionsTotal: save.aiDecisions.length,
      playTime: stats.reduce((a, s) => a + (s.time || 0), 0),
      deaths: stats.reduce((a, s) => a + (s.deaths || 0), 0),
      fish: stats.reduce((a, s) => a + (s.fish || 0), 0),
      fishTotal: stats.reduce((a, s) => a + (s.fishTotal || 0), 0),
      cores: coresFound, coresTotal,
      sectors: stats.length,
    };

    // ---- learning progress: per sector, then early vs late answers ----
    const sectors = LEVELS.map((L) => {
      const recs = all.filter((r) => r.level === L.id), st = save.levelStats[L.id];
      return {
        id: L.id, name: L.name, short: L.short, played: !!st || recs.length > 0,
        score: recs.length ? avg(recs.map(challengePoints)) : null,
        firstTry: recs.filter((r) => r.firstTry).length, count: recs.length,
        time: st ? st.time : null, par: st ? st.par : null, deaths: st ? st.deaths || 0 : null,
      };
    });
    const half = Math.floor(all.length / 2);
    const early = all.slice(0, half), late = all.slice(all.length - half);
    const rate = (arr, f) => (arr.length ? arr.filter(f).length / arr.length : null);
    const trend = half >= 1 ? {
      firstTry: [rate(early, (r) => r.firstTry), rate(late, (r) => r.firstTry)],
      hints: [rate(early, (r) => r.hint), rate(late, (r) => r.hint)],
      time: [avg(early.map((r) => r.time).filter(Number.isFinite)), avg(late.map((r) => r.time).filter(Number.isFinite))],
    } : null;
    const progress = { sectors, trend, insights: progressInsights(trend) };

    const result = { skills, total, cls, strengths, weak, achievements: ach, raw, interCount: inter.length, challengeCount: all.length, stats: stat, progress };
    result.recommendations = recommend(result, save);
    result.ending = ending(result);
    return result;
  }

  /** Plain-language reading of the early-vs-late trend. */
  function progressInsights(t) {
    if (!t) return ['Play more terminals to measure how your thinking evolves.'];
    const out = [];
    const [f0, f1] = t.firstTry;
    if (f0 != null && f1 != null) {
      if (f1 > f0 + 0.05) out.push(`First-try accuracy rose from ${pct(f0)} in your early answers to ${pct(f1)} in your later ones: you learned as you played.`);
      else if (f1 < f0 - 0.05) out.push(`First-try accuracy dropped from ${pct(f0)} to ${pct(f1)}: the later sectors were harder. Slowing down on them would help.`);
      else out.push(`First-try accuracy stayed steady (${pct(f0)} → ${pct(f1)}) as the challenges got harder.`);
    }
    const [h0, h1] = t.hints;
    if (h0 != null && h1 != null && h0 !== h1) out.push(h1 < h0 ? `You leaned on clues less over time (${pct(h0)} → ${pct(h1)} of terminals).` : `You used more clues later on (${pct(h0)} → ${pct(h1)} of terminals).`);
    const [t0, t1] = t.time;
    if (t0 != null && t1 != null && Math.abs(t1 - t0) >= 3) out.push(t1 < t0 ? `You answered faster later (${Math.round(t0)} s → ${Math.round(t1)} s per terminal).` : `You took more time on later terminals (${Math.round(t0)} s → ${Math.round(t1)} s), which is sensible as they got harder.`);
    return out;
  }

  /** Personalised next steps, most useful first (max 5). */
  function recommend(res, save) {
    const st = res.stats, by = {};
    res.skills.forEach((s) => (by[s.key] = s));
    const rec = [];
    const add = (prio, title, text) => rec.push({ prio, title, text });
    const weakest = res.skills.filter((s) => s.played).sort((a, b) => a.value - b.value)[0];
    if (weakest && weakest.value < 0.8) {
      const T = {
        logic: ['Train your logic', 'Do one short puzzle a day (sequences, Sudoku, logic grids). Before answering, write down what you know for sure.'],
        prog: ['Read more code', 'Trace small programs by hand with tiny inputs. Watch for off-by-one, = vs ===, and functions that forget to return.'],
        cyber: ['Sharpen your threat radar', 'Before clicking, read the real domain from right to left, distrust urgency, and never type a password from a link.'],
        ps: ['Plan before you act', 'Scout first, act second: a few seconds of planning saves retries, falls and time.'],
        ai: ['Verify the machine', 'When an AI gives you an answer, test it, find a second source, or check the code line by line before you use it.'],
      }[weakest.key];
      add(1, T[0] + ` (${weakest.name}, ${weakest.points}/20)`, T[1]);
    }
    if (st.blindFollow > 0) add(0, 'Never execute advice you have not checked', `You followed CORE's wrong advice ${st.blindFollow}×. Ask "how do I know this is true?" before acting on any AI answer.`);
    const bridge = save.aiDecisions.find((d) => d.id === 'bridge');
    if (bridge && !bridge.good) add(1, 'Trust evidence over confidence', 'CORE said bridge α was 99.9% safe; the sensor log said otherwise. When a confident claim and the data disagree, believe the data.');
    const portal = save.aiDecisions.find((d) => d.id === 'portal-choice');
    if (portal && !portal.good) add(1, 'Read URLs before you trust them', 'You entered the phishing portal. Look at the real domain (just before the first single "/"), not the words around it.');
    if (st.coreAsked === 0 && st.challenges >= 4) add(3, 'AI is a tool too', 'You never consulted CORE. Rejecting AI blindly is not the goal: ask it, then VERIFY. Used well, it makes you faster.');
    else if (st.coreAsked > 0 && st.verified < st.coreAsked) add(2, 'Make verification a habit', `You consulted CORE ${st.coreAsked}× but verified ${st.verified}×. Press VERIFY every time: it costs seconds and catches confident mistakes.`);
    if (st.challenges && st.hints / st.challenges > 0.4) add(2, 'Try before you peek', `You opened the clue on ${st.hints} of ${st.challenges} terminals. Give yourself 30 seconds of honest thinking first: the struggle is where learning happens.`);
    if (st.avgAttempts != null && st.avgAttempts > 1.6) add(2, 'Slow down to speed up', `You needed ${st.avgAttempts.toFixed(1)} attempts per terminal on average. Eliminate wrong options deliberately instead of guessing.`);
    if (st.avgTime != null && st.avgTime > 75) add(3, 'Build fluency', `Your answers took ${Math.round(st.avgTime)} s on average. Practise the basics until they feel automatic, then save your time for the hard parts.`);
    if (st.sectors && st.deaths / st.sectors >= 2) add(3, 'Observe the patterns', `PING crashed ${st.deaths}×. Watch enemy and laser rhythms for a moment before moving, and use TIME FREEZE deliberately.`);
    if (!rec.length) add(4, 'Raise the bar', 'Excellent run. Replay a sector without clues or CORE, beat the par times, and find every data core.');
    add(5, 'Keep the habit', 'Outside the game: when you use AI for homework or code, explain its answer in your own words before you use it. If you can\'t, you don\'t understand it yet.');
    return rec.sort((a, b) => a.prio - b.prio).slice(0, 5);
  }

  /**
   * Ending of the run, decided by the analysis:
   *   HUMAN INTELLIGENCE  total ≥ 80 and AI independence ≥ 70%
   *   BALANCED FUTURE     total ≥ 50
   *   LOST HUMANITY       otherwise
   */
  function ending(res) {
    const ai = res.skills.find((s) => s.key === 'ai');
    if (res.total >= 80 && ai && ai.value >= 0.7) return 'human';
    if (res.total >= 50) return 'balanced';
    return 'lost';
  }

  /** Compact record of the final results, stored in the save. */
  function snapshot(res) {
    return {
      total: res.total, cls: res.cls.name, ending: res.ending,
      skills: Object.fromEntries(res.skills.map((s) => [s.key, s.points])),
      stats: res.stats, date: new Date().toISOString().slice(0, 10),
    };
  }

  function pct(v) { return v == null ? '—' : Math.round(v * 100) + '%'; }

  GH.Scoring = { compute, snapshot, ending, challengePoints, interactionScore, speedScore, CLASSES, SKILLS, LEVELS };
})();
