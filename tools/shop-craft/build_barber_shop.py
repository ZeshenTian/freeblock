#!/usr/bin/env python3
"""Procedural Blender 5.3 World Craft Builder for Barber Shop (mod_barber_shop.glb).

Net interior: 8.0m W x 7.5m D x 3.5m H (X in [-4.0, +4.0], Y in [0, 3.5], Z in [-7.5, 0.0]).
Runs in two modes:
  1. System Python texture generation: `python3 build_barber_shop.py --gen-textures <out_dir>`
  2. Blender 5.3 scene build & export: `blender --background --python tools/shop-craft/build_barber_shop.py`
"""

import math
import os
import random
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)


# =============================================================================
# PART 1: SYSTEM PYTHON PBR TEXTURE GENERATOR (numpy + Pillow + tex_gen)
# =============================================================================

def generate_all_textures(tex_dir: str):
    """Generate all Barber Shop PBR triplets and bespoke artwork textures."""
    import tex_gen as tg

    os.makedirs(tex_dir, exist_ok=True)

    # 1. Dark weathered urban NYC brownstone brick for exterior facade & piers
    _gen_aged_brick(
        tex_dir, "brick_ext",
        base_rgb=(76, 46, 38), mortar_rgb=(46, 42, 40),
        rows=16, cols=8, grime=0.34, size=512, seed=201,
    )

    # 2. Deep heritage forest-green painted wood for storefront bulkheads, mullions & cornice
    _gen_painted_wood(
        tex_dir, "wood_green_storefront",
        base_rgb=(18, 48, 36), rough_base=0.46, size=512, seed=207,
    )

    # 3. Rich varnished dark antique mahogany for backbar, wainscoting, rear door & apothecary cabinets
    _gen_mahogany_wood(
        tex_dir, "wood_mahogany",
        base_rgb=(50, 25, 15), rough_base=0.38, size=512, seed=211,
    )
    _gen_mahogany_wood(
        tex_dir, "wood_walnut",
        base_rgb=(46, 26, 16), rough_base=0.42, size=256, seed=217,
    )

    # 4. Aged warm mottled vintage cream-ochre plaster (smooth Venetian wash, no harsh contour lines)
    _gen_aged_mottled_plaster(
        tex_dir, "plaster_aged",
        base_rgb=(206, 188, 156), size=512, seed=223,
    )

    # 5. Classic slightly worn black-and-white ceramic/marble checkerboard floor tile
    _gen_worn_checker_tile(
        tex_dir, "floor_checker",
        size=512, seed=229,
    )

    # 6. Cream antique pressed-tin coffered ceiling with stamped Victorian rosette motifs
    _gen_victorian_pressed_tin(
        tex_dir, "ceiling_tin",
        base_rgb=(224, 214, 194), size=512, seed=233,
    )

    # 7. Veined white Carrara marble countertop
    _gen_white_marble(
        tex_dir, "marble_white",
        size=512, seed=239,
    )

    # 8. Deep burgundy oxblood-red tufted & smooth leather (for vintage chrome barber chairs)
    tg.gen_leather(
        tex_dir, "leather_oxblood_tufted",
        base_rgb=(88, 20, 20), tufted=True, rough_base=0.42, size=512, seed=241,
    )
    tg.gen_leather(
        tex_dir, "leather_oxblood_smooth",
        base_rgb=(94, 22, 20), tufted=False, rough_base=0.40, size=256, seed=247,
    )

    # 9. Deep antique oxblood-chestnut tufted & smooth leather (for Chesterfield sofa & club armchair)
    tg.gen_leather(
        tex_dir, "leather_chestnut_tufted",
        base_rgb=(78, 28, 16), tufted=True, rough_base=0.45, size=512, seed=251,
    )
    tg.gen_leather(
        tex_dir, "leather_chestnut_smooth",
        base_rgb=(84, 32, 18), tufted=False, rough_base=0.44, size=256, seed=257,
    )

    # 10. Architectural & vintage barber hardware metals + warm luminous antique beveled mirror
    tg.gen_metal(tex_dir, "metal_chrome", base_rgb=(224, 228, 232), metallic=0.96, rough_base=0.14, brushed=False, size=256, seed=263)
    tg.gen_metal(tex_dir, "metal_brass", base_rgb=(212, 168, 82), metallic=0.92, rough_base=0.22, brushed=False, size=256, seed=269)
    _gen_antique_mirror(tex_dir, "metal_mirror", size=256, seed=271)
    tg.gen_metal(tex_dir, "metal_dark_iron", base_rgb=(28, 30, 34), metallic=0.35, rough_base=0.55, brushed=False, size=256, seed=277)

    # 11. Glazed white porcelain sink, woven white terry hot towels, stone coping, concrete curb
    tg.gen_plaster_or_concrete(tex_dir, "ceramic_white", base_rgb=(238, 236, 232), rough_base=0.15, grime=0.04, size=256, seed=281)
    _gen_terry_towel(tex_dir, "towel_white", base_rgb=(234, 229, 220), size=256, seed=283)
    tg.gen_plaster_or_concrete(tex_dir, "stone_coping", base_rgb=(132, 130, 126), rough_base=0.84, grime=0.22, size=256, seed=293)
    tg.gen_plaster_or_concrete(tex_dir, "concrete_curb", base_rgb=(50, 52, 56), rough_base=0.86, grime=0.24, size=256, seed=307)

    # 12. Counter & apothecary props: Barbicide cobalt blue liquid + label, rich dark glass tonic bottles
    _gen_barbicide_texture(tex_dir, "barbicide_blue", size=256)
    _gen_tonic_bottle_texture(tex_dir, "bottle_amber", base_rgb=(92, 42, 12), label_rgb=(224, 206, 172), size=256, seed=311)
    _gen_tonic_bottle_texture(tex_dir, "bottle_emerald", base_rgb=(20, 68, 46), label_rgb=(226, 214, 186), size=256, seed=313)
    _gen_tonic_bottle_texture(tex_dir, "bottle_clear_tonic", base_rgb=(138, 108, 66), label_rgb=(234, 222, 196), size=256, seed=317)

    # 13. Bespoke in-world graphics: wall clock, magazines, 5 framed vintage sepia grooming prints
    _gen_vintage_clock(tex_dir, "clock_face", size=256)
    _gen_magazine_cover(tex_dir, "magazine_01", title="GENTLEMAN", bg_rgb=(44, 52, 64), accent_rgb=(218, 178, 96), size=256)
    _gen_magazine_cover(tex_dir, "magazine_02", title="CLASSIC CUT", bg_rgb=(116, 38, 32), accent_rgb=(236, 220, 184), size=256)
    _gen_magazine_cover(tex_dir, "magazine_03", title="SHAVE & CO", bg_rgb=(32, 64, 50), accent_rgb=(232, 206, 138), size=256)

    for idx in range(1, 6):
        _gen_sepia_grooming_print(tex_dir, f"sepia_print_{idx:02d}", variant=idx, size=256)

    # 14. Exterior signage & illuminated barber pole
    _gen_barber_shop_sign(
        os.path.join(tex_dir, "sign_barber_shop_albedo.png"),
        os.path.join(tex_dir, "sign_barber_shop_emissive.png"),
    )
    _gen_right_fascia_panel(tex_dir, "fascia_green_gilded", size=512)
    _gen_barber_pole_helical(os.path.join(tex_dir, "barber_pole_emissive.png"), size=512)

    print(f"[TEX_GEN] Generated Barber Shop PBR textures in {tex_dir}")


def _gen_aged_brick(out_dir: str, prefix: str, base_rgb=(76, 46, 38), mortar_rgb=(46, 42, 40),
                    rows: int = 16, cols: int = 8, grime: float = 0.34, size: int = 512, seed: int = 201):
    import numpy as np
    import tex_gen as tg

    n1 = tg.fbm(size, 10, 4, seed)
    n2 = tg.fbm(size, 28, 3, seed + 7)
    n3 = tg.fbm(size, 52, 2, seed + 17)
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    row_h = size / rows
    col_w = size / cols
    row_idx = (y // row_h).astype(int)
    x_shift = (x + (row_idx % 2) * (col_w * 0.5)) % size
    col_idx = (x_shift // col_w).astype(int)
    ly = (y % row_h) / row_h
    lx = (x_shift % col_w) / col_w

    jitter = (n2 - 0.5) * 0.026
    mortar = (ly + jitter < 0.13) | (lx + jitter * 0.6 < 0.055)

    rng = np.random.default_rng(seed + 101)
    lum_var = rng.uniform(-0.32, 0.24, (rows + 2, cols + 2, 1)).astype(np.float32)
    hue_var = rng.uniform(-0.14, 0.14, (rows + 2, cols + 2, 3)).astype(np.float32)
    clinker = (rng.random((rows + 2, cols + 2, 1)) < 0.18).astype(np.float32) * (-0.30)
    bvar = (lum_var + hue_var + clinker)[row_idx % rows, col_idx % cols]

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    mort = np.array(mortar_rgb, dtype=np.float32)[None, None, :]
    alb = base * (1.0 + bvar + (n1[..., None] - 0.5) * (grime * 1.4) + (n2[..., None] - 0.5) * 0.16)
    alb = np.where(mortar[..., None], mort * (0.82 + 0.34 * n2[..., None] - 0.12 * n1[..., None]), alb)

    edge = np.minimum(np.minimum(ly, 1.0 - ly), np.minimum(lx, 1.0 - lx))
    bevel = np.clip(edge / 0.10, 0.0, 1.0)
    height = np.where(mortar, 0.14 + 0.10 * n2, 0.58 + 0.24 * bevel + 0.12 * n1 + 0.06 * n3)
    rough = np.where(mortar, 0.94, np.clip(0.80 + 0.14 * (1.0 - n1) + 0.06 * n3, 0.62, 0.96))
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=4.6)


def _gen_painted_wood(out_dir: str, prefix: str, base_rgb=(18, 48, 36), rough_base: float = 0.46,
                      size: int = 512, seed: int = 207):
    """Smooth heritage architectural painted millwork with subtle linear brush streaks (zero orange-peel)."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n1 = tg.fbm(size, 6, 3, seed)
    rng = np.random.default_rng(seed + 19)
    streaks = rng.normal(0.0, 0.04, (1, size)).astype(np.float32)
    streaks = np.repeat(streaks, size, axis=0)
    grain = 0.5 + 0.5 * np.sin((x * 24.0 + n1 * 1.4) * math.pi)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.92 + 0.10 * grain[..., None] + (n1[..., None] - 0.5) * 0.14 + streaks[..., None] * 0.6)
    height = 0.50 + 0.12 * grain + 0.10 * n1 + streaks * 0.8
    rough = np.clip(rough_base + 0.10 * (n1 - 0.5), 0.32, 0.68)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=0.95)


def _gen_mahogany_wood(out_dir: str, prefix: str, base_rgb=(50, 25, 15), rough_base: float = 0.38,
                       size: int = 512, seed: int = 211):
    """Silky satin antique mahogany millwork with fine elongated vertical grain (zero blobby pebble)."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n_coarse = tg.fbm(size, 4, 3, seed + 9)
    # Elongated vertical mahogany pore fibers (1D horizontal noise stretched smoothly along Y)
    rng = np.random.default_rng(seed + 41)
    fibers = rng.normal(0.0, 0.08, (1, size)).astype(np.float32)
    # Smooth fibers gently
    fibers = (np.roll(fibers, -1, axis=1) + fibers * 2.0 + np.roll(fibers, 1, axis=1)) * 0.25
    fibers = np.repeat(fibers, size, axis=0)
    cathedral = 0.5 + 0.5 * np.sin((x * 16.0 + np.sin(y * 2.0 * math.pi) * 1.2 + n_coarse * 2.6) * math.pi)

    plank_cols = 4
    p_idx = np.floor(x * plank_cols).astype(int) % plank_cols
    lx = (x * plank_cols) % 1.0
    seam = lx < 0.012
    pvar = rng.uniform(-0.08, 0.08, plank_cols)[p_idx]

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.94 + pvar[..., None] + (cathedral[..., None] - 0.5) * 0.22 + (n_coarse[..., None] - 0.5) * 0.14 + fibers[..., None] * 0.7)
    alb = np.where(seam[..., None], alb * 0.58, alb)
    height = np.where(seam, 0.34, 0.56 + 0.16 * cathedral + fibers * 0.65)
    rough = np.where(seam, 0.66, np.clip(rough_base + 0.10 * (n_coarse - 0.5) + 0.04 * (1.0 - cathedral), 0.22, 0.58))
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=0.90)


def _gen_aged_mottled_plaster(out_dir: str, prefix: str, base_rgb=(206, 188, 156), size: int = 512, seed: int = 223):
    """Warm aged vintage barbershop mottled Venetian plaster (soft tonal patina washes, zero contour squiggles)."""
    import numpy as np
    import tex_gen as tg

    n1 = tg.fbm(size, 4, 4, seed)
    n2 = tg.fbm(size, 10, 4, seed + 11)
    n3 = tg.fbm(size, 28, 3, seed + 23)
    n4 = tg.fbm(size, 64, 2, seed + 37)

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    warm_ochre = np.array((166, 138, 102), dtype=np.float32)[None, None, :]
    cream_hi = np.array((224, 210, 184), dtype=np.float32)[None, None, :]

    mottle = np.clip((n1 * 0.65 + n2 * 0.35 - 0.32) * 1.45, 0.0, 0.58)[..., None]
    bright = np.clip((0.52 - n1) * 1.1, 0.0, 0.32)[..., None]
    alb = base * (1.0 - mottle) + warm_ochre * mottle
    alb = alb * (1.0 - bright) + cream_hi * bright
    alb *= (0.95 + 0.10 * n3[..., None] + (n4[..., None] - 0.5) * 0.05)

    height = 0.52 + 0.18 * n2 + 0.18 * n3 + 0.12 * n4
    rough = np.clip(0.82 + 0.12 * (1.0 - n1) + 0.04 * (n3 - 0.5), 0.62, 0.96)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.55)


def _gen_antique_mirror(out_dir: str, prefix: str, size: int = 256, seed: int = 271):
    """Luminous warm-tinted vintage beveled silver mirror glass with soft interior studio reflection gradient."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n1 = tg.fbm(size, 6, 3, seed)
    # Soft warm interior vertical reflection sheen (lighter upper ceiling glow, deeper warm lower mahogany bounce)
    grad = np.clip(0.66 + 0.30 * (1.0 - y) + 0.10 * np.sin(x * math.pi), 0.45, 1.05)
    # Subtle soft diagonal glass sheen band
    sheen = np.exp(-(((x * 0.75 + y * 0.55) - 0.58) ** 2) / 0.018) * 0.22
    base = np.array((214, 206, 188), dtype=np.float32)[None, None, :]
    alb = np.clip(base * (grad[..., None] + sheen[..., None]) * (0.96 + 0.08 * n1[..., None]), 0, 255)
    height = 0.5 + 0.04 * n1
    rough = np.clip(0.06 + 0.03 * (1.0 - n1), 0.03, 0.12)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.88, normal_strength=0.25)


def _gen_worn_checker_tile(out_dir: str, prefix: str, size: int = 512, seed: int = 229):
    """Classic slightly worn black-and-white veined marble/ceramic checkerboard floor tile (4x4 grid)."""
    import numpy as np
    import tex_gen as tg

    n1 = tg.fbm(size, 8, 4, seed)
    n2 = tg.fbm(size, 24, 3, seed + 13)
    n3 = tg.fbm(size, 48, 2, seed + 29)
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    cells = 4
    cell_sz = size / cells
    ri = (y // cell_sz).astype(int)
    ci = (x // cell_sz).astype(int)
    ly = (y % cell_sz) / cell_sz
    lx = (x % cell_sz) / cell_sz

    grout = (ly < 0.032) | (ly > 0.968) | (lx < 0.032) | (lx > 0.968)
    is_black = ((ri + ci) % 2 == 1)

    # Subtle marble veining
    yf = y.astype(np.float32) / size
    xf = x.astype(np.float32) / size
    vein = np.abs(np.sin((xf * 4.5 + yf * 3.0 + n1 * 4.2 + n2 * 1.6) * math.pi))
    vein_line = (1.0 - np.clip(vein / 0.18, 0.0, 1.0)) ** 2.0

    rng = np.random.default_rng(seed + 71)
    tvar = rng.uniform(-0.06, 0.06, (cells + 1, cells + 1))[ri % cells, ci % cells]

    white_tile = np.array((224, 218, 206), dtype=np.float32)[None, None, :]
    black_tile = np.array((34, 36, 38), dtype=np.float32)[None, None, :]
    grout_col = np.array((76, 74, 70), dtype=np.float32)[None, None, :]

    w_col = white_tile * (1.0 + tvar[..., None] + (n1[..., None] - 0.5) * 0.14 - vein_line[..., None] * 0.22)
    b_col = black_tile * (1.0 + tvar[..., None] + (n1[..., None] - 0.5) * 0.24 + vein_line[..., None] * 0.42 + n3[..., None] * 0.12)
    alb = np.where(is_black[..., None], b_col, w_col)
    alb = np.where(grout[..., None], grout_col * (0.86 + 0.28 * n2[..., None]), alb)

    edge = np.minimum(np.minimum(ly, 1.0 - ly), np.minimum(lx, 1.0 - lx))
    bevel = np.clip(edge / 0.075, 0.0, 1.0)
    height = np.where(grout, 0.16, 0.68 + 0.24 * bevel + 0.06 * n2)
    rough = np.where(grout, 0.90, np.clip(0.28 + 0.14 * (n1 - 0.5) + 0.08 * n3, 0.16, 0.54))
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.2)


def _gen_victorian_pressed_tin(out_dir: str, prefix: str, base_rgb=(226, 216, 198), size: int = 512, seed: int = 233):
    """Cream Victorian pressed-tin coffered ceiling with crisp stepped border frames & rosette centers."""
    import numpy as np
    import tex_gen as tg

    cells = 4
    cell_sz = size // cells
    y = np.arange(size)[:, None] % cell_sz
    x = np.arange(size)[None, :] % cell_sz
    c = cell_sz * 0.5
    u = np.abs(x - c) / c
    v = np.abs(y - c) / c
    m = np.maximum(u, v)
    r = np.hypot(u, v)
    ang = np.arctan2(y - c, x - c)

    # Stepped Victorian coffer molding + center 8-petal embossed medallion
    rosette = 0.58 + 0.22 * np.cos(ang * 8.0) * np.clip(1.0 - r / 0.48, 0.0, 1.0) + 0.16 * np.clip(1.0 - r / 0.22, 0.0, 1.0)
    h = np.where(
        m > 0.91, 0.35,
        np.where(
            m > 0.80, 0.88,
            np.where(
                m > 0.68, 0.44,
                np.where(
                    m > 0.56, 0.82,
                    np.where(m > 0.48, 0.48, rosette)
                )
            )
        )
    )
    n1 = tg.fbm(size, 10, 3, seed)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.80 + 0.24 * h[..., None] + (n1[..., None] - 0.5) * 0.08)
    rough = np.clip(0.50 + 0.18 * (1.0 - h) + 0.06 * (n1 - 0.5), 0.28, 0.78)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.10, normal_strength=5.0)


def _gen_white_marble(out_dir: str, prefix: str, size: int = 512, seed: int = 239):
    import numpy as np
    import tex_gen as tg

    n1 = tg.fbm(size, 6, 4, seed)
    n2 = tg.fbm(size, 18, 4, seed + 11)
    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    vein1 = np.abs(np.sin((x * 3.0 + y * 2.0 + n1 * 4.5 + n2 * 1.4) * math.pi))
    vein2 = np.abs(np.sin((x * 6.0 - y * 4.0 + n2 * 3.6) * math.pi))
    v_mask = np.clip(1.0 - vein1 / 0.14, 0.0, 1.0) ** 1.8 * 0.34 + np.clip(1.0 - vein2 / 0.08, 0.0, 1.0) ** 2.2 * 0.16
    base = np.array((236, 234, 228), dtype=np.float32)[None, None, :]
    vein_col = np.array((156, 158, 162), dtype=np.float32)[None, None, :]
    alb = base * (1.0 - v_mask[..., None]) + vein_col * v_mask[..., None]
    alb *= (0.97 + 0.06 * n1[..., None])
    height = 0.72 + 0.14 * n1 - 0.12 * v_mask
    rough = np.clip(0.16 + 0.10 * v_mask + 0.06 * (n2 - 0.5), 0.08, 0.36)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.2)


def _gen_terry_towel(out_dir: str, prefix: str, base_rgb=(234, 229, 220), size: int = 256, seed: int = 283):
    import numpy as np
    import tex_gen as tg

    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    terry = (((x // 2) + (y // 2)) % 2).astype(np.float32) * 0.5 + ((x % 3 == 0) | (y % 3 == 0)).astype(np.float32) * 0.5
    n1 = tg.fbm(size, 12, 3, seed)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.90 + 0.10 * terry[..., None] + (n1[..., None] - 0.5) * 0.08)
    height = 0.42 + 0.34 * terry + 0.18 * n1
    rough = np.clip(0.88 + 0.08 * (n1 - 0.5), 0.78, 0.98)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.6)


def _gen_barbicide_texture(out_dir: str, prefix: str, size: int = 256):
    """Deep iconic sapphire-cobalt Barbicide jar body with crisp white vintage apothecary label."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (16, 84, 174))
    draw = ImageDraw.Draw(img)
    # Vertical specular highlight gradient + subtle depth band
    for y in range(size):
        t = y / size
        fac = 0.72 + 0.38 * math.sin(t * math.pi)
        col = (int(14 * fac), int(86 * fac), int(184 * fac))
        draw.line([(0, y), (size, y)], fill=col)
    # Upper clear-air headspace band near lid
    draw.rectangle([0, 0, size, int(size * 0.16)], fill=(120, 152, 186))
    # White printed BARBICIDE label text across the center band
    font_big = tg._load_font(28, bold=True)
    font_sm = tg._load_font(12, bold=False)
    for cx in (size // 2,):
        txt = "BARBICIDE"
        bb = draw.textbbox((0, 0), txt, font=font_big)
        tw = bb[2] - bb[0]
        draw.text((cx - tw // 2, int(size * 0.38)), txt, fill=(238, 244, 250), font=font_big)
        sub = "DISINFECTANT"
        bb2 = draw.textbbox((0, 0), sub, font=font_sm)
        draw.text((cx - (bb2[2] - bb2[0]) // 2, int(size * 0.54)), sub, fill=(208, 226, 246), font=font_sm)
        draw.line([(cx - 64, int(size * 0.34)), (cx + 64, int(size * 0.34))], fill=(212, 230, 248), width=2)
        draw.line([(cx - 64, int(size * 0.64)), (cx + 64, int(size * 0.64))], fill=(212, 230, 248), width=2)
    alb = np.asarray(img, dtype=np.float32)
    h = np.full((size, size), 0.65, dtype=np.float32)
    rough = np.full((size, size), 0.12, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.05, normal_strength=0.6)


def _gen_tonic_bottle_texture(out_dir: str, prefix: str, base_rgb=(92, 42, 12), label_rgb=(224, 206, 172),
                              size: int = 256, seed: int = 311):
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), base_rgb)
    draw = ImageDraw.Draw(img)
    # Compact vintage apothecary label strictly on mid-lower belly so rich colored glass dominates silhouette
    y0, y1 = int(size * 0.42), int(size * 0.72)
    x0, x1 = int(size * 0.16), int(size * 0.84)
    draw.rectangle([x0, y0, x1, y1], fill=label_rgb, outline=(58, 42, 28), width=3)
    draw.rectangle([x0 + 6, y0 + 6, x1 - 6, y1 - 6], outline=(104, 78, 48), width=2)
    f = tg._load_font(15, bold=True)
    draw.text((x0 + 18, y0 + 14), "TONIC", fill=(42, 30, 22), font=f)
    for k in range(2):
        yy = y0 + 42 + k * 12
        draw.line([(x0 + 16, yy), (x1 - 16, yy)], fill=(90, 74, 56), width=2)
    alb = np.asarray(img, dtype=np.float32)
    n1 = tg.fbm(size, 14, 2, seed)
    alb *= (0.94 + 0.12 * n1[..., None])
    h = np.full((size, size), 0.55, dtype=np.float32)
    h[y0:y1, x0:x1] = 0.70
    rough = np.full((size, size), 0.14, dtype=np.float32)
    rough[y0:y1, x0:x1] = 0.74
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.05, normal_strength=0.9)


def _gen_vintage_clock(out_dir: str, prefix: str, size: int = 256):
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (226, 214, 188))
    draw = ImageDraw.Draw(img)
    c = size // 2
    r = size // 2 - 8
    draw.ellipse([c - r, c - r, c + r, c + r], fill=(232, 222, 198), outline=(52, 40, 30), width=6)
    draw.ellipse([c - r + 10, c - r + 10, c + r - 10, c + r - 10], outline=(112, 92, 68), width=2)
    font = tg._load_font(20, bold=True)
    for hr in range(1, 13):
        ang = math.radians(hr * 30 - 90)
        x0 = c + int((r - 12) * math.cos(ang))
        y0 = c + int((r - 12) * math.sin(ang))
        x1 = c + int((r - 22) * math.cos(ang))
        y1 = c + int((r - 22) * math.sin(ang))
        draw.line([(x0, y0), (x1, y1)], fill=(38, 32, 26), width=3)
        tx = c + int((r - 38) * math.cos(ang))
        ty = c + int((r - 38) * math.sin(ang))
        lbl = str(hr)
        bb = draw.textbbox((0, 0), lbl, font=font)
        draw.text((tx - (bb[2] - bb[0]) // 2, ty - (bb[3] - bb[1]) // 2 - 2), lbl, fill=(36, 30, 24), font=font)
    # Classic 10:10 clock hands
    ang_h = math.radians(300 - 90)
    ang_m = math.radians(60 - 90)
    draw.line([(c, c), (c + int((r - 56) * math.cos(ang_h)), c + int((r - 56) * math.sin(ang_h)))], fill=(28, 24, 22), width=7)
    draw.line([(c, c), (c + int((r - 34) * math.cos(ang_m)), c + int((r - 34) * math.sin(ang_m)))], fill=(28, 24, 22), width=5)
    draw.ellipse([c - 8, c - 8, c + 8, c + 8], fill=(168, 132, 68), outline=(32, 26, 22), width=2)
    alb = np.asarray(img, dtype=np.float32)
    h = np.full((size, size), 0.6, dtype=np.float32)
    rough = np.full((size, size), 0.24, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.0, normal_strength=0.6)


def _gen_magazine_cover(out_dir: str, prefix: str, title: str, bg_rgb=(44, 52, 64), accent_rgb=(218, 178, 96),
                        size: int = 256):
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), bg_rgb)
    draw = ImageDraw.Draw(img)
    draw.rectangle([10, 10, size - 10, size - 10], outline=accent_rgb, width=4)
    f_head = tg._load_font(30, bold=True)
    bb = draw.textbbox((0, 0), title, font=f_head)
    draw.text(((size - (bb[2] - bb[0])) // 2, 22), title, fill=accent_rgb, font=f_head)
    # Stylized vintage editorial portrait / graphic frame
    draw.rectangle([28, 72, size - 28, size - 54], fill=(214, 200, 176), outline=accent_rgb, width=2)
    draw.ellipse([size // 2 - 34, 88, size // 2 + 34, 156], fill=(64, 52, 44))
    draw.polygon([(size // 2 - 58, size - 54), (size // 2 + 58, size - 54), (size // 2 + 42, 160), (size // 2 - 42, 160)], fill=(42, 36, 34))
    draw.line([(36, size - 34), (size - 36, size - 34)], fill=accent_rgb, width=4)
    alb = np.asarray(img, dtype=np.float32)
    h = np.full((size, size), 0.6, dtype=np.float32)
    rough = np.full((size, size), 0.26, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.0, normal_strength=0.6)


def _gen_sepia_grooming_print(out_dir: str, prefix: str, variant: int = 1, size: int = 256):
    """Bespoke vintage sepia barbershop grooming engravings with cream mat board."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (222, 208, 182))  # antique cream mat
    draw = ImageDraw.Draw(img)
    # Inner sepia engraving panel
    pad = 24
    draw.rectangle([pad, pad, size - pad, size - pad], fill=(196, 178, 148), outline=(88, 70, 52), width=3)
    ink = (56, 44, 34)
    mid = (98, 78, 58)
    light = (158, 138, 110)

    if variant == 1:
        # Center Hero Print: Classic Vintage Barbershop Scene (barber + gentleman in chair + arched mirror)
        draw.rectangle([pad + 14, pad + 14, size - pad - 14, size - pad - 14], fill=(176, 158, 128), outline=ink, width=2)
        # Background arch mirror
        draw.arc([70, 44, 186, 140], 180, 360, fill=ink, width=4)
        draw.rectangle([70, 92, 186, 168], outline=ink, width=3)
        # Seated gentleman silhouette
        draw.ellipse([104, 86, 152, 134], fill=ink)
        draw.polygon([(84, 212), (172, 212), (158, 136), (98, 136)], fill=mid)
        # Barber cape highlight
        draw.polygon([(94, 212), (162, 212), (148, 146), (108, 146)], fill=(214, 198, 172))
        # Barber figure beside chair
        draw.ellipse([48, 72, 82, 108], fill=ink)
        draw.rectangle([44, 110, 86, 212], fill=ink)
        f = tg._load_font(15, bold=True)
        draw.text((54, size - pad - 24), "MASTER BARBER", fill=ink, font=f)
    elif variant == 2:
        # Classic Straight Razor & Shaving Brush Emblem
        draw.line([(56, 192), (186, 66)], fill=ink, width=10)
        draw.polygon([(112, 110), (196, 56), (206, 72), (124, 128)], fill=(224, 212, 190), outline=ink)
        draw.ellipse([64, 72, 112, 120], fill=light, outline=ink, width=3)
        draw.rectangle([74, 118, 102, 168], fill=mid, outline=ink, width=2)
        f = tg._load_font(14, bold=True)
        draw.text((54, size - pad - 24), "HOT SHAVE", fill=ink, font=f)
    elif variant == 3:
        # Classic Gentleman Haircut Profile Portrait
        draw.ellipse([76, 54, 180, 158], fill=light, outline=ink, width=3)
        draw.chord([76, 48, 180, 128], 185, 355, fill=ink)
        draw.ellipse([96, 112, 160, 154], fill=ink)  # dapper beard/mustache
        draw.polygon([(66, 218), (190, 218), (168, 160), (88, 160)], fill=ink)
        draw.polygon([(114, 160), (142, 160), (128, 196)], fill=(222, 208, 182))
        f = tg._load_font(14, bold=True)
        draw.text((56, size - pad - 24), "EST. 1924", fill=ink, font=f)
    elif variant == 4:
        # Crossed Vintage Barber Shears & Comb
        draw.line([(62, 62), (192, 192)], fill=ink, width=8)
        draw.line([(192, 62), (62, 192)], fill=ink, width=8)
        draw.ellipse([48, 174, 84, 210], outline=ink, width=6)
        draw.ellipse([170, 174, 206, 210], outline=ink, width=6)
        draw.rectangle([78, 44, 178, 66], fill=mid, outline=ink, width=2)
        for tx in range(84, 174, 8):
            draw.line([(tx, 66), (tx, 84)], fill=ink, width=2)
    else:
        # Gentleman Mustache & Pomade Chart
        draw.ellipse([78, 52, 178, 148], fill=light, outline=ink, width=3)
        draw.arc([78, 102, 130, 138], 190, 355, fill=ink, width=8)
        draw.arc([126, 102, 178, 138], 185, 350, fill=ink, width=8)
        draw.rectangle([62, 164, 194, 206], fill=mid, outline=ink, width=2)
        f = tg._load_font(14, bold=True)
        draw.text((70, 176), "TONIC & TRIM", fill=(228, 216, 192), font=f)

    # Subtle paper grain
    n1 = tg.fbm(size, 18, 3, 400 + variant * 17)
    alb = np.asarray(img, dtype=np.float32) * (0.92 + 0.16 * n1[..., None])
    h = 0.50 + 0.20 * n1
    rough = np.full((size, size), 0.58, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.0, normal_strength=1.1)


def _gen_barber_shop_sign(albedo_path: str, emissive_path: str):
    """Deep forest-green signboard (aspect-matched 1536x192) with ornate gilded border & noble serif 'BARBER SHOP'."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter, ImageFont

    W, H = 1536, 192
    os.makedirs(os.path.dirname(albedo_path), exist_ok=True)

    serif_paths = [
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf",
        "/System/Library/Fonts/Supplemental/Baskerville.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ]
    font = None
    for p in serif_paths:
        if os.path.exists(p):
            try:
                font = ImageFont.truetype(p, 114)
                break
            except Exception:
                pass
    if font is None:
        font = ImageFont.load_default()

    text = "BARBER SHOP"

    alb_img = Image.new("RGB", (W, H), (18, 46, 35))
    ad = ImageDraw.Draw(alb_img)
    for y in range(H):
        t = 1.0 - (y / H)
        wash = int(16 * (t ** 1.8))
        ad.line([(0, y), (W, y)], fill=(18 + wash, 46 + int(wash * 1.1), 35 + int(wash * 0.6)))

    gold = (224, 182, 98)
    gold_dim = (164, 128, 64)
    ad.rectangle([14, 12, W - 14, H - 12], outline=gold, width=4)
    ad.rectangle([24, 22, W - 24, H - 22], outline=gold_dim, width=2)
    for cx, cy in ((32, 30), (W - 32, 30), (32, H - 30), (W - 32, H - 30)):
        ad.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], outline=gold, width=3)
        ad.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=gold)

    # Letter-spaced serif rendering for authentic noble storefront sign
    letter_spacing = 12
    widths = [ad.textbbox((0, 0), ch, font=font)[2] - ad.textbbox((0, 0), ch, font=font)[0] for ch in text]
    total_w = sum(widths) + letter_spacing * (len(text) - 1)
    bb_full = ad.textbbox((0, 0), text, font=font)
    th = bb_full[3] - bb_full[1]
    start_x = (W - total_w) // 2
    ty = (H - th) // 2 - bb_full[1] // 2

    def draw_spaced(draw_obj, x0, y0, fill, stroke_w=0, stroke_fill=None):
        cur_x = x0
        for ch, cw in zip(text, widths):
            if stroke_w:
                draw_obj.text((cur_x, y0), ch, fill=fill, font=font, stroke_width=stroke_w, stroke_fill=stroke_fill)
            else:
                draw_obj.text((cur_x, y0), ch, fill=fill, font=font)
            cur_x += cw + letter_spacing

    draw_spaced(ad, start_x + 4, ty + 5, fill=(6, 16, 12))
    draw_spaced(ad, start_x, ty, fill=(242, 198, 108))
    alb_img.save(albedo_path)

    em_base = Image.new("RGB", (W, H), (6, 15, 11))
    halo = Image.new("RGB", (W, H), (0, 0, 0))
    hd = ImageDraw.Draw(halo)
    draw_spaced(hd, start_x, ty, fill=(228, 172, 72), stroke_w=3, stroke_fill=(196, 140, 54))
    halo_soft = halo.filter(ImageFilter.GaussianBlur(radius=7))

    comp = np.clip(
        np.asarray(em_base, dtype=np.float32)
        + np.asarray(halo_soft, dtype=np.float32) * 0.42,
        0, 255,
    ).astype(np.uint8)
    em_img = Image.fromarray(comp, "RGB")
    ed = ImageDraw.Draw(em_img)
    ed.rectangle([14, 12, W - 14, H - 12], outline=(142, 112, 56), width=3)
    draw_spaced(ed, start_x, ty, fill=(252, 212, 126))
    em_img.save(emissive_path)


def _gen_right_fascia_panel(out_dir: str, prefix: str, size: int = 512):
    """Matching deep forest-green right fascia panel with ornate gilded pinstripe border (no text)."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    W, H = size, size // 2
    img = Image.new("RGB", (W, H), (20, 50, 38))
    draw = ImageDraw.Draw(img)
    gold = (196, 158, 86)
    draw.rectangle([16, 16, W - 16, H - 16], outline=gold, width=4)
    draw.rectangle([28, 28, W - 28, H - 28], outline=(146, 116, 62), width=2)
    for cx, cy in ((32, 32), (W - 32, 32), (32, H - 32), (W - 32, H - 32)):
        draw.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], outline=gold, width=2)
    # Resize to square for standard PBR pipeline
    img_sq = img.resize((size, size), Image.Resampling.LANCZOS)
    n1 = tg.fbm(size, 14, 3, 331)
    alb = np.asarray(img_sq, dtype=np.float32) * (0.92 + 0.14 * n1[..., None])
    h = 0.50 + 0.18 * n1
    rough = np.full((size, size), 0.44, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.06, normal_strength=1.4)


def _gen_barber_pole_helical(out_path: str, size: int = 512):
    """Crisp seamless cylindrical helical red-white-blue stripes for illuminated glass barber pole."""
    import numpy as np
    from PIL import Image

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    # Seamless periodic helix: 1 full wrap in U, 2.5 wraps in V (use integer 3 wraps for crisp tile)
    phase = (x * 1.0 + y * 2.5) % 1.0
    alb = np.full((size, size, 3), (246, 242, 232), dtype=np.float32)  # warm luminous cream-white
    red_mask = phase < 0.25
    blue_mask = (phase >= 0.50) & (phase < 0.75)
    # Crisp dark hairline anti-alias borders between stripes
    alb[red_mask] = (218, 34, 38)
    alb[blue_mask] = (28, 72, 178)
    # Subtle warm internal bulb glow brighter near middle height
    v_glow = 0.84 + 0.22 * np.sin(y * math.pi)
    alb = np.clip(alb * v_glow[..., None], 0, 255)
    Image.fromarray(alb.astype(np.uint8), "RGB").save(out_path)


if "--gen-textures" in sys.argv:
    idx = sys.argv.index("--gen-textures")
    out_dir = sys.argv[idx + 1] if idx + 1 < len(sys.argv) else os.path.join(REPO_ROOT, "build_tmp", "barber_shop", "textures")
    generate_all_textures(out_dir)
    sys.exit(0)


# =============================================================================
# PART 2: BLENDER 5.3 PROCEDURAL SCENE BUILDER
# =============================================================================

import bpy
import bmesh
from mathutils import Matrix, Vector
import blender_kit as bk


# -----------------------------------------------------------------------------
# Bespoke UV-safe & curved geometry helpers
# -----------------------------------------------------------------------------

def add_facing_panel(name: str, center, width: float, height: float, mat, parent=None,
                     facing: str = "+Z", thickness: float = 0.010):
    """Add a [0..1] UV-mapped artwork/sign panel guaranteed NOT to mirror text on -X/-Z faces."""
    obj = bk.add_panel_quad(name, center, width, height, mat, parent=parent, facing=facing, thickness=thickness)
    if facing in ("-X", "-Z"):
        uv_data = obj.data.uv_layers.active.data
        for item in uv_data:
            item.uv.x = 1.0 - item.uv.x
    return obj


def add_cylindrical_uv_cylinder(name: str, center, radius: float, height: float, mat, parent=None,
                                segs: int = 32, smooth: bool = True, rot_z: float = 0.0):
    """Vertical (+Y glTF) cylinder with seamless 360-deg cylindrical UVs (for barber pole & labeled jars)."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    half_h = height * 0.5
    rings = []
    # Duplicate seam vertex at i == segs so UV wraps cleanly from 0.0 to 1.0 without seam streak!
    for z_val, v_coord in ((-half_h, 0.0), (half_h, 1.0)):
        ring = []
        for i in range(segs + 1):
            ang = 2.0 * math.pi * (i % segs) / segs + rot_z
            v = bm.verts.new((radius * math.cos(ang), radius * math.sin(ang), z_val))
            ring.append((v, i / segs, v_coord))
        rings.append(ring)

    r0, r1 = rings[0], rings[1]
    for i in range(segs):
        f = bm.faces.new((r0[i][0], r0[i + 1][0], r1[i + 1][0], r1[i][0]))
        uvs = [(r0[i][1], 0.0), (r0[i + 1][1], 0.0), (r1[i + 1][1], 1.0), (r1[i][1], 1.0)]
        for loop, uv in zip(f.loops, uvs):
            loop[uv_layer].uv = uv

    # Cap ends with non-collapsed radial UVs
    for is_top in (False, True):
        z_val = half_h if is_top else -half_h
        c_vert = bm.verts.new((0.0, 0.0, z_val))
        ring = r1 if is_top else r0
        for i in range(segs):
            v_a, v_b = ring[i][0], ring[i + 1][0]
            ang_a = 2.0 * math.pi * i / segs
            ang_b = 2.0 * math.pi * (i + 1) / segs
            tri = (c_vert, v_a, v_b) if is_top else (c_vert, v_b, v_a)
            f = bm.faces.new(tri)
            uv_c = (0.5, 0.5)
            uv_a = (0.5 + 0.45 * math.cos(ang_a), 0.5 + 0.45 * math.sin(ang_a))
            uv_b = (0.5 + 0.45 * math.cos(ang_b), 0.5 + 0.45 * math.sin(ang_b))
            uvs = (uv_c, uv_a, uv_b) if is_top else (uv_c, uv_b, uv_a)
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=smooth, recalc_uvs=False)


def add_tube_path(name: str, pts_gltf: list[tuple[float, float, float]], radius: float, mat,
                  parent=None, segs: int = 10, closed: bool = False, cap_ends: bool = True,
                  smooth: bool = True, uv_scale: float = 2.0):
    """Sweep a circular cross-section along a 3D polyline in glTF coordinates."""
    pts = [bk.to_b(*p) for p in pts_gltf]
    clean = [pts[0]]
    for p in pts[1:]:
        if (p - clean[-1]).length > 1e-4:
            clean.append(p)
    if len(clean) < 2:
        return None

    bm = bmesh.new()
    rings = []
    n_pts = len(clean)
    prev_n = None

    for i, p in enumerate(clean):
        if closed:
            t = (clean[(i + 1) % n_pts] - clean[(i - 1) % n_pts]).normalized()
        elif i == 0:
            t = (clean[1] - clean[0]).normalized()
        elif i == n_pts - 1:
            t = (clean[-1] - clean[-2]).normalized()
        else:
            t = (clean[i + 1] - clean[i - 1]).normalized()
        if t.length < 1e-6:
            t = Vector((0, 0, 1))

        if prev_n is None:
            ref = Vector((0, 0, 1)) if abs(t.z) < 0.92 else Vector((1, 0, 0))
            n_vec = t.cross(ref).normalized()
        else:
            n_vec = prev_n - t * prev_n.dot(t)
            if n_vec.length < 1e-5:
                ref = Vector((0, 0, 1)) if abs(t.z) < 0.92 else Vector((1, 0, 0))
                n_vec = t.cross(ref).normalized()
            else:
                n_vec.normalize()
        prev_n = n_vec
        b_vec = t.cross(n_vec).normalized()

        ring = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            v = bm.verts.new(p + (n_vec * math.cos(ang) + b_vec * math.sin(ang)) * radius)
            ring.append(v)
        rings.append(ring)

    ring_count = len(rings)
    seg_end = ring_count if closed else ring_count - 1
    for k in range(seg_end):
        r0 = rings[k]
        r1 = rings[(k + 1) % ring_count]
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))

    if cap_ends and not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])

    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=smooth, uv_scale=uv_scale)


def add_sign_mat(name: str, albedo_path: str, emissive_path: str, strength: float = 1.65):
    """Build signboard material with rich dark-green painted wood base color + gilded letter emission."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.36
    bsdf.inputs["Metallic"].default_value = 0.12
    bsdf.inputs["Emission Strength"].default_value = strength

    alb = nt.nodes.new("ShaderNodeTexImage")
    alb.image = bk._load_image(albedo_path, non_color=False)
    nt.links.new(alb.outputs["Color"], bsdf.inputs["Base Color"])

    em = nt.nodes.new("ShaderNodeTexImage")
    em.image = bk._load_image(emissive_path, non_color=False)
    nt.links.new(em.outputs["Color"], bsdf.inputs["Emission Color"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_circular_disc_panel(name: str, center, radius: float, mat, parent=None, segs: int = 28, thickness: float = 0.008):
    """Watertight thin circular +Z-facing UV-mapped tablet (for round wall clock dial, guaranteed outward normal!)."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    hy = thickness * 0.5
    # In Blender coords, glTF +Z is -Y; front face sits at y = -hy, back face at y = +hy
    c_front = bm.verts.new((0.0, -hy, 0.0))
    c_back = bm.verts.new((0.0, +hy, 0.0))
    ring_f = []
    ring_b = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        x = radius * math.cos(ang)
        z = radius * math.sin(ang)
        ring_f.append((bm.verts.new((x, -hy, z)), 0.5 + 0.49 * math.cos(ang), 0.5 + 0.49 * math.sin(ang)))
        ring_b.append((bm.verts.new((x, +hy, z)), 0.5 + 0.49 * math.cos(ang), 0.5 + 0.49 * math.sin(ang)))
    for i in range(segs):
        ni = (i + 1) % segs
        # Front cap (+Z glTF = -Y Blender)
        ff = bm.faces.new((c_front, ring_f[i][0], ring_f[ni][0]))
        for loop, uv in zip(ff.loops, [(0.5, 0.5), (ring_f[i][1], ring_f[i][2]), (ring_f[ni][1], ring_f[ni][2])]):
            loop[uv_layer].uv = uv
        # Back cap (-Z glTF = +Y Blender)
        fb = bm.faces.new((c_back, ring_b[ni][0], ring_b[i][0]))
        for loop, uv in zip(fb.loops, [(0.5, 0.5), (ring_b[ni][1], ring_b[ni][2]), (ring_b[i][1], ring_b[i][2])]):
            loop[uv_layer].uv = uv
        # Rim quad
        fr = bm.faces.new((ring_f[ni][0], ring_f[i][0], ring_b[i][0], ring_b[ni][0]))
        for loop, uv in zip(fr.loops, [(0.05, 0.05), (0.10, 0.05), (0.10, 0.10), (0.05, 0.10)]):
            loop[uv_layer].uv = uv
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=False, recalc_uvs=False)


def _triangulate_ngons_all():
    """Triangulate all n-gons (>4 verts) across every mesh so MikkTSpace tangents emit 0 warnings."""
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        me = obj.data
        has_ngon = any(p.loop_total > 4 for p in me.polygons)
        if not has_ngon:
            continue
        bm = bmesh.new()
        bm.from_mesh(me)
        ngons = [f for f in bm.faces if len(f.verts) > 4]
        if ngons:
            bmesh.ops.triangulate(bm, faces=ngons, quad_method="BEAUTY", ngon_method="BEAUTY")
            bm.to_mesh(me)
            me.update()
        bm.free()


# -----------------------------------------------------------------------------
# Bespoke Hero Prop & Furniture Builders
# -----------------------------------------------------------------------------

def build_schoolhouse_pendant(name: str, cx: float, cz: float, ceil_y: float, mats: dict, parent=None):
    """Lathed Victorian milk-glass schoolhouse globe pendant on brass downrod."""
    objs = []
    # Ceiling canopy medallion
    canopy_prof = [(0.075, 0.0), (0.072, -0.018), (0.042, -0.036), (0.016, -0.048)]
    objs.append(bk.add_lathe(f"{name}_canopy", (cx, ceil_y, cz), canopy_prof, mats["brass"], segs=20))
    # Brass downrod
    rod_top = ceil_y - 0.042
    rod_bot = ceil_y - 0.54
    objs.append(bk.add_cylinder(f"{name}_rod", (cx, (rod_top + rod_bot) * 0.5, cz), 0.009, 0.009, rod_top - rod_bot, mats["brass"], segs=12))
    # Brass bell fitter
    fitter_prof = [(0.018, 0.0), (0.036, -0.025), (0.068, -0.058), (0.072, -0.072)]
    objs.append(bk.add_lathe(f"{name}_fitter", (cx, rod_bot, cz), fitter_prof, mats["brass"], segs=20))
    # Iconic schoolhouse tapered-biconical lathed milk-glass shade (glowing warm!)
    shade_top = rod_bot - 0.068
    shade_prof = [
        (0.068, 0.0),
        (0.092, -0.028),
        (0.165, -0.082),
        (0.198, -0.128),
        (0.194, -0.155),
        (0.142, -0.206),
        (0.064, -0.242),
        (0.006, -0.252),
    ]
    objs.append(bk.add_lathe(f"{name}_globe", (cx, shade_top, cz), shade_prof, mats["emissive_pendant"], segs=28))
    return bk.join_objects_into(name, objs, parent=parent)


def build_wall_sconce(name: str, wall_x: float, y: float, z: float, inward_dir: float, mats: dict, parent=None):
    """Brass swan-neck wall sconce with flared lathed milk-glass shade."""
    objs = []
    # Circular stepped brass backplate mounted flush to wall/pilaster
    bp_x = wall_x + inward_dir * 0.012
    objs.append(bk.add_cylinder(f"{name}_plate", (bp_x, y, z), 0.058, 0.052, 0.024, mats["brass"], segs=20, axis="X"))
    # Curved brass arm curving out and down to shade fitter
    arm_pts = [
        (wall_x + inward_dir * 0.018, y, z),
        (wall_x + inward_dir * 0.085, y + 0.022, z),
        (wall_x + inward_dir * 0.145, y + 0.016, z),
        (wall_x + inward_dir * 0.172, y - 0.025, z),
    ]
    objs.append(add_tube_path(f"{name}_arm", arm_pts, 0.008, mats["brass"], segs=10))
    # Brass socket cup
    sx = wall_x + inward_dir * 0.172
    objs.append(bk.add_lathe(f"{name}_cup", (sx, y - 0.022, z), [(0.016, 0.0), (0.030, -0.018), (0.036, -0.032)], mats["brass"], segs=16))
    # Flared milk-glass bell shade (emissive warm)
    shade_prof = [
        (0.034, 0.0),
        (0.052, -0.028),
        (0.072, -0.075),
        (0.088, -0.125),
        (0.092, -0.142),
        (0.084, -0.144),
        (0.066, -0.080),
        (0.030, -0.010),
    ]
    objs.append(bk.add_lathe(f"{name}_shade", (sx, y - 0.050, z), shade_prof, mats["emissive_pendant"], segs=22))
    return bk.join_objects_into(name, objs, parent=parent)


def build_exterior_barber_pole(cx: float, base_y: float, cz: float, mats: dict, parent=None):
    """Iconic exterior illuminated red-white-blue striped glass barber pole with chrome end-caps & top globe."""
    objs = []
    # Heavy cast-chrome wall mounting brackets (attaching cleanly to brick pier at Z = 0.0)
    for by in (base_y + 0.14, base_y + 0.72):
        objs.append(bk.add_box(f"bp_wall_plate_{by:.2f}", (cx, by, 0.016), (0.12, 0.10, 0.032), mats["chrome"], bevel=0.006))
        objs.append(bk.add_cylinder(f"bp_arm_{by:.2f}", (cx, by, cz * 0.5), 0.018, 0.018, cz, mats["chrome"], segs=14, axis="Z"))

    # Bottom stepped lathed chrome finial & end-cap
    bot_prof = [
        (0.006, 0.0),
        (0.032, 0.024),
        (0.064, 0.058),
        (0.094, 0.095),
        (0.104, 0.125),
        (0.100, 0.155),
        (0.086, 0.165),
    ]
    objs.append(bk.add_lathe("bp_bot_cap", (cx, base_y, cz), bot_prof, mats["chrome"], segs=26))

    # Illuminated rotating red-white-blue helical striped cylinder (`emissive_barber_pole`)
    cyl_h = 0.54
    cyl_cy = base_y + 0.16 + cyl_h * 0.5
    objs.append(add_cylindrical_uv_cylinder("bp_striped_core", (cx, cyl_cy, cz), 0.078, cyl_h, mats["emissive_barber_pole"], segs=32))

    # Outer protective clear glass cylinder sleeve (single-sided low-haze!)
    objs.append(add_cylindrical_uv_cylinder("bp_glass_sleeve", (cx, cyl_cy, cz), 0.092, cyl_h + 0.01, mats["glass_storefront"], segs=28))

    # 3 slim vertical chrome guard rods around glass sleeve
    for k in range(3):
        ang = math.radians(k * 120 + 30)
        rx = cx + 0.096 * math.cos(ang)
        rz = cz + 0.096 * math.sin(ang)
        objs.append(bk.add_cylinder(f"bp_rod_{k}", (rx, cyl_cy, rz), 0.005, 0.005, cyl_h + 0.03, mats["chrome"], segs=8))

    # Top stepped lathed chrome cap
    top_y = base_y + 0.16 + cyl_h
    top_prof = [
        (0.086, 0.0),
        (0.102, 0.012),
        (0.106, 0.038),
        (0.088, 0.068),
        (0.062, 0.092),
        (0.056, 0.105),
    ]
    objs.append(bk.add_lathe("bp_top_cap", (cx, top_y, cz), top_prof, mats["chrome"], segs=26))

    # Glowing white milk-glass top globe (`emissive_pendant_warm`)
    globe_base = top_y + 0.10
    globe_prof = []
    g_r = 0.105
    for i in range(15):
        t = i / 14.0
        ang = -math.pi * 0.36 + t * (math.pi * 0.86)
        rr = max(0.004, g_r * math.cos(ang))
        hh = g_r * (math.sin(ang) + 0.90)
        globe_prof.append((rr, hh))
    objs.append(bk.add_lathe("bp_top_globe", (cx, globe_base, cz), globe_prof, mats["emissive_pendant"], segs=26))

    return bk.join_objects_into("exterior_barber_pole", objs, parent=parent)


def build_vintage_barber_chair(name: str, cx: float, cz: float, rot_y: float, mats: dict, parent=None):
    """Museum-grade standalone vintage chrome-and-oxblood-red tufted leather barber chair.
    Seat top strictly at Y = 0.56m! Local +Z is front of chair before rot_y rotation."""
    local_objs = []

    def rot_pt(lx: float, ly: float, lz: float):
        c, s = math.cos(rot_y), math.sin(rot_y)
        wx = cx + lx * c + lz * s
        wz = cz - lx * s + lz * c
        return (wx, ly, wz)

    def add_local_box(sub: str, lpos, size, mat, lrot_x=0.0, lrot_z=0.0, bevel=0.006, bevel_segs=2, smooth=False, uv_scale=1.2):
        # Build in local space, then rotate around chair Y axis and translate to (cx, 0, cz)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        sx, sy, sz = size
        bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts)
        if bevel > 0.0004:
            b = min(bevel, min(sx, sy, sz) * 0.42)
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=bevel_segs, affect="EDGES", clamp_overlap=True)
        if lrot_x or lrot_z:
            mr = Matrix.Rotation(lrot_x, 4, "X") @ Matrix.Rotation(-lrot_z, 4, "Y")
            bmesh.ops.transform(bm, matrix=mr, verts=bm.verts)
        bmesh.ops.translate(bm, vec=bk.to_b(*lpos), verts=bm.verts)
        if rot_y:
            bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
        bmesh.ops.translate(bm, vec=bk.to_b(cx, 0.0, cz), verts=bm.verts)
        eff_smooth = smooth and (bevel > 0.003)
        local_objs.append(bk.finalize_mesh(f"{name}_{sub}", bm, mat, smooth=eff_smooth, uv_scale=uv_scale))

    # 1. Heavy Lathed Circular Chrome Hydraulic Base Pedestal (Y = 0.0 .. 0.42m)
    base_prof = [
        (0.315, 0.0),
        (0.312, 0.018),
        (0.285, 0.036),
        (0.220, 0.054),
        (0.135, 0.082),
        (0.102, 0.115),
        (0.098, 0.250),
        (0.110, 0.268),
        (0.076, 0.285),
        (0.068, 0.415),
        (0.115, 0.425),
    ]
    local_objs.append(bk.add_lathe(f"{name}_pedestal", (cx, 0.0, cz), base_prof, mats["chrome"], segs=28))
    # Black rubber anti-slip floor ring
    local_objs.append(bk.add_cylinder(f"{name}_floor_ring", (cx, 0.007, cz), 0.322, 0.318, 0.014, mats["dark_iron"], segs=28))

    # Hydraulic foot pump U-bar lever at rear-left of pedestal
    pump_pts = [
        rot_pt(-0.075, 0.17, -0.07),
        rot_pt(-0.18, 0.14, -0.25),
        rot_pt(0.0, 0.13, -0.34),
        rot_pt(0.18, 0.14, -0.25),
        rot_pt(0.075, 0.17, -0.07),
    ]
    local_objs.append(add_tube_path(f"{name}_pump_bar", pump_pts, 0.012, mats["chrome"], segs=10))

    # 2. Cast-Chrome Seat Chassis Frame (Y = 0.40 .. 0.51m) — flat-shaded crisp chrome plates (no smooth banding!)
    add_local_box("chassis_core", (0.0, 0.455, 0.01), (0.54, 0.10, 0.52), mats["chrome"], bevel=0.012, bevel_segs=2, smooth=False)
    for sgn in (-1.0, 1.0):
        add_local_box(f"chassis_rail_{sgn:+.0f}", (sgn * 0.278, 0.495, 0.02), (0.036, 0.085, 0.54), mats["chrome"], bevel=0.008, bevel_segs=2, smooth=False)
    # Side recline handle lever with chrome ball knob (right side of chair)
    lever_pts = [rot_pt(0.28, 0.50, -0.08), rot_pt(0.32, 0.62, -0.10), rot_pt(0.33, 0.72, -0.11)]
    local_objs.append(add_tube_path(f"{name}_recline_lever", lever_pts, 0.009, mats["chrome"], segs=10))
    local_objs.append(bk.add_lathe(f"{name}_lever_knob", rot_pt(0.33, 0.715, -0.11), [(0.008, 0.0), (0.020, 0.016), (0.018, 0.030), (0.004, 0.038)], mats["chrome"], segs=14))

    # 3. Plush Oxblood-Red Leather Seat Cushion (Top strictly at Y = 0.56m!)
    add_local_box("seat_cushion", (0.0, 0.505, 0.02), (0.51, 0.11, 0.50), mats["oxblood_smooth"], bevel=0.032, bevel_segs=3, smooth=True, uv_scale=1.35)

    # 4. Sculpted Curved Chrome Footrest & Calf-Rest Assembly (+Z front!)
    for sgn in (-1.0, 1.0):
        arm_f = [
            rot_pt(sgn * 0.23, 0.46, 0.26),
            rot_pt(sgn * 0.22, 0.34, 0.34),
            rot_pt(sgn * 0.21, 0.18, 0.42),
            rot_pt(sgn * 0.20, 0.14, 0.55),
        ]
        local_objs.append(add_tube_path(f"{name}_foot_arm_{sgn:+.0f}", arm_f, 0.014, mats["chrome"], segs=10))
    # Padded oxblood calf rest
    add_local_box("calf_rest_frame", (0.0, 0.33, 0.34), (0.42, 0.20, 0.036), mats["chrome"], lrot_x=-0.38, bevel=0.008, smooth=False)
    add_local_box("calf_rest_pad", (0.0, 0.335, 0.362), (0.37, 0.17, 0.042), mats["oxblood_smooth"], lrot_x=-0.38, bevel=0.014, bevel_segs=2, smooth=True)
    # Ribbed flip-up chrome footrest platform
    add_local_box("footrest_plate", (0.0, 0.145, 0.49), (0.40, 0.026, 0.22), mats["chrome"], lrot_x=0.14, bevel=0.006, smooth=False)
    for rz in (-0.06, -0.02, 0.02, 0.06):
        add_local_box(f"foot_rib_{rz:.2f}", (0.0, 0.160 + rz * 0.14, 0.49 + rz), (0.34, 0.010, 0.014), mats["chrome"], lrot_x=0.14, bevel=0.003, smooth=False)
    # Curved chrome toe-guard hoop
    toe_pts = [
        rot_pt(-0.19, 0.14, 0.56),
        rot_pt(-0.18, 0.18, 0.62),
        rot_pt(0.0, 0.20, 0.65),
        rot_pt(0.18, 0.18, 0.62),
        rot_pt(0.19, 0.14, 0.56),
    ]
    local_objs.append(add_tube_path(f"{name}_toe_guard", toe_pts, 0.010, mats["chrome"], segs=10))

    # 5. Thick Diamond-Tufted Oxblood-Red Leather Backrest + Crisp Chrome Art-Deco Wrap Bezel (Y = 0.55 .. 1.07m)
    add_local_box("back_shell_chrome", (0.0, 0.81, -0.255), (0.51, 0.51, 0.042), mats["chrome"], lrot_x=-0.16, bevel=0.012, bevel_segs=2, smooth=False)
    add_local_box("back_rear_leather", (0.0, 0.81, -0.276), (0.42, 0.42, 0.016), mats["oxblood_smooth"], lrot_x=-0.16, bevel=0.005, smooth=False)
    # Iconic horizontal vintage chrome towel-bar grab handle on rear of backrest (visible cleanly in Cam 03!)
    towel_bar_pts = [
        rot_pt(-0.18, 0.92, -0.29),
        rot_pt(-0.18, 0.92, -0.34),
        rot_pt(0.18, 0.92, -0.34),
        rot_pt(0.18, 0.92, -0.29),
    ]
    local_objs.append(add_tube_path(f"{name}_rear_bar", towel_bar_pts, 0.009, mats["chrome"], segs=10))
    # Smooth oxblood leather welt backing + crisp diamond-tufted cushion front (tighter bevel eliminates corner stretch!)
    add_local_box("back_cushion_welt", (0.0, 0.815, -0.224), (0.48, 0.49, 0.068), mats["oxblood_smooth"], lrot_x=-0.16, bevel=0.024, bevel_segs=3, smooth=True)
    add_local_box("back_cushion_tufted", (0.0, 0.815, -0.188), (0.43, 0.44, 0.072), mats["oxblood_tufted"], lrot_x=-0.16, bevel=0.020, bevel_segs=3, smooth=True, uv_scale=1.65)

    # 6. Sculpted Smoothly Sweeping Cast-Chrome Armrests with Padded Oxblood Leather Arm Pads
    for sgn in (-1.0, 1.0):
        arm_frame = [
            rot_pt(sgn * 0.264, 0.72, -0.21),
            rot_pt(sgn * 0.276, 0.72, -0.05),
            rot_pt(sgn * 0.276, 0.718, 0.12),
            rot_pt(sgn * 0.276, 0.706, 0.21),
            rot_pt(sgn * 0.276, 0.665, 0.245),
            rot_pt(sgn * 0.276, 0.595, 0.252),
            rot_pt(sgn * 0.276, 0.515, 0.236),
        ]
        local_objs.append(add_tube_path(f"{name}_arm_chrome_{sgn:+.0f}", arm_frame, 0.019, mats["chrome"], segs=12))
        add_local_box(f"arm_pad_{sgn:+.0f}", (sgn * 0.276, 0.742, 0.00), (0.068, 0.036, 0.35), mats["oxblood_smooth"], bevel=0.014, bevel_segs=2, smooth=True)

    # 7. Adjustable Headrest on Twin Chrome Posts (Y = 1.06 .. 1.29m)
    for sgn in (-0.065, 0.065):
        local_objs.append(bk.add_cylinder(f"{name}_hr_post_{sgn:+.2f}", rot_pt(sgn, 1.11, -0.295), 0.009, 0.009, 0.14, mats["chrome"], segs=10))
    add_local_box("headrest_back", (0.0, 1.21, -0.305), (0.25, 0.125, 0.030), mats["chrome"], lrot_x=-0.12, bevel=0.008, smooth=False)
    add_local_box("headrest_pad", (0.0, 1.215, -0.270), (0.24, 0.135, 0.085), mats["oxblood_smooth"], lrot_x=-0.12, bevel=0.032, bevel_segs=3, smooth=True)

    return bk.join_objects_into(name, local_objs, parent=parent)


def build_chesterfield_sofa(name: str, cx: float, cz: float, mats: dict, parent=None):
    """Standalone tufted oxblood-chestnut leather Chesterfield waiting sofa along right wall (+X), facing -X.
    Seat top strictly at Y = 0.45m! Width along Z = 2.30m, depth along X = 0.90m."""
    objs = []
    sofa_len = 2.30
    inner_len = 1.80

    # 1. Turned mahogany bun feet (Y = 0.0 .. 0.09m)
    foot_prof = [(0.022, 0.0), (0.044, 0.032), (0.046, 0.062), (0.032, 0.090)]
    for fx in (cx - 0.36, cx + 0.34):
        for fz in (cz - sofa_len * 0.44, cz + sofa_len * 0.44):
            objs.append(bk.add_lathe(f"{name}_foot_{fx:.2f}_{fz:.2f}", (fx, 0.0, fz), foot_prof, mats["mahogany"], segs=14))

    # 2. Lower frame base apron + front studded rail (Y = 0.09 .. 0.29m)
    objs.append(bk.add_box(f"{name}_base", (cx + 0.02, 0.19, cz), (0.82, 0.20, sofa_len - 0.08), mats["chestnut_smooth"], bevel=0.018, bevel_segs=2, smooth=True))
    # Brass nailhead trim along lower front edge
    for k in range(17):
        nz = cz - inner_len * 0.48 + k * (inner_len * 0.96 / 16.0)
        objs.append(bk.add_cylinder(f"{name}_stud_b_{k}", (cx - 0.392, 0.24, nz), 0.007, 0.007, 0.008, mats["brass"], segs=8, axis="X"))

    # 3. Three Plush Beveled Seat Cushions (Y = 0.28 .. 0.45m -> top STRICTLY at Y = 0.45m!)
    cush_w = inner_len / 3.0
    for i in range(3):
        cz_i = cz + (i - 1) * cush_w
        objs.append(bk.add_box(
            f"{name}_seat_{i}", (cx - 0.06, 0.365, cz_i), (0.64, 0.17, cush_w - 0.012),
            mats["chestnut_smooth"], bevel=0.038, bevel_segs=3, smooth=True, uv_scale=1.25
        ))

    # 4. Deep Button-Tufted Chesterfield Backrest (Y = 0.42 .. 0.86m) + Rolled Top Bolster
    objs.append(bk.add_box(
        f"{name}_back_outer", (cx + 0.34, 0.56, cz), (0.18, 0.58, sofa_len - 0.06),
        mats["chestnut_smooth"], bevel=0.024, bevel_segs=2, smooth=True
    ))
    objs.append(bk.add_box(
        f"{name}_back_tufted", (cx + 0.24, 0.62, cz), (0.20, 0.44, inner_len + 0.08),
        mats["chestnut_tufted"], rot_z=0.10, bevel=0.044, bevel_segs=3, smooth=True, uv_scale=1.45
    ))
    # Sculpted continuous rolled top bolster sweeping across back
    objs.append(add_tube_path(
        f"{name}_back_roll",
        [(cx + 0.29, 0.80, cz - sofa_len * 0.45), (cx + 0.29, 0.80, cz + sofa_len * 0.45)],
        0.105, mats["chestnut_tufted"], segs=16
    ))

    # 5. Iconic Sculpted Rolled Chesterfield Arms at both ends (Z = cz ± 0.96m)
    for sgn in (-1.0, 1.0):
        az = cz + sgn * (inner_len * 0.5 + 0.12)
        # Arm lower body
        objs.append(bk.add_box(
            f"{name}_arm_body_{sgn:+.0f}", (cx - 0.02, 0.46, az), (0.82, 0.54, 0.22),
            mats["chestnut_smooth"], bevel=0.032, bevel_segs=2, smooth=True
        ))
        # Iconic outward-curling rolled armrest bolster tube
        arm_roll_pts = [
            (cx + 0.30, 0.78, az + sgn * 0.01),
            (cx + 0.04, 0.77, az + sgn * 0.02),
            (cx - 0.28, 0.75, az + sgn * 0.03),
        ]
        objs.append(add_tube_path(f"{name}_arm_roll_{sgn:+.0f}", arm_roll_pts, 0.115, mats["chestnut_smooth"], segs=16))
        # Front scrolled arm medallion cap with brass nailhead arc
        objs.append(bk.add_cylinder(f"{name}_arm_scroll_{sgn:+.0f}", (cx - 0.39, 0.74, az + sgn * 0.03), 0.108, 0.108, 0.032, mats["chestnut_smooth"], segs=18, axis="X"))
        for k in range(7):
            ang = math.radians(-110 + k * 36)
            ny = 0.74 + 0.088 * math.sin(ang)
            nz = az + sgn * 0.03 + 0.088 * math.cos(ang)
            objs.append(bk.add_cylinder(f"{name}_arm_stud_{sgn:+.0f}_{k}", (cx - 0.408, ny, nz), 0.006, 0.006, 0.008, mats["brass"], segs=6, axis="X"))

    return bk.join_objects_into(name, objs, parent=parent)


def build_club_armchair(name: str, cx: float, cz: float, rot_y: float, mats: dict, parent=None):
    """Standalone vintage tufted oxblood-chestnut leather club armchair. Seat top strictly at Y = 0.45m!"""
    objs = []

    def rot_pt(lx: float, ly: float, lz: float):
        c, s = math.cos(rot_y), math.sin(rot_y)
        return (cx + lx * c + lz * s, ly, cz - lx * s + lz * c)

    def add_local_box(sub: str, lpos, size, mat, lrot_x=0.0, bevel=0.020, bevel_segs=2, smooth=True, uv_scale=1.25):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        sx, sy, sz = size
        bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts)
        if bevel > 0.0004:
            b = min(bevel, min(sx, sy, sz) * 0.42)
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=bevel_segs, affect="EDGES", clamp_overlap=True)
        if lrot_x:
            bmesh.ops.transform(bm, matrix=Matrix.Rotation(lrot_x, 4, "X"), verts=bm.verts)
        bmesh.ops.translate(bm, vec=bk.to_b(*lpos), verts=bm.verts)
        if rot_y:
            bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
        bmesh.ops.translate(bm, vec=bk.to_b(cx, 0.0, cz), verts=bm.verts)
        objs.append(bk.finalize_mesh(f"{name}_{sub}", bm, mat, smooth=smooth, uv_scale=uv_scale))

    # 4 turned mahogany legs (Y = 0.0 .. 0.12m)
    leg_prof = [(0.018, 0.0), (0.034, 0.055), (0.036, 0.095), (0.028, 0.125)]
    for lx in (-0.34, 0.34):
        for lz in (-0.32, 0.30):
            objs.append(bk.add_lathe(f"{name}_leg_{lx:.2f}_{lz:.2f}", rot_pt(lx, 0.0, lz), leg_prof, mats["mahogany"], segs=12))

    # Base apron (Y = 0.12 .. 0.28m)
    add_local_box("base", (0.0, 0.20, -0.01), (0.82, 0.17, 0.78), mats["chestnut_smooth"], bevel=0.018)
    # Plush seat cushion (Y = 0.28 .. 0.45m -> seat top STRICTLY at Y = 0.45m!)
    add_local_box("seat", (0.0, 0.365, 0.05), (0.58, 0.17, 0.58), mats["chestnut_smooth"], bevel=0.038, bevel_segs=3)
    # High tufted backrest (Y = 0.44 .. 0.90m)
    add_local_box("back_outer", (0.0, 0.58, -0.34), (0.80, 0.62, 0.16), mats["chestnut_smooth"], lrot_x=-0.12, bevel=0.030)
    add_local_box("back_tufted", (0.0, 0.65, -0.25), (0.60, 0.48, 0.18), mats["chestnut_tufted"], lrot_x=-0.14, bevel=0.042, bevel_segs=3, uv_scale=1.45)
    # Rolled top crest
    objs.append(add_tube_path(f"{name}_crest", [rot_pt(-0.34, 0.87, -0.31), rot_pt(0.0, 0.89, -0.32), rot_pt(0.34, 0.87, -0.31)], 0.088, mats["chestnut_tufted"], segs=14))
    # Rolled club arms left & right
    for sgn in (-1.0, 1.0):
        add_local_box(f"arm_wall_{sgn:+.0f}", (sgn * 0.34, 0.43, 0.0), (0.16, 0.46, 0.74), mats["chestnut_smooth"], bevel=0.028)
        arm_pts = [rot_pt(sgn * 0.35, 0.68, -0.28), rot_pt(sgn * 0.35, 0.65, 0.04), rot_pt(sgn * 0.35, 0.62, 0.32)]
        objs.append(add_tube_path(f"{name}_arm_roll_{sgn:+.0f}", arm_pts, 0.088, mats["chestnut_smooth"], segs=14))

    return bk.join_objects_into(name, objs, parent=parent)


def build_bentwood_coat_rack(name: str, cx: float, cz: float, mats: dict, parent=None):
    """Lathed vintage bentwood standing coat rack with sweeping legs, umbrella hoop & 8 curved S-hooks."""
    objs = []
    # Turned central mahogany/walnut column (Y = 0.08 .. 1.90m)
    post_prof = [
        (0.028, 0.08),
        (0.034, 0.16),
        (0.026, 0.56),
        (0.032, 0.60),
        (0.024, 0.64),
        (0.022, 1.50),
        (0.034, 1.56),
        (0.024, 1.62),
        (0.032, 1.76),
        (0.016, 1.82),
        (0.022, 1.86),
        (0.005, 1.92),
    ]
    objs.append(bk.add_lathe(f"{name}_post", (cx, 0.0, cz), post_prof, mats["walnut"], segs=16))

    # 4 sweeping bentwood legs
    for k in range(4):
        ang = math.radians(k * 90 + 45)
        ca, sa = math.cos(ang), math.sin(ang)
        leg_pts = [
            (cx + ca * 0.02, 0.60, cz + sa * 0.02),
            (cx + ca * 0.10, 0.50, cz + sa * 0.10),
            (cx + ca * 0.18, 0.28, cz + sa * 0.18),
            (cx + ca * 0.27, 0.08, cz + sa * 0.27),
            (cx + ca * 0.30, 0.015, cz + sa * 0.30),
        ]
        objs.append(add_tube_path(f"{name}_leg_{k}", leg_pts, 0.014, mats["walnut"], segs=8))

    # Circular bentwood umbrella ring at Y = 0.56m
    hoop_pts = []
    for i in range(20):
        a = 2.0 * math.pi * i / 20
        hoop_pts.append((cx + 0.165 * math.cos(a), 0.55, cz + 0.165 * math.sin(a)))
    objs.append(add_tube_path(f"{name}_hoop", hoop_pts, 0.011, mats["walnut"], segs=8, closed=True))

    # 8 sweeping S-curved bentwood coat hooks (4 upper large, 4 lower alternating)
    for k in range(4):
        ang = math.radians(k * 90)
        ca, sa = math.cos(ang), math.sin(ang)
        hook_hi = [
            (cx + ca * 0.02, 1.56, cz + sa * 0.02),
            (cx + ca * 0.12, 1.62, cz + sa * 0.12),
            (cx + ca * 0.24, 1.72, cz + sa * 0.24),
            (cx + ca * 0.27, 1.82, cz + sa * 0.27),
            (cx + ca * 0.22, 1.86, cz + sa * 0.22),
            (cx + ca * 0.16, 1.82, cz + sa * 0.16),
        ]
        objs.append(add_tube_path(f"{name}_hook_hi_{k}", hook_hi, 0.010, mats["walnut"], segs=8))

        ang2 = math.radians(k * 90 + 45)
        ca2, sa2 = math.cos(ang2), math.sin(ang2)
        hook_lo = [
            (cx + ca2 * 0.02, 1.48, cz + sa2 * 0.02),
            (cx + ca2 * 0.11, 1.50, cz + sa2 * 0.11),
            (cx + ca2 * 0.18, 1.57, cz + sa2 * 0.18),
            (cx + ca2 * 0.16, 1.62, cz + sa2 * 0.16),
        ]
        objs.append(add_tube_path(f"{name}_hook_lo_{k}", hook_lo, 0.009, mats["walnut"], segs=8))

    return bk.join_objects_into(name, objs, parent=parent)


def build_barbicide_jar(name: str, cx: float, base_y: float, cz: float, scale: float, mats: dict):
    """Iconic blue glass Barbicide disinfectant jar with chrome base, domed lid & top knob."""
    objs = []
    r = 0.056 * scale
    h = 0.22 * scale
    # Chrome base pedestal collar
    objs.append(bk.add_cylinder(f"{name}_base", (cx, base_y + 0.012 * scale, cz), r * 1.12, r * 1.06, 0.024 * scale, mats["chrome"], segs=22))
    # Deep sapphire-cobalt liquid core with BARBICIDE cylindrical UV label oriented toward +X/+Z (Cam 05 & Cam 02!)
    objs.append(add_cylindrical_uv_cylinder(f"{name}_liquid", (cx, base_y + 0.024 * scale + h * 0.48, cz), r * 0.94, h * 0.92, mats["barbicide_blue"], segs=24, rot_z=math.radians(-145)))
    # Outer clear glass cylinder (single-sided low-haze!)
    objs.append(add_cylindrical_uv_cylinder(f"{name}_glass", (cx, base_y + 0.024 * scale + h * 0.50, cz), r * 1.02, h, mats["glass_storefront"], segs=24))
    # Lathed domed chrome lid + lift knob
    lid_y = base_y + 0.024 * scale + h
    lid_prof = [
        (r * 1.08, 0.0),
        (r * 1.06, 0.016 * scale),
        (r * 0.84, 0.036 * scale),
        (r * 0.36, 0.050 * scale),
        (r * 0.14, 0.058 * scale),
        (r * 0.26, 0.072 * scale),
        (r * 0.22, 0.084 * scale),
        (0.004, 0.090 * scale),
    ]
    objs.append(bk.add_lathe(f"{name}_lid", (cx, lid_y, cz), lid_prof, mats["chrome"], segs=22))
    return bk.join_objects_into(name, objs)


def build_tonic_bottle(name: str, cx: float, base_y: float, cz: float, h: float, r: float, mat_body, mat_cap):
    """Lathed vintage apothecary hair tonic / cologne bottle."""
    prof = [
        (r * 0.96, 0.0),
        (r, h * 0.08),
        (r, h * 0.62),
        (r * 0.72, h * 0.74),
        (r * 0.34, h * 0.82),
        (r * 0.34, h * 0.96),
        (r * 0.42, h),
    ]
    b = bk.add_lathe(f"{name}_body", (cx, base_y, cz), prof, mat_body, segs=16)
    cap = bk.add_cylinder(f"{name}_cap", (cx, base_y + h + 0.014, cz), r * 0.38, r * 0.35, 0.028, mat_cap, segs=14)
    return bk.join_objects_into(name, [b, cap])


def build_towel_stack(name: str, cx: float, base_y: float, cz: float, count: int, width: float, depth: float, mats: dict):
    """Neat stack of plush folded white cotton hot towels."""
    objs = []
    th = 0.038
    for i in range(count):
        jy = base_y + (i + 0.5) * th
        rot = (i % 2 - 0.5) * 0.035
        objs.append(bk.add_box(
            f"{name}_t{i}", (cx, jy, cz), (width, th - 0.002, depth),
            mats["towel_white"], rot_y=rot, bevel=0.014, bevel_segs=2, smooth=True, uv_scale=2.2
        ))
    return bk.join_objects_into(name, objs)


def build_shampoo_sink(name: str, cx: float, wall_z: float, mats: dict):
    """Wall-mounted white glazed porcelain barber shampoo sink basin with curved neck cutout & chrome faucet."""
    objs = []
    # Main sculpted white ceramic basin (lathed oval-ish bowl stretched slightly via box + lathe hybrid)
    rim_y = 0.86
    # Outer ceramic pedestal shroud / underside curve
    bowl_prof = [
        (0.08, 0.0),
        (0.16, 0.04),
        (0.24, 0.11),
        (0.29, 0.19),
        (0.30, 0.24),
        (0.27, 0.25),
        (0.23, 0.22),
        (0.18, 0.12),
        (0.06, 0.07),
    ]
    bowl = bk.add_lathe(f"{name}_bowl", (cx, rim_y - 0.24, wall_z + 0.30), bowl_prof, mats["ceramic_white"], segs=26)
    objs.append(bowl)
    # Ceramic backsplash deck against rear wall
    objs.append(bk.add_box(f"{name}_deck", (cx, rim_y - 0.03, wall_z + 0.09), (0.60, 0.14, 0.18), mats["ceramic_white"], bevel=0.018, bevel_segs=2, smooth=True))
    objs.append(bk.add_box(f"{name}_backsplash", (cx, rim_y + 0.06, wall_z + 0.025), (0.60, 0.12, 0.05), mats["ceramic_white"], bevel=0.010, smooth=True))
    # Chrome faucet mixer & swan-neck spout + twin handles
    objs.append(bk.add_box(f"{name}_mixer", (cx, rim_y + 0.06, wall_z + 0.11), (0.18, 0.045, 0.055), mats["chrome"], bevel=0.008, smooth=True))
    spout_pts = [
        (cx, rim_y + 0.08, wall_z + 0.11),
        (cx, rim_y + 0.18, wall_z + 0.12),
        (cx, rim_y + 0.21, wall_z + 0.19),
        (cx, rim_y + 0.15, wall_z + 0.24),
    ]
    objs.append(add_tube_path(f"{name}_spout", spout_pts, 0.011, mats["chrome"], segs=10))
    for sgn in (-0.075, 0.075):
        objs.append(bk.add_cylinder(f"{name}_knob_{sgn:+.2f}", (cx + sgn, rim_y + 0.095, wall_z + 0.11), 0.016, 0.018, 0.035, mats["chrome"], segs=12))
    # Black/chrome sprayer hose loop
    hose_pts = [
        (cx + 0.12, rim_y + 0.06, wall_z + 0.12),
        (cx + 0.14, rim_y + 0.02, wall_z + 0.20),
        (cx + 0.12, rim_y - 0.06, wall_z + 0.24),
    ]
    objs.append(add_tube_path(f"{name}_sprayer", hose_pts, 0.008, mats["dark_iron"], segs=8))
    # Chrome P-trap drain pipe underneath into wall
    drain_pts = [
        (cx, rim_y - 0.23, wall_z + 0.30),
        (cx, rim_y - 0.42, wall_z + 0.30),
        (cx, rim_y - 0.47, wall_z + 0.24),
        (cx, rim_y - 0.41, wall_z + 0.18),
        (cx, rim_y - 0.41, wall_z + 0.01),
    ]
    objs.append(add_tube_path(f"{name}_ptrap", drain_pts, 0.018, mats["chrome"], segs=10))
    return bk.join_objects_into(name, objs)


def build_arched_mirror_bay(name: str, wall_x: float, cz: float, bay_w: float, y_bot: float, y_top: float,
                            mats: dict) -> list:
    """Build one tall arched brass-framed mirror set into ornate dark mahogany paneling.
    Returns list of mesh objects to be batched into left backbar."""
    objs = []
    half_w = bay_w * 0.5
    arch_r = half_w
    spring_y = y_top - arch_r

    # 1. Arched mirror face polygon (extruded thin slab in YZ plane at wall_x + 0.036)
    pts_mirror = [
        (cz - half_w + 0.018, y_bot + 0.018),
        (cz + half_w - 0.018, y_bot + 0.018),
    ]
    n_arc = 18
    for i in range(n_arc + 1):
        ang = math.pi * i / n_arc  # 0 (+Z side) -> pi (-Z side)
        az = cz + (arch_r - 0.018) * math.cos(ang)
        ay = spring_y + (arch_r - 0.018) * math.sin(ang)
        pts_mirror.append((az, ay))
    mirror_obj = bk.add_extruded_profile(
        f"{name}_mirror_glass", pts_mirror, 0.014, (wall_x + 0.038, 0.0, 0.0),
        mats["mirror"], plane="YZ", bevel=0.002, smooth=False, uv_scale=1.0
    )
    # Normalize mirror glass UVs strictly to [0..1] so warm studio sheen has ZERO tiling seam!
    bm_m = bmesh.new()
    bm_m.from_mesh(mirror_obj.data)
    bk.box_project_uvs(bm_m, scale=1.0, fit_01=True)
    bm_m.to_mesh(mirror_obj.data)
    bm_m.free()
    objs.append(mirror_obj)

    # 2. Gleaming Brass Arched Frame Molding (continuous swept tube around sides, arch & sill!)
    frame_pts = [
        (wall_x + 0.056, y_bot + 0.012, cz - half_w + 0.006),
        (wall_x + 0.056, spring_y, cz - half_w + 0.006),
    ]
    for i in range(n_arc + 1):
        ang = math.pi * (1.0 - i / n_arc)  # pi (-Z) -> 0 (+Z)
        az = cz + (arch_r - 0.006) * math.cos(ang)
        ay = spring_y + (arch_r - 0.006) * math.sin(ang)
        frame_pts.append((wall_x + 0.056, ay, az))
    frame_pts.append((wall_x + 0.056, y_bot + 0.012, cz + half_w - 0.006))
    objs.append(add_tube_path(f"{name}_brass_arch", frame_pts, 0.022, mats["brass"], segs=12, closed=False))
    # Bottom brass sill molding bar
    objs.append(bk.add_box(f"{name}_brass_sill", (wall_x + 0.056, y_bot + 0.012, cz), (0.046, 0.038, bay_w + 0.018), mats["brass"], bevel=0.006))

    # 3. Mahogany spandrel corner fillers above arch left & right (clean architectural woodwork!)
    for sgn in (-1.0, 1.0):
        # Corner triangle-ish spandrel molding block
        sp_pts = [
            (cz + sgn * (half_w + 0.02), spring_y + arch_r * 0.15),
            (cz + sgn * (half_w + 0.02), y_top + 0.14),
            (cz + sgn * (half_w * 0.18), y_top + 0.14),
        ]
        # Follow outer arch curve cleanly with 5 points so spandrel never overlaps mirror glass
        for k in range(1, 6):
            frac = k / 6.0
            ang = math.pi * 0.5 - sgn * frac * (math.pi * 0.44)
            az = cz + (arch_r + 0.018) * math.cos(ang)
            ay = spring_y + (arch_r + 0.018) * math.sin(ang)
            sp_pts.append((az, ay))
        objs.append(bk.add_extruded_profile(
            f"{name}_spandrel_{sgn:+.0f}", sp_pts, 0.044, (wall_x + 0.048, 0.0, 0.0),
            mats["mahogany"], plane="YZ", bevel=0.004, smooth=False, uv_scale=0.8
        ))

    return objs


# =============================================================================
# MAIN SCENE ASSEMBLY
# =============================================================================

def _find_tex_python() -> str:
    """Find a Python 3.10+ interpreter with numpy and Pillow installed."""
    candidates = [
        "/opt/homebrew/bin/python3.12",
        "/opt/homebrew/bin/python3.11",
        "/opt/homebrew/bin/python3",
        "python3",
    ]
    for cand in candidates:
        try:
            r = subprocess.run(
                [cand, "-c", "import sys, numpy, PIL; assert sys.version_info >= (3, 10)"],
                capture_output=True,
                timeout=5,
            )
            if r.returncode == 0:
                return cand
        except Exception:
            pass
    return "python3"


def build_barber_shop():
    tex_dir = os.path.join(REPO_ROOT, "build_tmp", "barber_shop", "textures")
    glb_path = os.path.join(REPO_ROOT, "public", "worlds", "assets", "shops", "mod_barber_shop.glb")

    # Step 1: Generate PBR textures using Python 3.10+ (with numpy + Pillow)
    tex_py = _find_tex_python()
    subprocess.run([tex_py, os.path.abspath(__file__), "--gen-textures", tex_dir], check=True)

    # Step 2: Reset Blender scene
    bk.reset_scene()
    root = bk.make_empty_group("shop_barber_shop_root")

    # Step 3: Build ALL materials (100% PBR wired + protected glass & emissive names)
    mats = {
        "brick_ext": bk.make_pbr_mat("mat_brick_ext", tex_dir, "brick_ext", uv_scale=(1.0, 1.0), normal_strength=1.18),
        "green_wood": bk.make_pbr_mat("mat_wood_green_storefront", tex_dir, "wood_green_storefront", uv_scale=(1.0, 1.0), normal_strength=0.38, clearcoat=0.14),
        "fascia_right": bk.make_pbr_mat("mat_fascia_green_gilded", tex_dir, "fascia_green_gilded", uv_scale=(1.0, 1.0), normal_strength=0.35, clearcoat=0.16),
        "mahogany": bk.make_pbr_mat("mat_wood_mahogany", tex_dir, "wood_mahogany", uv_scale=(1.0, 1.0), normal_strength=0.36, clearcoat=0.26),
        "walnut": bk.make_pbr_mat("mat_wood_walnut", tex_dir, "wood_walnut", uv_scale=(1.0, 1.0), normal_strength=0.36, clearcoat=0.20),
        "plaster": bk.make_pbr_mat("mat_plaster_aged", tex_dir, "plaster_aged", uv_scale=(1.0, 1.0), normal_strength=0.65),
        "floor_checker": bk.make_pbr_mat("mat_floor_checker", tex_dir, "floor_checker", uv_scale=(1.0, 1.0), normal_strength=0.88, clearcoat=0.20),
        "ceiling_tin": bk.make_pbr_mat("mat_ceiling_tin", tex_dir, "ceiling_tin", uv_scale=(1.0, 1.0), normal_strength=1.25),
        "marble": bk.make_pbr_mat("mat_marble_white", tex_dir, "marble_white", uv_scale=(1.0, 1.0), normal_strength=0.45, clearcoat=0.52),
        "oxblood_tufted": bk.make_pbr_mat("mat_leather_oxblood_tufted", tex_dir, "leather_oxblood_tufted", uv_scale=(1.0, 1.0), normal_strength=1.05, clearcoat=0.14),
        "oxblood_smooth": bk.make_pbr_mat("mat_leather_oxblood_smooth", tex_dir, "leather_oxblood_smooth", uv_scale=(1.0, 1.0), normal_strength=0.55, clearcoat=0.14),
        "chestnut_tufted": bk.make_pbr_mat("mat_leather_chestnut_tufted", tex_dir, "leather_chestnut_tufted", uv_scale=(1.0, 1.0), normal_strength=1.05, clearcoat=0.12),
        "chestnut_smooth": bk.make_pbr_mat("mat_leather_chestnut_smooth", tex_dir, "leather_chestnut_smooth", uv_scale=(1.0, 1.0), normal_strength=0.55, clearcoat=0.12),
        "chrome": bk.make_pbr_mat("mat_metal_chrome", tex_dir, "metal_chrome", uv_scale=(1.0, 1.0), normal_strength=0.22),
        "brass": bk.make_pbr_mat("mat_metal_brass", tex_dir, "metal_brass", uv_scale=(1.0, 1.0), normal_strength=0.38),
        "mirror": bk.make_pbr_mat("mat_metal_mirror", tex_dir, "metal_mirror", uv_scale=(1.0, 1.0), normal_strength=0.08, clearcoat=0.80),
        "dark_iron": bk.make_pbr_mat("mat_metal_dark_iron", tex_dir, "metal_dark_iron", uv_scale=(1.0, 1.0), normal_strength=0.45),
        "ceramic_white": bk.make_pbr_mat("mat_ceramic_white", tex_dir, "ceramic_white", uv_scale=(1.0, 1.0), normal_strength=0.20, clearcoat=0.85),
        "towel_white": bk.make_pbr_mat("mat_towel_white", tex_dir, "towel_white", uv_scale=(1.0, 1.0), normal_strength=0.85),
        "stone_coping": bk.make_pbr_mat("mat_stone_coping", tex_dir, "stone_coping", uv_scale=(1.0, 1.0), normal_strength=0.80),
        "concrete_curb": bk.make_pbr_mat("mat_concrete_curb", tex_dir, "concrete_curb", uv_scale=(1.0, 1.0), normal_strength=0.80),
        "barbicide_blue": bk.make_pbr_mat("mat_barbicide_blue", tex_dir, "barbicide_blue", uv_scale=(1.0, 1.0), normal_strength=0.28, clearcoat=0.85),
        "bottle_amber": bk.make_pbr_mat("mat_bottle_amber", tex_dir, "bottle_amber", uv_scale=(1.0, 1.0), normal_strength=0.45, clearcoat=0.75),
        "bottle_emerald": bk.make_pbr_mat("mat_bottle_emerald", tex_dir, "bottle_emerald", uv_scale=(1.0, 1.0), normal_strength=0.45, clearcoat=0.75),
        "bottle_clear": bk.make_pbr_mat("mat_bottle_clear_tonic", tex_dir, "bottle_clear_tonic", uv_scale=(1.0, 1.0), normal_strength=0.45, clearcoat=0.70),
        "clock_face": bk.make_pbr_mat("mat_clock_face", tex_dir, "clock_face", uv_scale=(1.0, 1.0), normal_strength=0.25),
        "mag_01": bk.make_pbr_mat("mat_magazine_01", tex_dir, "magazine_01", uv_scale=(1.0, 1.0), normal_strength=0.20, clearcoat=0.35),
        "mag_02": bk.make_pbr_mat("mat_magazine_02", tex_dir, "magazine_02", uv_scale=(1.0, 1.0), normal_strength=0.20, clearcoat=0.35),
        "mag_03": bk.make_pbr_mat("mat_magazine_03", tex_dir, "magazine_03", uv_scale=(1.0, 1.0), normal_strength=0.20, clearcoat=0.35),
        # Protected glass & emissive materials
        "glass_storefront": bk.make_glass_mat("glass_storefront", tint=(0.78, 0.86, 0.88), alpha=0.13, roughness=0.05),
        "light_cove": bk.make_emissive_mat("light_cove", color=(1.0, 0.86, 0.62), strength=3.4),
        "emissive_sign": add_sign_mat(
            "emissive_sign_barber_shop",
            os.path.join(tex_dir, "sign_barber_shop_albedo.png"),
            os.path.join(tex_dir, "sign_barber_shop_emissive.png"),
            strength=1.50,
        ),
        "emissive_barber_pole": bk.make_emissive_mat(
            "emissive_barber_pole",
            tex_path=os.path.join(tex_dir, "barber_pole_emissive.png"),
            strength=2.25,
        ),
        "emissive_pendant": bk.make_emissive_mat("emissive_pendant_warm", color=(1.0, 0.86, 0.62), strength=5.4),
        "emissive_transom": bk.make_emissive_mat("emissive_rear_transom", color=(1.0, 0.86, 0.60), strength=1.25),
    }
    for i in range(1, 6):
        mats[f"print_{i:02d}"] = bk.make_pbr_mat(f"mat_sepia_print_{i:02d}", tex_dir, f"sepia_print_{i:02d}", uv_scale=(1.0, 1.0), normal_strength=0.35)

    # =========================================================================
    # ARCHITECTURAL SHELL (8.0m W x 7.5m D x 3.5m H, wall_t = 0.32m)
    # =========================================================================
    W, D, H = 8.0, 7.5, 3.5
    HW = W * 0.5  # 4.0
    WALL_T = 0.32
    EXT_T = 0.18
    INT_T = WALL_T - EXT_T  # 0.14
    WALL_H = H - 0.03  # 3.47m so wall_cap sits cleanly on top (3.47..3.50) with ZERO Z-fighting!

    shell_grp = bk.make_empty_group("room_shell", parent=root)
    roof_grp = bk.make_empty_group("roof_ceiling_group", parent=root)

    # 1. Classic Black-and-White Checkerboard Floor Slab (`floor_main`)
    # Strictly inset inside exterior wall footprint (X in [-3.99, +3.99], Z in [-7.49, -0.08]) so tile NEVER bleeds outside!
    bk.add_box("floor_main", (0.0, -0.06, -3.785), (W - 0.02, 0.12, D - 0.09),
               mats["floor_checker"], parent=shell_grp, uv_scale=0.625)

    shell_static = []
    # Concrete foundation curbs strictly under perimeter walls (top at Y = -0.004 so zero Z-fight with floor_main!)
    shell_static.append(bk.add_box("foundation_left", (-HW - WALL_T * 0.5, -0.062, -D * 0.5 - WALL_T * 0.5), (WALL_T, 0.116, D + WALL_T), mats["concrete_curb"]))
    shell_static.append(bk.add_box("foundation_right", (HW + WALL_T * 0.5, -0.062, -D * 0.5 - WALL_T * 0.5), (WALL_T, 0.116, D + WALL_T), mats["concrete_curb"]))
    shell_static.append(bk.add_box("foundation_back", (0.0, -0.062, -D - WALL_T * 0.5), (W + WALL_T * 2.0, 0.116, WALL_T), mats["concrete_curb"]))
    shell_static.append(bk.add_box("foundation_front_l", (-2.56, -0.062, -WALL_T * 0.5), (3.52, 0.116, WALL_T), mats["concrete_curb"]))
    shell_static.append(bk.add_box("foundation_front_r", (2.56, -0.062, -WALL_T * 0.5), (3.52, 0.116, WALL_T), mats["concrete_curb"]))
    # Subtle stone door threshold plate bridging doorway cleanly from Z = 0 to Z = -0.32 (flush at Y = 0.002)
    shell_static.append(bk.add_box("door_threshold_plate", (0.0, 0.002, -0.16), (1.46, 0.006, 0.32), mats["stone_coping"]))
    # Weathered limestone exterior base plinth band along exterior left & right side walls (matches Ref 01!)
    shell_static.append(bk.add_box("ext_curb_left", (-HW - WALL_T - 0.014, 0.08, -D * 0.5 - WALL_T * 0.5), (0.028, 0.16, D + WALL_T + 0.02), mats["stone_coping"], bevel=0.005))
    shell_static.append(bk.add_box("ext_curb_right", (HW + WALL_T + 0.014, 0.08, -D * 0.5 - WALL_T * 0.5), (0.028, 0.16, D + WALL_T + 0.02), mats["stone_coping"], bevel=0.005))

    # 2. Solid Perimeter Walls (Left -X, Right +X, Back -Z) — top strictly at WALL_H = 3.47m (ZERO Z-fighting!)
    side_ext_len = D + WALL_T - EXT_T
    side_ext_cz = -EXT_T - side_ext_len * 0.5
    shell_static.append(bk.add_box("wall_ext_left", (-HW - INT_T - EXT_T * 0.5, WALL_H * 0.5, side_ext_cz),
                                   (EXT_T, WALL_H, side_ext_len), mats["brick_ext"], uv_scale=0.78))
    shell_static.append(bk.add_box("wall_int_left", (-HW - INT_T * 0.5, WALL_H * 0.5, -D * 0.5 - 0.12),
                                   (INT_T, WALL_H, D - 0.24), mats["plaster"], uv_scale=0.40))
    shell_static.append(bk.add_box("wall_ext_right", (HW + INT_T + EXT_T * 0.5, WALL_H * 0.5, side_ext_cz),
                                   (EXT_T, WALL_H, side_ext_len), mats["brick_ext"], uv_scale=0.78))
    for pz in (-1.8, -4.4, -6.8):
        shell_static.append(bk.add_box(f"wall_ext_right_pilaster_{pz:.1f}", (HW + WALL_T + 0.025, WALL_H * 0.5, pz),
                                       (0.05, WALL_H, 0.38), mats["brick_ext"], uv_scale=0.78))
    shell_static.append(bk.add_box("wall_int_right", (HW + INT_T * 0.5, WALL_H * 0.5, -D * 0.5 - 0.12),
                                   (INT_T, WALL_H, D - 0.24), mats["plaster"], uv_scale=0.40))
    shell_static.append(bk.add_box("wall_ext_back", (0.0, WALL_H * 0.5, -D - INT_T - EXT_T * 0.5),
                                   (W + WALL_T * 2.0, WALL_H, EXT_T), mats["brick_ext"], uv_scale=0.78))
    shell_static.append(bk.add_box("wall_int_back", (0.0, WALL_H * 0.5, -D - INT_T * 0.5),
                                   (W, WALL_H, INT_T), mats["plaster"], uv_scale=0.40))

    # Clean stone/concrete top wall caps strictly on top (Y = 3.47 .. 3.50m) — ZERO Z-fighting in cutaway!
    shell_static.append(bk.add_box("wall_cap_left", (-HW - WALL_T * 0.5, H - 0.015, -D * 0.5 - WALL_T * 0.5), (WALL_T, 0.03, D + WALL_T), mats["stone_coping"]))
    shell_static.append(bk.add_box("wall_cap_right", (HW + WALL_T * 0.5, H - 0.015, -D * 0.5 - WALL_T * 0.5), (WALL_T, 0.03, D + WALL_T), mats["stone_coping"]))
    shell_static.append(bk.add_box("wall_cap_back", (0.0, H - 0.015, -D - WALL_T * 0.5), (W + WALL_T * 2.0, 0.03, WALL_T), mats["stone_coping"]))
    shell_static.append(bk.add_box("wall_cap_front", (0.0, H - 0.015, -WALL_T * 0.5), (W + WALL_T * 2.0, 0.03, WALL_T), mats["stone_coping"]))

    # 3. Front Storefront Facade (Z = 0 to -0.32m)
    door_w = 1.44
    door_h = 2.28
    win_sill = 0.58
    win_top = 2.74
    jamb_w = 0.10

    shell_static.append(bk.add_box("pier_left_ext", (-4.07, WALL_H * 0.5, -EXT_T * 0.5), (0.50, WALL_H, EXT_T), mats["brick_ext"], uv_scale=0.78))
    shell_static.append(bk.add_box("pier_left_int", (-3.91, WALL_H * 0.5, -EXT_T - INT_T * 0.5), (0.18, WALL_H, INT_T), mats["plaster"], uv_scale=0.40))

    shell_static.append(bk.add_box("pier_right_ext", (4.07, WALL_H * 0.5, -EXT_T * 0.5), (0.50, WALL_H, EXT_T), mats["brick_ext"], uv_scale=0.78))
    shell_static.append(bk.add_box("pier_right_int", (3.91, WALL_H * 0.5, -EXT_T - INT_T * 0.5), (0.18, WALL_H, INT_T), mats["plaster"], uv_scale=0.40))

    shell_static.append(bk.add_box("pier_mid_barber", (1.06, WALL_H * 0.5, -WALL_T * 0.5), (0.44, WALL_H, WALL_T + 0.02), mats["brick_ext"], uv_scale=0.78))
    for px, pw in ((-4.07, 0.54), (1.06, 0.48), (4.07, 0.54)):
        shell_static.append(bk.add_box(f"pier_plinth_{px:.2f}", (px, 0.085, -0.02), (pw, 0.17, 0.10), mats["stone_coping"], bevel=0.008))

    hdr_h = WALL_H - win_top
    shell_static.append(bk.add_box("front_header_ext", (0.0, win_top + hdr_h * 0.5, -EXT_T * 0.5), (W + WALL_T * 2.0, hdr_h, EXT_T), mats["brick_ext"], uv_scale=0.78))
    shell_static.append(bk.add_box("front_header_int", (0.0, win_top + hdr_h * 0.5, -EXT_T - INT_T * 0.5), (W, hdr_h, INT_T), mats["plaster"], uv_scale=0.40))

    # Gilded Forest-Green Fascia Signboard (`emissive_sign_barber_shop`: "BARBER SHOP") spanning Left Window + Doorway!
    # X in [-3.82, +0.84] -> width 4.66m, center X = -1.49, Y in [2.76, 3.38]
    shell_static.append(bk.add_box("fascia_left_frame", (-1.49, 3.07, 0.024), (4.66, 0.62, 0.056), mats["green_wood"], bevel=0.006))
    shell_static.append(bk.add_box("fascia_left_trim_bot", (-1.49, 2.76, 0.044), (4.70, 0.044, 0.085), mats["green_wood"], bevel=0.005))
    shell_static.append(bk.add_box("fascia_left_trim_top", (-1.49, 3.37, 0.044), (4.70, 0.044, 0.085), mats["green_wood"], bevel=0.005))
    add_facing_panel("sign_barber_shop_face", (-1.49, 3.07, 0.055), 4.54, 0.54,
                     mats["emissive_sign"], parent=shell_grp, facing="+Z", thickness=0.005)
    # 2 small dark-green/brass sign downlight housings under cornice over "BARBER SHOP"
    for slx in (-2.55, -0.45):
        shell_static.append(bk.add_box(f"sign_lamp_box_{slx:.2f}", (slx, 3.39, 0.14), (0.28, 0.035, 0.08), mats["green_wood"], bevel=0.004))
        shell_static.append(bk.add_box(f"sign_lamp_glow_{slx:.2f}", (slx, 3.37, 0.14), (0.22, 0.012, 0.045), mats["emissive_pendant"]))

    # Right Forest-Green Gilded Fascia Panel (X in [+1.28, +3.82] -> width 2.54m, center X = +2.55)
    shell_static.append(bk.add_box("fascia_right_frame", (2.55, 3.07, 0.024), (2.54, 0.62, 0.056), mats["green_wood"], bevel=0.006))
    shell_static.append(bk.add_box("fascia_right_trim_bot", (2.55, 2.76, 0.044), (2.58, 0.044, 0.085), mats["green_wood"], bevel=0.005))
    shell_static.append(bk.add_box("fascia_right_trim_top", (2.55, 3.37, 0.044), (2.58, 0.044, 0.085), mats["green_wood"], bevel=0.005))
    add_facing_panel("fascia_right_panel", (2.55, 3.07, 0.055), 2.44, 0.52,
                     mats["fascia_right"], parent=shell_grp, facing="+Z", thickness=0.005)

    # Center Doorway Frame Jambs (strictly outside [-0.72, +0.72] clear opening!)
    shell_static.append(bk.add_box("door_jamb_left", (-0.77, win_top * 0.5, -WALL_T * 0.5), (jamb_w, win_top, WALL_T + 0.03), mats["green_wood"], bevel=0.008))
    shell_static.append(bk.add_box("door_jamb_right", (0.78, win_top * 0.5, -WALL_T * 0.5), (0.12, win_top, WALL_T + 0.03), mats["green_wood"], bevel=0.008))
    # Doorway transom bar + glazed transom above clear doorway height (Y = 2.28 .. 2.74)
    shell_static.append(bk.add_box("door_transom_bar", (0.0, door_h + 0.04, -0.16), (door_w + 0.14, 0.08, 0.12), mats["green_wood"], bevel=0.005))
    shell_static.append(bk.add_box("door_header_bar", (0.0, win_top - 0.035, -0.16), (door_w + 0.14, 0.07, 0.12), mats["green_wood"]))
    bk.add_panel_quad("glass_storefront_door_transom", (0.0, door_h + 0.08 + (win_top - door_h - 0.12) * 0.5, -0.18),
                      door_w, win_top - door_h - 0.12, mats["glass_storefront"], parent=shell_grp, facing="+Z", thickness=0.012)

    # Recessed Deep Forest-Green Storefront Windows (Left & Right, glass recessed 18cm at Z = -0.18!)
    win_bays = [
        ("left", -3.82, -0.82, 3),   # 3.00m wide, 3 transom divisions
        ("right", 1.28, 3.82, 4),    # 2.54m wide, 4 transom divisions (with center vertical mullion like Ref 01!)
    ]
    for side, x0, x1, n_transom in win_bays:
        wx = (x0 + x1) * 0.5
        span = x1 - x0
        # Deep forest-green painted wood bulkhead (Y = 0 .. 0.58)
        shell_static.append(bk.add_box(f"bulkhead_core_{side}", (wx, win_sill * 0.5, -WALL_T * 0.5), (span + 0.02, win_sill, WALL_T), mats["green_wood"], uv_scale=0.8))
        # Raised architectural recessed wainscoting panels on front & interior of green bulkhead
        n_pan = 2
        pw = (span - 0.28) / n_pan
        for pi in range(n_pan):
            px = x0 + 0.14 + (pi + 0.5) * pw
            # Exterior molded trim frame + raised bevel panel
            shell_static.append(bk.add_box(f"bulk_ext_frame_{side}_{pi}", (px, 0.30, 0.012), (pw - 0.10, 0.34, 0.024), mats["green_wood"], bevel=0.006))
            shell_static.append(bk.add_box(f"bulk_ext_in_{side}_{pi}", (px, 0.30, 0.022), (pw - 0.18, 0.24, 0.018), mats["green_wood"], bevel=0.005))
            # Interior molded trim frame
            shell_static.append(bk.add_box(f"bulk_int_frame_{side}_{pi}", (px, 0.30, -WALL_T - 0.010), (pw - 0.10, 0.34, 0.020), mats["green_wood"], bevel=0.005))
        # Projecting forest-green sill ledge
        shell_static.append(bk.add_box(f"win_sill_{side}", (wx, win_sill + 0.032, -WALL_T * 0.44), (span + 0.04, 0.064, WALL_T + 0.10), mats["green_wood"], bevel=0.008))
        # Recessed single-sided low-haze glazing pane at Z = -0.18m (18cm real reveal!)
        win_h = win_top - (win_sill + 0.064)
        win_cy = win_sill + 0.064 + win_h * 0.5
        bk.add_panel_quad(f"glass_storefront_{side}", (wx, win_cy, -0.18),
                          span - 0.04, win_h - 0.04, mats["glass_storefront"], parent=shell_grp, facing="+Z", thickness=0.012)
        # Outer green window frame rails
        shell_static.append(bk.add_box(f"win_top_rail_{side}", (wx, win_top - 0.038, -0.16), (span, 0.076, 0.11), mats["green_wood"], bevel=0.005))
        shell_static.append(bk.add_box(f"win_bot_rail_{side}", (wx, win_sill + 0.088, -0.16), (span, 0.052, 0.11), mats["green_wood"], bevel=0.004))
        shell_static.append(bk.add_box(f"win_side_l_{side}", (x0 + 0.032, win_cy, -0.16), (0.064, win_h, 0.11), mats["green_wood"]))
        shell_static.append(bk.add_box(f"win_side_r_{side}", (x1 - 0.032, win_cy, -0.16), (0.064, win_h, 0.11), mats["green_wood"]))
        # Transom horizontal bar at Y = 2.26m (matching Ref 01 & 03)
        transom_y = 2.26
        shell_static.append(bk.add_box(f"win_transom_bar_{side}", (wx, transom_y, -0.16), (span, 0.068, 0.11), mats["green_wood"], bevel=0.004))
        # Upper transom vertical mullions
        tr_h = win_top - transom_y
        tr_cy = transom_y + tr_h * 0.5
        for mi in range(1, n_transom):
            mx = x0 + span * (mi / n_transom)
            shell_static.append(bk.add_box(f"win_tr_mul_{side}_{mi}", (mx, tr_cy, -0.165), (0.046, tr_h, 0.092), mats["green_wood"]))
        # Right window has a full-height center mullion matching Ref 01!
        if side == "right":
            shell_static.append(bk.add_box("win_center_mul_right", (wx, win_cy, -0.16), (0.068, win_h, 0.11), mats["green_wood"], bevel=0.004))

    # Exterior Iconic Illuminated Rotating Red-White-Blue Barber Pole mounted on intermediate brick pier (`Z = +0.22m`)!
    build_exterior_barber_pole(1.06, 1.32, 0.22, mats, parent=shell_grp)

    # Interior Mahogany Paneled Wainscoting around Right Wall (+X), Back Wall (-Z), and Left Wall ends (-X)
    wain_h = 1.12
    # Right wall wainscoting (Z in [-7.50, -0.32])
    shell_static.append(bk.add_box("wain_r_back", (HW - 0.018, wain_h * 0.5, -3.91), (0.036, wain_h, 7.18), mats["mahogany"], uv_scale=0.75))
    shell_static.append(bk.add_box("wain_r_cap", (HW - 0.042, wain_h + 0.025, -3.91), (0.088, 0.052, 7.20), mats["mahogany"], bevel=0.008))
    shell_static.append(bk.add_box("wain_r_base", (HW - 0.032, 0.075, -3.91), (0.064, 0.15, 7.20), mats["mahogany"], bevel=0.005))
    for wi in range(9):
        wz = -0.68 - wi * 0.78
        shell_static.append(bk.add_box(f"wain_r_stile_{wi}", (HW - 0.040, 0.62, wz), (0.024, 0.90, 0.076), mats["mahogany"], bevel=0.004))
        if wi < 8:
            pcz = wz - 0.39
            shell_static.append(bk.add_box(f"wain_r_panel_{wi}", (HW - 0.042, 0.62, pcz), (0.020, 0.68, 0.56), mats["mahogany"], bevel=0.006))

    # Back wall wainscoting (X in [-4.0, +4.0], Z = -7.50)
    shell_static.append(bk.add_box("wain_b_back", (0.0, wain_h * 0.5, -D + 0.018), (W, wain_h, 0.036), mats["mahogany"], uv_scale=0.75))
    shell_static.append(bk.add_box("wain_b_cap", (0.0, wain_h + 0.025, -D + 0.042), (W, 0.052, 0.088), mats["mahogany"], bevel=0.008))
    shell_static.append(bk.add_box("wain_b_base", (0.0, 0.075, -D + 0.032), (W, 0.15, 0.064), mats["mahogany"], bevel=0.005))
    for bx in (-3.65, -2.85, -2.05, -1.30, 0.45, 1.35, 2.25, 3.15, 3.85):
        shell_static.append(bk.add_box(f"wain_b_stile_{bx:.2f}", (bx, 0.62, -D + 0.040), (0.076, 0.90, 0.024), mats["mahogany"], bevel=0.004))

    # Left wall wainscoting stubs at front (Z in [-1.05, -0.32]) & rear (Z in [-7.50, -6.15]) flanking the barber backbar
    for tag, z0, z1 in (("front", -1.05, -0.32), ("rear", -7.50, -6.15)):
        zc = (z0 + z1) * 0.5
        zl = z1 - z0
        shell_static.append(bk.add_box(f"wain_l_{tag}_back", (-HW + 0.018, wain_h * 0.5, zc), (0.036, wain_h, zl), mats["mahogany"], uv_scale=0.75))
        shell_static.append(bk.add_box(f"wain_l_{tag}_cap", (-HW + 0.042, wain_h + 0.025, zc), (0.088, 0.052, zl), mats["mahogany"], bevel=0.008))
        shell_static.append(bk.add_box(f"wain_l_{tag}_base", (-HW + 0.032, 0.075, zc), (0.064, 0.15, zl), mats["mahogany"], bevel=0.005))

    bk.join_objects_into("room_shell_architecture", shell_static, parent=shell_grp)

    # =========================================================================
    # REMOVABLE CEILING & ROOF OVERHANG GROUP (`roof_ceiling_group`)
    # Strictly inset behind Z <= -0.22 and X in [-HW, +HW] so ZERO ceiling pokes out!
    # =========================================================================
    roof_static = []

    # 1. Cream Victorian Pressed-Tin Coffered Ceiling Slab (strictly inset behind Z <= -0.22 and X in [-HW, +HW]!)
    roof_static.append(bk.add_box(
        "ceiling_tin_slab", (0.0, H + 0.02, -3.86), (W - 0.02, 0.08, D - 0.24),
        mats["ceiling_tin"], uv_scale=0.62
    ))

    # 2. Stepped Dark Mahogany Interior Crown Molding around ceiling perimeter (zero cove overlap!)
    crown_y = H - 0.13
    # Left crown
    roof_static.append(bk.add_box("crown_left_base", (-HW + 0.048, crown_y, -3.88), (0.096, 0.14, D - 0.28), mats["mahogany"], bevel=0.008))
    roof_static.append(bk.add_box("crown_left_lip", (-HW + 0.095, crown_y + 0.055, -3.88), (0.070, 0.052, D - 0.30), mats["mahogany"], bevel=0.006))
    # Right crown
    roof_static.append(bk.add_box("crown_right_base", (HW - 0.048, crown_y, -3.88), (0.096, 0.14, D - 0.28), mats["mahogany"], bevel=0.008))
    roof_static.append(bk.add_box("crown_right_lip", (HW - 0.095, crown_y + 0.055, -3.88), (0.070, 0.052, D - 0.30), mats["mahogany"], bevel=0.006))
    # Back crown
    roof_static.append(bk.add_box("crown_back_base", (0.0, crown_y, -D + 0.048), (W - 0.04, 0.14, 0.096), mats["mahogany"], bevel=0.008))
    roof_static.append(bk.add_box("crown_back_lip", (0.0, crown_y + 0.055, -D + 0.095), (W - 0.16, 0.052, 0.070), mats["mahogany"], bevel=0.006))
    # Front interior crown (strictly at Z = -0.32 interior face!)
    roof_static.append(bk.add_box("crown_front_base", (0.0, crown_y, -0.368), (W - 0.04, 0.14, 0.096), mats["mahogany"], bevel=0.008))
    roof_static.append(bk.add_box("crown_front_lip", (0.0, crown_y + 0.055, -0.415), (W - 0.16, 0.052, 0.070), mats["mahogany"], bevel=0.006))

    # 3. Recessed Perimeter Warm Cove Lighting (`light_cove`) seated cleanly above crown lip (zero clipping!)
    cove_y = H - 0.036
    roof_static.append(bk.add_box("light_cove_left", (-HW + 0.075, cove_y, -3.88), (0.028, 0.024, D - 0.48), mats["light_cove"]))
    roof_static.append(bk.add_box("light_cove_right", (HW - 0.075, cove_y, -3.88), (0.028, 0.024, D - 0.48), mats["light_cove"]))
    roof_static.append(bk.add_box("light_cove_back", (0.0, cove_y, -D + 0.075), (W - 0.36, 0.024, 0.028), mats["light_cove"]))
    roof_static.append(bk.add_box("light_cove_front", (0.0, cove_y, -0.395), (W - 0.36, 0.024, 0.028), mats["light_cove"]))

    # 4. Exterior Roof Deck (strictly inset inside parapet walls!) + Parapet Brick & Coping
    roof_static.append(bk.add_box("roof_deck_slab", (0.0, H + 0.12, -3.90), (W + 0.08, 0.14, D - 0.04), mats["concrete_curb"], uv_scale=0.5))
    # Brick parapet walls strictly sitting at Y = 3.50 .. 3.84
    par_h = 0.34
    par_cy = H + par_h * 0.5
    roof_static.append(bk.add_box("parapet_left", (-HW - WALL_T * 0.5, par_cy, -D * 0.5 - WALL_T * 0.5), (WALL_T, par_h, D + WALL_T), mats["brick_ext"], uv_scale=0.78))
    roof_static.append(bk.add_box("parapet_right", (HW + WALL_T * 0.5, par_cy, -D * 0.5 - WALL_T * 0.5), (WALL_T, par_h, D + WALL_T), mats["brick_ext"], uv_scale=0.78))
    roof_static.append(bk.add_box("parapet_back", (0.0, par_cy, -D - WALL_T * 0.5), (W + WALL_T * 2.0, par_h, WALL_T), mats["brick_ext"], uv_scale=0.78))
    roof_static.append(bk.add_box("parapet_front", (0.0, par_cy + 0.04, -WALL_T * 0.5), (W + WALL_T * 2.0, par_h - 0.08, WALL_T), mats["brick_ext"], uv_scale=0.78))
    # Limestone parapet coping
    roof_static.append(bk.add_box("coping_left", (-HW - WALL_T * 0.5, H + par_h + 0.035, -D * 0.5 - WALL_T * 0.5), (WALL_T + 0.06, 0.07, D + WALL_T + 0.06), mats["stone_coping"], bevel=0.008))
    roof_static.append(bk.add_box("coping_right", (HW + WALL_T * 0.5, H + par_h + 0.035, -D * 0.5 - WALL_T * 0.5), (WALL_T + 0.06, 0.07, D + WALL_T + 0.06), mats["stone_coping"], bevel=0.008))
    roof_static.append(bk.add_box("coping_back", (0.0, H + par_h + 0.035, -D - WALL_T * 0.5), (W + WALL_T * 2.0 + 0.06, 0.07, WALL_T + 0.06), mats["stone_coping"], bevel=0.008))

    # 5. Projecting Deep Forest-Green Painted Wood Cornice (`>= +0.25m` overhang!) with Corbel Brackets & Dentils!
    overhang = 0.28
    corn_w = W + WALL_T * 2.0 + 0.24
    roof_static.append(bk.add_box("cornice_bed", (0.0, 3.43, overhang * 0.32), (corn_w - 0.10, 0.08, overhang * 0.72), mats["green_wood"], bevel=0.006))
    roof_static.append(bk.add_box("cornice_mid", (0.0, 3.51, overhang * 0.46), (corn_w - 0.04, 0.09, overhang + 0.02), mats["green_wood"], bevel=0.006))
    roof_static.append(bk.add_box("cornice_crown", (0.0, 3.60, overhang * 0.52), (corn_w + 0.06, 0.11, overhang + 0.08), mats["green_wood"], bevel=0.010))
    for di in range(25):
        dx = -4.20 + di * (8.40 / 24.0)
        roof_static.append(bk.add_box(f"cornice_dentil_{di}", (dx, 3.455, 0.16), (0.085, 0.065, 0.075), mats["green_wood"], bevel=0.004))
    for cx_b in (-4.12, 1.06, 4.12):
        corbel_pts = [
            (0.0, 3.04),
            (0.08, 3.08),
            (0.14, 3.18),
            (0.18, 3.30),
            (0.24, 3.42),
            (0.0, 3.42),
        ]
        roof_static.append(bk.add_extruded_profile(
            f"cornice_corbel_{cx_b:.2f}", corbel_pts, 0.16, (cx_b, 0.0, 0.0),
            mats["green_wood"], plane="YZ", bevel=0.008, smooth=False
        ))
        roof_static.append(bk.add_box(f"corbel_gold_{cx_b:.2f}", (cx_b, 3.24, 0.165), (0.065, 0.22, 0.025), mats["brass"], rot_x=0.38, bevel=0.004))

    bk.join_objects_into("roof_ceiling_shell_and_cornice", roof_static, parent=roof_grp)

    # 6. 4 Lathed Milk-Glass Schoolhouse Brass Globe Pendants inside `roof_ceiling_group`
    pendant_coords = [(-1.52, -2.15), (-1.52, -5.05), (1.52, -2.15), (1.52, -5.05)]
    for idx, (px, pz) in enumerate(pendant_coords):
        build_schoolhouse_pendant(f"pendant_schoolhouse_{idx+1:02d}", px, pz, H - 0.02, mats, parent=roof_grp)

    # =========================================================================
    # LEFT WALL (-X): ORNATE MAHOGANY BARBER BACKBAR, 3 ARCHED MIRRORS, MARBLE COUNTER & PROPS
    # =========================================================================
    left_grp = bk.make_empty_group("left_barber_stations", parent=root)
    bb_objs = []

    # Backbar spans Z in [-6.18, -1.02] (length 5.16m, center Z = -3.60)
    bb_z0, bb_z1 = -6.18, -1.02
    bb_zc = (bb_z0 + bb_z1) * 0.5
    bb_len = bb_z1 - bb_z0
    station_zs = (-2.04, -3.60, -5.16)
    pilaster_zs = (-1.26, -2.82, -4.38, -5.94)

    # 1. Lower Mahogany Cabinet Unit (Y = 0.0 .. 0.84m, X in [-4.0, -3.44])
    # Clean rear cabinet back panel ONLY (NO floor plinth bar jutting across open knee bays!)
    bb_objs.append(bk.add_box("bb_lower_back", (-3.94, 0.42, bb_zc), (0.12, 0.84, bb_len), mats["mahogany"]))
    bb_objs.append(bk.add_box("bb_back_baseboard", (-3.86, 0.055, bb_zc), (0.04, 0.11, bb_len), mats["mahogany"]))

    # 4 Closed Cabinet Pedestals at the pilaster positions (creating 3 true open recessed knee bays!)
    ped_specs = [
        (-1.32, 0.60),
        (-2.82, 0.56),
        (-4.38, 0.56),
        (-5.88, 0.60),
    ]
    for pi, (pz, pw) in enumerate(ped_specs):
        bb_objs.append(bk.add_box(f"bb_ped_{pi}", (-3.71, 0.42, pz), (0.54, 0.84, pw), mats["mahogany"], bevel=0.005))
        bb_objs.append(bk.add_box(f"bb_ped_plinth_{pi}", (-3.69, 0.052, pz), (0.58, 0.104, pw + 0.03), mats["mahogany"], bevel=0.005))
        # Raised lower cabinet door + brass knob
        bb_objs.append(bk.add_box(f"bb_ped_door_{pi}", (-3.432, 0.37, pz), (0.022, 0.52, pw - 0.10), mats["mahogany"], bevel=0.006))
        bb_objs.append(bk.add_box(f"bb_ped_door_in_{pi}", (-3.418, 0.37, pz), (0.014, 0.38, pw - 0.22), mats["mahogany"], bevel=0.005))
        bb_objs.append(bk.add_cylinder(f"bb_ped_knob_{pi}", (-3.402, 0.52, pz + pw * 0.28), 0.011, 0.011, 0.022, mats["brass"], segs=10, axis="X"))
        # Top drawer above cabinet door + brass cup pull
        bb_objs.append(bk.add_box(f"bb_ped_drw_{pi}", (-3.432, 0.74, pz), (0.022, 0.14, pw - 0.08), mats["mahogany"], bevel=0.005))
        bb_objs.append(bk.add_box(f"bb_ped_pull_{pi}", (-3.410, 0.74, pz), (0.020, 0.032, 0.095), mats["brass"], bevel=0.008, smooth=True))

    # 3 Wide Station Knee-Bay Drawers (Y = 0.66 .. 0.84m, leaving crisp open knee recess Y = 0.0 .. 0.66m!)
    for si, sz in enumerate(station_zs):
        bb_objs.append(bk.add_box(f"bb_bay_apron_{si}", (-3.71, 0.75, sz), (0.54, 0.18, 0.96), mats["mahogany"], bevel=0.004))
        bb_objs.append(bk.add_box(f"bb_bay_drw_{si}", (-3.432, 0.75, sz), (0.024, 0.14, 0.88), mats["mahogany"], bevel=0.005))
        bb_objs.append(bk.add_box(f"bb_bay_pull_{si}", (-3.408, 0.75, sz), (0.022, 0.034, 0.11), mats["brass"], bevel=0.008, smooth=True))

    # 2. Veined White Carrara Marble Countertop (Top strictly at Y = 0.88m!)
    bb_objs.append(bk.add_box("bb_marble_top", (-3.69, 0.86, bb_zc), (0.64, 0.040, bb_len + 0.06), mats["marble"], bevel=0.007, smooth=True, uv_scale=1.15))

    # 3. Upper Ornate Mahogany Backbar Wall, Fluted Pilasters, Crown Cornice & 3 Arched Brass Mirrors
    bb_objs.append(bk.add_box("bb_upper_panel", (-3.975, 1.96, bb_zc), (0.05, 2.16, bb_len), mats["mahogany"], uv_scale=0.75))
    bb_objs.append(bk.add_box("bb_upper_plinth", (-3.93, 0.96, bb_zc), (0.14, 0.16, bb_len + 0.02), mats["mahogany"], bevel=0.006))
    bb_objs.append(bk.add_box("bb_crown_frieze", (-3.89, 2.91, bb_zc), (0.22, 0.14, bb_len + 0.08), mats["mahogany"], bevel=0.006))
    bb_objs.append(bk.add_box("bb_crown_cap", (-3.84, 3.01, bb_zc), (0.32, 0.09, bb_len + 0.18), mats["mahogany"], bevel=0.010))

    for pi, pz in enumerate(pilaster_zs):
        pw = 0.44 if pi in (0, 3) else 0.40
        bb_objs.append(bk.add_box(f"bb_pil_{pi}", (-3.91, 1.94, pz), (0.14, 1.88, pw), mats["mahogany"], bevel=0.006))
        bb_objs.append(bk.add_box(f"bb_pil_in_{pi}", (-3.835, 1.94, pz), (0.022, 1.62, pw - 0.12), mats["mahogany"], bevel=0.005))
        bb_objs.append(bk.add_box(f"bb_pil_cap_{pi}", (-3.88, 2.82, pz), (0.20, 0.08, pw + 0.06), mats["mahogany"], bevel=0.006))

    # 3 Tall Arched Brass-Framed Mirrors (centered at Z = -2.04, -3.60, -5.16)
    for si, sz in enumerate(station_zs):
        bb_objs.extend(build_arched_mirror_bay(f"mirror_arch_{si+1:02d}", -3.99, sz, 1.12, 1.04, 2.74, mats))

    # 4. Rich Barber Countertop Props (on Y = 0.88m marble counter — Hero trio framed cleanly in BOTH Cam 02 & Cam 05!)
    # Hero Blue Barbicide Disinfectant Jars (front station & middle Cam-05 hero station!)
    bb_objs.append(build_barbicide_jar("barbicide_01", -3.52, 0.88, -1.24, 1.15, mats))
    bb_objs.append(build_barbicide_jar("barbicide_02", -3.52, 0.88, -2.86, 1.14, mats))
    bb_objs.append(build_barbicide_jar("barbicide_03", -3.58, 0.88, -5.78, 0.94, mats))

    # Vintage Chrome Shaving Mug + Badger Shaving Brush at BOTH Station 1 (Cam 02) & Station 2 (Cam 05 Hero!)
    for tag, mz in (("s1", -1.46), ("s2", -3.08)):
        bb_objs.append(bk.add_lathe(f"shave_mug_{tag}", (-3.50, 0.88, mz), [(0.036, 0.0), (0.044, 0.012), (0.042, 0.086), (0.046, 0.092), (0.036, 0.090), (0.034, 0.014)], mats["chrome"], segs=18))
        bb_objs.append(add_tube_path(f"shave_mug_hdl_{tag}", [(-3.50, 0.955, mz - 0.04), (-3.50, 0.955, mz - 0.075), (-3.50, 0.905, mz - 0.075), (-3.50, 0.905, mz - 0.04)], 0.006, mats["chrome"], segs=8))
        bb_objs.append(bk.add_lathe(f"shave_brush_hdl_{tag}", (-3.49, 0.88, mz - 0.12), [(0.018, 0.0), (0.022, 0.022), (0.014, 0.048), (0.020, 0.068)], mats["mahogany"], segs=14))
        bb_objs.append(bk.add_lathe(f"shave_brush_br_{tag}", (-3.49, 0.948, mz - 0.12), [(0.020, 0.0), (0.032, 0.034), (0.028, 0.056), (0.012, 0.064)], mats["towel_white"], segs=14))

    # Vintage Amber, Emerald & Clear Hair Tonic Bottles clustered by pilasters
    tonic_specs = [
        (-3.66, -1.36, 0.20, 0.036, "bottle_amber", "brass"),
        (-3.66, -2.68, 0.22, 0.038, "bottle_amber", "dark_iron"),
        (-3.74, -2.80, 0.18, 0.034, "bottle_clear", "brass"),
        (-3.66, -2.98, 0.17, 0.032, "bottle_emerald", "chrome"),
        (-3.64, -4.28, 0.23, 0.038, "bottle_amber", "dark_iron"),
        (-3.72, -4.42, 0.18, 0.032, "bottle_emerald", "brass"),
        (-3.56, -4.52, 0.20, 0.036, "bottle_clear", "chrome"),
        (-3.68, -5.66, 0.20, 0.036, "bottle_amber", "brass"),
        (-3.60, -5.94, 0.17, 0.032, "bottle_emerald", "dark_iron"),
    ]
    for bi, (bx, bz, bh, br, m_body, m_cap) in enumerate(tonic_specs):
        bb_objs.append(build_tonic_bottle(f"tonic_counter_{bi}", bx, 0.88, bz, bh, br, mats[m_body], mats[m_cap]))

    # Neat Stacks of Folded White Hot Towels on the marble counter (matching Ref 05!)
    bb_objs.append(build_towel_stack("counter_towels_01", -3.60, 0.88, -2.50, 4, 0.22, 0.26, mats))
    bb_objs.append(build_towel_stack("counter_towels_02", -3.60, 0.88, -4.08, 4, 0.22, 0.26, mats))

    # Per-Station Rubber Grooming Mat + Vintage Chrome Clippers + Combs + Shears
    for si, sz in enumerate(station_zs):
        # Matte black rubber barber mat
        bb_objs.append(bk.add_box(f"barber_mat_{si}", (-3.54, 0.885, sz), (0.24, 0.008, 0.44), mats["dark_iron"], bevel=0.003))
        # Vintage chrome electric hair clippers
        bb_objs.append(bk.add_box(f"clipper_body_{si}", (-3.54, 0.908, sz - 0.08), (0.048, 0.036, 0.13), mats["chrome"], rot_y=0.22, bevel=0.012, bevel_segs=2, smooth=True))
        bb_objs.append(bk.add_box(f"clipper_blade_{si}", (-3.525, 0.902, sz - 0.155), (0.046, 0.014, 0.032), mats["dark_iron"], rot_y=0.22, bevel=0.003))
        # Black styling comb + stainless barber shears
        bb_objs.append(bk.add_box(f"comb_{si}", (-3.52, 0.894, sz + 0.08), (0.030, 0.006, 0.16), mats["dark_iron"], rot_y=-0.12))
        bb_objs.append(bk.add_box(f"shear_1_{si}", (-3.58, 0.894, sz + 0.12), (0.012, 0.006, 0.15), mats["chrome"], rot_y=0.18))
        bb_objs.append(bk.add_box(f"shear_2_{si}", (-3.57, 0.894, sz + 0.12), (0.012, 0.006, 0.15), mats["chrome"], rot_y=-0.06))

    bk.join_objects_into("left_barber_backbar_and_props", bb_objs, parent=left_grp)

    # 4 Warm Milk-Glass Brass Wall Sconces mounted on the 4 mahogany pilasters!
    for si, sz in enumerate(pilaster_zs):
        build_wall_sconce(f"sconce_left_{si+1:02d}", -3.84, 2.12, sz, +1.0, mats, parent=left_grp)

    # 3 Standalone Named Vintage Chrome-and-Oxblood Leather Barber Chairs (`chair_barber_01..03`)
    # Angled organically toward front-left / mirrors so both Cam 02 and Cam 05 show dramatic 3/4 leather & chrome craft!
    chair_specs = [
        ("chair_barber_01", -2.38, -2.04, math.radians(-26)),
        ("chair_barber_02", -2.38, -3.60, math.radians(-18)),
        ("chair_barber_03", -2.38, -5.16, math.radians(-24)),
    ]
    for cname, cx_c, cz_c, cry in chair_specs:
        build_vintage_barber_chair(cname, cx_c, cz_c, cry, mats, parent=root)

    # =========================================================================
    # RIGHT WALL (+X): GENTLEMAN'S WAITING LOUNGE (5 SEPIA PRINTS, SCONCES, SOFA, ARMCHAIR, TABLE, COAT RACK)
    # =========================================================================
    right_grp = bk.make_empty_group("right_waiting_lounge", parent=root)
    rt_objs = []

    # 1. 5 Framed Vintage Sepia Grooming Prints in Symmetrical Gallery Cluster on +X wall (facing -X)
    print_specs = [
        # (name, z, y, w, h, mat_key)
        ("print_center", -3.60, 2.02, 0.72, 0.98, "print_01"),
        ("print_tl", -4.34, 2.28, 0.38, 0.45, "print_02"),
        ("print_bl", -4.34, 1.72, 0.38, 0.45, "print_03"),
        ("print_tr", -2.86, 2.28, 0.38, 0.45, "print_04"),
        ("print_br", -2.86, 1.72, 0.38, 0.45, "print_05"),
    ]
    for pname, pz, py, pw, ph, mkey in print_specs:
        # Dark mahogany outer frame
        rt_objs.append(bk.add_box(f"{pname}_frame", (HW - 0.022, py, pz), (0.044, ph + 0.06, pw + 0.06), mats["mahogany"], bevel=0.006))
        # Crisp sepia print face (unmirrored on -X!)
        rt_objs.append(add_facing_panel(f"{pname}_art", (HW - 0.046, py, pz), pw, ph, mats[mkey], facing="-X", thickness=0.008))

    # 2. Low Dark Walnut Coffee Table with Lower Shelf + 3 Vintage Grooming Magazines
    tx, tz = 1.98, -3.48
    tw, td, th = 0.64, 1.18, 0.44
    # Tabletop (Y = 0.41 .. 0.44m)
    rt_objs.append(bk.add_box("coffee_tbl_top", (tx, th - 0.018, tz), (tw, 0.036, td), mats["walnut"], bevel=0.006, uv_scale=1.1))
    # Apron rails
    rt_objs.append(bk.add_box("coffee_tbl_apron", (tx, th - 0.062, tz), (tw - 0.08, 0.056, td - 0.08), mats["walnut"]))
    # Lower magazine shelf (Y = 0.16 .. 0.185m)
    rt_objs.append(bk.add_box("coffee_tbl_shelf", (tx, 0.172, tz), (tw - 0.08, 0.026, td - 0.08), mats["walnut"], bevel=0.004))
    # 4 tapered dark walnut legs
    for lx in (tx - tw * 0.42, tx + tw * 0.42):
        for lz in (tz - td * 0.43, tz + td * 0.43):
            rt_objs.append(bk.add_box(f"coffee_leg_{lx:.2f}_{lz:.2f}", (lx, (th - 0.036) * 0.5, lz), (0.048, th - 0.036, 0.048), mats["walnut"], bevel=0.004))
    # 3 Vintage Grooming Magazines arranged naturally on tabletop (top facing +Y!)
    mag_specs = [
        ("mag_01", tx - 0.04, tz - 0.32, 0.14, "mag_01"),
        ("mag_02", tx + 0.06, tz - 0.02, -0.18, "mag_02"),
        ("mag_03", tx - 0.03, tz + 0.30, 0.24, "mag_03"),
    ]
    for mname, mx, mz, mrot, mkey in mag_specs:
        rt_objs.append(bk.add_box(f"{mname}_pages", (mx, th + 0.007, mz), (0.21, 0.012, 0.28), mats["towel_white"], rot_y=mrot, bevel=0.002))
        rt_objs.append(bk.add_box(f"{mname}_cover", (mx, th + 0.014, mz), (0.212, 0.003, 0.282), mats[mkey], rot_y=mrot, fit_01=True))

    # 3. Lathed Bentwood Standing Coat Rack near Front-Right Window (`X = +3.52, Z = -1.04`, visible in Cam 01, 03 & 04!)
    rt_objs.append(build_bentwood_coat_rack("bentwood_coat_rack", 3.52, -1.04, mats))

    bk.join_objects_into("right_lounge_prints_table_and_rack", rt_objs, parent=right_grp)

    # 2 Brass Milk-Glass Wall Sconces flanking the 5 framed sepia prints
    build_wall_sconce("sconce_right_01", HW - 0.005, 2.12, -5.00, -1.0, mats, parent=right_grp)
    build_wall_sconce("sconce_right_02", HW - 0.005, 2.12, -2.20, -1.0, mats, parent=right_grp)

    # Standalone Tufted Oxblood-Chestnut Chesterfield Sofa (`sofa_chesterfield_01`, seat top = 0.45m!)
    build_chesterfield_sofa("sofa_chesterfield_01", 3.42, -3.76, mats, parent=root)

    # Standalone Vintage Leather Club Armchair (`chair_club_01`, seat top = 0.45m!)
    build_club_armchair("chair_club_01", 3.00, -1.96, math.radians(-132), mats, parent=root)

    # =========================================================================
    # BACK WALL (-Z, Z = -7.50): SHAMPOO SINK + MIRROR, PANEL DOOR + CLOCK, TWIN APOTHECARY CABINETS
    # =========================================================================
    back_grp = bk.make_empty_group("back_wall_zone", parent=root)
    bk_objs = []

    # 1. Rear-Left Wall-Mounted Ceramic Shampoo Sink Basin + Framed Wall Mirror
    bk_objs.append(build_shampoo_sink("rear_shampoo_sink", -2.84, -D, mats))
    bk_objs.append(bk.add_box("rear_mirror_frame", (-2.84, 1.82, -D + 0.028), (0.90, 1.12, 0.048), mats["mahogany"], bevel=0.006))
    bk_objs.append(bk.add_box("rear_mirror_brass", (-2.84, 1.82, -D + 0.042), (0.80, 1.02, 0.026), mats["brass"], bevel=0.004))
    bk_objs.append(add_facing_panel("rear_mirror_glass", (-2.84, 1.82, -D + 0.056), 0.74, 0.96, mats["mirror"], facing="+Z", thickness=0.008))

    # 2. Back-Center Dark Mahogany 4-Panel Rear Door + Frosted Transom + Round Vintage Wall Clock
    dx_door = -0.52
    dw, dh = 1.06, 2.16
    bk_objs.append(bk.add_box("rear_door_casing_l", (dx_door - dw * 0.5 - 0.06, 1.32, -D + 0.045), (0.12, 2.64, 0.09), mats["mahogany"], bevel=0.006))
    bk_objs.append(bk.add_box("rear_door_casing_r", (dx_door + dw * 0.5 + 0.06, 1.32, -D + 0.045), (0.12, 2.64, 0.09), mats["mahogany"], bevel=0.006))
    bk_objs.append(bk.add_box("rear_door_casing_top", (dx_door, 2.64, -D + 0.055), (dw + 0.30, 0.11, 0.11), mats["mahogany"], bevel=0.008))
    bk_objs.append(bk.add_box("rear_door_transom_bar", (dx_door, dh + 0.04, -D + 0.045), (dw + 0.06, 0.08, 0.09), mats["mahogany"], bevel=0.005))
    bk_objs.append(add_facing_panel("rear_door_transom", (dx_door, 2.41, -D + 0.036), dw - 0.06, 0.34, mats["emissive_transom"], facing="+Z", thickness=0.012))
    # Authentic architectural 4-panel door constructed from stiles, rails & deep recessed beveled panels!
    bk_objs.append(bk.add_box("rear_door_back", (dx_door, dh * 0.5, -D + 0.022), (dw, dh, 0.026), mats["mahogany"]))
    # Left, center, right stiles (protruding 3.6cm ahead of recessed panel pockets!)
    for sx_off, sw in ((-dw * 0.5 + 0.075, 0.15), (0.0, 0.11), (dw * 0.5 - 0.075, 0.15)):
        bk_objs.append(bk.add_box(f"rear_door_stile_{sx_off:.2f}", (dx_door + sx_off, dh * 0.5, -D + 0.050), (sw, dh, 0.036), mats["mahogany"], bevel=0.004))
    # Bottom, lock, and top rails
    for ry, rh in ((0.11, 0.22), (0.98, 0.16), (dh - 0.08, 0.16)):
        bk_objs.append(bk.add_box(f"rear_door_rail_{ry:.2f}", (dx_door, ry, -D + 0.050), (dw, rh, 0.036), mats["mahogany"], bevel=0.004))
    # 4 Beveled inner raised panels recessed neatly inside stiles & rails
    for px_off in (-0.22, 0.22):
        for py_c, py_h in ((0.56, 0.58), (1.53, 0.84)):
            bk_objs.append(bk.add_box(f"rear_door_pan_{px_off:.2f}_{py_c:.2f}", (dx_door + px_off, py_c, -D + 0.042), (0.28, py_h, 0.018), mats["mahogany"], bevel=0.008))
    # Brass mortise escutcheon & door handle
    bk_objs.append(bk.add_box("rear_door_plate", (dx_door - 0.44, 0.98, -D + 0.072), (0.044, 0.17, 0.012), mats["brass"], bevel=0.003))
    bk_objs.append(bk.add_cylinder("rear_door_knob", (dx_door - 0.44, 1.00, -D + 0.098), 0.026, 0.026, 0.042, mats["brass"], segs=14, axis="Z"))

    # Round Vintage Wall Clock above Rear Door (true circular disc dial — ZERO corner poke-out!)
    bk_objs.append(bk.add_cylinder("wall_clock_case", (dx_door, 2.96, -D + 0.042), 0.245, 0.235, 0.075, mats["mahogany"], segs=28, axis="Z"))
    bk_objs.append(bk.add_cylinder("wall_clock_brass_ring", (dx_door, 2.96, -D + 0.076), 0.215, 0.210, 0.018, mats["brass"], segs=28, axis="Z"))
    bk_objs.append(add_circular_disc_panel("wall_clock_dial", (dx_door, 2.96, -D + 0.088), 0.200, mats["clock_face"], segs=28))

    # 3. Rear-Right Twin Tall Mahogany Apothecary & Towel Cabinets (stepped heights matching Ref 02, 04, 06!)
    cab_specs = [
        ("cab_apoth_left", 1.24, 1.14, 2.56, 0.50, False),   # Taller left apothecary cabinet (all bottles)
        ("cab_apoth_right", 2.50, 1.22, 2.38, 0.50, True),   # Slightly shorter right cabinet (towels + bottles)
    ]
    for cname, cx_cab, cw, ch, cd, has_towels in cab_specs:
        cz_cab = -D + cd * 0.5 + 0.02
        # Lower closed cabinet base (Y = 0 .. 0.88m)
        bk_objs.append(bk.add_box(f"{cname}_base", (cx_cab, 0.44, cz_cab), (cw, 0.88, cd), mats["mahogany"], bevel=0.005))
        bk_objs.append(bk.add_box(f"{cname}_plinth", (cx_cab, 0.05, cz_cab + 0.01), (cw + 0.03, 0.10, cd + 0.02), mats["mahogany"], bevel=0.005))
        # Double raised-panel cabinet doors + brass knobs
        for sgn in (-1.0, 1.0):
            dx_d = cx_cab + sgn * (cw * 0.24)
            bk_objs.append(bk.add_box(f"{cname}_door_{sgn:+.0f}", (dx_d, 0.42, cz_cab + cd * 0.5 + 0.010), (cw * 0.44, 0.62, 0.022), mats["mahogany"], bevel=0.005))
            bk_objs.append(bk.add_cylinder(f"{cname}_knob_{sgn:+.0f}", (cx_cab + sgn * 0.045, 0.56, cz_cab + cd * 0.5 + 0.028), 0.011, 0.011, 0.020, mats["brass"], segs=10, axis="Z"))
        # Mid counter ledge at Y = 0.89m
        bk_objs.append(bk.add_box(f"{cname}_ledge", (cx_cab, 0.89, cz_cab + 0.02), (cw + 0.06, 0.042, cd + 0.06), mats["mahogany"], bevel=0.006))

        # Upper open-shelf carcass (back, left side, right side, stepped crown cornice)
        up_h = ch - 0.91
        up_cy = 0.91 + up_h * 0.5
        bk_objs.append(bk.add_box(f"{cname}_up_back", (cx_cab, up_cy, -D + 0.05), (cw, up_h, 0.04), mats["mahogany"]))
        bk_objs.append(bk.add_box(f"{cname}_up_l", (cx_cab - cw * 0.5 + 0.03, up_cy, cz_cab - 0.02), (0.06, up_h, cd - 0.04), mats["mahogany"], bevel=0.004))
        bk_objs.append(bk.add_box(f"{cname}_up_r", (cx_cab + cw * 0.5 - 0.03, up_cy, cz_cab - 0.02), (0.06, up_h, cd - 0.04), mats["mahogany"], bevel=0.004))
        # Crown cornice
        bk_objs.append(bk.add_box(f"{cname}_crown_1", (cx_cab, ch - 0.06, cz_cab + 0.01), (cw + 0.08, 0.10, cd + 0.06), mats["mahogany"], bevel=0.006))
        bk_objs.append(bk.add_box(f"{cname}_crown_2", (cx_cab, ch + 0.01, cz_cab + 0.03), (cw + 0.16, 0.065, cd + 0.12), mats["mahogany"], bevel=0.008))

        # 3 Horizontal Open Shelves stocked with neatly aligned apothecary bottles & white hot towels
        shelf_ys = [0.91, 1.38, 1.84] if not has_towels else [0.91, 1.34, 1.76]
        for s_idx, sy in enumerate(shelf_ys):
            if s_idx > 0:
                bk_objs.append(bk.add_box(f"{cname}_shelf_{s_idx}", (cx_cab, sy, cz_cab - 0.01), (cw - 0.10, 0.032, cd - 0.06), mats["mahogany"], bevel=0.004))
            top_y = sy + (0.020 if s_idx == 0 else 0.016)
            if has_towels and s_idx == 0:
                # 2 crisp stacks of folded white hot towels (matching Ref 02, 03, 04, 06!)
                bk_objs.append(build_towel_stack(f"{cname}_towels_l", cx_cab - 0.24, top_y, cz_cab + 0.04, 5, 0.38, 0.30, mats))
                bk_objs.append(build_towel_stack(f"{cname}_towels_r", cx_cab + 0.24, top_y, cz_cab + 0.04, 5, 0.38, 0.30, mats))
            else:
                # Row of vintage apothecary tonic bottles
                n_bot = 6
                for bi in range(n_bot):
                    bx = cx_cab - (cw - 0.28) * 0.5 + bi * ((cw - 0.28) / (n_bot - 1))
                    bh = 0.16 + ((bi + s_idx) % 3) * 0.035
                    br = 0.032 + (bi % 2) * 0.006
                    bm_key = ("bottle_amber", "bottle_clear", "bottle_emerald")[(bi + s_idx) % 3]
                    cap_key = ("brass", "dark_iron", "chrome")[(bi + s_idx) % 3]
                    bk_objs.append(build_tonic_bottle(f"{cname}_b_{s_idx}_{bi}", bx, top_y, cz_cab + 0.04 + ((bi % 2) - 0.5) * 0.05, bh, br, mats[bm_key], mats[cap_key]))

    bk.join_objects_into("back_wall_fixtures_and_cabinets", bk_objs, parent=back_grp)

    # =========================================================================
    # TRIANGULATE NGONS (0 MikkTSpace tangent warnings!), AUDIT & EXPORT GLB
    # =========================================================================
    _triangulate_ngons_all()

    bk.audit_scene_and_export(
        glb_path=glb_path,
        expected_w=W,
        expected_d=D,
        expected_h=H,
        door_clear_w=1.40,
        door_clear_h=2.25,
        required_materials=[
            "glass_storefront",
            "light_cove",
            "emissive_sign_barber_shop",
            "emissive_barber_pole",
            "emissive_pendant_warm",
        ],
    )


if __name__ == "__main__":
    build_barber_shop()
