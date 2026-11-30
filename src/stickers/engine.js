// Pixel sticker engine.
// Design space is 36 x 30 cells. It renders into a square 42 x 42 canvas
// (3 cells of margin left/right, 6 top/bottom) so the peel math can treat
// every sticker as a square box.
//
// Rendering pipeline (what makes it read as hand-made pixel art):
//   1. mascot body — hand-shaded, lit from the top-right
//   2. face — protected; nothing may draw over the eyes
//   3. hats + props — each is drawn on its own layer, then
//        a) auto-shaded with a per-colour ramp (highlight top/right, shadow left/bottom)
//        b) given a selective outline in a darker tone of its own colour
//   4. effects — flat, no outline (sparkles, notes, zzz…)
//   5. die-cut white border + faint edge ring

export const DW = 36;
export const DH = 30;
export const SIZE = 42;
const OX = 3;
const OY = 6;

// base colour, highlight, shadow, outline
const RAMP = {
  k: ['#1E1B18', '#3B3733', '#121010', '#060505'],
  K: ['#3A3633', '#57524C', '#26231F', '#121010'],
  g: ['#8A857E', '#A9A39A', '#6B665F', '#3F3B36'],
  G: ['#CFC8BD', '#E7E1D7', '#B1A99A', '#7A7266'],
  w: ['#FFFFFF', '#FFFFFF', '#E6E0D6', '#9A9184'],
  W: ['#F7F1E7', '#FFFFFF', '#DED4C4', '#9A8E7B'],
  c: ['#D9BE96', '#ECD6B4', '#BB9C74', '#7C6244'],
  C: ['#B98B5A', '#D3A775', '#94693E', '#5A3B1F'],
  b: ['#6B4426', '#8B5B36', '#4D301A', '#2B1A0D'],
  B: ['#3B2414', '#56351E', '#29180C', '#140B05'],
  r: ['#E5484D', '#F47A7D', '#B9303A', '#6E1820'],
  R: ['#A8282E', '#C63B42', '#7D1C21', '#470E12'],
  p: ['#F59BB8', '#FBC3D5', '#DA7190', '#8C3B55'],
  P: ['#D9578A', '#E97DA7', '#B13B6A', '#6A2040'],
  y: ['#F7C948', '#FFE58A', '#DA9C1E', '#8A5A12'],
  Y: ['#D99A1E', '#F0B83C', '#AE7612', '#6A4507'],
  n: ['#F4822F', '#FFA760', '#CA601A', '#7A360B'],
  o: ['#EE8458', '#F7A27E', '#C8603C', '#8A3A1F'],
  O: ['#C8603C', '#DE7650', '#A94C2D', '#6C2E17'],
  h: ['#F7A27E', '#FBBC9F', '#EE8458', '#8A3A1F'],
  e: ['#46A758', '#6DC47C', '#2F8040', '#1A4A25'],
  E: ['#2E7D32', '#46A04A', '#1F5A23', '#103214'],
  l: ['#A6DB7E', '#C8EDA7', '#7EBA58', '#3F6B2A'],
  u: ['#4D8EF7', '#80B1FF', '#2D67CD', '#173C80'],
  U: ['#2C5DB8', '#4A7BD6', '#1E428A', '#0F2552'],
  s: ['#8CCBF3', '#B6E0FA', '#5AA6DA', '#28638E'],
  S: ['#A9B8E6', '#C9D4F4', '#8597CF', '#46548A'],
  N: ['#2F4B91', '#4466B3', '#223770', '#111E40'],
  I: ['#F0DDB0', '#FBF0D2', '#D6BE88', '#8C7448'],
  v: ['#9B6BF0', '#BB96FA', '#7449CD', '#3F2380'],
  V: ['#6A40C2', '#8860DB', '#4D2A96', '#2A145A'],
  t: ['#2BB3A3', '#56D0C1', '#1D8A7D', '#0E4D45'],
};

export const PAL = Object.fromEntries(Object.entries(RAMP).map(([k, v]) => [k, v[0]]));
const BODY = new Set(['o', 'O', 'h', 'Q']);
PAL.Q = '#A84E2F'; // deepest body shade (inner legs)

export function createGrid() {
  return Array.from({ length: DH }, () => new Array(DW).fill(null));
}

export function put(g, x, y, c) {
  if (x < 0 || y < 0 || x >= DW || y >= DH) return;
  g[y][x] = c;
}

export function sprite(g, x, y, rows) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '.' || ch === ' ') continue;
      if (ch === '_') { put(g, x + i, y + r, null); continue; } // eraser
      put(g, x + i, y + r, ch);
    }
  }
}

export function line(g, x0, y0, x1, y1, c) {
  let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    put(g, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/* --------------------------------------------------------------- layers */

const at = (L, x, y) => (x < 0 || y < 0 || x >= DW || y >= DH ? null : L[y][x]);

/** Pixel-art shading: light from the top-right. Only shades areas ≥3px thick
 *  along that axis, so thin details (strings, eyes, letters) stay crisp. */
function autoshade(L) {
  const out = L.map((r) => r.slice());
  for (let y = 0; y < DH; y++)
    for (let x = 0; x < DW; x++) {
      const k = L[y][x];
      if (!k || !RAMP[k]) continue;
      const same = (dx, dy) => at(L, x + dx, y + dy) === k;
      const [, hi, lo] = RAMP[k];
      if (!same(0, 1) && same(0, -1) && same(0, -2)) out[y][x] = lo; // bottom edge
      else if (!same(0, -1) && same(0, 1) && same(0, 2)) out[y][x] = hi; // top edge
      else if (!same(-1, 0) && same(1, 0) && same(2, 0)) out[y][x] = lo; // left edge
      else if (!same(1, 0) && same(-1, 0) && same(-2, 0)) out[y][x] = hi; // right edge
    }
  return out;
}

/** Draw something on its own layer, shade + outline it, then composite. */
export function stamp(g, draw, { shade = true, outline = true } = {}) {
  const L = createGrid();
  draw(L);
  const S = shade ? autoshade(L) : L;
  if (outline) {
    for (let y = 0; y < DH; y++)
      for (let x = 0; x < DW; x++) {
        if (L[y][x]) continue;
        // darkest outline among 4-neighbours that belong to this layer
        let best = null;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = at(L, x + dx, y + dy);
          if (!k) continue;
          const o = RAMP[k]?.[3];
          if (o && (!best || o < best)) best = o;
        }
        // outline only into empty space or onto the body — never over the face or other props
        if (best && (!g[y][x] || BODY.has(g[y][x]))) g[y][x] = best;
      }
  }
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (L[y][x]) g[y][x] = S[y][x];
}

/* ---------------------------------------------------------------- body */

// The mascot: 14 x 11 block, side nubs, four stubby legs. Lit from the top-right.
export function drawBody(g, opt = {}) {
  for (let y = 9; y <= 19; y++) for (let x = 11; x <= 24; x++) put(g, x, y, 'o');
  put(g, 11, 9, null); put(g, 24, 9, null);
  for (let x = 13; x <= 23; x++) put(g, x, 9, 'h'); // top light
  for (let y = 10; y <= 17; y++) put(g, 24, y, 'h'); // lit right side
  put(g, 23, 10, 'h');
  for (let y = 10; y <= 19; y++) put(g, 11, y, 'O'); // shaded left side
  put(g, 12, 9, 'O');
  for (let x = 11; x <= 24; x++) put(g, x, 19, 'O'); // underside
  put(g, 24, 18, 'O');
  // left arm
  if (!opt.hideLeft) {
    for (let y = 13; y <= 15; y++) { put(g, 9, y, 'O'); put(g, 10, y, 'o'); }
    put(g, 10, 15, 'O');
  }
  // right arm
  if (opt.raiseRight) {
    for (let y = 7; y <= 13; y++) { put(g, 25, y, 'o'); put(g, 26, y, 'h'); }
    put(g, 25, 7, 'h');
  } else if (!opt.hideRight) {
    for (let y = 13; y <= 15; y++) { put(g, 25, y, 'o'); put(g, 26, y, 'h'); }
    put(g, 25, 15, 'O'); put(g, 26, 15, 'O');
  }
  // legs: outer legs lit, inner legs in shadow
  for (let y = 20; y <= 22; y++) {
    put(g, 12, y, 'O'); put(g, 14, y, 'Q'); put(g, 21, y, 'Q'); put(g, 23, y, 'O');
  }
}

/* ----------------------------------------------------------- expressions */

export const EXPRESSIONS = {
  happy:   { label: 'happy',      words: 'happy smile joy', L: ['.k.', 'k.k'], R: ['.k.', 'k.k'] },
  classic: { label: 'classic',    words: 'neutral classic', L: ['.k.', '.k.'], R: ['.k.', '.k.'] },
  content: { label: 'content',    words: 'calm content relaxed chill', L: ['kkk'], R: ['kkk'] },
  wink:    { label: 'winking',    words: 'wink winking flirty', L: ['.k.', '.k.'], R: ['...', 'kkk'] },
  love:    { label: 'in love',    words: 'love heart eyes crush', L: ['r.r', 'rrr', '.r.'], R: ['r.r', 'rrr', '.r.'] },
  star:    { label: 'starstruck', words: 'star eyes starstruck amazed wow', L: ['.y.', 'yyy', '.y.'], R: ['.y.', 'yyy', '.y.'] },
  shocked: { label: 'shocked',    words: 'shocked surprised omg wow', L: ['kk.', 'kk.'], R: ['.kk', '.kk'], mouth: [[17, 15, ['kk', 'kk']]] },
  dizzy:   { label: 'dizzy',      words: 'dizzy confused dazed', L: ['k.k', '.k.', 'k.k'], R: ['k.k', '.k.', 'k.k'] },
  cool:    { label: 'cool',       words: 'cool sunglasses shades swag', L: [], R: [], extra: [[12, 11, ['kkkkkkkkkkkk', 'kKwkk..kKwkk', '.kkk....kkk.']]] },
  teary:   { label: 'teary',      words: 'sad cry crying tears teary', L: ['k.k', '.k.'], R: ['k.k', '.k.'], extra: [[14, 14, ['s', 's', 's']], [21, 14, ['s', 's', 's']], [13, 17, ['sss']], [20, 17, ['sss']]] },
  grumpy:  { label: 'grumpy',     words: 'angry mad grumpy annoyed', L: ['k..', '.k.', '...', '.k.'], R: ['..k', '.k.', '...', '.k.'] },
  blush:   { label: 'blushing',   words: 'blush shy cute', L: ['.k.', 'k.k'], R: ['.k.', 'k.k'], extra: [[12, 14, ['pp']], [22, 14, ['pp']]] },
  sleepy:  { label: 'sleepy',     words: 'sleepy tired sleeping', L: ['kkk'], R: ['kkk'] },
  grin:    { label: 'grinning',   words: 'grin smile laugh', L: ['.k.', 'k.k'], R: ['.k.', 'k.k'], mouth: [[16, 15, ['k..k', '.kk.']]] },
  singing: { label: 'singing',    words: 'singing', L: ['kkk'], R: ['kkk'], mouth: [[17, 15, ['kk', 'rr']]] },
};

export function drawFace(g, id) {
  const e = EXPRESSIONS[id] || EXPRESSIONS.classic;
  const L = createGrid();
  const place = (rows, x) => sprite(L, x, 14 - rows.length, rows);
  if (e.L.length) place(e.L, 13);
  if (e.R.length) place(e.R, 20);
  for (const [x, y, rows] of e.mouth || []) sprite(L, x, y, rows);
  for (const [x, y, rows] of e.extra || []) sprite(L, x, y, rows);
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (L[y][x]) g[y][x] = RAMP[L[y][x]] ? RAMP[L[y][x]][0] : L[y][x];
}

/* ------------------------------------------------------------------ hats */

// `bottom` is the row the hat's last row lands on (default 9: the brim sits on
// the top row of the head and its outline wraps the next row, eyes stay clear).
export const HATS = {
  party:   { label: 'party hat', phrase: 'in a party hat', rows: ['...yy...', '...pp...', '..pppp..', '..vvvv..', '.pppppp.', '.pppppp.', 'vvvvvvvv'] },
  crown:   { label: 'crown', phrase: 'wearing a crown', rows: ['y...yy...y', 'yy..yy..yy', 'yyyyyyyyyy', 'yyryyyyuyy', 'yyyyyyyyyy'] },
  beanie:  { label: 'beanie', phrase: 'in a beanie', rows: ['.....WW.....', '....WWWW....', '..rrrrrrrr..', '.rrrrrrrrrr.', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR'] },
  cap:     { label: 'cap', phrase: 'in a cap', x: 11, rows: ['...uuuuuuu......', '..uuuuuuuuu.....', '.uuuwuuuuuuu....', '.uuuuuuuuuuu....', 'UUUUUUUUUUUUUUUU'] },
  chef:    { label: 'chef hat', phrase: 'in a chef hat', rows: ['..WWW..WWW..', '.WWWWWWWWWW.', 'WWWWWWWWWWWW', 'WWWWWWWWWWWW', '.WWWWWWWWWW.', '.GWWGWWGWWG.', '.WWWWWWWWWW.', '.WWWWWWWWWW.'] },
  wizard:  { label: 'wizard hat', phrase: 'in a wizard hat', x: 10, rows: ['..........NN....', '.........NNN....', '........NNNN....', '.......NNNNNN...', '......NNNNNNN...', '.....NNNNNNNNN..', '....IIIIIIIIII..', '....IIIIIIIIII..', 'NNNNNNNNNNNNNNNN', '.NNNNNNNNNNNNNN.'] },
  tophat:  { label: 'top hat', phrase: 'in a top hat', rows: ['..kkkkkkkk..', '..kkkkkkkk..', '..kkkkkkkk..', '..kkkkkkkk..', '..rrrrrrrr..', 'kkkkkkkkkkkk', '.kkkkkkkkkk.'] },
  headphones: { label: 'headphones', phrase: 'with headphones', x: 8, y: 5, rows: ['......UUUUUUUU......', '....UU........UU....', '...U............U...', '..U..............U..', '.uuu............uuu.', 'uuuu............uuuu', 'uuuu............uuuu', 'uuuu............uuuu', '.uuu............uuu.'] },
  halo:    { label: 'halo', phrase: 'with a halo', x: 13, y: 3, flat: true, rows: ['..yyyyyy..', 'yY......Yy', '..YyyyyY..'] },
  flower:  { label: 'flower', phrase: 'with a flower', x: 20, y: 5, rows: ['.pp.', 'pyyp', 'pyyp', '.pp.', '..e.'] },
  santa:   { label: 'Santa hat', phrase: 'in a Santa hat', rows: ['............WW', '...........WWW', '........rrrWW.', '.....rrrrrr...', '...rrrrrrrrr..', '..rrrrrrrrrrr.', 'WWWWWWWWWWWWWW', 'WWWWWWWWWWWWWW'] },
  bow:     { label: 'bow', phrase: 'with a bow', x: 19, y: 5, rows: ['pp...pp', 'pppPppp', 'ppPPPpp', 'pppPppp', 'pp...pp'] },
  cowboy:  { label: 'cowboy hat', phrase: 'in a cowboy hat', rows: ['.....CCCCCCCC.....', '....CCCCbCCCCC....', '....CCCCCCCCCC....', '....bbbbbbbbbb....', 'CC..CCCCCCCCCC..CC', '.CCCCCCCCCCCCCCCC.', '..CCCCCCCCCCCCCC..'] },
  gradcap: { label: 'grad cap', phrase: 'in a grad cap', rows: ['.......kk.......', '...kkkkkkkkkk...', 'kkkkkkkkkkkkkkkk', '...kkkkkkkkkk.y.', '...kkkkkkkkkk.y.', '...kkkkkkkkkkyy.'] },
  bunny:   { label: 'bunny ears', phrase: 'with bunny ears', x: 12, y: 1, rows: ['.WW......WW.', 'WWWW....WWWW', 'WppW....WppW', 'WppW....WppW', 'WppW....WppW', 'WWWW....WWWW', '.WW......WW.'] },
  nightcap: { label: 'nightcap', phrase: 'in a nightcap', x: 10, rows: ['....SSSSS.......', '..SSSSSSSSS.....', '.SSSSSSSSSSSS...', '.SSSSSSSSSSSSSS.', 'WWWWWWWWWWWW.SSS', 'WWWWWWWWWWWW.WW.', '.............WW.'] },
  detective: { label: 'deerstalker', phrase: 'in a deerstalker', rows: ['....CCCCCC....', '..CCbCCbCCCC..', '.CCCCCCCCCCCC.', 'CCbCCbCCbCCbCC', 'CCCCCCCCCCCCCC', 'bbbbbbbbbbbbbb'] },
};

export function drawHat(g, id) {
  const h = HATS[id];
  if (!h) return;
  const w = h.rows[0].length;
  const x = h.x ?? 18 - Math.floor(w / 2);
  const y = h.y ?? (h.bottom ?? 9) - h.rows.length + 1;
  stamp(g, (L) => sprite(L, x, y, h.rows), { shade: !h.flat, outline: !h.flat });
}

/* --------------------------------------------------------------- effects */

const EFFECTS = {
  sparkles: [[29, 1, ['..y..', '..y..', 'yywyy', '..y..', '..y..']], [33, 8, ['.y.', 'ywy', '.y.']], [27, 7, ['y']]],
  hearts:   [[28, 1, ['rr.rr', 'rwrrr', 'rrrrr', '.rrr.', '..r..']], [33, 7, ['r.r', 'rrr', '.r.']]],
  zzz:      [[27, 5, ['UUUU', '..U.', '.U..', 'UUUU']], [32, 1, ['uuu', '..u', '.u.', 'uuu']]],
  notes:    [[28, 1, ['..yy', '..y.', '..y.', 'yyy.', 'yyy.']], [32, 5, ['.yy', '.y.', 'yy.', 'yy.']], [26, 7, ['y']]],
  sweat:    [[27, 6, ['.s.', 'sss', 'sws', '.s.']]],
  confetti: [[27, 2, ['rr']], [31, 4, ['y', 'y']], [34, 1, ['u']], [29, 7, ['ee']], [33, 9, ['p', 'p']], [3, 2, ['v', 'v']], [6, 5, ['pp']], [1, 7, ['y']]],
  stars:    [[28, 1, ['..y..', '.yyy.', 'yywyy', '.yyy.', '.y.y.']], [33, 8, ['y']]],
  exclaim:  [[29, 1, ['rr', 'rr', 'rr', 'rr', '..', 'rr']]],
  question: [[28, 1, ['.kkk.', 'k...k', '...k.', '..k..', '.....', '..k..']]],
  anger:    [[27, 3, ['rr.rr', 'r...r', '.....', 'r...r', 'rr.rr']]],
  steam:    [[27, 2, ['.G', 'G.', '.G', 'G.']], [30, 1, ['G.', '.G', 'G.', '.G']]],
  snow:     [[28, 2, ['.s.', 'sws', '.s.']], [33, 6, ['s']], [3, 3, ['.s.', 'sws', '.s.']], [6, 7, ['s']]],
  rain:     [[27, 0, ['s', 's']], [31, 3, ['s', 's']], [34, 1, ['s', 's']], [2, 2, ['s', 's']], [6, 0, ['s', 's']]],
  sizzle:   [[29, 7, ['yy']], [32, 9, ['y']], [31, 5, ['Y']], [34, 7, ['yy']]],
};

export function drawEffect(g, id, side = 'right') {
  const list = EFFECTS[id];
  if (!list) return;
  stamp(g, (L) => {
    for (const [x, y, rows] of list) {
      if (side === 'left' && x > 20) {
        const w = Math.max(...rows.map((r) => r.length));
        sprite(L, DW - (x + w), y, rows.map((r) => r.split('').reverse().join('')));
      } else sprite(L, x, y, rows);
    }
  }, { shade: false, outline: false });
}

/* ------------------------------------------------------------ pixel font */

const FONT = {
  A: ['.k.', 'k.k', 'kkk', 'k.k', 'k.k'], B: ['kk.', 'k.k', 'kk.', 'k.k', 'kk.'],
  C: ['.kk', 'k..', 'k..', 'k..', '.kk'], D: ['kk.', 'k.k', 'k.k', 'k.k', 'kk.'],
  E: ['kkk', 'k..', 'kk.', 'k..', 'kkk'], F: ['kkk', 'k..', 'kk.', 'k..', 'k..'],
  G: ['.kk', 'k..', 'k.k', 'k.k', '.kk'], H: ['k.k', 'k.k', 'kkk', 'k.k', 'k.k'],
  I: ['kkk', '.k.', '.k.', '.k.', 'kkk'], K: ['k.k', 'k.k', 'kk.', 'k.k', 'k.k'],
  L: ['k..', 'k..', 'k..', 'k..', 'kkk'], M: ['k...k', 'kk.kk', 'k.k.k', 'k...k', 'k...k'],
  N: ['k..k', 'kk.k', 'k.kk', 'k..k', 'k..k'], O: ['.k.', 'k.k', 'k.k', 'k.k', '.k.'],
  P: ['kk.', 'k.k', 'kk.', 'k..', 'k..'], R: ['kk.', 'k.k', 'kk.', 'k.k', 'k.k'],
  S: ['.kk', 'k..', '.k.', '..k', 'kk.'], T: ['kkk', '.k.', '.k.', '.k.', '.k.'],
  U: ['k.k', 'k.k', 'k.k', 'k.k', 'kkk'], W: ['k...k', 'k...k', 'k.k.k', 'kk.kk', 'k...k'],
  X: ['k.k', 'k.k', '.k.', 'k.k', 'k.k'], Y: ['k.k', 'k.k', '.k.', '.k.', '.k.'],
  '+': ['...', '.k.', 'kkk', '.k.', '...'], 1: ['.k.', 'kk.', '.k.', '.k.', 'kkk'],
  '!': ['k', 'k', 'k', '.', 'k'], '?': ['kk.', '..k', '.k.', '...', '.k.'],
};

// A wooden sign board with lettering, held in front of the body.
export function drawSign(g, text, fill = 'W', ink = 'k') {
  const glyphs = text.split('').map((ch) => FONT[ch]);
  const textW = glyphs.reduce((s, gl) => s + gl[0].length, 0) + glyphs.length - 1;
  const w = textW + 4;
  const h = 7; // border + 5 rows of lettering + border
  const x0 = 18 - Math.ceil(w / 2);
  const y0 = 16; // leaves a clear band of body under the eyes
  // board (shaded + outlined like any prop)
  stamp(g, (L) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(L, x0 + x, y0 + y, y === h - 1 || x === 0 ? 'C' : fill);
    for (let x = 1; x < w; x++) put(L, x0 + x, y0, 'C');
    for (let y = 1; y < h; y++) put(L, x0 + w - 1, y0 + y, 'C');
  }, { shade: true, outline: true });
  // lettering is flat ink — never shaded
  stamp(g, (L) => {
    let cx = x0 + 2;
    for (const gl of glyphs) {
      sprite(L, cx, y0 + 1, gl.map((r) => r.replace(/k/g, ink)));
      cx += gl[0].length + 1;
    }
  }, { shade: false, outline: false });
}

/* ------------------------------------------------------------- rendering */

export function render(g) {
  const N = SIZE;
  const cells = Array.from({ length: N }, () => new Array(N).fill(null));
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (g[y][x]) cells[y + OY][x + OX] = PAL[g[y][x]] || g[y][x];

  // die-cut outline: rounded dilation of radius 2, then a faint edge ring
  const filled = (x, y) => x >= 0 && y >= 0 && x < N && y < N && cells[y][x];
  const outline = Array.from({ length: N }, () => new Array(N).fill(0));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (cells[y][x]) { outline[y][x] = 2; continue; }
      let best = 0;
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          if (!filled(x + dx, y + dy)) continue;
          const d = dx * dx + dy * dy;
          if (d <= 4) best = 2;
          else if (d <= 9 && best < 1) best = 1;
        }
      outline[y][x] = best;
    }

  let k = 0;
  let bx0 = N, by0 = N, bx1 = 0, by1 = 0; // bounding box of the die-cut, in cells
  const runs = [];
  const colAt = (x, y) => cells[y][x] || (outline[y][x] === 2 ? '#FFFFFF' : 'edge');
  for (let y = 0; y < N; y++) {
    let x = 0;
    while (x < N) {
      if (!outline[y][x]) { x++; continue; }
      const col = colAt(x, y);
      let x2 = x + 1;
      while (x2 < N && outline[y][x2] && colAt(x2, y) === col) x2++;
      k = Math.max(k, (x2 + y + 1) / N);
      if (x < bx0) bx0 = x; if (x2 > bx1) bx1 = x2;
      if (y < by0) by0 = y; if (y + 1 > by1) by1 = y + 1;
      runs.push([x, y, x2 - x, col]);
      x = x2;
    }
  }

  let body = '';
  for (const [x, y, w, col] of runs) {
    if (col === 'edge') body += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="#2B1D10" fill-opacity="0.09"/>`;
    else body += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${col}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${N * 8}" height="${N * 8}" shape-rendering="crispEdges">${body}</svg>`;
  return { svg, k: Math.min(Math.max(k, 1.05), 2), bbox: { x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 } };
}
