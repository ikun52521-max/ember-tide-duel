// Ember & Tide — Lantern Duel: seeded randomness.
//
// The fight must play the same way every time it is run from the same
// starting state, so anything random (sparks, drifting embers, the odd
// idle sway) comes from a small seeded generator, never Math.random.
// mulberry32 is tiny, fast and deterministic across engines.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fresh generator for each match, so two matches from the title screen
// drift apart the same way every time.
export const MATCH_SEED = 20261129;

export function makeMatchRng() {
  return mulberry32(MATCH_SEED);
}

// Pick one of an array's items with the given generator.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// A number in [min, max) from the given generator.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
