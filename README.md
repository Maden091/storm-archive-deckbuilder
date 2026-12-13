[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Maden091/storm-archive-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Maden091/storm-archive-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# 🌩️ Storm Archive — Roguelike Deckbuilder

Entry for the make.fun bounty **Best Roguelike Deckbuilder Game**:
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

You are the **Storm Librarian**, last keeper of a library being devoured by a
living storm. Ink-spirits crawl out of the flooded, burning stacks — drive them
back with a deck of spells, draft new cards after every victory, collect
relics, and climb **3 acts × 8 floors** to face **The Storm Itself**.

## How to play

- **Map:** each act is a branching map of 8 floors. Pick a glowing reachable
  room — ⚔️ Battle, 👑 Elite (guards a relic), 🏕️ Rest (heal or upgrade a
  card), 🛒 Shop, ❓ Event, and a 💀 Boss on floor 8. Your route is your
  strategy: elites pay relics, rests keep you alive.
- **Combat:** turn-based. You draw **5 cards** per turn and spend **⚡ Energy**
  (3/turn) to play them. Click a card to play it; attacks with a choice of
  target then ask you to click an enemy. **End Turn** hands over to the enemy.
- **Intents:** every enemy telegraphs exactly what it will do next — attack
  damage (×hits), Block, buffs, or debuffs — with numbers already adjusted for
  Strength/Weak/Vulnerable. Block, Weak and Vulnerable are how you survive.
- **Statuses:** 💪 Strength (+damage), 🫠 Weak (−25% damage dealt),
  🎯 Vulnerable (+50% damage taken), 🔥 Burn (damage at turn start, then −1).
  Draw / discard / exhaust piles are always counted on screen.
- **Drafting:** after every win, draft **1 of 3 cards** (or skip for gold).
  Elites and bosses also drop a **relic**. Rests upgrade a card to its `+`
  form; shops sell cards/relics, heal, or remove a card to thin your deck.
- **Keyboard:** `1–5` play cards (then `1–3` pick a target), `E` / `Space`
  ends the turn, `Esc` cancels targeting. Runs are seeded — type any seed on
  the title screen to replay the same run.

## Features

- **30 unique cards** — attacks, skills and powers across common / uncommon /
  rare, costs 0–3, every card upgradeable (`+`), AoE, multi-hit, exhaust,
  draw/energy engines and turn-start powers (block, burn, heal, draw).
- **13 enemies** — 8 ink-spirits, 2 elites, and 3 act bosses with multi-move
  intent patterns (including telegraphed "big" turns like FLOOD / INFERNO /
  CATACLYSM), scaling HP/damage per act.
- **12 passive relics** with real hooks: starting Block/Strength, turn-1
  energy/draw, thorns, +Burn on attacks, shop discount, a one-time revive, …
- **Branching run map** (3 acts × 8 floors), gold economy, shop, rest sites,
  4 choice-driven events, seeded runs, run score, victory/defeat screens.
- **All visuals code-drawn** — DOM/CSS cards with rarity frames, hand-built SVG
  creatures (no plain boxes), animated canvas rain/moon/lightning background,
  floating damage numbers, shake/flash hit feedback, hover-lift cards.
- **Procedural WebAudio sound** (card plays, hits, thunder, win/lose stingers)
  with a mute toggle. **Zero external assets, fonts or network requests** —
  the game runs fully offline from `game/index.html`.

## Project structure

```
main.ts            make.fun entry point (copies game/ + screenshots/, writes dossier.json)
serve.ts           tiny local static server for development
vendor/            vendored make.fun dossier library (unchanged from the kit)
game/index.html    page shell + all CSS
game/src/main.js   run flow, combat engine, screens, input, background canvas
game/src/cards.js  30-card pool, starter deck, upgrade resolution
game/src/enemies.js 13-enemy roster with intent move patterns
game/src/relics.js 12 passive relics
game/src/run-map.js branching act-map generation (boss always reachable)
game/src/combat.js seeded RNG + pure damage/block math (Node-testable)
game/src/render.js card/status/intent HTML + SVG creature art
game/src/audio.js  procedural WebAudio bleeps
game/src/shots.js  deterministic ?shot=title|combat|map|reward presets
screenshots/       4 screenshots (1-combat.jpg is the cover)
shots.json         screenshot recipe matching the files above
```

## Run it

```bash
node serve.ts            # then open http://localhost:8080
# or build the make.fun dossier:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Requires Node 22+ for `main.ts`/`serve.ts`; the game itself is plain static
HTML/JS for any modern desktop browser.

## License

MIT — see `LICENSE`.
