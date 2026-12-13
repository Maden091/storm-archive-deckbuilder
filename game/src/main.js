// Storm Archive — a roguelike deckbuilder. You are the Storm Librarian: climb
// 3 acts of a flooded, burning archive, draft cards, collect relics, and face
// The Storm Itself. All visuals are code-drawn (DOM/CSS/SVG/canvas), no assets.
import { CARDS, CARD_BY_ID, STARTER_DECK, cardData, needsTarget } from './cards.js';
import { ENEMY_BY_ID, poolFor } from './enemies.js';
import { RELICS, RELIC_BY_ID } from './relics.js';
import { generateActMap, nodeById, NODE_META } from './run-map.js';
import { makeRng, shuffle, pick, modifiedDamage, applyDamage, decayStatuses } from './combat.js';
import { cardHTML, statusChips, hpBar, intentHTML, relicTray, enemySVG, playerSVG, esc } from './render.js';
import { sfx, toggleMute, muted } from './audio.js';
import { SHOT_PRESETS, parseShotQuery } from './shots.js';

const $screen = document.getElementById('screen');
const $hud = document.getElementById('hud');
const $status = document.getElementById('status');
const ACT_NAMES = ['The Flooded Stacks', 'The Burning Index', 'The Eye of the Storm'];
const wait = ms => new Promise(r => setTimeout(r, S.shotMode ? 0 : ms));

let S = null;
function freshState(seed) {
  return {
    screen: 'title', seed: String(seed), rng: makeRng('storm-archive-' + seed),
    act: 1, map: null, currentId: null, visited: new Set(), reachable: [],
    player: { hp: 72, maxHp: 72, gold: 60, deck: STARTER_DECK.map(id => ({ id })), relics: [] },
    score: 0, kills: 0, floorsCleared: 0, phoenixUsed: false,
    combat: null, reward: null, shop: null, event: null, restMode: null, shopMode: null,
    log: '', floaters: [], selected: -1, busy: false, showDeck: false, shotMode: false, endKind: null,
  };
}
const hasRelic = id => S.player.relics.includes(id);
const aliveEnemies = () => S.combat.enemies.filter(e => e.hp > 0);

// ---------------- Run flow ----------------
function newRun(seed) {
  const shot = S?.shotMode;
  S = freshState(seed); S.shotMode = !!shot;
  S.map = generateActMap(S.rng, 1);
  S.reachable = S.map[0].map(n => n.id);
  S.screen = 'map';
  S.log = 'Choose your first room.';
  render();
}
function enterNode(node) {
  S.visited.add(node.id); S.currentId = node.id; S.reachable = [];
  sfx.select();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') { genShop(); S.screen = 'shop'; render(); }
  else if (node.type === 'rest') { S.restMode = null; S.screen = 'rest'; render(); }
  else if (node.type === 'event') { genEvent(); S.screen = 'event'; render(); }
}
function advanceFromNode() {
  const node = nodeById(S.map, S.currentId);
  S.floorsCleared++;
  if (node.type === 'boss') {
    if (S.act >= 3) { S.screen = 'victory'; S.score += 1000 + S.player.hp * 10; sfx.win(); render(); return; }
    S.act++;
    S.player.hp = Math.min(S.player.maxHp, S.player.hp + Math.round(S.player.maxHp * 0.3));
    S.map = generateActMap(S.rng, S.act);
    S.currentId = null; S.visited = new Set();
    S.reachable = S.map[0].map(n => n.id);
    S.log = `Act ${S.act}: ${ACT_NAMES[S.act - 1]}. You recover 30% HP.`;
  } else {
    S.reachable = [...node.next];
    S.log = 'Choose the next room.';
  }
  S.screen = 'map'; render();
}

// ---------------- Combat ----------------
function spawnEnemy(defId, kind) {
  const def = ENEMY_BY_ID[defId];
  const hpScale = 1 + (S.act - 1) * 0.16 + (kind === 'battle' ? S.floorsCleared * 0.012 : 0);
  const maxHp = Math.round((def.hp[0] + S.rng() * (def.hp[1] - def.hp[0])) * hpScale);
  const e = { uid: Math.random().toString(36).slice(2), defId, name: def.name, art: def.art,
    hp: maxHp, maxHp, block: 0, status: { strength: 0, weak: 0, vulnerable: 0, burn: 0 },
    moves: def.moves, moveIdx: Math.floor(S.rng() * def.moves.length), lastKinds: [], intent: null, boss: !!def.boss, elite: !!def.elite };
  chooseIntent(e);
  return e;
}
function chooseIntent(e) {
  let move;
  if (e.boss || e.elite) { move = e.moves[e.moveIdx % e.moves.length]; e.moveIdx++; }
  else {
    const options = e.moves.filter(m => !(e.lastKinds.length >= 2 && e.lastKinds.every(k => k === m.kind)));
    move = pick(S.rng, options.length ? options : e.moves);
  }
  e.lastKinds = [...e.lastKinds.slice(-1), move.kind];
  e.intent = { ...move };
  if (e.intent.dmg) e.intent.dmg += (S.act - 1) * 2;
}
function startCombat(kind) {
  const floor = nodeById(S.map, S.currentId)?.floor ?? 0;
  let ids = [];
  if (kind === 'boss') ids = [poolFor(S.act, 'boss')[0].id];
  else if (kind === 'elite') {
    ids = [pick(S.rng, poolFor(S.act, 'elite')).id];
    if (S.act >= 2 && S.rng() < 0.45) ids.push(pick(S.rng, poolFor(S.act, 'battle')).id);
  } else {
    const n = floor === 0 ? 1 : (S.rng() < 0.3 ? 1 : S.rng() < 0.72 ? 2 : 3);
    for (let i = 0; i < n; i++) ids.push(pick(S.rng, poolFor(S.act, 'battle')).id);
  }
  const C = {
    kind, turn: 0, energy: 3, maxEnergy: 3, selected: -1, playedThisTurn: 0,
    me: { hp: S.player.hp, maxHp: S.player.maxHp, block: 0, status: { strength: 0, weak: 0, vulnerable: 0, burn: 0 } },
    enemies: ids.map(id => spawnEnemy(id, kind)),
    drawPile: shuffle(S.player.deck.map(c => ({ ...c })), S.rng),
    hand: [], discard: [], exhaust: [],
    powers: { blockPerTurn: 0, burnPerTurn: 0, healPerTurn: 0, drawPerTurn: 0 },
  };
  S.combat = C; S.screen = 'combat'; S.selected = -1;
  if (hasRelic('lantern')) C.me.block += 8;
  if (hasRelic('quill')) C.me.status.strength += 1;
  S.log = kind === 'boss' ? `${C.enemies[0].name} blocks the way!` : kind === 'elite' ? 'An elite ink-spirit guards a relic!' : 'Ink-spirits stir between the shelves…';
  if (kind === 'boss') sfx.thunder();
  beginPlayerTurn(true);
}
function drawCards(n) {
  const C = S.combat;
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) {
      if (!C.discard.length) break;
      C.drawPile = shuffle(C.discard, S.rng); C.discard = [];
      S.log = 'Discard pile shuffled back into your deck.';
    }
    if (C.hand.length < 10) C.hand.push(C.drawPile.pop()); else C.discard.push(C.drawPile.pop());
  }
}
function beginPlayerTurn(first = false) {
  const C = S.combat;
  C.turn++; C.playedThisTurn = 0; S.selected = -1;
  if (!first) {
    C.me.block = hasRelic('anchor') ? Math.min(30, C.me.block) : 0;
    decayStatuses(C.me);
    if (C.me.status.burn > 0) { hurtPlayer(C.me.status.burn, '🔥 Burn'); C.me.status.burn = Math.max(0, C.me.status.burn - 1); if (checkPlayerDeath()) return; }
  }
  C.energy = C.maxEnergy + (first && hasRelic('battery') ? 1 : 0);
  if (C.powers.blockPerTurn) C.me.block += C.powers.blockPerTurn;
  if (C.powers.healPerTurn) C.me.hp = Math.min(C.me.maxHp, C.me.hp + C.powers.healPerTurn);
  if (C.powers.burnPerTurn) aliveEnemies().forEach(e => { e.status.burn += C.powers.burnPerTurn; });
  drawCards(5 + C.powers.drawPerTurn + (first && hasRelic('hourglass') ? 1 : 0));
  sfx.draw();
  render();
}
function addFloater(text, color, xPct, yPct, delay = 0) {
  const id = Math.random().toString(36).slice(2);
  S.floaters.push({ id, text, color, xPct, yPct, delay });
  setTimeout(() => { S.floaters = S.floaters.filter(f => f.id !== id); const el = document.getElementById('fl-' + id); el?.remove(); }, 1300 + delay * 1000);
}
function enemyXPct(e) {
  const list = S.combat.enemies; const i = list.indexOf(e);
  return 62 + (i - (list.length - 1) / 2) * 24;
}
function damageEnemy(e, base, sourceLabel = '') {
  const C = S.combat;
  const amount = modifiedDamage(base, C.me, e);
  const { dealt, blocked } = applyDamage(e, amount);
  addFloater(dealt > 0 ? `-${dealt}` : '🛡️ blocked', dealt > 0 ? '#ffd166' : '#bfe0ff', enemyXPct(e), 26);
  if (blocked && dealt) addFloater(`🛡️${blocked}`, '#bfe0ff', enemyXPct(e) + 4, 33);
  e.flash = true; setTimeout(() => { e.flash = false; }, 220);
  sfx.hit();
  if (e.hp <= 0 && !e.counted) { e.counted = true; S.kills++; S.score += e.boss ? 500 : e.elite ? 200 : 60; S.log = `${e.name} dissolves into harmless ink!`; }
  return dealt;
}
function hurtPlayer(amount, label = '') {
  const C = S.combat;
  const { dealt, blocked } = applyDamage(C.me, amount);
  addFloater(dealt > 0 ? `-${dealt}` : '🛡️ blocked', dealt > 0 ? '#ff7a93' : '#bfe0ff', 15, 26);
  if (blocked && dealt) addFloater(`🛡️${blocked}`, '#bfe0ff', 19, 33);
  C.me.flash = true; setTimeout(() => { C.me.flash = false; }, 220);
  if (dealt > 0) sfx.hurt(); else sfx.block();
  if (label) S.log = `${label} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`;
  return dealt;
}
function checkPlayerDeath() {
  const C = S.combat;
  if (C.me.hp > 0) return false;
  if (hasRelic('phoenixfeather') && !S.phoenixUsed) {
    S.phoenixUsed = true; C.me.hp = Math.round(C.me.maxHp / 2);
    S.log = '🪺 The Phoenix Feather burns — you rise at half HP!';
    addFloater('REVIVED!', '#ffe14d', 15, 20); sfx.win(); render();
    return false;
  }
  S.player.hp = 0; S.screen = 'defeat'; sfx.lose(); render();
  return true;
}
function applyStatus(target, apply) {
  if (!apply) return;
  for (const [k, v] of Object.entries(apply)) target.status[k] = (target.status[k] || 0) + v;
}
async function playCard(handIdx, targetUid = null) {
  const C = S.combat;
  if (!C || S.busy || S.screen !== 'combat') return;
  const inst = C.hand[handIdx]; if (!inst) return;
  const d = cardData(inst);
  if (d.cost > C.energy) { S.log = `Not enough Energy for ${d.name} (costs ${d.cost}).`; render(); return; }
  const targets = aliveEnemies();
  if (needsTarget(d) && targets.length > 1 && !targetUid) {
    S.selected = S.selected === handIdx ? -1 : handIdx;
    S.log = S.selected >= 0 ? `Choose a target for ${d.name} (click an enemy).` : 'Card deselected.';
    sfx.select(); render(); return;
  }
  S.busy = true; S.selected = -1;
  C.energy -= d.cost;
  C.hand.splice(handIdx, 1);
  C.playedThisTurn++;
  sfx.playCard();
  const target = targets.find(e => e.uid === targetUid) || targets[0];
  const hitList = d.aoe ? [...targets] : (needsTarget(d) || d.apply ? [target] : []);
  if (d.dmg) {
    const hits = d.hits || 1;
    for (let h = 0; h < hits; h++) {
      for (const e of hitList) {
        if (e.hp <= 0) continue;
        let base = d.dmg;
        if (d.id === 'execution' && e.status.burn > 0) base *= 2;
        damageEnemy(e, base);
        if (hasRelic('emberheart')) e.status.burn += 1;
      }
      render(); await wait(190);
    }
  }
  for (const e of hitList) if (e.hp > 0) applyStatus(e, d.apply);
  if (d.applyAll) aliveEnemies().forEach(e => applyStatus(e, d.applyAll));
  if (d.block) { C.me.block += d.block; addFloater(`🛡️ +${d.block}`, '#bfe0ff', 15, 30); sfx.block(); }
  if (d.strength) { C.me.status.strength += d.strength; addFloater(`💪 +${d.strength}`, '#ffe1a0', 15, 24); }
  if (d.heal) { C.me.hp = Math.min(C.me.maxHp, C.me.hp + d.heal); addFloater(`💚 +${d.heal}`, '#8ef0b3', 15, 24); }
  if (d.energy) { C.energy += d.energy; addFloater(`⚡ +${d.energy}`, '#ffe14d', 15, 38); }
  if (d.blockPerTurn) C.powers.blockPerTurn += d.blockPerTurn;
  if (d.burnPerTurn) C.powers.burnPerTurn += d.burnPerTurn;
  if (d.healPerTurn) C.powers.healPerTurn += d.healPerTurn;
  if (d.drawPerTurn) C.powers.drawPerTurn += d.drawPerTurn;
  if (d.draw) drawCards(d.draw);
  if (d.discardRandom && C.hand.length) {
    const i = Math.floor(S.rng() * C.hand.length);
    S.log = `${d.name}: discarded ${cardData(C.hand[i]).name}.`;
    C.discard.push(C.hand.splice(i, 1)[0]);
  } else S.log = `You play ${d.name}.`;
  if (hasRelic('inkwell') && C.playedThisTurn % 3 === 0) { drawCards(1); S.log += ' 🫙 Inkwell draws a card.'; }
  if (d.type === 'power' || d.exhaust) C.exhaust.push(inst); else C.discard.push(inst);
  S.busy = false;
  if (!checkCombatWin()) render();
}
function checkCombatWin() {
  const C = S.combat;
  if (aliveEnemies().length > 0) return false;
  S.player.hp = C.me.hp;
  if (hasRelic('teacup')) S.player.hp = Math.min(S.player.maxHp, S.player.hp + 6);
  const baseGold = C.kind === 'boss' ? 90 : C.kind === 'elite' ? 55 : 18 + Math.floor(S.rng() * 16);
  const gold = Math.round(baseGold * (hasRelic('coinpurse') ? 1.25 : 1));
  S.player.gold += gold;
  const draft = draftChoices();
  let relic = null;
  if (C.kind !== 'battle') {
    const unowned = RELICS.filter(r => !hasRelic(r.id));
    if (unowned.length) relic = pick(S.rng, unowned).id;
  }
  S.reward = { gold, draft, relic, kind: C.kind, picked: false, relicTaken: false };
  S.combat = null; S.screen = 'reward';
  S.log = C.kind === 'boss' ? 'The act boss falls!' : 'Victory!';
  sfx.win(); sfx.gold();
  render();
  return true;
}
function draftChoices() {
  const pool = CARDS.filter(c => !STARTER_DECK.includes(c.id) || c.id === 'ember');
  const chosen = [];
  while (chosen.length < 3) {
    const roll = S.rng();
    const rarity = roll < 0.55 ? 'common' : roll < 0.87 ? 'uncommon' : 'rare';
    const options = pool.filter(c => c.rarity === rarity && !chosen.includes(c.id));
    if (options.length) chosen.push(pick(S.rng, options).id);
  }
  return chosen.map(id => ({ id }));
}
async function endTurn() {
  const C = S.combat;
  if (!C || S.busy || S.screen !== 'combat') return;
  S.busy = true; S.selected = -1;
  C.discard.push(...C.hand); C.hand = [];
  render(); await wait(320);
  for (const e of aliveEnemies()) {
    if (e.status.burn > 0) {
      const burnDmg = e.status.burn;
      e.hp = Math.max(0, e.hp - burnDmg);
      addFloater(`🔥 -${burnDmg}`, '#ff9f43', enemyXPct(e), 24);
      e.status.burn = Math.max(0, e.status.burn - 1);
      if (e.hp <= 0 && !e.counted) { e.counted = true; S.kills++; S.score += 60; S.log = `${e.name} burns away!`; }
      render(); await wait(420);
      if (!aliveEnemies().length) { S.busy = false; checkCombatWin(); return; }
      if (e.hp <= 0) continue;
    }
    e.block = 0;
    const m = e.intent;
    e.lunge = true; render(); await wait(240); e.lunge = false;
    if (m.kind === 'attack' || m.kind === 'mixed') {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        const per = modifiedDamage(m.dmg, e, C.me);
        const dealt = hurtPlayer(per);
        if (dealt > 0 && hasRelic('thorncloak')) { e.hp = Math.max(0, e.hp - 3); addFloater('🌵 -3', '#8ef0b3', enemyXPct(e), 30); }
        render(); await wait(330);
        if (checkPlayerDeath()) { S.busy = false; return; }
      }
      if (m.apply) { applyStatus(C.me, m.apply); S.log = `${e.name} uses ${m.label}!`; }
      else S.log = `${e.name} uses ${m.label}.`;
    } else if (m.kind === 'defend') { e.block += m.block; S.log = `${e.name} gains ${m.block} Block (${m.label}).`; sfx.block(); }
    else if (m.kind === 'buff') { e.status.strength += m.strength; S.log = `${e.name} gains ${m.strength} Strength (${m.label})!`; }
    else if (m.kind === 'debuff') { applyStatus(C.me, m.apply); S.log = `${e.name} uses ${m.label} on you!`; }
    decayStatuses(e);
    chooseIntent(e);
    render(); await wait(430);
    if (!aliveEnemies().length) { S.busy = false; checkCombatWin(); return; }
  }
  S.busy = false;
  S.log = `Turn ${C.turn + 1} — your move, Librarian.`;
  beginPlayerTurn();
}

// ---------------- Shop / rest / events ----------------
const priceOf = (base) => Math.round(base * (hasRelic('discount') ? 0.75 : 1));
function genShop() {
  const cards = draftChoices().map(inst => ({ inst, price: priceOf({ common: 45, uncommon: 75, rare: 130 }[cardData(inst).rarity]), sold: false }));
  const unowned = shuffle(RELICS.filter(r => !hasRelic(r.id)), S.rng).slice(0, 2)
    .map(r => ({ id: r.id, price: priceOf(150), sold: false }));
  S.shop = { cards, relics: unowned, healPrice: priceOf(40), removePrice: priceOf(60), healed: false };
  S.shopMode = null;
}
const EVENTS = [
  { icon: '🌊', title: 'A Flooded Reading Room', text: 'Water laps at the shelves. A glowing manuscript floats just out of reach, guarded by something with too many eyes.',
    choices: [
      { label: '🤿 Dive for it', text: 'Lose 8 HP. Gain a random rare card.', run() { S.player.hp = Math.max(1, S.player.hp - 8); const rares = CARDS.filter(c => c.rarity === 'rare'); const c = pick(S.rng, rares); S.player.deck.push({ id: c.id }); return `You surface clutching ${c.name}! (-8 HP)`; } },
      { label: '🚣 Paddle past', text: 'Heal 10 HP in the calm shallows.', run() { S.player.hp = Math.min(S.player.maxHp, S.player.hp + 10); return 'A quiet moment. +10 HP.'; } },
    ] },
  { icon: '🦉', title: 'The Owl Archivist', text: 'An enormous owl peers over spectacles. "A card for a card, Librarian. Or gold, if you prefer shiny things."',
    choices: [
      { label: '🃏 Trade a card', text: 'Remove a random card, gain a random uncommon card.', run() { const i = Math.floor(S.rng() * S.player.deck.length); const gone = cardData(S.player.deck.splice(i, 1)[0]).name; const c = pick(S.rng, CARDS.filter(x => x.rarity === 'uncommon')); S.player.deck.push({ id: c.id }); return `Traded ${gone} for ${c.name}.`; } },
      { label: '🪙 Pay 40 gold', text: 'Upgrade a random card.', run() { if (S.player.gold < 40) return 'Not enough gold — the owl hoots sadly.'; S.player.gold -= 40; const ups = S.player.deck.filter(c => !c.up); if (ups.length) { const c = pick(S.rng, ups); c.up = true; return `${cardData(c).name} upgraded!`; } return 'Nothing left to upgrade.'; } },
      { label: '🚶 Walk away', text: 'Nothing happens.', run() { return 'The owl shrugs with its whole body.'; } },
    ] },
  { icon: '⚡', title: 'A Caged Lightning Bolt', text: 'Someone bottled a storm and left it on a pedestal. It rattles hopefully as you approach.',
    choices: [
      { label: '🔓 Set it free', text: 'Gain a random relic. Lose 6 HP from the shock.', run() { S.player.hp = Math.max(1, S.player.hp - 6); const un = RELICS.filter(r => !hasRelic(r.id)); if (un.length) { const r = pick(S.rng, un); S.player.relics.push(r.id); return `It gifts you ${r.icon} ${r.name}! (-6 HP)`; } S.player.gold += 60; return 'It showers you in 60 gold instead! (-6 HP)'; } },
      { label: '💰 Sell the bottle', text: 'Gain 70 gold.', run() { S.player.gold += 70; return 'A collector pays 70 gold, no questions asked.'; } },
    ] },
  { icon: '🕯️', title: 'The Candlelit Shrine', text: 'A shrine to forgotten authors. Offerings of ink and paper surround a warm, steady flame.',
    choices: [
      { label: '🙏 Make an offering', text: 'Lose 25 gold. Heal 18 HP.', run() { if (S.player.gold < 25) return 'Your pockets are too light for the shrine.'; S.player.gold -= 25; S.player.hp = Math.min(S.player.maxHp, S.player.hp + 18); return 'Warmth spreads through you. +18 HP.'; } },
      { label: '🔥 Borrow the flame', text: 'Gain 2 copies of Ember Note+.', run() { S.player.deck.push({ id: 'ember', up: true }, { id: 'ember', up: true }); return 'Two Ember Note+ join your deck.'; } },
    ] },
];
function genEvent() { S.event = { ...pick(S.rng, EVENTS), resolved: null }; }

// ---------------- Rendering ----------------
function renderHUD() {
  const hp = S.combat ? S.combat.me.hp : S.player.hp;
  const maxHp = S.combat ? S.combat.me.maxHp : S.player.maxHp;
  const floor = S.currentId && S.map ? (nodeById(S.map, S.currentId)?.floor ?? 0) + 1 : '—';
  $hud.innerHTML = `
    <span class="logo">🌩️ STORM ARCHIVE</span>
    <span class="stat hp">❤️ ${hp}/${maxHp}</span>
    <span class="stat gold">🪙 ${S.player.gold}</span>
    <span class="stat">📖 Act ${S.act}/3 · Floor ${floor}/8</span>
    <span class="stat">🃏 Deck ${S.player.deck.length}</span>
    <span class="stat">⭐ ${S.score}</span>
    <span title="Relics">${relicTray(S.player.relics)}</span>
    <span class="spacer"></span>
    <span class="stat" title="Run seed">🌱 ${esc(S.seed)}</span>
    <button class="icon-btn" data-action="deck" title="View deck">🗂️ Deck</button>
    <button class="icon-btn" data-action="mute" title="Toggle sound">${muted ? '🔇' : '🔊'}</button>`;
}
function floatersHTML() {
  return `<div class="floaters">${S.floaters.map(f =>
    `<div class="floater" id="fl-${f.id}" style="left:${f.xPct}%;top:${f.yPct}%;color:${f.color};${f.delay ? `animation-delay:${f.delay}s;opacity:0;` : ''}">${esc(f.text)}</div>`).join('')}</div>`;
}
function render() {
  renderHUD();
  $status.textContent = S.log || '';
  if (S.showDeck) { renderDeckOverlay(); return; }
  ({ title: renderTitle, map: renderMap, combat: renderCombat, reward: renderReward,
     shop: renderShop, rest: renderRest, event: renderEvent, victory: renderEnd, defeat: renderEnd }[S.screen] || renderTitle)();
}
function renderTitle() {
  $screen.innerHTML = `<div class="title-wrap">
    <div class="game-title">STORM ARCHIVE</div>
    <div class="game-sub">A roguelike deckbuilder — defend the last library from the ink-spirits of the storm</div>
    <div class="title-art">
      <div class="foe2">${enemySVG('moth')}</div>
      <div class="hero">${playerSVG()}</div>
      <div class="foe3">${enemySVG('boss3')}</div>
    </div>
    <div class="title-row">
      <button class="btn" data-action="start">▶ &nbsp;START RUN</button>
      <span class="seed-box">🌱 Seed <input id="seed-input" value="${esc(S.seed)}" maxlength="24" aria-label="Run seed"></span>
    </div>
    <div class="howto">🗺️ Climb <b>3 acts × 8 floors</b> of branching rooms — battles, elites, shops, rests, events, bosses.
      ⚔️ In combat you draw <b>5 cards</b> and spend <b>⚡ Energy</b>; watch each enemy's <b>intent</b> before you commit.
      🃏 Draft <b>1 of 3 cards</b> after every win, collect <b>relics</b>, upgrade at rests — and slay <b>The Storm Itself</b>.
      <br>Click a card to play it (then click a target) · Keys <b>1–5</b> play cards · <b>E / Space</b> ends turn.</div>
  </div>`;
}
function renderMap() {
  const W = 1180, H = 470;
  const pos = (node, i, count) => ({
    x: 90 + node.floor * ((W - 180) / 7),
    y: count === 1 ? H / 2 : 70 + i * ((H - 140) / (count - 1)),
  });
  const positions = new Map();
  S.map.forEach(floor => floor.forEach((n, i) => positions.set(n.id, pos(n, i, floor.length))));
  let links = '', nodes = '';
  S.map.flat().forEach(n => {
    const a = positions.get(n.id);
    n.next.forEach(id => {
      const b = positions.get(id);
      const active = S.currentId === n.id || (!S.currentId && n.floor === 0);
      links += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${active ? '#3fd0c9' : '#5a4d8f'}" stroke-width="${active ? 4 : 2.5}" stroke-dasharray="${active ? 'none' : '6 7'}" opacity="${active ? .95 : .55}"/>`;
    });
  });
  S.map.flat().forEach(n => {
    const p = positions.get(n.id); const meta = NODE_META[n.type];
    const cls = ['map-node', n.type === 'boss' ? 'boss-node' : '',
      S.visited.has(n.id) && S.currentId !== n.id ? 'visited' : '',
      S.currentId === n.id ? 'current' : '',
      S.reachable.includes(n.id) ? 'reachable' : ''].join(' ');
    nodes += `<div class="${cls}" style="left:${(p.x / W) * 100}%;top:${(p.y / H) * 100}%;border-color:${S.reachable.includes(n.id) || S.currentId === n.id ? '' : meta.color}"
      ${S.reachable.includes(n.id) ? `data-action="node" data-id="${n.id}" role="button"` : ''} title="${meta.label} — floor ${n.floor + 1}">
      <span>${S.currentId === n.id ? '🧙' : meta.icon}</span><span class="nlabel">${meta.label}</span></div>`;
  });
  $screen.innerHTML = `<div class="panel-wrap">
    <div class="panel-title">🗺️ Act ${S.act} — ${ACT_NAMES[S.act - 1]}</div>
    <div class="panel-sub">${esc(S.log)} &nbsp;·&nbsp; ❤️ ${S.player.hp}/${S.player.maxHp} &nbsp;·&nbsp; 🪙 ${S.player.gold} gold &nbsp;·&nbsp; glowing rooms are reachable</div>
    <div class="map-box"><svg class="links" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${links}</svg>${nodes}</div>
    <div class="map-legend">${Object.values(NODE_META).map(m => `<span>${m.icon} ${m.label}</span>`).join('')}</div>
  </div>`;
}
function renderCombat() {
  const C = S.combat; if (!C) return;
  const targeting = S.selected >= 0;
  const enemyHTML = C.enemies.map(e => `
    <div class="fighter enemy ${e.boss ? 'boss-fighter' : ''} ${e.hp <= 0 ? 'dead' : ''} ${targeting && e.hp > 0 ? 'targetable' : ''} ${e.flash ? 'shake' : ''}"
         data-action="enemy" data-uid="${e.uid}" style="${e.lunge ? 'transform:translateX(-34px);' : ''}transition:transform .18s;">
      ${e.hp > 0 ? intentHTML(e, C.me) : '<div class="intent">💨 dissolved</div>'}
      <div class="${e.flash ? 'flash' : ''}">${enemySVG(e.art)}</div>
      <div class="fname">${esc(e.name)}</div>
      ${hpBar(e.hp, e.maxHp)}
      ${statusChips(e)}
    </div>`).join('');
  const handHTML = C.hand.map((inst, i) => {
    const d = cardData(inst);
    const mid = (C.hand.length - 1) / 2;
    const rot = (i - mid) * 2.1, lift = Math.abs(i - mid) * 5;
    return cardHTML(inst, { key: i + 1, selected: S.selected === i, disabled: d.cost > C.energy || S.busy,
      attrs: `data-action="card" data-i="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}"` });
  }).join('');
  $screen.innerHTML = `<div class="combat">
    <div class="stage">
      <div class="turn-banner">${C.kind === 'boss' ? '💀 BOSS' : C.kind === 'elite' ? '👑 ELITE' : '⚔️ BATTLE'} · Turn ${C.turn} · Act ${S.act} Floor ${(nodeById(S.map, S.currentId)?.floor ?? 0) + 1}</div>
      <div class="fighter ${C.me.flash ? 'shake' : ''}">
        <div class="intent intent-defend">🧙 The Storm Librarian</div>
        <div class="${C.me.flash ? 'flash' : ''}">${playerSVG()}</div>
        <div class="fname">You</div>
        ${hpBar(C.me.hp, C.me.maxHp)}
        ${statusChips(C.me)}
      </div>
      <div class="enemies">${enemyHTML}</div>
      ${floatersHTML()}
    </div>
    ${S.log ? `<div class="log-line">${esc(S.log)}</div>` : ''}
    <div class="hand-zone">
      <div class="pile"><div class="pile-card">🃏</div><div class="pile-label">DRAW PILE<br><b>${C.drawPile.length}</b> cards</div></div>
      <div class="energy-wrap"><div class="energy-orb"><span class="e-num">${C.energy}/${C.maxEnergy}</span><span class="e-lab">⚡ ENERGY</span></div></div>
      <div class="hand">${handHTML || '<div style="font-size:19px;color:#cdbcf5;padding-bottom:70px;">No cards in hand — End Turn to draw 5.</div>'}</div>
      <div class="pile"><div class="pile-card">🗑️</div><div class="pile-label">DISCARD <b>${C.discard.length}</b><br>EXHAUST <b>${C.exhaust.length}</b></div></div>
      <div class="end-turn-wrap">
        <button class="btn" id="end-turn" data-action="endturn" ${S.busy ? 'disabled' : ''}>END TURN ⏭️</button>
        <div class="hint">${targeting ? '🎯 Click an enemy to strike!' : 'Keys 1–5 play cards<br>E / Space = End Turn'}</div>
      </div>
    </div>
  </div>`;
}
function renderReward() {
  const R = S.reward;
  const relic = R.relic ? RELIC_BY_ID[R.relic] : null;
  $screen.innerHTML = `<div class="panel-wrap">
    <div class="panel-title">🏆 ${R.kind === 'boss' ? 'ACT BOSS DEFEATED!' : R.kind === 'elite' ? 'ELITE DEFEATED!' : 'VICTORY!'}</div>
    <div class="panel-sub">Draft <b>1 of 3 cards</b> into your deck (${S.player.deck.length} cards) — or skip for +15 gold.</div>
    <div class="reward-banner"><span>🪙 +${R.gold} gold</span><span>❤️ ${S.player.hp}/${S.player.maxHp} HP</span><span>⭐ Score ${S.score}</span></div>
    ${relic && !R.relicTaken ? `<div class="relic-offer" style="margin-top:14px;"><span class="r-icon">${relic.icon}</span>
      <span><div class="r-name">Relic: ${esc(relic.name)}</div><div class="r-text">${esc(relic.text)}</div></span>
      <button class="btn" data-action="take-relic">TAKE</button></div>` : ''}
    ${R.picked ? `<div class="panel-sub" style="margin-top:26px;font-size:21px;">${esc(S.log)}</div>
      <button class="btn" data-action="continue" style="margin-top:10px;">CONTINUE TO MAP 🗺️</button>`
    : `<div class="draft-row">${R.draft.map((inst, i) => cardHTML(inst, { big: true, attrs: `data-action="draft" data-i="${i}"` })).join('')}</div>
       <button class="btn secondary" data-action="skip-draft">Skip draft (+15 🪙)</button>`}
  </div>`;
}
function renderShop() {
  const shop = S.shop;
  if (S.shopMode === 'remove') {
    $screen.innerHTML = `<div class="panel-wrap">
      <div class="panel-title">✂️ Remove a card (${shop.removePrice} 🪙)</div>
      <div class="panel-sub">Thinner decks draw your best cards more often. Click a card to remove it forever.</div>
      <div class="deck-list">${S.player.deck.map((inst, i) => cardHTML(inst, { attrs: `data-action="remove-card" data-i="${i}"` })).join('')}</div>
      <button class="btn secondary" data-action="shop-back" style="margin-top:14px;">← Back to shop</button></div>`;
    return;
  }
  $screen.innerHTML = `<div class="panel-wrap">
    <div class="panel-title">🛒 The Ink Merchant</div>
    <div class="panel-sub">"Fine cards, Librarian. Slightly damp, but fine." &nbsp;·&nbsp; You have <b>🪙 ${S.player.gold}</b></div>
    <div class="shop-grid">
      ${shop.cards.map((item, i) => `<div class="shop-item ${item.sold ? 'sold' : ''}">${cardHTML(item.inst, { attrs: `data-action="buy-card" data-i="${i}"` })}
        <div class="price">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</div></div>`).join('')}
      ${shop.relics.map((item, i) => { const r = RELIC_BY_ID[item.id]; return `<div class="shop-item ${item.sold ? 'sold' : ''}">
        <div class="choice-card" style="width:210px;padding:16px;" data-action="buy-relic" data-i="${i}">
          <div class="c-icon">${r.icon}</div><div class="c-title" style="font-size:18px;">${esc(r.name)}</div><div class="c-text">${esc(r.text)}</div></div>
        <div class="price">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</div></div>`; }).join('')}
    </div>
    <div class="choice-row" style="margin-top:16px;">
      <button class="btn secondary" data-action="buy-heal" ${shop.healed ? 'disabled' : ''}>💚 Heal 20 HP — 🪙 ${shop.healPrice}</button>
      <button class="btn secondary" data-action="shop-remove">✂️ Remove a card — 🪙 ${shop.removePrice}</button>
      <button class="btn" data-action="leave">LEAVE SHOP →</button>
    </div>
    ${S.log ? `<div class="panel-sub" style="margin-top:10px;">${esc(S.log)}</div>` : ''}
  </div>`;
}
function renderRest() {
  if (S.restMode === 'upgrade') {
    const upgradable = S.player.deck.map((inst, i) => ({ inst, i })).filter(x => !x.inst.up);
    $screen.innerHTML = `<div class="panel-wrap">
      <div class="panel-title">🔨 Upgrade a card</div>
      <div class="panel-sub">By firelight, you rewrite one card into its stronger + form.</div>
      <div class="deck-list">${upgradable.map(({ inst, i }) => cardHTML(inst, { attrs: `data-action="upgrade-card" data-i="${i}"` })).join('') || '<p>Every card is already upgraded!</p>'}</div>
      <button class="btn secondary" data-action="rest-back" style="margin-top:14px;">← Back</button></div>`;
    return;
  }
  const heal = Math.round(S.player.maxHp * 0.3);
  $screen.innerHTML = `<div class="panel-wrap" style="justify-content:center;">
    <div style="font-size:84px;">🏕️</div>
    <div class="panel-title">A Quiet Reading Nook</div>
    <div class="panel-sub">Rain drums on the roof. ❤️ ${S.player.hp}/${S.player.maxHp} HP · Deck of ${S.player.deck.length} cards.</div>
    <div class="choice-row">
      <div class="choice-card" data-action="rest-heal"><div class="c-icon">😴</div><div class="c-title">Rest</div>
        <div class="c-text">Heal <b>${heal} HP</b> (30% of max). Wake ready for the next floor.</div></div>
      <div class="choice-card" data-action="rest-upgrade"><div class="c-icon">🔨</div><div class="c-title">Upgrade</div>
        <div class="c-text">Rewrite one card into its stronger <b>+</b> form, permanently.</div></div>
    </div></div>`;
}
function renderEvent() {
  const ev = S.event;
  $screen.innerHTML = `<div class="panel-wrap" style="justify-content:center;">
    <div style="font-size:84px;">${ev.icon}</div>
    <div class="panel-title">${esc(ev.title)}</div>
    <div class="panel-sub" style="max-width:760px;font-size:19px;line-height:1.55;">${esc(ev.text)}</div>
    ${ev.resolved ? `<div class="reward-banner">${esc(ev.resolved)}</div>
      <button class="btn" data-action="leave" style="margin-top:20px;">CONTINUE 🗺️</button>`
    : `<div class="choice-row">${ev.choices.map((c, i) => `<div class="choice-card" data-action="event-choice" data-i="${i}">
        <div class="c-title">${esc(c.label)}</div><div class="c-text">${esc(c.text)}</div></div>`).join('')}</div>`}
  </div>`;
}
function renderEnd() {
  const won = S.screen === 'victory';
  $screen.innerHTML = `<div class="panel-wrap" style="justify-content:center;gap:14px;">
    <div style="font-size:92px;">${won ? '🏆' : '💀'}</div>
    <div class="panel-title" style="font-size:54px;">${won ? 'THE STORM IS ARCHIVED!' : 'THE INK CLAIMS YOU…'}</div>
    <div class="panel-sub" style="font-size:19px;max-width:720px;">${won
      ? 'The Storm Itself is bound between covers, catalogued, and shelved forever. The library stands.'
      : `Your story ends in Act ${S.act} — ${ACT_NAMES[S.act - 1]}. The shelves whisper your name.`}</div>
    <div class="end-stats">
      <div>⭐ Final score <b>${S.score}</b></div>
      <div>👹 Ink-spirits dissolved <b>${S.kills}</b></div>
      <div>🗺️ Floors cleared <b>${S.floorsCleared}</b></div>
      <div>🃏 Final deck size <b>${S.player.deck.length} cards</b></div>
      <div>🏺 Relics collected <b>${S.player.relics.length}</b></div>
      <div>🌱 Run seed <b>${esc(S.seed)}</b></div>
    </div>
    <button class="btn" data-action="restart">🔁 NEW RUN</button>
  </div>`;
}
function renderDeckOverlay() {
  const sorted = [...S.player.deck].sort((a, b) => cardData(a).cost - cardData(b).cost || cardData(a).name.localeCompare(cardData(b).name));
  $screen.innerHTML = `<div class="panel-wrap">
    <div class="panel-title">🗂️ Your Deck (${S.player.deck.length} cards)</div>
    <div class="panel-sub">Relics: ${S.player.relics.length ? S.player.relics.map(id => `${RELIC_BY_ID[id].icon} ${esc(RELIC_BY_ID[id].name)}`).join(' · ') : 'none yet'}</div>
    <div class="deck-list">${sorted.map(inst => cardHTML(inst)).join('')}</div>
    <button class="btn" data-action="deck" style="margin-top:14px;">CLOSE</button></div>`;
}

// ---------------- Input ----------------
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'mute') { toggleMute(); renderHUD(); return; }
  if (action === 'deck') { S.showDeck = !S.showDeck; render(); return; }
  if (S.showDeck) return;
  switch (action) {
    case 'start': {
      const seed = document.getElementById('seed-input')?.value.trim() || S.seed;
      sfx.thunder(); newRun(seed); break;
    }
    case 'restart': S = freshState(Math.floor(Math.random() * 99999)); render(); break;
    case 'node': {
      if (!S.reachable.includes(el.dataset.id)) return;
      enterNode(nodeById(S.map, el.dataset.id)); break;
    }
    case 'card': playCard(Number(el.dataset.i)); break;
    case 'enemy': if (S.selected >= 0) playCard(S.selected, el.dataset.uid); break;
    case 'endturn': endTurn(); break;
    case 'draft': {
      const inst = S.reward.draft[Number(el.dataset.i)];
      S.player.deck.push({ ...inst }); S.reward.picked = true;
      S.log = `🃏 ${cardData(inst).name} added to your deck (${S.player.deck.length} cards).`;
      sfx.gold(); render(); break;
    }
    case 'skip-draft':
      S.player.gold += 15; S.reward.picked = true; S.log = 'Skipped the draft. +15 🪙 gold.';
      sfx.gold(); render(); break;
    case 'take-relic':
      S.player.relics.push(S.reward.relic); S.reward.relicTaken = true;
      S.log = `${RELIC_BY_ID[S.reward.relic].icon} ${RELIC_BY_ID[S.reward.relic].name} claimed!`;
      sfx.win(); render(); break;
    case 'continue': case 'leave': advanceFromNode(); break;
    case 'buy-card': {
      const item = S.shop.cards[Number(el.dataset.i)];
      if (item.sold) return;
      if (S.player.gold < item.price) { S.log = 'Not enough gold!'; render(); return; }
      S.player.gold -= item.price; item.sold = true; S.player.deck.push({ ...item.inst });
      S.log = `Bought ${cardData(item.inst).name}.`; sfx.gold(); render(); break;
    }
    case 'buy-relic': {
      const item = S.shop.relics[Number(el.dataset.i)];
      if (item.sold) return;
      if (S.player.gold < item.price) { S.log = 'Not enough gold!'; render(); return; }
      S.player.gold -= item.price; item.sold = true; S.player.relics.push(item.id);
      S.log = `Bought ${RELIC_BY_ID[item.id].icon} ${RELIC_BY_ID[item.id].name}.`; sfx.gold(); render(); break;
    }
    case 'buy-heal':
      if (S.shop.healed) return;
      if (S.player.gold < S.shop.healPrice) { S.log = 'Not enough gold!'; render(); return; }
      S.player.gold -= S.shop.healPrice; S.shop.healed = true;
      S.player.hp = Math.min(S.player.maxHp, S.player.hp + 20);
      S.log = 'Healed 20 HP. The merchant hums approvingly.'; render(); break;
    case 'shop-remove': S.shopMode = 'remove'; render(); break;
    case 'shop-back': S.shopMode = null; render(); break;
    case 'remove-card': {
      if (S.player.gold < S.shop.removePrice) { S.log = 'Not enough gold!'; S.shopMode = null; render(); return; }
      S.player.gold -= S.shop.removePrice;
      const gone = S.player.deck.splice(Number(el.dataset.i), 1)[0];
      S.log = `Removed ${cardData(gone).name} from your deck.`; S.shopMode = null; render(); break;
    }
    case 'rest-heal':
      S.player.hp = Math.min(S.player.maxHp, S.player.hp + Math.round(S.player.maxHp * 0.3));
      S.log = 'You rest among the stacks.'; advanceFromNode(); break;
    case 'rest-upgrade': S.restMode = 'upgrade'; render(); break;
    case 'rest-back': S.restMode = null; render(); break;
    case 'upgrade-card': {
      const inst = S.player.deck[Number(el.dataset.i)];
      if (inst) inst.up = true;
      S.log = `Upgraded to ${cardData(inst).name}!`; advanceFromNode(); break;
    }
    case 'event-choice': {
      const choice = S.event.choices[Number(el.dataset.i)];
      S.event.resolved = choice.run();
      if (S.player.hp <= 0) S.player.hp = 1;
      sfx.gold(); render(); break;
    }
  }
});
document.addEventListener('keydown', ev => {
  if (ev.target.tagName === 'INPUT') { if (ev.key === 'Enter') document.querySelector('[data-action="start"]')?.click(); return; }
  if (S.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); newRun(S.seed); return; }
  if (S.screen !== 'combat' || S.busy) return;
  if (ev.key >= '1' && ev.key <= '9') {
    const n = Number(ev.key);
    if (S.selected >= 0 && aliveEnemies()[n - 1]) playCard(S.selected, aliveEnemies()[n - 1].uid);
    else playCard(n - 1);
  } else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') { ev.preventDefault(); endTurn(); }
  else if (ev.key === 'Escape') { S.selected = -1; render(); }
});

// ---------------- Animated background: rain, dust, moon, lightning ----------------
const bg = document.getElementById('bg'); const bctx = bg.getContext('2d');
let drops = [], motes = [], flash = 0;
function sizeBg() {
  bg.width = innerWidth; bg.height = innerHeight;
  drops = Array.from({ length: 130 }, () => ({ x: Math.random() * bg.width, y: Math.random() * bg.height, l: 12 + Math.random() * 22, v: 9 + Math.random() * 13 }));
  motes = Array.from({ length: 46 }, () => ({ x: Math.random() * bg.width, y: Math.random() * bg.height, r: 1 + Math.random() * 2.6, v: .18 + Math.random() * .5, p: Math.random() * 6.28 }));
}
addEventListener('resize', sizeBg); sizeBg();
(function drawBg(t) {
  requestAnimationFrame(drawBg);
  const { width: W, height: H } = bg;
  bctx.clearRect(0, 0, W, H);
  // moon + halo
  const moon = bctx.createRadialGradient(W * .86, H * .14, 8, W * .86, H * .14, 150);
  moon.addColorStop(0, 'rgba(255,240,200,.5)'); moon.addColorStop(1, 'rgba(255,240,200,0)');
  bctx.fillStyle = moon; bctx.fillRect(W * .86 - 160, H * .14 - 160, 320, 320);
  bctx.fillStyle = '#f7ead0'; bctx.beginPath(); bctx.arc(W * .86, H * .14, 34, 0, 6.29); bctx.fill();
  bctx.fillStyle = 'rgba(36,26,69,.85)'; bctx.beginPath(); bctx.arc(W * .86 + 15, H * .14 - 7, 29, 0, 6.29); bctx.fill();
  // distant shelf silhouettes
  bctx.fillStyle = 'rgba(10,6,26,.55)';
  for (let i = 0; i < 9; i++) {
    const x = i * (W / 8.4) - 30, h = 120 + ((i * 67) % 90);
    bctx.fillRect(x, H - h, 92, h);
    bctx.fillStyle = 'rgba(242,181,68,.16)';
    for (let r = 0; r < 4; r++) for (let b = 0; b < 5; b++) if ((i + r + b) % 3) bctx.fillRect(x + 8 + b * 16, H - h + 12 + r * 30, 9, 20);
    bctx.fillStyle = 'rgba(10,6,26,.55)';
  }
  // rain
  bctx.strokeStyle = 'rgba(160,200,255,.34)'; bctx.lineWidth = 1.4; bctx.beginPath();
  for (const d of drops) {
    bctx.moveTo(d.x, d.y); bctx.lineTo(d.x - 3.5, d.y + d.l);
    d.y += d.v; d.x -= 1.6;
    if (d.y > H) { d.y = -30; d.x = Math.random() * (W + 100); }
  }
  bctx.stroke();
  // drifting ink motes
  for (const m of motes) {
    m.y -= m.v; m.x += Math.sin(t / 900 + m.p) * .35;
    if (m.y < -6) { m.y = H + 6; m.x = Math.random() * W; }
    bctx.fillStyle = 'rgba(255,225,160,.5)';
    bctx.beginPath(); bctx.arc(m.x, m.y, m.r, 0, 6.29); bctx.fill();
  }
  if (Math.random() < 0.0035) flash = 0.16;
  if (flash > 0.004) { bctx.fillStyle = `rgba(220,225,255,${flash})`; bctx.fillRect(0, 0, W, H); flash *= 0.82; }
})(0);

// ---------------- Screenshot presets + boot ----------------
function setupShot(name, seed) {
  const P = SHOT_PRESETS[name];
  S = freshState(seed); S.shotMode = true;
  S.act = P.act || 1; S.score = P.score || 0;
  S.player.gold = P.gold ?? 60;
  S.player.hp = P.playerHp ?? 72; S.player.maxHp = P.playerMaxHp ?? 72;
  S.player.relics = [...(P.relics || [])];
  S.map = generateActMap(S.rng, S.act);
  if (name === 'title') { S.screen = 'title'; render(); return; }
  if (name === 'map') {
    // Walk a plausible path through the first floors, then offer the next rooms.
    let node = S.map[0][1] || S.map[0][0];
    for (let f = 0; f < (P.visitedFloors || 3); f++) {
      S.visited.add(node.id); S.currentId = node.id;
      const nextId = node.next[Math.floor(node.next.length / 2)];
      if (f < (P.visitedFloors || 3) - 1) node = nodeById(S.map, nextId);
      else S.reachable = [...node.next];
    }
    S.floorsCleared = 2; S.log = 'Choose the next room — the boss waits at floor 8.';
    S.screen = 'map'; render(); return;
  }
  if (name === 'combat') {
    const floorNode = S.map[P.floor - 1][0];
    S.visited.add(floorNode.id); S.currentId = floorNode.id; S.floorsCleared = P.floor - 1;
    S.player.deck = [...STARTER_DECK.map(id => ({ id })), { id: 'lightning' }, { id: 'muscle' }, { id: 'twin' }, { id: 'pyre' }, { id: 'ward' }];
    const C = {
      kind: 'battle', turn: P.turn, energy: P.energy, maxEnergy: P.maxEnergy, playedThisTurn: 1,
      me: { hp: P.playerHp, maxHp: P.playerMaxHp, block: P.playerBlock, status: { strength: 0, weak: 0, vulnerable: 0, burn: 0, ...P.playerStatus } },
      enemies: P.enemies.map(spec => {
        const def = ENEMY_BY_ID[spec.id];
        return { uid: spec.id, defId: spec.id, name: def.name, art: def.art, hp: spec.hp,
          maxHp: Math.round(def.hp[1] * 1.16), block: spec.block || 0,
          status: { strength: 0, weak: 0, vulnerable: 0, burn: 0, ...spec.status },
          moves: def.moves, moveIdx: 1, lastKinds: [], intent: { ...spec.intent }, boss: false, elite: false };
      }),
      drawPile: Array.from({ length: P.drawCount }, () => ({ id: 'strike' })),
      hand: P.hand.map(c => ({ ...c })),
      discard: Array.from({ length: P.discardCount }, () => ({ id: 'defend' })),
      exhaust: Array.from({ length: P.exhaustCount }, () => ({ id: 'secondwind' })),
      powers: { blockPerTurn: 0, burnPerTurn: 0, healPerTurn: 0, drawPerTurn: 0 },
    };
    S.combat = C; S.screen = 'combat'; S.log = P.log;
    addFloater('-11', '#ffd166', 58, 22, 1.85);
    addFloater('🔥 Burn 4', '#ff9f43', 58, 31, 1.85);
    render(); return;
  }
  if (name === 'reward') {
    const floorNode = S.map[P.floor - 1][0];
    S.visited.add(floorNode.id); S.currentId = floorNode.id; S.floorsCleared = P.floor - 1;
    S.player.deck = [...STARTER_DECK.map(id => ({ id })), { id: 'twin' }, { id: 'ward' }];
    S.reward = { gold: P.rewardGold, draft: P.draft.map(c => ({ ...c })), relic: P.rewardRelic, kind: 'elite', picked: false, relicTaken: false };
    S.screen = 'reward'; S.log = P.log; render(); return;
  }
}
const { shot, seed } = parseShotQuery(location.search);
if (shot) setupShot(shot, seed);
else { S = freshState(seed === '1' ? Math.floor(Math.random() * 99999) : seed); render(); }
