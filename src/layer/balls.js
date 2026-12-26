'use strict';
globalThis.FourSeasons ??= {};

// balls and holiday props: rolling, bouncing and stacking
FourSeasons.balls = (() => {
  const { state } = FourSeasons;
  const { clamp, randomBetween, randomAngle } = FourSeasons.math;
  const { heightAt, scoopPile } = FourSeasons.ground;
  const { boxTop, floor } = state;

  const GRAVITY = 1900;
  // slower than this and a ball lands without bouncing
  const BOUNCE_SPEED = 260;

  function makeBall(x, y) {
    return {
      // how the page part names it
      id: Math.random(),
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 5,
      angle: 0,
      // makes a dreidel spin in the air
      spin: 0,
      // the ground it touches, if any
      ground: null,
      // unevenness of the outline, and scratches on the surface
      bumps: Array.from({ length: 36 }, () => Math.random() - 0.5),
      scratches: Array.from({ length: 16 }, () => ({
        angle: randomAngle(),
        distance: Math.sqrt(Math.random()) * 0.82,
        length: randomBetween(0.05, 0.15),
        tilt: Math.random() * Math.PI,
      })),
      seed: Math.random() * 1000,
      // the ball it sits on, and in which direction from it
      parent: null,
      parentDirection: { x: 0, y: -1 },
      // how much further it still has to sink into that ball
      sinkLeft: 0,
      // how far it has turned into part of a snowman, from 0 to 1, see draw/snowman.js
      headProgress: 0,
      bodyProgress: 0,
      bodyLean: 0,
      isCarrying: false,
      // from the pointer to the middle of the ball while it is held
      grabOffset: { x: 0, y: 0 },
      // set for holiday things, see holidays/list.js
      prop: null,
      variant: 0,
    };
  }

  const childrenOf = (ball) => state.balls.filter((other) => other.parent === ball);

  function sitsOn(ball, other) {
    for (let current = ball; current; current = current.parent) if (current === other) return true;
    return false;
  }
  // a stacked ball sits slightly inside the one below
  const stackDistance = (upper, lower) => lower.radius + upper.radius * 0.88;
  const areStacked = (a, b) => sitsOn(a, b) || sitsOn(b, a);

  // grows a ball with what it rolls over
  function gather(ball, ground, movedX, reach) {
    const { maxR, growth } = state.settings;
    if (ball.prop || Math.abs(movedX) < 0.02 || ball.radius >= maxR) return;
    const area = scoopPile(ground, ball.x - reach, ball.x + reach);
    ball.radius = Math.min(maxR, Math.sqrt(ball.radius ** 2 + (area * growth) / Math.PI));
  }

  const reachInPile = (ball, ground) =>
    Math.max(5, Math.sqrt(2 * ball.radius * Math.max(1, heightAt(ground, ball.x))));

  // a held ball gathers from the message box without being held up by it
  function brushMessageBox(ball, movedX) {
    const distanceY = Math.abs(ball.y - boxTop.top);
    const isBeside = ball.x > boxTop.left - ball.radius && ball.x < boxTop.right + ball.radius;
    if (distanceY >= ball.radius + 2 || !isBeside) return;
    const reach = Math.sqrt(Math.max(0, ball.radius ** 2 - distanceY ** 2));
    gather(ball, boxTop, movedX, Math.max(5, reach));
    ball.ground = boxTop;
  }

  // the ball can also touch a corner of the box, so it is pushed away from the nearest point
  function landOnMessageBox(ball, movedX) {
    const nearestX = clamp(ball.x, boxTop.left, boxTop.right);
    const nearestY = boxTop.top - heightAt(boxTop, nearestX) * 0.25;
    const dx = ball.x - nearestX;
    const dy = ball.y - nearestY;
    const distance = Math.hypot(dx, dy) || 1e-6;
    if (distance >= ball.radius) return;

    const normalX = dx / distance;
    const normalY = dy / distance;
    ball.x = nearestX + normalX * ball.radius;
    ball.y = nearestY + normalY * ball.radius;

    const speedAway = ball.vx * normalX + ball.vy * normalY;
    if (speedAway < 0) {
      const bounce = speedAway < -BOUNCE_SPEED ? 1.18 : 1;
      ball.vx -= speedAway * normalX * bounce;
      ball.vy -= speedAway * normalY * bounce;
    }
    ball.ground = boxTop;
    gather(ball, boxTop, movedX, reachInPile(ball, boxTop));
  }

  function landOnFloor(ball, movedX) {
    const nearestX = clamp(ball.x, floor.left, floor.right);
    const surfaceY = floor.top - heightAt(floor, nearestX) * 0.25;
    if (ball.y + ball.radius < surfaceY) return;
    ball.y = surfaceY - ball.radius;
    if (ball.vy > 0) ball.vy = ball.vy > BOUNCE_SPEED ? -ball.vy * 0.18 : 0;
    ball.ground = floor;
    gather(ball, floor, movedX, reachInPile(ball, floor));
  }

  function keepOnPage(ball) {
    // a ball wider than the page stays in the middle
    const minX = Math.min(floor.left + ball.radius, state.width / 2);
    const maxX = Math.max(state.width - ball.radius, state.width / 2);
    if (ball.x < minX) {
      ball.x = minX;
      ball.vx = Math.abs(ball.vx) * 0.35;
    }
    if (ball.x > maxX) {
      ball.x = maxX;
      ball.vx = -Math.abs(ball.vx) * 0.35;
    }
  }

  // the floor always holds a ball up
  // the message box does too, but not while the ball is held
  function touchGround(ball, movedX) {
    ball.ground = null;
    if (boxTop.isReady) {
      if (ball === state.heldBall) brushMessageBox(ball, movedX);
      else if (ball.y <= boxTop.top) landOnMessageBox(ball, movedX);
    }
    if (floor.isReady) landOnFloor(ball, movedX);
    keepOnPage(ball);
  }

  // a ball set down on top of another one sticks there, so you can build a snowman
  function tryToStack(upper, lower, normalX, normalY) {
    const isSteep = Math.abs(normalY) > 0.55;
    const isSlow = Math.hypot(upper.vx - lower.vx, upper.vy - lower.vy) < 1500;
    const isFree = !upper.parent && !upper.ground;
    if (!isSteep || !isSlow || !isFree || upper.radius >= lower.radius * 1.6) return false;

    upper.parent = lower;
    upper.parentDirection = { x: normalX, y: -Math.abs(normalY) };
    upper.sinkLeft = Math.hypot(upper.x - lower.x, upper.y - lower.y) - stackDistance(upper, lower);
    upper.vx = upper.vy = 0;
    return true;
  }

  function collide(a, b) {
    if (a === state.heldBall || b === state.heldBall || areStacked(a, b)) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const touchDistance = a.radius + b.radius;
    if (dx * dx + dy * dy >= touchDistance * touchDistance) return;

    const distance = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    const normalX = dx / distance;
    const normalY = dy / distance;
    const stacked = normalY > 0 ? tryToStack(a, b, -normalX, normalY) : tryToStack(b, a, normalX, normalY);
    if (stacked) return;

    // bigger balls move less, and stacked ones only move with the ball below
    const mobility = (ball) => (ball.parent ? 0 : 1 / (ball.radius * ball.radius));
    const mobilityA = mobility(a);
    const mobilityB = mobility(b);
    const total = mobilityA + mobilityB;
    if (!total) return;

    const overlap = (touchDistance - distance) * 0.8;
    a.x -= (normalX * overlap * mobilityA) / total;
    a.y -= (normalY * overlap * mobilityA) / total;
    b.x += (normalX * overlap * mobilityB) / total;
    b.y += (normalY * overlap * mobilityB) / total;

    const speedApart = (b.vx - a.vx) * normalX + (b.vy - a.vy) * normalY;
    if (speedApart < 0) {
      const impulse = (-1.2 * speedApart) / total;
      a.vx -= impulse * mobilityA * normalX;
      a.vy -= impulse * mobilityA * normalY;
      b.vx += impulse * mobilityB * normalX;
      b.vy += impulse * mobilityB * normalY;
    }
  }

  // follows the pointer with a little lag
  // moves in small steps, so a fast swing doesn't skip parts of the pile
  function moveHeldBall(ball, dt) {
    const follow = 1 - Math.exp(-dt * 45);
    const moveX = (state.pointer.x + ball.grabOffset.x - ball.x) * follow;
    const moveY = (state.pointer.y + ball.grabOffset.y - ball.y) * follow;
    const steps = Math.min(60, Math.ceil(Math.hypot(moveX, moveY) / 3) || 1);
    for (let i = 0; i < steps; i++) {
      const previousX = ball.x;
      ball.x += moveX / steps;
      ball.y += moveY / steps;
      touchGround(ball, moveX / steps);
      if (ball.ground) ball.angle += (ball.x - previousX) / ball.radius;
    }
    ball.vx = ball.vy = 0;
  }

  function moveFreeBall(ball, dt) {
    ball.vy += GRAVITY * dt;
    if (ball.spin) {
      ball.angle += ball.spin * dt;
      ball.spin *= 0.985;
      if (ball.spin < 0.5) ball.spin = 0;
    }
    // small ones blow about, big ones barely move
    if (state.wind && !ball.isCarrying) ball.vx += (state.wind * 26 * dt) / (12 + ball.radius);

    const distance = Math.hypot(ball.vx, ball.vy) * dt;
    const steps = Math.min(12, Math.ceil(distance / Math.max(3, ball.radius * 0.5)) || 1);
    for (let i = 0; i < steps; i++) {
      const previousX = ball.x;
      ball.x += (ball.vx * dt) / steps;
      ball.y += (ball.vy * dt) / steps;
      touchGround(ball, ball.x - previousX);
      ball.angle += (ball.x - previousX) / ball.radius;
    }

    if (ball.ground) {
      ball.vx *= Math.exp(-dt * (ball.isCarrying ? 9 : 1.1));
      if (Math.abs(ball.vx) < 5) ball.vx = 0;
    }
  }

  function placeStackOn(ball) {
    for (const child of childrenOf(ball)) {
      const distance = stackDistance(child, ball) + child.sinkLeft;
      child.x = ball.x + child.parentDirection.x * distance;
      child.y = ball.y + child.parentDirection.y * distance;
      placeStackOn(child);
    }
  }

  function moveBalls(dt) {
    const { balls } = state;
    for (const ball of balls) {
      if (ball.parent) continue;
      if (ball === state.heldBall) moveHeldBall(ball, dt);
      else moveFreeBall(ball, dt);
    }

    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) collide(balls[i], balls[j]);
    }

    for (const ball of balls) {
      ball.isCarrying = false;
      ball.sinkLeft *= Math.exp(-dt * 9);
    }
    for (const ball of balls) if (ball.parent) ball.parent.isCarrying = true;
    for (const ball of balls) if (!ball.parent && ball.isCarrying) placeStackOn(ball);
  }

  return { GRAVITY, makeBall, childrenOf, moveBalls };
})();
