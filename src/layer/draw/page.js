'use strict';
globalThis.FourSeasons ??= {};

// draws one frame, mostly from the back to the front
(() => {
  const { state, ctx } = FourSeasons;
  const { TAU, steadyRandom, pick } = FourSeasons.math;
  const { CELL_WIDTH, grounds } = FourSeasons.ground;
  const { openWidth, resetTransform } = FourSeasons.view;
  const { LIGHTNING_SECONDS } = FourSeasons.weather;
  const { fillEllipse, fillRect, strokeLine, strokeShape } = FourSeasons.brushes;
  const { stampLeaf, drawLeafPile, drawLeafBall, ballShade } = FourSeasons.leaves;
  const { drawPicture } = FourSeasons.pictures;
  const { childrenOf } = FourSeasons.balls;
  const { updateSnowmen, drawArms, drawClothes } = FourSeasons.snowman;
  const { boxTop, floor } = state;

  const SCENES = { ...FourSeasons.holidayScenes, ...FourSeasons.bulgarianScenes };
  // these have something standing on or hanging from the message box, all others go behind it
  const SCENES_ON_MESSAGE_BOX = [
    'stringLights',
    'menorah',
    'sederTable',
    'haftSin',
    'diyas',
    'papelPicado',
    'shoeWithCarrot',
  ];

  const DARK_COLORS = {
    snow: '#efede6',
    snowOutline: 'rgba(0,0,0,.16)',
    snowShade: 'rgba(96,104,122,.26)',
    fallingSnow: 'rgba(239,237,230,.75)',
    thunderSky: 'rgba(0,0,8,.2)',
    flash: '205,215,255',
    flashStrength: 0.13,
    lightningGlow: 'rgba(150,170,255,.22)',
    lightning: '#f4f3ff',
    wind: 'rgba(225,230,240,.16)',
    firefly: '#ffe98a',
    rain: 'rgba(165,195,230,.6)',
  };
  const LIGHT_COLORS = {
    snow: '#ffffff',
    snowOutline: 'rgba(84,104,132,.5)',
    snowShade: 'rgba(110,135,170,.24)',
    fallingSnow: 'rgba(120,140,170,.7)',
    thunderSky: 'rgba(40,50,85,.13)',
    flash: '255,255,255',
    flashStrength: 0.3,
    lightningGlow: 'rgba(90,90,220,.2)',
    lightning: '#6d66d8',
    wind: 'rgba(80,95,125,.2)',
    firefly: '#d99a10',
    rain: 'rgba(60,95,150,.55)',
  };

  const WIND_STREAKS = 7;
  // how far each streak has travelled
  const streakPositions = [];

  let textLayers = [];
  // the lines that textLayers was made from
  let shownTextLines = null;

  // goes underneath what is already there, so the text doesn't get lighter patches around it
  function drawThunderSky(colors) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    if (state.flash > 0) {
      const alpha = (state.flash ** 2 * colors.flashStrength).toFixed(3);
      fillRect(`rgba(${colors.flash},${alpha})`, floor.left, 0, state.width, state.height);
    }
    if (state.settings.thunder) fillRect(colors.thunderSky, floor.left, 0, state.width, state.height);
    ctx.restore();
  }

  // the shapes to erase around the lines of text, one for each layer
  function makeTextLayers() {
    // [margin, opacity] from the outside in, for a soft edge
    const LAYERS = [
      [6, 0.35],
      [3, 0.6],
      [0, 1],
    ];
    const lines = state.textLines;
    return LAYERS.map(([margin, opacity]) => {
      const path = new Path2D();
      for (let i = 0; i < lines.length; i += 4) {
        const [left, top, width, height] = lines.slice(i, i + 4);
        path.roundRect(left - margin, top - margin, width + margin * 2, height + margin * 2, margin + 2);
      }
      return { path, opacity };
    });
  }

  // makes everything drawn so far look like it is behind the text
  function eraseBehindText() {
    if (state.textLines !== shownTextLines) {
      shownTextLines = state.textLines;
      textLayers = makeTextLayers();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    for (const { path, opacity } of textLayers) {
      ctx.globalAlpha = opacity;
      ctx.fill(path);
    }
    ctx.restore();
  }

  // leaves the message box clear, so nothing moves through it while you type
  function drawBehindMessageBox(draw) {
    ctx.save();
    const box = state.messageBox;
    if (box) {
      ctx.beginPath();
      ctx.rect(0, 0, state.width, state.height);
      ctx.roundRect(box.left, box.top, box.width, box.height, box.radius);
      ctx.clip('evenodd');
    }
    draw();
    ctx.restore();
  }

  // things above the message box may land on it, so they stay in front, the rest pass behind it
  function drawAroundMessageBox(things, drawThing) {
    const canLand = (thing) => !thing.isRising && thing.y <= boxTop.top;
    drawBehindMessageBox(() => things.filter((thing) => !canLand(thing)).forEach(drawThing));
    things.filter(canLand).forEach(drawThing);
  }

  function drawLightning(colors) {
    if (!state.lightning) return;
    const { trunk, forks, age } = state.lightning;
    ctx.save();
    ctx.globalAlpha = 1 - age / LIGHTNING_SECONDS;
    ctx.lineJoin = 'round';
    strokeLine(colors.lightningGlow, 11, trunk);
    strokeLine(colors.lightning, 2.6, trunk);
    for (const fork of forks) strokeLine(colors.lightning, 1.3, fork);
    ctx.restore();
  }

  function drawWind(colors) {
    if (Math.abs(state.wind) <= 60) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.rect(floor.left, 0, state.width, state.height);
    ctx.clip();

    const travelWidth = openWidth() + 500;
    const length = Math.abs(state.wind) * 0.55;
    for (let i = 0; i < WIND_STREAKS; i++) {
      const previous = streakPositions[i] ?? steadyRandom(i) * travelWidth;
      const moved = previous + (state.wind * (2 + steadyRandom(i + 9))) / 60;
      // the wind can blow left, so this has to handle negative numbers too
      streakPositions[i] = ((moved % travelWidth) + travelWidth) % travelWidth;

      const x = floor.left - 250 + streakPositions[i];
      const y = state.height * (0.08 + 0.8 * steadyRandom(i + 3)) + Math.sin(state.clock + i) * 14;
      strokeShape(colors.wind, 1.5, () => {
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + length * 0.35, y - 9, x + length * 0.65, y + 9, x + length, y);
      });
    }
    ctx.restore();
  }

  function drawFireflies(colors) {
    // [radius, opacity] of the wide glow, the inner glow and the fly
    const LAYERS = [
      [15, 0.09],
      [8, 0.2],
      [2.4, 1],
    ];
    for (const fly of state.fireflies) {
      const brightness = 0.12 + 0.88 * Math.max(0, Math.sin(fly.phase)) ** 1.5;
      for (const [radius, opacity] of LAYERS) {
        ctx.globalAlpha = opacity * brightness;
        fillEllipse(colors.firefly, fly.x, fly.y, radius * fly.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  // a picture of one flake for each color, stamping it is much faster than drawing every flake
  const snowflakes = {};
  function makeSnowflake(color) {
    const image = document.createElement('canvas');
    image.width = image.height = 16;
    const target = image.getContext('2d');
    target.fillStyle = color;
    target.ellipse(8, 8, 7, 7 * 0.68, 0, 0, TAU);
    target.fill();
    return image;
  }

  function drawSnowflakes({ fallingSnow }) {
    const image = (snowflakes[fallingSnow] ??= makeSnowflake(fallingSnow));
    const scale = state.pixelRatio;
    for (const { x, y, size, phase } of state.flakes) {
      const cos = Math.cos(phase * 0.6) * scale;
      const sin = Math.sin(phase * 0.6) * scale;
      // the flake fills 7 of the 8 pixels from the middle to the edge
      const radius = (size * 1.25 * 8) / 7;
      ctx.setTransform(cos, sin, -sin, cos, x * scale, y * scale);
      ctx.drawImage(image, -radius, -radius, radius * 2, radius * 2);
    }
    resetTransform();
  }

  function drawFlakes(colors) {
    if (state.season === 'winter') return drawSnowflakes(colors);
    for (const { x, y, size, phase, variant } of state.flakes) {
      const flatten = 0.45 + 0.55 * Math.abs(Math.cos(phase * 1.9));
      stampLeaf(state.season, variant, x, y, phase * 1.3 + variant, size, flatten);
    }
    resetTransform();
  }

  function drawSnowPile({ heights, left, right, top }, colors) {
    ctx.beginPath();
    ctx.moveTo(left, top + 1);
    heights.forEach((height, i) => ctx.lineTo(left + (i + 0.5) * CELL_WIDTH, top - height));
    ctx.lineTo(right, top + 1);
    ctx.fillStyle = colors.snow;
    ctx.fill();

    // white snow needs an outline to show up on a light page
    if (!state.isDark) {
      ctx.strokeStyle = colors.snowOutline;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawPiles(colors) {
    for (const ground of grounds) {
      if (!ground.isReady) continue;
      const hasMelted = state.season === 'summer' && !ground.heights.some((height) => height > 0.8);
      if (hasMelted) continue;
      if (state.material === 'winter') drawSnowPile(ground, colors);
      else drawLeafPile(ground);
    }
  }

  // slot is 0 for the first holiday, 1 for the next and so on, so their scenes don't overlap
  function drawScenes(dt) {
    state.holidays.forEach((holiday, slot) => {
      for (const name of holiday.scenes ?? []) {
        const drawScene = () => {
          ctx.lineCap = 'round';
          SCENES[name](slot, dt);
        };
        ctx.save();
        if (SCENES_ON_MESSAGE_BOX.includes(name)) drawScene();
        else drawBehindMessageBox(drawScene);
        ctx.restore();
      }
    });
  }

  function drawHolidayPicture({ picture, variant, x, y, size, phase, isRising, restsFor }) {
    // resting pictures fade out in their last second
    ctx.globalAlpha = restsFor > 0 ? Math.min(1, restsFor) : 1;
    // rising ones and letters are always seen from the front, the rest tumble
    const angle = isRising ? Math.sin(phase) * 0.1 : Math.sin(phase * 0.7) * 1.1 + (variant - 30) * 0.03;
    const facesFront = isRising || picture === 'cyrillicLetter';
    const flatten = facesFront ? 1 : 0.65 + 0.35 * Math.abs(Math.cos(phase));
    drawPicture(picture, variant, x, y, size, angle, flatten);
    ctx.globalAlpha = 1;
  }

  function drawCrumb(crumb, colors) {
    const { x, y, size, angle, outline } = crumb;
    if (crumb.leafKind) {
      const flatten = 0.4 + 0.6 * Math.abs(Math.cos(angle * 1.4));
      stampLeaf(crumb.leafKind, crumb.variant, x, y, angle, size, flatten);
      resetTransform();
      return;
    }

    ctx.beginPath();
    outline.forEach((distance, i) => {
      const cornerAngle = angle + (i / outline.length) * TAU;
      ctx.lineTo(x + Math.cos(cornerAngle) * size * distance, y + Math.sin(cornerAngle) * size * distance);
    });
    ctx.closePath();
    ctx.globalAlpha = Math.min(1, crumb.fadeTimer ?? 1);
    ctx.fillStyle = crumb.color ?? colors.snow;
    ctx.fill();
    if (size > 3) {
      ctx.strokeStyle = colors.snowOutline;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // a smooth line through the middle of every two bumps
  function traceBumpyOutline({ x, y, radius, angle, bumps }) {
    const bumpSize = Math.min(3.5, radius * 0.05);
    const points = bumps.map((bump, i) => {
      const bumpAngle = angle + (i / bumps.length) * TAU;
      const distance = radius + bump * bumpSize;
      return [x + Math.cos(bumpAngle) * distance, y + Math.sin(bumpAngle) * distance];
    });
    const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

    ctx.beginPath();
    ctx.moveTo(...middle(points.at(-1), points[0]));
    points.forEach((point, i) => {
      ctx.quadraticCurveTo(...point, ...middle(point, pick(points, i + 1)));
    });
    ctx.closePath();
  }

  // everything outside a circle that sits a bit to the upper left
  // call it with the ball as the clip, it stays put while the ball turns
  function shadeLowerRight({ x, y, radius }, color) {
    ctx.beginPath();
    ctx.rect(x - radius * 2, y - radius * 2, radius * 4, radius * 4);
    ctx.moveTo(x + radius * 0.84, y - radius * 0.24);
    ctx.arc(x - radius * 0.2, y - radius * 0.24, radius * 1.04, 0, TAU, true);
    ctx.fillStyle = color;
    ctx.fill('evenodd');
  }

  // these turn with the ball, so you can see it roll
  function drawScratches({ x, y, radius, angle, scratches }, color) {
    ctx.lineCap = 'round';
    strokeShape(color, Math.max(1, Math.min(4, radius * 0.03)), () => {
      for (const scratch of scratches) {
        const middleX = x + Math.cos(scratch.angle + angle) * scratch.distance * radius;
        const middleY = y + Math.sin(scratch.angle + angle) * scratch.distance * radius;
        const dx = Math.cos(scratch.tilt + angle) * scratch.length * radius;
        const dy = Math.sin(scratch.tilt + angle) * scratch.length * radius;
        ctx.moveTo(middleX - dx, middleY - dy);
        ctx.lineTo(middleX + dx, middleY + dy);
      }
    });
  }

  function drawSnowball(ball, colors) {
    ctx.save();
    traceBumpyOutline(ball);
    ctx.fillStyle = colors.snow;
    ctx.fill();
    ctx.strokeStyle = colors.snowOutline;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.clip();
    shadeLowerRight(ball, colors.snowShade);
    if (ball.radius > 9) drawScratches(ball, colors.snowShade);
    ctx.restore();
  }

  function drawShadedLeafBall(ball) {
    drawLeafBall(ball);
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, TAU);
    ctx.clip();
    shadeLowerRight(ball, ballShade());
    ctx.restore();
  }

  function drawBall(ball, colors) {
    if (ball.prop) drawPicture(ball.prop.picture, ball.variant, ball.x, ball.y, ball.radius, ball.angle);
    else if (state.material === 'winter') drawSnowball(ball, colors);
    else drawShadedLeafBall(ball);
  }

  // a ball with everything that sits on it
  function drawStack(ball, colors) {
    drawArms(ball);
    drawBall(ball, colors);
    drawClothes(ball);
    for (const child of childrenOf(ball)) drawStack(child, colors);
  }

  // stack by stack, so a ball you hold in front of a snowman also covers its face
  function drawBalls(colors) {
    for (const ball of state.balls) if (!ball.parent) drawStack(ball, colors);
  }

  function drawPowderClouds() {
    for (const { x, y, size, age, color } of state.powderClouds) {
      ctx.globalAlpha = 0.34 * (1 - age);
      fillEllipse(color, x, y, size * (1 + age * 3.4));
    }
    ctx.globalAlpha = 1;
  }

  function drawRain(colors) {
    if (!state.raindrops.length) return;
    ctx.lineCap = 'round';
    strokeShape(colors.rain, 1.2, () => {
      for (const { x, y, speed } of state.raindrops) {
        ctx.moveTo(x, y);
        ctx.lineTo(x - state.wind * 0.022, y - speed * 0.017);
      }
    });

    // two short lines that hop outwards
    strokeShape(colors.rain, 1, () => {
      for (const splash of state.splashes) {
        const distance = 2 + splash.age * 5;
        const y = splash.y - Math.sin(splash.age * Math.PI) * 5;
        for (const side of [-1, 1]) {
          ctx.moveTo(splash.x + side * distance, y);
          ctx.lineTo(splash.x + side * (distance + 1.5), y - 1.5);
        }
      }
    });
  }

  FourSeasons.drawPage = (dt) => {
    const colors = state.isDark ? DARK_COLORS : LIGHT_COLORS;
    ctx.clearRect(0, 0, state.width, state.height);
    drawBehindMessageBox(() => {
      drawLightning(colors);
      drawWind(colors);
      drawFireflies(colors);
      drawFlakes(colors);
    });
    drawPiles(colors);
    drawScenes(dt);
    drawAroundMessageBox(state.holidayPictures, drawHolidayPicture);
    drawAroundMessageBox(state.crumbs, (crumb) => drawCrumb(crumb, colors));
    drawBehindMessageBox(() => {
      drawPowderClouds();
      drawRain(colors);
    });
    // not inside the box, or a chat scrolled halfway under it wipes out the lights that hang there
    drawBehindMessageBox(eraseBehindText);
    drawBehindMessageBox(() => drawThunderSky(colors));
    // balls stay in front, a ball with gaps in it would look broken
    updateSnowmen(dt);
    drawBalls(colors);
  };
})();
