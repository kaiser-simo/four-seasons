(() => {
  'use strict';
  const DEFAULTS = { on: true, maxR: 220, growth: 4, snowfall: 1, solid: false, chats: true, clearedAt: 0 };
  const CELL = 4, GRAV = 1900, STEP = 1 / 120, MAX_BALLS = 40;
  let cfg = { ...DEFAULTS };

  const canvas = document.createElement('canvas');
  canvas.id = 'big-snowballs';
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d');
  const root = document.documentElement;

  let W = 0, H = 0, dark = true, running = false, last = 0, acc = 0, scanAt = 0, box = null;
  let flakes = [], balls = [], held = null, swallow = false;
  const ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };

  // Two places snow settles: the message box and the bottom of the page.
  const makeGround = (cap) => ({ L: 0, R: 0, top: 0, cap, h: new Float32Array(0), seed: Math.random() * 99, ok: false });
  const boxTop = makeGround(9), floor = makeGround(15);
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

  // How deep the snow wants to be at x: tapers off at the ends, gently uneven.
  function want(gr, i) {
    const x = i * CELL, w = gr.h.length * CELL, e = Math.min(x, w - x);
    const edge = gr === floor ? 1 : Math.sqrt(clamp(e / 16, 0, 1));
    return gr.cap * edge * (0.85 + 0.15 * Math.sin(x * 0.021 + gr.seed) * Math.sin(x * 0.0073 + gr.seed * 2));
  }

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
    else dark = matchMedia('(prefers-color-scheme: dark)').matches;
    const side = document.querySelector('[aria-label="Resize sidebar"]');
    const s = side ? side.getBoundingClientRect() : null;
    floor.nextL = s && s.height > 0 && s.right < W * 0.6 ? Math.max(0, s.right) : 0;
  }

  function resize() {
    W = innerWidth; H = innerHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * d; canvas.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    scanAt = 0;
  }

  /* ---------- snowballs ---------- */
  function newBall(x, y) {
    const bumps = Array.from({ length: 36 }, () => Math.random() - 0.5);
    const marks = Array.from({ length: 16 }, () => ({ a: Math.random() * 6.28, d: Math.sqrt(Math.random()) * 0.82, l: 0.05 + Math.random() * 0.1, t: Math.random() * 3.14 }));
    return { x, y, vx: 0, vy: 0, r: 5, a: 0, on: null, bumps, marks, parent: null, nx: 0, ny: -1 };
  }
  const childrenOf = (b) => balls.filter((c) => c.parent === b);
  const related = (a, b) => { for (let p = a; p; p = p.parent) if (p === b) return true; for (let p = b; p; p = p.parent) if (p === a) return true; return false; };

  function gather(b, gr, dx, chord) {
    if (Math.abs(dx) < 0.02 || b.r >= cfg.maxR) return;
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

  /* ---------- falling snow ---------- */
  function weather(dt) {
    const target = Math.round(((W * H) / 11000) * cfg.snowfall);
    while (flakes.length < target) flakes.push({ x: Math.random() * W, y: Math.random() * H, s: 0.6 + Math.random() * 1.2, p: Math.random() * 6.28 });
    flakes.length = Math.min(flakes.length, target);
    for (const f of flakes) {
      const y0 = f.y;
      f.p += dt; f.y += (26 + f.s * 26) * dt; f.x += Math.sin(f.p) * 9 * dt;
      const hit = boxTop.ok && f.x > boxTop.L && f.x < boxTop.R && y0 <= boxTop.top && f.y > boxTop.top - 4;
      if (hit || f.y > H) { f.y = -4; f.x = floor.L + Math.random() * (W - floor.L); }
      if (f.x < floor.L) f.x = W;
    }
    const k = 1 - Math.exp(-dt * 0.35 * cfg.snowfall);
    for (const gr of grounds) {
      const h = gr.h;
      for (let i = 0; i < h.length; i++) h[i] += (want(gr, i) - h[i]) * k * (0.6 + Math.random() * 0.8);
      for (let i = 1; i < h.length - 1; i++) h[i] += (h[i - 1] + h[i + 1] - 2 * h[i]) * 0.04;
    }
  }

  /* ---------- drawing ---------- */
  function draw() {
    const snow = dark ? '#efede6' : '#ffffff', line = dark ? 'rgba(0,0,0,.16)' : 'rgba(84,104,132,.5)', shade = dark ? 'rgba(96,104,122,.26)' : 'rgba(110,135,170,.24)';
    g.clearRect(0, 0, W, H);
    g.fillStyle = dark ? 'rgba(239,237,230,.75)' : 'rgba(120,140,170,.7)';
    for (const f of flakes) { g.beginPath(); g.ellipse(f.x, f.y, f.s * 1.25, f.s * 0.85, f.p * 0.6, 0, 6.29); g.fill(); }
    for (const gr of grounds) {
      if (!gr.ok) continue;
      const h = gr.h, n = h.length;
      g.beginPath(); g.moveTo(gr.L, gr.top + 1);
      for (let i = 0; i < n; i++) g.lineTo(gr.L + (i + 0.5) * CELL, gr.top - h[i]);
      g.lineTo(gr.R, gr.top + 1);
      g.fillStyle = snow; g.fill();
      if (!dark) { g.strokeStyle = line; g.lineWidth = 1; g.stroke(); }
    }
    for (const b of balls) {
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
    if (!b) {
      if (balls.length >= MAX_BALLS) return;
      b = newBall(e.clientX, h.gr.top - 6);
      balls.push(b);
    }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.vx = ptr.vy = 0; ptr.t = performance.now();
    b.parent = null; b.ox = h.ball ? b.x - e.clientX : 0; b.oy = h.ball ? b.y - e.clientY : 0;
    held = b; swallow = true;
    root.classList.add('bs-hold');
    eat(e);
  }, true);
  addEventListener('pointermove', (e) => {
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
  addEventListener('touchmove', (e) => { if (held) e.preventDefault(); }, { capture: true, passive: false });
  addEventListener('resize', () => { if (running) resize(); });

  /* ---------- running ---------- */
  const wanted = () => {
    const p = location.pathname;
    return cfg.on && !document.hidden && (/^\/(new\/?)?$/.test(p) || (cfg.chats && /^\/chat\/[^/]+/.test(p)));
  };
  function frame(now) {
    if (!running) return;
    if (!wanted()) return stop();
    if (now > scanAt || (box && !box.isConnected)) { scan(); scanAt = now + 500; }
    const r = box && box.getBoundingClientRect();
    if (r && r.width) setGround(boxTop, r.left + 1, r.right - 1, r.top + 1); else boxTop.ok = false;
    setGround(floor, floor.nextL || 0, W, H);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    weather(dt); draw();
    requestAnimationFrame(frame);
  }
  function start() { running = true; (document.body || root).appendChild(canvas); resize(); last = performance.now(); acc = 0; requestAnimationFrame(frame); }
  function stop() { release(); running = false; swallow = false; root.classList.remove('bs-grab', 'bs-hold'); canvas.remove(); }
  setInterval(() => { if (!running && wanted()) start(); else if (running && !wanted()) stop(); else if (running && !canvas.isConnected) document.body.appendChild(canvas); }, 300);

  chrome.storage.local.get(DEFAULTS, (v) => { cfg = { ...DEFAULTS, ...v }; });
  chrome.storage.onChanged.addListener((ch) => {
    for (const k in ch) if (k in cfg) cfg[k] = ch[k].newValue ?? DEFAULTS[k];
    if (ch.clearedAt) { release(); balls = []; }
  });
})();
