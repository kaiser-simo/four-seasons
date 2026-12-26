'use strict';

// starts and stops Four Seasons, and tells the layer where things are on the page
// loaded last, after all the other files listed in manifest.json
(() => {
  const { state, layer, DEFAULT_SETTINGS, sites } = FourSeasons;
  const { isDialogOpen, scanPage, continueTextSearch, findTextLines, measureMessageBox } = FourSeasons.layout;
  const { listenForPointer, showHandOn, takeShieldAway, release } = FourSeasons.pointer;

  const SCAN_EVERY_MS = 500;
  const CHECK_EVERY_MS = 300;
  const DIALOG_CHECK_EVERY_MS = 100;
  const TEXT_CHECK_EVERY_MS = 50;

  let isUnderDialog = false;
  let nextDialogCheckAt = 0;
  // what the layer already knows, to only tell it what changed
  let sentPlace = '';
  let sentLines = null;

  const site = sites.find((candidate) => candidate.hosts.includes(location.hostname));
  if (!site || window.fourSeasonsRunning) return;
  window.fourSeasonsRunning = true;

  function shouldRun() {
    const path = location.pathname;
    const isWantedPage = site.newChatPath.test(path) || (state.settings.chats && site.chatPath.test(path));
    return state.settings.on && !document.hidden && isWantedPage && !checkForDialog();
  }

  // looks only now and then, because asking the page on every frame is slow
  function checkForDialog() {
    const now = performance.now();
    if (now >= nextDialogCheckAt) {
      isUnderDialog = isDialogOpen();
      nextDialogCheckAt = now + DIALOG_CHECK_EVERY_MS;
    }
    return isUnderDialog;
  }

  // the message box moves and grows as you type, so this is asked on every frame
  function sendPlace() {
    const { sidebarRight, isDark, mouse } = state;
    const place = { box: measureMessageBox(), sidebarRight, isDark, mouse };
    const text = JSON.stringify(place);
    if (text === sentPlace) return;
    sentPlace = text;
    layer.tell({ place });
  }

  // finding the text is the slowest part, and it mostly stays where it is
  function sendTextLines() {
    const now = performance.now();
    if (now < state.nextTextCheckAt) return;
    const lines = findTextLines();
    // the slower the computer, the less often, so it never takes more than a small part of the time
    state.nextTextCheckAt = now + Math.max(TEXT_CHECK_EVERY_MS, (performance.now() - now) * 25);
    if (lines.length === sentLines?.length && lines.every((value, i) => value === sentLines[i])) return;
    sentLines = lines;
    layer.tell({ lines });
  }

  function runFrame(now) {
    if (!state.isRunning) return;
    if (!shouldRun()) return stop();
    if (now > state.nextScanAt || (state.messageBox && !state.messageBox.isConnected)) {
      scanPage();
      state.nextScanAt = now + SCAN_EVERY_MS;
    }
    continueTextSearch();
    sendPlace();
    sendTextLines();
    requestAnimationFrame(runFrame);
  }

  // forgets what was sent, so the layer gets everything again
  function lookAgain() {
    state.width = innerWidth;
    state.height = innerHeight;
    state.nextScanAt = 0;
    state.nextTextCheckAt = 0;
    sentPlace = '';
    sentLines = null;
  }

  function start() {
    state.isRunning = true;
    lookAgain();
    layer.show();
    requestAnimationFrame(runFrame);
  }

  function stop() {
    release();
    showHandOn(null);
    state.isRunning = false;
    layer.hide();
  }

  // these sites change page without reloading, so nothing tells us when to start or stop
  function checkPage() {
    if (state.isRunning !== shouldRun()) {
      if (state.isRunning) stop();
      else start();
    } else if (state.isRunning && !layer.frame.isConnected) {
      layer.show();
    }
  }

  function onSettingsChanged(changes) {
    for (const key in changes) {
      if (key in state.settings) state.settings[key] = changes[key].newValue ?? DEFAULT_SETTINGS[key];
    }
  }

  layer.listen({
    onReady() {
      lookAgain();
      layer.tell({ isRunning: state.isRunning });
    },
    onDropped: takeShieldAway,
  });
  listenForPointer();
  addEventListener('resize', lookAgain);
  // text that scrolls has to be found again for the next frame
  addEventListener('scroll', () => (state.nextTextCheckAt = 0), { capture: true, passive: true });
  setInterval(checkPage, CHECK_EVERY_MS);

  chrome.storage.local.get(DEFAULT_SETTINGS, (saved) => {
    state.settings = { ...DEFAULT_SETTINGS, ...saved };
  });
  chrome.storage.onChanged.addListener(onSettingsChanged);
})();
