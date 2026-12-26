'use strict';
globalThis.FourSeasons ??= {};

// turns stacked snowballs into a snowman
FourSeasons.snowman = (() => {
  const { state, ctx } = FourSeasons;
  const { clamp } = FourSeasons.math;
  const { childrenOf } = FourSeasons.balls;
  const { fillEllipse, fillPolygon, strokeLine, strokeShape, drawAt } = FourSeasons.brushes;

  const COAL = '#2d2b2b';
  const CARROT = '#ee7d2b';
  const STICK = '#8f6844';
  const SCARF = '#c8402f';
  const SCARF_FOLD = '#9c2d20';

  const DRESS_SECONDS = 1.3;
  const UNDRESS_SECONDS = 0.35;

  // how far a stacked ball leans to the side
  const leanOf = ({ parentDirection: { x, y } }) => Math.atan2(x, -y);

  // the head and the body below it, or null if this ball carries no other snowball
  // follows only the first ball on each, so a snowman never gets two heads
  function findSnowman(bottom) {
    if (state.material !== 'winter' || bottom.prop) return null;
    let body = null;
    let head = bottom;
    for (let next = head; next; next = childrenOf(head).find((ball) => !ball.prop)) {
      if (next !== head) body = head;
      head = next;
    }
    return body && { head, body };
  }

  // moves every ball a bit closer to being a head, a body or a plain ball
  function updateSnowmen(dt) {
    const heads = new Set();
    const bodies = new Set();
    for (const ball of state.balls) {
      const snowman = ball.parent ? null : findSnowman(ball);
      if (!snowman) continue;
      heads.add(snowman.head);
      bodies.add(snowman.body);
      snowman.body.bodyLean = leanOf(snowman.head);
    }

    const step = (progress, isWanted) =>
      clamp(progress + (isWanted ? dt / DRESS_SECONDS : -dt / UNDRESS_SECONDS), 0, 1);
    for (const ball of state.balls) {
      // a head that becomes a body loses its face first, and the other way around
      const { headProgress, bodyProgress } = ball;
      ball.headProgress = step(headProgress, heads.has(ball) && !bodyProgress);
      ball.bodyProgress = step(bodyProgress, bodies.has(ball) && !headProgress);
    }
  }

  // from 0 to 1 while progress goes from start to end, a little too far just before it settles
  function grow(progress, start, end) {
    const left = 1 - clamp((progress - start) / (end - start), 0, 1);
    // rounding can end up just below 0, and a circle can't have a negative size
    return Math.max(0, 1 - 2.7 * left ** 3 + 1.7 * left ** 2);
  }

  // drawn before the ball, so the arms stick out from behind
  function drawArms({ x, y, radius, bodyLean, bodyProgress }) {
    if (!bodyProgress) return;
    drawAt(x, y, radius, bodyLean, () => {
      for (const side of [-1, 1]) {
        drawAt(side * 0.7, -0.2, grow(bodyProgress, 0, 0.5), 0, () => {
          strokeLine(STICK, 0.08, [
            [0, 0],
            [side * 0.6, -0.3],
            [side * 0.95, -0.7],
          ]);
          strokeLine(STICK, 0.06, [
            [side * 0.7, -0.42],
            [side * 1.05, -0.45],
          ]);
        });
      }
    });
  }

  function drawButtons({ x, y, radius, bodyLean, bodyProgress }) {
    drawAt(x, y, radius, bodyLean, () => {
      [0.4, 0.05, -0.3].forEach((buttonY, i) => {
        fillEllipse(COAL, 0, buttonY, 0.07 * grow(bodyProgress, 0.2 + i * 0.1, 0.4 + i * 0.1));
      });
    });
  }

  // around the neck, sized by the head
  function drawScarf(progress) {
    const wrapped = grow(progress, 0.2, 0.5);
    const unrolled = grow(progress, 0.4, 0.65);
    // the canvas ignores a line width of 0 and would keep the last one
    if (!wrapped) return;
    strokeLine(SCARF_FOLD, 0.24 * wrapped, [
      [0.36, 0.92],
      [0.36 + 0.1 * unrolled, 0.92 + 0.53 * unrolled],
    ]);
    strokeShape(SCARF, 0.26 * wrapped, () => {
      for (const side of [-1, 1]) {
        ctx.moveTo(0, 0.93);
        ctx.quadraticCurveTo(side * 0.45 * wrapped, 0.92, side * 0.68 * wrapped, 0.93 - 0.19 * wrapped);
      }
    });
  }

  function drawFace(progress) {
    const eyeSize = grow(progress, 0.5, 0.65);
    for (const side of [-1, 1]) fillEllipse(COAL, side * 0.3, -0.26, 0.1 * eyeSize, 0.12 * eyeSize);
    [-0.36, -0.19, 0, 0.19, 0.36].forEach((x, i) => {
      const size = 0.055 * grow(progress, 0.7 + i * 0.04, 0.84 + i * 0.04);
      fillEllipse(COAL, x, 0.5 - x * x * 1.3, size);
    });
    drawAt(0, 0.03, grow(progress, 0.6, 0.8), 0, () => {
      fillPolygon(CARROT, [
        [-0.06, -0.11],
        [0.62, 0.07],
        [-0.04, 0.11],
      ]);
    });
  }

  // drawn after the ball
  function drawClothes(ball) {
    if (ball.bodyProgress) drawButtons(ball);
    if (!ball.headProgress) return;
    drawAt(ball.x, ball.y, ball.radius, leanOf(ball), () => {
      drawScarf(ball.headProgress);
      drawFace(ball.headProgress);
    });
  }

  return { findSnowman, updateSnowmen, drawArms, drawClothes };
})();
