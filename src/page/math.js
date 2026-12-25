'use strict';
globalThis.FourSeasons ??= {};

FourSeasons.math = {
  TAU: Math.PI * 2,

  // turning by this much each time spreads points evenly over a disc
  GOLDEN_ANGLE: 2.39996,

  clamp: (value, min, max) => Math.max(min, Math.min(max, value)),

  randomBetween: (min, max) => min + Math.random() * (max - min),
  // from minus half the spread to plus half of it
  randomAround: (spread) => (Math.random() - 0.5) * spread,
  randomAngle: () => Math.random() * Math.PI * 2,
  randomInt: (count) => Math.floor(Math.random() * count),

  // a number from 0 to 1 that is always the same for the same seed
  // lets a drawing look random without changing every frame
  steadyRandom(seed) {
    const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
    return value - Math.floor(value);
  },

  // wraps around, so any number picks something
  pick: (list, index) => list[Math.abs(Math.floor(index)) % list.length],
};
