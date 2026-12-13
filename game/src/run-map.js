// Branching run map: 3 acts x 8 floors. Floor 8 is the act boss; every node links
// forward to 1-2 nodes on the next floor, so a path to the boss always exists.
export const NODE_META = {
  battle: { icon:'⚔️', label:'Battle', color:'#e0655a' },
  elite:  { icon:'👑', label:'Elite', color:'#f2b544' },
  rest:   { icon:'🏕️', label:'Rest', color:'#5ec8a0' },
  shop:   { icon:'🛒', label:'Shop', color:'#e8c95a' },
  event:  { icon:'❓', label:'Event', color:'#b48ce8' },
  boss:   { icon:'💀', label:'BOSS', color:'#ff4d6d' },
};
export function generateActMap(rng, act) {
  const FLOORS = 8;
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    if (f === FLOORS - 1) { floors.push([{ id:`a${act}f${f}n0`, floor:f, type:'boss', next:[] }]); continue; }
    const count = f === 0 ? 3 : 3 + Math.floor(rng() * 2); // 3-4 nodes per floor
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let type = 'battle';
      const roll = rng();
      if (f === 0) type = 'battle';
      else if (f === FLOORS - 2) type = roll < 0.6 ? 'rest' : 'shop'; // breather before boss
      else if (roll < 0.52) type = 'battle';
      else if (roll < 0.64) type = 'elite';
      else if (roll < 0.76) type = 'event';
      else if (roll < 0.88) type = 'rest';
      else type = 'shop';
      nodes.push({ id:`a${act}f${f}n${i}`, floor:f, type, next:[] });
    }
    // Guarantee variety mid-act: one elite + one event somewhere on floors 2..5.
    if (f === 3 && !nodes.some(n => n.type === 'elite')) nodes[0].type = 'elite';
    if (f === 4 && !nodes.some(n => n.type === 'event')) nodes[nodes.length - 1].type = 'event';
    floors.push(nodes);
  }
  // Link each node to 1-2 nearest nodes on the next floor; then fix orphans so
  // every node is reachable and every node can reach the boss.
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    cur.forEach((node, i) => {
      const pos = cur.length === 1 ? 0.5 : i / (cur.length - 1);
      const sorted = nxt.map((n, j) => ({ n, d: Math.abs((nxt.length === 1 ? 0.5 : j / (nxt.length - 1)) - pos) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(sorted[0].n.id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].n.id);
    });
    nxt.forEach(n => {
      if (!cur.some(c => c.next.includes(n.id))) {
        const donor = cur[Math.floor(rng() * cur.length)];
        donor.next.push(n.id);
      }
    });
  }
  return floors;
}
export function nodeById(floors, id) {
  for (const floor of floors) for (const n of floor) if (n.id === id) return n;
  return null;
}
/** BFS check used by tests: can every floor-0 node reach the boss? */
export function allPathsReachBoss(floors) {
  const boss = floors[floors.length - 1][0];
  return floors[0].every(start => {
    const seen = new Set([start.id]); const queue = [start];
    while (queue.length) {
      const n = queue.shift();
      if (n.id === boss.id) return true;
      for (const id of n.next) if (!seen.has(id)) { seen.add(id); queue.push(nodeById(floors, id)); }
    }
    return false;
  });
}
