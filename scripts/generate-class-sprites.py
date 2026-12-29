#!/usr/bin/env python3
"""
Generates 4 complete 2D pixel-art class sprite packs (Mage, Archer, Assassin, Healer)
using the Warrior Knight 112x96 spritesheets as the exact skeletal & animation model base.

Each generated pack produces all 9 animation PNG sheets (idle, walk, run, attack1, attack2,
attack3, block, hurt, death) with identical dimensions, frame counts, grounding (anchorX=54,
feetY=83), crisp 1px pixel-art shading, class-specific headgear/weapons/silhouettes, and
clean separated color channels for live 6-slot equipment recoloring in spriteSheets.ts.
"""

import os
import struct
import zlib
from collections import deque

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KNIGHT_DIR = os.path.join(PROJECT_ROOT, "public", "assets", "sprites", "warrior", "knight")
OUT_BASE = os.path.join(PROJECT_ROOT, "public", "assets", "sprites")

FRAME_W = 112
FRAME_H = 96

ANIM_FILES = [
    "idle.png",
    "walk.png",
    "run.png",
    "attack1.png",
    "attack2.png",
    "attack3.png",
    "block.png",
    "hurt.png",
    "death.png",
]

# Exact Knight source color channels
CAPE_SRC = [
    (0xC6, 0x45, 0x24),  # bright crimson
    (0x8E, 0x25, 0x1D),  # mid red
    (0x57, 0x1C, 0x27),  # deep burgundy
]
SHIELD_SRC = [
    (0x00, 0x98, 0xDC),  # cyan highlight
    (0x00, 0x69, 0xAA),  # royal blue
    (0x00, 0x39, 0x6D),  # deep navy
]
STEEL_SRC = [
    (0xFF, 0xFF, 0xFF),  # specular white
    (0xC7, 0xCF, 0xDD),  # light steel
    (0x92, 0xA1, 0xB9),  # mid steel
    (0x65, 0x73, 0x92),  # shadow steel
    (0x42, 0x4C, 0x6E),  # deep steel
]
DARK_ARMOR_SRC = [
    (0x2A, 0x2F, 0x4E),
    (0x1A, 0x19, 0x32),
]
HILT_SRC = [
    (0xFF, 0xC8, 0x25),
    (0xFF, 0xA2, 0x14),
]
SKIN_SRC = {
    (0xF6, 0xCA, 0x9F),
    (0xE6, 0x9C, 0x69),
    (0xBF, 0x6F, 0x4A),
}
EYE_SRC = {(0x13, 0x13, 0x13)}

SHIELD_SET = set(SHIELD_SRC)
STEEL_SET = set(STEEL_SRC)
CAPE_SET = set(CAPE_SRC)
HILT_SET = set(HILT_SRC)


def hex_rgb(h: str):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


# Clean non-overlapping palettes for each class (exported in spriteSheets.ts for live recoloring)
CLASS_SPECS = {
    "mage": {
        "pack_dir": os.path.join(OUT_BASE, "mage", "arcanist"),
        "title": "Arcanist (Mage)",
        # Main robe/hat fabric (indigo-royal blue 5-tone ramp)
        "armor": ["#e0e7ff", "#818cf8", "#4f46e5", "#3730a3", "#1e1b4b"],
        # Flowing arcane cape/sash (violet-magenta 3-tone ramp)
        "cape": ["#c084fc", "#7e22ce", "#4c1d95"],
        # Arcane crystal / energy accent (cyan 3-tone ramp)
        "accent": ["#cffafe", "#22d3ee", "#0e7490"],
        # Gold trim / staff bands (2-tone)
        "trim": ["#fde047", "#ca8a04"],
        # Staff wood (3-tone)
        "wood": ["#b45309", "#78350f", "#451a03"],
        "dark": ["#26214d", "#151230"],
        "outline": "#151228",
        "eyes": "#38bdf8",
        "hair": ["#fef08a", "#eab308"],
    },
    "archer": {
        "pack_dir": os.path.join(OUT_BASE, "archer", "ranger"),
        "title": "Ranger (Archer)",
        # Forest leather armor & hood (emerald-forest 5-tone ramp)
        "armor": ["#dcfce7", "#4ade80", "#228b4e", "#166534", "#0c3b20"],
        # Ranger cloak & scarf (warm russet-amber 3-tone ramp)
        "cape": ["#d97706", "#92400e", "#572409"],
        # Quiver / feather / wind accent (lime-gold 3-tone ramp)
        "accent": ["#ecfccb", "#a3e635", "#4d7c0f"],
        # Buckles & bow tips (2-tone gold)
        "trim": ["#fde68a", "#b45309"],
        # Recurve bow wood (3-tone oak)
        "wood": ["#c28547", "#854d1e", "#4a270b"],
        "dark": ["#2e241b", "#1a140f"],
        "outline": "#141a13",
        "eyes": "#4ade80",
        "hair": ["#78350f", "#451a03"],
    },
    "assassin": {
        "pack_dir": os.path.join(OUT_BASE, "assassin", "shadow"),
        "title": "Shadow (Assassin)",
        # Stealth obsidian-violet garb (5-tone dark indigo-slate)
        "armor": ["#cbd5e1", "#6d5c8c", "#473766", "#2c2045", "#19112b"],
        # Crimson shadow scarf & ragged cloak (3-tone crimson)
        "cape": ["#f43f5e", "#be123c", "#6b0a24"],
        # Poisoned shadow blades & slash glow (3-tone neon amethyst)
        "accent": ["#f5d0fe", "#c026d3", "#701a75"],
        # Dagger hilts & rivets (2-tone silver-rose)
        "trim": ["#fda4af", "#e11d48"],
        "wood": ["#52525b", "#27272a", "#18181b"],
        "dark": ["#1c152b", "#0f0b18"],
        "outline": "#0f0a17",
        "eyes": "#f43f5e",
        "hair": ["#1e1b4b", "#0f172a"],
    },
    "healer": {
        "pack_dir": os.path.join(OUT_BASE, "healer", "cleric"),
        "title": "Cleric (Healer)",
        # Sacred ivory-pearl vestments (5-tone warm white/ivory)
        "armor": ["#ffffff", "#fef9e7", "#e2dcc8", "#b8ae93", "#7a7059"],
        # Solar gold stole & flowing cape (3-tone golden amber)
        "cape": ["#facc15", "#d97706", "#854d0e"],
        # Radiant sun holy energy (3-tone luminous sky-gold)
        "accent": ["#fef9c3", "#fde047", "#ca8a04"],
        # Ornate gold trim (2-tone)
        "trim": ["#fef08a", "#eab308"],
        "wood": ["#f59e0b", "#b45309", "#78350f"],
        "dark": ["#4a3f30", "#292218"],
        "outline": "#211a12",
        "eyes": "#2563eb",
        "hair": ["#fde68a", "#b45309", "#78350f"],
    },
}


def read_png_rgba(path: str):
    with open(path, "rb") as f:
        data = f.read()
    pos = 8
    idat = bytearray()
    w = h = bpp = ctype = 0
    while pos < len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        ctype_b = data[pos + 4 : pos + 8]
        cdata = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if ctype_b == b"IHDR":
            w, h, bpp, ctype = struct.unpack(">IIBB", cdata[:10])
        elif ctype_b == b"IDAT":
            idat.extend(cdata)
    raw = zlib.decompress(bytes(idat))
    ch = 4 if ctype == 6 else 3
    stride = w * ch
    pixels = []
    idx = 0
    prev = bytearray(stride)
    for _ in range(h):
        ft = raw[idx]
        idx += 1
        row = bytearray(raw[idx : idx + stride])
        idx += stride
        if ft == 1:
            for i in range(ch, stride):
                row[i] = (row[i] + row[i - ch]) & 0xFF
        elif ft == 2:
            for i in range(stride):
                row[i] = (row[i] + prev[i]) & 0xFF
        elif ft == 3:
            for i in range(stride):
                a = row[i - ch] if i >= ch else 0
                row[i] = (row[i] + ((a + prev[i]) >> 1)) & 0xFF
        elif ft == 4:
            for i in range(stride):
                a = row[i - ch] if i >= ch else 0
                b = prev[i]
                c = prev[i - ch] if i >= ch else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                row[i] = (row[i] + pr) & 0xFF
        if ch == 4:
            pixels.append([(row[i], row[i + 1], row[i + 2], row[i + 3]) for i in range(0, stride, 4)])
        else:
            pixels.append([(row[i], row[i + 1], row[i + 2], 255) for i in range(0, stride, 3)])
        prev = row
    return w, h, pixels


def write_png_rgba(path: str, w: int, h: int, pixels):
    def chunk(tag: bytes, payload: bytes) -> bytes:
        crc = zlib.crc32(tag + payload) & 0xFFFFFFFF
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", crc)

    raw = bytearray()
    for y in range(h):
        raw.append(0)  # Filter None
        row = pixels[y]
        for r, g, b, a in row:
            raw.append(r)
            raw.append(g)
            raw.append(b)
            raw.append(a)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", ihdr)
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def extract_frame(pixels, frame_idx: int):
    sx = frame_idx * FRAME_W
    return [row[sx : sx + FRAME_W] for row in pixels]


def write_frame(dest_pixels, frame_idx: int, frame):
    sx = frame_idx * FRAME_W
    for y in range(FRAME_H):
        dest_pixels[y][sx : sx + FRAME_W] = frame[y]


def find_head_anchor(frame):
    """Returns (cx, cy) of the character's face based on skin pixels inside a 112x96 frame."""
    xs, ys = [], []
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            r, g, b, a = frame[y][x]
            if a > 10 and (r, g, b) in SKIN_SRC:
                xs.append(x)
                ys.append(y)
    if not xs:
        return None
    return (round(sum(xs) / len(xs)), round(sum(ys) / len(ys)))


def find_shield_pixels(frame):
    """Finds blue shield pixels and immediately adjacent shield steel rim pixels (right-hand shield)."""
    blue_pts = set()
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            r, g, b, a = frame[y][x]
            if a > 10 and (r, g, b) in SHIELD_SET:
                # Ignore the 2 tiny eye pixels near skin
                near_skin = False
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < FRAME_H and 0 <= nx < FRAME_W:
                            nr, ng, nb, na = frame[ny][nx]
                            if na > 10 and (nr, ng, nb) in SKIN_SRC:
                                near_skin = True
                if not near_skin:
                    blue_pts.add((x, y))

    if not blue_pts:
        return set(), None

    # Expand up to 2px into the steel rim bordering the blue shield face without eating torso
    min_bx = min(p[0] for p in blue_pts)
    max_bx = max(p[0] for p in blue_pts)
    min_by = min(p[1] for p in blue_pts)
    max_by = max(p[1] for p in blue_pts)
    center = (round((min_bx + max_bx) / 2), round((min_by + max_by) / 2))

    shield_mask = set(blue_pts)
    rim_layer1 = set()
    for cx, cy in blue_pts:
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                nx, ny = cx + dx, cy + dy
                if (nx, ny) in shield_mask or not (0 <= nx < FRAME_W and 0 <= ny < FRAME_H):
                    continue
                if nx < min_bx - 2 or nx > max_bx + 1 or ny < min_by - 1 or ny > max_by + 2:
                    continue
                r, g, b, a = frame[ny][nx]
                if a > 10 and ((r, g, b) in STEEL_SET or (r, g, b) in DARK_ARMOR_SRC):
                    rim_layer1.add((nx, ny))
    shield_mask.update(rim_layer1)

    # Also catch the outer 2nd-pixel steel rim along the shield's top/left edge (e.g. hurt.png)
    rim_layer2 = set()
    for cx, cy in rim_layer1:
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                nx, ny = cx + dx, cy + dy
                if (nx, ny) in shield_mask or not (0 <= nx < FRAME_W and 0 <= ny < FRAME_H):
                    continue
                if nx < min_bx - 2 or nx > max_bx + 1 or ny < min_by - 1 or ny > max_by + 1:
                    continue
                # Only extend left/top onto the vertical shield rim (never left of min_bx - 2)
                if nx > min_bx - 1 and ny >= min_by:
                    continue
                r, g, b, a = frame[ny][nx]
                if a > 10 and (r, g, b) in STEEL_SET:
                    rim_layer2.add((nx, ny))
    shield_mask.update(rim_layer2)
    return shield_mask, center


def find_plume_pixels(frame, head_xy):
    """Finds the Knight's red helmet plume above/behind the head (without removing scarf/cape)."""
    if not head_xy:
        return set()
    hx, hy = head_xy
    plume = set()
    for y in range(max(0, hy - 16), min(FRAME_H, hy + 2)):
        max_x = min(FRAME_W, hx + 18) if y <= hy - 2 else min(FRAME_W, hx + 4)
        for x in range(max(0, hx - 22), max_x):
            r, g, b, a = frame[y][x]
            if a > 10 and (r, g, b) in CAPE_SET:
                plume.add((x, y))
    return plume


def find_slash_arc_pixels(frame):
    """Finds large pure-white / light-steel weapon slash sweep regions in attack frames."""
    visited = set()
    slash_mask = set()
    WHITE_SLASH = {(0xFF, 0xFF, 0xFF), (0xC7, 0xCF, 0xDD)}
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if (x, y) in visited:
                continue
            r, g, b, a = frame[y][x]
            if a <= 10 or (r, g, b) != (0xFF, 0xFF, 0xFF):
                continue
            comp = []
            q = deque([(x, y)])
            visited.add((x, y))
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if (nx, ny) in visited or not (0 <= nx < FRAME_W and 0 <= ny < FRAME_H):
                            continue
                        nr, ng, nb, na = frame[ny][nx]
                        if na > 10 and (nr, ng, nb) in WHITE_SLASH:
                            visited.add((nx, ny))
                            q.append((nx, ny))
            if len(comp) >= 18:
                slash_mask.update(comp)
    return slash_mask


def put_px(frame, x: int, y: int, rgb, alpha=255):
    if 0 <= x < FRAME_W and 0 <= y < FRAME_H:
        frame[y][x] = (rgb[0], rgb[1], rgb[2], alpha)


def draw_pattern(frame, ox: int, oy: int, pattern, palette):
    for dy, row in enumerate(pattern):
        for dx, ch in enumerate(row):
            if ch == "." or ch == " ":
                continue
            if ch == "_":
                # Explicit erase pixel
                nx, ny = ox + dx, oy + dy
                if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H:
                    frame[ny][nx] = (0, 0, 0, 0)
                continue
            rgb = palette.get(ch)
            if rgb is not None:
                put_px(frame, ox + dx, oy + dy, rgb)


def add_class_headgear(frame, class_id: str, head_xy, spec, frame_idx: int, is_death_fallen: bool):
    if not head_xy or is_death_fallen:
        return
    hx, hy = head_xy
    armor = [hex_rgb(c) for c in spec["armor"]]
    cape = [hex_rgb(c) for c in spec["cape"]]
    accent = [hex_rgb(c) for c in spec["accent"]]
    trim = [hex_rgb(c) for c in spec["trim"]]
    out = hex_rgb(spec["outline"])
    hair = [hex_rgb(c) for c in spec["hair"]]
    eyes = hex_rgb(spec["eyes"])

    if class_id == "mage":
        # Classic pointed Wizard Hat with glowing cyan-gold hatband & flowing arcane tip
        sway = 1 if (frame_idx % 4) in (1, 2) else 0
        pal = {
            "k": out,
            "a": armor[1],
            "m": armor[2],
            "s": armor[3],
            "d": armor[4],
            "g": trim[0],
            "c": accent[1],
            "h": hair[0],
            "H": hair[1],
        }
        hat = [
            f"{' ' * (1 - sway)}..kkk...........",
            f"{' ' * (1 - sway)}.kmmmk..........",
            f"....kammk.......",
            f"....kammms......",
            f".....kammmk.....",
            f"....kammmsmk....",
            f"...kammmsmmmk...",
            f"...kgggccgggk...",
            f".kkmmmmmmmmmkkk.",
            f"kddsssssssssdddk",
        ]
        draw_pattern(frame, hx - 9, hy - 12, hat, pal)
        # Subtle hair peeking near temples
        put_px(frame, hx - 4, hy - 1, hair[1])
        put_px(frame, hx - 4, hy, hair[0])
        put_px(frame, hx - 3, hy + 1, hair[1])
        return

    if class_id == "archer":
        # Forest Ranger Hood + sweeping golden-lime feather plume
        sway = 1 if (frame_idx % 4) in (2, 3) else 0
        pal = {
            "k": out,
            "l": armor[1],
            "m": armor[2],
            "s": armor[3],
            "d": armor[4],
            "f": accent[0],
            "F": accent[1],
            "g": accent[2],
            "t": trim[0],
        }
        hood = [
            f"{' ' * sway}ffF.............",
            f"{' ' * sway}.FFg.kkkkkk.....",
            f"...gkllmmmskk...",
            f"...kllmmmmsssk..",
            f"..kllmmmmmmsssk.",
            f"..kmmttttttmmmk.",
            f"..kms.......smk.",
        ]
        draw_pattern(frame, hx - 8, hy - 9, hood, pal)
        return

    if class_id == "assassin":
        # Sleek Shadow Hood + crimson mask over lower face + glowing amethyst-crimson eye + trailing bandana
        sway = 1 if (frame_idx % 4) in (1, 2) else 0
        pal = {
            "k": out,
            "l": armor[1],
            "m": armor[2],
            "s": armor[3],
            "d": armor[4],
            "r": cape[0],
            "R": cape[1],
            "D": cape[2],
            "e": eyes,
        }
        hood = [
            "......kkkkkk....",
            "....kkllmmssk...",
            "...kllmmmmsssk..",
            f"{' ' * sway}rrRkmmmmmmsssk..",
            f"{' ' * sway}.RRDkmm....msk..",
            "....k.......sk..",
        ]
        draw_pattern(frame, hx - 9, hy - 8, hood, pal)
        # Crimson ninja mask covering mouth/chin + glowing eye highlight
        for mx in range(hx - 2, hx + 4):
            put_px(frame, mx, hy + 1, cape[1])
            put_px(frame, mx, hy + 2, cape[2])
        put_px(frame, hx, hy + 1, cape[0])
        put_px(frame, hx + 1, hy + 1, cape[0])
        put_px(frame, hx + 1, hy - 1, eyes)
        put_px(frame, hx + 3, hy - 1, eyes)
        return

    if class_id == "healer":
        # Clean Cleric hairstyle + delicate Golden Sun Circlet + floating Holy Halo
        # Erase only the bulky Knight helmet dome above the eyes (preserve exact Knight eye rows at hy-2..hy-1!)
        for ey in range(max(0, hy - 10), min(FRAME_H, hy - 2)):
            for ex in range(max(0, hx - 7), min(FRAME_W, hx + 6)):
                if frame[ey][ex][3] > 10 and frame[ey][ex][:3] not in SKIN_SRC:
                    frame[ey][ex] = (0, 0, 0, 0)

        halo_bob = 1 if (frame_idx % 4) in (1, 2) else 0
        glow_pulse = accent[0] if (frame_idx % 4) in (0, 1) else accent[1]
        pal = {
            "k": (0x29, 0x12, 0x06),
            "h": hair[0],
            "m": hair[1],
            "d": hair[2],
            "g": cape[0],
            "G": cape[1],
            "y": glow_pulse,
            "w": (0xFF, 0xFF, 0xFF),
        }
        # Floating golden holy halo hovering delicately above the head
        halo = [
            "...ygggy...",
            "..g.....g..",
            "...gyyyg...",
        ]
        draw_pattern(frame, hx - 6, hy - 12 + halo_bob, halo, pal)

        # Natural chestnut-gold Cleric hair + slender golden circlet stopping cleanly above the eyes
        head_art = [
            "...kkkkkk...",
            "..khhmmddk..",
            ".khhmmmdddk.",
            ".khggggwggk.",
            ".khmmmmddmk.",
            ".kmdmddmdmk.",
        ]
        draw_pattern(frame, hx - 6, hy - 8, head_art, pal)


def add_class_weapon_and_offhand(
    frame,
    class_id: str,
    shield_center,
    head_xy,
    spec,
    anim_name: str,
    frame_idx: int,
):
    if not shield_center or anim_name == "death":
        return

    cx, cy = shield_center
    wood = [hex_rgb(c) for c in spec["wood"]]
    accent = [hex_rgb(c) for c in spec["accent"]]
    trim = [hex_rgb(c) for c in spec["trim"]]
    cape = [hex_rgb(c) for c in spec["cape"]]
    out = hex_rgb(spec["outline"])

    is_attack = anim_name.startswith("attack")
    if is_attack and head_xy and cx <= head_xy[0] + 4:
        # During peak sword-swing frames the Knight's shield tucks behind the body; keep weapon clear of the face
        return
    bob = 1 if (frame_idx % 4) in (1, 2) else 0

    if class_id == "mage":
        # Tall Arcane Staff gripped firmly in front hand + floating glowing orb
        sx = (head_xy[0] + 6) if head_xy else cx
        sy = cy - 3 + bob
        # Connect front sleeve/hand onto staff shaft
        if head_xy:
            put_px(frame, sx - 2, head_xy[1] + 10, hex_rgb(spec["armor"][2]))
            put_px(frame, sx - 1, head_xy[1] + 10, hex_rgb(spec["armor"][1]))
        # Wooden staff shaft
        for dy in range(-5, 13):
            put_px(frame, sx - 1, sy + dy, out)
            put_px(frame, sx, sy + dy, wood[0] if dy % 3 == 0 else wood[1])
            put_px(frame, sx + 1, sy + dy, wood[2])
        # Gloved hand gripping shaft
        if head_xy:
            put_px(frame, sx, head_xy[1] + 10, hex_rgb(spec["dark"][0]))
            put_px(frame, sx + 1, head_xy[1] + 10, out)
        # Ornate golden cradle & glowing cyan orb
        orb_bright = accent[0] if (frame_idx % 2 == 0) else accent[1]
        pal = {
            "k": out,
            "g": trim[0],
            "G": trim[1],
            "c": accent[1],
            "C": accent[2],
            "w": orb_bright,
        }
        top = [
            "..kkk..",
            ".kcwck.",
            "kcwwwck",
            "kccwcck",
            ".kCCCk.",
            ".kgGgk.",
            "..kGk..",
        ]
        draw_pattern(frame, sx - 3, sy - 11, top, pal)
        if is_attack and frame_idx >= 2:
            # Extra crackling arcane sparkles during spellcast
            put_px(frame, sx + 5, sy - 9, accent[0])
            put_px(frame, sx + 7, sy - 5, accent[1])
            put_px(frame, sx + 4, sy - 13, accent[0])
        return

    if class_id == "archer":
        # Curved Recurve Longbow gripped firmly in front hand + nocked emerald arrow + leather quiver
        bx = (head_xy[0] + 6) if head_xy else cx
        by = cy - 1
        pal = {
            "k": out,
            "w": wood[0],
            "W": wood[1],
            "d": wood[2],
            "s": (226, 232, 240),
            "g": trim[0],
            "a": accent[0],
            "A": accent[1],
        }
        bow = [
            "..kgk....",
            ".ks.wk...",
            "ks...wk..",
            "ks....wk.",
            "ks....wWk",
            "ks....wWk",
            "kAaaAAwWk",
            "ks....wWk",
            "ks....wWk",
            "ks....wk.",
            "ks...wk..",
            ".ks.wk...",
            "..kgk....",
        ]
        draw_pattern(frame, bx - 3, by - 6, bow, pal)
        # Connect front forearm directly to bow grip
        if head_xy:
            put_px(frame, bx - 2, by, hex_rgb(spec["armor"][2]))
            put_px(frame, bx - 1, by, hex_rgb(spec["dark"][0]))
            qx, qy = head_xy[0] - 8, head_xy[1] + 2
            put_px(frame, qx, qy, accent[0])
            put_px(frame, qx + 1, qy + 1, accent[1])
            put_px(frame, qx + 1, qy + 2, wood[1])
            put_px(frame, qx + 2, qy + 3, wood[2])
        return

    if class_id == "assassin":
        # Front-hand Shadow Dagger gripped directly in outstretched gloved hand (zero floating gap)
        hx = head_xy[0] if head_xy else cx - 6
        hy = head_xy[1] if head_xy else cy - 10
        dx = hx + 3
        dy = hy + 9 + (1 if (frame_idx % 4) in (1, 2) else 0)
        pal = {
            "k": out,
            "m": hex_rgb(spec["armor"][2]),
            "s": hex_rgb(spec["armor"][3]),
            "h": hex_rgb(spec["dark"][0]),
            "a": accent[0],
            "A": accent[1],
            "d": accent[2],
            "r": trim[0],
            "R": cape[1],
        }
        dagger = [
            ".......ka.",
            "......kaAk",
            ".....kaAdk",
            "mm..kaAdk.",
            "mshrRAdk..",
            ".khhRkk...",
            "..kkk.....",
        ]
        draw_pattern(frame, dx, dy, dagger, pal)
        return

    if class_id == "healer":
        # Golden Sun Scepter gripped firmly in front hand with radiant sunburst crown
        sx = (head_xy[0] + 6) if head_xy else cx
        sy = cy - 3 + bob
        if head_xy:
            put_px(frame, sx - 2, head_xy[1] + 10, hex_rgb(spec["armor"][2]))
            put_px(frame, sx - 1, head_xy[1] + 10, hex_rgb(spec["armor"][1]))
        for dy in range(-4, 12):
            put_px(frame, sx - 1, sy + dy, out)
            put_px(frame, sx, sy + dy, trim[0] if dy % 2 == 0 else trim[1])
            put_px(frame, sx + 1, sy + dy, wood[1])
        if head_xy:
            put_px(frame, sx, head_xy[1] + 10, hex_rgb(spec["armor"][1]))
            put_px(frame, sx + 1, head_xy[1] + 10, out)
        sun_core = (255, 255, 255) if (frame_idx % 2 == 0) else accent[0]
        pal = {
            "k": out,
            "g": cape[0],
            "G": cape[1],
            "y": accent[1],
            "w": sun_core,
        }
        sun = [
            "...y...",
            ".y.g.y.",
            "..gwg..",
            "ygwwwgy",
            "..gwg..",
            ".y.G.y.",
            "...G...",
        ]
        draw_pattern(frame, sx - 3, sy - 10, sun, pal)


def find_knight_left_sword_mask(frame, head_xy, is_hurt: bool = False):
    """Finds the Knight's left-hand sword pixels (steel + gold hilt) extending left/below the body."""
    if not head_xy:
        return set()
    hx, hy = head_xy
    sword = set()

    # In hurt frames, the head recoils backward over the left hand; seed from gold hilt and flood left/down
    if is_hurt:
        hilts = [
            (x, y)
            for y in range(max(0, hy + 9), FRAME_H)
            for x in range(0, max(0, hx))
            if frame[y][x][3] > 10 and frame[y][x][:3] in HILT_SET
        ]
        if hilts:
            max_hilt_x = max(p[0] for p in hilts)
            min_hilt_y = min(p[1] for p in hilts)
            q = deque(hilts)
            sword.update(hilts)
            while q:
                cx, cy = q.popleft()
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if (nx, ny) in sword or not (0 <= nx < FRAME_W and 0 <= ny < FRAME_H):
                            continue
                        if nx > max_hilt_x or ny < min_hilt_y:
                            continue
                        # Keep right edge of left boot intact when hilt is very close to leg (hurt f4)
                        if ny >= 79 and nx >= max_hilt_x:
                            continue
                        r, g, b, a = frame[ny][nx]
                        if a > 10 and (r, g, b) in (STEEL_SET | HILT_SET):
                            sword.add((nx, ny))
                            q.append((nx, ny))
            return sword

    for y in range(max(0, hy + 8), FRAME_H):
        for x in range(0, max(0, hx - 9)):
            r, g, b, a = frame[y][x]
            if a <= 10:
                continue
            rgb = (r, g, b)
            # Never touch left boot directly beneath left hip (x >= hx - 10, y >= hy + 20)
            if x >= hx - 10 and y >= hy + 20:
                continue
            if rgb in STEEL_SET or rgb in HILT_SET or rgb in DARK_ARMOR_SRC:
                sword.add((x, y))
    return sword


def remove_tiny_stray_specks(frame, max_size: int = 2):
    """Removes isolated 1-2px dust/tip artifacts left over from Knight locomotion or sword stripping."""
    visited = set()
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if (x, y) in visited or frame[y][x][3] <= 10:
                continue
            comp = []
            q = deque([(x, y)])
            visited.add((x, y))
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if (nx, ny) not in visited and 0 <= nx < FRAME_W and 0 <= ny < FRAME_H:
                            if frame[ny][nx][3] > 10:
                                visited.add((nx, ny))
                                q.append((nx, ny))
            if len(comp) <= max_size:
                for sx, sy in comp:
                    frame[sy][sx] = (0, 0, 0, 0)


def transform_frame(src_frame, class_id: str, spec, anim_name: str, frame_idx: int, fallback_head):
    frame = [list(row) for row in src_frame]
    head_xy = find_head_anchor(src_frame) or fallback_head
    shield_mask, shield_center = find_shield_pixels(src_frame)
    plume_mask = find_plume_pixels(src_frame, head_xy)

    is_death = anim_name == "death"
    is_death_fallen = is_death and frame_idx >= 6
    is_attack = anim_name.startswith("attack")
    is_block = anim_name == "block"
    is_hurt = anim_name == "hurt"
    slash_mask = find_slash_arc_pixels(src_frame) if is_attack else set()
    left_sword_mask = find_knight_left_sword_mask(src_frame, head_xy, is_hurt=is_hurt)

    # 1. Remove Knight's kite shield & knight helmet plume on EVERY frame (including death/hurt/block)
    for x, y in shield_mask:
        frame[y][x] = (0, 0, 0, 0)
    for x, y in plume_mask:
        frame[y][x] = (0, 0, 0, 0)

    # Remove Knight's shield-clash sparks in block.png and fallen sword on ground in death.png
    if is_block and head_xy:
        for y in range(FRAME_H):
            for x in range(min(FRAME_W, head_xy[0] + 10), FRAME_W):
                frame[y][x] = (0, 0, 0, 0)
    if is_death and head_xy:
        for y in range(max(0, FRAME_H - 18), FRAME_H):
            for x in range(0, max(0, head_xy[0] - 8)):
                r, g, b, a = frame[y][x]
                if a > 10 and (r, g, b) in (STEEL_SET | HILT_SET):
                    frame[y][x] = (0, 0, 0, 0)

    # For Mage, Archer, and Healer (and Assassin during hurt recoil), strip Knight's left-hand broadsword
    if class_id in ("mage", "archer", "healer") or (class_id == "assassin" and is_hurt):
        for x, y in left_sword_mask:
            frame[y][x] = (0, 0, 0, 0)

    # 2. Build exact palette mapping tables
    armor_ramp = [hex_rgb(c) for c in spec["armor"]]
    cape_ramp = [hex_rgb(c) for c in spec["cape"]]
    accent_ramp = [hex_rgb(c) for c in spec["accent"]]
    trim_ramp = [hex_rgb(c) for c in spec["trim"]]
    dark_ramp = [hex_rgb(c) for c in spec["dark"]]
    eye_rgb = hex_rgb(spec["eyes"])

    cape_map = dict(zip(CAPE_SRC, cape_ramp))
    shield_map = dict(zip(SHIELD_SRC, accent_ramp))
    steel_idx_map = {rgb: i for i, rgb in enumerate(STEEL_SRC)}
    dark_map = dict(zip(DARK_ARMOR_SRC, dark_ramp))
    hilt_map = dict(zip(HILT_SRC, trim_ramp))

    hx = head_xy[0] if head_xy else 54
    hy = head_xy[1] if head_xy else 59

    # 3. Remap every remaining pixel preserving exact shading & clean skin/outlines
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            r, g, b, a = frame[y][x]
            if a <= 10:
                continue
            rgb = (r, g, b)

            # Preserve skin untouched
            if rgb in SKIN_SRC:
                continue

            # Class eye color
            if rgb in EYE_SRC:
                frame[y][x] = (eye_rgb[0], eye_rgb[1], eye_rgb[2], a)
                continue

            # Remaining blue eye highlights near face
            if rgb in SHIELD_SET:
                nr, ng, nb = eye_rgb if abs(y - hy) <= 3 and abs(x - hx) <= 6 else shield_map[rgb]
                frame[y][x] = (nr, ng, nb, a)
                continue

            # Flowing cape / scarf / tabard
            if rgb in cape_map:
                nr, ng, nb = cape_map[rgb]
                frame[y][x] = (nr, ng, nb, a)
                continue

            # Hilt / golden belt accents
            if rgb in hilt_map:
                if (
                    class_id in ("mage", "archer", "healer")
                    and not is_attack
                    and not is_death_fallen
                    and x < hx - 5
                    and y >= hy + 10
                ):
                    frame[y][x] = (0, 0, 0, 0)
                    continue
                nr, ng, nb = hilt_map[rgb]
                frame[y][x] = (nr, ng, nb, a)
                continue

            # Dark inner armor / shadow
            if rgb in dark_map:
                nr, ng, nb = dark_map[rgb]
                frame[y][x] = (nr, ng, nb, a)
                continue

            # Attack slash sweep arc gets uniform glowing class elemental color (zero seam)
            if (x, y) in slash_mask:
                nr, ng, nb = accent_ramp[0] if rgb == (0xFF, 0xFF, 0xFF) else accent_ramp[1]
                frame[y][x] = (nr, ng, nb, a)
                continue

            # Steel pixels: distinguish weapon blade vs body robes/armor
            if rgb in steel_idx_map:
                s_idx = steel_idx_map[rgb]

                # For Mage/Archer/Healer, erase Knight's low-left idle sword cleanly (keeping left boot at x>=hx-10 intact!)
                if (
                    class_id in ("mage", "archer", "healer")
                    and not is_attack
                    and not is_death_fallen
                    and x <= hx - 11
                    and y >= hy + 12
                    and y <= hy + 25
                ):
                    frame[y][x] = (0, 0, 0, 0)
                    continue

                # For Assassin, trim the tip of the Knight's longsword cleanly into a sleek dagger (zero stray tip pixels)
                if (
                    class_id == "assassin"
                    and not is_attack
                    and not is_death_fallen
                    and x <= hx - 13
                    and y >= hy + 13
                    and y <= hy + 25
                ):
                    frame[y][x] = (0, 0, 0, 0)
                    continue

                is_outer_weapon = x <= hx - 11 and y >= hy + 12 and y <= hy + 25 and not is_death_fallen
                if is_outer_weapon:
                    a_idx = min(len(accent_ramp) - 1, s_idx // 2)
                    nr, ng, nb = accent_ramp[a_idx]
                    frame[y][x] = (nr, ng, nb, a)
                else:
                    nr, ng, nb = armor_ramp[s_idx]
                    frame[y][x] = (nr, ng, nb, a)

    # 4. Sculpt class-distinct headgear & front-hand weapon/offhand anchored to the frame rig
    add_class_headgear(frame, class_id, head_xy, spec, frame_idx, is_death_fallen)
    if not is_hurt:
        add_class_weapon_and_offhand(frame, class_id, shield_center, head_xy, spec, anim_name, frame_idx)
    if is_block and head_xy:
        # Draw a crisp glowing magical/defensive barrier arc in front of the hero
        bx = head_xy[0] + 10
        by = head_xy[1] + 5
        for dy_b in range(-8, 9):
            curve = int((dy_b * dy_b) / 22)
            col_b = accent_ramp[0] if abs(dy_b) <= 4 else accent_ramp[1]
            put_px(frame, bx - curve, by + dy_b, col_b)
            put_px(frame, bx - curve + 1, by + dy_b, accent_ramp[1] if abs(dy_b) <= 5 else accent_ramp[2])
    if anim_name in ("idle", "walk", "run", "hurt", "death"):
        remove_tiny_stray_specks(frame, max_size=2)
    return frame


def build_ranged_attack_frame(
    idle_base_frame,
    class_id: str,
    spec,
    anim_name: str,
    frame_idx: int,
    total_frames: int,
):
    """
    Creates authentic class-specific attack animations for ranged classes (Archer bow-draw &
    arrow-release, Mage staff-cast, Healer sun-scepter channel) using the clean grounded body
    rig without any Knight sword or melee slash arc.
    """
    # Start from a clean idle frame (no shield, no knight sword, already recolored & wearing headgear)
    frame = [list(row) for row in idle_base_frame]
    head_xy = find_head_anchor(idle_base_frame) or (57, 59)
    hx, hy = head_xy

    # Erase resting offhand weapon on the right side (x >= hx + 4) so we draw the animated attack weapon cleanly
    for y in range(max(0, hy - 14), min(FRAME_H, hy + 24)):
        for x in range(min(FRAME_W, hx + 4), FRAME_W):
            frame[y][x] = (0, 0, 0, 0)

    # Subtle forward combat lean during draw/release (shift torso/head 1px right at peak action)
    progress = frame_idx / max(1, total_frames - 1)
    lean = 1 if 0.25 <= progress <= 0.72 else 0
    if lean:
        shifted = [[(0, 0, 0, 0)] * FRAME_W for _ in range(FRAME_H)]
        for y in range(FRAME_H):
            dx_shift = 1 if y < hy + 18 else 0
            for x in range(FRAME_W):
                px = frame[y][x]
                if px[3] > 10 and x + dx_shift < FRAME_W:
                    shifted[y][x + dx_shift] = px
        frame = shifted
        hx += 1

    wood = [hex_rgb(c) for c in spec["wood"]]
    accent = [hex_rgb(c) for c in spec["accent"]]
    trim = [hex_rgb(c) for c in spec["trim"]]
    armor = [hex_rgb(c) for c in spec["armor"]]
    cape = [hex_rgb(c) for c in spec["cape"]]
    dark = [hex_rgb(c) for c in spec["dark"]]
    out = hex_rgb(spec["outline"])

    if class_id == "archer":
        # Phase 1 (0..0.2): raise bow | Phase 2 (0.2..0.55): pull bowstring taut | Phase 3 (0.55..0.8): release arrow! | Phase 4: recover
        bx = hx + 7
        by = hy + 6
        pal = {
            "k": out,
            "w": wood[0],
            "W": wood[1],
            "d": wood[2],
            "s": (226, 232, 240),
            "g": trim[0],
            "a": accent[0],
            "A": accent[1],
            "G": accent[2],
            "m": armor[2],
            "l": armor[1],
            "h": dark[0],
            "c": cape[0],
        }
        # Extended left arm holding the bow grip straight out in front
        for ax in range(hx + 2, bx + 2):
            put_px(frame, ax, by, armor[2])
            put_px(frame, ax, by + 1, armor[3])
        put_px(frame, bx + 1, by, dark[0])

        if progress < 0.22:
            # Raising bow & nocking arrow
            bow = [
                "...kgk....",
                "..ks.wk...",
                ".ks...wk..",
                ".ks....wk.",
                ".ks....wWk",
                ".ks....wWk",
                "kAaaAAAwwk",
                ".ks....wWk",
                ".ks....wWk",
                ".ks....wk.",
                ".ks...wk..",
                "..ks.wk...",
                "...kgk....",
            ]
            draw_pattern(frame, bx - 3, by - 6, bow, pal)
        elif progress < 0.56:
            # Drawing bowstring far back + glowing charged arrow tip!
            deep = progress >= 0.36
            if deep:
                bow_draw = [
                    "....kgk....",
                    "...ks.wk...",
                    "..ks...wk..",
                    ".ks.....wk.",
                    "ks......wWk",
                    "kh......wWk",
                    "kAaaAAAAwwk",
                    "ks......wWk",
                    "ks......wWk",
                    ".ks.....wk.",
                    "..ks...wk..",
                    "...ks.wk...",
                    "....kgk....",
                ]
                draw_pattern(frame, bx - 4, by - 6, bow_draw, pal)
                # Glowing arrow tip extending past bow front
                tip_x = bx + 7
                put_px(frame, tip_x, by, accent[1])
                put_px(frame, tip_x + 1, by, accent[0])
                put_px(frame, tip_x + 2, by, (255, 255, 255))
                if anim_name in ("attack2", "attack3"):
                    put_px(frame, tip_x + 1, by - 1, accent[0])
                    put_px(frame, tip_x + 1, by + 1, accent[0])
            else:
                bow_mid = [
                    "...kgk....",
                    "..ks.wk...",
                    ".ks...wk..",
                    "ks.....wk.",
                    "ks.....wWk",
                    "kh.....wWk",
                    "kAaaAAAwwk",
                    "ks.....wWk",
                    "ks.....wWk",
                    "ks.....wk.",
                    ".ks...wk..",
                    "..ks.wk...",
                    "...kgk....",
                ]
                draw_pattern(frame, bx - 3, by - 6, bow_mid, pal)
                put_px(frame, bx + 7, by, accent[1])
                put_px(frame, bx + 8, by, accent[0])
        elif progress < 0.82:
            # Release! Straight vibrating string + wind snap + arrow flying forward!
            bow_rel = [
                "...kgk....",
                "..ks.wk...",
                "..ks..wk..",
                "..ks...wk.",
                "..ks...wWk",
                "..ks...wWk",
                "..ks...wWk",
                "..ks...wWk",
                "..ks...wWk",
                "..ks...wk.",
                "..ks..wk..",
                "..ks.wk...",
                "...kgk....",
            ]
            draw_pattern(frame, bx - 3, by - 6, bow_rel, pal)
            # Flying arrow + wind streaks ahead of the bow
            fly_step = int((progress - 0.56) * 48)
            ax = bx + 8 + fly_step
            for dx_a in range(0, 8):
                col = accent[0] if dx_a >= 5 else accent[1] if dx_a >= 2 else trim[0]
                put_px(frame, ax + dx_a, by, col)
            put_px(frame, ax + 8, by, (255, 255, 255))
            put_px(frame, ax - 1, by - 1, accent[1])
            put_px(frame, ax - 1, by + 1, accent[1])
            # Wind recoil ring at bow tip
            if fly_step < 6:
                for ry in (-3, -2, 2, 3):
                    put_px(frame, bx + 7, by + ry, accent[0])
                put_px(frame, bx + 8, by - 1, accent[1])
                put_px(frame, bx + 8, by + 1, accent[1])
            # Extra arrows on attack2 / attack3 (volley / power shot)
            if anim_name in ("attack2", "attack3"):
                for dy_extra in (-4, 4):
                    for dx_a in range(0, 6):
                        put_px(frame, ax + dx_a - 2, by + dy_extra, accent[1] if dx_a < 4 else accent[0])
                    put_px(frame, ax + 4, by + dy_extra, (255, 255, 255))
        else:
            # Follow-through recovery
            bow_rec = [
                "..kgk....",
                ".ks.wk...",
                "ks...wk..",
                "ks....wk.",
                "ks....wWk",
                "ks....wWk",
                "ks....wWk",
                "ks....wWk",
                "ks....wWk",
                "ks....wk.",
                "ks...wk..",
                ".ks.wk...",
                "..kgk....",
            ]
            draw_pattern(frame, bx - 3, by - 6, bow_rec, pal)
        return frame

    if class_id == "mage":
        # Mage thrusts Arcane Staff forward and fires a crackling cyan-violet magic pulse from the orb!
        thrust = 3 if 0.25 <= progress <= 0.75 else 1
        sx = hx + 6 + thrust
        sy = hy + 6 - (2 if 0.2 <= progress <= 0.7 else 0)
        # Extended casting arm
        for ax in range(hx + 2, sx):
            put_px(frame, ax, sy + 2, armor[2])
            put_px(frame, ax, sy + 3, armor[3])
        put_px(frame, sx - 1, sy + 2, dark[0])
        # Staff shaft
        for dy in range(-6, 12):
            put_px(frame, sx - 1, sy + dy, out)
            put_px(frame, sx, sy + dy, wood[0] if dy % 3 == 0 else wood[1])
            put_px(frame, sx + 1, sy + dy, wood[2])
        # Glowing crystal orb at staff tip
        orb_y = sy - 11
        pal = {
            "k": out,
            "g": trim[0],
            "G": trim[1],
            "c": accent[1],
            "C": accent[2],
            "w": (255, 255, 255) if 0.3 <= progress <= 0.72 else accent[0],
        }
        top = [
            "..kkk..",
            ".kcwck.",
            "kcwwwck",
            "kccwcck",
            ".kCCCk.",
            ".kgGgk.",
            "..kGk..",
        ]
        draw_pattern(frame, sx - 3, orb_y, top, pal)
        # Charging runes -> launching arcane energy burst!
        if 0.18 <= progress < 0.5:
            for ox, oy in [(-5, -2), (5, -2), (0, -6), (5, 4)]:
                put_px(frame, sx + ox, orb_y + 3 + oy, accent[0])
        elif 0.5 <= progress < 0.85:
            blast_x = sx + 5 + int((progress - 0.5) * 32)
            cy_b = orb_y + 3
            for dy_b in range(-3, 4):
                for dx_b in range(-3, 4):
                    d2 = dx_b * dx_b + dy_b * dy_b
                    if d2 <= 2:
                        put_px(frame, blast_x + dx_b, cy_b + dy_b, (255, 255, 255))
                    elif d2 <= 6:
                        put_px(frame, blast_x + dx_b, cy_b + dy_b, accent[0])
                    elif d2 <= 10:
                        put_px(frame, blast_x + dx_b, cy_b + dy_b, accent[1])
            for trail in range(1, 7):
                put_px(frame, blast_x - 3 - trail, cy_b, cape[0] if trail % 2 == 0 else accent[1])
        return frame

    if class_id == "assassin":
        # Fast dual shadow-dagger combo: twin violet-crimson cross-slashes & lunging blades!
        lunge = 2 if 0.25 <= progress <= 0.72 else 0
        hx_a = hx + lunge
        pal = {
            "k": out,
            "m": armor[2],
            "s": armor[3],
            "h": dark[0],
            "a": accent[0],
            "A": accent[1],
            "d": accent[2],
            "r": trim[0],
            "R": cape[1],
            "w": (255, 255, 255),
        }
        # Extended slashing arms holding twin daggers
        dy_d = hy + 8
        if progress < 0.25:
            # Coiled dual-dagger ready stance
            dagger_f = [
                ".....ka.",
                "....kaAk",
                "...kaAdk",
                "mshrRAdk",
                ".khhRkk.",
                "..kkk...",
            ]
            draw_pattern(frame, hx_a + 3, dy_d, dagger_f, pal)
        elif progress < 0.78:
            # Rapid twin dagger X-cross / double-slash ahead of the Assassin!
            dagger_thrust = [
                "mmhRkaAAw",
                ".khRkaAdk",
                "..kk..kk.",
            ]
            draw_pattern(frame, hx_a + 3, dy_d + 2, dagger_thrust, pal)
            cx_s = hx_a + 14
            cy_s = dy_d + 2
            # Sleek crescent twin dagger arcs (compact & razor sharp, not a giant greatsword!)
            for step_i in range(-7, 8):
                # Upper-to-lower slash arc
                sx1 = cx_s + int(5 - abs(step_i) * 0.65)
                sy1 = cy_s + step_i
                col1 = (255, 255, 255) if abs(step_i) <= 2 else accent[0] if abs(step_i) <= 5 else accent[1]
                put_px(frame, sx1, sy1, col1)
                put_px(frame, sx1 - 1, sy1, accent[1] if abs(step_i) <= 5 else cape[0])
                # Second cross-slash on attack2 / attack3 or mid-combo
                if anim_name in ("attack2", "attack3") or progress >= 0.48:
                    sx2 = cx_s + int(2 + step_i * 0.6)
                    sy2 = cy_s + int(step_i * 0.75)
                    col2 = accent[0] if abs(step_i) <= 3 else cape[0]
                    put_px(frame, sx2, sy2, col2)
                    put_px(frame, sx2 + 1, sy2, accent[1])
            if anim_name == "attack3":
                # Execute crimson-violet shock spark
                for ox, oy in [(4, -6), (7, 0), (4, 6), (9, -3), (9, 3)]:
                    put_px(frame, cx_s + ox, cy_s + oy, cape[0])
        else:
            # Crisp recovery pose holding front dagger
            dagger_rec = [
                ".....ka.",
                "....kaAk",
                "...kaAdk",
                "mshrRAdk",
                ".khhRkk.",
                "..kkk...",
            ]
            draw_pattern(frame, hx_a + 3, dy_d + 1, dagger_rec, pal)
        return frame

    # Healer: raises Golden Sun Scepter high and channels a radiant golden light pulse forward!
    lift = 3 if 0.2 <= progress <= 0.75 else 0
    sx = hx + 6 + (2 if 0.35 <= progress <= 0.75 else 0)
    sy = hy + 6 - lift
    for ax in range(hx + 2, sx):
        put_px(frame, ax, sy + 2, armor[1])
        put_px(frame, ax, sy + 3, armor[2])
    for dy in range(-5, 11):
        put_px(frame, sx - 1, sy + dy, out)
        put_px(frame, sx, sy + dy, trim[0] if dy % 2 == 0 else trim[1])
        put_px(frame, sx + 1, sy + dy, wood[1])
    sun_y = sy - 11
    pal = {
        "k": out,
        "g": cape[0],
        "G": cape[1],
        "y": accent[1],
        "w": (255, 255, 255),
    }
    sun = [
        "...y...",
        ".y.g.y.",
        "..gwg..",
        "ygwwwgy",
        "..gwg..",
        ".y.G.y.",
        "...G...",
    ]
    draw_pattern(frame, sx - 3, sun_y, sun, pal)
    if 0.25 <= progress <= 0.82:
        beam_len = int((progress - 0.25) * 34) + 4
        cy_s = sun_y + 3
        for dx_s in range(4, min(22, beam_len)):
            put_px(frame, sx + dx_s, cy_s, (255, 255, 255) if dx_s % 2 == 0 else accent[0])
            if dx_s % 3 != 0:
                put_px(frame, sx + dx_s, cy_s - 1, accent[1])
                put_px(frame, sx + dx_s, cy_s + 1, accent[1])
        # Radiant sun flare
        for ox, oy in [(-5, 0), (0, -5), (0, 5), (-4, -4), (4, -4), (4, 4)]:
            put_px(frame, sx + ox, cy_s + oy, accent[0])
    return frame


def generate_all():
    idle_src_path = os.path.join(KNIGHT_DIR, "idle.png")
    _, _, idle_src_pixels = read_png_rgba(idle_src_path)
    idle_src_count = len(idle_src_pixels[0]) // FRAME_W

    for class_id, spec in CLASS_SPECS.items():
        pack_dir = spec["pack_dir"]
        os.makedirs(pack_dir, exist_ok=True)
        print(f"Generating {spec['title']} -> {os.path.relpath(pack_dir, PROJECT_ROOT)}")

        # Precompute transformed idle frames so ranged classes can build authentic bow/staff/scepter attacks
        transformed_idle_frames = []
        last_idle_head = (57, 59)
        for fi in range(idle_src_count):
            src_fr = extract_frame(idle_src_pixels, fi)
            fh = find_head_anchor(src_fr)
            if fh:
                last_idle_head = fh
            transformed_idle_frames.append(
                transform_frame(src_fr, class_id, spec, "idle", fi, last_idle_head)
            )

        for anim_file in ANIM_FILES:
            src_path = os.path.join(KNIGHT_DIR, anim_file)
            w, h, src_pixels = read_png_rgba(src_path)
            n_frames = w // FRAME_W
            anim_name = anim_file.replace(".png", "")

            out_pixels = [[(0, 0, 0, 0)] * w for _ in range(h)]
            last_head = (57, 59)

            if anim_name.startswith("attack") and class_id in ("archer", "mage", "healer", "assassin"):
                for fi in range(n_frames):
                    base_idle = transformed_idle_frames[fi % idle_src_count]
                    out_frame = build_ranged_attack_frame(base_idle, class_id, spec, anim_name, fi, n_frames)
                    write_frame(out_pixels, fi, out_frame)
            elif anim_name == "idle":
                for fi in range(n_frames):
                    write_frame(out_pixels, fi, transformed_idle_frames[fi])
            else:
                for fi in range(n_frames):
                    src_frame = extract_frame(src_pixels, fi)
                    found_head = find_head_anchor(src_frame)
                    if found_head:
                        last_head = found_head
                    out_frame = transform_frame(src_frame, class_id, spec, anim_name, fi, last_head)
                    write_frame(out_pixels, fi, out_frame)

            out_path = os.path.join(pack_dir, anim_file)
            write_png_rgba(out_path, w, h, out_pixels)

        # Write a clean PackInfo note inside each pack folder matching Knight's organization
        info_path = os.path.join(pack_dir, "README.txt")
        with open(info_path, "w", encoding="utf-8") as f:
            f.write(
                f"{spec['title']} — 2D Pixel Art Sprite Pack (112x96 per frame)\n"
                f"Generated from the Warrior Knight base animation model (9 sheets, 87 frames).\n"
                f"Sheets: {', '.join(ANIM_FILES)}\n"
            )

    print("Done! Generated 4 class packs (36 spritesheet PNGs).")


if __name__ == "__main__":
    generate_all()
