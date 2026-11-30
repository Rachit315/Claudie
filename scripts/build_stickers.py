"""Build Claude Stick sticker set.

1. Pinterest pins (raw_pins/) -> background removed, white sticker outline.
2. Original pixel-art mascot stickers in many moods / poses / colors.

Writes site/stickers/*.png and site/data.js
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw_pins")
OUT = os.path.join(ROOT, "site", "stickers")
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- palette
PAL = {
    "K": (26, 26, 26), "W": (255, 255, 255), "w": (246, 242, 234),
    "R": (229, 72, 77), "P": (244, 150, 160), "Y": (247, 201, 72),
    "O": (240, 138, 36), "B": (90, 169, 230), "b": (60, 120, 180),
    "G": (70, 167, 88), "N": (122, 74, 42), "T": (205, 150, 90),
    "C": (247, 233, 205), "c": (222, 196, 150), "S": (226, 205, 160),
    "D": (38, 38, 40), "L": (190, 190, 195), "U": (124, 92, 214),
}
BODY = {
    "classic": ((218, 119, 86), (184, 93, 62)),
    "coral": ((242, 140, 140), (207, 107, 107)),
    "blueberry": ((111, 168, 220), (79, 134, 184)),
    "matcha": ((141, 191, 106), (108, 156, 76)),
}
W, H = 40, 36

# ---------------------------------------------------------------- face parts
EYES = {
    "dot": [".....", ".....", ".KK..", ".KK.."],
    "happy": [".....", ".KK..", "K..K.", "....."],
    "closed": [".....", ".....", "KKKK.", "....."],
    "sleepy": [".....", "KKKK.", ".KK..", "....."],
    "sad": ["..KK.", "KK...", ".KK..", ".KK.."],
    "angry": ["KK...", "..KK.", ".KK..", ".KK.."],
    "heart": ["RR.RR", "RRRRR", ".RRR.", "..R.."],
    "star": ["..Y..", "YYYYY", ".YYY.", ".Y.Y."],
    "x": ["K..K.", ".KK..", ".KK..", "K..K."],
    "spiral": ["KKKK.", "K..K.", "K.KK.", "K...."],
    "shocked": ["KKK..", "KWK..", "KKK..", "....."],
    "cry": [".....", "KKKK.", ".B...", ".B..."],
    "teary": [".....", ".KK..", ".KK..", ".B..."],
    "squint": ["K....", ".KK..", "K....", "....."],
    "content": [".....", ".....", "K..K.", ".KK.."],
}
NOMIRROR = {
    "side": [".....", ".....", "..KK.", "..KK."],
    "up": ["..KK.", "..KK.", ".....", "....."],
    "bored": [".....", "KKKK.", "..KK.", "....."],
}
MOUTH = {
    "none": [], "smile": ["K..K", ".KK."], "open": [".KK.", ".KK."],
    "grin": ["KKKK", ".KK."], "frown": [".KK.", "K..K"], "wavy": [".K.K", "K.K."],
    "flat": ["KKKK"], "smirk": ["...K", "KKK."], "tongue": ["KKKK", ".RR."],
}

# ---------------------------------------------------------------- props: (sprite rows, x, y)
SP = {
    "mug": (["cCCCCc", "CNNNNC", "CCCCCC", "CCCCCC", "CCCCCC", ".cccc."], 2, 18),
    "steam": (["..S...", ".S..S.", "..S...", ".S...."], 2, 13),
    "laptop": (["..DDDDDDDDDDDD", "..DDDDDDDDDDDD", "..DDDDDWWDDDDD", "..DDDDDDDWDWDD",
                "..DDDDDDDDDDDD", "..DDDDDDDDDDDD", "..DDDDDDDDDDDD", "KKKKKKKKKKKKKK",
                "KKKKKKKKKKKKKK"], 18, 21),
    "heart": ([".RR.RR.", "RRRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."], 31, 4),
    "sheart1": (["RR.RR", "RRRRR", ".RRR.", "..R.."], 4, 6),
    "sheart2": (["RR.RR", "RRRRR", ".RRR.", "..R.."], 33, 10),
    "zzz": (["BBBB", "..B.", ".B..", "BBBB"], 31, 4),
    "zz2": (["BBB", ".B.", "BBB"], 36, 0),
    "sweat": ([".B.", "BBB", "BBB", ".B."], 30, 10),
    "sweat2": ([".B.", "BBB", ".B."], 7, 12),
    "question": ([".KKK.", "K...K", "...K.", "..K..", ".....", "..K.."], 30, 4),
    "exclaim": (["RR", "RR", "RR", "..", "RR"], 31, 5),
    "sp1": ([".Y.", "YYY", ".Y."], 4, 7), "sp2": ([".Y.", "YYY", ".Y."], 33, 9),
    "sp3": ([".Y.", "YYY", ".Y."], 30, 2),
    "partyhat": (["...Y...", "...U...", "..UUU..", "..YYY..", ".UUUUU.", ".YYYYY.", "UUUUUUU"], 16, 7),
    "crown": (["Y...YY...Y", "YY.YYYY.YY", "YYYYYYYYYY", "YYRYYYYRYY", "YYYYYYYYYY"], 15, 9),
    "sunglasses": (["KKKKKKKKKKKKKKKK", "KKKWKKK..KKKWKKK", ".KKKKK....KKKKK."], 12, 16),
    "chefhat": (["...LLL.LLL..", "..LwwwLwwwL.", ".LwwwwwwwwwL", ".LwwwwwwwwwL",
                 "..LwwwwwwwL.", "..LwwwwwwwL.", "..LLLLLLLLL."], 14, 7),
    "wizardhat": (["........U.....", ".......UU.....", "......UUU.....", ".....UUYUU....",
                   ".....UUUUU....", "....UUUUUUU...", "....UUUYUUU...", "...UUUUUUUUU..",
                   "..UUUUUUUUUUU.", "UUUUUUUUUUUUUU"], 13, 4),
    "nightcap": (["..........WW", "........BBWW", "......BBBB..", "....BBBBBB..",
                  "..BBBBBBBB..", ".BBBBBBBBBB.", "WWWWWWWWWWWW"], 14, 7),
    "hp_band": (["....KKKKKKKKKKKKKK....", "..KK..............KK..", ".K..................K."], 9, 11),
    "hp_l": (["bBB", "bBB", "bBB", "bBB", "bBB", "bBB"], 9, 14),
    "hp_r": (["BBb", "BBb", "BBb", "BBb", "BBb", "BBb"], 28, 14),
    "note1": (["..UU", "..U.", "..U.", "UUU.", "UUU."], 31, 3),
    "note2": (["..UU", "..U.", "..U.", "UUU.", "UUU."], 35, 9),
    "cloud": (["....LLLL......", "..LLLLLLLL....", ".LLLLLLLLLLLL.", "LLLLLLLLLLLLLL",
               ".LLLLLLLLLLLL.", "..B...B...B...", "....B...B...B.", "..B...B...B..."], 13, 1),
    "fire": (["....R.....", "....RR....", "...RRR..R.", "..RRORR.RR", ".RROOORRRR",
              ".ROOYYOORR", "RROYYYYORR", "ROOYYYYOOR", "ROYYYYYYOR", ".RYYYYYYR."], 15, 4),
    "pizza": (["NNNNNNN", ".YRYYY.", ".YYYRY.", "..YYY..", "..YR...", "...Y..."], 31, 15),
    "balloon": ([".RRRR.", "RRWRRR", "RRRRRR", "RRRRRR", ".RRRR.", "..RR..", "...K..",
                 "..K...", "...K..", "...K..", "..K...", "..K..."], 30, 4),
    "flower": ([".PPP.", "PPYPP", ".PPP.", "..G..", ".GG..", "..G..", "..G.."], 4, 11),
    "book": (["wwwwwwKwwwwww", "wLLLwwKwLLLww", "wwwwwwKwwwwww", "wLLLLwKwLLLLw",
              "wwwwwwKwwwwww", "UUUUUUUUUUUUU"], 13, 21),
    "bulb": ([".YYY.", "YYWYY", "YYYYY", "YYYYY", ".YYY.", ".LLL.", ".LLL."], 17, 3),
    "bug": ([".K.K.", "..K..", ".GGG.", "KGKGK", ".GGG.", "KGGGK", ".GGG."], 32, 21),
    "check": ([".....G", "....GG", "G..GG.", "GGGG..", ".GG..."], 31, 5),
    "gift": ([".RR.RR.", "YYYRYYY", "YYYRYYY", "RRRRRRR", "YYYRYYY", "YYYRYYY"], 31, 17),
    "thermo": (["LLLLLR"], 21, 21),
    "anger": ([".R.R.", "RR.RR", ".....", "RR.RR", ".R.R."], 30, 7),
    "trophy": (["YYYYYYYYY", "Y.YYYYY.Y", ".YYYYYYY.", "..YYYYY..", "...YYY...",
                "....Y....", "...NNN...", "..NNNNN.."], 30, 11),
    "star": (["...Y...", "..YYY..", "YYYYYYY", ".YYYYY.", ".YY.YY.", "Y.....Y"], 31, 4),
    "sprout": (["GG...GG", "GGG.GGG", "..GGG..", "...G...", "...G..."], 16, 9),
    "bandage": (["CCCC", "CccC", "CCCC"], 23, 14),
    "cake": (["..Y.Y.Y..", "..R.R.R..", "wwwwwwwww", "PPPPPPPPP", "wwwwwwwww", "NNNNNNNNN"], 30, 18),
    "dots": ([".LLLLLLLLL.", "LwwwwwwwwwL", "LwKwwKwwKwL", "LwwwwwwwwwL", ".LLLLLLLLL.", "..LL.......", "..L........"], 27, 2),
    "code": ([".LLLLLLLLLL.", "LwwwwwwwwwwL", "LwGwwwwGwGwL", "LGwwwwGwwwGL", "LwGwwGwwwGwL",
              "LwwwwwwwwwwL", ".LLLLLLLLLL.", "..LL........"], 27, 1),
    "money": (["...NN..", "..NNN..", ".YYYYY.", "YYYGYYY", "YYGGGYY", "YYYGYYY", ".YYYYY."], 31, 16),
    "dumbbell": (["KK.....KK", "KKLLLLLKK", "KK.....KK"], 28, 7),
    "moon": (["..YYY", ".YY..", "YY...", "YY...", ".YY..", "..YYY"], 32, 3),
    "rocket": (["..R..", ".www.", ".wBw.", ".www.", "RwwwR", "R.O.R", "..Y.."], 32, 5),
    "icecream": ([".PPP.", "PPPPP", "PPPPP", "TTTTT", ".TTT.", ".TT..", "..T.."], 32, 12),
    "cookie": ([".TTTT.", "TTKTTT", "TTTTKT", "TKTTTT", ".TTTT."], 31, 16),
    "terminal": (["LLLLLLLLLLLL", "DDDDDDDDDDDD", "DGDDDDDDDDDD", "DDGDDDDDDDDD",
                  "DGDDGGGDDDDD", "DDDDDDDDDDDD", "DDDDDDDDDDDD"], 23, 20),
}

# name, eyes (str or (l,r)), mouth, blush, props, tags
MOODS = [
    ("happy", "happy", "smile", True, [], "happy joy smile cheerful glad good"),
    ("coffee coding", "happy", "none", False, ["steam", "mug", "laptop"], "coffee work coding morning productive"),
    ("love", "heart", "smile", True, ["heart"], "love crush cute heart adore"),
    ("sleepy", "closed", "none", False, ["nightcap", "zzz", "zz2"], "sleepy tired sleep night bed nap"),
    ("sad", "sad", "frown", False, [], "sad down upset unhappy"),
    ("crying", "cry", "open", False, [], "crying tears sob sad cry"),
    ("angry", "angry", "frown", False, ["anger"], "angry mad annoyed grumpy"),
    ("rage", "angry", "grin", False, ["fire"], "rage furious fired up hot"),
    ("shocked", "shocked", "open", False, ["exclaim"], "shocked surprised wow omg"),
    ("confused", ("dot", "up"), "wavy", False, ["question"], "confused huh what puzzled"),
    ("thinking", "up", "none", False, ["dots"], "thinking hmm pondering wondering"),
    ("idea", "shocked", "smile", False, ["bulb"], "idea eureka genius smart"),
    ("excited", "squint", "grin", False, ["sp1", "sp2", "sp3"], "excited hype yay pumped"),
    ("party", "happy", "grin", True, ["partyhat", "sp1", "sp2"], "party celebrate fun yay"),
    ("birthday", "happy", "smile", True, ["partyhat", "cake"], "birthday cake celebrate"),
    ("cool", "dot", "smirk", False, ["sunglasses"], "cool chill swag confident"),
    ("king", "dot", "smile", False, ["crown"], "king royal boss winner queen"),
    ("chef", "happy", "smile", False, ["chefhat"], "chef cooking food kitchen"),
    ("wizard", "dot", "smile", False, ["wizardhat", "sp1", "sp2"], "magic wizard spell"),
    ("music", "closed", "smile", False, ["hp_band", "hp_l", "hp_r", "note1", "note2"], "music vibing chill headphones"),
    ("rainy", "sad", "frown", False, ["cloud"], "gloomy rainy depressed bad day"),
    ("nervous", "dot", "wavy", False, ["sweat", "sweat2"], "nervous anxious awkward worried"),
    ("dizzy", "spiral", "wavy", False, ["sp1", "sp2"], "dizzy overwhelmed spinning confused"),
    ("dead", "x", "none", False, [], "dead rip done exhausted ko"),
    ("wink", ("dot", "happy"), "smile", True, ["sp2"], "wink flirty playful"),
    ("hungry pizza", "happy", "open", False, ["pizza"], "hungry food pizza lunch"),
    ("balloon", "happy", "smile", False, ["balloon"], "fun celebrate balloon kid"),
    ("flower", "happy", "smile", True, ["flower"], "flower sweet thank you kind"),
    ("reading", "content", "none", False, ["book"], "reading study learn book"),
    ("debugging", "angry", "frown", False, ["bug", "sweat"], "debugging bug error broken"),
    ("done", "happy", "grin", False, ["check"], "done success approved shipped yes ok"),
    ("gift", "happy", "smile", True, ["gift"], "gift present thanks surprise"),
    ("sick", "sleepy", "none", False, ["thermo", "sweat"], "sick ill unwell fever"),
    ("hurt", "teary", "frown", False, ["bandage"], "hurt ouch pain owie"),
    ("winner", "happy", "grin", False, ["trophy"], "winner champion trophy win"),
    ("starstruck", "star", "grin", False, ["star"], "amazing starstruck wow awesome"),
    ("growing", "dot", "smile", False, ["sprout"], "growth learning newbie sprout"),
    ("typing", "dot", "none", False, ["dots"], "typing waiting loading brb"),
    ("hacking", "dot", "none", False, ["terminal"], "coding hacking dev terminal programmer"),
    ("rich", "star", "grin", False, ["money"], "rich money paid payday cash"),
    ("gym", "angry", "grin", False, ["dumbbell"], "gym strong workout fitness"),
    ("goodnight", "closed", "smile", False, ["moon", "sp1"], "goodnight night sleep moon"),
    ("launch", "squint", "grin", False, ["rocket"], "launch ship deploy rocket"),
    ("ice cream", "happy", "open", True, ["icecream"], "treat summer ice cream dessert"),
    ("cookie", "dot", "open", False, ["cookie"], "cookie snack hungry"),
    ("bored", "bored", "flat", False, [], "bored meh unimpressed whatever"),
    ("smug", "bored", "smirk", False, [], "smug sassy proud"),
    ("shy", "content", "wavy", True, [], "shy embarrassed blushing"),
    ("in love", "heart", "open", True, ["sheart1", "sheart2", "heart"], "in love adore hearts romance"),
    ("hello", "happy", "open", False, [], "hi hello wave greeting hey"),
    ("thank you", "happy", "smile", True, ["sheart2"], "thanks grateful thank you appreciate"),
    ("sorry", "sad", "wavy", False, ["sweat"], "sorry apologize oops my bad"),
    ("lol", "squint", "tongue", False, ["sp1", "sp2"], "laughing lol haha lmao funny"),
    ("sus", "side", "flat", False, [], "suspicious sus side eye doubt"),
    ("focused", "dot", "none", False, ["laptop"], "focused working deep work busy"),
]
VARIANTS = [
    ("classic", "stand"), ("classic", "wave"), ("classic", "jump"),
    ("coral", "stand"), ("blueberry", "stand"), ("matcha", "stand"),
]


def put(grid, rows, x, y, dy=0):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != ".":
                xx, yy = x + i, y + j + dy
                if 0 <= xx < W and 0 <= yy < H:
                    grid[yy][xx] = ch


def rect(grid, x0, y0, x1, y1, ch):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if 0 <= x < W and 0 <= y < H:
                grid[y][x] = ch


def draw_mascot(mood, pose):
    name, eyes, mouth, blush, props, _ = mood
    g = [["." for _ in range(W)] for _ in range(H)]
    dy = -2 if pose == "jump" else 0
    # body
    rect(g, 11, 14 + dy, 28, 23 + dy, "A")
    rect(g, 11, 14 + dy, 11, 23 + dy, "a")
    # arms
    if pose == "jump":
        rect(g, 8, 9 + dy, 9, 17 + dy, "A"); rect(g, 30, 9 + dy, 31, 17 + dy, "A")
        rect(g, 8, 9 + dy, 8, 17 + dy, "a")
    else:
        rect(g, 8, 18, 10, 20, "A"); rect(g, 8, 20, 10, 20, "a")
        if pose == "wave":
            rect(g, 29, 18, 30, 19, "A"); rect(g, 30, 10, 31, 18, "A"); rect(g, 30, 10, 30, 18, "a")
        else:
            rect(g, 29, 18, 31, 20, "A"); rect(g, 29, 20, 31, 20, "a")
    # legs
    leg_h = 2 if pose == "jump" else 4
    for lx in (12, 15, 23, 26):
        rect(g, lx, 24 + dy, lx + 1, 23 + dy + leg_h, "A")
        rect(g, lx, 24 + dy, lx, 23 + dy + leg_h, "a")
    if pose == "jump":
        put(g, ["LLLL....LLLL", "..LLLLLLLL.."], 14, 30)
    # eyes
    le, re = (eyes, eyes) if isinstance(eyes, str) else eyes

    def pat(n, right):
        if n in NOMIRROR:
            return NOMIRROR[n]
        p = EYES[n]
        return [r[::-1] for r in p] if right else p
    put(g, pat(le, False), 13, 15, dy)
    put(g, pat(re, True), 22, 15, dy)
    if blush:
        put(g, ["PP"], 12, 19, dy); put(g, ["PP"], 26, 19, dy)
    put(g, MOUTH[mouth], 18, 20, dy)
    for p in props:
        rows, x, y = SP[p]
        put(g, rows, x, y, dy)
    return g


def render(grid, body, scale=10):
    arr = np.array([[ch != "." for ch in row] for row in grid])
    ys, xs = np.where(arr)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    pad = 2
    sub = [row[x0:x1 + 1] for row in grid[y0:y1 + 1]]
    h, w = len(sub) + pad * 2 + 1, len(sub[0]) + pad * 2
    mask = np.zeros((h, w), bool)
    mask[pad:pad + len(sub), pad:pad + len(sub[0])] = np.array([[c != "." for c in r] for r in sub])
    # outline = 8-neighbour dilation
    dil = mask.copy()
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            dil |= np.roll(np.roll(mask, oy, 0), ox, 1)
    shadow = np.roll(dil, 1, 0) & ~dil
    img = np.zeros((h, w, 4), np.uint8)
    img[shadow] = (0, 0, 0, 38)
    img[dil] = (255, 255, 255, 255)
    pal = dict(PAL); pal["A"], pal["a"] = body
    for j, r in enumerate(sub):
        for i, c in enumerate(r):
            if c != ".":
                img[pad + j, pad + i] = (*pal[c], 255)
    return Image.fromarray(img, "RGBA").resize((w * scale, h * scale), Image.NEAREST)


# ---------------------------------------------------------------- pinterest pins
PINS = {  # index in sorted raw_pins -> (name, tags)
    2: ("plain clawd", "classic plain neutral calm default"),
    5: ("thinking bubble", "thinking hmm pondering daydream"),
    6: ("chef cooking", "chef cooking food kitchen pan"),
    11: ("laptop worker", "work coding laptop busy focused"),
    13: ("chunky clawd", "cute chunky derp silly"),
    18: ("plain light", "classic plain neutral calm"),
    21: ("parachute", "parachute drop in arriving fun"),
    26: ("make no mistakes", "sad crying make no mistakes stressed"),
    34: ("determined", "determined squint excited focused ><"),
    42: ("christmas", "christmas holiday winter festive snow"),
    46: ("coffee + laptop", "coffee work coding morning happy"),
    49: ("nightcap nap", "sleepy tired sleep nap night"),
    55: ("love heart", "love heart cute crush"),
    57: ("big clawd", "classic plain neutral big"),
    63: ("wizard", "magic wizard spell"),
    68: ("dizzy", "dizzy spiral confused overwhelmed"),
    74: ("halloween witch", "halloween spooky witch ghost bat"),
    75: ("detective", "detective investigate searching sus"),
    76: ("cat clawd", "cat kitty cute meow"),
    78: ("pillow sleep", "sleepy sleep nap bed cozy tired"),
    81: ("surprised", "surprised shocked wide eyes"),
    82: ("headphones", "music vibing chill headphones"),
    85: ("rocket launch", "launch ship deploy rocket"),
    94: ("pumpkin", "halloween pumpkin spooky autumn"),
    100: ("blanket burrito", "cozy sleepy comfy lazy blanket"),
}


def process_pin(path, out_path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(int)
    corner = a[2, 2]
    if corner.min() > 200:  # light (white / light-grey) backdrop: key on distance from it
        white = (np.abs(a - corner).max(axis=2) < 22).astype(np.uint8) * 255
    else:
        white = (a.min(axis=2) > 222).astype(np.uint8) * 255
    m = Image.fromarray(white, "L").copy()  # copy: array-backed images ignore floodfill
    wd, ht = m.size
    seeds = [(x, 0) for x in range(0, wd, 8)] + [(x, ht - 1) for x in range(0, wd, 8)] + \
            [(0, y) for y in range(0, ht, 8)] + [(wd - 1, y) for y in range(0, ht, 8)]
    for s in seeds:
        if m.getpixel(s) == 255:
            ImageDraw.floodfill(m, s, 128)
    bg = np.asarray(m) == 128
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    al = Image.fromarray(alpha, "L").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    rgba = im.convert("RGBA"); rgba.putalpha(al)
    bbox = al.getbbox()
    rgba = rgba.crop(bbox); al = al.crop(bbox)
    pad = 18
    canvas = Image.new("RGBA", (rgba.width + pad * 2, rgba.height + pad * 2), (0, 0, 0, 0))
    big = Image.new("L", canvas.size, 0); big.paste(al, (pad, pad))
    outline = big.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1.2))
    canvas.paste((255, 255, 255, 255), (0, 0), outline)
    canvas.alpha_composite(rgba, (pad, pad))
    canvas.thumbnail((420, 420), Image.LANCZOS)
    canvas.save(out_path, optimize=True)


def main():
    data = []
    files = sorted(os.listdir(RAW)) if os.path.isdir(RAW) else []
    for idx, (name, tags) in PINS.items():
        if idx >= len(files):
            continue
        sid = f"pin-{idx:03d}"
        process_pin(os.path.join(RAW, files[idx]), os.path.join(OUT, sid + ".png"))
        data.append({"id": sid, "name": name.title(), "mood": name.split()[0], "tags": tags.split(),
                     "src": f"stickers/{sid}.png", "source": "pinterest", "color": "classic", "pose": ""})
    for mood in MOODS:
        for color, pose in VARIANTS:
            g = draw_mascot(mood, pose)
            img = render(g, BODY[color])
            slug = mood[0].replace(" ", "-")
            sid = f"{slug}-{color}-{pose}"
            img.save(os.path.join(OUT, sid + ".png"), optimize=True)
            tags = mood[5].split() + mood[0].split() + [color, pose]
            if pose == "wave": tags += ["wave", "hi"]
            if pose == "jump": tags += ["jump", "bounce", "yay"]
            data.append({"id": sid, "name": mood[0].title(), "mood": mood[0], "tags": sorted(set(tags)),
                         "src": f"stickers/{sid}.png", "source": "original", "color": color, "pose": pose})
    with open(os.path.join(ROOT, "site", "data.js"), "w", encoding="utf-8") as f:
        f.write("window.STICKERS = " + json.dumps(data, indent=0) + ";\n")
    print(len(data), "stickers")


if __name__ == "__main__":
    main()
