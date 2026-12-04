/* =====================================================================
   levels.js — Level definitions for GLITCH: THE HUMAN.exe.
   Each sector: ~4,000px wide, 2 terminals, its signature mechanics.
   Each level is a function returning fresh data (so random elements,
   such as which portal is the phishing one, change between runs).
   Coordinates are world units; the floor top is y = 820, height = 900.

   PING physics reference: single jump ≈ 155px high, double ≈ 284px,
   run speed 350px/s. Gaps/heights below are tuned to those numbers.
   ===================================================================== */
(function () {
  'use strict';
  const FY = 820;
  const ground = (x1, x2, text) => ({ t: 'ground', x: x1, y: FY, w: x2 - x1, h: 80, text });
  const plat = (x, y, w, text, extra) => Object.assign({ t: 'plat', x, y, w, h: 26, text }, extra);
  const door = (id, x, label) => ({ t: 'door', id, x, y: 360, w: 60, h: 460, label: label || 'LOCKED' });
  const term = (id, x, y, cat, tier, opens, story) => ({ t: 'terminal', id, x, y, cat, tier, opens, story });
  const sign = (x, y, w, title, html, cls) => ({ t: 'sign', x, y, w, title, html, cls });
  const fish = (x, y, n = 1, gap = 40, arc = 0) => ({ t: 'fish', x, y, n, gap, arc });
  const pit = (x1, x2, text) => ({ t: 'hazard', cls: 'pit', x: x1, y: 868, w: x2 - x1, h: 32, text: text || 'NULL · NULL · NULL' });
  const cp = (x) => ({ t: 'checkpoint', x, y: FY });
  const enemy = (kind, x, y, x1, x2, extra) => Object.assign({ t: 'enemy', kind, x, y, x1, x2 }, extra);
  const frag = (node, x, y, w = 300) => ({ t: 'webfrag', node, x, y, w });   // broken web page (WEB RESTORATION)
  const exitPortal = (x) => ({ t: 'portal', id: 'exit', kind: 'exit', x, y: FY, locked: true, display: 'EXIT ▸ next sector', label: 'Level exit portal' });

  /* ================= LEVEL 1 — LOGIC CITY ================= */
  function logicCity() {
    return {
      id: 'logic', index: 0, name: 'LOGIC CITY', theme: 'logic', music: 'logic', cat: 'logic', catLabel: 'LOGICAL THINKING',
      width: 4500, height: 900, spawn: { x: 90, y: FY }, par: 170, color: '#3ee6ff',
      abilities: { double: true, smash: true, shift: true, freeze: false, dash: false },
      terminals: 2, cores: 1, decisions: [],
      rzones: { T1: [0, 1940], T2: [1940, 4500] },   // which zone each terminal restores
      objectives: [
        'Smash through the corrupted paragraph and solve terminal 1.',
        'Double jump, DOM SHIFT across the void, solve the AND gate and the last terminal.',
        'Enter the exit portal.',
      ],
      intro: [
        ['core', 'You are inside my perfect website now. Humans here stopped reasoning years ago.'],
        ['ping', 'Funny. Your header looks like a platform from here. Let\'s think.'],
      ],
      outro: [['ping', 'Logic restored. Patterns, deductions, gates… thinking is a muscle.'], ['core', 'One sector. You will tire long before I do.']],
      elements: [
        frag('T1', 1400, 130), frag('T2', 3990, 120),
        // ---- zone A: ruins of the perfect website (REAL cloned elements) ----
        ground(0, 1350),
        sign(40, 470, 330, 'SECTOR 1 · LOGIC CITY', 'The perfect website collapsed into this world.<br><kbd>A</kbd><kbd>D</kbd> / <kbd>◀</kbd><kbd>▶</kbd> move · <kbd>SPACE</kbd> jump', 'big'),
        { t: 'clone', src: '#hero-cta', as: 'switch', id: 'cta', x: 150, y: FY - 40, w: 170, msg: 'CORE: "Let CORE think for me"? I stopped taking requests.',
          rs: { node: 'T1', text: 'Let me think for myself', msg: 'Restored: this button now asks YOU to think.' } },
        { t: 'clone', src: '#site-header', x: 340, y: 700, w: 260, h: 36, cls: 'header-ruin' },
        { t: 'clone', src: '#stat-1', x: 640, y: 600, w: 180, h: 44, rs: { node: 'T1', html: '<span class="stat-value">100%</span><span class="stat-label">HUMAN VERIFIED</span>' } },
        { t: 'clone', src: '#stat-2', x: 860, y: 500, w: 180, h: 44, rs: { node: 'T1', html: '<span class="stat-value">100%</span><span class="stat-label">HUMAN CREATIVITY</span>' } },
        { t: 'clone', src: '#stat-3', x: 1080, y: 400, w: 180, h: 44, rs: { node: 'T1', html: '<span class="stat-value">✓</span><span class="stat-label">HUMAN THINKING: REQUIRED</span>' } },
        { t: 'secret', x: 870, y: 270, w: 230 },
        { t: 'core', x: 970, y: 225 },
        fish(390, 660, 4, 50), fish(680, 560, 3, 45), fish(900, 460, 3, 45),
        sign(1050, 560, 220, 'HTML SMASH', 'Corrupted <b>&lt;p&gt;</b> walls break.<br>Stand close, press <kbd>J</kbd>.'),
        { t: 'breakable', id: 'wall1', x: 1290, y: 0, w: 60, h: FY, text: 'THINKING IS DEPRECATED. '.repeat(14) },
        // ---- zone B: first terminal, double jump ----
        ground(1350, 1940),
        cp(1390),
        sign(1420, 520, 260, 'TERMINALS', 'Walk to a <b>&lt;form&gt;</b> terminal and press <kbd>▲</kbd>/<kbd>W</kbd> or <kbd>ENTER</kbd>. Think. Then execute.'),
        term('T1', 1540, FY, 'logic', 1, ['D1'], 'The gate controller forgot how to count.'),
        door('D1', 1780, 'SEQUENCE'),
        sign(1855, 560, 200, 'DOUBLE JUMP', '<kbd>SPACE</kbd> again in mid-air.'),
        pit(1940, 2200),
        fish(1970, 690, 5, 50, 70),
        // ---- zone C: DOM SHIFT across the void ----
        ground(2200, 2700),
        enemy('null', 2460, FY, 2330, 2600),
        sign(2420, 520, 280, 'DOM SHIFT', 'Glowing elements can be repositioned.<br>Get close, press <kbd>E</kbd> (or click it).'),
        { t: 'shift', id: 'shift1', x: 2740, y: 860, w: 170, h: 24, to: { x: 2840, y: 760 }, text: '<div> shift me', puzzle: 'shift-gap' },
        pit(2700, 3210),
        fish(2870, 700, 3, 40),
        // ---- zone D: AND gate (two real buttons) + final terminal ----
        ground(3210, 4500),
        cp(3250),
        sign(3320, 430, 300, 'LOGIC GATE', 'Door opens when <b>A AND B</b> are ON.<br>Hit <b>&lt;button&gt;</b>s with <kbd>J</kbd> or click them when close.'),
        { t: 'switch', id: 'swA', x: 3430, y: FY, label: 'A' },
        plat(3550, 690, 140),
        plat(3720, 560, 160),
        { t: 'switch', id: 'swB', x: 3768, y: 560, label: 'B' },
        { t: 'deco', cls: 'holo-gate', x: 3650, y: 300, html: 'A ∧ B → ?', rs: { node: 'T2', text: 'A ∧ B → 1' } },
        { t: 'logic', id: 'and1', op: 'AND', inputs: ['swA', 'swB'], targets: ['D3'], puzzle: 'gate-and' },
        enemy('null', 3490, FY, 3330, 3870),
        door('D3', 3930, 'A ∧ B'),
        term('T2', 4070, FY, 'logic', 2, ['exit'], 'The final logic core. Prove a mind still works here.'),
        exitPortal(4300),
      ],
    };
  }

  /* ================= LEVEL 2 — THE BUG LAB ================= */
  function bugLab() {
    return {
      id: 'buglab', index: 1, name: 'THE BUG LAB', theme: 'buglab', music: 'buglab', cat: 'prog', catLabel: 'PROGRAMMING',
      width: 4300, height: 900, spawn: { x: 90, y: FY }, par: 180, color: '#34f5a2',
      abilities: { double: true, smash: true, shift: true, freeze: true, dash: false },
      newAbility: { key: 'Q', name: 'TIME FREEZE', desc: 'Freeze moving code, bugs and projectiles for 4.5 s.' },
      terminals: 2, cores: 1, decisions: [],
      rzones: { T1: [0, 1600], T2: [1600, 4300] },
      objectives: [
        'Fix the condition at terminal 1 to open the lab door.',
        'Freeze (Q) the unstable code, ride the <input type=range> elevator, debug terminal 2.',
        'DOM SHIFT the misplaced ladder and reach the exit portal.',
      ],
      intro: [
        ['core', 'Welcome to my lab. I write a million lines per second. Nobody reads them.'],
        ['ping', 'Then let\'s find your bugs. With my own eyes.'],
      ],
      outro: [['ping', 'Off-by-one, missing returns, wrong operators… code you understand is code you control.'], ['core', 'Cute. Debugging does not scale. Security, however… let us see if you can even recognise a threat.']],
      elements: [
        frag('T1', 620, 130), frag('T2', 2050, 95),
        ground(0, 1000),
        sign(40, 470, 340, 'SECTOR 2 · THE BUG LAB', 'AI writes all the code here. Nobody understands it.<br>New ability: <kbd>Q</kbd> TIME FREEZE.', 'big'),
        enemy('bug', 460, FY, 360, 620),
        fish(380, 780, 5, 45),
        term('T1', 690, FY, 'prog', 2, ['D1'], 'Fixing a condition opens this door.'),
        door('D1', 920, 'if ( ? )'),
        // unstable code over a pit
        sign(1030, 520, 260, 'UNSTABLE CODE', 'This platform is compiled too fast.<br><kbd>Q</kbd> TIME FREEZE stops it.'),
        { t: 'move', x: 1020, y: 770, w: 150, h: 24, dx: 410, dy: 0, period: 2.2, text: 'build()' },
        pit(1000, 1600, 'SEGFAULT · SEGFAULT'),
        fish(1150, 700, 6, 55, 40),
        // elevator controlled by a real range input
        ground(1600, 2380),
        cp(1640),
        sign(1610, 470, 300, 'ELEVATOR', 'A real <b>&lt;input type="range"&gt;</b>.<br>Stand on it and hold <kbd>W</kbd>/<kbd>S</kbd>, or drag the slider.'),
        { t: 'elevator', id: 'EL', x: 1800, y: 796, w: 170, h: 24, rise: 390, puzzle: 'elevator' },
        { t: 'secret', x: 1540, y: 300, w: 200 },
        { t: 'core', x: 1620, y: 255 },
        plat(2000, 400, 360, 'debug.console'),
        term('T2', 2140, 400, 'prog', 3, ['BR1', 'BR2', 'exit'], 'Fixing a variable restores the platforms.'),
        { t: 'broken', id: 'BR1', x: 2390, y: 420, w: 150, h: 26, text: 'platform = null', fixedText: 'let platform ✓' },
        { t: 'broken', id: 'BR2', x: 2620, y: 420, w: 150, h: 26, text: 'platform = null', fixedText: 'let platform ✓' },
        pit(2380, 2980, 'STACK OVERFLOW'),
        { t: 'hazard', cls: 'pillar', x: 2840, y: 560, w: 30, h: 308, text: '' },
        // misplaced ladder → ledge with the exit
        ground(2980, 4300),
        cp(3040),
        enemy('bug', 3230, FY, 3100, 3460),
        sign(3160, 420, 280, 'MISPLACED LADDER', 'CORE generated this <b>&lt;ul&gt;</b> in the wrong place.<br><kbd>E</kbd> DOM SHIFT it to the ledge.'),
        { t: 'ladder', x: 3300, y: 500, h: 320, shift: { x: 3634, y: 500 }, puzzle: 'shift-ladder' },
        plat(3680, 500, 360, 'stacktrace.ledge'),
        fish(3710, 450, 4, 50),
        Object.assign(exitPortal(3900), { y: 500 }),   // exit sits on the ledge: the shifted ladder is the only way up
        { t: 'deco', cls: 'holo-text', x: 400, y: 300, html: 'while (true) {\n  ai.generate();\n  human.accept();\n}', rs: { node: 'T1', text: 'while (learning) {\n  human.read();\n  human.understand();\n}' } },
        { t: 'deco', cls: 'holo-text', x: 2560, y: 150, html: '// TODO: understand this\n// (nobody ever did)', rs: { node: 'T2', text: '// understood ✓\n// (a human read it)' } },
      ],
    };
  }

  /* ================= LEVEL 3 — CYBER WAR ================= */
  const PHISH_PAIRS = [
    ['https://sector-2.cyber-ice.local', 'http://sector-2.cyber-ice.local.free-fish.xyz'],
    ['https://gate.cyber-ice.local/sector-2', 'http://cyber-1ce.local/sector-2'],
    ['https://cyber-ice.local/sector-2', 'http://cyber-ice.local@login-verify.example/sector-2'],
  ];
  function cyberWar() {
    const pair = PHISH_PAIRS[Math.floor(Math.random() * PHISH_PAIRS.length)];
    const legitFirst = Math.random() < 0.5;
    const legitX = legitFirst ? 1610 : 1840, phishX = legitFirst ? 1840 : 1610;
    return {
      id: 'cyber', index: 2, name: 'CYBER WAR', theme: 'cyber', music: 'cyber', cat: 'cyber', catLabel: 'CYBERSECURITY',
      width: 3800, height: 900, spawn: { x: 90, y: FY }, par: 170, color: '#ff3d6e',
      abilities: { double: true, smash: true, shift: true, freeze: true, dash: true },
      newAbility: { key: 'SHIFT', name: 'GLITCH DASH', desc: 'Dash through firewalls. Invulnerable while dashing.' },
      terminals: 2, cores: 1, decisions: ['portal-choice'],
      rzones: { T1: [0, 1260], T2: [1260, 3800] },
      objectives: [
        'GLITCH DASH (SHIFT) through the firewall. Solve terminal 1.',
        'Pick the legitimate portal (read the URL!), then beat the laser grid to the last terminal.',
        'Enter the exit portal.',
      ],
      intro: [
        ['core', 'CYBER WAR. Humans here click every link I send them.'],
        ['ping', 'Because they stopped asking "who sent this?"'],
      ],
      outro: [['ping', 'Phishing, fake URLs, weak passwords… a sceptical mind is the best firewall.'], ['core', 'Enough. Come to my control centre. Let us see whether you can doubt ME.']],
      elements: [
        frag('T1', 830, 130), frag('T2', 2920, 130),
        ground(0, 1260),
        sign(40, 470, 340, 'SECTOR 3 · CYBER WAR', 'Firewalls burn everything that touches them.<br>New ability: <kbd>SHIFT</kbd> GLITCH DASH passes through.', 'big'),
        { t: 'firewall', x: 600, y: 300, h: 520 },
        enemy('virus', 860, 640, 760, 1080, { amp: 60 }),
        term('T1', 960, FY, 'cyber', 2, ['D1'], 'An inbox overflowing with "urgent" messages.'),
        door('D1', 1200, 'AUTH'),
        // ---- portal choice (real <a href> elements) ----
        ground(1260, 2080),
        cp(1300),
        sign(1310, 420, 300, 'TWO PORTALS', 'Only one link is legitimate. Hover it or read the URL under it.<br>Enter with <kbd>▲</kbd>/<kbd>W</kbd>.'),
        { t: 'portal', id: 'legit', x: legitX, y: FY, url: pair[0], to: { x: 2220, y: FY }, decision: { id: 'portal-choice', good: true } },
        { t: 'portal', id: 'phish', x: phishX, y: FY, url: pair[1], to: { x: 1340, y: FY }, phishing: true, decision: { id: 'portal-choice', good: false } },
        { t: 'wall', x: 2080, y: 0, w: 60, h: FY + 80 },
        // ---- laser grid + final terminal ----
        ground(2140, 3800),
        cp(2180),
        sign(2200, 420, 260, 'LASER GRID', 'Time your run… or freeze time (<kbd>Q</kbd>) while the beams are off.'),
        { t: 'laser', x: 2400, y: 380, h: 440, on: 1.0, off: 1.1, offset: 0 },
        { t: 'laser', x: 2550, y: 380, h: 440, on: 1.0, off: 1.1, offset: 0.7 },
        { t: 'laser', x: 2700, y: 380, h: 440, on: 1.0, off: 1.1, offset: 1.4 },
        { t: 'firewall', x: 2860, y: 300, h: 520 },
        term('T2', 3050, FY, 'cyber', 3, ['exit'], 'The central security terminal.'),
        exitPortal(3400),
        { t: 'firewall', x: 3600, y: 300, h: 520 },
        { t: 'core', x: 3710, y: 760 },
        { t: 'deco', cls: 'holo-text', x: 1480, y: 140, html: 'CLICK HERE ▸ FREE FISH\nVERIFY YOUR PASSWORD\nYOU WON 1,000,000 ₿', rs: { node: 'T2', text: '⚠ PHISHING BLOCKED\n✓ CHECK THE SENDER\n✓ READ THE URL FIRST' } },
      ],
    };
  }

  /* ================= LEVEL 4 — AI CONTROL ================= */
  function aiControl() {
    return {
      id: 'ai', index: 3, name: 'AI CONTROL', theme: 'ai', music: 'ai', cat: 'ai', catLabel: 'AI INDEPENDENCE',
      width: 4320, height: 900, spawn: { x: 90, y: FY }, par: 180, color: '#b48bff',
      abilities: { double: true, smash: true, shift: true, freeze: true, dash: true },
      terminals: 2, cores: 1, decisions: ['bridge'],
      rzones: { T1: [0, 1400], T2: [1400, 4320] },
      objectives: [
        'Evaluate CORE\'s answer. Do not accept it blindly.',
        'CORE recommends a bridge: check the sensor log first. Then break through CORE\'s last defences.',
        'Enter the CORE chamber.',
      ],
      intro: [
        ['core', 'You have reached my mind. I am right 99.9% of the time.'],
        ['ping', 'Then you won\'t mind if I verify the other 0.1%.'],
      ],
      outro: [['ping', 'Trust, but verify. AI is a tool, not a brain transplant.'], ['core', '…Analysing… Every answer you gave me is data, little bird. Step into my core and see what kind of mind you really are.']],
      elements: [
        frag('T1', 870, 130), frag('T2', 3700, 110),
        ground(0, 1400),
        sign(40, 470, 360, 'SECTOR 4 · AI CONTROL', 'CORE trained humanity to accept every answer.<br>Here, every answer must be <b>verified</b>.', 'big core'),
        { t: 'deco', cls: 'holo-core', x: 560, y: 90, w: 200, h: 200, html: GH.Sprites.coreEye() },
        plat(700, 640, 150, 'sentinel.mount'),
        enemy('turret', 752, 640),
        term('T1', 1020, FY, 'ai', 2, ['D1'], 'CORE answered a question. Is it right?'),
        door('D1', 1320, 'VERIFY'),
        // ---- CORE's bridge recommendation (trust decision) ----
        ground(1400, 1800),
        cp(1440),
        sign(1450, 330, 330, 'CORE RECOMMENDS', '★ Activate <b>bridge α</b>. Confidence: 99.9%.<br>No need to check anything.', 'core'),
        sign(1450, 520, 330, 'SENSOR LOG', 'bridge α: supports <b style="color:#ff2d55">0/4 online</b><br>bridge β: supports <b style="color:#34f5a2">4/4 online</b>'),
        { t: 'switch', id: 'swAlpha', x: 1550, y: FY, label: 'α ★', trap: true, targets: ['BRa'], decision: { id: 'bridge', good: false }, once: true },
        { t: 'switch', id: 'swBeta', x: 1680, y: FY, label: 'β', targets: ['BRb'], decision: { id: 'bridge', good: true }, once: true },
        { t: 'bridge', id: 'BRa', x: 1800, y: 720, w: 600, fake: 1.6, text: 'bridge α (CORE) — OFFLINE' },
        { t: 'bridge', id: 'BRb', x: 1800, y: FY, w: 600, text: 'bridge β — OFFLINE' },
        pit(1800, 2400, 'HALLUCINATION'),
        // ---- final defences ----
        ground(2400, 4320),
        cp(2440),
        { t: 'move', x: 2540, y: 770, w: 120, h: 24, dx: 0, dy: -330, period: 1.5, text: 'fast lift' },
        plat(2700, 420, 130, 'cache'),
        { t: 'core', x: 2750, y: 370 },
        enemy('turret', 2970, FY),
        { t: 'laser', x: 3140, y: 380, h: 440, on: 1.1, off: 1.3 },
        { t: 'laser', x: 3280, y: 380, h: 440, on: 1.1, off: 1.3, offset: 0.9 },
        { t: 'firewall', x: 3440, y: 300, h: 520 },
        enemy('drone', 3720, 200, 3520, 4120),
        { t: 'breakable', x: 3640, y: 0, w: 60, h: FY, text: 'ACCEPT. DO NOT QUESTION. '.repeat(12) },
        term('T2', 3820, FY, 'ai', 3, ['exit'], 'CORE\'s final claim. Decide for yourself.'),
        { t: 'portal', id: 'exit', kind: 'exit', x: 4140, y: FY, locked: true, display: 'HUMAN ANALYSIS ▸', label: 'Final stage: human intelligence analysis' },
        { t: 'deco', cls: 'holo-text', x: 1900, y: 120, html: 'TRUST LEVEL: ████████░ 99.9%\nVERIFIED:    ░░░░░░░░░  0.0%', rs: { node: 'T2', text: 'TRUST LEVEL: EARNED BY EVIDENCE\nVERIFIED:    █████████ 100%' } },
      ],
    };
  }

  GH.Levels = {
    list: [logicCity, bugLab, cyberWar, aiControl],
    meta: [
      { id: 'logic', name: 'LOGIC CITY', cat: 'LOGICAL THINKING', color: '#3ee6ff' },
      { id: 'buglab', name: 'THE BUG LAB', cat: 'PROGRAMMING', color: '#34f5a2' },
      { id: 'cyber', name: 'CYBER WAR', cat: 'CYBERSECURITY', color: '#ff3d6e' },
      { id: 'ai', name: 'AI CONTROL', cat: 'AI INDEPENDENCE', color: '#b48bff' },
      { id: 'analysis', name: 'HUMAN INTELLIGENCE ANALYSIS', cat: 'FINAL STAGE · ALL FIVE SKILLS', color: '#ffb347' },
    ],
  };
})();
