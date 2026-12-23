/** The Christmas Drop launch video. Every frame is a pure function of time, so
 *  it renders identically in any order. Cuts sit on the bars of the track. */
const W = 1920, H = 1080, FPS = 60, DUR = 20;
const BEAT = 60 / 158.5, bar = (b, q = 0) => (b * 4 + q) * BEAT;
const T = { gift: bar(2), blast: bar(4), title: bar(4, 2), heroes: bar(6), wall: bar(8), all: bar(9), click: bar(9, 2), chat: bar(10), end: bar(11), hit: bar(12) };

/* ---------------------------------------------------------------- maths */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const outC = (x) => 1 - (1 - x) ** 3, outQ = (x) => 1 - (1 - x) ** 5, inC = (x) => x ** 3;
const io = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const back = (x, s = 1.9) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
const spring = (t, f = 3.2, d = 7) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(2 * Math.PI * f * t)); // damped, settles on 1
const rnd = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };

/* --------------------------------------------------------------- assets */
const A = await (await fetch('atlas.json')).json();
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
for (const s of A.scenes) { s.artI = await img(s.art); s.cardI = await img(s.card); }
const santaI = await img(A.santa);
const castI = {}; for (const k in A.cast) castI[k] = await img(A.cast[k]);
await Promise.all([document.fonts.load('600 40px Exo'), document.fonts.load('500 40px Inter')]);
const byId = Object.fromEntries(A.scenes.map((s) => [s.id, s]));

const up = new Map();
/** One frame of a sheet, enlarged with hard pixels (so it can then be rotated smoothly). */
function cell(im, f, w, h, k) {
  const key = `${im.__id ??= up.size + 1}|${f}|${k}`;
  let c = up.get(key);
  if (!c) { let x; [c, x] = mk(w * k, h * k); x.drawImage(im, f * w, 0, w, h, 0, 0, w * k, h * k); up.set(key, c); }
  return c;
}
const art = (s, t, k = 6) => cell(s.artI, Math.floor(mod(t * 1000, s.n * s.delay) / s.delay), 44, 42, k);
const card = (s, t, k = 4) => cell(s.cardI, Math.floor(mod(t * 1000, s.n * s.delay) / s.delay), 88, 104, k);

/* ---------------------------------------------------------- pixel type */
/** Lettering drawn like one of the stickers: lit from the top, dark outline, white die-cut. */
function pixelText(text, { fill = ['#F47A7D', '#E5484D', '#A92A36'], edge = '#4A1220', snow = true, cut = true, S = 3 } = {}) {
  const gl = [...text].map((c) => A.font[c]), P = 5;
  const w = gl.reduce((a, g) => a + g[0].length * S + S, -S) + P * 2, h = 5 * S + P * 2 + 1;
  const on = new Set(); let x0 = P;
  for (const g of gl) { g.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'k') for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) on.add((x0 + x * S + i) + ',' + (P + 1 + y * S + j)); })); x0 += (g[0].length + 1) * S; }
  const has = (x, y) => on.has(x + ',' + y);
  const [c, g] = mk(w, h);
  const ring = (r2, col) => { g.fillStyle = col; const r = Math.ceil(Math.sqrt(r2)); for (const k of on) { const [x, y] = k.split(',').map(Number); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r2) g.fillRect(x + i, y + j, 1, 1); } };
  if (cut) ring(10, '#FFFFFF');
  ring(2, edge);
  for (const k of on) {
    const [x, y] = k.split(',').map(Number);
    const top = !has(x, y - 1), bot = !has(x, y + 1), snowy = snow && y === P + 1;
    g.fillStyle = snowy ? '#FFFFFF' : top || !has(x + 1, y) ? fill[0] : bot || !has(x - 1, y) ? fill[2] : fill[1];
    g.fillRect(x, y, 1, 1);
    if (snowy) { g.fillRect(x, y - 1, 1, 1); if (rnd(x * 31 + y * 7) > 0.62) { g.fillStyle = '#DCE6F7'; g.fillRect(x, y + 1, 1, 1); } }
  }
  const [b, bx] = mk(w * 8, h * 8); bx.drawImage(c, 0, 0, w * 8, h * 8); b.cw = w; b.ch = h;
  return b;
}
const GOLD = ['#FFE08A', '#F6C445', '#C98A1E'], GREEN = ['#7BD88F', '#3FA35B', '#1F6B3C'], ORANGE = ['#F8B08C', '#EE8758', '#C8603C'];
const TXT = {
  new50: pixelText('50 NEW', { fill: GOLD, edge: '#5A3410' }),
  xmas: pixelText('CHRISTMAS'), drop: pixelText('DROP'),
  stickers: pixelText('CLAUDIE STICKERS', { fill: ORANGE, edge: '#4A2012' }),
};
const caps = {}; const capOf = (s) => (caps[s.id] ??= pixelText(s.title ?? s.cap.toUpperCase(), { fill: ['#FFFFFF', '#FFFFFF', '#FFFFFF'], edge: '#1E1B18', snow: false, cut: false }));

/* ------------------------------------------------------------- scenery */
const P = 6; // one background pixel
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const [skyC, skyX] = mk(W / P + 60, H / P + 50);
{
  const ramp = ['#0A0F26', '#101838', '#19214A', '#262A5C', '#3A3268', '#573B70', '#7D4871', '#A85B68', '#D07A5C'];
  for (let y = 0; y < skyC.height; y++) for (let x = 0; x < skyC.width; x++) {
    const v = clamp((y / 150) ** 1.5) * (ramp.length - 1), d = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
    skyX.fillStyle = ramp[Math.min(ramp.length - 1, Math.floor(v + d))]; skyX.fillRect(x, y, 1, 1);
  }
}
function pine(x, X, base, h, col, snowCol, seed) {
  for (let y = 0; y < h; y++) {
    const tier = (y % 7) / 7, half = Math.max(1, Math.round((y / h) * h * 0.36 * (0.62 + tier * 0.55)));
    x.fillStyle = col; x.fillRect(X - half, base - h + y, half * 2 + 1, 1);
    if (y % 7 < 2) { x.fillStyle = snowCol; const sh = Math.round(half * (0.55 + rnd(seed + y) * 0.5)); x.fillRect(X - half + (y % 7 ? 0 : 1), base - h + y, sh * 2 - 1, 1); }
  }
  x.fillStyle = '#2A1B22'; x.fillRect(X - 1, base, 3, 3);
}
const LW = 520; // scenery strips are wider than the frame, so the camera can travel
const strip = (h, draw) => { const [c, x] = mk(LW, h); draw(x, h); return c; };
const ridge = (x, h, col, f, amp, y0, cap) => { for (let i = 0; i < LW; i++) { const y = Math.round(y0 + Math.sin(i * f) * amp + Math.sin(i * f * 2.7 + 2) * amp * 0.45); x.fillStyle = col; x.fillRect(i, y, 1, h - y); if (cap) { x.fillStyle = cap; x.fillRect(i, y, 1, 2 + Math.round(rnd(i >> 1) * 2)); } } };
const far = strip(90, (x, h) => { ridge(x, h, '#3B3A72', 0.021, 16, 34, '#7C80B8'); });
const mid = strip(110, (x, h) => {
  ridge(x, h, '#2B2F66', 0.013, 9, 66, '#8E9AD0');
  for (let i = 0; i < 46; i++) { const X = Math.round(i * 11.4 + rnd(i) * 7); pine(x, X, Math.round(70 + Math.sin(X * 0.013) * 9 + rnd(i + 90) * 5), 20 + Math.round(rnd(i + 40) * 16), '#1C2A52', '#9DB2E2', i * 13); }
});
const huts = [[62, 18, 0], [150, 22, 1], [372, 22, 1], [452, 17, 0]];
const near = strip(120, (x, h) => {
  ridge(x, h, '#C9D7F2', 0.017, 5, 92, '#F4F8FF');
  for (const [i, s] of [[14, 44], [34, 30], [108, 34], [198, 28], [338, 30], [408, 36], [426, 26], [488, 46], [508, 32]]) pine(x, i, 95, s, '#17404A', '#EAF2FF', i);
  for (const [X, w, k] of huts) {
    const y = 95 - 15;
    x.fillStyle = '#5B3340'; x.fillRect(X, y, w, 16); x.fillStyle = '#74434C'; for (let j = 0; j < 16; j += 3) x.fillRect(X, y + j, w, 1);
    for (let j = 0; j < 9; j++) { x.fillStyle = j < 8 ? '#F4F8FF' : '#B9C8EA'; x.fillRect(X - 3 + 9 - j, y - 9 + j, w + 6 - (9 - j) * 2, 1); }
    x.fillStyle = '#5B3340'; x.fillRect(X + w - 6, y - 12, 4, 6); x.fillStyle = '#F4F8FF'; x.fillRect(X + w - 7, y - 13, 6, 2);
    x.fillStyle = '#FFD36B'; x.fillRect(X + 3, y + 5, 5, 5); if (k) x.fillRect(X + w - 8, y + 5, 5, 5);
    x.fillStyle = '#5B3340'; x.fillRect(X + 5, y + 5, 1, 5); if (k) x.fillRect(X + w - 6, y + 5, 1, 5);
  }
});
const floor = strip(90, (x, h) => {
  for (let i = 0; i < LW; i++) { const y = Math.round(3 + Math.sin(i * 0.05) * 1.6 + Math.sin(i * 0.13) * 1); x.fillStyle = '#FFFFFF'; x.fillRect(i, y, 1, h); x.fillStyle = '#E6EEFC'; x.fillRect(i, y + 4 + Math.round(rnd(i) * 1.4), 1, h); }
  for (let y = 12; y < h; y++) for (let i = 0; i < LW; i++) { const d = clamp((y - 10) / 60); if (d * 16 > BAYER[(y % 4) * 4 + (i % 4)] + 1) { x.fillStyle = '#C3D2F0'; x.fillRect(i, y, 1, 1); } }
  for (let i = 0; i < 150; i++) { x.fillStyle = i % 3 ? '#D3DFF6' : '#FFFFFF'; x.fillRect(Math.floor(rnd(i) * LW), 14 + Math.floor(rnd(i + 500) * 60), 2 + (i % 3), 1); }
});
const [moon] = (() => { const r = 15, [c, x] = mk(34, 34); for (let y = -r; y <= r; y++) for (let i = -r; i <= r; i++) if (i * i + y * y <= r * r) { x.fillStyle = i * i + y * y > 170 || (i - y) < -9 ? '#F3DFC0' : '#FFF6E0'; x.fillRect(i + 16, y + 16, 1, 1); } x.fillStyle = '#EED7B4'; for (const [a, b, s] of [[10, 12, 4], [20, 20, 5], [21, 9, 3], [12, 22, 2]]) x.fillRect(a, b, s, s); return [c]; })();

const GY = 850; // the ground line in world px
let ctx;
const glow = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; };

/** Sky and hills with parallax. Leaves the context in world space for the caller. */
function world(t, cam) {
  const z = cam.z, px = (cam.x - W / 2), py = (cam.y - H / 2);
  const layer = (c, k, y, zoom) => {
    const s = 1 + (z - 1) * zoom;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(cam.r * k); ctx.scale(s, s); ctx.translate(-px * k - (LW * P) / 2, -py * k - H / 2 + y);
    ctx.drawImage(c, 0, 0, c.width * P, c.height * P); ctx.restore();
  };
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(skyC, -150 - px * 0.03, -130 - py * 0.05, skyC.width * P, skyC.height * P);
  for (let i = 0; i < 90; i++) { const tw = Math.sin(t * (1 + rnd(i) * 2) + i * 9); if (tw < -0.55) continue; ctx.fillStyle = i % 5 ? '#CFD8FF' : '#FFE9B8'; ctx.globalAlpha = 0.45 + 0.5 * clamp(tw); const s = i % 9 ? P / 1.5 : P; ctx.fillRect(Math.round((rnd(i + 7) * W - px * 0.04) / 3) * 3, Math.round((rnd(i + 77) * 480 - py * 0.06) / 3) * 3, s, s); }
  ctx.globalAlpha = 1;
  const mx = 1500 - px * 0.06, my = 190 - py * 0.08; glow(mx, my, 330, '#FFE3AE', 0.42); ctx.drawImage(moon, mx - 102, my - 102, 204, 204);
  layer(far, 0.18, 430, 0.2); layer(mid, 0.38, 335, 0.42); layer(near, 0.68, 295, 0.72);
  // window light and chimney smoke
  const s = 1 + (z - 1) * 0.72;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-px * 0.68 - (LW * P) / 2, -py * 0.68 - H / 2 + 295);
  for (const [X, w, k] of huts) { glow((X + 5) * P, 87 * P, 90, '#FFB84D', 0.5 + 0.06 * Math.sin(t * 9 + X)); if (k) glow((X + w - 6) * P, 87 * P, 90, '#FFB84D', 0.5);
    for (let i = 0; i < 6; i++) { const u = mod(t * 0.35 + i / 6 + X, 1); ctx.globalAlpha = 0.4 * (1 - u); ctx.fillStyle = '#C9CDEB'; const q = P * (2 + Math.floor(u * 4)); ctx.fillRect(Math.round(((X + w - 4) * P + Math.sin(u * 5 + i) * 14 + u * 50) / P) * P, Math.round((67 * P - u * 170) / P) * P, q, q); } ctx.globalAlpha = 1; }
  ctx.restore();
  ctx.save(); toWorld(cam);
  ctx.drawImage(floor, W / 2 - (LW * P) / 2, GY - 24, LW * P, 90 * P);
}
const toWorld = (cam) => { ctx.translate(W / 2 + (cam.sx || 0), H / 2 + (cam.sy || 0)); ctx.rotate(cam.r); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y); };

/* ---------------------------------------------------------------- snow */
/** Three depths. After the blast the flakes are thrown outwards and drag slows them to a drift again. */
function snow(t, cam, { n = 330, a = 1, fore = true } = {}) {
  const px = cam ? cam.x - W / 2 : 0, py = cam ? cam.y - H / 2 : 0;
  const gust = 60 * Math.sin(t * 0.7) + 30 * Math.sin(t * 1.9 + 1);
  for (let i = 0; i < n; i++) {
    const d = rnd(i) ** 2, v = 70 + d * 260, s = 3 + Math.round(d * 9);
    let x = rnd(i + 1000) * 2200 + t * 28 * (0.4 + d) + Math.sin(t * (0.9 + rnd(i + 5)) + i) * (12 + 26 * d) + gust * (0.3 + d) - px * (0.25 + d * 0.9);
    let y = rnd(i + 2000) * 1300 + t * v - py * (0.25 + d * 0.9);
    x = mod(x, 2200) - 140; y = mod(y, 1300) - 110;
    if (cam && t > T.blast) { const q = 1 - Math.exp(-(t - T.blast) * 5), dx = x - 960, dy = y - 760, l = Math.hypot(dx, dy) + 60, f = (q * Math.exp(-(t - T.blast) * 0.9) * 90000 * (0.4 + d)) / (l + 200); x += (dx / l) * f; y += (dy / l) * f; }
    ctx.globalAlpha = a * (0.45 + 0.5 * d); ctx.fillStyle = d > 0.25 ? '#FFFFFF' : '#C9D6F5';
    ctx.fillRect(x, y, s, s); if (s > 8) { ctx.globalAlpha *= 0.75; ctx.fillRect(x - s / 3, y + s / 4, s * 1.66, s / 2); ctx.fillRect(x + s / 4, y - s / 3, s / 2, s * 1.66); }
  }
  if (fore) for (let i = 0; i < 9; i++) { // out-of-focus flakes right in front of the lens
    const r = 26 + rnd(i + 60) * 40, x = mod(rnd(i + 61) * 2300 + t * 120 + gust * 2 - px * 1.8, 2300) - 190, y = mod(rnd(i + 62) * 1500 + t * (430 + r * 4), 1500) - 200;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.55, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = a * 0.55; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}
/** A kick of snow from the ground. */
function puff(t, t0, x, y, n, pow, seed = 0) {
  const u = t - t0; if (u < 0 || u > 1) return;
  for (let i = 0; i < n; i++) { const a = -Math.PI * (0.04 + 0.92 * rnd(i + seed)), v = pow * (0.35 + rnd(i + seed + 99)), s = P * (1 + Math.floor(rnd(i + seed + 9) * 3)) * (1 - u * 0.6);
    const X = x + (Math.cos(a) * v * (1 - Math.exp(-4 * u))) / 4, Y = y + (Math.sin(a) * v * 0.7 * (1 - Math.exp(-4 * u))) / 4 + 700 * u * u; if (Y > y + 14) continue;
    ctx.globalAlpha = 1 - u ** 2; ctx.fillStyle = i % 4 ? '#FFFFFF' : '#C3D2F0'; ctx.fillRect(X, Y, s, s); }
  ctx.globalAlpha = 1;
}
const CONF = ['#E5484D', '#F6C445', '#3FA35B', '#4C86E8', '#F59BC0', '#EE8758', '#FFFFFF'];
function confetti(t, t0, x, y, n, pow, seed = 0, spread = 0.9) {
  const u = t - t0; if (u < 0 || u > 4) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rnd(i + seed) - 0.5) * Math.PI * spread, v = pow * (0.25 + rnd(i + seed + 300)), k = 2.6, q = (1 - Math.exp(-k * u)) / k, term = 170 + rnd(i + seed + 31) * 150;
    const X = x + Math.cos(a) * v * q + Math.sin(u * 4 + i) * 16 * u, Y = y + Math.sin(a) * v * q + term * (u - q) * 1.3;
    ctx.save(); ctx.translate(X, Y); ctx.rotate(u * (rnd(i + seed + 5) - 0.5) * 9 + i); ctx.scale(1, Math.cos(u * (6 + rnd(i) * 7) + i)); ctx.globalAlpha = clamp((4 - u) * 2); ctx.fillStyle = CONF[i % CONF.length]; const s = 9 + rnd(i + seed + 8) * 12; ctx.fillRect(-s / 2, -s / 3, s, s * 0.66); ctx.restore();
  }
}

/* -------------------------------------------------------------- actors */
/** Draw a sprite standing on (x, y): feet at y, squash and stretch about the feet. */
function stand(c, x, y, k, { sx = 1, sy = 1, r = 0, foot = 30.4, shadow = 1, lift = 0, spin = 0 } = {}) {
  if (shadow) { ctx.fillStyle = '#7F93C8'; ctx.globalAlpha = 0.4 * shadow * clamp(1 - lift / 700); const w = 17 * k * (1 - clamp(lift / 900) * 0.5); ctx.fillRect(x - w / 2, y - k * 0.3, w, k * 0.9); ctx.fillRect(x - w / 2 + k, y - k * 0.9, w - 2 * k, k * 2.1); ctx.globalAlpha = 1; }
  ctx.save(); ctx.translate(x, y - lift); ctx.rotate(r); if (spin) { ctx.translate(0, -13 * k); ctx.rotate(spin); ctx.translate(0, 13 * k); } ctx.scale(sx, sy); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, -22 * k, -foot * k, 44 * k, 42 * k); ctx.restore();
}
const santa = (f) => cell(santaI, f, 44, 42, 12);

/* the present: body and lid, drawn cell by cell in the stickers' palette */
const [boxC, lidC, shutC] = (() => {
  const R = '#E5484D', r = '#A92A36', h = '#F47A7D', Y = '#F6C445', y = '#C98A1E', hy = '#FFE08A', O = '#4A1220', B = '#5A3410';
  const cutout = (w, h2, draw) => {
    const [c, x] = mk(w + 6, h2 + 6), [a, b] = mk(w + 6, h2 + 6); b.translate(3, 3);
    draw((X, Y2, W2, H2, col) => { b.fillStyle = col; b.fillRect(X, Y2, W2, H2); }, b);
    const d = b.getImageData(0, 0, a.width, a.height).data, f = (X, Y2) => X >= 0 && Y2 >= 0 && X < a.width && Y2 < a.height && d[(Y2 * a.width + X) * 4 + 3];
    for (let j = 0; j < a.height; j++) for (let i = 0; i < a.width; i++) { let n = 9; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) if (f(i + p, j + q)) n = Math.min(n, p * p + q * q); if (n && n <= 4) { x.fillStyle = '#FFF'; x.fillRect(i, j, 1, 1); } }
    x.drawImage(a, 0, 0); const [big, bx] = mk(c.width * 12, c.height * 12); bx.drawImage(c, 0, 0, big.width, big.height); big.cw = c.width; big.ch = c.height; return big;
  };
  const body = (p) => { p(0, 0, 24, 15, O); p(1, 0, 22, 14, R); p(1, 0, 22, 2, r); p(1, 2, 1, 12, r); p(22, 2, 1, 12, h); p(1, 13, 22, 1, r); p(10, 0, 4, 14, Y); p(10, 0, 1, 14, y); p(13, 0, 1, 14, hy); p(10, 0, 4, 2, y); for (const [i, j] of [[5, 5], [18, 5], [3, 10], [7, 10], [16, 10], [20, 10]]) { p(i, j - 1, 1, 3, '#FFD9DA'); p(i - 1, j, 3, 1, '#FFD9DA'); p(i, j, 1, 1, '#FFF'); } };
  const BOW = ['..BBBB......BBBB..', '.BhhhhB....BhhhhB.', 'BhYYYYYB..BYYYYYhB', 'BYYyyYYYBBYYYyyYYB', 'BYYyByYYhhYYyByYYB', 'BYYYyyYYYYYYyyYYYB', '.ByYYYYYyyYYYYYyB.', '..BBBByYYYYyBBBB..'];
  const lid = (p) => { p(0, 8, 28, 6, O); p(1, 9, 26, 4, R); p(1, 9, 26, 1, h); p(1, 12, 26, 1, r); p(12, 9, 4, 4, Y); p(12, 12, 4, 1, y); BOW.forEach((row, j) => [...row].forEach((c, i) => { const col = { B, Y, y, h: hy }[c]; if (col) p(5 + i, 1 + j, 1, 1, col); })); };
  return [cutout(24, 15, body), cutout(28, 14, lid), cutout(28, 28, (p, b) => { b.translate(2, 13); body(p); b.translate(-2, -13); lid(p); })];
})();
const BX = 1090, BK = 13; // box position and pixel size
function box(t) {
  if (t < T.gift - 0.42) return;
  const open = t >= T.blast;
  const fall = 1 - seg(t, T.gift - 0.42, T.gift), lift = fall * (2 - fall) * 1150;
  let sq = 0;
  for (const [t0, a] of [[T.gift, 0.3], [bar(3, 1), 0.24], [bar(3, 2), 0.2], [T.blast, 0.34]]) if (t >= t0) sq += a * Math.exp(-7 * (t - t0)) * Math.cos((t - t0) * 24);
  let rock = 0, hop = 0;
  if (!open) for (const [q, a] of [[1, 0.05], [2, 0.08], [3, 0.12]]) { const u = t - bar(2, q); if (u > 0 && u < 0.36) { rock += a * Math.sin(u * 42) * (1 - u / 0.36); hop = 26 * a * 8 * Math.sin((u / 0.36) * Math.PI); } }
  if (t > bar(3, 2) + 0.12 && !open) rock += Math.sin(t * 70) * 0.012 * seg(t, bar(3, 2), T.blast);
  const w = boxC.cw * BK, h = boxC.ch * BK;
  if (!open || t < T.blast + 0.9) { const g = open ? 1 - seg(t, T.blast, T.blast + 0.9) : seg(t, bar(2, 1), T.blast) * 0.55; if (g > 0) glow(BX, GY - 160, 560, '#FFC860', g); }
  ctx.fillStyle = '#7F93C8'; ctx.globalAlpha = 0.45 * (1 - fall * 0.8); ctx.fillRect(BX - w * 0.48, GY - 5, w * 0.96, 18); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(BX, GY + 14 - lift - hop); ctx.rotate(rock); ctx.scale(1 + sq, 1 - sq); ctx.imageSmoothingEnabled = true;
  if (open) { ctx.fillStyle = '#3A0E1A'; ctx.fillRect(-11 * BK, -15 * BK - 2 * BK, 22 * BK, 3 * BK); }
  if (open) ctx.drawImage(boxC, -w / 2, -h + 3 * BK, w, h); else ctx.drawImage(shutC, -(shutC.cw * BK) / 2, -(shutC.ch - 3) * BK, shutC.cw * BK, shutC.ch * BK);
  ctx.restore();
  if (open) { const u = t - T.blast; if (u < 0.7) { ctx.save(); ctx.translate(BX + 500 * u, GY - 230 - 2100 * u); ctx.rotate(u * 7); ctx.scale(1 + u, 1 + u); ctx.drawImage(lidC, -(lidC.cw * BK) / 2, -(lidC.ch * BK) / 2, lidC.cw * BK, lidC.ch * BK); ctx.restore(); } }
}
const LID = 24 * BK; // standing height on the lid
const SK = 12;
const arc = (u, h) => 4 * h * u * (1 - u);
function actor(t) {
  let x = 640, y = GY + 6, f = 1, lift = 0, sx = 1, sy = 1, r = 0, base = 0, spin = 0;
  const land = (t0, a = 0.2) => { if (t >= t0) { const e = a * Math.exp(-9 * (t - t0)) * Math.cos((t - t0) * 26); sx += e; sy -= e; } };
  if (t < bar(1)) { // walks in, one bouncing step per half beat
    const p = t / (BEAT / 2), u = mod(p, 1); x = lerp(-60, 640, seg(t, -0.25, bar(1)) ** 0.92); f = [0, 1, 2, 3][Math.floor(p) % 4]; lift = arc(u, 26); r = Math.sin(p * Math.PI) * 0.05; sy = 1 + 0.06 * Math.sin(u * Math.PI) - 0.05 * (u < 0.15); sx = 2 - sy;
  } else if (t < T.gift - 0.3) { // ho, ho, ho: the mouth follows the recording
    land(bar(1), 0.12); const hs = HO.map((q) => t - (HO_AT + q)); const k = hs.filter((q) => q >= 0 && q < 0.2).length; f = k ? 7 : t < bar(1) + 0.05 ? 1 : 8; const u = Math.min(...hs.filter((q) => q >= 0), 1); lift = u < 0.2 ? arc(u / 0.2, 24) : 0; sy += 0.05 * Math.exp(-u * 12); r = u < 0.25 ? -0.06 * Math.sin((u / 0.25) * Math.PI) : 0;
  } else if (t < T.gift) f = 9;
  else if (t < bar(2, 3)) { f = 9; const u = seg(t, T.gift, T.gift + 0.34); lift = arc(u, 120); x = 640 - 40 * u; r = -0.1 * Math.sin(u * Math.PI); if (t > T.gift + 0.34) { land(T.gift + 0.34); f = t < bar(2, 1) + 0.2 ? 9 : 1; } }
  else if (t < bar(3)) { f = t < bar(2, 3) + 0.16 ? 4 : 8; x = 600; const a = seg(t, bar(3) - 0.2, bar(3)); sy = 1 - 0.24 * outC(a); sx = 1 + 0.2 * outC(a); } // crouch
  else if (t < bar(3, 1)) { const u = seg(t, bar(3), bar(3, 1)); x = lerp(600, BX, u); lift = arc(u, 170); base = LID * u; f = 6; r = 0.16 * Math.sin(u * Math.PI); sy = 1 + 0.12 * Math.cos(u * Math.PI) ** 2; sx = 2 - sy; }
  else if (t < bar(3, 2)) { const u = seg(t, bar(3, 1) + 0.05, bar(3, 2)); x = BX; base = LID; lift = arc(u, 90); f = u > 0 && u < 1 ? 6 : 7; land(bar(3, 1), 0.26); }
  else if (t < T.blast) { const a = seg(t, bar(3, 2), bar(3, 2) + 0.17), u = seg(t, bar(3, 2) + 0.17, T.blast); x = BX; base = LID; f = u > 0 ? 6 : 8; lift = u > 0 ? arc(u ** 0.8, 215) : 0; sy = u > 0 ? 1 + 0.2 * Math.abs(1 - 2 * u) : 1 - 0.32 * outC(a); sx = 2 - sy; spin = io(u) * Math.PI * 2; }
  else { // launched by his own present, lands back on the beat
    const u = seg(t, T.blast, bar(5)); x = lerp(BX, 560, u); base = LID * (1 - u); lift = arc(u, 900); f = u < 1 ? 10 : Math.floor((t - bar(5)) / BEAT) % 2 ? 4 : 6; spin = -u * Math.PI * 4; if (u >= 1) { spin = 0; land(bar(5), 0.3); const p = mod(t - bar(5), BEAT) / BEAT; if (t > bar(5, 1)) lift = arc(p, 46); } }
  stand(santa(f), x, y, SK, { sx, sy, r, spin, lift: lift + base, foot: 30.4, shadow: base > 20 && t < T.blast ? 0 : 1 });
  return { x, lift: lift + base };
}
const HO_AT = bar(1) - 0.02, HO = [0.05, 0.45, 0.9, 1.25];

/* --------------------------------------------------------------- blast */
// where the 50 land: loose rings that leave the title clear
const SPOTS = (() => { const o = []; const rows = [[72, 11, 0], [262, 4, 1], [452, 4, 1], [642, 4, 1]]; // y, count, gap in the middle
  for (const [y, n, gap] of rows) for (let i = 0; i < n; i++) o.push(gap ? [[82, 246, 1674, 1838][i], y] : [60 + (i * 1800) / (n - 1), y]);
  return o; })();
const order = A.scenes.map((s, i) => [rnd(i * 17 + 3), s]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
function burst(t, layer) {
  const u0 = t - T.blast; if (u0 < 0) return;
  const ox = 1090, oy = 700;
  order.forEach((s, i) => {
    const settle = i < SPOTS.length, u = u0 - (settle ? 0.02 + rnd(i + 70) * 0.16 : (i - SPOTS.length) * 0.03); if (u < 0) return;
    if (settle === (layer === 'front')) return;
    let x, y, k, r;
    if (settle) { const e = 1 - Math.exp(-4.6 * u), [tx, ty] = SPOTS[i]; x = lerp(ox, tx, e); y = lerp(oy, ty, e) - 420 * Math.exp(-3.4 * u) * Math.sin(Math.min(u * 3.4, Math.PI)) * 0.55; k = 4.1 * back(clamp(u * 1.9), 2.4); r = (rnd(i) - 0.5) * 0.4 + 7 * (rnd(i + 9) - 0.5) * Math.exp(-3.6 * u); y += Math.sin(t * 3 + i) * 7; }
    else { // straight past the lens
      const a = -Math.PI * (0.03 + 0.94 * mod(i * 0.381966, 1)), z = 1 / Math.max(0.05, 1 - u * 1.12); if (z > 13) return; const d = 250 * u; x = ox + Math.cos(a) * d * z * 2 + (960 - ox) * u; y = oy + Math.sin(a) * d * z * 1.5 - 120 * u; k = 2.7 * z * clamp(u * 9, 0.2); r = (rnd(i + 4) - 0.5) * 3.4 * u + (rnd(i) - 0.5) * 0.5; if (k > 40) return; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.imageSmoothingEnabled = true; ctx.drawImage(art(s, t + i * 0.13, 8), -22 * k, -17 * k, 44 * k, 42 * k); ctx.restore();
  });
}
function word(c, x, y, k, t, t0, tilt = 0, from = 2.6) {
  const u = t - t0; if (u < 0) return;
  const z = u < 0.12 ? lerp(from, 0.92, outC(u / 0.12)) : 0.92 + 0.08 * spring(u - 0.12, 4, 9);
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt + 0.05 * Math.exp(-u * 8) * Math.sin(u * 40)); ctx.scale(z, z); ctx.globalAlpha = clamp(u * 20); ctx.imageSmoothingEnabled = true;
  const w = c.cw * k, h = c.ch * k;
  ctx.save(); ctx.filter = 'brightness(0)'; ctx.globalAlpha *= 0.34; ctx.drawImage(c, -w / 2 + k, -h / 2 + k * 2.2, w, h); ctx.restore();
  ctx.drawImage(c, -w / 2, -h / 2, w, h); ctx.restore();
}
function label(text, x, y, size, { a = 1, col = '#FFFFFF', font = 'Exo', weight = 600, align = 'center', shadow = true, ls = '-0.01em' } = {}) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = `${weight} ${size}px ${font}`; ctx.letterSpacing = ls; ctx.textAlign = align; ctx.textBaseline = 'middle'; if (shadow) { ctx.shadowColor = 'rgba(8,10,30,.65)'; ctx.shadowBlur = size * 0.4; ctx.shadowOffsetY = size * 0.05; } ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore();
}

function opening(t) {
  // camera: tight on Santa, eases to the present, leans in, then is knocked back by the blast
  const pull = outQ(seg(t, T.blast, T.blast + 1.1)), u = t - T.blast;
  const a = io(seg(t, bar(1, 2), T.gift + 0.25)), lean = io(seg(t, bar(2, 1), T.blast));
  const cam = { x: lerp(620, 860, a), y: lerp(610, 560, a), z: lerp(1.42, 1.2, a) + lean * 0.1, r: Math.sin(t * 0.8) * 0.004 - 0.012 * lean };
  cam.x += lean * 110; cam.y -= 60 * lean + 45 * (Math.sin(Math.PI * seg(t, bar(3), bar(3, 1))) + 1.5 * Math.sin(Math.PI * seg(t, bar(3, 2) + 0.1, T.blast))) * (t < T.blast);
  if (t < bar(1)) cam.x += (1 - io(seg(t, 0, bar(1)))) * -230;
  cam.x = lerp(cam.x, 960, pull); cam.y = lerp(cam.y, 470, pull); cam.z = lerp(cam.z, 1, pull) + 0.02 * clamp(u) ; cam.r = lerp(cam.r, 0, pull);
  let sh = 0; for (const [t0, p] of [[T.gift, 20], [bar(3, 1), 11], [bar(3, 2), 9], [T.blast, 46], [T.title, 13], [T.title + BEAT, 13]]) if (t >= t0) sh += p * Math.exp(-6.5 * (t - t0));
  cam.sx = sh * Math.sin(t * 91); cam.sy = sh * Math.cos(t * 77);
  world(t, cam);
  // footprints
  for (let i = 0; i < 8; i++) { const ti = (i + 1) * (BEAT / 2); if (t > ti && t < T.wall) { const X = lerp(-60, 640, seg(ti, -0.25, bar(1)) ** 0.92); ctx.fillStyle = '#B4C5EA'; ctx.fillRect(X - 42, GY + 8, 24, 8); ctx.fillRect(X + 22, GY + 8, 24, 8); puff(t, ti, X, GY + 8, 9, 260, i * 50); } }
  box(t);
  actor(t);
  puff(t, T.gift, BX, GY + 8, 90, 1700, 7); puff(t, T.gift + 0.34, 600, GY + 8, 16, 420, 3); puff(t, bar(3, 1), BX, GY - 230, 22, 600, 5); puff(t, bar(3, 2), BX, GY - 230, 18, 500, 6); puff(t, T.blast, BX, GY, 150, 3200, 8); puff(t, bar(5), 560, GY + 8, 40, 900, 9);
  confetti(t, T.blast, BX, GY - 200, 260, 4600, 0, 1.15);
  ctx.restore();
  snow(t, cam);
  if (u >= 0) {
    if (u < 0.5) { ctx.globalCompositeOperation = 'screen'; ctx.save(); ctx.translate(1090, 700); for (let i = 0; i < 22; i++) { ctx.rotate((Math.PI * 2) / 22); ctx.globalAlpha = 0.5 * (1 - u / 0.5) ** 2; ctx.fillStyle = i % 2 ? '#FFD978' : '#FFF4D0'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2300, -70 - 60 * rnd(i)); ctx.lineTo(2300, 70 + 60 * rnd(i + 3)); ctx.fill(); } ctx.restore(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    // a soft vignette sits the lettering forward
    const v = seg(t, T.title - 0.15, T.title + 0.2); const g = ctx.createRadialGradient(960, 370, 60, 960, 370, 640); g.addColorStop(0, `rgba(10,12,38,${0.62 * v})`); g.addColorStop(1, 'rgba(10,12,38,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    burst(t, 'back'); burst(t, 'front');
    word(TXT.new50, 960, 292, 11.5, t, T.title, -0.035); word(TXT.stickers, 960, 500, 5.9, t, T.title + BEAT, 0.018);
    const f = 1 - seg(u, 0.02, 0.26); if (f > 0) { ctx.globalAlpha = f ** 1.4; ctx.fillStyle = '#FFF6DC'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
}

/* -------------------------------------------------------------- heroes */
const HERO = [['red-nose', '#2C4FA8', '#254490'], ['stay-frosty', '#C93A42', '#B03038'], ['freshly-baked', '#2F8A55', '#277747'], ['totally-tangled', '#E8A33A', '#D8922B'], ['snow-globe', '#B4384A', '#9E2D3E'], ['ugly-sweater', '#2A7F8C', '#226C78'], ['the-cat-did-it', '#6A4BB0', '#5A3E9A'], ['code-freeze', '#E2703F', '#CF6033'], ['deck-the-halls', '#C93A42', '#B03038'], ['merry-christmas', '#2C4FA8', '#254490']];
const HT = [0, 1, 2, 3, 4, 5, 6, 6.5, 7, 7.5, 8].map((q) => bar(6) + q * BEAT);
function heroes(t) {
  let i = HT.findLastIndex((q) => t >= q - 1e-6); i = clamp(i, 0, 9);
  const u = t - HT[i], [id, c1, c2] = HERO[i], s = byId[id];
  ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(960, 500); ctx.rotate(i * 0.35 + t * 0.35); ctx.fillStyle = c2; for (let k = 0; k < 12; k++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1500, -196); ctx.lineTo(1500, 196); ctx.fill(); } ctx.restore();
  glow(960, 480, 760, '#FFFFFF', 0.2);
  const dir = i % 2 ? 1 : -1, z = u < 0.1 ? lerp(0.45, 1.07, outC(u / 0.1)) : 1 + 0.07 * (1 - spring(u - 0.1, 3.4, 9)) + u * 0.05, k = 21 * z;
  const c = art(s, u + s.delay * 0.001 * 2, 16);
  ctx.save(); ctx.translate(960, 468); ctx.rotate(dir * (0.05 + 0.2 * Math.exp(-u * 16))); ctx.imageSmoothingEnabled = true;
  ctx.save(); ctx.filter = 'brightness(0)'; ctx.globalAlpha = 0.25; ctx.drawImage(c, -22 * k + 16, -19.5 * k + 26, 44 * k, 42 * k); ctx.restore();
  ctx.drawImage(c, -22 * k, -19.5 * k, 44 * k, 42 * k); ctx.restore();
  // its caption, as on the GIF
  const cp = capOf(s), ck = 6.2, y = 975 + 60 * (1 - back(clamp(u / 0.14))); ctx.drawImage(cp, 960 - (cp.cw * ck) / 2, y - (cp.ch * ck) / 2, cp.cw * ck, cp.ch * ck);
  snow(t, null, { n: 200, a: 0.95 });
  const f = 1 - seg(u, 0, 0.06); if (f > 0) { ctx.globalAlpha = f * 0.4; ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

/* ---------------------------------------------------------------- wall */
const CW = 150, CH = (CW * 104) / 88, GX = 172, GYY = 197;
const at = (i) => [960 + ((i % 10) - 4.5) * GX, 540 + (Math.floor(i / 10) - 2) * GYY];
const PICK = A.scenes.findIndex((s) => s.id === 'wrapping-fail');
const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
function cardAt(s, x, y, w, t, r = 10) { const h = (w * 104) / 88; ctx.save(); rr(x - w / 2, y - h / 2, w, h, r); ctx.clip(); ctx.imageSmoothingEnabled = true; ctx.drawImage(card(s, t, w > 260 ? 8 : 4), x - w / 2, y - h / 2, w, h); ctx.restore(); }
function pointer(x, y, k) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5; ctx.fillStyle = '#FFF'; ctx.strokeStyle = '#181716'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); for (const [a, b] of [[0, 0], [0, 44], [11, 34], [19, 52], [28, 48], [20, 31], [35, 30]]) ctx.lineTo(a, b); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke(); ctx.restore(); }
function wall(t) {
  ctx.fillStyle = '#181716'; ctx.fillRect(0, 0, W, H); glow(960, 540, 1100, '#5A2E1C', 0.75);
  const u = seg(t, T.wall, T.all), e = io(clamp(u * 1.02)), [px, py] = at(PICK), out = io(seg(t, T.click + 0.1, T.chat - 0.02));
  // dive in on one corner, sweep across, end on all fifty
  const z = lerp(3.5, 1, e) * (1 + 0.05 * (1 - spring(t - T.all, 2.4, 7)) * (t > T.all ? 1 : 0)), r = lerp(-0.2, 0, e), x = lerp(430, 960, outC(u)) + Math.sin(u * Math.PI) * 330, y = lerp(260, 540, e);
  ctx.save(); ctx.translate(960, 540); ctx.rotate(r); ctx.scale(z * (1 + out * 0.12), z * (1 + out * 0.12)); ctx.translate(-x, -y);
  A.scenes.forEach((s, i) => { const [cx, cy] = at(i); if (i === PICK && t >= T.click) return; const w = Math.sin(t * 5 - (i % 10) * 0.6 - Math.floor(i / 10) * 0.8) * 3 * seg(t, T.all - 0.2, T.all + 0.2); ctx.globalAlpha = 1 - out * 0.86; cardAt(s, cx, cy + w, CW, t + i * 0.07); }); ctx.globalAlpha = 1; ctx.restore();
  // one click
  const cu = seg(t, T.all - 0.1, T.click - 0.1), ce = io(cu), cx = lerp(1500, px + 18, ce), cy = lerp(1160, py + 22, ce) - Math.sin(ce * Math.PI) * 60;
  if (t >= T.click) {
    const v = t - T.click, pop = Math.exp(-9 * v);
    const fly = io(seg(t, T.click + 0.16, T.chat)); // lifts off and goes to the chat
    if (fly < 1) {
      const s = A.scenes[PICK], X = lerp(px, 1545, fly), Y = lerp(py, 560, fly) - Math.sin(fly * Math.PI) * 190;
      ctx.globalAlpha = 1 - seg(fly, 0, 0.5); cardAt(s, px, py, CW * (1 - 0.12 * pop + out * 0.12), t + PICK * 0.07); ctx.globalAlpha = 1;
      const k = lerp(CW / 44, 10, fly) * (1 + 0.25 * Math.sin(Math.min(v * 14, Math.PI)));
      chat(t); ctx.save(); ctx.translate(X, Y); ctx.rotate(Math.sin(fly * Math.PI) * -0.3); ctx.drawImage(art(s, 0.3, 10), -22 * k, -21 * k, 44 * k, 42 * k); ctx.restore();
    } else chat(t);
    if (v < 0.35) { ctx.globalAlpha = 1 - v / 0.35; ctx.strokeStyle = '#EE8758'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(px + 18, py + 22, 20 + v * 260, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (t < T.click + 0.3) pointer(cx, cy, 1.25 * (1 - 0.18 * pop));
    pill(t);
  } else if (cu > 0) pointer(cx, cy, 1.25);
  snow(t, null, { n: 170, a: 0.8, fore: t < T.all });
}
function pill(t) { // the site's own toast
  const u = t - T.click - 0.05, a = clamp(u * 9) * (1 - seg(t, T.end - 0.12, T.end)); if (a <= 0) return;
  const y = 985 + 60 * (1 - back(clamp(u * 4)));
  ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.fillStyle = '#F4EFE6'; rr(960 - 128, y - 44, 256, 88, 44); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.drawImage(art(A.scenes[PICK], 0.3, 10), 960 - 122, y - 40, 84, 80); ctx.restore(); label('Copied', 995, y + 2, 38, { a, col: '#1F1D1A', shadow: false });
}
function chat(t) {
  const inn = back(clamp((t - T.click - 0.14) / 0.42), 1.1), x0 = 1130, w = 640, y0 = 120 + 1000 * (1 - inn), h = 800;
  const la = seg(t, T.click + 0.2, T.click + 0.4), lb = seg(t, T.chat - 0.05, T.chat + 0.12), lx = (k) => 170 - 60 * (1 - outC(k));
  label('Copy one.', lx(la), 440, 124, { a: la, align: 'left' }); label('Paste it anywhere.', lx(lb), 580, 104, { a: lb, align: 'left', col: '#F4A37D' });
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 80; ctx.shadowOffsetY = 30; ctx.fillStyle = '#262320'; rr(x0, y0, w, h, 44); ctx.fill(); ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; rr(x0, y0, w, h, 44); ctx.stroke();
  ctx.fillStyle = '#46423D'; ctx.beginPath(); ctx.arc(x0 + 74, y0 + 70, 32, 0, 7); ctx.fill(); label('M', x0 + 74, y0 + 72, 32, { shadow: false }); label('Mom', x0 + 124, y0 + 72, 36, { align: 'left', shadow: false }); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(x0, y0 + 134, w, 2);
  ctx.fillStyle = '#3A3632'; rr(x0 + 36, y0 + 168, 478, 84, 34); ctx.fill(); label('How is the wrapping going?', x0 + 64, y0 + 211, 32, { align: 'left', font: 'Inter', weight: 500, shadow: false });
  if (t >= T.chat) { const u = t - T.chat, k = 10 * (1 + 0.12 * Math.exp(-9 * u) * Math.cos(u * 26)); ctx.drawImage(art(A.scenes[PICK], 0.3, 10), 1545 - 22 * k, y0 + 440 - 21 * k, 44 * k, 42 * k); }
  const r = t - bar(10, 2); if (r > 0) { const k = back(clamp(r * 5), 2.4); ctx.save(); ctx.translate(x0 + 36, y0 + 760); ctx.scale(k, k); ctx.fillStyle = '#3A3632'; rr(0, -84, 236, 84, 34); ctx.fill(); label('hahaha', 28, -41, 34, { align: 'left', font: 'Inter', weight: 500, shadow: false }); ctx.restore(); }
}

/* ------------------------------------------------------------- end card */
const LOGO = await img('data:image/svg+xml,' + encodeURIComponent(await (await fetch('logo.svg')).text()));
function ending(t) {
  const u = t - T.end, cam = { x: 960, y: 470 - 40 * (1 - outQ(seg(t, T.end, T.end + 1.2))), z: 1.1 - 0.1 * outQ(seg(t, T.end, T.end + 1.3)) + 0.012 * u, r: 0 };
  const hu = t - T.hit; if (hu > 0) { cam.sy = 14 * Math.exp(-8 * hu) * Math.cos(hu * 70); }
  world(t, cam);
  const names = ['reindeer', 'elf', 'gifter', 'santa', 'snowman', 'gingerbread'];
  names.forEach((n, i) => {
    const X = 960 + (i - 2.5) * 268, side = i < 3 ? -1 : 1, a = outC(seg(t, T.end - 0.1 + Math.abs(i - 2.5) * 0.04, T.end + 0.75)), p = mod(t - T.end + (i % 2) * BEAT * 0.5, BEAT) / BEAT;
    let x = X + side * 1100 * (1 - a), lift, f, sy = 1;
    if (hu < 0) { lift = arc(p, 30); f = a < 1 ? Math.floor((t * 9 + i) % 4) : p < 0.5 ? 1 : 4; } else { const q = clamp(hu / 0.62); lift = arc(q, 90); f = q < 1 ? 6 : Math.floor(t * 5 + i) % 2 ? 4 : 5; if (q >= 1) { const w = hu - 0.62; sy = 1 - 0.18 * Math.exp(-9 * w) * Math.cos(w * 26); } }
    stand(cell(castI[n], f, 44, 42, 10), x, GY + 74, 9.6, { lift, sy, sx: 2 - sy });
  });
  confetti(t, T.hit, 300, GY, 90, 4200, 40, 0.5); confetti(t, T.hit, 1620, GY, 90, 4200, 900, 0.5);
  ctx.restore(); snow(t, cam);
  const g = ctx.createRadialGradient(960, 270, 60, 960, 270, 640); g.addColorStop(0, 'rgba(10,12,38,.6)'); g.addColorStop(1, 'rgba(10,12,38,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // brand, title, address
  const la = clamp(u * 6), ly = 118 - 40 * (1 - back(clamp(u / 0.3)));
  ctx.globalAlpha = la; ctx.imageSmoothingEnabled = true; ctx.drawImage(LOGO, 960 - 178, ly - 63, 122, 113); ctx.globalAlpha = 1; label('Claudie', 960 - 40, ly + 6, 68, { a: la, align: 'left' });
  { const k = 1640 / (TXT.xmas.cw + TXT.drop.cw + 1), a = TXT.xmas.cw * k, b = TXT.drop.cw * k; word(TXT.xmas, 140 + a / 2, 330, k, t, bar(11, 1), -0.012, 1.9); word(TXT.drop, 1780 - b / 2, 330, k, t, bar(11, 2), 0.012, 1.9); }
  const v = t - T.hit + 0.02; if (v > 0) { const k = back(clamp(v / 0.26), 2.2); ctx.save(); ctx.translate(960, 556); ctx.scale(k, k); ctx.shadowColor = 'rgba(8,10,30,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12; ctx.fillStyle = '#EE8758'; rr(-255, -46, 510, 92, 46); ctx.fill(); ctx.shadowColor = 'transparent'; label('claudie.pinui.xyz', 0, 2, 50, { col: '#181716', shadow: false }); ctx.restore(); }
  const f = 1 - seg(u, 0, 0.12); if (f > 0) { ctx.globalAlpha = f * 0.8; ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  const o = seg(t, DUR - 0.3, DUR - 0.03); if (o > 0) { ctx.globalAlpha = o; ctx.fillStyle = '#0A0F26'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

/* --------------------------------------------------------------- frames */
const [subC, subX] = mk(W, H), out = document.getElementById('c'), ox = out.getContext('2d', { willReadFrequently: true });
const FAST = [[2.5, 3.1], [T.blast - 0.05, T.blast + 1], [T.wall, T.all], [T.click + 0.1, T.chat + 0.05], [T.end, T.end + 0.5]];
function paint(t) { ctx = subX; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); (t < T.heroes ? opening : t < T.wall ? heroes : t < T.end ? wall : ending)(t); }
/** Fast moments get motion blur: several moments inside a half-frame shutter, averaged. */
function frame(i) {
  const t = i / FPS, n = FAST.some(([a, b]) => t >= a && t < b) ? 5 : 1;
  for (let k = 0; k < n; k++) { paint(t + (k / n) * (0.6 / FPS)); ox.globalAlpha = 1 / (k + 1); ox.drawImage(subC, 0, 0); }
  ox.globalAlpha = 1;
}

/* ?at=1.2,3  stills · ?from=0&to=400&seg=0  raw frames to render.mjs · otherwise plays live */
const q = new URLSearchParams(location.search);
try {
  if (q.has('at')) { for (const s of q.get('at').split(',')) { frame(Math.round(+s * FPS)); await fetch('/still?n=' + s, { method: 'POST', body: await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.92)) }); } await fetch('/done', { method: 'POST' }); }
  else if (q.has('from')) { for (let i = +q.get('from'); i < +q.get('to'); i++) { frame(i); await fetch('/frame?seg=' + q.get('seg'), { method: 'POST', body: ox.getImageData(0, 0, W, H).data.buffer }); } await fetch('/done?seg=' + q.get('seg'), { method: 'POST' }); }
  else { const s = performance.now(); const go = () => { frame(Math.floor((((performance.now() - s) / 1000) % DUR) * FPS)); requestAnimationFrame(go); }; go(); }
} catch (e) { await fetch('/error', { method: 'POST', body: String(e.stack) }); }
