// Pure combat math + seeded RNG (importable in Node for logic tests).
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seed) {
  let a = hashSeed(seed) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
/** Damage after Strength / Weak (attacker) and Vulnerable (defender), rounded down, min 0. */
export function modifiedDamage(base, attacker, defender) {
  let dmg = base + (attacker?.status?.strength || 0);
  if (attacker?.status?.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender?.status?.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}
/** Apply damage through Block. Mutates target {hp, block}; returns {dealt, blocked}. */
export function applyDamage(target, amount) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const dealt = amount - blocked;
  target.hp = Math.max(0, target.hp - dealt);
  return { dealt, blocked };
}
export function decayStatuses(entity) {
  for (const k of ['weak', 'vulnerable']) if (entity.status[k] > 0) entity.status[k]--;
}
