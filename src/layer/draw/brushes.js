'use strict';
globalThis.FourSeasons ??= {};

// short ways to draw simple shapes on the canvas
FourSeasons.brushes = (() => {
  const { state, ctx } = FourSeasons;
  const { TAU } = FourSeasons.math;

  // answers for colors seen before, because this is asked for every shape
  const paleness = {};

  // only knows colors like #fff and #ffffff, see-through ones never count as pale
  function isPale(color) {
    if (typeof color !== 'string' || color[0] !== '#') return false;
    return (paleness[color] ??= (() => {
      const digits = color.length === 4 ? color.replace(/\w/g, '$&$&') : color;
      const [red, green, blue] = [1, 3, 5].map((start) => parseInt(digits.slice(start, start + 2), 16));
      return red * 0.3 + green * 0.59 + blue * 0.11 > 215;
    })());
  }

  // pale things would vanish on a light page, so there they get a thin dark edge
  // call it before painting, `stroke` draws the outline and strokeWidth is how thick the thing itself is
  function drawEdge(color, strokeWidth, stroke) {
    if (state.isDark || !isPale(color)) return;
    const { a, b } = ctx.getTransform();
    // just as thin on big and small things, half of it ends up hidden underneath
    const edgeWidth = (2 * state.pixelRatio) / Math.hypot(a, b);
    ctx.strokeStyle = 'rgba(95,82,60,.5)';
    ctx.lineWidth = strokeWidth + edgeWidth;
    stroke();
  }

  // fills whatever `trace` outlines
  function fillShape(color, trace) {
    ctx.beginPath();
    trace();
    drawEdge(color, 0, () => ctx.stroke());
    ctx.fillStyle = color;
    ctx.fill();
  }

  function fillEllipse(color, x, y, radiusX, radiusY = radiusX, angle = 0) {
    fillShape(color, () => ctx.ellipse(x, y, radiusX, radiusY, angle, 0, TAU));
  }

  function tracePoints(points) {
    for (const [x, y] of points) ctx.lineTo(x, y);
  }

  function fillPolygon(color, points) {
    fillShape(color, () => {
      tracePoints(points);
      ctx.closePath();
    });
  }

  function fillRect(color, x, y, width, height) {
    drawEdge(color, 0, () => ctx.strokeRect(x, y, width, height));
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function strokeShape(color, width, trace) {
    ctx.beginPath();
    trace();
    drawEdge(color, width, () => ctx.stroke());
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function strokeLine(color, width, points) {
    strokeShape(color, width, () => tracePoints(points));
  }

  // runs `draw` with x, y as the middle, turned and scaled
  function drawAt(x, y, scale, angle, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }

  // drawn at 40px and scaled down, because tiny font sizes come out badly
  function fillText(color, text, x, y, size) {
    drawAt(x, y, size / 40, 0, () => {
      ctx.fillStyle = color;
      ctx.font = '700 40px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 2);
    });
  }

  // ellipses in a circle around 0, 0
  function fillPetals(color, count, distance, radiusX, radiusY) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU;
      fillEllipse(color, Math.cos(angle) * distance, Math.sin(angle) * distance, radiusX, radiusY, angle);
    }
  }

  // a flickering flame standing on x, y
  // different seeds keep neighbours from flickering together
  function drawFlame(x, y, size, seed) {
    const { clock } = state;
    const flicker = 1 + 0.14 * Math.sin(clock * 9 + seed * 5) + 0.08 * Math.sin(clock * 17 + seed);
    fillEllipse('rgba(255,180,60,.16)', x, y - size, size * 2.6);
    fillShape('#ff9d2e', () => {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - size * 0.8, y - size * 0.8, x, y - size * 2.3 * flicker);
      ctx.quadraticCurveTo(x + size * 0.8, y - size * 0.8, x, y);
    });
    fillEllipse('#fff1b0', x, y - size * 0.65, size * 0.26, size * 0.55);
  }

  return {
    fillShape,
    fillEllipse,
    fillPolygon,
    fillRect,
    fillText,
    fillPetals,
    strokeShape,
    strokeLine,
    tracePoints,
    drawAt,
    drawFlame,
  };
})();
