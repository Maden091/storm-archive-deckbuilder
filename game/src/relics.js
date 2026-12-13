// Passive relics. Hooks are checked by id in main.js (start of combat/turn, rewards, shop).
export const RELICS = [
  { id:'lantern', name:'Storm Lantern', icon:'🏮', text:'Start each combat with 8 Block.' },
  { id:'quill', name:'Golden Quill', icon:'🪶', text:'Start each combat with +1 Strength.' },
  { id:'teacup', name:'Endless Teacup', icon:'🍵', text:'Heal 6 HP after every combat.' },
  { id:'hourglass', name:'Hourglass Bookmark', icon:'⏳', text:'Draw 1 extra card on turn 1.' },
  { id:'battery', name:'Bottled Lightning', icon:'🔋', text:'Gain +1 Energy on turn 1.' },
  { id:'coinpurse', name:'Coin Purse', icon:'👛', text:'Gain 25% more gold from battles.' },
  { id:'thorncloak', name:'Thorn Cloak', icon:'🌵', text:'Attackers take 3 damage when they hit you.' },
  { id:'emberheart', name:'Ember Heart', icon:'❤️‍🔥', text:'Your attacks apply +1 Burn.' },
  { id:'discount', name:'Librarian\u2019s Card', icon:'💳', text:'Shop prices are 25% cheaper.' },
  { id:'phoenixfeather', name:'Phoenix Feather', icon:'🪺', text:'Once per run, revive at 50% HP instead of dying.' },
  { id:'inkwell', name:'Bottomless Inkwell', icon:'🫙', text:'Every 3rd card you play each turn draws 1 card.' },
  { id:'anchor', name:'Paper Anchor', icon:'⚓', text:'Your Block no longer expires at turn start (max 30 kept).' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));
