/**
 * The Christmas Drop: 50 scenes. Same `scene(f)` contract as
 * scripts/build-gifs.mjs, plus a `back` (painted backdrop, see backdrops.mjs).
 * The mascot stands on x 11-24, y 9-22 of a 36 x 30 grid.
 */
import { S, F, B, Ln, SIGN, cyc, NOTE, NOTE2, SPARK, SPARK_BIG, HEART, HEART_BIG, Z, ZBIG, SWEAT, DROP, flameA, flameB, eyes, mouth, confetti, steam } from '../../scripts/gif-kit.mjs';
import { night, forest, village, aurora, rink, slope, fireside, room, workshop, kitchen, terminal, paperRed, paperGreen, paperNavy, candy } from './backdrops.mjs';
import { GINGER, SNOWMAN, ICE, flip, elfHat, antlers, topper, guardHat, star, holly, beard, redNose, carrot, cheeks, scarf, icing, collar, gift, smallGift, cane, bell, flake, tree, cat, penguin } from './costumes.mjs';

export const SCENES = [];
const gif = (id, title, tags, back, n, delay, scene) => SCENES.push({ id: `xmas-${id}`, title, tags: `christmas xmas holiday ${tags}`, back, n, delay, scene });
const step = (f) => ({ legs: f % 2 ? 'stepA' : 'stepB', l: f % 2 ? 'out' : 'down', r: f % 2 ? 'down' : 'out' });
const puff = (x, y, k) => F(x, y, k % 2 ? ['.W.', 'WWW'] : ['W.W', '.W.']);

/* ---------------------------------------------------------- the classics */
gif('ho-ho-ho', 'Ho ho ho', 'santa claus laugh beard', paperRed, 8, 120, (f) => ({
  dy: f % 2 ? -1 : 0, expr: f % 2 ? 'happy' : 'content', hat: 'santa', att: beard(f % 2),
  fg: [F(f % 2 ? 1 : 2, 6, ['r.r.rrr', 'rrr.r.r', 'r.r.rrr']), f % 4 > 1 && F(28, 11, ['r.r.rrr', 'rrr.r.r', 'r.r.rrr'])], cap: 'Ho ho ho!',
}));
gif('red-nose', 'Follow the nose', 'rudolph reindeer red nose antlers glow', night, 8, 150, (f) => {
  const on = f % 4 < 2;
  return { expr: 'happy', legs: f % 2 ? 'stepA' : 'stepB', att: [antlers, collar, redNose(on)], fg: on ? [B(12, 15, ['rr']), B(22, 15, ['rr']), B(28, 14, ['rr.r']), B(4, 14, ['r.rr'])] : [], cap: 'Follow the nose' };
});
gif('elf-mode', 'Elf mode on', 'elf workshop hammer toy making', workshop, 8, 110, (f) => {
  const hit = f % 4 === 3;
  return { expr: hit ? 'content' : 'happy', r: hit ? 'out' : 'up', att: [elfHat, hit ? S(27, 13, ['bbbgg', '...gg', '...gg']) : S(25, 2, ['gggg', 'gggg', '.bb.', '.bb.', '.bb.'])],
    fg: [S(27, 19, ['.rrrr..', 'rruurr.', 'rrrrrrr', '.k..k..']), hit && F(30, 16, ['y.y', '.w.'])], cap: 'Elf mode: on' };
});
gif('stay-frosty', 'Stay frosty', 'snowman carrot nose scarf top hat cold', forest, 8, 160, (f) => ({
  skin: SNOWMAN, dx: cyc(f, [0, 0, 1, 1, 0, 0, -1, -1]), expr: 'classic', l: 'out', r: f % 2 ? 'up' : 'out', att: [topper, carrot, scarf('r', f % 2)], cap: 'Stay frosty',
}));
gif('lit', 'Lit', 'christmas tree costume lights lit star', paperGreen, 9, 140, (f) => ({
  dy: cyc(f, [0, -1, 0]), expr: 'grin', l: 'out', r: 'out',
  att: [star(14, -1), S(9, 15, ['.eeeeeeeeeeeeeeee.', 'eeeeeeeeeeeeeeeeee', '..eeeeeeeeeeeeee..', '.eeeeeeeeeeeeeeee.', 'eeeeeeeeeeeeeeeeee', 'eeeeeeeeeeeeeeeeee']), S(13, 5, ['...eeee...', '..eeeeee..', '.eeeeeeee.', 'eeeeeeeeee']),
    ...[[10, 16], [14, 16], [18, 16], [22, 16], [12, 19], [16, 19], [20, 19], [24, 19]].map(([x, y], k) => F(x, y, [(f + k) % 3 ? ['rr', 'yy', 'uu'][k % 3] : 'ww']))], cap: 'I am so lit',
}));
gif('freshly-baked', 'Freshly baked', 'gingerbread cookie icing man', kitchen, 8, 130, (f) => ({
  skin: GINGER, dx: cyc(f, [0, 1, 0, -1]), dy: f % 2 ? -1 : 0, expr: 'grin', l: f % 2 ? 'up' : 'out', r: f % 2 ? 'out' : 'up', att: [icing], fg: steam(f), cap: 'Freshly baked',
}));
gif('surprise', 'Surprise', 'gift box present jump pop open', paperNavy, 10, 120, (f) => {
  const y = [9, 9, 9, 4, -1, -3, -2, -1, -2, -1][f];
  const open = f >= 3;
  return { dy: y, expr: open ? 'star' : 'none', l: open ? 'up' : 'hidden', r: open ? 'up' : 'hidden', legs: 'tuck',
    fg: [S(8, 17, ['rrrrrrrryyyyrrrrrrrr', 'rrrrrrrryyyyrrrrrrrr', 'rrrrrrrryyyyrrrrrrrr', 'yyyyyyyyyyyyyyyyyyyy', 'yyyyyyyyyyyyyyyyyyyy', 'rrrrrrrryyyyrrrrrrrr', 'rrrrrrrryyyyrrrrrrrr', 'rrrrrrrryyyyrrrrrrrr', 'rrrrrrrryyyyrrrrrrrr']),
      open ? S(28, 7 + Math.min(f - 3, 4) * 3, ['RR...', 'RRRR.', '.RRRR', '...RR']) : S(6, 13 + (f % 2), ['......yyyyyyyyyyyy......', '........yyyyyyyy........', 'RRRRRRRRRRyyyyRRRRRRRRRR', 'RRRRRRRRRRyyyyRRRRRRRRRR']),
      open && confetti(f, 1).slice(0, 5)], cap: open ? 'Surprise!' : 'Do not shake' };
});
gif('special-delivery', 'Special delivery', 'chimney santa stuck roof delivery', night, 10, 130, (f) => {
  const y = [-3, -3, -1, 2, 4, 4, 4, 4, 4, 4][f];
  const stuck = f >= 4;
  return { dy: y, dx: stuck ? cyc(f, [1, -1]) : 0, expr: stuck ? 'shocked' : 'happy', hat: 'santa', l: 'up', r: 'up', legs: 'tuck',
    fg: [S(6, 19, ['WWWWWWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWWWWWW']), S(8, 21, ['RRRRRRGRRRRRRRGRRRRR', 'GGGGGGGGGGGGGGGGGGGG', 'RRRGRRRRRRRGRRRRRRRR', 'GGGGGGGGGGGGGGGGGGGG', 'RRRRRRGRRRRRRRGRRRRR', 'GGGGGGGGGGGGGGGGGGGG', 'RRRGRRRRRRRGRRRRRRRR', 'RRRGRRRRRRRGRRRRRRRR']),
      stuck && F(28, 3, SWEAT), stuck && f % 2 && F(5, 5, SWEAT)], cap: stuck ? 'Too many cookies' : 'Special delivery' };
});
gif('on-my-way', 'On my way', 'sleigh santa flying sky travel', aurora, 8, 110, (f) => ({
  dy: cyc(f, [-3, -4, -5, -4]), expr: 'happy', hat: 'santa', r: 'up', legs: 'tuck',
  att: [S(7, 16, ['r..................r', 'rr................rr', 'rrrrrrrrrrrrrrrrrrrr', 'rrryyrrrryyrrrryyrrr', '.rrrrrrrrrrrrrrrrrr.', '...y..........y.....', 'yyyyyyyyyyyyyyyyyyyyy'])],
  fg: [B(0, 11 + (f % 2) * 3, ['yy.y']), B(1, 17 - (f % 2) * 3, ['y.yy']), B(3, 21, [f % 2 ? 'y..y' : '.yy.'])], cap: 'On my way',
}));
gif('cocoa-oclock', "Cocoa o'clock", 'hot chocolate cocoa marshmallow mug warm drink', fireside, 10, 150, (f) => {
  const sip = f === 5 || f === 6;
  return { dy: sip ? -1 : 0, expr: sip ? 'content' : 'blush', hat: 'beanie', l: sip ? 'up' : 'down',
    att: [S(0, sip ? 6 : 11, ['..WW.WW..', '..WWBWWB.', '..rrrrrrr', 'rrrWWWWWr', 'r.rrrrrrr', 'rrrWWWWWr', '..rrrrrrr', '..rrrrrrr']), !sip && F(3, 6, f % 2 ? ['.G', 'G.', '.G'] : ['G.', '.G', 'G.'])], fg: [f > 6 && F(28, 6 - (f - 7), HEART)], cap: "Cocoa o'clock" };
});

/* ------------------------------------------------------------ snow day */
gif('snowball-fight', 'Snowball fight', 'snowball throw fight winter snow', forest, 10, 90, (f) => {
  const thrown = f >= 4;
  return { dx: f === 3 ? -1 : f === 4 ? 1 : 0, expr: 'grumpy', hat: 'beanie', r: f < 4 ? 'up' : 'out',
    fg: [!thrown ? S(24, 3, ['.WW.', 'WWWW', 'WWWW', '.WW.']) : S(24 + (f - 3) * 3, 7 + Math.round(((f - 6) ** 2) / 3), ['.WW.', 'WWWW', 'WWWW', '.WW.']), thrown && B(20 + (f - 3) * 2, 9, ['WW.W']),
      S(1, 21, ['..WW....', '.WWWW...', '.WWWWWW.', 'WWWWWWWW'])], cap: thrown ? 'Take that!' : 'Snowball fight' };
});
gif('direct-hit', 'Direct hit', 'snowball hit splat face oops', village, 10, 110, (f) => {
  const hit = f >= 4;
  return { dx: hit ? (f === 4 ? -2 : -1) : 0, expr: hit ? 'none' : 'happy', l: hit ? 'out' : 'down', r: hit ? 'out' : 'down', hat: 'beanie',
    att: hit ? [S(12, 10, ['.WWWWWWWWW..', 'WWWWWWWWWWW.', 'WWkkWWWWkkWW', 'WWWWWWWWWWWW', '.WWWWWWWWWW.']), F(14, 15 + (f % 3), ['W', 'W']), F(21, 15 + ((f + 1) % 3), ['W'])] : [],
    fg: [!hit && S(33 - f * 3, 9, ['.WW.', 'WWWW', 'WWWW', '.WW.']), f === 4 && F(5, 7, ['W..W', '....', 'W..W']), f === 5 && F(28, 6, ['W.W', '...', '.W.'])], cap: hit ? 'Okay, it is war' : 'Nice weather' };
});
gif('snow-angel', 'Snow angel', 'snow angel wings lying cute', rink, 8, 150, (f) => {
  const up = f % 2;
  return { expr: 'content', hat: 'halo', l: up ? 'up' : 'out', r: up ? 'up' : 'out', legs: up ? 'stand' : 'tuck',
    bg: [S(1, up ? 6 : 11, ['..WWWWWWW', '.WWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', '.WWWWWWWW', '..WWWWWWW', '...WWWWWW', '.....WWWW']), S(26, up ? 6 : 11, flip(['..WWWWWWW', '.WWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', '.WWWWWWWW', '..WWWWWWW', '...WWWWWW', '.....WWWW']))], att: cheeks, cap: 'Certified angel' };
});
gif('smooth-moves', 'Smooth moves', 'ice skating skate rink glide', rink, 12, 90, (f) => {
  const a = (f / 12) * Math.PI * 2;
  const right = Math.cos(a) > 0;
  return { dx: Math.sin(a) * 6, dy: f % 6 === 0 ? -2 : 0, expr: 'cool', l: right ? 'out' : 'up', r: right ? 'up' : 'out', att: [scarf('u', right ? -9 : 0), F(11, 23, ['ggggg']), F(20, 23, ['ggggg'])], fg: [B(right ? 1 : 30, 23, ['ss.s'])], cap: 'Smooth moves' };
});
gif('wheee', 'Wheee', 'sled sledding toboggan downhill fast fun', slope, 8, 80, (f) => ({
  dy: cyc(f, [0, -1, -3, -2, 0, 0, -1, 0]), expr: 'grin', hat: 'beanie', l: 'up', r: 'up', legs: 'tuck', att: [S(8, 21, ['..............rrr...', 'rrrrrrrrrrrrrrrrrr..', '...b.......b.....r..', 'bbbbbbbbbbbbbbbbbbbb'])], fg: [puff(3, 23, f), puff(0, 20, f + 1), B(0, 11, ['WWW'])], cap: 'Wheeeee!',
}));
gif('downhill', 'Downhill from here', 'ski skiing poles goggles mountain', slope, 8, 100, (f) => ({
  dx: cyc(f, [-2, -1, 0, 1, 2, 1, 0, -1]), expr: 'none', l: 'out', r: 'out', legs: 'tuck',
  att: [S(11, 10, ['kkkkkkkkkkkkkk', 'kuuuuuuuuuuswk', 'kuuuuuuuuuusuk', 'kkkkkkkkkkkkkk']), mouth(16, 16, ['kkkk']), Ln(7, 12, 4, 23, 'g'), Ln(28, 12, 31, 23, 'g'), S(7, 22, ['y.....................', 'yyyyyyyyyyyyyyyyyyyyyy'])], hat: 'beanie', fg: [puff(1, 25, f), puff(30, 26, f + 1)], cap: 'Downhill from here',
}));
gif('shovel-it-off', 'Shovel it off', 'shovel snow driveway chore work', village, 8, 130, (f) => {
  const toss = f % 4 >= 2;
  return { expr: 'grumpy', hat: 'beanie', r: toss ? 'up' : 'out', att: [toss ? [Ln(26, 7, 29, 4, 'b'), S(28, 0, ['ggggg', 'ggggg', '.ggg.'])] : [Ln(27, 13, 29, 19, 'b'), S(27, 19, ['ggggg', 'ggggg', '.ggg.'])]],
    fg: [S(25, 23, ['..WWWWW...', '.WWWWWWWW.', 'WWWWWWWWWW']), toss && F(cyc(f, [0, 0, 24, 20]), cyc(f, [0, 0, 0, 3]), ['.WW.', 'WWWW', '.WW.']), F(7, 6 + (f % 4), SWEAT)], cap: 'It just keeps coming' };
});
gif('chill-buddies', 'Chill buddies', 'penguin friends waddle cute ice', aurora, 8, 160, (f) => ({
  dx: 4 + (f % 2 ? 1 : 0), expr: 'happy', l: f % 2 ? 'out' : 'down', att: scarf('t'), fg: [penguin(2, 14, f % 2), S(3 + (f % 2), 12, ['.rrrr.', 'rrrrrr'])], cap: 'Chill buddies',
}));
gif('snow-globe', 'Snow globe mode', 'snow globe glass shake swirl', paperNavy, 10, 100, (f) => {
  const a = (f / 10) * Math.PI * 2;
  return { dx: f < 4 ? cyc(f, [1, -1]) : 0, expr: f < 4 ? 'dizzy' : 'happy', legs: 'tuck',
    bg: [S(5, 0, ['.........ssssssss.........', '......ssssssssssssss......', '....ssssssssssssssssss....', '...ssssssssssssssssssss...', '..ssssssssssssssssssssss..', '.ssssssssssssssssssssssss.', '.ssssssssssssssssssssssss.', ...Array(9).fill('ssssssssssssssssssssssssss'), '.ssssssssssssssssssssssss.', '.ssssssssssssssssssssssss.', '..ssssssssssssssssssssss..', '...ssssssssssssssssssss...'])],
    fg: [S(7, 21, ['WWWWWWWWWWWWWWWWWWWWWW', 'RRRRRRRRRRRRRRRRRRRRRR', 'rrrrrrrrryyyyrrrrrrrrr', 'RRRRRRRRRRRRRRRRRRRRRR']), F(9, 4, ['.ww', 'ww.', 'w..']), ...Array.from({ length: 10 }, (_, i) => F(Math.round(17.5 + Math.cos(a + i * 0.63) * (9 + (i % 3))), Math.round(10 + Math.sin(a * (i % 2 ? 1 : 2) + i * 1.9) * 8), ['w']))], cap: 'Snow globe mode' };
});
gif('code-freeze', 'Code freeze', 'code freeze ice block frozen developer deploy', terminal, 8, 160, (f) => ({
  skin: ICE, dx: cyc(f, [0, 0, 0, 0, 1, -1, 1, -1]), expr: 'none', l: 'hidden', r: 'hidden',
  bg: [S(7, 5, Array(20).fill('s'.repeat(22)))], att: [eyes(14 + (f % 4 < 2 ? 0 : 1), 21 + (f % 4 < 2 ? 0 : 1)), mouth(16, 15, ['kWkW']), F(12, 6, ['www']), F(9, 8, ['w', 'w', 'w', 'w'])],
  fg: [F(8, 25, ['s', 's']), F(14, 25, ['s', 's', 's']), F(22, 25, ['s', 's']), F(27, 25, ['s', 's', 's']), f % 4 === 0 && F(29, 3, SPARK)], cap: 'Code freeze',
}));

/* ------------------------------------------------------------- feelings */
gif('meet-me-here', 'Meet me here', 'mistletoe kiss love romance', paperGreen, 8, 150, (f) => ({
  expr: f % 4 === 3 ? 'love' : 'content', att: [cheeks, mouth(17, 16, ['rr'])], fg: [Ln(18, 0, 18 + cyc(f, [0, 1, 0, -1]), 2, 'r'), S(14 + cyc(f, [0, 1, 0, -1]), 2, ['..eerree..', '.eeeeeeee.', 'eee.WW.eee', '....WW....']), F(29, 12 - (f % 4) * 3, HEART), F(3, 13 - ((f + 2) % 4) * 3, HEART_BIG)], cap: 'Meet me here',
}));
gif('fa-la-la', 'Fa la la', 'carol caroling singing song music', village, 8, 130, (f) => ({
  expr: f % 2 ? 'singing' : 'content', hat: 'tophat', att: [scarf('e'), S(12, 19, ['rrrrrrrrrrrr', 'rWWWWrrWWWWr', 'rWkkWrrWkkWr', 'rrrrrrrrrrrr'])], fg: [F(29, 9 - (f % 4) * 2, NOTE), F(2, 9 - ((f + 2) % 4) * 2, NOTE2), F(32, 14 - ((f + 1) % 4) * 2, NOTE2)], cap: cyc(Math.floor(f / 2), ['Fa', 'Fa la', 'Fa la la', 'Fa la la!']),
}));
gif('jingle', 'Jingle all the way', 'jingle bells ring bell music', paperRed, 6, 90, (f) => ({
  dy: f % 2 ? -1 : 0, expr: 'grin', hat: 'santa', l: f % 2 ? 'up' : 'out', r: f % 2 ? 'out' : 'up', att: [f % 2 ? [bell(6, 0), bell(28, 12)] : [bell(1, 12), bell(24, 0)]], fg: [f % 2 ? B(3, 2, ['y', '.', 'y']) : B(33, 2, ['y', '.', 'y'])], cap: 'Jingle all the way',
}));
gif('star-quality', 'Star quality', 'star tree topper top shine', night, 10, 130, (f) => {
  const placed = f >= 5;
  return { dy: placed ? 1 : [0, -1, -2, -2, -1][f], dx: -5, expr: placed ? 'star' : 'happy', r: placed ? 'down' : 'up', legs: placed ? 'stand' : 'tuck',
    fg: [S(23, 10, ['.....ee.....', '....eeee....', '...eeeeee...', '..eeeeeeee..', '...eeeeee...', '..eeeeeeee..', '.eeeeeeeeee.', '..eeeeeeee..', '.eeeeeeeeee.', 'eeeeeeeeeeee', '.....bb.....', '.....bb.....']), star(25, placed ? 4 : [1, 0, 0, 1, 3][f]), ...[[27, 14], [30, 16], [26, 18], [31, 19]].map(([x, y], i) => placed && F(x, y, [(f + i) % 2 ? 'r' : 'y'])), placed && f % 2 && F(21, 2, SPARK), placed && f % 2 && F(33, 3, SPARK)], cap: placed ? 'Nailed it' : 'Almost there' };
});
gif('totally-tangled', 'Totally tangled', 'lights tangled string mess wires', room, 9, 130, (f) => ({
  dx: cyc(f, [0, 1, -1]), expr: 'dizzy', l: 'out', r: 'out',
  att: [Ln(11, 15, 24, 17, 'E'), Ln(24, 17, 11, 19, 'E'), Ln(11, 10, 24, 8, 'E'), Ln(8, 12, 11, 15, 'E'), Ln(24, 8, 28, 12, 'E'), ...[[12, 14], [16, 15], [20, 16], [23, 18], [18, 19], [13, 19], [14, 9], [19, 7], [27, 10]].map(([x, y], k) => F(x, y, (f + k) % 3 ? ['rr', 'yy', 'uu'][k % 3] && [['rr', 'yy', 'uu'][k % 3], ['rr', 'yy', 'uu'][k % 3]] : ['ww', 'ww']))], fg: [Ln(28, 13, 33, 24, 'E'), Ln(33, 24, 25, 26, 'E'), F(31, 21, [(f % 3) ? 'pp' : 'ww', 'pp'])], cap: 'Totally tangled',
}));
gif('stuffed', 'Stuffed', 'stocking hanging fireplace peek', fireside, 8, 160, (f) => ({
  dy: cyc(f, [2, 1, 0, 0, 0, 1, 2, 3]), expr: 'happy', l: 'up', r: 'up', legs: 'tuck',
  fg: [S(8, 16, ['WWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWW', '.rrrrrrrrrrrrrrrrrr.', '.rrrrrrrrrrrrrrrrrr.', '.rrreerrrrrrrrrrrrr.', '.rrreerrrrrrrrrrrrrrrr', '.rrrrrrrrrrrrrrrrrrrrrrr', '..rrrrrrrrrrrrrrrrrrWWWW', '...rrrrrrrrrrrrrrrrrWWWW', '.....rrrrrrrrrrrrrrrWWW.'])], cap: 'Stocking stuffer',
}));
gif('crack-on', 'Crack on', 'nutcracker soldier jaw nut', paperNavy, 8, 130, (f) => {
  const open = f % 4 < 2;
  return { expr: 'classic', att: [guardHat, S(13, 15, open ? ['kkkkkkkkkk', 'kWWWWWWWWk', 'k........k'.replace(/\./g, 'R'), 'kWWWWWWWWk'] : ['WWWWWWWWWW', 'kkkkkkkkkk']), F(12, 20, ['y']), F(23, 20, ['y'])], fg: [open ? S(28, 12, ['.CC.', 'CCCC', 'CCCC', '.CC.']) : F(27, 11, ['C..C', '.y..', 'C..C', '..C.']), !open && F(31, 6, SPARK)], cap: open ? 'Crack' : 'Crack on!' };
});
gif('sugar-rush', 'Sugar rush', 'candy cane sweet sugar hyper', candy, 6, 70, (f) => ({
  dx: f % 2 ? 1 : -1, dy: f % 3 ? -1 : 0, expr: 'star', l: 'up', r: 'up', att: [cane(4, 3), S(26, 3, flip(['.rWWr.', 'WW..rr', 'r....W', '.....r', '.....W', '.....r', '.....W', '.....r', '.....W', '.....r'])), mouth(16, 15, ['kkkk', '.rr.'])], cap: 'Sugar rush',
}));
gif('santa-wont-notice', "Santa won't notice", 'cookies milk eating steal santa plate', kitchen, 10, 140, (f) => {
  const bite = Math.floor(f / 2);
  return { expr: f === 9 ? 'shocked' : 'happy', l: f % 2 && f < 9 ? 'up' : 'out', att: [f < 9 && mouth(17, 15, f % 2 ? ['kk'] : ['kkk', '.k.']), F(12, 15, ['C']), F(23, 16, ['C'])],
    fg: [S(0, 17, ['GGGGGGGGGG', '.GGGGGGGG.']), ...Array.from({ length: 4 - Math.min(4, bite) }, (_, i) => S([1, 5, 1, 5][i], [14, 14, 11, 11][i], ['CbCC', 'CCbC', 'bCCC'])), S(28, 13, ['ssssss', 'sWWWWs', 'sWWWWs', 'sWWWWs', 'sWWWWs', 'ssssss'])], cap: f === 9 ? 'Uh oh' : "Santa won't notice" };
});
gif('checking-it-twice', 'Checking it twice', 'naughty nice list scroll santa check', fireside, 10, 160, (f) => {
  const rows = Math.min(5, Math.floor(f / 1.6));
  return { expr: 'none', hat: 'santa', r: 'up', att: [S(12, 10, ['yyyyy..yyyyy', 'ywkwyyyywkwy', 'yyyyy..yyyyy']), beard(0)],
    fg: [S(25, 5, ['CCCCCCCCCC', ...Array(17).fill('.WWWWWWWW.'), 'CCCCCCCCCC']), ...Array.from({ length: 5 }, (_, i) => F(30, 8 + i * 3, ['GGG'])), ...Array.from({ length: rows }, (_, i) => F(27, 7 + i * 3, i === 3 ? ['r.', '.r'] : ['.e', 'e.']))], cap: f < 5 ? 'Checking it once' : 'Checking it twice' };
});

/* ----------------------------------------------------------- traditions */
gif('dear-santa', 'Dear Santa', 'letter wish list writing mail', room, 8, 150, (f) => ({
  expr: 'content', r: 'out', att: [S(10, 17, ['WWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWW']), F(12, 18, ['kkkk'.slice(0, Math.min(4, f + 1))]), f > 2 && F(12, 20, ['g'.repeat(Math.min(11, (f - 2) * 3))]), S(14 + f, 13 + (f % 2), ['...yy', '..yy.', '.yy..', 'k....'])], fg: [f > 5 && F(29, 5, HEART_BIG)], cap: f < 5 ? 'Dear Santa' : 'I was mostly good',
}));
gif('ugly-sweater', 'Ugly sweater day', 'ugly sweater jumper knit fashion', paperGreen, 8, 150, (f) => ({
  dx: cyc(f, [0, 1, 0, -1]), expr: 'cool', l: f % 2 ? 'out' : 'down', r: f % 2 ? 'down' : 'out',
  att: [S(10, 15, ['rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', 'eeeeeeeeeeeeeeee', 'rrrrrrrrrrrrrrrr']), F(11, 15, ['W.W.W.W.W.W.W.', '.W.W.W.W.W.W.W']), F(16, 16, ['.yy.', 'yeey', 'eeee']), F(12, 17, [f % 2 ? 'uu' : 'ww']), F(22, 17, [f % 2 ? 'ww' : 'pp']), F(11, 19, [f % 2 ? 'W.W.W.W.W.W.W.' : '.W.W.W.W.W.W.W'])], fg: [f % 4 < 2 && F(29, 5, SPARK_BIG)], cap: 'Ugly sweater day',
}));
gif('the-cat-did-it', 'The cat did it', 'cat tree fall knock over chaos pet', room, 10, 120, (f) => {
  const fell = f >= 5;
  return { dx: -4, expr: fell ? 'shocked' : 'happy', l: fell ? 'up' : 'down', r: fell ? 'up' : 'down',
    fg: [!fell ? tree(23 + cyc(f, [0, 1, 0, 2, 3]), 10, f) : [S(20, 19, ['.........e..', '.y..e..eee..', 'yyyeeeeeeebb', 'yyyeeeeeeebb', '.y..e..eee..', '.........e..']), F(23, 17, ['r']), F(18, 24, ['uu']), F(30, 26, ['yy'])], fell ? cat(25, 9, f % 2) : cat(26, 2 + cyc(f, [0, 1]), f % 2)], cap: fell ? 'The cat did it' : 'What a nice tree' };
});
gif('deck-the-halls', 'Deck the halls', 'wreath door decoration holly', paperRed, 9, 130, (f) => {
  const ring = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.round(17.5 + Math.cos(a) * 12), Math.round(13 + Math.sin(a) * 11)]; });
  return { expr: f % 3 === 2 ? 'wink' : 'happy', l: 'hidden', r: 'hidden', legs: 'tuck', fg: [...ring.map(([x, y], i) => S(x - 2, y - 2, i % 2 ? ['.eee.', 'eeeee', 'eeeee', 'eeeee', '.eee.'] : ['.EEE.', 'EEEEE', 'EEEEE', 'EEEEE', '.EEE.'])), ...ring.map(([x, y], i) => F(x, y, [(i + f) % 3 ? (i % 2 ? 'r' : 'y') : 'w'])), S(13, 23, ['rrr....rrr', 'rrrrrrrrrr', 'rrr.rr.rrr', '...r..r...'])], cap: 'Deck the halls' };
});
gif('toasty', 'Toasty', 'marshmallow campfire roast warm fire cozy', forest, 8, 140, (f) => ({
  dx: -4, expr: 'content', hat: 'beanie', r: 'out', att: [cheeks, Ln(28, 12, 33, 9, 'b'), S(32, 6, [f > 4 ? 'CCC' : 'WWW', f > 4 ? 'CCC' : 'WWW', f > 4 ? 'bbb' : 'WWW'])], fg: [f % 2 ? flameA(28, 17) : flameB(28, 17), S(26, 23, ['.bb..bb..', 'bbbbbbbbb']), B(30, 14 - (f % 4), ['y']), B(33, 15 - ((f + 2) % 4), ['n'])], cap: f > 4 ? 'Extra toasty' : 'Toasty',
}));
gif('pudding', 'Pudding on fire', 'christmas pudding flambe dessert fire', kitchen, 8, 110, (f) => ({
  expr: f % 4 === 3 ? 'shocked' : 'grin', att: [holly, S(12, 16, ['....WWWW....', '..WWWWWWWW..', '.WWBWWWBBWW.', '.BBBBBBBBBB.', 'BBBBBBBBBBBB', '.BBBBBBBBBB.', 'GGGGGGGGGGGG'])], fg: [f % 2 ? flameA(5, 16) : flameB(5, 16), f % 2 ? flameB(26, 16) : flameA(26, 16), F(27, 5, SWEAT)], cap: 'Meant to do that',
}));
gif('food-coma', 'Food coma', 'full stuffed nap dinner turkey sleep zzz', fireside, 10, 200, (f) => ({
  dy: f % 4 < 2 ? 0 : 1, expr: 'sleepy', legs: 'tuck', att: [S(12, 7, ['yy.rr.ee.yyy', 'yyyrrreeeyyy', 'yyyrrreeeyyy']), F(15, 16, ['.oooooo.', 'oooooooo', '.oooooo.'].map((r) => r.replace(/o/g, 'h')))], fg: [F(27, 8 - (f % 5), Z), F(31, 5 - ((f + 2) % 5), ZBIG), S(0, 20, ['...CCCC....', '.CCCCCCC.WW', 'CCCCCCCCCWW', 'GGGGGGGGGGG'])], cap: 'Food coma',
}));
gif('advent', 'Open one a day', 'advent calendar door chocolate countdown', workshop, 10, 150, (f) => {
  const open = f >= 4;
  return { dx: -5, expr: open ? 'love' : 'happy', r: 'out', fg: [S(20, 4, Array(19).fill('eeeeeeeeeeeeeee')), ...Array.from({ length: 9 }, (_, i) => F(21 + (i % 3) * 5, 6 + Math.floor(i / 3) * 6, i === 4 && open ? ['WWWW', 'BBBB', 'BBBB', 'BBBB'] : [['yyyy', 'yyyy', 'yyyy', 'yyky'], ['rrrr', 'rrrr', 'rrrr', 'rrkr'], ['WWWW', 'WWWW', 'WWWW', 'WWkW']][(i * 2) % 3])), open && F(27, 13, ['CC', 'CC']), open && F(22, 1 - (f % 2), SPARK)], cap: open ? 'One more is fine' : 'Open one a day' };
});
gif('almost-christmas', 'Almost Christmas', 'countdown 3 2 1 soon days sign', night, 12, 170, (f) => {
  const k = Math.floor(f / 3);
  return { dy: k === 3 ? cyc(f, [0, -2, -1]) : 0, expr: k === 3 ? 'star' : 'happy', hat: 'santa', att: [k === 3 ? SIGN('YAY!', 'y') : [S(12, 16, Array(7).fill('WWWWWWWWWWWW')), F(17, 17, [['kk.', '..k', '.k.', '..k', 'kk.'], ['kk.', '..k', '.k.', 'k..', 'kkk'], ['.k.', 'kk.', '.k.', '.k.', 'kkk']][k])]], fg: k === 3 ? confetti(f, 3) : [], cap: k === 3 ? 'It is Christmas!' : `${3 - k} more sleep${k === 2 ? '' : 's'}` };
});
gif('is-it-time-yet', 'Is it time yet', 'waiting clock midnight impatient eve', room, 8, 180, (f) => {
  const a = (f / 8) * Math.PI * 2;
  return { dx: -4, expr: 'none', hat: 'nightcap', legs: f % 2 ? 'stepA' : 'stand', att: [eyes(16, 23, 10, f % 4 === 3 ? ['kk'] : ['kk', 'kk'])], fg: [S(24, 5, ['...bbbbb...', '.bbWWWWWbb.', '.bWWWWWWWb.', 'bWWWWWWWWWb', 'bWWWWWWWWWb', 'bWWWWWWWWWb', 'bWWWWWWWWWb', 'bWWWWWWWWWb', '.bWWWWWWWb.', '.bbWWWWWbb.', '...bbbbb...']), Ln(29, 10, 29, 7, 'k'), Ln(29, 10, Math.round(29 + Math.sin(a) * 3), Math.round(10 - Math.cos(a) * 3), 'r')], cap: 'Is it time yet?' };
});
gif('wrapping-fail', 'I tried to wrap it', 'wrapping paper tape fail present messy', paperNavy, 8, 130, (f) => ({
  dx: f % 2 ? 1 : 0, expr: 'grumpy', l: 'out', r: 'hidden', att: [S(11, 15, ['eeeeeeeeeeeeee', 'eyeeeeyeeeeyee', 'eeeeeeeeeeeeee', 'eeeyeeeeyeeeey', 'eeeeeeeeeeeeee']), F(12, 14, ['III']), F(20, 16, ['.II', 'II.']), F(15, 19, ['IIII'])], fg: [S(26, 11 + (f % 2), ['.yyyy.', 'yy..yy', 'y....y', 'yy..yy', '.yyyy.']), Ln(20, 17, 26, 13 + (f % 2), 'I'), S(1, 21, ['eeeeeeee', 'eyeeyeey', 'eeeeeeee']), F(7, 5, ['.G', 'G.', '.G'])], cap: 'I tried to wrap it',
}));
gif('cracker', 'Crackin Christmas', 'cracker pull bang paper crown joke', paperRed, 10, 110, (f) => {
  const bang = f >= 4;
  return { dx: bang ? 0 : cyc(f, [0, -1]), dy: f === 4 ? -2 : 0, expr: bang ? 'grin' : 'grumpy', r: bang ? 'up' : 'out', att: [bang && S(12, 5, ['v..v..v..v..', 'vv.vv.vv.vvv', 'vvvvvvvvvvvv', 'vvvvvvvvvvvv'])], fg: [!bang ? S(26, 10, ['y.yyyy.y', 'yyyrryyy', 'yyyrryyy', 'y.yyyy.y']) : [f < 7 && F(27, 5, f % 2 ? ['y..y..y', '.yywyy.', 'yywwwyy', '.yywyy.', 'y..y..y'] : ['...y...', '.y.w.y.', 'y.www.y', '.y.w.y.', '...y...']), S(29, 15 + Math.min(8, (f - 4) * 2), ['yyr', 'yyr']), confetti(f, 6).slice(0, 5)]], cap: bang ? 'Bang!' : 'Pull!' };
});
gif('socks-again', 'Socks again', 'socks gift disappointed present unwrap', room, 10, 150, (f) => {
  const open = f >= 4;
  return { expr: open ? 'none' : 'star', l: 'out', r: 'out', att: [open && eyes(13, 20, 12, ['kkk']), open && mouth(16, 15, ['.kk.', 'k..k']), S(11, 20, ['rrrrrryyrrrrrr', 'yyyyyyyyyyyyyy', 'rrrrrryyrrrrrr', 'rrrrrryyrrrrrr'])], fg: [!open && S(11, 17 - (f % 2), ['....yy..yy....', 'RRRRRRyyRRRRRR']), open && S(27, 7, ['WWWW..', 'uuuu..', 'WWWW..', 'uuuu..', 'WWWWWW', 'uuuuuu']), open && S(2, 7, flip(['WWWW..', 'uuuu..', 'WWWW..', 'uuuu..', 'WWWWWW', 'uuuuuu']))], cap: open ? 'Socks. Again.' : 'Ooh what is it?' };
});
gif('all-aboard', 'All aboard', 'toy train tracks choo choo', workshop, 12, 90, (f) => {
  const x = -14 + f * 4;
  return { expr: 'happy', dy: f % 4 === 0 ? -1 : 0, hat: 'cap', r: f % 2 ? 'up' : 'out', fg: [F(0, 28, ['bgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbg']), S(x + 9, 20, ['....kk', 'rr..kk', 'rrrrrr', 'rrrrrr', 'kk..kk']), S(x, 22, ['eeyyee', 'eeeeee', '.kk.kk']), F(x + 13 - (f % 2), 17 - (f % 3), ['GG', '.G'])], cap: 'All aboard' };
});

/* ------------------------------------------------------- on-call edition */
gif('on-call-christmas', 'On call on Christmas', 'on call pager incident phone alert developer', terminal, 6, 80, (f) => ({
  dx: f % 2 ? 1 : -1, expr: f % 6 < 3 ? 'shocked' : 'teary', hat: 'santa', r: 'up', att: [S(24, 0, ['kkkkkk', 'krrrrk', f % 2 ? 'krWWrk' : 'krrrrk', 'krWWrk', 'krrrrk', 'krWWrk', 'kkkkkk'])], fg: [B(31, 1, f % 2 ? ['r.r', '.r.', 'r.r'] : ['.r.', 'r.r', '.r.'])], cap: 'On call. On Christmas.',
}));
gif('shipping-gifts', 'Shipping gifts', 'ship deploy release conveyor presents push', workshop, 8, 110, (f) => ({
  expr: 'happy', hat: 'cap', l: f % 4 < 2 ? 'out' : 'down', r: f % 4 < 2 ? 'down' : 'out', fg: [...[0, 1, 2, 3].map((i) => smallGift(((i * 12 + Math.floor(f * 1.5)) % 48) - 6, 20, 'reuv'[i], 'yryW'[i])), S(0, 25, ['g'.repeat(36), ['kg', 'gk'][f % 2].repeat(18), 'g'.repeat(36)])], cap: 'Shipping gifts',
}));
gif('merging-branches', 'Merging branches', 'git merge branches tree developer', terminal, 9, 160, (f) => ({
  dx: -5, expr: f > 6 ? 'star' : 'classic', r: f % 2 ? 'up' : 'out', fg: [Ln(28, 3, 28, 24, 'e'), ...[[8, 3], [13, 5], [18, 7]].flatMap(([y, w], i) => (f > i * 2 ? [Ln(28, y, 28 - w, y + 4, 'e'), Ln(28, y, 28 + w, y + 4, 'e'), S(27 - w, y + 3, ['rr', 'rr']), S(28 + w, y + 3, ['uu', 'uu'])] : [])), S(27, 24, ['bbb', 'bbb']), f > 6 ? star(24, 0) : S(27, 2, ['yyy', 'yyy'])], cap: f > 6 ? 'No conflicts!' : 'Merging branches',
}));
gif('installing-joy', 'Installing joy', 'npm install loading progress bar joy', terminal, 10, 150, (f) => {
  const k = Math.round((f / 9) * 18);
  return { expr: f > 8 ? 'star' : 'content', hat: 'santa', att: [S(7, 17, ['WWWWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWWWW']), F(9, 18, [...'012'].slice(0, 2).map((r) => Array.from({ length: k }, (_, i) => ((i + +r + f) % 4 < 2 ? 'r' : 'e')).join('')))], fg: [f > 8 && confetti(f, 5)], cap: f > 8 ? 'Joy installed' : 'Installing joy...' };
});
gif('festive-bug', 'Not an ornament', 'bug tree ornament debugging developer spider', forest, 8, 140, (f) => ({
  dx: -5, expr: 'none', hat: 'detective', r: 'out', att: [eyes(15, 22, 11, ['kk', 'kk'])], fg: [tree(24, 9, f), S(27 + cyc(f, [0, 0, 1, 1]), 15 + cyc(f, [0, 1, 1, 0]), f % 2 ? ['k.k.k', '.rrr.', 'rkrkr'] : ['.k.k.', 'krrrk', 'rkrkr']), f % 4 < 2 && F(20, 2, ['rr', 'rr', '..', 'rr'])], cap: 'Not an ornament',
}));

/* -------------------------------------------------------------- finale */
gif('merry-christmas', 'Merry Christmas', 'merry christmas greeting everyone family wishes', village, 8, 130, (f) => ({
  dy: cyc(f, [0, -1, -2, -1]), expr: 'grin', hat: 'santa', l: f % 2 ? 'up' : 'out', r: f % 2 ? 'out' : 'up', att: scarf('e'), fg: [gift(0, 21, 'u', 'y'), gift(28, 21, 'e', 'r'), flake(29, (f * 2 + 2) % 16), flake(2, (f * 2 + 10) % 16)], cap: 'Merry Christmas',
}));

/* ==================================================== the hero's roamers
 * A small cast that walks the hero's bottom line. Same costumes as the GIFs;
 * `gif` is what a click copies. Each is drawn as one transparent sprite sheet.
 */
export const CAST = [
  { id: 'santa', gif: 'xmas-ho-ho-ho', pose: { hat: 'santa', att: beard(0) } },
  { id: 'reindeer', gif: 'xmas-red-nose', pose: { att: [antlers, collar, redNose(0)] } },
  { id: 'elf', gif: 'xmas-elf-mode', pose: { att: [elfHat, cheeks] } },
  { id: 'snowman', gif: 'xmas-stay-frosty', pose: { skin: SNOWMAN, expr: 'classic', att: [topper, carrot, scarf('r')] } },
  { id: 'gingerbread', gif: 'xmas-freshly-baked', pose: { skin: GINGER, att: [icing] } },
  { id: 'gifter', gif: 'xmas-shipping-gifts', pose: { hat: 'beanie', carry: true, att: [gift(14, 15, 'e', 'y')] } },
];
// walk x4, wave x2, hop x1
export const CAST_FRAMES = [
  { legs: 'stepA', l: 'out' }, {}, { legs: 'stepB', r: 'out' }, {},
  { r: 'up', expr: 'content' }, { r: 'out', expr: 'content' },
  { legs: 'tuck', l: 'up', r: 'up', expr: 'grin' },
];
