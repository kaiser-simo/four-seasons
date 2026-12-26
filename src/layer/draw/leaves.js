'use strict';
globalThis.FourSeasons ??= {};

// autumn leaves and spring petals, and the piles and balls made of them
FourSeasons.leaves = (() => {
  const { state, ctx } = FourSeasons;
  const { TAU, GOLDEN_ANGLE, clamp, steadyRandom, pick } = FourSeasons.math;
  const { CELL_WIDTH } = FourSeasons.ground;

  const SPRITE_SIZE = 64;

  // forgotten together with the ball
  const ballPictures = new WeakMap();

  // piles change slowly, so they are not drawn again on every frame
  const PILE_REDRAW_EVERY_MS = 50;
  // room around a pile for leaves that stick out
  const PILE_MARGIN = 14;
  const pilePictures = new Map();

  // looks of the two kinds, sizes are in pixels
  // undersideColor: seen between the leaves of a pile or ball
  // cellsPerLeaf: how many cells of a pile each leaf covers
  const KINDS = {
    autumn: {
      colors: ['#c9512b', '#e08b2e', '#dcae3f', '#a23d24', '#b5702f'],
      shapes: ['oval', 'maple'],
      undersideColor: '#7d4420',
      outlineColor: 'rgba(60,25,5,.45)',
      stemEnd: 18,
      layerHeight: 6.5,
      leafSize: 9,
      cellsPerLeaf: 2,
      ballLeafScale: 1,
      ballShade: 'rgba(55,18,0,.34)',
    },
    spring: {
      colors: ['#f4b8c8', '#f8d0da', '#ec9fb5', '#fbe4ea'],
      shapes: ['petal'],
      undersideColor: '#e3a0b4',
      outlineColor: 'rgba(190,80,110,.3)',
      stemEnd: -4,
      layerHeight: 4,
      leafSize: 5.5,
      cellsPerLeaf: 1,
      ballLeafScale: 0.8,
      ballShade: 'rgba(150,50,85,.24)',
    },
  };

  const MAPLE_LEAF = [
    [-16, 0],
    [-14, -12],
    [-22, -20],
    [-6, -17],
    [-2, -28],
    [7, -14],
    [17, -17],
    [14, -7],
    [28, 0],
    [14, 7],
    [17, 17],
    [7, 14],
    [-2, 28],
    [-6, 17],
    [-22, 20],
    [-14, 12],
  ];

  const SHAPES = {
    oval(sprite) {
      sprite.moveTo(-27, 0);
      sprite.quadraticCurveTo(-8, -19, 25, 0);
      sprite.quadraticCurveTo(-8, 19, -27, 0);
    },
    petal(sprite) {
      sprite.moveTo(-24, 0);
      sprite.bezierCurveTo(-14, -22, 14, -22, 24, -8);
      sprite.lineTo(18, 0);
      sprite.lineTo(24, 8);
      sprite.bezierCurveTo(14, 22, -14, 22, -24, 0);
    },
    maple(sprite) {
      for (const [x, y] of MAPLE_LEAF) sprite.lineTo(x, y);
    },
  };

  function makeSprite(kind, color, shape) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SPRITE_SIZE;
    const sprite = canvas.getContext('2d');
    sprite.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2);
    sprite.lineJoin = sprite.lineCap = 'round';
    sprite.lineWidth = 2;
    sprite.fillStyle = color;
    sprite.strokeStyle = kind.outlineColor;

    sprite.beginPath();
    SHAPES[shape](sprite);
    sprite.closePath();
    sprite.fill();
    sprite.stroke();

    sprite.beginPath();
    sprite.moveTo(-30, 0);
    sprite.lineTo(kind.stemEnd, 0);
    sprite.stroke();
    return canvas;
  }

  // drawn once each and then stamped, because a pile can have thousands
  for (const kind of Object.values(KINDS)) {
    kind.sprites = kind.colors.flatMap((color) => kind.shapes.map((shape) => makeSprite(kind, color, shape)));
  }

  // call resetTransform after the last leaf, saving and restoring for each one is too slow
  // flatten: 1 is seen from above, less looks tilted
  function stampLeaf(kindName, variant, x, y, angle, radius, flatten, target = ctx) {
    const scale = state.pixelRatio;
    const cos = Math.cos(angle) * scale;
    const sin = Math.sin(angle) * scale;
    target.setTransform(cos, sin, -sin * flatten, cos * flatten, x * scale, y * scale);
    target.drawImage(pick(KINDS[kindName].sprites, variant), -radius, -radius, radius * 2, radius * 2);
  }

  // layers of leaves, the top one growing in as the pile gets deeper
  function paintLeafPile({ heights, maxPileHeight, seed }, width, image) {
    const { undersideColor, layerHeight, leafSize, cellsPerLeaf } = KINDS[state.material];
    const left = PILE_MARGIN;
    const top = PILE_MARGIN + maxPileHeight;

    // setting the size also wipes the old picture
    image.width = Math.ceil((width + PILE_MARGIN * 2) * state.pixelRatio);
    image.height = Math.ceil((maxPileHeight + PILE_MARGIN * 2) * state.pixelRatio);
    const target = image.getContext('2d');
    target.scale(state.pixelRatio, state.pixelRatio);
    target.beginPath();
    target.moveTo(left, top + 1);
    heights.forEach((height, i) => {
      target.lineTo(left + (i + 0.5) * CELL_WIDTH, top - Math.max(0, height - 4));
    });
    target.lineTo(left + width, top + 1);
    target.fillStyle = undersideColor;
    target.fill();

    for (let i = 0; i < heights.length; i += cellsPerLeaf) {
      for (let layer = 0; layer * layerHeight < heights[i]; layer++) {
        const grown = Math.min(1, (heights[i] - layer * layerHeight) / layerHeight);
        if (grown <= 0.15) continue;
        const leafSeed = i * 7.3 + layer * 91.7 + seed;
        stampLeaf(
          state.material,
          steadyRandom(leafSeed) * 99,
          left + (i + steadyRandom(leafSeed + 1) * cellsPerLeaf) * CELL_WIDTH,
          top - Math.min(heights[i], (layer + 0.4) * layerHeight),
          steadyRandom(leafSeed + 2) * TAU,
          leafSize * (0.75 + steadyRandom(leafSeed + 3) * 0.5) * grown,
          0.75,
          target,
        );
      }
    }
  }

  function drawLeafPile(ground) {
    const { left, right, top, maxPileHeight } = ground;
    const width = right - left;
    const now = performance.now();
    let picture = pilePictures.get(ground);
    if (!picture) {
      picture = { image: document.createElement('canvas') };
      pilePictures.set(ground, picture);
    }
    const isSame = picture.width === width && picture.material === state.material;
    if (!isSame || now >= picture.redrawAt) {
      paintLeafPile(ground, width, picture.image);
      Object.assign(picture, { width, material: state.material, redrawAt: now + PILE_REDRAW_EVERY_MS });
    }
    const { image } = picture;
    const scale = 1 / state.pixelRatio;
    const y = top - maxPileHeight - PILE_MARGIN;
    ctx.drawImage(image, left - PILE_MARGIN, y, image.width * scale, image.height * scale);
  }

  // draws from the edge inwards, so the leaves overlap like scales
  function makeLeafBallImage({ radius, seed }) {
    const { undersideColor, ballLeafScale } = KINDS[state.material];
    const leafCount = Math.round(clamp(radius * 2.2, 12, 420));
    const leafSize = clamp(radius * 0.17, 5, 24) * ballLeafScale;
    // leaves on the edge stick out
    const reach = radius + leafSize * 1.2;

    const image = document.createElement('canvas');
    image.width = image.height = Math.ceil(reach * 2 * state.pixelRatio);
    const target = image.getContext('2d');
    target.scale(state.pixelRatio, state.pixelRatio);
    target.fillStyle = undersideColor;
    target.beginPath();
    target.arc(reach, reach, radius * 0.94, 0, TAU);
    target.fill();

    for (let i = 0; i < leafCount; i++) {
      const leafSeed = seed + i;
      const angle = i * GOLDEN_ANGLE;
      const distance = Math.sqrt((leafCount - i - 0.5) / leafCount) * radius * 0.95;
      stampLeaf(
        state.material,
        steadyRandom(leafSeed) * 99,
        reach + Math.cos(angle) * distance,
        reach + Math.sin(angle) * distance,
        steadyRandom(leafSeed + 0.5) * TAU,
        leafSize * (0.8 + steadyRandom(leafSeed + 0.7) * 0.4),
        0.85,
        target,
      );
    }
    return { image, reach, radius, material: state.material, pixelRatio: state.pixelRatio };
  }

  // a ball has hundreds of leaves, so they are drawn once and then turned as one picture
  function drawLeafBall(ball) {
    let picture = ballPictures.get(ball);
    const isUsable =
      picture?.material === state.material &&
      picture.pixelRatio === state.pixelRatio &&
      // stretched a little while the ball grows
      ball.radius <= picture.radius * 1.02;
    if (!isUsable) {
      picture = makeLeafBallImage(ball);
      ballPictures.set(ball, picture);
    }
    const reach = (picture.reach * ball.radius) / picture.radius;
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.angle);
    ctx.drawImage(picture.image, -reach, -reach, reach * 2, reach * 2);
    ctx.restore();
  }

  const ballShade = () => KINDS[state.material].ballShade;

  return { stampLeaf, drawLeafPile, drawLeafBall, ballShade };
})();
