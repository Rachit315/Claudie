/*
 * The little cast that walks the hero's bottom line. Each one strolls, stops to
 * wave, hops, and turns round at the ends; two that meet stop, greet each other
 * and part. Feet sink into the snow bank and leave it pressed down behind them.
 *
 * They are drawn on the snow's ground canvas, which repaints every frame anyway:
 * moving six elements over a page of 300 filtered stickers costs ~18 ms a frame
 * in compositing, six drawImage calls cost nothing. Each still has a real button
 * for clicks, keyboard and screen readers, which follows a few times a second.
 *
 * The sprite sheet has 7 frames: walk x4, wave x2, hop.
 */
const STRIDE = 7; // px walked per walk frame
const GRAVITY = 900; // px/s²
const FRAMES = 7;
const SHEET_CELL = 6; // sheet px per pixel-art cell (see buildCast in build.mjs)
const FOLLOW = 0.15; // s between button moves
const rand = (a, b) => a + Math.random() * (b - a);

export function createRoamers(els, sheets, onReady) {
  let left = 0;
  let right = 1;
  let gap = 60;
  let cell = 3;
  let since = 0;
  const all = els.map((el, i) => ({
    el, img: sheets[i], i, x: -1, y: 0, vy: 0, dir: i % 2 ? -1 : 1, v: 0, pace: rand(20, 36),
    mode: 'walk', left: rand(2, 7), walked: rand(0, 30), clock: 0, held: false, frame: 1, top: 0,
  }));
  let list = []; // the ones on screen (CSS hides some on small screens); read once per layout, never per frame

  const setMode = (r, mode, secs) => { r.mode = mode; r.left = secs; r.clock = 0; };
  const hop = (r, v = 210) => { if (r.y >= 0) { r.vy = -v; r.y = -0.01; } };

  function place(r, floor) {
    const depth = floor.h[floor.at(r.x)];
    const f = r.y < 0 ? 6 : r.mode === 'wave' ? 4 + (Math.floor(r.clock * 5) % 2) : r.v > 4 ? Math.floor(r.walked / STRIDE) % 4 : 1;
    if (f !== r.frame) {
      // a foot comes down on each stride frame
      if (r.y >= 0 && r.v > 4 && f % 2 === 0) floor.press(r.x + r.dir * 6, 5);
      r.frame = f;
    }
    r.top = floor.y - depth * 0.55 + r.y;
  }
  const follow = (r) => { r.el.style.transform = `translate(${Math.round(r.x)}px, ${Math.round(r.top)}px)`; };

  sheets.forEach((img) => img.complete || img.addEventListener('load', onReady, { once: true }));

  return {
    layout(floor) {
      list = all.filter((r) => r.el.offsetParent !== null);
      const half = (list[0]?.el.offsetWidth || 66) / 2;
      cell = (half * 2) / 22;
      gap = half * 2 + 6;
      left = floor.x + half + 26; // clear of the corner stickers
      right = floor.x + floor.width - half - 26;
      list.forEach((r, i) => {
        r.x = r.x < 0 ? left + ((i + 0.5) / list.length) * (right - left) : Math.min(right, Math.max(left, r.x));
        place(r, floor);
        follow(r);
      });
    },
    /** Paint the cast, on whole device pixels so the pixel art never shimmers. */
    draw(ctx, dpr) {
      ctx.imageSmoothingEnabled = false;
      for (const r of list) {
        const { img } = r;
        if (!img.naturalWidth) continue;
        const sw = img.naturalWidth / FRAMES;
        const w = (sw / SHEET_CELL) * cell;
        const h = (img.naturalHeight / SHEET_CELL) * cell;
        const snap = (v) => Math.round(v * dpr) / dpr;
        ctx.save();
        ctx.translate(snap(r.x), snap(r.top - h));
        ctx.scale(r.dir, 1);
        ctx.drawImage(img, r.frame * sw, 0, sw, img.naturalHeight, -w / 2, 0, w, h);
        ctx.restore();
      }
    },
    step(dt, floor, burst) {
      for (const r of list) {
        r.clock += dt;
        r.left -= dt;
        if (r.left <= 0 && !r.held) {
          if (r.mode !== 'walk') { setMode(r, 'walk', rand(4, 10)); if (Math.random() < 0.3) r.dir *= -1; }
          else { const k = Math.random(); if (k < 0.45) setMode(r, 'wave', rand(1, 1.8)); else if (k < 0.7) { hop(r); r.left = rand(2, 6); } else setMode(r, 'rest', rand(0.8, 2)); }
        }
        if (r.y < 0) {
          r.vy += GRAVITY * dt;
          r.y += r.vy * dt;
          if (r.y >= 0) { r.y = 0; r.vy = 0; floor.press(r.x - 7, 6); floor.press(r.x + 7, 6); burst(r.x, floor.top(r.x), 7, { up: 1.3, spread: 0.9, r: 1.8 }); }
        }
        const goal = r.mode === 'walk' && !r.held ? r.pace : 0;
        r.v += (goal - r.v) * Math.min(1, dt * 7);
        r.x += r.dir * r.v * dt;
        r.walked += r.v * dt;
        if (r.x < left) { r.x = left; r.dir = 1; } else if (r.x > right) { r.x = right; r.dir = -1; }
      }
      // meet, greet, part ways
      const row = list.slice().sort((a, b) => a.x - b.x);
      for (let i = 0; i < row.length - 1; i++) {
        const a = row[i];
        const b = row[i + 1];
        const over = gap - (b.x - a.x);
        if (over <= 0) continue;
        if (a.x > left) a.x -= Math.min(over / 2, dt * 40);
        if (b.x < right) b.x += Math.min(over / 2, dt * 40);
        if (a.dir === 1 && b.dir === -1) { setMode(a, 'wave', 1.1); setMode(b, 'wave', 1.3); }
        a.dir = -1;
        b.dir = 1;
      }
      for (const r of list) place(r, floor);
      since += dt;
      if (since > FOLLOW) { since = 0; list.forEach(follow); }
    },
    /** Hold still while pointed at or focused, so it can actually be clicked. */
    hold(i, on) {
      const r = all[i];
      r.held = on;
      follow(r);
      if (on) setMode(r, 'wave', 1);
      else setMode(r, 'walk', rand(3, 8));
    },
    hop: (i) => hop(all[i], 270),
  };
}
