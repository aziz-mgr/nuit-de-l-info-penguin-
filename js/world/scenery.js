/* =====================================================================
   scenery.js — The cinematic backdrop of each sector.

   Every level gets its own sky "set piece" (a 1600×900 design stage of
   real HTML + inline SVG, scaled to the screen) in the non-wrapping
   .px-set parallax layer, its own particle textures (math symbols, code
   rain, virus particles, data streams) and a corruption overlay.

     LOGIC CITY  a giant digital brain wired to the city by neural links
     BUG LAB     holographic monitors and floating HTML/CSS/JS snippets
     CYBER WAR   a hexagonal shield dome, firewall towers, viruses
     AI CONTROL  a gigantic neural network feeding the CORE eye

   Pieces carry data-n="T1|T2|core": they start corrupted and switch to
   their restored look (class .on) when that WEB INTEGRITY node is
   restored (see restoration.js). Only opacity/transform animate, so the
   backdrop stays on the compositor.
   ===================================================================== */
(function () {
  'use strict';

  /* deterministic random so each world always looks the same */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const esc = (s) => GH.util.escape(s);

  /** A straight link drawn as an HTML element (no SVG repaint): optional travelling pulse. */
  function beam(x1, y1, x2, y2, n, cls = '', pulse = true, delay = 0) {
    const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return `<div class="beam ${cls}" data-n="${n}" style="left:${x1}px;top:${y1}px;width:${len.toFixed(0)}px;transform:rotate(${ang.toFixed(2)}deg)">` +
      `<b class="cor"></b><b class="ok"></b>${pulse ? `<i class="ok" style="animation-delay:${delay}s;--len:${len.toFixed(0)}px"></i>` : ''}</div>`;
  }
  const dot = (x, y, n, cls = '') => `<i class="neuron ${cls}" data-n="${n}" style="left:${x}px;top:${y}px"><b class="cor"></b><b class="ok"></b></i>`;

  /* ======================= LOGIC CITY ======================= */
  const BRAIN_HALF = `
    <path class="bo" d="M276 36C232 14 170 14 128 40C92 40 58 70 56 108C26 128 18 176 38 210C22 244 40 290 78 304C96 342 150 360 196 348C226 364 262 356 276 336Z"/>
    <path d="M120 70C150 60 170 88 200 76C224 66 244 82 268 70M76 130C108 108 138 140 170 124C200 108 226 132 262 116M58 190C92 172 120 204 156 186C188 170 214 196 266 178M84 252C116 232 146 262 180 246C210 232 236 256 268 240M130 312C160 296 186 318 214 304C236 294 252 306 270 298"/>
    <path d="M168 42C150 80 186 104 166 140M232 30C214 70 248 96 228 150C214 186 246 210 232 250M110 100C96 140 128 160 112 200M150 200C136 240 168 260 150 300M210 270C196 300 226 320 214 346"/>
    <g class="bn"><circle cx="200" cy="76" r="5"/><circle cx="170" cy="124" r="5"/><circle cx="156" cy="186" r="5"/><circle cx="180" cy="246" r="5"/><circle cx="214" cy="304" r="5"/><circle cx="268" cy="70" r="4"/><circle cx="262" cy="116" r="4"/><circle cx="266" cy="178" r="4"/><circle cx="268" cy="240" r="4"/><circle cx="128" cy="40" r="4"/><circle cx="58" cy="190" r="4"/><circle cx="78" cy="304" r="4"/></g>`;

  function shape(kind) {
    const S = {
      ico: '<polygon points="50,4 92,28 92,74 50,98 8,74 8,28"/><path d="M8 28 50 52 92 28M50 52V98"/><path d="M8,74 50,52 92,74 M50,4 30,40 70,40 50,4 M30,40 50,52 70,40"/>',
      cube: '<path d="M30 10H90V70H30Z M10 30H70V90H10Z M10 30 30 10 M70 30 90 10 M70 90 90 70 M10 90 30 70"/>',
      tri: '<path d="M50 6 94 86H6Z M50 34 74 76H26Z M50 6 50 34 M94 86 74 76 M6 86 26 76"/>',
      octa: '<path d="M50 4 92 50 50 96 8 50Z M50 4 36 50 50 96 64 50Z M8 50H92"/>',
      hex: '<polygon points="50,4 90,27 90,73 50,96 10,73 10,27"/><path d="M50 18 62 42 88 44 68 60 74 86 50 72 26 86 32 60 12 44 38 42Z"/>',
      orb: '<circle cx="50" cy="50" r="44"/><ellipse cx="50" cy="50" rx="44" ry="16"/><ellipse cx="50" cy="50" rx="16" ry="44"/><path d="M6 50H94"/>',
    };
    return `<svg viewBox="0 0 100 100">${S[kind]}</svg>`;
  }

  function logicSet() {
    const L = [[610, 300], [650, 350], [700, 390], [760, 420]], LT = [[90, 640], [300, 600], [470, 660], [640, 590]];
    let beams = '';
    for (let i = 0; i < 4; i++) {
      beams += beam(L[i][0], L[i][1], LT[i][0], LT[i][1], 'T1', '', true, i * 0.6) + dot(LT[i][0], LT[i][1], 'T1');
      const rx = 1600 - L[i][0], tx = 1600 - LT[i][0];
      beams += beam(rx, L[i][1], tx, LT[i][1], 'T2', '', true, i * 0.6 + 0.3) + dot(tx, LT[i][1], 'T2');
    }
    // links from the brain to the floating geometry
    beams += beam(560, 200, 250, 210, 'T1', 'thin', true, 0.2) + beam(600, 120, 420, 130, 'T1', 'thin', true, 1.1) + beam(1040, 200, 1280, 160, 'T2', 'thin', true, 0.7) + beam(1050, 300, 1440, 310, 'T2', 'thin', true, 1.4);
    const shapes = [['ico', 150, 150, 120, 'T1', 0], ['cube', 380, 80, 80, 'T1', 1.5], ['tri', 300, 330, 74, 'T1', 3], ['octa', 1240, 100, 104, 'T2', 0.8], ['hex', 1400, 250, 116, 'T2', 2.2], ['orb', 1110, 330, 74, 'T2', 3.4]]
      .map(([k, x, y, s, n, d]) => `<div class="ls-shape" data-n="${n}" style="left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px;animation-delay:-${d}s"><div class="cor">${shape(k)}</div><div class="ok">${shape(k)}</div></div>`).join('');
    const table = `<div class="ls-table" data-n="core"><b>A</b><b>B</b><b>A∧B</b><span>0</span><span>0</span><span>0</span><span>0</span><span>1</span><span>0</span><span>1</span><span>0</span><span>0</span><span>1</span><span>1</span><em>1</em></div>`;
    return `
      <div class="ls-halo" data-n="core"><b class="ok"></b></div>
      ${beams}${shapes}${table}
      <div class="ls-brain">
        <svg viewBox="0 0 560 430" aria-hidden="true">
          <g class="half" data-n="T1"><g class="cor">${BRAIN_HALF}</g><g class="ok">${BRAIN_HALF}</g></g>
          <g class="half" data-n="T2" transform="translate(560 0) scale(-1 1)"><g class="cor">${BRAIN_HALF}</g><g class="ok">${BRAIN_HALF}</g></g>
          <g class="stem" data-n="core"><path class="cor" d="M280 26C276 120 284 250 280 350M262 338C266 372 272 396 280 430M298 338C294 372 288 396 280 430"/><path class="ok" d="M280 26C276 120 284 250 280 350M262 338C266 372 272 396 280 430M298 338C294 372 288 396 280 430"/></g>
        </svg>
      </div>`;
  }

  /* ======================= THE BUG LAB ======================= */
  const k = (c, t) => `<span class="${c}">${esc(t)}</span>`;
  function monitor(n, x, y, w, hgt, title, bad, good, badStatus, goodStatus) {
    return `<div class="bl-mon" data-n="${n}" style="left:${x}px;top:${y}px;width:${w}px;height:${hgt}px">
      <div class="bl-title">${esc(title)}<i></i><i></i><i></i></div>
      <div class="bl-screen"><pre class="cor">${bad}</pre><pre class="ok"><code>${good}</code></pre></div>
      <div class="bl-status"><span class="cor">${esc(badStatus)}</span><span class="ok">${esc(goodStatus)}</span></div>
    </div>`;
  }
  function bugSet() {
    const m1 = monitor('T1', 70, 60, 430, 250, 'component.html',
      `${k('e', '<dvi clas="nav>')}\n  ${k('e', '<a hfer=#>Home</a')}\n  ${k('e', '<buton onclik=go(>')}\n${k('x', '▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒')}\n${k('e', 'Uncaught TypeError:')}\n${k('e', "  cannot read 'render'")}\n${k('e', '  of undefined')}`,
      `${k('t', '<nav')} ${k('a', 'class')}=${k('s', '"menu"')}${k('t', '>')}\n  ${k('t', '<a')} ${k('a', 'href')}=${k('s', '"#"')}${k('t', '>')}Home${k('t', '</a>')}\n  ${k('t', '<button')} ${k('a', 'type')}=${k('s', '"button"')}${k('t', '>')}\n    Start${k('t', '</button>')}\n${k('t', '</nav>')}\n${k('c', '// component rendered ✓')}`,
      '✗ RENDER FAILED', '✓ COMPONENT RENDERED');
    const m2 = monitor('T2', 1100, 60, 430, 250, 'debug.js',
      `${k('a', 'for')} (i = 0; i ${k('e', '<=')} n; i++)\n  total ${k('e', '=+')} arr[i]\n${k('e', 'return')}\n${k('x', '▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒')}\n${k('e', 'RangeError: index 5')}\n${k('e', '  out of bounds')}\n${k('e', '3 BUGS · 1 CRASH')}`,
      `${k('a', 'for')} (${k('a', 'let')} i = 0; i ${k('t', '<')} n; i++) {\n  total ${k('t', '+=')} arr[i];\n}\n${k('a', 'return')} total;\n\n${k('c', '// tests: 12 passed ✓')}\n${k('c', '// bugs found: 0')}`,
      '✗ 3 BUGS', '✓ 0 BUGS · 12 TESTS PASSED');
    const m3 = monitor('core', 590, 20, 420, 210, 'build.log',
      `${k('e', '> npm run build')}\n${k('e', 'ERR! 47 problems')}\n${k('e', 'ERR! website.css missing')}\n${k('x', '▒▒▒▒▒ BUILD FAILED ▒▒▒▒▒')}`,
      `${k('c', '> npm run build')}\n${k('s', '✓ compiled website')}\n${k('s', '✓ 0 errors · 0 warnings')}\n${k('t', '█████████████ 100%')}`,
      '✗ BUILD FAILED', '✓ BUILD PASSED · LAB ONLINE');
    const snips = [
      ['T1', 110, 360, '<heder>', '<header>'], ['T1', 360, 430, '.btn{dispaly:flx}', '.btn { display: flex; }'], ['T1', 560, 320, '<img src=>', '<img src="logo.svg" alt="Logo">'],
      ['T2', 990, 330, 'fecth(/api', "fetch('/api')"], ['T2', 1190, 430, 'if (x = 1)', 'if (x === 1)'], ['T2', 1390, 360, 'cosnt fix', 'const fix = () => {}'],
    ].map(([n, x, y, b, g], i) => `<div class="bl-snip" data-n="${n}" style="left:${x}px;top:${y}px;animation-delay:-${i * 1.3}s"><code class="cor">${esc(b)}</code><code class="ok">${esc(g)}</code></div>`).join('');
    return m1 + m2 + m3 + snips;
  }

  /* ======================= CYBER WAR ======================= */
  function cyberSet() {
    const R = rng(7), r = 30, H3 = Math.sqrt(3) * r;
    let grid = '', okL = '', okR = '', brL = '', brR = '';
    for (let col = 0, x = 20; x < 1600; col++, x += 1.5 * r) {
      for (let y = 110 + (col % 2 ? H3 / 2 : 0); y < 760; y += H3) {
        const ex = (x - 800) / 780, ey = (y - 780) / 660;
        if (ex * ex + ey * ey > 1) continue;
        const u = `<use href="#cw-hx" x="${x.toFixed(0)}" y="${y.toFixed(0)}"/>`;
        grid += u;
        if (x < 800) okL += u; else okR += u;
        if (R() < 0.2) { if (x < 800) brL += u; else brR += u; }
      }
    }
    const dome = `<svg class="cw-dome" viewBox="0 0 1600 900" aria-hidden="true">
      <defs><polygon id="cw-hx" points="${[0, 1, 2, 3, 4, 5].map((i) => { const a = Math.PI / 3 * i; return (Math.cos(a) * (r - 2)).toFixed(1) + ',' + (Math.sin(a) * (r - 2)).toFixed(1); }).join(' ')}"/></defs>
      <g class="grid">${grid}</g>
      <g data-n="T1"><g class="ok fill">${okL}</g><g class="cor breach">${brL}</g></g>
      <g data-n="T2"><g class="ok fill">${okR}</g><g class="cor breach">${brR}</g></g>
    </svg>`;
    const fw = (n, x) => `<div class="cw-fw" data-n="${n}" style="left:${x}px"><b class="cor"></b><b class="ok"></b><span class="cor">FIREWALL OFFLINE</span><span class="ok">FIREWALL ONLINE</span></div>`;
    const VIR = '<svg viewBox="0 0 40 40"><g stroke="#ff3d6e" stroke-width="2.4" stroke-linecap="round"><path d="M20 2v7M20 31v7M2 20h7M31 20h7M7 7l5 5M28 28l5 5M33 7l-5 5M7 33l5-5"/></g><circle cx="20" cy="20" r="10" fill="#4a0b1f" stroke="#ff3d6e" stroke-width="2"/><circle cx="16" cy="18" r="2.2" fill="#ff8fb1"/><circle cx="23" cy="23" r="1.6" fill="#ff8fb1"/></svg>';
    const viruses = [[180, 200, 'T1', 46], [420, 120, 'T1', 34], [560, 300, 'T1', 40], [300, 380, 'T1', 30], [700, 170, 'T1', 28],
      [1000, 150, 'T2', 34], [1180, 280, 'T2', 46], [1340, 140, 'T2', 30], [1450, 360, 'T2', 38], [900, 330, 'T2', 28]]
      .map(([x, y, n, s], i) => `<div class="cw-virus" data-n="${n}" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;animation-delay:-${i * 0.9}s">${VIR}</div>`).join('');
    const P = [[140, 560], [420, 510], [700, 570], [900, 515], [1180, 575], [1460, 530]];
    let net = '';
    for (let i = 0; i < P.length - 1; i++) {
      const n = i < 2 ? 'T1' : i > 2 ? 'T2' : 'core';
      net += beam(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], n, 'enc', true, i * 0.4);
      const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2;
      net += `<span class="cw-port" data-n="${n}" style="left:${mx}px;top:${my - 26}px"><em class="cor">PORT OPEN</em><em class="ok">🔒 ENCRYPTED</em></span>`;
    }
    net += P.map(([x, y], i) => dot(x, y, i < 3 ? 'T1' : 'T2', 'node')).join('');
    return `<div class="cw-search s1"></div><div class="cw-search s2"></div>${dome}${fw('T1', 30)}${fw('T2', 1480)}${net}${viruses}
      <div class="cw-threat" data-n="core"><span class="cor">THREAT LEVEL ▲ CRITICAL</span><span class="ok">THREAT LEVEL ● SECURE</span></div>`;
  }

  /* ======================= AI CONTROL ======================= */
  function aiSet() {
    const R = rng(11);
    const X = [130, 380, 630, 880, 1130], N = [5, 6, 7, 6, 5], CY = 330, GAP = 62;
    const layers = X.map((x, li) => Array.from({ length: N[li] }, (_, j) => [x, CY + (j - (N[li] - 1) / 2) * GAP]));
    const eye = [1390, 330];
    let base = '', okA = '', okB = '', corA = '', corB = '', pulses = '';
    const line = (a, b) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
    for (let li = 0; li < layers.length; li++) {
      const next = li < layers.length - 1 ? layers[li + 1] : [eye];
      layers[li].forEach((a) => next.forEach((b) => {
        const l = line(a, b);
        base += l;
        if (li < 2) { okA += l; if (R() < 0.18) corA += l; } else { okB += l; if (R() < 0.18) corB += l; }
      }));
    }
    for (let i = 0; i < 10; i++) {
      const li = i % 5, a = layers[li][Math.floor(R() * N[li])];
      const nx = li < 4 ? layers[li + 1] : [eye], b = nx[Math.floor(R() * nx.length)];
      pulses += beam(a[0], a[1], b[0], b[1], li < 2 ? 'T1' : 'T2', 'pulse', true, R() * 2);
    }
    const net = `<svg class="ai-net" viewBox="0 0 1600 900" aria-hidden="true">
      <g class="base">${base}</g>
      <g data-n="T1"><g class="ok lit">${okA}</g><g class="cor bad">${corA}</g></g>
      <g data-n="T2"><g class="ok lit">${okB}</g><g class="cor bad">${corB}</g></g></svg>`;
    const nodes = layers.flatMap((L, li) => L.map(([x, y]) => dot(x, y, li < 2 ? 'T1' : 'T2', 'big' + (R() < 0.3 ? ' glitchy' : '')))).join('');
    const holo = (n, x, y, w, src, bad, good) => `<div class="ai-holo" data-n="${n}" style="left:${x}px;top:${y}px;width:${w}px">
      <small>${esc(src)}</small><p class="cor">${esc(bad)}</p><p class="ok">${esc(good)}</p></div>`;
    return `${net}${pulses}${nodes}
      <div class="ai-eye" data-n="core">${GH.Sprites.coreEye()}<span class="cor">CORE · UNSTABLE</span><span class="ok">CORE · STABLE · SUPERVISED</span></div>
      ${holo('T1', 30, 20, 330, 'AI OUTPUT · CONFIDENCE 99.9%', '"Penguins live at the North Pole."', '✓ HUMAN-VERIFIED: penguins live in the Southern Hemisphere.')}
      ${holo('T2', 600, 12, 360, 'AI OUTPUT · SOURCE: NONE', '"You can see the Great Wall from the Moon."', '✓ CORRECTED: it is not visible to the naked eye. Source checked.')}
      ${holo('core', 1180, 20, 360, 'TRUST MONITOR', 'TRUST 99.9% · VERIFIED 0%', '✓ TRUST = EVIDENCE · VERIFIED 100%')}`;
  }

  /* ======================= PARTICLE TEXTURES ======================= */
  function tiles(theme) {
    const R = rng(theme.length * 97);
    const txt = (w, hh, glyphs, n, sizes, fill, family) => {
      let s = '';
      for (let i = 0; i < n; i++) {
        const g = glyphs[Math.floor(R() * glyphs.length)], sz = sizes[0] + R() * (sizes[1] - sizes[0]);
        s += `<text x="${(R() * (w - 20) + 10).toFixed(0)}" y="${(R() * (hh - 20) + 16).toFixed(0)}" font-size="${sz.toFixed(0)}" opacity="${(0.35 + R() * 0.65).toFixed(2)}">${esc(g)}</text>`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}"><g fill="${fill}" font-family="${family}" font-weight="700">${s}</g></svg>`;
    };
    if (theme === 'logic') {
      const G = ['∑', 'π', '∞', '∧', '∨', '¬', '⇒', '∀', '∃', '√', '≡', '△', '◇', '○', '0', '1', '⊕', '∫', '=', '≥', 'x²', 'f(x)'];
      return [txt(240, 240, G, 14, [10, 15], '#bfefff', 'Cambria, Georgia, serif'), txt(240, 240, G, 3, [15, 22], '#eaffff', 'Cambria, Georgia, serif')];
    }
    if (theme === 'buglab') {
      const G = '01{}<>/;=+()[]λ#$*'.split('');
      const col = (w, hh, step, sz) => {
        let s = '';
        for (let x = 6; x < w; x += step) {
          const start = R() * hh, len = 6 + Math.floor(R() * 8);
          for (let j = 0; j < len; j++) {
            const y = (start + j * sz * 1.25) % hh;
            s += `<text x="${x}" y="${y.toFixed(0)}" opacity="${(0.15 + (j / len) * 0.85).toFixed(2)}"${j === len - 1 ? ' fill="#eafff4"' : ''}>${esc(G[Math.floor(R() * G.length)])}</text>`;
          }
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}"><g fill="#34f5a2" font-family="Consolas, monospace" font-size="${sz}" font-weight="700">${s}</g></svg>`;
      };
      return [col(240, 480, 24, 12), col(240, 480, 60, 18)];
    }
    if (theme === 'cyber') {
      let a = '', b = '';
      for (let i = 0; i < 7; i++) a += `<circle cx="${(R() * 230 + 5).toFixed(0)}" cy="${(R() * 230 + 5).toFixed(0)}" r="${(1 + R() * 1.6).toFixed(1)}" fill="${R() < 0.7 ? '#ff6a8e' : '#ffb347'}"/>`;
      for (let i = 0; i < 3; i++) {
        const x = R() * 200 + 20, y = R() * 200 + 20, rr = 5 + R() * 4;
        b += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" stroke="#ff3d6e" stroke-width="1.6" stroke-linecap="round"><path d="M0 ${-rr - 5}V${-rr}M0 ${rr}V${rr + 5}M${-rr - 5} 0H${-rr}M${rr} 0H${rr + 5}M${-rr} ${-rr}l3 3M${rr} ${rr}l-3-3M${rr} ${-rr}l-3 3M${-rr} ${rr}l3-3"/><circle r="${rr}" fill="rgba(80,10,30,.8)"/></g>`;
      }
      return [`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">${a}</svg>`, `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">${b}</svg>`];
    }
    // ai: data streams
    const streams = (w, hh, n, wd) => {
      let s = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b48bff" stop-opacity="0"/><stop offset="1" stop-color="#d9c8ff"/></linearGradient></defs>';
      for (let i = 0; i < n; i++) {
        const x = (R() * (w - 4) + 2).toFixed(0), y = R() * (hh - 120), l = 40 + R() * 80;
        s += `<rect x="${x}" y="${y.toFixed(0)}" width="${wd}" height="${l.toFixed(0)}" fill="url(#g)"/><circle cx="${+x + wd / 2}" cy="${(y + l).toFixed(0)}" r="${wd}" fill="#e9e0ff"/>`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}">${s}</svg>`;
    };
    return [streams(240, 480, 7, 1.2), streams(240, 480, 3, 2)];
  }

  const ERRORS = {
    logic: ['ERR_LOGIC_UNDEFINED', 'NaN', 'PATTERN ≠ FOUND', '1 + 1 = ▒', 'DEDUCTION.exe NOT RESPONDING', 'TRUE == FALSE'],
    buglab: ['Uncaught TypeError', 'SyntaxError: missing }', 'SEGFAULT', '404 COMPONENT', 'undefined is not a function', 'BUILD FAILED'],
    cyber: ['PORT 23 OPEN', 'VIRUS DETECTED', 'CERTIFICATE INVALID', 'FIREWALL DOWN', 'PASSWORD: 123456', 'BREACH ▲'],
    ai: ['CONFIDENCE 99.9% · SOURCE: NONE', 'HALLUCINATION', '2 + 2 = 5', 'UNVERIFIED OUTPUT', 'TRUST ME', 'DATA POISONED'],
  };
  const SETS = { logic: logicSet, buglab: bugSet, cyber: cyberSet, ai: aiSet };
  const cache = {};

  const Scenery = {
    theme: null,
    els: { T1: [], T2: [], core: [] },

    init() {
      Scenery.vp = document.getElementById('viewport');
      Scenery.set = Scenery.vp.querySelector('.px-set');
      Scenery.corr = Scenery.vp.querySelector('.corruption');
    },

    /** Build (or reuse) the backdrop of a theme. Cheap when the theme is unchanged. */
    build(theme) {
      if (!Scenery.set) Scenery.init();
      if (!SETS[theme]) theme = 'logic';
      if (Scenery.theme === theme) return;
      Scenery.theme = theme;
      if (!cache[theme]) {
        const [t1, t2] = tiles(theme);
        cache[theme] = { html: `<div class="set-stage set-${theme}">${SETS[theme]()}</div>`, t1: svgUrl(t1), t2: svgUrl(t2) };
      }
      const c = cache[theme];
      Scenery.set.innerHTML = c.html;
      Scenery.vp.style.setProperty('--tile-1', c.t1);
      Scenery.vp.style.setProperty('--tile-2', c.t2);
      Scenery.corr.innerHTML = '<i class="gl g1"></i><i class="gl g2"></i><i class="gl g3"></i>' +
        ERRORS[theme].map((e, i) => `<span class="err e${i}">${esc(e)}</span>`).join('');
      // cache the restorable pieces once (no queries in the game loop)
      Scenery.els = { T1: [], T2: [], core: [] };
      Scenery.set.querySelectorAll('[data-n]').forEach((el) => { const a = Scenery.els[el.dataset.n]; if (a) a.push(el); });
    },

    /** Remove the set piece (the final restored sky has none). */
    clear() {
      if (!Scenery.set) Scenery.init();
      Scenery.theme = null;
      Scenery.set.innerHTML = '';
      Scenery.corr.innerHTML = '';
      Scenery.els = { T1: [], T2: [], core: [] };
    },

    /**
     * Show a level's restoration state. nodes = {T1, T2, core} booleans.
     * instant: no transitions (used when a level is entered).
     */
    state(nodes, instant) {
      const vp = Scenery.vp;
      if (instant) vp.classList.add('rs-instant');
      let n = 0;
      ['T1', 'T2', 'core'].forEach((k) => {
        const on = !!nodes[k];
        if (on) n++;
        vp.classList.toggle('rs-' + k, on);
        Scenery.els[k].forEach((el) => el.classList.toggle('on', on));
      });
      vp.dataset.rs = String(n);
      if (instant) { void vp.offsetWidth; requestAnimationFrame(() => vp.classList.remove('rs-instant')); }
    },
  };

  GH.Scenery = Scenery;
})();
