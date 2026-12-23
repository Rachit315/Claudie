#!/usr/bin/env node
/**
 *   npm run build:christmas
 *
 * Renders scenes.mjs into public/christmas/:
 *   gifs/<id>.gif           animated, opaque, 352 x 416 (what you send)
 *   gifs/preview/<id>.png   1200 x 630 link preview
 *   stickers/<id>.png       transparent still (what lands on the clipboard)
 *   g/<id>/index.html       share page
 *   cast/<id>.png           sprite sheets for the hero's roamers
 * and src/christmas/manifest.json. The work is spread over worker threads.
 */
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { W, H, CELL, SW, frameCells, rasterize, encode, preview, sharePage } from '../../scripts/gif-kit.mjs';
import { encodePNG } from '../export/png.js';
import { SCENES, CAST, CAST_FRAMES } from './scenes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, '..', '..', 'public', 'christmas');
const WORKERS = 4;

const rgba = (data, i, c) => { data[i] = parseInt(c.slice(1, 3), 16); data[i + 1] = parseInt(c.slice(3, 5), 16); data[i + 2] = parseInt(c.slice(5, 7), 16); data[i + 3] = 255; };

/** The sticker without backdrop or caption, trimmed and centred on a transparent square. */
function still(px) {
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, N = 512;
  const k = (N - 32) / Math.max(w, h);
  const ox = Math.round((N - w * k) / 2), oy = Math.round((N - h * k) / 2);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const sx = Math.floor((x - ox) / k), sy = Math.floor((y - oy) / k);
    const c = sx >= 0 && sy >= 0 && sx < w && sy < h && px[(y0 + sy) * W + x0 + sx];
    if (c) rgba(data, (y * N + x) * 4, c);
  }
  return encodePNG({ width: N, height: N, data });
}

// 4 px is the finest detail anywhere (caption pixels), so one sample per 4 x 4 block is exact
const fingerprint = (px) => {
  const h = createHash('sha1');
  let row = '';
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) row += px[y * W + x] || '-';
  return h.update(row).digest('hex');
};

function buildScene(g) {
  const frames = [];
  const caps = [];
  let art;
  for (let f = 0; f < g.n; f++) {
    const spec = g.scene(f);
    // `x && layer` entries that are off this frame, and nested groups, are both fine
    for (const k of ['att', 'bg', 'fg']) spec[k] = (spec[k] || []).flat(3).filter(Boolean);
    const stage = frameCells(spec);
    if (f === Math.floor(g.n / 2)) art = rasterize(stage, null);
    const px = rasterize(stage, spec.cap);
    const back = g.back(f, g.n);
    for (let i = 0; i < px.length; i++) px[i] ??= back[Math.floor(i / W / CELL)][Math.floor((i % W) / CELL)];
    frames.push(px);
    caps.push(spec.cap);
  }
  const { bytes } = encode(frames, g.delay);
  writeFileSync(join(OUT, 'gifs', `${g.id}.gif`), bytes);
  writeFileSync(join(OUT, 'gifs', 'preview', `${g.id}.png`), preview(frames[Math.floor(g.n / 2)]));
  writeFileSync(join(OUT, 'stickers', `${g.id}.png`), still(art));
  mkdirSync(join(OUT, 'g', g.id), { recursive: true });
  writeFileSync(join(OUT, 'g', g.id, 'index.html'), sharePage(g, caps[0], { root: '/christmas', all: '/#christmas', allLabel: 'See the whole Christmas drop →' }));
  const distinct = new Set(frames.map(fingerprint));
  return {
    entry: { id: g.id, title: g.title, caption: caps[0], tags: g.tags, frames: g.n, ms: g.n * g.delay, bytes: bytes.length, width: W, height: H },
    art: fingerprint(art), moving: distinct.size,
  };
}

const CAST_CELL = 6; // px per cell: 3 css px on screen at 2x
const CAST_ROWS = 31; // the stage down to the soles' white border
function buildCast({ id, pose }) {
  const fw = SW * CAST_CELL, w = fw * CAST_FRAMES.length, h = CAST_ROWS * CAST_CELL;
  const data = new Uint8Array(w * h * 4);
  CAST_FRAMES.forEach((frame, n) => {
    const { carry, ...p } = pose;
    const spec = { ...p, ...frame, expr: frame.expr || p.expr || 'happy' };
    if (carry) spec.l = spec.r = frame.legs === 'tuck' ? 'up' : 'down';
    spec.att = (spec.att || []).flat(3).filter(Boolean);
    const px = rasterize(frameCells(spec), null);
    for (let y = 0; y < h; y++) for (let x = 0; x < fw; x++) {
      const c = px[Math.floor(y / CAST_CELL) * CELL * W + Math.floor(x / CAST_CELL) * CELL];
      if (c) rgba(data, (y * w + n * fw + x) * 4, c);
    }
  });
  writeFileSync(join(OUT, 'cast', `${id}.png`), encodePNG({ width: w, height: h, data }));
}

if (!isMainThread) {
  parentPort.postMessage(SCENES.map((g, i) => (i % WORKERS === workerData ? [i, buildScene(g)] : null)).filter(Boolean));
} else {
  if (SCENES.length !== 50 || new Set(SCENES.map((g) => g.id)).size !== 50) throw new Error(`expected 50 distinct scenes, have ${SCENES.length}`);
  rmSync(OUT, { recursive: true, force: true });
  for (const d of ['gifs/preview', 'stickers', 'cast', 'g']) mkdirSync(join(OUT, d), { recursive: true });
  CAST.forEach(buildCast);
  const parts = await Promise.all(Array.from({ length: WORKERS }, (_, k) => new Promise((ok, no) => {
    new Worker(fileURLToPath(import.meta.url), { workerData: k }).on('message', ok).on('error', no);
  })));
  const done = parts.flat().sort((a, b) => a[0] - b[0]).map(([, r]) => r);
  if (new Set(done.map((r) => r.art)).size !== done.length) throw new Error('two GIFs share the same artwork');
  for (const r of done) if (r.moving < 2) throw new Error(`${r.entry.id} does not animate`);
  writeFileSync(join(here, 'manifest.json'), JSON.stringify(done.map((r) => r.entry), null, 1) + '\n');
  const kb = done.map((r) => r.entry.bytes / 1024);
  console.log(`${done.length} Christmas GIFs, ${kb.reduce((a, b) => a + b).toFixed(0)} KB total, largest ${Math.max(...kb).toFixed(0)} KB`);
}
