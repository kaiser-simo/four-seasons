'use strict';
globalThis.FourSeasons ??= {};

// the season and the weather: flakes, piles, wind, rain, lightning and fireflies
FourSeasons.weather = (() => {
  const { state, SEASONS, currentSeason } = FourSeasons;
  const { randomAngle, randomAround, randomBetween, randomInt } = FourSeasons.math;
  const { CELL_WIDTH, grounds, heightAt, isOverMessageBox, targetHeight, addToPile } = FourSeasons.ground;
  const { openWidth, randomX, wrapAcross } = FourSeasons.layout;
  const { addCrumb, crumbleAll } = FourSeasons.crumbs;
  const { boxTop, floor } = state;

  const LIGHTNING_SECONDS = 0.45;
  const MAX_SPLASHES = 160;

  function updateSeason() {
    const season = currentSeason(state.settings.season);
    if (season === state.season) return;
    // summer has nothing to make balls of
    if (season === 'summer') crumbleAll();
    else state.material = season;
    state.season = season;
    state.flakes = [];
    state.fireflies = [];
  }

  // how many of something fit the page
  const countForPage = (areaPerThing, amount = 1) =>
    Math.round(((state.width * state.height) / areaPerThing) * amount);

  // adds or drops things until there are `count`
  function keepCount(things, count, make) {
    while (things.length < count) things.push(make());
    things.length = count;
  }

  // slow changes of direction with gusts on top
  function updateWind(dt) {
    let target = 0;
    if (state.settings.wind) {
      const direction = Math.tanh(3 * Math.sin(state.clock * 0.13));
      const gust = 0.6 * Math.sin(state.clock * 0.8) + 0.4 * Math.sin(state.clock * 2.1 + 1);
      target = direction * (0.35 + 0.65 * Math.max(0, gust)) * 330;
    }
    state.wind += (target - state.wind) * Math.min(1, dt * 1.6);
    if (!state.settings.wind && Math.abs(state.wind) < 1) state.wind = 0;
  }

  function updateFlakes(dt) {
    const { areaPerFlake, makeFlake } = SEASONS[state.season];
    const count = makeFlake ? countForPage(areaPerFlake, state.settings.snowfall) : 0;
    keepCount(state.flakes, count, () => ({
      x: randomX(),
      y: Math.random() * state.height,
      phase: randomAngle(),
      variant: randomInt(99),
      ...makeFlake(),
    }));

    const isSnow = state.season === 'winter';
    for (const flake of state.flakes) {
      const previousY = flake.y;
      flake.phase += dt * (isSnow ? 1 : 1.7);
      // leaves and petals also speed up and slow down as they swing
      flake.y += flake.speed * (isSnow ? 1 : 1 + 0.45 * Math.cos(flake.phase * 2)) * dt;
      flake.x += (Math.sin(flake.phase) * flake.sway + state.wind * (isSnow ? 0.8 : 1)) * dt;
      wrapAcross(flake, 12, 20);

      const hitsMessageBox = isOverMessageBox(flake.x) && previousY <= boxTop.top && flake.y > boxTop.top - 4;
      if (hitsMessageBox || flake.y > state.height - 4) {
        if (!isSnow) addToPile(hitsMessageBox ? boxTop : floor, flake.x, 3);
        flake.y = -12;
        flake.x = randomX();
      }
    }
  }

  // piles grow back to their normal depth, or melt away in summer
  function updatePiles(dt) {
    const rate = 1 - Math.exp(-dt * (state.season === 'summer' ? 1.6 : 0.35 * state.settings.snowfall));
    for (const ground of grounds) {
      const { heights } = ground;
      for (let i = 0; i < heights.length; i++) {
        heights[i] += (targetHeight(ground, i) - heights[i]) * rate * randomBetween(0.6, 1.4);
      }
      // smooths out sharp steps
      for (let i = 1; i < heights.length - 1; i++) {
        heights[i] += (heights[i - 1] + heights[i + 1] - 2 * heights[i]) * 0.04;
      }
      blowBitOff(ground, dt);
    }
  }

  // strong wind now and then lifts a bit off the top of a pile
  function blowBitOff(ground, dt) {
    const { heights } = ground;
    const strength = Math.abs(state.wind) - 110;
    if (!ground.isReady || strength <= 0 || state.crumbs.length >= 500) return;
    if (Math.random() >= dt * strength * 0.09 * (heights.length / 200)) return;

    const cell = randomInt(heights.length);
    if (heights[cell] <= 4) return;
    heights[cell] -= 2;
    const x = ground.left + cell * CELL_WIDTH;
    const y = ground.top - heights[cell] - 8;
    const size = state.material === 'winter' ? randomBetween(1, 2) : randomBetween(5, 9);
    addCrumb(x, y, size, state.wind * 0.9, -randomBetween(130, 320));
  }

  // the y where a raindrop hits something, or null while it is still falling
  function findSplashY(drop, previousY) {
    if (isOverMessageBox(drop.x) && previousY <= boxTop.top && drop.y >= boxTop.top - 6) {
      return boxTop.top - heightAt(boxTop, drop.x);
    }
    if (drop.y > state.height - 6) return floor.top - heightAt(floor, drop.x);

    const ball = state.balls.find(
      (ball) => previousY <= ball.y && Math.hypot(drop.x - ball.x, drop.y - ball.y) < ball.radius,
    );
    return ball ? ball.y - Math.sqrt(ball.radius ** 2 - (drop.x - ball.x) ** 2) : null;
  }

  function updateRain(dt) {
    keepCount(state.raindrops, state.settings.rain ? countForPage(8500) : 0, () => ({
      x: randomX(),
      y: -Math.random() * state.height,
      speed: randomBetween(780, 1160),
    }));
    for (const drop of state.raindrops) {
      const previousY = drop.y;
      drop.y += drop.speed * dt;
      drop.x += state.wind * 1.3 * dt;
      wrapAcross(drop, 12, 20);
      if (drop.y < 0) continue;

      const splashY = findSplashY(drop, previousY);
      if (splashY === null) continue;
      if (state.splashes.length < MAX_SPLASHES) state.splashes.push({ x: drop.x, y: splashY, age: 0 });
      drop.y = -Math.random() * 160;
      drop.x = randomX();
    }

    for (const splash of state.splashes) splash.age += dt * 4.5;
    state.splashes = state.splashes.filter((splash) => splash.age < 1);
  }

  function makeJaggedLine(fromX, fromY, toX, toY, segments, jitter) {
    return Array.from({ length: segments + 1 }, (_, i) => {
      const isEnd = i === 0 || i === segments;
      const x = fromX + ((toX - fromX) * i) / segments + (isEnd ? 0 : randomAround(jitter));
      return [x, fromY + ((toY - fromY) * i) / segments];
    });
  }

  function strikeLightning() {
    const x = floor.left + randomBetween(0.08, 0.92) * openWidth();
    const y = isOverMessageBox(x) ? boxTop.top : state.height;
    const segments = Math.max(6, Math.round(y / 34));
    const trunk = makeJaggedLine(x + randomAround(200), -10, x, y, segments, 46);

    const forks = Array.from({ length: 3 }, () => {
      const [forkX, forkY] = trunk[1 + randomInt(trunk.length - 3)];
      const side = Math.random() < 0.5 ? -1 : 1;
      const endX = forkX + side * randomBetween(50, 140);
      const endY = forkY + randomBetween(50, 140);
      return makeJaggedLine(forkX, forkY, endX, endY, 4, 22);
    });

    state.lightning = { trunk, forks, age: 0 };
    if (!state.reducedMotion.matches) state.flash = 1;
  }

  // one soft flash for each strike, and at least five seconds between strikes
  // faster flashing can be dangerous for people with epilepsy
  function updateLightning(dt) {
    state.flash = Math.max(0, state.flash - dt * 2.4);
    if (state.lightning) {
      state.lightning.age += dt;
      if (state.lightning.age > LIGHTNING_SECONDS) state.lightning = null;
    }

    if (!state.settings.thunder) {
      state.lightning = null;
      state.nextLightningAt = 0;
    } else if (!state.nextLightningAt) {
      state.nextLightningAt = state.clock + 2;
    } else if (state.clock > state.nextLightningAt) {
      strikeLightning();
      state.nextLightningAt = state.clock + randomBetween(5, 14);
    }
  }

  // they wander about, and are curious about the mouse
  function updateFireflies(dt) {
    const { height, mouse } = state;
    const count = state.season === 'summer' ? countForPage(26000, state.settings.snowfall) : 0;
    keepCount(state.fireflies, count, () => ({
      x: randomX(),
      y: Math.random() * height,
      direction: randomAngle(),
      phase: randomAngle(),
      size: randomBetween(0.7, 1.4),
    }));

    for (const fly of state.fireflies) {
      fly.direction += randomAround(9 * dt);
      fly.phase += dt * (0.9 + fly.size);

      const dx = mouse.x - fly.x;
      const dy = mouse.y - fly.y;
      const distance = Math.hypot(dx, dy);
      const pull = distance > 34 && distance < 190 ? 34 / distance : 0;
      fly.x += (Math.cos(fly.direction) * 24 + dx * pull + state.wind * 0.45) * dt;
      fly.y += (Math.sin(fly.direction) * 20 + dy * pull) * dt;
      wrapAcross(fly, 12, 20);

      if (fly.y < 10) fly.direction = Math.PI / 2;
      else if (fly.y > height - 10) fly.direction = -Math.PI / 2;
    }
  }

  function updateWeather(dt) {
    state.clock += dt;
    updateWind(dt);
    updateFlakes(dt);
    updatePiles(dt);
    updateRain(dt);
    updateLightning(dt);
    updateFireflies(dt);
  }

  return { LIGHTNING_SECONDS, updateSeason, updateWeather };
})();
