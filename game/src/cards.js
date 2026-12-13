// Card pool for Storm Archive. Effects are plain data; combat.js/main.js interpret them.
// Fields: dmg/hits (attack), block, draw, energy, heal, strength (self), aoe, exhaust,
// apply:{vulnerable,weak,burn} to target(s), selfBlockNext etc. `up` overrides when upgraded (+).
export const CARDS = [
  // ---- Starter / common attacks ----
  { id:'strike', name:'Ink Strike', icon:'🖋️', type:'attack', rarity:'common', cost:1, dmg:6, text:'Deal 6 damage.', up:{ dmg:9, text:'Deal 9 damage.' } },
  { id:'slash', name:'Page Slash', icon:'📄', type:'attack', rarity:'common', cost:1, dmg:8, text:'Deal 8 damage.', up:{ dmg:11, text:'Deal 11 damage.' } },
  { id:'twin', name:'Twin Quills', icon:'✒️', type:'attack', rarity:'common', cost:1, dmg:4, hits:2, text:'Deal 4 damage twice.', up:{ dmg:5, text:'Deal 5 damage twice.' } },
  { id:'gust', name:'Gust Jab', icon:'💨', type:'attack', rarity:'common', cost:0, dmg:3, draw:1, text:'Deal 3 damage. Draw 1 card.', up:{ dmg:5, text:'Deal 5 damage. Draw 1 card.' } },
  { id:'ember', name:'Ember Note', icon:'🔥', type:'attack', rarity:'common', cost:1, dmg:5, apply:{ burn:3 }, text:'Deal 5 damage. Apply 3 Burn.', up:{ dmg:7, apply:{ burn:4 }, text:'Deal 7 damage. Apply 4 Burn.' } },
  { id:'pin', name:'Pin the Shadow', icon:'📌', type:'attack', rarity:'common', cost:1, dmg:5, apply:{ weak:2 }, text:'Deal 5 damage. Apply 2 Weak.', up:{ dmg:7, apply:{ weak:3 }, text:'Deal 7 damage. Apply 3 Weak.' } },
  { id:'expose', name:'Expose Margin', icon:'🔍', type:'attack', rarity:'common', cost:1, dmg:4, apply:{ vulnerable:2 }, text:'Deal 4 damage. Apply 2 Vulnerable.', up:{ dmg:6, apply:{ vulnerable:3 }, text:'Deal 6 damage. Apply 3 Vulnerable.' } },
  { id:'sweep', name:'Storm Sweep', icon:'🌪️', type:'attack', rarity:'common', cost:2, dmg:7, aoe:true, text:'Deal 7 damage to ALL enemies.', up:{ dmg:10, text:'Deal 10 damage to ALL enemies.' } },
  // ---- Common skills ----
  { id:'defend', name:'Defend', icon:'🛡️', type:'skill', rarity:'common', cost:1, block:5, text:'Gain 5 Block.', up:{ block:8, text:'Gain 8 Block.' } },
  { id:'cloak', name:'Rain Cloak', icon:'🧥', type:'skill', rarity:'common', cost:1, block:8, text:'Gain 8 Block.', up:{ block:11, text:'Gain 11 Block.' } },
  { id:'shelter', name:'Book Shelter', icon:'📚', type:'skill', rarity:'common', cost:2, block:13, text:'Gain 13 Block.', up:{ block:17, text:'Gain 17 Block.' } },
  { id:'skim', name:'Speed Skim', icon:'👀', type:'skill', rarity:'common', cost:1, draw:2, text:'Draw 2 cards.', up:{ draw:3, text:'Draw 3 cards.' } },
  { id:'secondwind', name:'Second Wind', icon:'🍃', type:'skill', rarity:'common', cost:0, energy:1, exhaust:true, text:'Gain 1 Energy. Exhaust.', up:{ energy:2, text:'Gain 2 Energy. Exhaust.' } },
  { id:'bandage', name:'Paper Bandage', icon:'🩹', type:'skill', rarity:'common', cost:1, heal:6, exhaust:true, text:'Heal 6 HP. Exhaust.', up:{ heal:9, text:'Heal 9 HP. Exhaust.' } },
  // ---- Uncommon ----
  { id:'lightning', name:'Chain Lightning', icon:'⚡', type:'attack', rarity:'uncommon', cost:2, dmg:11, aoe:true, apply:{ vulnerable:1 }, text:'Deal 11 to ALL. Apply 1 Vulnerable.', up:{ dmg:14, text:'Deal 14 to ALL. Apply 1 Vulnerable.' } },
  { id:'hail', name:'Hail of Footnotes', icon:'🌨️', type:'attack', rarity:'uncommon', cost:2, dmg:3, hits:4, text:'Deal 3 damage 4 times.', up:{ dmg:4, text:'Deal 4 damage 4 times.' } },
  { id:'pyre', name:'Pyre Index', icon:'📕', type:'attack', rarity:'uncommon', cost:2, dmg:9, apply:{ burn:6 }, text:'Deal 9 damage. Apply 6 Burn.', up:{ dmg:12, apply:{ burn:8 }, text:'Deal 12 damage. Apply 8 Burn.' } },
  { id:'riposte', name:'Margin Riposte', icon:'↩️', type:'attack', rarity:'uncommon', cost:1, dmg:6, block:6, text:'Deal 6 damage. Gain 6 Block.', up:{ dmg:9, block:9, text:'Deal 9 damage. Gain 9 Block.' } },
  { id:'focus', name:'Deep Focus', icon:'🧠', type:'skill', rarity:'uncommon', cost:1, draw:3, discardRandom:1, text:'Draw 3 cards. Discard 1 at random.', up:{ draw:4, text:'Draw 4 cards. Discard 1 at random.' } },
  { id:'ward', name:'Storm Ward', icon:'🔮', type:'skill', rarity:'uncommon', cost:1, block:7, applyAll:{ weak:1 }, text:'Gain 7 Block. ALL enemies gain 1 Weak.', up:{ block:10, applyAll:{ weak:2 }, text:'Gain 10 Block. ALL enemies gain 2 Weak.' } },
  { id:'surge', name:'Adrenal Surge', icon:'💛', type:'skill', rarity:'uncommon', cost:0, energy:2, exhaust:true, text:'Gain 2 Energy. Exhaust.', up:{ energy:3, text:'Gain 3 Energy. Exhaust.' } },
  { id:'muscle', name:'Ink Muscle', icon:'💪', type:'power', rarity:'uncommon', cost:1, strength:2, text:'Gain 2 Strength.', up:{ strength:3, text:'Gain 3 Strength.' } },
  { id:'aegis', name:'Aegis Binding', icon:'📘', type:'power', rarity:'uncommon', cost:2, blockPerTurn:4, text:'At the start of your turn, gain 4 Block.', up:{ blockPerTurn:6, text:'At the start of your turn, gain 6 Block.' } },
  { id:'kindling', name:'Kindling Thoughts', icon:'🕯️', type:'power', rarity:'uncommon', cost:1, burnPerTurn:3, text:'At the start of your turn, apply 3 Burn to ALL enemies.', up:{ burnPerTurn:5, text:'At the start of your turn, apply 5 Burn to ALL enemies.' } },
  // ---- Rare ----
  { id:'tempest', name:'TEMPEST', icon:'🌀', type:'attack', rarity:'rare', cost:3, dmg:18, aoe:true, apply:{ weak:2, vulnerable:2 }, text:'Deal 18 to ALL. Apply 2 Weak + 2 Vulnerable.', up:{ dmg:24, text:'Deal 24 to ALL. Apply 2 Weak + 2 Vulnerable.' } },
  { id:'execution', name:'Final Draft', icon:'✂️', type:'attack', rarity:'rare', cost:2, dmg:16, text:'Deal 16 damage. Double if target has Burn.', up:{ dmg:20, text:'Deal 20 damage. Double if target has Burn.' } },
  { id:'meteor', name:'Meteor Bookmark', icon:'☄️', type:'attack', rarity:'rare', cost:3, dmg:26, apply:{ burn:5 }, text:'Deal 26 damage. Apply 5 Burn.', up:{ dmg:34, apply:{ burn:7 }, text:'Deal 34 damage. Apply 7 Burn.' } },
  { id:'rewind', name:'Rewind the Storm', icon:'⏪', type:'skill', rarity:'rare', cost:2, heal:14, draw:2, exhaust:true, text:'Heal 14 HP. Draw 2 cards. Exhaust.', up:{ heal:20, draw:3, text:'Heal 20 HP. Draw 3 cards. Exhaust.' } },
  { id:'overclock', name:'Overclock Quill', icon:'🚀', type:'power', rarity:'rare', cost:2, strength:3, drawPerTurn:1, text:'Gain 3 Strength. Draw 1 extra card each turn.', up:{ strength:4, text:'Gain 4 Strength. Draw 1 extra card each turn.' } },
  { id:'phoenix', name:'Phoenix Codex', icon:'🐦‍🔥', type:'power', rarity:'rare', cost:2, burnPerTurn:5, healPerTurn:3, text:'Each turn: apply 5 Burn to ALL, heal 3 HP.', up:{ burnPerTurn:7, healPerTurn:5, text:'Each turn: apply 7 Burn to ALL, heal 5 HP.' } },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const STARTER_DECK = ['strike','strike','strike','strike','slash','defend','defend','defend','cloak','ember'];
/** Effective card data for a deck instance {id, up}. */
export function cardData(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!base) return null;
  if (!inst.up) return { ...base, upgraded:false };
  return { ...base, ...base.up, name: base.name + '+', upgraded:true };
}
export function needsTarget(data) { return data.type === 'attack' && !data.aoe; }
