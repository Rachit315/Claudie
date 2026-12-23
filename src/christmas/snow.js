/*
 * Snowfall, simulated rather than animated.
 *
 *  FLIGHT   Each flake has a terminal speed of 0.5-1.5 m/s (what field studies
 *           measure for real snow, nearly independent of size) and feels gravity
 *           plus quadratic drag against the *moving air*, so it follows gusts
 *           instead of sliding along a sine wave:
 *               a = g - g |u| u / vt²      u = velocity relative to the wind
 *           The drag term is integrated implicitly: stable at any frame rate.
 *           Flakes also flutter, a sideways lift that swings as they tumble.
 *  WIND     Slow random gusts (Ornstein-Uhlenbeck) + divergence-free turbulence
 *           from a stream function, so the air swirls without bunching flakes up.
 *           Moving the cursor stirs it.
 *  GROUND   Near flakes that touch a ledge add their area to that ledge's height
 *           field. Snow steeper than its angle of repose slumps, and footsteps
 *           compress it. Pressing a button shakes its snow loose.
 *
 * Two canvases: `air` is fixed over the page; `ground` lives inside the hero, so
 * settled snow scrolls with the page and never lags behind what it rests on.
 */

const PX_PER_M = 105; // near-plane scale
const G = 9.81;
const COL = 3; // px per height-field column
const REPOSE = 0.75; // max rise per column, in px per px
const MAX_DPR = 1.5;

const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// stream-function octaves: [amplitude, kx, ky, angular speed, phase] in metres / seconds
const EDDIES = [
  [0.16, 1.1, 0.7, 0.35, 0],
  [0.07, -2.0, 1.9, 0.6, 1.7],
  [0.025, 4.3, -3.6, 1.1, 4.1],
];

/** A ledge that snow can settle on: its line, and how deep each column may get. */
export function createLedge(x, y, width, { max, round = 0, seed = 0 }) {
  const n = Math.max(2, Math.ceil(width / COL));
  const h = new Float32Array(n);
  const cap = new Float32Array(n);
  const base = new Float32Array(n); // how far the surface curves away below y (pill ends)
  for (let i = 0; i < n; i++) {
    const d = Math.min((i + 0.5) * COL, width - (i + 0.5) * COL);
    if (round && d < round) {
      base[i] = round - Math.sqrt(Math.max(0, round * round - (round - d) ** 2));
      cap[i] = max * clamp((d / round - 0.3) / 0.7, 0, 1); // too steep to hold snow at the very ends
    } else cap[i] = max;
    h[i] = cap[i] * seed * (0.8 + 0.2 * Math.sin(i * 0.11) + 0.12 * Math.sin(i * 0.37 + 2));
  }
  const at = (px) => clamp(Math.floor((px - x) / COL), 0, n - 1);
  return {
    x, y, width, h, cap, base, n, at,
    top: (px) => { const i = at(px); return y + base[i] - h[i]; },
    deposit(px, area) {
      // spread over 3 columns; a nearly full ledge packs down instead of growing
      const c = at(px);
      for (let k = -1; k <= 1; k++) {
        const i = c + k;
        if (i >= 0 && i < n && cap[i] > 0) h[i] += (area / COL) * (k ? 0.25 : 0.5) * Math.max(0, 1 - h[i] / cap[i]);
      }
    },
    /** A footstep: snow is pressed down, and part of it squeezes out to the sides. */
    press(px, half = 5) {
      const a = at(px - half);
      const b = at(px + half);
      let moved = 0;
      for (let i = a; i <= b; i++) { const d = h[i] * 0.4; h[i] -= d; moved += d; }
      const each = (moved * 0.45) / 4;
      for (const i of [a - 1, a - 2, b + 1, b + 2]) if (i >= 0 && i < n) h[i] = Math.min(cap[i] * 1.1, h[i] + each);
    },
    relax() {
      const lim = REPOSE * COL;
      for (let i = 0; i < n - 1; i++) {
        const d = h[i] - h[i + 1];
        if (Math.abs(d) > lim) { const m = (Math.abs(d) - lim) * 0.25 * Math.sign(d); h[i] -= m; h[i + 1] += m; }
      }
    },
  };
}

/**
 * @param {{ hero: HTMLElement, air: HTMLCanvasElement, ground: HTMLCanvasElement,
 *           ledges: () => HTMLElement[], onStep?: (dt:number, floor:object, burst:Function)=>void,
 *           onLayout?: (floor:object)=>void, onDraw?: (ctx:object, dpr:number)=>void, still?: boolean }} o
 */
export function createSnow({ hero, air, ground, ledges, onStep, onLayout, onDraw, still = false }) {
  const actx = air.getContext('2d');
  const gctx = ground.getContext('2d');
  let W = 0, H = 0, dpr = 1, heroW = 0, heroH = 0, gdpr = 1;
  let floor = null; // the hero's bottom line
  let shelves = []; // [{ el, ledge }]
  let flakes = [];
  let clumps = []; // loose snow, knocked off a ledge or kicked up; heavier, falls fast
  let time = rand(0, 100);
  let gust = rand(-0.3, 0.3);
  let paused = false;
  let lastScroll = window.scrollY;
  const pointer = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };

  // soft round sprites, one per depth band: far flakes are small, dim and blurred
  const sprites = [0, 1, 2, 3].map((k) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    const core = 0.15 + k * 0.17;
    g.addColorStop(0, '#fff');
    g.addColorStop(core, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(226,236,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return c;
  });

  const reset = (f, anywhere) => {
    // squared: many small far flakes, few big near ones, like looking into a snowfall
    f.z = 0.3 + 0.7 * Math.random() ** 1.6;
    f.r = f.z * rand(1.8, 4.2) * (W < 641 ? 0.8 : 1); // finer on phones, where text is smaller
    f.vt = clamp(rand(0.6, 1.25) + (f.r - 2) * 0.06, 0.5, 1.5);
    f.x = rand(-0.1, 1.1) * W;
    f.y = anywhere ? rand(-0.1, 1) * H : -rand(4, 60);
    f.vx = gust;
    f.vy = f.vt;
    f.ph = rand(0, 6.28);
    f.fq = rand(1.6, 4.2); // tumble, rad/s
    f.lift = rand(0.6, 2.2);
    f.on = true;
    return f;
  };

  function wind(x, y) {
    let u = gust;
    let v = 0;
    for (const [a, kx, ky, w, p] of EDDIES) {
      const c = a * Math.cos(kx * x + ky * y + w * time + p);
      u += c * ky; // u =  dψ/dy
      v -= c * kx; // v = -dψ/dx  → no divergence
    }
    return [u, v];
  }

  const heroShare = () => clamp(1 - window.scrollY / (heroH || 1), 0, 1);

  function step(dt) {
    time += dt;
    gust += (-gust / 6) * dt + 0.2 * Math.sqrt(dt) * gauss();
    const scroll = window.scrollY;
    const dScroll = scroll - lastScroll;
    lastScroll = scroll;
    const share = heroShare();
    const want = Math.round(flakes.length * (0.35 + 0.65 * share)); // calmer over the grids
    const decay = Math.exp(-dt * 6);
    pointer.vx *= decay;
    pointer.vy *= decay;
    const stirred = Math.abs(pointer.vx) + Math.abs(pointer.vy) > 0.05;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!f.on) { if (i < want) reset(f, false); else continue; }
      const scale = PX_PER_M * f.z;
      let [u, v] = wind(f.x / scale, f.y / scale);
      if (stirred) {
        const d2 = (f.x - pointer.x) ** 2 + (f.y - pointer.y) ** 2;
        if (d2 < 32000) { const k = Math.exp(-d2 / 7000); u += pointer.vx * k; v += pointer.vy * k; }
      }
      f.ph += f.fq * dt;
      const rx = f.vx - u;
      const ry = f.vy - v;
      const drag = (G * Math.hypot(rx, ry)) / (f.vt * f.vt);
      f.vx = (f.vx + dt * (drag * u + f.lift * Math.sin(f.ph))) / (1 + dt * drag);
      f.vy = (f.vy + dt * (G + drag * v)) / (1 + dt * drag);
      f.x += f.vx * scale * dt;
      const y0 = f.y;
      f.y += f.vy * scale * dt - dScroll * f.z; // nearer flakes pass faster when you scroll

      if (f.z > 0.62 && share > 0) {
        const hy0 = y0 + scroll;
        const hy = f.y + scroll;
        for (const L of allLedges) {
          if (f.x < L.x || f.x > L.x + L.width) continue;
          const c = L.at(f.x);
          if (!L.cap[c]) continue;
          const top = L.y + L.base[c] - L.h[c];
          if (hy >= top && hy0 <= top + 8) { L.deposit(f.x, f.r * f.r * 3.14); f.on = false; break; }
        }
      }
      if (f.y > H + 12) { if (i < want) reset(f, false); else f.on = false; }
      else if (f.y < -90) f.y = H + 8; // scrolled past: come back in from the other side
      if (f.x < -0.12 * W) f.x += 1.22 * W;
      else if (f.x > 1.12 * W) f.x -= 1.22 * W;
    }

    for (const c of clumps) {
      const drag = (G * Math.hypot(c.vx, c.vy)) / 20;
      c.vx /= 1 + dt * drag;
      c.vy = (c.vy + dt * G) / (1 + dt * drag);
      c.x += c.vx * PX_PER_M * dt;
      c.y += c.vy * PX_PER_M * dt;
      if (floor && c.vy > 0 && c.y >= floor.top(c.x)) { floor.deposit(c.x, c.r * c.r * 3); c.dead = true; }
    }
    clumps = clumps.filter((c) => !c.dead && c.y < heroH);
    for (const L of allLedges) L.relax();
  }

  /** Throw loose snow from a point in hero coordinates (velocities in m/s). */
  function burst(x, y, n, { up = 1.2, spread = 0.8, r = 2 } = {}) {
    for (let i = 0; i < n && clumps.length < 260; i++) clumps.push({ x: x + rand(-4, 4), y: y - rand(0, 3), vx: rand(-spread, spread), vy: -rand(0.2, up), r: rand(0.5, 1) * r });
  }

  function shed(el) {
    const s = shelves.find((k) => k.el === el);
    if (!s) return;
    const L = s.ledge;
    for (let i = 0; i < L.n; i += 2) {
      if (L.h[i] > 0.8) burst(L.x + i * COL, L.y + L.base[i] - L.h[i] / 2, 1 + Math.round(L.h[i] / 4), { up: 1.1, spread: 0.9, r: 2.4 });
    }
    L.h.fill(0);
  }

  /* ----------------------------------------------------------- drawing */
  function drawAir() {
    actx.setTransform(dpr, 0, 0, dpr, 0, 0);
    actx.clearRect(0, 0, W, H);
    const fade = 0.55 + 0.45 * heroShare();
    for (const f of flakes) {
      if (!f.on) continue;
      const s = f.r * 2.6;
      actx.globalAlpha = (0.3 + 0.62 * f.z) * fade;
      actx.drawImage(sprites[Math.min(3, Math.floor(f.z * 4))], f.x - s / 2, f.y - s / 2, s, s);
    }
    actx.globalAlpha = 1;
  }

  function drawGround() {
    gctx.setTransform(gdpr, 0, 0, gdpr, 0, 0);
    gctx.clearRect(0, 0, heroW, heroH);
    onDraw?.(gctx, gdpr); // before the snow, so feet sink into it
    for (const L of allLedges) {
      let peak = 0;
      for (const v of L.h) peak = Math.max(peak, v);
      if (peak < 0.4) continue;
      const g = gctx.createLinearGradient(0, L.y - peak, 0, L.y + 2);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#eef4ff');
      g.addColorStop(1, '#b9cbe8');
      gctx.fillStyle = g;
      const a = L.cap.findIndex((c) => c > 0); // pill ends hold no snow
      const b = L.n - a;
      gctx.beginPath();
      gctx.moveTo(L.x + (a + 0.5) * COL, L.y + L.base[a] + 1);
      for (let i = a; i < b; i++) {
        // three-column average: slumped snow has a soft surface, not a stepped one
        const h = (L.h[Math.max(0, i - 1)] + L.h[i] * 2 + L.h[Math.min(L.n - 1, i + 1)]) / 4;
        gctx.lineTo(L.x + (i + 0.5) * COL, L.y + L.base[i] - h);
      }
      for (let i = b - 1; i >= a; i--) gctx.lineTo(L.x + (i + 0.5) * COL, L.y + L.base[i] + 1);
      gctx.closePath();
      gctx.fill();
    }
    gctx.fillStyle = '#f4f8ff';
    for (const c of clumps) { gctx.beginPath(); gctx.arc(c.x, c.y, c.r, 0, 6.283); gctx.fill(); }
  }

  /* ------------------------------------------------------------ layout */
  let allLedges = [];
  const fit = (canvas, w, h, d) => {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  };
  function layoutAir() {
    // the canvas is 100lvh tall, so a phone's address bar sliding away changes nothing here
    const w = air.clientWidth || window.innerWidth;
    const h = air.clientHeight || window.innerHeight;
    const d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    if (w === W && h === H && d === dpr) return;
    W = w;
    H = h;
    dpr = d;
    fit(air, W, H, dpr);
    const n = still ? 0 : Math.round(clamp((W * H) / 3600, 90, 380));
    while (flakes.length < n) flakes.push(reset({}, true));
    flakes.length = n;
  }
  function layoutGround() {
    const box = hero.getBoundingClientRect();
    gdpr = Math.min(window.devicePixelRatio || 1, 2);
    if (box.width !== heroW || box.height !== heroH) {
      const old = floor;
      heroW = box.width;
      heroH = box.height;
      fit(ground, heroW, heroH, gdpr);
      const inset = parseFloat(getComputedStyle(hero.querySelector('.frame-bottom')).bottom) || 24;
      const phone = heroW < 641;
      floor = createLedge(inset, heroH - inset, heroW - inset * 2, { max: phone ? 11 : 20, seed: 0.45 });
      if (old) for (let i = 0; i < floor.n; i++) floor.h[i] = old.h[Math.floor((i / floor.n) * old.n)]; // a resize keeps the snow
      onLayout?.(floor);
    }
    shelves = ledges().map((el) => {
      const r = el.getBoundingClientRect();
      const x = r.left - box.left;
      const y = r.top - box.top;
      const prev = shelves.find((s) => s.el === el);
      if (prev && Math.abs(prev.ledge.width - r.width) < 1) {
        prev.ledge.x = x;
        prev.ledge.y = y;
        return prev;
      }
      return { el, ledge: createLedge(x, y, r.width, { max: 7, round: r.height / 2, seed: 0.5 }) };
    });
    allLedges = [floor, ...shelves.map((s) => s.ledge)];
  }

  /* -------------------------------------------------------------- loop */
  let raf = 0;
  let last = 0;
  function frame(t) {
    raf = 0;
    const dt = last ? Math.min((t - last) / 1000, 1 / 20) : 1 / 60;
    last = t;
    if (!paused) step(dt);
    const heroVisible = window.scrollY < heroH;
    if (heroVisible) {
      if (!paused) onStep?.(dt, floor, burst);
      drawGround();
    }
    drawAir();
    if (!paused) schedule();
  }
  function schedule() {
    if (!raf && !still && document.visibilityState === 'visible') raf = requestAnimationFrame(frame);
  }
  const wake = () => { last = 0; schedule(); };

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const dt = Math.max(8, e.timeStamp - pointer.t) / 1000;
    if (dt < 0.1) {
      pointer.vx = clamp(pointer.vx * 0.6 + ((e.clientX - pointer.x) / dt / PX_PER_M) * 0.14, -4, 4);
      pointer.vy = clamp(pointer.vy * 0.6 + ((e.clientY - pointer.y) / dt / PX_PER_M) * 0.14, -4, 4);
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.t = e.timeStamp;
  };
  const onDown = (e) => {
    const el = !still && !paused && ledges().find((l) => l.contains(e.target));
    if (el) shed(el);
  };
  const relayout = () => { layoutGround(); if (still || paused) { drawGround(); } };
  const onResize = () => { layoutAir(); relayout(); };
  window.addEventListener('resize', onResize);
  window.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerdown', onDown);
  document.addEventListener('visibilitychange', wake);
  const ro = new ResizeObserver(relayout);
  ro.observe(hero);
  ledges().forEach((el) => ro.observe(el));
  const settle = setTimeout(relayout, 900); // once the hero's entrance has finished moving things
  layoutAir();
  layoutGround();
  if (still) drawGround();
  else schedule();

  return {
    setPaused(p) {
      paused = p;
      flakes.forEach((f) => { f.on = false; });
      if (p) { cancelAnimationFrame(raf); raf = 0; clumps = []; actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, air.width, air.height); drawGround(); }
      else { flakes.forEach((f) => { reset(f, true); f.y = -rand(4, 85); }); wake(); }
    },
    /** Repaint once while nothing is running (paused, or reduced motion). */
    refresh() { if (still || paused) drawGround(); },
    dispose() {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', wake);
    },
  };
}
