'use strict';
globalThis.FourSeasons ??= {};

// what the bulgarian holidays draw around the page
// they get the same slot and dt as the ones in holiday-scenes.js
FourSeasons.bulgarianScenes = (() => {
  const { state, ctx } = FourSeasons;
  const { TAU, pick, randomAround, randomBetween, steadyRandom } = FourSeasons.math;
  const { openWidth } = FourSeasons.layout;
  const { fillShape, fillEllipse, fillPolygon, fillRect, strokeShape, strokeLine, drawAt } =
    FourSeasons.brushes;
  const { PARTY_COLORS, drawPicture } = FourSeasons.pictures;
  const { drawHanging } = FourSeasons.sceneHelpers;
  const { floor } = state;

  function drawKukerFur(color) {
    for (let row = 0; row < 6; row++) {
      for (let column = 0; column < 9; column++) {
        const x = -19 + column * 4.75 + steadyRandom(column + row * 9) * 2;
        const y = -58 + row * 9;
        const isShadow = steadyRandom(column * 3 + row) > 0.6;
        const swing = Math.sin(state.clock * 8.4 + column) * 1.3;
        // wider towards the bottom
        strokeLine(isShadow ? 'rgba(0,0,0,.18)' : color, 4.6, [
          [x * (0.72 + row * 0.07), y],
          [x * (0.78 + row * 0.075) + swing, y + 13],
        ]);
      }
    }
  }

  function drawKukerBells() {
    for (let i = -2; i <= 2; i++) {
      fillEllipse('#d7a63a', i * 7.4, -25 + Math.sin(state.clock * 12 + i) * 1.2, 4, 4.8);
      fillEllipse('#8a6418', i * 7.4, -21.5, 1.4);
    }
  }

  function drawKukerMask(color) {
    fillEllipse(color, 0, -70, 13, 17);
    for (const side of [-1, 1]) {
      strokeShape('#efe3c6', 5, () => {
        ctx.moveTo(side * 9, -82);
        ctx.quadraticCurveTo(side * 24, -90, side * 19, -108);
      });
      fillEllipse('#fff', side * 5, -74, 3.4);
      fillEllipse('#1c1714', side * 5, -74, 1.6);
    }

    fillPolygon('#1c1714', [
      [-7, -63],
      [7, -63],
      [5, -57],
      [-5, -57],
    ]);
    for (let i = -2; i <= 2; i++) fillRect('#fff', i * 2.6 - 1, -63, 1.9, 2.4);

    for (let i = 0; i < 5; i++) {
      const flutter = Math.sin(state.clock * 6 + i) * 3;
      strokeLine(pick(PARTY_COLORS, i), 2, [
        [-8 + i * 4, -86],
        [-12 + i * 6 + flutter, -98 - (i % 2) * 4],
      ]);
    }
  }

  // shaggy dancers with horned masks and bells, hopping along the bottom of the page
  function kukeri() {
    const FUR_COLORS = ['#d8cbb4', '#6b4a32', '#b98a55', '#3c332d'];
    const MASK_COLORS = ['#b52b26', '#e3b23c', '#2f6f4f', '#f0e4cc'];
    for (let i = 0; i < 4; i++) {
      const travelled = (state.clock * 34 + i * 128) % (openWidth() + 300);
      const step = Math.sin(state.clock * 4.2 + i * 1.1);
      const y = state.height - 8 - Math.abs(step) * 13;
      drawAt(floor.left - 150 + travelled, y, 1, step * 0.13, () => {
        fillRect('#4a3526', -11, -14, 7, 14);
        fillRect('#4a3526', 4, -14, 7, 14);
        drawKukerFur(pick(FUR_COLORS, i));
        drawKukerBells();
        drawKukerMask(pick(MASK_COLORS, i));
      });
    }
  }

  function drawEmbers(centerX, y, halfWidth) {
    const glow = 0.85 + 0.15 * Math.sin(state.clock * 2.1);
    const glowRadius = halfWidth * 1.35;
    ctx.save();
    ctx.translate(centerX, y);
    // flat, as if seen from the side
    ctx.scale(1, 0.26);
    const gradient = ctx.createRadialGradient(0, 0, 10, 0, 0, glowRadius);
    gradient.addColorStop(0, `rgba(255,110,30,${0.5 * glow})`);
    gradient.addColorStop(1, 'rgba(255,80,10,0)');
    fillShape(gradient, () => ctx.arc(0, 0, glowRadius, 0, TAU));
    ctx.restore();

    for (let i = 0; i < 190; i++) {
      const angle = steadyRandom(i) * TAU;
      const distance = Math.sqrt(steadyRandom(i + 300));
      const heat = 0.5 + 0.5 * Math.sin(state.clock * (1 + steadyRandom(i + 7) * 2.4) + i);
      const color = heat > 0.72 ? '#ffc04d' : heat > 0.38 ? '#f2601c' : '#7a2412';
      fillEllipse(
        color,
        centerX + Math.cos(angle) * distance * halfWidth,
        y + Math.sin(angle) * distance * 11,
        2.6 + steadyRandom(i + 50) * 3.4,
        2 + steadyRandom(i + 60) * 1.8,
        angle,
      );
    }
  }

  function drawEmberSparks(centerX, y, halfWidth, dt) {
    const sparks = (state.holidayMemory.emberSparks ??= []);
    if (sparks.length < 46 && Math.random() < 0.5) {
      sparks.push({
        x: centerX + randomAround(halfWidth * 1.8),
        y,
        speed: randomBetween(34, 92),
        age: 0,
        phase: Math.random() * 9,
      });
    }

    for (const spark of sparks) spark.age += dt * 0.42;
    state.holidayMemory.emberSparks = sparks.filter((spark) => spark.age < 1);
    for (const spark of state.holidayMemory.emberSparks) {
      spark.y -= spark.speed * dt;
      spark.x += (Math.sin(state.clock * 2.4 + spark.phase) * 13 + state.wind * 0.5) * dt;
      ctx.globalAlpha = 1 - spark.age;
      fillEllipse('#ffb347', spark.x, spark.y, 1.5);
    }
    ctx.globalAlpha = 1;
  }

  // step goes from -1 to 1 and moves the legs and arms
  function drawFireDancer(step, isWoman) {
    const SKIN = '#e2b48c';
    const SHIRT = '#f6f0e2';
    const RED = '#c4302b';
    strokeLine(SKIN, 3.6, [
      [-1, -20],
      [step * 7, 0],
    ]);
    strokeLine(SKIN, 3.6, [
      [1, -20],
      [-step * 7, -Math.max(0, step) * 4],
    ]);

    if (isWoman) {
      fillPolygon('#8e1f24', [
        [-6, -36],
        [6, -36],
        [12 + step, -10],
        [-12 + step, -10],
      ]);
    } else {
      fillPolygon('#f1eadb', [
        [-6, -36],
        [6, -36],
        [7, -16],
        [-7, -16],
      ]);
    }

    fillPolygon(SHIRT, [
      [-7, -50],
      [7, -50],
      [6, -33],
      [-6, -33],
    ]);
    fillRect(RED, -6.6, -37, 13.2, 4);
    for (const side of [-1, 1]) {
      strokeLine(SHIRT, 4, [
        [side * 6, -47],
        [side * 17, -52 - side * step * 2],
      ]);
    }
    for (const side of [-1, 1]) fillEllipse(SKIN, side * 18.5, -52.5 - side * step * 2, 2.3);

    fillEllipse(SKIN, 0, -57, 5.4);
    fillShape('#3a2618', () => ctx.arc(0, -58, 5.8, Math.PI, TAU));
    if (isWoman) {
      fillPolygon(RED, [
        [-5.6, -59],
        [5.6, -59],
        [4, -64],
        [-4, -64],
      ]);
    }
  }

  // two dancers crossing glowing embers
  function nestinari(slot, dt) {
    const centerX = (floor.left + state.width) / 2;
    const halfWidth = Math.min(330, openWidth() * 0.36);
    const y = state.height - 13;
    drawEmbers(centerX, y, halfWidth);
    drawEmberSparks(centerX, y, halfWidth, dt);

    for (let i = 0; i < 2; i++) {
      // there in the first half and back in the second
      const progress = (state.clock * 0.045 + i * 0.5) % 1;
      const direction = progress < 0.5 ? 1 : -1;
      const across = progress < 0.5 ? progress * 4 - 1 : 3 - progress * 4;
      const step = Math.sin(state.clock * 5.4 + i * 2);
      const x = centerX + across * halfWidth * 0.92;
      drawAt(x, y - Math.abs(step) * 3, 1, direction * 0.04, () => drawFireDancer(step, i === 1));
    }
  }

  // a decorated cornel branch, used to tap people on the back for luck
  function drawSurvachka() {
    strokeLine('#8a6238', 3, [
      [0, 0],
      [0, 50],
    ]);
    const HOOPS = [
      { y: 14, width: 11 },
      { y: 25, width: 9 },
      { y: 36, width: 7 },
    ];
    for (const { y, width } of HOOPS) {
      strokeShape('#a67a48', 2.4, () => ctx.ellipse(0, y, width, 4.6, 0, 0, TAU));
    }
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      fillEllipse(
        pick(['#d6332c', '#f5efe0', '#e7b63c', '#3b8f57'], i),
        side * (9 - i * 0.7),
        12 + i * 5,
        2.8,
      );
    }
  }

  function survachki(slot) {
    drawHanging(slot, { color: 'rgba(150,120,80,.7)', spacing: 60, sag: 12 }, (x, y, index, sway) => {
      if (index % 2) drawPicture('popcorn', index, x, y + 6, 5, 0);
      else drawAt(x, y, 1, sway, drawSurvachka);
    });
  }

  function grapevine(slot) {
    const VINE_LEAF = [
      [0, -0.2],
      [0.5, 0.1],
      [1, 0],
      [0.75, 0.6],
      [0.9, 1.1],
      [0.3, 1],
      [0, 1.5],
      [-0.3, 1],
      [-0.9, 1.1],
      [-0.75, 0.6],
      [-1, 0],
      [-0.5, 0.1],
    ];
    drawHanging(slot, { color: '#6d5030', spacing: 40, sag: 14 }, (x, y, index, sway) => {
      const lean = index % 2 ? 0.5 : -0.5;
      drawAt(x, y, 9, sway + lean, () => fillPolygon('#5f8f3e', VINE_LEAF));
      if (index % 3 === 0) drawPicture('grapes', index, x + 13, y + 12, 9, sway);
    });
  }

  function martenitsi(slot) {
    drawHanging(slot, { color: '#c9252c', spacing: 50, sag: 12 }, (x, y, index, sway) => {
      // moved down, so it swings from the top instead of the middle
      drawAt(x, y, 14, sway, () => drawPicture('martenitsa', index, 0, 1.05, 1, 0));
    });
  }

  function drawRose([outerColor, petalColor, centerColor]) {
    fillEllipse(outerColor, 0, 0, 1);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * TAU;
      fillEllipse(petalColor, Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0.46, 0.38, i);
    }
    fillEllipse(centerColor, 0, 0, 0.42);
    fillEllipse(outerColor, 0.06, 0.04, 0.16);
  }

  function roseGarland(slot) {
    const ROSE_COLORS = [
      ['#d9668a', '#ec9db6', '#f7c7d5'],
      ['#c24a73', '#e283a1', '#f3b3c6'],
    ];
    drawHanging(slot, { color: '#4f8040', spacing: 38, sag: 16 }, (x, y, index, sway) => {
      drawAt(x + 9, y + 3, 6, sway + 0.6, () => fillEllipse('#5f9a4a', 0, 0, 1, 0.5));
      drawAt(x, y + 3, index % 2 ? 6.5 : 9, sway, () => drawRose(pick(ROSE_COLORS, index)));
    });
  }

  function drawSun(x, y) {
    const pointAt = (angle, distance) => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * TAU + state.clock * 0.08;
      fillPolygon('#f3c14b', [pointAt(angle - 0.1, 30), pointAt(angle, 43), pointAt(angle + 0.1, 30)]);
    }
    fillEllipse('#f7d06a', x, y, 26);
  }

  // herbs and flowers, and the midsummer sun
  function herbGarland(slot) {
    drawHanging(slot, { color: '#5f8f3e', spacing: 34, sag: 14 }, (x, y, index, sway) => {
      // upside down, hanging by the stem
      drawAt(x, y, 9, sway + Math.PI, () => drawPicture('herb', index, 0, -0.7, 1, 0));
      if (index % 2) drawPicture('flower', index, x + 10, y + 3, 5, 0);
    });
    drawSun(state.width - 92 - slot * 90, 112);
  }

  return { kukeri, nestinari, survachki, grapevine, martenitsi, roseGarland, herbGarland };
})();
