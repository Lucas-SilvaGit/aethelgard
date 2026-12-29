#!/usr/bin/env python3
"""
Generates 6 complete 2D pixel-art monster sprite packs for Aethelgard RPG using
Variation B — Organic Hue-Shifted Pixel Art (CraftPix / Knight compatible):
  - 5-tone hue-shifted palettes (warm golden/cream highlights -> cool indigo/plum/teal shadows)
  - Material micro-texturing (twisted bark grain, chiseled stone plates, leafy moss clusters,
    faceted chitin/obsidian, hammered volcanic basalt)
  - 1px color-tinted sel-out dark outlines
  - Grounded contact feet anchors facing RIGHT (renderer flips for left)

Forest Biome (Bosque de Viridiana):
  - musgolobo (48x48): mossy root-wolf beast
  - vesparco (48x48): luminous plant-crystal wasp spirit
  - cascopedra (64x64): low-slung armored stone tortoise-rhino with moss garland & amber horn
Fire Biome (Cratera Cinzenta):
  - cinzalamandra (48x48): basalt-scaled fiery magma salamander
  - escorpibrasa (48x48): obsidian-armored ember scorpion with molten stinger
  - ignitauro (64x64): volcanic-iron bull colossus with branching lava fissures & magma horns

Each pack produces 5 PNG sheets (idle 6f, walk 6f, attack 6f, hurt 4f, death 6f) in
public/assets/sprites/monsters/<species>/.
"""

import math
import os
import struct
import zlib

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_BASE = os.path.join(PROJECT_ROOT, "public", "assets", "sprites", "monsters")

ANIM_FRAMES = {
    "idle": 6,
    "walk": 6,
    "attack": 6,
    "hurt": 4,
    "death": 6,
}


def hex_rgba(h: str, alpha: int = 255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def hash2d(x: int, y: int, seed: int = 0) -> float:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def write_png_rgba(path: str, w: int, h: int, pixels):
    def chunk(tag: bytes, payload: bytes) -> bytes:
        crc = zlib.crc32(tag + payload) & 0xFFFFFFFF
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", crc)

    raw = bytearray()
    for y in range(h):
        raw.append(0)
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


# Variation B — Organic Hue-Shifted 5-tone palettes [hi, light, mid, shadow, deep]
PAL = {
    "outline_forest": hex_rgba("#181425"),
    "outline_fire": hex_rgba("#160f1e"),
    "bark": [hex_rgba("#d9ae7e"), hex_rgba("#a8774c"), hex_rgba("#754b32"), hex_rgba("#4a2d2d"), hex_rgba("#2a1721")],
    "bark_d": [hex_rgba("#8f6241"), hex_rgba("#66402e"), hex_rgba("#472a28"), hex_rgba("#2f1a21"), hex_rgba("#1c0f17")],
    "moss": [hex_rgba("#e2f99b"), hex_rgba("#76db58"), hex_rgba("#2b994d"), hex_rgba("#175c43"), hex_rgba("#0d3330")],
    "chitin": [hex_rgba("#ecfccb"), hex_rgba("#84e148"), hex_rgba("#2fa34b"), hex_rgba("#156144"), hex_rgba("#0c362e")],
    "stone": [hex_rgba("#ded6c5"), hex_rgba("#aba190"), hex_rgba("#78726e"), hex_rgba("#4b4c59"), hex_rgba("#292b3a")],
    "stone_d": [hex_rgba("#999082"), hex_rgba("#706b69"), hex_rgba("#4f4f5c"), hex_rgba("#323445"), hex_rgba("#1d1f2e")],
    "amber": [hex_rgba("#fffbeb"), hex_rgba("#fde047"), hex_rgba("#f59e0b"), hex_rgba("#b45309"), hex_rgba("#6b2810")],
    "iron": [hex_rgba("#9b8fa8"), hex_rgba("#6b5e7a"), hex_rgba("#463b54"), hex_rgba("#2a2238"), hex_rgba("#181224")],
    "iron_d": [hex_rgba("#6b5e7a"), hex_rgba("#493e57"), hex_rgba("#30273d"), hex_rgba("#1e1829"), hex_rgba("#110d1a")],
    "basalt": [hex_rgba("#9489a3"), hex_rgba("#655a75"), hex_rgba("#413850"), hex_rgba("#272034"), hex_rgba("#161121")],
    "basalt_d": [hex_rgba("#655a75"), hex_rgba("#443b54"), hex_rgba("#2b2438"), hex_rgba("#1b1526"), hex_rgba("#100c17")],
    "obsidian": [hex_rgba("#b89cd9"), hex_rgba("#795b9e"), hex_rgba("#4b346b"), hex_rgba("#2c1c45"), hex_rgba("#180e29")],
    "obsidian_d": [hex_rgba("#8263a6"), hex_rgba("#553d75"), hex_rgba("#362452"), hex_rgba("#211436"), hex_rgba("#120a21")],
    "lava": [hex_rgba("#fefce8"), hex_rgba("#facc15"), hex_rgba("#f97316"), hex_rgba("#dc2626"), hex_rgba("#7f1d1d")],
}


class PixelCanvas:
    """Hue-shifted pixel-art framebuffer with organic material textures and 1px sel-out outlines."""

    def __init__(self, w: int, h: int):
        self.w = w
        self.h = h
        self.px = [[(0, 0, 0, 0)] * w for _ in range(h)]

    def put(self, x: float, y: float, rgba):
        ix, iy = int(round(x)), int(round(y))
        if 0 <= ix < self.w and 0 <= iy < self.h:
            a = rgba[3]
            if a == 255:
                self.px[iy][ix] = rgba
            elif a > 0:
                br, bg, bb, ba = self.px[iy][ix]
                if ba == 0:
                    self.px[iy][ix] = rgba
                else:
                    inv = 255 - a
                    self.px[iy][ix] = (
                        (rgba[0] * a + br * inv) // 255,
                        (rgba[1] * a + bg * inv) // 255,
                        (rgba[2] * a + bb * inv) // 255,
                        min(255, ba + a),
                    )

    def clear_px(self, x: float, y: float):
        ix, iy = int(round(x)), int(round(y))
        if 0 <= ix < self.w and 0 <= iy < self.h:
            self.px[iy][ix] = (0, 0, 0, 0)

    def ellipse_tex(
        self,
        cx: float,
        cy: float,
        rx: float,
        ry: float,
        ramp,  # 5-tone ramp [hi, light, mid, shadow, deep]
        grain: str = "none",  # 'bark' | 'stone' | 'moss' | 'iron' | 'chitin' | 'obsidian' | 'none'
        seed: int = 1,
        alpha: int = 255,
    ):
        x0 = max(0, int(math.floor(cx - rx - 1)))
        x1 = min(self.w - 1, int(math.ceil(cx + rx + 1)))
        y0 = max(0, int(math.floor(cy - ry - 1)))
        y1 = min(self.h - 1, int(math.ceil(cy + ry + 1)))

        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                nx = (x - cx) / max(0.5, rx)
                ny = (y - cy) / max(0.5, ry)
                d2 = nx * nx + ny * ny
                jitter = (hash2d(x, y, seed) - 0.5) * (0.14 if grain in ("moss", "stone") else 0.04)
                if d2 > 1.0 + jitter:
                    continue

                # Top-left directional lighting + inner roundness
                light = (-nx * 0.42 - ny * 0.72) + (1.0 - min(1.0, d2)) * 0.24

                # Organic material micro-texture (eliminates flat plastic look)
                h = hash2d(x, y, seed + 17)
                if grain == "bark":
                    ridge = math.sin((x * 1.15 - y * 0.55) + hash2d(x // 2, y // 2, seed) * 2.0)
                    light += ridge * 0.22 + (h - 0.5) * 0.12
                elif grain == "stone":
                    cluster = hash2d(x // 2, y // 2, seed + 3) - 0.5
                    light += cluster * 0.28 + (h - 0.5) * 0.18
                elif grain == "moss":
                    clump = hash2d((x + 1) // 2, y // 2, seed + 9) - 0.45
                    light += clump * 0.38 + (0.18 if ny < -0.3 else -0.1)
                elif grain == "iron":
                    facet = hash2d(x // 2, y // 2, seed + 5) - 0.5
                    light += facet * 0.26 + (h - 0.5) * 0.20
                elif grain == "chitin":
                    # Glossy organic insect carapace bands + specular flecks
                    band = math.sin(x * 0.9 + y * 0.5) * 0.16
                    light += band + (h - 0.5) * 0.14
                elif grain == "obsidian":
                    # Sharp glassy crystal facets with bright specular edges
                    facet = hash2d(x // 2, y // 2, seed + 7) - 0.46
                    light += facet * 0.34 + (0.15 if (x + y) % 5 == 0 and ny < 0 else 0.0)

                if light > 0.58:
                    col = ramp[0]
                elif light > 0.22:
                    col = ramp[1]
                elif light > -0.14:
                    col = ramp[2]
                elif light > -0.48:
                    col = ramp[3]
                else:
                    col = ramp[4]

                if alpha < 255:
                    col = (col[0], col[1], col[2], alpha)
                self.put(x, y, col)

    def tapered_tex(self, x0, y0, x1, y1, r0, r1, ramp, grain="none", seed=1):
        steps = max(2, int(math.hypot(x1 - x0, y1 - y0) * 2.5))
        for i in range(steps + 1):
            t = i / steps
            self.ellipse_tex(
                x0 + (x1 - x0) * t,
                y0 + (y1 - y0) * t,
                r0 + (r1 - r0) * t,
                r0 + (r1 - r0) * t,
                ramp,
                grain=grain,
                seed=seed + i,
            )

    def line(self, x0, y0, x1, y1, rgba):
        steps = max(1, int(math.hypot(x1 - x0, y1 - y0) * 2))
        for i in range(steps + 1):
            t = i / steps
            self.put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, rgba)

    def flame_tuft(self, bx, by, width, height, lean, ramp):
        steps = max(3, int(height * 2))
        for i in range(steps + 1):
            t = i / steps
            cy = by - t * height
            cx = bx + lean * (t * t)
            hw = max(0.4, (1.0 - t * 0.85) * width * 0.5)
            col = ramp[0] if t < 0.25 else ramp[1] if t < 0.55 else ramp[2] if t < 0.82 else ramp[3]
            for dx in range(-int(math.ceil(hw)), int(math.ceil(hw)) + 1):
                if abs(dx) <= hw:
                    self.put(cx + dx, cy, col)

    def add_selout_outline(self, base_outline):
        """1px crisp dark pixel-art sel-out outline subtly tinted by neighboring hue."""
        targets = []
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x][3] > 20:
                    continue
                neighbors = []
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.w and 0 <= ny < self.h and self.px[ny][nx][3] >= 180:
                        neighbors.append(self.px[ny][nx])
                if neighbors:
                    ar = sum(p[0] for p in neighbors) // len(neighbors)
                    ag = sum(p[1] for p in neighbors) // len(neighbors)
                    ab = sum(p[2] for p in neighbors) // len(neighbors)
                    col = (
                        max(8, int(ar * 0.28 + base_outline[0] * 0.4)),
                        max(8, int(ag * 0.28 + base_outline[1] * 0.4)),
                        max(10, int(ab * 0.34 + base_outline[2] * 0.4)),
                        255,
                    )
                    targets.append((x, y, col))
        for x, y, col in targets:
            self.px[y][x] = col

    def apply_hurt_tint(self, intensity: float = 0.52):
        for y in range(self.h):
            for x in range(self.w):
                r, g, b, a = self.px[y][x]
                if a < 40:
                    continue
                nr = min(255, int(r + (255 - r) * intensity))
                ng = min(255, int(g + (238 - g) * intensity * 0.85))
                nb = min(255, int(b + (228 - b) * intensity * 0.78))
                self.px[y][x] = (nr, ng, nb, a)

    def flatten_for_death(self, progress: float, feet_y: int):
        squash = max(0.32, 1.0 - progress * 0.68)
        sink = int(progress * 4)
        alpha_mult = max(0.28, 1.0 - max(0.0, progress - 0.55) * 1.45)
        out = [[(0, 0, 0, 0)] * self.w for _ in range(self.h)]
        for y in range(self.h):
            for x in range(self.w):
                r, g, b, a = self.px[y][x]
                if a <= 10:
                    continue
                ny = int(round(feet_y - (feet_y - y) * squash + sink))
                nx = x - int(progress * 2)
                if 0 <= nx < self.w and 0 <= ny < self.h:
                    na = int(a * alpha_mult)
                    lum = int(r * 0.3 + g * 0.59 + b * 0.11)
                    mix = progress * 0.45
                    nr = int(r * (1 - mix) + lum * mix)
                    ng = int(g * (1 - mix) + lum * mix)
                    nb = int(b * (1 - mix) + lum * mix)
                    out[ny][nx] = (nr, ng, nb, na)
        self.px = out


# ==============================================================================
# 1. MUSGOLOBO (48x48) — Hue-Shifted Root-Bark Wolf with Lush Moss Mane
# ==============================================================================
def draw_musgolobo_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    c = PixelCanvas(48, 48)
    outline = PAL["outline_forest"]
    bark, bark_d, moss = PAL["bark"], PAL["bark_d"], PAL["moss"]
    eye_glow, eye_core = hex_rgba("#5eead4"), hex_rgba("#f0fdfa")
    fang = hex_rgba("#fef3c7")

    t = fi / max(1, nf)
    phase = t * math.pi * 2
    breath = round(math.sin(phase) * 0.8) if anim == "idle" else 0
    walk_stride = math.sin(phase) * 3.5 if anim == "walk" else 0
    walk_bounce = -abs(math.sin(phase)) * 1.4 if anim == "walk" else 0

    lunge_x, jaw_open, hurt_shift = 0.0, 0, 0
    if anim == "attack":
        p = fi / max(1, nf - 1)
        if p < 0.28:
            lunge_x = -2.5
        elif p < 0.72:
            lunge_x = 4.0
            jaw_open = 2
        else:
            lunge_x = 1.0
    elif anim == "hurt":
        hurt_shift = -3 if fi in (1, 2) else -1

    ox = 21 + lunge_x + hurt_shift
    oy = 29 + breath + walk_bounce
    feet_y = 40

    # Bushy mossy wolf tail wagging with layered organic leaf tufts
    tail_wag = math.sin(phase + 0.8) * 2.2
    c.tapered_tex(ox - 9, oy - 1, ox - 16, oy - 6 + tail_wag, 2.3, 1.1, bark_d, grain="bark", seed=1)
    c.ellipse_tex(ox - 15, oy - 5 + tail_wag, 3.8, 2.4, moss, grain="moss", seed=2)
    c.flame_tuft(ox - 17, oy - 5 + tail_wag, 4.0, 4.5, -2.5, [moss[3], moss[2], moss[1], moss[0]])

    # Far-side legs (darker bark for clear depth separation)
    bl_x = ox - 7 - walk_stride
    fl_x = ox + 5 + walk_stride
    c.tapered_tex(ox - 7, oy + 2, bl_x, feet_y - 1, 1.8, 1.1, bark_d, grain="bark", seed=3)
    c.ellipse_tex(bl_x + 0.6, feet_y - 0.5, 1.7, 1.0, bark_d, grain="bark", seed=4)
    c.tapered_tex(ox + 5, oy + 2, fl_x, feet_y - 1, 1.8, 1.1, bark_d, grain="bark", seed=5)
    c.ellipse_tex(fl_x + 0.8, feet_y - 0.5, 1.7, 1.0, bark_d, grain="bark", seed=6)

    # Lean muscular gnarled-root wolf torso
    c.ellipse_tex(ox - 4, oy + 0.5, 7.8, 4.5, bark, grain="bark", seed=7)
    c.ellipse_tex(ox + 3, oy - 0.8, 6.2, 4.9, bark, grain="bark", seed=8)

    # Near-side agile wolf legs + woody claw-paws
    nbl_x = ox - 9 + walk_stride
    nfl_x = ox + 3 - walk_stride
    c.tapered_tex(ox - 8, oy + 2, nbl_x, feet_y, 2.1, 1.2, bark, grain="bark", seed=9)
    c.ellipse_tex(nbl_x + 0.8, feet_y, 2.0, 1.1, bark, grain="bark", seed=10)
    c.tapered_tex(ox + 4, oy + 1.5, nfl_x, feet_y, 2.1, 1.2, bark, grain="bark", seed=11)
    c.ellipse_tex(nfl_x + 1.0, feet_y, 2.0, 1.1, bark, grain="bark", seed=12)

    # Lush overlapping moss-fur mane cascading across shoulders & neck
    for mx, my, rx, ry, sd in [
        (-6, -3.5, 4.2, 2.6, 13),
        (-1, -4.5, 4.8, 3.0, 14),
        (3.5, -4.5, 4.6, 3.2, 15),
        (6.5, -2.0, 3.6, 3.4, 16),
    ]:
        c.ellipse_tex(ox + mx, oy + my, rx, ry, moss, grain="moss", seed=sd)
    for tx, ty in [(-6, -5), (-2, -6), (2, -6.5), (5, -5.5)]:
        c.put(ox + tx, oy + ty - 1, moss[0])
        c.put(ox + tx - 1, oy + ty, moss[1])

    # Wolf head, pointed ears & snapping muzzle
    hx, hy = ox + 9.2, oy - 4.5
    c.tapered_tex(hx - 2.5, hy - 3, hx - 4.2, hy - 8.0, 2.0, 0.7, bark_d, grain="bark", seed=17)
    c.tapered_tex(hx + 0.2, hy - 3, hx - 0.5, hy - 8.5, 2.1, 0.7, bark, grain="bark", seed=18)
    c.ellipse_tex(hx, hy, 4.7, 4.1, bark, grain="bark", seed=19)
    c.ellipse_tex(hx + 4.5, hy + 0.6 - jaw_open * 0.4, 3.4, 2.0, bark, grain="bark", seed=20)
    c.ellipse_tex(hx + 3.8, hy + 2.5 + jaw_open * 0.7, 2.8, 1.3, bark_d, grain="bark", seed=21)

    c.add_selout_outline(outline)

    # Carved root crevices, leg shadow separation, glowing cyan eye & fangs
    c.line(ox - 5, oy + 1, ox - 3, oy + 4, bark[4])
    c.line(ox + 1, oy + 1, ox + 2, oy + 6, outline)
    c.put(hx + 1.5, hy - 0.5, eye_glow)
    c.put(hx + 2.5, hy - 0.5, eye_core)
    c.put(hx + 7.2, hy + 0.2 - jaw_open * 0.4, outline)
    c.put(hx + 5.2, hy + 1.9, fang)
    c.put(hx + 3.4, hy + 2.1, fang)
    if jaw_open:
        c.put(hx + 4.8, hy + 3.5, fang)
        for dy in range(-5, 6):
            sx = int(hx + 7 + (3 - abs(dy) * 0.55))
            sy = int(hy + 1 + dy)
            c.put(sx, sy, moss[0] if abs(dy) <= 2 else moss[1])
            c.put(sx - 1, sy, moss[2])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


# ==============================================================================
# 2. VESPARCO (48x48) — Hue-Shifted Plant-Crystal Wasp Spirit
# ==============================================================================
def draw_vesparco_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    c = PixelCanvas(48, 48)
    outline = PAL["outline_forest"]
    chitin, bark, amber = PAL["chitin"], PAL["bark_d"], PAL["amber"]
    wing_ramp = [
        hex_rgba("#f7fee7", 225),
        hex_rgba("#bef264", 205),
        hex_rgba("#4ade80", 185),
        hex_rgba("#15803d", 215),
        hex_rgba("#0f4c3a", 230),
    ]
    eye_hi, eye_mid, eye_dark = hex_rgba("#ecfeff"), hex_rgba("#22d3ee"), hex_rgba("#0e7490")
    spore_core = hex_rgba("#fefce8")

    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hover_y = math.sin(phase) * 2.2
    wing_flap = (fi % 2) * 5.0 - 2.0
    tilt_x = 2.0 if anim == "walk" else 0.0
    if anim == "attack":
        p = fi / max(1, nf - 1)
        tilt_x = -2.0 if p < 0.35 else 3.0 if p < 0.75 else 0.0
    elif anim == "hurt":
        tilt_x = -3.0 if fi in (1, 2) else -1.0

    ox = 23 + tilt_x
    oy = 23 + hover_y

    # Back veined luminous leaf wing
    c.ellipse_tex(ox - 5, oy - 7 + wing_flap * 0.5, 7.2, 3.2, wing_ramp, grain="chitin", seed=1, alpha=210)
    c.line(ox - 1, oy - 5, ox - 10, oy - 8 + wing_flap * 0.5, wing_ramp[4])

    # Segmented striped wasp abdomen + glowing crystal spore stinger
    ab_x, ab_y = ox - 5.5, oy + 4.8
    c.ellipse_tex(ab_x, ab_y, 6.0, 4.6, bark, grain="bark", seed=2)
    for sy in (-2, 1):
        c.ellipse_tex(ab_x - 0.8 + sy * 0.35, ab_y + sy, 4.6, 1.4, amber, grain="chitin", seed=3 + sy)
    sting_dx = 3.5 if anim == "attack" and fi in (2, 3, 4) else 0
    c.tapered_tex(ab_x - 2, ab_y + 3, ab_x - 5 + sting_dx, ab_y + 8.5, 2.0, 0.7, chitin, grain="chitin", seed=5)
    c.put(ab_x - 5 + sting_dx, ab_y + 8.8, spore_core)

    # Slender insect legs tucked neatly below thorax
    for lx in (-2, 1, 4):
        leg_sway = math.sin(phase + lx) * 1.2
        c.tapered_tex(ox + lx, oy + 2, ox + lx - 2 + leg_sway, oy + 8, 1.1, 0.7, bark, grain="bark", seed=6 + lx)

    # Textured emerald crystal thorax + leafy collar
    c.ellipse_tex(ox + 1.5, oy - 0.5, 5.2, 4.5, chitin, grain="chitin", seed=10)
    c.ellipse_tex(ox + 0.5, oy - 3.0, 4.0, 1.8, PAL["moss"], grain="moss", seed=11)

    # Expressive wasp head + curved antennae
    hx, hy = ox + 7.2, oy - 1.5
    c.ellipse_tex(hx, hy, 4.1, 4.2, chitin, grain="chitin", seed=12)
    c.line(hx + 1, hy - 4, hx + 4.5, hy - 8.5, outline)
    c.line(hx + 3, hy - 3.5, hx + 7, hy - 6.5, outline)
    c.put(hx + 4.5, hy - 8.5, amber[0])
    c.put(hx + 7, hy - 6.5, amber[0])

    # Front luminous leaf wing with crisp central vein
    c.ellipse_tex(ox - 1.5, oy - 9.5 - wing_flap * 0.6, 8.4, 3.6, wing_ramp, grain="chitin", seed=13, alpha=225)
    c.line(ox + 1, oy - 5, ox - 8, oy - 11 - wing_flap * 0.6, wing_ramp[3])
    c.put(ox - 3, oy - 10 - wing_flap * 0.6, wing_ramp[0])

    c.add_selout_outline(outline)

    # Faceted glowing cyan wasp eye + mandibles
    c.ellipse_tex(hx + 1.6, hy - 0.2, 1.8, 2.4, [spore_core, eye_hi, eye_mid, eye_dark, eye_dark], seed=14)
    c.put(hx + 2.0, hy - 1.2, spore_core)
    c.put(hx + 2.0, hy + 3.0, amber[1])
    c.put(hx + 3.5, hy + 2.5, amber[0])

    if anim == "attack" and fi in (2, 3, 4):
        bx = ox + 13 + (fi - 2) * 3.5
        by = oy + 1
        c.ellipse_tex(bx, by, 3.0, 3.0, [spore_core, chitin[0], chitin[1], chitin[2], chitin[3]], seed=15)
        c.put(bx - 4, by - 2, chitin[0])
        c.put(bx - 5, by + 2, amber[0])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), 39)
    return c


# ==============================================================================
# 3. CASCO-PEDRA (64x64) — Low Armored Stone Tortoise-Rhino with Moss Garland
# ==============================================================================
def draw_cascopedra_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    c = PixelCanvas(64, 64)
    outline = PAL["outline_forest"]
    stone, stone_d, moss, amber = PAL["stone"], PAL["stone_d"], PAL["moss"], PAL["amber"]

    t = fi / max(1, nf)
    phase = t * math.pi * 2
    breath = round(math.sin(phase) * 0.6) if anim == "idle" else 0
    stride = math.sin(phase) * 2.6 if anim == "walk" else 0
    stomp_lift = 0.0
    slam_ring = False
    hurt_dx = 0

    if anim == "attack":
        p = fi / max(1, nf - 1)
        if p < 0.42:
            stomp_lift = -4.5 * (p / 0.42)
        elif p < 0.75:
            stomp_lift = 1.5
            slam_ring = True
        else:
            stomp_lift = 0.0
    elif anim == "hurt":
        hurt_dx = -3 if fi in (1, 2) else -1

    ox = 30 + hurt_dx
    oy = 39 + breath + stomp_lift
    feet_y = 54

    # Short armored stony tail at back-left
    c.tapered_tex(ox - 15, oy + 5, ox - 22, oy + 7, 3.0, 1.2, stone_d, grain="stone", seed=1)

    # Far-side SHORT, chunky armored tortoise legs grounded low
    c.ellipse_tex(ox - 11 - stride, feet_y - 3.5, 4.4, 4.8, stone_d, grain="stone", seed=2)
    c.ellipse_tex(ox + 9 + stride, feet_y - 3.5, 4.6, 4.8, stone_d, grain="stone", seed=3)

    # Massive low-slung domed boulder shell base
    c.ellipse_tex(ox - 2, oy - 2.5, 17.5, 13.5, stone_d, grain="stone", seed=4)

    # Individually sculpted beveled hexagonal stone plates with deep indigo crevices
    plates = [
        (-10, -8.5, 5.2, 4.0, 10),
        (-1, -11.0, 5.8, 4.2, 11),
        (8, -7.5, 5.0, 3.8, 12),
        (-12, -1.0, 5.4, 4.2, 13),
        (-2, -2.5, 6.2, 4.4, 14),
        (8, -0.5, 5.2, 4.0, 15),
    ]
    for px, py, rx, ry, sd in plates:
        c.ellipse_tex(ox + px, oy + py + 0.8, rx + 0.7, ry + 0.7, [stone_d[4]] * 5, seed=sd)
        c.ellipse_tex(ox + px, oy + py, rx, ry, stone, grain="stone", seed=sd + 20)
        c.put(ox + px - 1.5, oy + py - ry * 0.55, stone[0])
        c.put(ox + px - 0.5, oy + py - ry * 0.55, stone[0])

    # Thick overhanging lower shell rim skirt
    c.ellipse_tex(ox - 2, oy + 5.8, 18.2, 3.4, stone_d, grain="stone", seed=16)

    # Signature Variation B lush moss patches + overhanging leafy moss garland!
    moss_spots = [
        (-9, -11, 4.2, 2.2),
        (1, -13, 4.8, 2.2),
        (7, -9, 3.4, 1.9),
        (-13, 4.5, 3.4, 2.0),
        (-6, 5.8, 4.2, 2.1),
        (2, 5.8, 4.0, 2.0),
        (9, 4.5, 3.2, 1.9),
    ]
    for mx, my, rx, ry in moss_spots:
        c.ellipse_tex(ox + mx, oy + my, rx, ry, moss, grain="moss", seed=int(mx + 30))

    # Near-side SHORT, massive scaly-stone tortoise legs + sculpted stone toes
    for lx, st_off, sd in [(-11.5, stride, 21), (7.5, -stride, 22)]:
        leg_x = ox + lx + st_off
        c.ellipse_tex(leg_x, feet_y - 4.2, 5.0, 5.2, stone, grain="stone", seed=sd)
        c.ellipse_tex(leg_x + 0.5, feet_y - 1.5, 4.8, 2.6, stone_d, grain="stone", seed=sd + 5)
        for dx_t in (-2.6, 0.2, 3.0):
            toe_ramp = amber if slam_ring else (stone if dx_t > 0 else stone_d)
            c.ellipse_tex(leg_x + dx_t, feet_y - 0.2, 1.5, 1.2, toe_ramp, seed=sd)

    # Heavy sculpted tortoise-rhino head at right
    hx, hy = ox + 16.5, oy + 3.0
    c.ellipse_tex(hx, hy, 7.2, 5.6, stone, grain="stone", seed=25)
    c.ellipse_tex(hx + 2.8, hy + 2.5, 5.2, 2.6, stone_d, grain="stone", seed=26)
    c.ellipse_tex(hx + 1.5, hy - 2.6, 4.2, 1.8, stone, grain="stone", seed=27)

    # Curved faceted Golden-Amber Crystal Horn on snout
    for (x0_h, y0_h, r0_h), (x1_h, y1_h, r1_h) in [
        ((hx + 4.8, hy - 0.5, 3.2), (hx + 7.4, hy - 4.0, 2.4)),
        ((hx + 7.4, hy - 4.0, 2.4), (hx + 9.2, hy - 9.8, 0.9)),
    ]:
        c.tapered_tex(x0_h, y0_h, x1_h, y1_h, r0_h, r1_h, amber, seed=28)

    c.add_selout_outline(outline)

    # Shell rim shadow, knee folds, fierce amber eye & horn gleam
    c.line(ox - 15, oy + 7, ox + 11, oy + 7, outline)
    c.line(ox - 14 + stride, feet_y - 5, ox - 8 + stride, feet_y - 5, stone[4])
    c.line(ox + 5 - stride, feet_y - 5, ox + 11 - stride, feet_y - 5, stone[4])
    c.put(hx + 1.5, hy - 0.5, outline)
    c.put(hx + 2.5, hy - 0.5, amber[1])
    c.put(hx + 3.5, hy - 0.5, amber[0])
    c.line(hx + 6.2, hy - 3.2, hx + 8.6, hy - 8.6, amber[0])

    if slam_ring:
        for sx in range(8, 57, 2):
            c.put(sx, feet_y + 1, amber[0] if sx % 4 == 0 else amber[1])
            c.put(sx, feet_y + 2, amber[2])
        for ox_s, oy_s in [(12, -3), (22, -5), (42, -5), (52, -3)]:
            c.ellipse_tex(ox_s, feet_y + oy_s, 1.8, 1.8, amber, seed=31)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


# ==============================================================================
# 4. CINZALAMANDRA (48x48) — Hue-Shifted Basalt Salamander with Living Fire Crest
# ==============================================================================
def draw_cinzalamandra_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    c = PixelCanvas(48, 48)
    outline = PAL["outline_fire"]
    basalt, basalt_d, fire = PAL["basalt"], PAL["basalt_d"], PAL["lava"]

    t = fi / max(1, nf)
    phase = t * math.pi * 2
    slither = math.sin(phase) * 2.2 if anim == "walk" else math.sin(phase) * 0.7
    lunge = 0.0
    if anim == "attack":
        p = fi / max(1, nf - 1)
        lunge = -2.0 if p < 0.25 else 4.0 if p < 0.75 else 1.0
    elif anim == "hurt":
        lunge = -3.0 if fi in (1, 2) else -1.0

    ox = 22 + lunge
    oy = 32 + (abs(slither) * 0.35 if anim == "walk" else 0)
    feet_y = 40

    # Curving volcanic tail with flickering flame tongue tip
    tail_flick = math.sin(phase * 2) * 1.8
    c.tapered_tex(ox - 9, oy + 1, ox - 17, oy - 2 + tail_flick, 2.9, 1.2, basalt, grain="iron", seed=1)
    c.flame_tuft(ox - 17.5, oy - 1 + tail_flick, 5.2, 8.5, -2.5, fire)

    # Far sprawled salamander legs
    stride = math.sin(phase) * 3.0 if anim == "walk" else 0
    c.tapered_tex(ox - 6, oy + 2, ox - 8 - stride, feet_y - 1, 1.9, 1.3, basalt_d, grain="iron", seed=2)
    c.tapered_tex(ox + 6, oy + 2, ox + 7 + stride, feet_y - 1, 1.9, 1.3, basalt_d, grain="iron", seed=3)

    # Blazing dorsal flame crest with sharp flickering tongues along spine
    for i, dx in enumerate((-8, -5, -2, 1, 4, 7)):
        flick = ((fi + i) % 3) * 1.6
        fh = 5.5 + (2.5 if -5 <= dx <= 4 else 0) + flick
        lean = -2.2 + ((fi + i) % 2) * 0.8
        c.flame_tuft(ox + dx, oy - 2.5, 4.4, fh, lean, fire)

    # Low-slung textured basalt-scaled salamander body + molten belly glow
    c.ellipse_tex(ox - 1, oy + 0.5, 11.2, 4.6, basalt, grain="iron", seed=4)
    c.ellipse_tex(ox - 1, oy + 3.2, 8.8, 1.8, fire, seed=5)

    # Near sprawled salamander legs
    nbl = ox - 7 + stride
    nfl = ox + 5 - stride
    c.tapered_tex(ox - 6, oy + 2, nbl, feet_y, 2.3, 1.5, basalt, grain="iron", seed=6)
    c.tapered_tex(ox + 5, oy + 2, nfl, feet_y, 2.3, 1.5, basalt, grain="iron", seed=7)
    c.ellipse_tex(nbl + 0.8, feet_y, 2.1, 1.2, basalt, grain="iron", seed=8)
    c.ellipse_tex(nfl + 1.0, feet_y, 2.1, 1.2, basalt, grain="iron", seed=9)

    # Sleek volcanic salamander head
    hx, hy = ox + 11.5, oy - 1.5
    c.ellipse_tex(hx, hy, 5.4, 3.6, basalt, grain="iron", seed=10)
    c.ellipse_tex(hx + 3.2, hy + 0.6, 3.4, 2.2, basalt, grain="iron", seed=11)

    c.add_selout_outline(outline)

    # Glowing magma cracks along scales + bright yellow eye
    for cx_m, cy_m in [(-6, 0), (-3, -1), (0, 0), (3, -1), (5, 1), (-4, 2), (1, 2)]:
        c.put(ox + cx_m, oy + cy_m, fire[1])
        c.put(ox + cx_m + 1, oy + cy_m, fire[0] if cx_m % 2 == 0 else fire[2])
    c.put(hx + 2.0, hy - 0.8, fire[1])
    c.put(hx + 3.0, hy - 0.8, fire[0])

    if anim == "attack" and fi in (2, 3, 4):
        fx = hx + 7.5 + (fi - 2) * 2.2
        c.ellipse_tex(fx, hy + 0.5, 3.6, 2.8, fire, seed=12)
        c.put(fx + 3, hy - 1.5, fire[0])
        c.put(fx + 3, hy + 2.0, fire[1])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


# ==============================================================================
# 5. ESCORPIBRASA (48x48) — Hue-Shifted Faceted Obsidian Scorpion
# ==============================================================================
def draw_escorpibrasa_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    c = PixelCanvas(48, 48)
    outline = PAL["outline_fire"]
    obs, obs_d, magma = PAL["obsidian"], PAL["obsidian_d"], PAL["lava"]

    t = fi / max(1, nf)
    phase = t * math.pi * 2
    tail_whip, pincer_snap, hurt_dx = 0.0, 0.0, 0
    if anim == "attack":
        p = fi / max(1, nf - 1)
        if p < 0.35:
            tail_whip = -4.0
        elif p < 0.78:
            tail_whip = 6.5
            pincer_snap = 2.0
        else:
            tail_whip = 1.0
    elif anim == "hurt":
        hurt_dx = -3 if fi in (1, 2) else -1

    ox = 23 + hurt_dx
    oy = 31 + (math.sin(phase) * 0.6 if anim == "idle" else 0)
    feet_y = 40

    # 4 pairs of articulated obsidian scorpion legs with ember tips
    for i, lx in enumerate((-7, -3, 1, 5)):
        step = math.sin(phase + i * 1.4) * (2.6 if anim == "walk" else 0.4)
        c.tapered_tex(ox + lx, oy + 2, ox + lx - 1 + step, feet_y - 1, 1.5, 0.9, obs_d, grain="obsidian", seed=i + 1)
        c.put(ox + lx - 1 + step, feet_y, magma[2])

    # Continuous curved segmented obsidian scorpion tail arching over back
    tail_pts = [
        (ox - 8.5, oy - 1.0, 2.9),
        (ox - 12.5, oy - 5.5, 2.6),
        (ox - 11.5 + tail_whip * 0.28, oy - 11.2, 2.4),
        (ox - 6.5 + tail_whip * 0.62, oy - 15.2, 2.3),
        (ox - 0.8 + tail_whip * 0.92, oy - 15.8, 2.2),
    ]
    for i in range(len(tail_pts) - 1):
        x0_t, y0_t, r0_t = tail_pts[i]
        x1_t, y1_t, r1_t = tail_pts[i + 1]
        c.tapered_tex(x0_t, y0_t, x1_t, y1_t, r0_t * 0.85, r1_t * 0.85, obs_d, grain="obsidian", seed=10 + i)
    for i, (tx, ty, tr) in enumerate(tail_pts):
        c.ellipse_tex(tx, ty, tr, tr * 0.9, obs, grain="obsidian", seed=20 + i)
        c.put(tx, ty, magma[2])

    # Molten magma stinger bulb connected seamlessly to tip of tail
    st_x = ox + 3.2 + tail_whip * 0.95
    st_y = oy - 14.5 + (1.6 if tail_whip > 3 else 0)
    c.tapered_tex(tail_pts[-1][0], tail_pts[-1][1], st_x, st_y, 2.0, 2.3, obs, grain="obsidian", seed=26)
    c.ellipse_tex(st_x, st_y, 2.9, 2.4, magma, seed=27)
    c.tapered_tex(st_x + 1, st_y, st_x + 4.5, st_y + 2.5, 1.4, 0.6, magma, seed=28)

    # Faceted armored obsidian carapace
    c.ellipse_tex(ox - 2, oy, 9.5, 4.8, obs, grain="obsidian", seed=29)
    c.ellipse_tex(ox + 4, oy + 0.5, 5.5, 4.2, obs, grain="obsidian", seed=30)

    # Huge obsidian pincers reaching forward-right
    c.tapered_tex(ox + 7, oy - 1, ox + 13, oy - 4 - pincer_snap * 0.5, 2.2, 2.8, obs_d, grain="obsidian", seed=31)
    c.ellipse_tex(ox + 15, oy - 4 - pincer_snap * 0.5, 3.2, 2.2, obs_d, grain="obsidian", seed=32)
    c.tapered_tex(ox + 7, oy + 2, ox + 13, oy + 3 + pincer_snap * 0.4, 2.3, 3.0, obs, grain="obsidian", seed=33)
    c.ellipse_tex(ox + 16, oy + 2.5, 3.6, 2.6, obs, grain="obsidian", seed=34)
    c.clear_px(ox + 18, oy + 2.5)

    c.add_selout_outline(outline)

    # Glowing ember joints along carapace & fiery eyes
    for jx in (-6, -2, 2):
        c.line(ox + jx, oy - 3, ox + jx, oy + 2, magma[2])
        c.put(ox + jx, oy - 1, magma[1])
    c.put(ox + 7.5, oy - 1.0, magma[0])
    c.put(ox + 9.0, oy - 0.5, magma[0])
    c.put(ox + 15.5, oy + 2.5, magma[1])

    if anim == "attack" and fi in (3, 4):
        fx = st_x + 6 + (fi - 3) * 3.5
        fy = st_y + 3
        c.ellipse_tex(fx, fy, 3.2, 3.2, magma, seed=35)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


# ==============================================================================
# 6. IGNITAURO (64x64) — Hue-Shifted Volcanic-Iron Bull Colossus
# ==============================================================================
def draw_ignitauro_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    c = PixelCanvas(64, 64)
    outline = PAL["outline_fire"]
    iron, iron_d, lava = PAL["iron"], PAL["iron_d"], PAL["lava"]

    t = fi / max(1, nf)
    phase = t * math.pi * 2
    breath = round(math.sin(phase) * 0.8) if anim == "idle" else 0
    stride = math.sin(phase) * 3.8 if anim == "walk" else 0
    charge_x, head_dip, stomp_fire, hurt_dx = 0.0, 0.0, False, 0

    if anim == "attack":
        p = fi / max(1, nf - 1)
        if p < 0.35:
            charge_x = -3.5
            head_dip = -2.0
        elif p < 0.78:
            charge_x = 5.0
            head_dip = 3.5
            stomp_fire = True
        else:
            charge_x = 1.0
    elif anim == "hurt":
        hurt_dx = -3 if fi in (1, 2) else -1

    ox = 28 + charge_x + hurt_dx
    oy = 36 + breath + (abs(math.sin(phase)) * -1.4 if anim == "walk" else 0)
    feet_y = 54

    # Whipping flame-tipped bull tail
    tail_sway = math.sin(phase * 1.5) * 2.2
    c.tapered_tex(ox - 15, oy - 1, ox - 21, oy + 4 + tail_sway, 1.8, 1.0, iron_d, grain="iron", seed=1)
    c.flame_tuft(ox - 22, oy + 5 + tail_sway, 4.5, 7.5, -2.0, lava)

    # Far massive legs + glowing hooves
    c.tapered_tex(ox - 11 - stride, oy + 7, ox - 12 - stride, feet_y - 2, 4.2, 2.9, iron_d, grain="iron", seed=2)
    c.ellipse_tex(ox - 12 - stride, feet_y - 1, 2.9, 1.9, lava, seed=3)
    c.tapered_tex(ox + 9 + stride, oy + 7, ox + 10 + stride, feet_y - 2, 4.4, 2.9, iron_d, grain="iron", seed=4)
    c.ellipse_tex(ox + 10 + stride, feet_y - 1, 2.9, 1.9, lava, seed=5)

    # Roaring fiery mane along hunched bull shoulders
    for i, (fx, fy, fw_f, fh_f) in enumerate([
        (-8, -7, 5.5, 8.5),
        (-3, -9, 6.2, 11.0),
        (2, -10, 6.5, 12.5),
        (7, -9, 6.0, 10.5),
        (11, -7, 5.0, 8.0),
    ]):
        flick = ((fi + i) % 3) * 1.8
        c.flame_tuft(ox + fx, oy + fy, fw_f, fh_f + flick, -2.4 + (i % 2), lava)

    # Hulking muscular volcanic-rock bull body + sculpted shoulder & haunch plates
    c.ellipse_tex(ox - 7, oy + 1, 11.2, 9.6, iron, grain="iron", seed=6)
    c.ellipse_tex(ox + 5.5, oy - 1.5, 11.8, 11.2, iron, grain="iron", seed=7)
    c.ellipse_tex(ox + 8, oy + 1.5, 6.5, 6.2, iron, grain="iron", seed=8)
    c.ellipse_tex(ox - 10, oy + 2.5, 6.0, 5.6, iron, grain="iron", seed=9)

    # Near massive pillar legs + incandescent hooves grounded at feet_y
    bl_x = ox - 12 + stride
    fl_x = ox + 8 - stride
    c.tapered_tex(ox - 10, oy + 6, bl_x, feet_y - 2, 4.6, 3.0, iron, grain="iron", seed=10)
    c.tapered_tex(ox + 8, oy + 6, fl_x, feet_y - 2, 5.0, 3.2, iron, grain="iron", seed=11)
    c.ellipse_tex(bl_x + 0.5, feet_y - 0.5, 3.2, 2.0, lava, seed=12)
    c.ellipse_tex(fl_x + 0.8, feet_y - 0.5, 3.4, 2.0, lava, seed=13)

    # Heavy volcanic bull head + sweeping curved molten horns
    hx, hy = ox + 17.0, oy - 1.0 + head_dip
    for (x0_h, y0_h, r0_h), (x1_h, y1_h, r1_h) in [
        ((hx + 3, hy - 5, 2.6), (hx + 8, hy - 7, 2.0)),
        ((hx + 8, hy - 7, 2.0), (hx + 11, hy - 13, 0.9)),
    ]:
        c.tapered_tex(x0_h, y0_h, x1_h, y1_h, r0_h, r1_h, lava, seed=14)
    c.ellipse_tex(hx, hy, 7.4, 6.8, iron, grain="iron", seed=15)
    c.ellipse_tex(hx + 4.4, hy + 2.5, 5.0, 3.8, iron_d, grain="iron", seed=16)
    for (x0_h, y0_h, r0_h), (x1_h, y1_h, r1_h) in [
        ((hx - 2, hy - 4.5, 3.0), (hx - 6.5, hy - 7.5, 2.2)),
        ((hx - 6.5, hy - 7.5, 2.2), (hx - 5.5, hy - 14.5, 0.9)),
    ]:
        c.tapered_tex(x0_h, y0_h, x1_h, y1_h, r0_h, r1_h, lava, seed=17)

    c.add_selout_outline(outline)

    # Muscle contour separation + branching luminous magma fissures
    c.line(ox + 2, oy + 4, ox + 3, oy + 12, outline)
    fissures = [
        [(-11, -2), (-9, 0), (-7, 1), (-6, 3), (-4, 4)],
        [(0, -6), (2, -4), (4, -2), (5, 0), (7, 2), (9, 4)],
        [(4, -2), (7, -3), (10, -2), (12, 0)],
    ]
    for chain in fissures:
        for i, (vx, vy) in enumerate(chain):
            col = lava[0] if i % 2 == 0 else lava[1]
            c.put(ox + vx, oy + vy, col)
            c.put(ox + vx + 1, oy + vy, lava[2])

    # Fierce molten eyes & glowing nostrils
    c.put(hx + 2.0, hy - 1.0, lava[1])
    c.put(hx + 3.2, hy - 1.0, lava[0])
    c.put(hx + 7.0, hy + 2.0, lava[1])
    c.put(hx + 5.0, hy + 2.8, lava[2])

    if stomp_fire:
        for sx in range(8, 58, 2):
            c.put(sx, feet_y + 1, lava[0] if sx % 4 == 0 else lava[1])
            c.put(sx, feet_y + 2, lava[2])
        for fx_p, fy_p in [(14, -4), (24, -6), (48, -5), (56, -3)]:
            c.ellipse_tex(fx_p, feet_y + fy_p, 2.2, 2.8, lava, seed=20)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


MONSTER_SPECS = {
    "musgolobo": {"size": 48, "feet_y": 40, "fn": draw_musgolobo_frame, "title": "Musgolobo (Forest Wolf)"},
    "vesparco": {"size": 48, "feet_y": 39, "fn": draw_vesparco_frame, "title": "Vesparco (Forest Wasp)"},
    "cascopedra": {"size": 64, "feet_y": 54, "fn": draw_cascopedra_frame, "title": "Casco-Pedra (Forest Colossus)"},
    "cinzalamandra": {"size": 48, "feet_y": 40, "fn": draw_cinzalamandra_frame, "title": "Cinzalamandra (Fire Salamander)"},
    "escorpibrasa": {"size": 48, "feet_y": 40, "fn": draw_escorpibrasa_frame, "title": "Escorpibrasa (Fire Scorpion)"},
    "ignitauro": {"size": 64, "feet_y": 54, "fn": draw_ignitauro_frame, "title": "Ignitauro (Fire Bull Colossus)"},
}


def generate_all():
    total_sheets = 0
    for species, spec in MONSTER_SPECS.items():
        size = spec["size"]
        fn = spec["fn"]
        out_dir = os.path.join(OUT_BASE, species)
        os.makedirs(out_dir, exist_ok=True)
        print(f"Generating {spec['title']} [Variation B] ({size}x{size}) -> {os.path.relpath(out_dir, PROJECT_ROOT)}")

        for anim, nf in ANIM_FRAMES.items():
            sheet_w = size * nf
            sheet = [[(0, 0, 0, 0)] * sheet_w for _ in range(size)]
            for fi in range(nf):
                frame = fn(anim, fi, nf)
                x0 = fi * size
                for y in range(size):
                    sheet[y][x0 : x0 + size] = frame.px[y]
            write_png_rgba(os.path.join(out_dir, f"{anim}.png"), sheet_w, size, sheet)
            total_sheets += 1

        with open(os.path.join(out_dir, "README.txt"), "w", encoding="utf-8") as f:
            f.write(
                f"{spec['title']} — 2D Pixel Art Monster Sprite Pack [Variation B: Hue-Shifted Organic] "
                f"({size}x{size} per frame, feetY={spec['feet_y']})\n"
                f"Sheets: idle.png (6f), walk.png (6f), attack.png (6f), hurt.png (4f), death.png (6f)\n"
            )

    print(f"Done! Generated {len(MONSTER_SPECS)} monster packs ({total_sheets} spritesheet PNGs).")


if __name__ == "__main__":
    generate_all()
