#!/usr/bin/env python3
"""Procedural Blender 5.3 World Craft Builder for Corner Cafe (mod_corner_cafe.glb).

Net interior: 8.5m W x 8.0m D x 3.6m H (X in [-4.25, +4.25], Y in [0, 3.6], Z in [-8.0, 0.0]).
Runs in two modes:
  1. System Python texture generation: `python3 build_corner_cafe.py --gen-textures <out_dir>`
  2. Blender 5.3 scene build & export: `blender --background --python tools/shop-craft/build_corner_cafe.py`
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
    """Generate all shop-specific PBR triplets and bespoke artwork textures."""
    import tex_gen as tg

    os.makedirs(tex_dir, exist_ok=True)

    # 1. Realistic-scale aged urban exterior brick & rich earthy warm interior brick
    _gen_aged_brick(
        tex_dir, "brick_ext",
        base_rgb=(66, 40, 36), mortar_rgb=(42, 40, 38),
        rows=16, cols=8, grime=0.34, size=512, seed=101,
    )
    _gen_aged_brick(
        tex_dir, "brick_int",
        base_rgb=(118, 62, 42), mortar_rgb=(98, 90, 80),
        rows=16, cols=8, grime=0.28, size=512, seed=107,
    )

    # 2. Deep forest-green glazed subway tile backsplash
    tg.gen_tile(
        tex_dir, "tile_green_subway",
        tile_rgb=(18, 66, 48), grout_rgb=(32, 38, 34),
        rows=14, cols=7, stagger=True, rough_base=0.14, size=512, seed=113,
    )

    # 3. Woods: fluted dark walnut, rich satin walnut, aged rough-hewn ceiling beams
    _gen_fluted_walnut(tex_dir, "wood_fluted_walnut", base_rgb=(74, 40, 22), rough_base=0.42, size=512, seed=121)
    tg.gen_wood(
        tex_dir, "wood_walnut",
        base_rgb=(92, 52, 28), plank_cols=5, rough_base=0.36, size=512, seed=127,
    )
    tg.gen_wood(
        tex_dir, "wood_beam_dark",
        base_rgb=(56, 34, 20), plank_cols=3, rough_base=0.72, size=512, seed=131,
    )

    # 4. Authentic 45-degree interlocking 4:1 herringbone aged honey-oak floor
    _gen_true_herringbone_oak(tex_dir, "floor_herringbone_oak", size=512, seed=137)

    # 5. Matte dark slate-charcoal hexagonal floor tile apron
    _gen_hex_tile(tex_dir, "floor_hex_charcoal", size=512, seed=141)

    # 6. Fine honed dark speckled terrazzo bar countertop (continuous slab)
    _gen_counter_terrazzo(tex_dir, "terrazzo_dark", size=512, seed=149)

    # 7. Veined white Carrara marble for front-right round bistro tables
    _gen_white_marble(tex_dir, "marble_white", size=512, seed=157)

    # 8. Deep saddle cognac leather (diamond tufted back & smooth seat cushion)
    tg.gen_leather(
        tex_dir, "leather_cognac_tufted",
        base_rgb=(124, 52, 22), tufted=True, rough_base=0.36, size=512, seed=163,
    )
    tg.gen_leather(
        tex_dir, "leather_cognac_smooth",
        base_rgb=(128, 56, 24), tufted=False, rough_base=0.34, size=256, seed=167,
    )

    # 9. Architectural & appliance metals (non-streaky refined finishes)
    tg.gen_metal(tex_dir, "metal_dark_bronze", base_rgb=(36, 32, 28), metallic=0.78, rough_base=0.40, brushed=False, size=256, seed=173)
    tg.gen_metal(tex_dir, "metal_chrome", base_rgb=(218, 222, 226), metallic=0.96, rough_base=0.13, brushed=False, size=256, seed=179)
    tg.gen_metal(tex_dir, "metal_brass", base_rgb=(208, 162, 80), metallic=0.92, rough_base=0.22, brushed=False, size=256, seed=181)
    tg.gen_metal(tex_dir, "metal_copper", base_rgb=(196, 102, 62), metallic=0.92, rough_base=0.22, brushed=False, size=256, seed=191)
    tg.gen_metal(tex_dir, "metal_matte_black", base_rgb=(28, 30, 34), metallic=0.42, rough_base=0.50, brushed=False, size=256, seed=193)

    # 10. Warm Venetian acoustic plaster, weathered limestone coping, charcoal doors, dark concrete curb
    tg.gen_plaster_or_concrete(tex_dir, "plaster_warm", base_rgb=(196, 178, 150), rough_base=0.84, grime=0.20, size=512, seed=197)
    tg.gen_plaster_or_concrete(tex_dir, "stone_coping", base_rgb=(138, 136, 132), rough_base=0.84, grime=0.24, size=256, seed=199)
    tg.gen_plaster_or_concrete(tex_dir, "paint_charcoal_door", base_rgb=(50, 49, 48), rough_base=0.56, grime=0.12, size=256, seed=211)
    tg.gen_plaster_or_concrete(tex_dir, "concrete_curb", base_rgb=(52, 54, 58), rough_base=0.86, grime=0.24, size=256, seed=217)

    # 11. Ceramics, flaky pastries, roasted coffee beans, kraft roaster bags, botanical foliage
    tg.gen_plaster_or_concrete(tex_dir, "ceramic_cream", base_rgb=(232, 222, 206), rough_base=0.24, grime=0.06, size=256, seed=223)
    tg.gen_plaster_or_concrete(tex_dir, "ceramic_terracotta", base_rgb=(154, 84, 60), rough_base=0.34, grime=0.08, size=256, seed=227)
    tg.gen_plaster_or_concrete(tex_dir, "ceramic_charcoal", base_rgb=(42, 44, 48), rough_base=0.28, grime=0.08, size=256, seed=229)
    _gen_pastry_crust(tex_dir, "pastry_golden", base_rgb=(188, 108, 38), size=256, seed=233)
    _gen_pastry_crust(tex_dir, "pastry_dark", base_rgb=(118, 64, 26), size=256, seed=239)
    _gen_coffee_beans(tex_dir, "coffee_beans", size=256, seed=241)
    tg.gen_plaster_or_concrete(tex_dir, "foliage_green", base_rgb=(44, 86, 40), rough_base=0.48, grime=0.24, size=256, seed=251)
    _gen_kraft_bag(tex_dir, "kraft_bag", size=256, seed=257)

    # 12. Bespoke cafe chalkboard menu, espresso pressure gauge, backlit CORNER CAFE sign, framed art
    _gen_chalkboard_menu(tex_dir, "chalkboard_menu", size=512, seed=263)
    _gen_espresso_gauge(tex_dir, "espresso_gauge", size=256)
    _gen_backlit_corner_cafe_sign(os.path.join(tex_dir, "sign_corner_cafe_emissive.png"))

    print(f"[TEX_GEN] Generated Corner Cafe PBR textures in {tex_dir}")


def _gen_aged_brick(out_dir: str, prefix: str, base_rgb=(118, 62, 42), mortar_rgb=(98, 90, 80),
                    rows: int = 16, cols: int = 8, grime: float = 0.28, size: int = 512, seed: int = 107):
    """Authentic aged NYC/industrial brick with multi-tone kiln variation, recessed mortar, and weathering."""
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

    # Slightly organic imperfect mortar lines
    jitter = (n2 - 0.5) * 0.028
    mortar = (ly + jitter < 0.13) | (lx + jitter * 0.6 < 0.055)

    # Rich per-brick kiln palette: mix of earthy terracotta, burnt umber, smoky dark clinker bricks, warm ochre
    rng = np.random.default_rng(seed + 101)
    lum_var = rng.uniform(-0.34, 0.22, (rows + 2, cols + 2, 1)).astype(np.float32)
    hue_var = rng.uniform(-0.14, 0.14, (rows + 2, cols + 2, 3)).astype(np.float32)
    # Occasional darker smoky/charred clinker bricks (~15%)
    clinker = (rng.random((rows + 2, cols + 2, 1)) < 0.16).astype(np.float32) * (-0.30)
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


def _gen_fluted_walnut(out_dir: str, prefix: str, base_rgb=(74, 40, 22), rough_base: float = 0.42,
                       size: int = 512, seed: int = 121):
    """Vertical fluted dark walnut slat paneling with full 2D height/roughness arrays."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n_fine = tg.fbm(size, 24, 4, seed)
    ribs = 28
    phase = np.broadcast_to((x * ribs) % 1.0, (size, size))
    rib_h = np.sin(phase * math.pi) ** 0.72
    groove = (phase < 0.08) | (phase > 0.92)
    grain = 0.5 + 0.5 * np.sin((y * 18.0 + n_fine * 3.2) * math.pi)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.56 + 0.48 * rib_h[..., None] + (grain[..., None] - 0.5) * 0.16)
    alb = np.where(groove[..., None], alb * 0.40, alb)
    height = np.where(groove, 0.10, 0.24 + 0.70 * rib_h + 0.06 * n_fine)
    rough = np.clip(rough_base + 0.18 * (1.0 - rib_h) + 0.06 * n_fine, 0.24, 0.88)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=5.0)


def _gen_true_herringbone_oak(out_dir: str, prefix: str, size: int = 512, seed: int = 137):
    """Generate authentic 45-degree interlocking 4:1 herringbone aged honey-oak parquet floor PBR triplet."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    K = 8.0
    u = (x + y) * K
    v = (x - y) * K

    iu = np.floor(u).astype(np.int32)
    iv = np.floor(v).astype(np.int32)
    fu = u - iu
    fv = v - iv

    phase = (iu - iv) % 8
    is_h = phase < 4

    along = np.where(is_h, phase + fu, (7 - phase) + fv)
    across = np.where(is_h, fv, fu)

    h_id = ((iv % 16) * 7 + ((iu - phase) // 8 % 16) * 13) % 37
    v_id = ((iu % 16) * 11 + ((iv - (7 - phase)) // 8 % 16) * 17) % 37
    pid = np.where(is_h, h_id, v_id)

    seam_w = 0.042
    seam = (across < seam_w) | (across > 1.0 - seam_w) | (along < seam_w) | (along > 4.0 - seam_w)
    edge_dist = np.minimum(np.minimum(across, 1.0 - across), np.minimum(along, 4.0 - along))
    bevel = np.clip(edge_dist / 0.085, 0.0, 1.0)

    n_fine = tg.fbm(size, 24, 4, seed)
    n_coarse = tg.fbm(size, 6, 3, seed + 11)

    grain = 0.5 + 0.5 * np.sin((across * 18.0 + n_fine * 3.8 + along * 0.45) * math.pi)
    fine_streak = 0.5 + 0.5 * np.sin((across * 44.0 + n_fine * 5.0) * math.pi)

    rng = np.random.default_rng(seed + 43)
    plank_tones = rng.uniform(-0.15, 0.14, (37, 1)).astype(np.float32)
    plank_warm = rng.uniform(-0.04, 0.04, (37, 3)).astype(np.float32)

    # Rich warm aged honey-amber oak matching refs 02/03/04
    base = np.array([118.0, 76.0, 42.0], dtype=np.float32)[None, None, :]
    var = plank_tones[pid] + plank_warm[pid]
    alb = base * (
        1.0 + var
        + (grain[..., None] - 0.5) * 0.18
        + (fine_streak[..., None] - 0.5) * 0.08
        + (n_coarse[..., None] - 0.5) * 0.14
    )
    alb = np.where(seam[..., None], alb * 0.30, alb * (0.85 + 0.15 * bevel[..., None]))

    height = np.where(seam, 0.12, 0.58 + 0.24 * bevel + 0.12 * grain + 0.06 * n_fine)
    rough = np.where(seam, 0.90, np.clip(0.35 + 0.14 * (n_coarse - 0.5) + 0.08 * (1.0 - grain), 0.20, 0.68))
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.6)


def _gen_hex_tile(out_dir: str, prefix: str, size: int = 512, seed: int = 141):
    """Generate seamless matte dark slate-charcoal hexagonal floor tile PBR triplet."""
    import numpy as np
    import tex_gen as tg

    nx, ny = 6, 10
    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size

    centers = []
    for r in range(ny):
        cy = (r + 0.5) / ny
        shift = 0.5 / nx if (r % 2 == 1) else 0.0
        for c in range(nx):
            cx = ((c + 0.5) / nx + shift) % 1.0
            centers.append((cx, cy, r * nx + c))

    d1 = np.full((size, size), 1e9, dtype=np.float32)
    d2 = np.full((size, size), 1e9, dtype=np.float32)
    cid = np.zeros((size, size), dtype=np.int32)

    for cx, cy, idx in centers:
        dx = np.abs(x - cx)
        dx = np.minimum(dx, 1.0 - dx)
        dy = np.abs(y - cy)
        dy = np.minimum(dy, 1.0 - dy)
        dist = np.sqrt(dx * dx + dy * dy)
        closer = dist < d1
        d2 = np.where(closer, d1, np.minimum(d2, dist))
        d1 = np.where(closer, dist, d1)
        cid = np.where(closer, idx, cid)

    edge = d2 - d1
    grout = edge < 0.008
    bevel = np.clip((edge - 0.008) / 0.012, 0.0, 1.0)

    n1 = tg.fbm(size, 14, 3, seed)
    n2 = tg.fbm(size, 36, 3, seed + 9)
    rng = np.random.default_rng(seed + 19)
    tvar = rng.uniform(-0.10, 0.10, nx * ny + 1).astype(np.float32)[cid]

    base = np.array([35.0, 39.0, 43.0], dtype=np.float32)[None, None, :]
    grout_col = np.array([68.0, 72.0, 76.0], dtype=np.float32)[None, None, :]
    alb = base * (1.0 + tvar[..., None] + (n1[..., None] - 0.5) * 0.14 + (n2[..., None] - 0.5) * 0.08)
    alb = np.where(grout[..., None], grout_col * (0.88 + 0.24 * n2[..., None]), alb)
    height = np.where(grout, 0.18, 0.62 + 0.28 * bevel + 0.08 * n2)
    rough = np.where(grout, 0.92, np.clip(0.68 + 0.14 * (n1 - 0.5), 0.48, 0.88))
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.6)


def _gen_counter_terrazzo(out_dir: str, prefix: str, size: int = 512, seed: int = 149):
    """Fine luxury honed dark speckled terrazzo countertop slab (crisp small quartz/slate chips)."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    n1 = tg.fbm(size, 16, 4, seed)
    img = Image.new("RGB", (size, size), (42, 46, 50))
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed + 29)
    chip_colors = [
        (168, 166, 160),
        (124, 128, 132),
        (88, 92, 98),
        (24, 26, 30),
        (146, 124, 98),
        (196, 192, 184),
    ]
    weights = [0.22, 0.28, 0.22, 0.14, 0.08, 0.06]
    for _ in range(2600):
        cx, cy = rng.randint(0, size - 1), rng.randint(0, size - 1)
        r = rng.randint(1, 3)
        pts = []
        verts = rng.randint(4, 5)
        for k in range(verts):
            ang = 2 * math.pi * k / verts + rng.uniform(-0.35, 0.35)
            rad = r * rng.uniform(0.6, 1.2)
            pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
        col = rng.choices(chip_colors, weights=weights, k=1)[0]
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                if -8 <= cx + ox <= size + 8 and -8 <= cy + oy <= size + 8:
                    draw.polygon([(px + ox, py + oy) for px, py in pts], fill=col)

    alb = np.asarray(img, dtype=np.float32) * (0.92 + 0.16 * n1[..., None])
    height = 0.70 + 0.16 * n1
    rough = np.clip(0.28 + 0.12 * (n1 - 0.5), 0.16, 0.48)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.2)


def _gen_white_marble(out_dir: str, prefix: str, size: int = 512, seed: int = 157):
    """Veined white Carrara marble for front-right round bistro tables."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n1 = tg.fbm(size, 6, 4, seed)
    n2 = tg.fbm(size, 18, 4, seed + 13)

    vein_wave = np.abs(np.sin((x * 3.0 + y * 2.0 + n1 * 2.4 + n2 * 0.6) * math.pi))
    vein = np.clip(1.0 - vein_wave / 0.18, 0.0, 1.0) ** 2.2
    vein2_wave = np.abs(np.sin((x * 5.0 - y * 3.0 + n2 * 2.8) * math.pi))
    vein2 = np.clip(1.0 - vein2_wave / 0.14, 0.0, 1.0) ** 2.6 * 0.55

    base = np.array([232.0, 228.0, 220.0], dtype=np.float32)[None, None, :]
    vcol = np.array([144.0, 148.0, 154.0], dtype=np.float32)[None, None, :]
    vmask = np.clip(vein + vein2, 0.0, 0.85)[..., None]
    alb = base * (0.95 + 0.08 * n1[..., None]) * (1.0 - vmask) + vcol * vmask
    height = 0.72 + 0.12 * n1 - 0.08 * vmask[..., 0]
    rough = np.clip(0.20 + 0.10 * (n1 - 0.5) + 0.08 * vmask[..., 0], 0.10, 0.42)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.1)


def _gen_pastry_crust(out_dir: str, prefix: str, base_rgb=(194, 124, 52), size: int = 256, seed: int = 233):
    """Flaky golden-brown baked croissant/muffin crust with warm toasted highlights."""
    import numpy as np
    import tex_gen as tg

    n1 = tg.fbm(size, 10, 4, seed)
    n2 = tg.fbm(size, 30, 3, seed + 11)
    y = np.arange(size, dtype=np.float32)[:, None] / size
    flakes = 0.5 + 0.5 * np.sin((y * 22.0 + n1 * 4.0) * math.pi)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.76 + 0.34 * flakes[..., None] + (n2[..., None] - 0.5) * 0.24)
    height = 0.42 + 0.36 * flakes + 0.20 * n2
    rough = np.clip(0.46 + 0.22 * (1.0 - flakes) + 0.10 * n1, 0.26, 0.82)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.2)


def _gen_coffee_beans(out_dir: str, prefix: str, size: int = 256, seed: int = 241):
    """Bumpy granular dark-roasted espresso beans texture for grinder hoppers & apothecary jars."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (28, 16, 10))
    h_img = Image.new("L", (size, size), 32)
    draw = ImageDraw.Draw(img)
    hdraw = ImageDraw.Draw(h_img)
    rng = random.Random(seed)
    for _ in range(520):
        cx, cy = rng.randint(0, size - 1), rng.randint(0, size - 1)
        rx = rng.randint(5, 9)
        ry = rng.randint(3, 6)
        tone = rng.randint(-14, 18)
        col = (max(18, 56 + tone), max(10, 33 + tone // 2), max(6, 20 + tone // 3))
        hval = rng.randint(155, 240)
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                if -12 <= cx + ox <= size + 12 and -12 <= cy + oy <= size + 12:
                    box = [cx + ox - rx, cy + oy - ry, cx + ox + rx, cy + oy + ry]
                    draw.ellipse(box, fill=col, outline=(22, 12, 8))
                    hdraw.ellipse(box, fill=hval)
                    # Center bean crease
                    draw.line([(cx + ox - rx + 2, cy + oy), (cx + ox + rx - 2, cy + oy)], fill=(20, 10, 6), width=1)
    alb = np.asarray(img, dtype=np.float32)
    height = np.asarray(h_img, dtype=np.float32) / 255.0
    rough = np.clip(0.36 + 0.18 * (1.0 - height), 0.22, 0.68)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=4.5)


def _gen_kraft_bag(out_dir: str, prefix: str, size: int = 256, seed: int = 257):
    """Kraft paper specialty coffee bean bag with dark printed roaster label."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (190, 158, 118))
    draw = ImageDraw.Draw(img)
    draw.rectangle([42, 74, size - 42, 188], fill=(32, 30, 28), outline=(220, 198, 158), width=3)
    f_big = tg._load_font(22, bold=True)
    f_sm = tg._load_font(14, bold=False)
    draw.text((66, 92), "ROAST", fill=(238, 222, 192), font=f_big)
    draw.text((62, 124), "SINGLE ORIGIN", fill=(198, 178, 142), font=f_sm)
    draw.line([(60, 150), (size - 60, 150)], fill=(178, 146, 98), width=2)
    draw.text((78, 158), "250G WHOLE", fill=(214, 200, 174), font=f_sm)

    n1 = tg.fbm(size, 12, 3, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.90 + 0.18 * n1[..., None])
    h = 0.5 + 0.25 * n1
    r = np.clip(0.76 + 0.12 * (n1 - 0.5), 0.58, 0.92)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=1.8)


def _gen_chalkboard_menu(out_dir: str, prefix: str, size: int = 512, seed: int = 263):
    """Crisp readable dark-slate chalkboard cafe menu with realistic chalk lettering."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (24, 26, 28))
    draw = ImageDraw.Draw(img)
    draw.rectangle([16, 16, size - 16, size - 16], outline=(168, 162, 148), width=3)
    draw.rectangle([24, 24, size - 24, size - 24], outline=(98, 96, 92), width=1)

    f_title = tg._load_font(36, bold=True)
    f_sec = tg._load_font(22, bold=True)
    f_item = tg._load_font(20, bold=False)

    draw.text((130, 38), "COFFEE MENU", fill=(242, 224, 176), font=f_title)
    draw.line([(48, 86), (size - 48, 86)], fill=(212, 186, 134), width=2)

    items = [
        ("ESPRESSO", "3.50"),
        ("AMERICANO", "4.00"),
        ("CORTADO", "4.25"),
        ("CAPPUCCINO", "4.75"),
        ("FLAT WHITE", "4.75"),
        ("CAFE LATTE", "5.00"),
        ("POUR OVER", "5.50"),
        ("COLD BREW", "4.75"),
    ]
    y = 104
    for name, price in items:
        draw.text((48, y), name, fill=(228, 226, 218), font=f_item)
        draw.text((size - 104, y), price, fill=(238, 206, 138), font=f_item)
        y += 32

    draw.line([(48, y + 6), (size - 48, y + 6)], fill=(154, 148, 136), width=2)
    draw.text((152, y + 16), "BAKERY", fill=(242, 224, 176), font=f_sec)
    bakery = [("BUTTER CROISSANT", "4.25"), ("PAIN AU CHOCOLAT", "4.75"), ("MORNING MUFFIN", "4.00")]
    y += 48
    for name, price in bakery:
        draw.text((48, y), name, fill=(224, 222, 214), font=f_item)
        draw.text((size - 104, y), price, fill=(238, 206, 138), font=f_item)
        y += 30

    n1 = tg.fbm(size, 14, 3, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.88 + 0.20 * n1[..., None])
    h = 0.45 + 0.25 * n1
    r = np.clip(0.84 + 0.10 * (n1 - 0.5), 0.70, 0.96)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=1.5)


def _gen_espresso_gauge(out_dir: str, prefix: str, size: int = 256):
    """White vintage espresso boiler/brew pressure gauge dial."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (238, 234, 224))
    draw = ImageDraw.Draw(img)
    c = size // 2
    r = size // 2 - 12
    draw.ellipse([c - r, c - r, c + r, c + r], fill=(242, 238, 228), outline=(42, 42, 44), width=8)
    for deg in range(-220, 45, 18):
        rad = math.radians(deg)
        x0, y0 = c + int((r - 24) * math.cos(rad)), c + int((r - 24) * math.sin(rad))
        x1, y1 = c + int((r - 8) * math.cos(rad)), c + int((r - 8) * math.sin(rad))
        col = (196, 48, 38) if deg > -20 else (36, 36, 38)
        draw.line([(x0, y0), (x1, y1)], fill=col, width=5)
    rad_n = math.radians(-65)
    draw.line([(c, c), (c + int((r - 22) * math.cos(rad_n)), c + int((r - 22) * math.sin(rad_n)))], fill=(28, 28, 30), width=6)
    draw.ellipse([c - 10, c - 10, c + 10, c + 10], fill=(42, 42, 44))
    alb = np.asarray(img, dtype=np.float32)
    h = np.full((size, size), 0.6, dtype=np.float32)
    rough = np.full((size, size), 0.22, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.0, normal_strength=0.6)


def _gen_backlit_corner_cafe_sign(out_path: str):
    """Refined crisp architectural backlit 'CORNER CAFE' fascia sign matching ref 01.
    Uses pure black (0,0,0) background so ONLY the letters and warm halo emit light
    with zero rectangular box seam against the dark bronze fascia."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    import tex_gen as tg

    W, H = 1024, 256
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    base = Image.new("RGB", (W, H), (0, 0, 0))
    halo = Image.new("RGB", (W, H), (0, 0, 0))
    hd = ImageDraw.Draw(halo)
    font = tg._load_font(106, bold=False)
    text = "CORNER  CAFE"
    bbox = hd.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (W - tw) // 2
    ty = (H - th) // 2 - bbox[1] // 2

    # Tight warm golden backlit halo behind crisp letters
    hd.text((tx, ty), text, fill=(255, 160, 64), font=font, stroke_width=4, stroke_fill=(248, 140, 48))
    halo_soft = halo.filter(ImageFilter.GaussianBlur(radius=10))
    halo_core = halo.filter(ImageFilter.GaussianBlur(radius=3))

    comp = np.clip(
        np.asarray(base, dtype=np.float32)
        + np.asarray(halo_soft, dtype=np.float32) * 0.72
        + np.asarray(halo_core, dtype=np.float32) * 0.58,
        0, 255,
    ).astype(np.uint8)
    out = Image.fromarray(comp, "RGB")
    od = ImageDraw.Draw(out)
    od.text((tx, ty), text, fill=(255, 236, 192), font=font)
    out.save(out_path)


if "--gen-textures" in sys.argv:
    idx = sys.argv.index("--gen-textures")
    out_dir = sys.argv[idx + 1] if idx + 1 < len(sys.argv) else os.path.join(REPO_ROOT, "build_tmp", "corner_cafe", "textures")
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
# Bespoke curved geometry & UV-safe helpers
# -----------------------------------------------------------------------------

def add_facing_panel(name: str, center, width: float, height: float, mat, parent=None,
                     facing: str = "+Z", thickness: float = 0.010):
    """Add a [0..1] UV-mapped sign/menu/artwork panel guaranteed NOT to mirror text on -X/-Z faces."""
    obj = bk.add_panel_quad(name, center, width, height, mat, parent=parent, facing=facing, thickness=thickness)
    if facing in ("-X", "-Z"):
        # Flip U so text reads left-to-right when facing -X (right wall) or -Z (front interior)
        uv_data = obj.data.uv_layers.active.data
        for item in uv_data:
            item.uv.x = 1.0 - item.uv.x
    return obj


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


def add_hollow_lathe_shell(name: str, origin, outer_rz: list[tuple[float, float]], wall: float,
                           mat, parent=None, segs: int = 24, smooth: bool = True, uv_scale: float = 2.0):
    """Watertight single-sided thin-walled glass/ceramic dome or vessel (doubleSided=False)."""
    profile = list(outer_rz)
    inner = [(max(0.004, r - wall), h) for (r, h) in reversed(outer_rz)]
    full_rz = profile + inner
    bm = bmesh.new()
    rings = []
    for r, h in full_rz:
        rr = max(r, 0.002)
        ring = []
        for i in range(segs):
            ang = 2.0 * math.pi * i / segs
            ring.append(bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), h)))
        rings.append(ring)
    nr = len(rings)
    for k in range(nr):
        r0 = rings[k]
        r1 = rings[(k + 1) % nr]
        if (r0[0].co - r1[0].co).length < 1e-4:
            continue
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    bmesh.ops.translate(bm, vec=bk.to_b(*origin), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=smooth, uv_scale=uv_scale)


def add_rounded_slab_xz(name: str, pts_xz: list[tuple[float, float]], y_bot: float, y_top: float,
                        mat, parent=None, bevel: float = 0.006, smooth: bool = False, uv_scale: float = 1.0):
    """Extrude a 2D polygon in glTF XZ plane from y_bot to y_top."""
    bm = bmesh.new()
    verts = [bm.verts.new((x, -z, y_bot)) for (x, z) in pts_xz]
    face = bm.faces.new(verts)
    res = bmesh.ops.extrude_face_region(bm, geom=[face])
    ext_v = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=Vector((0.0, 0.0, y_top - y_bot)), verts=ext_v)
    if bevel > 0.0005:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=smooth, uv_scale=uv_scale)


def add_sculpted_pastry(name: str, center, kind: str, mat, parent=None, rot_y: float = 0.0, scale: float = 1.0):
    """Build recognizable plump artisanal croissants (crescent segmented) or domed bakery muffins."""
    if kind == "croissant":
        objs = []
        for i in range(7):
            t = (i / 6.0) - 0.5
            ang = t * 1.48
            cx = math.sin(ang) * 0.078 * scale
            cz = ((1.0 - math.cos(ang)) * 0.048 - 0.016) * scale
            rad = 0.036 * scale * (1.0 - 0.50 * (t * 2.0) ** 2)
            rx = cx * math.cos(rot_y) - cz * math.sin(rot_y)
            rz = cx * math.sin(rot_y) + cz * math.cos(rot_y)
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=rad)
            bmesh.ops.scale(bm, vec=(1.08, 1.0, 0.80), verts=bm.verts)
            bmesh.ops.translate(bm, vec=bk.to_b(center[0] + rx, center[1] + rad * 0.78, center[2] + rz), verts=bm.verts)
            objs.append(bk.finalize_mesh(f"{name}_seg_{i}", bm, mat, parent=parent, smooth=True, uv_scale=6.0))
        return bk.join_objects_into(name, objs, parent=parent)
    else:
        s = scale
        prof = [
            (0.038 * s, 0.0), (0.046 * s, 0.048 * s), (0.058 * s, 0.064 * s),
            (0.056 * s, 0.084 * s), (0.038 * s, 0.104 * s), (0.012 * s, 0.112 * s),
        ]
        return bk.add_lathe(name, center, prof, mat, parent=parent, segs=16, smooth=True, uv_scale=5.0)


def add_potted_plant(name: str, base_pos, pot_r: float, pot_h: float, foliage_r: float,
                     mat_pot, mat_soil, mat_leaf, parent=None, trailing: bool = False, seed: int = 1):
    """Build a lush potted botanical plant (ceramic planter + soil + organic curved leaf canopy)."""
    rng = random.Random(seed)
    objs = []
    pot_prof = [(pot_r * 0.76, 0.0), (pot_r, pot_h * 0.88), (pot_r * 1.05, pot_h), (pot_r * 0.92, pot_h)]
    objs.append(bk.add_lathe(f"{name}_pot", base_pos, pot_prof, mat_pot, segs=16, smooth=True, uv_scale=3.0))
    objs.append(bk.add_cylinder(
        f"{name}_soil", (base_pos[0], base_pos[1] + pot_h - 0.015, base_pos[2]),
        pot_r * 0.88, pot_r * 0.88, 0.02, mat_soil, segs=14, smooth=False,
    ))
    leaf_count = 18 if not trailing else 24
    for i in range(leaf_count):
        ang = (2.0 * math.pi * i / leaf_count) + rng.uniform(-0.22, 0.22)
        ring_f = rng.uniform(0.32, 1.05)
        lx = base_pos[0] + math.cos(ang) * foliage_r * 0.54 * ring_f
        lz = base_pos[2] + math.sin(ang) * foliage_r * 0.54 * ring_f
        ly = base_pos[1] + pot_h + rng.uniform(0.02, foliage_r * 0.95)
        if trailing and i >= leaf_count - 9:
            drop = rng.uniform(0.04, pot_h * 1.65)
            lx = base_pos[0] + math.cos(ang) * (pot_r + rng.uniform(0.03, 0.13))
            lz = base_pos[2] + math.sin(ang) * (pot_r + rng.uniform(0.03, 0.13))
            ly = base_pos[1] + pot_h - drop
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=foliage_r * rng.uniform(0.24, 0.40))
        bmesh.ops.scale(bm, vec=(1.35, 0.82, 0.24), verts=bm.verts)
        rot = Matrix.Rotation(ang, 4, "Z") @ Matrix.Rotation(rng.uniform(0.25, 0.72), 4, "X")
        bmesh.ops.transform(bm, matrix=rot, verts=bm.verts)
        bmesh.ops.translate(bm, vec=bk.to_b(lx, ly, lz), verts=bm.verts)
        objs.append(bk.finalize_mesh(f"{name}_leaf_{i}", bm, mat_leaf, smooth=True, uv_scale=4.0))
    return bk.join_objects_into(name, objs, parent=parent)


# -----------------------------------------------------------------------------
# Furniture & Hero Appliance Builders
# -----------------------------------------------------------------------------

def build_window_stool(name: str, pos_xz, mat_wood, mat_black, parent=None):
    """Standalone steel & walnut window stool with seat top strictly at Y = 0.60m."""
    x, z = pos_xz
    objs = []
    seat_prof = [
        (0.002, 0.562), (0.155, 0.562), (0.178, 0.576),
        (0.178, 0.594), (0.164, 0.600), (0.002, 0.598),
    ]
    objs.append(bk.add_lathe(f"{name}_seat", (x, 0.0, z), seat_prof, mat_wood, segs=24, smooth=True, uv_scale=2.0))
    objs.append(bk.add_cylinder(f"{name}_flange", (x, 0.554, z), 0.125, 0.125, 0.016, mat_black, segs=16))
    for i in range(4):
        ang = math.radians(45 + i * 90)
        p_top = (x + math.cos(ang) * 0.11, 0.558, z + math.sin(ang) * 0.11)
        p_bot = (x + math.cos(ang) * 0.195, 0.006, z + math.sin(ang) * 0.195)
        objs.append(add_tube_path(f"{name}_leg_{i}", [p_bot, p_top], 0.011, mat_black, segs=8))
    ring_pts = [(x + math.cos(2 * math.pi * i / 20) * 0.165, 0.21, z + math.sin(2 * math.pi * i / 20) * 0.165) for i in range(20)]
    objs.append(add_tube_path(f"{name}_ring", ring_pts, 0.0085, mat_black, segs=8, closed=True))
    return bk.join_objects_into(name, objs, parent=parent)


def build_bentwood_chair(name: str, pos_xz, yaw_rad: float, mat_wood, parent=None):
    """Classic Thonet No. 14 bentwood bistro chair with true curved steam-bent hoop backrest.
    Seat top strictly at Y = 0.46m."""
    cx, cz = pos_xz
    cos_y, sin_y = math.cos(yaw_rad), math.sin(yaw_rad)

    def loc(lx, ly, lz):
        return (cx + lx * cos_y + lz * sin_y, ly, cz - lx * sin_y + lz * cos_y)

    objs = []
    seat_prof = [
        (0.002, 0.432), (0.195, 0.432), (0.208, 0.444),
        (0.208, 0.456), (0.196, 0.460), (0.002, 0.458),
    ]
    objs.append(bk.add_lathe(f"{name}_seat", (cx, 0.0, cz), seat_prof, mat_wood, segs=24, smooth=True, uv_scale=2.2))

    for sx in (-1.0, 1.0):
        objs.append(add_tube_path(
            f"{name}_fleg_{int(sx)}",
            [loc(sx * 0.178, 0.006, 0.165), loc(sx * 0.155, 0.26, 0.140), loc(sx * 0.145, 0.440, 0.125)],
            0.013, mat_wood, segs=8,
        ))

    outer_pts = [
        loc(-0.190, 0.006, -0.175), loc(-0.168, 0.24, -0.150), loc(-0.165, 0.45, -0.145),
        loc(-0.180, 0.64, -0.178), loc(-0.162, 0.78, -0.208), loc(-0.100, 0.855, -0.222),
        loc(0.000, 0.880, -0.226), loc(0.100, 0.855, -0.222), loc(0.162, 0.78, -0.208),
        loc(0.180, 0.64, -0.178), loc(0.165, 0.45, -0.145), loc(0.168, 0.24, -0.150),
        loc(0.190, 0.006, -0.175),
    ]
    objs.append(add_tube_path(f"{name}_outer_hoop", outer_pts, 0.014, mat_wood, segs=10))

    inner_pts = [
        loc(-0.105, 0.45, -0.150), loc(-0.112, 0.62, -0.176), loc(-0.088, 0.74, -0.198),
        loc(0.000, 0.795, -0.212), loc(0.088, 0.74, -0.198), loc(0.112, 0.62, -0.176),
        loc(0.105, 0.45, -0.150),
    ]
    objs.append(add_tube_path(f"{name}_inner_hoop", inner_pts, 0.0115, mat_wood, segs=8))

    ring_pts = [loc(math.cos(2 * math.pi * i / 20) * 0.160, 0.25, math.sin(2 * math.pi * i / 20) * 0.148) for i in range(20)]
    objs.append(add_tube_path(f"{name}_stretcher", ring_pts, 0.009, mat_wood, segs=8, closed=True))

    for sx in (-1.0, 1.0):
        objs.append(add_tube_path(
            f"{name}_brace_{int(sx)}",
            [loc(sx * 0.176, 0.63, -0.174), loc(sx * 0.175, 0.52, -0.075), loc(sx * 0.170, 0.445, 0.010)],
            0.0095, mat_wood, segs=8,
        ))

    return bk.join_objects_into(name, objs, parent=parent)


def build_cafe_table(name: str, pos_xz, mat_top, mat_black, mat_chrome, mat_ceramic,
                     is_round: bool = False, mat_brass=None, parent=None):
    """Build either a square walnut cafe table or a round white-marble bistro table with props."""
    x, z = pos_xz
    objs = []
    base_prof = [
        (0.24, 0.0), (0.24, 0.025), (0.19, 0.045),
        (0.09, 0.075), (0.042, 0.11), (0.038, 0.695), (0.14, 0.705),
    ]
    objs.append(bk.add_lathe(f"{name}_base", (x, 0.0, z), base_prof, mat_black, segs=20, smooth=True))

    if is_round:
        objs.append(bk.add_cylinder(f"{name}_top", (x, 0.725, z), 0.34, 0.34, 0.030, mat_top, segs=28, smooth=True, uv_scale=1.6))
        if mat_brass is not None:
            rim_pts = [(x + math.cos(2 * math.pi * i / 28) * 0.342, 0.725, z + math.sin(2 * math.pi * i / 28) * 0.342) for i in range(28)]
            objs.append(add_tube_path(f"{name}_rim", rim_pts, 0.011, mat_brass, segs=8, closed=True))
    else:
        objs.append(bk.add_box(f"{name}_top", (x, 0.722, z), (0.72, 0.036, 0.72), mat_top, bevel=0.008, smooth=False, uv_scale=1.2))

    # Signature cafe sugar dispenser with chrome dome cap
    sx, sz = x + 0.02, z - 0.02
    objs.append(bk.add_cylinder(f"{name}_sugar_jar", (sx, 0.785, sz), 0.026, 0.024, 0.090, mat_ceramic, segs=14, smooth=True))
    objs.append(bk.add_lathe(f"{name}_sugar_cap", (sx, 0.830, sz), [(0.025, 0.0), (0.026, 0.015), (0.014, 0.032), (0.002, 0.034)], mat_chrome, segs=14))

    if not is_round:
        cx, cz = x - 0.16, z + 0.14
        objs.append(bk.add_cylinder(f"{name}_saucer", (cx, 0.746, cz), 0.056, 0.062, 0.010, mat_ceramic, segs=16, smooth=True))
        cup_prof = [(0.024, 0.750), (0.036, 0.798), (0.033, 0.802), (0.022, 0.756)]
        objs.append(bk.add_lathe(f"{name}_cup", (cx, 0.0, cz), cup_prof, mat_ceramic, segs=16, smooth=True))

    return bk.join_objects_into(name, objs, parent=parent)


def build_hero_espresso_machine(center_xz, counter_y: float, mats: dict, parent=None):
    """Hero sculpted 2-group Italian espresso machine (facing +X toward aisle & Cam 05)."""
    cx, cz = center_xz
    y0 = counter_y
    objs = []

    # 1. Four turned brass leveling feet
    for dx in (-0.21, 0.21):
        for dz in (-0.31, 0.31):
            objs.append(bk.add_lathe(
                f"esp_foot_{dx:.2f}_{dz:.2f}", (cx + dx, y0, cz + dz),
                [(0.023, 0.0), (0.025, 0.010), (0.019, 0.015), (0.021, 0.054)],
                mats["brass"], segs=14,
            ))

    # 2. Lower stainless chassis & front protruding drip tray deck (flat crisp machined faces!)
    objs.append(bk.add_box("esp_chassis_base", (cx - 0.02, y0 + 0.090, cz), (0.50, 0.074, 0.74),
                           mats["chrome"], bevel=0.010, smooth=False))
    objs.append(bk.add_box("esp_drip_tray", (cx + 0.175, y0 + 0.088, cz), (0.21, 0.068, 0.70),
                           mats["chrome"], bevel=0.008, smooth=False))
    objs.append(bk.add_box("esp_drip_grate", (cx + 0.180, y0 + 0.124, cz), (0.16, 0.008, 0.64),
                           mats["dark_bronze"], bevel=0.002))

    # 3. Sculpted classic Italian side cheek profiles (mirror-polished stainless steel with brass trim rails!)
    side_pts = [
        (-0.27, 0.10), (0.14, 0.10), (0.24, 0.28),
        (0.21, 0.44), (0.12, 0.475), (-0.22, 0.475), (-0.29, 0.34),
    ]
    for side, dz in (("left", -0.355), ("right", 0.355)):
        objs.append(bk.add_extruded_profile(
            f"esp_side_{side}", side_pts, 0.048, (cx, y0, cz + dz),
            mats["chrome"], plane="XY", bevel=0.010, smooth=False,
        ))
        # Subtle raised polished-steel outer cheek medallion (catches specular highlights!)
        inset_pts = [
            (-0.21, 0.15), (0.10, 0.15), (0.18, 0.28),
            (0.16, 0.40), (0.09, 0.425), (-0.18, 0.425), (-0.23, 0.33),
        ]
        objs.append(bk.add_extruded_profile(
            f"esp_side_inset_{side}", inset_pts, 0.056, (cx, y0, cz + dz),
            mats["chrome"], plane="XY", bevel=0.008, smooth=False,
        ))
        # Signature brass edge trim outline along side cheeks
        rail_pts = [(cx + px, y0 + py, cz + dz + (0.028 if dz > 0 else -0.028)) for (px, py) in side_pts]
        objs.append(add_tube_path(f"esp_brass_trim_{side}", rail_pts, 0.0075, mats["brass"], segs=8, closed=True))

    # 4. Main central boiler housing, recessed mirror splashback, and upper group hood
    objs.append(bk.add_box("esp_boiler_core", (cx - 0.10, y0 + 0.29, cz), (0.34, 0.35, 0.68),
                           mats["chrome"], bevel=0.010, smooth=False))
    objs.append(bk.add_box("esp_group_brow", (cx + 0.10, y0 + 0.395, cz), (0.24, 0.14, 0.68),
                           mats["chrome"], bevel=0.010, smooth=False))
    objs.append(bk.add_box("esp_brass_brow_bar", (cx + 0.224, y0 + 0.452, cz), (0.014, 0.018, 0.72),
                           mats["brass"], bevel=0.003))
    # Horizontal brass nameplate accent strip across upper brow
    objs.append(bk.add_box("esp_brow_badge", (cx + 0.224, y0 + 0.418, cz), (0.008, 0.028, 0.18),
                           mats["dark_bronze"], bevel=0.002))

    # 5. Dual Groupheads + Dual Walnut-Handle Portafilters (facing +X!)
    for idx, dz in enumerate((-0.145, 0.145)):
        gz = cz + dz
        objs.append(bk.add_box(f"esp_grp_block_{idx}", (cx + 0.165, y0 + 0.342, gz), (0.115, 0.132, 0.108),
                               mats["chrome"], bevel=0.010, smooth=False))
        # Brew lever toggle on top of each grouphead
        objs.append(bk.add_box(f"esp_grp_lever_{idx}", (cx + 0.225, y0 + 0.375, gz), (0.042, 0.016, 0.024),
                               mats["matte_black"], bevel=0.003))
        objs.append(bk.add_lathe(
            f"esp_grp_bell_{idx}", (cx + 0.198, y0 + 0.255, gz),
            [(0.036, 0.0), (0.049, 0.028), (0.045, 0.068), (0.034, 0.088)],
            mats["chrome"], segs=18,
        ))
        objs.append(bk.add_cylinder(f"esp_pf_basket_{idx}", (cx + 0.198, y0 + 0.236, gz), 0.041, 0.043, 0.038,
                                    mats["chrome"], segs=18))
        # Dual chrome pouring spouts underneath basket
        for sp_dz in (-0.015, 0.015):
            objs.append(bk.add_cylinder(f"esp_pf_spout_{idx}_{sp_dz:.2f}", (cx + 0.198, y0 + 0.204, gz + sp_dz),
                                        0.006, 0.008, 0.028, mats["chrome"], segs=10))
        handle_pts = [
            (cx + 0.234, y0 + 0.242, gz),
            (cx + 0.312, y0 + 0.228, gz + 0.014),
            (cx + 0.394, y0 + 0.214, gz + 0.026),
        ]
        objs.append(add_tube_path(f"esp_pf_neck_{idx}", handle_pts[:2], 0.010, mats["chrome"], segs=10))
        objs.append(add_tube_path(f"esp_pf_walnut_{idx}", handle_pts[1:], 0.0175, mats["walnut"], segs=12))
        objs.append(bk.add_cylinder(f"esp_pf_cap_{idx}", handle_pts[2], 0.016, 0.014, 0.010, mats["brass"], segs=12, axis="X"))

    # 6. Dual Curved Chrome Steam Wands + Knurled Black/Brass Steam Knobs
    for side, sgn in (("left", -1.0), ("right", 1.0)):
        sz = cz + sgn * 0.278
        objs.append(bk.add_cylinder(f"esp_knob_stem_{side}", (cx + 0.222, y0 + 0.405, sz), 0.014, 0.014, 0.045,
                                    mats["chrome"], segs=12, axis="X"))
        objs.append(bk.add_cylinder(f"esp_knob_{side}", (cx + 0.254, y0 + 0.405, sz), 0.031, 0.029, 0.026,
                                    mats["matte_black"], segs=16, axis="X"))
        objs.append(bk.add_cylinder(f"esp_knob_cap_{side}", (cx + 0.268, y0 + 0.405, sz), 0.016, 0.016, 0.006,
                                    mats["brass"], segs=14, axis="X"))
        wand_pts = [
            (cx + 0.20, y0 + 0.365, sz),
            (cx + 0.248, y0 + 0.320, sz + sgn * 0.025),
            (cx + 0.258, y0 + 0.235, sz + sgn * 0.042),
            (cx + 0.234, y0 + 0.175, sz + sgn * 0.030),
        ]
        objs.append(add_tube_path(f"esp_wand_{side}", wand_pts, 0.0055, mats["chrome"], segs=8))
        objs.append(add_tube_path(f"esp_wand_grip_{side}", wand_pts[1:3], 0.009, mats["matte_black"], segs=8))

    # 7. Dual Prominent Vintage White Pressure Gauges + Glowing Warm Indicator (`emissive_espresso_indicator`)
    gauge_specs = [
        (cx + 0.226, y0 + 0.362, cz, 0.030),          # Center brow pressure gauge
        (cx + 0.226, y0 + 0.362, cz - 0.225, 0.025),  # Left steam pressure gauge (Ref 05!)
        (cx + 0.088, y0 + 0.205, cz - 0.255, 0.028),  # Lower-left boiler gauge (Ref 05!)
    ]
    for idx, (gx, gy, gz, gr) in enumerate(gauge_specs):
        objs.append(bk.add_cylinder(f"esp_gauge_bezel_{idx}", (gx, gy, gz), gr, gr, 0.018, mats["chrome"], segs=18, axis="X"))
        objs.append(bk.add_panel_quad(f"esp_gauge_face_{idx}", (gx + 0.011, gy, gz), gr * 1.65, gr * 1.65,
                                      mats["espresso_gauge"], facing="+X", thickness=0.004))

    # Glowing warm extraction/power indicator LED (`emissive_espresso_indicator`)
    objs.append(bk.add_cylinder("esp_indicator_ring", (cx + 0.226, y0 + 0.362, cz + 0.056), 0.011, 0.011, 0.012, mats["brass"], segs=12, axis="X"))
    objs.append(bk.add_cylinder("esp_indicator_glow", (cx + 0.233, y0 + 0.362, cz + 0.056), 0.008, 0.008, 0.006, mats["emissive_espresso"], segs=12, axis="X"))

    # 8. Top Brass Cup-Warmer Guard Rail + 12 Stacked Stoneware Cups (cream, terracotta, charcoal)
    rail_y = y0 + 0.530
    for dx in (-0.21, 0.10):
        for dz in (-0.31, 0.31):
            objs.append(bk.add_cylinder(f"esp_rail_post_{dx:.2f}_{dz:.2f}", (cx + dx, y0 + 0.500, cz + dz), 0.0055, 0.0055, 0.062, mats["brass"], segs=8))
    rail_loop = [
        (cx - 0.21, rail_y, cz - 0.31), (cx + 0.10, rail_y, cz - 0.31),
        (cx + 0.10, rail_y, cz + 0.31), (cx - 0.21, rail_y, cz + 0.31),
    ]
    objs.append(add_tube_path("esp_cup_rail", rail_loop, 0.006, mats["brass"], segs=8, closed=True))

    cup_specs = [
        (-0.24, -0.05, "ceramic_cream", 2), (-0.14, -0.04, "ceramic_cream", 2),
        (-0.04, -0.06, "ceramic_cream", 2), (0.06, -0.05, "ceramic_terracotta", 2),
        (0.16, -0.04, "ceramic_terracotta", 2), (0.25, -0.06, "ceramic_charcoal", 2),
        (-0.19, -0.15, "ceramic_cream", 1), (-0.08, -0.15, "ceramic_cream", 1),
        (0.03, -0.15, "ceramic_terracotta", 1), (0.14, -0.15, "ceramic_charcoal", 1),
        (0.24, -0.15, "ceramic_charcoal", 1),
    ]
    for ci, (dz, dx, mkey, stack_n) in enumerate(cup_specs):
        for st in range(stack_n):
            cy_cup = y0 + 0.474 + st * 0.045
            prof = [(0.036, 0.0), (0.034, 0.012), (0.028, 0.052), (0.004, 0.054)]
            objs.append(bk.add_lathe(f"esp_top_cup_{ci}_{st}", (cx + dx, cy_cup, cz + dz), prof, mats[mkey], segs=14))

    return bk.join_objects_into("hero_espresso_machine", objs, parent=parent)


def build_burr_grinder(name: str, center_xz, counter_y: float, mats: dict, parent=None):
    """Matte-black specialty espresso burr grinder with clear bean hopper filled with roasted coffee beans."""
    cx, cz = center_xz
    y0 = counter_y
    objs = []
    objs.append(bk.add_box(f"{name}_base", (cx + 0.03, y0 + 0.012, cz), (0.24, 0.024, 0.16), mats["matte_black"], bevel=0.008, smooth=False))
    objs.append(bk.add_box(f"{name}_body", (cx - 0.01, y0 + 0.155, cz), (0.17, 0.27, 0.15), mats["matte_black"], bevel=0.012, smooth=False))
    objs.append(bk.add_cylinder(f"{name}_collar", (cx - 0.01, y0 + 0.298, cz), 0.072, 0.068, 0.026, mats["chrome"], segs=18))
    objs.append(bk.add_box(f"{name}_chute", (cx + 0.088, y0 + 0.21, cz), (0.055, 0.068, 0.058), mats["chrome"], bevel=0.005, smooth=False))
    objs.append(bk.add_box(f"{name}_fork", (cx + 0.095, y0 + 0.12, cz), (0.065, 0.012, 0.072), mats["chrome"], bevel=0.002))
    hopper_rz = [(0.036, 0.0), (0.044, 0.04), (0.086, 0.11), (0.094, 0.23), (0.092, 0.25)]
    objs.append(add_hollow_lathe_shell(f"{name}_hopper", (cx - 0.01, y0 + 0.308, cz), hopper_rz, 0.005, mats["glass_display"], segs=20))
    bean_rz = [(0.032, 0.01), (0.078, 0.10), (0.082, 0.17), (0.062, 0.185), (0.006, 0.192)]
    objs.append(bk.add_lathe(f"{name}_beans", (cx - 0.01, y0 + 0.312, cz), bean_rz, mats["coffee_beans"], segs=18, uv_scale=4.5))
    objs.append(bk.add_cylinder(f"{name}_lid", (cx - 0.01, y0 + 0.562, cz), 0.098, 0.096, 0.016, mats["matte_black"], segs=20))
    return bk.join_objects_into(name, objs, parent=parent)


def build_pourover_station(center_xz, counter_y: float, mats: dict, parent=None):
    """Burnished copper gooseneck pour-over kettle + glass Chemex carafe on matte-black digital scales."""
    cx, cz = center_xz
    y0 = counter_y
    objs = []

    kx, kz = cx + 0.11, cz - 0.02
    objs.append(bk.add_box("scale_kettle", (kx, y0 + 0.014, kz), (0.16, 0.028, 0.16), mats["matte_black"], bevel=0.005, smooth=False))
    kettle_rz = [(0.068, 0.0), (0.066, 0.02), (0.056, 0.085), (0.048, 0.135), (0.046, 0.142)]
    objs.append(bk.add_lathe("copper_kettle_body", (kx, y0 + 0.028, kz), kettle_rz, mats["copper"], segs=28))
    objs.append(bk.add_lathe("copper_kettle_lid", (kx, y0 + 0.168, kz), [(0.048, 0.0), (0.036, 0.014), (0.012, 0.020)], mats["copper"], segs=20))
    objs.append(bk.add_cylinder("copper_kettle_knob", (kx, y0 + 0.194, kz), 0.012, 0.014, 0.018, mats["walnut"], segs=14))
    spout_pts = [
        (kx + 0.01, y0 + 0.055, kz + 0.058), (kx + 0.03, y0 + 0.068, kz + 0.105),
        (kx + 0.05, y0 + 0.125, kz + 0.135), (kx + 0.06, y0 + 0.175, kz + 0.155),
        (kx + 0.07, y0 + 0.184, kz + 0.178),
    ]
    objs.append(add_tube_path("copper_kettle_spout", spout_pts, 0.0065, mats["copper"], segs=10))
    handle_pts = [
        (kx - 0.01, y0 + 0.145, kz - 0.048), (kx - 0.03, y0 + 0.140, kz - 0.105),
        (kx - 0.04, y0 + 0.052, kz - 0.118),
    ]
    objs.append(add_tube_path("copper_kettle_handle", handle_pts, 0.009, mats["walnut"], segs=10))

    px, pz = cx - 0.13, cz + 0.06
    objs.append(bk.add_box("scale_chemex", (px, y0 + 0.014, pz), (0.16, 0.028, 0.16), mats["matte_black"], bevel=0.005, smooth=False))
    chemex_rz = [(0.058, 0.0), (0.066, 0.035), (0.050, 0.088), (0.032, 0.125), (0.046, 0.165), (0.068, 0.215)]
    objs.append(add_hollow_lathe_shell("chemex_glass", (px, y0 + 0.028, pz), chemex_rz, 0.004, mats["glass_display"], segs=22))
    objs.append(bk.add_lathe("chemex_coffee", (px, y0 + 0.032, pz), [(0.052, 0.0), (0.058, 0.028), (0.048, 0.056), (0.004, 0.057)], mats["coffee_beans"], segs=18))
    collar_rz = [(0.036, 0.102), (0.039, 0.125), (0.042, 0.148), (0.034, 0.148)]
    objs.append(bk.add_lathe("chemex_collar", (px, y0 + 0.028, pz), collar_rz, mats["walnut"], segs=18))
    objs.append(bk.add_lathe("chemex_filter", (px, y0 + 0.160, pz), [(0.024, 0.0), (0.062, 0.072), (0.058, 0.074), (0.020, 0.004)], mats["ceramic_cream"], segs=18))

    return bk.join_objects_into("pourover_station", objs, parent=parent)


def build_pastry_cloche(name: str, center_xz, counter_y: float, kind: str, mats: dict, parent=None, rot_y: float = 0.0):
    """Turned walnut pastry board + clear glass cloche dome with knob finial + plump sculpted pastry."""
    cx, cz = center_xz
    y0 = counter_y
    objs = []
    objs.append(bk.add_lathe(f"{name}_board", (cx, y0, cz), [(0.124, 0.0), (0.132, 0.012), (0.126, 0.022), (0.004, 0.022)], mats["walnut"], segs=22))
    objs.append(add_sculpted_pastry(f"{name}_pastry", (cx, y0 + 0.022, cz), kind, mats["pastry_golden"], rot_y=rot_y, scale=1.28))
    dome_rz = [(0.112, 0.0), (0.112, 0.125), (0.104, 0.162), (0.078, 0.190), (0.042, 0.208), (0.014, 0.214)]
    objs.append(add_hollow_lathe_shell(f"{name}_dome", (cx, y0 + 0.022, cz), dome_rz, 0.004, mats["glass_display"], segs=22))
    objs.append(bk.add_lathe(f"{name}_knob", (cx, y0 + 0.234, cz), [(0.009, 0.0), (0.018, 0.015), (0.014, 0.028), (0.003, 0.032)], mats["glass_display"], segs=14))
    return bk.join_objects_into(name, objs, parent=parent)


def build_pendant_lamp(name: str, ceiling_y: float, drop_y: float, pos_xz, mats: dict, parent=None):
    """Spun-brass & warm ribbed amber glass pendant lamp with prominent glowing Edison bulb."""
    x, z = pos_xz
    objs = []
    objs.append(bk.add_lathe(f"{name}_canopy", (x, ceiling_y - 0.038, z), [(0.014, 0.0), (0.056, 0.024), (0.060, 0.038)], mats["brass"], segs=16))
    rod_h = max(0.08, (ceiling_y - 0.03) - (drop_y + 0.18))
    objs.append(bk.add_cylinder(f"{name}_rod", (x, drop_y + 0.18 + rod_h * 0.5, z), 0.006, 0.006, rod_h, mats["brass"], segs=8))
    # Prominent spun-brass bell gallery & brass shade rim
    objs.append(bk.add_lathe(f"{name}_neck", (x, drop_y + 0.112, z), [(0.062, 0.0), (0.042, 0.028), (0.030, 0.055), (0.018, 0.078)], mats["brass"], segs=18))
    shade_rz = [(0.175, 0.0), (0.165, 0.040), (0.132, 0.086), (0.074, 0.120), (0.034, 0.130)]
    objs.append(add_hollow_lathe_shell(f"{name}_shade", (x, drop_y, z), shade_rz, 0.006, mats["glass_amber"], segs=22))
    # Warm thin brass bottom trim hoop around amber glass shade
    rim_pts = [(x + math.cos(2 * math.pi * i / 22) * 0.174, drop_y + 0.003, z + math.sin(2 * math.pi * i / 22) * 0.174) for i in range(22)]
    objs.append(add_tube_path(f"{name}_rim", rim_pts, 0.0045, mats["brass"], segs=6, closed=True))
    # Bright warm glowing Edison bulb inside shade
    bulb_rz = [(0.004, 0.0), (0.030, 0.024), (0.035, 0.056), (0.022, 0.092), (0.008, 0.106)]
    objs.append(bk.add_lathe(f"{name}_bulb", (x, drop_y + 0.018, z), bulb_rz, mats["emissive_pendant"], segs=14))
    return bk.join_objects_into(name, objs, parent=parent)


def build_wall_sconce(name: str, wall_x: float, y: float, z: float, inward_dir: float, mats: dict, parent=None):
    """Vintage brass Edison wall sconce with larger warm amber teardrop globe."""
    objs = []
    objs.append(bk.add_cylinder(f"{name}_plate", (wall_x + inward_dir * 0.014, y, z), 0.064, 0.058, 0.028, mats["brass"], segs=18, axis="X"))
    arm_pts = [
        (wall_x + inward_dir * 0.020, y, z),
        (wall_x + inward_dir * 0.140, y, z),
        (wall_x + inward_dir * 0.168, y - 0.024, z),
        (wall_x + inward_dir * 0.172, y - 0.060, z),
    ]
    objs.append(add_tube_path(f"{name}_arm", arm_pts, 0.009, mats["brass"], segs=8))
    bx = wall_x + inward_dir * 0.172
    objs.append(bk.add_cylinder(f"{name}_sock", (bx, y - 0.082, z), 0.024, 0.026, 0.048, mats["brass"], segs=14))
    # Warm glowing Edison bulb core + outer amber glass teardrop globe
    bulb_rz = [(0.004, 0.0), (0.036, 0.028), (0.042, 0.064), (0.026, 0.104), (0.010, 0.122)]
    objs.append(bk.add_lathe(f"{name}_bulb", (bx, y - 0.222, z), bulb_rz, mats["emissive_pendant"], segs=14))
    globe_rz = [(0.010, 0.0), (0.052, 0.032), (0.056, 0.075), (0.036, 0.122), (0.022, 0.145)]
    objs.append(add_hollow_lathe_shell(f"{name}_globe", (bx, y - 0.238, z), globe_rz, 0.004, mats["glass_amber"], segs=16))
    return bk.join_objects_into(name, objs, parent=parent)


def _find_tex_python() -> str:
    """Locate a Python 3.10+ interpreter with numpy and Pillow installed."""
    candidates = [
        "/opt/homebrew/bin/python3.11",
        "/opt/homebrew/bin/python3.12",
        "/opt/homebrew/bin/python3",
        "python3",
    ]
    probe = "import sys, numpy, PIL; assert sys.version_info >= (3, 10)"
    for py in candidates:
        try:
            r = subprocess.run([py, "-c", probe], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if r.returncode == 0:
                return py
        except OSError:
            continue
    raise RuntimeError("No Python 3.10+ interpreter with numpy & Pillow found for texture generation")


def _triangulate_ngons_all():
    """Triangulate any polygon with >4 vertices across all meshes so MikkTSpace tangents succeed 100%."""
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
            bmesh.ops.triangulate(bm, faces=ngons)
            bm.to_mesh(me)
        bm.free()


# -----------------------------------------------------------------------------
# Main Scene Builder
# -----------------------------------------------------------------------------

def build_corner_cafe():
    tex_dir = os.path.join(REPO_ROOT, "build_tmp", "corner_cafe", "textures")
    glb_path = os.path.join(REPO_ROOT, "public", "worlds", "assets", "shops", "mod_corner_cafe.glb")

    # Step 1: Generate procedural PBR textures via system Python 3.10+
    tex_py = _find_tex_python()
    subprocess.run([tex_py, os.path.abspath(__file__), "--gen-textures", tex_dir], check=True)

    # Step 2: Reset Blender scene
    bk.reset_scene()
    root = bk.make_empty_group("shop_corner_cafe_root")

    # Step 3: Build ALL materials (100% PBR wired + protected emissive/glass names)
    mats = {
        "brick_ext": bk.make_pbr_mat("mat_brick_ext", tex_dir, "brick_ext", uv_scale=(1.0, 1.0), normal_strength=1.20),
        "brick_int": bk.make_pbr_mat("mat_brick_int", tex_dir, "brick_int", uv_scale=(1.0, 1.0), normal_strength=1.20),
        "tile_green": bk.make_pbr_mat("mat_tile_green_subway", tex_dir, "tile_green_subway", uv_scale=(1.0, 1.0), normal_strength=1.05, clearcoat=0.80),
        "fluted_walnut": bk.make_pbr_mat("mat_wood_fluted_walnut", tex_dir, "wood_fluted_walnut", uv_scale=(1.0, 1.0), normal_strength=1.20),
        "walnut": bk.make_pbr_mat("mat_wood_walnut", tex_dir, "wood_walnut", uv_scale=(1.0, 1.0), normal_strength=0.95, clearcoat=0.20),
        "beam_dark": bk.make_pbr_mat("mat_wood_beam_dark", tex_dir, "wood_beam_dark", uv_scale=(1.0, 1.0), normal_strength=1.15),
        "floor_oak": bk.make_pbr_mat("mat_floor_herringbone_oak", tex_dir, "floor_herringbone_oak", uv_scale=(1.0, 1.0), normal_strength=1.05, clearcoat=0.18),
        "floor_hex": bk.make_pbr_mat("mat_floor_hex_charcoal", tex_dir, "floor_hex_charcoal", uv_scale=(1.0, 1.0), normal_strength=1.05),
        "terrazzo": bk.make_pbr_mat("mat_terrazzo_dark", tex_dir, "terrazzo_dark", uv_scale=(1.0, 1.0), normal_strength=0.80, clearcoat=0.38),
        "marble": bk.make_pbr_mat("mat_marble_white", tex_dir, "marble_white", uv_scale=(1.0, 1.0), normal_strength=0.65, clearcoat=0.45),
        "leather_tufted": bk.make_pbr_mat("mat_leather_cognac_tufted", tex_dir, "leather_cognac_tufted", uv_scale=(1.0, 1.0), normal_strength=1.40, clearcoat=0.22),
        "leather_smooth": bk.make_pbr_mat("mat_leather_cognac_smooth", tex_dir, "leather_cognac_smooth", uv_scale=(1.0, 1.0), normal_strength=0.85, clearcoat=0.24),
        "dark_bronze": bk.make_pbr_mat("mat_metal_dark_bronze", tex_dir, "metal_dark_bronze", uv_scale=(1.0, 1.0), normal_strength=0.55),
        "chrome": bk.make_pbr_mat("mat_metal_chrome", tex_dir, "metal_chrome", uv_scale=(1.0, 1.0), normal_strength=0.35),
        "brass": bk.make_pbr_mat("mat_metal_brass", tex_dir, "metal_brass", uv_scale=(1.0, 1.0), normal_strength=0.50),
        "copper": bk.make_pbr_mat("mat_metal_copper", tex_dir, "metal_copper", uv_scale=(1.0, 1.0), normal_strength=0.45),
        "matte_black": bk.make_pbr_mat("mat_metal_matte_black", tex_dir, "metal_matte_black", uv_scale=(1.0, 1.0), normal_strength=0.60),
        "plaster": bk.make_pbr_mat("mat_plaster_warm", tex_dir, "plaster_warm", uv_scale=(1.0, 1.0), normal_strength=0.80),
        "stone_coping": bk.make_pbr_mat("mat_stone_coping", tex_dir, "stone_coping", uv_scale=(1.0, 1.0), normal_strength=0.85),
        "charcoal_door": bk.make_pbr_mat("mat_paint_charcoal_door", tex_dir, "paint_charcoal_door", uv_scale=(1.0, 1.0), normal_strength=0.65),
        "concrete_curb": bk.make_pbr_mat("mat_concrete_curb", tex_dir, "concrete_curb", uv_scale=(1.0, 1.0), normal_strength=0.85),
        "ceramic_cream": bk.make_pbr_mat("mat_ceramic_cream", tex_dir, "ceramic_cream", uv_scale=(1.0, 1.0), normal_strength=0.4, clearcoat=0.5),
        "ceramic_terracotta": bk.make_pbr_mat("mat_ceramic_terracotta", tex_dir, "ceramic_terracotta", uv_scale=(1.0, 1.0), normal_strength=0.5, clearcoat=0.2),
        "ceramic_charcoal": bk.make_pbr_mat("mat_ceramic_charcoal", tex_dir, "ceramic_charcoal", uv_scale=(1.0, 1.0), normal_strength=0.5, clearcoat=0.3),
        "pastry_golden": bk.make_pbr_mat("mat_pastry_golden", tex_dir, "pastry_golden", uv_scale=(1.0, 1.0), normal_strength=1.0),
        "pastry_dark": bk.make_pbr_mat("mat_pastry_dark", tex_dir, "pastry_dark", uv_scale=(1.0, 1.0), normal_strength=1.0),
        "coffee_beans": bk.make_pbr_mat("mat_coffee_beans", tex_dir, "coffee_beans", uv_scale=(1.0, 1.0), normal_strength=1.25),
        "foliage": bk.make_pbr_mat("mat_foliage_green", tex_dir, "foliage_green", uv_scale=(1.0, 1.0), normal_strength=0.85),
        "kraft_bag": bk.make_pbr_mat("mat_kraft_bag", tex_dir, "kraft_bag", uv_scale=(1.0, 1.0), normal_strength=0.7),
        "chalkboard": bk.make_pbr_mat("mat_chalkboard_menu", tex_dir, "chalkboard_menu", uv_scale=(1.0, 1.0), normal_strength=0.6),
        "espresso_gauge": bk.make_pbr_mat("mat_espresso_gauge", tex_dir, "espresso_gauge", uv_scale=(1.0, 1.0), normal_strength=0.3),
        # Protected glass & emissive materials
        "glass_storefront": bk.make_glass_mat("glass_storefront", tint=(0.76, 0.85, 0.90), alpha=0.13, roughness=0.05),
        "glass_display": bk.make_glass_mat("glass_display_clear", tint=(0.88, 0.94, 0.96), alpha=0.16, roughness=0.04),
        "glass_amber": bk.make_glass_mat("glass_amber_pendant", tint=(0.98, 0.72, 0.30), alpha=0.32, roughness=0.10),
        "light_cove": bk.make_emissive_mat("light_cove", color=(1.0, 0.86, 0.62), strength=3.4),
        "emissive_sign": bk.make_emissive_mat(
            "emissive_sign_corner_cafe",
            tex_path=os.path.join(tex_dir, "sign_corner_cafe_emissive.png"),
            strength=2.5,
        ),
        "emissive_pendant": bk.make_emissive_mat("emissive_pendant_warm", color=(1.0, 0.76, 0.38), strength=6.2),
        "emissive_espresso": bk.make_emissive_mat("emissive_espresso_indicator", color=(1.0, 0.46, 0.14), strength=4.5),
    }

    # =========================================================================
    # ARCHITECTURAL SHELL (8.5m W x 8.0m D x 3.6m H, wall_t = 0.32m)
    # =========================================================================
    W, D, H = 8.5, 8.0, 3.6
    HW = W * 0.5  # 4.25
    WALL_T = 0.32
    EXT_T = 0.18
    INT_T = WALL_T - EXT_T  # 0.14

    shell_grp = bk.make_empty_group("room_shell", parent=root)
    roof_grp = bk.make_empty_group("roof_ceiling_group", parent=root)

    # 1. Main Herringbone Oak Floor Slab (strictly interior footprint so wood NEVER peeks outside exterior brick!)
    bk.add_box("floor_main", (0.0, -0.06, -D * 0.5), (W + 0.04, 0.12, D + 0.04),
               mats["floor_oak"], parent=shell_grp, uv_scale=0.68)
    # Dark concrete foundation plinth under perimeter walls (cleanly grounds exterior facade!)
    bk.add_box("foundation_curb_left", (-HW - WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5), (WALL_T, 0.12, D + WALL_T), mats["concrete_curb"], parent=shell_grp)
    bk.add_box("foundation_curb_right", (HW + WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5), (WALL_T, 0.12, D + WALL_T), mats["concrete_curb"], parent=shell_grp)
    bk.add_box("foundation_curb_back", (0.0, -0.06, -D - WALL_T * 0.5), (W + WALL_T * 2.0, 0.12, WALL_T), mats["concrete_curb"], parent=shell_grp)
    bk.add_box("foundation_curb_front_l", (-2.66, -0.06, -WALL_T * 0.5), (3.82, 0.12, WALL_T), mats["concrete_curb"], parent=shell_grp)
    bk.add_box("foundation_curb_front_r", (2.66, -0.06, -WALL_T * 0.5), (3.82, 0.12, WALL_T), mats["concrete_curb"], parent=shell_grp)
    # Door threshold brass sill plate flush at Y = 0.002
    bk.add_box("door_threshold_sill", (0.0, 0.002, -0.15), (1.48, 0.004, 0.30), mats["dark_bronze"], parent=shell_grp)

    # 2. Matte Dark Hexagonal Tile Apron under & in front of the Espresso Bar
    bk.add_box("floor_apron", (-2.62, 0.002, -4.22), (3.26, 0.004, 5.26),
               mats["floor_hex"], parent=shell_grp, uv_scale=1.15)
    bk.add_box("floor_apron_trim_right", (-0.99, 0.003, -4.22), (0.022, 0.006, 5.28), mats["brass"], parent=shell_grp)
    bk.add_box("floor_apron_trim_front", (-2.62, 0.003, -1.59), (3.28, 0.006, 0.022), mats["brass"], parent=shell_grp)
    bk.add_box("floor_apron_trim_back", (-2.62, 0.003, -6.85), (3.28, 0.006, 0.022), mats["brass"], parent=shell_grp)

    # 3. Solid Perimeter Walls (Left -X, Right +X, Back -Z) — zero coplanar overlap!
    shell_static = []
    # Left wall (-X): outer dark weathered brick (starts at Z=-EXT_T so zero corner overlap with front pier!) + inner exposed warm brick
    side_ext_len = D + WALL_T - EXT_T
    side_ext_cz = -EXT_T - side_ext_len * 0.5
    shell_static.append(bk.add_box("wall_ext_left", (-HW - INT_T - EXT_T * 0.5, H * 0.5, side_ext_cz),
                                   (EXT_T, H, side_ext_len), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_int_left", (-HW - INT_T * 0.5, H * 0.5, -D * 0.5),
                                   (INT_T, H, D), mats["brick_int"], uv_scale=0.72))

    # Right wall (+X): outer weathered brick + architectural brick pilasters + inner warm brick
    shell_static.append(bk.add_box("wall_ext_right", (HW + INT_T + EXT_T * 0.5, H * 0.5, side_ext_cz),
                                   (EXT_T, H, side_ext_len), mats["brick_ext"], uv_scale=0.68))
    for pz in (-1.8, -4.2, -6.6):
        shell_static.append(bk.add_box(f"wall_ext_right_pilaster_{pz:.1f}", (HW + WALL_T + 0.025, H * 0.5, pz),
                                       (0.05, H, 0.42), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_int_right", (HW + INT_T * 0.5, H * 0.5, -D * 0.5),
                                   (INT_T, H, D), mats["brick_int"], uv_scale=0.72))

    # Back wall (-Z): outer weathered brick + inner split (left exposed brick, right warm plaster)
    shell_static.append(bk.add_box("wall_ext_back", (0.0, H * 0.5, -D - INT_T - EXT_T * 0.5),
                                   (W + WALL_T * 2.0, H, EXT_T), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_int_back_left", (-2.85, H * 0.5, -D - INT_T * 0.5),
                                   (2.80, H, INT_T), mats["brick_int"], uv_scale=0.72))
    shell_static.append(bk.add_box("wall_int_back_right", (1.40, H * 0.5, -D - INT_T * 0.5),
                                   (5.70, H, INT_T), mats["plaster"], uv_scale=0.45))

    # Back-Center Warm Plaster Utility Alcove (X in [-1.46, -0.02], Z in [-8.0, -7.08] — narrower & behind Cam 03!)
    shell_static.append(bk.add_box("alcove_plaster_box", (-0.74, 3.22 * 0.5, -7.54), (1.44, 3.22, 0.92),
                                   mats["plaster"], uv_scale=0.45))
    shell_static.append(bk.add_box("alcove_baseboard_front", (-0.74, 0.06, -7.07), (1.46, 0.12, 0.025), mats["dark_bronze"]))
    shell_static.append(bk.add_box("alcove_baseboard_right", (-0.01, 0.06, -7.54), (0.025, 0.12, 0.94), mats["dark_bronze"]))

    # 4. Front Storefront Facade (Z = 0 to -0.32m) — strictly split OUTER (0..-0.18) vs INNER (-0.18..-0.32), ZERO Z-fighting!
    door_w = 1.48
    door_h = 2.30
    win_sill = 0.44
    win_top = 2.78
    pier_w = 0.56
    jamb_w = 0.10

    # Left & Right outer brick piers (Z = 0 .. -0.18) + inner warm plaster liners tucked strictly inside outer brick wrap!
    int_pier_w = pier_w - EXT_T
    shell_static.append(bk.add_box("wall_front_pier_left_ext", (-HW - WALL_T + pier_w * 0.5, H * 0.5, -EXT_T * 0.5),
                                   (pier_w, H, EXT_T), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_front_pier_left_int", (-HW - INT_T + int_pier_w * 0.5, H * 0.5, -EXT_T - INT_T * 0.5),
                                   (int_pier_w, H, INT_T), mats["plaster"], uv_scale=0.45))
    shell_static.append(bk.add_box("wall_front_pier_right_ext", (HW + WALL_T - pier_w * 0.5, H * 0.5, -EXT_T * 0.5),
                                   (pier_w, H, EXT_T), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_front_pier_right_int", (HW + INT_T - int_pier_w * 0.5, H * 0.5, -EXT_T - INT_T * 0.5),
                                   (int_pier_w, H, INT_T), mats["plaster"], uv_scale=0.45))

    # Upper front header above storefront windows (Y = 2.78 .. 3.60) — cleanly split outer brick vs inner warm plaster!
    hdr_h = H - win_top
    shell_static.append(bk.add_box("wall_front_header_ext", (0.0, win_top + hdr_h * 0.5, -EXT_T * 0.5),
                                   (W + WALL_T * 2.0, hdr_h, EXT_T), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_front_header_int", (0.0, win_top + hdr_h * 0.5, -EXT_T - INT_T * 0.5),
                                   (W, hdr_h, INT_T), mats["plaster"], uv_scale=0.45))

    # Seamless Dark Patinated Bronze Fascia Band spanning between outer piers (Y = 2.78 .. 3.34)
    fascia_w = (HW + WALL_T - pier_w) * 2.0 + 0.08
    shell_static.append(bk.add_box("front_bronze_fascia", (0.0, 3.06, 0.016), (fascia_w, 0.54, 0.068),
                                   mats["dark_bronze"], bevel=0.006))
    # Subtle architectural trim moldings top & bottom of fascia
    shell_static.append(bk.add_box("front_fascia_trim_bot", (0.0, 2.79, 0.036), (fascia_w + 0.06, 0.036, 0.065), mats["dark_bronze"]))
    shell_static.append(bk.add_box("front_fascia_trim_top", (0.0, 3.33, 0.036), (fascia_w + 0.06, 0.036, 0.065), mats["dark_bronze"]))
    # Seamless backlit "CORNER CAFE" sign flush on dark bronze fascia (`emissive_sign_corner_cafe`)
    add_facing_panel("sign_corner_cafe_face", (0.0, 3.06, 0.054), 2.54, 0.42,
                     mats["emissive_sign"], parent=shell_grp, facing="+Z", thickness=0.004)

    # Center Doorway Frame Jambs (strictly outside [-0.74, +0.74] clear opening!)
    for side, sgn in (("left", -1.0), ("right", 1.0)):
        jx = sgn * (door_w * 0.5 + jamb_w * 0.5)
        shell_static.append(bk.add_box(f"front_door_jamb_{side}", (jx, win_top * 0.5, -WALL_T * 0.5),
                                       (jamb_w, win_top, WALL_T + 0.02), mats["dark_bronze"], bevel=0.008))
        shell_static.append(bk.add_box(f"front_door_plinth_{side}", (jx, 0.21, -WALL_T * 0.5),
                                       (jamb_w + 0.06, 0.42, WALL_T + 0.04), mats["brick_int"], uv_scale=0.72))

    # Transom bar + glazed transom above door (Y = 2.30 .. 2.78)
    shell_static.append(bk.add_box("front_door_transom_bar", (0.0, door_h + 0.04, -0.16), (door_w + 0.14, 0.08, 0.11), mats["dark_bronze"]))
    shell_static.append(bk.add_box("front_door_header_bar", (0.0, win_top - 0.035, -0.16), (door_w + 0.14, 0.07, 0.11), mats["dark_bronze"]))
    bk.add_panel_quad("glass_storefront_transom", (0.0, door_h + 0.08 + (win_top - door_h - 0.12) * 0.5, -0.18),
                      door_w, win_top - door_h - 0.12, mats["glass_storefront"], parent=shell_grp, facing="+Z", thickness=0.012)

    # Open Glass Entrance Door Leaf swung 90-deg inward neatly against right reveal (ZERO walk-in obstruction!)
    dx_leaf = 0.785
    shell_static.append(bk.add_box("door_leaf_stile_hinge", (dx_leaf, 1.13, -0.36), (0.045, 2.24, 0.08), mats["dark_bronze"], bevel=0.004))
    shell_static.append(bk.add_box("door_leaf_stile_latch", (dx_leaf, 1.13, -1.08), (0.045, 2.24, 0.08), mats["dark_bronze"], bevel=0.004))
    shell_static.append(bk.add_box("door_leaf_rail_bot", (dx_leaf, 0.12, -0.72), (0.045, 0.22, 0.68), mats["dark_bronze"], bevel=0.004))
    shell_static.append(bk.add_box("door_leaf_rail_top", (dx_leaf, 2.20, -0.72), (0.045, 0.10, 0.68), mats["dark_bronze"], bevel=0.004))
    shell_static.append(bk.add_cylinder("door_leaf_pull", (dx_leaf - 0.048, 1.08, -1.03), 0.011, 0.011, 0.62, mats["brass"], segs=12))
    bk.add_panel_quad("glass_storefront_door_leaf", (dx_leaf, 1.19, -0.72), 0.64, 1.92,
                      mats["glass_storefront"], parent=shell_grp, facing="-X", thickness=0.010)

    # Recessed Storefront Windows Left & Right (18cm reveal at Z = -0.18m, 3 tall mullioned bays each side!)
    win_outer = HW + WALL_T - pier_w
    win_inner = door_w * 0.5 + jamb_w
    win_span = win_outer - win_inner
    for side, sgn in (("left", -1.0), ("right", 1.0)):
        wx = sgn * (win_inner + win_span * 0.5)
        # Cleanly split outer brick bulkhead vs inner exposed brick bulkhead (zero overlap!)
        shell_static.append(bk.add_box(f"wall_front_bulkhead_ext_{side}", (wx, win_sill * 0.5, -EXT_T * 0.5),
                                       (win_span + 0.02, win_sill, EXT_T), mats["brick_ext"], uv_scale=0.68))
        shell_static.append(bk.add_box(f"wall_front_bulkhead_int_{side}", (wx, win_sill * 0.5, -EXT_T - INT_T * 0.5),
                                       (win_span, win_sill, INT_T), mats["brick_int"], uv_scale=0.72))
        shell_static.append(bk.add_box(f"front_sill_{side}", (wx, win_sill + 0.03, -WALL_T * 0.45),
                                       (win_span + 0.04, 0.06, WALL_T + 0.08), mats["dark_bronze"], bevel=0.006))

        win_h = win_top - (win_sill + 0.06)
        win_cy = win_sill + 0.06 + win_h * 0.5
        bk.add_panel_quad(f"glass_storefront_{side}", (wx, win_cy, -0.18),
                          win_span - 0.04, win_h - 0.04, mats["glass_storefront"], parent=shell_grp, facing="+Z", thickness=0.012)

        shell_static.append(bk.add_box(f"front_frame_top_{side}", (wx, win_top - 0.038, -0.17), (win_span, 0.075, 0.10), mats["dark_bronze"]))
        shell_static.append(bk.add_box(f"front_frame_bot_{side}", (wx, win_sill + 0.085, -0.17), (win_span, 0.055, 0.10), mats["dark_bronze"]))
        for frac in (-0.17, 0.17):
            shell_static.append(bk.add_box(f"front_mullion_v_{side}_{int(frac*100)}", (wx + frac * win_span, win_cy, -0.17),
                                           (0.058, win_h, 0.095), mats["dark_bronze"]))
        shell_static.append(bk.add_box(f"front_mullion_h_{side}", (wx, win_sill + win_h * 0.72, -0.17),
                                       (win_span, 0.058, 0.095), mats["dark_bronze"]))

    # Interior baseboards along left & back walls
    shell_static.append(bk.add_box("trim_baseboard_left", (-HW + 0.015, 0.06, -D * 0.5), (0.03, 0.12, D), mats["dark_bronze"]))
    shell_static.append(bk.add_box("trim_baseboard_back", (0.0, 0.06, -D + 0.015), (W, 0.12, 0.03), mats["dark_bronze"]))

    # Two Matte Charcoal Rear Service Doors (visible in Shots 02, 05, 06!)
    # Door 1 on back brick wall (X = -2.20, Z = -7.98) facing +Z
    shell_static.append(bk.add_box("door1_frame_l", (-2.66, 1.15, -7.96), (0.08, 2.30, 0.08), mats["charcoal_door"]))
    shell_static.append(bk.add_box("door1_frame_r", (-1.74, 1.15, -7.96), (0.08, 2.30, 0.08), mats["charcoal_door"]))
    shell_static.append(bk.add_box("door1_frame_t", (-2.20, 2.28, -7.96), (1.00, 0.08, 0.08), mats["charcoal_door"]))
    shell_static.append(bk.add_box("door1_panel", (-2.20, 1.12, -7.98), (0.84, 2.24, 0.045), mats["charcoal_door"], bevel=0.004))
    shell_static.append(bk.add_cylinder("door1_lever_base", (-2.52, 1.02, -7.94), 0.022, 0.022, 0.025, mats["brass"], segs=12, axis="Z"))
    shell_static.append(bk.add_cylinder("door1_lever", (-2.46, 1.02, -7.92), 0.009, 0.009, 0.11, mats["brass"], segs=10, axis="X"))

    # Door 2 on -X side of back-center warm plaster alcove (X = -1.47, Z = -7.54) facing -X
    shell_static.append(bk.add_box("door2_frame_f", (-1.47, 1.15, -7.14), (0.08, 2.30, 0.07), mats["charcoal_door"]))
    shell_static.append(bk.add_box("door2_frame_b", (-1.47, 1.15, -7.94), (0.08, 2.30, 0.07), mats["charcoal_door"]))
    shell_static.append(bk.add_box("door2_frame_t", (-1.47, 2.28, -7.54), (0.08, 0.08, 0.87), mats["charcoal_door"]))
    shell_static.append(bk.add_box("door2_panel", (-1.48, 1.12, -7.54), (0.045, 2.24, 0.74), mats["charcoal_door"], bevel=0.004))
    shell_static.append(bk.add_cylinder("door2_lever_base", (-1.51, 1.02, -7.24), 0.022, 0.022, 0.025, mats["brass"], segs=12, axis="X"))
    shell_static.append(bk.add_cylinder("door2_lever", (-1.53, 1.02, -7.29), 0.009, 0.009, 0.11, mats["brass"], segs=10, axis="Z"))

    bk.join_objects_into("room_shell_walls_and_trim", shell_static, parent=shell_grp)

    # =========================================================================
    # REMOVABLE CEILING, COFFER, 7 TIMBER BEAMS, COVE LIGHTS & 5 PENDANTS (`roof_ceiling_group`)
    # =========================================================================
    roof_static = []
    overhang = 0.28
    roof_static.append(bk.add_box("roof_slab_top", (0.0, H + 0.06, -D * 0.5 - WALL_T * 0.5), (W + WALL_T * 2.0 - 0.56, 0.12, D + WALL_T - 0.56), mats["dark_bronze"]))
    roof_static.append(bk.add_box("roof_front_cornice_main", (0.0, 3.42, overhang * 0.5 + 0.01),
                                  (fascia_w + 0.14, 0.18, overhang + 0.02), mats["dark_bronze"], bevel=0.014))
    roof_static.append(bk.add_box("roof_front_cornice_lip", (0.0, 3.51, overhang * 0.5 + 0.02),
                                  (fascia_w + 0.22, 0.06, overhang + 0.06), mats["dark_bronze"], bevel=0.008))

    par_h = 0.40
    par_y = H + par_h * 0.5
    roof_static.append(bk.add_box("roof_parapet_front", (0.0, par_y, -0.14), (W + WALL_T * 2.0, par_h, 0.28), mats["brick_ext"], uv_scale=0.68))
    roof_static.append(bk.add_box("roof_parapet_left", (-HW - WALL_T + 0.14, par_y, -D * 0.5 - WALL_T * 0.5), (0.28, par_h, D + WALL_T), mats["brick_ext"], uv_scale=0.68))
    roof_static.append(bk.add_box("roof_parapet_right", (HW + WALL_T - 0.14, par_y, -D * 0.5 - WALL_T * 0.5), (0.28, par_h, D + WALL_T), mats["brick_ext"], uv_scale=0.68))
    roof_static.append(bk.add_box("roof_parapet_back", (0.0, par_y, -D - WALL_T + 0.14), (W + WALL_T * 2.0, par_h, 0.28), mats["brick_ext"], uv_scale=0.68))

    cop_y = H + par_h + 0.045
    roof_static.append(bk.add_box("roof_coping_front", (0.0, cop_y, -0.12), (W + WALL_T * 2.0 + 0.12, 0.09, 0.36), mats["stone_coping"], bevel=0.010))
    roof_static.append(bk.add_box("roof_coping_left", (-HW - WALL_T + 0.12, cop_y, -D * 0.5 - WALL_T * 0.5), (0.36, 0.09, D + WALL_T + 0.12), mats["stone_coping"], bevel=0.010))
    roof_static.append(bk.add_box("roof_coping_right", (HW + WALL_T - 0.12, cop_y, -D * 0.5 - WALL_T * 0.5), (0.36, 0.09, D + WALL_T + 0.12), mats["stone_coping"], bevel=0.010))
    roof_static.append(bk.add_box("roof_coping_back", (0.0, cop_y, -D - WALL_T + 0.12), (W + WALL_T * 2.0 + 0.12, 0.09, 0.36), mats["stone_coping"], bevel=0.010))

    # Interior Recessed Warm Plaster Ceiling Coffer (strictly inset behind Z=-0.22 exterior brick wall)
    z_front_clear = 0.22
    int_d = D - z_front_clear
    int_cz = -(D + z_front_clear) * 0.5
    roof_static.append(bk.add_box("ceiling_coffer_top", (0.0, H - 0.02, int_cz), (W - 0.02, 0.06, int_d), mats["plaster"], uv_scale=0.45))
    sof_bot = 3.22
    sof_h = H - sof_bot
    sof_cy = sof_bot + sof_h * 0.5
    roof_static.append(bk.add_box("ceiling_soffit_left", (-2.75, sof_cy, int_cz), (2.98, sof_h, int_d), mats["plaster"], uv_scale=0.45))
    roof_static.append(bk.add_box("ceiling_soffit_right", (3.70, sof_cy, int_cz), (1.08, sof_h, int_d), mats["plaster"], uv_scale=0.45))
    roof_static.append(bk.add_box("ceiling_soffit_front", (0.95, sof_cy, -(0.95 + z_front_clear) * 0.5), (4.40, sof_h, 0.95 - z_front_clear), mats["plaster"], uv_scale=0.45))
    roof_static.append(bk.add_box("ceiling_soffit_back", (0.95, sof_cy, -7.275), (4.40, sof_h, 1.45), mats["plaster"], uv_scale=0.45))

    # 7 Dark Rough-Hewn Timber Ceiling Beams inside recessed coffer
    beam_xs = [-0.90 + i * 0.616 for i in range(7)]
    for bi, bx in enumerate(beam_xs):
        roof_static.append(bk.add_box(f"ceiling_beam_{bi+1:02d}", (bx, 3.43, -3.75), (0.16, 0.24, 5.58),
                                      mats["beam_dark"], bevel=0.008, uv_scale=0.65))

    # Warm Perimeter Cove Lighting (`light_cove`) tucked inside coffer perimeter
    cove_y = 3.255
    roof_static.append(bk.add_box("light_cove_left", (-1.23, cove_y, -3.75), (0.04, 0.04, 5.56), mats["light_cove"]))
    roof_static.append(bk.add_box("light_cove_right", (3.13, cove_y, -3.75), (0.04, 0.04, 5.56), mats["light_cove"]))
    roof_static.append(bk.add_box("light_cove_front", (0.95, cove_y, -0.97), (4.36, 0.04, 0.04), mats["light_cove"]))
    roof_static.append(bk.add_box("light_cove_back", (0.95, cove_y, -6.53), (4.36, 0.04, 0.04), mats["light_cove"]))

    downlight_coords = [
        (-2.95, -2.2), (-2.95, -4.1), (-2.95, -5.9),
        (-0.55, -0.55), (0.95, -0.55), (2.45, -0.55),
        (1.65, -7.15), (3.65, -3.8),
    ]
    for di, (dx, dz) in enumerate(downlight_coords):
        roof_static.append(bk.add_cylinder(f"downlight_trim_{di}", (dx, sof_bot - 0.004, dz), 0.052, 0.052, 0.008, mats["dark_bronze"], segs=14))
        roof_static.append(bk.add_cylinder(f"downlight_glow_{di}", (dx, sof_bot - 0.007, dz), 0.038, 0.038, 0.004, mats["emissive_pendant"], segs=14))

    bk.join_objects_into("roof_and_coffered_ceiling", roof_static, parent=roof_grp)

    # 5 Spun-Brass & Ribbed Amber Glass Pendant Lamps (`roof_ceiling_group`, kept separate from opaque roof mesh for clean glass sorting!)
    for pname, pxz, py_drop in (
        ("pendant_bar_01", (-1.92, -2.45), 2.28),
        ("pendant_bar_02", (-1.92, -4.15), 2.28),
        ("pendant_bar_03", (-1.92, -5.85), 2.28),
        ("pendant_window_04", (-2.65, -0.78), 2.34),
        ("pendant_rear_05", (-1.75, -6.80), 2.36),
    ):
        build_pendant_lamp(pname, sof_bot, py_drop, pxz, mats, parent=roof_grp)

    # =========================================================================
    # LEFT ZONE (-X): ESPRESSO & POUR-OVER BAR + BACKBAR + GLAZED GREEN TILE
    # =========================================================================
    bar_grp = bk.make_empty_group("espresso_bar_zone", parent=root)
    bar_static = []

    curve_cx, curve_cz, curve_r = -2.42, -5.82, 0.66
    # Recessed black toe-kick plinth (Y = 0.0 .. 0.10m)
    bar_static.append(bk.add_box("bar_toekick_main", (-2.18, 0.05, -3.86), (0.72, 0.10, 4.08), mats["matte_black"]))
    bar_static.append(bk.add_cylinder("bar_toekick_curve", (curve_cx, 0.05, curve_cz), curve_r - 0.05, curve_r - 0.05, 0.10, mats["matte_black"], segs=20))

    # SPLIT bar body cleanly around the recessed glass pastry display bay (Z in [-5.84, -5.06], Y in [0.49, 0.915])!
    # A. Front section (Z = -1.78 .. -5.06, full height Y = 0.10 .. 0.915)
    bar_static.append(bk.add_box("bar_body_front", (-2.16, 0.5075, -3.42), (0.80, 0.815, 3.28),
                                 mats["fluted_walnut"], bevel=0.004, uv_scale=1.1))
    # B. Under-pastry lower section (Z = -5.06 .. -5.84, Y = 0.10 .. 0.49)
    bar_static.append(bk.add_box("bar_body_under_pastry", (-2.16, 0.295, -5.45), (0.80, 0.39, 0.78),
                                 mats["fluted_walnut"], bevel=0.004, uv_scale=1.1))
    # C. Behind-pastry rear wall (X = -2.56 .. -2.18, Z = -5.06 .. -5.84, Y = 0.49 .. 0.915)
    bar_static.append(bk.add_box("bar_body_behind_pastry", (-2.37, 0.7025, -5.45), (0.38, 0.425, 0.78),
                                 mats["walnut"], bevel=0.004))
    # D. Curved back-end return (Z = -5.84 around quarter circle to -6.48, full height Y = 0.10 .. 0.915)
    curve_pts = [(-2.56, -5.84), (-1.76, -5.84)]
    for k in range(1, 13):
        ang = (math.pi * 0.5) * (k / 12.0)
        curve_pts.append((curve_cx + math.cos(ang) * curve_r, curve_cz - math.sin(ang) * curve_r))
    curve_pts.extend([(-2.95, -6.48), (-2.95, -5.84)])
    bar_static.append(add_rounded_slab_xz("bar_body_curve", curve_pts, 0.10, 0.915, mats["fluted_walnut"], bevel=0.005, uv_scale=1.1))

    # Physical 3D fluted walnut vertical slats around front face & curved end
    z_cur = -1.80
    while z_cur >= -5.80:
        if not (-5.84 <= z_cur <= -5.04):
            bar_static.append(bk.add_box(f"bar_slat_f_{z_cur:.2f}", (-1.752, 0.508, z_cur), (0.022, 0.815, 0.028), mats["walnut"], bevel=0.004))
        else:
            bar_static.append(bk.add_box(f"bar_slat_low_{z_cur:.2f}", (-1.752, 0.295, z_cur), (0.022, 0.39, 0.028), mats["walnut"], bevel=0.004))
        z_cur -= 0.062
    for k in range(1, 15):
        ang = (math.pi * 0.5) * (k / 14.0)
        sx = curve_cx + math.cos(ang) * (curve_r + 0.006)
        sz = curve_cz - math.sin(ang) * (curve_r + 0.006)
        bar_static.append(bk.add_box(f"bar_slat_c_{k}", (sx, 0.508, sz), (0.022, 0.815, 0.028), mats["walnut"], rot_y=ang, bevel=0.004))
    for k in range(11):
        sx = -2.52 + k * 0.072
        bar_static.append(bk.add_box(f"bar_slat_e_{k}", (sx, 0.508, -1.772), (0.028, 0.815, 0.022), mats["walnut"], bevel=0.004))

    # Honed Dark Speckled Terrazzo Countertop Overhang (Y = 0.915 .. 0.960m) with Glass Viewing Cutout over Pastry Case!
    # A. Main front terrazzo slab (Z = -1.74 .. -5.06)
    bar_static.append(bk.add_box("bar_top_front", (-2.155, 0.9375, -3.40), (0.89, 0.045, 3.32), mats["terrazzo"], bevel=0.005, uv_scale=1.35))
    # B. Rear strip behind pastry viewing window (X = -2.60 .. -2.16, Z = -5.06 .. -5.84)
    bar_static.append(bk.add_box("bar_top_pastry_back", (-2.38, 0.9375, -5.45), (0.44, 0.045, 0.78), mats["terrazzo"], bevel=0.005, uv_scale=1.35))
    # C. Curved back-end terrazzo slab
    top_curve_pts = [(-2.60, -5.84), (-1.71, -5.84)]
    top_r = curve_r + 0.05
    for k in range(1, 13):
        ang = (math.pi * 0.5) * (k / 12.0)
        top_curve_pts.append((curve_cx + math.cos(ang) * top_r, curve_cz - math.sin(ang) * top_r))
    top_curve_pts.extend([(-2.99, -6.53), (-2.99, -5.84)])
    bar_static.append(add_rounded_slab_xz("bar_top_curve", top_curve_pts, 0.915, 0.960, mats["terrazzo"], bevel=0.005, uv_scale=1.35))

    # Illuminated Recessed Glass Pastry Display Case (NOW 100% OPEN & GLOWING WARMLY like Ref 02/03/05!)
    # Warm cream-oak interior box lining
    bar_static.append(bk.add_box("pcase_floor", (-1.94, 0.502, -5.45), (0.44, 0.020, 0.76), mats["ceramic_cream"]))
    bar_static.append(bk.add_box("pcase_back", (-2.16, 0.72, -5.45), (0.022, 0.44, 0.76), mats["plaster"]))
    bar_static.append(bk.add_box("pcase_side_l", (-1.94, 0.72, -5.07), (0.44, 0.44, 0.020), mats["plaster"]))
    bar_static.append(bk.add_box("pcase_side_r", (-1.94, 0.72, -5.83), (0.44, 0.44, 0.020), mats["plaster"]))
    # Warm glowing interior LED light rails (top & middle shelf underside!)
    bar_static.append(bk.add_box("pcase_led_top_f", (-1.78, 0.915, -5.45), (0.026, 0.018, 0.72), mats["emissive_pendant"]))
    bar_static.append(bk.add_box("pcase_led_top_b", (-2.10, 0.915, -5.45), (0.026, 0.018, 0.72), mats["emissive_pendant"]))
    bar_static.append(bk.add_box("pcase_led_mid", (-1.80, 0.692, -5.45), (0.020, 0.012, 0.72), mats["emissive_pendant"]))
    # Crisp spun-brass showcase perimeter frame (front + top glass cutout!)
    bar_static.append(bk.add_box("pcase_frame_top", (-1.735, 0.946, -5.45), (0.028, 0.028, 0.80), mats["brass"]))
    bar_static.append(bk.add_box("pcase_frame_bot", (-1.735, 0.495, -5.45), (0.028, 0.026, 0.80), mats["brass"]))
    bar_static.append(bk.add_box("pcase_frame_l", (-1.735, 0.72, -5.06), (0.028, 0.46, 0.026), mats["brass"]))
    bar_static.append(bk.add_box("pcase_frame_r", (-1.735, 0.72, -5.84), (0.028, 0.46, 0.026), mats["brass"]))
    bar_static.append(bk.add_box("pcase_top_trim_l", (-1.94, 0.955, -5.06), (0.44, 0.016, 0.022), mats["brass"]))
    bar_static.append(bk.add_box("pcase_top_trim_r", (-1.94, 0.955, -5.84), (0.44, 0.016, 0.022), mats["brass"]))
    bar_static.append(bk.add_box("pcase_top_trim_b", (-2.15, 0.955, -5.45), (0.022, 0.016, 0.80), mats["brass"]))
    # Wooden pastry serving trays + generous plump croissants & muffins on 2 tiers!
    for tier_y in (0.520, 0.718):
        bar_static.append(bk.add_box(f"pcase_tray_{tier_y:.2f}", (-1.94, tier_y - 0.008, -5.45), (0.34, 0.014, 0.68), mats["walnut"]))
        for pi, pz in enumerate((-5.20, -5.45, -5.70)):
            kind = "croissant" if (pi % 2 == 0) else "muffin"
            bar_static.append(add_sculpted_pastry(
                f"pcase_item_{tier_y:.2f}_{pi}", (-1.90, tier_y, pz), kind,
                mats["pastry_golden"] if pi != 1 else mats["pastry_dark"], rot_y=0.35 * pi, scale=1.18,
            ))

    # POS Register Terminal + Card Reader + Receipt Printer on Curved Back-End Counter
    px, pz = -2.26, -6.12
    bar_static.append(bk.add_box("pos_drawer", (px, 0.995, pz), (0.34, 0.070, 0.36), mats["matte_black"], rot_y=-0.45, bevel=0.005))
    bar_static.append(bk.add_box("pos_stand", (px - 0.02, 1.09, pz - 0.02), (0.06, 0.14, 0.08), mats["matte_black"], rot_y=-0.45))
    bar_static.append(bk.add_box("pos_screen_housing", (px + 0.02, 1.18, pz + 0.01), (0.032, 0.20, 0.30), mats["matte_black"], rot_y=-0.45, rot_z=0.35, bevel=0.006))
    bar_static.append(bk.add_box("pos_card_reader", (px + 0.16, 0.988, pz + 0.14), (0.10, 0.055, 0.075), mats["matte_black"], rot_y=-0.25, bevel=0.005))
    bar_static.append(bk.add_box("pos_printer", (px - 0.12, 1.01, pz - 0.24), (0.14, 0.10, 0.13), mats["matte_black"], rot_y=-0.45, bevel=0.005))

    bk.join_objects_into("espresso_bar_counter_and_props", bar_static, parent=bar_grp)

    # Pastry display clear glass panes (separate from opaque bar mesh so WebGL alpha sorting stays crisp!)
    pcase_glass = [
        bk.add_box("pcase_mid_shelf", (-1.94, 0.706, -5.45), (0.38, 0.010, 0.74), mats["glass_display"]),
        bk.add_panel_quad("pcase_front_glass", (-1.735, 0.72, -5.45), 0.76, 0.43, mats["glass_display"], facing="+X", thickness=0.008),
        bk.add_panel_quad("pcase_top_glass", (-1.94, 0.954, -5.45), 0.42, 0.76, mats["glass_display"], facing="+Y", thickness=0.008),
    ]
    bk.join_objects_into("pastry_display_glass", pcase_glass, parent=bar_grp)

    # Hero 2-Group Italian Espresso Machine, Dual Grinders, Pour-Over Station, and 3 Pastry Cloches
    build_hero_espresso_machine((-2.16, -3.62), 0.96, mats, parent=bar_grp)
    build_burr_grinder("grinder_01", (-2.16, -2.76), 0.96, mats, parent=bar_grp)
    build_burr_grinder("grinder_02", (-2.24, -1.96), 0.96, mats, parent=bar_grp)
    build_pourover_station((-2.12, -2.38), 0.96, mats, parent=bar_grp)
    build_pastry_cloche("cloche_01", (-2.04, -4.34), 0.96, "croissant", mats, parent=bar_grp, rot_y=0.25)
    build_pastry_cloche("cloche_02", (-2.04, -4.65), 0.96, "muffin", mats, parent=bar_grp, rot_y=-0.3)
    build_pastry_cloche("cloche_03", (-2.04, -4.96), 0.96, "croissant", mats, parent=bar_grp, rot_y=0.5)

    # Backbar Counter + Dark Forest-Green Glazed Subway Tile Backsplash + Floating Shelves + Sconces
    backbar_grp = bk.make_empty_group("backbar_zone", parent=root)
    bb_static = []
    bb_static.append(bk.add_box("backbar_cabinets", (-3.91, 0.44, -4.10), (0.64, 0.88, 4.90), mats["walnut"], bevel=0.005))
    for rz in (-3.25, -4.15, -5.05):
        bb_static.append(bk.add_box(f"backbar_fridge_{rz:.2f}", (-3.58, 0.46, rz), (0.03, 0.72, 0.78), mats["charcoal_door"], bevel=0.005))
        bb_static.append(bk.add_cylinder(f"backbar_fridge_pull_{rz:.2f}", (-3.55, 0.72, rz), 0.008, 0.008, 0.32, mats["chrome"], segs=8, axis="Z"))
    bb_static.append(bk.add_box("backbar_top", (-3.89, 0.90, -4.10), (0.70, 0.04, 4.94), mats["terrazzo"], bevel=0.005, uv_scale=1.35))

    # Inset stainless steel bar sink, arched brass gooseneck faucet, milk pitchers & knock box
    bb_static.append(bk.add_box("backbar_sink_rim", (-3.86, 0.924, -2.55), (0.42, 0.012, 0.50), mats["chrome"], bevel=0.004))
    bb_static.append(bk.add_box("backbar_sink_basin", (-3.86, 0.916, -2.55), (0.35, 0.012, 0.42), mats["dark_bronze"]))
    bb_static.append(add_tube_path("backbar_faucet", [(-4.10, 0.92, -2.55), (-4.10, 1.15, -2.55), (-4.04, 1.24, -2.55), (-3.93, 1.23, -2.55), (-3.90, 1.14, -2.55)], 0.011, mats["brass"], segs=10))
    # Stainless milk frothing pitchers & batch brewer
    bb_static.append(bk.add_lathe("bb_pitcher_1", (-3.80, 0.92, -2.98), [(0.046, 0.0), (0.044, 0.06), (0.038, 0.125), (0.034, 0.130)], mats["chrome"], segs=16))
    bb_static.append(bk.add_lathe("bb_pitcher_2", (-3.94, 0.92, -3.14), [(0.038, 0.0), (0.036, 0.05), (0.031, 0.105), (0.028, 0.110)], mats["chrome"], segs=16))
    bb_static.append(bk.add_cylinder("backbar_brewer_base", (-3.92, 1.12, -3.65), 0.11, 0.10, 0.40, mats["matte_black"], segs=16))
    bb_static.append(bk.add_cylinder("backbar_brewer_urn", (-3.84, 1.06, -3.35), 0.085, 0.078, 0.28, mats["chrome"], segs=16))
    for jz, mkey, jh in ((-4.38, "coffee_beans", 0.21), (-4.66, "pastry_golden", 0.18), (-4.94, "ceramic_cream", 0.23), (-5.24, "coffee_beans", 0.19), (-5.50, "ceramic_terracotta", 0.17)):
        bb_static.append(bk.add_cylinder(f"bb_jar_{jz:.2f}", (-3.90, 0.92 + jh * 0.5, jz), 0.062, 0.062, jh, mats[mkey], segs=16))
        bb_static.append(bk.add_cylinder(f"bb_jar_lid_{jz:.2f}", (-3.90, 0.92 + jh + 0.012, jz), 0.065, 0.065, 0.024, mats["walnut"], segs=16))

    bb_static.append(add_potted_plant("plant_backbar_01", (-3.88, 0.92, -5.85), 0.095, 0.16, 0.23, mats["ceramic_cream"], mats["coffee_beans"], mats["foliage"], seed=11))
    bb_static.append(add_potted_plant("plant_backbar_02", (-3.84, 0.92, -6.22), 0.088, 0.14, 0.21, mats["ceramic_cream"], mats["coffee_beans"], mats["foliage"], seed=17))

    # Dark Forest-Green Glazed Subway Tile Backsplash + brass cap
    bb_static.append(bk.add_box("backbar_green_tile", (-4.232, 1.45, -4.10), (0.028, 1.06, 4.92), mats["tile_green"], uv_scale=0.82))
    bb_static.append(bk.add_box("backbar_tile_cap", (-4.22, 1.985, -4.10), (0.036, 0.018, 4.94), mats["brass"]))

    # Two Floating Walnut Shelves on Left Wall above Backsplash
    for si, sy in enumerate((2.12, 2.52)):
        bb_static.append(bk.add_box(f"left_shelf_{si+1}", (-4.09, sy, -2.80), (0.28, 0.042, 2.10), mats["walnut"], bevel=0.005))
    for bi, bz in enumerate((-2.25, -2.52, -2.79, -3.06, -3.33, -3.60)):
        bb_static.append(bk.add_box(f"shelf_bag_top_{bi}", (-4.08, 2.66, bz), (0.10, 0.23, 0.16), mats["kraft_bag"], bevel=0.008, fit_01=True))
        if bi < 3:
            bb_static.append(bk.add_lathe(f"shelf_mug_{bi}", (-4.07, 2.142, bz), [(0.034, 0.0), (0.044, 0.082), (0.040, 0.084), (0.030, 0.008)], mats["ceramic_cream"], segs=14))
        else:
            bb_static.append(bk.add_box(f"shelf_bag_bot_{bi}", (-4.08, 2.25, bz), (0.095, 0.20, 0.14), mats["kraft_bag"], bevel=0.008, fit_01=True))
    bb_static.append(add_potted_plant("plant_left_shelf", (-4.08, 2.142, -1.92), 0.075, 0.12, 0.19, mats["ceramic_terracotta"], mats["coffee_beans"], mats["foliage"], trailing=True, seed=23))

    bk.join_objects_into("backbar_cabinets_tile_and_shelves", bb_static, parent=backbar_grp)

    # 2 Brass Edison Wall Sconces on Left Brick Wall above Backbar
    build_wall_sconce("sconce_left_01", -4.24, 2.48, -4.45, +1.0, mats, parent=backbar_grp)
    build_wall_sconce("sconce_left_02", -4.24, 2.48, -5.85, +1.0, mats, parent=backbar_grp)

    # =========================================================================
    # BACK-RIGHT PREP CREDENZA & PANTRY SHELVES (X in [+0.25, +3.72], Z = -7.98)
    # =========================================================================
    pantry_grp = bk.make_empty_group("back_right_pantry", parent=root)
    pan_static = []
    pan_static.append(bk.add_box("pantry_base", (1.96, 0.44, -7.68), (3.36, 0.88, 0.58), mats["walnut"], bevel=0.005))
    for cx_d in (0.62, 1.16, 1.70, 2.24, 2.78, 3.32):
        pan_static.append(bk.add_box(f"pantry_door_{cx_d:.2f}", (cx_d, 0.46, -7.382), (0.48, 0.74, 0.022), mats["walnut"], bevel=0.004))
        pan_static.append(bk.add_cylinder(f"pantry_pull_{cx_d:.2f}", (cx_d + 0.17, 0.68, -7.365), 0.007, 0.007, 0.14, mats["dark_bronze"], segs=8))
    pan_static.append(bk.add_box("pantry_top", (1.96, 0.90, -7.66), (3.42, 0.04, 0.64), mats["terrazzo"], bevel=0.005, uv_scale=1.35))
    pan_static.append(bk.add_box("pantry_sink", (3.18, 0.922, -7.66), (0.48, 0.012, 0.40), mats["chrome"]))
    pan_static.append(bk.add_box("pantry_sink_in", (3.18, 0.916, -7.66), (0.40, 0.012, 0.32), mats["dark_bronze"]))
    pan_static.append(add_tube_path("pantry_faucet", [(3.18, 0.92, -7.88), (3.18, 1.14, -7.88), (3.18, 1.22, -7.78), (3.18, 1.12, -7.72)], 0.010, mats["chrome"], segs=8))

    for ci, (cx_j, jh, mkey) in enumerate(((0.68, 0.22, "ceramic_cream"), (0.98, 0.18, "ceramic_terracotta"), (1.28, 0.26, "coffee_beans"), (1.60, 0.21, "ceramic_cream"), (1.92, 0.19, "pastry_golden"))):
        pan_static.append(bk.add_cylinder(f"pantry_can_{ci}", (cx_j, 0.92 + jh * 0.5, -7.74), 0.068, 0.068, jh, mats[mkey], segs=16))
        pan_static.append(bk.add_cylinder(f"pantry_can_lid_{ci}", (cx_j, 0.92 + jh + 0.012, -7.74), 0.072, 0.072, 0.024, mats["walnut"], segs=16))

    for si, sy in enumerate((1.62, 2.02)):
        pan_static.append(bk.add_box(f"pantry_shelf_{si+1}", (1.88, sy, -7.84), (3.08, 0.042, 0.28), mats["walnut"], bevel=0.005))
        for ji in range(11):
            jx = 0.54 + ji * 0.255
            jh = 0.14 + (ji % 3) * 0.032
            jm = ["coffee_beans", "pastry_golden", "ceramic_cream", "ceramic_terracotta"][(ji + si) % 4]
            pan_static.append(bk.add_cylinder(f"pantry_jar_{si}_{ji}", (jx, sy + 0.021 + jh * 0.5, -7.84), 0.052, 0.052, jh, mats[jm], segs=14))
            pan_static.append(bk.add_cylinder(f"pantry_jar_lid_{si}_{ji}", (jx, sy + 0.021 + jh + 0.010, -7.84), 0.055, 0.055, 0.020, mats["walnut"], segs=14))
    pan_static.append(add_potted_plant("plant_pantry_shelf", (3.32, 2.042, -7.82), 0.095, 0.15, 0.24, mats["ceramic_terracotta"], mats["coffee_beans"], mats["foliage"], trailing=True, seed=31))

    bk.join_objects_into("back_right_pantry_assembled", pan_static, parent=pantry_grp)

    # =========================================================================
    # FRONT-LEFT WINDOW ZONE: WALNUT WINDOW LEDGE + 3 STANDALONE STOOLS
    # =========================================================================
    win_bar_grp = bk.make_empty_group("front_left_window_zone", parent=root)
    wb_static = []
    wb_static.append(bk.add_box("window_bar_ledge", (-2.42, 0.858, -0.49), (3.06, 0.044, 0.38), mats["walnut"], bevel=0.006, uv_scale=1.1))
    for bx in (-3.65, -2.42, -1.18):
        wb_static.append(bk.add_box(f"win_bracket_h_{bx:.2f}", (bx, 0.822, -0.48), (0.032, 0.028, 0.34), mats["matte_black"]))
        wb_static.append(bk.add_box(f"win_bracket_v_{bx:.2f}", (bx, 0.65, -0.32), (0.032, 0.36, 0.028), mats["matte_black"]))
    wb_static.append(add_potted_plant("plant_winbar_l", (-3.72, 0.88, -0.48), 0.068, 0.11, 0.15, mats["ceramic_terracotta"], mats["coffee_beans"], mats["foliage"], seed=41))
    wb_static.append(add_potted_plant("plant_winbar_r", (-1.12, 0.88, -0.48), 0.062, 0.10, 0.14, mats["ceramic_cream"], mats["coffee_beans"], mats["foliage"], seed=43))
    wb_static.append(bk.add_box("winbar_menu_tent", (-2.42, 0.945, -0.46), (0.10, 0.13, 0.045), mats["ceramic_cream"], bevel=0.003))
    wb_static.append(add_potted_plant("plant_floor_front_left", (-3.82, 0.0, -1.25), 0.16, 0.32, 0.36, mats["ceramic_charcoal"], mats["coffee_beans"], mats["foliage"], seed=47))
    bk.join_objects_into("window_bar_assembled", wb_static, parent=win_bar_grp)

    # 3 Standalone Named Window Stools (`stool_window_01..03`, seat top strictly at Y = 0.60m!)
    for idx, sx in enumerate((-3.16, -2.36, -1.56)):
        build_window_stool(f"stool_window_{idx+1:02d}", (sx, -0.84), mats["walnut"], mats["matte_black"], parent=root)

    # =========================================================================
    # RIGHT ZONE (+X): WAINSCOTING, TUFTED BANQUETTE, TABLES, BENTWOOD CHAIRS, SCONCES, CHALKBOARD
    # =========================================================================
    lounge_grp = bk.make_empty_group("right_seating_zone", parent=root)
    ln_static = []

    # 1. Dark Walnut Wainscoting along Right Wall (Y = 0.0 .. 1.18m, Z = -6.80 .. -0.35)
    ln_static.append(bk.add_box("wainscot_backing", (4.228, 0.59, -3.575), (0.040, 1.18, 6.45), mats["walnut"], uv_scale=0.8))
    ln_static.append(bk.add_box("wainscot_cap_rail", (4.205, 1.185, -3.575), (0.088, 0.055, 6.48), mats["walnut"], bevel=0.008))
    ln_static.append(bk.add_box("wainscot_baseboard", (4.210, 0.075, -3.575), (0.068, 0.15, 6.48), mats["walnut"], bevel=0.005))
    for wz in (-0.65, -1.55, -2.45, -3.35, -4.25, -5.15, -6.05, -6.72):
        ln_static.append(bk.add_box(f"wainscot_stile_{wz:.2f}", (4.202, 0.64, wz), (0.026, 0.98, 0.075), mats["walnut"], bevel=0.004))

    # Framed Chalkboard Menu on Right Brick Wall (UV-unflipped so "COFFEE MENU" reads left-to-right!)
    ln_static.append(bk.add_box("chalkboard_frame", (4.22, 2.15, -6.78), (0.045, 0.98, 0.72), mats["walnut"], bevel=0.006))
    ln_static.append(add_facing_panel("chalkboard_face", (4.194, 2.15, -6.78), 0.64, 0.90, mats["chalkboard"], facing="-X", thickness=0.008))

    # 3 Square Walnut Cafe Tables along Banquette
    for ti, tz in enumerate((-5.58, -4.25, -2.92)):
        ln_static.append(build_cafe_table(
            f"table_cafe_{ti+1:02d}", (2.92, tz),
            mats["walnut"], mats["matte_black"], mats["chrome"], mats["ceramic_cream"],
            is_round=False,
        ))
    # 2 Small Round White-Marble Bistro Tables in Front-Right Window Nook
    ln_static.append(build_cafe_table(
        "table_bistro_01", (2.18, -1.28),
        mats["marble"], mats["matte_black"], mats["chrome"], mats["ceramic_cream"],
        is_round=True, mat_brass=mats["brass"],
    ))
    ln_static.append(build_cafe_table(
        "table_bistro_02", (3.44, -1.16),
        mats["marble"], mats["matte_black"], mats["chrome"], mats["ceramic_cream"],
        is_round=True, mat_brass=mats["brass"],
    ))
    bk.join_objects_into("right_seating_wainscot_and_tables", ln_static, parent=lounge_grp)

    # 3 Brass Edison Wall Sconces on Right Exposed Brick Wall
    for si, sz in enumerate((-1.95, -3.70, -5.45)):
        build_wall_sconce(f"sconce_right_{si+1:02d}", 4.24, 2.15, sz, -1.0, mats, parent=lounge_grp)

    # Built-in Tufted Cognac Leather Banquette (`sofa_banquette_01`, seat top STRICTLY at Y = 0.46m!)
    banq_objs = []
    banq_z0, banq_z1 = -6.32, -2.28
    banq_zc = (banq_z0 + banq_z1) * 0.5
    banq_len = banq_z1 - banq_z0
    banq_objs.append(bk.add_box("banq_plinth", (3.88, 0.14, banq_zc), (0.64, 0.28, banq_len), mats["walnut"], bevel=0.005))
    for end_z in (banq_z0 - 0.025, banq_z1 + 0.025):
        banq_objs.append(bk.add_box(f"banq_cheek_{end_z:.2f}", (3.86, 0.56, end_z), (0.72, 1.12, 0.052), mats["walnut"], bevel=0.008))
    n_bays = 4
    bay_len = banq_len / n_bays
    for bi in range(n_bays):
        bz = banq_z0 + (bi + 0.5) * bay_len
        banq_objs.append(bk.add_box(
            f"banq_seat_{bi}", (3.84, 0.37, bz), (0.66, 0.18, bay_len - 0.010),
            mats["leather_smooth"], bevel=0.032, bevel_segs=3, smooth=True, uv_scale=1.1,
        ))
        banq_objs.append(bk.add_box(
            f"banq_back_{bi}", (4.06, 0.78, bz), (0.22, 0.64, bay_len - 0.010),
            mats["leather_tufted"], rot_z=0.09, bevel=0.036, bevel_segs=3, smooth=True, uv_scale=1.15,
        ))
    banq_objs.append(add_tube_path(
        "banq_top_roll", [(4.09, 1.09, banq_z0 + 0.02), (4.09, 1.09, banq_z1 - 0.02)],
        0.055, mats["leather_smooth"], segs=12,
    ))
    bk.join_objects_into("sofa_banquette_01", banq_objs, parent=root)

    # 4 Standalone Named Bentwood Cafe Chairs (`chair_cafe_01..04`, seat top Y = 0.46m!)
    build_bentwood_chair("chair_cafe_01", (2.26, -5.56), math.radians(85), mats["walnut"], parent=root)
    build_bentwood_chair("chair_cafe_02", (2.26, -4.25), math.radians(94), mats["walnut"], parent=root)
    build_bentwood_chair("chair_cafe_03", (2.28, -2.90), math.radians(82), mats["walnut"], parent=root)
    build_bentwood_chair("chair_cafe_04", (2.94, -6.28), math.radians(12), mats["walnut"], parent=root)

    # 2 Standalone Named Bentwood Bistro Chairs (`chair_bistro_01..02`, seat top Y = 0.46m!)
    build_bentwood_chair("chair_bistro_01", (1.60, -1.32), math.radians(78), mats["walnut"], parent=root)
    build_bentwood_chair("chair_bistro_02", (2.86, -1.48), math.radians(52), mats["walnut"], parent=root)

    # =========================================================================
    # TRIANGULATE NGONS (100% MikkTSpace tangents!), AUDIT & EXPORT GLB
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
            "emissive_sign_corner_cafe",
            "emissive_pendant_warm",
            "emissive_espresso_indicator",
        ],
    )


if __name__ == "__main__":
    build_corner_cafe()
