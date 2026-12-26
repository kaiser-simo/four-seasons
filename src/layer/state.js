'use strict';
globalThis.FourSeasons ??= {};

// the canvas and everything that changes while it runs
// the other files in this folder all share this one state object
(() => {
  const canvas = document.createElement('canvas');
  document.body.appendChild(canvas);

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
    // seconds, starts at a random point so the wind isn't the same on every page
    clock: Math.random() * 60,

    // the page, as the page part last told us, see page/main.js
    width: 0,
    height: 0,
    pixelRatio: 1,
    isDark: true,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
    // left, top, width, height, corner radius, and how far the pile stays away from the ends
    messageBox: null,
    sidebarRight: 0,
    // left, top, width and height of every line of text, one after another
    textLines: [],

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
    // the pointer while it holds a ball
    pointer: { x: 0, y: 0 },

    // holidays
    holidays: [],
    holidayPictures: [],
    powderClouds: [],
    // what scenes remember between frames, emptied when the holidays change
    holidayMemory: {},
  };
})();
