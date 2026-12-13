// Enemy roster: 7 regular ink-spirits, 2 elites, 3 act bosses.
// moves: intent pattern pool. kind: attack{ dmg,hits } defend{block} buff{strength}
// debuff{apply to player} mixed{ dmg + apply }. `art` picks the SVG creature in render.js.
export const ENEMIES = [
  { id:'blot', name:'Ink Blot', art:'blot', hp:[28,34], act:1, moves:[
    { kind:'attack', dmg:7, label:'Splat' }, { kind:'attack', dmg:5, hits:2, label:'Double Splat' },
    { kind:'defend', block:8, label:'Thicken' } ] },
  { id:'moth', name:'Margin Moth', art:'moth', hp:[24,30], act:1, moves:[
    { kind:'attack', dmg:6, label:'Nibble' }, { kind:'debuff', apply:{ weak:2 }, label:'Dust Wings' },
    { kind:'attack', dmg:10, label:'Dive' } ] },
  { id:'scribe', name:'Rogue Scribe', art:'scribe', hp:[34,42], act:1, moves:[
    { kind:'attack', dmg:9, label:'Quill Stab' }, { kind:'buff', strength:2, label:'Sharpen' },
    { kind:'attack', dmg:6, hits:2, label:'Flurry' } ] },
  { id:'jelly', name:'Storm Jelly', art:'jelly', hp:[38,46], act:2, moves:[
    { kind:'attack', dmg:8, label:'Sting' }, { kind:'debuff', apply:{ vulnerable:2 }, label:'Static Field' },
    { kind:'attack', dmg:12, label:'Arc Lash' } ] },
  { id:'knight', name:'Blotted Knight', art:'knight', hp:[52,62], act:2, moves:[
    { kind:'attack', dmg:12, label:'Ink Blade' }, { kind:'defend', block:14, label:'Raise Shield' },
    { kind:'mixed', dmg:8, apply:{ weak:1 }, label:'Cursed Cut' } ] },
  { id:'wraith', name:'Footnote Wraith', art:'wraith', hp:[42,50], act:2, moves:[
    { kind:'attack', dmg:7, hits:3, label:'Triple Cite' }, { kind:'debuff', apply:{ burn:3 }, label:'Smoulder' },
    { kind:'buff', strength:3, label:'Gather Ash' } ] },
  { id:'golem', name:'Archive Golem', art:'golem', hp:[68,80], act:3, moves:[
    { kind:'attack', dmg:15, label:'Shelf Slam' }, { kind:'defend', block:18, label:'Stone Binding' },
    { kind:'attack', dmg:9, hits:2, label:'Book Barrage' } ] },
  { id:'serpent', name:'Calligraphy Serpent', art:'serpent', hp:[56,66], act:3, moves:[
    { kind:'attack', dmg:11, label:'Stroke Bite' }, { kind:'mixed', dmg:7, apply:{ vulnerable:2 }, label:'Ink Venom' },
    { kind:'buff', strength:2, label:'Coil' }, { kind:'attack', dmg:16, label:'Grand Flourish' } ] },
  // ---- Elites ----
  { id:'librarian', name:'ELITE · The Drowned Librarian', art:'librarian', hp:[92,104], elite:true, act:1, moves:[
    { kind:'attack', dmg:13, label:'Drown' }, { kind:'debuff', apply:{ weak:2, vulnerable:1 }, label:'Sodden Pages' },
    { kind:'attack', dmg:8, hits:2, label:'Wave Crash' }, { kind:'buff', strength:2, label:'Deep Breath' } ] },
  { id:'twin', name:'ELITE · Twin Tempests', art:'twin', hp:[84,96], elite:true, act:2, moves:[
    { kind:'attack', dmg:6, hits:3, label:'Cyclone' }, { kind:'defend', block:16, label:'Eye Wall' },
    { kind:'mixed', dmg:10, apply:{ burn:2 }, label:'Lightning Kiss' } ] },
  // ---- Bosses (one per act) ----
  { id:'boss1', name:'BOSS · King of the Flooded Stacks', art:'boss', hp:[130,130], boss:true, act:1, moves:[
    { kind:'attack', dmg:14, label:'Royal Decree' }, { kind:'buff', strength:2, label:'Crown of Rain' },
    { kind:'attack', dmg:8, hits:2, label:'Twin Rivers' }, { kind:'debuff', apply:{ vulnerable:2 }, label:'Expose' },
    { kind:'attack', dmg:20, label:'FLOOD' } ] },
  { id:'boss2', name:'BOSS · The Burning Index', art:'boss2', hp:[175,175], boss:true, act:2, moves:[
    { kind:'mixed', dmg:12, apply:{ burn:3 }, label:'Ignite' }, { kind:'attack', dmg:9, hits:3, label:'Ember Rain' },
    { kind:'defend', block:22, label:'Ashen Cover' }, { kind:'buff', strength:3, label:'Stoke' },
    { kind:'attack', dmg:24, label:'INFERNO' } ] },
  { id:'boss3', name:'FINAL BOSS · The Storm Itself', art:'boss3', hp:[230,230], boss:true, act:3, moves:[
    { kind:'attack', dmg:16, label:'Thunderhead' }, { kind:'debuff', apply:{ weak:2, vulnerable:2 }, label:'Pressure Drop' },
    { kind:'attack', dmg:10, hits:3, label:'Hailstorm' }, { kind:'buff', strength:3, label:'Gathering' },
    { kind:'mixed', dmg:14, apply:{ burn:4 }, label:'Lightning Fire' }, { kind:'attack', dmg:28, label:'CATACLYSM' } ] },
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));
export function poolFor(act, kind) {
  if (kind === 'boss') return ENEMIES.filter(e => e.boss && e.act === act);
  if (kind === 'elite') return ENEMIES.filter(e => e.elite && e.act <= act);
  return ENEMIES.filter(e => !e.elite && !e.boss && e.act <= act);
}
