/*
 * Sticker rain: move the cursor and stickers spill out of it, fall, bounce,
 * roll and pile up on the footer line. Nothing ever goes below the line.
 *
 * Built for smoothness:
 *  - one <canvas>, no DOM per sticker; each sticker is pre-rasterised once to an
 *    ImageBitmap at its exact on-screen size × devicePixelRatio
 *  - fixed-step physics (2 substeps/frame, dt clamped) with circle bodies:
 *    gravity, wall + ground bounces with friction, rolling spin, and
 *    sticker-on-sticker collisions resolved positionally + with impulses
 *  - the loop sleeps once the pile settles and wakes on any interaction,
 *    and pauses entirely while off-screen or in a background tab
 */

const G = 2400; // px/s²
const GROUND_BOUNCE = 0.32;
const WALL_BOUNCE = 0.45;
const PAIR_BOUNCE = 0.18;
const GROUND_FRICTION = 0.9;
const DECK_SIZE = 120; // distinct stickers prepared (keeps memory small, variety high)

const rand = (a, b) => a + Math.random() * (b - a);
const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * @param {HTMLElement} container positioned element; the canvas fills it and
 *        its bottom edge is the ground line
 * @param {{ stickers: object[], onPick?: (s:object)=>void, onCount?: (n:number)=>void, reducedMotion?: boolean }} opts
 */
export function createStickerRain(container, { stickers, onPick, onCount, reducedMotion = false }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'rain-canvas';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let W = 1;
  let H = 1;
  let dpr = 0; // 0 forces the first layout() to prepare bitmaps
  let size = 0;
  let r = 26;
  let maxAlive = 110;

  // --- sticker bitmaps, prepared lazily in a shuffled deck
  const deck = shuffle(stickers).slice(0, DECK_SIZE);
  const ready = []; // [{ sticker, bmp }]
  let prepIndex = 0;
  let prepGen = 0; // bumps when the size changes, so stale bitmaps are rebuilt
  const prepOne = async (gen) => {
    const sticker = deck[prepIndex++ % deck.length];
    const img = new Image();
    img.src = sticker.url;
    await img.decode();
    const px = Math.round(size * dpr);
    const bmp = await createImageBitmap(img, { resizeWidth: px, resizeHeight: px, resizeQuality: 'high' });
    if (gen !== prepGen) return bmp.close?.();
    ready.push({ sticker, bmp });
  };
  // Rasterising an SVG is main-thread work, so the whole deck is prepared ahead
  // of time in idle slices (one sticker per idle callback) — never while the
  // user is moving the mouse and stickers are falling.
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 500 }) : setTimeout(fn, 16));
  let preparing = false;
  const prepare = () => {
    if (preparing) return;
    preparing = true;
    const gen = prepGen;
    const next = () =>
      idle(async () => {
        if (gen !== prepGen || ready.length >= deck.length || disposed) {
          preparing = false;
          return;
        }
        try {
          await prepOne(gen);
        } catch {
          /* a sticker that fails to decode is simply skipped */
        }
        next();
      });
    next();
  };
  let pick = 0;
  const nextSticker = () => (ready.length ? ready[pick++ % ready.length] : null);

  // --- bodies
  /** @type {{x:number,y:number,vx:number,vy:number,a:number,av:number,item:any,born:number,dying:number,pop:number}[]} */
  let bodies = [];
  const ground = () => H - 1; // the line is the stage's bottom edge
  let reported = -1;
  const reportCount = () => {
    const filled = bodies.some((b) => b.dying < 0) ? 1 : 0;
    if (filled !== reported) onCount?.((reported = filled));
  };

  function layout() {
    W = Math.max(1, container.clientWidth);
    H = Math.max(1, container.clientHeight);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextSize = W < 640 ? 58 : 84;
    canvas.width = Math.round(W * nextDpr);
    canvas.height = Math.round(H * nextDpr);
    if (nextSize !== size || nextDpr !== dpr) {
      size = nextSize;
      dpr = nextDpr;
      // rebuild bitmaps at the new size so they stay crisp
      prepGen++;
      ready.splice(0).forEach((x) => x.bmp.close?.());
      prepIndex = 0;
      bodies = [];
      reportCount();
      preparing = false;
      if (nearScreen) prepare();
    }
    r = size * 0.36;
    maxAlive = W < 640 ? 45 : 110;
    for (const b of bodies) {
      b.x = Math.min(Math.max(b.x, r), W - r);
      b.y = Math.min(b.y, ground() - r);
    }
    wake();
  }

  function spawn(x, y, vx, vy) {
    const item = nextSticker();
    if (!item) return;
    bodies.push({
      x: Math.min(Math.max(x, r), W - r),
      y: Math.min(y, ground() - r),
      vx: reducedMotion ? 0 : vx,
      vy: reducedMotion ? 0 : vy,
      a: rand(-0.5, 0.5),
      av: reducedMotion ? 0 : rand(-5, 5),
      item,
      born: now,
      dying: -1,
      pop: 0,
    });
    // over the cap: the oldest sticker fades away so the pile keeps moving
    const alive = bodies.filter((b) => b.dying < 0);
    for (let i = 0; i < alive.length - maxAlive; i++) alive[i].dying = 0;
    reportCount();
    wake();
  }

  // --- physics
  function step(dt) {
    const gy = ground();
    for (const b of bodies) {
      if (b.dying >= 0) b.dying += dt;
      if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 3);
      if (reducedMotion) {
        // no falling: a short-lived trail that fades where it was drawn
        if (b.dying < 0 && now - b.born > 0.7) b.dying = 0;
        continue;
      }
      b.vy += G * dt;
      b.vx *= 0.999;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.av * dt;
      b.av *= 0.995;

      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * WALL_BOUNCE; }
      else if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx) * WALL_BOUNCE; }
      if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * WALL_BOUNCE; }
      if (b.y > gy - r) {
        b.y = gy - r;
        if (b.vy > 0) b.vy = b.vy > 90 ? -b.vy * GROUND_BOUNCE : 0;
        b.vx *= GROUND_FRICTION;
        b.av = b.av * 0.6 + (b.vx / r) * 0.4; // roll with the ground
      }
    }
    if (reducedMotion) return;

    // sticker-on-sticker: separate overlaps, exchange momentum along the normal
    const live = bodies.filter((b) => b.dying < 0);
    const min = 2 * r;
    const min2 = min * min;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < live.length; i++) {
        const p = live[i];
        for (let j = i + 1; j < live.length; j++) {
          const q = live[j];
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min2 || d2 === 0) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const push = (min - d) / 2;
          p.x -= nx * push;
          p.y -= ny * push;
          q.x += nx * push;
          q.y += ny * push;
          const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          if (vn < 0) {
            const jImp = (-(1 + PAIR_BOUNCE) * vn) / 2;
            p.vx -= jImp * nx;
            p.vy -= jImp * ny;
            q.vx += jImp * nx;
            q.vy += jImp * ny;
            // a glancing hit makes them spin a little
            const vt = (q.vx - p.vx) * -ny + (q.vy - p.vy) * nx;
            p.av -= (vt / r) * 0.05;
            q.av += (vt / r) * 0.05;
          }
          // keep stacks from sinking into the line
          if (p.y > gy - r) p.y = gy - r;
          if (q.y > gy - r) q.y = gy - r;
        }
      }
    }
    // settle tiny jitter so a resting pile is perfectly still
    for (const b of live) {
      if (Math.abs(b.vx) < 6 && Math.abs(b.vy) < 6 && b.y >= gy - r - 0.5) {
        b.vx = 0;
        b.vy = 0;
        b.av *= 0.8;
      }
    }
  }

  // --- render
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    for (const b of bodies) {
      const age = now - b.born;
      const grow = Math.min(1, age / 0.16); // enters from 0.6, never from nothing
      let s = 0.6 + 0.4 * (1 - Math.pow(1 - grow, 3));
      let alpha = 1;
      if (b.dying >= 0) {
        const k = Math.min(1, b.dying / 0.28);
        s *= 1 - 0.15 * k;
        alpha = 1 - k;
      }
      s *= 1 + 0.18 * Math.sin(Math.PI * b.pop); // copied: a quick swell
      ctx.globalAlpha = alpha;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.a);
      ctx.drawImage(b.item.bmp, (-size * s) / 2, (-size * s) / 2, size * s, size * s);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.globalAlpha = 1;
  }

  // --- loop: runs while things move, sleeps when the pile is still
  let raf = 0;
  let last = 0;
  let now = 0;
  let still = 0;
  let onScreen = false;
  function frame(t) {
    raf = 0;
    const dt = Math.min((t - last) / 1000, 1 / 30);
    last = t;
    now += dt;
    step(dt / 2);
    step(dt / 2);
    const before = bodies.length;
    bodies = bodies.filter((b) => b.dying < 0.28);
    if (bodies.length !== before) reportCount();
    draw();
    const moving = bodies.some((b) => b.dying >= 0 || now - b.born < 0.2 || Math.abs(b.vx) > 1 || Math.abs(b.vy) > 1 || Math.abs(b.av) > 0.05 || b.pop > 0);
    still = moving ? 0 : still + 1;
    if (still < 20) schedule();
  }
  function schedule() {
    if (!raf && onScreen && document.visibilityState === 'visible') {
      raf = requestAnimationFrame((t) => {
        if (!last || t - last > 100) last = t - 16; // resume without a time jump
        frame(t);
      });
    }
  }
  function wake() {
    still = 0;
    schedule();
  }

  // --- input
  const local = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const hitBody = (p) => {
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (b.dying < 0 && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < r * r) return b;
    }
    return null;
  };
  let lastP = null;
  let lastT = 0;
  let travel = 0;
  let down = false;
  let vel = { x: 0, y: 0 };

  const onMove = (e) => {
    const p = local(e);
    const t = performance.now();
    canvas.style.cursor = hitBody(p) ? 'pointer' : '';
    // touch only draws while the finger is down (a plain swipe should scroll)
    if (e.pointerType !== 'mouse' && !down) return;
    if (lastP) {
      const dx = p.x - lastP.x;
      const dy = p.y - lastP.y;
      const dtm = Math.max(1, t - lastT) / 1000;
      vel = { x: vel.x * 0.6 + (dx / dtm) * 0.4, y: vel.y * 0.6 + (dy / dtm) * 0.4 }; // smoothed cursor velocity
      travel += Math.hypot(dx, dy);
    }
    lastP = p;
    lastT = t;
    const spacing = size * 0.55;
    if (travel >= spacing && p.y < ground() - r * 0.5) {
      travel = 0;
      // carry some of the cursor's motion, plus a small upward pop
      spawn(p.x, p.y, vel.x * 0.28 + rand(-50, 50), vel.y * 0.2 - rand(120, 260));
    }
  };
  const onLeave = () => {
    lastP = null;
    travel = 0;
    canvas.style.cursor = '';
  };
  // a tiny haptic tick on phones that support it (Android); silently ignored elsewhere
  const buzz = (ms) => {
    try {
      navigator.vibrate?.(ms);
    } catch {
      /* not allowed here */
    }
  };
  const onDown = (e) => {
    down = true;
    if (e.pointerType !== 'mouse') {
      // keep drawing even if the finger slides past the stage edge, and start
      // the trail exactly where it landed
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* pointer already gone */
      }
      lastP = local(e);
      lastT = performance.now();
      travel = 0;
      vel = { x: 0, y: 0 };
    }
    const p = local(e);
    const b = hitBody(p);
    if (b) {
      // a fallen sticker: copy it, and it hops
      b.pop = 1;
      b.vy = -520;
      b.vx += rand(-60, 60);
      b.av += rand(-8, 8);
      onPick?.(b.item.sticker);
      buzz(8);
      wake();
      return;
    }
    if (e.pointerType !== 'mouse') {
      // tap: a small burst
      for (let i = 0; i < 3; i++) spawn(p.x + rand(-10, 10), p.y, rand(-160, 160), -rand(200, 420));
      buzz(6);
    }
  };
  const onUp = () => {
    down = false;
    lastP = null;
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  // --- lifecycle
  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen) wake();
  });
  io.observe(container);
  // warm the deck up well before the footer is reached
  let nearScreen = false;
  let disposed = false;
  const nearIo = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      nearScreen = true;
      prepare();
      nearIo.disconnect();
    },
    { rootMargin: '1200px 0px' }
  );
  nearIo.observe(container);
  const onVis = () => document.visibilityState === 'visible' && wake();
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(layout);
  ro.observe(container);
  layout();

  return {
    clear() {
      for (const b of bodies) if (b.dying < 0) b.dying = 0;
      reportCount();
      wake();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      nearIo.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      ready.forEach((x) => x.bmp.close?.());
      canvas.remove();
    },
  };
}
