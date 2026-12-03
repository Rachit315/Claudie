#!/usr/bin/env node
/**
 * 50 animated Claudie reaction GIFs, drawn with the same pixel engine as the
 * 300 stickers (src/stickers/engine.js), so they share the shading, outlines
 * and die-cut white border.
 *
 *   npm run build:gifs   →  public/gifs/<id>.gif  +  src/gifs/manifest.json
 *
 * Each GIF is a `scene(f)` that returns the pose for frame f:
 *   { dx, dy }        body offset in cells (hops, shakes, walks)
 *   l, r              arms: 'down' | 'up' | 'out' | 'hidden'
 *   legs              'stand' | 'stepA' | 'stepB' | 'tuck'
 *   expr              a face from EXPRESSIONS, 'none' to draw your own
 *   hat               a hat from HATS
 *   att               layers that move with the body (props held, mouths…)
 *   bg / fg           world layers behind / in front of the body (rain, rockets…)
 *   cap               the caption (string, or changes per frame)
 *
 * Output: 352 x 416 px, looping, on a solid dark background. Deliberately NOT
 * transparent: GIF transparency + frame disposal is where players disagree
 * (Windows Photos, and the GIF→video converters inside WhatsApp and Telegram,
 * paint the "background colour" behind each frame). An opaque GIF with full
 * frames animates the same in every app, viewer and browser.
 */
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import gifenc from 'gifenc';
import { createGrid, put, sprite, line, stamp, drawFace, drawHat, drawSign, PAL, DW, DH } from '../src/stickers/engine.js';
import { encodePNG } from '../src/export/png.js';

const { GIFEncoder } = gifenc;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'public', 'gifs');
const MANIFEST = join(root, 'src', 'gifs', 'manifest.json');
const PAGES = join(root, 'public', 'g'); // one share page per GIF: /g/<id>/
const PREVIEWS = join(root, 'public', 'gifs', 'preview'); // link-preview images
const SITE = 'https://claudie.pinui.xyz';

/* ---------------------------------------------------------------- canvas */
const CELL = 8; // px per pixel-art cell
const SW = 44; // stage, in cells
const SH = 42;
const SX = 4; // where the 36x30 design grid sits on the stage
const SY = 6;
const CAP_H = 10; // caption band, in cells
const W = SW * CELL; // 352
const H = (SH + CAP_H) * CELL; // 416
const FONT_PX = 4; // caption pixel size

/* ---------------------------------------------------------------- layers */
const S = (x, y, rows) => ({ x, y, rows }); // shaded + outlined prop
const F = (x, y, rows) => ({ x, y, rows, flat: true }); // flat detail
const B = (x, y, rows) => ({ x, y, rows, flat: true, bare: true }); // flat, and no die-cut border (sparks, speed lines)
const Ln = (x0, y0, x1, y1, c) => ({ line: [x0, y0, x1, y1, c] });
const SIGN = (text, fill = 'W') => ({ sign: text, fill });

function drawLayer(g, l) {
  if (!l) return;
  if (l.line) stamp(g, (L) => line(L, ...l.line), { shade: false, outline: false });
  else if (l.sign) drawSign(g, l.sign, l.fill);
  else stamp(g, (L) => sprite(L, l.x, l.y, l.rows), { shade: !l.flat, outline: !l.flat });
}

/* ------------------------------------------------------------------ body
 * drawBody from the engine, with poseable arms and legs.
 */
function drawPose(g, { l = 'down', r = 'down', legs = 'stand' }) {
  for (let y = 9; y <= 19; y++) for (let x = 11; x <= 24; x++) put(g, x, y, 'o');
  put(g, 11, 9, null); put(g, 24, 9, null);
  for (let x = 13; x <= 23; x++) put(g, x, 9, 'h');
  for (let y = 10; y <= 17; y++) put(g, 24, y, 'h');
  put(g, 23, 10, 'h');
  for (let y = 10; y <= 19; y++) put(g, 11, y, 'O');
  put(g, 12, 9, 'O');
  for (let x = 11; x <= 24; x++) put(g, x, 19, 'O');
  put(g, 24, 18, 'O');

  if (l === 'down') { for (let y = 13; y <= 15; y++) { put(g, 9, y, 'O'); put(g, 10, y, 'o'); } put(g, 10, 15, 'O'); }
  if (l === 'up') { for (let y = 7; y <= 13; y++) { put(g, 9, y, 'O'); put(g, 10, y, 'o'); } put(g, 10, 7, 'h'); }
  if (l === 'out') { for (let x = 8; x <= 10; x++) { put(g, x, 12, 'o'); put(g, x, 13, 'O'); } }
  if (r === 'down') { for (let y = 13; y <= 15; y++) { put(g, 25, y, 'o'); put(g, 26, y, 'h'); } put(g, 25, 15, 'O'); put(g, 26, 15, 'O'); }
  if (r === 'up') { for (let y = 7; y <= 13; y++) { put(g, 25, y, 'o'); put(g, 26, y, 'h'); } put(g, 25, 7, 'h'); }
  if (r === 'out') { for (let x = 25; x <= 27; x++) { put(g, x, 12, 'h'); put(g, x, 13, 'o'); } }

  const leg = (x, c, top, bot) => { for (let y = top; y <= bot; y++) put(g, x, y, c); };
  const [a, b] = legs === 'stepA' ? [21, 22] : legs === 'stepB' ? [22, 21] : legs === 'tuck' ? [21, 21] : [22, 22];
  leg(12, 'O', 20, a); leg(21, 'Q', 20, a); // one diagonal pair
  leg(14, 'Q', 20, b); leg(23, 'O', 20, b); // the other
}

/* ------------------------------------------------------------- compose */
const resolve = (c) => PAL[c] || c;

function frameCells(spec) {
  const stage = Array.from({ length: SH }, () => new Array(SW).fill(null));
  const bare = Array.from({ length: SH }, () => new Array(SW).fill(null));
  const blit = (g, ox, oy, into = stage) => {
    for (let y = 0; y < DH; y++)
      for (let x = 0; x < DW; x++) {
        if (!g[y][x]) continue;
        const sx = x + ox, sy = y + oy;
        if (sx >= 0 && sy >= 0 && sx < SW && sy < SH) into[sy][sx] = resolve(g[y][x]);
      }
  };
  const world = (layers) => {
    const all = layers.flat().filter(Boolean);
    const g = createGrid();
    for (const l of all.filter((l) => !l.bare)) drawLayer(g, l);
    blit(g, SX, SY);
    const b = createGrid();
    for (const l of all.filter((l) => l.bare)) drawLayer(b, l);
    blit(b, SX, SY, bare);
  };

  if (spec.bg) world(spec.bg);
  const g = createGrid();
  drawPose(g, spec);
  if (spec.expr !== 'none') drawFace(g, spec.expr || 'happy');
  if (spec.hat) drawHat(g, spec.hat);
  for (const l of (spec.att || []).flat()) drawLayer(g, l);
  blit(g, SX + Math.round(spec.dx || 0), SY + Math.round(spec.dy || 0));
  if (spec.fg) world(spec.fg);
  stage.bare = bare;
  return stage;
}

/* ------------------------------------------------------------ caption font */
const GL = {
  A: ['.k.', 'k.k', 'kkk', 'k.k', 'k.k'], B: ['kk.', 'k.k', 'kk.', 'k.k', 'kk.'], C: ['.kk', 'k..', 'k..', 'k..', '.kk'],
  D: ['kk.', 'k.k', 'k.k', 'k.k', 'kk.'], E: ['kkk', 'k..', 'kk.', 'k..', 'kkk'], F: ['kkk', 'k..', 'kk.', 'k..', 'k..'],
  G: ['.kk', 'k..', 'k.k', 'k.k', '.kk'], H: ['k.k', 'k.k', 'kkk', 'k.k', 'k.k'], I: ['kkk', '.k.', '.k.', '.k.', 'kkk'],
  J: ['..k', '..k', '..k', 'k.k', '.k.'], K: ['k.k', 'k.k', 'kk.', 'k.k', 'k.k'], L: ['k..', 'k..', 'k..', 'k..', 'kkk'],
  M: ['k...k', 'kk.kk', 'k.k.k', 'k...k', 'k...k'], N: ['k..k', 'kk.k', 'k.kk', 'k..k', 'k..k'], O: ['.k.', 'k.k', 'k.k', 'k.k', '.k.'],
  P: ['kk.', 'k.k', 'kk.', 'k..', 'k..'], Q: ['.k.', 'k.k', 'k.k', 'kk.', '.kk'], R: ['kk.', 'k.k', 'kk.', 'k.k', 'k.k'],
  S: ['.kk', 'k..', '.k.', '..k', 'kk.'], T: ['kkk', '.k.', '.k.', '.k.', '.k.'], U: ['k.k', 'k.k', 'k.k', 'k.k', 'kkk'],
  V: ['k.k', 'k.k', 'k.k', '.k.', '.k.'], W: ['k...k', 'k...k', 'k.k.k', 'kk.kk', 'k...k'], X: ['k.k', 'k.k', '.k.', 'k.k', 'k.k'],
  Y: ['k.k', 'k.k', '.k.', '.k.', '.k.'], Z: ['kkk', '..k', '.k.', 'k..', 'kkk'],
  0: ['.k.', 'k.k', 'k.k', 'k.k', '.k.'], 1: ['.k.', 'kk.', '.k.', '.k.', 'kkk'], 2: ['kk.', '..k', '.k.', 'k..', 'kkk'],
  3: ['kk.', '..k', '.k.', '..k', 'kk.'], 4: ['k.k', 'k.k', 'kkk', '..k', '..k'], 5: ['kkk', 'k..', 'kk.', '..k', 'kk.'],
  6: ['.kk', 'k..', 'kk.', 'k.k', '.k.'], 7: ['kkk', '..k', '.k.', '.k.', '.k.'], 8: ['.k.', 'k.k', '.k.', 'k.k', '.k.'],
  9: ['.k.', 'k.k', '.kk', '..k', 'kk.'],
  '!': ['k', 'k', 'k', '.', 'k'], '?': ['kk.', '..k', '.k.', '...', '.k.'], '.': ['.', '.', '.', '.', 'k'],
  ',': ['.', '.', '.', 'k', 'k'], "'": ['k', 'k', '.', '.', '.'], '-': ['...', '...', 'kkk', '...', '...'],
  '=': ['...', 'kkk', '...', 'kkk', '...'], '+': ['...', '.k.', 'kkk', '.k.', '...'], ':': ['.', 'k', '.', 'k', '.'],
  '/': ['..k', '..k', '.k.', 'k..', 'k..'], '&': ['.k.', 'k.k', '.k.', 'k.k', '.kk'], ' ': ['..', '..', '..', '..', '..'],
};

function wrap(text, maxPx) {
  const width = (s) => [...s].reduce((w, ch) => w + (GL[ch]?.[0].length ?? 3) + 1, -1) * FONT_PX;
  const lines = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (width(next) <= maxPx || !cur) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return { lines, width };
}

/* --------------------------------------------------------------- raster */
const INK = '#FFFFFF';
const INK_EDGE = '#1E1B18';

function rasterize(stage, caption) {
  // die-cut: a white border two cells wide around everything that's drawn
  const px = new Array(W * H).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const filled = (x, y) => x >= 0 && y >= 0 && x < SW && y < SH && stage[y][x];
  for (let y = 0; y < SH; y++)
    for (let x = 0; x < SW; x++) {
      let c = stage[y][x];
      if (!c) {
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4 && filled(x + dx, y + dy)) { near = true; break; }
        if (!near) continue;
        c = '#FFFFFF';
      }
      for (let yy = 0; yy < CELL; yy++) for (let xx = 0; xx < CELL; xx++) set(x * CELL + xx, y * CELL + yy, c);
    }
  for (let y = 0; y < SH; y++)
    for (let x = 0; x < SW; x++) {
      const c = stage.bare?.[y][x];
      if (c && !stage[y][x]) for (let yy = 0; yy < CELL; yy++) for (let xx = 0; xx < CELL; xx++) set(x * CELL + xx, y * CELL + yy, c);
    }

  // caption: white pixel type with a dark one-pixel outline, centred in the band
  if (caption) {
    const { lines, width } = wrap(caption.toUpperCase(), W - 24);
    const lineH = 5 * FONT_PX;
    const gap = 3 * FONT_PX;
    const blockH = lines.length * lineH + (lines.length - 1) * gap;
    let y0 = SH * CELL + Math.round((CAP_H * CELL - blockH) / 2) - 2;
    const text = new Set();
    for (const ln of lines) {
      let x0 = Math.round((W - width(ln)) / 2);
      for (const ch of ln) {
        const gl = GL[ch] || GL['?'];
        for (let r = 0; r < 5; r++) for (let c = 0; c < gl[r].length; c++) if (gl[r][c] === 'k') text.add(`${x0 / FONT_PX + c},${y0 / FONT_PX + r}`);
        x0 += (gl[0].length + 1) * FONT_PX;
      }
      y0 += lineH + gap;
    }
    const paint = (fx, fy, col) => { for (let yy = 0; yy < FONT_PX; yy++) for (let xx = 0; xx < FONT_PX; xx++) set(fx * FONT_PX + xx, fy * FONT_PX + yy, col); };
    for (const k of text) {
      const [fx, fy] = k.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!text.has(`${fx + dx},${fy + dy}`)) paint(fx + dx, fy + dy, INK_EDGE);
    }
    for (const k of text) { const [fx, fy] = k.split(',').map(Number); paint(fx, fy, INK); }
  }
  return px;
}

/* ------------------------------------------------------------ encoding */
const BG = '#181716'; // the site's background

function encode(frames, delay) {
  const colors = new Map([[BG, 0]]);
  const palette = [[0x18, 0x17, 0x16]]; // index 0 = background (also the logical-screen background colour)
  const idx = frames.map((px) => {
    const out = new Uint8Array(W * H);
    for (let i = 0; i < px.length; i++) {
      const c = px[i] || BG;
      let k = colors.get(c);
      if (k === undefined) {
        k = palette.length;
        if (k > 255) throw new Error('more than 255 colours');
        colors.set(c, k);
        palette.push([parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
      }
      out[i] = k;
    }
    return out;
  });
  const gif = GIFEncoder();
  idx.forEach((data, i) =>
    // full opaque frames, no transparency, "do not dispose": the most widely supported GIF form
    gif.writeFrame(data, W, H, { palette, delay, transparent: false, dispose: 1, repeat: i === 0 ? 0 : undefined, first: i === 0 })
  );
  gif.finish();
  return { bytes: gif.bytes(), colors: palette.length };
}

/* ============================================================== props */
const cyc = (f, arr) => arr[((f % arr.length) + arr.length) % arr.length];
const NOTE = ['..yy', '..y.', '..y.', 'yyy.', 'yyy.'];
const NOTE2 = ['.yy', '.y.', 'yy.', 'yy.'];
const SPARK = ['.y.', 'ywy', '.y.'];
const SPARK_BIG = ['..y..', '..y..', 'yywyy', '..y..', '..y..'];
const HEART = ['r.r', 'rrr', '.r.'];
const HEART_BIG = ['rr.rr', 'rwrrr', 'rrrrr', '.rrr.', '..r..'];
const Z = ['uuu', '..u', '.u.', 'uuu'];
const ZBIG = ['UUUU', '..U.', '.U..', 'UUUU'];
const SWEAT = ['.s.', 'sss', 'sws', '.s.'];
const DROP = ['s', 's'];
const flameA = (x, y) => S(x, y, ['...r.', '..rr.', '.rnr.', 'rnynr', 'rnyyr', '.rrr.']);
const flameB = (x, y) => S(x, y, ['.r...', '.rr..', '.rnr.', 'rnynr', 'rnyyr', '.rrr.']);
const mug = (y = 11, drink = 'B') => S(1, y, ['..cccccc', `..c${drink}${drink}${drink}${drink}c`, 'cccWWWWc', 'c.cWWWWc', 'cccWWWWc', '..cWWWWc', '..cccccc']);
const steam = (f) => (f % 2 ? [F(3, 6, ['.G', 'G.', '.G']), F(6, 5, ['G.', '.G', 'G.'])] : [F(3, 6, ['G.', '.G', 'G.']), F(6, 5, ['.G', 'G.', '.G'])]);
const laptop = S(15, 14, ['.......kkkkkkk', '......kkkkkkkk', '.....kkkkkkkkk', '....kkkkkwkkkk', '...kkkkkkwwkkk', '..kkkkkkkkkkkk', '.KKKKKKKKKKKKK', 'KKKKKKKKKKKKK.', '.GGGGGGGGGGG..']);
const eyes = (lx, rx, y = 11, rows = ['k', 'k']) => [F(lx, y, rows), F(rx, y, rows)];
const mouth = (x, y, rows) => F(x, y, rows);
const confetti = (f, seed = 0) => {
  const cols = ['r', 'y', 'u', 'e', 'p', 'v'];
  return Array.from({ length: 9 }, (_, i) => {
    const x = (i * 11 + seed * 5 + 3) % 36;
    const y = ((i * 7 + f * 3 + seed) % 34) - 4;
    return F(x, y, i % 3 ? [cols[i % 6] + cols[i % 6]] : [cols[i % 6], cols[i % 6]]);
  });
};
const rays = (cx, cy, on) => (on ? [F(cx - 4, cy, ['yy']), F(cx + 3, cy, ['yy']), F(cx - 3, cy - 3, ['y.', '.y']), F(cx + 2, cy - 3, ['.y', 'y.'])] : []);

/* ============================================================ the 50 */
const G = [];
const gif = (id, title, tags, n, delay, scene) => G.push({ id, title, tags, n, delay, scene });

// 1
gif('vibing', 'Vibing', 'music headphones vibe chill', 8, 120, (f) => ({
  dy: f % 2, expr: 'content', hat: 'headphones', r: f % 4 < 2 ? 'down' : 'out',
  fg: [F(29, 8 - (f % 4) * 2, NOTE), F(3, 8 - ((f + 2) % 4) * 2, NOTE2)], cap: 'Vibing',
}));
// 2
gif('ship-it', 'Ship it', 'ship deploy rocket launch release', 10, 100, (f) => {
  const y = f < 3 ? 12 : 12 - (f - 2) * 4;
  return {
    dy: f % 2 ? -1 : 0, expr: 'star', l: f % 2 ? 'up' : 'down', r: f % 2 ? 'down' : 'up',
    fg: [S(28, y, ['..r..', '.rrr.', '.WWW.', 'WWuWW', 'WusuW', 'WWuWW', 'WWWWW', 'rWWWr', 'r.G.r']), F(29, y + 9, f % 2 ? ['nyn', '.y.'] : ['yny', 'y.y']), f >= 3 && F(27, 22, ['G.G.G', '.GGG.'])].filter(Boolean),
    cap: 'Ship it',
  };
});
// 3
gif('this-is-fine', 'This is fine', 'fine fire chaos incident oncall', 8, 160, (f) => ({
  expr: 'content', att: [mug(f % 4 === 3 ? 10 : 11), steam(f)],
  fg: [f % 2 ? flameA(28, 13) : flameB(28, 13), f % 2 ? flameB(31, 16) : flameA(31, 16), f % 2 ? flameA(26, 19) : flameB(26, 19), f % 2 ? flameB(1, 20) : flameA(1, 20)],
  cap: 'This is fine',
}));
// 4
gif('debugging', 'Debugging', 'debug bug magnifier detective', 8, 140, (f) => {
  const mx = cyc(f, [26, 27, 28, 27, 26, 25, 24, 25]);
  const bx = 1 + ((f * 2) % 8);
  return {
    expr: 'classic', hat: 'detective', r: 'out',
    fg: [S(mx, 5, ['..ggggg..', '.gsssssg.', 'gsswssssg', 'gswsssssg', 'gsssssssg', '.gsssssg.', '..ggggg..']), S(mx + 3, 12, ['bb', 'bb']),
      S(bx, 25, f % 2 ? ['k.k.k', '.rrr.', 'rkrkr'] : ['.k.k.', 'krrrk', 'rkrkr'])],
    cap: 'Debugging',
  };
});
// 5
gif('lgtm', 'LGTM', 'lgtm looks good review approve pr', 6, 140, (f) => ({
  dy: cyc(f, [0, -1, -2, -1, 0, 0]), expr: 'happy', att: [SIGN('LGTM', 'l')],
  fg: [f % 2 ? F(29, 2, SPARK_BIG) : F(31, 4, SPARK), f % 2 ? F(3, 5, SPARK) : F(2, 2, SPARK_BIG)], cap: 'Looks good to me',
}));
// 6
gif('coding-3am', 'Coding at 3am', 'coding typing laptop late night tired', 6, 80, (f) => ({
  expr: 'none', l: f % 2 ? 'out' : 'down', r: f % 2 ? 'down' : 'out',
  att: [laptop, eyes(14, 21, 11, ['kk']), F(27, 6, SWEAT)],
  fg: [F(cyc(f, [16, 22, 19, 25, 17, 23]), cyc(f, [12, 13, 12, 13, 12, 13]), ['y'])], cap: 'Coding at 3am',
}));
// 7
gif('coffee-first', 'Coffee first', 'coffee morning tired caffeine', 10, 150, (f) => {
  const awake = f >= 6;
  return {
    dy: f < 4 ? 1 : awake ? cyc(f, [0, -1]) : 0, expr: awake ? 'star' : 'sleepy', l: f === 4 || f === 5 ? 'up' : 'down',
    att: [mug(f === 4 || f === 5 ? 6 : 11), steam(f), awake && F(28, 3, f % 2 ? SPARK_BIG : SPARK)].filter(Boolean),
    cap: awake ? 'Ready!' : 'Coffee first',
  };
});
// 8
gif('dance-break', 'Dance break', 'dance party groove fun', 8, 110, (f) => ({
  dx: cyc(f, [-1, 0, 1, 0]), dy: cyc(f, [0, -1]), expr: 'grin', l: f % 2 ? 'up' : 'out', r: f % 2 ? 'out' : 'up', legs: f % 2 ? 'stepA' : 'stepB',
  fg: [F(30, 4 - (f % 3), NOTE), F(2, 6 - ((f + 1) % 3), NOTE2)], cap: 'Dance break',
}));
// 9
gif('hello', 'Hello', 'hello hi wave greeting welcome', 6, 130, (f) => ({
  dy: f === 2 ? -1 : 0, expr: f === 5 ? 'content' : 'happy', r: f % 2 ? 'up' : 'out',
  fg: [f % 2 && F(29, 4, ['.k', 'k.', '..', 'kk'])].filter(Boolean), cap: 'Hi there!',
}));
// 10
gif('do-not-disturb', 'Do not disturb', 'sleep sleeping nap tired zzz night', 10, 200, (f) => ({
  dy: f % 4 < 2 ? 0 : 1, expr: 'sleepy', hat: 'nightcap', legs: 'tuck',
  fg: [F(27, 7 - (f % 5), Z), F(31, 4 - ((f + 2) % 5), ZBIG), F(25, 2 - ((f + 4) % 5) + 4, Z)], cap: 'Do not disturb',
}));
// 11
gif('worked-locally', 'It worked locally', 'cry crying sad tears bug works on my machine', 8, 140, (f) => ({
  expr: 'teary', att: [F(14, 14 + (f % 4) * 2, DROP), F(21, 14 + ((f + 2) % 4) * 2, DROP)],
  fg: [F(10, 24, ['ss' + 's'.repeat(f % 4)]), F(22, 24, ['s'.repeat((f + 2) % 4) + 'ss'])], cap: 'It worked locally',
}));
// 12
gif('pushed-to-main', 'Who pushed to main', 'angry mad rage grumpy git main', 6, 70, (f) => ({
  dx: f % 2 ? 1 : -1, expr: 'grumpy', l: 'out', r: 'out',
  fg: [F(27, 2, f % 2 ? ['rr.rr', 'r...r', '.....', 'r...r', 'rr.rr'] : ['r.r', '...', 'r.r']), F(f % 2 ? 13 : 20, 3, ['.G', 'G.', '.G']), F(f % 2 ? 20 : 13, 2, ['G.', '.G'])],
  cap: 'Who pushed to main?',
}));
// 13
gif('we-shipped', 'We shipped', 'party celebrate confetti launch woohoo', 8, 120, (f) => ({
  dy: cyc(f, [0, -1, -2, -1]), expr: 'grin', hat: 'party', l: f % 2 ? 'up' : 'down', r: f % 2 ? 'down' : 'up', fg: confetti(f), cap: 'We shipped!',
}));
// 14
gif('thinking', 'Thinking', 'thinking hmm pondering wondering', 8, 200, (f) => {
  const dots = Math.min(3, Math.floor(f / 2));
  return {
    expr: 'none', r: 'up',
    att: [eyes(15, 22, 10)],
    fg: [S(25, 0, ['..GGGGGGG..', '.GWWWWWWWG.', 'GWWWWWWWWWG', 'GWWWWWWWWWG', '.GWWWWWWWG.', '..GGGGGGG..']), F(24, 7, ['GG']), F(22, 8, ['G']),
      ...Array.from({ length: dots }, (_, i) => F(27 + i * 2, 2, ['k']))],
    cap: 'Hmmmm',
  };
});
// 15
gif('eureka', 'Eureka', 'idea lightbulb eureka brainstorm genius', 8, 140, (f) => {
  const on = f >= 3 && f !== 4;
  return {
    dy: on && f % 2 ? -1 : 0, expr: on ? 'star' : 'classic', r: on ? 'up' : 'down',
    fg: [S(15, 0, on ? ['.yyyy.', 'yyyyyy', 'ywyyyy', 'yyyyyy', '.yyyy.', '.gggg.'] : ['.GGGG.', 'GGGGGG', 'GWGGGG', 'GGGGGG', '.GGGG.', '.gggg.']), ...rays(18, 3, on && f % 2 === 1), ...rays(18, 2, on && f % 2 === 0)],
    cap: 'Eureka!',
  };
});
// 16
gif('mind-blown', 'Mind blown', 'mind blown shocked wow omg explode', 8, 110, (f) => {
  const r = f % 4;
  const bits = [[-1, -1], [1, -1], [0, -1], [-1, 0], [1, 0]].map(([ax, ay], i) => F(17 + ax * (2 + r * 3), 4 + ay * (1 + r * 2), [cyc(i, ['yy', 'nn', 'rr', 'yy', 'nn'])]));
  return { dx: f % 2 ? 1 : 0, expr: 'shocked', l: 'up', r: 'up', fg: [...bits, r > 1 && F(14, 1, ['.G.G.G.', 'G.G.G.G'])].filter(Boolean), cap: 'Mind = blown' };
});
// 17
gif('loading', 'Loading', 'loading wait progress slow buffering', 10, 150, (f) => {
  const fill = Math.round((f / 9) * 14);
  return {
    expr: 'classic',
    att: [S(10, 17, ['GGGGGGGGGGGGGGGG', 'G' + 'e'.repeat(fill) + 'W'.repeat(14 - fill) + 'G', 'G' + 'e'.repeat(fill) + 'W'.repeat(14 - fill) + 'G', 'GGGGGGGGGGGGGGGG'])],
    cap: 'Loading' + '.'.repeat(f % 4),
  };
});
// 18
gif('compiling', 'Compiling', 'compiling build waiting gear', 8, 120, (f) => ({
  expr: 'dizzy', fg: [S(14, 0, f % 2 ? ['..g.g..', '.ggggg.', 'ggg.ggg', '.g...g.', 'ggg.ggg', '.ggggg.', '..g.g..'] : ['.g...g.', 'ggggggg', '.gg.gg.', '.g...g.', '.gg.gg.', 'ggggggg', '.g...g.']), F(27, 6, SWEAT)],
  cap: 'Compiling...',
}));
// 19
gif('rubber-duck', 'Explaining to the duck', 'rubber duck debugging explain talk', 6, 160, (f) => ({
  expr: 'happy', att: [mouth(17, 15, f % 2 ? ['kk', 'kk'] : ['kk'])],
  fg: [S(1, 13, ['...yyy..', f % 2 ? '..yykyn.' : '..yykynn', '...yyy..', 'yyyyyyy.', 'yyyyyyy.', '.yyyyy..']), f % 3 === 2 && F(4, 7, ['kk.', '..k', '.k.', '...', '.k.'])].filter(Boolean),
  cap: 'Explaining it to the duck',
}));
// 20
gif('merge-conflict', 'Merge conflict', 'merge conflict git branch crash', 8, 90, (f) => {
  const p = Math.min(f, 4);
  const hit = f >= 4;
  return {
    dx: hit ? cyc(f, [1, -1]) : 0, expr: hit ? 'dizzy' : 'shocked',
    fg: [F(1 + p * 3, 3, ['u...', 'uuuu', 'u...'].map((r) => r.split('').reverse().join(''))), F(28 - p * 3, 3, ['..r', 'rrr', '..r'].map((r) => r.split('').reverse().join(''))),
      hit && F(14, 0, f % 2 ? ['y.y.y', '.yyy.', 'yyWyy', '.yyy.', 'y.y.y'] : ['..y..', '.y.y.', 'y.W.y', '.y.y.', '..y..'])].filter(Boolean),
    cap: 'Merge conflict',
  };
});
// 21
gif('not-found', '404 not found', '404 not found lost missing where', 8, 160, (f) => {
  const look = cyc(f, [-1, -1, 0, 1, 1, 0, 0, 0]);
  return { expr: 'none', att: [eyes(14 + look, 21 + look)], fg: [f % 4 < 2 && F(28, 1, ['.kkk.', 'k...k', '...k.', '..k..', '.....', '..k..'])].filter(Boolean), cap: '404 not found' };
});
// 22
gif('bug-squashed', 'Bug squashed', 'bug squash fixed stomp jump', 10, 110, (f) => {
  const jump = [0, 0, 0, -3, -5, -4, -1, 0, 0, 0][f];
  const bx = Math.max(17, 31 - f * 3);
  const squashed = f >= 6;
  return {
    dy: jump, expr: squashed ? 'grin' : 'grumpy', legs: jump < 0 ? 'tuck' : 'stand', l: jump < 0 ? 'up' : 'down', r: jump < 0 ? 'up' : 'down',
    bg: [squashed ? F(13, 24, ['g.ggggg.g', '.ggrrrgg.']) : S(bx, 23, f % 2 ? ['k.k.k', '.rrr.', 'rkrkr'] : ['.k.k.', 'krrrk', 'rkrkr'])],
    fg: [squashed && f < 9 && F(9, 21, ['y.......y']), squashed && f < 9 && F(26, 21, ['y'])].filter(Boolean),
    cap: squashed ? 'Bug squashed' : 'Found a bug',
  };
});
// 23
gif('pizza-time', 'Pizza time', 'pizza food lunch hungry eat', 8, 150, (f) => {
  const rows = ['CCCCCCCC', 'yyryyyry', '.yyyyry.', '.ryyyyy.', '..yyry..', '..yyyy..', '...yy...'];
  const bite = Math.min(5, Math.floor(f / 1.5));
  return {
    expr: f % 2 ? 'content' : 'happy', l: 'up',
    att: [S(1, 5 + bite, rows.slice(0, 7 - bite).map((r, i) => (i === rows.length - bite - 1 && bite ? r.replace(/y/, '.') : r))), mouth(17, 15, f % 2 ? ['kk'] : ['k..k', '.kk.'])],
    cap: 'Pizza time',
  };
});
// 24
gif('deploy-friday', 'Deploy on Friday', 'deploy friday nervous scared risky sweat', 6, 80, (f) => ({
  dx: f % 2 ? 1 : 0, expr: 'none', att: [eyes(14, 21, 10, ['kk', 'kk']), SIGN('FRI?', 'p')],
  fg: [F(27, 4 + (f % 3) * 2, SWEAT), F(7, 6 + ((f + 1) % 3) * 2, ['.s.', 'sss', '.s.'])], cap: 'Deploy on a Friday?',
}));
// 25
gif('brb', 'BRB', 'brb be right back away walking leaving', 12, 90, (f) => ({
  dx: -18 + f * 3, expr: 'happy', legs: f % 2 ? 'stepA' : 'stepB', l: f % 2 ? 'out' : 'down', r: f % 2 ? 'down' : 'out', cap: 'BRB',
}));
// 26
gif('inner-peace', 'Inner peace', 'zen calm meditate peace mindful relax', 8, 180, (f) => ({
  dy: cyc(f, [0, -1, -2, -2, -1, 0, 0, 0]), expr: 'content', hat: 'halo', legs: 'tuck', l: 'out', r: 'out',
  fg: [F(cyc(f, [3, 30, 5, 28]), cyc(f, [6, 4, 14, 12]), SPARK), F(cyc(f, [30, 4, 28, 6]), cyc(f, [14, 12, 5, 7]), ['y'])], cap: 'Inner peace',
}));
// 27
gif('love-this', 'Love this', 'love heart crush adore cute', 8, 140, (f) => ({
  dx: cyc(f, [0, 0, 1, 1, 0, 0, -1, -1]), expr: 'love', att: [F(12, 14, ['pp']), F(22, 14, ['pp'])],
  fg: [F(28, 10 - (f % 4) * 3, HEART_BIG), F(3, 12 - ((f + 2) % 4) * 3, HEART), F(31, 14 - ((f + 1) % 4) * 3, HEART)], cap: 'Love this',
}));
// 28
gif('wow', 'Wow', 'wow amazing starstruck impressed stars', 6, 110, (f) => ({
  dy: cyc(f, [0, -2, 0]), expr: 'star', l: 'up', r: 'up',
  fg: f % 2 ? [F(28, 1, ['..y..', '.yyy.', 'yywyy', '.yyy.', '.y.y.']), F(4, 4, SPARK)] : [F(3, 1, ['..y..', '.yyy.', 'yywyy', '.yyy.', '.y.y.']), F(30, 5, SPARK)], cap: 'Wow',
}));
// 29
gif('good-morning', 'Good morning', 'gm good morning sunrise wake up hello', 10, 170, (f) => {
  const sy = Math.max(0, 14 - f * 2);
  const up = f >= 5;
  return {
    expr: up ? 'happy' : 'sleepy', l: up ? 'up' : 'down', r: up ? 'up' : 'down', att: [!up && mouth(17, 15, f % 2 ? ['kk', 'kk'] : ['kk'])].filter(Boolean),
    bg: [S(27, sy, ['.yyyy.', 'yyyyyy', 'yywyyy', 'yyyyyy', '.yyyy.']), up && F(25, sy + 1, ['y']), up && F(34, sy + 2, ['y']), up && F(29, sy - 2, ['y.y'])].filter(Boolean),
    cap: 'Good morning',
  };
});
// 30
gif('good-night', 'Good night', 'gn good night sleep bedtime moon', 8, 220, (f) => ({
  expr: 'sleepy', hat: 'nightcap', att: [f >= 2 && f <= 4 && mouth(17, 15, ['kk', 'kk'])].filter(Boolean),
  bg: [S(1, 1, ['.yyy.', 'yy...', 'yy...', 'yy...', '.yyy.']), F(f % 2 ? 7 : 30, 3, SPARK), F(f % 2 ? 31 : 6, 9, ['y'])], cap: 'Good night',
}));
// 31
gif('approved', 'Approved', 'approved thumbs up yes ok +1 agree', 6, 130, (f) => ({
  dy: cyc(f, [0, -1, 0]), expr: 'happy', r: 'up',
  att: [S(23, cyc(f, [0, -1, 0]), ['..eeee..', '.eeeeee.', 'eeeeeeWe', 'eeeeeWWe', 'eWeeWWee', 'eWWWWeee', '.eWWeee.', '..eeee..'])],
  fg: [F(f % 2 ? 4 : 2, f % 2 ? 3 : 6, SPARK_BIG)], cap: 'Approved',
}));
// 32
gif('nope', 'Nope', 'no nope never refuse decline', 6, 90, (f) => ({
  dx: cyc(f, [-1, 1, -1, 1, 0, 0]), expr: 'grumpy', att: [SIGN('NO', 'p')], cap: 'Nope',
}));
// 33
gif('deal-with-it', 'Deal with it', 'cool sunglasses deal with it swag', 10, 130, (f) => {
  const gy = Math.min(11, -2 + f * 3);
  const on = gy >= 11;
  return {
    expr: on ? 'none' : 'classic', att: [F(12, gy, ['kkkkkkkkkkkk', 'kKwkk..kKwkk', '.kkk....kkk.'])],
    fg: [on && F(28, 3, f % 2 ? SPARK_BIG : SPARK)].filter(Boolean), cap: 'Deal with it',
  };
});
// 34
gif('tokens-go-brrr', 'Tokens go brrr', 'tokens ai claude fast output brrr', 8, 90, (f) => ({
  dx: f % 2, expr: 'star', r: 'out',
  fg: Array.from({ length: 6 }, (_, i) => F(29 + ((f * 2 + i * 3) % 8), 6 + i * 3, [i % 2 ? 'oo' : 'yy', i % 2 ? 'oo' : 'yy'])), cap: 'Tokens go brrr',
}));
// 35
gif('could-be-an-email', 'This could be an email', 'meeting email boring calendar dizzy', 8, 150, (f) => {
  const ang = (f / 8) * Math.PI * 2;
  return {
    expr: 'dizzy', att: [S(26, 9, ['rkrrrkr', 'rrrrrrr', 'GWWWWWG', 'GWkWkWG', 'GWWWWWG', 'GGGGGGG'])],
    fg: [0, 1, 2].map((i) => F(Math.round(17 + Math.cos(ang + i * 2.1) * 9), Math.round(5 + Math.sin(ang + i * 2.1) * 2), ['y'])), cap: 'This could be an email',
  };
});
// 36
gif('one-more-game', 'One more game', 'gaming games controller play gamer', 6, 90, (f) => ({
  dx: cyc(f, [0, 1, 0, -1, 0, 0]), expr: 'none', att: [eyes(14, 21, 11, ['kk']), S(13, 14, ['.KKKKKKKK.', `KKgKKKK${f % 2 ? 'r' : 'K'}KK`, `KgggKK${f % 3 ? 'u' : 'K'}K${f % 2 ? 'K' : 'y'}K`, `KKgKKKK${f % 2 ? 'e' : 'K'}KK`, '.KK....KK.'])],
  cap: 'One more game',
}));
// 37
gif('gains', 'Gains', 'gym workout fitness strong lift gains', 8, 130, (f) => {
  const up = f % 4 < 2;
  return {
    expr: 'grumpy', r: up ? 'up' : 'out',
    att: [up ? S(23, 3, ['kk....kk', 'kkggggkk', 'kk....kk']) : S(28, 12, ['kk', 'kk', 'gg', 'gg', 'kk', 'kk'])],
    fg: [F(cyc(f, [7, 6, 5, 6]), 6 + (f % 4), SWEAT)], cap: 'Gains',
  };
});
// 38
gif('nom-nom', 'Nom nom', 'cookie snack eating hungry nom', 8, 130, (f) => {
  const bite = Math.floor(f / 2);
  const cookie = ['..CCCC..', '.CCbCCC.', 'CCCCCbCC', 'CbCCCCCC', 'CCCCbCCC', '.CCCCCC.', '..CCCC..'].map((r) => r.slice(0, 8 - bite * 2).padEnd(8, '.'));
  return {
    expr: 'happy', l: 'up', att: [S(2, 7, cookie), mouth(17, 15, f % 2 ? ['kk'] : ['kkk', '.k.'])],
    fg: [F(3 + (f % 3), 20 + (f % 2), ['C']), F(6, 22 - (f % 2), ['C'])], cap: 'Nom nom',
  };
});
// 39
gif('fishing-for-bugs', 'Fishing for bugs', 'fishing bugs patience weekend relax', 10, 160, (f) => {
  const bite = f >= 7;
  const by = bite ? 19 : cyc(f, [18, 19]);
  return {
    expr: bite ? 'shocked' : 'content', r: 'up',
    fg: [Ln(26, 7, 33, 2, 'b'), Ln(33, 2, 33, by, 'G'), F(33, by, ['r']), bite && S(30, 13 - (f - 7) * 2, ['k.k.k', '.rrr.', 'rkrkr']), bite && F(28, 2, ['rr', 'rr', '..', 'rr'])].filter(Boolean),
    cap: bite ? 'Got one!' : 'Fishing for bugs',
  };
});
// 40
gif('rainy-day', 'Rainy day', 'rain rainy umbrella weather cozy', 8, 110, (f) => ({
  expr: 'content', r: 'up',
  att: [S(14, 0, ['.....uuuu.....', '...uuuuuuuu...', '.uuuuuuuuuuuu.', 'uuuuuuuuuuuuuu', 'U...U....U...U']), Ln(25, 5, 25, 8, 'k')],
  bg: Array.from({ length: 8 }, (_, i) => F((i * 5 + 1) % 36, ((i * 7 + f * 4) % 30) - 2, DROP)), cap: 'Rainy day',
}));
// 41
gif('so-cold', 'So cold', 'cold winter snow freezing brrr shiver', 6, 80, (f) => ({
  dx: f % 2 ? 1 : -1, expr: 'none', hat: 'beanie',
  att: [eyes(14, 21, 11, ['kk']), S(11, 16, ['rrrrrrrrrrrrrr']), S(21, 17, ['rr', 'rr']), mouth(16, 14, f % 2 ? ['kWkW'] : ['WkWk'])],
  fg: Array.from({ length: 6 }, (_, i) => F((i * 7 + 2) % 36, ((i * 9 + f * 2) % 28) - 1, i % 2 ? ['s'] : ['.s.', 'sws', '.s.'])), cap: 'So cold',
}));
// 42
gif('happy-new-year', 'Happy new year', 'new year fireworks celebrate party', 10, 140, (f) => {
  const burst = (cx, cy, r, c) => (r <= 0 ? [] : [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([dx, dy]) => B(cx + dx * r * 2, cy + dy * r * 2, [c])));
  return {
    expr: 'star', hat: 'party', l: 'up', r: f % 2 ? 'up' : 'down',
    bg: [...burst(5, 4, f % 5, 'p'), ...burst(30, 5, (f + 2) % 5, 'y'), ...burst(30, 18, (f + 4) % 5 - 1, 'u')], cap: 'Happy new year',
  };
});
// 43
gif('happy-birthday', 'Happy birthday', 'birthday hbd cake candles party', 8, 140, (f) => ({
  expr: 'grin',
  att: [S(12, 15, ['pppppppppppp', 'WWWWWWWWWWWW', 'pWWpWWpWWpWW', 'WWWWWWWWWWWW', 'GGGGGGGGGGGG']), F(15, 14, ['u']), F(20, 14, ['r']), F(15, 13 - (f % 2), ['y']), F(20, 12 + (f % 2), ['y'])],
  fg: confetti(f, 2), cap: 'Happy birthday',
}));
// 44
gif('for-you', 'For you', 'gift present for you surprise love', 8, 140, (f) => ({
  expr: 'blush', att: [S(13 + (f < 4 ? cyc(f, [1, -1]) : 0), 15, ['..yy..yy..', '...yyyy...', 'eeeeyyeeee', 'eeeeyyeeee', 'yyyyyyyyyy', 'eeeeyyeeee', 'eeeeyyeeee'])],
  fg: f >= 4 ? [F(27, 9 - (f - 4) * 2, HEART_BIG), F(4, 10 - (f - 4) * 2, HEART)] : [], cap: 'For you',
}));
// 45
gif('it-just-works', 'It just works', 'magic wizard spell it just works', 8, 120, (f) => {
  const s = f % 3;
  return {
    expr: 'star', hat: 'wizard', r: 'up',
    fg: [Ln(27, 6, 29, 2, 'k'), s === 0 ? F(29, 0, ['y']) : s === 1 ? F(28, -1, ['.y.', 'ywy', '.y.']) : F(27, -2, ['..y..', '.y.y.', 'y.w.y', '.y.y.', '..y..']), F(cyc(f, [3, 5, 2, 4]), cyc(f, [4, 9, 13, 7]), SPARK)],
    cap: 'It just works',
  };
});
// 46
gif('rolling-out', 'Rolling out', 'skateboard skate rolling leaving cool', 12, 100, (f) => {
  const p = f < 6 ? f : 12 - f;
  const dir = f < 6 ? 1 : -1;
  return {
    dx: -6 + p * 2, expr: 'cool', legs: 'tuck',
    att: [S(10, 21, ['.bbbbbbbbbbbbbb.', '..gg........gg..'])],
    fg: [B(dir > 0 ? 1 : 31, 14, ['GGG']), B(dir > 0 ? 3 : 29, 17, ['GG'])], cap: 'Rolling out',
  };
});
// 47
gif('yippee', 'Yippee', 'yippee jump happy excited yay', 8, 90, (f) => {
  const dy = [1, 0, -3, -5, -6, -5, -3, 0][f];
  return {
    dy, expr: dy <= -5 ? 'star' : 'grin', legs: dy < 0 ? 'tuck' : 'stand', l: dy < 0 ? 'up' : 'down', r: dy < 0 ? 'up' : 'down',
    fg: dy <= -5 ? confetti(f, 4).slice(0, 5) : [], cap: 'Yippee!',
  };
});
// 48
gif('running-late', 'Running late', 'late running hurry rush stress', 6, 70, (f) => ({
  dy: f % 2 ? -1 : 0, expr: 'shocked', legs: f % 2 ? 'stepA' : 'stepB', l: f % 2 ? 'out' : 'down', r: f % 2 ? 'down' : 'out',
  fg: [B(0, 12 + (f % 2), ['GGGG']), B(2, 16 - (f % 2), ['GGG']), B(1, 20, ['GGGG']), F(28 + (f % 3), 6, SWEAT)], cap: 'Running late',
}));
// 49
gif('lol', 'LOL', 'lol laugh funny haha lmao', 6, 100, (f) => ({
  dx: cyc(f, [0, 1, 0, -1, 0, 0]), dy: f % 2 ? -1 : 0, expr: 'none',
  att: [F(13, 11, ['k.k', '.k.']), F(20, 11, ['k.k', '.k.']), mouth(16, 15, ['kkkk', '.rr.']), F(12, 13 + (f % 2), ['s']), F(23, 13 + ((f + 1) % 2), ['s'])],
  fg: [F(f % 2 ? 28 : 2, 3, ['k.k.kkk', 'kkk.k.k', 'k.k.kkk', 'k.k.k.k'].map((r) => r.replace(/k/g, 'n'))), F(f % 2 ? 3 : 27, 9, ['k.k.kkk', 'kkk.k.k', 'k.k.kkk', 'k.k.k.k'].map((r) => r.replace(/k/g, 'y')))],
  cap: 'LOL',
}));
// 50
gif('flexing-claude-pro', 'Flexing Claude Pro', 'claude pro flex crown rich king', 10, 120, (f) => ({
  dy: cyc(f, [0, -1, -2, -1, 0]), expr: 'star', hat: 'crown', l: f % 2 ? 'up' : 'out', r: f % 2 ? 'out' : 'up',
  fg: [F(cyc(f, [2, 30, 4, 28, 1]), cyc(f, [3, 6, 12, 2, 9]), SPARK_BIG), F(cyc(f, [30, 3, 29, 5, 31]), cyc(f, [12, 2, 5, 14, 4]), SPARK), F(cyc(f, [6, 26, 8, 32, 27]), cyc(f, [9, 16, 1, 10, 15]), ['y'])],
  cap: 'Flexing Claude Pro',
}));


/* ===================================================== link previews
 * A raw .gif URL has no title or preview image, so chat apps show a bare
 * domain card. Each GIF also gets a share page with Open Graph tags and a
 * 1200x630 preview, so a pasted link shows the sticker big, and opening it
 * shows the GIF animated with a one-tap "Send" (the real file, via the share
 * sheet) — which is how an animated GIF actually reaches WhatsApp.
 */
const PW = 1200;
const PH = 630;
function preview(px) {
  const data = new Uint8Array(PW * PH * 4);
  const bg = [0x18, 0x17, 0x16];
  for (let i = 0; i < PW * PH; i++) data.set([...bg, 255], i * 4);
  const scale = 1.4; // 352x416 → 493x582, centred
  const w = Math.round(W * scale);
  const h = Math.round(H * scale);
  const ox = Math.round((PW - w) / 2);
  const oy = Math.round((PH - h) / 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = px[Math.floor(y / scale) * W + Math.floor(x / scale)];
      if (!c) continue;
      const i = ((oy + y) * PW + ox + x) * 4;
      data[i] = parseInt(c.slice(1, 3), 16);
      data[i + 1] = parseInt(c.slice(3, 5), 16);
      data[i + 2] = parseInt(c.slice(5, 7), 16);
    }
  return encodePNG({ width: PW, height: PH, data });
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function sharePage(g, caption) {
  const url = `${SITE}/g/${g.id}/`;
  const gif = `/gifs/${g.id}.gif`;
  const img = `${SITE}/gifs/preview/${g.id}.png`;
  const title = `${g.title} · Claudie GIF`;
  const desc = `“${caption}” — an animated Claudie GIF. Tap to send it in WhatsApp, Telegram or anywhere.`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta name="theme-color" content="#181716">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Claudie">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:secure_url" content="${img}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="${PW}">
<meta property="og:image:height" content="${PH}">
<meta property="og:image:alt" content="${esc(`Claudie, the Claude mascot: ${caption}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@RachitThakur146">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
<style>
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{background:#181716;color:#f3efe9;font:15px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;display:grid;place-items:center;padding:24px;-webkit-font-smoothing:antialiased}
main{display:grid;justify-items:center;gap:18px;text-align:center;width:min(420px,100%)}
img{width:min(352px,82vw);height:auto;image-rendering:pixelated;border-radius:18px}
h1{margin:0;font-size:22px;font-weight:600;letter-spacing:-.01em}
p{margin:0;color:#a39e96;font-size:14px}
.row{display:grid;gap:10px;width:100%}
button,a.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:50px;border-radius:999px;font:600 16px/1 inherit;text-decoration:none;cursor:pointer;border:0;-webkit-tap-highlight-color:transparent;transition:transform .16s cubic-bezier(.23,1,.32,1)}
button:active,a.btn:active{transform:scale(.97)}
.send{background:linear-gradient(180deg,#fff,#e6e2dc);color:#181716}
.ghost{background:transparent;color:#f3efe9;border:1px solid #46423d}
.more{color:#a39e96;font-size:14px}.more:hover{color:#f3efe9}
.note{font-size:12.5px;color:#7b766f}
</style>
</head>
<body>
<main>
<img src="${gif}" alt="${esc(caption)}" width="352" height="416">
<h1>${esc(g.title)}</h1>
<div class="row">
<button class="send" id="send" type="button">Send this GIF</button>
<a class="btn ghost" id="dl" href="${gif}" download="claudie-${g.id}.gif">Download GIF</a>
</div>
<p class="note" id="note">Sends the animated GIF to WhatsApp, Telegram, iMessage and more.</p>
<a class="more" href="/#gifs">See all 50 Claudie GIFs →</a>
</main>
<script>
(function(){
  var send=document.getElementById('send'),note=document.getElementById('note');
  var canShare=false,file=null;
  try{canShare=!!(navigator.canShare&&navigator.canShare({files:[new File([new Blob()],'a.gif',{type:'image/gif'})]}));}catch(e){}
  if(!canShare){send.style.display='none';note.textContent='Download the GIF, then drop it into any chat. It stays animated.';return;}
  // fetch the bytes now, so the share sheet opens inside the tap
  fetch('${gif}').then(function(r){return r.blob();}).then(function(b){file=new File([b],'claudie-${g.id}.gif',{type:'image/gif'});});
  send.addEventListener('click',function(){
    if(!file){location.href='${gif}';return;}
    navigator.share({files:[file]}).catch(function(e){if(e&&e.name!=='AbortError')document.getElementById('dl').click();});
  });
})();
</script>
</body>
</html>
`;
}

/* ================================================================ build */
function build() {
  if (G.length !== 50) throw new Error(`expected 50 GIFs, have ${G.length}`);
  const ids = new Set(G.map((g) => g.id));
  if (ids.size !== G.length) throw new Error('duplicate GIF id');

  rmSync(OUT, { recursive: true, force: true });
  rmSync(PAGES, { recursive: true, force: true });
  mkdirSync(PREVIEWS, { recursive: true });
  mkdirSync(dirname(MANIFEST), { recursive: true });

  const manifest = [];
  const seen = new Map(); // first-frame fingerprint → id, to prove every GIF is different
  let total = 0;
  for (const g of G) {
    const frames = [];
    let caption = '';
    for (let f = 0; f < g.n; f++) {
      const spec = g.scene(f);
      if (f === 0) caption = spec.cap;
      frames.push(rasterize(frameCells(spec), typeof spec.cap === 'function' ? spec.cap(f) : spec.cap));
    }
    const sig = frames.map((px) => px.join('')).join('|');
    let h = 0;
    for (let i = 0; i < sig.length; i += 7) h = (h * 31 + sig.charCodeAt(i)) | 0;
    if (seen.has(h)) throw new Error(`${g.id} looks identical to ${seen.get(h)}`);
    seen.set(h, g.id);

    const { bytes, colors } = encode(frames, g.delay);
    writeFileSync(join(OUT, `${g.id}.gif`), bytes);
    writeFileSync(join(PREVIEWS, `${g.id}.png`), preview(frames[Math.floor(g.n / 2)]));
    mkdirSync(join(PAGES, g.id), { recursive: true });
    writeFileSync(join(PAGES, g.id, 'index.html'), sharePage(g, caption));
    total += bytes.length;
    manifest.push({ id: g.id, title: g.title, caption, tags: g.tags, frames: g.n, ms: g.n * g.delay, bytes: bytes.length, width: W, height: H });
    process.stdout.write(`  ${g.id.padEnd(24)} ${String(g.n).padStart(2)}f  ${(bytes.length / 1024).toFixed(1).padStart(6)} KB  ${colors} colours\n`);
  }
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
  console.log(`\n${manifest.length} GIFs, ${(total / 1024).toFixed(0)} KB total (avg ${(total / 1024 / manifest.length).toFixed(1)} KB) → public/gifs/`);
}

build();
