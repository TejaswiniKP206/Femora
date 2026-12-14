/**
 * Deterministic pseudo-random helpers for the demo fixtures.
 *
 * The demo dataset must be identical on every request and every session, so
 * every value is derived from a fixed seed (mulberry32). Nothing here reads
 * the clock, `Math.random` or the database.
 */

/** Small, fast, deterministic 32-bit PRNG. Returns a function producing [0, 1). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] inclusive. */
export const intBetween = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

/** True with probability p. */
export const chance = (rng, p) => rng() < p;

/** Uniform pick from an array. */
export const pick = (rng, items) => items[Math.floor(rng() * items.length)];

/** Pick from `[[value, weight], ...]`. Weights need not sum to 1. */
export function pickWeighted(rng, entries) {
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

/** Shape a record with a stable, readable id. */
export const demoId = (kind, key) => `demo-${kind}-${key}`;
