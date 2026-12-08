// A small seeded RNG (mulberry32) so a match staged for a screenshot is the
// same every time it is staged. The game never reads Math.random for play.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable pick from an array, using the seeded RNG. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
