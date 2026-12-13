// Deterministic screenshot presets: ?shot=title|combat|map|reward&seed=1
// main.js reads these definitions and builds the exact mid-run state, so the
// screenshots in screenshots/ always match what shots.json describes.
export const SHOT_PRESETS = {
  title: { screen: 'title' },
  combat: {
    screen: 'combat', act: 2, floor: 5, gold: 147, score: 640,
    playerHp: 54, playerMaxHp: 72, playerBlock: 8,
    playerStatus: { strength: 2, weak: 0, vulnerable: 0, burn: 0 },
    relics: ['lantern', 'quill', 'emberheart'],
    hand: [{ id: 'lightning' }, { id: 'ember', up: true }, { id: 'cloak' }, { id: 'twin' }, { id: 'muscle' }],
    drawCount: 7, discardCount: 4, exhaustCount: 1, energy: 2, maxEnergy: 3, turn: 3,
    enemies: [
      { id: 'knight', hp: 38, block: 0, status: { burn: 4, vulnerable: 2 }, intent: { kind: 'attack', dmg: 12, label: 'Ink Blade' } },
      { id: 'wraith', hp: 29, block: 6, status: { weak: 1 }, intent: { kind: 'attack', dmg: 7, hits: 3, label: 'Triple Cite' } },
    ],
    log: 'Chain Lightning crackles across the stacks — choose a card, or End Turn.',
  },
  map: { screen: 'map', act: 1, gold: 86, score: 310, playerHp: 63, playerMaxHp: 72, relics: ['teacup', 'coinpurse'], visitedFloors: 3 },
  reward: {
    screen: 'reward', act: 1, floor: 4, gold: 172, score: 520, playerHp: 58, playerMaxHp: 72,
    relics: ['lantern'], rewardGold: 38, rewardRelic: 'emberheart',
    draft: [{ id: 'tempest' }, { id: 'pyre' }, { id: 'aegis' }],
    log: 'Elite defeated!',
  },
};
export function parseShotQuery(search) {
  const q = new URLSearchParams(search);
  const shot = q.get('shot');
  return { shot: SHOT_PRESETS[shot] ? shot : null, seed: q.get('seed') || '1' };
}
