'use strict';
globalThis.FourSeasons ??= {};

// grabbing, rolling, throwing and smashing with the mouse or a finger
// listeners run before the page's own, so a grab never clicks what is underneath
// the layer moves the balls, this only tells it what the pointer does
FourSeasons.pointer = (() => {
  const { state } = FourSeasons;
  const { tell } = FourSeasons.layer;

  const MAX_BALLS = 40;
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

  // the pointer while it holds a ball, with its speed for throwing
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, movedAt: 0 };
  // lies over the page while you hold a ball, so the cursor stays a closed hand
  const shield = document.createElement('div');
  shield.id = 'four-seasons-shield';

  let lastPress = { id: null, time: 0, x: 0, y: 0 };
  // stops the click after a grab from reaching the page
  let isBlockingClicks = false;
  let blockDoubleClickUntil = 0;
  // the element that shows the open hand, and the cursor it had before
  let handElement = null;
  let previousCursor = '';

  function findBallAt(x, y) {
    return state.balls.findLast((ball) => Math.hypot(x - ball.x, y - ball.y) <= Math.max(ball.radius, 12));
  }

  function findPileAt(x, y) {
    return state.piles.find(({ left, right, top, heights }) => {
      if (x < left || x > right) return false;
      const cell = Math.floor(((x - left) / (right - left)) * heights.length);
      const height = heights[Math.min(cell, heights.length - 1)];
      return height > 1.5 && y > top - height - 6 && y < top + 3;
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

  // shows the open hand on one element, or on none
  // changing the cursor of the whole page would make the browser go through the entire chat
  function showHandOn(element) {
    if (element === handElement) return;
    if (handElement) handElement.style.cursor = previousCursor;
    previousCursor = element?.style.cursor ?? '';
    element?.style.setProperty('cursor', 'grab', 'important');
    handElement = element;
  }

  function hideFromPage(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function isDoublePress(ball, event, now) {
    const moved = Math.hypot(event.clientX - lastPress.x, event.clientY - lastPress.y);
    return ball && ball.id === lastPress.id && now - lastPress.time < DOUBLE_PRESS_MS && moved < 14;
  }

  function onPointerDown(event) {
    isBlockingClicks = false;
    if (event.button !== 0 || !event.isPrimary) return;
    const target = findGrabbable(event);
    if (!target) return;

    const now = performance.now();
    if (isDoublePress(target.ball, event, now)) {
      lastPress.id = null;
      isBlockingClicks = true;
      blockDoubleClickUntil = now + 600;
      tell({ crumble: target.ball.id });
      hideFromPage(event);
      return;
    }

    if (target.pile && state.balls.length >= MAX_BALLS) return;
    // a new ball gets its name here, to recognise it when it is pressed again
    const id = target.ball?.id ?? Math.random();
    const { clientX: x, clientY: y } = event;
    tell({ grab: id, x, y, pileTop: target.pile?.top });

    Object.assign(pointer, { x, y, vx: 0, vy: 0, movedAt: now });
    lastPress = { id, time: now, x, y };
    state.isHolding = true;
    isBlockingClicks = true;
    showHandOn(null);
    document.body.appendChild(shield);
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
    state.mouse = { x: event.clientX, y: event.clientY };
    if (state.isHolding) {
      trackPointer(event);
      tell({ pointer: state.mouse });
      hideFromPage(event);
      return;
    }
    showHandOn(findGrabbable(event) ? event.target : null);
  }

  function takeShieldAway() {
    state.isHolding = false;
    shield.remove();
  }

  // lets go of the held ball: throws it, or drops it if the pointer was held still
  function release() {
    if (!state.isHolding) return;
    const wasStill = performance.now() - pointer.movedAt > 90;
    tell({ letGo: wasStill ? { vx: 0, vy: 0 } : { vx: pointer.vx, vy: pointer.vy } });
    takeShieldAway();
  }

  function onPointerUp(event) {
    if (state.isHolding) hideFromPage(event);
    release();
  }

  function onMouseEvent(event) {
    if (!isBlockingClicks) return;
    hideFromPage(event);
    // the click is the last event of a press
    if (event.type === 'click') isBlockingClicks = false;
  }

  function onDoubleClick(event) {
    if (performance.now() < blockDoubleClickUntil) hideFromPage(event);
  }

  // stops the page from scrolling while a ball is dragged
  function onTouchMove(event) {
    if (state.isHolding) event.preventDefault();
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

  return { listenForPointer, showHandOn, takeShieldAway, release };
})();
