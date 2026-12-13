// DOM/SVG rendering helpers: cards, status chips, intents, code-drawn creatures.
import { cardData } from './cards.js';
import { RELIC_BY_ID } from './relics.js';
import { modifiedDamage } from './combat.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
export const RARITY_COLOR = { common:'#9fb4c7', uncommon:'#3fd0c9', rare:'#f2b544' };

export function cardHTML(inst, opts = {}) {
  const d = cardData(inst);
  const cls = ['card', d.rarity, d.type, opts.selected ? 'selected' : '', opts.disabled ? 'disabled' : '', opts.big ? 'big' : ''].join(' ');
  const kw = [d.exhaust ? 'Exhaust' : '', d.aoe ? 'ALL enemies' : ''].filter(Boolean).join(' · ');
  return `<div class="${cls}" ${opts.attrs || ''} role="button" aria-label="${esc(d.name)}: ${esc(d.text)}">
    <div class="card-cost">${d.cost}</div>
    <div class="card-name">${esc(d.name)}</div>
    <div class="card-art">${d.icon}</div>
    <div class="card-type">${d.type.toUpperCase()} · ${d.rarity.toUpperCase()}</div>
    <div class="card-text">${esc(d.text)}</div>
    ${kw ? `<div class="card-kw">${kw}</div>` : ''}
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ''}
  </div>`;
}

const STATUS_META = {
  strength: ['💪', 'Strength', '#f2b544'], weak: ['🫠', 'Weak', '#b48ce8'],
  vulnerable: ['🎯', 'Vulnerable', '#ff7a59'], burn: ['🔥', 'Burn', '#ff9f43'],
};
export function statusChips(entity) {
  const chips = [];
  if (entity.block > 0) chips.push(`<span class="chip block-chip" title="Block">🛡️ ${entity.block}</span>`);
  for (const [k, [icon, label, color]] of Object.entries(STATUS_META)) {
    const v = entity.status?.[k] || 0;
    if (v > 0) chips.push(`<span class="chip" style="border-color:${color}" title="${label}">${icon} ${label} ${v}</span>`);
  }
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '<div class="chips empty"></div>';
}

export function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>❤️ ${hp} / ${maxHp}</span></div>`;
}

/** Intent bubble: what the enemy will do next, with exact numbers vs current player. */
export function intentHTML(enemy, player) {
  const m = enemy.intent; if (!m) return '';
  let icon = '❓', text = m.label, cls = 'intent';
  if (m.kind === 'attack' || m.kind === 'mixed') {
    const per = modifiedDamage(m.dmg, enemy, player);
    icon = '⚔️'; cls += ' intent-attack';
    text = `${per}${m.hits > 1 ? '×' + m.hits : ''} ${m.label}`;
    if (m.apply) text += ' + ' + Object.entries(m.apply).map(([k, v]) => `${STATUS_META[k][0]}${v}`).join(' ');
  } else if (m.kind === 'defend') { icon = '🛡️'; cls += ' intent-defend'; text = `${m.block} ${m.label}`; }
  else if (m.kind === 'buff') { icon = '⬆️'; cls += ' intent-buff'; text = `+${m.strength}💪 ${m.label}`; }
  else if (m.kind === 'debuff') {
    icon = '🌀'; cls += ' intent-debuff';
    text = Object.entries(m.apply).map(([k, v]) => `${STATUS_META[k][0]} ${STATUS_META[k][1]} ${v}`).join(' ') + ` · ${m.label}`;
  }
  return `<div class="${cls}" title="Intent: ${esc(text)}"><span class="intent-icon">${icon}</span> ${esc(text)}</div>`;
}

export function relicTray(relicIds) {
  if (!relicIds.length) return '<span class="relic-none">no relics yet</span>';
  return relicIds.map(id => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
}

// ---------- Code-drawn SVG creatures (ink spirits) ----------
function eyes(cx, cy, gap, r, color = '#ffe9a8', angry = true) {
  const brow = angry ? `<path d="M${cx-gap-r} ${cy-r-6} L${cx-gap+r} ${cy-r+2} M${cx+gap+r} ${cy-r-6} L${cx+gap-r} ${cy-r+2}" stroke="#14101f" stroke-width="4" stroke-linecap="round"/>` : '';
  return `${brow}<circle cx="${cx-gap}" cy="${cy}" r="${r}" fill="${color}"/><circle cx="${cx+gap}" cy="${cy}" r="${r}" fill="${color}"/>
    <circle cx="${cx-gap}" cy="${cy+1}" r="${r*0.45}" fill="#14101f"/><circle cx="${cx+gap}" cy="${cy+1}" r="${r*0.45}" fill="#14101f"/>`;
}
const ART = {
  blot: c => `<path d="M100 30 C150 30 175 80 172 125 C170 160 150 178 128 172 C118 190 96 190 86 174 C58 182 30 158 30 118 C30 70 55 30 100 30Z" fill="${c}"/><path d="M45 60 q10 -18 26 -12 M150 55 q14 -10 20 6" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>${eyes(100,105,30,13)}<path d="M78 145 q22 14 44 0" stroke="#14101f" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="62" cy="132" r="7" fill="#ff8fab" opacity=".7"/><circle cx="140" cy="132" r="7" fill="#ff8fab" opacity=".7"/>`,
  moth: c => `<ellipse cx="48" cy="95" rx="38" ry="60" fill="${c}" opacity=".75" transform="rotate(-24 48 95)"/><ellipse cx="152" cy="95" rx="38" ry="60" fill="${c}" opacity=".75" transform="rotate(24 152 95)"/><circle cx="38" cy="80" r="11" fill="#ffe9a8"/><circle cx="162" cy="80" r="11" fill="#ffe9a8"/><ellipse cx="100" cy="110" rx="34" ry="62" fill="${c}"/><path d="M84 52 q-16 -30 -36 -34 M116 52 q16 -30 36 -34" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="46" cy="16" r="7" fill="#f2b544"/><circle cx="154" cy="16" r="7" fill="#f2b544"/>${eyes(100,88,15,9)}<path d="M88 122 q12 8 24 0" stroke="#14101f" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  scribe: c => `<path d="M100 22 L138 70 L132 178 L68 178 L62 70Z" fill="${c}"/><path d="M62 70 L100 22 L138 70 L100 88Z" fill="#241a3d"/><circle cx="100" cy="92" r="30" fill="#e8dcc4"/>${eyes(100,90,13,7,'#fff')}<path d="M86 112 q14 8 28 0" stroke="#14101f" stroke-width="4" fill="none"/><path d="M132 110 L178 52 L186 96 L146 132Z" fill="#f2b544"/><path d="M178 52 L168 92" stroke="#14101f" stroke-width="3"/><rect x="52" y="128" width="44" height="34" rx="4" fill="#8a4b2d" transform="rotate(-8 74 145)"/><rect x="58" y="134" width="32" height="22" fill="#f4ead2" transform="rotate(-8 74 145)"/>`,
  jelly: c => `<path d="M35 105 C35 45 65 22 100 22 C135 22 165 45 165 105 C150 92 138 108 124 96 C110 108 96 92 82 104 C66 92 50 110 35 105Z" fill="${c}" opacity=".92"/><path d="M55 108 q-8 34 4 58 M85 112 q-4 36 6 60 M115 112 q4 36 -6 60 M145 108 q8 34 -4 58" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M70 40 l-8 18 h12 l-10 20" stroke="#ffe9a8" stroke-width="5" fill="none" stroke-linejoin="round"/>${eyes(100,78,26,11)}<ellipse cx="100" cy="104" rx="10" ry="6" fill="#14101f"/>`,
  knight: c => `<path d="M55 178 L62 92 L100 66 L138 92 L145 178Z" fill="${c}"/><path d="M100 14 L132 40 L128 84 L72 84 L68 40Z" fill="#3a3f5c"/><path d="M100 14 L100 84" stroke="#f2b544" stroke-width="5"/><rect x="78" y="52" width="44" height="10" rx="5" fill="#14101f"/><circle cx="90" cy="57" r="3.5" fill="#ff4d6d"/><circle cx="110" cy="57" r="3.5" fill="#ff4d6d"/><path d="M100 14 q26 -14 34 8 q-20 2 -34 -8" fill="#e0655a"/><path d="M140 96 L182 40 L190 48 L156 116Z" fill="#cfd8e6"/><path d="M30 100 L66 88 L66 150 L48 168 L30 150Z" fill="#5b4a8a" stroke="#f2b544" stroke-width="4"/><text x="48" y="132" font-size="26" text-anchor="middle">✒</text>`,
  wraith: c => `<path d="M100 18 C142 18 160 58 158 104 L150 178 L128 152 L106 182 L86 152 L64 180 L52 148 L42 104 C40 56 60 18 100 18Z" fill="${c}" opacity=".9"/><ellipse cx="100" cy="82" rx="34" ry="40" fill="#171126"/>${eyes(100,78,16,8,'#9be8ff',false)}<ellipse cx="100" cy="108" rx="9" ry="14" fill="#0a0616"/><path d="M48 96 q-26 10 -30 34 M152 96 q26 10 30 34" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
  golem: c => `<rect x="48" y="70" width="104" height="108" rx="14" fill="${c}"/><rect x="66" y="26" width="68" height="52" rx="10" fill="${c}"/><rect x="20" y="82" width="34" height="84" rx="14" fill="${c}"/><rect x="146" y="82" width="34" height="84" rx="14" fill="${c}"/><path d="M48 104 h104 M48 140 h104 M84 70 v108 M120 70 v108" stroke="#241a3d" stroke-width="5" opacity=".55"/>${eyes(100,52,18,7,'#ffb347')}<rect x="84" y="118" width="32" height="42" rx="3" fill="#f2b544"/><path d="M92 128 h16 M92 138 h16 M92 148 h10" stroke="#7a4a12" stroke-width="3"/>`,
  serpent: c => `<path d="M40 172 C40 120 160 138 158 92 C156 52 96 66 92 34" stroke="${c}" stroke-width="34" fill="none" stroke-linecap="round"/><path d="M40 172 C40 120 160 138 158 92" stroke="#f2b544" stroke-width="4" fill="none" stroke-dasharray="3 14" stroke-linecap="round"/><ellipse cx="92" cy="30" rx="30" ry="22" fill="${c}"/><path d="M70 16 l-10 -14 M92 10 l0 -16 M114 16 l10 -14" stroke="#f2b544" stroke-width="5" stroke-linecap="round"/>${eyes(92,30,13,6.5,'#fff')}<path d="M118 38 q18 2 26 -6 M144 32 l8 -6 M144 32 l10 2" stroke="#ff4d6d" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  librarian: c => `<path d="M100 30 C146 30 164 76 160 178 L40 178 C36 76 54 30 100 30Z" fill="${c}"/><path d="M40 150 q30 -16 60 0 q30 -16 60 0 l0 28 l-120 0Z" fill="#2e7f9e" opacity=".8"/><ellipse cx="100" cy="84" rx="32" ry="38" fill="#cfe8dd"/>${eyes(100,80,14,7,'#fff',false)}<path d="M86 106 q14 -8 28 0" stroke="#14101f" stroke-width="4" fill="none"/><path d="M64 44 q36 -22 72 0 l-6 14 q-30 -16 -60 0Z" fill="#1d3550"/><rect x="128" y="118" width="46" height="36" rx="4" fill="#2e7f9e" transform="rotate(10 151 136)"/><path d="M40 178 q10 -12 20 0 q10 -12 20 0 q10 -12 20 0 q10 -12 20 0 q10 -12 20 0 q10 -12 20 0" stroke="#7fd4e8" stroke-width="5" fill="none"/>`,
  twin: c => `<path d="M62 26 C96 26 104 70 88 108 C76 136 84 158 62 180 C42 156 50 132 38 104 C24 70 32 26 62 26Z" fill="${c}"/><path d="M140 26 C174 26 182 70 166 108 C154 136 162 158 140 180 C120 156 128 132 116 104 C102 70 110 26 140 26Z" fill="#3fd0c9" opacity=".85"/>${eyes(62,74,14,7)}${eyes(140,74,14,7)}<path d="M48 104 q14 10 28 0 M126 104 q14 10 28 0" stroke="#14101f" stroke-width="4" fill="none"/>`,
  boss: c => `<path d="M100 44 C156 44 178 96 172 178 L28 178 C22 96 44 44 100 44Z" fill="${c}"/><path d="M58 52 L70 12 L92 40 L104 6 L118 40 L138 14 L144 54 Q100 36 58 52Z" fill="#f2b544" stroke="#a8741a" stroke-width="3"/><circle cx="104" cy="34" r="7" fill="#ff4d6d"/>${eyes(100,104,30,12,'#ffd166')}<path d="M70 146 q30 -16 60 0 l-8 14 q-22 -10 -44 0Z" fill="#14101f"/><path d="M28 140 q18 -14 36 0 q18 -14 36 0 q18 -14 36 0 q18 -14 36 0" stroke="#7fd4e8" stroke-width="6" fill="none"/>`,
  boss2: c => `<path d="M100 16 C122 52 162 66 164 118 C166 162 136 186 100 186 C64 186 34 162 36 118 C38 78 66 62 76 34 C84 56 96 60 100 44 C106 30 98 24 100 16Z" fill="${c}"/><path d="M100 70 C116 94 134 104 132 134 C130 160 116 172 100 172 C84 172 70 160 68 134 C66 106 86 94 100 70Z" fill="#ffb347"/>${eyes(100,118,24,10,'#fff3d6')}<path d="M76 152 q24 14 48 0" stroke="#5c1a08" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  boss3: c => `<path d="M30 84 C20 44 58 20 92 34 C104 12 140 12 154 36 C184 44 188 82 168 100 L34 100 C30 96 31 90 30 84Z" fill="${c}"/><path d="M104 96 L76 148 h20 L82 192 L132 128 h-22 L126 96Z" fill="#ffe14d" stroke="#c9a227" stroke-width="3" stroke-linejoin="round"/>${eyes(96,64,30,11,'#ffe14d')}<path d="M40 118 q-6 26 4 44 M164 118 q6 26 -4 44" stroke="#7fd4e8" stroke-width="6" fill="none" stroke-linecap="round"/>`,
};
const ART_COLORS = { blot:'#6d4fa1', moth:'#8a5fb0', scribe:'#4a3a75', jelly:'#2e8fb0', knight:'#4c4470', wraith:'#5a4a8f', golem:'#6b5a4a', serpent:'#2f9e7e', librarian:'#3a6b8a', twin:'#7a4fa3', boss:'#3d5a99', boss2:'#c7502b', boss3:'#3a3f6b' };
export function enemySVG(art) {
  const draw = ART[art] || ART.blot;
  return `<svg viewBox="0 0 200 200" class="creature-svg" aria-hidden="true"><ellipse cx="100" cy="186" rx="62" ry="10" fill="#000" opacity=".35"/>${draw(ART_COLORS[art] || '#6d4fa1')}</svg>`;
}
export function playerSVG() {
  return `<svg viewBox="0 0 200 200" class="creature-svg" aria-hidden="true">
    <ellipse cx="100" cy="188" rx="52" ry="9" fill="#000" opacity=".35"/>
    <path d="M100 58 L140 84 L146 182 L54 182 L60 84Z" fill="#1f6f6b"/>
    <path d="M60 84 L100 58 L140 84 L128 104 L100 88 L72 104Z" fill="#f2b544"/>
    <circle cx="100" cy="52" r="27" fill="#f0c8a0"/>
    <path d="M58 44 Q100 8 142 44 L150 34 Q100 -6 50 34Z" fill="#2b2350"/>
    <rect x="52" y="40" width="96" height="10" rx="5" fill="#2b2350"/>
    <path d="M126 30 q22 -14 30 4 q-16 8 -30 -4" fill="#3fd0c9"/>
    <circle cx="90" cy="54" r="4" fill="#14101f"/><circle cx="110" cy="54" r="4" fill="#14101f"/>
    <path d="M90 68 q10 7 20 0" stroke="#14101f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="79" cy="63" r="5" fill="#ff8fab" opacity=".8"/><circle cx="121" cy="63" r="5" fill="#ff8fab" opacity=".8"/>
    <path d="M138 104 L176 74 L184 84 L152 124Z" fill="#f0c8a0"/>
    <path d="M168 46 L190 92 L172 98 L156 58Z" fill="#ffe14d"/>
    <path d="M56 112 L100 98 L100 146 L56 158Z" fill="#7a2e4d"/><path d="M144 112 L100 98 L100 146 L144 158Z" fill="#93395e"/>
    <path d="M62 116 L94 106 L94 140 L62 150Z" fill="#f7efdb"/><path d="M138 116 L106 106 L106 140 L138 150Z" fill="#f7efdb"/>
    <path d="M68 122 l20 -6 M68 132 l20 -6 M112 116 l20 6 M112 126 l20 6" stroke="#8a7a5a" stroke-width="2.5"/>
    <text x="100" y="176" font-size="17" text-anchor="middle">⚡</text>
  </svg>`;
}
