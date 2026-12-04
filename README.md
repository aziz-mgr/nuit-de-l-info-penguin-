# GLITCH: THE HUMAN.exe

A browser game where **the website is the level**. An AI called CORE built a perfect site; it collapses,
and PING the penguin climbs through its real HTML — `<div>` platforms, `<button>` switches,
`<ul>` ladders, `<p>` walls you smash, `<a>` portals, `<form>` terminals — to prove that humans can still think.

## Run it

No build and no dependencies. Either:

- open `index.html` directly in a recent Chrome, Edge or Firefox, or
- run `npm run dev` (Node only, nothing to install), then open http://localhost:5173.
  To use another port in PowerShell: `$env:PORT=8080; npm run dev`.

- `index.html` — the full experience: the "perfect" CORE//OS site, then the collapse cinematic.
- `index.html?play` — skip straight to the game menu.

Progress is saved in `localStorage` (key `glitch-human-exe:v1`). **Settings → Reset progress** wipes it.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | A / D or ← / → | ◀ ▶ |
| Jump / double jump | Space (hold for higher) | ⤒ |
| Climb `<ul>` ladders | W / S or ↑ / ↓ | ▲ ▼ |
| Interact (terminals, portals, switches) | W / ↑ or Enter | ▲ |
| HTML SMASH | J | J |
| DOM SHIFT (move a highlighted element) | E | E |
| TIME FREEZE | Q | Q |
| GLITCH DASH (passes firewalls) | Shift | ⇧ |
| Show / hide LIVE WEB REPAIR | R | tap its title bar |
| Pause | Esc / P | ‖ in the HUD |

## Structure

| Level | Theme | World | Skill |
|---|---|---|---|
| 1 · LOGIC CITY | logic gates, deduction, sequences | electric blue / cyan: a giant digital brain, neural links, math symbols | Logic |
| 2 · BUG LAB | read code, fix bugs, a `<input type=range>` elevator | neon green: code rain, debugging monitors, broken components | Programming |
| 3 · CYBER WAR | phishing portals, passwords, firewalls | red / dark blue / cyan: a firewall dome, towers, encrypted links, viruses | Cybersecurity |
| 4 · AI CONTROL | CORE gives advice; sometimes it is wrong | purple / violet: a neural network, holographic AI panels, the CORE eye | AI independence |
| FINAL · HUMAN INTELLIGENCE ANALYSIS | reads your real answers, attempts, clues, response times and decisions | | all five |

## Web restoration and WEB INTEGRITY

Every world starts corrupted. A broken web page floats in each sector next to its terminal.
Its layout is scattered, its text scrambled, a section is missing and its button is dead. The
platforms around it are desaturated and the set piece in the sky is broken.

Solving a terminal correctly sets off a restoration event. A shockwave spreads from the terminal,
the page rebuilds and its button starts working, nearby platforms heal and texts are repaired.
The set piece reconnects and the HUD shows "+10% WEB INTEGRITY".

| Per sector | Integrity |
|---|---|
| 1st terminal solved | +10% |
| 2nd terminal solved | +10% |
| sector completed | +5% |

Four sectors × 25% = 100%, with one exception: the AI sector's last 5% (the CORE system) is
restored only by the final assessment (see below), so gameplay alone reaches at most 95%.
A revealed (failed) answer restores nothing. Replaying a solved terminal never rewards twice.
The meter is computed from the set of restored nodes in the save and is never stored as a
number, so the meter, the world and the save always agree. Old saves are migrated from their
recorded answers.

### The final assessment decides the website

The final score acts on the original website, the one in the LIVE WEB REPAIR panel. That same
panel moves to the centre of the screen for the ending; no separate website is ever shown.

- **Score strictly above 50/100**: the complete restoration ending. Every remaining node is
  restored, one by one, on the live page (HTML, CSS, JavaScript, network and content errors),
  while the backdrop shows each world healing. WEB INTEGRITY reaches 100%, and the page then
  demonstrates that it works through its own scripts (join, navigation, likes, live feed).
  The screen shows "WEB INTEGRITY: 100%" and "HUMAN INTELLIGENCE RESTORED — THE WEB IS BACK.".
  Esc, Enter or Space skips the animation.
- **Score of 50 or less**: "HUMAN INTELLIGENCE IS NOT READY YET.". Nothing is restored: the
  website keeps its errors, corrupted sections and broken interactions, and WEB INTEGRITY stays
  exactly as earned. The screen lists the weakest skills with their score and a tip, each with a
  training exercise: a button that replays the sector training that skill, with fresh questions.
  New answers replace the old ones in the analysis, so the player can train and retake the final
  assessment from this screen, the main menu or Level Select. A later score above 50 unlocks the
  complete restoration ending.

Every attempt is saved (attempts, last and best score, short history) together with the ending.
Once restored, the web stays restored, even if a later attempt scores lower. The scoring system
itself is unchanged. Old saves are migrated from the score they already recorded.

### LIVE WEB REPAIR

A small floating browser on the right of the game screen shows **OpenMind**, a fictional
community website. It is a real page made of HTML, CSS and JavaScript: header and navigation,
logo, hero, images, project cards, buttons, a search filter, a live feed and a footer. It starts
badly broken:

- the document is out of order and raw tags leak into the page;
- the stylesheet is missing, so the page shows browser defaults with blocks drifting out of place;
- images are broken, buttons read `undefined`, links lead nowhere and a section is missing;
- a fake CORE advert makes false claims;
- the console shows errors and a glitch overlay covers the page.

Each WEB INTEGRITY node makes one concrete repair to the live page:

| Node | Repair | System |
|---|---|---|
| Logic T1 | HTML structure rebuilt (document order, unclosed tags) | HTML |
| Logic T2 | navigation reconnected | HTML |
| Logic sector | missing sections (`<section id="community">`, footer links) rebuilt | HTML |
| Bug Lab T1 | layout stylesheet reloaded (flex, grid, alignment, typography) | CSS |
| Bug Lab T2 | `render()` fixed: images and cards drawn | JavaScript |
| Bug Lab sector | colours and contrast restored | CSS |
| Cyber T1 | HTTPS, secure padlock, mixed content blocked | Network |
| Cyber T2 | network reconnected: the live feed comes online | Network |
| Cyber sector | scripts pass their integrity check: buttons, likes and search work | JavaScript |
| AI T1 | misleading banner and false claims removed | Content |
| AI T2 | statistics corrected, sources cited | Content |
| Final assessment above 50 | final verification: every system green | Content |

So at 25% the HTML structure is back, at 50% the layout, images and components work, at 75%
JavaScript and the network are online, and at 100% (after a passing final assessment) the site
is complete and fully usable.
When a repair happens, a scan sweeps the page, the changed elements glitch into their clean
version, the console error disappears and the monitor updates. The monitor shows repair progress,
HTML / CSS / JavaScript / network / content status, the latest repair and WEB INTEGRITY.

The page has no saved state of its own: it is rebuilt from the integrity nodes in the save.
That means it always matches the meter, a node repairs only once, and a failed challenge repairs
nothing. It lives in a Shadow DOM, so game styles and selectors can't touch it and its styles
can't leak out. Every string it shows is defined in `js/ui/webrepair.js` and inserted as text,
so nothing from a challenge can run inside it.

Press **R** (or click its title bar) to collapse or expand the panel; the choice is saved. On
small or touch screens it starts collapsed. While collapsed it opens briefly whenever a repair
happens, then folds back. It fades out while PING is behind it.

After the four sectors, the final stage analyses everything you did and scores five skills,
20 points each (Logical Thinking, Programming, Cybersecurity, Problem Solving, AI Independence),
then assigns a classification and one of three endings:

- **Human Intelligence**: 80+ points and at least 70% AI Independence
- **Balanced Future**: 50+ points
- **Lost Humanity**: below 50

The results dashboard shows the score, a radar chart, session statistics, your learning progress
per sector, strengths, areas to improve, personalised recommendations, achievements and the
scoring formula. Results are saved and can be re-analysed from Level Select. It is an educational
reflection on how you think, **not an IQ test**.

## Code layout

```
index.html            the CORE//OS site, cinematic layers, HUD, modal and screen hosts
css/site.css          the "perfect" website and its reversible glitch classes
css/game.css          world elements, PING, enemies, level themes (CYBER-ICE)
css/ui.css            HUD, challenges, dialogue, menus, dashboard, touch controls
css/worlds.css        the four visual worlds, corruption/restoration states, integrity meter, final assessment endings
css/webrepair.css     LIVE WEB REPAIR panel and mini website (loaded inside its Shadow DOM)
js/core/              namespace + event bus, save, Web Audio synth, input, canvas particles
js/core/integrity.js  WEB INTEGRITY: restored nodes, weights, award (no duplicates)
js/art/sprites.js     inline SVG for PING, enemies, collectibles
js/world/world.js     turns a level definition into real DOM elements + collision bodies
js/world/scenery.js   per-world parallax set pieces (SVG + DOM) with corrupted/restored states
js/world/restoration.js  broken web pages, restoration events, the two final assessment endings
js/ui/webrepair.js    LIVE WEB REPAIR: the mini website (Shadow DOM), its repairs, scripts and monitor
js/player/player.js   fixed-step physics and abilities
js/enemies/           enemies
js/challenges/        question bank and the terminal (form) challenge runner
js/levels/levels.js   the four levels
js/assessment/        transparent scoring: skills, statistics, progress, recommendations, ending
js/ui/                intro cinematic, dialogue, HUD, menus + final analysis, results dashboard
js/game.js            game loop, state machine, level flow
```

Plain `<script>` tags under one global (`window.GH`), so it also runs from `file://`.
Geometry is measured once and moved with CSS transforms. The canvas only draws particles.
The page respects `prefers-reduced-motion`, and you can also switch motion off in Settings.
