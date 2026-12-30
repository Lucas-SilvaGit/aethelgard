#!/usr/bin/env python3
"""
Generate 30 unique 32x32 hand-crafted pixel-art PNG sprites for Aethelgard Heroic Mode:
- 5 complete 5-piece Biome Guardian Sets (helm, armor, boots, cloak, accessory) = 25 unique sprites
- 5 class-exclusive Nulivoro Nv. 100 Legendary Weapons = 5 unique sprites
Every set has distinct silhouettes, thematic motifs, shading, highlights, and dark pixel outlines.
"""

from __future__ import annotations
from pathlib import Path
import struct
import zlib

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "sprites" / "items" / "heroic"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def hex_rgba(h: str, a: int = 255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def new_canvas():
    return [[(0, 0, 0, 0) for _ in range(32)] for _ in range(32)]


def px(img, x: int, y: int, color):
    if 0 <= x < 32 and 0 <= y < 32:
        img[y][x] = color


def draw_grid(img, grid: list[str], palette: dict[str, tuple], ox: int = 0, oy: int = 0):
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch in (".", " "):
                continue
            col = palette.get(ch)
            if col is not None:
                px(img, ox + x, oy + y, col)


def add_outline(img, outline_hex: str = "#120f1a"):
    """Add crisp 1px dark outline around non-transparent pixels without overwriting interior."""
    out = [row[:] for row in img]
    oc = hex_rgba(outline_hex)
    for y in range(32):
        for x in range(32):
            if img[y][x][3] > 20:
                continue
            neighbors = (
                (x - 1, y),
                (x + 1, y),
                (x, y - 1),
                (x, y + 1),
            )
            if any(0 <= nx < 32 and 0 <= ny < 32 and img[ny][nx][3] > 120 for nx, ny in neighbors):
                out[y][x] = oc
    return out


def add_subtle_glow(img, glow_hex: str, alpha: int = 58):
    """Add subtle elemental aura pixels around the silhouette for legendary/heroic depth."""
    out = [row[:] for row in img]
    gc = hex_rgba(glow_hex, alpha)
    for y in range(32):
        for x in range(32):
            if img[y][x][3] > 0:
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (-1, 1), (1, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < 32 and 0 <= ny < 32 and img[ny][nx][3] > 200:
                    out[y][x] = gc
                    break
    return out


def save_png(img, out_path: Path):
    w, h = 32, 32
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w):
            raw.extend(img[y][x])

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    out_path.write_bytes(png)


def build_sprite(grid: list[str], hex_pal: dict[str, str], glow: str | None = None, outline: str = "#110e18"):
    img = new_canvas()
    pal = {k: hex_rgba(v) for k, v in hex_pal.items()}
    ox = (32 - len(grid[0])) // 2
    oy = (32 - len(grid)) // 2
    draw_grid(img, grid, pal, ox, oy)
    img = add_outline(img, outline)
    if glow:
        img = add_subtle_glow(img, glow, 52)
    return img


# ==============================================================================
# 1. FOREST HEROIC SET — GUARDIÃO DE CERVÓRION (Antlers, Living Bark, Emerald)
# ==============================================================================
FOREST_PAL = {
    "d": "#14532d",  # deep moss
    "m": "#15803d",  # emerald leaf
    "l": "#4ade80",  # bright sprout
    "g": "#bbf7d0",  # spirit glow
    "b": "#5c3a21",  # dark bark
    "B": "#855834",  # warm wood
    "t": "#b07d4f",  # wood highlight
    "y": "#fde047",  # golden pollen
    "w": "#ffffff",
}

FOREST_HELM = [
    "..B..B..........B..B..",
    "...BB..B......B..BB...",
    "....BB.B......B.BB....",
    ".....tBB......BBt.....",
    "......tB.g..g.Bt......",
    "......BBBBggBBBB......",
    ".....BmmmmGGmmmmB.....",
    "....BmllllggllllmB....",
    "....BmlmBBwwBBmlmB....",
    "....BmmBddddddBmmB....",
    "....BmdBddggddBdmB....",
    "....BmdB......BdmB....",
    "....BmdB......BdmB....",
    ".....BmB......BmB.....",
    "......BB......BB......",
]
# Replace G with l
FOREST_HELM = [r.replace("G", "l") for r in FOREST_HELM]

FOREST_ARMOR = [
    "....BBBB......BBBB....",
    "...BttmB......BmttB...",
    "..BtmllBddddddBllmtB..",
    "..BmlmmBBmmmmBBmmlmB..",
    "..BmdmBBBBggBBBBmdmB..",
    "...BBBmBllggllBmBBB...",
    "....BmmBlgwwglBmmB....",
    "....BdmBllggllBmdB....",
    "....BdmBBmmmmBBmdB....",
    "....BddBBBBBBBBddB....",
    "....BmmBttBBttBmmB....",
    "....BmlBmmBBmmBlmB....",
    ".....BmBmdBBdmBmB.....",
    ".....BBBBd..dBBBB.....",
    "......BddB..BddB......",
    ".......BB....BB.......",
]

FOREST_BOOTS = [
    "..BBBB......BBBB..",
    "..BllB......BllB..",
    "..BmmB......BmmB..",
    "..BdmB......BdmB..",
    "..BttB......BttB..",
    "..BmmB......BmmB..",
    "..BdmB......BdmB..",
    "..BmmB......BmmB..",
    ".BmlmB......BmlmB.",
    ".BggmmB....BmmggB.",
    "BmmmmmB....BmmmmmB",
    "BdddddB....BdddddB",
    "BBBBBBB....BBBBBBB",
]

FOREST_CLOAK = [
    "......BBBBggBBBB......",
    ".....BmmmmggmmmmB.....",
    "....BmlmBBwwBBmlmB....",
    "....BmmmBddddBmmmB....",
    "...BmmddBmmmmBddmmB...",
    "...BmdmmBmlmmBmmdmB...",
    "..BmdmmmBmmmlBmmmdmB..",
    "..BmdmlmBmmmmBmlmdmB..",
    "..BddmmmBmmmmBmmmddB..",
    "..BdmmmmBmdmmBmmmmdB..",
    ".BddmmmmBddddBmmmmddB.",
    ".BdlmmmdmmmmmmddmmldB.",
    ".BdmmdmllmmmmllmdmmdB.",
    "..Bdd..BmmggmmB..ddB..",
    "...B....BmmmmB....B...",
    ".........BddB.........",
]

FOREST_ACCESSORY = [
    ".......BBBBBB.......",
    ".....BBttttttBB.....",
    "....BttmmmmmmttB....",
    "...BtmllggggllmtB...",
    "..BtmgllwwwwllgmtB..",
    "..BtmglwggggwlgmtB..",
    "..BtmglwgyygwlgmtB..",
    "..BtmglwggggwlgmtB..",
    "..BtmgllwwwwllgmtB..",
    "...BtmllggggllmtB...",
    "....BttmmmmmmttB....",
    ".....BBddmmddBB.....",
    ".......BmmmmB.......",
    "........BllB........",
    ".........BB.........",
]


# ==============================================================================
# 2. FIRE HEROIC SET — CHAMA DE PIROFÊNIX (Phoenix Wings, Magma Ribs, Ember)
# ==============================================================================
FIRE_PAL = {
    "k": "#271412",  # obsidian dark
    "s": "#44211b",  # basalt shade
    "r": "#991b1b",  # crimson
    "m": "#dc2626",  # magma red
    "o": "#f97316",  # blaze orange
    "y": "#facc15",  # solar gold
    "g": "#fef08a",  # white-hot flame
    "w": "#ffffff",
}

FIRE_HELM = [
    ".........y..y.........",
    "..y.....yo..oy.....y..",
    "..yo...yog..goy...oy..",
    ".yoo..yoggwwggoy..ooy.",
    ".yomy.yommyymmoy.ymoy.",
    "..yrmyrrrmmmmrrrymr...",
    "...yrrrrrrrrrrrrry....",
    "....rrssyggggysrr.....",
    "....rrsrygwwgyrsr.....",
    "....rrsrssssssrsr.....",
    "....rrsr..oo..rsr.....",
    "....rmsr......rsm.....",
    ".....msr......rsm.....",
    "......ss......ss......",
]

FIRE_ARMOR = [
    "yoo....ssssssss....ooy",
    ".yomy.srrrrrrrrs.ymoy.",
    "..yrmsrroooooorrsrmy..",
    "...ssrmoygggggomrss...",
    "....srmogwwwwgomrs....",
    "....srmoygggggomrs....",
    "....srrmmooooomrrs....",
    "....skkrrrrrrrrkks....",
    "....skkooyyyyoooks....",
    "....skkrrssssrrkks....",
    "....skkrooyyoorrks....",
    ".....skrrrrrrrkks.....",
    ".....sskkrrsskkss.....",
    "......ss......ss......",
]

FIRE_BOOTS = [
    "..yyyy......yyyy..",
    "..roor......roor..",
    "..rssr......rssr..",
    "..rmmr......rmmr..",
    ".yroor......roory.",
    "..rssr......rssr..",
    "..rkkr......rkkr..",
    "..rmmr......rmmr..",
    ".rroomr....rmoorr.",
    "ryyoomr....rmooyyr",
    "rmmmmkr....krmmmmr",
    "skkkkks....skkkkks",
]

FIRE_CLOAK = [
    "......yyyyggyyyy......",
    ".....yoooorrooooy.....",
    "....yoomrrwwrrmooy....",
    "...yomrrrrrrmrrrmoy...",
    "...yrmrrrroorrrrmry...",
    "..yrmrrrooyyoorrrmry..",
    "..rrmrroyggggyorrmrr..",
    "..rrmrrooyyyyoorrmrr..",
    ".yrmrrrooooooooorrmry.",
    ".romrrrmmmoorrmmrrrmo.",
    ".yomrrmmmooommmmrrmoy.",
    "..yrmmmooy..yoommmry..",
    "..y.rroo......oorr.y..",
    "....y.oy......yo.y....",
    ".......y......y.......",
]

FIRE_ACCESSORY = [
    "..y......yy......y..",
    ".yo.....yggy.....oy.",
    ".yom...yoggoy...moy.",
    "..yom.yomggmoy.moy..",
    "...yorymggggmyroy...",
    "....yrmggwwggmry....",
    "...yormgwwwwgmroy...",
    "..yomrmggwwggmrmoy..",
    "..yo.yrmggggmry.oy..",
    "......yomggmoy......",
    ".......yoggoy.......",
    "........yggy........",
    ".........yy.........",
]


# ==============================================================================
# 3. WATER HEROIC SET — PROFUNDEZAS DE LEVIACRAL (Coral, Scales, Abyssal Pearl)
# ==============================================================================
WATER_PAL = {
    "d": "#0c2d48",  # abyssal navy
    "n": "#0c4a6e",  # deep ocean
    "b": "#0284c7",  # cerulean
    "c": "#22d3ee",  # bioluminescent cyan
    "l": "#a5f3fc",  # seafoam
    "p": "#f472b6",  # coral pink
    "g": "#e0f2fe",  # pearl glow
    "w": "#ffffff",
}

WATER_HELM = [
    "....p....cc....p....",
    "...pp...cllc...pp...",
    "..p.pp.clwwlc.pp.p..",
    "...ppp.clgglc.ppp...",
    "....bbbbcllcbbbb....",
    "...bbccbbccbbccbb...",
    "..bnnbbccwwccbbnnb..",
    "..bnndbccccccbdnnb..",
    "..bnddbnnnnnnbddnb..",
    "..bnddb......bddnb..",
    "..bnndb......bdnnb..",
    "...bnnb......bnnb...",
    "....nn........nn....",
]

WATER_ARMOR = [
    "...pppp......pppp...",
    "..pbbbbp....pbbbbp..",
    "..bccccbbbbbbccccb..",
    ".bnnbbcccggcccbbnnb.",
    ".bndnbccgwwgccbndnb.",
    "..bnnbbccggccbbnnb..",
    "...bnbnccccccnbnb...",
    "...bnnbncbbcnnbnb...",
    "...bdnbnbbbbnbndb...",
    "...bdnbbccccbbndb...",
    "...bnnbbnbbnbbnnb...",
    "....bnnbbccbbnnb....",
    "....bddbb..bbddb....",
    ".....ddd....ddd.....",
]

WATER_BOOTS = [
    ".c.bbbb......bbbb.c.",
    "cc.bccb......bccb.cc",
    ".c.bnnb......bnnb.c.",
    "...bdnb......bndb...",
    "..pbnnb......bnnbp..",
    "...bccb......bccb...",
    "...bnnb......bnnb...",
    "...bdnb......bndb...",
    "..bclcb......bclcb..",
    ".bggccb......bccggb.",
    "bnnnnnb......bnnnnnb",
    "ddddddd......ddddddd",
]

WATER_CLOAK = [
    "......ppccccpp......",
    ".....pbbcllcbbp.....",
    "....bbccgwwgccbb....",
    "...bnnbbccccbbnnb...",
    "...bndnbbbbbbndnb...",
    "..bndnbbccccbbndnb..",
    "..bnnbbccclccbbnnb..",
    "..bnnbccbbbbccbnnb..",
    ".bnnbbccnbbnccbbnnb.",
    ".bdnbbccnnnnccbbndb.",
    ".bdnbccnnccnnccbndb.",
    ".bddbbcccllccbbddb..",
    "..dd..bccccccb..dd..",
    "......bc.ll.cb......",
    ".......c....c.......",
]

WATER_ACCESSORY = [
    "......ppccccpp......",
    "....ppbbcllcbbpp....",
    "...pbbccggggccbbp...",
    "..pbbcggwwwwggcbbp..",
    "..bbcggwwllwwggcbb..",
    "..bbcggwlwwlwggcbb..",
    "..bbcggwwllwwggcbb..",
    "..pbbcggwwwwggcbbp..",
    "...pbbccggggccbbp...",
    "....ppbbcllcbbpp....",
    "......pbnbbnbp......",
    ".......bccccb.......",
    "........cllc........",
]


# ==============================================================================
# 4. ICE HEROIC SET — BASTIÃO DE CRIOURSA (Polar Horns, Glacier Spikes, Fur)
# ==============================================================================
ICE_PAL = {
    "d": "#1e3a8a",  # glacier deep blue
    "b": "#2563eb",  # frost sapphire
    "i": "#60a5fa",  # ice crystal
    "c": "#bae6fd",  # pale frost
    "f": "#e2e8f0",  # polar fur
    "s": "#94a3b8",  # steel trim
    "w": "#ffffff",  # snow pure
}

ICE_HELM = [
    ".w................w.",
    ".wc..............cw.",
    "..ci............ic..",
    "...ci...iiii...ic...",
    "....ci.iiccii.ic....",
    "....ddddcwwcdddd....",
    "...ddbbiccccibbdd...",
    "...dbssicwwcissbd...",
    "...dbssddddddssbd...",
    "...dbdd.i..i.ddbd...",
    "...dbdd......ddbd...",
    "...ddsd......dsdd...",
    "....ddd......ddd....",
]

ICE_ARMOR = [
    ".ffii..........iiff.",
    "ffwwiiff....ffiiwwff",
    ".ffiiibbddddbbiiiff.",
    "..ddbbiiiccciiibbdd.",
    "..dbssiiicwwciiissbd",
    "..dbssiiiccciiissbd.",
    "...ddbbiiiiiiibbdd..",
    "...ddbsddddddsbdd...",
    "...ddbbssccssbbdd...",
    "...ddbbddbbddbbdd...",
    "...ddssddccddssdd...",
    "....ddffddddffdd....",
    "....ffwwf..fwwff....",
    ".....fff....fff.....",
]

ICE_BOOTS = [
    "..ffff......ffff..",
    "..fwwf......fwwf..",
    "..iddi......iddi..",
    "..ibbi......ibbi..",
    "..idds......sddi..",
    "..ibbi......ibbi..",
    "..icci......icci..",
    "..iddi......iddi..",
    ".iicbbi....ibbcii.",
    "icwwbbi....ibbwwci",
    "idddddi....idddddi",
    "ss.ss.s....s.ss.ss",
]

ICE_CLOAK = [
    "....ffffwwwwffff....",
    "...fwwwwffffwwwwf...",
    "...ffbbiccccibbff...",
    "..ddbbbicwwcibbbdd..",
    "..dbbbbiiiiiiibbbd..",
    "..dbbdiicccciidbbd..",
    ".ddbdiicwwwwciidbdd.",
    ".ddbdiicccccciidbdd.",
    ".ddbdiibiiiiibiidbd.",
    ".ddbddiibbbbiiddbdd.",
    ".ddbddiiiiiiiiiddbd.",
    "..ddi.icicicici.idd.",
    "..d...i..i.i..i...d.",
    ".........i.i........",
]

ICE_ACCESSORY = [
    ".........ww.........",
    "........wccw........",
    ".......wciicw.......",
    "..ww..wciwwicw..ww..",
    "...wciicwwwwciicw...",
    "....icwwwwwwwwci....",
    "...wciicwwwwciicw...",
    "..ww..wciwwicw..ww..",
    ".......wciicw.......",
    "........wccw........",
    ".........ww.........",
]


# ==============================================================================
# 5. AIR HEROIC SET — TEMPESTADE DE ZEFÍRION (Valkyrie Wings, Lightning, Gold)
# ==============================================================================
AIR_PAL = {
    "d": "#3b0764",  # deep violet
    "p": "#7e22ce",  # storm purple
    "v": "#c084fc",  # lilac glow
    "l": "#f3e8ff",  # cloud white
    "y": "#eab308",  # celestial gold
    "g": "#fef08a",  # lightning yellow
    "c": "#38bdf8",  # sky wind cyan
    "w": "#ffffff",
}

AIR_HELM = [
    "l.................l.",
    "ll...............ll.",
    ".lvv.....gg.....vvl.",
    "..lvv...gwwg...vvl..",
    "...lvv.yyggyy.vvl...",
    "....vvyyppppyyvv....",
    "....ppyyvggvyypp....",
    "....pdppggggppdp....",
    "....pddppppppddp....",
    "....pddp....pddp....",
    ".....pdp....pdp.....",
    "......pp....pp......",
]

AIR_ARMOR = [
    "llvv............vvll",
    ".lvvyy........yyvvl.",
    "..yyppyyddddyyppyy..",
    "...dppvvggggvvppd...",
    "...dppvgwwwwgvppd...",
    "...dppvvggggvvppd...",
    "....dppyyggyyppd....",
    "....dppddyyddppd....",
    "....ddpyyccyypdd....",
    "....ddpppggpppdd....",
    ".....ddppyyppdd.....",
    ".....ddyy..yydd.....",
    "......yy....yy......",
]

AIR_BOOTS = [
    "ll.yyyy......yyyy.ll",
    ".lvvppv......vppvvl.",
    "..vvddv......vddvv..",
    "...vppv......vppv...",
    "..gyppv......vppyg..",
    "...vddv......vddv...",
    "...vppv......vppv...",
    "..yvggv......vggvy..",
    ".yyggppv....vppggyy.",
    "yggggppv....vppggggy",
    "dddddddd....dddddddd",
]

AIR_CLOAK = [
    "ll....yyyyggyyyy....ll",
    "llv..yvvppwwppvvy..vll",
    ".lvv.vppggggggppv.vvl.",
    ".lvvvvppvvggvvppvvvvl.",
    "..lvvvpddvvvvddpvvvl..",
    "..llvvpddvccvddpvvll..",
    "...lvvpddvggvddpvvl...",
    "...lvvpddvvvvddpvvl...",
    "....lvppdvggvdppvl....",
    "....lvppdvvvvdppvl....",
    ".....vpp.vggv.ppv.....",
    ".....vp...gg...pv.....",
    "......v...gg...v......",
]

AIR_ACCESSORY = [
    ".......cccccc.......",
    ".....ccvvggvvcc.....",
    "....cvvggwwggvvc....",
    "...cvvgwyyyywgvvc...",
    "...cvgwyggggywgvc...",
    "..ccvgwygwwgywgvcc..",
    "...cvgwyggggywgvc...",
    "...cvvgwyyyywgvvc...",
    "....cvvggwwggvvc....",
    ".....ccvvggvvcc.....",
    ".......ccggcc.......",
    "........gggg........",
]


# ==============================================================================
# 6. NULÍVORO HEROICO (Nv. 100) — 5 UNIQUE CLASS LEGENDARY WEAPONS
# ==============================================================================
# 6.1 Warrior: Montante da Fissura Heroica (Jagged Crimson-Gold Fracture Greatsword)
NUL_WARRIOR_PAL = {
    "d": "#4c0519",
    "r": "#e11d48",
    "f": "#fb7185",
    "y": "#f59e0b",
    "g": "#fef08a",
    "p": "#c084fc",
    "w": "#ffffff",
}
NUL_WARRIOR_WEAPON = [
    "...................ww.",
    "..................wggw",
    ".................wgfgw",
    "................wgfrw.",
    "...............wgfrr..",
    "..............wgfrd...",
    ".............wgfrd....",
    "............wgfrd.....",
    "...........wgfrd......",
    "..........wgfrd.......",
    ".........wgfrd........",
    "........wgfrd.........",
    "....yy.wgfrd..........",
    "...yggwgprd...........",
    "....yygppd............",
    ".....ygpyy............",
    "....yrg..yy...........",
    "...yrd................",
    "..yrd.................",
    ".ygy..................",
    "ygy...................",
]

# 6.2 Mage: Cajado do Vazio Heroico (Floating Void-Crystal Orbit Staff)
NUL_MAGE_PAL = {
    "d": "#2e1065",
    "p": "#7e22ce",
    "v": "#c084fc",
    "c": "#38bdf8",
    "l": "#bae6fd",
    "y": "#facc15",
    "w": "#ffffff",
}
NUL_MAGE_WEAPON = [
    "..............cc....",
    ".............cllc...",
    "............clwwlc..",
    ".........vv.clgglc..",
    "........v..v.cllc.v.",
    "........v..vvccccv..",
    ".........vv.yyppyy..",
    "...........yppddppy.",
    "..........yppd..dpp.",
    ".........yppd.......",
    "........yppd........",
    ".......yppd.........",
    "......yppd..........",
    ".....yppd...........",
    "....yppd............",
    "...yppd.............",
    "..yppd..............",
    ".yppd...............",
    "yccd................",
    "ccd.................",
]
NUL_MAGE_WEAPON = [r.replace("g", "w") for r in NUL_MAGE_WEAPON]

# 6.3 Archer: Arco Prismático da Fissura (Prismatic Recurve Crystal Bow + Star Arrow)
NUL_ARCHER_PAL = {
    "d": "#451a03",
    "o": "#d97706",
    "y": "#facc15",
    "g": "#fef08a",
    "c": "#38bdf8",
    "p": "#c084fc",
    "w": "#ffffff",
}
NUL_ARCHER_WEAPON = [
    ".......ccy..........",
    "......cygyy.........",
    ".....cyo..yy........",
    "....cyo....c........",
    "...cyo......c....ww.",
    "..cyo.......c...wccw",
    "..yo........c..wcgw.",
    ".yo.........c.wcg...",
    ".yo.........cwcg....",
    ".yp........ccgw.....",
    ".ypp......ccgw......",
    ".yp......ccgc.......",
    ".yo.....wcg.c.......",
    ".yo....wcg..c.......",
    "..yo..wcg...c.......",
    "..cyowcg....c.......",
    "...cyo......c.......",
    "....cyo....c........",
    ".....cyo..yy........",
    "......cygyy.........",
    ".......ccy..........",
]

# 6.4 Assassin: Garras do Eco Heroico (Crossed Twin Void-Fracture Daggers)
NUL_ASSASSIN_PAL = {
    "d": "#500724",
    "m": "#db2777",
    "k": "#f472b6",
    "p": "#a855f7",
    "v": "#e9d5ff",
    "y": "#fde047",
    "w": "#ffffff",
}
NUL_ASSASSIN_WEAPON = [
    "ww................ww",
    "wvw..............wvw",
    ".wkv............vkw.",
    "..wkm..........mkw..",
    "...wkm........mkw...",
    "....wkp......pkw....",
    ".....wkp....pkw.....",
    "......wkp..pkw......",
    ".......wkppkw.......",
    "........wppw........",
    ".......pkwkpp.......",
    "......pkd..dkp......",
    ".....pkd....dkp.....",
    "....yyd......dyy....",
    "...yydy......ydyy...",
    "..ydd..........ddy..",
    ".ydd............ddy.",
    "yy................yy",
]

# 6.5 Healer: Cetro da Aurora Fraturada (Winged Solar-Crystal Halo Scepter)
NUL_HEALER_PAL = {
    "d": "#78350f",
    "o": "#d97706",
    "y": "#facc15",
    "g": "#fef08a",
    "c": "#7dd3fc",
    "w": "#ffffff",
}
NUL_HEALER_WEAPON = [
    "........yyyy........",
    "......yyggggyy......",
    ".....ygwwwwwwgy.....",
    "..ww.ygwwccwwgy.ww..",
    ".wggy.ygwwwwgy.yggw.",
    "..wggy.yyggyy.yggw..",
    "...wggyyoooooyggw...",
    "....www.yooy.www....",
    "........yooy........",
    "........yody........",
    "........yody........",
    "........yody........",
    "........yody........",
    "........yody........",
    "........yody........",
    "........yody........",
    "........yody........",
    "........yody........",
    ".......yyggyy.......",
    "........yyyy........",
]


SPRITES = {
    # Forest Set (Cervórion Nv. 80)
    "heroic_forest_helm": (FOREST_HELM, FOREST_PAL, "#4ade80"),
    "heroic_forest_armor": (FOREST_ARMOR, FOREST_PAL, "#4ade80"),
    "heroic_forest_boots": (FOREST_BOOTS, FOREST_PAL, "#86efac"),
    "heroic_forest_cloak": (FOREST_CLOAK, FOREST_PAL, "#86efac"),
    "heroic_forest_accessory": (FOREST_ACCESSORY, FOREST_PAL, "#4ade80"),
    # Fire Set (Pirofênix Nv. 80)
    "heroic_fire_helm": (FIRE_HELM, FIRE_PAL, "#fb923c"),
    "heroic_fire_armor": (FIRE_ARMOR, FIRE_PAL, "#f97316"),
    "heroic_fire_boots": (FIRE_BOOTS, FIRE_PAL, "#fb923c"),
    "heroic_fire_cloak": (FIRE_CLOAK, FIRE_PAL, "#fb923c"),
    "heroic_fire_accessory": (FIRE_ACCESSORY, FIRE_PAL, "#f97316"),
    # Water Set (Leviacral Nv. 80)
    "heroic_water_helm": (WATER_HELM, WATER_PAL, "#38bdf8"),
    "heroic_water_armor": (WATER_ARMOR, WATER_PAL, "#0ea5e9"),
    "heroic_water_boots": (WATER_BOOTS, WATER_PAL, "#38bdf8"),
    "heroic_water_cloak": (WATER_CLOAK, WATER_PAL, "#38bdf8"),
    "heroic_water_accessory": (WATER_ACCESSORY, WATER_PAL, "#0ea5e9"),
    # Ice Set (Crioursa Nv. 80)
    "heroic_ice_helm": (ICE_HELM, ICE_PAL, "#93c5fd"),
    "heroic_ice_armor": (ICE_ARMOR, ICE_PAL, "#60a5fa"),
    "heroic_ice_boots": (ICE_BOOTS, ICE_PAL, "#93c5fd"),
    "heroic_ice_cloak": (ICE_CLOAK, ICE_PAL, "#93c5fd"),
    "heroic_ice_accessory": (ICE_ACCESSORY, ICE_PAL, "#60a5fa"),
    # Air Set (Zefírion Nv. 80)
    "heroic_air_helm": (AIR_HELM, AIR_PAL, "#c084fc"),
    "heroic_air_armor": (AIR_ARMOR, AIR_PAL, "#a855f7"),
    "heroic_air_boots": (AIR_BOOTS, AIR_PAL, "#c084fc"),
    "heroic_air_cloak": (AIR_CLOAK, AIR_PAL, "#a855f7"),
    "heroic_air_accessory": (AIR_ACCESSORY, AIR_PAL, "#c084fc"),
    # Nulívoro Class Weapons (Nv. 100)
    "heroic_nul_warrior": (NUL_WARRIOR_WEAPON, NUL_WARRIOR_PAL, "#f43f5e"),
    "heroic_nul_mage": (NUL_MAGE_WEAPON, NUL_MAGE_PAL, "#a855f7"),
    "heroic_nul_archer": (NUL_ARCHER_WEAPON, NUL_ARCHER_PAL, "#f59e0b"),
    "heroic_nul_assassin": (NUL_ASSASSIN_WEAPON, NUL_ASSASSIN_PAL, "#ec4899"),
    "heroic_nul_healer": (NUL_HEALER_WEAPON, NUL_HEALER_PAL, "#fbbf24"),
}


def main():
    for name, (grid, pal, glow) in SPRITES.items():
        img = build_sprite(grid, pal, glow)
        out_path = OUT_DIR / f"{name}.png"
        save_png(img, out_path)
    print(f"[heroic-sprites] Generated {len(SPRITES)} unique 32x32 pixel-art PNGs in {OUT_DIR}")


if __name__ == "__main__":
    main()
