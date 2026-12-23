/** Bakes every sprite the launch video needs, straight from the site's own
 *  pixel-art engine, into atlas.json (one pixel per art cell, PNG data URLs). */
import { writeFileSync } from 'node:fs';
import { frameCells, rasterize, GL, W, H, SW, SH, CELL } from '../../scripts/gif-kit.mjs';
import { encodePNG } from '../../src/export/png.js';
import { SCENES, CAST, CAST_FRAMES } from '../../src/christmas/scenes.mjs';
import { beard } from '../../src/christmas/costumes.mjs';

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 255];
const flat = (s) => { for (const k of ['att', 'bg', 'fg']) s[k] = (s[k] || []).flat(3).filter(Boolean); return s; };
/** frames: arrays of `#rrggbb`|null, laid out side by side */
const sheet = (frames, w, h) => {
  const data = new Uint8Array(w * frames.length * h * 4);
  frames.forEach((px, n) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[y * w + x]) data.set(hex(px[y * w + x]), (y * w * frames.length + n * w + x) * 4); });
  return 'data:image/png;base64,' + Buffer.from(encodePNG({ width: w * frames.length, height: h, data })).toString('base64');
};
const sample = (px, step, h) => { const o = []; for (let y = 0; y < h; y += step) for (let x = 0; x < W; x += step) o.push(px[y * W + x]); return o; };

const out = { font: GL, sw: SW, sh: SH, scenes: [], cast: {} };
for (const g of SCENES) {
  const art = [], card = [];
  let cap;
  for (let f = 0; f < g.n; f++) {
    const spec = flat(g.scene(f));
    if (!f) cap = spec.cap;
    const stage = frameCells(spec);
    art.push(sample(rasterize(stage, null), CELL, SH * CELL));
    const px = rasterize(stage, spec.cap), back = g.back(f, g.n);
    for (let i = 0; i < px.length; i++) px[i] ??= back[Math.floor(i / W / CELL)][Math.floor((i % W) / CELL)];
    card.push(sample(px, 4, H));
  }
  out.scenes.push({ id: g.id.slice(5), cap, n: g.n, delay: g.delay, art: sheet(art, SW, SH), card: sheet(card, W / 4, H / 4) });
}
const pose = (p) => sample(rasterize(frameCells(flat({ expr: 'happy', ...p })), null), CELL, SH * CELL);
const santa = { hat: 'santa' };
out.santa = sheet([
  { legs: 'stepA', l: 'out', att: beard(0) }, { att: beard(0) }, { legs: 'stepB', r: 'out', att: beard(0) }, { att: beard(0) }, // 0-3 walk
  { r: 'up', att: beard(0) }, { r: 'out', att: beard(0) }, // 4-5 wave
  { legs: 'tuck', l: 'up', r: 'up', att: beard(1) }, // 6 jump
  { expr: 'content', att: beard(1), l: 'out', r: 'out' }, { expr: 'content', att: beard(0) }, // 7-8 ho / breathe
  { expr: 'shocked', l: 'out', r: 'out', att: beard(1) }, // 9 startled
  { expr: 'star', l: 'up', r: 'up', att: beard(1) }, // 10 ta-da
].map((p) => pose({ ...santa, ...p })), SW, SH);
for (const c of CAST) out.cast[c.id] = sheet(CAST_FRAMES.map((fr) => {
  const { carry, ...p } = c.pose, s = { ...p, ...fr, expr: fr.expr || p.expr || 'happy' };
  if (carry) s.l = s.r = fr.legs === 'tuck' ? 'up' : 'down';
  return pose(s);
}), SW, SH);
writeFileSync(new URL('atlas.json', import.meta.url), JSON.stringify(out));
console.log(out.scenes.length, 'stickers baked');
