// Pepper's Great Escape — the seeded random number source. One job: give the
// world a deterministic stream of numbers so a seed always builds the same run
// (the screenshot scenes and the playtests depend on it).

/**
 * A mulberry32 generator: small, fast, and fully determined by its seed.
 * Returns an object with next() in [0, 1), range(a, b), int(a, b) and pick().
 */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A float in [a, b). */
    range: (a, b) => a + (b - a) * next(),
    /** An integer in [a, b]. */
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    /** One element of an array, uniformly. */
    pick: (items) => items[Math.floor(next() * items.length)],
  };
}
