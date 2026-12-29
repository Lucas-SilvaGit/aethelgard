#!/usr/bin/env python3
"""
Generates Variation B (Organic Hue-Shifted Pixel Art) sprite packs for:
  - Biome 3 (Water): sapomares (48x48), arraialuz (48x48), caranguejalga (64x64)
  - Biome 4 (Ice):   rapogelo (48x48), corujalgida (48x48), mamutegelo (64x64)
  - Biome 5 (Air):   linxvento (48x48), falcaotrovao (48x48), grifonuvem (64x64)
  - 5 Biome Guardian Bosses + Final Boss (80x80):
      boss_cervorion, boss_pirofenix, boss_leviacral,
      boss_crioursa, boss_zefirion, boss_nulivoro

Outputs 5 animated sheets each (idle 6f, walk 6f, attack 6f, hurt 4f, death 6f)
under public/assets/sprites/monsters/<species>/.
"""

import importlib.util
import math
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("base_gen", os.path.join(SCRIPT_DIR, "generate-monster-sprites.py"))
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)

PixelCanvas = base.PixelCanvas
hex_rgba = base.hex_rgba
write_png_rgba = base.write_png_rgba
OUT_BASE = base.OUT_BASE
ANIM_FRAMES = base.ANIM_FRAMES
PAL = dict(base.PAL)

# Extra Hue-Shifted 5-tone palettes for Water, Ice, Air & Void/Prismatic Bosses
PAL.update({
    "outline_water": hex_rgba("#0c1829"),
    "outline_ice": hex_rgba("#121a30"),
    "outline_air": hex_rgba("#1d1833"),
    "outline_void": hex_rgba("#0d081a"),
    # Water biome palettes
    "aqua": [hex_rgba("#cffafe"), hex_rgba("#22d3ee"), hex_rgba("#0891b2"), hex_rgba("#155e75"), hex_rgba("#0d3347")],
    "aqua_d": [hex_rgba("#67e8f9"), hex_rgba("#0e7490"), hex_rgba("#164e63"), hex_rgba("#113447"), hex_rgba("#091e2b")],
    "coral": [hex_rgba("#fecdd3"), hex_rgba("#fb7185"), hex_rgba("#e11d48"), hex_rgba("#9f1239"), hex_rgba("#590b24")],
    "coral_d": [hex_rgba("#fda4af"), hex_rgba("#be123c"), hex_rgba("#881337"), hex_rgba("#520d26"), hex_rgba("#2e0717")],
    "kelp": [hex_rgba("#a7f3d0"), hex_rgba("#34d399"), hex_rgba("#059669"), hex_rgba("#065f46"), hex_rgba("#05332b")],
    "shell": [hex_rgba("#f5efe0"), hex_rgba("#cbbca3"), hex_rgba("#8f8178"), hex_rgba("#57505c"), hex_rgba("#302c3b")],
    # Ice biome palettes
    "snow": [hex_rgba("#ffffff"), hex_rgba("#e0f2fe"), hex_rgba("#93c5fd"), hex_rgba("#4e76b5"), hex_rgba("#283d6e")],
    "snow_d": [hex_rgba("#dbeafe"), hex_rgba("#93c5fd"), hex_rgba("#5b82bd"), hex_rgba("#38538a"), hex_rgba("#1e2e52")],
    "glacial": [hex_rgba("#ecfeff"), hex_rgba("#67e8f9"), hex_rgba("#0284c7"), hex_rgba("#1d4ed8"), hex_rgba("#1e1b4b")],
    "ice_fur": [hex_rgba("#f8fafc"), hex_rgba("#cbd5e1"), hex_rgba("#7c91b5"), hex_rgba("#475882"), hex_rgba("#252d4f")],
    # Air biome palettes
    "cloud": [hex_rgba("#fffbeb"), hex_rgba("#fef3c7"), hex_rgba("#cbd5e1"), hex_rgba("#7c87a6"), hex_rgba("#414669")],
    "gold_air": [hex_rgba("#fefce8"), hex_rgba("#fde047"), hex_rgba("#eab308"), hex_rgba("#a16207"), hex_rgba("#57310a")],
    "storm": [hex_rgba("#f5d0fe"), hex_rgba("#a855f7"), hex_rgba("#6d28d9"), hex_rgba("#4c1d95"), hex_rgba("#240d4d")],
    "volt": [hex_rgba("#ffffff"), hex_rgba("#fef08a"), hex_rgba("#38bdf8"), hex_rgba("#0284c7"), hex_rgba("#1e3a8a")],
    # Void / Prismatic final boss
    "void": [hex_rgba("#e9d5ff"), hex_rgba("#9333ea"), hex_rgba("#581c87"), hex_rgba("#2e1065"), hex_rgba("#13062b")],
    "void_d": [hex_rgba("#c084fc"), hex_rgba("#6b21a8"), hex_rgba("#3b0764"), hex_rgba("#20063b"), hex_rgba("#0e031c")],
})


# ==============================================================================
# BIOME 3 — WATER (LAGOA ABISSAL)
# ==============================================================================
def draw_sapomares_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Giant coral-crested Goliath Toad (48x48)."""
    c = PixelCanvas(48, 48)
    outline = PAL["outline_water"]
    kelp, aqua, coral = PAL["kelp"], PAL["aqua"], PAL["coral"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hop = -abs(math.sin(phase)) * 5.0 if anim == "walk" else 0.0
    breath = math.sin(phase) * 0.9 if anim == "idle" else 0.0
    lunge = 0.0
    tongue = False
    if anim == "attack":
        p = fi / max(1, nf - 1)
        lunge = -2.0 if p < 0.25 else 4.0 if p < 0.72 else 1.0
        tongue = 0.28 <= p <= 0.72
    elif anim == "hurt":
        lunge = -3.0 if fi in (1, 2) else -1.0

    ox, oy, feet_y = 22 + lunge, 31 + hop + breath, 40

    # Far folded frog leg
    c.ellipse_tex(ox - 7, feet_y - 3 + hop * 0.6, 4.6, 3.6, PAL["aqua_d"], grain="chitin", seed=1)
    # Plump amphibious toad body + glowing throat sac
    c.ellipse_tex(ox - 2, oy, 10.5, 7.2, kelp, grain="chitin", seed=2)
    c.ellipse_tex(ox + 5, oy + 3.2, 6.2, 3.8 + abs(breath) * 0.8, aqua, grain="none", seed=3)

    # Coral reef growths sprouting on back
    for cx_c, cy_c, r_c in [(-6, -6, 2.8), (-1, -7.5, 3.2), (3, -6, 2.4)]:
        c.ellipse_tex(ox + cx_c, oy + cy_c, r_c, r_c * 1.1, coral, grain="moss", seed=int(cx_c + 20))

    # Near muscular frog hind leg + webbed front foot
    c.ellipse_tex(ox - 8, feet_y - 3 + hop * 0.5, 5.2, 4.2, kelp, grain="chitin", seed=4)
    c.ellipse_tex(ox - 9, feet_y, 3.8, 1.5, aqua, seed=5)
    c.tapered_tex(ox + 6, oy + 3, ox + 9, feet_y, 2.2, 1.5, kelp, grain="chitin", seed=6)
    c.ellipse_tex(ox + 10, feet_y, 2.6, 1.2, aqua, seed=7)

    # Broad toad head + bulging golden eyes
    hx, hy = ox + 7.5, oy - 3.5
    c.ellipse_tex(hx, hy, 5.8, 4.4, kelp, grain="chitin", seed=8)
    c.ellipse_tex(hx + 0.5, hy - 3.5, 2.6, 2.6, PAL["amber"], seed=9)
    c.ellipse_tex(hx + 4.2, hy - 3.2, 2.4, 2.4, PAL["amber"], seed=10)

    c.add_selout_outline(outline)
    c.put(hx + 1.0, hy - 3.5, outline)
    c.put(hx + 4.6, hy - 3.2, outline)
    c.put(hx + 0.4, hy - 4.2, hex_rgba("#ffffff"))
    c.put(hx + 4.0, hy - 3.9, hex_rgba("#ffffff"))

    if tongue:
        c.tapered_tex(hx + 5, hy + 1.5, hx + 15, hy + 1.0, 1.3, 2.0, coral, seed=11)
        c.ellipse_tex(hx + 15, hy + 1.0, 2.6, 2.4, aqua, seed=12)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


def draw_arraialuz_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Hovering bioluminescent Abyssal Manta Ray (48x48)."""
    c = PixelCanvas(48, 48)
    outline = PAL["outline_water"]
    aqua, aqua_d, coral = PAL["aqua"], PAL["aqua_d"], PAL["coral"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hover = math.sin(phase) * 2.6
    flap = math.sin(phase) * 4.2
    tilt = 2.5 if anim == "walk" else 0.0
    if anim == "attack":
        p = fi / max(1, nf - 1)
        tilt = -2.0 if p < 0.3 else 3.5 if p < 0.75 else 0.0
    elif anim == "hurt":
        tilt = -3.0 if fi in (1, 2) else -1.0

    ox, oy = 23 + tilt, 24 + hover

    # Long whipping bioluminescent manta tail
    c.tapered_tex(ox - 8, oy + 1, ox - 20, oy + 5 + math.sin(phase) * 2.5, 2.2, 0.7, aqua_d, grain="chitin", seed=1)
    c.put(ox - 20, oy + 5 + math.sin(phase) * 2.5, aqua[0])

    # Far undulating wing fin
    c.ellipse_tex(ox - 2, oy - 7 - flap * 0.6, 9.5, 3.8, aqua_d, grain="chitin", seed=2)
    # Sleek diamond manta torso
    c.ellipse_tex(ox + 1, oy, 10.2, 5.0, aqua, grain="chitin", seed=3)
    # Near broad wing fin undulating gracefully
    c.ellipse_tex(ox - 1, oy + 6 + flap * 0.65, 10.5, 4.2, aqua, grain="chitin", seed=4)
    # Cephalic glowing head horns
    c.tapered_tex(ox + 9, oy - 2, ox + 14, oy - 5, 1.8, 0.8, coral, seed=5)
    c.tapered_tex(ox + 9, oy + 2, ox + 14, oy + 5, 1.8, 0.8, coral, seed=6)

    c.add_selout_outline(outline)

    # Bioluminescent cyan-pink spine spots + glowing eyes
    for sx in (-4, 0, 4):
        c.put(ox + sx, oy - 1, aqua[0])
        c.put(ox + sx, oy + 1, coral[1])
    c.put(ox + 8, oy - 1.5, PAL["amber"][0])
    c.put(ox + 8, oy + 1.5, PAL["amber"][0])

    if anim == "attack" and fi in (2, 3, 4):
        bx = ox + 15 + (fi - 2) * 3.0
        c.ellipse_tex(bx, oy, 3.4, 3.4, [hex_rgba("#ffffff"), aqua[0], aqua[1], aqua[2], aqua[3]], seed=9)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), 39)
    return c


def draw_caranguejalga_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Colossal Coral-Armored Tide Crab (64x64)."""
    c = PixelCanvas(64, 64)
    outline = PAL["outline_water"]
    coral, coral_d, shell, kelp, aqua = PAL["coral"], PAL["coral_d"], PAL["shell"], PAL["kelp"], PAL["aqua"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    stride = math.sin(phase) * 3.0 if anim == "walk" else 0.0
    slam = anim == "attack" and fi in (3, 4)
    lift = -4.0 if (anim == "attack" and fi in (1, 2)) else 0.0
    hurt_dx = -3 if (anim == "hurt" and fi in (1, 2)) else 0

    ox, oy, feet_y = 30 + hurt_dx, 37 + lift, 54

    # 3 pairs of sturdy armored crab legs
    for i, lx in enumerate((-12, -4, 4)):
        st = stride if i % 2 == 0 else -stride
        c.tapered_tex(ox + lx, oy + 4, ox + lx - 3 + st, feet_y - 1, 2.8, 1.6, coral_d, grain="stone", seed=i + 1)
        c.tapered_tex(ox + lx + 3, oy + 6, ox + lx + 1 - st, feet_y, 3.0, 1.7, coral, grain="stone", seed=i + 5)

    # Massive domed coral-and-shell carapace
    c.ellipse_tex(ox - 2, oy - 2, 16.5, 11.5, coral, grain="stone", seed=10)
    c.ellipse_tex(ox - 5, oy - 8, 9.5, 6.2, shell, grain="stone", seed=11)
    # Seaweed / kelp draping across the shell
    for kx, ky, rx, ry in [(-10, -7, 4.0, 2.2), (0, -11, 4.8, 2.3), (7, -6, 3.5, 2.0)]:
        c.ellipse_tex(ox + kx, oy + ky, rx, ry, kelp, grain="moss", seed=int(kx + 30))

    # Giant armored crushing claw reaching forward-right!
    claw_y = oy + 1 + (4.0 if slam else -4.0 if lift < 0 else 0.0)
    c.tapered_tex(ox + 10, oy + 2, ox + 18, claw_y, 4.2, 5.2, coral, grain="stone", seed=15)
    c.ellipse_tex(ox + 21, claw_y - 1, 6.2, 4.8, coral, grain="stone", seed=16)
    c.ellipse_tex(ox + 22, claw_y + 3, 5.0, 2.5, coral_d, grain="stone", seed=17)
    c.clear_px(ox + 25, claw_y + 1)
    c.clear_px(ox + 26, claw_y + 1)

    # Stalked glowing crab eyes
    c.tapered_tex(ox + 6, oy - 6, ox + 8, oy - 12, 1.5, 1.8, coral, seed=18)
    c.tapered_tex(ox + 11, oy - 5, ox + 13, oy - 11, 1.5, 1.8, coral, seed=19)

    c.add_selout_outline(outline)
    c.put(ox + 8.5, oy - 12, PAL["amber"][0])
    c.put(ox + 13.5, oy - 11, PAL["amber"][0])

    if slam:
        for sx in range(8, 58, 2):
            c.put(sx, feet_y + 1, aqua[0] if sx % 4 == 0 else aqua[1])
            c.put(sx, feet_y + 2, aqua[2])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


# ==============================================================================
# BIOME 4 — ICE (PICO GLACIAL)
# ==============================================================================
def draw_rapogelo_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Agile Arctic Crystal Fox (48x48)."""
    c = PixelCanvas(48, 48)
    outline = PAL["outline_ice"]
    snow, snow_d, glacial = PAL["snow"], PAL["snow_d"], PAL["glacial"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    stride = math.sin(phase) * 3.8 if anim == "walk" else 0.0
    lunge = 4.0 if (anim == "attack" and fi in (2, 3, 4)) else (-3.0 if (anim == "hurt" and fi in (1, 2)) else 0.0)
    ox, oy, feet_y = 22 + lunge, 30 + (round(math.sin(phase) * 0.7) if anim == "idle" else 0), 40

    # Huge fluffy ice-crystal fox tail!
    wag = math.sin(phase + 0.6) * 2.5
    c.ellipse_tex(ox - 13, oy - 4 + wag, 6.2, 3.8, snow, grain="moss", seed=1)
    c.ellipse_tex(ox - 17, oy - 6 + wag, 3.5, 2.5, glacial, grain="obsidian", seed=2)

    # Far sleek legs
    c.tapered_tex(ox - 6, oy + 2, ox - 7 - stride, feet_y - 1, 1.6, 1.0, snow_d, grain="moss", seed=3)
    c.tapered_tex(ox + 5, oy + 2, ox + 5 + stride, feet_y - 1, 1.6, 1.0, snow_d, grain="moss", seed=4)

    # Sleek snowy fox body + frosty crystal ruff
    c.ellipse_tex(ox - 2, oy, 8.2, 4.4, snow, grain="moss", seed=5)
    c.ellipse_tex(ox + 5, oy - 1.2, 5.2, 4.4, snow, grain="moss", seed=6)
    c.flame_tuft(ox + 1, oy - 3, 4.5, 5.0, -1.5, glacial)
    c.flame_tuft(ox + 5, oy - 3.5, 4.2, 5.5, -1.0, glacial)

    # Near sleek legs
    c.tapered_tex(ox - 8, oy + 2, ox - 9 + stride, feet_y, 1.8, 1.1, snow, grain="moss", seed=7)
    c.tapered_tex(ox + 4, oy + 1.5, ox + 3 - stride, feet_y, 1.8, 1.1, snow, grain="moss", seed=8)

    # Pointed fox head + tall arctic ears
    hx, hy = ox + 9.5, oy - 4.5
    c.tapered_tex(hx - 2, hy - 3, hx - 4, hy - 9, 2.1, 0.7, snow_d, seed=9)
    c.tapered_tex(hx + 1, hy - 3, hx + 0.5, hy - 9.5, 2.2, 0.7, snow, seed=10)
    c.ellipse_tex(hx, hy, 4.5, 3.8, snow, grain="moss", seed=11)
    c.ellipse_tex(hx + 4.4, hy + 0.8, 3.2, 1.8, snow, seed=12)

    c.add_selout_outline(outline)
    c.put(hx + 1.8, hy - 0.5, glacial[1])
    c.put(hx + 2.8, hy - 0.5, hex_rgba("#ffffff"))
    c.put(hx + 7.0, hy + 0.4, outline)
    if anim == "attack" and fi in (2, 3, 4):
        for dy in range(-4, 5):
            c.put(hx + 8 + (2 - abs(dy) // 2), hy + dy, glacial[0] if abs(dy) <= 1 else glacial[1])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


def draw_corujalgida_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Glacial Frost Owl hovering with ice-feather wings (48x48)."""
    c = PixelCanvas(48, 48)
    outline = PAL["outline_ice"]
    snow, ice_fur, glacial, amber = PAL["snow"], PAL["ice_fur"], PAL["glacial"], PAL["amber"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hover = math.sin(phase) * 2.5
    wing_y = math.sin(phase) * 5.0
    tilt = 2.0 if anim == "walk" else (-3.0 if (anim == "hurt" and fi in (1, 2)) else 0.0)
    ox, oy = 23 + tilt, 24 + hover

    # Far glacial wing
    c.ellipse_tex(ox - 7, oy - 4 - wing_y * 0.5, 8.5, 4.0, ice_fur, grain="chitin", seed=1)
    # Plump owl torso + feathered tail
    c.tapered_tex(ox - 6, oy + 4, ox - 13, oy + 9, 3.2, 1.5, glacial, grain="obsidian", seed=2)
    c.ellipse_tex(ox, oy + 1, 6.8, 6.8, snow, grain="moss", seed=3)
    # Near sweeping frost-crystal wing
    c.ellipse_tex(ox - 4, oy - 1 + wing_y * 0.65, 9.2, 4.5, glacial, grain="obsidian", seed=4)
    # Owl head with ear tufts & sharp beak
    hx, hy = ox + 5.5, oy - 4.5
    c.ellipse_tex(hx, hy, 5.0, 4.8, snow, grain="moss", seed=5)
    c.tapered_tex(hx - 2, hy - 4, hx - 5, hy - 8.5, 1.8, 0.7, glacial, seed=6)
    c.tapered_tex(hx + 2, hy - 4, hx + 3, hy - 8.5, 1.8, 0.7, glacial, seed=7)
    c.tapered_tex(hx + 4, hy + 0.5, hx + 7.5, hy + 2.0, 1.8, 0.7, amber, seed=8)

    c.add_selout_outline(outline)
    c.put(hx + 1.5, hy - 1.0, amber[1])
    c.put(hx + 2.5, hy - 1.0, amber[0])
    if anim == "attack" and fi in (2, 3, 4):
        ix = hx + 9 + (fi - 2) * 3.0
        c.tapered_tex(ix - 3, hy + 1, ix + 4, hy + 1, 1.8, 0.6, glacial, seed=9)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), 39)
    return c


def draw_mamutegelo_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Colossal Glacier Mammoth with crystal tusks (64x64)."""
    c = PixelCanvas(64, 64)
    outline = PAL["outline_ice"]
    fur, snow, glacial = PAL["ice_fur"], PAL["snow"], PAL["glacial"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    stride = math.sin(phase) * 3.2 if anim == "walk" else 0.0
    slam = anim == "attack" and fi in (3, 4)
    lift = -3.5 if (anim == "attack" and fi in (1, 2)) else 0.0
    hurt_dx = -3 if (anim == "hurt" and fi in (1, 2)) else 0
    ox, oy, feet_y = 28 + hurt_dx, 35 + lift, 54

    # Far sturdy legs
    c.tapered_tex(ox - 10 - stride, oy + 7, ox - 11 - stride, feet_y - 1, 4.4, 3.6, PAL["snow_d"], grain="moss", seed=1)
    c.tapered_tex(ox + 8 + stride, oy + 7, ox + 9 + stride, feet_y - 1, 4.6, 3.6, PAL["snow_d"], grain="moss", seed=2)

    # Massive shaggy frost-mammoth body + glacial crystal ridge on back
    c.ellipse_tex(ox - 6, oy + 1, 12.0, 10.5, fur, grain="moss", seed=3)
    c.ellipse_tex(ox + 5, oy - 2, 12.2, 11.8, fur, grain="moss", seed=4)
    for cx_i, cy_i, fh in [(-7, -8, 7), (-1, -11, 10), (5, -10, 9), (10, -7, 6)]:
        c.flame_tuft(ox + cx_i, oy + cy_i, 4.8, fh, -1.0, glacial)

    # Near thick shaggy legs
    c.tapered_tex(ox - 10, oy + 6, ox - 11 + stride, feet_y, 4.8, 3.8, fur, grain="moss", seed=5)
    c.tapered_tex(ox + 7, oy + 6, ox + 7 - stride, feet_y, 5.2, 4.0, fur, grain="moss", seed=6)

    # Mammoth head + curving trunk + twin huge gleaming ice tusks!
    hx, hy = ox + 15.5, oy - 3.0
    c.ellipse_tex(hx, hy, 7.6, 7.6, fur, grain="moss", seed=7)
    # Trunk curling forward
    c.tapered_tex(hx + 5, hy + 2, hx + 10, hy + 11 - (4 if slam else 0), 3.0, 1.6, fur, grain="moss", seed=8)
    # Twin sweeping crystal-ice tusks
    c.tapered_tex(hx + 3, hy + 3, hx + 12, hy + 4, 2.5, 1.8, snow, grain="obsidian", seed=9)
    c.tapered_tex(hx + 12, hy + 4, hx + 16, hy - 5, 1.8, 0.8, glacial, grain="obsidian", seed=10)

    c.add_selout_outline(outline)
    c.put(hx + 2.5, hy - 1.5, glacial[0])
    c.put(hx + 3.5, hy - 1.5, hex_rgba("#ffffff"))

    if slam:
        for sx in range(8, 58, 2):
            c.put(sx, feet_y + 1, glacial[0] if sx % 4 == 0 else glacial[1])
            c.put(sx, feet_y + 2, glacial[2])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


# ==============================================================================
# BIOME 5 — AIR (SANTUÁRIO DAS NUVENS)
# ==============================================================================
def draw_linxvento_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Agile Tempest Cloud-Lynx with golden-electric mane (48x48)."""
    c = PixelCanvas(48, 48)
    outline = PAL["outline_air"]
    cloud, gold, volt = PAL["cloud"], PAL["gold_air"], PAL["volt"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    stride = math.sin(phase) * 4.0 if anim == "walk" else 0.0
    lunge = 4.5 if (anim == "attack" and fi in (2, 3, 4)) else (-3.0 if (anim == "hurt" and fi in (1, 2)) else 0.0)
    ox, oy, feet_y = 22 + lunge, 29, 40

    # Crackling wind-ribbon tail
    c.tapered_tex(ox - 9, oy - 1, ox - 18, oy - 7 + math.sin(phase) * 2.5, 2.0, 0.9, volt, seed=1)
    # Far legs
    c.tapered_tex(ox - 6, oy + 2, ox - 7 - stride, feet_y - 1, 1.7, 1.1, PAL["ice_fur"], grain="moss", seed=2)
    c.tapered_tex(ox + 5, oy + 2, ox + 5 + stride, feet_y - 1, 1.7, 1.1, PAL["ice_fur"], grain="moss", seed=3)
    # Sleek cloud-fur feline body + golden storm mane
    c.ellipse_tex(ox - 3, oy, 8.2, 4.2, cloud, grain="moss", seed=4)
    c.ellipse_tex(ox + 4, oy - 1.2, 5.6, 4.8, cloud, grain="moss", seed=5)
    c.ellipse_tex(ox + 4.5, oy - 3.5, 4.8, 3.0, gold, grain="moss", seed=6)
    # Near legs
    c.tapered_tex(ox - 8, oy + 2, ox - 9 + stride, feet_y, 1.9, 1.1, cloud, grain="moss", seed=7)
    c.tapered_tex(ox + 4, oy + 1.5, ox + 3 - stride, feet_y, 1.9, 1.1, cloud, grain="moss", seed=8)
    # Tufted lynx head
    hx, hy = ox + 9.2, oy - 4.8
    c.tapered_tex(hx - 2, hy - 3, hx - 4, hy - 8.5, 1.9, 0.7, gold, seed=9)
    c.tapered_tex(hx + 1, hy - 3, hx + 1, hy - 9.0, 2.0, 0.7, gold, seed=10)
    c.ellipse_tex(hx, hy, 4.6, 4.0, cloud, grain="moss", seed=11)
    c.ellipse_tex(hx + 3.8, hy + 0.8, 2.8, 1.8, cloud, seed=12)

    c.add_selout_outline(outline)
    c.put(hx + 1.8, hy - 0.5, volt[1])
    c.put(hx + 2.8, hy - 0.5, volt[0])
    if anim == "attack" and fi in (2, 3, 4):
        for dy in range(-5, 6):
            c.put(hx + 7 + (2 - abs(dy) // 2), hy + dy, volt[1] if dy % 2 == 0 else volt[2])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


def draw_falcaotrovao_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Hovering Thunder Falcon with golden-violet lightning wings (48x48)."""
    c = PixelCanvas(48, 48)
    outline = PAL["outline_air"]
    gold, storm, volt = PAL["gold_air"], PAL["storm"], PAL["volt"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hover = math.sin(phase) * 2.5
    flap = math.sin(phase) * 5.5
    ox, oy = 23 + (2.0 if anim == "walk" else -3.0 if (anim == "hurt" and fi in (1, 2)) else 0.0), 23 + hover

    # Far thunder wing
    c.ellipse_tex(ox - 6, oy - 5 - flap * 0.5, 9.5, 3.8, storm, grain="chitin", seed=1)
    # Tail feathers
    c.tapered_tex(ox - 6, oy + 2, ox - 16, oy + 7, 3.0, 1.2, gold, grain="chitin", seed=2)
    # Sleek falcon torso
    c.ellipse_tex(ox + 1, oy, 7.2, 4.6, gold, grain="chitin", seed=3)
    # Near sweeping lightning wing
    c.ellipse_tex(ox - 3, oy - 1 + flap * 0.65, 10.2, 4.2, volt, grain="chitin", seed=4)
    # Fierce falcon head + golden crest + hooked beak
    hx, hy = ox + 8.0, oy - 3.2
    c.ellipse_tex(hx, hy, 4.2, 3.8, gold, grain="chitin", seed=5)
    c.flame_tuft(hx - 2, hy - 3, 3.5, 5.0, -2.0, volt)
    c.tapered_tex(hx + 3, hy, hx + 7.5, hy + 2.0, 1.8, 0.7, PAL["amber"], seed=6)

    c.add_selout_outline(outline)
    c.put(hx + 1.5, hy - 0.8, volt[0])
    if anim == "attack" and fi in (2, 3, 4):
        bx = hx + 9 + (fi - 2) * 3.0
        c.ellipse_tex(bx, hy + 1, 3.2, 3.2, volt, seed=7)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), 39)
    return c


def draw_grifonuvem_frame(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Colossal Golden Cloud-Griffin (64x64)."""
    c = PixelCanvas(64, 64)
    outline = PAL["outline_air"]
    gold, cloud, volt, storm = PAL["gold_air"], PAL["cloud"], PAL["volt"], PAL["storm"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    stride = math.sin(phase) * 3.5 if anim == "walk" else 0.0
    wing_flap = math.sin(phase) * 4.5
    slam = anim == "attack" and fi in (3, 4)
    ox, oy, feet_y = 29 + (-3 if (anim == "hurt" and fi in (1, 2)) else 0), 36, 54

    # Lion tail with golden tuft
    c.tapered_tex(ox - 13, oy, ox - 22, oy - 5, 2.0, 1.0, gold, seed=1)
    c.ellipse_tex(ox - 23, oy - 6, 3.2, 2.6, volt, grain="moss", seed=2)

    # Far grand feathered wing
    c.ellipse_tex(ox - 4, oy - 13 - wing_flap * 0.5, 13.0, 6.0, cloud, grain="chitin", seed=3)

    # Far legs
    c.tapered_tex(ox - 9 - stride, oy + 6, ox - 10 - stride, feet_y - 1, 3.2, 2.0, PAL["bark_d"], seed=4)
    c.tapered_tex(ox + 7 + stride, oy + 6, ox + 8 + stride, feet_y - 1, 3.2, 2.0, PAL["amber"], seed=5)

    # Muscular lion-eagle torso
    c.ellipse_tex(ox - 6, oy + 1, 10.5, 7.6, gold, grain="moss", seed=6)
    c.ellipse_tex(ox + 5, oy - 2, 9.5, 8.8, cloud, grain="moss", seed=7)

    # Near grand golden-cloud wing!
    c.ellipse_tex(ox - 2, oy - 8 + wing_flap * 0.6, 13.5, 6.2, gold, grain="chitin", seed=8)

    # Near lion hind leg + eagle talon front leg
    c.tapered_tex(ox - 9, oy + 5, ox - 10 + stride, feet_y, 3.6, 2.2, gold, grain="moss", seed=9)
    c.tapered_tex(ox + 6, oy + 5, ox + 6 - stride, feet_y, 3.6, 2.2, PAL["amber"], grain="chitin", seed=10)

    # Majestic eagle-griffin head + hooked golden beak
    hx, hy = ox + 14.5, oy - 7.5
    c.ellipse_tex(hx, hy, 6.6, 5.8, cloud, grain="moss", seed=11)
    c.flame_tuft(hx - 2, hy - 5, 4.5, 6.0, -2.0, gold)
    c.tapered_tex(hx + 5, hy, hx + 11.5, hy + 2.5, 2.8, 0.9, PAL["amber"], seed=12)

    c.add_selout_outline(outline)
    c.put(hx + 2.5, hy - 1.2, volt[1])
    c.put(hx + 3.5, hy - 1.2, volt[0])
    if slam:
        for sx in range(8, 58, 2):
            c.put(sx, feet_y + 1, volt[0] if sx % 4 == 0 else volt[2])
            c.put(sx, feet_y + 2, storm[1])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


# ==============================================================================
# 6 GUARDIAN BOSSES & FINAL BOSS (80x80) — Imposing Elemental Titans!
# ==============================================================================
def draw_boss_cervorion(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Forest Guardian Boss (80x80): Ancient Living-Wood Great Stag with Crystal Antlers."""
    c = PixelCanvas(80, 80)
    outline = PAL["outline_forest"]
    bark, bark_d, moss, aqua = PAL["bark"], PAL["bark_d"], PAL["moss"], PAL["aqua"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    stride = math.sin(phase) * 4.5 if anim == "walk" else 0.0
    slam = anim == "attack" and fi in (3, 4)
    ox, oy, feet_y = 36 + (-3 if (anim == "hurt" and fi in (1, 2)) else 0), 46, 70

    # Far tall stag legs
    c.tapered_tex(ox - 12 - stride, oy + 6, ox - 13 - stride, feet_y - 1, 3.6, 2.2, bark_d, grain="bark", seed=1)
    c.tapered_tex(ox + 10 + stride, oy + 6, ox + 11 + stride, feet_y - 1, 3.8, 2.2, bark_d, grain="bark", seed=2)
    # Regal woody stag body + lush glowing forest-crown mane
    c.ellipse_tex(ox - 6, oy, 15.0, 10.5, bark, grain="bark", seed=3)
    c.ellipse_tex(ox + 7, oy - 3, 12.5, 11.0, bark, grain="bark", seed=4)
    for mx, my, rx, ry in [(-8, -9, 7.0, 4.0), (2, -11, 8.0, 4.5), (10, -7, 6.5, 5.0)]:
        c.ellipse_tex(ox + mx, oy + my, rx, ry, moss, grain="moss", seed=int(mx + 20))
    # Near stag legs
    c.tapered_tex(ox - 12, oy + 6, ox - 14 + stride, feet_y, 4.0, 2.4, bark, grain="bark", seed=5)
    c.tapered_tex(ox + 9, oy + 5, ox + 9 - stride, feet_y, 4.2, 2.4, bark, grain="bark", seed=6)
    # Tall proud neck + stag head + towering branching crystal-emerald antlers!
    hx, hy = ox + 18, oy - 16 + (4 if slam else 0)
    c.tapered_tex(ox + 11, oy - 6, hx - 2, hy + 2, 6.5, 4.8, bark, grain="bark", seed=7)
    c.ellipse_tex(hx, hy, 7.2, 5.8, bark, grain="bark", seed=8)
    c.ellipse_tex(hx + 6, hy + 1.5, 5.0, 3.2, bark, grain="bark", seed=9)
    # Branching crystal antlers
    for dx_a, dy_a in [(-14, -18), (-4, -22), (8, -19)]:
        c.tapered_tex(hx - 2, hy - 4, hx + dx_a, hy + dy_a, 2.6, 0.9, aqua, grain="obsidian", seed=10 + dx_a)
        c.ellipse_tex(hx + dx_a, hy + dy_a, 2.5, 2.5, moss, seed=12)

    c.add_selout_outline(outline)
    c.put(hx + 2.5, hy - 1.0, aqua[0])
    c.put(hx + 3.5, hy - 1.0, hex_rgba("#ffffff"))
    if slam:
        for sx in range(10, 70, 2):
            c.put(sx, feet_y + 1, moss[0] if sx % 4 == 0 else aqua[1])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


def draw_boss_pirofenix(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Fire Guardian Boss (80x80): Molten Magma Phoenix-Eagle."""
    c = PixelCanvas(80, 80)
    outline = PAL["outline_fire"]
    lava, iron, gold = PAL["lava"], PAL["iron"], PAL["gold_air"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hover = math.sin(phase) * 3.5
    flap = math.sin(phase) * 7.0
    ox, oy = 38 + (-3 if (anim == "hurt" and fi in (1, 2)) else 0), 40 + hover

    # Blazing phoenix tail streamers
    for ty in (-6, 0, 6):
        c.tapered_tex(ox - 10, oy + 4, ox - 30, oy + 12 + ty + math.sin(phase + ty) * 3, 3.2, 1.0, lava, seed=1 + ty)
    # Far giant flame wing
    c.ellipse_tex(ox - 8, oy - 12 - flap * 0.6, 18.0, 7.5, lava, grain="chitin", seed=4)
    # Armored volcanic chest + fiery feathers
    c.ellipse_tex(ox + 2, oy + 1, 13.0, 9.5, iron, grain="iron", seed=5)
    c.ellipse_tex(ox + 3, oy - 2, 10.5, 6.5, lava, grain="chitin", seed=6)
    # Near giant phoenix wing!
    c.ellipse_tex(ox - 4, oy - 3 + flap * 0.7, 19.5, 8.0, gold, grain="chitin", seed=7)
    for fx in (-14, -8, -2, 4):
        c.flame_tuft(ox + fx, oy - 6 + flap * 0.4, 5.0, 9.0, -3.0, lava)
    # Regal crowned eagle head
    hx, hy = ox + 14, oy - 8
    c.ellipse_tex(hx, hy, 7.2, 6.5, lava, grain="chitin", seed=8)
    c.flame_tuft(hx - 2, hy - 5, 6.0, 10.0, -3.0, lava)
    c.tapered_tex(hx + 5, hy, hx + 13, hy + 3, 3.2, 1.0, gold, seed=9)

    c.add_selout_outline(outline)
    c.put(hx + 3, hy - 1.5, hex_rgba("#ffffff"))
    if anim == "attack" and fi in (2, 3, 4):
        c.ellipse_tex(hx + 16, hy + 2, 6.0, 5.5, lava, seed=12)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), 68)
    return c


def draw_boss_leviacral(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Water Guardian Boss (80x80): Bioluminescent Crystal Kraken-Octopus."""
    c = PixelCanvas(80, 80)
    outline = PAL["outline_water"]
    aqua, coral, obsidian = PAL["aqua"], PAL["coral"], PAL["obsidian"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    bob = math.sin(phase) * 2.0
    slam = anim == "attack" and fi in (3, 4)
    ox, oy, feet_y = 40 + (-3 if (anim == "hurt" and fi in (1, 2)) else 0), 42 + bob, 70

    # 6 writhing kraken tentacles sweeping out to the ground
    for i, tx in enumerate((-24, -15, -6, 6, 15, 24)):
        wave = math.sin(phase + i * 1.1) * 4.0
        c.tapered_tex(ox + tx * 0.45, oy + 8, ox + tx + wave, feet_y - (4 if slam else 1), 4.8, 1.8, obsidian if i % 2 == 0 else aqua, grain="chitin", seed=i + 1)
    # Huge domed bioluminescent kraken mantle + coral crown
    c.ellipse_tex(ox, oy - 6, 18.0, 17.0, obsidian, grain="obsidian", seed=10)
    c.ellipse_tex(ox, oy - 12, 13.0, 10.0, aqua, grain="chitin", seed=11)
    for cx_c in (-12, 0, 12):
        c.flame_tuft(ox + cx_c, oy - 16, 6.0, 10.0, cx_c * 0.15, coral)

    c.add_selout_outline(outline)
    # Glowing fierce twin abyssal eyes
    c.ellipse_tex(ox - 6, oy + 2, 3.2, 2.2, PAL["amber"], seed=14)
    c.ellipse_tex(ox + 6, oy + 2, 3.2, 2.2, PAL["amber"], seed=15)
    c.put(ox - 5, oy + 2, hex_rgba("#ffffff"))
    c.put(ox + 7, oy + 2, hex_rgba("#ffffff"))
    if slam:
        for sx in range(10, 70, 2):
            c.put(sx, feet_y + 1, aqua[0] if sx % 4 == 0 else coral[1])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


def draw_boss_crioursa(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Ice Guardian Boss (80x80): Colossal Glacial-Armored Polar Bear Matriarch."""
    c = PixelCanvas(80, 80)
    outline = PAL["outline_ice"]
    snow, fur, glacial = PAL["snow"], PAL["ice_fur"], PAL["glacial"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    stride = math.sin(phase) * 4.0 if anim == "walk" else 0.0
    slam = anim == "attack" and fi in (3, 4)
    ox, oy, feet_y = 36 + (-3 if (anim == "hurt" and fi in (1, 2)) else 0), 46, 70

    # Far massive bear legs
    c.tapered_tex(ox - 13 - stride, oy + 7, ox - 14 - stride, feet_y - 1, 5.5, 4.2, PAL["snow_d"], grain="moss", seed=1)
    c.tapered_tex(ox + 11 + stride, oy + 7, ox + 12 + stride, feet_y - 1, 5.8, 4.2, PAL["snow_d"], grain="moss", seed=2)
    # Huge hunched polar bear torso + crystalline glacial shoulder armor
    c.ellipse_tex(ox - 7, oy + 1, 15.0, 13.0, snow, grain="moss", seed=3)
    c.ellipse_tex(ox + 8, oy - 3, 15.0, 14.2, snow, grain="moss", seed=4)
    for gx, gy, gh in [(-6, -11, 10), (2, -14, 13), (10, -12, 11)]:
        c.flame_tuft(ox + gx, oy + gy, 6.2, gh, -1.5, glacial)
    # Near huge legs + ice claws
    c.tapered_tex(ox - 12, oy + 7, ox - 14 + stride, feet_y, 6.0, 4.5, snow, grain="moss", seed=5)
    c.tapered_tex(ox + 10, oy + 6, ox + 10 - stride, feet_y, 6.4, 4.6, snow, grain="moss", seed=6)
    # Bear head + frosted crown + roaring jaw
    hx, hy = ox + 21, oy - 4 + (3 if slam else 0)
    c.ellipse_tex(hx, hy, 8.8, 7.6, snow, grain="moss", seed=7)
    c.ellipse_tex(hx + 6, hy + 2, 5.8, 4.2, fur, grain="moss", seed=8)
    c.ellipse_tex(hx - 4, hy - 7, 3.0, 3.0, snow, seed=9)

    c.add_selout_outline(outline)
    c.put(hx + 3, hy - 1.5, glacial[1])
    c.put(hx + 4, hy - 1.5, hex_rgba("#ffffff"))
    if slam:
        for sx in range(10, 70, 2):
            c.put(sx, feet_y + 1, glacial[0] if sx % 4 == 0 else snow[0])

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), feet_y)
    return c


def draw_boss_zefirion(anim: str, fi: int, nf: int) -> PixelCanvas:
    """Air Guardian Boss (80x80): Celestial Storm Condor-King."""
    c = PixelCanvas(80, 80)
    outline = PAL["outline_air"]
    gold, cloud, volt, storm = PAL["gold_air"], PAL["cloud"], PAL["volt"], PAL["storm"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hover = math.sin(phase) * 3.5
    flap = math.sin(phase) * 7.5
    ox, oy = 38 + (-3 if (anim == "hurt" and fi in (1, 2)) else 0), 40 + hover

    # Far celestial wing
    c.ellipse_tex(ox - 8, oy - 12 - flap * 0.55, 20.0, 7.8, cloud, grain="chitin", seed=1)
    # Sweeping storm tail
    c.tapered_tex(ox - 10, oy + 4, ox - 28, oy + 14, 5.0, 1.5, storm, grain="chitin", seed=2)
    # Armored golden celestial breastplate & torso
    c.ellipse_tex(ox + 2, oy + 1, 13.5, 10.0, gold, grain="chitin", seed=3)
    # Near grand lightning-edged wing!
    c.ellipse_tex(ox - 3, oy - 2 + flap * 0.7, 21.0, 8.2, volt, grain="chitin", seed=4)
    # Crowned condor head + electric halo
    hx, hy = ox + 15, oy - 9
    c.ellipse_tex(hx, hy, 7.4, 6.8, cloud, grain="moss", seed=5)
    c.flame_tuft(hx - 1, hy - 6, 6.5, 10.0, -2.0, gold)
    c.tapered_tex(hx + 5, hy, hx + 13, hy + 3, 3.4, 1.0, gold, seed=6)

    c.add_selout_outline(outline)
    c.put(hx + 3, hy - 1.5, volt[0])
    if anim == "attack" and fi in (2, 3, 4):
        c.ellipse_tex(hx + 16, hy + 2, 6.0, 5.5, volt, seed=8)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.52)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), 68)
    return c


def draw_boss_nulivoro(anim: str, fi: int, nf: int) -> PixelCanvas:
    """FINAL BOSS (80x80): Nulívoro — The Prismatic Echo of the Fracture orbiting 5 Elemental Orbs!"""
    c = PixelCanvas(80, 80)
    outline = PAL["outline_void"]
    void, void_d, volt = PAL["void"], PAL["void_d"], PAL["volt"]
    t = fi / max(1, nf)
    phase = t * math.pi * 2
    hover = math.sin(phase) * 3.5
    ox, oy = 40 + (-3 if (anim == "hurt" and fi in (1, 2)) else 0), 40 + hover

    # Fractured floating crystalline wings radiating from the rift core
    wing_spread = 4.0 if (anim == "attack" and fi in (2, 3, 4)) else 0.0
    for side in (-1, 1):
        c.tapered_tex(ox + side * 8, oy - 4, ox + side * (28 + wing_spread), oy - 18, 5.5, 1.5, void, grain="obsidian", seed=2 + side)
        c.tapered_tex(ox + side * 8, oy + 4, ox + side * (25 + wing_spread), oy + 14, 4.5, 1.3, void_d, grain="obsidian", seed=5 + side)

    # Floating obsidian-void robe & armored core torso
    c.tapered_tex(ox, oy + 6, ox, oy + 24, 11.5, 3.0, void_d, grain="obsidian", seed=8)
    c.ellipse_tex(ox, oy - 2, 13.5, 14.5, void, grain="obsidian", seed=9)
    # Prismatic glowing heart fissure inside chest
    c.ellipse_tex(ox, oy - 1, 5.5, 7.5, volt, seed=10)
    # Crowned void visage floating above shoulders
    c.ellipse_tex(ox, oy - 18, 8.5, 8.0, void_d, grain="obsidian", seed=11)
    for cx_h in (-7, 0, 7):
        c.flame_tuft(ox + cx_h, oy - 22, 4.5, 9.0, cx_h * 0.25, void)

    c.add_selout_outline(outline)

    # 3 burning prismatic eyes
    c.put(ox - 3, oy - 18, hex_rgba("#ffffff"))
    c.put(ox + 3, oy - 18, hex_rgba("#ffffff"))
    c.put(ox, oy - 21, PAL["amber"][0])

    # 5 ORBITING ELEMENTAL CRYSTAL ORBS (Forest, Fire, Water, Ice, Air!)
    orb_colors = [
        PAL["moss"][1],
        PAL["lava"][2],
        PAL["aqua"][1],
        PAL["glacial"][0],
        PAL["gold_air"][1],
    ]
    for i, ocol in enumerate(orb_colors):
        ang = phase + (i * math.pi * 2 / 5)
        orb_x = ox + math.cos(ang) * (24 + wing_spread * 0.6)
        orb_y = oy - 2 + math.sin(ang) * 14
        c.ellipse_tex(orb_x, orb_y, 3.2, 3.2, [hex_rgba("#ffffff"), ocol, ocol, outline, outline], seed=20 + i)

    if anim == "hurt" and fi in (1, 2):
        c.apply_hurt_tint(0.55)
    elif anim == "death":
        c.flatten_for_death(fi / max(1, nf - 1), 68)
    return c


NEW_SPECS = {
    "sapomares": {"size": 48, "feet_y": 40, "fn": draw_sapomares_frame, "title": "Sapomares (Water Toad)"},
    "arraialuz": {"size": 48, "feet_y": 39, "fn": draw_arraialuz_frame, "title": "Arraialuz (Water Manta)"},
    "caranguejalga": {"size": 64, "feet_y": 54, "fn": draw_caranguejalga_frame, "title": "Caranguejalga (Water Crab)"},
    "rapogelo": {"size": 48, "feet_y": 40, "fn": draw_rapogelo_frame, "title": "Rapogelo (Ice Fox)"},
    "corujalgida": {"size": 48, "feet_y": 39, "fn": draw_corujalgida_frame, "title": "Corujalgida (Ice Owl)"},
    "mamutegelo": {"size": 64, "feet_y": 54, "fn": draw_mamutegelo_frame, "title": "Mamutegelo (Ice Mammoth)"},
    "linxvento": {"size": 48, "feet_y": 40, "fn": draw_linxvento_frame, "title": "Linxvento (Air Lynx)"},
    "falcaotrovao": {"size": 48, "feet_y": 39, "fn": draw_falcaotrovao_frame, "title": "Falcaotrovao (Air Falcon)"},
    "grifonuvem": {"size": 64, "feet_y": 54, "fn": draw_grifonuvem_frame, "title": "Grifonuvem (Air Griffin)"},
    "boss_cervorion": {"size": 80, "feet_y": 70, "fn": draw_boss_cervorion, "title": "Boss Cervorion (Forest Guardian)"},
    "boss_pirofenix": {"size": 80, "feet_y": 68, "fn": draw_boss_pirofenix, "title": "Boss Pirofenix (Fire Guardian)"},
    "boss_leviacral": {"size": 80, "feet_y": 70, "fn": draw_boss_leviacral, "title": "Boss Leviacral (Water Guardian)"},
    "boss_crioursa": {"size": 80, "feet_y": 70, "fn": draw_boss_crioursa, "title": "Boss Crioursa (Ice Guardian)"},
    "boss_zefirion": {"size": 80, "feet_y": 68, "fn": draw_boss_zefirion, "title": "Boss Zefirion (Air Guardian)"},
    "boss_nulivoro": {"size": 80, "feet_y": 68, "fn": draw_boss_nulivoro, "title": "Final Boss Nulivoro (Echo of the Fracture)"},
}


def generate_all():
    total = 0
    for species, sp in NEW_SPECS.items():
        sz = sp["size"]
        out_dir = os.path.join(OUT_BASE, species)
        os.makedirs(out_dir, exist_ok=True)
        print(f"Generating {sp['title']} ({sz}x{sz}) -> public/assets/sprites/monsters/{species}")
        for anim, nf in ANIM_FRAMES.items():
            sheet_w = sz * nf
            sheet = [[(0, 0, 0, 0)] * sheet_w for _ in range(sz)]
            for fi in range(nf):
                frame = sp["fn"](anim, fi, nf)
                x0 = fi * sz
                for y in range(sz):
                    sheet[y][x0 : x0 + sz] = frame.px[y]
            write_png_rgba(os.path.join(out_dir, f"{anim}.png"), sheet_w, sz, sheet)
            total += 1
    print(f"Done! Generated {len(NEW_SPECS)} new monster & boss packs ({total} PNGs).")


if __name__ == "__main__":
    generate_all()
