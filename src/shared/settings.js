'use strict';
globalThis.FourSeasons ??= {};

// every setting and what a new user starts with
// people have these keys saved in their browser, so renaming one loses their choice
FourSeasons.DEFAULT_SETTINGS = {
  on: true,
  maxR: 220,
  growth: 4,
  snowfall: 1,
  solid: true,
  chats: true,
  season: 'auto',
  rain: false,
  wind: false,
  thunder: false,
  holiday: 'auto',
  celebrate: [],
  clearedAt: 0,
};
