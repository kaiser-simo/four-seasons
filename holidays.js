// Holidays: when they are, what falls, what you can roll, and what is drawn around the page.
// Shared by the page (content.js), the menu and the holiday chooser. Everything is drawn in code.
globalThis.FourSeasons = (() => {
  'use strict';
  /* ---------- dates ---------- */
  const DAY = 864e5, noon = (y, m, d) => new Date(y, m - 1, d, 12);
  const add = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
  const gap = (a, b) => Math.round((noon(a.getFullYear(), a.getMonth() + 1, a.getDate()) - noon(b.getFullYear(), b.getMonth() + 1, b.getDate())) / DAY);
  const within = (d, start, from, to) => { const n = gap(d, start); return n >= from && n <= to; };
  const fixed = (m, d1, d2 = d1, m2 = m) => (d) => { const v = (d.getMonth() + 1) * 100 + d.getDate(), a = m * 100 + d1, b = m2 * 100 + d2; return a <= b ? v >= a && v <= b : v >= a || v <= b; };
  const formats = {};
  // The browser knows the Hebrew, Chinese, Islamic and Persian calendars.
  function cal(name, d, month = 'numeric') {
    const f = (formats[name + month] ??= new Intl.DateTimeFormat('en-u-ca-' + name, { month, day: 'numeric' }));
    const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
    return [p.month, +p.day];
  }
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return noon(y, Math.floor(n / 31), (n % 31) + 1);
  }
  function orthodoxEaster(y) { // Julian calendar, shifted 13 days (right until 2099)
    const d = (19 * (y % 19) + 15) % 30, e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7, n = d + e + 114;
    return add(noon(y, Math.floor(n / 31), (n % 31) + 1), 13);
  }
  // Set by the Hindu lunar calendar, which browsers cannot work out: listed up to 2035.
  const HOLI = { 2026: [3, 4], 2027: [3, 22], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20], 2031: [3, 9], 2032: [3, 27], 2033: [3, 16], 2034: [3, 5], 2035: [3, 24] };
  const DIWALI = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2], 2033: [10, 22], 2034: [11, 10], 2035: [10, 30] };
  const table = (t, from, to) => (d) => { const v = t[d.getFullYear()]; return !!v && within(d, noon(d.getFullYear(), ...v), from, to); };
  const thanksgiving = (y) => { const w = noon(y, 11, 1).getDay(); return noon(y, 11, 22 + ((11 - w) % 7)); };
  const hanukkahNight = (d) => { for (let n = 1; n <= 8; n++) { const [m, k] = cal('hebrew', add(d, 2 - n), 'long'); if (m === 'Kislev' && k === 25) return n; } return 0; };

  /* ---------- drawing helpers ---------- */
  let g;
  const TAU = Math.PI * 2, rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const pick = (a, i) => a[Math.abs(Math.floor(i)) % a.length];
  const E = (c, x, y, rx, ry = rx, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
  const P = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.fill(); };
  const S = (c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p) => g.lineTo(p[0], p[1])); g.stroke(); };
  const Q = (c, fn) => { g.fillStyle = c; g.beginPath(); fn(); g.fill(); };
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const T = (c, s, x, y, size) => { g.save(); g.translate(x, y); g.scale(size / 40, size / 40); g.fillStyle = c; g.font = '700 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 2); g.restore(); };
  const at = (x, y, s, a, fn) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); fn(); g.restore(); };
  const flame = (x, y, s, t, seed = 0) => { const f = 1 + 0.14 * Math.sin(t * 9 + seed * 5) + 0.08 * Math.sin(t * 17 + seed); E('rgba(255,180,60,.16)', x, y - s, s * 2.6); Q('#ff9d2e', () => { g.moveTo(x, y); g.quadraticCurveTo(x - s * 0.8, y - s * 0.8, x, y - s * 2.3 * f); g.quadraticCurveTo(x + s * 0.8, y - s * 0.8, x, y); }); E('#fff1b0', x, y - s * 0.65, s * 0.26, s * 0.55); };

  const PARTY = ['#e8483f', '#f2b632', '#3fa66b', '#3c82d6', '#a45bc9', '#ef7fae'];
  const BRIGHT = ['#e6337a', '#f7b500', '#1fa9a0', '#7b3fc4', '#ef6a1f', '#35a852'];
  // Small pictures, drawn about 1 unit in radius. v picks a variation.
  const ART = {
    cane() { const hook = () => { g.beginPath(); g.moveTo(0.3, 1); g.lineTo(0.3, -0.45); g.arc(-0.12, -0.45, 0.42, 0, Math.PI, true); }; g.lineCap = 'round'; g.lineWidth = 0.38; g.strokeStyle = '#fffaf2'; hook(); g.stroke(); g.lineCap = 'butt'; g.setLineDash([0.24, 0.26]); g.strokeStyle = '#d93636'; hook(); g.stroke(); g.setLineDash([]); },
    bauble(v) { R('#d8b04c', -0.16, -1.08, 0.32, 0.24); E(pick(['#c8322f', '#2f7d4f', '#d9a531', '#3b6fb5'], v), 0, 0, 0.9); g.save(); g.beginPath(); g.arc(0, 0, 0.9, 0, TAU); g.clip(); S('rgba(255,255,255,.75)', 0.1, [[-1, 0], [-0.6, -0.2], [-0.2, 0.1], [0.2, -0.2], [0.6, 0.1], [1, -0.1]]); g.restore(); E('rgba(255,255,255,.4)', -0.32, -0.4, 0.2, 0.13, -0.7); },
    coin() { E('#b8841f', 0, 0, 1); E('#eebf45', 0, 0, 0.86); E('#d9a431', 0, 0, 0.6); E('#f5d06b', -0.05, -0.05, 0.5); },
    dreidel(v) { R('#7f5a34', -0.12, -1.05, 0.24, 0.5); P('#3f6fbf', [[-0.65, -0.6], [0.65, -0.6], [0.65, 0.35], [0, 1], [-0.65, 0.35]]); P('rgba(0,0,0,.16)', [[0.25, -0.6], [0.65, -0.6], [0.65, 0.35], [0, 1]]); T('#f6efdc', pick(['נ', 'ג', 'ה', 'ש'], v), -0.05, -0.12, 0.85); },
    confetti(v) { R(pick(PARTY, v), -0.8, -0.45, 1.6, 0.9); },
    gold(v) { R(pick(['#e9b93b', '#f6d978', '#d63a2f'], v), -0.8, -0.45, 1.6, 0.9); },
    orange(v) { R(pick(['#f27a1a', '#ff9a3c', '#f27a1a', '#ffffff', '#d5342b', '#2f56a6'], v), -0.8, -0.45, 1.6, 0.9); },
    streamer(v) { g.strokeStyle = pick(PARTY, v); g.lineWidth = 0.26; g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(Math.sin(i * 0.8) * 0.45, -1.6 + i * 0.135); g.stroke(); },
    blossom(v) { const c = pick(['#f6bccb', '#fbe0e7', '#ee9db4'], v); for (let i = 0; i < 5; i++) E(c, Math.cos(i * 1.2566) * 0.55, Math.sin(i * 1.2566) * 0.55, 0.46, 0.38, i * 1.2566); E('#e2b03a', 0, 0, 0.24); },
    flower(v) { const c = pick(['#f4c73d', '#ffffff', '#b58ae0', '#f08db0'], v); for (let i = 0; i < 6; i++) E(c, Math.cos(i * 1.0472) * 0.58, Math.sin(i * 1.0472) * 0.58, 0.4, 0.28, i * 1.0472); E('#d98f1f', 0, 0, 0.3); },
    egg(v) { const c = pick([['#78b6d9', '#fff3c4'], ['#f2a7bd', '#ffffff'], ['#f3cf5b', '#7dbb74'], ['#a88bd4', '#fbe3ee'], ['#83c69a', '#fff3c4']], v); eggShape(c[0]); g.save(); eggPath(); g.clip(); S(c[1], 0.2, [[-1, -0.1], [-0.66, 0.16], [-0.33, -0.1], [0, 0.16], [0.33, -0.1], [0.66, 0.16], [1, -0.1]]); for (let i = -2; i < 3; i++) E(c[1], i * 0.36, 0.55, 0.1); for (let i = -1; i < 2; i++) E(c[1], i * 0.32, -0.5, 0.09); g.restore(); E('rgba(255,255,255,.35)', -0.3, -0.42, 0.14, 0.24, 0.5); },
    redegg(v) { eggShape(pick(['#b3201f', '#c9302a', '#8f1a1c', '#d8622b'], v)); g.save(); eggPath(); g.clip(); S('rgba(255,240,215,.8)', 0.07, [[-1, 0.12], [1, 0.12]]); S('rgba(255,240,215,.8)', 0.07, [[-1, -0.16], [1, -0.16]]); for (let i = -3; i < 4; i++) E('rgba(255,240,215,.85)', i * 0.26, -0.02, 0.07); g.restore(); E('rgba(255,255,255,.35)', -0.3, -0.45, 0.13, 0.22, 0.5); },
    powder(v) { const c = pick(BRIGHT, v); E(c, 0, 0, 0.95); for (let i = 0; i < 12; i++) E(i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.1)', Math.cos(i * 2.4) * Math.sqrt(i / 12) * 0.8, Math.sin(i * 2.4) * Math.sqrt(i / 12) * 0.8, 0.12); },
    dust(v) { g.globalAlpha *= 0.75; E(pick(BRIGHT, v), 0, 0, 0.8); },
    pumpkin() { R('#5c7a35', -0.12, -1.02, 0.26, 0.36); E('#d5661a', -0.5, 0.06, 0.5, 0.74); E('#d5661a', 0.5, 0.06, 0.5, 0.74); E('#ea7f24', 0, 0.06, 0.52, 0.8); const c = '#ffd75e'; P(c, [[-0.5, -0.05], [-0.18, -0.05], [-0.34, -0.38]]); P(c, [[0.5, -0.05], [0.18, -0.05], [0.34, -0.38]]); P(c, [[-0.58, 0.2], [-0.3, 0.32], [-0.2, 0.22], [-0.08, 0.36], [0.08, 0.36], [0.2, 0.22], [0.3, 0.32], [0.58, 0.2], [0.34, 0.58], [0, 0.66], [-0.34, 0.58]]); },
    marigold(v) { E(pick(['#f08a1c', '#f6a82a', '#e87416'], v), 0, 0, 0.95, 0.5); },
    acorn() { E('#b9772f', 0, 0.2, 0.62, 0.8); E('#d2924a', -0.18, 0.2, 0.16, 0.46); Q('#6b4423', () => g.ellipse(0, -0.22, 0.8, 0.52, 0, Math.PI, TAU)); R('#6b4423', -0.08, -1, 0.16, 0.36); },
    pie() { E('#c98a45', 0, 0, 1); E('#c4622a', 0, 0, 0.8); for (const i of [-0.4, 0, 0.4]) { S('#e0ac66', 0.15, [[i, -0.72], [i, 0.72]]); S('#e0ac66', 0.15, [[-0.72, i], [0.72, i]]); } },
    heart(v) { Q(pick(['#e0315a', '#f26d8b', '#c21f45', '#f7a3b5'], v), () => { g.moveTo(0, 0.95); g.bezierCurveTo(-1.5, -0.1, -0.75, -1.15, 0, -0.42); g.bezierCurveTo(0.75, -1.15, 1.5, -0.1, 0, 0.95); }); },
    rosepetal(v) { E(pick(['#e98aa8', '#f3adc1', '#d9668a'], v), 0, 0, 0.95, 0.62); E('rgba(255,255,255,.25)', -0.2, -0.12, 0.4, 0.2); },
    clover(v) { const c = pick(['#3b9a4c', '#2f8040', '#57b266'], v); S(c, 0.16, [[0, 0], [0.15, 1]]); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; E(c, Math.cos(a - 0.35) * 0.52, Math.sin(a - 0.35) * 0.52, 0.34); E(c, Math.cos(a + 0.35) * 0.52, Math.sin(a + 0.35) * 0.52, 0.34); } },
    mooncake() { for (let i = 0; i < 12; i++) E('#a8642a', Math.cos(i * 0.5236) * 0.78, Math.sin(i * 0.5236) * 0.78, 0.24); E('#c98440', 0, 0, 0.82); g.strokeStyle = '#96561f'; g.lineWidth = 0.08; g.beginPath(); g.arc(0, 0, 0.62, 0, TAU); g.stroke(); at(0, 0, 0.46, 0, () => { for (let i = 0; i < 5; i++) E('#96561f', Math.cos(i * 1.2566) * 0.55, Math.sin(i * 1.2566) * 0.55, 0.4, 0.3, i * 1.2566); }); },
    martenitsa() { S('#c9252c', 0.1, [[-0.4, -0.5], [0, -1.1], [0.4, -0.5]]); for (const [x, c, d] of [[-0.42, '#c9252c', '#f7f3ea'], [0.42, '#f7f3ea', '#c9252c']]) { E(c, x, -0.36, 0.23); P(c, [[x - 0.17, -0.2], [x + 0.17, -0.2], [x + 0.32, 0.95], [x - 0.32, 0.95]]); R(d, x - 0.2, -0.08, 0.4, 0.14); } },
    thread(v) { g.strokeStyle = v % 2 ? '#c9252c' : '#f1ece0'; g.lineWidth = 0.24; g.beginPath(); g.moveTo(-1, 0); g.quadraticCurveTo(-0.3, -0.9, 0.1, 0); g.quadraticCurveTo(0.5, 0.8, 1, 0); g.stroke(); },
    pepernoot(v) { E(pick(['#a5662e', '#b97a3d', '#8f5524'], v), 0, 0, 0.9, 0.78); E('rgba(255,225,180,.3)', -0.25, -0.25, 0.34, 0.2); },
    chocolate(v) { P('#4a2716', [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]]); P('#643720', [[-0.72, -0.72], [0.72, -0.72], [0.72, 0.72], [-0.72, 0.72]]); T('#8c5331', pick([...'SPMKLA'], v), 0, 0, 1.25); },
    mask(v) { Q(pick(['#e8b83a', '#c8375a', '#3f8f6b', '#6a4fb3'], v), () => { g.moveTo(0, -0.2); g.quadraticCurveTo(-0.7, -0.75, -1.1, -0.35); g.quadraticCurveTo(-1, 0.6, -0.4, 0.5); g.quadraticCurveTo(-0.1, 0.45, 0, 0.2); g.quadraticCurveTo(0.1, 0.45, 0.4, 0.5); g.quadraticCurveTo(1, 0.6, 1.1, -0.35); g.quadraticCurveTo(0.7, -0.75, 0, -0.2); }); E('#1d1a18', -0.5, 0, 0.24, 0.15, 0.15); E('#1d1a18', 0.5, 0, 0.24, 0.15, -0.15); },
    balloon(v) { S('rgba(150,150,150,.7)', 0.05, [[0, 0.9], [0.12, 1.5], [-0.05, 2.1]]); E(pick(['#f27a1a', '#ff9a3c', '#e96a0c'], v), 0, 0, 0.76, 0.94); P('#d9620c', [[-0.13, 1.06], [0.13, 1.06], [0, 0.88]]); E('rgba(255,255,255,.4)', -0.28, -0.4, 0.13, 0.24, 0.5); },
    grapes() { S('#6d5030', 0.12, [[0, -1.05], [0.05, -0.6]]); E('#5f8f3e', 0.32, -0.72, 0.36, 0.2, -0.4); [[-0.5, -0.4], [0, -0.45], [0.5, -0.4], [-0.27, -0.02], [0.27, -0.02], [-0.02, 0.35], [-0.42, 0.28], [0.42, 0.28], [0, 0.78]].forEach(([x, y]) => { E('#6a2f6f', x, y, 0.3); E('rgba(255,255,255,.28)', x - 0.09, y - 0.1, 0.08); }); },
    popcorn() { E('#fff6dc', -0.35, 0, 0.45); E('#fffaf0', 0.3, -0.15, 0.48); E('#fff1c9', 0.05, 0.35, 0.44); E('#e6b94c', 0.02, 0.05, 0.16); },
    letter(v, dark) { T(dark ? pick(['#f3e7c8', '#e2b04a', '#7fc4a0', '#e98b7a'], v) : pick(['#7a4b16', '#1f6b4a', '#a83232', '#345a94'], v), pick([...'АБВГДЖЗИЙЛПФЦЧШЩЪЬЮЯ'], v), 0, 0, 2.1); },
    block(v) { const c = pick(['#b5813f', '#a06b2e', '#c4924f'], v); P(c, [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]); g.strokeStyle = 'rgba(60,30,5,.4)'; g.lineWidth = 0.08; g.strokeRect(-0.66, -0.66, 1.32, 1.32); T('#fff3d6', pick([...'ЖЩЪЯФЮБДЦШ'], v), 0, 0, 1.2); },
    herb(v) { const c = pick(['#5f9a4a', '#7cb35c', '#4b8040'], v); S(c, 0.1, [[0, 1], [0, -0.7]]); for (let i = 0; i < 3; i++) { E(c, -0.32, 0.45 - i * 0.45, 0.34, 0.14, 0.6); E(c, 0.32, 0.45 - i * 0.45, 0.34, 0.14, -0.6); } E(pick(['#e8d24c', '#b58ae0', '#ffffff'], v), 0, -0.85, 0.24); },
  };
  function eggPath() { g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(0.62, -1, 0.82, -0.1, 0.8, 0.25); g.bezierCurveTo(0.76, 1.18, -0.76, 1.18, -0.8, 0.25); g.bezierCurveTo(-0.82, -0.1, -0.62, -1, 0, -1); }
  function eggShape(c) { g.fillStyle = c; eggPath(); g.fill(); }

  /* ---------- scenes ---------- */
  // e: { g, W, H, L, box, base(x), t, dt, dark, wind, date, slot, mem }
  const spot = (e, w) => { const right = e.box.ok ? e.box.R - 24 : e.W - 40, x = right - w / 2 - e.slot * 105; return [x, e.base(x)]; };
  // A line hung across the top of the page; fn is called at each place something hangs.
  function hang(e, color, every, sag, fn) {
    const n = Math.max(2, Math.round((e.W - e.L) / (every * 6))), w = (e.W - e.L) / n, y0 = e.slot * 16, y = (u) => y0 + 4 * sag * u * (1 - u);
    g.strokeStyle = color; g.lineWidth = 1.4;
    for (let k = 0; k < n; k++) {
      g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(e.L + (k + i / 14) * w, y(i / 14)); g.stroke();
      for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; fn(e.L + (k + u) * w, y(u), k * 6 + i, Math.sin(e.t * 1.3 + k * 6 + i) * 0.07 + e.wind * 0.0012); }
    }
  }
  const row = (e, every, fn) => { const a = e.box.ok ? e.box.L + 22 : e.L + 30, b = e.box.ok ? e.box.R - 22 : e.W - 30, n = Math.max(2, Math.round((b - a) / every)); for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; fn(x, e.base(x), i); } };
  const lantern = (x, y, s, c, sway, t) => at(x, y, s, sway, () => { S('#8c6a2c', 0.08, [[0, 0], [0, 0.9]]); E('rgba(255,170,70,.13)', 0, 1.7, 1.7); E(c, 0, 1.7, 0.95, 0.78); for (const i of [-0.5, 0, 0.5]) { g.strokeStyle = 'rgba(255,220,140,.55)'; g.lineWidth = 0.06; g.beginPath(); g.ellipse(0, 1.7, Math.abs(i) * 1.1 + 0.02, 0.78, 0, 0, TAU); g.stroke(); } R('#e3b341', -0.42, 0.86, 0.84, 0.16); R('#e3b341', -0.42, 2.4, 0.84, 0.16); S('#e3b341', 0.1, [[0, 2.5], [Math.sin(t * 2 + x) * 0.12, 3.3]]); });
  const star = (c, x, y, r) => P(c, Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.42 : r, a = -Math.PI / 2 + i * 0.6283; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));

  const SCENE = {
    lights(e) { // a string of bulbs along the message box
      const a = e.box.ok ? e.box.L + 8 : e.L, b = e.box.ok ? e.box.R - 8 : e.W, y = e.box.ok ? e.box.top + 3 : 6, n = Math.round((b - a) / 24);
      g.strokeStyle = '#2f6b45'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= n * 6; i++) g.lineTo(a + ((b - a) * i) / (n * 6), y + Math.abs(Math.sin((i / 6) * Math.PI)) * 4); g.stroke();
      for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n, c = pick(['#ff5a4d', '#ffcf4a', '#4fd17f', '#5aa9ff', '#ff8ad0'], i), on = 0.55 + 0.45 * Math.sin(e.t * 1.6 + i * 2.1); g.globalAlpha = 0.24 * on; E(c, x, y + 8, 9); g.globalAlpha = 0.5 + 0.5 * on; E(c, x, y + 8, 3, 4.2); g.globalAlpha = 1; }
    },
    menorah(e) { // one more candle each night, plus the shamash that lights them
      const [x, y] = spot(e, 92), night = hanukkahNight(e.date) || 8;
      at(x, y, 1, 0, () => {
        g.lineCap = 'round'; g.strokeStyle = '#cfa23a'; g.lineWidth = 3.4;
        for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(0, -52, i * 10, 0, Math.PI); g.stroke(); }
        S('#cfa23a', 3.6, [[0, -64], [0, -3]]); P('#cfa23a', [[-17, 0], [17, 0], [8, -7], [-8, -7]]);
        const candle = (cx, top, lit, i) => { R('#cfa23a', cx - 3, top, 6, 3); if (!lit) return; R('#e9f0fa', cx - 1.7, top - 13, 3.4, 13); flame(cx, top - 13, 3.4, e.t, i); };
        candle(0, -66, true, 9);
        for (let i = 0; i < 8; i++) candle((i < 4 ? 4 - i : 3 - i) * 10, -55, i < night, i); // filled from the right
      });
    },
    fireworks(e) {
      const m = (e.mem.fw ??= { shots: [], next: 0 });
      if (e.t > m.next) { m.next = e.t + (e.calm ? 2.6 : 1.1) + Math.random() * 1.2; m.shots.push({ x: e.L + (0.1 + Math.random() * 0.8) * (e.W - e.L), y: e.H * (0.1 + Math.random() * 0.34), up: 0, t: 0, c: pick(['#ffd35c', '#ff7a66', '#7ec8ff', '#b8f08a', '#e79bff'], Math.random() * 5), n: 26 + Math.floor(Math.random() * 16), r: 60 + Math.random() * 60, s: Math.random() }); }
      m.shots = m.shots.filter((q) => q.t < 1.5);
      for (const q of m.shots) {
        if (q.up < 1) { q.up += e.dt * 1.5; const y = e.H + (q.y - e.H) * Math.sin(Math.min(1, q.up) * 1.5708); g.strokeStyle = q.c; g.globalAlpha = 0.6; S(q.c, 1.6, [[q.x, y], [q.x, y + 16]]); g.globalAlpha = 1; continue; }
        q.t += e.dt; const k = 1 - Math.exp(-q.t * 3.2), a = Math.max(0, 1 - q.t / 1.5);
        g.globalAlpha = a;
        for (let i = 0; i < q.n; i++) { const an = (i / q.n) * TAU + q.s, r = q.r * k * (i % 2 ? 1 : 0.66), x = q.x + Math.cos(an) * r + e.wind * q.t * 0.2, y = q.y + Math.sin(an) * r + q.t * q.t * 34; S(q.c, 1.8, [[x, y], [x - Math.cos(an) * 8 * a, y - Math.sin(an) * 8 * a]]); }
        g.globalAlpha = 1;
      }
    },
    redLanterns(e) { hang(e, 'rgba(160,110,40,.7)', 62, 20, (x, y, i, s) => { if (i % 2 === 0) lantern(x, y, 13, '#c92f26', s, e.t); }); },
    moonLanterns(e) { hang(e, 'rgba(160,110,40,.6)', 62, 18, (x, y, i, s) => { if (i % 2 === 0) lantern(x, y, 11, pick(['#d9582b', '#d99a2b', '#b83a56'], i / 2), s, e.t); }); },
    fullMoon(e) { const x = e.W - 120 - e.slot * 90, y = 118; E('rgba(255,236,170,.08)', x, y, 78); E('rgba(255,236,170,.12)', x, y, 60); E('#f8e7ae', x, y, 44); E('#ecd691', x - 14, y - 10, 9); E('#ecd691', x + 12, y + 12, 12, 9); E('#ecd691', x + 15, y - 17, 5); },
    seder(e) { // cup of wine, matzah and spring flowers
      const [x, y] = spot(e, 92);
      P('#f4efe2', [[x - 46, y - 1], [x + 46, y - 1], [x + 42, y + 6], [x - 42, y + 6]]);
      E('#dfe6ee', x - 12, y - 4, 22, 4); P('#e7c98a', [[x - 28, y - 7], [x + 4, y - 7], [x + 1, y - 21], [x - 25, y - 21]]); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) E('#b98d47', x - 21 + i * 6, y - 18 + j * 4, 0.9);
      S('#c9b56a', 2.4, [[x + 24, y - 3], [x + 24, y - 14]]); E('#c9b56a', x + 24, y - 2, 7, 2); Q('#c9b56a', () => { g.moveTo(x + 15, y - 30); g.quadraticCurveTo(x + 16, y - 12, x + 24, y - 13); g.quadraticCurveTo(x + 32, y - 12, x + 33, y - 30); }); E('#7a1f35', x + 24, y - 29.5, 8.4, 2.4);
      for (let i = 0; i < 3; i++) { S('#5f9a4a', 1.2, [[x + 42 + i * 3 - 3, y - 2], [x + 39 + i * 6, y - 20 - (i % 2) * 6]]); at(x + 39 + i * 6, y - 21 - (i % 2) * 6, 4, 0, () => ART.flower(i + 2)); }
    },
    haftSin(e) { // sprouts, hyacinth and a goldfish bowl
      const [x, y] = spot(e, 118);
      E('#c98b4a', x - 38, y - 3, 19, 5); for (let i = 0; i < 26; i++) { const p = x - 54 + i * 1.28; S(i % 2 ? '#5fa546' : '#7cc05d', 1.6, [[p, y - 5], [p + Math.sin(e.t * 1.4 + i * 0.5) * 1.6 + e.wind * 0.012, y - 22 - rnd(i) * 7]]); } R('#c4303a', x - 56, y - 11, 36, 3.4);
      S('#4f8a3f', 3, [[x + 2, y], [x + 2, y - 18]]); for (let i = 0; i < 16; i++) E(pick(['#8a6fd0', '#a58be0'], i), x + 2 + ((i % 3) - 1) * 4.4, y - 16 - Math.floor(i / 3) * 4.6, 3.2); P('#4f8a3f', [[x - 2, y], [x - 9, y - 20], [x + 2, y - 3]]);
      E('rgba(150,200,230,.32)', x + 38, y - 17, 18, 17); E('rgba(90,170,215,.4)', x + 38, y - 14, 16.6, 13.5); g.strokeStyle = 'rgba(200,230,245,.8)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x + 38, y - 32, 10, 2.4, 0, 0, TAU); g.stroke();
      const f = e.t * 0.9, fx = x + 38 + Math.cos(f) * 7, d = Math.sin(f) > 0 ? -1 : 1; at(fx, y - 14 + Math.sin(f * 2) * 2.4, 1, 0, () => { E('#f0712a', 0, 0, 5, 2.9); P('#f0712a', [[-d * 4, 0], [-d * 9, -3.4], [-d * 9, 3.4]]); E('#222', d * 2.8, -0.7, 0.7); });
    },
    spooky(e) { // bats, a shy ghost and ground fog
      for (let i = 0; i < 6; i++) { const w = e.W - e.L + 160, x = e.L - 80 + ((((e.t * (36 + rnd(i) * 34) + rnd(i + 5) * w) * (i % 2 ? 1 : -1)) % w) + w) % w, y = e.H * (0.08 + 0.34 * rnd(i + 9)) + Math.sin(e.t * 1.4 + i) * 18, f = Math.sin(e.t * 13 + i) * 0.55; at(x, y, 8 + rnd(i) * 5, 0, () => { const c = e.dark ? '#59506e' : '#2c2638'; E(c, 0, 0, 0.3, 0.42); for (const s of [-1, 1]) P(c, [[0, -0.1], [s * 0.8, -0.5 - f], [s * 1.7, 0.05 - f], [s * 1.15, 0.05 - f * 0.5], [s * 0.8, 0.4 - f * 0.4], [s * 0.4, 0.2], [0, 0.3]]); P(c, [[-0.26, -0.25], [-0.2, -0.72], [0, -0.38]]); P(c, [[0.26, -0.25], [0.2, -0.72], [0, -0.38]]); }); }
      const p = (e.t * 0.05) % 1, gx = e.L + p * (e.W - e.L), gy = e.H * 0.68 + Math.sin(e.t * 1.1) * 12; g.globalAlpha = 0.5 * Math.sin(p * Math.PI); at(gx, gy, 24, Math.sin(e.t) * 0.06, () => { Q(e.dark ? '#f1eff7' : '#8f8aa3', () => { g.moveTo(-0.8, 1); g.lineTo(-0.8, -0.2); g.arc(0, -0.2, 0.8, Math.PI, 0); g.lineTo(0.8, 1); for (let i = 0; i < 4; i++) g.quadraticCurveTo(0.6 - i * 0.4, 0.6 + Math.sin(e.t * 4 + i) * 0.1, 0.4 - i * 0.4, 1); }); E('#2a2536', -0.28, -0.2, 0.12, 0.17); E('#2a2536', 0.28, -0.2, 0.12, 0.17); E('#2a2536', 0, 0.16, 0.1, 0.14); }); g.globalAlpha = 1;
      for (let i = 0; i < 7; i++) { const w = e.W - e.L + 400, x = e.L - 200 + ((rnd(i + 20) * w + e.t * (8 + i * 2)) % w); E(e.dark ? 'rgba(170,160,200,.07)' : 'rgba(110,100,140,.09)', x, e.H - 14, 190, 30 + 8 * Math.sin(e.t * 0.5 + i)); }
    },
    diyas(e) { row(e, 62, (x, y, i) => { Q('#a5562a', () => { g.moveTo(x - 11, y - 8); g.quadraticCurveTo(x, y + 4, x + 11, y - 8); g.quadraticCurveTo(x, y - 4, x - 11, y - 8); }); E('#d9893a', x, y - 7.4, 8.6, 1.9); flame(x + 1, y - 8, 4, e.t, i); }); const m = (e.mem.sp ??= []); if (m.length < 60) for (let i = 0; i < 2; i++) { const s = i ? e.L + 46 : e.W - 46; m.push({ x: s, y: e.H - 74, a: Math.random() * TAU, t: 0 }); } for (const s of [e.L + 46, e.W - 46]) S('#8a8a8a', 2, [[s, e.H - 6], [s, e.H - 74]]); e.mem.sp = m.filter((q) => (q.t += e.dt * 2.4) < 1); for (const q of m) { const r = 5 + q.t * 24; g.globalAlpha = 1 - Math.min(1, q.t); S('#ffd873', 1.3, [[q.x + Math.cos(q.a) * r, q.y + Math.sin(q.a) * r], [q.x + Math.cos(q.a) * (r + 6), q.y + Math.sin(q.a) * (r + 6)]]); } g.globalAlpha = 1; },
    papel(e) { // cut-paper banners and candles
      hang(e, 'rgba(120,120,120,.6)', 44, 10, (x, y, i, s) => at(x, y, 1, s, () => { g.fillStyle = pick(['#e6337a', '#f7a600', '#2ba6a0', '#7b4fc4', '#ef6a1f'], i); g.beginPath(); g.rect(-17, 0, 34, 24); for (let k = 0; k < 4; k++) g.arc(-12.75 + k * 8.5, 24, 4.25, 0, Math.PI); g.moveTo(5, 11); g.arc(0, 11, 5, 0, TAU, true); for (const q of [-11, 11]) { g.moveTo(q + 2.4, 11); g.arc(q, 11, 2.4, 0, TAU, true); } g.fill('evenodd'); }));
      row(e, 130, (x, y, i) => { const h = 13 + rnd(i) * 9; R('#f3e6cf', x - 3.5, y - h, 7, h); flame(x, y - h, 3.6, e.t, i); });
    },
    crescent(e) { const y0 = e.slot * 14; [[0.12, 74, 15], [0.3, 40, 9], [0.5, 62, 0], [0.7, 36, 9], [0.88, 78, 15]].forEach(([u, len, r], i) => { const x = e.L + u * (e.W - e.L), y = y0 + len * 0.7, s = Math.sin(e.t * 0.9 + i) * 0.05; at(x, 0, 1, s, () => { S('rgba(200,165,80,.6)', 1, [[0, 0], [0, y]]); if (!r) return lantern(0, y - 6, 12, '#2f7f78', 0, e.t); if (r === 9) return star('#e8c25a', 0, y + 9, 9); Q('#e8c25a', () => { g.arc(0, y + 16, 16, 0.6, TAU - 0.6); g.arc(7.5, y + 16, 11, TAU - 0.95, 0.95, true); }); }); }); },
    martenitsi(e) { hang(e, '#c9252c', 50, 12, (x, y, i, s) => at(x, y, 14, s, () => { g.translate(0, 1.05); ART.martenitsa(); })); },
    shoe(e) { const [x, y] = spot(e, 78); Q('#7b4a26', () => { g.moveTo(x - 34, y); g.lineTo(x - 34, y - 27); g.quadraticCurveTo(x - 22, y - 31, x - 9, y - 27); g.quadraticCurveTo(x - 6, y - 14, x + 16, y - 13); g.quadraticCurveTo(x + 35, y - 11, x + 34, y); }); R('#4c2c15', x - 34, y - 3.5, 68, 3.5); for (let i = 0; i < 3; i++) S('#f0e2c8', 1.6, [[x - 10 + i * 6, y - 22 + i * 3], [x - 4 + i * 6, y - 17 + i * 1.6]]); at(x - 21, y - 26, 1, 0.16, () => { P('#ee7b22', [[-6, 6], [6, 6], [4, -14], [-4, -14]]); for (const k of [-5, 0, 5]) S('#4f9a3c', 2.4, [[0, -13], [k, -26]]); }); },
    bunting(e) { hang(e, 'rgba(150,150,150,.7)', 34, 14, (x, y, i, s) => at(x, y, 1, s, () => { P(pick(['#f27a1a', '#c8322c', '#f5f1e8', '#2f56a6'], i), [[-11, 0], [11, 0], [0, 21]]); })); },
    kukeri(e) { // shaggy dancers with horned masks and bells, hopping along the bottom
      const w = e.W - e.L + 300;
      for (let i = 0; i < 4; i++) {
        const x = e.L - 150 + ((e.t * 34 + i * 128) % w), hop = Math.abs(Math.sin(e.t * 4.2 + i * 1.1)), y = e.H - 8 - hop * 13, tilt = Math.sin(e.t * 4.2 + i * 1.1) * 0.13, fur = pick(['#d8cbb4', '#6b4a32', '#b98a55', '#3c332d'], i);
        at(x, y, 1, tilt, () => {
          R('#4a3526', -11, -14, 7, 14); R('#4a3526', 4, -14, 7, 14);
          for (let r = 0; r < 6; r++) for (let k = 0; k < 9; k++) { const px = -19 + k * 4.75 + rnd(k + r * 9) * 2, py = -58 + r * 9; S(rnd(k * 3 + r) > 0.6 ? 'rgba(0,0,0,.18)' : fur, 4.6, [[px * (0.72 + r * 0.07), py], [px * (0.78 + r * 0.075) + Math.sin(e.t * 8.4 + k) * 1.3, py + 13]]); }
          for (let k = -2; k < 3; k++) { E('#d7a63a', k * 7.4, -25 + Math.sin(e.t * 12 + k) * 1.2, 4, 4.8); E('#8a6418', k * 7.4, -21.5, 1.4); }
          E(pick(['#b52b26', '#e3b23c', '#2f6f4f', '#f0e4cc'], i), 0, -70, 13, 17); g.lineCap = 'round'; for (const s of [-1, 1]) { g.strokeStyle = '#efe3c6'; g.lineWidth = 5; g.beginPath(); g.moveTo(s * 9, -82); g.quadraticCurveTo(s * 24, -90, s * 19, -108); g.stroke(); E('#fff', s * 5, -74, 3.4); E('#1c1714', s * 5, -74, 1.6); }
          P('#1c1714', [[-7, -63], [7, -63], [5, -57], [-5, -57]]); for (let k = -2; k < 3; k++) R('#fff', k * 2.6 - 1, -63, 1.9, 2.4); for (let k = 0; k < 5; k++) S(pick(PARTY, k), 2, [[-8 + k * 4, -86], [-12 + k * 6 + Math.sin(e.t * 6 + k) * 3, -98 - (k % 2) * 4]]);
        });
      }
    },
    nestinari(e) { // dancers crossing glowing embers
      const cx = (e.L + e.W) / 2, hw = Math.min(330, (e.W - e.L) * 0.36), y = e.H - 13, gl = 0.85 + 0.15 * Math.sin(e.t * 2.1);
      g.save(); g.translate(cx, y); g.scale(1, 0.26); const r = g.createRadialGradient(0, 0, 10, 0, 0, hw * 1.35); r.addColorStop(0, `rgba(255,110,30,${0.5 * gl})`); r.addColorStop(1, 'rgba(255,80,10,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, hw * 1.35, 0, TAU); g.fill(); g.restore();
      for (let i = 0; i < 190; i++) { const a = rnd(i) * TAU, d = Math.sqrt(rnd(i + 300)), h = 0.5 + 0.5 * Math.sin(e.t * (1 + rnd(i + 7) * 2.4) + i); E(h > 0.72 ? '#ffc04d' : h > 0.38 ? '#f2601c' : '#7a2412', cx + Math.cos(a) * d * hw, y + Math.sin(a) * d * 11, 2.6 + rnd(i + 50) * 3.4, 2 + rnd(i + 60) * 1.8, a); }
      const m = (e.mem.sparks ??= []); if (m.length < 46 && Math.random() < 0.5) m.push({ x: cx + (Math.random() - 0.5) * hw * 1.8, y, v: 34 + Math.random() * 58, t: 0, s: Math.random() * 9 });
      e.mem.sparks = m.filter((q) => (q.t += e.dt * 0.42) < 1); for (const q of m) { q.y -= q.v * e.dt; q.x += (Math.sin(e.t * 2.4 + q.s) * 13 + e.wind * 0.5) * e.dt; g.globalAlpha = Math.max(0, 1 - q.t); E('#ffb347', q.x, q.y, 1.5); } g.globalAlpha = 1;
      for (let i = 0; i < 2; i++) {
        const u = (e.t * 0.045 + i * 0.5) % 1, dir = u < 0.5 ? 1 : -1, x = cx + (u < 0.5 ? u * 4 - 1 : 3 - u * 4) * hw * 0.92, st = Math.sin(e.t * 5.4 + i * 2), up = Math.abs(st) * 3;
        at(x, y - up, 1, dir * 0.04, () => {
          S('#e2b48c', 3.6, [[-1, -20], [st * 7, 0]]); S('#e2b48c', 3.6, [[1, -20], [-st * 7, -Math.max(0, st) * 4]]);
          if (i) P('#8e1f24', [[-6, -36], [6, -36], [12 + st, -10], [-12 + st, -10]]); else P('#f1eadb', [[-6, -36], [6, -36], [7, -16], [-7, -16]]);
          P('#f6f0e2', [[-7, -50], [7, -50], [6, -33], [-6, -33]]); R('#c4302b', -6.6, -37, 13.2, 4); S('#f6f0e2', 4, [[-6, -47], [-17, -52 + st * 2]]); S('#f6f0e2', 4, [[6, -47], [17, -52 - st * 2]]); E('#e2b48c', -18.5, -52.5 + st * 2, 2.3); E('#e2b48c', 18.5, -52.5 - st * 2, 2.3); E('#e2b48c', 0, -57, 5.4); Q('#3a2618', () => g.arc(0, -58, 5.8, Math.PI, TAU)); if (i) P('#c4302b', [[-5.6, -59], [5.6, -59], [4, -64], [-4, -64]]);
        });
      }
    },
    survachki(e) { hang(e, 'rgba(150,120,80,.7)', 60, 12, (x, y, i, s) => { if (i % 2) return at(x, y + 6, 5, 0, () => ART.popcorn()); at(x, y, 1, s, () => { S('#8a6238', 3, [[0, 0], [0, 50]]); for (const [k, w] of [[14, 11], [25, 9], [36, 7]]) { g.strokeStyle = '#a67a48'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, k, w, 4.6, 0, 0, TAU); g.stroke(); } for (let k = 0; k < 6; k++) E(pick(['#d6332c', '#f5efe0', '#e7b63c', '#3b8f57'], k), k % 2 ? 9 - k * 0.7 : -9 + k * 0.7, 12 + k * 5, 2.8); }); }); },
    vine(e) { hang(e, '#6d5030', 40, 14, (x, y, i, s) => { at(x, y, 9, s + (i % 2 ? 0.5 : -0.5), () => { P('#5f8f3e', [[0, -0.2], [0.5, 0.1], [1, 0], [0.75, 0.6], [0.9, 1.1], [0.3, 1], [0, 1.5], [-0.3, 1], [-0.9, 1.1], [-0.75, 0.6], [-1, 0], [-0.5, 0.1]]); }); if (i % 3 === 0) at(x + 13, y + 12, 9, s, () => ART.grapes()); }); },
    roses(e) { hang(e, '#4f8040', 38, 16, (x, y, i, s) => { at(x + 9, y + 3, 6, s + 0.6, () => E('#5f9a4a', 0, 0, 1, 0.5)); at(x, y + 3, i % 2 ? 6.5 : 9, s, () => { const c = pick([['#d9668a', '#ec9db6', '#f7c7d5'], ['#c24a73', '#e283a1', '#f3b3c6']], i); E(c[0], 0, 0, 1); for (let k = 0; k < 5; k++) E(c[1], Math.cos(k * 1.2566) * 0.42, Math.sin(k * 1.2566) * 0.42, 0.46, 0.38, k); E(c[2], 0, 0, 0.42); E(c[0], 0.06, 0.04, 0.16); }); }); },
    wreath(e) { hang(e, '#5f8f3e', 34, 14, (x, y, i, s) => { at(x, y, 9, s + Math.PI, () => { g.translate(0, -0.7); ART.herb(i); }); if (i % 2) at(x + 10, y + 3, 5, 0, () => ART.flower(i)); }); const x = e.W - 92 - e.slot * 90, y = 112; for (let i = 0; i < 12; i++) { const a = i * 0.5236 + e.t * 0.08; P('#f3c14b', [[x + Math.cos(a - 0.1) * 30, y + Math.sin(a - 0.1) * 30], [x + Math.cos(a) * 43, y + Math.sin(a) * 43], [x + Math.cos(a + 0.1) * 30, y + Math.sin(a + 0.1) * 30]]); } E('#f7d06a', x, y, 26); },
  };

  /* ---------- the list ---------- */
  // fall: what drifts down. up: it rises instead. props: things to roll, throw and smash.
  const prop = (art, r, colors, more) => ({ art, r, colors, ...more });
  const egg = ['#fff6e2', '#f7e7c4', '#f3c93f'];
  const LIST = [
    { id: 'christmas', name: 'Christmas', group: 'Winter', when: fixed(12, 18, 26), fall: ['cane'], size: 9, props: [prop('bauble', 17, ['#c8322f', '#2f7d4f', '#d9a531', '#3b6fb5'], { tint: true })], scene: ['lights'] },
    { id: 'hanukkah', name: 'Hanukkah', group: 'Winter', when: (d) => hanukkahNight(d) > 0, fall: ['coin'], size: 6, props: [prop('dreidel', 17, [], { keep: true })], scene: ['menorah'] },
    { id: 'newyear', name: 'New Year', group: 'Winter', when: fixed(12, 31, 1, 1), fall: ['confetti', 'streamer'], size: 5, many: 2, scene: ['fireworks'] },
    { id: 'lunar', name: 'Lunar New Year', group: 'Winter', when: (d) => { const [m, k] = cal('chinese', d); return (m === '1' && k <= 7) || String(cal('chinese', add(d, 1))) === '1,1'; }, fall: ['blossom', 'gold'], size: 6, scene: ['redLanterns'] },
    { id: 'valentine', name: "Valentine's Day", group: 'Winter', when: fixed(2, 14), fall: ['heart', 'rosepetal'], size: 7, many: 1.4 },
    { id: 'easter', name: 'Easter (Western)', group: 'Spring', when: (d) => within(d, easter(d.getFullYear()), -3, 1), fall: ['flower'], size: 6, props: [prop('egg', 19, egg)] },
    { id: 'pascha', name: 'Easter (Orthodox)', group: 'Spring', when: (d) => within(d, orthodoxEaster(d.getFullYear()), -3, 1), fall: ['flower'], size: 6, props: [prop('redegg', 19, ['#b3201f', '#fff6e2', '#f3c93f'])] },
    { id: 'passover', name: 'Passover', group: 'Spring', when: (d) => { const [m, k] = cal('hebrew', d, 'long'); return m === 'Nisan' && k >= 14 && k <= 22; }, fall: ['blossom'], size: 6, scene: ['seder'] },
    { id: 'holi', name: 'Holi', group: 'Spring', when: table(HOLI, -1, 1), fall: ['dust'], size: 4, many: 1.6, props: [prop('powder', 18, BRIGHT, { puff: true, tint: true })] },
    { id: 'nowruz', name: 'Nowruz', group: 'Spring', when: (d) => { const [m, k] = cal('persian', d); return (m === '1' && k <= 4) || (m === '12' && String(cal('persian', add(d, 1))) === '1,1'); }, fall: ['blossom'], size: 6, scene: ['haftSin'] },
    { id: 'stpatrick', name: "St Patrick's Day", group: 'Spring', when: fixed(3, 17), fall: ['clover'], size: 8, many: 1.3, props: [prop('coin', 13, ['#eebf45', '#d9a431', '#f5d06b'])] },
    { id: 'halloween', name: 'Halloween', group: 'Autumn', when: fixed(10, 25, 31), props: [prop('pumpkin', 26, ['#ea7f24', '#d5661a', '#f6c25b'])], scene: ['spooky'] },
    { id: 'diwali', name: 'Diwali', group: 'Autumn', when: table(DIWALI, -2, 2), fall: ['marigold'], size: 6, scene: ['diyas'] },
    { id: 'muertos', name: 'Day of the Dead', group: 'Autumn', when: fixed(11, 1, 2), fall: ['marigold'], size: 6, many: 1.4, scene: ['papel'] },
    { id: 'thanksgiving', name: 'Thanksgiving (US)', group: 'Autumn', when: (d) => within(d, thanksgiving(d.getFullYear()), -1, 1), props: [prop('acorn', 15, ['#b9772f', '#6b4423', '#d2924a']), prop('pie', 23, ['#c98a45', '#c4622a', '#e0ac66'])] },
    { id: 'midautumn', name: 'Mid-Autumn Festival', group: 'Autumn', when: (d) => { const [m, k] = cal('chinese', d); return m === '8' && k >= 14 && k <= 16; }, props: [prop('mooncake', 18, ['#c98440', '#a8642a', '#e9b44f'])], scene: ['fullMoon', 'moonLanterns'] },
    { id: 'eid', name: 'Eid (al-Fitr and al-Adha)', group: 'Any season', when: (d) => { const [m, k] = cal('islamic-umalqura', d); return (m === '10' && k <= 3) || (m === '12' && k >= 10 && k <= 13); }, scene: ['crescent'] },
    { id: 'survakane', name: 'Survakane', note: 'New Year blessing sticks', group: 'Bulgaria', when: fixed(1, 1), fall: ['popcorn'], size: 5, scene: ['survachki'] },
    { id: 'kukeri', name: 'Kukeri', note: 'masked dancers with bells', group: 'Bulgaria', when: (d) => fixed(1, 13, 14)(d) || within(d, orthodoxEaster(d.getFullYear()), -50, -49), fall: ['streamer'], size: 5, many: 0.5, scene: ['kukeri'] },
    { id: 'trifon', name: 'Trifon Zarezan', note: 'vines and wine', group: 'Bulgaria', when: fixed(2, 14), props: [prop('grapes', 18, ['#6a2f6f', '#8d4a92', '#5f8f3e'])], scene: ['vine'] },
    { id: 'babamarta', name: 'Baba Marta', note: 'red and white martenitsi', group: 'Bulgaria', when: fixed(3, 1, 5), fall: ['thread', 'thread', 'martenitsa'], size: 8, scene: ['martenitsi'] },
    { id: 'cyrillic', name: 'Day of the Cyrillic Alphabet', note: '24 May', group: 'Bulgaria', when: fixed(5, 24), fall: ['letter'], size: 9, many: 1.3, props: [prop('block', 18, ['#b5813f', '#a06b2e', '#fff3d6'])] },
    { id: 'rosefest', name: 'Rose Festival', note: 'Kazanlak, early June', group: 'Bulgaria', when: (d) => { const s = noon(d.getFullYear(), 6, 1), n = (7 - s.getDay()) % 7; return within(d, add(s, n), -2, 0); }, fall: ['rosepetal'], size: 7, many: 1.6, scene: ['roses'] },
    { id: 'nestinari', name: 'Nestinari', note: 'dancing on embers', group: 'Bulgaria', when: fixed(6, 3, 4), scene: ['nestinari'] },
    { id: 'enyovden', name: 'Enyovden', note: 'midsummer herbs', group: 'Bulgaria', when: fixed(6, 24), fall: ['herb'], size: 9, scene: ['wreath'] },
    { id: 'carnival', name: 'Carnival', group: 'Netherlands', when: (d) => within(d, easter(d.getFullYear()), -50, -47), fall: ['confetti', 'streamer', 'confetti', 'mask'], size: 6, many: 1.8 },
    { id: 'kingsday', name: "King's Day", group: 'Netherlands', when: (d) => { const k = noon(d.getFullYear(), 4, 27); return within(d, k.getDay() === 0 ? add(k, -1) : k, 0, 0); }, fall: ['orange'], size: 5, many: 1.2, rise: ['balloon'], scene: ['bunting'] },
    { id: 'sinterklaas', name: 'Sinterklaas', group: 'Netherlands', when: fixed(12, 3, 6), fall: ['pepernoot'], size: 6, many: 1.3, props: [prop('chocolate', 17, ['#643720', '#4a2716', '#8c5331'])], scene: ['shoe'] },
  ];

  function active(cfg, d = new Date()) {
    const now = noon(d.getFullYear(), d.getMonth() + 1, d.getDate());
    if (cfg.holiday === 'none') return [];
    if (cfg.holiday && cfg.holiday !== 'auto') return LIST.filter((h) => h.id === cfg.holiday);
    return LIST.filter((h) => (cfg.celebrate || []).includes(h.id) && h.when(now)).slice(0, 3);
  }
  function next(h, d = new Date()) { for (let i = 0; i < 400; i++) { const q = add(noon(d.getFullYear(), d.getMonth() + 1, d.getDate()), i); if (h.when(q)) return q; } return null; }
  return {
    LIST, active, next,
    art(ctx, name, v, x, y, r, a, squash = 1, dark = true) { g = ctx; g.save(); g.translate(x, y); g.rotate(a); g.scale(r, r * squash); ART[name](v, dark); g.restore(); },
    scenes(e, list) { g = e.g; list.forEach((h, i) => { e.slot = i; for (const s of h.scene || []) { g.save(); g.lineCap = 'round'; SCENE[s](e); g.restore(); } }); },
  };
})();
