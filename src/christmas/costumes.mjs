/** Costumes and props shared by the GIF scenes and the hero's roaming cast. */
import { S, F } from '../../scripts/gif-kit.mjs';

export const flip = (rows) => rows.map((r) => [...r].reverse().join(''));

/* ------------------------------------------------- skins (body recolours) */
export const GINGER = { o: 'C', O: 'b', h: 'c', Q: 'b' };
export const SNOWMAN = { o: '#EEF3FB', O: '#C3D0E6', h: '#FFFFFF', Q: '#A9B9D6' };
export const ICE = { o: 's', O: 'S', h: '#B6E0FA', Q: 'S' };

/* ------------------------------------------------------------------ hats */
export const elfHat = [S(9, 1, ['...........yy...', '.........eeeyy..', '......eeeee.....', '....eeeeeeee....', '...eeeeeeeeee...', '..eeeeeeeeeeee..', '.rrrrrrrrrrrrrr.', '.rrrrrrrrrrrrrr.'])];
export const antlers = [S(9, 1, ['b..b..........b..b', 'b..b..........b..b', 'bbbb..........bbbb', '..bb..........bb..', '...bb........bb...', '....bb......bb....', '....bb......bb....', '....bb......bb....'])];
export const topper = [S(12, 3, ['..kkkkkkkk..', '..kkkkkkkk..', '..kkkkkkkk..', '..kkkkkkkk..', '..eeeeeeee..', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk'])];
export const guardHat = [S(12, 0, ['..rrrrrrrr..', '.rrrrrrrrrr.', '.rrrryyrrrr.', '.rrryyyyrrr.', '.rrrryyrrrr.', '.rrrrrrrrrr.', '.rrrrrrrrrr.', 'yyyyyyyyyyyy', 'kkkkkkkkkkkk'])];
export const star = (x, y) => S(x, y, ['...yy...', '...yy...', 'yyywwyyy', '.yywwyy.', '..yyyy..', '.yy..yy.']);
export const holly = [S(13, 6, ['.ee....ee.', 'eeeerreeee', '.eeerreee.'])];

/* ------------------------------------------------------------ face parts */
export const beard = (laugh = 0) => [S(11, 15, ['WWWWWWWWWWWWWW', laugh ? 'WWWWWkkkkWWWWW' : 'WWWWWWkkWWWWWW', laugh ? 'WWWWWrrrrWWWWW' : 'WWWWWWWWWWWWWW', '.WWWWWWWWWWWW.', '...WWWWWWWW...', '.....WWWW.....'])];
export const redNose = (big = 0) => [S(16, 14, big ? ['.rr.', 'rrwr', 'rrrr', '.rr.'] : ['.rr.', 'rrwr', '.rr.'])];
export const carrot = [F(17, 14, ['nnnnn', 'nYY..'])];
export const cheeks = [F(12, 14, ['pp']), F(22, 14, ['pp'])];
export const scarf = (c = 'r', d = 0) => [S(10, 17, [c.repeat(16), c.repeat(16)]), S(21 + d, 19, [c.repeat(3), c.repeat(3), 'W' + c + 'W'])];
export const icing = [F(12, 18, ['W..WW..WW..W', '.WW..WW..WW.']), F(13, 9, ['WW..WW..WW', '..WW..WW..']), F(12, 14, ['pp']), F(22, 14, ['pp']), F(17, 16, ['rr'])];
export const collar = [S(10, 18, ['reereereereereer', 'reereereereereer']), S(17, 19, ['yy', 'yy'])];

/* ----------------------------------------------------------------- props */
export const gift = (x, y, c = 'r', b = 'y') => S(x, y, [`.${b}${b}..${b}${b}.`, `..${b}${b}${b}${b}..`, `${c}${c}${c}${b}${b}${c}${c}${c}`, `${b}${b}${b}${b}${b}${b}${b}${b}`, `${c}${c}${c}${b}${b}${c}${c}${c}`, `${c}${c}${c}${b}${b}${c}${c}${c}`, `${c}${c}${c}${b}${b}${c}${c}${c}`]);
export const smallGift = (x, y, c = 'e', b = 'y') => S(x, y, [`.${b}${b}${b}.`, `${c}${c}${b}${c}${c}`, `${b}${b}${b}${b}${b}`, `${c}${c}${b}${c}${c}`, `${c}${c}${b}${c}${c}`]);
export const cane = (x, y) => S(x, y, ['.rWWr.', 'WW..rr', 'r....W', '.....r', '.....W', '.....r', '.....W', '.....r', '.....W', '.....r']);
export const bell = (x, y) => S(x, y, ['..yy..', '.yyyy.', '.yyyy.', '.yyyy.', 'yyyyyy', 'YYYYYY', '..kk..']);
export const flake = (x, y) => F(x, y, ['..s..', 's.s.s', '.sws.', 's.s.s', '..s..']);
export const tree = (x, y, f = 0) => {
  const lit = (k) => ((f + k) % 3 === 0 ? 'w' : 'ryu'[k % 3]);
  return [
    S(x, y, ['.....ee.....', '....eeee....', '...eeeeee...', '....eeee....', '...eeeeee...', '..eeeeeeee..', '...eeeeee...', '..eeeeeeee..', '.eeeeeeeeee.', '..eeeeeeee..', '.eeeeeeeeee.', 'eeeeeeeeeeee', '.....bb.....', '.....bb.....']),
    ...[[5, 2], [7, 4], [4, 5], [6, 7], [3, 8], [8, 8], [5, 10], [2, 11], [9, 11]].map(([dx, dy], k) => F(x + dx, y + dy, [lit(k)])),
    F(x + 4, y - 2, ['.yy.', 'yyyy', '.yy.']),
  ];
};
/* the cat on the shelf, the bird on the lake */
export const cat = (x, y, tail = 0) => [S(x, y, ['k....k..', 'kkkkkk..', 'kykkyk..', 'kkppkk..', '.kkkkkk.', '.kkkkkkk', '.kkkkkkk', '.kk..kk.']), F(x + 8, y + (tail ? 2 : 3), ['.k', '.k', 'kk'])];
export const penguin = (x, y, lean = 0) => S(x + lean, y, ['..kkkk..', '.kkkkkk.', '.kWkkWk.', '.kWnnWk.', 'kkWWWWkk', 'kkWWWWkk', 'kkWWWWkk', '.kWWWWk.', '..nn.nn.']);
