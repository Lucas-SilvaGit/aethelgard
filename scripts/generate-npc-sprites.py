#!/usr/bin/env python3
"""
Generates animated 48x48 (4-frame idle.png) Variation B pixel-art NPC spritesheets
for all 10 biome Guardians & Merchants across Aethelgard:
  Forest: elder (Ancião Eldrin), merchant (Lyra)
  Fire:   smith (Ferreiro Vulcano), fire_merchant (Kaelith)
  Water:  water_guardian (Guardiã Marina), water_merchant (Corália)
  Ice:    ice_guardian (Guardião Bjorn), ice_merchant (Freya)
  Air:    air_guardian (Oráculo Serafina), air_merchant (Aether)

Outputs to public/assets/sprites/npcs/<key>/idle.png (192x48, feetY=42, anchorX=24).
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
PROJECT_ROOT = base.PROJECT_ROOT
NPC_OUT = os.path.join(PROJECT_ROOT, "public", "assets", "sprites", "npcs")

SKIN = [hex_rgba("#fde2c4"), hex_rgba("#f6ca9f"), hex_rgba("#e69c69"), hex_rgba("#bf6f4a"), hex_rgba("#8c4a32")]
OUTLINE = hex_rgba("#161224")

NPC_STYLES = {
    "elder": {
        "robe": [hex_rgba("#86efac"), hex_rgba("#34a86e"), hex_rgba("#1f6e4b"), hex_rgba("#124535"), hex_rgba("#0b2924")],
        "trim": [hex_rgba("#fef08a"), hex_rgba("#eab308"), hex_rgba("#a16207"), hex_rgba("#6b3c0b"), hex_rgba("#3d1f06")],
        "hat": "hood",
        "hair": [hex_rgba("#ffffff"), hex_rgba("#e2e8f0"), hex_rgba("#94a3b8"), hex_rgba("#64748b"), hex_rgba("#334155")],
        "beard": True,
        "prop": "staff",
        "orb": hex_rgba("#67e8f9"),
    },
    "merchant": {
        "robe": [hex_rgba("#fda4af"), hex_rgba("#e11d48"), hex_rgba("#9f1239"), hex_rgba("#66102d"), hex_rgba("#380a1c")],
        "trim": [hex_rgba("#fef08a"), hex_rgba("#f59e0b"), hex_rgba("#b45309"), hex_rgba("#78350f"), hex_rgba("#451a03")],
        "hat": "beret",
        "hair": [hex_rgba("#fcd34d"), hex_rgba("#b45309"), hex_rgba("#78350f"), hex_rgba("#451a03"), hex_rgba("#291003")],
        "beard": False,
        "prop": "pack",
        "orb": hex_rgba("#fde047"),
    },
    "smith": {
        "robe": [hex_rgba("#a8a29e"), hex_rgba("#78716c"), hex_rgba("#44403c"), hex_rgba("#292524"), hex_rgba("#171413")],
        "trim": [hex_rgba("#fed7aa"), hex_rgba("#f97316"), hex_rgba("#c2410c"), hex_rgba("#7c2d12"), hex_rgba("#431407")],
        "hat": "bandana",
        "hair": [hex_rgba("#71717a"), hex_rgba("#52525b"), hex_rgba("#3f3f46"), hex_rgba("#27272a"), hex_rgba("#18181b")],
        "beard": True,
        "prop": "hammer",
        "orb": hex_rgba("#fb923c"),
    },
    "fire_merchant": {
        "robe": [hex_rgba("#c084fc"), hex_rgba("#7e22ce"), hex_rgba("#581c87"), hex_rgba("#3b0764"), hex_rgba("#20063b")],
        "trim": [hex_rgba("#fde047"), hex_rgba("#f97316"), hex_rgba("#c2410c"), hex_rgba("#7c2d12"), hex_rgba("#431407")],
        "hat": "hood",
        "hair": [hex_rgba("#fed7aa"), hex_rgba("#fb923c"), hex_rgba("#c2410c"), hex_rgba("#7c2d12"), hex_rgba("#431407")],
        "beard": False,
        "prop": "lantern",
        "orb": hex_rgba("#fde047"),
    },
    "water_guardian": {
        "robe": [hex_rgba("#a5f3fc"), hex_rgba("#06b6d4"), hex_rgba("#0e7490"), hex_rgba("#164e63"), hex_rgba("#0c2f40")],
        "trim": [hex_rgba("#fecdd3"), hex_rgba("#fb7185"), hex_rgba("#e11d48"), hex_rgba("#9f1239"), hex_rgba("#590b24")],
        "hat": "circlet",
        "hair": [hex_rgba("#cffafe"), hex_rgba("#38bdf8"), hex_rgba("#0284c7"), hex_rgba("#075985"), hex_rgba("#0c3354")],
        "beard": False,
        "prop": "staff",
        "orb": hex_rgba("#22d3ee"),
    },
    "water_merchant": {
        "robe": [hex_rgba("#fecdd3"), hex_rgba("#fb7185"), hex_rgba("#be123c"), hex_rgba("#881337"), hex_rgba("#4c0519")],
        "trim": [hex_rgba("#a5f3fc"), hex_rgba("#22d3ee"), hex_rgba("#0891b2"), hex_rgba("#155e75"), hex_rgba("#0d3347")],
        "hat": "beret",
        "hair": [hex_rgba("#fde68a"), hex_rgba("#eab308"), hex_rgba("#a16207"), hex_rgba("#6b3c0b"), hex_rgba("#3d1f06")],
        "beard": False,
        "prop": "pack",
        "orb": hex_rgba("#67e8f9"),
    },
    "ice_guardian": {
        "robe": [hex_rgba("#f8fafc"), hex_rgba("#bfdbfe"), hex_rgba("#3b82f6"), hex_rgba("#1d4ed8"), hex_rgba("#1e2959")],
        "trim": [hex_rgba("#ffffff"), hex_rgba("#e2e8f0"), hex_rgba("#94a3b8"), hex_rgba("#64748b"), hex_rgba("#334155")],
        "hat": "hood",
        "hair": [hex_rgba("#ffffff"), hex_rgba("#e2e8f0"), hex_rgba("#cbd5e1"), hex_rgba("#94a3b8"), hex_rgba("#475569")],
        "beard": True,
        "prop": "staff",
        "orb": hex_rgba("#e0f2fe"),
    },
    "ice_merchant": {
        "robe": [hex_rgba("#e0e7ff"), hex_rgba("#818cf8"), hex_rgba("#4f46e5"), hex_rgba("#312e81"), hex_rgba("#1e1b4b")],
        "trim": [hex_rgba("#ffffff"), hex_rgba("#bae6fd"), hex_rgba("#38bdf8"), hex_rgba("#0369a1"), hex_rgba("#0c3b61")],
        "hat": "beret",
        "hair": [hex_rgba("#fef08a"), hex_rgba("#facc15"), hex_rgba("#ca8a04"), hex_rgba("#854d0e"), hex_rgba("#422006")],
        "beard": False,
        "prop": "lantern",
        "orb": hex_rgba("#7dd3fc"),
    },
    "air_guardian": {
        "robe": [hex_rgba("#ffffff"), hex_rgba("#fef9c3"), hex_rgba("#e2dcc8"), hex_rgba("#94a3b8"), hex_rgba("#475569")],
        "trim": [hex_rgba("#fefce8"), hex_rgba("#fde047"), hex_rgba("#eab308"), hex_rgba("#a16207"), hex_rgba("#57310a")],
        "hat": "circlet",
        "hair": [hex_rgba("#f5d0fe"), hex_rgba("#d8b4fe"), hex_rgba("#a855f7"), hex_rgba("#6b21a8"), hex_rgba("#3b0764")],
        "beard": False,
        "prop": "staff",
        "orb": hex_rgba("#fef08a"),
    },
    "air_merchant": {
        "robe": [hex_rgba("#fde68a"), hex_rgba("#f59e0b"), hex_rgba("#b45309"), hex_rgba("#78350f"), hex_rgba("#451a03")],
        "trim": [hex_rgba("#e0f2fe"), hex_rgba("#38bdf8"), hex_rgba("#0284c7"), hex_rgba("#075985"), hex_rgba("#0c3354")],
        "hat": "beret",
        "hair": [hex_rgba("#f8fafc"), hex_rgba("#cbd5e1"), hex_rgba("#64748b"), hex_rgba("#334155"), hex_rgba("#1e293b")],
        "beard": False,
        "prop": "lantern",
        "orb": hex_rgba("#38bdf8"),
    },
}


def draw_npc_frame(key: str, fi: int) -> PixelCanvas:
    st = NPC_STYLES[key]
    c = PixelCanvas(48, 48)
    breath = 1 if fi in (1, 2) else 0
    cx = 23
    feet_y = 42

    # Boots
    c.ellipse_tex(cx - 4, feet_y - 1, 2.5, 1.8, base.PAL["bark_d"], seed=1)
    c.ellipse_tex(cx + 4, feet_y - 1, 2.5, 1.8, base.PAL["bark_d"], seed=2)

    # Flowing cloak/robe torso
    c.ellipse_tex(cx, 33 + breath * 0.5, 8.2, 9.2, st["robe"], grain="moss", seed=3)
    c.ellipse_tex(cx, 27 + breath, 7.6, 5.2, st["robe"], grain="moss", seed=4)
    # Trim sash / belt
    c.ellipse_tex(cx, 31 + breath * 0.5, 7.4, 1.8, st["trim"], seed=5)
    c.ellipse_tex(cx, 24 + breath, 5.5, 1.8, st["trim"], seed=6)

    # Head & face
    hy = 17 + breath
    c.ellipse_tex(cx, hy, 5.6, 5.4, SKIN, seed=7)

    # Hair / Beard / Headgear
    if st["beard"]:
        c.ellipse_tex(cx, hy + 4.5, 4.6, 4.2, st["hair"], grain="moss", seed=8)
    else:
        c.ellipse_tex(cx - 5, hy + 1, 2.5, 4.2, st["hair"], grain="moss", seed=8)
        c.ellipse_tex(cx + 5, hy + 1, 2.5, 4.2, st["hair"], grain="moss", seed=9)

    if st["hat"] == "hood":
        c.ellipse_tex(cx, hy - 3.5, 6.6, 4.5, st["robe"], grain="moss", seed=10)
    elif st["hat"] == "beret":
        c.ellipse_tex(cx - 1, hy - 4.5, 7.2, 3.2, st["trim"], grain="moss", seed=10)
        c.ellipse_tex(cx, hy - 2.5, 6.2, 1.8, st["robe"], seed=11)
    elif st["hat"] == "bandana":
        c.ellipse_tex(cx, hy - 3.8, 6.0, 2.6, st["trim"], seed=10)
    elif st["hat"] == "circlet":
        c.ellipse_tex(cx, hy - 3.5, 6.0, 3.8, st["hair"], grain="moss", seed=10)
        c.ellipse_tex(cx, hy - 2.2, 5.8, 1.2, st["trim"], seed=11)

    # Held prop on right side (staff / hammer / lantern / pack)
    px = cx + 10
    if st["prop"] == "staff":
        c.tapered_tex(px, 14 + breath, px, feet_y - 1, 1.4, 1.4, base.PAL["bark"], seed=12)
        c.ellipse_tex(px, 12 + breath - (fi % 2), 3.0, 3.0, [hex_rgba("#ffffff"), st["orb"], st["orb"], OUTLINE, OUTLINE], seed=13)
    elif st["prop"] == "hammer":
        c.tapered_tex(px, 18 + breath, px, feet_y - 4, 1.5, 1.5, base.PAL["bark"], seed=12)
        c.ellipse_tex(px, 17 + breath, 4.2, 2.8, base.PAL["iron"], grain="iron", seed=13)
    elif st["prop"] == "lantern":
        c.tapered_tex(px, 22 + breath, px, 29 + breath, 1.2, 1.2, base.PAL["bark_d"], seed=12)
        c.ellipse_tex(px, 31 + breath, 3.0, 3.4, [hex_rgba("#ffffff"), st["orb"], st["trim"][1], OUTLINE, OUTLINE], seed=13)
    elif st["prop"] == "pack":
        c.ellipse_tex(cx - 8, 30 + breath, 4.0, 5.0, base.PAL["bark"], grain="bark", seed=12)
        c.ellipse_tex(px - 1, 29 + breath, 2.8, 2.8, st["trim"], seed=13)

    c.add_selout_outline(OUTLINE)

    # Crisp expressive pixel eyes
    c.put(cx - 2, hy, OUTLINE)
    c.put(cx + 2, hy, OUTLINE)
    c.put(cx - 2, hy - 1, hex_rgba("#38bdf8") if "water" in key or "ice" in key else OUTLINE)
    c.put(cx + 2, hy - 1, hex_rgba("#38bdf8") if "water" in key or "ice" in key else OUTLINE)
    return c


def generate_all():
    for key in NPC_STYLES:
        nf = 4
        sheet = [[(0, 0, 0, 0)] * (48 * nf) for _ in range(48)]
        for fi in range(nf):
            fr = draw_npc_frame(key, fi)
            x0 = fi * 48
            for y in range(48):
                sheet[y][x0 : x0 + 48] = fr.px[y]
        out_path = os.path.join(NPC_OUT, key, "idle.png")
        write_png_rgba(out_path, 48 * nf, 48, sheet)
    print(f"Done! Generated {len(NPC_STYLES)} animated NPC spritesheets.")


if __name__ == "__main__":
    generate_all()
