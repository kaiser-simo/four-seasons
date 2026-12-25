'use strict';
globalThis.FourSeasons ??= {};

// the piles on the message box and along the bottom of the page
FourSeasons.ground = (() => {
  const { state, SEASONS } = FourSeasons;
  const { clamp } = FourSeasons.math;
  const { boxTop, floor } = state;

  const CELL_WIDTH = 4;

  const cellAt = (ground, x) =>
    clamp(Math.floor((x - ground.left) / CELL_WIDTH), 0, ground.heights.length - 1);
  const heightAt = (ground, x) => ground.heights[cellAt(ground, x)];

  const isOverMessageBox = (x) => boxTop.isReady && x > boxTop.left && x < boxTop.right;

  // the y where something standing at x rests, slightly sunk into the pile
  function surfaceAt(x) {
    const ground = isOverMessageBox(x) ? boxTop : floor;
    return ground.top - heightAt(ground, x) * 0.6;
  }

  // moves a ground to where the page has it now, and takes the balls resting on it along
  function placeGround(ground, left, right, top) {
    const cellCount = Math.max(1, Math.round((right - left) / CELL_WIDTH));
    if (cellCount !== ground.heights.length) {
      const old = ground.heights;
      ground.heights = new Float32Array(cellCount).map((_, i) =>
        old.length ? old[Math.min(old.length - 1, i)] : 0,
      );
    }

    if (ground.isReady) {
      for (const ball of state.balls) {
        if (ball.ground !== ground || ball === state.heldBall || ball.parent) continue;
        ball.x += left - ground.left;
        ball.y += top - ground.top;
      }
    }
    Object.assign(ground, { left, right, top, isReady: true });
  }

  // how deep the pile wants to be at a cell: slightly uneven, and thinner at the ends of the message box
  function targetHeight(ground, cell) {
    const x = cell * CELL_WIDTH;
    const width = ground.heights.length * CELL_WIDTH;
    const distanceToEnd = Math.min(x, width - x);

    const isMelting = state.settings.rain && state.material === 'winter';
    const depth = SEASONS[state.season].pileDepth[ground.name] * (isMelting ? 0.5 : 1);
    const taper = ground === floor ? 1 : Math.sqrt(clamp(distanceToEnd / 16, 0, 1));
    const unevenness = Math.sin(x * 0.021 + ground.seed) * Math.sin(x * 0.0073 + ground.seed * 2);
    return depth * taper * (0.85 + 0.15 * unevenness);
  }

  // drops a small heap on the pile, highest in the middle
  function addToPile(ground, x, size) {
    const { heights, maxPileHeight } = ground;
    const center = (x - ground.left) / CELL_WIDTH;
    const halfWidth = Math.max(2, (size * 2.4) / CELL_WIDTH);
    const peak = (Math.PI * size * size * 0.35) / (halfWidth * CELL_WIDTH);

    const first = Math.max(0, Math.ceil(center - halfWidth));
    const last = Math.min(heights.length - 1, center + halfWidth);
    for (let i = first; i <= last; i++) {
      if (heights[i] >= maxPileHeight) continue;
      const added = peak * (1 - Math.abs(i - center) / halfWidth);
      heights[i] = Math.min(maxPileHeight, heights[i] + added);
    }
  }

  // takes most of the pile between two points and returns how much that was, in square pixels
  function scoopPile(ground, fromX, toX) {
    const { heights } = ground;
    const first = Math.max(0, Math.floor((fromX - ground.left) / CELL_WIDTH));
    const last = Math.min(heights.length - 1, Math.floor((toX - ground.left) / CELL_WIDTH));
    let area = 0;
    for (let i = first; i <= last; i++) {
      const taken = heights[i] * 0.9;
      heights[i] -= taken;
      area += taken * CELL_WIDTH;
    }
    return area;
  }

  return {
    CELL_WIDTH,
    grounds: [boxTop, floor],
    heightAt,
    isOverMessageBox,
    surfaceAt,
    placeGround,
    targetHeight,
    addToPile,
    scoopPile,
  };
})();
