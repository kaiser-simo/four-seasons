'use strict';
globalThis.FourSeasons ??= {};

// autumn leaves and spring petals, and the piles and balls made of them
FourSeasons.leaves = (() => {
  const { state, ctx } = FourSeasons;
  const { TAU, GOLDEN_ANGLE, clamp, steadyRandom, pick } = FourSeasons.math;
  const { CELL_WIDTH } = FourSeasons.ground;
  const { resetTransform } = FourSeasons.layout;

  const SPRITE_SIZE = 64;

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
  function stampLeaf(kindName, variant, x, y, angle, radius, flatten) {
    const scale = state.pixelRatio;
    const cos = Math.cos(angle) * scale;
    const sin = Math.sin(angle) * scale;
    ctx.setTransform(cos, sin, -sin * flatten, cos * flatten, x * scale, y * scale);
    ctx.drawImage(pick(KINDS[kindName].sprites, variant), -radius, -radius, radius * 2, radius * 2);
  }

  // layers of leaves, the top one growing in as the pile gets deeper
  function drawLeafPile(ground) {
    const { undersideColor, layerHeight, leafSize, cellsPerLeaf } = KINDS[state.material];
    const { heights, left, right, top, seed } = ground;

    ctx.beginPath();
    ctx.moveTo(left, top + 1);
    heights.forEach((height, i) => {
      ctx.lineTo(left + (i + 0.5) * CELL_WIDTH, top - Math.max(0, height - 4));
    });
    ctx.lineTo(right, top + 1);
    ctx.fillStyle = undersideColor;
    ctx.fill();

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
        );
      }
    }
    resetTransform();
  }

  // draws from the edge inwards, so the leaves overlap like scales
  function drawLeafBall(ball) {
    const { undersideColor, ballLeafScale } = KINDS[state.material];
    const leafCount = Math.round(clamp(ball.radius * 2.2, 12, 420));
    const leafSize = clamp(ball.radius * 0.17, 5, 24) * ballLeafScale;

    ctx.fillStyle = undersideColor;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius * 0.94, 0, TAU);
    ctx.fill();

    for (let i = 0; i < leafCount; i++) {
      const leafSeed = ball.seed + i;
      const angle = i * GOLDEN_ANGLE + ball.angle;
      const distance = Math.sqrt((leafCount - i - 0.5) / leafCount) * ball.radius * 0.95;
      stampLeaf(
        state.material,
        steadyRandom(leafSeed) * 99,
        ball.x + Math.cos(angle) * distance,
        ball.y + Math.sin(angle) * distance,
        steadyRandom(leafSeed + 0.5) * TAU + ball.angle,
        leafSize * (0.8 + steadyRandom(leafSeed + 0.7) * 0.4),
        0.85,
      );
    }
    resetTransform();
  }

  const ballShade = () => KINDS[state.material].ballShade;

  return { stampLeaf, drawLeafPile, drawLeafBall, ballShade };
})();
