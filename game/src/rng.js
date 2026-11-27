// A small seeded random source, so the same seed always deals the same escape:
// the same hazards in the same places, the same corn, the same farmer. The game
// never reads Math.random while a run is going; every roll comes from here.

/** Mulberry32: a tiny deterministic generator with a good spread for game rolls. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + (max - min) * next();
    },
    /** An integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with the given probability. */
    chance(probability) {
      return next() < probability;
    },
    /** One element of the array, picked uniformly. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
