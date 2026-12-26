'use strict';
globalThis.FourSeasons ??= {};

// the size of the canvas, and the part of it next to the sidebar
FourSeasons.view = (() => {
  const { state, canvas, ctx } = FourSeasons;

  // undoes any moving, turning or scaling
  function resetTransform() {
    ctx.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);
  }

  function resizeCanvas() {
    state.width = innerWidth;
    state.height = innerHeight;
    // more than 2 costs a lot of drawing for no visible gain
    state.pixelRatio = Math.min(2, devicePixelRatio || 1);
    canvas.width = state.width * state.pixelRatio;
    canvas.height = state.height * state.pixelRatio;
    resetTransform();
  }

  // the part of the page to the right of the sidebar
  const openWidth = () => state.width - state.floor.left;
  const randomX = () => state.floor.left + Math.random() * openWidth();

  // brings something that left on one side back in on the other
  // `extra` is how much further than the page width it jumps, so it comes back just out of sight
  function wrapAcross(thing, margin, extra) {
    const jump = openWidth() + extra;
    if (thing.x < state.floor.left - margin) thing.x += jump;
    else if (thing.x > state.width + margin) thing.x -= jump;
  }

  return { resetTransform, resizeCanvas, openWidth, randomX, wrapAcross };
})();
