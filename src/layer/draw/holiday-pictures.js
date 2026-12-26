'use strict';
globalThis.FourSeasons ??= {};

// small pictures that fall, rise or can be played with
FourSeasons.pictures = (() => {
  const { state, ctx } = FourSeasons;
  const { TAU, GOLDEN_ANGLE, pick } = FourSeasons.math;
  const {
    fillShape,
    fillEllipse,
    fillPolygon,
    fillRect,
    fillText,
    fillPetals,
    strokeShape,
    strokeLine,
    drawAt,
  } = FourSeasons.brushes;

  const PARTY_COLORS = ['#e8483f', '#f2b632', '#3fa66b', '#3c82d6', '#a45bc9', '#ef7fae'];
  const POWDER_COLORS = ['#e6337a', '#f7b500', '#1fa9a0', '#7b3fc4', '#ef6a1f', '#35a852'];

  // runs `draw` so that nothing shows outside of what `trace` outlines
  function drawInside(trace, draw) {
    ctx.save();
    ctx.beginPath();
    trace();
    ctx.clip();
    draw();
    ctx.restore();
  }

  function traceEgg() {
    ctx.moveTo(0, -1);
    ctx.bezierCurveTo(0.62, -1, 0.82, -0.1, 0.8, 0.25);
    ctx.bezierCurveTo(0.76, 1.18, -0.76, 1.18, -0.8, 0.25);
    ctx.bezierCurveTo(-0.82, -0.1, -0.62, -1, 0, -1);
  }

  const fillConfetti = (color) => fillRect(color, -0.8, -0.45, 1.6, 0.9);

  // each one is drawn about 1 unit in radius around 0, 0
  // variant is any number, it picks a color or a letter
  const PICTURES = {
    candyCane() {
      const traceHook = () => {
        ctx.moveTo(0.3, 1);
        ctx.lineTo(0.3, -0.45);
        ctx.arc(-0.12, -0.45, 0.42, 0, Math.PI, true);
      };
      ctx.lineCap = 'round';
      strokeShape('#fffaf2', 0.38, traceHook);
      ctx.lineCap = 'butt';
      ctx.setLineDash([0.24, 0.26]);
      strokeShape('#d93636', 0.38, traceHook);
      ctx.setLineDash([]);
    },

    bauble(variant) {
      fillRect('#d8b04c', -0.16, -1.08, 0.32, 0.24);
      fillEllipse(pick(['#c8322f', '#2f7d4f', '#d9a531', '#3b6fb5'], variant), 0, 0, 0.9);
      drawInside(
        () => ctx.arc(0, 0, 0.9, 0, TAU),
        () =>
          strokeLine('rgba(255,255,255,.75)', 0.1, [
            [-1, 0],
            [-0.6, -0.2],
            [-0.2, 0.1],
            [0.2, -0.2],
            [0.6, 0.1],
            [1, -0.1],
          ]),
      );
      fillEllipse('rgba(255,255,255,.4)', -0.32, -0.4, 0.2, 0.13, -0.7);
    },

    coin() {
      fillEllipse('#b8841f', 0, 0, 1);
      fillEllipse('#eebf45', 0, 0, 0.86);
      fillEllipse('#d9a431', 0, 0, 0.6);
      fillEllipse('#f5d06b', -0.05, -0.05, 0.5);
    },

    dreidel(variant) {
      fillRect('#7f5a34', -0.12, -1.05, 0.24, 0.5);
      fillPolygon('#3f6fbf', [
        [-0.65, -0.6],
        [0.65, -0.6],
        [0.65, 0.35],
        [0, 1],
        [-0.65, 0.35],
      ]);
      fillPolygon('rgba(0,0,0,.16)', [
        [0.25, -0.6],
        [0.65, -0.6],
        [0.65, 0.35],
        [0, 1],
      ]);
      fillText('#f6efdc', pick(['נ', 'ג', 'ה', 'ש'], variant), -0.05, -0.12, 0.85);
    },

    confetti(variant) {
      fillConfetti(pick(PARTY_COLORS, variant));
    },

    goldConfetti(variant) {
      fillConfetti(pick(['#e9b93b', '#f6d978', '#d63a2f'], variant));
    },

    // mostly orange, with some red, white and blue
    orangeConfetti(variant) {
      fillConfetti(pick(['#f27a1a', '#ff9a3c', '#f27a1a', '#ffffff', '#d5342b', '#2f56a6'], variant));
    },

    streamer(variant) {
      strokeShape(pick(PARTY_COLORS, variant), 0.26, () => {
        for (let i = 0; i <= 24; i++) ctx.lineTo(Math.sin(i * 0.8) * 0.45, -1.6 + i * 0.135);
      });
    },

    blossom(variant) {
      fillPetals(pick(['#f6bccb', '#fbe0e7', '#ee9db4'], variant), 5, 0.55, 0.46, 0.38);
      fillEllipse('#e2b03a', 0, 0, 0.24);
    },

    flower(variant) {
      fillPetals(pick(['#f4c73d', '#ffffff', '#b58ae0', '#f08db0'], variant), 6, 0.58, 0.4, 0.28);
      fillEllipse('#d98f1f', 0, 0, 0.3);
    },

    paintedEgg(variant) {
      const [shellColor, paintColor] = pick(
        [
          ['#78b6d9', '#fff3c4'],
          ['#f2a7bd', '#ffffff'],
          ['#f3cf5b', '#7dbb74'],
          ['#a88bd4', '#fbe3ee'],
          ['#83c69a', '#fff3c4'],
        ],
        variant,
      );
      fillShape(shellColor, traceEgg);
      drawInside(traceEgg, () => {
        strokeLine(paintColor, 0.2, [
          [-1, -0.1],
          [-0.66, 0.16],
          [-0.33, -0.1],
          [0, 0.16],
          [0.33, -0.1],
          [0.66, 0.16],
          [1, -0.1],
        ]);
        for (let i = -2; i <= 2; i++) fillEllipse(paintColor, i * 0.36, 0.55, 0.1);
        for (let i = -1; i <= 1; i++) fillEllipse(paintColor, i * 0.32, -0.5, 0.09);
      });
      fillEllipse('rgba(255,255,255,.35)', -0.3, -0.42, 0.14, 0.24, 0.5);
    },

    redEgg(variant) {
      fillShape(pick(['#b3201f', '#c9302a', '#8f1a1c', '#d8622b'], variant), traceEgg);
      drawInside(traceEgg, () => {
        for (const y of [0.12, -0.16]) {
          strokeLine('rgba(255,240,215,.8)', 0.07, [
            [-1, y],
            [1, y],
          ]);
        }
        for (let i = -3; i <= 3; i++) fillEllipse('rgba(255,240,215,.85)', i * 0.26, -0.02, 0.07);
      });
      fillEllipse('rgba(255,255,255,.35)', -0.3, -0.45, 0.13, 0.22, 0.5);
    },

    powderBall(variant) {
      fillEllipse(pick(POWDER_COLORS, variant), 0, 0, 0.95);
      for (let i = 0; i < 12; i++) {
        const angle = i * GOLDEN_ANGLE;
        const distance = Math.sqrt(i / 12) * 0.8;
        const color = i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.1)';
        fillEllipse(color, Math.cos(angle) * distance, Math.sin(angle) * distance, 0.12);
      }
    },

    colorDust(variant) {
      ctx.globalAlpha *= 0.75;
      fillEllipse(pick(POWDER_COLORS, variant), 0, 0, 0.8);
    },

    pumpkin() {
      fillRect('#5c7a35', -0.12, -1.02, 0.26, 0.36);
      fillEllipse('#d5661a', -0.5, 0.06, 0.5, 0.74);
      fillEllipse('#d5661a', 0.5, 0.06, 0.5, 0.74);
      fillEllipse('#ea7f24', 0, 0.06, 0.52, 0.8);
      for (const side of [-1, 1]) {
        fillPolygon('#ffd75e', [
          [side * 0.5, -0.05],
          [side * 0.18, -0.05],
          [side * 0.34, -0.38],
        ]);
      }
      fillPolygon('#ffd75e', [
        [-0.58, 0.2],
        [-0.3, 0.32],
        [-0.2, 0.22],
        [-0.08, 0.36],
        [0.08, 0.36],
        [0.2, 0.22],
        [0.3, 0.32],
        [0.58, 0.2],
        [0.34, 0.58],
        [0, 0.66],
        [-0.34, 0.58],
      ]);
    },

    marigoldPetal(variant) {
      fillEllipse(pick(['#f08a1c', '#f6a82a', '#e87416'], variant), 0, 0, 0.95, 0.5);
    },

    acorn() {
      fillEllipse('#b9772f', 0, 0.2, 0.62, 0.8);
      fillEllipse('#d2924a', -0.18, 0.2, 0.16, 0.46);
      fillShape('#6b4423', () => ctx.ellipse(0, -0.22, 0.8, 0.52, 0, Math.PI, TAU));
      fillRect('#6b4423', -0.08, -1, 0.16, 0.36);
    },

    pie() {
      fillEllipse('#c98a45', 0, 0, 1);
      fillEllipse('#c4622a', 0, 0, 0.8);
      for (const offset of [-0.4, 0, 0.4]) {
        strokeLine('#e0ac66', 0.15, [
          [offset, -0.72],
          [offset, 0.72],
        ]);
        strokeLine('#e0ac66', 0.15, [
          [-0.72, offset],
          [0.72, offset],
        ]);
      }
    },

    heart(variant) {
      fillShape(pick(['#e0315a', '#f26d8b', '#c21f45', '#f7a3b5'], variant), () => {
        ctx.moveTo(0, 0.95);
        ctx.bezierCurveTo(-1.5, -0.1, -0.75, -1.15, 0, -0.42);
        ctx.bezierCurveTo(0.75, -1.15, 1.5, -0.1, 0, 0.95);
      });
    },

    rosePetal(variant) {
      fillEllipse(pick(['#e98aa8', '#f3adc1', '#d9668a'], variant), 0, 0, 0.95, 0.62);
      fillEllipse('rgba(255,255,255,.25)', -0.2, -0.12, 0.4, 0.2);
    },

    clover(variant) {
      const color = pick(['#3b9a4c', '#2f8040', '#57b266'], variant);
      strokeLine(color, 0.16, [
        [0, 0],
        [0.15, 1],
      ]);
      for (let leaf = 0; leaf < 3; leaf++) {
        const angle = -Math.PI / 2 + (leaf / 3) * TAU;
        // two circles side by side make one heart-shaped leaf
        for (const half of [-0.35, 0.35]) {
          fillEllipse(color, Math.cos(angle + half) * 0.52, Math.sin(angle + half) * 0.52, 0.34);
        }
      }
    },

    mooncake() {
      fillPetals('#a8642a', 12, 0.78, 0.24, 0.24);
      fillEllipse('#c98440', 0, 0, 0.82);
      strokeShape('#96561f', 0.08, () => ctx.arc(0, 0, 0.62, 0, TAU));
      drawAt(0, 0, 0.46, 0, () => fillPetals('#96561f', 5, 0.55, 0.4, 0.3));
    },

    // a pair of tassels, one red and one white
    martenitsa() {
      const red = '#c9252c';
      const white = '#f7f3ea';
      strokeLine(red, 0.1, [
        [-0.4, -0.5],
        [0, -1.1],
        [0.4, -0.5],
      ]);
      const drawTassel = (x, color, bandColor) => {
        fillEllipse(color, x, -0.36, 0.23);
        fillPolygon(color, [
          [x - 0.17, -0.2],
          [x + 0.17, -0.2],
          [x + 0.32, 0.95],
          [x - 0.32, 0.95],
        ]);
        fillRect(bandColor, x - 0.2, -0.08, 0.4, 0.14);
      };
      drawTassel(-0.42, red, white);
      drawTassel(0.42, white, red);
    },

    thread(variant) {
      strokeShape(pick(['#f1ece0', '#c9252c'], variant), 0.24, () => {
        ctx.moveTo(-1, 0);
        ctx.quadraticCurveTo(-0.3, -0.9, 0.1, 0);
        ctx.quadraticCurveTo(0.5, 0.8, 1, 0);
      });
    },

    pepernoot(variant) {
      fillEllipse(pick(['#a5662e', '#b97a3d', '#8f5524'], variant), 0, 0, 0.9, 0.78);
      fillEllipse('rgba(255,225,180,.3)', -0.25, -0.25, 0.34, 0.2);
    },

    chocolateLetter(variant) {
      fillRect('#4a2716', -0.85, -0.85, 1.7, 1.7);
      fillRect('#643720', -0.72, -0.72, 1.44, 1.44);
      fillText('#8c5331', pick([...'SPMKLA'], variant), 0, 0, 1.25);
    },

    mask(variant) {
      fillShape(pick(['#e8b83a', '#c8375a', '#3f8f6b', '#6a4fb3'], variant), () => {
        ctx.moveTo(0, -0.2);
        ctx.quadraticCurveTo(-0.7, -0.75, -1.1, -0.35);
        ctx.quadraticCurveTo(-1, 0.6, -0.4, 0.5);
        ctx.quadraticCurveTo(-0.1, 0.45, 0, 0.2);
        ctx.quadraticCurveTo(0.1, 0.45, 0.4, 0.5);
        ctx.quadraticCurveTo(1, 0.6, 1.1, -0.35);
        ctx.quadraticCurveTo(0.7, -0.75, 0, -0.2);
      });
      fillEllipse('#1d1a18', -0.5, 0, 0.24, 0.15, 0.15);
      fillEllipse('#1d1a18', 0.5, 0, 0.24, 0.15, -0.15);
    },

    balloon(variant) {
      strokeLine('rgba(150,150,150,.7)', 0.05, [
        [0, 0.9],
        [0.12, 1.5],
        [-0.05, 2.1],
      ]);
      fillEllipse(pick(['#f27a1a', '#ff9a3c', '#e96a0c'], variant), 0, 0, 0.76, 0.94);
      fillPolygon('#d9620c', [
        [-0.13, 1.06],
        [0.13, 1.06],
        [0, 0.88],
      ]);
      fillEllipse('rgba(255,255,255,.4)', -0.28, -0.4, 0.13, 0.24, 0.5);
    },

    grapes() {
      strokeLine('#6d5030', 0.12, [
        [0, -1.05],
        [0.05, -0.6],
      ]);
      fillEllipse('#5f8f3e', 0.32, -0.72, 0.36, 0.2, -0.4);
      const GRAPES = [
        [-0.5, -0.4],
        [0, -0.45],
        [0.5, -0.4],
        [-0.27, -0.02],
        [0.27, -0.02],
        [-0.02, 0.35],
        [-0.42, 0.28],
        [0.42, 0.28],
        [0, 0.78],
      ];
      for (const [x, y] of GRAPES) {
        fillEllipse('#6a2f6f', x, y, 0.3);
        fillEllipse('rgba(255,255,255,.28)', x - 0.09, y - 0.1, 0.08);
      }
    },

    popcorn() {
      fillEllipse('#fff6dc', -0.35, 0, 0.45);
      fillEllipse('#fffaf0', 0.3, -0.15, 0.48);
      fillEllipse('#fff1c9', 0.05, 0.35, 0.44);
      fillEllipse('#e6b94c', 0.02, 0.05, 0.16);
    },

    cyrillicLetter(variant) {
      const colors = state.isDark
        ? ['#f3e7c8', '#e2b04a', '#7fc4a0', '#e98b7a']
        : ['#7a4b16', '#1f6b4a', '#a83232', '#345a94'];
      fillText(pick(colors, variant), pick([...'АБВГДЖЗИЙЛПФЦЧШЩЪЬЮЯ'], variant), 0, 0, 2.1);
    },

    letterBlock(variant) {
      fillRect(pick(['#b5813f', '#a06b2e', '#c4924f'], variant), -0.8, -0.8, 1.6, 1.6);
      ctx.strokeStyle = 'rgba(60,30,5,.4)';
      ctx.lineWidth = 0.08;
      ctx.strokeRect(-0.66, -0.66, 1.32, 1.32);
      fillText('#fff3d6', pick([...'ЖЩЪЯФЮБДЦШ'], variant), 0, 0, 1.2);
    },

    herb(variant) {
      const color = pick(['#5f9a4a', '#7cb35c', '#4b8040'], variant);
      strokeLine(color, 0.1, [
        [0, 1],
        [0, -0.7],
      ]);
      for (let pair = 0; pair < 3; pair++) {
        const y = 0.45 - pair * 0.45;
        fillEllipse(color, -0.32, y, 0.34, 0.14, 0.6);
        fillEllipse(color, 0.32, y, 0.34, 0.14, -0.6);
      }
      fillEllipse(pick(['#e8d24c', '#b58ae0', '#ffffff'], variant), 0, -0.85, 0.24);
    },
  };

  // flatten: 1 is seen from the front, less looks tilted
  function drawPicture(name, variant, x, y, radius, angle, flatten = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(radius, radius * flatten);
    PICTURES[name](variant);
    ctx.restore();
  }

  return { PARTY_COLORS, drawPicture };
})();
