'use strict';
globalThis.FourSeasons ??= {};

// what each season drops and how deep it piles up
// how leaves and petals look is in draw/leaves.js
(() => {
  const { randomBetween } = FourSeasons.math;

  // pileDepth: in pixels, on the message box and on the floor (the bottom of the page)
  // areaPerFlake: square pixels of page for each falling flake, leaf or petal
  FourSeasons.SEASONS = {
    winter: {
      pileDepth: { messageBox: 9, floor: 15 },
      areaPerFlake: 11000,
      makeFlake: () => ({ size: randomBetween(0.6, 1.8), speed: randomBetween(26, 58), sway: 9 }),
    },
    spring: {
      pileDepth: { messageBox: 7, floor: 13 },
      areaPerFlake: 17000,
      makeFlake: () => ({ size: randomBetween(3.5, 6.5), speed: randomBetween(24, 46), sway: 34 }),
    },
    // only fireflies, see weather.js
    summer: {
      pileDepth: { messageBox: 0, floor: 0 },
    },
    autumn: {
      pileDepth: { messageBox: 13, floor: 27 },
      areaPerFlake: 24000,
      makeFlake: () => ({ size: randomBetween(6, 11), speed: randomBetween(38, 72), sway: 42 }),
    },
  };

  // the season to show, "auto" follows the calendar for the northern half of the world
  FourSeasons.currentSeason = (setting) => {
    if (setting !== 'auto') return setting;
    // december counts as month 0, so each season is three months in a row
    const monthsSinceDecember = (new Date().getMonth() + 1) % 12;
    return ['winter', 'spring', 'summer', 'autumn'][Math.floor(monthsSinceDecember / 3)];
  };
})();
