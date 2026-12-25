'use strict';
globalThis.FourSeasons ??= {};

// places on the page that holiday scenes share
FourSeasons.sceneHelpers = (() => {
  const { state, ctx } = FourSeasons;
  const { TAU } = FourSeasons.math;
  const { surfaceAt } = FourSeasons.ground;
  const { openWidth } = FourSeasons.layout;
  const { fillEllipse, fillRect, strokeLine, strokeShape, drawAt } = FourSeasons.brushes;
  const { boxTop, floor } = state;

  // draws one thing standing at the right end of the message box, 0, 0 is the middle of its foot
  function drawOnMessageBox(slot, width, draw) {
    const right = boxTop.isReady ? boxTop.right - 24 : state.width - 40;
    const x = right - width / 2 - slot * 105;
    drawAt(x, surfaceAt(x), 1, 0, draw);
  }

  // draws a row of things standing on the message box
  function drawRow(spacing, drawItem) {
    const left = boxTop.isReady ? boxTop.left + 22 : floor.left + 30;
    const right = boxTop.isReady ? boxTop.right - 22 : state.width - 30;
    const gaps = Math.max(2, Math.round((right - left) / spacing));
    for (let i = 0; i <= gaps; i++) {
      const x = left + ((right - left) * i) / gaps;
      drawItem(x, surfaceAt(x), i);
    }
  }

  // draws a sagging line across the top of the page and calls drawItem where something hangs from it
  // sway is a small angle that changes with time and wind
  function drawHanging(slot, { color, spacing, sag }, drawItem) {
    const ITEMS_PER_SPAN = 6;
    const spanCount = Math.max(2, Math.round(openWidth() / (spacing * ITEMS_PER_SPAN)));
    const spanWidth = openWidth() / spanCount;
    const lineX = (span, along) => floor.left + (span + along) * spanWidth;
    const lineY = (along) => slot * 16 + 4 * sag * along * (1 - along);

    for (let span = 0; span < spanCount; span++) {
      strokeShape(color, 1.4, () => {
        for (let i = 0; i <= 14; i++) ctx.lineTo(lineX(span, i / 14), lineY(i / 14));
      });
      for (let i = 0; i < ITEMS_PER_SPAN; i++) {
        const along = (i + 0.5) / ITEMS_PER_SPAN;
        const index = span * ITEMS_PER_SPAN + i;
        const sway = Math.sin(state.clock * 1.3 + index) * 0.07 + state.wind * 0.0012;
        drawItem(lineX(span, along), lineY(along), index, sway);
      }
    }
  }

  function drawLantern(x, y, size, color, sway) {
    drawAt(x, y, size, sway, () => {
      strokeLine('#8c6a2c', 0.08, [
        [0, 0],
        [0, 0.9],
      ]);
      fillEllipse('rgba(255,170,70,.13)', 0, 1.7, 1.7);
      fillEllipse(color, 0, 1.7, 0.95, 0.78);
      // the outer rib is drawn twice to stand out more
      for (const ribWidth of [0.57, 0.02, 0.57]) {
        strokeShape('rgba(255,220,140,.55)', 0.06, () => ctx.ellipse(0, 1.7, ribWidth, 0.78, 0, 0, TAU));
      }
      fillRect('#e3b341', -0.42, 0.86, 0.84, 0.16);
      fillRect('#e3b341', -0.42, 2.4, 0.84, 0.16);
      strokeLine('#e3b341', 0.1, [
        [0, 2.5],
        [Math.sin(state.clock * 2 + x) * 0.12, 3.3],
      ]);
    });
  }

  return { drawOnMessageBox, drawRow, drawHanging, drawLantern };
})();
