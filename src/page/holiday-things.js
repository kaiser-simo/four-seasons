'use strict';
globalThis.FourSeasons ??= {};

// the moving parts of holidays: falling pictures, props to play with and clouds of powder
// what stands still around the page is in draw/holiday-scenes.js and draw/bulgarian-scenes.js
FourSeasons.holidayThings = (() => {
  const { state, activeHolidays } = FourSeasons;
  const { randomAngle, randomAround, randomBetween, randomInt } = FourSeasons.math;
  const { surfaceAt } = FourSeasons.ground;
  const { openWidth, randomX, wrapAcross } = FourSeasons.layout;
  const { makeBall, childrenOf } = FourSeasons.balls;
  const { release } = FourSeasons.pointer;
  const { floor } = state;

  const SECONDS_BETWEEN_CHECKS = 5;
  const MAX_PROPS_PER_HOLIDAY = 5;
  const RISING_SIZE = 17;

  let nextCheckAt = 0;
  // when each holiday may drop its next prop, by holiday id
  let nextPropAt = {};

  const checkHolidaysSoon = () => (nextCheckAt = 0);

  const ownsProp = (holiday, ball) => !!ball.prop && !!holiday.props?.includes(ball.prop);

  function removePropsOfPastHolidays() {
    const isLeftOver = (ball) => ball.prop && !state.holidays.some((holiday) => ownsProp(holiday, ball));
    for (const ball of state.balls.filter(isLeftOver)) {
      if (ball === state.heldBall) release();
      for (const child of childrenOf(ball)) child.parent = null;
    }
    state.balls = state.balls.filter((ball) => !isLeftOver(ball));
  }

  function checkHolidays() {
    if (state.clock < nextCheckAt) return;
    nextCheckAt = state.clock + SECONDS_BETWEEN_CHECKS;

    const ids = (holidays) => holidays.map((holiday) => holiday.id).join();
    const holidays = activeHolidays(state.settings);
    if (ids(holidays) === ids(state.holidays)) return;
    state.holidays = holidays;
    state.holidayPictures = [];
    state.holidayMemory = {};
    nextPropAt = {};
    removePropsOfPastHolidays();
  }

  // tops up the falling or rising pictures of a holiday
  function addPictures(holiday, pictures, isRising, targetCount) {
    if (!pictures) return;
    const existing = state.holidayPictures.filter(
      (item) => item.holiday === holiday && item.isRising === isRising,
    );
    for (let i = existing.length; i < Math.round(targetCount); i++) {
      state.holidayPictures.push({
        holiday,
        isRising,
        picture: pictures[i % pictures.length],
        variant: randomInt(60),
        x: randomX(),
        y: Math.random() * state.height,
        size: (isRising ? RISING_SIZE : holiday.size) * randomBetween(0.8, 1.25),
        vy: randomBetween(34, 68) * (isRising ? -1 : 1),
        phase: randomAngle(),
        restsFor: 0,
      });
    }
  }

  function dropProps(holiday) {
    nextPropAt[holiday.id] ??= state.clock + 0.4;
    if (!holiday.props || state.clock <= nextPropAt[holiday.id]) return;
    if (state.balls.filter((ball) => ownsProp(holiday, ball)).length >= MAX_PROPS_PER_HOLIDAY) return;

    const prop = holiday.props[randomInt(holiday.props.length)];
    const ball = makeBall(floor.left + 40 + Math.random() * (openWidth() - 80), -40);
    ball.prop = prop;
    ball.variant = randomInt(60);
    ball.radius = prop.radius * randomBetween(0.88, 1.16);
    ball.vx = randomAround(130);
    ball.angle = randomAround(0.5);
    state.balls.push(ball);
    nextPropAt[holiday.id] = state.clock + randomBetween(1.6, 4.6);
  }

  function movePicture(item, dt) {
    if (item.restsFor > 0) {
      item.restsFor -= dt;
      if (item.restsFor <= 0) {
        item.y = -20;
        item.x = randomX();
      }
      return;
    }

    const previousY = item.y;
    item.phase += dt * 1.6;
    item.y += item.vy * dt;
    item.x += (Math.sin(item.phase) * 26 + state.wind * 0.9) * dt;
    wrapAcross(item, 20, 30);

    if (item.isRising) {
      if (item.y < -50) {
        item.y = state.height + 40;
        item.x = randomX();
      }
      return;
    }

    const surfaceY = surfaceAt(item.x);
    // if it started below the surface it drifted in behind the message box, so it falls on
    const wasAbove = previousY <= surfaceY || surfaceY > state.height - 60;
    if (item.y >= surfaceY - 2 && wasAbove) {
      item.y = surfaceY - 2;
      item.restsFor = randomBetween(4, 9);
    }
  }

  function updatePowderClouds(dt) {
    const drag = 1 - dt * 2.2;
    for (const cloud of state.powderClouds) {
      cloud.age += dt * 0.55;
      cloud.vx *= drag;
      cloud.vy = cloud.vy * drag + 26 * dt;
      cloud.x += (cloud.vx + state.wind * 0.5) * dt;
      cloud.y += cloud.vy * dt;
    }
    state.powderClouds = state.powderClouds.filter((cloud) => cloud.age < 1);
  }

  function updateHolidayThings(dt) {
    checkHolidays();
    for (const holiday of state.holidays) {
      const area = state.width * state.height;
      const count = (area / 34000) * (holiday.amount ?? 1) * state.settings.snowfall;
      addPictures(holiday, holiday.falling, false, count);
      addPictures(holiday, holiday.rising, true, count / 5);
      dropProps(holiday);
    }
    for (const item of state.holidayPictures) movePicture(item, dt);
    updatePowderClouds(dt);
  }

  return { checkHolidaysSoon, updateHolidayThings };
})();
