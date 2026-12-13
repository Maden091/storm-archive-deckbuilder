# Build log — Storm Archive (roguelike deckbuilder entry)

Built by the Mission Control builder agent for Bang, 13 Dec 2026, for the
make.fun bounty `best-roguelike-deckbuilder-game-20261212-1600` (free entry).
Started from the official kit starter (hash-verified 24/24 by parent):
`main.ts`, `serve.ts`, `LICENSE` and `vendor/makefun-game.ts` kept from the
starter (vendor library unchanged); the game itself is original.

## What was built

- Theme: "Storm Archive" — a storm librarian defending the last library from
  ink-spirits. Palette: ink purple / teal / gold, code-drawn everything.
- `game/src/cards.js` — 30 cards (attack/skill/power, common/uncommon/rare,
  cost 0–3, all upgradeable), 10-card starter deck.
- `game/src/enemies.js` — 13 enemies (8 regular, 2 elites, 3 act bosses) with
  multi-move intent patterns (attack/defend/buff/debuff/mixed).
- `game/src/relics.js` — 12 passive relics with gameplay hooks.
- `game/src/run-map.js` — branching map, 3 acts × 8 floors
  (battle/elite/rest/shop/event/boss), boss reachability guaranteed.
- `game/src/combat.js` — seeded RNG + pure damage/block/status math.
- `game/src/render.js` — rarity-framed card HTML, intent bubbles with exact
  adjusted numbers, status chips, hand-built SVG creatures + player.
- `game/src/audio.js` — procedural WebAudio bleeps + mute.
- `game/src/shots.js` — deterministic `?shot=title|combat|map|reward&seed=1`
  presets (mid-fight combat with hand/energy/intents/statuses, branching map
  with position, elite reward draft + relic, title).
- `game/src/main.js` — run flow (title → map → combat/shop/rest/event →
  reward draft → next act → victory/defeat), targeting, keyboard (1–5, E/Space),
  floating damage numbers, shake/flash, animated rain/moon/lightning canvas.
- `game/index.html` — shell + all CSS. No external assets/fonts/network.

## Verification performed

- `node --check` on every `game/src/*.js` — all pass.
- Node logic test importing the pure modules: 30 cards / 13 enemies / 12
  relics; 90 generated act maps (3 acts × 30 seeds) all have 8 floors, boss
  last, and every floor-0 node can reach the boss; damage math
  (6 +2 Strength, Weak, Vulnerable → 9) and block absorption verified.
- Headless-Chrome screenshots at 1280×800 for all 4 shots, visually inspected
  and iterated (log line moved off enemy status chips, card fan rotation
  reduced so card bottoms/keys are not clipped). Final JPEGs ≤ 256 KiB each,
  combat is the cover (`1-combat.jpg`).
- CDP-driven gameplay smoke test in headless Chrome (seed 42): title → Start →
  map (3 reachable rooms) → combat (5-card hand, intents, 3/3 energy) → played
  a card → End Turn (enemy acted, turn 2, fresh hand) → played cards until the
  victory reward/draft screen. Zero JS errors.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` dossier build and kit `check` run —
  results recorded in the builder's report to the parent agent.

Note: ES modules cannot load over `file://` (CORS), so screenshots were taken
through the bundled `serve.ts` on localhost — the same way the grader serves
`game/`. The game itself makes no network requests.
