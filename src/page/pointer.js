'use strict';
globalThis.FourSeasons ??= {};

// grabbing, rolling, throwing and smashing with the mouse or a finger
// listeners run before the page's own, so a grab never clicks what is underneath
FourSeasons.pointer = (() => {
  const { state } = FourSeasons;
  const { clamp } = FourSeasons.math;
  const { grounds, heightAt } = FourSeasons.ground;
  const { makeBall } = FourSeasons.balls;
  const { crumble } = FourSeasons.crumbs;
  const { pointer } = state;
  const rootClasses = document.documentElement.classList;

  const MAX_BALLS = 40;
  const MAX_THROW_SPEED = 2600;
  const DOUBLE_PRESS_MS = 400;
  // things on the page that must stay clickable, even under a ball
  const CONTROLS = [
    'button',
    'a',
    'input',
    'textarea',
    'select',
    '[contenteditable="true"]',
    '[role="button"]',
    '[role="menuitem"]',
    '[role="option"]',
    '[role="dialog"]',
    '[role="menu"]',
  ].join();

  let lastPress = { ball: null, time: 0, x: 0, y: 0 };
  let blockDoubleClickUntil = 0;

  function findBallAt(x, y) {
    return state.balls.findLast((ball) => Math.hypot(x - ball.x, y - ball.y) <= Math.max(ball.radius, 12));
  }

  function findPileAt(x, y) {
    return grounds.find((ground) => {
      if (!ground.isReady || x < ground.left || x > ground.right) return false;
      const height = heightAt(ground, x);
      return height > 1.5 && y > ground.top - height - 6 && y < ground.top + 3;
    });
  }

  // what the pointer can grab: a ball, a pile to roll a new one from, or null
  function findGrabbable(event) {
    if (!state.isRunning) return null;
    if (event.target instanceof Element && event.target.closest(CONTROLS)) return null;
    const ball = findBallAt(event.clientX, event.clientY);
    if (ball) return { ball };
    const pile = findPileAt(event.clientX, event.clientY);
    return pile ? { pile } : null;
  }

  function hideFromPage(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function isDoublePress(ball, event, now) {
    const moved = Math.hypot(event.clientX - lastPress.x, event.clientY - lastPress.y);
    return ball && ball === lastPress.ball && now - lastPress.time < DOUBLE_PRESS_MS && moved < 14;
  }

  function onPointerDown(event) {
    state.isBlockingClicks = false;
    if (event.button !== 0 || !event.isPrimary) return;
    const target = findGrabbable(event);
    if (!target) return;

    const now = performance.now();
    if (isDoublePress(target.ball, event, now)) {
      lastPress.ball = null;
      state.isBlockingClicks = true;
      blockDoubleClickUntil = now + 600;
      crumble(target.ball);
      hideFromPage(event);
      return;
    }

    let ball = target.ball;
    if (ball) {
      ball.grabOffset = { x: ball.x - event.clientX, y: ball.y - event.clientY };
    } else {
      if (state.balls.length >= MAX_BALLS) return;
      ball = makeBall(event.clientX, target.pile.top - 6);
      state.balls.push(ball);
    }
    ball.parent = null;

    Object.assign(pointer, { x: event.clientX, y: event.clientY, vx: 0, vy: 0, movedAt: now });
    lastPress = { ball, time: now, x: event.clientX, y: event.clientY };
    state.heldBall = ball;
    state.isBlockingClicks = true;
    rootClasses.add('four-seasons-holding');
    hideFromPage(event);
  }

  function trackPointer(event) {
    const now = performance.now();
    const seconds = Math.max(4, now - pointer.movedAt) / 1000;
    // smoothed, so one jumpy move doesn't decide the whole throw
    pointer.vx = pointer.vx * 0.6 + ((event.clientX - pointer.x) / seconds) * 0.4;
    pointer.vy = pointer.vy * 0.6 + ((event.clientY - pointer.y) / seconds) * 0.4;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.movedAt = now;
  }

  function onPointerMove(event) {
    state.mouse.x = event.clientX;
    state.mouse.y = event.clientY;
    if (state.heldBall) {
      trackPointer(event);
      hideFromPage(event);
      return;
    }
    rootClasses.toggle('four-seasons-can-grab', !!findGrabbable(event));
  }

  // lets go of the held ball: throws it, or drops it if the pointer was held still
  function release() {
    if (!state.heldBall) return;
    const wasStill = performance.now() - pointer.movedAt > 90;
    state.heldBall.vx = wasStill ? 0 : clamp(pointer.vx, -MAX_THROW_SPEED, MAX_THROW_SPEED);
    state.heldBall.vy = wasStill ? 0 : clamp(pointer.vy, -MAX_THROW_SPEED, MAX_THROW_SPEED);
    state.heldBall = null;
    rootClasses.remove('four-seasons-holding');
  }

  function onPointerUp(event) {
    if (state.heldBall) hideFromPage(event);
    release();
  }

  function onMouseEvent(event) {
    if (!state.isBlockingClicks) return;
    hideFromPage(event);
    // the click is the last event of a press
    if (event.type === 'click') state.isBlockingClicks = false;
  }

  function onDoubleClick(event) {
    if (performance.now() < blockDoubleClickUntil) hideFromPage(event);
  }

  // stops the page from scrolling while a ball is dragged
  function onTouchMove(event) {
    if (state.heldBall) event.preventDefault();
  }

  function listenForPointer() {
    addEventListener('pointerdown', onPointerDown, true);
    addEventListener('pointermove', onPointerMove, true);
    addEventListener('pointerup', onPointerUp, true);
    addEventListener('pointercancel', release, true);
    addEventListener('blur', release);
    for (const type of ['mousedown', 'mouseup', 'click']) addEventListener(type, onMouseEvent, true);
    addEventListener('dblclick', onDoubleClick, true);
    addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
  }

  return { listenForPointer, release };
})();
