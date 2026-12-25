'use strict';

// starts and stops Four Seasons, and runs every frame
// loaded last, after all the other files listed in manifest.json
(() => {
  const { state, canvas, DEFAULT_SETTINGS, sites, drawPage } = FourSeasons;
  const { grounds, placeGround } = FourSeasons.ground;
  const { isDialogOpen, scanPage, resizeCanvas } = FourSeasons.layout;
  const { moveBalls } = FourSeasons.balls;
  const { crumbleAll, updateCrumbs } = FourSeasons.crumbs;
  const { listenForPointer, release } = FourSeasons.pointer;
  const { updateSeason, updateWeather } = FourSeasons.weather;
  const { checkHolidaysSoon, updateHolidayThings } = FourSeasons.holidayThings;
  const [boxTop, floor] = grounds;

  // balls move in fixed steps, so they behave the same on slow and fast screens
  const PHYSICS_STEP = 1 / 120;
  const SCAN_EVERY_MS = 500;
  const CHECK_EVERY_MS = 300;

  let lastFrameAt = 0;
  let physicsTime = 0;

  const site = sites.find((candidate) => candidate.hosts.includes(location.hostname));
  if (!site || window.fourSeasonsRunning) return;
  window.fourSeasonsRunning = true;

  function shouldRun() {
    const path = location.pathname;
    const isWantedPage = site.newChatPath.test(path) || (state.settings.chats && site.chatPath.test(path));
    return state.settings.on && !document.hidden && isWantedPage && !isDialogOpen();
  }

  // follows the page every frame, because the message box moves and grows as you type
  function updateGrounds(now) {
    if (now > state.nextScanAt || (state.messageBox && !state.messageBox.isConnected)) {
      scanPage();
      state.nextScanAt = now + SCAN_EVERY_MS;
    }
    const box = state.messageBox?.getBoundingClientRect();
    if (box?.width) {
      const inset = state.messageBoxInset;
      placeGround(boxTop, box.left + inset, box.right - inset, box.top + 1);
    } else {
      boxTop.isReady = false;
    }
    placeGround(floor, state.sidebarRight, state.width, state.height);
  }

  function runFrame(now) {
    if (!state.isRunning) return;
    if (!shouldRun()) return stop();
    updateGrounds(now);

    // capped, so nothing jumps after the tab was asleep
    const dt = Math.min(0.05, (now - lastFrameAt) / 1000 || 0);
    lastFrameAt = now;
    physicsTime += dt;
    while (physicsTime >= PHYSICS_STEP) {
      moveBalls(PHYSICS_STEP);
      physicsTime -= PHYSICS_STEP;
    }

    updateSeason();
    updateCrumbs(dt);
    updateWeather(dt);
    updateHolidayThings(dt);
    drawPage(dt);
    requestAnimationFrame(runFrame);
  }

  function start() {
    state.isRunning = true;
    (document.body || document.documentElement).appendChild(canvas);
    resizeCanvas();
    lastFrameAt = performance.now();
    physicsTime = 0;
    requestAnimationFrame(runFrame);
  }

  function stop() {
    release();
    state.isRunning = false;
    state.isBlockingClicks = false;
    document.documentElement.classList.remove('four-seasons-can-grab', 'four-seasons-holding');
    canvas.remove();
  }

  // these sites change page without reloading, so nothing tells us when to start or stop
  function checkPage() {
    if (state.isRunning !== shouldRun()) {
      if (state.isRunning) stop();
      else start();
    } else if (state.isRunning && !canvas.isConnected) {
      document.body.appendChild(canvas);
    }
  }

  function onSettingsChanged(changes) {
    for (const key in changes) {
      if (key in state.settings) state.settings[key] = changes[key].newValue ?? DEFAULT_SETTINGS[key];
    }
    if (changes.holiday || changes.celebrate) checkHolidaysSoon();
    if (changes.clearedAt) crumbleAll();
  }

  listenForPointer();
  addEventListener('resize', () => {
    if (state.isRunning) resizeCanvas();
  });
  setInterval(checkPage, CHECK_EVERY_MS);

  chrome.storage.local.get(DEFAULT_SETTINGS, (saved) => {
    state.settings = { ...DEFAULT_SETTINGS, ...saved };
  });
  chrome.storage.onChanged.addListener(onSettingsChanged);
})();
