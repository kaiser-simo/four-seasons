'use strict';

// moves and draws everything, in a page of its own that lies over the chat
// the page part tells it where things are and what the mouse does, see page/main.js
(() => {
  const { state, ctx, DEFAULT_SETTINGS, drawPage } = FourSeasons;
  const { clamp } = FourSeasons.math;
  const { grounds, placeGround } = FourSeasons.ground;
  const { resizeCanvas } = FourSeasons.view;
  const { makeBall, moveBalls } = FourSeasons.balls;
  const { crumble, crumbleAll, updateCrumbs } = FourSeasons.crumbs;
  const { updateSeason, updateWeather } = FourSeasons.weather;
  const { checkHolidaysSoon, updateHolidayThings } = FourSeasons.holidayThings;
  const [boxTop, floor] = grounds;

  // balls move in fixed steps, so they behave the same on slow and fast screens
  const PHYSICS_STEP = 1 / 120;
  const MAX_THROW_SPEED = 2600;
  // drawing over the whole page keeps the graphics card busy, so calm things are drawn less often
  // a bit less than a frame at 60 per second, so slower screens never skip one
  const CALM_FRAME_MS = 15;
  const SEND_THINGS_EVERY_MS = 25;

  let port = null;
  let isRunning = false;
  let hasPlace = false;
  let lastFrameAt = 0;
  let nextFrameAt = 0;
  let physicsTime = 0;
  let isPageReady = true;
  let nextSendAt = 0;
  let wasHolding = false;

  function updateGrounds() {
    const box = state.messageBox;
    if (box) placeGround(boxTop, box.left + box.inset, box.left + box.width - box.inset, box.top + 1);
    else boxTop.isReady = false;
    placeGround(floor, state.sidebarRight, state.width, state.height);
  }

  // moving balls get every frame, or they look jumpy
  function isLively() {
    const isMoving = (ball) => !ball.parent && Math.abs(ball.vx) + Math.abs(ball.vy) > 30;
    return state.heldBall || state.balls.some(isMoving);
  }

  // the page part needs to know what is where, to see what the mouse can grab
  function sendThings(now) {
    if (wasHolding && !state.heldBall) port.postMessage({ dropped: true });
    wasHolding = !!state.heldBall;
    if (!isPageReady || now < nextSendAt) return;
    isPageReady = false;
    nextSendAt = now + SEND_THINGS_EVERY_MS;
    port.postMessage({
      balls: state.balls.map(({ id, x, y, radius }) => ({ id, x, y, radius })),
      piles: grounds
        .filter((ground) => ground.isReady)
        .map(({ left, right, top, heights }) => ({ left, right, top, heights })),
    });
  }

  function runFrame(now) {
    if (!isRunning) return;
    requestAnimationFrame(runFrame);
    if (!hasPlace || (now < nextFrameAt && !isLively())) return;
    nextFrameAt = now + CALM_FRAME_MS;
    updateGrounds();

    // capped, so nothing jumps after the tab was asleep
    const dt = Math.min(0.07, (now - lastFrameAt) / 1000 || 0);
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
    sendThings(now);
  }

  function setRunning(shouldRun) {
    if (shouldRun === isRunning) return;
    isRunning = shouldRun;
    if (!isRunning) return ctx.clearRect(0, 0, state.width, state.height);
    lastFrameAt = performance.now();
    physicsTime = 0;
    requestAnimationFrame(runFrame);
  }

  function grab(id, x, y, pileTop) {
    let ball = state.balls.find((other) => other.id === id);
    if (ball) {
      ball.grabOffset = { x: ball.x - x, y: ball.y - y };
    } else if (pileTop !== undefined) {
      ball = makeBall(x, pileTop - 6);
      ball.id = id;
      state.balls.push(ball);
    } else {
      // it broke before the page part heard about it
      port.postMessage({ dropped: true });
      return;
    }
    ball.parent = null;
    state.pointer = { x, y };
    state.heldBall = ball;
    wasHolding = true;
  }

  function letGo({ vx, vy }) {
    if (!state.heldBall) return;
    state.heldBall.vx = clamp(vx, -MAX_THROW_SPEED, MAX_THROW_SPEED);
    state.heldBall.vy = clamp(vy, -MAX_THROW_SPEED, MAX_THROW_SPEED);
    state.heldBall = null;
    wasHolding = false;
  }

  function onMessage({ data }) {
    if (data.isRunning !== undefined) setRunning(data.isRunning);
    if (data.gotThings) isPageReady = true;
    if (data.lines) state.textLines = data.lines;
    if (data.pointer) state.pointer = data.pointer;
    if (data.grab !== undefined) grab(data.grab, data.x, data.y, data.pileTop);
    if (data.letGo) letGo(data.letGo);
    if (data.crumble !== undefined) {
      const ball = state.balls.find((other) => other.id === data.crumble);
      if (ball) crumble(ball);
    }
    if (data.place) {
      const { box, sidebarRight, isDark, mouse } = data.place;
      Object.assign(state, { messageBox: box, sidebarRight, isDark, mouse });
      hasPlace = true;
    }
  }

  function onSettingsChanged(changes) {
    for (const key in changes) {
      if (key in state.settings) state.settings[key] = changes[key].newValue ?? DEFAULT_SETTINGS[key];
    }
    if (changes.holiday || changes.celebrate) checkHolidaysSoon();
    if (changes.clearedAt) crumbleAll();
  }

  resizeCanvas();
  addEventListener('resize', resizeCanvas);
  addEventListener('message', ({ source, ports }) => {
    if (source !== parent || !ports.length) return;
    port = ports[0];
    port.onmessage = onMessage;
  });
  chrome.storage.local.get(DEFAULT_SETTINGS, (saved) => {
    state.settings = { ...DEFAULT_SETTINGS, ...saved };
  });
  chrome.storage.onChanged.addListener(onSettingsChanged);
})();
