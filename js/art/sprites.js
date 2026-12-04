/* =====================================================================
   sprites.js — Original vector art (inline SVG) for all characters.
   Parts are grouped so CSS can animate them per state (idle, walk...).
   Colours come from CSS variables, so PING and SHADOW PING share one
   silhouette. No url(#id) references: copies of these SVGs can live in
   hidden screens without breaking gradients.
   ===================================================================== */
(function () {
  'use strict';

  /**
   * PING — one layered SVG for all five evolution forms (0 INITIAL, 1 LOGIC,
   * 2 CYBER, 3 GUARDIAN, 4 ULTIMATE). Parts marked `x vN` only show in form N
   * (css/ping.css), so the face, silhouette and animation rig stay identical
   * across forms while armour, gear and effects change. penguin(true) is the
   * SHADOW PING palette. Visual only: the physics box never changes.
   */
  function penguin(opt) {
    const shadow = opt === true;
    let form = typeof opt === 'number' ? opt : GH.Evolution ? GH.Evolution.current() : 0;
    form = shadow ? 0 : Math.max(0, Math.min(4, form | 0));
    return `<svg viewBox="0 0 64 74" class="penguin pf-${form}${shadow ? ' shadow' : ''}" aria-hidden="true">
      <ellipse class="p-shadow" cx="32" cy="72" rx="17" ry="2.6"/>
      <ellipse class="p-envglow" cx="32" cy="71.4" rx="22" ry="4"/>
      <ellipse class="x v3 v4 p-ring" cx="32" cy="71" rx="21" ry="3.6"/>
      <g class="x v4 p-ewing p-ewing-l"><path d="M21 37 L3 14.5 L7.5 29 Z"/><path d="M20.6 39.6 L-2.5 27 L5 38.6 Z"/><path d="M20.6 42.2 L-1.5 41.4 L8 46.4 Z"/><path class="p-ew-line" d="M21 37 L3 14.5 M20.6 39.6 L-2.5 27 M20.6 42.2 L-1.5 41.4"/></g>
      <g class="x v4 p-ewing p-ewing-r"><path d="M43 37 L61 14.5 L56.5 29 Z"/><path d="M43.4 39.6 L66.5 27 L59 38.6 Z"/><path d="M43.4 42.2 L65.5 41.4 L56 46.4 Z"/><path class="p-ew-line" d="M43 37 L61 14.5 M43.4 39.6 L66.5 27 M43.4 42.2 L65.5 41.4"/></g>
      <g class="x v1 p-halo"><circle class="p-halo-ring" cx="32" cy="22" r="19"/><path class="p-halo-node" d="M32 1.2 l2.2 3.6 h-4.4 Z M49.6 19.8 h3.6 v3.6 h-3.6 Z M14.4 21.8 l-1.8 -3 h3.6 Z"/></g>
      <g class="g-body">
        <g class="foot-l"><path class="p-foot" d="M17.5 68.6 Q18.5 64.8 24.8 65.3 Q31 65.9 32 69 Q27 72.2 17.5 70.6 Z"/><path class="x v3 v4 p-boot" d="M19 66.6 Q24 64.6 30 66.4 L29.5 68 Q24 66.8 19.5 68.2 Z"/></g>
        <g class="foot-r"><path class="p-foot" d="M33 69 Q34 65.9 40.2 65.3 Q46.5 64.8 47.5 68.6 L47.5 70.6 Q38 72.2 33 69 Z"/><path class="x v3 v4 p-boot" d="M35 66.4 Q41 64.6 46 66.6 L45.5 68.2 Q41 66.8 35.5 68 Z"/></g>
        <g class="wing-l"><path class="p-wing" d="M16.5 33.5 Q3.5 43 5.5 59.5 Q13.5 57 18 46 Z"/><path class="p-wing-hi" d="M14 38.5 Q8.5 45.5 8.5 55"/>
          <path class="x v1 v4 p-wing-hex" d="M10.4 45 l2.6 -1.5 2.6 1.5 v3 l-2.6 1.5 -2.6 -1.5 Z"/>
          <path class="x v3 v4 p-pauldron" d="M18.5 32.4 Q10.4 32 6.8 38.6 Q12.4 40.2 17.4 38.4 Z"/></g>
        <path class="p-body" d="M32 6 C19.5 6 14 17.5 14.5 31 C13.8 44 15.2 57.5 20.5 64 C24.5 68.4 39.5 68.4 43.5 64 C48.8 57.5 50.2 44 49.5 31 C50 17.5 44.5 6 32 6 Z"/>
        <path class="p-sheen" d="M23 9.5 C17 14 15 22.5 15.4 32 C17.6 23 21.5 15.5 29 10.4 C27 9.6 25 9.4 23 9.5 Z"/>
        <path class="p-body-shade" d="M44.5 15.5 C49 23.5 50.4 34 49.6 44.5 C48.6 56.5 44.5 64 36.5 66.6 C43.4 60 46.2 50 46.2 38.5 C46.2 29.5 46 22 44.5 15.5 Z"/>
        <path class="p-env" d="M15.6 27 C14.9 41 15.8 54 20.4 62.5 C17.8 54 16.7 41 17.4 27 Z"/>
        <path class="p-top-hi" d="M25.5 8.4 Q32 6.7 38.5 8.6"/>
        <g class="x v1 v4 p-neural"><path d="M17.6 49 L20 44.5 L18.6 39.5 L21.6 35.5 M20 44.5 L23 46 M46.6 37.5 L44.4 41.5 L46 46.5 M44.4 41.5 L41.8 42.6"/><circle cx="20" cy="44.5" r="1"/><circle cx="21.6" cy="35.5" r="1"/><circle cx="17.6" cy="49" r=".8"/><circle cx="44.4" cy="41.5" r="1"/><circle cx="46" cy="46.5" r=".8"/></g>
        <path class="p-belly" d="M33 26 C24.2 26 20.6 39 21.6 50 C22.6 60 27.6 65.2 33 65.2 C38.4 65.2 43.4 60 44.4 50 C45.4 39 41.8 26 33 26 Z"/>
        <path class="p-belly-shade" d="M40.4 31 C43.4 38 44.4 45.5 43.8 52 C43 59 39.4 63.4 34.4 64.8 C38.8 60.4 40.8 54 41 47 C41.2 40.5 41.4 35.5 40.4 31 Z"/>
        <path class="x v1 p-plate-logic" d="M33 37 L39 40.5 V47.5 L33 51 L27 47.5 V40.5 Z"/>
        <g class="x v2 p-plate-cyber"><path d="M25.6 38.4 Q33 35.4 40.4 38.4 L39 52.4 Q33 55.2 27 52.4 Z"/><text x="33" y="52.2" class="p-code-tag">&lt;/&gt;</text></g>
        <g class="x v3 p-plate-guard"><path d="M24 36.5 Q33 33 42 36.5 L40.5 50 Q33 56.5 25.5 50 Z"/><path class="p-guard-stripe" d="M26.8 39.2 L30 41.2 M39.2 39.2 L36 41.2 M33 49.5 V53.6"/></g>
        <g class="x v4 p-plate-ult"><path d="M24.5 37 Q33 33.5 41.5 37 L39.5 50.5 L33 55 L26.5 50.5 Z"/><path class="p-ult-lines" d="M33 34.8 V39 M33 49.4 V54.4 M26 43.8 H29 M37 43.8 H40"/></g>
        <g class="p-core"><circle class="p-core-ring" cx="33" cy="44" r="3.4"/><circle class="p-core-glow" cx="33" cy="44" r="2"/><path class="x v4 p-core-dia" d="M33 40.4 L35.6 44 L33 47.6 L30.4 44 Z"/></g>
        <g class="x v2 p-hood"><path d="M13.6 31 C12 14.5 20 4 32 4 C44 4 52 14.5 50.4 31 C48.2 22.6 44.2 13.6 32 13.6 C19.8 13.6 15.8 22.6 13.6 31 Z"/><path class="p-hood-trim" d="M15.4 27.5 C17.5 19 22.5 14.6 32 14.6 C41.5 14.6 46.5 19 48.6 27.5"/><path class="p-hood-trim" d="M24 6.4 Q32 3.2 40 6.4"/></g>
        <g class="x v3 p-helm"><path d="M14.8 26 C14.6 12.5 21.5 5 32 5 C42.5 5 49.4 12.5 49.2 26 L46.4 23.6 C45.4 15.6 40.4 11.8 32 11.8 C23.6 11.8 18.6 15.6 17.6 23.6 Z"/><path class="p-crest" d="M29.4 5.6 L32 -3 L34.8 5.6 Z"/><path class="p-helm-line" d="M18.6 20 Q20.6 12.6 28 10"/><path class="p-helm-red" d="M15.4 22.4 L17.6 23.6 M48.6 22.4 L46.4 23.6"/></g>
        <g class="x v4 p-crown"><path d="M23.5 9.8 L25.8 2.6 L29 7.6 L32 -0.8 L35 7.6 L38.2 2.6 L40.5 9.8 C36.5 8.2 27.5 8.2 23.5 9.8 Z"/><circle cx="32" cy="5.6" r="1.1"/></g>
        <ellipse class="x v4 p-halo-ult" cx="32" cy="-4" rx="10.5" ry="2.4"/>
        <path class="p-visor" d="M19.4 21.3 C19.4 16.6 24 15.1 33.4 15.1 C42.8 15.1 47.4 16.6 47.4 21.3 C47.4 26.2 42.8 28.1 33.4 28.1 C24 28.1 19.4 26.2 19.4 21.3 Z"/>
        <path class="p-visor-hi" d="M21.8 18.4 Q26 16.6 32 16.6"/>
        <g class="p-eyes">
          <g class="e-open"><ellipse class="p-eye" cx="28.2" cy="21.7" rx="3.1" ry="3.7"/><ellipse class="p-eye" cx="39.4" cy="21.7" rx="3.3" ry="3.9"/>
            <ellipse class="p-eye-core" cx="28.7" cy="21.4" rx="1.4" ry="2"/><ellipse class="p-eye-core" cx="39.9" cy="21.4" rx="1.5" ry="2.1"/>
            <circle class="p-glint" cx="29.5" cy="20" r=".9"/><circle class="p-glint" cx="40.8" cy="20" r=".95"/></g>
          <g class="e-happy"><path d="M25 23.2 Q28.2 18.2 31.4 23.2 M36 23.2 Q39.4 18 42.8 23.2"/></g>
          <g class="e-x"><path d="M25.8 19.4 L30.6 24 M30.6 19.4 L25.8 24 M37 19.4 L41.8 24 M41.8 19.4 L37 24"/></g>
          <g class="e-squint"><path d="M25.4 19.6 L30.6 21.8 L25.4 24 M42.4 19.6 L37.2 21.8 L42.4 24"/></g>
        </g>
        <g class="x v2 p-mono"><circle cx="39.4" cy="21.7" r="5.4"/><path d="M44.8 21.7 H49.4 L51 19.4"/></g>
        <g class="p-brows"><path class="brow-l" d="M24.4 13.2 L31 14.4"/><path class="brow-r" d="M36.4 14.4 L43.4 13"/></g>
        <path class="p-beak-lo" d="M32.2 30.6 L38.6 30.6 L35.6 34.4 Z"/>
        <path class="p-beak" d="M30.4 28.3 Q35.4 27 40.6 28.4 L36 32.6 Q33 31 30.4 28.3 Z"/>
        <path class="p-beak-hi" d="M31.6 28.5 Q35.4 27.8 39 28.6 L35.6 29.9 Z"/>
        <g class="x v0 v1 v2 p-headset">
          <path class="x v0 v1 p-band" d="M15.2 22.5 Q15 6.2 32 5.2 Q49 6.2 48.8 22.5"/>
          <rect class="p-cup" x="10.6" y="18.4" width="7.6" height="11.6" rx="2.4"/>
          <rect class="p-led-strip" x="12.3" y="21" width="1.6" height="6.4" rx=".8"/>
          <path class="x v1 p-cup-hex" d="M14.4 20.4 l2.6 1.5 v3 l-2.6 1.5 -2.6 -1.5 v-3 Z"/>
          <path class="x v0 v2 p-mic" d="M14 29.6 Q15 37 23 36.6"/><circle class="x v0 v2 p-mic-led" cx="24" cy="36.6" r="1.6"/>
          <path class="x v0 v1 p-ant" d="M43 8 L48.4 0.8"/><circle class="x v0 p-tip" cx="49" cy="0" r="2"/>
          <path class="x v1 p-prism" d="M48.4 -3.6 L51.6 1.6 L45.2 1.6 Z"/>
        </g>
        <g class="x v2 v4 p-code"><text x="7" y="30">1</text><text x="53" y="22">0</text><text x="5" y="52">{</text><text x="57" y="62">}</text></g>
        <g class="wing-r"><path class="p-wing" d="M47.5 33.5 Q60.5 43 58.5 59.5 Q50.5 57 46 46 Z"/><path class="p-wing-hi" d="M50 38.5 Q55.5 45.5 55.5 55"/>
          <path class="x v1 v4 p-wing-hex" d="M51.4 45 l2.6 -1.5 2.6 1.5 v3 l-2.6 1.5 -2.6 -1.5 Z"/>
          <g class="x v2 p-wrist"><rect x="50.4" y="50.6" width="8.4" height="3.6" rx="1" transform="rotate(-14 54.6 52.4)"/><circle cx="55.6" cy="52.1" r=".9"/></g>
          <path class="x v3 v4 p-pauldron" d="M45.5 32.4 Q53.6 32 57.2 38.6 Q51.6 40.2 46.6 38.4 Z"/>
          <g class="x v3 p-shield"><path d="M57 41 L63.6 44.8 V52.4 L57 56.2 L50.4 52.4 V44.8 Z"/><path class="p-shield-in" d="M57 44.4 L60.6 46.5 V50.7 L57 52.8 L53.4 50.7 V46.5 Z"/></g>
        </g>
      </g>
    </svg>`;
  }

  /** PING in a given form + animation state, as a self-contained figure (menus, gallery, cinematic). */
  function pingFigure(form, state = 'idle', cls = '') {
    const f = GH.Evolution ? GH.Evolution.FORMS[form] : null;
    return `<div class="ping-fig st-${state} ${cls}" style="--fx-c:${f ? f.color : '#3ee6ff'}"><div class="sprite"><div class="flip">${penguin(form)}</div></div></div>`;
  }

  const ENEMIES = {
    // NULL — a floating shard of corrupted ice with a red sensor
    null: `<svg viewBox="0 0 44 44"><g>
        <path d="M22 2 L38 18 L30 40 L14 40 L6 18 Z" fill="#12356b" stroke="#bfefff" stroke-width="1.6"/>
        <path d="M22 2 L22 40 M6 18 L38 18" stroke="#3ee6ff" stroke-width=".8" opacity=".55"/>
        <path d="M22 2 L6 18 L14 40 Z" fill="#bfefff" opacity=".18"/>
        <circle cx="24" cy="22" r="4.4" fill="#05101f" stroke="#ff3d6e" stroke-width="1.2"/><circle cx="24" cy="22" r="2.2" fill="#ff3d6e"/><circle cx="24.8" cy="21.2" r=".8" fill="#fff"/>
        <text x="22" y="36" font-size="5" text-anchor="middle" fill="#bfefff" font-family="monospace">NULL</text></g></svg>`,
    // BUG — a frost beetle from the research station
    bug: `<svg viewBox="0 0 48 32"><g stroke="#34f5a2" stroke-width="1.8" fill="none" stroke-linecap="round">
        <path d="M14 18 l-8 -6 M14 22 l-9 2 M16 25 l-6 6 M30 18 l8 -6 M30 22 l9 2 M28 25 l6 6"/></g>
        <ellipse cx="22" cy="20" rx="13" ry="9" fill="#0b3a3a" stroke="#bfefff" stroke-width="1.6"/>
        <path d="M12 16 Q22 9 32 16" stroke="#e6fff6" stroke-width="2.4" fill="none" opacity=".85"/>
        <line x1="22" y1="12" x2="22" y2="29" stroke="#34f5a2" stroke-width="1"/>
        <circle cx="36" cy="16" r="6" fill="#10424f" stroke="#bfefff" stroke-width="1.6"/>
        <circle cx="38" cy="15" r="2.2" fill="#ff3d6e"/>
        <path d="M38 10 l4 -6 M35 10 l1 -7" stroke="#b4ff4b" stroke-width="1.4"/>
        <text x="21" y="24" font-size="6" text-anchor="middle" fill="#b4ff4b" font-family="monospace">{!}</text></svg>`,
    // VIRUS — a red frozen spore with ice spikes
    virus: `<svg viewBox="0 0 44 44"><g stroke="#ffd0dc" stroke-width="2.2" stroke-linecap="round">
        <path d="M22 2 v7 M22 35 v7 M2 22 h7 M35 22 h7 M8 8 l5 5 M31 31 l5 5 M36 8 l-5 5 M13 31 l-5 5"/></g>
        <g fill="#ff3d6e"><circle cx="22" cy="2.5" r="2"/><circle cx="22" cy="41.5" r="2"/><circle cx="2.5" cy="22" r="2"/><circle cx="41.5" cy="22" r="2"/></g>
        <circle cx="22" cy="22" r="12" fill="#3a0a1e" stroke="#ff3d6e" stroke-width="2"/>
        <path d="M14 16 Q22 10 30 16" stroke="#ffd0dc" stroke-width="1.4" fill="none" opacity=".6"/>
        <circle cx="18" cy="21" r="2.4" fill="#ffd0dc"/><circle cx="26" cy="21" r="2.4" fill="#ffd0dc"/>
        <path d="M17 28 q5 -4 10 0" stroke="#ffd0dc" stroke-width="1.6" fill="none"/></svg>`,
    // TURRET — CORE's ice-crystal sentry
    turret: `<svg viewBox="0 0 46 52">
        <path d="M4 50 L8 38 H38 L42 50 Z" fill="#e6f0ff" stroke="#b48bff" stroke-width="1.6"/>
        <path d="M10 38 L14 18 L32 18 L36 38 Z" fill="#2a1f66" stroke="#bfefff" stroke-width="1.6"/>
        <path d="M14 18 L18 38 M32 18 L28 38" stroke="#b48bff" stroke-width=".8" opacity=".7"/>
        <circle cx="23" cy="16" r="11" fill="#140d3a" stroke="#ff4fd8" stroke-width="2"/>
        <circle class="t-eye" cx="23" cy="16" r="5" fill="#ff3d6e"/><circle cx="23" cy="16" r="2" fill="#fff"/>
        <text x="23" y="47" font-size="6" text-anchor="middle" fill="#2a1f66" font-family="monospace" font-weight="bold">AI</text></svg>`,
    // DRONE — frosted surveillance drone
    drone: `<svg viewBox="0 0 46 34">
        <path d="M4 10 h14 M28 10 h14" stroke="#bfefff" stroke-width="2"/>
        <ellipse cx="11" cy="8" rx="8" ry="2" fill="#3ee6ff" opacity=".5"/><ellipse cx="35" cy="8" rx="8" ry="2" fill="#3ee6ff" opacity=".5"/>
        <rect x="12" y="12" width="22" height="16" rx="6" fill="#2a1f66" stroke="#bfefff" stroke-width="1.6"/>
        <path d="M15 14 Q23 11 31 14" stroke="#f1ecff" stroke-width="2" fill="none" opacity=".8"/>
        <circle cx="25" cy="20" r="4" fill="#ff4fd8"/><circle cx="25" cy="20" r="1.5" fill="#fff"/></svg>`,
  };

  /** A glowing digital fish: orange body, pixel scales, cyan eye light */
  const FISH = `<svg viewBox="0 0 28 18" aria-hidden="true">
    <path d="M2.5 9 Q9 1.5 17 4 L25.5 0.5 L23 9 L25.5 17.5 L17 14 Q9 16.5 2.5 9 Z" fill="#ffb347" stroke="#ffe2b0" stroke-width=".8"/>
    <path d="M5 9 Q10 12.5 17 11.5" stroke="#d9781c" stroke-width="1" fill="none" opacity=".7"/>
    <path d="M9.5 5.5 Q12.5 9 9.5 12.5" stroke="#c66a10" stroke-width="1" fill="none"/>
    <rect x="12.5" y="6.2" width="2" height="2" fill="#fff3d6"/><rect x="15.5" y="8" width="2" height="2" fill="#ffe2b0" opacity=".85"/>
    <rect x="13.4" y="10.2" width="1.6" height="1.6" fill="#fff3d6" opacity=".7"/><rect x="18.5" y="6" width="1.4" height="1.4" fill="#3ee6ff"/>
    <circle cx="6.5" cy="8" r="1.5" fill="#05101f"/><circle cx="6.9" cy="7.6" r=".55" fill="#3ee6ff"/>
  </svg>`;

  function coreEye() {
    return `<div class="core-eye" aria-hidden="true"><div class="core-ring r1"></div><div class="core-ring r2"></div><div class="core-ring r3"></div><div class="core-iris"><div class="core-pupil"></div></div></div>`;
  }

  GH.Sprites = { penguin, pingFigure, ENEMIES, FISH, coreEye };
})();
