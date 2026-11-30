import { createGrid, drawBody, drawFace, drawHat, drawEffect, drawSign, sprite, line, render, stamp, HATS, EXPRESSIONS } from './engine.js';

/* Layer helpers ---------------------------------------------------------- */
// S: a shaded + outlined prop. F: a flat detail (steam, sparks) — no outline.
const S = (x, y, rows) => ({ x, y, rows });
const F = (x, y, rows) => ({ x, y, rows, flat: true });
const Ln = (x0, y0, x1, y1, c) => ({ line: [x0, y0, x1, y1, c] });

const mug = (drink = 'B', cup = 'W', rim = 'c') => S(1, 11, [
  `..${rim}${rim}${rim}${rim}${rim}${rim}`,
  `..${rim}${drink}${drink}${drink}${drink}${rim}`,
  `${rim}${rim}${rim}${cup}${cup}${cup}${cup}${rim}`,
  `${rim}.${rim}${cup}${cup}${cup}${cup}${rim}`,
  `${rim}${rim}${rim}${cup}${cup}${cup}${cup}${rim}`,
  `..${rim}${cup}${cup}${cup}${cup}${rim}`,
  `..${rim}${rim}${rim}${rim}${rim}${rim}`,
]);
const mugSteam = [F(3, 6, ['.G', 'G.', '.G', 'G.']), F(6, 5, ['G.', '.G', 'G.', '.G'])];

const laptop = S(15, 14, [
  '.......kkkkkkk',
  '......kkkkkkkk',
  '.....kkkkkkkkk',
  '....kkkkkwkkkk',
  '...kkkkkkwwkkk',
  '..kkkkkkkkkkkk',
  '.KKKKKKKKKKKKK',
  'KKKKKKKKKKKKK.',
  '.GGGGGGGGGGG..',
]);

const flame = (x, y) => S(x, y, ['...r.', '..rr.', '.rnr.', 'rnynr', 'rnyyr', '.rrr.']);

/* Activities ------------------------------------------------------------- */
// cat, title, tags, layers, expr, effect, side, flags
const A = [];
const add = (cat, id, title, tags, layers, opts = {}) => A.push({ cat, id, title, tags, layers, ...opts });

/* Work */
add('Work', 'coding-coffee', 'Coding with coffee', 'code coding programming laptop coffee developer dev work morning', [mug(), ...mugSteam, laptop], { expr: 'happy' });
add('Work', 'coding', 'Coding on a laptop', 'code coding programming laptop developer typing hacking work', [laptop], { expr: 'classic', effect: 'sparkles', side: 'left' });
add('Work', 'coffee', 'Sipping coffee', 'coffee mug drink caffeine morning break latte', [mug(), ...mugSteam], { expr: 'content' });
add('Food & Drink', 'tea', 'Sipping tea', 'tea mug drink cozy calm green tea', [mug('C', 'W', 'e'), ...mugSteam], { expr: 'content' });
add('Food & Drink', 'cocoa', 'Hot cocoa', 'hot chocolate cocoa marshmallow winter cozy drink mug', [mug('b', 'r', 'R'), S(4, 11, ['WW']), ...mugSteam], { expr: 'happy' });
add('Work', 'coffee-to-go', 'Coffee to go', 'coffee takeaway to go cup commute latte', [S(2, 9, ['.KKKK.', 'KKKKKK', '.WWWW.', '.CCCC.', '.CCCC.', '.WWWW.', '..WW..'])], { expr: 'classic' });
add('Work', 'reading', 'Reading a book', 'read reading book study docs documentation learning', [S(11, 14, ['uWWWWWGGWWWWWu', 'uWggggWWggggWu', 'uWWWWWWWWWWWWu', 'uWgggWWWWgggWu', 'uWWWWWWWWWWWWu', 'uuuuuuuuuuuuuu'])], { expr: 'classic' });
add('Work', 'notes', 'Taking notes', 'notes writing pencil clipboard todo list planning', [S(26, 10, ['..KKK..', 'CCCCCCC', 'CWWWWWC', 'CWkkkWC', 'CWWWWWC', 'CWkkWWC', 'CWWWWWC', 'CWkkkWC', 'CCCCCCC']), S(3, 9, ['....pp', '...yyp', '..yyy.', '.yyy..', 'cyy...', 'kc....'])], { expr: 'classic', side: 'left' });
add('Work', 'phone', 'On a call', 'phone call meeting talking mobile', [S(25, 7, ['kkkkk', 'ksssk', 'ksssk', 'ksssk', 'ksssk', 'ksssk', 'kkWkk', 'kkkkk']), F(30, 4, ['.k', 'k.', '..', 'kk']), F(31, 8, ['k.', '.k'])], { expr: 'grin' });
add('Work', 'thinking', 'Thinking hard', 'thinking think question hmm pondering wondering', [S(25, 0, ['..GGGGGG..', '.GWWWWWWG.', 'GWWWkkkWWG', 'GWWWWWkWWG', 'GWWWWkWWWG', 'GWWWWWWWWG', '.GWWWkWWG.', '..GGGGGG..', '.GG.......', 'G.........'])], { expr: 'classic', noHat: false });
add('Work', 'idea', 'Big idea', 'idea lightbulb eureka brainstorm inspiration', [S(15, 0, ['.yyyy.', 'yyyyyy', 'ywyyyy', 'yyyyyy', '.yyyy.', '.gggg.', '..gg..']), F(12, 0, ['y.', '.y']), F(22, 0, ['.y', 'y.']), F(11, 3, ['yy']), F(23, 3, ['yy'])], { expr: 'star', noHat: true });
add('Work', 'debugging', 'Debugging', 'debug debugging bug magnifying glass investigate search fix', [S(26, 4, ['..ggggg..', '.gsssssg.', 'gsswssssg', 'gswsssssg', 'gsssssssg', 'gsssssssg', '.gsssssg.', '..ggggg..']), S(25, 12, ['bb', 'bb', 'b.']), S(1, 17, ['k...k', '.rrr.', 'rkrkr', 'rrrrr', '.rrr.'])], { expr: 'classic', fixedHat: 'detective', side: 'left' });
add('Work', 'shipping', 'Shipping a package', 'ship shipping package box delivery release', [S(11, 14, ['ccccccccccccc', 'CCCCCcccCCCCC', 'CCCCCcccCCCCC', 'CWWWWCCCCCCCC', 'CWkkWCCCCCCCC', 'CWWWWCCCCCCCC', 'CCCCCCCCCCCCC'])], { expr: 'happy', effect: 'sparkles' });
add('Work', 'rocket', 'Deploying to prod', 'deploy deploying launch rocket ship prod production release', [S(27, 2, ['...r...', '..rrr..', '..WWW..', '.WWWWW.', '.WuuuW.', '.WusuW.', '.WuuuW.', '.WWWWW.', '.WWWWW.', 'rWWWWWr', 'rrGGGrr', 'r.GGG.r']), F(28, 14, ['.nyn.', '.yny.', '..y..', '.y.y.'])], { expr: 'star', side: 'left', effect: 'sparkles' });
add('Work', 'this-is-fine', 'This is fine', 'this is fine fire burning chaos incident on-call outage', [mug(), flame(27, 14), flame(30, 16), flame(4, 18)], { expr: 'content', lockExpr: true });
add('Work', 'rubber-duck', 'Rubber duck debugging', 'rubber duck debugging duck explain', [S(1, 12, ['...yyy..', '..yykyn.', '...yyy..', 'yyyyyyy.', 'yyyyyyy.', '.yyyyy..'])], { expr: 'happy' });
add('Work', 'meeting', 'Back-to-back meetings', 'meeting calendar schedule busy standup', [S(26, 9, ['rkrrrkr', 'rrrrrrr', 'GWWWWWG', 'GWkWkWG', 'GWWWWWG', 'GWkWrWG', 'GGGGGGG'])], { expr: 'dizzy', effect: 'sweat', side: 'left' });
add('Work', 'email', 'Sending an email', 'email mail envelope message inbox letter', [S(1, 12, ['GGGGGGGG', 'GWGWWGWG', 'GWWGGWWG', 'GWWWWWWG', 'GWWWWWWG', 'GGGGGGGG'])], { expr: 'happy' });
add('Work', 'presenting', 'Presenting a chart', 'presenting presentation chart graph metrics data growth', [S(26, 6, ['GGGGGGGG', 'GWWWWWWG', 'GWWWWeWG', 'GWWuWeWG', 'GrWuWeWG', 'GrWuWeWG', 'GGGGGGGG', '...gg...', '..g..g..'])], { expr: 'grin', side: 'left' });
add('Work', 'terminal', 'In the terminal', 'terminal shell cli command line console claude code', [S(12, 14, ['KKKKKKKKKKKKK', 'KrKyKeKKKKKKK', 'kkkkkkkkkkkkk', 'kekkkkkkkkkkk', 'kkekkkkkkkkkk', 'kekkWWWkkkkkk', 'kkkkkkkkkkkkk'])], { expr: 'classic' });

/* Food & Drink */
add('Food & Drink', 'pizza', 'Eating pizza', 'pizza slice food lunch dinner snack', [S(1, 10, ['CCCCCCCC', 'yyryyyry', '.yyyyry.', '.ryyyyy.', '..yyry..', '..yyyy..', '...yy...'])], { expr: 'happy' });
add('Food & Drink', 'burger', 'Burger time', 'burger hamburger food lunch fast food', [S(1, 11, ['.CCCCCC.', 'CCWCCWCC', 'CCCCCCCC', 'llllllll', 'bbbbbbbb', 'yyyyyyyy', 'CCCCCCCC'])], { expr: 'love' });
add('Food & Drink', 'ice-cream', 'Ice cream', 'ice cream cone dessert summer sweet', [S(3, 6, ['.ppp.', 'ppppp', 'pwppp', 'ppppp', '.ppp.', 'CcCcC', '.cCc.', '.cCc.', '..C..'])], { expr: 'happy' });
add('Food & Drink', 'donut', 'Donut break', 'donut doughnut sprinkles dessert sweet snack', [S(1, 11, ['..pppp..', '.pprppp.', 'pupp.ypp', 'pyp..pup', '.CppppC.', '..CCCC..'])], { expr: 'love' });
add('Food & Drink', 'boba', 'Boba tea', 'boba bubble tea milk tea drink', [S(2, 7, ['...k..', '...k..', 'GGGGGG', 'cccccc', 'cccccc', 'cBcBcc', 'cBccBc', '.BcBc.'])], { expr: 'happy' });
add('Food & Drink', 'cake', 'Birthday cake', 'birthday cake candles party celebrate anniversary', [S(12, 14, ['...y....y...', '...r....u...', 'pppppppppppp', 'WWWWWWWWWWWW', 'pWWpWWpWWpWW', 'WWWWWWWWWWWW', 'GGGGGGGGGGGG'])], { expr: 'grin', effect: 'confetti' });
add('Food & Drink', 'taco', 'Taco Tuesday', 'taco mexican food tuesday', [S(1, 12, ['.lrllrl.', 'ybbbbbby', 'yyyyyyyy', '.yyyyyy.'])], { expr: 'happy' });
add('Food & Drink', 'cookie', 'Cookie', 'cookie chocolate chip snack sweet', [S(1, 11, ['..CCCC..', '.CCbCCC.', 'CCCCCbCC', 'CbCCCCCC', 'CCCCbCCC', '.CCCCCC.', '..CCCC..'])], { expr: 'happy' });
add('Food & Drink', 'watermelon', 'Watermelon slice', 'watermelon fruit summer slice', [S(1, 12, ['rrrrrrrr', 'rrkrrkrr', 'lrrrkrrl', '.llrrll.', '..eeee..'])], { expr: 'happy' });
add('Food & Drink', 'ramen', 'Slurping ramen', 'ramen noodles bowl soup chopsticks dinner', [S(11, 15, ['.yyWyyyyyWyy.', 'rrrrrrrrrrrrr', 'rrWWrrrWWrrrr', '.rrrrrrrrrrr.', '..rrrrrrrrr..', '....RRRRR....']), { line: [20, 15, 27, 9, 'b'] }, { line: [22, 15, 28, 10, 'C'] }, F(14, 13, ['.G', 'G.'])], { expr: 'content' });
add('Food & Drink', 'popcorn', 'Popcorn & chill', 'popcorn movie film cinema snack watching', [S(1, 9, ['.WyWWyW.', 'WWWyWWWW', 'rWrWrWrW', 'rWrWrWrW', 'rWrWrWrW', '.rWrWrW.'])], { expr: 'star' });
add('Food & Drink', 'apple', 'Healthy snack', 'apple fruit healthy snack', [S(2, 11, ['...be.', '.rrrr.', 'rrwrrr', 'rrrrrr', 'rrrrrr', '.rrrr.'])], { expr: 'happy' });
add('Food & Drink', 'cooking', 'Cooking breakfast', 'cooking chef egg pan breakfast kitchen', [S(25, 13, ['....kkkkkk.', '...kKWWWWKk', 'bbbkWWyyWWk', 'bbbkWWyyWWk', '...kKWWWWKk', '....kkkkkk.'])], { expr: 'happy', fixedHat: 'chef', effect: 'sizzle' });

/* Music */
add('Music', 'guitar', 'Playing guitar', 'guitar music playing rock song', [S(11, 11, ['....................kk', '.................bbbk.', '..............bbbk....', '...........bbbk.......', '..CCC...bbbk..........', '.CCCCCCbk.............', 'CCCCkkCCC.............', 'CCCkkkkCC.............', 'CCCCkkCCC.............', '.CCCCCCC..............', '..CCCCC...............'])], { expr: 'content', effect: 'notes', side: 'left' });
add('Music', 'vibing', 'Vibing to music', 'music headphones listening vibing playlist focus', [], { expr: 'content', fixedHat: 'headphones', effect: 'notes' });
add('Music', 'singing', 'Singing karaoke', 'singing karaoke microphone mic sing song', [S(25, 8, ['.GGG.', 'GgGgG', 'GGgGG', 'GgGgG', '.GGG.', '.kkk.', '..k..', '..k..', '..k..'])], { expr: 'singing', effect: 'notes', side: 'left' });
add('Music', 'drums', 'Drum solo', 'drum drums drummer music beat', [S(12, 16, ['.GGGGGGGGGG.', 'GWWWWWWWWWWG', 'rrYrrrYrrrYr', 'rYrYrYrYrYrY', 'rrrrrrrrrrrr', '.GGGGGGGGGG.']), Ln(5, 10, 9, 13, 'b'), Ln(30, 10, 26, 13, 'b')], { expr: 'grin' });
add('Music', 'trumpet', 'Trumpet fanfare', 'trumpet horn fanfare music jazz', [S(25, 11, ['.......yy', 'yyyyyyyyy', '.yY.yY.yy', '.......yy'])], { expr: 'singing', effect: 'notes', side: 'left' });
add('Music', 'dj', 'DJ set', 'dj turntable records music party mix', [S(11, 16, ['KKKKKKKKKKKKKK', 'KKkkkkKKKKKgKK', 'KkkrrkkKKKKgKK', 'KkkrrkkKKKgKKK', 'KKkkkkKKKKKKKK', 'KKKKKKKKKKKKKK'])], { expr: 'cool', fixedHat: 'headphones', effect: 'notes' });
add('Music', 'piano', 'Playing piano', 'piano keyboard keys music', [S(11, 16, ['kkkkkkkkkkkkkk', 'WkkWkkWWkkWkkW', 'WkkWkkWWkkWkkW', 'WgWWgWWgWWgWWW', 'kkkkkkkkkkkkkk'])], { expr: 'content', effect: 'notes' });

/* Play */
add('Play', 'basketball', 'Shooting hoops', 'basketball ball sports hoops', [S(27, 9, ['.nnnn.', 'nnknnn', 'kkkkkk', 'nnnknn', 'nnnknn', '.nnnn.'])], { expr: 'happy', side: 'left' });
add('Play', 'soccer', 'Soccer', 'soccer football ball sports goal', [S(27, 16, ['..WWW..', '.WkkkW.', 'WWkkkWW', 'kWWWWWk', 'kkWWWkk', '.WWkWW.', '..WWW..'])], { expr: 'grin' });
add('Play', 'gaming', 'Gaming', 'gaming games controller video game play gamer', [S(13, 14, ['.KKKKKKKK.', 'KKgKKKKrKK', 'KgggKKuKyK', 'KKgKKKKeKK', '.KK....KK.'])], { expr: 'classic' });
add('Play', 'skateboard', 'Skateboarding', 'skateboard skate skating ride', [S(10, 23, ['.bbbbbbbbbbbbbb.', '..gg........gg..'])], { expr: 'cool' });
add('Play', 'gym', 'Hitting the gym', 'gym workout fitness dumbbell exercise lift strong', [S(24, 12, ['kk....kk', 'kkggggkk', 'kk....kk'])], { expr: 'grumpy', effect: 'sweat', side: 'left' });
add('Play', 'tennis', 'Tennis', 'tennis racket sports ball', [S(26, 3, ['.rrrrr.', 'rWGWGWr', 'rGWGWGr', 'rWGWGWr', 'rGWGWGr', 'rWGWGWr', '.rrrrr.', '...k...', '...k...', '..k....', '..k....']), S(33, 2, ['ll', 'll'])], { expr: 'happy', side: 'left' });
add('Play', 'fishing', 'Gone fishing', 'fishing fish rod lake weekend relax', [Ln(26, 13, 33, 3, 'b'), Ln(33, 3, 33, 17, 'G'), S(30, 18, ['.uuu..u', 'uuwuuuu', '.uuu..u'])], { expr: 'content', side: 'left' });
add('Play', 'kite', 'Flying a kite', 'kite wind flying outdoors spring', [S(27, 0, ['...r...', '..rru..', '.rrruu.', 'rrrruuu', '.yyyuu.', '..yyu..', '...y...']), Ln(30, 7, 26, 13, 'g')], { expr: 'happy', side: 'left' });
add('Play', 'balloon', 'Holding a balloon', 'balloon party birthday celebrate float', [S(27, 0, ['.rrrr.', 'rwrrrr', 'rrrrrr', 'rrrrrr', '.rrrr.', '..RR..']), Ln(29, 6, 26, 13, 'g')], { expr: 'happy', side: 'left' });
add('Play', 'dice', 'Rolling the dice', 'dice game luck chance roll random', [S(26, 15, ['WWWWW', 'WkWkW', 'WWWWW', 'WkWkW', 'WWWWW']), S(30, 10, ['WWWWW', 'WWWkW', 'WWkWW', 'WkWWW', 'WWWWW'])], { expr: 'wink' });
add('Play', 'magic', 'Casting a spell', 'magic wand wizard spell sparkle', [F(29, 3, ['..y..', 'yywyy', '.yyy.', '.y.y.']), Ln(30, 8, 26, 13, 'k')], { expr: 'star', fixedHat: 'wizard', effect: 'sparkles', side: 'left' });
add('Play', 'telescope', 'Stargazing', 'stargazing telescope space stars astronomy night', [S(25, 5, ['.......uu', '.....uuuu', '...uuuu..', '.uuuu....', 'uuu......']), Ln(26, 10, 25, 13, 'g')], { expr: 'star', effect: 'stars', side: 'left' });

/* Creative */
add('Creative', 'camera', 'Taking photos', 'camera photo photography picture snapshot', [S(13, 13, ['..KK......', 'KKKKKKKKKK', 'KKKkkkkKyK', 'KKkGGGkKKK', 'KKkGsGkKKK', 'KKkkkkkKKK', 'KKKKKKKKKK'])], { expr: 'wink' });
add('Creative', 'painting', 'Painting', 'painting paint art artist brush palette design', [S(1, 12, ['.CCCCC..', 'CrCyCCC.', 'CCCCuCCC', 'CeC..CCC', '.CCCCCC.']), Ln(29, 8, 26, 13, 'b'), S(29, 6, ['.v', 'v.'])], { expr: 'happy' });
add('Creative', 'gardening', 'Gardening', 'gardening plant watering can garden grow green', [S(1, 11, ['...eeee.', '..e....e', 'e.eeeeee', '.eeeeeee', '..eeeeee', '...eeeee']), S(0, 15, ['s', '.', 's']), S(27, 16, ['.l.l.', '..e..', 'CCCCC', '.CCC.'])], { expr: 'happy' });
add('Creative', 'drawing', 'Sketching ideas', 'drawing sketch sketchbook design art pencil', [S(12, 14, ['GGGGGGGGGGGG', 'GWWWWWWWWWWG', 'GWkkWWWWkWWG', 'GWWkWWWkWWWG', 'GWWWkkkWWWWG', 'GWWWWWWWWWWG', 'GGGGGGGGGGGG']), S(25, 11, ['..p', '.y.', 'k..'])], { expr: 'happy' });

/* Seasons */
add('Seasons', 'umbrella', 'Rainy day', 'rain rainy umbrella weather storm', [S(16, 1, ['.....uuuu.....', '...uuuuuuuu...', '.uuuuuuuuuuuu.', 'uuuuuuuuuuuuuu', 'U...U....U...U']), Ln(26, 6, 26, 13, 'k')], { expr: 'content', effect: 'rain', side: 'left', noHat: true });
add('Seasons', 'winter', 'Bundled up for winter', 'winter cold scarf snow snowball cozy', [S(11, 16, ['rrrrrrrrrrrrrr']), S(21, 17, ['rr', 'rr', 'r.']), S(27, 13, ['.GG.', 'GWWG', 'GWWG', '.GG.'])], { expr: 'happy', fixedHat: 'beanie', effect: 'snow' });
add('Seasons', 'gift', 'Holding a gift', 'gift present christmas holiday birthday surprise', [S(13, 15, ['..yy..yy..', '...yyyy...', 'eeeeyyeeee', 'eeeeyyeeee', 'yyyyyyyyyy', 'eeeeyyeeee', 'eeeeyyeeee', 'eeeeyyeeee'])], { expr: 'grin' });
add('Seasons', 'pumpkin', 'Spooky season', 'halloween pumpkin spooky october autumn fall', [S(1, 14, ['...e....', '..nnnn..', '.nnnnnn.', 'nknnnnkn', 'nnnnnnnn', 'nnkkkknn', '.nnnnnn.'])], { expr: 'grin' });
add('Seasons', 'fireworks', 'Happy new year', 'new year fireworks celebrate party countdown', [F(27, 1, ['..y..', 'y.y.y', '.yyy.', 'yyWyy', '.yyy.', 'y.y.y', '..y..']), F(2, 2, ['..p..', 'p.p.p', '.ppp.', 'ppWpp', '.ppp.', 'p.p.p', '..p..'])], { expr: 'star', fixedHat: 'party' });
add('Seasons', 'sparkler', 'Sparkler', 'sparkler celebrate fourth july night', [Ln(26, 13, 30, 8, 'g'), F(29, 5, ['y.y', '.w.', 'y.y']), F(32, 4, ['y']), F(31, 9, ['y'])], { expr: 'happy', side: 'left' });
add('Seasons', 'beach', 'Beach day', 'beach summer vacation sun beach ball holiday', [S(27, 10, ['.rWu.', 'rrWuu', 'yyWuu', 'yyWee', '.yWe.'])], { expr: 'cool', effect: 'sparkles', side: 'left' });
add('Seasons', 'sunflower', 'Spring bloom', 'spring sunflower flower bloom garden', [S(26, 3, ['.yyy.', 'yybyy', '.yyy.']), Ln(28, 6, 27, 13, 'e'), S(28, 9, ['ll'])], { expr: 'happy', side: 'left' });
add('Seasons', 'autumn', 'Autumn leaves', 'autumn fall leaves leaf maple', [F(1, 9, ['..r..', 'r.r.r', 'rrnrr', '.rrr.', '..b..']), F(28, 3, ['..n..', 'n.n.n', 'nnynn', '.nnn.', '..b..']), F(30, 15, ['..y..', 'y.y.y', 'yyYyy', '.yyy.', '..b..'])], { expr: 'content' });
add('Seasons', 'valentine', 'Sending love', 'love valentine heart valentines romance', [S(13, 15, ['.rrr..rrr.', 'rrrrrrrrrr', 'rwrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '..rrrrrr..', '...rrrr...', '....rr....'])], { expr: 'blush', effect: 'hearts' });

/* Feelings */
add('Feelings', 'thumbs-up', 'Approved!', 'thumbs up approved approve check done yes good ok +1 lgtm', [S(23, 0, ['..eeee..', '.eeeeee.', 'eeeeeeWe', 'eeeeeWWe', 'eWeeWWee', 'eWWWWeee', '.eWWeee.', '..eeee..'])], { expr: 'happy', raiseRight: true, noHat: true, side: 'left', effect: 'sparkles' });
add('Feelings', 'waving', 'Waving hello', 'hello hi wave waving greeting welcome', [S(1, 1, ['.GGGGGGG.', 'GWWWWWWWG', 'GWkWkWkWG', 'GWkkkWkWG', 'GWkWkWkWG', 'GWWWWWWWG', '.GGGGGGG.', '......GG.', '.......G.'])], { expr: 'happy', raiseRight: true });
add('Feelings', 'sleeping', 'Sleeping', 'sleep sleeping tired nap zzz night bedtime', [], { expr: 'sleepy', fixedHat: 'nightcap', effect: 'zzz', lockExpr: true });
add('Play', 'parachute', 'Parachuting in', 'parachute skydiving falling landing adventure sky', [S(7, 0, ['......NNNNNNNNNN......', '...NNNNIIIIIIIINNNN...', '.NNNNNNNNNNNNNNNNNNNN.', 'NN..NNN..NNNN..NNN..NN']), { line: [8, 4, 9, 13, 'K'] }, { line: [13, 4, 10, 13, 'K'] }, { line: [27, 4, 26, 13, 'K'] }, { line: [22, 4, 25, 13, 'K'] }], { expr: 'classic', noHat: true });
add('Feelings', 'crying', 'Having a cry', 'sad cry crying tears upset', [], { expr: 'teary', lockExpr: true });
add('Feelings', 'in-love', 'In love', 'love heart eyes crush adore', [], { expr: 'love', effect: 'hearts', lockExpr: true });
add('Feelings', 'party', 'Party time', 'party celebrate confetti fun woohoo', [S(25, 11, ['...p', '..y.', 'vv..'])], { expr: 'grin', fixedHat: 'party', effect: 'confetti' });
add('Feelings', 'trophy', 'Winning', 'trophy win winner champion award first place', [S(27, 7, ['.YyyyY.', 'yYyyyYy', 'y.yyy.y', '..yyy..', '...y...', '..YYY..', '.YYYYY.'])], { expr: 'star', side: 'left', effect: 'sparkles' });
add('Feelings', 'shocked', 'Shocked', 'shocked surprised omg what wow', [], { expr: 'shocked', effect: 'exclaim', lockExpr: true });
add('Feelings', 'grumpy', 'Grumpy', 'angry mad grumpy annoyed frustrated', [], { expr: 'grumpy', effect: 'anger', lockExpr: true });
add('Feelings', 'confused', 'Confused', 'confused question dizzy huh what', [], { expr: 'dizzy', effect: 'question', lockExpr: true });
add('Feelings', 'nervous', 'Nervous', 'nervous sweat anxious worried stress', [], { expr: 'classic', effect: 'sweat', lockExpr: true });
add('Feelings', 'cool', 'Too cool', 'cool sunglasses swag chill', [], { expr: 'cool', effect: 'sparkles', lockExpr: true });
add('Feelings', 'starstruck', 'Starstruck', 'starstruck star eyes amazed wow impressed', [], { expr: 'star', effect: 'stars', lockExpr: true });
add('Feelings', 'meditating', 'Meditating', 'meditate meditating zen calm peace mindful yoga', [], { expr: 'content', fixedHat: 'halo', effect: 'sparkles', lockExpr: true });
add('Feelings', 'teddy', 'Hugging a teddy', 'teddy bear hug cuddle cute plush', [S(14, 15, ['.CC..CC.', 'CCCCCCCC', 'CCkCCkCC', 'CCCbbCCC', '.CCCCCC.', 'CCCCCCCC', 'CCCCCCCC', '.CC..CC.'])], { expr: 'blush' });
add('Feelings', 'cat', 'Hanging with the cat', 'cat kitty pet animal meow', [S(1, 15, ['K...K', 'KKKKK', 'KyKyK', 'KKKKK', '.KKKK.', 'KKKKKK', 'KKKKKKK'])], { expr: 'happy' });
add('Feelings', 'dog', 'Walking the dog', 'dog puppy pet animal walk woof', [S(1, 15, ['C......', 'CCC....', 'CkCC...', 'CCCCCCC', '.CCCCCC', '.C.C.C.']), Ln(7, 15, 9, 14, 'r')], { expr: 'happy' });
add('Feelings', 'traveling', 'Off on a trip', 'travel traveling trip suitcase vacation holiday airport', [S(1, 12, ['..kkkk..', '..k..k..', 'rrrrrrrr', 'rrrrrrrr', 'ryyyyyyr', 'rrrrrrrr', 'rrrrrrrr', '.k....k.'])], { expr: 'happy' });
add('Feelings', 'graduating', 'Graduation day', 'graduate graduation diploma school college degree', [S(1, 12, ['WWWWWWW', 'WGGGGGW', 'WWWrWWW', '...r...'])], { expr: 'grin', fixedHat: 'gradcap', effect: 'confetti' });

/* Signs */
const signs = [
  ['LGTM', 'lgtm looks good to me approve approved review pr'],
  ['SHIP', 'ship it ship release deploy launch'],
  ['WIP', 'wip work in progress draft'],
  ['+1', 'plus one +1 agree upvote'],
  ['GG', 'gg good game well played'],
  ['OK', 'ok okay fine sure'],
  ['YES', 'yes yep yeah agree'],
  ['NO', 'no nope disagree'],
  ['BRB', 'brb be right back away'],
  ['AFK', 'afk away from keyboard break'],
  ['WOW', 'wow amazing impressed'],
  ['LOL', 'lol funny laugh haha'],
  ['OMG', 'omg oh my god shocked'],
  ['TY', 'ty thank you thanks grateful'],
  ['GM', 'gm good morning hello'],
  ['GN', 'gn good night sleep bye'],
  ['HELP', 'help sos stuck question'],
  ['NICE', 'nice great good job well done'],
  ['YAY', 'yay hooray celebrate happy'],
  ['BUG', 'bug issue broken error'],
  ['TODO', 'todo task later backlog'],
  ['HI', 'hi hello hey greeting'],
];
const signFills = ['W', 'y', 'W', 'l', 's', 'W', 'p'];
signs.forEach(([text, tags], i) => {
  add('Signs', `sign-${text.toLowerCase().replace('+', 'plus')}`, `Holding a “${text}” sign`, `sign ${tags} reaction`, [{ sign: text, fill: signFills[i % signFills.length] }], { expr: ['happy', 'classic', 'grin', 'wink'][i % 4] });
});

/* Variant generation ------------------------------------------------------ */

// 17 hats (prime) so the round-robin below always visits every hat
const HAT_ORDER = ['party', 'crown', 'beanie', 'cap', 'tophat', 'flower', 'bow', 'cowboy', 'halo', 'bunny', 'santa', 'wizard', 'headphones', 'chef', 'gradcap', 'nightcap', 'detective'];
const EXPR_ORDER = ['happy', 'wink', 'love', 'star', 'cool', 'blush', 'grin', 'content', 'classic'];

function build(act, { hat, expr }) {
  const g = createGrid();
  drawBody(g, { hideRight: act.hideRight, raiseRight: act.raiseRight });
  drawFace(g, expr);
  if (hat) drawHat(g, hat);
  for (const l of act.layers) drawLayer(g, l);
  if (act.effect) drawEffect(g, act.effect, act.side || 'right');
  return render(g);
}

function drawLayer(g, l) {
  if (l.line) stamp(g, (L) => line(L, ...l.line), { shade: false, outline: false });
  else if (l.sign) drawSign(g, l.sign, l.fill);
  else stamp(g, (L) => sprite(L, l.x, l.y, l.rows), { shade: !l.flat, outline: !l.flat });
}

export const CATEGORIES = ['Work', 'Food & Drink', 'Music', 'Play', 'Creative', 'Seasons', 'Feelings', 'Signs'];
export const TOTAL = 300;

function generate() {
  const out = [];
  const seen = new Set();
  const push = (act, hat, expr, title) => {
    const key = `${act.id}|${hat || ''}|${expr}`;
    if (seen.has(key) || out.length >= TOTAL) return false;
    seen.add(key);
    const { svg, k, bbox } = build(act, { hat, expr });
    const h = hat ? HATS[hat] : null;
    const e = EXPRESSIONS[expr];
    const words = [act.title, act.tags, act.cat, h?.label, h ? 'hat' : '', e?.words].filter(Boolean).join(' ').toLowerCase();
    out.push({
      id: `${act.id}${hat && hat !== act.fixedHat ? '-' + hat : ''}${expr !== act.expr ? '-' + expr : ''}`,
      title,
      category: act.cat,
      hat: h?.label || null,
      mood: e?.label || null,
      search: words,
      svg,
      k,
      bbox,
      url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    });
    return true;
  };

  // round 0: every activity in its default look
  for (const a of A) push(a, a.fixedHat, a.expr, a.title);

  // further rounds: new hats, then new moods, until we have 300 distinct stickers
  let round = 1;
  while (out.length < TOTAL && round < 12) {
    A.forEach((a, i) => {
      if (out.length >= TOTAL) return;
      const canHat = !a.fixedHat && !a.noHat;
      if (canHat) {
        // multipliers coprime with 15 so every hat gets used
        const hat = HAT_ORDER[(i * 4 + round * 7) % HAT_ORDER.length];
        let expr = a.expr;
        if (round >= 2 && !a.lockExpr) expr = EXPR_ORDER[(i + round * 2) % EXPR_ORDER.length];
        const title = `${a.title} ${HATS[hat].phrase}`;
        push(a, hat, expr, title);
      } else if (!a.lockExpr) {
        const expr = EXPR_ORDER[(i * 3 + round) % EXPR_ORDER.length];
        if (expr === a.expr) return;
        push(a, a.fixedHat, expr, `${a.title} (${EXPRESSIONS[expr].label})`);
      } else {
        // locked mood: vary with a hat instead, if the activity allows it
        const hat = HAT_ORDER[(i * 7 + round * 4) % HAT_ORDER.length];
        if (a.fixedHat || a.noHat) return;
        push(a, hat, a.expr, `${a.title} ${HATS[hat].phrase}`);
      }
    });
    round++;
  }
  // de-duplicate titles defensively
  const titles = new Map();
  for (const s of out) {
    const n = (titles.get(s.title) || 0) + 1;
    titles.set(s.title, n);
    if (n > 1) s.title = `${s.title} (${s.mood})`;
  }
  return out;
}

export const STICKERS = generate();
export const ACTIVITY_COUNT = A.length;
