/**
 * Painted pixel backdrops for the Christmas GIFs. Each one returns a full
 * 44 x 52 cell grid of colours for frame f of n, and loops exactly: anything
 * that moves covers a whole number of cycles in n frames.
 *
 * Everything stays dark and low-contrast on purpose. The mascot's white die-cut
 * border and the white caption have to be the brightest things in the frame.
 */
export const BW = 44;
export const BH = 52;

const hash = (x, y) => (Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663)) >>> 0;

function canvas(base) {
  const g = Array.from({ length: BH }, () => new Array(BW).fill(base));
  const dot = (x, y, c) => { if (x >= 0 && y >= 0 && x < BW && y < BH) g[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };
  const hill = (y0, amp, len, ph, c) => {
    for (let x = 0; x < BW; x++) for (let y = Math.round(y0 + Math.sin(x / len + ph) * amp); y < BH; y++) dot(x, y, c);
  };
  // a pine: stacked triangles, the same silhouette language as the sticker trees
  const pine = (cx, base2, h, c, cap) => {
    for (let i = 0; i < h; i++) {
      const w = Math.floor((i % 5) / 1.5) + Math.floor(i / 4);
      rect(cx - w, base2 - h + i, w * 2 + 1, 1, c);
      if (cap && i % 5 === 0) rect(cx - w, base2 - h + i, w * 2 + 1, 1, cap);
    }
  };
  const snow = (f, n, c, count = 16) => {
    for (let i = 0; i < count; i++) {
      const speed = 1 + (i % 2); // whole laps per loop, so the last frame meets the first
      const y = (i * 23 + Math.floor((f * BH * speed) / n)) % BH;
      const x = (i * 17 + 5 + Math.round(Math.sin((f / n) * Math.PI * 2 + i) * 1)) % BW;
      dot(x, y, c);
    }
  };
  const stars = (f, yMax, a, b) => {
    for (let y = 0; y < yMax; y++) for (let x = 0; x < BW; x++) {
      const h = hash(x, y) % 97;
      if (h === 0) dot(x, y, a);
      else if (h === 1) dot(x, y, (x + f) % 4 < 2 ? b : a);
    }
  };
  return { g, dot, rect, hill, pine, snow, stars };
}

const moon = (c, x, y) => {
  c.rect(x + 1, y, 4, 6, '#5a6a96'); c.rect(x, y + 1, 6, 4, '#5a6a96');
  c.rect(x + 1, y + 1, 4, 4, '#7583ab'); c.dot(x + 2, y + 2, '#5a6a96');
};

/* ------------------------------------------------------------- outdoors */
export const night = (f, n) => {
  const c = canvas('#17203d');
  c.stars(f, 24, '#33416d', '#7785b4'); moon(c, 35, 3);
  c.hill(29, 2, 7, 0, '#202d54'); c.hill(35, 2, 9, 2, '#283765');
  c.snow(f, n, '#8391bd'); return c.g;
};
export const forest = (f, n) => {
  const c = canvas('#0f2523');
  c.stars(f, 14, '#23433f', '#4f7a72');
  for (const [x, h] of [[3, 20], [12, 15], [32, 16], [41, 22]]) c.pine(x, 33, h, '#17352f', '#26504a');
  for (const [x, h] of [[7, 13], [22, 11], [37, 13]]) c.pine(x, 36, h, '#1c4139');
  c.hill(35, 1, 6, 1, '#244c45'); c.hill(41, 1, 9, 0, '#1c3d38');
  c.snow(f, n, '#7fa8a0'); return c.g;
};
export const village = (f, n) => {
  const c = canvas('#1b1d3f');
  c.stars(f, 14, '#34376a', '#7e82b8');
  c.hill(24, 1, 8, 0, '#24285a');
  [[1, 22, 9], [12, 25, 8], [23, 24, 9], [34, 21, 9]].forEach(([x, y, w], i) => {
    c.rect(x, y, w, 14, '#2c2a52');
    for (let k = 0; k < 4; k++) c.rect(x - 1 + k, y - 1 - k, w + 2 - k * 2, 1, k === 3 ? '#5a5f97' : '#474c82');
    for (const [wx, wy] of [[1, 3], [w - 4, 3], [1, 8], [w - 4, 8]]) c.rect(x + wx, y + wy, 2, 3, (i * 2 + wx + wy + Math.floor((f * 4) / n)) % 4 ? '#b98436' : '#6e5136');
  });
  c.hill(35, 1, 7, 0, '#2d3269'); c.snow(f, n, '#8d92c6'); return c.g;
};
export const aurora = (f, n) => {
  const c = canvas('#0f1c33');
  const t = (f / n) * Math.PI * 2;
  for (let x = 0; x < BW; x++) {
    const y = 9 + Math.round(Math.sin(x / 6 + t) * 3 + Math.sin(x / 11 - t) * 2);
    for (let k = 0; k < 11; k++) c.dot(x, y + k, k < 3 ? '#1d6357' : k < 6 ? '#1b4f57' : k < 9 ? '#1b3b54' : '#172c48');
  }
  c.stars(f, 9, '#2b3c60', '#7f94bf');
  c.hill(31, 2, 6, 1, '#1e3353'); c.hill(37, 1, 9, 2, '#274064'); return c.g;
};
export const rink = (f) => {
  const c = canvas('#16294a');
  c.stars(f, 12, '#2c4470', '#7d95c4');
  for (let x = 0; x < BW; x += 6) { const on = (x / 6 + f) % 3; c.dot(x + 2, 5 + (x % 4 ? 1 : 0), ['#c65a4e', '#c79b3f', '#4f9d78'][on]); }
  c.rect(0, 21, BW, 2, '#33507f'); for (let x = 1; x < BW; x += 6) c.rect(x, 23, 1, 4, '#33507f');
  c.rect(0, 27, BW, 25, '#234268');
  for (const [x, y, w] of [[4, 32, 9], [26, 34, 12], [12, 39, 14], [2, 45, 8], [32, 47, 9]]) c.rect(x, y, w, 1, '#31557f');
  return c.g;
};
export const slope = (f, n) => {
  const c = canvas('#1a2b50');
  c.stars(f, 10, '#30467a', '#8298cc');
  for (let x = 0; x < BW; x++) for (let y = Math.floor(16 + x * 0.42); y < BH; y++) c.dot(x, y, y < 18 + x * 0.42 ? '#4c659a' : '#294170');
  const s = Math.floor((f * 22) / n);
  for (const [x, h] of [[8, 9], [30, 9]]) { const px = ((x - s) % 44 + 44) % 44; c.pine(px, Math.floor(17 + px * 0.42), h, '#1b3850', '#3b5a80'); }
  for (let i = 0; i < 7; i++) { const x = ((i * 13 - s * 2) % 44 + 44) % 44; c.rect(x, 34 + (i * 5) % 17, 4, 1, '#36518a'); }
  return c.g;
};

/* -------------------------------------------------------------- indoors */
export const fireside = (f) => {
  const c = canvas('#2b1719');
  for (let y = 0; y < 34; y += 4) { c.rect(0, y, BW, 1, '#371f20'); for (let x = (y / 4) % 2 ? 0 : 5; x < BW; x += 10) c.rect(x, y, 1, 4, '#371f20'); }
  const glow = f % 2;
  for (let y = 10; y < 34; y++) for (let x = 0; x < BW; x++) { const d = Math.hypot((x - 22) / 1.5, y - 30); if (d < 11 + glow) c.dot(x, y, d < 7 + glow ? '#5a2a1c' : '#43211c'); }
  c.rect(0, 34, BW, 18, '#3a2219'); c.rect(0, 34, BW, 1, '#553325');
  for (const [x, y] of [[0, 39], [18, 39], [9, 45], [30, 45]]) c.rect(x, y, 14, 1, '#452a1e');
  return c.g;
};
export const room = (f) => {
  const c = canvas('#1d3230');
  for (let x = 0; x < BW; x += 4) c.rect(x, 0, 1, 30, '#223a37');
  c.rect(4, 4, 11, 13, '#4a3527'); c.rect(5, 5, 9, 11, '#1a2547'); c.rect(9, 5, 1, 11, '#4a3527'); c.rect(5, 10, 9, 1, '#4a3527');
  for (let i = 0; i < 4; i++) c.dot(5 + ((i * 3 + 1) % 9), 5 + ((i * 4 + f) % 11), '#7a88b5');
  c.rect(5, 15, 9, 1, '#8b98bd');
  c.pine(38, 30, 22, '#1f4a34', '#2b6044');
  for (const [x, y, k] of [[38, 12, 0], [36, 16, 1], [40, 17, 2], [37, 21, 0], [41, 22, 1], [34, 25, 2], [39, 26, 0]]) c.dot(x, y, (k + f) % 3 ? ['#b8504a', '#c4973d', '#5b86bd'][k] : '#f0d995');
  c.rect(0, 30, BW, 22, '#3b2a20'); c.rect(0, 30, BW, 1, '#5b4230'); c.rect(6, 35, 32, 6, '#5a2428'); c.rect(8, 36, 28, 4, '#6b2d30');
  return c.g;
};
export const workshop = (f) => {
  const c = canvas('#2c2119');
  for (let x = 0; x < BW; x += 7) c.rect(x, 0, 1, 30, '#241a13');
  c.rect(2, 7, 17, 1, '#59412c'); c.rect(26, 11, 16, 1, '#59412c');
  c.rect(4, 3, 4, 4, '#6d3230'); c.rect(10, 4, 5, 3, '#2f5a45'); c.rect(29, 7, 3, 4, '#37547d'); c.rect(34, 6, 5, 5, '#7a5a2a'); c.rect(36, 6, 1, 5, '#94453c');
  c.dot(22, 2, f % 2 ? '#e5b552' : '#c08f35'); c.rect(20, 0, 5, 2, '#59412c');
  c.rect(0, 30, BW, 22, '#38291d'); c.rect(0, 30, BW, 1, '#5b4530'); for (let y = 36; y < BH; y += 6) c.rect(0, y, BW, 1, '#2f2218');
  return c.g;
};
export const kitchen = (f) => {
  const c = canvas('#33201f');
  for (let y = 0; y < 26; y++) for (let x = 0; x < BW; x++) if ((x % 6 === 0) || (y % 6 === 0)) c.dot(x, y, '#3e2827');
  c.rect(31, 3, 9, 9, '#5b3d2d'); c.rect(32, 4, 7, 7, '#20294a'); c.dot(34 + (f % 3), 5 + (f % 4), '#8895c0');
  c.rect(0, 26, BW, 3, '#6a4a35'); c.rect(0, 29, BW, 23, '#452c22'); for (let x = 3; x < BW; x += 13) c.rect(x, 32, 10, 20, '#4e3327');
  return c.g;
};
export const terminal = (f, n) => {
  const c = canvas('#101820');
  c.rect(0, 0, BW, 3, '#1c2832'); c.dot(2, 1, '#a8514b'); c.dot(4, 1, '#b48e3f'); c.dot(6, 1, '#4e8d61');
  const w = [9, 14, 6, 17, 11, 8, 15, 12, 7, 16];
  for (let i = 0; i < 16; i++) { const k = (i + Math.floor((f * 10) / n)) % 10; c.rect(2, 6 + i * 3, 1, 1, '#4e8d61'); c.rect(4 + (k % 3) * 2, 6 + i * 3, w[k], 1, k % 4 === 1 ? '#5b2f33' : '#1f3a37'); }
  return c.g;
};

/* -------------------------------------------------------- wrapping paper */
const paper = (base, a, b, motif) => (f, n) => {
  const c = canvas(base);
  const s = Math.floor((f * 12) / n); // drifts exactly one tile per loop
  for (let ty = -1; ty < 6; ty++) for (let tx = -1; tx < 5; tx++) {
    const ox = tx * 12 + (ty & 1 ? 6 : 0) + s, oy = ty * 12 + s;
    motif.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && c.dot(ox + i, oy + j, ch === 'a' ? a : b)));
  }
  return c.g;
};
export const paperRed = paper('#3d1319', '#53202a', '#6a3038', ['..a..', 'a.a.a', '.aba.', 'a.a.a', '..a..']);
export const paperGreen = paper('#12301f', '#1d4630', '#2c5b3f', ['..b..', '.aaa.', 'aaaaa', '..a..']);
export const paperNavy = paper('#1a2348', '#2a3666', '#4a568c', ['..b..', '..a..', 'baaab', '..a..', '..b..']);
export const candy = (f, n) => {
  const c = canvas('#451a24');
  const s = Math.floor((f * 16) / n);
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) if ((((x + y - s) % 16) + 16) % 16 < 7) c.dot(x, y, '#5a2631');
  return c.g;
};
