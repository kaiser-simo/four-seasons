'use strict';
globalThis.FourSeasons ??= {};

// breaking balls and props, and the bits that fly off
FourSeasons.crumbs = (() => {
  const { state } = FourSeasons;
  const { GOLDEN_ANGLE, clamp, randomAngle, randomAround, randomBetween, randomInt } = FourSeasons.math;
  const { grounds, heightAt, addToPile } = FourSeasons.ground;
  const { GRAVITY, childrenOf } = FourSeasons.balls;
  const { boxTop, floor } = state;

  const MAX_CRUMBS = 1600;

  // the outline of a bit: how far each corner is from the middle
  const makeOutline = (corners, min, max) => Array.from({ length: corners }, () => randomBetween(min, max));

  // adds a bit of whatever the season's balls are made of
  // splitsLeft: how many more times it breaks into smaller ones when it lands
  function addCrumb(x, y, size, vx, vy, splitsLeft = 0) {
    if (state.crumbs.length >= MAX_CRUMBS) return;
    state.crumbs.push({
      leafKind: state.material === 'winter' ? null : state.material,
      variant: randomInt(99),
      x,
      y,
      size,
      vx,
      vy,
      angle: randomAngle(),
      spin: randomAround(9),
      splitsLeft,
      outline: makeOutline(7, 0.75, 1.15),
    });
  }

  function breakProp(ball) {
    const { colors, usesOneColor, burstsIntoPowder } = ball.prop;
    const pieceCount = burstsIntoPowder ? 54 : 26;
    for (let i = 0; i < pieceCount; i++) {
      const angle = randomAngle();
      const distance = Math.sqrt(Math.random()) * ball.radius;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const color = colors[(usesOneColor ? ball.variant : i) % colors.length];

      if (burstsIntoPowder) {
        state.powderClouds.push({
          x: ball.x + dx,
          y: ball.y + dy,
          vx: dx * 9 + ball.vx * 0.3,
          vy: dy * 8 + ball.vy * 0.2 - 40,
          size: randomBetween(5, 14),
          age: 0,
          color,
        });
      } else {
        state.crumbs.push({
          leafKind: null,
          variant: i,
          x: ball.x + dx,
          y: ball.y + dy,
          size: ball.radius * randomBetween(0.12, 0.29),
          vx: ball.vx * 0.5 + dx * 7,
          vy: ball.vy * 0.4 + dy * 4 - 150 * Math.random(),
          angle,
          spin: randomAround(14),
          splitsLeft: 0,
          outline: makeOutline(5, 0.6, 1.2),
          color,
        });
      }
    }
  }

  // spreads the bits evenly, so the ball keeps its shape for a moment before it slumps
  function breakRolledBall(ball) {
    const isLeafy = state.material !== 'winter';
    const crumbCount = Math.round(
      isLeafy ? clamp(ball.radius * 1.7, 16, 340) : clamp(14 + ball.radius * 0.75, 16, 150),
    );
    for (let i = 0; i < crumbCount; i++) {
      const angle = i * GOLDEN_ANGLE;
      const distance = Math.sqrt((i + 0.5) / crumbCount) * ball.radius * 0.93;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const x = ball.x + dx;
      const y = ball.y + dy;

      if (isLeafy) {
        const size = randomBetween(6, 11);
        const vx = ball.vx * 0.5 + dx * 3 + randomAround(160);
        const vy = ball.vy * 0.5 + dy * 2 - Math.random() * 260;
        addCrumb(x, y, size, vx, vy);
      } else {
        const size = Math.max(1.5, (ball.radius / Math.sqrt(crumbCount)) * randomBetween(0.7, 1.4));
        const vx = ball.vx * 0.5 + dx * 1.3 + randomAround(90);
        const vy = ball.vy * 0.5 + dy * 0.5 - Math.random() * 90;
        addCrumb(x, y, size, vx, vy, size > 4 ? 2 : 0);
      }
    }
  }

  function crumble(ball) {
    if (ball.prop?.spinsInsteadOfBreaking) {
      if (ball === state.heldBall) return;
      ball.parent = null;
      ball.vy = -520;
      ball.spin = 26;
      return;
    }

    if (ball === state.heldBall) {
      state.heldBall = null;
      document.documentElement.classList.remove('four-seasons-holding');
    }
    // whatever sat on top falls
    for (const child of childrenOf(ball)) child.parent = null;
    state.balls = state.balls.filter((other) => other !== ball);

    if (ball.prop) breakProp(ball);
    else breakRolledBall(ball);
  }

  function crumbleAll() {
    for (const ball of [...state.balls]) crumble(ball);
  }

  function moveCrumb(crumb, dt) {
    if (crumb.leafKind) {
      // leaves flutter down, towards a steady speed
      crumb.vy += (105 + crumb.size * 4 - crumb.vy) * Math.min(1, dt * 3.2);
      const drift = state.wind + Math.sin(state.clock * 3 + crumb.variant) * 55;
      crumb.vx += (drift - crumb.vx) * Math.min(1, dt * 2.4);
    } else {
      crumb.vy += GRAVITY * dt;
      crumb.vx += state.wind * dt;
    }
    crumb.x += crumb.vx * dt;
    crumb.y += crumb.vy * dt;
    crumb.angle += crumb.spin * dt;

    const minX = floor.left + crumb.size;
    const maxX = state.width - crumb.size;
    if (crumb.x < minX) {
      crumb.x = minX;
      crumb.vx = Math.abs(crumb.vx) * 0.3;
    }
    if (crumb.x > maxX) {
      crumb.x = maxX;
      crumb.vx = -Math.abs(crumb.vx) * 0.3;
    }
  }

  // finds the ground a crumb has reached, and the y of the pile there
  function findLanding(crumb, previousY) {
    for (const ground of grounds) {
      if (!ground.isReady || crumb.x < ground.left || crumb.x > ground.right) continue;
      if (ground === boxTop && (!state.settings.solid || previousY > ground.top)) continue;
      const surfaceY = ground.top - heightAt(ground, crumb.x);
      if (crumb.y + crumb.size * 0.4 >= surfaceY) return { ground, surfaceY };
    }
    return null;
  }

  function splitCrumb(crumb, surfaceY) {
    for (let i = 0; i < 3; i++) {
      const x = crumb.x + randomAround(crumb.size);
      const vx = crumb.vx * 0.5 + randomAround(170);
      const vy = -Math.min(230, crumb.vy * 0.22) * randomBetween(0.4, 1.2);
      addCrumb(x, surfaceY - crumb.size * 0.5, crumb.size * 0.56, vx, vy, crumb.splitsLeft - 1);
    }
  }

  function updateCrumbs(dt) {
    const previous = state.crumbs;
    state.crumbs = [];
    for (const crumb of previous) {
      // pieces of a prop lie there for a while, then fade
      if (crumb.fadeTimer !== undefined) {
        crumb.fadeTimer -= dt;
        if (crumb.fadeTimer > 0) state.crumbs.push(crumb);
        continue;
      }

      const previousY = crumb.y;
      moveCrumb(crumb, dt);
      const landing = findLanding(crumb, previousY);
      if (!landing) {
        state.crumbs.push(crumb);
      } else if (crumb.color) {
        crumb.y = landing.surfaceY - crumb.size * 0.3;
        crumb.fadeTimer = 3;
        state.crumbs.push(crumb);
      } else if (crumb.splitsLeft > 0 && crumb.size > 2.5) {
        splitCrumb(crumb, landing.surfaceY);
      } else {
        addToPile(landing.ground, crumb.x, crumb.leafKind ? crumb.size * 0.8 : crumb.size);
      }
    }
  }

  return { addCrumb, crumble, crumbleAll, updateCrumbs };
})();
