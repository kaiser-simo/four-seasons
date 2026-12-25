'use strict';
globalThis.FourSeasons ??= {};

// what holidays draw around the page, the bulgarian ones are in bulgarian-scenes.js
// every scene gets its slot (which of the active holidays it belongs to) and the seconds since last frame
FourSeasons.holidayScenes = (() => {
  const { state, ctx } = FourSeasons;
  const { TAU, pick, randomAngle, randomBetween, randomInt, steadyRandom } = FourSeasons.math;
  const { hanukkahNight } = FourSeasons.dates;
  const { openWidth } = FourSeasons.layout;
  const { fillShape, fillEllipse, fillPolygon, fillRect, strokeShape, strokeLine, drawAt, drawFlame } =
    FourSeasons.brushes;
  const { drawPicture } = FourSeasons.pictures;
  const { drawOnMessageBox, drawRow, drawHanging, drawLantern } = FourSeasons.sceneHelpers;
  const { boxTop, floor } = state;

  // a string of blinking bulbs along the message box
  function stringLights() {
    const COLORS = ['#ff5a4d', '#ffcf4a', '#4fd17f', '#5aa9ff', '#ff8ad0'];
    const left = boxTop.isReady ? boxTop.left + 8 : floor.left;
    const right = boxTop.isReady ? boxTop.right - 8 : state.width;
    const y = boxTop.isReady ? boxTop.top + 3 : 6;
    const bulbCount = Math.round((right - left) / 24);

    strokeShape('#2f6b45', 1.6, () => {
      const points = bulbCount * 6;
      for (let i = 0; i <= points; i++) {
        ctx.lineTo(left + ((right - left) * i) / points, y + Math.abs(Math.sin((i / 6) * Math.PI)) * 4);
      }
    });

    for (let i = 0; i < bulbCount; i++) {
      const x = left + ((right - left) * (i + 0.5)) / bulbCount;
      const color = pick(COLORS, i);
      const brightness = 0.55 + 0.45 * Math.sin(state.clock * 1.6 + i * 2.1);
      ctx.globalAlpha = 0.24 * brightness;
      fillEllipse(color, x, y + 8, 9);
      ctx.globalAlpha = 0.5 + 0.5 * brightness;
      fillEllipse(color, x, y + 8, 3, 4.2);
      ctx.globalAlpha = 1;
    }
  }

  // one more candle each night, plus the shamash that lights them
  function menorah(slot) {
    const BRASS = '#cfa23a';
    // all eight when it is shown outside of hanukkah
    const night = hanukkahNight(new Date()) || 8;

    const drawCandle = (x, y, isLit, seed) => {
      fillRect(BRASS, x - 3, y, 6, 3);
      if (!isLit) return;
      fillRect('#e9f0fa', x - 1.7, y - 13, 3.4, 13);
      drawFlame(x, y - 13, 3.4, seed);
    };

    drawOnMessageBox(slot, 92, () => {
      for (let arm = 1; arm <= 4; arm++) {
        strokeShape(BRASS, 3.4, () => ctx.arc(0, -52, arm * 10, 0, Math.PI));
      }
      strokeLine(BRASS, 3.6, [
        [0, -64],
        [0, -3],
      ]);
      fillPolygon(BRASS, [
        [-17, 0],
        [17, 0],
        [8, -7],
        [-8, -7],
      ]);

      drawCandle(0, -66, true, 9);
      // filled from the right, skipping the shamash in the middle
      for (let i = 0; i < 8; i++) {
        const place = i < 4 ? 4 - i : 3 - i;
        drawCandle(place * 10, -55, i < night, i);
      }
    });
  }

  const FIREWORK_SECONDS = 1.5;

  function makeRocket() {
    return {
      x: floor.left + randomBetween(0.1, 0.9) * openWidth(),
      y: state.height * randomBetween(0.1, 0.44),
      // from 0 at the bottom of the page to 1 where it bursts
      climbed: 0,
      // seconds since it burst
      age: 0,
      color: pick(['#ffd35c', '#ff7a66', '#7ec8ff', '#b8f08a', '#e79bff'], Math.random() * 5),
      sparkCount: 26 + randomInt(16),
      radius: randomBetween(60, 120),
      turn: Math.random(),
    };
  }

  function drawClimbingRocket({ x, y, climbed, color }) {
    const currentY = state.height + (y - state.height) * Math.sin(Math.min(1, climbed) * (Math.PI / 2));
    ctx.globalAlpha = 0.6;
    strokeLine(color, 1.6, [
      [x, currentY],
      [x, currentY + 16],
    ]);
    ctx.globalAlpha = 1;
  }

  function drawBurst(rocket) {
    const { age, color, sparkCount } = rocket;
    const spread = 1 - Math.exp(-age * 3.2);
    const fade = Math.max(0, 1 - age / FIREWORK_SECONDS);
    ctx.globalAlpha = fade;
    for (let i = 0; i < sparkCount; i++) {
      const angle = (i / sparkCount) * TAU + rocket.turn;
      // every other spark stays closer, which makes an inner ring
      const distance = rocket.radius * spread * (i % 2 ? 1 : 0.66);
      const x = rocket.x + Math.cos(angle) * distance + state.wind * age * 0.2;
      const y = rocket.y + Math.sin(angle) * distance + age * age * 34;
      strokeLine(color, 1.8, [
        [x, y],
        [x - Math.cos(angle) * 8 * fade, y - Math.sin(angle) * 8 * fade],
      ]);
    }
    ctx.globalAlpha = 1;
  }

  function fireworks(slot, dt) {
    const memory = (state.holidayMemory.fireworks ??= { rockets: [], nextAt: 0 });
    if (state.clock > memory.nextAt) {
      const pause = state.reducedMotion.matches ? 2.6 : 1.1;
      memory.nextAt = state.clock + pause + Math.random() * 1.2;
      memory.rockets.push(makeRocket());
    }

    memory.rockets = memory.rockets.filter((rocket) => rocket.age < FIREWORK_SECONDS);
    for (const rocket of memory.rockets) {
      if (rocket.climbed < 1) {
        rocket.climbed += dt * 1.5;
        drawClimbingRocket(rocket);
      } else {
        rocket.age += dt;
        drawBurst(rocket);
      }
    }
  }

  // lanterns hang from every other place on the line
  function redLanterns(slot) {
    drawHanging(slot, { color: 'rgba(160,110,40,.7)', spacing: 62, sag: 20 }, (x, y, index, sway) => {
      if (index % 2 === 0) drawLantern(x, y, 13, '#c92f26', sway);
    });
  }

  function moonLanterns(slot) {
    drawHanging(slot, { color: 'rgba(160,110,40,.6)', spacing: 62, sag: 18 }, (x, y, index, sway) => {
      const color = pick(['#d9582b', '#d99a2b', '#b83a56'], index / 2);
      if (index % 2 === 0) drawLantern(x, y, 11, color, sway);
    });
  }

  function fullMoon(slot) {
    drawAt(state.width - 120 - slot * 90, 118, 1, 0, () => {
      fillEllipse('rgba(255,236,170,.08)', 0, 0, 78);
      fillEllipse('rgba(255,236,170,.12)', 0, 0, 60);
      fillEllipse('#f8e7ae', 0, 0, 44);
      fillEllipse('#ecd691', -14, -10, 9);
      fillEllipse('#ecd691', 12, 12, 12, 9);
      fillEllipse('#ecd691', 15, -17, 5);
    });
  }

  function drawMatzahPlate() {
    fillEllipse('#dfe6ee', -12, -4, 22, 4);
    fillPolygon('#e7c98a', [
      [-28, -7],
      [4, -7],
      [1, -21],
      [-25, -21],
    ]);
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 3; row++) fillEllipse('#b98d47', -21 + column * 6, -18 + row * 4, 0.9);
    }
  }

  function drawWineCup() {
    const GOLD = '#c9b56a';
    strokeLine(GOLD, 2.4, [
      [24, -3],
      [24, -14],
    ]);
    fillEllipse(GOLD, 24, -2, 7, 2);
    fillShape(GOLD, () => {
      ctx.moveTo(15, -30);
      ctx.quadraticCurveTo(16, -12, 24, -13);
      ctx.quadraticCurveTo(32, -12, 33, -30);
    });
    fillEllipse('#7a1f35', 24, -29.5, 8.4, 2.4);
  }

  // matzah, a cup of wine and spring flowers on a white cloth
  function sederTable(slot) {
    drawOnMessageBox(slot, 92, () => {
      fillPolygon('#f4efe2', [
        [-46, -1],
        [46, -1],
        [42, 6],
        [-42, 6],
      ]);
      drawMatzahPlate();
      drawWineCup();
      for (let i = 0; i < 3; i++) {
        const x = 39 + i * 6;
        const extraHeight = (i % 2) * 6;
        strokeLine('#5f9a4a', 1.2, [
          [39 + i * 3, -2],
          [x, -20 - extraHeight],
        ]);
        drawPicture('flower', i + 2, x, -21 - extraHeight, 4, 0);
      }
    });
  }

  function drawSprouts() {
    fillEllipse('#c98b4a', -38, -3, 19, 5);
    for (let i = 0; i < 26; i++) {
      const x = -54 + i * 1.28;
      const sway = Math.sin(state.clock * 1.4 + i * 0.5) * 1.6 + state.wind * 0.012;
      strokeLine(i % 2 ? '#5fa546' : '#7cc05d', 1.6, [
        [x, -5],
        [x + sway, -22 - steadyRandom(i) * 7],
      ]);
    }
    fillRect('#c4303a', -56, -11, 36, 3.4);
  }

  function drawHyacinth() {
    strokeLine('#4f8a3f', 3, [
      [2, 0],
      [2, -18],
    ]);
    for (let i = 0; i < 16; i++) {
      const x = 2 + ((i % 3) - 1) * 4.4;
      fillEllipse(pick(['#8a6fd0', '#a58be0'], i), x, -16 - Math.floor(i / 3) * 4.6, 3.2);
    }
    fillPolygon('#4f8a3f', [
      [-2, 0],
      [-9, -20],
      [2, -3],
    ]);
  }

  function drawGoldfishBowl() {
    fillEllipse('rgba(150,200,230,.32)', 38, -17, 18, 17);
    fillEllipse('rgba(90,170,215,.4)', 38, -14, 16.6, 13.5);
    strokeShape('rgba(200,230,245,.8)', 1.2, () => ctx.ellipse(38, -32, 10, 2.4, 0, 0, TAU));

    const swim = state.clock * 0.9;
    const facing = Math.sin(swim) > 0 ? -1 : 1;
    drawAt(38 + Math.cos(swim) * 7, -14 + Math.sin(swim * 2) * 2.4, 1, 0, () => {
      fillEllipse('#f0712a', 0, 0, 5, 2.9);
      fillPolygon('#f0712a', [
        [facing * -4, 0],
        [facing * -9, -3.4],
        [facing * -9, 3.4],
      ]);
      fillEllipse('#222', facing * 2.8, -0.7, 0.7);
    });
  }

  function haftSin(slot) {
    drawOnMessageBox(slot, 118, () => {
      drawSprouts();
      drawHyacinth();
      drawGoldfishBowl();
    });
  }

  // brings a position back into 0 to width, also when it is negative
  const wrap = (position, width) => ((position % width) + width) % width;

  function drawBats() {
    const color = state.isDark ? '#59506e' : '#2c2638';
    const travelWidth = openWidth() + 160;
    for (let i = 0; i < 6; i++) {
      const travelled = state.clock * (36 + steadyRandom(i) * 34) + steadyRandom(i + 5) * travelWidth;
      const direction = i % 2 ? 1 : -1;
      const x = floor.left - 80 + wrap(travelled * direction, travelWidth);
      const y = state.height * (0.08 + 0.34 * steadyRandom(i + 9)) + Math.sin(state.clock * 1.4 + i) * 18;
      const flap = Math.sin(state.clock * 13 + i) * 0.55;

      drawAt(x, y, 8 + steadyRandom(i) * 5, 0, () => {
        fillEllipse(color, 0, 0, 0.3, 0.42);
        for (const side of [-1, 1]) {
          fillPolygon(color, [
            [0, -0.1],
            [side * 0.8, -0.5 - flap],
            [side * 1.7, 0.05 - flap],
            [side * 1.15, 0.05 - flap * 0.5],
            [side * 0.8, 0.4 - flap * 0.4],
            [side * 0.4, 0.2],
            [0, 0.3],
          ]);
        }
        for (const side of [-1, 1]) {
          fillPolygon(color, [
            [side * 0.26, -0.25],
            [side * 0.2, -0.72],
            [0, -0.38],
          ]);
        }
      });
    }
  }

  // crosses the page once every 20 seconds, faint near the edges
  function drawGhost() {
    const progress = (state.clock * 0.05) % 1;
    const x = floor.left + progress * openWidth();
    const y = state.height * 0.68 + Math.sin(state.clock * 1.1) * 12;
    ctx.globalAlpha = 0.5 * Math.sin(progress * Math.PI);
    drawAt(x, y, 24, Math.sin(state.clock) * 0.06, () => {
      fillShape(state.isDark ? '#f1eff7' : '#8f8aa3', () => {
        ctx.moveTo(-0.8, 1);
        ctx.lineTo(-0.8, -0.2);
        ctx.arc(0, -0.2, 0.8, Math.PI, 0);
        ctx.lineTo(0.8, 1);
        for (let i = 0; i < 4; i++) {
          const ripple = Math.sin(state.clock * 4 + i) * 0.1;
          ctx.quadraticCurveTo(0.6 - i * 0.4, 0.6 + ripple, 0.4 - i * 0.4, 1);
        }
      });
      fillEllipse('#2a2536', -0.28, -0.2, 0.12, 0.17);
      fillEllipse('#2a2536', 0.28, -0.2, 0.12, 0.17);
      fillEllipse('#2a2536', 0, 0.16, 0.1, 0.14);
    });
    ctx.globalAlpha = 1;
  }

  function drawFog() {
    const color = state.isDark ? 'rgba(170,160,200,.07)' : 'rgba(110,100,140,.09)';
    const travelWidth = openWidth() + 400;
    for (let i = 0; i < 7; i++) {
      const travelled = steadyRandom(i + 20) * travelWidth + state.clock * (8 + i * 2);
      const x = floor.left - 200 + (travelled % travelWidth);
      fillEllipse(color, x, state.height - 14, 190, 30 + 8 * Math.sin(state.clock * 0.5 + i));
    }
  }

  function spookyNight() {
    drawBats();
    drawGhost();
    drawFog();
  }

  function drawSparklers(dt) {
    const sticks = [state.width - 46, floor.left + 46];
    const tipY = state.height - 74;
    const sparks = (state.holidayMemory.sparks ??= []);
    if (sparks.length < 60) {
      for (const x of sticks) sparks.push({ x, angle: randomAngle(), age: 0 });
    }

    for (const x of sticks) {
      strokeLine('#8a8a8a', 2, [
        [x, state.height - 6],
        [x, tipY],
      ]);
    }

    for (const spark of sparks) spark.age += dt * 2.4;
    state.holidayMemory.sparks = sparks.filter((spark) => spark.age < 1);
    for (const { x, angle, age } of state.holidayMemory.sparks) {
      const distance = 5 + age * 24;
      ctx.globalAlpha = 1 - age;
      strokeLine('#ffd873', 1.3, [
        [x + Math.cos(angle) * distance, tipY + Math.sin(angle) * distance],
        [x + Math.cos(angle) * (distance + 6), tipY + Math.sin(angle) * (distance + 6)],
      ]);
    }
    ctx.globalAlpha = 1;
  }

  // clay lamps along the message box, and a sparkler at each side of the page
  function diyas(slot, dt) {
    drawRow(62, (x, y, index) => {
      fillShape('#a5562a', () => {
        ctx.moveTo(x - 11, y - 8);
        ctx.quadraticCurveTo(x, y + 4, x + 11, y - 8);
        ctx.quadraticCurveTo(x, y - 4, x - 11, y - 8);
      });
      fillEllipse('#d9893a', x, y - 7.4, 8.6, 1.9);
      drawFlame(x + 1, y - 8, 4, index);
    });
    drawSparklers(dt);
  }

  // a paper flag with a scalloped edge and three round holes
  function drawPaperFlag(color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(-17, 0, 34, 24);
    for (let i = 0; i < 4; i++) ctx.arc(-12.75 + i * 8.5, 24, 4.25, 0, Math.PI);
    ctx.moveTo(5, 11);
    ctx.arc(0, 11, 5, 0, TAU, true);
    for (const x of [-11, 11]) {
      ctx.moveTo(x + 2.4, 11);
      ctx.arc(x, 11, 2.4, 0, TAU, true);
    }
    ctx.fill('evenodd');
  }

  // cut-paper banners and candles
  function papelPicado(slot) {
    const COLORS = ['#e6337a', '#f7a600', '#2ba6a0', '#7b4fc4', '#ef6a1f'];
    drawHanging(slot, { color: 'rgba(120,120,120,.6)', spacing: 44, sag: 10 }, (x, y, index, sway) => {
      drawAt(x, y, 1, sway, () => drawPaperFlag(pick(COLORS, index)));
    });
    drawRow(130, (x, y, index) => {
      const height = 13 + steadyRandom(index) * 9;
      fillRect('#f3e6cf', x - 3.5, y - height, 7, height);
      drawFlame(x, y - height, 3.6, index);
    });
  }

  function drawCrescent(y) {
    fillShape('#e8c25a', () => {
      ctx.arc(0, y, 16, 0.6, TAU - 0.6);
      ctx.arc(7.5, y, 11, TAU - 0.95, 0.95, true);
    });
  }

  function drawStar(y, radius) {
    const points = Array.from({ length: 10 }, (_, i) => {
      const distance = i % 2 ? radius * 0.42 : radius;
      const angle = -Math.PI / 2 + (i / 10) * TAU;
      return [Math.cos(angle) * distance, y + Math.sin(angle) * distance];
    });
    fillPolygon('#e8c25a', points);
  }

  // moons, stars and a lantern hanging from the top of the page
  function crescentMoons(slot) {
    // place: across the page, from 0 to 1
    const HANGING = [
      { place: 0.12, length: 74, drawEnd: (y) => drawCrescent(y + 16) },
      { place: 0.3, length: 40, drawEnd: (y) => drawStar(y + 9, 9) },
      { place: 0.5, length: 62, drawEnd: (y) => drawLantern(0, y - 6, 12, '#2f7f78', 0) },
      { place: 0.7, length: 36, drawEnd: (y) => drawStar(y + 9, 9) },
      { place: 0.88, length: 78, drawEnd: (y) => drawCrescent(y + 16) },
    ];
    HANGING.forEach(({ place, length, drawEnd }, i) => {
      const endY = slot * 14 + length * 0.7;
      const sway = Math.sin(state.clock * 0.9 + i) * 0.05;
      drawAt(floor.left + place * openWidth(), 0, 1, sway, () => {
        strokeLine('rgba(200,165,80,.6)', 1, [
          [0, 0],
          [0, endY],
        ]);
        drawEnd(endY);
      });
    });
  }

  // orange, and the red, white and blue of the dutch flag
  function bunting(slot) {
    const COLORS = ['#f27a1a', '#c8322c', '#f5f1e8', '#2f56a6'];
    drawHanging(slot, { color: 'rgba(150,150,150,.7)', spacing: 34, sag: 14 }, (x, y, index, sway) => {
      drawAt(x, y, 1, sway, () => {
        fillPolygon(pick(COLORS, index), [
          [-11, 0],
          [11, 0],
          [0, 21],
        ]);
      });
    });
  }

  // dutch children leave a shoe out, with a carrot for the horse
  function shoeWithCarrot(slot) {
    drawOnMessageBox(slot, 78, () => {
      fillShape('#7b4a26', () => {
        ctx.moveTo(-34, 0);
        ctx.lineTo(-34, -27);
        ctx.quadraticCurveTo(-22, -31, -9, -27);
        ctx.quadraticCurveTo(-6, -14, 16, -13);
        ctx.quadraticCurveTo(35, -11, 34, 0);
      });
      fillRect('#4c2c15', -34, -3.5, 68, 3.5);
      for (let i = 0; i < 3; i++) {
        strokeLine('#f0e2c8', 1.6, [
          [-10 + i * 6, -22 + i * 3],
          [-4 + i * 6, -17 + i * 1.6],
        ]);
      }
      drawAt(-21, -26, 1, 0.16, () => {
        fillPolygon('#ee7b22', [
          [-6, 6],
          [6, 6],
          [4, -14],
          [-4, -14],
        ]);
        for (const x of [-5, 0, 5]) {
          strokeLine('#4f9a3c', 2.4, [
            [0, -13],
            [x, -26],
          ]);
        }
      });
    });
  }

  return {
    stringLights,
    menorah,
    fireworks,
    redLanterns,
    moonLanterns,
    fullMoon,
    sederTable,
    haftSin,
    spookyNight,
    diyas,
    papelPicado,
    crescentMoons,
    bunting,
    shoeWithCarrot,
  };
})();
