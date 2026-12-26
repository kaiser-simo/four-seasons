'use strict';
globalThis.FourSeasons ??= {};

// what the page part keeps track of, the other files in this folder share it
FourSeasons.state = {
  settings: { ...FourSeasons.DEFAULT_SETTINGS },
  isRunning: false,
  width: innerWidth,
  height: innerHeight,
  isDark: true,
  messageBox: null,
  messageBoxRadius: 0,
  // how far the pile stays away from the ends of the message box
  messageBoxInset: 1,
  sidebarRight: 0,
  // text to keep clear, see findNearbyText in layout.js
  nearbyText: [],
  // what can hide that text, see findCovers
  covers: [],
  nextScanAt: 0,
  nextTextCheckAt: 0,
  mouse: { x: -999, y: -999 },
  isHolding: false,
  // where the balls and piles are, as the layer last told us
  balls: [],
  piles: [],
};
