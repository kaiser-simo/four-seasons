'use strict';
globalThis.FourSeasons ??= {};

// the canvas over the page and everything that changes while it runs
// the other files in this folder all share this one state object
(() => {
  const canvas = document.createElement('canvas');
  canvas.id = 'four-seasons';
  canvas.setAttribute('aria-hidden', 'true');

  // a place where things settle
  // heights holds the depth of the pile, one number for every CELL_WIDTH pixels (see ground.js)
  const makeGround = (name, maxPileHeight) => ({
    name,
    maxPileHeight,
    left: 0,
    right: 0,
    top: 0,
    heights: new Float32Array(0),
    seed: Math.random() * 99,
    isReady: false,
  });

  FourSeasons.canvas = canvas;
  FourSeasons.ctx = canvas.getContext('2d');
  FourSeasons.state = {
    settings: { ...FourSeasons.DEFAULT_SETTINGS },
    isRunning: false,
    // seconds, starts at a random point so the wind isn't the same on every page
    clock: Math.random() * 60,

    // the page
    width: 0,
    height: 0,
    pixelRatio: 1,
    isDark: true,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
    messageBox: null,
    // how far the pile stays away from the ends of the message box
    messageBoxInset: 1,
    sidebarRight: 0,
    // text to keep clear, see findNearbyText in layout.js
    nearbyText: [],
    // what can hide that text, see findCovers
    covers: [],
    nextScanAt: 0,

    // where things settle: the top of the message box and the bottom of the page
    boxTop: makeGround('messageBox', 24),
    floor: makeGround('floor', 46),

    // season and weather
    season: 'winter',
    // what piles and balls are made of: the last season that wasn't summer, which has neither
    material: 'winter',
    wind: 0,
    flakes: [],
    fireflies: [],
    raindrops: [],
    splashes: [],
    lightning: null,
    nextLightningAt: 0,
    flash: 0,

    // things to play with
    balls: [],
    heldBall: null,
    crumbs: [],
    // where the mouse is, far away until it first moves
    mouse: { x: -999, y: -999 },
    // the pointer while it holds a ball, with its speed for throwing
    pointer: { x: 0, y: 0, vx: 0, vy: 0, movedAt: 0 },
    // stops the click after a grab from reaching the page
    isBlockingClicks: false,

    // holidays
    holidays: [],
    holidayPictures: [],
    powderClouds: [],
    // what scenes remember between frames, emptied when the holidays change
    holidayMemory: {},
  };
})();
