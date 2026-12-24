(() => {
  'use strict';
  const DEFAULTS = { on: true, maxR: 220, growth: 4, snowfall: 1, solid: true, chats: true, season: 'auto', rain: false, wind: false, thunder: false, holiday: 'auto', celebrate: [], clearedAt: 0 };
  const CELL = 4, GRAV = 1900, STEP = 1 / 120, MAX_BALLS = 40;
  let cfg = { ...DEFAULTS };

  const canvas = document.createElement('canvas');
  canvas.id = 'four-seasons';
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d');
  const root = document.documentElement;

  const site = FourSeasonsSites.find((s) => s.hosts.includes(location.hostname));
  if (!site || window.fourSeasonsRunning) return;
  window.fourSeasonsRunning = true;

  let W = 0, H = 0, dark = true, running = false, last = 0, acc = 0, scanAt = 0, box = null;
  let flakes = [], balls = [], chunks = [], held = null, swallow = false;
  let season = 'winter', skin = 'winter'; // skin is what piles and balls are made of; summer has neither
  let wind = 0, clock = Math.random() * 60, drops = [], splashes = [], flies = [], bolt = null, nextBolt = 0, flash = 0;
  let inset = 1;
  let fest = [], festKey = '', festAt = 0, bits = [], puffs = [], mem = {}; // holidays, see holidays.js
  const mouse = { x: -999, y: -999 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let press = { ball: null, t: 0, x: 0, y: 0 }, eatDouble = 0;
  const ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };

  // Two places things settle: the message box and the bottom of the page.
  const makeGround = () => ({ L: 0, R: 0, top: 0, h: new Float32Array(0), seed: Math.random() * 99, ok: false });
  const boxTop = makeGround(), floor = makeGround();
  const grounds = [boxTop, floor];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function setGround(gr, L, R, top) {
    const n = Math.max(1, Math.round((R - L) / CELL));
    if (n !== gr.h.length) {
      const old = gr.h, h = new Float32Array(n);
      for (let i = 0; i < n; i++) h[i] = old.length ? old[Math.min(old.length - 1, i)] : 0;
      gr.h = h;
    }
    if (gr.ok) for (const b of balls) if (b.on === gr && b !== held && !b.parent) { b.x += L - gr.L; b.y += top - gr.top; }
    gr.L = L; gr.R = R; gr.top = top; gr.ok = true;
  }

  // How deep the pile wants to be at x: tapers off at the ends, gently uneven. Rain melts snow.
  function want(gr, i) {
    const x = i * CELL, w = gr.h.length * CELL, e = Math.min(x, w - x);
    const cap = season === 'summer' ? 0 : DEPTH[skin][gr === floor ? 1 : 0] * (cfg.rain && skin === 'winter' ? 0.5 : 1);
    const edge = gr === floor ? 1 : Math.sqrt(clamp(e / 16, 0, 1));
    return cap * edge * (0.85 + 0.15 * Math.sin(x * 0.021 + gr.seed) * Math.sin(x * 0.0073 + gr.seed * 2));
  }

  /* ---------- seasons ---------- */
  const DEPTH = { winter: [9, 15], autumn: [13, 27], spring: [7, 13] }; // message box, page bottom
  const COLORS = { autumn: ['#c9512b', '#e08b2e', '#dcae3f', '#a23d24', '#b5702f'], spring: ['#f4b8c8', '#f8d0da', '#ec9fb5', '#fbe4ea'] };
  const UNDER = { autumn: '#7d4420', spring: '#e3a0b4' };
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

  function pickSeason() {
    // "Auto" follows the calendar, northern half of the world.
    const s = cfg.season === 'auto' ? ['winter', 'spring', 'summer', 'autumn'][Math.floor(((new Date().getMonth() + 1) % 12) / 3)] : cfg.season;
    if (s === season) return;
    if (s === 'summer') crumbleAll();
    season = s; flakes = []; flies = [];
    if (s !== 'summer') skin = s;
  }

  // Leaves and petals are drawn once each, then stamped.
  const sprites = {};
  for (const kind of ['autumn', 'spring']) sprites[kind] = COLORS[kind].flatMap((color) => (kind === 'autumn' ? ['oval', 'maple'] : ['petal']).map((shape) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const q = c.getContext('2d'); q.translate(32, 32); q.fillStyle = color; q.lineJoin = q.lineCap = 'round';
    q.beginPath();
    if (shape === 'oval') { q.moveTo(-27, 0); q.quadraticCurveTo(-8, -19, 25, 0); q.quadraticCurveTo(-8, 19, -27, 0); }
    else if (shape === 'petal') { q.moveTo(-24, 0); q.bezierCurveTo(-14, -22, 14, -22, 24, -8); q.lineTo(18, 0); q.lineTo(24, 8); q.bezierCurveTo(14, 22, -14, 22, -24, 0); }
    else [[-16, 0], [-14, -12], [-22, -20], [-6, -17], [-2, -28], [7, -14], [17, -17], [14, -7], [28, 0], [14, 7], [17, 17], [7, 14], [-2, 28], [-6, 17], [-22, 20], [-14, 12]].forEach(([x, y]) => q.lineTo(x, y));
    q.closePath(); q.fill();
    q.strokeStyle = kind === 'autumn' ? 'rgba(60,25,5,.45)' : 'rgba(190,80,110,.3)'; q.lineWidth = 2;
    q.stroke();
    q.beginPath(); q.moveTo(-30, 0); q.lineTo(kind === 'autumn' ? 18 : -4, 0); q.stroke();
    return c;
  }));
  let scale = 1;
  function stamp(kind, i, x, y, a, r, squash = 1) {
    const set = sprites[kind], c = Math.cos(a) * scale, n = Math.sin(a) * scale;
    g.setTransform(c, n, -n * squash, c * squash, x * scale, y * scale);
    g.drawImage(set[i % set.length], -r, -r, r * 2, r * 2);
  }
  const unstamp = () => g.setTransform(scale, 0, 0, scale, 0, 0);

  function findBox() {
    let input = document.querySelector('[aria-label="Write your prompt to Claude"]');
    if (!input) {
      // Otherwise take the lowest text field on the page: in a chat, that is the message box.
      let low = -1;
      for (const el of document.querySelectorAll('[contenteditable="true"], textarea')) {
        const r = el.getBoundingClientRect();
        if (r.width > 200 && r.height > 0 && r.top < H && r.bottom > low) { low = r.bottom; input = el; }
      }
    }
    if (!input) return null;
    for (let el = input, i = 0; el && el !== document.body && i < 12; el = el.parentElement, i++) {
      const r = el.getBoundingClientRect();
      if (r.width > 260 && r.height > 50 && r.height < H * 0.8 && parseFloat(getComputedStyle(el).borderTopLeftRadius) >= 10) return el;
    }
    return input;
  }

  function scan() {
    box = findBox();
    const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
    if (m && m.length >= 3 && (m[3] === undefined || +m[3] > 0)) dark = (+m[0] + +m[1] + +m[2]) / 3 < 128;
    else {
      const scheme = getComputedStyle(root).colorScheme; // some sites paint no background of their own
      dark = /^(only )?dark/.test(scheme) ? true : /^(only )?light$/.test(scheme) ? false : matchMedia('(prefers-color-scheme: dark)').matches;
    }
    const side = document.querySelector('[aria-label="Resize sidebar"]');
    const s = side ? side.getBoundingClientRect() : null;
    let left = s && s.height > 0 && s.right < W * 0.6 ? Math.max(0, s.right) : 0;
    // Elsewhere, a sidebar is whatever tall, narrow thing is stuck to the left edge.
    if (!left) for (const y of [H / 2, H - 60]) for (let el = document.elementFromPoint(3, y); el && el !== document.body; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.left <= 2 && r.height >= H * 0.85 && r.width < W * 0.45) left = Math.max(left, r.right);
    }
    floor.nextL = left;
    // On a pill-shaped box the pile stays off the curved ends.
    inset = box ? Math.max(1, Math.min(parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0, box.offsetHeight / 2) * 0.55 - 8) : 1;
  }

  function resize() {
    W = innerWidth; H = innerHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    scale = d;
    canvas.width = W * d; canvas.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    scanAt = 0;
  }

  /* ---------- snowballs ---------- */
  function newBall(x, y) {
    const bumps = Array.from({ length: 36 }, () => Math.random() - 0.5);
    const marks = Array.from({ length: 16 }, () => ({ a: Math.random() * 6.28, d: Math.sqrt(Math.random()) * 0.82, l: 0.05 + Math.random() * 0.1, t: Math.random() * 3.14 }));
    return { x, y, vx: 0, vy: 0, r: 5, a: 0, on: null, bumps, marks, seed: Math.random() * 1000, parent: null, nx: 0, ny: -1 };
  }
  const childrenOf = (b) => balls.filter((c) => c.parent === b);
  const related = (a, b) => { for (let p = a; p; p = p.parent) if (p === b) return true; for (let p = b; p; p = p.parent) if (p === a) return true; return false; };

  function gather(b, gr, dx, chord) {
    if (b.prop || Math.abs(dx) < 0.02 || b.r >= cfg.maxR) return;
    const c = clamp(Math.floor((b.x - gr.L) / CELL), 0, gr.h.length - 1);
    const half = chord || Math.max(5, Math.sqrt(2 * b.r * Math.max(1, gr.h[c])));
    const i0 = Math.max(0, Math.floor((b.x - half - gr.L) / CELL)), i1 = Math.min(gr.h.length - 1, Math.floor((b.x + half - gr.L) / CELL));
    let area = 0;
    for (let i = i0; i <= i1; i++) { const t = gr.h[i] * 0.9; gr.h[i] -= t; area += t * CELL; }
    b.r = Math.min(cfg.maxR, Math.sqrt(b.r * b.r + (area * cfg.growth) / Math.PI));
  }

  // The page bottom always holds a ball up. The message box only does if the
  // "land on the message box" setting is on, and never while the ball is held.
  function land(b, dx) {
    b.on = null;
    for (const gr of grounds) {
      if (!gr.ok) continue;
      if (gr === boxTop && (b === held || !cfg.solid)) {
        const dy = Math.abs(b.y - gr.top);
        if (dy < b.r + 2 && b.x > gr.L - b.r && b.x < gr.R + b.r) {
          gather(b, gr, dx, Math.max(5, Math.sqrt(Math.max(0, b.r * b.r - dy * dy))));
          if (b === held) b.on = gr;
        }
        continue;
      }
      if (gr !== floor && b.y > gr.top) continue;
      const px = clamp(b.x, gr.L, gr.R);
      const i = clamp(Math.floor((px - gr.L) / CELL), 0, gr.h.length - 1);
      const py = gr.top - gr.h[i] * 0.25;
      if (gr === floor) {
        if (b.y + b.r >= py) { b.y = py - b.r; if (b.vy > 0) b.vy = b.vy > 260 ? -b.vy * 0.18 : 0; b.on = gr; gather(b, gr, dx); }
        continue;
      }
      const ex = b.x - px, ey = b.y - py, d = Math.hypot(ex, ey) || 1e-6;
      if (d < b.r) {
        const nx = ex / d, ny = ey / d;
        b.x = px + nx * b.r; b.y = py + ny * b.r;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { const k = vn < -260 ? 1.18 : 1; b.vx -= vn * nx * k; b.vy -= vn * ny * k; }
        b.on = gr; gather(b, gr, dx);
      }
    }
    // Page edges.
    const lo = Math.min(floor.L + b.r, W / 2), hi = Math.max(W - b.r, W / 2);
    if (b.x < lo) { b.x = lo; b.vx = Math.abs(b.vx) * 0.35; }
    if (b.x > hi) { b.x = hi; b.vx = -Math.abs(b.vx) * 0.35; }
  }

  function collide() {
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      if (a === held || b === held || related(a, b)) continue;
      const dx = b.x - a.x, dy = b.y - a.y, sum = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= sum * sum) continue;
      const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
      // A ball set down on top of another one sticks there (snowmen!).
      const up = ny > 0 ? a : b, low = ny > 0 ? b : a;
      const slow = Math.hypot(up.vx - low.vx, up.vy - low.vy) < 1500;
      if (Math.abs(ny) > 0.55 && slow && up !== held && low !== held && !up.parent && !up.on && up.r < low.r * 1.6) {
        up.parent = low; up.nx = ny > 0 ? -nx : nx; up.ny = -Math.abs(ny); up.vx = up.vy = 0;
        continue;
      }
      const inv = (q) => (q === held || q.parent ? 0 : 1 / (q.r * q.r));
      const ia = inv(a), ib = inv(b), it = ia + ib;
      if (!it) continue;
      const push = (sum - d) * 0.8;
      a.x -= (nx * push * ia) / it; a.y -= (ny * push * ia) / it;
      b.x += (nx * push * ib) / it; b.y += (ny * push * ib) / it;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn < 0) { const k = (-1.2 * vn) / it; a.vx -= k * ia * nx; a.vy -= k * ia * ny; b.vx += k * ib * nx; b.vy += k * ib * ny; }
    }
  }

  function step(dt) {
    for (const b of balls) {
      if (b.parent) continue;
      if (b === held) {
        const tx = ptr.x + b.ox, ty = ptr.y + b.oy;
        const k = 1 - Math.exp(-dt * 26);
        const mx = (tx - b.x) * k, my = (ty - b.y) * k;
        const n = Math.min(60, Math.ceil(Math.hypot(mx, my) / 3) || 1);
        for (let i = 0; i < n; i++) { const x0 = b.x; b.x += mx / n; b.y += my / n; land(b, mx / n); if (b.on) b.a += (b.x - x0) / b.r; }
        b.vx = b.vy = 0;
        continue;
      }
      b.vy += GRAV * dt;
      if (b.spin) { b.a += b.spin * dt; b.spin *= 0.985; if (b.spin < 0.5) b.spin = 0; }
      if (wind && !b.base) b.vx += (wind * 26 * dt) / (12 + b.r); // small ones blow about, big ones barely move
      const n = Math.min(12, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / Math.max(3, b.r * 0.5)) || 1);
      for (let i = 0; i < n; i++) {
        const x0 = b.x; b.x += (b.vx * dt) / n; b.y += (b.vy * dt) / n;
        land(b, b.x - x0);
        b.a += (b.x - x0) / b.r;
      }
      if (b.on) { b.vx *= Math.exp(-dt * (b.base ? 9 : 1.1)); if (Math.abs(b.vx) < 5) b.vx = 0; }
    }
    collide();
    for (const b of balls) b.base = false;
    for (const b of balls) if (b.parent) b.parent.base = true;
    const place = (b) => { for (const c of childrenOf(b)) { const d = b.r + c.r * 0.88; c.x = b.x + c.nx * d; c.y = b.y + c.ny * d; place(c); } };
    for (const b of balls) if (!b.parent && b.base) place(b);
  }

  /* ---------- falling apart ---------- */
  function addChunk(x, y, s, vx, vy, split) {
    if (chunks.length < 1600) chunks.push({ leaf: skin === 'winter' ? '' : skin, i: Math.floor(Math.random() * 99), x, y, s, vx, vy, a: Math.random() * 6.28, w: (Math.random() - 0.5) * 9, split, p: Array.from({ length: 7 }, () => 0.75 + Math.random() * 0.4) });
  }
  function crumble(b) {
    if (b.prop && b.prop.keep) { if (b !== held) { b.parent = null; b.vy = -520; b.spin = 26; } return; } // dreidels spin instead
    if (b === held) { held = null; root.classList.remove('bs-hold'); }
    for (const c of childrenOf(b)) c.parent = null; // whatever sat on top falls
    balls = balls.filter((q) => q !== b);
    if (b.prop) {
      const c = b.prop.colors, col = (i) => (b.prop.tint ? c[b.v % c.length] : c[i % c.length]);
      for (let i = 0; i < (b.prop.puff ? 54 : 26); i++) {
        const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * b.r, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
        if (b.prop.puff) puffs.push({ x: b.x + dx, y: b.y + dy, vx: dx * 9 + b.vx * 0.3, vy: dy * 8 + b.vy * 0.2 - 40, s: 5 + Math.random() * 9, t: 0, c: col(i) });
        else chunks.push({ leaf: '', i, x: b.x + dx, y: b.y + dy, s: b.r * (0.12 + Math.random() * 0.17), vx: b.vx * 0.5 + dx * 7, vy: b.vy * 0.4 + dy * 4 - 150 * Math.random(), a, w: (Math.random() - 0.5) * 14, split: 0, p: Array.from({ length: 5 }, () => 0.6 + Math.random() * 0.6), col: col(i) });
      }
      return;
    }
    const leafy = skin !== 'winter';
    const n = Math.round(leafy ? clamp(b.r * 1.7, 16, 340) : clamp(14 + b.r * 0.75, 16, 150));
    for (let i = 0; i < n; i++) {
      // Even spread over the disc, so the ball keeps its shape for a moment before it slumps.
      const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n) * b.r * 0.93, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      const s = Math.max(1.5, (b.r / Math.sqrt(n)) * (0.7 + Math.random() * 0.7));
      if (leafy) { addChunk(b.x + dx, b.y + dy, 6 + Math.random() * 5, b.vx * 0.5 + dx * 3 + (Math.random() - 0.5) * 160, b.vy * 0.5 + dy * 2 - Math.random() * 260, 0); continue; }
      addChunk(b.x + dx, b.y + dy, s, b.vx * 0.5 + dx * 1.3 + (Math.random() - 0.5) * 90, b.vy * 0.5 + dy * 0.5 - Math.random() * 90, s > 4 ? 2 : 0);
    }
  }
  function crumbleAll() { for (const b of [...balls]) crumble(b); }

  // Settled crumbs pile up, then slowly melt back to the normal depth.
  function pile(gr, x, s) {
    const c = (x - gr.L) / CELL, w = Math.max(2, (s * 2.4) / CELL), top = (Math.PI * s * s * 0.35) / (w * CELL), max = gr === floor ? 46 : 24;
    for (let i = Math.max(0, Math.ceil(c - w)); i <= Math.min(gr.h.length - 1, c + w); i++) if (gr.h[i] < max) gr.h[i] = Math.min(max, gr.h[i] + top * (1 - Math.abs(i - c) / w));
  }
  function crumbs(dt) {
    const old = chunks;
    chunks = [];
    for (const k of old) {
      if (k.rest !== undefined) { if ((k.rest -= dt) > 0) chunks.push(k); continue; } // bits of a smashed thing lie there, then fade
      const y0 = k.y;
      if (k.leaf) { // leaves flutter down
        k.vy += (105 + k.s * 4 - k.vy) * Math.min(1, dt * 3.2);
        k.vx += (wind + Math.sin(clock * 3 + k.i) * 55 - k.vx) * Math.min(1, dt * 2.4);
      } else { k.vy += GRAV * dt; k.vx += wind * dt; }
      k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.w * dt;
      if (k.x < floor.L + k.s) { k.x = floor.L + k.s; k.vx = Math.abs(k.vx) * 0.3; }
      if (k.x > W - k.s) { k.x = W - k.s; k.vx = -Math.abs(k.vx) * 0.3; }
      let gr = null, y = 0;
      for (const q of grounds) {
        if (!q.ok || k.x < q.L || k.x > q.R || (q === boxTop && (!cfg.solid || y0 > q.top))) continue;
        y = q.top - q.h[clamp(Math.floor((k.x - q.L) / CELL), 0, q.h.length - 1)];
        if (k.y + k.s * 0.4 >= y) { gr = q; break; }
      }
      if (!gr) { chunks.push(k); continue; }
      if (k.col) { k.y = y - k.s * 0.3; k.rest = 3; chunks.push(k); continue; }
      if (k.split > 0 && k.s > 2.5) {
        for (let i = 0; i < 3; i++) addChunk(k.x + (Math.random() - 0.5) * k.s, y - k.s * 0.5, k.s * 0.56, k.vx * 0.5 + (Math.random() - 0.5) * 170, -Math.min(230, k.vy * 0.22) * (0.4 + Math.random() * 0.8), k.split - 1);
      } else pile(gr, k.x, k.leaf ? k.s * 0.8 : k.s);
    }
  }

  /* ---------- weather ---------- */
  const NEW = {
    winter: () => ({ s: 0.6 + Math.random() * 1.2, v: 26 + Math.random() * 32, sway: 9 }),
    autumn: () => ({ s: 6 + Math.random() * 5, v: 38 + Math.random() * 34, sway: 42 }),
    spring: () => ({ s: 3.5 + Math.random() * 3, v: 24 + Math.random() * 22, sway: 34 }),
  };
  const PER = { winter: 11000, autumn: 24000, spring: 17000 }; // page area per falling thing

  function weather(dt) {
    clock += dt;
    // Wind: slow changes of direction with gusts on top.
    const blow = cfg.wind ? Math.tanh(3 * Math.sin(clock * 0.13)) * (0.35 + 0.65 * Math.max(0, 0.6 * Math.sin(clock * 0.8) + 0.4 * Math.sin(clock * 2.1 + 1))) * 330 : 0;
    wind += (blow - wind) * Math.min(1, dt * 1.6);
    if (!cfg.wind && Math.abs(wind) < 1) wind = 0;
    const wrap = (p) => { const w = W - floor.L; if (p.x < floor.L - 12) p.x += w + 20; else if (p.x > W + 12) p.x -= w + 20; };

    // Whatever the season drops.
    const make = NEW[season], target = make ? Math.round(((W * H) / PER[season]) * cfg.snowfall) : 0;
    while (flakes.length < target) flakes.push({ x: floor.L + Math.random() * (W - floor.L), y: Math.random() * H, p: Math.random() * 6.28, i: Math.floor(Math.random() * 99), ...make() });
    flakes.length = Math.min(flakes.length, target);
    for (const f of flakes) {
      const y0 = f.y;
      f.p += dt * (season === 'winter' ? 1 : 1.7);
      f.y += f.v * (season === 'winter' ? 1 : 1 + 0.45 * Math.cos(f.p * 2)) * dt;
      f.x += (Math.sin(f.p) * f.sway + wind * (season === 'winter' ? 0.8 : 1)) * dt;
      wrap(f);
      const hit = boxTop.ok && f.x > boxTop.L && f.x < boxTop.R && y0 <= boxTop.top && f.y > boxTop.top - 4;
      if (hit || f.y > H - 4) {
        if (season !== 'winter') pile(hit ? boxTop : floor, f.x, 3);
        f.y = -12; f.x = floor.L + Math.random() * (W - floor.L);
      }
    }

    // Piles grow back (or, in summer, melt away).
    const k = 1 - Math.exp(-dt * (season === 'summer' ? 1.6 : 0.35 * cfg.snowfall));
    for (const gr of grounds) {
      const h = gr.h;
      for (let i = 0; i < h.length; i++) h[i] += (want(gr, i) - h[i]) * k * (0.6 + Math.random() * 0.8);
      for (let i = 1; i < h.length - 1; i++) h[i] += (h[i - 1] + h[i + 1] - 2 * h[i]) * 0.04;
      // Gusts lift bits off the top.
      const gust = Math.abs(wind) - 110;
      if (gr.ok && gust > 0 && chunks.length < 500 && Math.random() < dt * gust * 0.09 * (h.length / 200)) {
        const i = Math.floor(Math.random() * h.length);
        if (h[i] > 4) { h[i] -= 2; addChunk(gr.L + i * CELL, gr.top - h[i] - 8, skin === 'winter' ? 1 + Math.random() : 5 + Math.random() * 4, wind * 0.9, -130 - Math.random() * 190, 0); }
      }
    }

    // Rain, with a splash wherever it lands.
    const wet = cfg.rain ? Math.round((W * H) / 8500) : 0;
    while (drops.length < wet) drops.push({ x: floor.L + Math.random() * (W - floor.L), y: -Math.random() * H, v: 780 + Math.random() * 380 });
    if (drops.length > wet) drops.length = wet;
    for (const p of drops) {
      const y0 = p.y;
      p.y += p.v * dt; p.x += wind * 1.3 * dt; wrap(p);
      if (p.y < 0) continue;
      let y = 0;
      if (boxTop.ok && p.x > boxTop.L && p.x < boxTop.R && y0 <= boxTop.top && p.y >= boxTop.top - 6) y = boxTop.top - boxTop.h[clamp(Math.floor((p.x - boxTop.L) / CELL), 0, boxTop.h.length - 1)];
      else if (p.y > H - 6) y = H - floor.h[clamp(Math.floor((p.x - floor.L) / CELL), 0, floor.h.length - 1)];
      else for (const b of balls) if (Math.abs(p.x - b.x) < b.r && y0 <= b.y && Math.hypot(p.x - b.x, p.y - b.y) < b.r) { y = b.y - Math.sqrt(b.r * b.r - (p.x - b.x) ** 2); break; }
      if (y) { if (splashes.length < 160) splashes.push({ x: p.x, y, t: 0 }); p.y = -Math.random() * 160; p.x = floor.L + Math.random() * (W - floor.L); }
    }
    for (const q of splashes) q.t += dt * 4.5;
    splashes = splashes.filter((q) => q.t < 1);

    // Lightning: one soft flash per strike, strikes at least five seconds apart.
    flash = Math.max(0, flash - dt * 2.4);
    if (bolt && (bolt.t += dt) > 0.45) bolt = null;
    if (!cfg.thunder) { bolt = null; nextBolt = 0; } else if (!nextBolt) nextBolt = clock + 2; else if (clock > nextBolt) { strike(); nextBolt = clock + 5 + Math.random() * 9; }

    // Fireflies wander, and are curious about the mouse.
    const glow = season === 'summer' ? Math.round(((W * H) / 26000) * cfg.snowfall) : 0;
    while (flies.length < glow) flies.push({ x: floor.L + Math.random() * (W - floor.L), y: Math.random() * H, a: Math.random() * 6.28, p: Math.random() * 6.28, r: 0.7 + Math.random() * 0.7 });
    if (flies.length > glow) flies.length = glow;
    for (const f of flies) {
      f.a += (Math.random() - 0.5) * dt * 9; f.p += dt * (0.9 + f.r);
      const dx = mouse.x - f.x, dy = mouse.y - f.y, m = Math.hypot(dx, dy), pull = m < 190 && m > 34 ? 34 / m : 0;
      f.x += (Math.cos(f.a) * 24 + dx * pull + wind * 0.45) * dt; f.y += (Math.sin(f.a) * 20 + dy * pull) * dt;
      wrap(f);
      if (f.y < 10) f.a = 1.57; else if (f.y > H - 10) f.a = -1.57;
    }
  }

  function strike() {
    const x = floor.L + (0.08 + Math.random() * 0.84) * (W - floor.L), line = (x0, y0, x1, y1, n, j) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + (i && i < n ? (Math.random() - 0.5) * j : 0), y0 + ((y1 - y0) * i) / n]);
    const onBox = boxTop.ok && x > boxTop.L && x < boxTop.R, y = onBox ? boxTop.top : H;
    const main = line(x + (Math.random() - 0.5) * 200, -10, x, y, Math.max(6, Math.round(y / 34)), 46), forks = [];
    for (let i = 0; i < 3; i++) { const p = main[1 + Math.floor(Math.random() * (main.length - 3))], s = Math.random() < 0.5 ? -1 : 1; forks.push(line(p[0], p[1], p[0] + s * (50 + Math.random() * 90), p[1] + 50 + Math.random() * 90, 4, 22)); }
    bolt = { main, forks, t: 0 };
    if (!calm.matches) flash = 1;
  }

  /* ---------- holidays ---------- */
  const base = (x) => { const gr = boxTop.ok && x > boxTop.L && x < boxTop.R ? boxTop : floor; return gr.top - gr.h[clamp(Math.floor((x - gr.L) / CELL), 0, gr.h.length - 1)] * 0.6; };
  function festivities(dt) {
    if (clock >= festAt) {
      festAt = clock + 5;
      const on = FourSeasons.active(cfg), key = on.map((h) => h.id).join();
      if (key !== festKey) {
        festKey = key; fest = on; bits = []; mem = {};
        const gone = balls.filter((b) => b.prop && !on.some((h) => h.props && h.props.includes(b.prop)));
        for (const b of gone) { if (b === held) release(); for (const c of childrenOf(b)) c.parent = null; }
        balls = balls.filter((b) => !gone.includes(b));
      }
    }
    for (const h of fest) {
      const m = (mem[h.id] ??= { next: clock + 0.4 }), much = ((W * H) / 34000) * (h.many || 1) * cfg.snowfall;
      for (const [arts, up, target] of [[h.fall, 1, much], [h.rise, -1, much / 5]]) {
        if (!arts) continue;
        let n = 0;
        for (const b of bits) if (b.h === h && b.up === up) n++;
        for (; n < Math.round(target); n++) bits.push({ h, up, art: arts[n % arts.length], v: Math.floor(Math.random() * 60), x: floor.L + Math.random() * (W - floor.L), y: Math.random() * H, s: (up < 0 ? 17 : h.size) * (0.8 + Math.random() * 0.45), vy: (34 + Math.random() * 34) * up, p: Math.random() * 6.28, rest: 0 });
      }
      if (h.props && clock > m.next && balls.filter((b) => b.prop && h.props.includes(b.prop)).length < 5) {
        const p = h.props[Math.floor(Math.random() * h.props.length)], b = newBall(floor.L + 40 + Math.random() * (W - floor.L - 80), -40);
        b.prop = p; b.v = Math.floor(Math.random() * 60); b.r = p.r * (0.88 + Math.random() * 0.28); b.vx = (Math.random() - 0.5) * 130; b.a = (Math.random() - 0.5) * 0.5;
        balls.push(b); m.next = clock + 1.6 + Math.random() * 3;
      }
    }
    for (const b of bits) {
      if (b.rest > 0) { b.rest -= dt; if (b.rest <= 0) { b.y = -20; b.x = floor.L + Math.random() * (W - floor.L); } continue; }
      b.p += dt * 1.6; const y0 = b.y;
      b.y += b.vy * dt; b.x += (Math.sin(b.p) * 26 + wind * 0.9) * dt;
      const w = W - floor.L; if (b.x < floor.L - 20) b.x += w + 30; else if (b.x > W + 20) b.x -= w + 30;
      if (b.up < 0) { if (b.y < -50) { b.y = H + 40; b.x = floor.L + Math.random() * w; } continue; }
      const y = base(b.x);
      if (b.y >= y - 2 && (y0 <= y || y > H - 60)) { b.y = y - 2; b.rest = 4 + Math.random() * 5; }
    }
    for (const q of puffs) { q.t += dt * 0.55; q.vx *= 1 - dt * 2.2; q.vy = q.vy * (1 - dt * 2.2) + 26 * dt; q.x += (q.vx + wind * 0.5) * dt; q.y += q.vy * dt; }
    puffs = puffs.filter((q) => q.t < 1);
  }
  function drawFest(dt) {
    if (!fest.length) return;
    FourSeasons.scenes({ g, W, H, L: floor.L, box: boxTop, base, t: clock, dt, dark, wind, date: new Date(), calm: calm.matches, mem }, fest);
    for (const b of bits) { g.globalAlpha = b.rest > 0 ? Math.min(1, b.rest) : 1; FourSeasons.art(g, b.art, b.v, b.x, b.y, b.s, b.up < 0 ? Math.sin(b.p) * 0.1 : Math.sin(b.p * 0.7) * 1.1 + (b.v - 30) * 0.03, b.art === 'letter' || b.up < 0 ? 1 : 0.65 + 0.35 * Math.abs(Math.cos(b.p)), dark); }
    g.globalAlpha = 1;
  }

  /* ---------- drawing ---------- */
  const gustX = [];
  // A pile of leaves: layers of stamped leaves, the top one growing in as the pile deepens.
  function drawLitter(gr) {
    const h = gr.h, n = h.length, lay = skin === 'autumn' ? 6.5 : 4, size = skin === 'autumn' ? 9 : 5.5, gap = skin === 'autumn' ? 2 : 1;
    g.beginPath(); g.moveTo(gr.L, gr.top + 1);
    for (let i = 0; i < n; i++) g.lineTo(gr.L + (i + 0.5) * CELL, gr.top - Math.max(0, h[i] - 4));
    g.lineTo(gr.R, gr.top + 1); g.fillStyle = UNDER[skin]; g.fill();
    for (let i = 0; i < n; i += gap) for (let l = 0; l * lay < h[i]; l++) {
      const q = i * 7.3 + l * 91.7 + gr.seed, grow = Math.min(1, (h[i] - l * lay) / lay);
      if (grow > 0.15) stamp(skin, Math.floor(rnd(q) * 99), gr.L + (i + rnd(q + 1) * gap) * CELL, gr.top - Math.min(h[i], (l + 0.4) * lay), rnd(q + 2) * 6.28, size * (0.75 + rnd(q + 3) * 0.5) * grow, 0.75);
    }
    unstamp();
  }
  function drawLeafBall(b) {
    const n = Math.round(clamp(b.r * 2.2, 12, 420)), size = clamp(b.r * 0.17, 5, 24) * (skin === 'spring' ? 0.8 : 1);
    g.fillStyle = UNDER[skin]; g.beginPath(); g.arc(b.x, b.y, b.r * 0.94, 0, 6.29); g.fill();
    for (let i = 0; i < n; i++) {
      const q = b.seed + i, a = i * 2.39996 + b.a, r = Math.sqrt((n - i - 0.5) / n) * b.r * 0.95;
      stamp(skin, Math.floor(rnd(q) * 99), b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, rnd(q + 0.5) * 6.28 + b.a, size * (0.8 + rnd(q + 0.7) * 0.4), 0.85);
    }
    unstamp();
    g.save(); g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.29); g.clip();
    g.beginPath(); g.rect(b.x - b.r * 2, b.y - b.r * 2, b.r * 4, b.r * 4); g.moveTo(b.x + b.r * 0.84, b.y - b.r * 0.24); g.arc(b.x - b.r * 0.2, b.y - b.r * 0.24, b.r * 1.04, 0, Math.PI * 2, true);
    g.fillStyle = skin === 'autumn' ? 'rgba(55,18,0,.34)' : 'rgba(150,50,85,.24)'; g.fill('evenodd'); g.restore();
  }

  function draw(dt) {
    const snow = dark ? '#efede6' : '#ffffff', line = dark ? 'rgba(0,0,0,.16)' : 'rgba(84,104,132,.5)', shade = dark ? 'rgba(96,104,122,.26)' : 'rgba(110,135,170,.24)';
    g.clearRect(0, 0, W, H);
    if (cfg.thunder) { g.fillStyle = dark ? 'rgba(0,0,8,.2)' : 'rgba(40,50,85,.13)'; g.fillRect(floor.L, 0, W, H); }
    if (flash > 0) { g.fillStyle = `rgba(${dark ? '205,215,255' : '255,255,255'},${(flash * flash * (dark ? 0.13 : 0.3)).toFixed(3)})`; g.fillRect(floor.L, 0, W, H); }
    if (bolt) {
      const path = (pts, w) => { g.lineWidth = w; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); };
      g.save(); g.globalAlpha = 1 - bolt.t / 0.45; g.lineJoin = 'round';
      g.strokeStyle = dark ? 'rgba(150,170,255,.22)' : 'rgba(90,90,220,.2)'; path(bolt.main, 11);
      g.strokeStyle = dark ? '#f4f3ff' : '#6d66d8'; path(bolt.main, 2.6); for (const f of bolt.forks) path(f, 1.3);
      g.restore();
    }
    if (Math.abs(wind) > 60) {
      g.strokeStyle = dark ? 'rgba(225,230,240,.16)' : 'rgba(80,95,125,.2)'; g.lineWidth = 1.5; g.lineCap = 'round';
      g.save(); g.beginPath(); g.rect(floor.L, 0, W, H); g.clip();
      const w = W - floor.L + 500, len = Math.abs(wind) * 0.55;
      for (let i = 0; i < 7; i++) {
        gustX[i] = (((gustX[i] ?? rnd(i) * w) + wind * (2 + rnd(i + 9)) / 60) % w + w) % w;
        const x = floor.L - 250 + gustX[i], y = H * (0.08 + 0.8 * rnd(i + 3)) + Math.sin(clock + i) * 14;
        g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.35, y - 9, x + len * 0.65, y + 9, x + len, y); g.stroke();
      }
      g.restore();
    }
    for (const f of flies) {
      const on = Math.max(0, Math.sin(f.p)) ** 1.5;
      g.fillStyle = dark ? '#ffe98a' : '#d99a10';
      for (const [r, a] of [[15, 0.09], [8, 0.2], [2.4, 1]]) { g.globalAlpha = a * (0.12 + 0.88 * on); g.beginPath(); g.arc(f.x, f.y, r * f.r, 0, 6.29); g.fill(); }
    }
    g.globalAlpha = 1;
    g.fillStyle = dark ? 'rgba(239,237,230,.75)' : 'rgba(120,140,170,.7)';
    if (season !== 'winter') { for (const f of flakes) stamp(season, f.i, f.x, f.y, f.p * 1.3 + f.i, f.s, 0.45 + 0.55 * Math.abs(Math.cos(f.p * 1.9))); unstamp(); }
    else for (const f of flakes) { g.beginPath(); g.ellipse(f.x, f.y, f.s * 1.25, f.s * 0.85, f.p * 0.6, 0, 6.29); g.fill(); }
    for (const gr of grounds) {
      if (!gr.ok) continue;
      const h = gr.h, n = h.length;
      if (season === 'summer' && !h.some((v) => v > 0.8)) continue;
      if (skin !== 'winter') { drawLitter(gr); continue; }
      g.beginPath(); g.moveTo(gr.L, gr.top + 1);
      for (let i = 0; i < n; i++) g.lineTo(gr.L + (i + 0.5) * CELL, gr.top - h[i]);
      g.lineTo(gr.R, gr.top + 1);
      g.fillStyle = snow; g.fill();
      if (!dark) { g.strokeStyle = line; g.lineWidth = 1; g.stroke(); }
    }
    drawFest(dt);
    g.fillStyle = snow; g.strokeStyle = line; g.lineWidth = 1;
    for (const k of chunks) {
      if (k.leaf) { stamp(k.leaf, k.i, k.x, k.y, k.a, k.s, 0.4 + 0.6 * Math.abs(Math.cos(k.a * 1.4))); unstamp(); continue; }
      g.beginPath();
      k.p.forEach((p, i) => { const a = k.a + (i / k.p.length) * 6.28319; g.lineTo(k.x + Math.cos(a) * k.s * p, k.y + Math.sin(a) * k.s * p); });
      g.closePath(); g.fillStyle = k.col || snow; g.globalAlpha = k.rest === undefined ? 1 : Math.min(1, k.rest); g.fill(); if (k.s > 3) g.stroke(); g.globalAlpha = 1;
    }
    for (const b of balls) {
      if (b.prop) { FourSeasons.art(g, b.prop.art, b.v, b.x, b.y, b.r, b.a, 1, dark); continue; }
      if (skin !== 'winter') { drawLeafBall(b); continue; }
      const n = b.bumps.length, amp = Math.min(3.5, b.r * 0.05), pts = [];
      for (let i = 0; i < n; i++) { const a = b.a + (i / n) * 6.28319, r = b.r + b.bumps[i] * amp; pts.push([b.x + Math.cos(a) * r, b.y + Math.sin(a) * r]); }
      g.save();
      g.beginPath();
      for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i) g.quadraticCurveTo(p[0], p[1], mx, my); else g.moveTo((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2), g.quadraticCurveTo(p[0], p[1], mx, my); }
      g.closePath();
      g.fillStyle = snow; g.fill();
      g.strokeStyle = line; g.lineWidth = 1.2; g.stroke();
      g.clip();
      // Shadow on the lower right stays put while the ball turns.
      g.beginPath(); g.rect(b.x - b.r * 2, b.y - b.r * 2, b.r * 4, b.r * 4); g.moveTo(b.x + b.r * 0.84, b.y - b.r * 0.24); g.arc(b.x - b.r * 0.2, b.y - b.r * 0.24, b.r * 1.04, 0, Math.PI * 2, true);
      g.fillStyle = shade; g.fill('evenodd');
      if (b.r > 9) {
        g.strokeStyle = shade; g.lineCap = 'round'; g.lineWidth = Math.max(1, Math.min(4, b.r * 0.03));
        g.beginPath();
        for (const m of b.marks) { const a = m.a + b.a, x = b.x + Math.cos(a) * m.d * b.r, y = b.y + Math.sin(a) * m.d * b.r, t = m.t + b.a, l = m.l * b.r; g.moveTo(x - Math.cos(t) * l, y - Math.sin(t) * l); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); }
        g.stroke();
      }
      g.restore();
    }
    for (const q of puffs) { g.globalAlpha = 0.34 * (1 - q.t); g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s * (1 + q.t * 3.4), 0, 6.29); g.fill(); }
    g.globalAlpha = 1;
    if (drops.length) {
      g.strokeStyle = dark ? 'rgba(165,195,230,.6)' : 'rgba(60,95,150,.55)'; g.lineWidth = 1.2; g.lineCap = 'round';
      g.beginPath(); for (const p of drops) { g.moveTo(p.x, p.y); g.lineTo(p.x - wind * 0.022, p.y - p.v * 0.017); } g.stroke();
      g.lineWidth = 1; g.beginPath();
      for (const q of splashes) { const r = 2 + q.t * 5, y = q.y - Math.sin(q.t * 3.14) * 5; g.moveTo(q.x - r, y); g.lineTo(q.x - r - 1.5, y - 1.5); g.moveTo(q.x + r, y); g.lineTo(q.x + r + 1.5, y - 1.5); }
      g.stroke();
    }
  }

  /* ---------- mouse and touch ---------- */
  const CONTROLS = 'button,a,input,textarea,select,[contenteditable="true"],[role="button"],[role="menuitem"],[role="option"],[role="dialog"],[role="menu"]';
  function hit(e) {
    if (!running) return null;
    const t = e.target;
    if (t instanceof Element && t.closest(CONTROLS)) return null;
    for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; if (Math.hypot(e.clientX - b.x, e.clientY - b.y) <= Math.max(b.r, 12)) return { ball: b }; }
    for (const gr of grounds) {
      if (!gr.ok || e.clientX < gr.L || e.clientX > gr.R) continue;
      const i = clamp(Math.floor((e.clientX - gr.L) / CELL), 0, gr.h.length - 1);
      if (gr.h[i] > 1.5 && e.clientY > gr.top - gr.h[i] - 6 && e.clientY < gr.top + 3) return { gr };
    }
    return null;
  }
  const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  function track(e) {
    const now = performance.now(), dt = Math.max(4, now - ptr.t) / 1000;
    ptr.vx = ptr.vx * 0.6 + ((e.clientX - ptr.x) / dt) * 0.4; ptr.vy = ptr.vy * 0.6 + ((e.clientY - ptr.y) / dt) * 0.4;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = now;
  }

  addEventListener('pointerdown', (e) => {
    swallow = false;
    if (e.button !== 0 || !e.isPrimary) return;
    const h = hit(e);
    if (!h) return;
    let b = h.ball;
    const now = performance.now();
    if (b && b === press.ball && now - press.t < 400 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 14) {
      press.ball = null; swallow = true; eatDouble = now + 600;
      crumble(b); eat(e);
      return;
    }
    if (!b) {
      if (balls.length >= MAX_BALLS) return;
      b = newBall(e.clientX, h.gr.top - 6);
      balls.push(b);
    }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.vx = ptr.vy = 0; ptr.t = performance.now();
    b.parent = null; b.ox = h.ball ? b.x - e.clientX : 0; b.oy = h.ball ? b.y - e.clientY : 0;
    press = { ball: b, t: now, x: e.clientX, y: e.clientY };
    held = b; swallow = true;
    root.classList.add('bs-hold');
    eat(e);
  }, true);
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (held) { track(e); eat(e); return; }
    root.classList.toggle('bs-grab', !!hit(e));
  }, true);
  function release(e) {
    if (!held) return;
    const idle = performance.now() - ptr.t > 90; // held still: drop it, don't throw it
    if (e && e.type === 'pointerup') eat(e);
    held.vx = idle ? 0 : clamp(ptr.vx, -2600, 2600); held.vy = idle ? 0 : clamp(ptr.vy, -2600, 2600);
    held = null;
    root.classList.remove('bs-hold');
  }
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', release, true);
  addEventListener('blur', () => release());
  for (const t of ['mousedown', 'mouseup', 'click']) addEventListener(t, (e) => { if (swallow) { eat(e); if (t === 'click') swallow = false; } }, true);
  addEventListener('dblclick', (e) => { if (performance.now() < eatDouble) eat(e); }, true);
  addEventListener('touchmove', (e) => { if (held) e.preventDefault(); }, { capture: true, passive: false });
  addEventListener('resize', () => { if (running) resize(); });

  /* ---------- running ---------- */
  const wanted = () => {
    const p = location.pathname;
    return cfg.on && !document.hidden && (site.fresh.test(p) || (cfg.chats && site.chat.test(p)));
  };
  function frame(now) {
    if (!running) return;
    if (!wanted()) return stop();
    if (now > scanAt || (box && !box.isConnected)) { scan(); scanAt = now + 500; }
    const r = box && box.getBoundingClientRect();
    if (r && r.width) setGround(boxTop, r.left + inset, r.right - inset, r.top + 1); else boxTop.ok = false;
    setGround(floor, floor.nextL || 0, W, H);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    pickSeason(); crumbs(dt); weather(dt); festivities(dt); draw(dt);
    requestAnimationFrame(frame);
  }
  function start() { running = true; (document.body || root).appendChild(canvas); resize(); last = performance.now(); acc = 0; requestAnimationFrame(frame); }
  function stop() { release(); running = false; swallow = false; root.classList.remove('bs-grab', 'bs-hold'); canvas.remove(); }
  setInterval(() => { if (!running && wanted()) start(); else if (running && !wanted()) stop(); else if (running && !canvas.isConnected) document.body.appendChild(canvas); }, 300);

  chrome.storage.local.get(DEFAULTS, (v) => { cfg = { ...DEFAULTS, ...v }; });
  chrome.storage.onChanged.addListener((ch) => {
    for (const k in ch) if (k in cfg) cfg[k] = ch[k].newValue ?? DEFAULTS[k];
    if (ch.holiday || ch.celebrate) festAt = 0;
    if (ch.clearedAt) crumbleAll();
  });
})();
