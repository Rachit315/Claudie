/**
 * The GIF renderer shared by scripts/build-gifs.mjs (the 50 reaction GIFs) and
 * src/christmas/build.mjs (the Christmas drop): poses, layers, captions,
 * encoding, link previews and share pages. No side effects on import.
 */
import gifenc from 'gifenc';
import { createGrid, put, sprite, line, stamp, drawFace, drawHat, drawSign, PAL, DW, DH } from '../src/stickers/engine.js';
import { encodePNG } from '../src/export/png.js';

const { GIFEncoder } = gifenc;
export const SITE = 'https://claudie.pinui.xyz';

/* ---------------------------------------------------------------- canvas */
export const CELL = 8; // px per pixel-art cell
export const SW = 44; // stage, in cells
export const SH = 42;
export const SX = 4; // where the 36x30 design grid sits on the stage
export const SY = 6;
export const CAP_H = 10; // caption band, in cells
export const W = SW * CELL; // 352
export const H = (SH + CAP_H) * CELL; // 416
export const FONT_PX = 4; // caption pixel size

/* ---------------------------------------------------------------- layers */
export const S = (x, y, rows) => ({ x, y, rows }); // shaded + outlined prop
export const F = (x, y, rows) => ({ x, y, rows, flat: true }); // flat detail
export const B = (x, y, rows) => ({ x, y, rows, flat: true, bare: true }); // flat, and no die-cut border (sparks, speed lines)
export const Ln = (x0, y0, x1, y1, c) => ({ line: [x0, y0, x1, y1, c] });
export const SIGN = (text, fill = 'W') => ({ sign: text, fill });

export function drawLayer(g, l) {
  if (!l) return;
  if (l.line) stamp(g, (L) => line(L, ...l.line), { shade: false, outline: false });
  else if (l.sign) drawSign(g, l.sign, l.fill);
  else stamp(g, (L) => sprite(L, l.x, l.y, l.rows), { shade: !l.flat, outline: !l.flat });
}

/* ------------------------------------------------------------------ body
 * drawBody from the engine, with poseable arms and legs.
 */
export function drawPose(g, { l = 'down', r = 'down', legs = 'stand' }) {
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
export const resolve = (c) => PAL[c] || c;

export function frameCells(spec) {
  const stage = Array.from({ length: SH }, () => new Array(SW).fill(null));
  const bare = Array.from({ length: SH }, () => new Array(SW).fill(null));
  const blit = (g, ox, oy, into = stage, skin = null) => {
    for (let y = 0; y < DH; y++)
      for (let x = 0; x < DW; x++) {
        if (!g[y][x]) continue;
        const sx = x + ox, sy = y + oy;
        if (sx >= 0 && sy >= 0 && sx < SW && sy < SH) into[sy][sx] = resolve(skin?.[g[y][x]] || g[y][x]);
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
  blit(g, SX + Math.round(spec.dx || 0), SY + Math.round(spec.dy || 0), stage, spec.skin);
  if (spec.fg) world(spec.fg);
  stage.bare = bare;
  return stage;
}

/* ------------------------------------------------------------ caption font */
export const GL = {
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

export function wrap(text, maxPx) {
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
export const INK = '#FFFFFF';
export const INK_EDGE = '#1E1B18';

export function rasterize(stage, caption) {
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
export const BG = '#181716'; // the site's background

export function encode(frames, delay) {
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
export const cyc = (f, arr) => arr[((f % arr.length) + arr.length) % arr.length];
export const NOTE = ['..yy', '..y.', '..y.', 'yyy.', 'yyy.'];
export const NOTE2 = ['.yy', '.y.', 'yy.', 'yy.'];
export const SPARK = ['.y.', 'ywy', '.y.'];
export const SPARK_BIG = ['..y..', '..y..', 'yywyy', '..y..', '..y..'];
export const HEART = ['r.r', 'rrr', '.r.'];
export const HEART_BIG = ['rr.rr', 'rwrrr', 'rrrrr', '.rrr.', '..r..'];
export const Z = ['uuu', '..u', '.u.', 'uuu'];
export const ZBIG = ['UUUU', '..U.', '.U..', 'UUUU'];
export const SWEAT = ['.s.', 'sss', 'sws', '.s.'];
export const DROP = ['s', 's'];
export const flameA = (x, y) => S(x, y, ['...r.', '..rr.', '.rnr.', 'rnynr', 'rnyyr', '.rrr.']);
export const flameB = (x, y) => S(x, y, ['.r...', '.rr..', '.rnr.', 'rnynr', 'rnyyr', '.rrr.']);
export const mug = (y = 11, drink = 'B') => S(1, y, ['..cccccc', `..c${drink}${drink}${drink}${drink}c`, 'cccWWWWc', 'c.cWWWWc', 'cccWWWWc', '..cWWWWc', '..cccccc']);
export const steam = (f) => (f % 2 ? [F(3, 6, ['.G', 'G.', '.G']), F(6, 5, ['G.', '.G', 'G.'])] : [F(3, 6, ['G.', '.G', 'G.']), F(6, 5, ['.G', 'G.', '.G'])]);
export const laptop = S(15, 14, ['.......kkkkkkk', '......kkkkkkkk', '.....kkkkkkkkk', '....kkkkkwkkkk', '...kkkkkkwwkkk', '..kkkkkkkkkkkk', '.KKKKKKKKKKKKK', 'KKKKKKKKKKKKK.', '.GGGGGGGGGGG..']);
export const eyes = (lx, rx, y = 11, rows = ['k', 'k']) => [F(lx, y, rows), F(rx, y, rows)];
export const mouth = (x, y, rows) => F(x, y, rows);
export const confetti = (f, seed = 0) => {
  const cols = ['r', 'y', 'u', 'e', 'p', 'v'];
  return Array.from({ length: 9 }, (_, i) => {
    const x = (i * 11 + seed * 5 + 3) % 36;
    const y = ((i * 7 + f * 3 + seed) % 34) - 4;
    return F(x, y, i % 3 ? [cols[i % 6] + cols[i % 6]] : [cols[i % 6], cols[i % 6]]);
  });
};
export const rays = (cx, cy, on) => (on ? [F(cx - 4, cy, ['yy']), F(cx + 3, cy, ['yy']), F(cx - 3, cy - 3, ['y.', '.y']), F(cx + 2, cy - 3, ['.y', 'y.'])] : []);

/* ===================================================== link previews
 * A raw .gif URL has no title or preview image, so chat apps show a bare
 * domain card. Each GIF also gets a share page with Open Graph tags and a
 * 1200x630 preview, so a pasted link shows the sticker big, and opening it
 * shows the GIF animated with a one-tap "Send" (the real file, via the share
 * sheet) — which is how an animated GIF actually reaches WhatsApp.
 */
export const PW = 1200;
export const PH = 630;
export function preview(px, bg = [0x18, 0x17, 0x16]) {
  const data = new Uint8Array(PW * PH * 4);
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

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function sharePage(g, caption, { root = '', all = '/#gifs', allLabel = 'See all 50 Claudie GIFs →' } = {}) {
  const url = `${SITE}${root}/g/${g.id}/`;
  const gif = `${root}/gifs/${g.id}.gif`;
  const img = `${SITE}${root}/gifs/preview/${g.id}.png`;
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
<a class="more" href="${all}">${allLabel}</a>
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
