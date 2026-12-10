#!/usr/bin/env python3
"""Procedural Blender 5.3 World Craft Builder for Antique Shop (mod_antique_shop.glb).

Net interior: 8.5m W x 8.5m D x 3.8m H (X in [-4.25, +4.25], Y in [0, 3.8], Z in [-8.5, 0.0]).
Runs in two modes:
  1. System Python texture generation: `python3 build_antique_shop.py --gen-textures <out_dir>`
  2. Blender 5.3 scene build & export: `blender --background --python tools/shop-craft/build_antique_shop.py`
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
    """Generate all Antique Shop PBR triplets and bespoke artwork textures."""
    import tex_gen as tg

    os.makedirs(tex_dir, exist_ok=True)

    # 1. Dark weathered Victorian exterior brick
    _gen_weathered_brick(
        tex_dir, "brick_ext",
        base_rgb=(64, 42, 38), mortar_rgb=(36, 35, 34),
        rows=18, cols=9, grime=0.40, size=512, seed=401,
    )

    # 2. Warm aged antique ochre/parchment interior plaster with painterly patina
    _gen_aged_plaster(
        tex_dir, "plaster_antique",
        base_rgb=(176, 150, 114), stain_rgb=(112, 86, 56),
        rough_base=0.86, size=512, seed=407,
    )

    # 3. Woods: silky fine-grained dark Victorian walnut, rich mahogany, aged wide-plank dark oak floor
    _gen_rich_wood(tex_dir, "wood_walnut_dark", base_rgb=(48, 28, 16), plank_cols=4, rough_base=0.40, size=512, seed=413)
    _gen_rich_wood(tex_dir, "wood_mahogany", base_rgb=(66, 30, 16), plank_cols=4, rough_base=0.34, size=512, seed=419)
    _gen_aged_oak_floor(tex_dir, "floor_oak_aged", size=512, seed=421)

    # 4. Museum-grade ornate crimson-and-indigo Persian rug (1024px intricate floral medallion!)
    _gen_ornate_persian_rug(tex_dir, "persian_rug", size=1024, seed=431)

    # 5. Deep espresso-oxblood vintage tufted & smooth leather for wingback armchairs
    tg.gen_leather(
        tex_dir, "leather_tufted_dark",
        base_rgb=(70, 32, 17), tufted=True, rough_base=0.46, size=512, seed=439,
    )
    tg.gen_leather(
        tex_dir, "leather_smooth_dark",
        base_rgb=(74, 34, 18), tufted=False, rough_base=0.48, size=256, seed=443,
    )

    # 6. Metals: tarnished antique brass, embossed brass filigree, dark bronze, antique mirror silver
    tg.gen_metal(tex_dir, "metal_brass_aged", base_rgb=(176, 132, 58), metallic=0.86, rough_base=0.35, brushed=False, size=256, seed=449)
    _gen_embossed_brass(tex_dir, "metal_brass_embossed", size=512, seed=457)
    tg.gen_metal(tex_dir, "metal_dark_bronze", base_rgb=(36, 30, 25), metallic=0.76, rough_base=0.44, brushed=False, size=256, seed=461)
    tg.gen_metal(tex_dir, "metal_gilt_gold", base_rgb=(196, 152, 64), metallic=0.88, rough_base=0.28, brushed=False, size=256, seed=463)
    _gen_antique_mirror(tex_dir, "mirror_silver", size=256, seed=467)

    # 7. Stone coping & weathered sidewalk plinth + emerald velvet lining + black vinyl + cream fringe
    tg.gen_plaster_or_concrete(tex_dir, "stone_coping", base_rgb=(104, 100, 96), rough_base=0.86, grime=0.28, size=256, seed=479)
    tg.gen_fabric(tex_dir, "velvet_emerald", base_rgb=(18, 56, 34), rough_base=0.93, size=256, seed=487)
    tg.gen_fabric(tex_dir, "rug_fringe", base_rgb=(196, 178, 144), rough_base=0.92, size=128, seed=489)
    tg.gen_metal(tex_dir, "vinyl_black", base_rgb=(18, 18, 20), metallic=0.10, rough_base=0.24, brushed=True, size=256, seed=491)
    tg.gen_plaster_or_concrete(tex_dir, "wax_ivory", base_rgb=(234, 222, 192), rough_base=0.46, grime=0.06, size=128, seed=499)

    # 8. Bespoke antique props: blue-and-white porcelain, ivory clock dial, antique globe map, leather book spines
    _gen_blue_white_porcelain(tex_dir, "porcelain_blue_white", size=512, seed=503)
    _gen_celadon_ceramic(tex_dir, "ceramic_antique_dark", size=256, seed=509)
    _gen_clock_dial(tex_dir, "clock_dial_ivory", size=256)
    _gen_antique_globe_map(tex_dir, "antique_globe_map", size=512, seed=521)
    _gen_book_spines(tex_dir, "book_spines_leather", size=512, seed=523)

    # 9. Framed artworks (Hudson River golden pastoral oil landscape + classic portrait)
    _gen_golden_oil_landscape(tex_dir, "oil_landscape", size=512, seed=541)
    _gen_antique_portrait(tex_dir, "oil_portrait", size=256, seed=547)

    # 10. Softly backlit gilded "ANTIQUE SHOP" fascia sign + pleated lampshade + jewel emerald banker's lamp texture
    _gen_antique_shop_sign(os.path.join(tex_dir, "sign_antique_shop_emissive.png"))
    _gen_pleated_shade_emissive(os.path.join(tex_dir, "table_lamp_shade_emissive.png"))
    _gen_banker_lamp_emissive(os.path.join(tex_dir, "banker_lamp_emerald_emissive.png"))

    print(f"[TEX_GEN] Generated Antique Shop PBR textures in {tex_dir}")


def _gen_weathered_brick(out_dir: str, prefix: str, base_rgb=(74, 48, 42), mortar_rgb=(44, 42, 40),
                         rows: int = 16, cols: int = 8, grime: float = 0.38, size: int = 512, seed: int = 401):
    """Dark weathered Victorian brick with kiln variation, soot grime, and deep mortar joints."""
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
    lum_var = rng.uniform(-0.34, 0.24, (rows + 2, cols + 2, 1)).astype(np.float32)
    hue_var = rng.uniform(-0.14, 0.14, (rows + 2, cols + 2, 3)).astype(np.float32)
    clinker = (rng.random((rows + 2, cols + 2, 1)) < 0.22).astype(np.float32) * (-0.30)
    bvar = (lum_var + hue_var + clinker)[row_idx % rows, col_idx % cols]

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    mort = np.array(mortar_rgb, dtype=np.float32)[None, None, :]
    alb = base * (1.0 + bvar + (n1[..., None] - 0.5) * (grime * 1.4) + (n2[..., None] - 0.5) * 0.18)
    alb = np.where(mortar[..., None], mort * (0.80 + 0.34 * n2[..., None]), alb)

    edge = np.minimum(np.minimum(ly, 1.0 - ly), np.minimum(lx, 1.0 - lx))
    bevel = np.clip(edge / 0.10, 0.0, 1.0)
    height = np.where(mortar, 0.12 + 0.10 * n2, 0.56 + 0.26 * bevel + 0.12 * n1 + 0.06 * n3)
    rough = np.where(mortar, 0.94, np.clip(0.82 + 0.12 * (1.0 - n1) + 0.06 * n3, 0.65, 0.97))
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=4.8)


def _gen_aged_plaster(out_dir: str, prefix: str, base_rgb=(182, 158, 122), stain_rgb=(128, 98, 66),
                      rough_base: float = 0.84, size: int = 512, seed: int = 407):
    """Mottled aged Victorian parchment plaster with warm sepia patina and subtle trowel depth."""
    import numpy as np
    import tex_gen as tg

    n_macro = tg.fbm(size, 4, 4, seed)
    n_mid = tg.fbm(size, 12, 4, seed + 13)
    n_fine = tg.fbm(size, 36, 3, seed + 29)

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    stain = np.array(stain_rgb, dtype=np.float32)[None, None, :]
    patch = np.clip((n_macro * 0.65 + n_mid * 0.35 - 0.32) * 1.8, 0.0, 1.0)[..., None]
    alb = base * (1.0 - 0.48 * patch) + stain * (0.48 * patch)
    alb *= (0.90 + 0.20 * n_fine[..., None])

    height = 0.42 + 0.30 * n_macro + 0.18 * n_mid + 0.10 * n_fine
    rough = np.clip(rough_base + 0.14 * (n_mid - 0.5) + 0.06 * (n_fine - 0.5), 0.62, 0.96)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.0)


def _gen_rich_wood(out_dir: str, prefix: str, base_rgb=(48, 28, 16), plank_cols: int = 4,
                   rough_base: float = 0.40, size: int = 512, seed: int = 413):
    """Silky-smooth linear antique walnut/mahogany with elongated anisotropic grain (ZERO bumpy orange-peel!)."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    # Stretch noise strongly along Y (vertical grain fibers) by sampling low-freq along Y, higher along X
    rng_g = np.random.default_rng(seed + 19)
    # Create silky elongated 1D-modulated fiber streaks
    x_streaks = rng_g.normal(0.0, 1.0, (1, size)).astype(np.float32)
    # Smooth horizontally with a 5-tap kernel
    k = np.array([0.12, 0.22, 0.32, 0.22, 0.12], dtype=np.float32)
    x_streaks = np.convolve(np.pad(x_streaks[0], 2, mode="wrap"), k, mode="valid")[None, :]
    n_coarse = tg.fbm(size, 4, 3, seed + 7)
    n_mid = tg.fbm(size, 10, 3, seed + 23)

    # Very subtle cathedral wood rings stretched 6:1 along Y
    ring_coord = x * 16.0 + np.sin(y * math.pi * 2.0) * 0.65 + (n_coarse - 0.5) * 2.4
    cathedral = 0.5 + 0.5 * np.sin(ring_coord * math.pi)
    fine_fiber = np.clip(0.5 + 0.18 * x_streaks + 0.15 * np.sin((x * 58.0 + n_mid * 1.4) * math.pi), 0.0, 1.0)

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (
        0.92
        + (cathedral[..., None] - 0.5) * 0.26
        + (fine_fiber[..., None] - 0.5) * 0.16
        + (n_coarse[..., None] - 0.5) * 0.14
    )
    # Very gentle satin surface height (eliminates hammered bumpiness!)
    height = 0.55 + 0.16 * cathedral + 0.14 * fine_fiber + 0.06 * n_coarse
    rough = np.clip(rough_base + 0.10 * (n_coarse - 0.5) + 0.06 * (1.0 - fine_fiber), 0.22, 0.68)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=0.9)


def _gen_aged_oak_floor(out_dir: str, prefix: str, size: int = 512, seed: int = 421):
    """Wide-plank aged dark antique oak floorboards with silky linear grain & subtle plank seams."""
    import numpy as np
    import tex_gen as tg

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n_coarse = tg.fbm(size, 4, 3, seed + 11)
    n_mid = tg.fbm(size, 12, 3, seed + 29)

    plank_cols = 6
    p_idx = np.floor(x * plank_cols).astype(int) % plank_cols
    lx = (x * plank_cols) % 1.0
    rng = np.random.default_rng(seed + 31)
    y_offsets = rng.uniform(0.0, 1.0, plank_cols)[p_idx]
    ly_joint = (y * 1.0 + y_offsets) % 1.0  # longer planks (1 butt joint per tile)
    board_id = (p_idx * 5 + np.floor(y * 1.0 + y_offsets).astype(int)) % 23

    seam = (lx < 0.022) | (lx > 0.978) | (ly_joint < 0.008)
    edge = np.minimum(lx, 1.0 - lx)
    bevel = np.clip(edge / 0.055, 0.0, 1.0)

    # Elongated linear oak grain along Y
    grain = 0.5 + 0.5 * np.sin((x * plank_cols * 9.0 + (n_coarse - 0.5) * 3.0 + y * 0.6) * math.pi)
    streak = 0.5 + 0.5 * np.sin((x * plank_cols * 30.0 + n_mid * 1.5) * math.pi)

    bvar = rng.uniform(-0.18, 0.16, (23, 1)).astype(np.float32)[board_id]
    bwarm = rng.uniform(-0.04, 0.04, (23, 3)).astype(np.float32)[board_id]
    base = np.array([76.0, 45.0, 24.0], dtype=np.float32)[None, None, :]
    alb = base * (
        1.0 + bvar + bwarm
        + (grain[..., None] - 0.5) * 0.24
        + (streak[..., None] - 0.5) * 0.10
        + (n_coarse[..., None] - 0.5) * 0.18
    )
    alb = np.where(seam[..., None], alb * 0.22, alb * (0.86 + 0.14 * bevel[..., None]))
    height = np.where(seam, 0.15, 0.60 + 0.22 * bevel + 0.10 * grain + 0.05 * streak)
    rough = np.where(seam, 0.94, np.clip(0.54 + 0.14 * (n_coarse - 0.5) + 0.08 * (1.0 - grain), 0.36, 0.84))
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.0)


def _gen_ornate_persian_rug(out_dir: str, prefix: str, size: int = 1024, seed: int = 431):
    """Museum-grade finely woven antique crimson-and-indigo Persian Heriz/Tabriz carpet with vintage wear."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    import tex_gen as tg

    crimson = (102, 26, 28)
    crimson_dk = (78, 18, 22)
    crimson_lt = (128, 38, 34)
    indigo = (28, 34, 52)
    slate = (52, 60, 78)
    gold = (158, 122, 74)
    ochre = (132, 92, 54)
    cream = (184, 162, 126)

    img = Image.new("RGB", (size, size), crimson)
    draw = ImageDraw.Draw(img)

    # Multi-layered intricate outer & inner guard borders
    bands = [
        (4, indigo),
        (14, cream),
        (20, crimson_dk),
        (34, gold),
        (42, indigo),
        (48, cream),
        (56, indigo),
        (114, cream),
        (122, crimson_dk),
        (134, gold),
        (142, indigo),
        (150, cream),
        (158, crimson),
    ]
    for inset, col in bands:
        draw.rectangle([inset, inset, size - inset, size - inset], fill=col)

    # Dense floral palmette & vine scrollwork inside the wide indigo main border (56..114)
    for i in range(72, size - 72, 30):
        for (px, py) in [(i, 85), (i, size - 85), (85, i), (size - 85, i)]:
            # Crimson & gold lotus palmette
            draw.polygon([(px, py - 14), (px + 11, py - 4), (px + 8, py + 11), (px, py + 15), (px - 8, py + 11), (px - 11, py - 4)],
                         fill=crimson_lt, outline=gold)
            draw.polygon([(px, py - 7), (px + 6, py), (px, py + 7), (px - 6, py)], fill=indigo, outline=cream)
            draw.ellipse([px - 2, py - 2, px + 2, py + 2], fill=gold)
        for (px, py) in [(i + 15, 85), (i + 15, size - 85), (85, i + 15), (size - 85, i + 15)]:
            draw.polygon([(px, py - 8), (px + 7, py), (px, py + 8), (px - 7, py)], fill=gold, outline=crimson_dk)
            draw.ellipse([px - 2, py - 2, px + 2, py + 2], fill=cream)

    # Fine meandering dots in minor guard stripes
    for i in range(28, size - 28, 14):
        for (px, py) in [(i, 27), (i, size - 27), (27, i), (size - 27, i),
                         (i, 128), (i, size - 128), (128, i), (size - 128, i)]:
            draw.rectangle([px - 2, py - 2, px + 2, py + 2], fill=gold)

    # Corner spandrels in navy-indigo with gold filigree arabesques
    for sx, sy in ((158, 158), (size - 158, 158), (158, size - 158), (size - 158, size - 158)):
        dx = 1 if sx < size // 2 else -1
        dy = 1 if sy < size // 2 else -1
        pts = [(sx, sy), (sx + dx * 150, sy), (sx + dx * 115, sy + dy * 48), (sx + dx * 48, sy + dy * 115), (sx, sy + dy * 150)]
        draw.polygon(pts, fill=indigo, outline=cream)
        pts2 = [(sx, sy), (sx + dx * 112, sy), (sx + dx * 75, sy + dy * 40), (sx + dx * 40, sy + dy * 75), (sx, sy + dy * 112)]
        draw.polygon(pts2, fill=slate, outline=gold)
        draw.polygon([(sx, sy), (sx + dx * 56, sy), (sx, sy + dy * 56)], fill=crimson_lt, outline=gold)

    # Dense organic floral vine arabesque field (tiny delicate intertwined tendrils — NO polka dots!)
    rng = random.Random(seed)
    c = size // 2
    for gx in range(180, size - 170, 34):
        for gy in range(180, size - 170, 34):
            dist_c = math.hypot((gx - c) / 1.0, (gy - c) / 1.32)
            if dist_c > 165:
                # Delicate crossed floral stems & miniature blossom buds
                draw.line([(gx - 14, gy - 10), (gx + 14, gy + 10)], fill=ochre, width=2)
                draw.line([(gx - 14, gy + 10), (gx + 14, gy - 10)], fill=indigo, width=2)
                draw.polygon([(gx, gy - 7), (gx + 6, gy), (gx, gy + 7), (gx - 6, gy)], fill=indigo, outline=gold)
                draw.rectangle([gx - 2, gy - 2, gx + 2, gy + 2], fill=cream)
                if (gx + gy) % 68 == 0:
                    draw.ellipse([gx - 10, gy - 4, gx + 10, gy + 4], outline=cream, width=1)
                    draw.ellipse([gx - 4, gy - 10, gx + 4, gy + 10], outline=gold, width=1)

    # Elaborate 16-point scalloped Persian ogee central medallion!
    def _scalloped_medallion(rx, ry, lobes, fill_c, out_c):
        pts = []
        steps = 64
        for k in range(steps):
            ang = 2.0 * math.pi * k / steps
            scallop = 1.0 + 0.08 * math.cos(ang * lobes)
            # Diamond-ogee shaping
            px = c + math.cos(ang) * rx * scallop * (0.86 + 0.16 * abs(math.cos(ang)))
            py = c + math.sin(ang) * ry * scallop * (0.86 + 0.16 * abs(math.sin(ang)))
            pts.append((px, py))
        draw.polygon(pts, fill=fill_c, outline=out_c)

    _scalloped_medallion(205, 255, 16, cream, indigo)
    _scalloped_medallion(194, 242, 16, indigo, gold)
    _scalloped_medallion(168, 210, 12, crimson_lt, cream)
    _scalloped_medallion(132, 164, 12, indigo, gold)
    _scalloped_medallion(92, 114, 8, ochre, cream)
    _scalloped_medallion(56, 70, 8, crimson_dk, gold)
    _scalloped_medallion(26, 32, 8, gold, cream)

    # Miniature floral stars inside the medallion rings
    for k in range(12):
        ang = 2.0 * math.pi * k / 12
        mx = int(c + math.cos(ang) * 148)
        my = int(c + math.sin(ang) * 184)
        draw.polygon([(mx, my - 9), (mx + 9, my), (mx, my + 9), (mx - 9, my)], fill=gold, outline=cream)
        draw.ellipse([mx - 3, my - 3, mx + 3, my + 3], fill=indigo)

    # Upper & lower hanging medallion pendants (shamsa finials)
    for sgn in (-1, 1):
        py = c + sgn * 282
        draw.polygon([(c, py - 34), (c + 36, py), (c, py + 34), (c - 36, py)], fill=indigo, outline=cream)
        draw.polygon([(c, py - 20), (c + 20, py), (c, py + 20), (c - 20, py)], fill=crimson_lt, outline=gold)
        draw.ellipse([c - 6, py - 6, c + 6, py + 6], fill=cream)

    # Soften crisp vector edges slightly for genuine knotted wool-pile realism + antique faded abrash wear!
    img = img.filter(ImageFilter.GaussianBlur(radius=0.85))
    n1 = tg.fbm(size, 8, 4, seed)
    n2 = tg.fbm(size, 32, 3, seed + 17)
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    weave = (((x // 2) + (y // 2)) % 2).astype(np.float32)
    alb = np.asarray(img, dtype=np.float32)
    # Vintage dusty abrasion & horizontal loom abrash bands
    abrash = 0.90 + 0.14 * np.sin(y * 0.04 + n1 * 4.0)
    alb = alb * (0.74 + 0.12 * weave[..., None] + 0.18 * n1[..., None]) * abrash[..., None]
    # Soft warm aged patina wash so colors harmonize deeply like Ref 02/03/04
    alb = alb * 0.84 + np.array([26.0, 20.0, 15.0], dtype=np.float32) * (0.35 + 0.45 * n2[..., None])
    height = 0.44 + 0.28 * weave + 0.18 * n1 + 0.10 * n2
    rough = np.clip(0.92 + 0.06 * (n1 - 0.5), 0.82, 0.98)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.2)


def _gen_embossed_brass(out_dir: str, prefix: str, size: int = 512, seed: int = 457):
    """Victorian embossed filigree brass relief for antique cash register & baroque ornaments."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    h_img = Image.new("L", (size, size), 108)
    draw = ImageDraw.Draw(h_img)
    # Border moldings & scrolled baroque relief rings
    draw.rectangle([10, 10, size - 10, size - 10], outline=220, width=10)
    draw.rectangle([28, 28, size - 28, size - 28], outline=185, width=5)
    step = 64
    for gy in range(48, size - 32, step):
        for gx in range(48, size - 32, step):
            draw.ellipse([gx - 22, gy - 22, gx + 22, gy + 22], outline=232, width=5)
            draw.ellipse([gx - 10, gy - 10, gx + 10, gy + 10], fill=210, outline=140, width=2)
            draw.arc([gx - 30, gy - 30, gx + 30, gy + 30], 20, 160, fill=195, width=4)
            draw.arc([gx - 30, gy - 30, gx + 30, gy + 30], 200, 340, fill=195, width=4)

    n1 = tg.fbm(size, 10, 3, seed)
    h = (np.asarray(h_img, dtype=np.float32) / 255.0) * 0.80 + n1 * 0.20
    # Darken recessed crevices with antique oxidation patina, brighten raised gold scrollwork
    base = np.array([204.0, 158.0, 74.0], dtype=np.float32)[None, None, :]
    patina = np.array([76.0, 56.0, 28.0], dtype=np.float32)[None, None, :]
    t = np.clip((h - 0.30) / 0.55, 0.0, 1.0)[..., None]
    alb = patina * (1.0 - t) + base * t
    rough = np.clip(0.42 - 0.22 * t[..., 0] + 0.08 * (n1 - 0.5), 0.14, 0.58)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.90, normal_strength=4.8)


def _gen_antique_mirror(out_dir: str, prefix: str, size: int = 256, seed: int = 467):
    """Antique mercury-silvered mirror with subtle moody interior reflection tone & smoked patina."""
    import numpy as np
    import tex_gen as tg

    y = np.linspace(-1.0, 1.0, size, dtype=np.float32)[:, None]
    x = np.linspace(-1.0, 1.0, size, dtype=np.float32)[None, :]
    edge = np.maximum(np.abs(x), np.abs(y))
    fox = np.clip((edge - 0.68) / 0.32, 0.0, 1.0)
    n1 = tg.fbm(size, 6, 3, seed)
    # Warm antiqued reflection base (darker lower, warmer upper) so mirror feels deep & atmospheric
    grad = np.clip(0.55 - 0.25 * y, 0.25, 0.85)
    alb = np.zeros((size, size, 3), dtype=np.float32)
    alb[..., 0] = 136.0 * grad
    alb[..., 1] = 124.0 * grad
    alb[..., 2] = 104.0 * grad
    alb *= (1.0 - 0.45 * fox[..., None] * (0.4 + 0.6 * n1[..., None]))
    height = 0.5 + 0.06 * n1
    rough = np.clip(0.16 + 0.34 * fox * n1, 0.14, 0.54)
    metallic = np.clip(0.76 - 0.32 * fox * n1, 0.35, 0.80)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, metallic, normal_strength=0.4)


def _gen_blue_white_porcelain(out_dir: str, prefix: str, size: int = 512, seed: int = 503):
    """Intricate Ming/Qing-style cobalt blue-and-white porcelain floral peony & vine brushwork."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    import tex_gen as tg

    ivory = (224, 222, 214)
    cobalt = (22, 46, 114)
    cobalt_mid = (44, 74, 146)
    cobalt_lt = (96, 126, 184)

    img = Image.new("RGB", (size, size), ivory)
    draw = ImageDraw.Draw(img)

    # Ornate ruyi-head collar at top and lotus-petal band at bottom
    for band_y in (22, size - 54):
        draw.line([(0, band_y), (size, band_y)], fill=cobalt, width=5)
        draw.line([(0, band_y + 10), (size, band_y + 10)], fill=cobalt_mid, width=3)
        for px in range(0, size, 24):
            draw.arc([px, band_y + 8, px + 24, band_y + 38], 0, 180, fill=cobalt, width=3)
            draw.ellipse([px + 7, band_y + 15, px + 17, band_y + 25], fill=cobalt_lt, outline=cobalt, width=1)

    # Dense hand-painted scrolling vines, fern leaves & peony medallions across the full belly
    rng = random.Random(seed)
    for row_y in (96, 172, 252, 332, 408):
        pts = []
        for x in range(0, size + 12, 12):
            yy = row_y + int(math.sin(x * 2 * math.pi / 96.0 + row_y * 0.1) * 26)
            pts.append((x, yy))
        draw.line(pts, fill=cobalt, width=4)
        for cx in range(28, size, 72):
            cy = row_y + rng.randint(-16, 16)
            # Layered peony petals
            for k in range(8):
                ang = k * math.pi / 4.0
                px = cx + int(math.cos(ang) * 16)
                py = cy + int(math.sin(ang) * 16)
                draw.ellipse([px - 10, py - 10, px + 10, py + 10], fill=cobalt_lt, outline=cobalt, width=2)
            draw.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=cobalt_mid, outline=cobalt, width=2)
            draw.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=ivory, outline=cobalt, width=2)
            # Surrounding calligraphic cobalt leaf clusters
            for sgn in (-1, 1):
                for dy in (-14, 14):
                    lx = cx + sgn * 32 + rng.randint(-5, 5)
                    ly = cy + dy + rng.randint(-4, 4)
                    draw.polygon([(lx, ly - 8), (lx + 14, ly), (lx, ly + 8), (lx - 14, ly)], fill=cobalt)
                    draw.line([(cx + sgn * 16, cy), (lx, ly)], fill=cobalt_mid, width=2)

    img = img.filter(ImageFilter.GaussianBlur(radius=0.6))
    n1 = tg.fbm(size, 12, 3, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.92 + 0.12 * n1[..., None])
    height = 0.62 + 0.12 * n1
    rough = np.clip(0.14 + 0.06 * (n1 - 0.5), 0.08, 0.26)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=0.7)


def _gen_celadon_ceramic(out_dir: str, prefix: str, size: int = 256, seed: int = 509):
    """Aged antique smoked-celadon/bronze ceramic glaze for secondary vessels."""
    import numpy as np
    import tex_gen as tg

    n1 = tg.fbm(size, 10, 4, seed)
    base = np.array([76.0, 82.0, 74.0], dtype=np.float32)[None, None, :]
    alb = base * (0.82 + 0.34 * n1[..., None])
    height = 0.55 + 0.25 * n1
    rough = np.clip(0.24 + 0.12 * (n1 - 0.5), 0.12, 0.45)
    tg.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.08, normal_strength=1.4)


def _gen_clock_dial(out_dir: str, prefix: str, size: int = 256):
    """Antique parchment-ivory Roman-numeral clock dial with minute track & spade hands."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (222, 206, 174))
    draw = ImageDraw.Draw(img)
    c = size // 2
    # Outer brass-toned bezel ring & minute chapter ring
    draw.ellipse([8, 8, size - 8, size - 8], fill=(228, 214, 182), outline=(64, 48, 28), width=6)
    draw.ellipse([22, 22, size - 22, size - 22], outline=(52, 42, 30), width=3)
    draw.ellipse([54, 54, size - 54, size - 54], outline=(146, 114, 58), width=3)
    draw.ellipse([66, 66, size - 66, size - 66], fill=(212, 194, 156), outline=(112, 86, 44), width=2)

    # 60 minute ticks + 12 bold Roman hour markers
    for m in range(60):
        ang = math.radians(m * 6 - 90)
        r0 = c - 14 if m % 5 == 0 else c - 17
        r1 = c - 24
        w = 3 if m % 5 == 0 else 1
        draw.line([(c + r0 * math.cos(ang), c + r0 * math.sin(ang)),
                   (c + r1 * math.cos(ang), c + r1 * math.sin(ang))], fill=(36, 28, 22), width=w)

    font = tg._load_font(18, bold=True)
    numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
    for idx, num in enumerate(numerals):
        ang = math.radians(idx * 30 - 90)
        rx = c + (c - 39) * math.cos(ang)
        ry = c + (c - 39) * math.sin(ang)
        bb = draw.textbbox((0, 0), num, font=font)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        draw.text((rx - tw * 0.5, ry - th * 0.55), num, fill=(32, 24, 18), font=font)

    # Ornate dark clock hands pointing to 10:10
    for ang_deg, length, width in ((-145, 58, 6), (-32, 82, 4)):
        ang = math.radians(ang_deg)
        draw.line([(c, c), (c + length * math.cos(ang), c + length * math.sin(ang))], fill=(26, 22, 18), width=width)
    draw.ellipse([c - 8, c - 8, c + 8, c + 8], fill=(168, 128, 56), outline=(36, 28, 18), width=2)

    alb = np.asarray(img, dtype=np.float32)
    h = np.full((size, size), 0.60, dtype=np.float32)
    r = np.full((size, size), 0.42, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=0.8)


def _gen_antique_globe_map(out_dir: str, prefix: str, size: int = 512, seed: int = 521):
    """Sepia-parchment antique terrestrial globe cartography with continents & meridian graticule."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    n1 = tg.fbm(size, 6, 4, seed)
    n2 = tg.fbm(size, 18, 3, seed + 19)
    ocean = np.array([178.0, 154.0, 114.0], dtype=np.float32)[None, None, :]
    land = np.array([124.0, 96.0, 62.0], dtype=np.float32)[None, None, :]
    land_mask = (n1 * 0.72 + n2 * 0.28) > 0.52
    coast = (np.abs((n1 * 0.72 + n2 * 0.28) - 0.52) < 0.022)
    alb = np.where(land_mask[..., None], land * (0.85 + 0.30 * n2[..., None]), ocean * (0.90 + 0.18 * n1[..., None]))
    alb = np.where(coast[..., None], (74.0, 56.0, 38.0), alb)

    img = Image.fromarray(np.clip(alb, 0, 255).astype(np.uint8), "RGB")
    draw = ImageDraw.Draw(img)
    # Latitude & longitude graticule lines + bold equator
    for gx in range(0, size, size // 12):
        draw.line([(gx, 0), (gx, size)], fill=(96, 74, 48), width=2)
    for gy in range(0, size, size // 8):
        w = 4 if gy == size // 2 else 2
        draw.line([(0, gy), (size, gy)], fill=(86, 64, 40), width=w)
    # Compass roses
    for rx, ry in ((128, 320), (368, 192)):
        draw.ellipse([rx - 22, ry - 22, rx + 22, ry + 22], outline=(92, 62, 34), width=2)
        draw.polygon([(rx, ry - 20), (rx + 6, ry), (rx, ry + 20), (rx - 6, ry)], fill=(122, 48, 34))
        draw.polygon([(rx - 20, ry), (rx, ry - 6), (rx + 20, ry), (rx, ry + 6)], fill=(78, 56, 36))

    alb2 = np.asarray(img, dtype=np.float32)
    h = 0.50 + 0.16 * n1
    r = np.clip(0.32 + 0.12 * (n1 - 0.5), 0.18, 0.55)
    tg.save_pbr_triplet(out_dir, prefix, alb2, h, r, 0.0, normal_strength=1.0)


def _gen_book_spines(out_dir: str, prefix: str, size: int = 512, seed: int = 523):
    """Antique leather-bound book spines with raised bands & gold-leaf tooling."""
    import numpy as np
    from PIL import Image, ImageDraw
    import tex_gen as tg

    img = Image.new("RGB", (size, size), (56, 32, 22))
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed)
    palette = [
        (98, 28, 26),   # oxblood
        (34, 62, 42),   # forest green
        (32, 42, 68),   # navy
        (114, 70, 36),  # tan calfskin
        (68, 40, 26),   # dark walnut leather
        (86, 38, 32),   # burgundy
    ]
    x = 0
    while x < size:
        bw = rng.randint(36, 62)
        col = rng.choice(palette)
        x1 = min(size, x + bw)
        if x1 - x < 16:
            draw.rectangle([x, 0, size, size], fill=col)
            break
        draw.rectangle([x, 0, x1 - 3, size], fill=col)
        draw.rectangle([x1 - 3, 0, x1, size], fill=(18, 12, 10))
        # Gold-leaf spine bands & title label
        for by in (48, 128, 240, 356, 448):
            draw.rectangle([x + 3, by, x1 - 6, by + 7], fill=(186, 146, 72))
        draw.rectangle([x + 6, 148, x1 - 9, 218], fill=(42, 24, 18), outline=(192, 152, 76), width=2)
        x = x1

    n1 = tg.fbm(size, 16, 3, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.86 + 0.24 * n1[..., None])
    h = 0.52 + 0.22 * n1
    r = np.clip(0.46 + 0.14 * (n1 - 0.5), 0.28, 0.72)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.06, normal_strength=2.2)


def _gen_golden_oil_landscape(out_dir: str, prefix: str, size: int = 512, seed: int = 541):
    """Atmospheric 19th-century Hudson River golden pastoral oil landscape with painterly brushwork."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    import tex_gen as tg

    # Build layered painterly sky & mist directly in float32 for silky atmospheric gradients!
    y = np.linspace(0.0, 1.0, size, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, size, dtype=np.float32)[None, :]
    n_cloud = tg.fbm(size, 5, 4, seed)
    n_brush = tg.fbm(size, 22, 3, seed + 13)

    # Golden dusk sky glow centered around (0.58, 0.44)
    dist_sun = np.hypot((x - 0.58) * 1.15, (y - 0.44) * 1.55)
    sun_glow = np.exp(-dist_sun * dist_sun * 3.8)
    sky_r = np.clip(112.0 + 124.0 * sun_glow + (n_cloud - 0.5) * 48.0 - 42.0 * (1.0 - y), 30, 248)
    sky_g = np.clip(92.0 + 106.0 * sun_glow + (n_cloud - 0.5) * 38.0 - 36.0 * (1.0 - y), 24, 224)
    sky_b = np.clip(56.0 + 62.0 * sun_glow + (n_cloud - 0.5) * 26.0 - 18.0 * (1.0 - y), 16, 152)
    alb_sky = np.stack([sky_r, sky_g, sky_b], axis=-1)

    img = Image.fromarray(np.clip(alb_sky, 0, 255).astype(np.uint8), "RGB")
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed)

    # Soft misty distant mountain ridges
    draw.polygon([(0, 310), (80, 266), (185, 294), (310, 254), (420, 282), (512, 260), (512, 512), (0, 512)],
                 fill=(96, 78, 48))
    draw.polygon([(0, 344), (130, 314), (275, 336), (415, 308), (512, 332), (512, 512), (0, 512)],
                 fill=(66, 54, 30))

    # Sunlit misty meadow & reflective stream curving organically into distance
    draw.polygon([(0, 368), (190, 354), (350, 362), (512, 350), (512, 512), (0, 512)], fill=(48, 40, 22))
    stream_pts = [(265, 352), (288, 354), (254, 392), (312, 434), (272, 474), (298, 512),
                  (190, 512), (222, 466), (198, 424), (236, 386)]
    draw.polygon(stream_pts, fill=(196, 162, 98))
    # Gentle horizontal water shimmer streaks
    for wy in range(364, 506, 8):
        draw.line([(215 + rng.randint(-12, 12), wy), (278 + rng.randint(-12, 12), wy)], fill=(230, 198, 128), width=2)

    # Lush dappled dark oak & birch groves framing left & right edges (like Ref 02/04!)
    for tx, ty_top, trunk_w, crown_r in ((72, 155, 11, 86), (136, 215, 8, 66), (26, 240, 9, 68),
                                         (452, 200, 9, 76), (492, 265, 8, 60)):
        draw.rectangle([tx - trunk_w // 2, ty_top + 40, tx + trunk_w // 2, 445], fill=(32, 22, 12))
        for _ in range(42):
            ox = tx + int(rng.gauss(0, crown_r * 0.45))
            oy = ty_top + 35 + int(rng.gauss(0, crown_r * 0.42))
            rr = rng.randint(12, 30)
            # Warm backlit golden-olive rim leaves on sun-facing side, deep umber shadows on outer edge
            lit_bias = max(0.0, 1.0 - abs(ox - 280) / 280.0)
            c_leaf = (
                int(rng.randint(28, 48) + lit_bias * 46),
                int(rng.randint(24, 42) + lit_bias * 36),
                int(rng.randint(12, 22) + lit_bias * 14),
            )
            draw.ellipse([ox - rr, oy - rr, ox + rr, oy + rr], fill=c_leaf)

    # Foreground shadowed banks & golden meadow highlights
    draw.polygon([(0, 428), (156, 414), (206, 476), (0, 512)], fill=(34, 28, 14))
    draw.polygon([(334, 434), (512, 412), (512, 512), (298, 512)], fill=(30, 24, 12))
    for _ in range(55):
        fx = rng.randint(20, 492)
        fy = rng.randint(392, 498)
        draw.ellipse([fx - 9, fy - 4, fx + 9, fy + 4], fill=(rng.randint(76, 124), rng.randint(62, 96), rng.randint(28, 48)))

    img = img.filter(ImageFilter.GaussianBlur(radius=1.5))
    alb = np.asarray(img, dtype=np.float32)
    # Rich old-master warm varnish vignette around painting perimeter
    vig = np.clip(1.0 - 0.42 * (np.maximum(np.abs(x - 0.5), np.abs(y - 0.5)) * 2.0) ** 2.6, 0.52, 1.0)
    alb = alb * vig[..., None] * (0.90 + 0.18 * n_brush[..., None])
    y_i = np.arange(size)[:, None]
    x_i = np.arange(size)[None, :]
    canvas = (((x_i // 2) + (y_i // 2)) % 2).astype(np.float32)
    h = 0.44 + 0.20 * canvas + 0.28 * n_brush
    r = np.clip(0.42 + 0.12 * (n_brush - 0.5), 0.28, 0.62)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=1.5)


def _gen_antique_portrait(out_dir: str, prefix: str, size: int = 256, seed: int = 547):
    """Dark baroque chiaroscuro antique gentleman oil portrait (rich painterly depth)."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    import tex_gen as tg

    y = np.linspace(-1.0, 1.0, size, dtype=np.float32)[:, None]
    x = np.linspace(-1.0, 1.0, size, dtype=np.float32)[None, :]
    glow = np.exp(-((x + 0.08) ** 2 + (y + 0.18) ** 2) * 2.2)
    bg = np.stack([26.0 + 48.0 * glow, 20.0 + 36.0 * glow, 14.0 + 22.0 * glow], axis=-1)
    img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGB")
    draw = ImageDraw.Draw(img)
    # Dark velvet coat shoulders & crisp white Victorian cravat
    draw.polygon([(26, 256), (62, 166), (114, 152), (142, 152), (194, 166), (230, 256)], fill=(22, 18, 15))
    draw.polygon([(108, 154), (148, 154), (138, 214), (118, 214)], fill=(208, 194, 164))
    draw.polygon([(118, 162), (138, 162), (132, 196), (124, 196)], fill=(162, 148, 120))
    # Painted chiaroscuro face, hair & beard shadow
    draw.ellipse([96, 62, 160, 144], fill=(154, 112, 78))
    draw.ellipse([104, 72, 146, 128], fill=(178, 136, 98))
    draw.arc([90, 50, 166, 124], 168, 372, fill=(46, 34, 24), width=18)
    draw.ellipse([108, 92, 118, 98], fill=(38, 28, 20))
    draw.ellipse([136, 92, 146, 98], fill=(38, 28, 20))
    draw.line([(127, 94), (125, 116), (133, 116)], fill=(116, 80, 54), width=3)
    draw.arc([114, 118, 142, 134], 15, 165, fill=(72, 46, 32), width=4)
    img = img.filter(ImageFilter.GaussianBlur(radius=1.6))

    n1 = tg.fbm(size, 18, 2, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.88 + 0.22 * n1[..., None])
    h = 0.45 + 0.25 * n1
    r = np.full((size, size), 0.44, dtype=np.float32)
    tg.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=1.2)


def _gen_antique_shop_sign(out_path: str):
    """Full-width dark carved walnut fascia seamlessly backlit with crisp gilded serif 'ANTIQUE SHOP'."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    import tex_gen as tg

    # Wide aspect (1280 x 128 = 10:1) to match full-width fascia board (~7.4m x 0.56m) with ZERO text stretch!
    w, h = 1280, 144
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    # Deep dark espresso-walnut base matching exterior carved walnut seamlessly
    img = Image.new("RGB", (w, h), (30, 18, 10))
    draw = ImageDraw.Draw(img)

    # Subtle warm top cornice downlight pool focused around the center sign lettering (just like Ref 01!)
    y_arr = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x_arr = np.linspace(-1.0, 1.0, w, dtype=np.float32)[None, :]
    horiz_pool = np.exp(-(x_arr * x_arr) * 2.8)
    vert_falloff = np.clip(1.0 - y_arr * 1.15, 0.0, 1.0) ** 1.6
    pool = horiz_pool * vert_falloff
    base_rgb = np.zeros((h, w, 3), dtype=np.float32)
    base_rgb[..., 0] = 28.0 + 78.0 * pool
    base_rgb[..., 1] = 17.0 + 50.0 * pool
    base_rgb[..., 2] = 10.0 + 22.0 * pool
    img = Image.fromarray(np.clip(base_rgb, 0, 255).astype(np.uint8), "RGB")
    draw = ImageDraw.Draw(img)

    # Crisp warm linear cornice uplight/downlight accent bar centered above the lettering
    draw.rectangle([w // 2 - 280, 3, w // 2 + 280, 9], fill=(255, 210, 122))

    # Load classic serif bold font with refined Victorian proportions
    font = None
    for fpath in (
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ):
        if os.path.exists(fpath):
            try:
                font = ImageFont.truetype(fpath, 70)
                break
            except Exception:
                pass
    if font is None:
        font = tg._load_font(68, bold=True)

    text = "ANTIQUE SHOP"
    bb = draw.textbbox((0, 0), text, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    tx = (w - tw) // 2
    ty = (h - th) // 2 - bb[1] // 2 + 4

    # Soft warm golden aura behind letters
    glow = Image.new("RGB", (w, h), (0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    gdraw.text((tx, ty), text, fill=(138, 90, 28), font=font)
    glow = glow.filter(ImageFilter.GaussianBlur(radius=7))

    base_arr = np.asarray(img, dtype=np.float32) + np.asarray(glow, dtype=np.float32) * 0.65
    img = Image.fromarray(np.clip(base_arr, 0, 255).astype(np.uint8), "RGB")
    draw = ImageDraw.Draw(img)

    # Crisp drop shadow + rich gilded antique gold serif lettering
    draw.text((tx + 2, ty + 3), text, fill=(16, 8, 4), font=font)
    draw.text((tx, ty), text, fill=(246, 198, 98), font=font)
    img.save(out_path)


def _gen_pleated_shade_emissive(out_path: str):
    """Warm cream-amber pleated silk vintage lampshade emissive texture (prevents flat white washout!)."""
    import numpy as np
    from PIL import Image

    w, h = 512, 256
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]
    # 36 fine vertical silk pleats with warm golden glow brightest near the bulb center
    pleats = 0.76 + 0.24 * (0.5 + 0.5 * np.sin(x * 36.0 * 2.0 * math.pi))
    bulb_grad = 0.72 + 0.28 * np.exp(-((y - 0.56) ** 2) * 8.0)
    # Trim bands along top & bottom edges
    trim = ((y < 0.05) | (y > 0.95)).astype(np.float32)
    lum = pleats * bulb_grad * (1.0 - 0.38 * trim)
    rgb = np.zeros((h, w, 3), dtype=np.float32)
    rgb[..., 0] = 248.0 * lum
    rgb[..., 1] = 194.0 * lum
    rgb[..., 2] = 108.0 * lum
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").save(out_path)


def _gen_banker_lamp_emissive(out_path: str):
    """Rich cased jewel-emerald green glass banker's lamp hood texture (AgX-safe deep emerald, never pale mint!)."""
    import numpy as np
    from PIL import Image

    w, h = 256, 128
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(-1.0, 1.0, w, dtype=np.float32)[None, :]
    # Bright luminous jewel emerald core toward bottom/center, deeper forest emerald at top/sides
    core = np.exp(-(x * x) * 1.4) * (0.48 + 0.52 * np.maximum(0.0, np.sin(y * math.pi)) ** 0.7)
    rgb = np.zeros((h, w, 3), dtype=np.float32)
    rgb[..., 0] = 6.0 + 18.0 * core
    rgb[..., 1] = 88.0 + 132.0 * core
    rgb[..., 2] = 14.0 + 22.0 * core
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").save(out_path)


# CLI hook when invoked via system python3 for texture generation
if "--gen-textures" in sys.argv:
    idx = sys.argv.index("--gen-textures")
    out_dir = sys.argv[idx + 1]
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
    """Add a [0..1] UV-mapped artwork/sign panel guaranteed NOT to mirror on -X/-Z faces."""
    obj = bk.add_panel_quad(name, center, width, height, mat, parent=parent, facing=facing, thickness=thickness)
    if facing in ("-X", "-Z"):
        uv_data = obj.data.uv_layers.active.data
        for item in uv_data:
            item.uv.x = 1.0 - item.uv.x
    return obj


def add_tube_path(name: str, pts_gltf: list[tuple[float, float, float]], radius: float, mat,
                  parent=None, segs: int = 10, closed: bool = False, cap_ends: bool = True,
                  smooth: bool = True, uv_scale: float = 2.0, radius_fn=None):
    """Sweep a circular cross-section (optionally tapered) along a 3D polyline in glTF coordinates."""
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

        frac = i / max(n_pts - 1, 1)
        r_here = radius_fn(frac) if radius_fn else radius
        ring = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            v = bm.verts.new(p + (n_vec * math.cos(ang) + b_vec * math.sin(ang)) * r_here)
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


def add_uv_sphere(name: str, center, radius: float, mat, parent=None, segs: int = 20, rings: int = 12,
                  scale_xyz=(1.0, 1.0, 1.0), rot_x: float = 0.0, rot_y: float = 0.0, rot_z: float = 0.0,
                  spherical_uv: bool = False):
    """Create a smooth UV sphere in glTF coordinates (with optional equirectangular UV for globes)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if scale_xyz != (1.0, 1.0, 1.0):
        sx, sy, sz = scale_xyz
        bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts)
    if spherical_uv:
        uv_layer = bm.loops.layers.uv.verify()
        for face in bm.faces:
            for loop in face.loops:
                p = loop.vert.co.normalized()
                u = 0.5 + math.atan2(p.y, p.x) / (2.0 * math.pi)
                v = 0.5 + math.asin(max(-1.0, min(1.0, p.z))) / math.pi
                loop[uv_layer].uv = (u, v)
    if rot_x or rot_y or rot_z:
        mat_r = (
            Matrix.Rotation(rot_y, 4, "Z")
            @ Matrix.Rotation(rot_x, 4, "X")
            @ Matrix.Rotation(-rot_z, 4, "Y")
        )
        bmesh.ops.transform(bm, matrix=mat_r, verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=True, uv_scale=2.0, recalc_uvs=not spherical_uv)


def add_porcelain_vase(name: str, base_pos, scale: float, style: str, mat_porcelain, mat_brass=None, parent=None):
    """Lathed blue-and-white Ming/Qing ginger jar or baluster porcelain vase with cylindrical UV wrap."""
    s = scale
    if style == "ginger_jar":
        # Rounded lidded temple ginger jar
        prof = [
            (0.068 * s, 0.0),
            (0.088 * s, 0.04 * s),
            (0.118 * s, 0.12 * s),
            (0.126 * s, 0.19 * s),
            (0.112 * s, 0.25 * s),
            (0.072 * s, 0.29 * s),
            (0.078 * s, 0.305 * s),  # lid rim
            (0.074 * s, 0.345 * s),
            (0.044 * s, 0.378 * s),
            (0.016 * s, 0.392 * s),  # lotus knob
            (0.022 * s, 0.412 * s),
            (0.006 * s, 0.432 * s),
        ]
    elif style == "baluster":
        # Tall flaring baluster vase
        prof = [
            (0.056 * s, 0.0),
            (0.064 * s, 0.04 * s),
            (0.098 * s, 0.15 * s),
            (0.106 * s, 0.23 * s),
            (0.082 * s, 0.30 * s),
            (0.052 * s, 0.36 * s),
            (0.062 * s, 0.43 * s),
            (0.082 * s, 0.47 * s),
            (0.074 * s, 0.475 * s),
            (0.048 * s, 0.42 * s),
        ]
    else:
        # Squat bulbous apothecary bottle vase
        prof = [
            (0.058 * s, 0.0),
            (0.092 * s, 0.08 * s),
            (0.096 * s, 0.16 * s),
            (0.068 * s, 0.23 * s),
            (0.036 * s, 0.28 * s),
            (0.044 * s, 0.34 * s),
            (0.036 * s, 0.345 * s),
        ]

    # Build lathed vessel with clean cylindrical UVs so cobalt peony scrolls wrap seamlessly!
    segs = 20
    bm = bmesh.new()
    rings = []
    max_h = max(p[1] for p in prof) or 1.0
    for r, h in prof:
        ring = []
        rr = max(r, 0.001)
        for i in range(segs):
            ang = 2.0 * math.pi * i / segs
            ring.append(bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), h)))
        rings.append(ring)

    uv_layer = bm.loops.layers.uv.verify()
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        v0 = prof[k][1] / max_h
        v1 = prof[k + 1][1] / max_h
        for i in range(segs):
            ni = (i + 1) % segs
            f = bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
            u0 = i / float(segs)
            u1 = (i + 1) / float(segs)
            uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    # Cap bottom
    f_bot = bm.faces.new(list(reversed(rings[0])))
    for loop in f_bot.loops:
        loop[uv_layer].uv = (0.5 + loop.vert.co.x * 2.0, 0.5 + loop.vert.co.y * 2.0)
    f_top = bm.faces.new(rings[-1])
    for loop in f_top.loops:
        loop[uv_layer].uv = (0.5 + loop.vert.co.x * 2.0, 0.5 + loop.vert.co.y * 2.0)

    bmesh.ops.translate(bm, vec=bk.to_b(*base_pos), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat_porcelain, parent=parent, smooth=True, recalc_uvs=False)


def add_brass_candlestick(name: str, base_pos, height: float, mat_brass, mat_wax=None, mat_flame=None, lit: bool = False):
    """Turned Victorian brass candlestick (with optional ivory taper candle & warm flame)."""
    s = height / 0.30
    prof = [
        (0.056 * s, 0.0),
        (0.052 * s, 0.022 * s),
        (0.032 * s, 0.045 * s),
        (0.016 * s, 0.075 * s),
        (0.026 * s, 0.115 * s),
        (0.013 * s, 0.155 * s),
        (0.022 * s, 0.215 * s),
        (0.014 * s, 0.255 * s),
        (0.034 * s, 0.280 * s),
        (0.020 * s, 0.300 * s),
    ]
    objs = [bk.add_lathe(f"{name}_stem", base_pos, prof, mat_brass, segs=16, smooth=True, uv_scale=4.0)]
    if lit and mat_wax and mat_flame:
        objs.append(bk.add_cylinder(
            f"{name}_wax", (base_pos[0], base_pos[1] + height + 0.065, base_pos[2]),
            0.010, 0.009, 0.14, mat_wax, segs=10, smooth=True,
        ))
        objs.append(add_uv_sphere(
            f"{name}_flame", (base_pos[0], base_pos[1] + height + 0.152, base_pos[2]),
            0.011, mat_flame, segs=8, rings=6, scale_xyz=(0.65, 1.85, 0.65),
        ))
    return objs


def add_clock_dial_disc(name: str, center, radius: float, mat_dial, facing: str = "+Z",
                        thickness: float = 0.008, segs: int = 24, parent=None):
    """Circular clock/pocket-watch dial with exact centered [0..1] planar UVs on its display face."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=radius, radius2=radius, depth=thickness,
    )
    # Assign exact centered [0..1] planar UVs on cap faces and cylindrical UVs on side rim (0 collapsed UVs!)
    bm.normal_update()
    uv_layer = bm.loops.layers.uv.verify()
    inv_2r = 0.5 / max(radius, 1e-4)
    half_t = max(thickness * 0.5, 1e-4)
    for face in bm.faces:
        if abs(face.normal.z) > 0.5:
            for loop in face.loops:
                u = 0.5 + loop.vert.co.x * inv_2r
                v = 0.5 + loop.vert.co.y * inv_2r
                loop[uv_layer].uv = (u, v)
        else:
            for loop in face.loops:
                ang = math.atan2(loop.vert.co.y, loop.vert.co.x)
                u = 0.5 + ang / (2.0 * math.pi)
                v = 0.02 + 0.04 * (loop.vert.co.z / half_t + 1.0) * 0.5
                loop[uv_layer].uv = (u, v)

    # Local cone axis is +Z (Blender up = glTF +Y). Orient to requested glTF facing!
    if facing == "+Z":
        # Rotate +Z_blender -> -Y_blender (which is +Z_gltf)
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi / 2, 4, "X"), verts=bm.verts)
    elif facing == "-Z":
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(-math.pi / 2, 4, "X"), verts=bm.verts)
    elif facing == "-X":
        # Face -X_gltf (= -X_blender), keeping +Y_local upright (+Z_blender)
        mat_o = Matrix.Rotation(-math.pi / 2, 4, "Y") @ Matrix.Rotation(-math.pi / 2, 4, "Z")
        bmesh.ops.transform(bm, matrix=mat_o, verts=bm.verts)
    elif facing == "+X":
        mat_o = Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(math.pi / 2, 4, "Z")
        bmesh.ops.transform(bm, matrix=mat_o, verts=bm.verts)
    # Else "+Y" stays upright in Blender +Z

    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat_dial, parent=parent, smooth=False, recalc_uvs=False)


def add_mantel_clock(name: str, base_pos, rot_y: float, scale: float, mat_wood, mat_brass, mat_dial):
    """Small antique arched walnut-and-brass mantel clock with centered ivory Roman dial."""
    s = scale
    objs = []
    # Base plinth + domed body
    objs.append(bk.add_box(f"{name}_base", (0.0, 0.022 * s, 0.0), (0.22 * s, 0.044 * s, 0.12 * s), mat_wood, bevel=0.004))
    objs.append(bk.add_box(f"{name}_body", (0.0, 0.12 * s, 0.0), (0.18 * s, 0.16 * s, 0.10 * s), mat_wood, bevel=0.005))
    objs.append(bk.add_cylinder(f"{name}_arch", (0.0, 0.20 * s, 0.0), 0.09 * s, 0.09 * s, 0.10 * s, mat_wood, segs=16, axis="Z"))
    # Brass bezel & centered ivory dial on +Z face
    objs.append(bk.add_cylinder(f"{name}_bezel", (0.0, 0.16 * s, 0.052 * s), 0.064 * s, 0.064 * s, 0.016 * s, mat_brass, segs=18, axis="Z"))
    objs.append(add_clock_dial_disc(f"{name}_dial", (0.0, 0.16 * s, 0.059 * s), 0.054 * s, mat_dial, facing="+Z", thickness=0.006, segs=18))
    # Tiny brass finial
    objs.append(bk.add_cylinder(f"{name}_finial", (0.0, 0.305 * s, 0.0), 0.014 * s, 0.004 * s, 0.032 * s, mat_brass, segs=10))
    merged = bk.join_objects_into(name, objs)
    bm = bmesh.new()
    bm.from_mesh(merged.data)
    if rot_y:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*base_pos), verts=bm.verts)
    bm.to_mesh(merged.data)
    bm.free()
    return merged


def add_book_row(name: str, base_pos, width: float, height: float, depth: float, mat_spines, axis: str = "Z", seed: int = 1):
    """Row of slightly varied antique leather-bound books sitting upright on a shelf."""
    rng = random.Random(seed)
    objs = []
    n_books = max(4, int(width / 0.044))
    step = width / n_books
    for i in range(n_books):
        bh = height * rng.uniform(0.84, 1.04)
        bd = depth * rng.uniform(0.86, 1.02)
        bt = step * rng.uniform(0.82, 0.94)
        off = -width * 0.5 + (i + 0.5) * step
        if axis == "Z":
            cx, cy, cz = base_pos[0], base_pos[1] + bh * 0.5, base_pos[2] + off
            sz = (bd, bh, bt)
        else:
            cx, cy, cz = base_pos[0] + off, base_pos[1] + bh * 0.5, base_pos[2]
            sz = (bt, bh, bd)
        objs.append(bk.add_box(f"{name}_b{i}", (cx, cy, cz), sz, mat_spines, bevel=0.002, uv_scale=2.2))
    return bk.join_objects_into(name, objs)


def build_brass_telescope(name: str, base_pos, aim_yaw: float, aim_pitch: float, mats: dict):
    """Antique brass refracting telescope mounted on a splayed 3-leg mahogany tripod."""
    objs = []
    # 3 splayed mahogany tripod legs meeting at yoke hub (Y = 0.68m above base_pos)
    hub_y = 0.66
    for i in range(3):
        ang = aim_yaw + math.radians(i * 120 + 25)
        fx = math.cos(ang) * 0.24
        fz = math.sin(ang) * 0.24
        hx = math.cos(ang) * 0.032
        hz = math.sin(ang) * 0.032
        objs.append(add_tube_path(
            f"{name}_leg_{i}",
            [(base_pos[0] + fx, base_pos[1] + 0.01, base_pos[2] + fz),
             (base_pos[0] + hx, base_pos[1] + hub_y, base_pos[2] + hz)],
            0.015, mats["mahogany"], segs=10,
        ))
        # Brass foot ferrule
        objs.append(bk.add_cylinder(
            f"{name}_ferrule_{i}",
            (base_pos[0] + fx, base_pos[1] + 0.025, base_pos[2] + fz),
            0.017, 0.018, 0.05, mats["brass"], segs=10,
        ))
    # Central brass tripod collar & vertical stem + U-yoke
    objs.append(bk.add_cylinder(f"{name}_hub", (base_pos[0], base_pos[1] + hub_y + 0.04, base_pos[2]), 0.042, 0.036, 0.09, mats["brass"], segs=16))
    objs.append(bk.add_cylinder(f"{name}_stem", (base_pos[0], base_pos[1] + hub_y + 0.14, base_pos[2]), 0.016, 0.016, 0.14, mats["brass"], segs=12))

    # Tapered stepped brass optical barrel oriented by aim_yaw & aim_pitch
    pivot = Vector((base_pos[0], base_pos[1] + hub_y + 0.22, base_pos[2]))
    dir_v = Vector((
        math.sin(aim_yaw) * math.cos(aim_pitch),
        math.sin(aim_pitch),
        math.cos(aim_yaw) * math.cos(aim_pitch),
    )).normalized()

    # Build optical tube in 4 stepped draw-tube segments
    segs_spec = [
        (-0.34, -0.18, 0.022, 0.024),  # eyepiece drawtube
        (-0.18, +0.02, 0.034, 0.038),  # rear barrel
        (+0.02, +0.34, 0.042, 0.048),  # main barrel
        (+0.34, +0.44, 0.054, 0.056),  # objective dew shield
    ]
    for si, (t0, t1, r0, r1) in enumerate(segs_spec):
        p0 = pivot + dir_v * t0
        p1 = pivot + dir_v * t1
        objs.append(add_tube_path(
            f"{name}_tube_{si}",
            [(p0.x, p0.y, p0.z), (p1.x, p1.y, p1.z)],
            r0, mats["brass"], segs=16,
            radius_fn=lambda f, a=r0, b=r1: a + (b - a) * f,
        ))
    # Brass mounting rings
    for t_ring in (-0.06, 0.14):
        pr = pivot + dir_v * t_ring
        pr2 = pivot + dir_v * (t_ring + 0.022)
        objs.append(add_tube_path(f"{name}_ring_{t_ring:.2f}", [(pr.x, pr.y, pr.z), (pr2.x, pr2.y, pr2.z)], 0.049, mats["gilt"], segs=16))

    return bk.join_objects_into(name, objs)


def build_antique_globe(name: str, base_pos, radius: float, mats: dict):
    """Antique terrestrial globe in brass meridian ring & carved walnut horizon-ring cradle."""
    objs = []
    r = radius
    # Carved walnut cradle stand (4 turned legs + circular horizon ring)
    ring_y = base_pos[1] + r * 1.45
    objs.append(bk.add_cylinder(f"{name}_base_disc", (base_pos[0], base_pos[1] + 0.025, base_pos[2]), r * 0.85, r * 0.78, 0.05, mats["walnut"], segs=20))
    for i in range(4):
        ang = math.radians(i * 90 + 45)
        lx = base_pos[0] + math.cos(ang) * r * 0.68
        lz = base_pos[2] + math.sin(ang) * r * 0.68
        objs.append(bk.add_cylinder(f"{name}_leg_{i}", (lx, base_pos[1] + r * 0.72, lz), 0.018, 0.022, r * 1.38, mats["walnut"], segs=10))
    # Circular walnut horizon ring around equator
    hor_pts = []
    for k in range(24):
        ang = 2.0 * math.pi * k / 24
        hor_pts.append((base_pos[0] + math.cos(ang) * (r + 0.045), ring_y, base_pos[2] + math.sin(ang) * (r + 0.045)))
    objs.append(add_tube_path(f"{name}_horizon", hor_pts, 0.024, mats["walnut"], segs=10, closed=True))

    # Tilted brass meridian ring
    mer_pts = []
    tilt = math.radians(23.5)
    for k in range(28):
        ang = 2.0 * math.pi * k / 28
        mx = math.cos(ang) * (r + 0.020)
        my = math.sin(ang) * (r + 0.020)
        rx = mx * math.cos(tilt) - my * math.sin(tilt)
        ry = mx * math.sin(tilt) + my * math.cos(tilt)
        mer_pts.append((base_pos[0] + rx, ring_y + ry, base_pos[2]))
    objs.append(add_tube_path(f"{name}_meridian", mer_pts, 0.010, mats["brass"], segs=8, closed=True))

    # Textured parchment terrestrial globe sphere
    objs.append(add_uv_sphere(
        f"{name}_sphere", (base_pos[0], ring_y, base_pos[2]), r, mats["globe_map"],
        segs=24, rings=16, rot_z=tilt, spherical_uv=True,
    ))
    return bk.join_objects_into(name, objs)


def build_armillary_sphere(name: str, base_pos, radius: float, mats: dict):
    """Ornamental tabletop antique brass armillary sphere on turned brass pedestal."""
    objs = []
    r = radius
    cy = base_pos[1] + 0.14 + r
    # Turned brass pedestal
    prof = [(0.068, 0.0), (0.062, 0.02), (0.024, 0.048), (0.016, 0.09), (0.026, 0.125), (0.018, 0.145)]
    objs.append(bk.add_lathe(f"{name}_ped", base_pos, prof, mats["brass"], segs=16, smooth=True))
    # 4 intersecting brass celestial rings
    for ri, (rx_a, ry_a, rz_a) in enumerate(((0.0, 0.0, 0.0), (0.0, 0.78, 0.0), (0.0, -0.78, 0.0), (1.18, 0.0, 0.38))):
        pts = []
        mat_r = Matrix.Rotation(ry_a, 3, "Y") @ Matrix.Rotation(rx_a, 3, "X") @ Matrix.Rotation(rz_a, 3, "Z")
        for k in range(24):
            ang = 2.0 * math.pi * k / 24
            v = mat_r @ Vector((math.cos(ang) * r, math.sin(ang) * r, 0.0))
            pts.append((base_pos[0] + v.x, cy + v.y, base_pos[2] + v.z))
        objs.append(add_tube_path(f"{name}_ring_{ri}", pts, 0.0055, mats["gilt"], segs=8, closed=True))
    # Central brass earth sphere & diagonal arrow axis
    objs.append(add_uv_sphere(f"{name}_core", (base_pos[0], cy, base_pos[2]), r * 0.24, mats["brass"], segs=12, rings=8))
    objs.append(add_tube_path(
        f"{name}_arrow",
        [(base_pos[0] - r * 1.15, cy - r * 0.75, base_pos[2]),
         (base_pos[0] + r * 1.15, cy + r * 0.75, base_pos[2])],
        0.004, mats["brass"], segs=8,
    ))
    return bk.join_objects_into(name, objs)


def build_hero_gramophone(name: str, base_pos, yaw: float, mats: dict):
    """Hero vintage brass-horn gramophone: carved mahogany box, platter, curved tone arm,
    and genuinely lathed wide scalloped tarnished-brass morning-glory horn!"""
    objs = []
    # 1. Stepped molded mahogany base plinth & carved cabinet box (local coords centered at 0,0,0)
    objs.append(bk.add_box(f"{name}_plinth_bot", (0.0, 0.018, 0.0), (0.40, 0.036, 0.40), mats["mahogany"], bevel=0.006))
    objs.append(bk.add_box(f"{name}_plinth_mid", (0.0, 0.044, 0.0), (0.36, 0.022, 0.36), mats["mahogany"], bevel=0.004))
    objs.append(bk.add_box(f"{name}_box", (0.0, 0.125, 0.0), (0.33, 0.145, 0.33), mats["mahogany"], bevel=0.005))
    # Turned mahogany corner pilasters
    for sx in (-0.158, 0.158):
        for sz in (-0.158, 0.158):
            objs.append(bk.add_cylinder(f"{name}_pil_{sx:.2f}_{sz:.2f}", (sx, 0.125, sz), 0.015, 0.015, 0.145, mats["walnut"], segs=10))
    # Top cornice lid + brass brand escutcheon plate on front (+Z)
    objs.append(bk.add_box(f"{name}_lid", (0.0, 0.208, 0.0), (0.37, 0.024, 0.37), mats["mahogany"], bevel=0.005))
    objs.append(bk.add_box(f"{name}_badge", (0.0, 0.125, 0.168), (0.068, 0.046, 0.006), mats["gilt"], bevel=0.002))
    # Hand-crank handle on right side (+X)
    objs.append(add_tube_path(
        f"{name}_crank",
        [(0.165, 0.12, 0.0), (0.225, 0.12, 0.0), (0.225, 0.065, 0.03), (0.275, 0.065, 0.03)],
        0.006, mats["brass"], segs=8,
    ))
    objs.append(bk.add_cylinder(f"{name}_crank_grip", (0.268, 0.065, 0.03), 0.011, 0.009, 0.042, mats["walnut"], segs=10, axis="X"))

    # 2. Brass turntable platter, black vinyl record & gold label
    objs.append(bk.add_cylinder(f"{name}_platter", (0.0, 0.228, 0.0), 0.152, 0.152, 0.018, mats["brass"], segs=28))
    objs.append(bk.add_cylinder(f"{name}_vinyl", (0.0, 0.240, 0.0), 0.145, 0.145, 0.006, mats["vinyl_black"], segs=28))
    objs.append(bk.add_cylinder(f"{name}_label", (0.0, 0.244, 0.0), 0.044, 0.044, 0.003, mats["gilt"], segs=20))
    objs.append(bk.add_cylinder(f"{name}_spindle", (0.0, 0.254, 0.0), 0.005, 0.004, 0.022, mats["brass"], segs=10))

    # 3. Cast-brass rear support bracket, curved S-tonearm & circular soundbox reproducer
    objs.append(add_tube_path(
        f"{name}_bracket",
        [(-0.15, 0.215, -0.13), (-0.175, 0.28, -0.15), (-0.14, 0.37, -0.12)],
        0.014, mats["dark_bronze"], segs=10,
    ))
    objs.append(add_tube_path(
        f"{name}_tonearm",
        [(-0.14, 0.365, -0.12), (-0.11, 0.30, -0.05), (-0.06, 0.285, 0.02), (-0.01, 0.270, 0.07)],
        0.012, mats["brass"], segs=10,
        radius_fn=lambda f: 0.017 - 0.007 * f,
    ))
    objs.append(bk.add_cylinder(f"{name}_reproducer", (0.005, 0.268, 0.082), 0.028, 0.028, 0.016, mats["brass"], segs=16, axis="Z"))

    # 4. Genuinely sculpted wide scalloped flared antique brass horn (morning-glory bell!)
    # Build as a custom fluted thin-walled shell along a gently curving axis pointing +Z & upward
    bm = bmesh.new()
    n_len = 16
    n_ang = 32  # 8 scalloped petals (4 verts per petal)
    outer_rings = []
    inner_rings = []
    wall_t = 0.006

    # Throat starts at (-0.14, 0.37, -0.12) and opens gracefully forward-right-upward
    horn_origin = Vector((-0.14, 0.37, -0.12))
    horn_dir = Vector((0.56, 0.44, 0.70)).normalized()
    horn_up = Vector((0.0, 1.0, 0.0))
    horn_right = horn_dir.cross(horn_up).normalized()
    horn_up2 = horn_right.cross(horn_dir).normalized()
    horn_len = 0.54

    for k in range(n_len):
        t = k / float(n_len - 1)
        # Exponential acoustic flare from 0.022m throat to 0.205m sculpted morning-glory bell
        r_base = 0.022 + 0.030 * t + 0.155 * (t ** 2.65)
        dist = t * horn_len
        droop = -0.024 * math.sin(t * math.pi)
        c_gltf = horn_origin + horn_dir * dist + horn_up2 * droop

        r_out_ring = []
        r_in_ring = []
        scallop_amp = 0.014 * (t ** 1.6)
        lip_ext = 0.010 if k == n_len - 1 else 0.0
        for i in range(n_ang):
            ang = 2.0 * math.pi * i / n_ang
            lobe = abs(math.cos(ang * 4.0))
            rad = r_base + scallop_amp * lobe + lip_ext
            rim_wave = 0.012 * (t ** 3.0) * lobe
            radial_vec = horn_right * math.cos(ang) + horn_up2 * math.sin(ang)
            p_out = c_gltf + radial_vec * rad + horn_dir * rim_wave
            p_in = c_gltf + radial_vec * max(0.008, rad - wall_t) + horn_dir * rim_wave
            r_out_ring.append(bm.verts.new(bk.to_b(p_out.x, p_out.y, p_out.z)))
            r_in_ring.append(bm.verts.new(bk.to_b(p_in.x, p_in.y, p_in.z)))
        outer_rings.append(r_out_ring)
        inner_rings.append(r_in_ring)

    # Outer & inner walls
    for k in range(n_len - 1):
        for i in range(n_ang):
            ni = (i + 1) % n_ang
            bm.faces.new((outer_rings[k][i], outer_rings[k][ni], outer_rings[k + 1][ni], outer_rings[k + 1][i]))
            bm.faces.new((inner_rings[k][ni], inner_rings[k][i], inner_rings[k + 1][i], inner_rings[k + 1][ni]))
    # Connect rim & throat caps cleanly
    for i in range(n_ang):
        ni = (i + 1) % n_ang
        bm.faces.new((outer_rings[-1][i], outer_rings[-1][ni], inner_rings[-1][ni], inner_rings[-1][i]))
        bm.faces.new((inner_rings[0][i], inner_rings[0][ni], outer_rings[0][ni], outer_rings[0][i]))

    objs.append(bk.finalize_mesh(f"{name}_horn", bm, mats["brass"], smooth=True, uv_scale=2.2))

    # Join all gramophone pieces & place at world position with yaw rotation
    merged = bk.join_objects_into(name, objs)
    bm2 = bmesh.new()
    bm2.from_mesh(merged.data)
    if yaw:
        bmesh.ops.transform(bm2, matrix=Matrix.Rotation(yaw, 4, "Z"), verts=bm2.verts)
    bmesh.ops.translate(bm2, vec=bk.to_b(*base_pos), verts=bm2.verts)
    bm2.to_mesh(merged.data)
    bm2.free()
    return merged


def build_bankers_lamp(name: str, base_pos, yaw: float, mats: dict):
    """Iconic vintage brass & glowing emerald-green glass banker's lamp (`emissive_banker_lamp`)."""
    objs = []
    # Weighted stepped brass base
    prof = [(0.088, 0.0), (0.086, 0.016), (0.072, 0.032), (0.056, 0.048), (0.022, 0.068), (0.014, 0.088)]
    objs.append(bk.add_lathe(f"{name}_base", (0.0, 0.0, 0.0), prof, mats["brass"], segs=20, smooth=True))
    # Gracefully curved brass gooseneck/stem
    objs.append(add_tube_path(
        f"{name}_stem",
        [(0.0, 0.08, 0.0), (0.0, 0.19, -0.025), (0.0, 0.30, -0.042), (0.0, 0.37, -0.015), (0.0, 0.38, 0.015)],
        0.011, mats["brass"], segs=10,
    ))
    # Brass yoke crossbar & end pivot caps
    objs.append(bk.add_cylinder(f"{name}_yoke", (0.0, 0.365, 0.015), 0.009, 0.009, 0.255, mats["brass"], segs=10, axis="X"))
    for sx in (-0.128, 0.128):
        objs.append(bk.add_cylinder(f"{name}_cap_{sx:.2f}", (sx, 0.365, 0.015), 0.016, 0.012, 0.020, mats["gilt"], segs=12, axis="X"))
    # Brass pull-chain
    objs.append(bk.add_cylinder(f"{name}_chain", (0.025, 0.285, 0.005), 0.0025, 0.0025, 0.12, mats["gilt"], segs=6))
    objs.append(add_uv_sphere(f"{name}_acorn", (0.025, 0.222, 0.005), 0.009, mats["gilt"], segs=8, rings=6))

    # Arched cased emerald-green glass shade (`emissive_banker_lamp`)
    # Extrude curved trough profile along X
    shade_pts = []
    for k in range(13):
        ang = math.radians(-18 + k * (216 / 12.0))
        sz = 0.015 + math.cos(ang) * 0.082
        sy = 0.352 + math.sin(ang) * 0.064
        shade_pts.append((sz, sy))
    for k in range(12, -1, -1):
        ang = math.radians(-18 + k * (216 / 12.0))
        sz = 0.015 + math.cos(ang) * 0.072
        sy = 0.352 + math.sin(ang) * 0.054
        shade_pts.append((sz, sy))
    hood_obj = bk.add_extruded_profile(
        f"{name}_emerald_hood", shade_pts, 0.245, (0.0, 0.0, 0.0),
        mats["emissive_banker_lamp"], plane="YZ", bevel=0.004, smooth=True,
    )
    bm_h = bmesh.new()
    bm_h.from_mesh(hood_obj.data)
    bk.box_project_uvs(bm_h, fit_01=True)
    bm_h.to_mesh(hood_obj.data)
    bm_h.free()
    objs.append(hood_obj)

    merged = bk.join_objects_into(name, objs)
    bm = bmesh.new()
    bm.from_mesh(merged.data)
    if yaw:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(yaw, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*base_pos), verts=bm.verts)
    bm.to_mesh(merged.data)
    bm.free()
    return merged


def build_vintage_cash_register(name: str, base_pos, yaw: float, mats: dict):
    """Ornate embossed brass Victorian National Cash Register."""
    objs = []
    # Lower walnut & brass cash drawer plinth
    objs.append(bk.add_box(f"{name}_drawer_base", (0.0, 0.055, 0.0), (0.44, 0.11, 0.38), mats["walnut"], bevel=0.005))
    objs.append(bk.add_box(f"{name}_drawer_face", (0.0, 0.055, 0.192), (0.38, 0.082, 0.016), mats["brass_embossed"], bevel=0.004))
    objs.append(bk.add_cylinder(f"{name}_drawer_pull", (0.0, 0.055, 0.208), 0.010, 0.010, 0.09, mats["gilt"], segs=10, axis="X"))

    # Embossed stepped Victorian brass register body (profile in YZ plane extruded along X)
    prof_yz = [
        (-0.17, 0.11), (0.17, 0.11),
        (0.17, 0.16), (0.11, 0.28),
        (0.08, 0.34), (0.08, 0.45),
        (-0.15, 0.45), (-0.17, 0.36),
    ]
    objs.append(bk.add_extruded_profile(
        f"{name}_body", prof_yz, 0.39, (0.0, 0.0, 0.0),
        mats["brass_embossed"], plane="YZ", bevel=0.008, smooth=False, uv_scale=2.4,
    ))
    # Ornate top marquee cornice & price-flag window
    objs.append(bk.add_box(f"{name}_crown", (0.0, 0.468, -0.035), (0.41, 0.036, 0.25), mats["gilt"], bevel=0.006))
    objs.append(bk.add_box(f"{name}_window_frame", (0.0, 0.395, 0.082), (0.28, 0.085, 0.018), mats["brass"], bevel=0.004))
    objs.append(bk.add_box(f"{name}_window_plate", (0.0, 0.395, 0.090), (0.24, 0.058, 0.008), mats["wax_ivory"]))
    # Marble coin slab on front ledge
    objs.append(bk.add_box(f"{name}_coin_slab", (0.0, 0.122, 0.145), (0.36, 0.018, 0.075), mats["wax_ivory"], bevel=0.003))
    # 3 rows of brass & ivory register keys
    for row in range(3):
        ky = 0.175 + row * 0.038
        kz = 0.135 - row * 0.022
        for col in range(7):
            kx = -0.135 + col * 0.045
            objs.append(bk.add_cylinder(f"{name}_k_{row}_{col}", (kx, ky, kz), 0.012, 0.012, 0.016, mats["wax_ivory"], segs=8))
    # Side brass crank handle
    objs.append(add_tube_path(
        f"{name}_crank",
        [(0.195, 0.24, -0.02), (0.245, 0.24, -0.02), (0.245, 0.34, 0.02), (0.285, 0.34, 0.02)],
        0.008, mats["gilt"], segs=8,
    ))

    merged = bk.join_objects_into(name, objs)
    bm = bmesh.new()
    bm.from_mesh(merged.data)
    if yaw:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(yaw, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*base_pos), verts=bm.verts)
    bm.to_mesh(merged.data)
    bm.free()
    return merged


def build_chandelier(name: str, ceil_y: float, center_xz: tuple[float, float], mats: dict, parent=None, drop: float = 0.86):
    """Ornate Victorian aged-brass 5-globe chandelier hanging from coffered ceiling (`roof_ceiling_group`)."""
    cx, cz = center_xz
    objs = []
    # Ceiling canopy rose & chain drop rod
    objs.append(bk.add_lathe(
        f"{name}_canopy", (cx, ceil_y - 0.06, cz),
        [(0.022, 0.0), (0.055, 0.025), (0.095, 0.055), (0.105, 0.06)],
        mats["brass"], segs=18, smooth=True,
    ))
    hub_y = ceil_y - drop
    objs.append(bk.add_cylinder(f"{name}_rod", (cx, (ceil_y - 0.05 + hub_y + 0.14) * 0.5, cz), 0.012, 0.012, ceil_y - hub_y - 0.18, mats["brass"], segs=10))
    # Turned central brass baluster body & lower drop finial
    bal_prof = [
        (0.006, -0.14), (0.026, -0.10), (0.016, -0.06), (0.068, -0.01),
        (0.076, 0.03), (0.044, 0.08), (0.028, 0.13), (0.042, 0.18), (0.016, 0.22),
    ]
    objs.append(bk.add_lathe(f"{name}_hub", (cx, hub_y, cz), bal_prof, mats["brass"], segs=18, smooth=True))

    # 5 graceful S-curved scrolled brass arms + bobeche cups + warm glowing frosted globes
    for i in range(5):
        ang = math.radians(i * 72 + 18)
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (cx + ca * 0.065, hub_y + 0.01, cz + sa * 0.065),
            (cx + ca * 0.16, hub_y - 0.07, cz + sa * 0.16),
            (cx + ca * 0.28, hub_y - 0.05, cz + sa * 0.28),
            (cx + ca * 0.36, hub_y + 0.04, cz + sa * 0.36),
            (cx + ca * 0.38, hub_y + 0.10, cz + sa * 0.38),
        ]
        objs.append(add_tube_path(f"{name}_arm_{i}", pts, 0.010, mats["brass"], segs=8))
        # Subtle scroll curl beneath arm
        curl = [
            (cx + ca * 0.14, hub_y - 0.06, cz + sa * 0.14),
            (cx + ca * 0.20, hub_y - 0.11, cz + sa * 0.20),
            (cx + ca * 0.25, hub_y - 0.08, cz + sa * 0.25),
        ]
        objs.append(add_tube_path(f"{name}_scroll_{i}", curl, 0.006, mats["gilt"], segs=6))
        gx, gz = cx + ca * 0.38, cz + sa * 0.38
        # Brass bobeche dish & socket
        objs.append(bk.add_lathe(
            f"{name}_cup_{i}", (gx, hub_y + 0.09, gz),
            [(0.014, 0.0), (0.048, 0.018), (0.056, 0.024), (0.026, 0.032)],
            mats["gilt"], segs=14, smooth=True,
        ))
        # Glowing warm frosted glass globe (`emissive_chandelier_warm`)
        objs.append(add_uv_sphere(
            f"{name}_globe_{i}", (gx, hub_y + 0.185, gz), 0.084,
            mats["emissive_chandelier_warm"], segs=16, rings=10, scale_xyz=(1.0, 1.06, 1.0),
        ))

    return bk.join_objects_into(name, objs, parent=parent)


def build_wingback_armchair(name: str, pos_xz: tuple[float, float], yaw: float, mats: dict, parent=None):
    """Standalone named vintage tufted dark-brown leather wingback armchair.
    Seat top STRICTLY at Y = 0.46m! Sculpted cabriole legs, wingback side ears, rolled armrests."""
    objs = []
    # 1. 4 sculpted Queen Anne dark walnut cabriole legs (Y = 0.0 .. 0.23m)
    for sx, sz in ((-0.33, 0.31), (0.33, 0.31), (-0.31, -0.32), (0.31, -0.32)):
        pts = [
            (sx * 1.05, 0.01, sz * 1.04),
            (sx * 1.02, 0.07, sz * 1.02),
            (sx * 1.07, 0.16, sz * 1.05),
            (sx * 0.98, 0.24, sz * 0.98),
        ]
        objs.append(add_tube_path(
            f"{name}_leg_{sx:.2f}_{sz:.2f}", pts, 0.024, mats["walnut"], segs=10,
            radius_fn=lambda f: 0.018 + 0.015 * math.sin(f * math.pi * 0.85),
        ))

    # 2. Lower upholstered apron deck (Y = 0.21 .. 0.33m) & plump beveled seat cushion (seat top STRICTLY Y = 0.46m!)
    objs.append(bk.add_box(f"{name}_apron", (0.0, 0.27, -0.01), (0.74, 0.12, 0.72), mats["leather_smooth"], bevel=0.016, bevel_segs=2, smooth=True))
    # Seat cushion: center Y = 0.395, height = 0.13 -> top strictly at Y = 0.460m!
    objs.append(bk.add_box(f"{name}_seat_cushion", (0.0, 0.395, 0.05), (0.56, 0.13, 0.62), mats["leather_smooth"], bevel=0.032, bevel_segs=3, smooth=True))

    # 3. High diamond-tufted gently reclined leather backrest (Y = 0.40 .. 1.14m)
    objs.append(bk.add_box(
        f"{name}_back_main", (0.0, 0.79, -0.28), (0.64, 0.74, 0.18),
        mats["leather_tufted"], rot_x=-0.12, bevel=0.042, bevel_segs=3, smooth=True, uv_scale=1.35,
    ))
    # Arched crest roll along top of backrest
    objs.append(add_tube_path(
        f"{name}_crest_roll",
        [(-0.30, 1.11, -0.33), (-0.16, 1.155, -0.34), (0.0, 1.17, -0.34), (0.16, 1.155, -0.34), (0.30, 1.11, -0.33)],
        0.058, mats["leather_smooth"], segs=12,
    ))

    # 4. Sculpted wingback side ears flanking headrest (`add_extruded_profile` S-curve in YZ plane!)
    wing_pts = [
        (-0.34, 0.60), (-0.37, 1.10), (-0.18, 1.12), (-0.08, 1.00),
        (-0.04, 0.85), (-0.09, 0.68), (-0.14, 0.58),
    ]
    for side, sgn in (("l", -1.0), ("r", 1.0)):
        objs.append(bk.add_extruded_profile(
            f"{name}_wing_{side}", wing_pts, 0.092, (sgn * 0.305, 0.0, 0.0),
            mats["leather_smooth"], plane="YZ", bevel=0.024, smooth=True,
        ))
        # Lower side cheek & plump rolled armrest (Y = 0.33 .. 0.64m)
        objs.append(bk.add_box(
            f"{name}_arm_wall_{side}", (sgn * 0.34, 0.46, 0.01), (0.13, 0.28, 0.64),
            mats["leather_smooth"], bevel=0.024, bevel_segs=2, smooth=True,
        ))
        objs.append(add_tube_path(
            f"{name}_arm_roll_{side}",
            [(sgn * 0.36, 0.62, -0.26), (sgn * 0.37, 0.61, 0.04), (sgn * 0.39, 0.60, 0.30)],
            0.068, mats["leather_smooth"], segs=12,
        ))
        # Subtle brass nailhead studs along front arm scroll
        for si in range(5):
            ang = math.radians(-50 + si * 32)
            objs.append(add_uv_sphere(
                f"{name}_stud_{side}_{si}",
                (sgn * (0.39 + math.cos(ang) * 0.052), 0.60 + math.sin(ang) * 0.052, 0.355),
                0.007, mats["gilt"], segs=6, rings=4,
            ))

    merged = bk.join_objects_into(name, objs, parent=parent)
    bm = bmesh.new()
    bm.from_mesh(merged.data)
    if yaw:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(yaw, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(pos_xz[0], 0.0, pos_xz[1]), verts=bm.verts)
    bm.to_mesh(merged.data)
    bm.free()
    return merged


def build_reading_stool(name: str, pos_xz: tuple[float, float], yaw: float, mats: dict, parent=None):
    """Standalone named compact antique upholstered reading stool (`chair_stool_reading`, seat top Y = 0.46m)."""
    objs = []
    # 4 turned dark walnut legs (Y = 0.0 .. 0.36m)
    for sx in (-0.20, 0.20):
        for sz in (-0.16, 0.16):
            prof = [(0.015, 0.0), (0.022, 0.08), (0.016, 0.18), (0.026, 0.28), (0.024, 0.36)]
            objs.append(bk.add_lathe(f"{name}_leg_{sx:.2f}_{sz:.2f}", (sx, 0.0, sz), prof, mats["walnut"], segs=12, smooth=True))
    # H-stretcher & carved walnut apron frame
    objs.append(bk.add_cylinder(f"{name}_str_l", (-0.20, 0.13, 0.0), 0.011, 0.011, 0.32, mats["walnut"], segs=8, axis="Z"))
    objs.append(bk.add_cylinder(f"{name}_str_r", (0.20, 0.13, 0.0), 0.011, 0.011, 0.32, mats["walnut"], segs=8, axis="Z"))
    objs.append(bk.add_cylinder(f"{name}_str_c", (0.0, 0.13, 0.0), 0.012, 0.012, 0.40, mats["walnut"], segs=8, axis="X"))
    objs.append(bk.add_box(f"{name}_apron", (0.0, 0.34, 0.0), (0.46, 0.072, 0.38), mats["walnut"], bevel=0.006))
    # Plump emerald-velvet upholstered seat cushion (center Y = 0.415, height = 0.09 -> top STRICTLY Y = 0.460m!)
    objs.append(bk.add_box(f"{name}_cushion", (0.0, 0.415, 0.0), (0.48, 0.09, 0.40), mats["velvet_emerald"], bevel=0.028, bevel_segs=3, smooth=True))
    # Corner brass upholstery tacks
    for sx in (-0.22, 0.0, 0.22):
        for sz in (-0.192, 0.192):
            objs.append(add_uv_sphere(f"{name}_tack_{sx:.2f}_{sz:.2f}", (sx, 0.376, sz), 0.006, mats["gilt"], segs=6, rings=4))

    merged = bk.join_objects_into(name, objs, parent=parent)
    bm = bmesh.new()
    bm.from_mesh(merged.data)
    if yaw:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(yaw, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(pos_xz[0], 0.0, pos_xz[1]), verts=bm.verts)
    bm.to_mesh(merged.data)
    bm.free()
    return merged


def build_pleated_table_lamp(name: str, base_pos, mats: dict):
    """Vintage turned brass & ceramic urn table lamp with glowing pleated linen shade (`emissive_table_lamp`)."""
    objs = []
    # Ornate lathed antique brass & porcelain urn base
    prof = [
        (0.076, 0.0), (0.072, 0.022), (0.044, 0.050), (0.056, 0.088),
        (0.082, 0.155), (0.076, 0.220), (0.040, 0.265), (0.024, 0.305), (0.016, 0.355),
    ]
    objs.append(bk.add_lathe(f"{name}_urn", base_pos, prof, mats["brass"], segs=20, smooth=True))
    # Fluted / pleated glowing warm shade (`emissive_table_lamp`) with clean cylindrical UVs!
    bm = bmesh.new()
    n_pleats = 28
    n_pts = n_pleats * 2
    r_bot, r_top = 0.175, 0.098
    y_bot, y_top = base_pos[1] + 0.31, base_pos[1] + 0.56
    bot_ring, top_ring = [], []
    for i in range(n_pts):
        ang = 2.0 * math.pi * i / n_pts
        rib = 1.0 + (0.045 if i % 2 == 0 else -0.045)
        bot_ring.append(bm.verts.new(bk.to_b(base_pos[0] + math.cos(ang) * r_bot * rib, y_bot, base_pos[2] + math.sin(ang) * r_bot * rib)))
        top_ring.append(bm.verts.new(bk.to_b(base_pos[0] + math.cos(ang) * r_top * rib, y_top, base_pos[2] + math.sin(ang) * r_top * rib)))
    uv_layer = bm.loops.layers.uv.verify()
    for i in range(n_pts):
        ni = (i + 1) % n_pts
        f = bm.faces.new((bot_ring[i], bot_ring[ni], top_ring[ni], top_ring[i]))
        u0, u1 = i / float(n_pts), (i + 1) / float(n_pts)
        for loop, uv in zip(f.loops, [(u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0)]):
            loop[uv_layer].uv = uv
    objs.append(bk.finalize_mesh(f"{name}_shade", bm, mats["emissive_table_lamp"], smooth=False, recalc_uvs=False))
    # Top & bottom brass shade trim rings + finial
    objs.append(bk.add_cylinder(f"{name}_top_ring", (base_pos[0], y_top + 0.004, base_pos[2]), r_top + 0.006, r_top + 0.006, 0.010, mats["gilt"], segs=20))
    objs.append(bk.add_cylinder(f"{name}_finial", (base_pos[0], y_top + 0.028, base_pos[2]), 0.014, 0.004, 0.042, mats["gilt"], segs=10))
    return bk.join_objects_into(name, objs)


def build_hanging_wall_clock(name: str, wall_x: float, cy: float, cz: float, style: str, mats: dict):
    """Antique hanging walnut pendulum wall clock mounted on right wall (+X, facing -X)."""
    objs = []
    if style == "regulator":
        # Vienna regulator dark walnut rectangular glazed wall clock
        objs.append(bk.add_box(f"{name}_back", (wall_x - 0.075, cy, cz), (0.14, 0.72, 0.34), mats["walnut"], bevel=0.006))
        objs.append(bk.add_box(f"{name}_crown", (wall_x - 0.085, cy + 0.40, cz), (0.16, 0.07, 0.40), mats["walnut"], bevel=0.008))
        objs.append(bk.add_box(f"{name}_arch", (wall_x - 0.080, cy + 0.46, cz), (0.13, 0.09, 0.24), mats["walnut"], bevel=0.008))
        objs.append(bk.add_box(f"{name}_base", (wall_x - 0.085, cy - 0.39, cz), (0.16, 0.06, 0.38), mats["walnut"], bevel=0.006))
        # Centered Roman ivory dial + brass bezel
        objs.append(bk.add_cylinder(f"{name}_bezel", (wall_x - 0.148, cy + 0.16, cz), 0.115, 0.115, 0.022, mats["brass"], segs=20, axis="X"))
        objs.append(add_clock_dial_disc(f"{name}_dial", (wall_x - 0.157, cy + 0.16, cz), 0.098, mats["clock_dial"], facing="-X", thickness=0.006, segs=20))
        # Pendulum recess + brass rod & bob
        objs.append(bk.add_box(f"{name}_pend_bg", (wall_x - 0.146, cy - 0.16, cz), (0.010, 0.34, 0.20), mats["dark_bronze"]))
        objs.append(bk.add_cylinder(f"{name}_pend_rod", (wall_x - 0.154, cy - 0.12, cz), 0.005, 0.005, 0.24, mats["brass"], segs=8))
        objs.append(bk.add_cylinder(f"{name}_pend_bob", (wall_x - 0.155, cy - 0.25, cz), 0.044, 0.044, 0.014, mats["gilt"], segs=16, axis="X"))
    else:
        # Victorian banjo / drop-dial hanging wall clock
        objs.append(bk.add_cylinder(f"{name}_head", (wall_x - 0.065, cy - 0.06, cz), 0.155, 0.155, 0.12, mats["walnut"], segs=20, axis="X"))
        objs.append(bk.add_box(f"{name}_neck", (wall_x - 0.055, cy + 0.24, cz), (0.10, 0.44, 0.13), mats["walnut"], bevel=0.006))
        objs.append(bk.add_cylinder(f"{name}_top_cap", (wall_x - 0.058, cy + 0.47, cz), 0.082, 0.082, 0.11, mats["walnut"], segs=16, axis="X"))
        objs.append(bk.add_cylinder(f"{name}_bot_drop", (wall_x - 0.058, cy - 0.27, cz), 0.072, 0.072, 0.10, mats["walnut"], segs=16, axis="X"))
        objs.append(bk.add_cylinder(f"{name}_bezel", (wall_x - 0.128, cy - 0.06, cz), 0.132, 0.132, 0.020, mats["brass"], segs=20, axis="X"))
        objs.append(add_clock_dial_disc(f"{name}_dial", (wall_x - 0.136, cy - 0.06, cz), 0.115, mats["clock_dial"], facing="-X", thickness=0.006, segs=20))
        objs.append(bk.add_cylinder(f"{name}_bob", (wall_x - 0.112, cy - 0.27, cz), 0.036, 0.036, 0.014, mats["gilt"], segs=14, axis="X"))
    return bk.join_objects_into(name, objs)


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
    """Triangulate any >4-gon faces across all meshes so Blender MikkTSpace tangents emit 0 warnings."""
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


# =============================================================================
# PART 3: MAIN ANTIQUE SHOP ASSEMBLY
# =============================================================================

def build_antique_shop():
    tex_dir = os.path.join(REPO_ROOT, "build_tmp", "antique_shop", "textures")
    glb_path = os.path.join(REPO_ROOT, "public", "worlds", "assets", "shops", "mod_antique_shop.glb")

    # Step 1: Generate all procedural PBR textures via system Python 3.10+
    tex_py = _find_tex_python()
    subprocess.run([tex_py, os.path.abspath(__file__), "--gen-textures", tex_dir], check=True)

    # Step 2: Reset Blender scene
    bk.reset_scene()
    root = bk.make_empty_group("shop_antique_shop_root")

    # Step 3: Build ALL materials (100% PBR wired + protected glass & emissive names)
    mats = {
        "brick_ext": bk.make_pbr_mat("mat_brick_ext", tex_dir, "brick_ext", uv_scale=(1.0, 1.0), normal_strength=1.20),
        "plaster": bk.make_pbr_mat("mat_plaster_antique", tex_dir, "plaster_antique", uv_scale=(1.0, 1.0), normal_strength=0.75),
        "walnut": bk.make_pbr_mat("mat_wood_walnut_dark", tex_dir, "wood_walnut_dark", uv_scale=(1.0, 1.0), normal_strength=0.42, clearcoat=0.18),
        "mahogany": bk.make_pbr_mat("mat_wood_mahogany", tex_dir, "wood_mahogany", uv_scale=(1.0, 1.0), normal_strength=0.40, clearcoat=0.26),
        "floor_oak": bk.make_pbr_mat("mat_floor_oak_aged", tex_dir, "floor_oak_aged", uv_scale=(1.0, 1.0), normal_strength=0.62, clearcoat=0.06),
        "persian_rug": bk.make_pbr_mat("mat_persian_rug", tex_dir, "persian_rug", uv_scale=(1.0, 1.0), normal_strength=0.82),
        "rug_fringe": bk.make_pbr_mat("mat_rug_fringe", tex_dir, "rug_fringe", uv_scale=(1.0, 1.0), normal_strength=0.75),
        "leather_tufted": bk.make_pbr_mat("mat_leather_tufted_dark", tex_dir, "leather_tufted_dark", uv_scale=(1.0, 1.0), normal_strength=1.30, clearcoat=0.08),
        "leather_smooth": bk.make_pbr_mat("mat_leather_smooth_dark", tex_dir, "leather_smooth_dark", uv_scale=(1.0, 1.0), normal_strength=0.58, clearcoat=0.08),
        "brass": bk.make_pbr_mat("mat_metal_brass_aged", tex_dir, "metal_brass_aged", uv_scale=(1.0, 1.0), normal_strength=0.45),
        "brass_embossed": bk.make_pbr_mat("mat_metal_brass_embossed", tex_dir, "metal_brass_embossed", uv_scale=(1.0, 1.0), normal_strength=1.20),
        "gilt": bk.make_pbr_mat("mat_metal_gilt_gold", tex_dir, "metal_gilt_gold", uv_scale=(1.0, 1.0), normal_strength=0.42),
        "dark_bronze": bk.make_pbr_mat("mat_metal_dark_bronze", tex_dir, "metal_dark_bronze", uv_scale=(1.0, 1.0), normal_strength=0.48),
        "mirror_silver": bk.make_pbr_mat("mat_mirror_silver", tex_dir, "mirror_silver", uv_scale=(1.0, 1.0), normal_strength=0.20),
        "stone_coping": bk.make_pbr_mat("mat_stone_coping", tex_dir, "stone_coping", uv_scale=(1.0, 1.0), normal_strength=0.85),
        "velvet_emerald": bk.make_pbr_mat("mat_velvet_emerald", tex_dir, "velvet_emerald", uv_scale=(1.0, 1.0), normal_strength=0.85),
        "vinyl_black": bk.make_pbr_mat("mat_vinyl_black", tex_dir, "vinyl_black", uv_scale=(1.0, 1.0), normal_strength=0.40, clearcoat=0.35),
        "wax_ivory": bk.make_pbr_mat("mat_wax_ivory", tex_dir, "wax_ivory", uv_scale=(1.0, 1.0), normal_strength=0.35),
        "porcelain": bk.make_pbr_mat("mat_porcelain_blue_white", tex_dir, "porcelain_blue_white", uv_scale=(1.0, 1.0), normal_strength=0.35, clearcoat=0.78),
        "ceramic_dark": bk.make_pbr_mat("mat_ceramic_antique_dark", tex_dir, "ceramic_antique_dark", uv_scale=(1.0, 1.0), normal_strength=0.50, clearcoat=0.42),
        "clock_dial": bk.make_pbr_mat("mat_clock_dial_ivory", tex_dir, "clock_dial_ivory", uv_scale=(1.0, 1.0), normal_strength=0.30),
        "globe_map": bk.make_pbr_mat("mat_antique_globe_map", tex_dir, "antique_globe_map", uv_scale=(1.0, 1.0), normal_strength=0.35, clearcoat=0.28),
        "book_spines": bk.make_pbr_mat("mat_book_spines_leather", tex_dir, "book_spines_leather", uv_scale=(1.0, 1.0), normal_strength=0.75),
        "oil_landscape": bk.make_pbr_mat("mat_oil_landscape", tex_dir, "oil_landscape", uv_scale=(1.0, 1.0), normal_strength=0.55, clearcoat=0.05),
        "oil_portrait": bk.make_pbr_mat("mat_oil_portrait", tex_dir, "oil_portrait", uv_scale=(1.0, 1.0), normal_strength=0.55, clearcoat=0.06),
        # Protected glass & AgX-calibrated warm antique emissive materials
        "glass_storefront": bk.make_glass_mat("glass_storefront", tint=(0.78, 0.85, 0.88), alpha=0.12, roughness=0.05),
        "glass_display": bk.make_glass_mat("glass_display_case", tint=(0.88, 0.94, 0.95), alpha=0.13, roughness=0.04),
        "light_cove": bk.make_emissive_mat("light_cove", color=(1.0, 0.72, 0.34), strength=2.1),
        "emissive_sign": bk.make_emissive_mat(
            "emissive_sign_antique_shop",
            tex_path=os.path.join(tex_dir, "sign_antique_shop_emissive.png"),
            strength=1.85,
        ),
        "emissive_banker_lamp": bk.make_emissive_mat(
            "emissive_banker_lamp",
            tex_path=os.path.join(tex_dir, "banker_lamp_emerald_emissive.png"),
            strength=1.25,
        ),
        "emissive_chandelier_warm": bk.make_emissive_mat("emissive_chandelier_warm", color=(1.0, 0.74, 0.32), strength=3.5),
        "emissive_table_lamp": bk.make_emissive_mat(
            "emissive_table_lamp",
            tex_path=os.path.join(tex_dir, "table_lamp_shade_emissive.png"),
            strength=1.85,
        ),
        "emissive_candle": bk.make_emissive_mat("emissive_candle_warm", color=(1.0, 0.68, 0.22), strength=5.0),
    }

    # =========================================================================
    # ARCHITECTURAL SHELL (8.5m W x 8.5m D x 3.8m H, wall_t = 0.34m)
    # =========================================================================
    W, D, H = 8.5, 8.5, 3.8
    HW = W * 0.5  # 4.25
    WALL_T = 0.34
    EXT_T = 0.20
    INT_T = WALL_T - EXT_T  # 0.14

    shell_grp = bk.make_empty_group("room_shell", parent=root)
    roof_grp = bk.make_empty_group("roof_ceiling_group", parent=root)

    # 1. Main Aged Dark Wide-Plank Oak Floor (strictly inside exterior walls so floorboards NEVER bleed out!)
    bk.add_box("floor_main", (0.0, -0.06, -D * 0.5 - 0.02), (W - 0.02, 0.12, D - 0.04),
               mats["floor_oak"], parent=shell_grp, uv_scale=0.52)

    # Central Crimson-and-Indigo Persian Rug + knotted cream fringes (centered in open walkway, zero Z-fighting)
    rug_w, rug_d = 2.96, 3.86
    rug_cx, rug_cz = 0.22, -3.96
    rug_objs = [
        bk.add_box("persian_rug_body", (rug_cx, 0.005, rug_cz), (rug_w, 0.010, rug_d), mats["persian_rug"], bevel=0.003, fit_01=True),
        bk.add_box("persian_rug_fringe_f", (rug_cx, 0.0025, rug_cz + rug_d * 0.5 + 0.032), (rug_w - 0.04, 0.005, 0.064), mats["rug_fringe"], uv_scale=4.0),
        bk.add_box("persian_rug_fringe_b", (rug_cx, 0.0025, rug_cz - rug_d * 0.5 - 0.032), (rug_w - 0.04, 0.005, 0.064), mats["rug_fringe"], uv_scale=4.0),
    ]
    bk.join_objects_into("persian_rug_main", rug_objs, parent=shell_grp)

    # Perimeter stone foundation plinth & entrance threshold stone slab
    shell_static = []
    shell_static.append(bk.add_box("foundation_left", (-HW - WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5), (WALL_T + 0.04, 0.12, D + WALL_T), mats["stone_coping"]))
    shell_static.append(bk.add_box("foundation_right", (HW + WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5), (WALL_T + 0.04, 0.12, D + WALL_T), mats["stone_coping"]))
    shell_static.append(bk.add_box("foundation_back", (0.0, -0.06, -D - WALL_T * 0.5), (W + WALL_T * 2.0 + 0.04, 0.12, WALL_T), mats["stone_coping"]))
    shell_static.append(bk.add_box("foundation_front_l", (-2.72, -0.06, -WALL_T * 0.5), (3.80, 0.12, WALL_T + 0.04), mats["stone_coping"]))
    shell_static.append(bk.add_box("foundation_front_r", (2.72, -0.06, -WALL_T * 0.5), (3.80, 0.12, WALL_T + 0.04), mats["stone_coping"]))
    # Limestone entrance threshold slab flush at Y = 0.002m
    shell_static.append(bk.add_box("door_threshold_stone", (0.0, -0.058, -0.14), (1.68, 0.12, 0.36), mats["stone_coping"], bevel=0.006))
    # Exterior low stone base water-table along outer brick side walls
    shell_static.append(bk.add_box("ext_watertable_left", (-HW - WALL_T - 0.015, 0.14, -D * 0.5 - WALL_T * 0.5), (0.04, 0.28, D + WALL_T + 0.02), mats["stone_coping"], bevel=0.006))
    shell_static.append(bk.add_box("ext_watertable_right", (HW + WALL_T + 0.015, 0.14, -D * 0.5 - WALL_T * 0.5), (0.04, 0.28, D + WALL_T + 0.02), mats["stone_coping"], bevel=0.006))

    # 2. Solid Perimeter Walls (ZERO coplanar overlap & ZERO interior corner brick leaks!)
    # Outer dark weathered brick side walls span strictly Z in [-D - INT_T, -EXT_T]
    side_ext_len = D + INT_T - EXT_T
    side_ext_cz = -EXT_T - side_ext_len * 0.5
    shell_static.append(bk.add_box("wall_ext_left", (-HW - INT_T - EXT_T * 0.5, H * 0.5, side_ext_cz),
                                   (EXT_T, H, side_ext_len), mats["brick_ext"], uv_scale=0.76))
    shell_static.append(bk.add_box("wall_ext_right", (HW + INT_T + EXT_T * 0.5, H * 0.5, side_ext_cz),
                                   (EXT_T, H, side_ext_len), mats["brick_ext"], uv_scale=0.76))
    # Back exterior brick spans full width at Z in [-D - WALL_T, -D - INT_T]
    shell_static.append(bk.add_box("wall_ext_back", (0.0, H * 0.5, -D - INT_T - EXT_T * 0.5),
                                   (W + WALL_T * 2.0, H, EXT_T), mats["brick_ext"], uv_scale=0.76))

    # Interior aged antique plaster wall liners — strictly sealing rear corners from Z=-WALL_T to Z=-D!
    int_side_len = D - WALL_T
    int_side_cz = -(D + WALL_T) * 0.5
    shell_static.append(bk.add_box("wall_int_left", (-HW - INT_T * 0.5, H * 0.5, int_side_cz),
                                   (INT_T, H, int_side_len), mats["plaster"], uv_scale=0.38))
    shell_static.append(bk.add_box("wall_int_right", (HW + INT_T * 0.5, H * 0.5, int_side_cz),
                                   (INT_T, H, int_side_len), mats["plaster"], uv_scale=0.38))
    shell_static.append(bk.add_box("wall_int_back", (0.0, H * 0.5, -D - INT_T * 0.5),
                                   (W + INT_T * 2.0 - 0.02, H, INT_T), mats["plaster"], uv_scale=0.38))

    # Interior Dark Walnut Wainscoting (Y = 0..1.08m) along Back, Right, and Front-Left/Rear-Left Walls
    # Right wall wainscoting (Z in [-8.48, -0.35])
    shell_static.append(bk.add_box("wainscot_r_backing", (HW - 0.015, 0.54, -4.415), (0.030, 1.08, 8.13), mats["walnut"], uv_scale=0.75))
    shell_static.append(bk.add_box("wainscot_r_rail", (HW - 0.036, 1.09, -4.415), (0.072, 0.055, 8.15), mats["walnut"], bevel=0.008))
    shell_static.append(bk.add_box("wainscot_r_base", (HW - 0.030, 0.075, -4.415), (0.060, 0.15, 8.15), mats["walnut"], bevel=0.005))
    for wz in (-0.85, -1.75, -2.65, -3.55, -4.45, -5.35, -6.25, -7.15, -8.05):
        shell_static.append(bk.add_box(f"wainscot_r_stile_{wz:.2f}", (HW - 0.036, 0.58, wz), (0.024, 0.88, 0.085), mats["walnut"], bevel=0.004))
    # Back wall wainscoting (X in [-4.24, +4.24], split cleanly around back door at X in [+1.34, +2.42])
    for name_s, x0, x1 in (("back_l", -4.24, 1.34), ("back_r", 2.42, 4.24)):
        span = x1 - x0
        xc = (x0 + x1) * 0.5
        shell_static.append(bk.add_box(f"wainscot_{name_s}_bg", (xc, 0.54, -D + 0.015), (span, 1.08, 0.030), mats["walnut"], uv_scale=0.75))
        shell_static.append(bk.add_box(f"wainscot_{name_s}_rail", (xc, 1.09, -D + 0.036), (span, 0.055, 0.072), mats["walnut"], bevel=0.008))
        shell_static.append(bk.add_box(f"wainscot_{name_s}_base", (xc, 0.075, -D + 0.030), (span, 0.15, 0.060), mats["walnut"], bevel=0.005))
    # Left wall wainscoting (behind rear-left grandfather clock & front-left gap)
    shell_static.append(bk.add_box("wainscot_l_backing", (-HW + 0.015, 0.54, -4.415), (0.030, 1.08, 8.13), mats["walnut"], uv_scale=0.75))
    shell_static.append(bk.add_box("wainscot_l_rail", (-HW + 0.036, 1.09, -4.415), (0.072, 0.055, 8.15), mats["walnut"], bevel=0.008))
    shell_static.append(bk.add_box("wainscot_l_base", (-HW + 0.030, 0.075, -4.415), (0.060, 0.15, 8.15), mats["walnut"], bevel=0.005))

    # 3. Front Storefront Facade (Z = 0 to -0.34m) — Victorian Carved Dark Walnut + Brick Piers
    door_w = 1.48   # >= 1.40m clear walk-in width!
    door_h = 2.32   # >= 2.28m clear walk-in height!
    win_sill = 0.62
    win_top = 2.86
    pier_w = 0.66
    jamb_w = 0.24   # wide carved walnut pilasters flanking the center doorway!

    # Outer brick corner piers (Z = 0 .. -EXT_T) + inner plaster liners (strictly behind outer brick!)
    int_pier_w = pier_w - EXT_T
    shell_static.append(bk.add_box("wall_front_pier_l_ext", (-HW - WALL_T + pier_w * 0.5, H * 0.5, -EXT_T * 0.5),
                                   (pier_w, H, EXT_T), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_front_pier_l_int", (-HW - INT_T + int_pier_w * 0.5, H * 0.5, -EXT_T - INT_T * 0.5),
                                   (int_pier_w, H, INT_T), mats["plaster"], uv_scale=0.40))
    shell_static.append(bk.add_box("wall_front_pier_r_ext", (HW + WALL_T - pier_w * 0.5, H * 0.5, -EXT_T * 0.5),
                                   (pier_w, H, EXT_T), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_front_pier_r_int", (HW + INT_T - int_pier_w * 0.5, H * 0.5, -EXT_T - INT_T * 0.5),
                                   (int_pier_w, H, INT_T), mats["plaster"], uv_scale=0.40))

    # Upper front brick header & inner warm plaster header (Y = 2.86 .. 3.80m)
    hdr_h = H - win_top
    shell_static.append(bk.add_box("wall_front_hdr_ext", (0.0, win_top + hdr_h * 0.5, -EXT_T * 0.5),
                                   (W + WALL_T * 2.0, hdr_h, EXT_T), mats["brick_ext"], uv_scale=0.68))
    shell_static.append(bk.add_box("wall_front_hdr_int", (0.0, win_top + hdr_h * 0.5, -EXT_T - INT_T * 0.5),
                                   (W, hdr_h, INT_T), mats["plaster"], uv_scale=0.40))
    # Interior walnut entablature lintel above front storefront windows & doorway (visible cleanly in Shot 03!)
    shell_static.append(bk.add_box("front_int_walnut_lintel", (0.0, 3.04, -WALL_T - 0.03), (W, 0.36, 0.10), mats["walnut"], bevel=0.008))
    shell_static.append(bk.add_box("front_int_walnut_crown", (0.0, 3.24, -WALL_T - 0.05), (W, 0.08, 0.14), mats["walnut"], bevel=0.008))

    # Carved Dark Walnut Storefront Fascia Board spanning between outer brick piers (Y = 2.88 .. 3.50m)
    fascia_w = (HW + WALL_T - pier_w) * 2.0 + 0.16
    shell_static.append(bk.add_box("front_walnut_fascia", (0.0, 3.19, 0.035), (fascia_w, 0.60, 0.11), mats["walnut"], bevel=0.008))
    shell_static.append(bk.add_box("front_fascia_molding_bot", (0.0, 2.88, 0.068), (fascia_w + 0.08, 0.065, 0.12), mats["walnut"], bevel=0.008))
    # Full-width seamless softly backlit gilded "ANTIQUE SHOP" fascia board (`emissive_sign_antique_shop`)
    add_facing_panel("sign_antique_shop_face", (0.0, 3.19, 0.094), fascia_w - 0.14, 0.56,
                     mats["emissive_sign"], parent=shell_grp, facing="+Z", thickness=0.005)

    # 4 Carved Dark Walnut Storefront Pilasters (2 outer framing brick piers, 2 inner flanking center doorway!)
    pil_outer_x = HW + WALL_T - pier_w - 0.10
    pil_inner_x = door_w * 0.5 + jamb_w * 0.5
    for px in (-pil_outer_x, -pil_inner_x, pil_inner_x, pil_outer_x):
        pw = 0.24
        # Full fluted/paneled walnut pilaster shaft
        shell_static.append(bk.add_box(f"front_pil_shaft_{px:.2f}", (px, win_top * 0.5, -WALL_T * 0.42),
                                       (pw, win_top, WALL_T + 0.10), mats["walnut"], bevel=0.008))
        # Stepped walnut plinth base
        shell_static.append(bk.add_box(f"front_pil_base_{px:.2f}", (px, 0.30, -WALL_T * 0.36),
                                       (pw + 0.06, 0.60, WALL_T + 0.14), mats["walnut"], bevel=0.008))
        shell_static.append(bk.add_box(f"front_pil_foot_{px:.2f}", (px, 0.055, -WALL_T * 0.32),
                                       (pw + 0.10, 0.11, WALL_T + 0.18), mats["walnut"], bevel=0.008))
        # Carved Victorian corbel capital & vertical flutes + medallion rosette on exterior pilaster!
        shell_static.append(bk.add_box(f"front_pil_cap_{px:.2f}", (px, 2.66, 0.08),
                                       (pw + 0.05, 0.34, 0.14), mats["walnut"], bevel=0.012))
        shell_static.append(bk.add_box(f"front_pil_corbel_{px:.2f}", (px, 2.74, 0.13),
                                       (pw - 0.04, 0.18, 0.08), mats["walnut"], bevel=0.010))
        shell_static.append(bk.add_cylinder(f"front_pil_rosette_{px:.2f}", (px, 2.74, 0.175), 0.048, 0.042, 0.022, mats["mahogany"], segs=12, axis="Z"))
        for fl_off in (-0.065, 0.0, 0.065):
            shell_static.append(bk.add_box(f"front_pil_flute_{px:.2f}_{fl_off:.2f}", (px + fl_off, 1.56, 0.066), (0.022, 1.72, 0.014), mats["dark_bronze"]))
        shell_static.append(bk.add_box(f"front_pil_abacus_{px:.2f}", (px, 2.84, 0.09),
                                       (pw + 0.10, 0.07, 0.18), mats["walnut"], bevel=0.008))

    # Transom Bar, Transom Mullions & Glazed Transom above clear Center Doorway (Y = 2.32 .. 2.86m)
    glass_panes = []
    shell_static.append(bk.add_box("front_door_transom_bar", (0.0, door_h + 0.045, -0.15), (door_w + 0.08, 0.09, 0.14), mats["walnut"], bevel=0.006))
    shell_static.append(bk.add_box("front_door_header_bar", (0.0, win_top - 0.035, -0.15), (door_w + 0.08, 0.07, 0.14), mats["walnut"], bevel=0.006))
    for tm_x in (-0.28, 0.28):
        shell_static.append(bk.add_box(f"front_door_transom_mull_{tm_x:.2f}", (tm_x, door_h + 0.09 + (win_top - door_h - 0.13) * 0.5, -0.16),
                                       (0.040, win_top - door_h - 0.13, 0.085), mats["walnut"], bevel=0.003))
    glass_panes.append(bk.add_panel_quad("glass_storefront_transom", (0.0, door_h + 0.09 + (win_top - door_h - 0.13) * 0.5, -0.17),
                                         door_w - 0.02, win_top - door_h - 0.13, mats["glass_storefront"], facing="+Z", thickness=0.012))

    # Open Multi-Pane Walnut Entrance Door Leaf swung 90-deg inward cleanly outside clear walk-in path!
    # Clear opening X in [-0.74, +0.74], door leaf rests neatly at X = +0.785, Z in [-1.06, -0.36] (ZERO raycast hits!)
    dx_leaf = 0.79
    shell_static.append(bk.add_box("door_leaf_stile_hinge", (dx_leaf, 1.14, -0.37), (0.048, 2.28, 0.09), mats["walnut"], bevel=0.004))
    shell_static.append(bk.add_box("door_leaf_stile_latch", (dx_leaf, 1.14, -1.07), (0.048, 2.28, 0.09), mats["walnut"], bevel=0.004))
    shell_static.append(bk.add_box("door_leaf_rail_bot", (dx_leaf, 0.36, -0.72), (0.048, 0.72, 0.66), mats["walnut"], bevel=0.006))
    shell_static.append(bk.add_box("door_leaf_rail_top", (dx_leaf, 2.22, -0.72), (0.048, 0.11, 0.66), mats["walnut"], bevel=0.004))
    shell_static.append(bk.add_box("door_leaf_mull_v", (dx_leaf, 1.46, -0.72), (0.038, 1.46, 0.036), mats["walnut"]))
    for my in (1.16, 1.66):
        shell_static.append(bk.add_box(f"door_leaf_mull_h_{my:.2f}", (dx_leaf, my, -0.72), (0.038, 0.036, 0.66), mats["walnut"]))
    shell_static.append(bk.add_cylinder("door_leaf_handle", (dx_leaf - 0.042, 1.04, -1.02), 0.012, 0.012, 0.14, mats["brass"], segs=10))
    glass_panes.append(bk.add_panel_quad("glass_storefront_door_leaf", (dx_leaf, 1.46, -0.72), 0.62, 1.44,
                                         mats["glass_storefront"], facing="-X", thickness=0.010))

    # Recessed Tall Mullioned Storefront Bay Windows Left & Right (18cm reveal at Z = -0.18m!)
    win_outer = pil_outer_x - 0.12
    win_inner = pil_inner_x + 0.12
    win_span = win_outer - win_inner
    for side, sgn in (("left", -1.0), ("right", 1.0)):
        wx = sgn * (win_inner + win_span * 0.5)
        # Carved paneled dark walnut bulkhead below window sill (Y = 0..0.62m)
        shell_static.append(bk.add_box(f"front_bulkhead_body_{side}", (wx, win_sill * 0.5, -WALL_T * 0.44),
                                       (win_span + 0.04, win_sill, WALL_T + 0.06), mats["walnut"], bevel=0.006))
        # Deep recessed shadow groove + raised beveled mahogany panel on exterior & interior faces of bulkhead!
        for fz, sgn_z in ((0.042, 1.0), (-WALL_T - 0.018, -1.0)):
            shell_static.append(bk.add_box(f"front_bulk_rec_{side}_{fz:.2f}", (wx, 0.32, fz), (win_span - 0.24, 0.36, 0.014), mats["dark_bronze"]))
            shell_static.append(bk.add_box(f"front_bulk_pan_{side}_{fz:.2f}", (wx, 0.32, fz + sgn_z * 0.012), (win_span - 0.34, 0.27, 0.022), mats["mahogany"], bevel=0.008))
            shell_static.append(bk.add_box(f"front_bulk_mold_t_{side}_{fz:.2f}", (wx, 0.50, fz + sgn_z * 0.008), (win_span - 0.20, 0.042, 0.028), mats["walnut"], bevel=0.005))
            shell_static.append(bk.add_box(f"front_bulk_mold_b_{side}_{fz:.2f}", (wx, 0.14, fz + sgn_z * 0.008), (win_span - 0.20, 0.042, 0.028), mats["walnut"], bevel=0.005))
        # Deep interior display sill shelf + exterior projecting sill ledge
        shell_static.append(bk.add_box(f"front_sill_{side}", (wx, win_sill + 0.028, -0.34),
                                       (win_span + 0.06, 0.056, 0.78), mats["walnut"], bevel=0.008))
        # Recessed single-sided low-haze glazing pane at Z = -0.18m
        win_h = win_top - (win_sill + 0.056)
        win_cy = win_sill + 0.056 + win_h * 0.5
        glass_panes.append(bk.add_panel_quad(f"glass_storefront_{side}", (wx, win_cy, -0.18),
                                             win_span - 0.04, win_h - 0.04, mats["glass_storefront"], facing="+Z", thickness=0.012))
        # Classic Georgian/Victorian wood window frame & mullions (2 vertical + 1 upper horizontal transom)
        shell_static.append(bk.add_box(f"front_win_top_{side}", (wx, win_top - 0.036, -0.17), (win_span, 0.072, 0.11), mats["walnut"]))
        shell_static.append(bk.add_box(f"front_win_bot_{side}", (wx, win_sill + 0.082, -0.17), (win_span, 0.052, 0.11), mats["walnut"]))
        for frac in (-0.17, 0.17):
            shell_static.append(bk.add_box(f"front_mull_v_{side}_{int(frac*100)}", (wx + frac * win_span, win_cy, -0.17),
                                           (0.052, win_h, 0.095), mats["walnut"], bevel=0.004))
        shell_static.append(bk.add_box(f"front_mull_h_{side}", (wx, win_sill + win_h * 0.73, -0.17),
                                       (win_span, 0.052, 0.095), mats["walnut"], bevel=0.004))

    # 4. Paneled Dark Walnut Back Door (X = +1.88, Z = -8.46, facing +Z) with crisp deep panel moldings
    dx_bd = 1.88
    shell_static.append(bk.add_box("back_door_frame_l", (dx_bd - 0.52, 1.18, -D + 0.045), (0.10, 2.36, 0.11), mats["walnut"], bevel=0.006))
    shell_static.append(bk.add_box("back_door_frame_r", (dx_bd + 0.52, 1.18, -D + 0.045), (0.10, 2.36, 0.11), mats["walnut"], bevel=0.006))
    shell_static.append(bk.add_box("back_door_frame_t", (dx_bd, 2.34, -D + 0.045), (1.16, 0.11, 0.12), mats["walnut"], bevel=0.006))
    shell_static.append(bk.add_box("back_door_slab", (dx_bd, 1.15, -D + 0.022), (0.94, 2.30, 0.048), mats["walnut"], bevel=0.004))
    # 6 classic recessed-frame + raised-center mahogany panels on back door
    for py, ph in ((0.44, 0.56), (1.16, 0.56), (1.84, 0.52)):
        for px_off in (-0.21, 0.21):
            shell_static.append(bk.add_box(f"back_door_rec_{py:.2f}_{px_off:.2f}", (dx_bd + px_off, py, -D + 0.050),
                                           (0.34, ph + 0.03, 0.012), mats["dark_bronze"]))
            shell_static.append(bk.add_box(f"back_door_pan_{py:.2f}_{px_off:.2f}", (dx_bd + px_off, py, -D + 0.058),
                                           (0.29, ph - 0.02, 0.018), mats["mahogany"], bevel=0.007))
    # Brass escutcheon & lever handle
    shell_static.append(bk.add_box("back_door_plate", (dx_bd - 0.36, 1.02, -D + 0.054), (0.045, 0.16, 0.010), mats["brass"], bevel=0.002))
    shell_static.append(bk.add_cylinder("back_door_handle", (dx_bd - 0.31, 1.02, -D + 0.090), 0.011, 0.011, 0.11, mats["gilt"], segs=10, axis="X"))

    bk.join_objects_into("room_shell_walls_and_facade", shell_static, parent=shell_grp)
    bk.join_objects_into("storefront_glazing", glass_panes, parent=shell_grp)

    # =========================================================================
    # REMOVABLE COFFERED CEILING, DENTIL CORNICE, PARAPET & 2 CHANDELIERS (`roof_ceiling_group`)
    # =========================================================================
    roof_static = []
    overhang = 0.28  # >= +0.26m per spec!

    # Exterior roof slab strictly inset inside parapet walls (ZERO exterior poke-out!)
    roof_static.append(bk.add_box("roof_slab_top", (0.0, H + 0.06, -D * 0.5 - INT_T * 0.5),
                                  (W + INT_T * 2.0 - 0.10, 0.12, D + INT_T - 0.44), mats["dark_bronze"]))

    # Projecting Carved Dark Walnut Front Cornice Overhang with Dentil Blocks!
    cornice_w = fascia_w + 0.26
    roof_static.append(bk.add_box("roof_cornice_bed", (0.0, 3.53, overhang * 0.32),
                                  (cornice_w - 0.08, 0.08, overhang * 0.85), mats["walnut"], bevel=0.008))
    # 34 crisp dentil teeth along the front cornice underside
    n_dentils = 34
    for di in range(n_dentils):
        dx = -(cornice_w - 0.24) * 0.5 + (di / float(n_dentils - 1)) * (cornice_w - 0.24)
        roof_static.append(bk.add_box(f"dentil_{di:02d}", (dx, 3.505, overhang * 0.62), (0.068, 0.062, 0.062), mats["walnut"], bevel=0.004))
    roof_static.append(bk.add_box("roof_cornice_corona", (0.0, 3.63, overhang * 0.5 + 0.02),
                                  (cornice_w + 0.10, 0.13, overhang + 0.06), mats["walnut"], bevel=0.012))
    roof_static.append(bk.add_box("roof_cornice_cap", (0.0, 3.72, overhang * 0.5 + 0.04),
                                  (cornice_w + 0.18, 0.07, overhang + 0.10), mats["walnut"], bevel=0.010))

    # Brick Parapet Walls & Weathered Stone Coping Cap (cleanly mitered, zero Z-fighting)
    par_h = 0.36
    par_y = H + par_h * 0.5
    par_t = 0.24
    roof_static.append(bk.add_box("parapet_front", (0.0, par_y, -par_t * 0.5), (W + WALL_T * 2.0, par_h, par_t), mats["brick_ext"], uv_scale=0.68))
    roof_static.append(bk.add_box("parapet_back", (0.0, par_y, -D - WALL_T + par_t * 0.5), (W + WALL_T * 2.0, par_h, par_t), mats["brick_ext"], uv_scale=0.68))
    side_par_len = D + WALL_T - par_t * 2.0
    side_par_cz = -par_t - side_par_len * 0.5
    roof_static.append(bk.add_box("parapet_left", (-HW - WALL_T + par_t * 0.5, par_y, side_par_cz), (par_t, par_h, side_par_len), mats["brick_ext"], uv_scale=0.68))
    roof_static.append(bk.add_box("parapet_right", (HW + WALL_T - par_t * 0.5, par_y, side_par_cz), (par_t, par_h, side_par_len), mats["brick_ext"], uv_scale=0.68))

    cop_y = H + par_h + 0.045
    roof_static.append(bk.add_box("coping_front", (0.0, cop_y, -par_t * 0.5), (W + WALL_T * 2.0 + 0.10, 0.09, par_t + 0.10), mats["stone_coping"], bevel=0.010))
    roof_static.append(bk.add_box("coping_back", (0.0, cop_y, -D - WALL_T + par_t * 0.5), (W + WALL_T * 2.0 + 0.10, 0.09, par_t + 0.10), mats["stone_coping"], bevel=0.010))
    roof_static.append(bk.add_box("coping_left", (-HW - WALL_T + par_t * 0.5, cop_y, side_par_cz), (par_t + 0.10, 0.09, side_par_len), mats["stone_coping"], bevel=0.010))
    roof_static.append(bk.add_box("coping_right", (HW + WALL_T - par_t * 0.5, cop_y, side_par_cz), (par_t + 0.10, 0.09, side_par_len), mats["stone_coping"], bevel=0.010))

    # Interior Coffered Dark-Walnut Ceiling over Warm Aged Plaster (STRICTLY inset Z <= -0.24 & X in [-HW, +HW]!)
    z_front_clear = 0.24
    int_d = D - z_front_clear
    int_cz = -(D + z_front_clear) * 0.5
    roof_static.append(bk.add_box("ceiling_plaster_slab", (0.0, H - 0.03, int_cz), (W - 0.02, 0.06, int_d), mats["plaster"], uv_scale=0.40))

    # 3x4 Coffered Grid of Rich Stepped Dark-Walnut Ceiling Beams (matching Refs 02, 03, 04!)
    beam_y = 3.56
    beam_h = 0.28
    # 4 longitudinal beams along Z (outer perimeter + 2 inner ribs at X = +-1.42)
    beam_xs = (-HW + 0.14, -1.42, 1.42, HW - 0.14)
    for bi, bx in enumerate(beam_xs):
        roof_static.append(bk.add_box(f"coffer_beam_z_{bi}", (bx, beam_y, -4.42), (0.26, beam_h, 8.10), mats["walnut"], bevel=0.008))
        roof_static.append(bk.add_box(f"coffer_trim_z_{bi}", (bx, 3.68, -4.42), (0.38, 0.065, 8.12), mats["walnut"], bevel=0.006))
    # 5 transverse beams along X so central bays center cleanly at Z = -3.05 and Z = -4.90!
    beam_zs = (-0.42, -2.15, -3.95, -5.85, -D + 0.14)
    for bi, bz in enumerate(beam_zs):
        roof_static.append(bk.add_box(f"coffer_beam_x_{bi}", (0.0, beam_y, bz), (W - 0.04, beam_h, 0.26), mats["walnut"], bevel=0.008))
        roof_static.append(bk.add_box(f"coffer_trim_x_{bi}", (0.0, 3.68, bz), (W - 0.04, 0.065, 0.38), mats["walnut"], bevel=0.006))

    # Recessed Warm Perimeter Cove Lighting (`light_cove`) tucked inside EVERY ceiling coffer bay!
    cove_y = 3.725
    for xi in range(len(beam_xs) - 1):
        x0, x1 = beam_xs[xi] + 0.19, beam_xs[xi + 1] - 0.19
        xc, xw = (x0 + x1) * 0.5, x1 - x0
        for zi in range(len(beam_zs) - 1):
            z0, z1 = beam_zs[zi] - 0.19, beam_zs[zi + 1] + 0.19
            zc, zd = (z0 + z1) * 0.5, abs(z0 - z1)
            roof_static.append(bk.add_box(f"light_cove_b{xi}_{zi}_n", (xc, cove_y, z0 - 0.02), (xw, 0.022, 0.026), mats["light_cove"]))
            roof_static.append(bk.add_box(f"light_cove_b{xi}_{zi}_s", (xc, cove_y, z1 + 0.02), (xw, 0.022, 0.026), mats["light_cove"]))
            roof_static.append(bk.add_box(f"light_cove_b{xi}_{zi}_w", (x0 + 0.02, cove_y, zc), (0.026, 0.022, zd), mats["light_cove"]))
            roof_static.append(bk.add_box(f"light_cove_b{xi}_{zi}_e", (x1 - 0.02, cove_y, zc), (0.026, 0.022, zd), mats["light_cove"]))

    bk.join_objects_into("roof_and_coffered_ceiling", roof_static, parent=roof_grp)

    # 2 Ornate Aged-Brass 5-Globe Chandeliers inside `roof_ceiling_group`
    # Centered in bays 2 (Z = -3.12) and 3 (Z = -4.92) so BOTH shine cleanly without top-edge clipping in Shots 02 & 03!
    ch_objs = [
        build_chandelier("chandelier_front", H - 0.06, (0.0, -3.12), mats, drop=1.14),
        build_chandelier("chandelier_rear", H - 0.06, (0.0, -4.92), mats, drop=1.08),
    ]
    bk.join_objects_into("chandeliers_brass_assembled", ch_objs, parent=roof_grp)

    # =========================================================================
    # LEFT WALL (-X): MULTI-TIER CURIO SHELVING (`DUOBAO` GRID) & GRANDFATHER CLOCK
    # =========================================================================
    left_grp = bk.make_empty_group("left_curio_zone", parent=root)
    left_static = []

    # Tall Dark Walnut Curio Shelving (X in [-4.24, -3.72], Z in [-7.08, -1.24], H = 2.66m)
    sh_z0, sh_z1 = -7.08, -1.24
    sh_len = sh_z1 - sh_z0
    sh_zc = (sh_z0 + sh_z1) * 0.5
    sh_depth = 0.50
    sh_x = -HW + sh_depth * 0.5  # -4.00

    # Back panel & lower paneled cabinet base (Y = 0 .. 0.66m)
    left_static.append(bk.add_box("curio_back", (-HW + 0.025, 1.32, sh_zc), (0.035, 2.64, sh_len), mats["walnut"]))
    left_static.append(bk.add_box("curio_base_body", (sh_x, 0.33, sh_zc), (sh_depth, 0.66, sh_len), mats["walnut"], bevel=0.005))
    left_static.append(bk.add_box("curio_base_plinth", (sh_x + 0.02, 0.055, sh_zc), (sh_depth + 0.04, 0.11, sh_len + 0.04), mats["walnut"], bevel=0.006))
    left_static.append(bk.add_box("curio_base_ledge", (sh_x + 0.025, 0.675, sh_zc), (sh_depth + 0.06, 0.045, sh_len + 0.04), mats["walnut"], bevel=0.006))
    # Crown cornice at top (Y = 2.54 .. 2.68m)
    left_static.append(bk.add_box("curio_crown_main", (sh_x + 0.035, 2.60, sh_zc), (sh_depth + 0.09, 0.11, sh_len + 0.08), mats["walnut"], bevel=0.008))
    left_static.append(bk.add_box("curio_crown_lip", (sh_x + 0.055, 2.67, sh_zc), (sh_depth + 0.13, 0.05, sh_len + 0.14), mats["walnut"], bevel=0.008))

    # 5 vertical pilasters dividing 4 wide display bays + raised cupboard doors below
    bay_edges = [sh_z0 + i * (sh_len / 4.0) for i in range(5)]
    for bi, bz in enumerate(bay_edges):
        left_static.append(bk.add_box(f"curio_stile_{bi}", (sh_x + 0.01, 1.62, bz), (sh_depth + 0.02, 1.88, 0.075), mats["walnut"], bevel=0.005))

    # Horizontal display shelves (duobao staggered/multi-tier rhythm!) + under-shelf warm accent strips
    shelf_ys = (1.16, 1.64, 2.12)
    for bi in range(4):
        bz0, bz1 = bay_edges[bi], bay_edges[bi + 1]
        bzc = (bz0 + bz1) * 0.5
        bw = (bz1 - bz0) - 0.075
        # Lower double cupboard doors & brass knobs
        for sgn in (-0.25, 0.25):
            dz = bzc + sgn * bw
            left_static.append(bk.add_box(f"curio_door_{bi}_{sgn:.2f}", (-HW + sh_depth + 0.012, 0.37, dz), (0.024, 0.46, bw * 0.46), mats["walnut"], bevel=0.004))
            left_static.append(add_uv_sphere(f"curio_knob_{bi}_{sgn:.2f}", (-HW + sh_depth + 0.032, 0.42, bzc + (0.04 if sgn > 0 else -0.04)), 0.011, mats["gilt"], segs=8, rings=6))
        # Shelves
        for sy in shelf_ys:
            left_static.append(bk.add_box(f"curio_shelf_{bi}_{sy:.2f}", (sh_x, sy, bzc), (sh_depth - 0.04, 0.038, bw), mats["walnut"], bevel=0.004))
        # Duobao vertical mini-divider inside alternate bays for museum curio rhythm
        div_z = bzc + (0.12 if bi % 2 == 0 else -0.14)
        left_static.append(bk.add_box(f"curio_duobao_v_{bi}", (sh_x, 1.40, div_z), (sh_depth - 0.06, 0.46, 0.036), mats["walnut"], bevel=0.003))
        # Warm under-cornice showcase LED strip (`light_cove`)
        left_static.append(bk.add_box(f"curio_light_{bi}", (-HW + sh_depth - 0.06, 2.525, bzc), (0.025, 0.016, bw - 0.08), mats["light_cove"]))

        # Curated museum props on every tier (blue-and-white porcelain vases, ginger jars, brass candlesticks, mantel clocks, antique books!)
        px = sh_x + 0.02
        # Tier 1 (Y = 0.698): Porcelain vases & leather book stacks
        left_static.append(add_porcelain_vase(f"sh_vase_t1_{bi}a", (px, 0.698, bzc - bw * 0.30), 0.88, "baluster" if bi % 2 == 0 else "ginger_jar", mats["porcelain"]))
        left_static.append(add_book_row(f"sh_books_t1_{bi}", (px, 0.698, bzc + bw * 0.22), bw * 0.44, 0.30, 0.22, mats["book_spines"], axis="Z", seed=10 + bi))
        # Tier 2 (Y = 1.18): Ginger jars, baluster vases, antique mantel clocks
        left_static.append(add_porcelain_vase(f"sh_vase_t2_{bi}a", (px, 1.18, bzc - bw * 0.26), 0.92, "ginger_jar" if bi % 2 == 0 else "baluster", mats["porcelain"]))
        left_static.append(add_mantel_clock(f"sh_clock_t2_{bi}", (px + 0.02, 1.18, bzc + bw * 0.24), math.pi * 0.5, 0.95, mats["walnut"], mats["brass"], mats["clock_dial"]))
        # Tier 3 (Y = 1.66): Brass candlesticks trios, antique mantel clocks, dark ceramic vessels
        for ci, cz_off in enumerate((-0.30, -0.14, 0.02)):
            left_static.extend(add_brass_candlestick(f"sh_cstick_t3_{bi}_{ci}", (px, 1.66, bzc + cz_off * bw), 0.26 + (ci % 2) * 0.06, mats["brass"]))
        left_static.append(add_porcelain_vase(f"sh_vase_t3_{bi}b", (px, 1.66, bzc + bw * 0.30), 0.78, "bottle", mats["porcelain" if bi % 2 == 1 else "ceramic_dark"]))
        # Tier 4 (Y = 2.14): Tall statement blue-and-white porcelain ginger jars & brass candlesticks
        left_static.append(add_porcelain_vase(f"sh_vase_t4_{bi}a", (px, 2.14, bzc - bw * 0.26), 0.86, "ginger_jar", mats["porcelain"]))
        for ci, cz_off in enumerate((0.06, 0.24, 0.38)):
            left_static.extend(add_brass_candlestick(f"sh_cstick_t4_{bi}_{ci}", (px, 2.14, bzc + cz_off * bw), 0.24 + (ci == 1) * 0.08, mats["brass"]))

    bk.join_objects_into("left_curio_shelving_and_props", left_static, parent=left_grp)

    # Rear-Left Corner Hero: Tall Ornate Walnut-and-Brass Grandfather Pendulum Clock (X = -3.82, Z = -7.68, H = 2.46m)
    # Positioned cleanly forward of back wall corner so its full glazed brass pendulum & weights shine unobscured in Shot 05!
    gf_static = []
    gf_glass = []
    gx, gz = -3.82, -7.68
    # Molded base plinth (Y = 0 .. 0.48m)
    gf_static.append(bk.add_box("gf_base_foot", (gx, 0.055, gz), (0.60, 0.11, 0.42), mats["walnut"], bevel=0.008))
    gf_static.append(bk.add_box("gf_base_box", (gx, 0.27, gz), (0.54, 0.34, 0.36), mats["walnut"], bevel=0.006))
    gf_static.append(bk.add_box("gf_base_panel", (gx, 0.27, gz + 0.184), (0.38, 0.22, 0.018), mats["mahogany"], bevel=0.004))
    gf_static.append(bk.add_box("gf_base_molding", (gx, 0.46, gz), (0.58, 0.055, 0.40), mats["walnut"], bevel=0.006))
    # Waist trunk (Y = 0.48 .. 1.62m) with open recessed glazed pendulum bay!
    gf_static.append(bk.add_box("gf_waist_back", (gx, 1.05, gz - 0.12), (0.46, 1.14, 0.08), mats["walnut"]))
    gf_static.append(bk.add_box("gf_waist_l", (gx - 0.19, 1.05, gz), (0.09, 1.14, 0.32), mats["walnut"], bevel=0.005))
    gf_static.append(bk.add_box("gf_waist_r", (gx + 0.19, 1.05, gz), (0.09, 1.14, 0.32), mats["walnut"], bevel=0.005))
    gf_static.append(bk.add_box("gf_waist_top", (gx, 1.60, gz), (0.50, 0.06, 0.34), mats["walnut"], bevel=0.006))
    # Recessed door stiles + brass pendulum + 2 cylindrical brass weights inside!
    gf_static.append(bk.add_cylinder("gf_pend_rod", (gx, 1.14, gz + 0.03), 0.007, 0.007, 0.86, mats["brass"], segs=8))
    gf_static.append(bk.add_cylinder("gf_pend_bob", (gx, 0.72, gz + 0.04), 0.086, 0.086, 0.024, mats["gilt"], segs=22, axis="Z"))
    for wx_off, wy_c in ((-0.085, 1.24), (0.085, 1.12)):
        gf_static.append(bk.add_cylinder(f"gf_chain_{wx_off:.2f}", (gx + wx_off, 1.44, gz + 0.01), 0.003, 0.003, 0.36, mats["brass"], segs=6))
        gf_static.append(bk.add_cylinder(f"gf_weight_{wx_off:.2f}", (gx + wx_off, wy_c, gz + 0.01), 0.026, 0.026, 0.24, mats["brass"], segs=14))
    gf_glass.append(bk.add_panel_quad("gf_waist_glass", (gx, 1.05, gz + 0.155), 0.28, 1.02, mats["glass_display"], facing="+Z", thickness=0.010))
    # Upper clock hood (Y = 1.63 .. 2.16m) with colonnettes, brass bezel & centered Roman ivory clock dial!
    gf_static.append(bk.add_box("gf_hood_body", (gx, 1.90, gz), (0.52, 0.54, 0.36), mats["walnut"], bevel=0.006))
    for sx in (-0.23, 0.23):
        gf_static.append(bk.add_cylinder(f"gf_col_{sx:.2f}", (gx + sx, 1.90, gz + 0.17), 0.024, 0.024, 0.48, mats["mahogany"], segs=12))
    gf_static.append(bk.add_box("gf_dial_plate", (gx, 1.91, gz + 0.184), (0.34, 0.36, 0.014), mats["brass"], bevel=0.004))
    gf_static.append(bk.add_cylinder("gf_dial_bezel", (gx, 1.89, gz + 0.192), 0.145, 0.145, 0.018, mats["gilt"], segs=24, axis="Z"))
    gf_static.append(add_clock_dial_disc("gf_dial_face", (gx, 1.89, gz + 0.202), 0.132, mats["clock_dial"], facing="+Z", thickness=0.006, segs=24))
    # Ornate swan-neck broken-pediment crown + 3 turned brass finials (Y = 2.16 .. 2.48m)
    gf_static.append(bk.add_box("gf_hood_cornice", (gx, 2.19, gz + 0.01), (0.60, 0.06, 0.42), mats["walnut"], bevel=0.008))
    for sgn in (-1.0, 1.0):
        swan_pts = [
            (gx + sgn * 0.28, 2.22, gz + 0.03),
            (gx + sgn * 0.22, 2.34, gz + 0.03),
            (gx + sgn * 0.12, 2.40, gz + 0.03),
            (gx + sgn * 0.055, 2.34, gz + 0.03),
        ]
        gf_static.append(add_tube_path(f"gf_swan_{sgn:.0f}", swan_pts, 0.032, mats["walnut"], segs=10))
        gf_static.append(bk.add_lathe(
            f"gf_finial_{sgn:.0f}", (gx + sgn * 0.27, 2.22, gz + 0.08),
            [(0.022, 0.0), (0.014, 0.04), (0.024, 0.09), (0.004, 0.16)], mats["gilt"], segs=12, smooth=True,
        ))
    gf_static.append(bk.add_lathe(
        "gf_finial_center", (gx, 2.22, gz + 0.06),
        [(0.026, 0.0), (0.016, 0.05), (0.030, 0.13), (0.012, 0.20), (0.004, 0.26)], mats["gilt"], segs=14, smooth=True,
    ))
    bk.join_objects_into("grandfather_clock_assembled", gf_static, parent=left_grp)
    bk.join_objects_into("grandfather_clock_glass", gf_glass, parent=left_grp)

    # =========================================================================
    # LEFT-CENTER HERO SHOWCASE COUNTER (X in [-2.18, -1.12], Z in [-5.65, -2.55], Y = 0.94m)
    # Aligned straight front-to-back so central crimson Persian rug walkway stays 100% open!
    # =========================================================================
    cnt_grp = bk.make_empty_group("hero_showcase_counter_zone", parent=root)
    cnt_static = []
    cnt_glass = []

    cx0, cx1 = -2.18, -1.12  # 1.06m wide
    cz_back, cz_front = -5.65, -2.55  # 3.10m long
    chamf = 0.34  # chamfered front-right corner matching Refs 02, 04, 05, 06!

    def _counter_poly(inset: float = 0.0):
        i = inset
        return [
            (cx0 + i, cz_back + i),
            (cx1 - i, cz_back + i),
            (cx1 - i, cz_front - chamf - i * 0.4),
            (cx1 - chamf - i * 0.4, cz_front - i),
            (cx0 + i, cz_front - i),
        ]

    # Molded plinth base (Y = 0..0.09m), paneled lower mahogany cabinet (Y = 0.09..0.60m), emerald shelf floor (Y = 0.60..0.63m)
    cnt_static.append(add_rounded_slab_xz("cnt_plinth", _counter_poly(-0.025), 0.0, 0.09, mats["walnut"], bevel=0.008))
    cnt_static.append(add_rounded_slab_xz("cnt_body", _counter_poly(0.015), 0.09, 0.60, mats["mahogany"], bevel=0.006))
    cnt_static.append(add_rounded_slab_xz("cnt_waist_molding", _counter_poly(-0.015), 0.58, 0.625, mats["walnut"], bevel=0.006))
    cnt_static.append(add_rounded_slab_xz("cnt_velvet_floor", _counter_poly(0.045), 0.625, 0.642, mats["velvet_emerald"], bevel=0.003))

    # Decorative raised mahogany panels along right (+X) and front (+Z) faces of counter base
    for pz in (-5.10, -4.35, -3.60):
        cnt_static.append(bk.add_box(f"cnt_panel_r_{pz:.2f}", (cx1 - 0.005, 0.34, pz), (0.024, 0.34, 0.58), mats["walnut"], bevel=0.006))
    cnt_static.append(bk.add_box("cnt_panel_f", (-1.82, 0.34, cz_front - 0.005), (0.56, 0.34, 0.024), mats["walnut"], bevel=0.006))

    # Rear-end solid cash-register pedestal cabinet section (Z in [-5.65, -4.92], full height Y = 0.60..0.94m)
    cnt_static.append(bk.add_box("cnt_reg_pedestal", ((cx0 + cx1) * 0.5, 0.77, -5.28), (cx1 - cx0 - 0.02, 0.34, 0.72), mats["mahogany"], bevel=0.006))
    cnt_static.append(bk.add_box("cnt_reg_top", ((cx0 + cx1) * 0.5, 0.922, -5.28), (cx1 - cx0 + 0.03, 0.036, 0.76), mats["walnut"], bevel=0.006))

    # Slender mahogany vitrine corner posts & top frame rim (Y = 0.62 .. 0.94m) around glazed showcase bay (Z in [-4.92, -2.55])
    vit_corners = [
        (cx0 + 0.03, -4.90),
        (cx1 - 0.03, -4.90),
        (cx1 - 0.03, -3.72),  # mid mullion on +X
        (cx1 - 0.03, cz_front - chamf),
        (cx1 - chamf, cz_front - 0.03),
        (cx0 + 0.03, cz_front - 0.03),
        (cx0 + 0.03, -3.72),  # mid mullion on -X
    ]
    for vi, (vx, vz) in enumerate(vit_corners):
        cnt_static.append(bk.add_box(f"cnt_post_{vi}", (vx, 0.77, vz), (0.044, 0.30, 0.044), mats["walnut"], bevel=0.004))

    # Top glazed showcase perimeter mahogany frame rails (leaving open glass center!)
    top_rails = [
        ((cx0 + cx1) * 0.5, 0.922, -4.90, cx1 - cx0, 0.042, 0.065),
        (cx0 + 0.03, 0.922, -3.72, 0.065, 0.042, 2.38),
        (cx1 - 0.03, 0.922, -3.90, 0.065, 0.042, 2.02),
        (-1.82, 0.922, cz_front - 0.03, 0.72, 0.042, 0.065),
        ((cx0 + cx1) * 0.5, 0.922, -3.72, cx1 - cx0 - 0.08, 0.032, 0.042),  # mid cross rail
    ]
    for ri, (rx, ry, rz, sx, sy, sz) in enumerate(top_rails):
        cnt_static.append(bk.add_box(f"cnt_top_rail_{ri}", (rx, ry, rz), (sx, sy, sz), mats["walnut"], bevel=0.005))
    # Chamfered front-right diagonal top rail
    ch_mid_x = cx1 - chamf * 0.5
    ch_mid_z = cz_front - chamf * 0.5
    ch_len = math.hypot(chamf, chamf) + 0.04
    cnt_static.append(bk.add_box("cnt_top_rail_chamf", (ch_mid_x, 0.922, ch_mid_z), (ch_len, 0.042, 0.062),
                                 mats["walnut"], rot_y=math.radians(45), bevel=0.005))

    # Single-sided crystal-clear beveled glass display panes (top, +X side, +Z front, chamfered corner)
    cnt_glass.append(bk.add_panel_quad("cnt_glass_top", ((cx0 + cx1) * 0.5, 0.928, -3.78), 0.94, 2.18, mats["glass_display"], facing="+Y", thickness=0.010))
    cnt_glass.append(bk.add_panel_quad("cnt_glass_right", (cx1 - 0.028, 0.77, -3.90), 2.00, 0.27, mats["glass_display"], facing="+X", thickness=0.010))
    cnt_glass.append(bk.add_panel_quad("cnt_glass_front", (-1.82, 0.77, cz_front - 0.028), 0.68, 0.27, mats["glass_display"], facing="+Z", thickness=0.010))
    cnt_glass.append(bk.add_box("cnt_glass_chamf", (ch_mid_x, 0.77, ch_mid_z), (ch_len - 0.04, 0.27, 0.010),
                                mats["glass_display"], rot_y=math.radians(45)))

    # Emerald Velvet Collector Trays inside showcase holding Upright & Flat Pocket Watches, Compasses & Magnifier!
    tray_coords = [(-1.66, -3.12, 0.72, 0.52), (-1.64, -3.92, 0.78, 0.58), (-1.64, -4.56, 0.78, 0.48)]
    for ti, (tx, tz, tw, td) in enumerate(tray_coords):
        cnt_static.append(bk.add_box(f"cnt_tray_frame_{ti}", (tx, 0.654, tz), (tw, 0.026, td), mats["walnut"], bevel=0.003))
        cnt_static.append(bk.add_box(f"cnt_tray_velvet_{ti}", (tx, 0.664, tz), (tw - 0.03, 0.018, td - 0.03), mats["velvet_emerald"]))
        # Row of antique gold pocket watches (back row propped upright on velvet easels, front row flat with brass chains!)
        for wi in range(3):
            for wj in range(2):
                wx = tx - tw * 0.28 + wi * (tw * 0.28)
                wz = tz - td * 0.20 + wj * (td * 0.40)
                if wj == 0 and ti < 2:
                    # Propped-up upright pocket watch facing +X/+Z on small emerald velvet easel!
                    cnt_static.append(bk.add_box(f"pw_easel_{ti}_{wi}", (wx - 0.015, 0.694, wz), (0.042, 0.048, 0.050), mats["velvet_emerald"], bevel=0.004))
                    cnt_static.append(bk.add_cylinder(f"pw_case_{ti}_{wi}_{wj}", (wx + 0.006, 0.710, wz), 0.036, 0.036, 0.014, mats["gilt"], segs=16, axis="X"))
                    cnt_static.append(add_clock_dial_disc(f"pw_dial_{ti}_{wi}_{wj}", (wx + 0.014, 0.710, wz), 0.030, mats["clock_dial"], facing="+X", thickness=0.004, segs=16))
                    cnt_static.append(bk.add_cylinder(f"pw_crown_{ti}_{wi}_{wj}", (wx + 0.006, 0.750, wz), 0.008, 0.008, 0.014, mats["brass"], segs=8))
                else:
                    cnt_static.append(bk.add_cylinder(f"pw_case_{ti}_{wi}_{wj}", (wx, 0.682, wz), 0.035, 0.035, 0.012, mats["gilt"], segs=16))
                    cnt_static.append(add_clock_dial_disc(f"pw_dial_{ti}_{wi}_{wj}", (wx, 0.689, wz), 0.029, mats["clock_dial"], facing="+Y", thickness=0.004, segs=16))
                    cnt_static.append(bk.add_cylinder(f"pw_crown_{ti}_{wi}_{wj}", (wx + 0.038, 0.682, wz), 0.008, 0.008, 0.010, mats["brass"], segs=8))
    # Antique brass magnifying glass on front tray
    cnt_static.append(bk.add_cylinder("cnt_magnifier_rim", (-1.40, 0.684, -2.92), 0.042, 0.042, 0.010, mats["gilt"], segs=16))
    cnt_static.append(bk.add_cylinder("cnt_magnifier_handle", (-1.50, 0.682, -2.84), 0.008, 0.007, 0.11, mats["walnut"], segs=8, axis="X"))

    # HERO COUNTERTOP PROPS (aligned identically to Refs 02, 03, 04, 05!):
    # 1. Hero Vintage Brass-Horn Gramophone (angled cleanly so Shot 05 shows throat + wide scalloped bell!)
    cnt_static.append(build_hero_gramophone("hero_gramophone", (-1.66, 0.935, -3.48), math.radians(18), mats))
    # 2. Glowing Emerald-Green Glass Banker's Lamp (`emissive_banker_lamp`)
    cnt_static.append(build_bankers_lamp("hero_bankers_lamp", (-1.46, 0.935, -4.58), math.radians(74), mats))
    # 3. Ornate Embossed Brass Cash Register on rear pedestal (shifted slightly to X=-1.52 so Grandfather Clock shines!)
    cnt_static.append(build_vintage_cash_register("hero_cash_register", (-1.52, 0.940, -5.28), math.radians(84), mats))

    bk.join_objects_into("showcase_counter_and_heroes", cnt_static, parent=cnt_grp)
    bk.join_objects_into("showcase_counter_glass", cnt_glass, parent=cnt_grp)

    # =========================================================================
    # BACK WALL (-Z): ARCHED CURIO CABINET, APOTHECARY CREDENZA, BAROQUE MIRROR & SHELVES
    # =========================================================================
    back_grp = bk.make_empty_group("back_wall_antique_zone", parent=root)
    bk_static = []

    # 1. Tall Arched Dark Walnut Curio Cabinet (X = -2.42, Z = -8.24, H = 2.26m)
    ac_x, ac_z = -2.42, -8.24
    bk_static.append(bk.add_box("arch_cab_base", (ac_x, 0.42, ac_z), (0.98, 0.84, 0.46), mats["walnut"], bevel=0.006))
    for sgn in (-0.22, 0.22):
        bk_static.append(bk.add_box(f"arch_cab_door_{sgn:.2f}", (ac_x + sgn, 0.42, ac_z + 0.236), (0.40, 0.64, 0.022), mats["walnut"], bevel=0.005))
        bk_static.append(add_uv_sphere(f"arch_cab_knob_{sgn:.2f}", (ac_x + (0.04 if sgn > 0 else -0.04), 0.48, ac_z + 0.256), 0.011, mats["gilt"], segs=8, rings=6))
    bk_static.append(bk.add_box("arch_cab_ledge", (ac_x, 0.855, ac_z + 0.02), (1.04, 0.042, 0.50), mats["walnut"], bevel=0.006))
    # Upper arched display niche (Y = 0.87 .. 2.26m)
    bk_static.append(bk.add_box("arch_cab_back", (ac_x, 1.38, -D + 0.04), (0.94, 1.04, 0.04), mats["walnut"]))
    bk_static.append(bk.add_cylinder("arch_cab_back_arch", (ac_x, 1.80, -D + 0.04), 0.47, 0.47, 0.04, mats["walnut"], segs=22, axis="Z"))
    bk_static.append(bk.add_box("arch_cab_side_l", (ac_x - 0.45, 1.36, ac_z + 0.02), (0.065, 0.98, 0.40), mats["walnut"], bevel=0.004))
    bk_static.append(bk.add_box("arch_cab_side_r", (ac_x + 0.45, 1.36, ac_z + 0.02), (0.065, 0.98, 0.40), mats["walnut"], bevel=0.004))
    # Semicircular arched wooden rim (`add_tube_path`)
    arch_rim_pts = []
    for k in range(19):
        ang = math.radians(k * 10.0)
        arch_rim_pts.append((ac_x + math.cos(ang) * 0.46, 1.80 + math.sin(ang) * 0.46, ac_z + 0.14))
    bk_static.append(add_tube_path("arch_cab_crown_rim", arch_rim_pts, 0.046, mats["walnut"], segs=10))
    # 3 internal shelves stocked with porcelain vases, dark celadon jars & brass urns
    for si, sy in enumerate((0.88, 1.24, 1.60, 1.94)):
        sw = 0.84 if sy < 1.85 else 0.72
        if si > 0:
            bk_static.append(bk.add_box(f"arch_shelf_{si}", (ac_x, sy - 0.015, ac_z + 0.02), (sw, 0.032, 0.36), mats["walnut"], bevel=0.003))
        bk_static.append(add_porcelain_vase(f"arch_vase_{si}_l", (ac_x - sw * 0.28, sy, ac_z + 0.04), 0.68, "baluster" if si % 2 == 0 else "ginger_jar", mats["porcelain" if si % 2 == 0 else "ceramic_dark"]))
        bk_static.append(add_porcelain_vase(f"arch_vase_{si}_c", (ac_x, sy, ac_z + 0.04), 0.74, "ginger_jar" if si % 2 == 0 else "bottle", mats["ceramic_dark" if si % 2 == 0 else "porcelain"]))
        bk_static.append(add_porcelain_vase(f"arch_vase_{si}_r", (ac_x + sw * 0.28, sy, ac_z + 0.04), 0.64, "bottle", mats["porcelain"]))

    # 2. Dark Walnut Multi-Drawer Apothecary Credenza (X in [-1.72, +0.96], Z = -8.18, H = 0.96m)
    ap_cx, ap_w, ap_d, ap_h = -0.38, 2.68, 0.56, 0.96
    ap_z = -D + ap_d * 0.5 + 0.02
    bk_static.append(bk.add_box("apoth_plinth", (ap_cx, 0.055, ap_z), (ap_w + 0.04, 0.11, ap_d + 0.03), mats["walnut"], bevel=0.006))
    bk_static.append(bk.add_box("apoth_body", (ap_cx, 0.51, ap_z), (ap_w, 0.80, ap_d), mats["walnut"], bevel=0.005))
    bk_static.append(bk.add_box("apoth_top", (ap_cx, ap_h - 0.022, ap_z + 0.02), (ap_w + 0.08, 0.044, ap_d + 0.06), mats["mahogany"], bevel=0.008))
    # 6 columns x 4 rows = 24 individually beveled apothecary drawers with curved brass cup pulls!
    n_cols, n_rows = 6, 4
    dw = (ap_w - 0.16) / n_cols
    dh = 0.74 / n_rows
    for r in range(n_rows):
        dy = 0.16 + (r + 0.5) * dh
        for c in range(n_cols):
            dx = (ap_cx - ap_w * 0.5 + 0.08) + (c + 0.5) * dw
            bk_static.append(bk.add_box(f"apoth_drw_{r}_{c}", (dx, dy, ap_z + ap_d * 0.5 + 0.012), (dw - 0.022, dh - 0.022, 0.024), mats["mahogany"], bevel=0.004))
            # Brass cup pull
            bk_static.append(bk.add_cylinder(f"apoth_pull_{r}_{c}", (dx, dy + 0.006, ap_z + ap_d * 0.5 + 0.030), 0.026, 0.022, 0.018, mats["gilt"], segs=10, axis="Z"))

    # Apothecary Top Curios: 3-Branch Lit Brass Candelabra, Cloche Bell Jar, Brass Urn & Book Stack
    for ci, cx_c in enumerate((-1.54, -1.44, -1.34)):
        bk_static.extend(add_brass_candlestick(
            f"apoth_candle_{ci}", (cx_c, ap_h, ap_z + 0.02), 0.24 + (ci == 1) * 0.07,
            mats["brass"], mats["wax_ivory"], mats["emissive_candle"], lit=True,
        ))
    bk_static.append(add_porcelain_vase("apoth_urn", (-0.18, ap_h, ap_z + 0.02), 0.85, "ginger_jar", mats["ceramic_dark"]))
    bk_static.append(add_book_row("apoth_books_r", (0.52, ap_h, ap_z), 0.68, 0.30, 0.24, mats["book_spines"], axis="X", seed=88))
    bk_static.append(bk.add_box("apoth_flat_book1", (-0.86, ap_h + 0.025, ap_z + 0.04), (0.30, 0.05, 0.22), mats["book_spines"], bevel=0.004))
    bk_static.append(bk.add_box("apoth_flat_book2", (-0.85, ap_h + 0.072, ap_z + 0.04), (0.27, 0.045, 0.20), mats["mahogany"], bevel=0.004))

    # 3. Ornate Gilded Baroque Wall Mirror above Apothecary Left (X = -0.92, Y = 1.92, Z = -8.45)
    mx, my, mz = -0.92, 1.92, -D + 0.045
    mw, mh = 0.84, 1.18
    # Multi-tiered embossed gilded baroque outer frame + sculpted floral crest top!
    bk_static.append(bk.add_box("mirror_frame_l", (mx - mw * 0.5, my, mz), (0.085, mh + 0.06, 0.075), mats["brass_embossed"], bevel=0.012))
    bk_static.append(bk.add_box("mirror_frame_r", (mx + mw * 0.5, my, mz), (0.085, mh + 0.06, 0.075), mats["brass_embossed"], bevel=0.012))
    bk_static.append(bk.add_box("mirror_frame_b", (mx, my - mh * 0.5, mz), (mw + 0.09, 0.085, 0.075), mats["brass_embossed"], bevel=0.012))
    bk_static.append(bk.add_box("mirror_frame_t", (mx, my + mh * 0.5, mz), (mw + 0.09, 0.095, 0.080), mats["brass_embossed"], bevel=0.014))
    # Baroque sculpted multi-scroll cartouche crest on top of mirror
    for sgn in (-1.0, 1.0):
        scroll_pts = [
            (mx + sgn * 0.36, my + mh * 0.5 + 0.03, mz + 0.012),
            (mx + sgn * 0.24, my + mh * 0.5 + 0.11, mz + 0.014),
            (mx + sgn * 0.11, my + mh * 0.5 + 0.15, mz + 0.018),
            (mx + sgn * 0.04, my + mh * 0.5 + 0.10, mz + 0.015),
        ]
        bk_static.append(add_tube_path(f"mirror_scroll_{sgn:.0f}", scroll_pts, 0.036, mats["brass_embossed"], segs=10))
        bk_static.append(add_uv_sphere(f"mirror_volute_{sgn:.0f}", (mx + sgn * 0.25, my + mh * 0.5 + 0.09, mz + 0.020), 0.044, mats["gilt"], segs=10, rings=6, scale_xyz=(1.2, 0.85, 0.5)))
    bk_static.append(add_uv_sphere("mirror_crest_shell", (mx, my + mh * 0.5 + 0.16, mz + 0.024), 0.072, mats["brass_embossed"], segs=12, rings=8, scale_xyz=(1.4, 1.05, 0.45)))
    # Antique reflective silver mirror glass pane
    bk_static.append(add_facing_panel("mirror_glass_plate", (mx, my, mz + 0.008), mw - 0.06, mh - 0.06, mats["mirror_silver"], facing="+Z", thickness=0.012))

    # 4. Two Floating Walnut Display Shelves above Apothecary Right (X = +0.34, Y = 1.66 & 2.04)
    for si, sy in enumerate((1.66, 2.04)):
        bk_static.append(bk.add_box(f"back_float_shelf_{si}", (0.34, sy, -D + 0.14), (0.96, 0.038, 0.26), mats["walnut"], bevel=0.005))
        for bx_off in (-0.36, 0.36):
            bk_static.append(bk.add_box(f"back_shelf_brk_{si}_{bx_off:.2f}", (0.34 + bx_off, sy - 0.09, -D + 0.10), (0.036, 0.16, 0.18), mats["walnut"], bevel=0.004))
    bk_static.append(add_porcelain_vase("back_sh_vase_01", (0.04, 2.06, -D + 0.14), 0.62, "bottle", mats["porcelain"]))
    bk_static.append(add_porcelain_vase("back_sh_vase_02", (0.36, 2.06, -D + 0.14), 0.72, "baluster", mats["ceramic_dark"]))
    bk_static.append(add_porcelain_vase("back_sh_vase_03", (0.64, 2.06, -D + 0.14), 0.58, "ginger_jar", mats["porcelain"]))
    bk_static.append(add_mantel_clock("back_sh_clock_01", (0.14, 1.68, -D + 0.14), 0.0, 0.85, mats["walnut"], mats["brass"], mats["clock_dial"]))
    bk_static.append(add_mantel_clock("back_sh_clock_02", (0.56, 1.68, -D + 0.14), 0.0, 0.78, mats["mahogany"], mats["gilt"], mats["clock_dial"]))

    # 5. Framed Antique Oil Portrait on Far Back-Right Wall (X = +3.18, Y = 2.02, Z = -8.45)
    bk_static.append(bk.add_box("back_portrait_frame", (3.18, 2.02, -D + 0.035), (0.68, 0.86, 0.055), mats["gilt"], bevel=0.008))
    bk_static.append(add_facing_panel("back_portrait_canvas", (3.18, 2.02, -D + 0.064), 0.56, 0.74, mats["oil_portrait"], facing="+Z", thickness=0.008))

    bk.join_objects_into("back_wall_credenza_mirror_and_cabinet", bk_static, parent=back_grp)

    # =========================================================================
    # RIGHT WALL (+X): COLLECTOR'S READING NOOK, 2 WINGBACK CHAIRS, SIDE TABLE,
    #                  READING STOOL, 2 GLASS VITRINES, OIL PAINTING & WALL CLOCKS
    # =========================================================================
    right_grp = bk.make_empty_group("right_reading_nook_zone", parent=root)
    rt_static = []
    rt_glass = []

    # 1. Two Tall Narrow Glass-Front Dark Walnut Curio Vitrines (Front-Right Z = -1.78, Rear-Right Z = -6.95)
    for vi, vz in enumerate((-1.78, -6.95)):
        vx = HW - 0.30  # X = 3.95, 0.56m deep, 0.92m wide, 2.38m tall
        vd, vw = 0.56, 0.92
        # Lower paneled cabinet base (Y = 0 .. 0.62m)
        rt_static.append(bk.add_box(f"vit_{vi}_base", (vx, 0.31, vz), (vd, 0.62, vw), mats["walnut"], bevel=0.006))
        rt_static.append(bk.add_box(f"vit_{vi}_base_pan", (vx - vd * 0.5 - 0.008, 0.32, vz), (0.020, 0.40, vw - 0.16), mats["mahogany"], bevel=0.005))
        rt_static.append(bk.add_box(f"vit_{vi}_ledge", (vx - 0.015, 0.635, vz), (vd + 0.05, 0.04, vw + 0.05), mats["walnut"], bevel=0.006))
        # Back walnut panel + 4 corner stiles + top molded cornice (Y = 0.65 .. 2.38m)
        rt_static.append(bk.add_box(f"vit_{vi}_back", (HW - 0.035, 1.48, vz), (0.04, 1.72, vw - 0.04), mats["walnut"]))
        for sx in (-vd * 0.5 + 0.03, vd * 0.5 - 0.03):
            for sz in (-vw * 0.5 + 0.03, vw * 0.5 - 0.03):
                rt_static.append(bk.add_box(f"vit_{vi}_post_{sx:.2f}_{sz:.2f}", (vx + sx, 1.48, vz + sz), (0.055, 1.66, 0.055), mats["walnut"], bevel=0.004))
        rt_static.append(bk.add_box(f"vit_{vi}_crown", (vx - 0.02, 2.32, vz), (vd + 0.08, 0.11, vw + 0.09), mats["walnut"], bevel=0.008))
        rt_static.append(bk.add_box(f"vit_{vi}_crown_lip", (vx - 0.035, 2.39, vz), (vd + 0.12, 0.05, vw + 0.14), mats["walnut"], bevel=0.008))
        # Warm top showcase accent light inside vitrine
        rt_static.append(bk.add_box(f"vit_{vi}_light", (vx - 0.06, 2.25, vz), (0.03, 0.016, vw - 0.18), mats["light_cove"]))
        # 3 internal shelves + curated curios (porcelain ginger jar, brass mantel clocks, small globe/urns!)
        for si, sy in enumerate((0.66, 1.18, 1.72)):
            if si > 0:
                rt_static.append(bk.add_box(f"vit_{vi}_sh_{si}", (vx, sy - 0.012, vz), (vd - 0.08, 0.022, vw - 0.10), mats["walnut"], bevel=0.003))
            if si == 0:
                rt_static.append(add_porcelain_vase(f"vit_{vi}_jar", (vx, sy, vz), 0.92, "ginger_jar", mats["porcelain"]))
            elif si == 1:
                rt_static.append(build_armillary_sphere(f"vit_{vi}_arm", (vx, sy, vz - 0.18), 0.10, mats))
                rt_static.append(add_porcelain_vase(f"vit_{vi}_urn", (vx, sy, vz + 0.20), 0.72, "bottle", mats["ceramic_dark"]))
            else:
                rt_static.append(add_mantel_clock(f"vit_{vi}_clk1", (vx, sy, vz - 0.18), -math.pi * 0.5, 0.90, mats["brass"], mats["gilt"], mats["clock_dial"]))
                rt_static.append(add_mantel_clock(f"vit_{vi}_clk2", (vx, sy, vz + 0.20), -math.pi * 0.5, 0.84, mats["walnut"], mats["brass"], mats["clock_dial"]))
        # Single-sided crystal-clear vitrine glass (front -X + sides +Z/-Z)
        rt_glass.append(bk.add_panel_quad(f"vit_{vi}_glass_front", (vx - vd * 0.5 + 0.025, 1.47, vz), vw - 0.10, 1.60, mats["glass_display"], facing="-X", thickness=0.010))
        rt_glass.append(bk.add_panel_quad(f"vit_{vi}_glass_s1", (vx, 1.47, vz + vw * 0.5 - 0.025), vd - 0.10, 1.60, mats["glass_display"], facing="+Z", thickness=0.010))
        rt_glass.append(bk.add_panel_quad(f"vit_{vi}_glass_s2", (vx, 1.47, vz - vw * 0.5 + 0.025), vd - 0.10, 1.60, mats["glass_display"], facing="-Z", thickness=0.010))

    # 2. Round Turned Walnut Side Table between the 2 Wingback Armchairs (X = +3.38, Z = -4.25, H = 0.66m)
    tx, tz = 3.38, -4.25
    # Turned baluster central column
    ped_prof = [
        (0.055, 0.14), (0.042, 0.20), (0.072, 0.28), (0.044, 0.38),
        (0.036, 0.48), (0.056, 0.56), (0.082, 0.62),
    ]
    rt_static.append(bk.add_lathe("side_table_pedestal", (tx, 0.0, tz), ped_prof, mats["walnut"], segs=18, smooth=True))
    # 3 curved tripod cabriole legs
    for i in range(3):
        ang = math.radians(i * 120 + 30)
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (tx + ca * 0.04, 0.18, tz + sa * 0.04),
            (tx + ca * 0.16, 0.13, tz + sa * 0.16),
            (tx + ca * 0.28, 0.05, tz + sa * 0.28),
            (tx + ca * 0.34, 0.015, tz + sa * 0.34),
        ]
        rt_static.append(add_tube_path(f"side_table_leg_{i}", pts, 0.022, mats["walnut"], segs=10))
    # Molded round walnut tabletop (`Y = 0.66m`)
    rt_static.append(bk.add_cylinder("side_table_apron", (tx, 0.625, tz), 0.38, 0.38, 0.036, mats["walnut"], segs=28))
    rt_static.append(bk.add_cylinder("side_table_top", (tx, 0.648, tz), 0.43, 0.44, 0.026, mats["mahogany"], segs=28))
    # Table Props: Glowing Pleated Vintage Table Lamp (`emissive_table_lamp`), Brass Armillary Globe & Vintage Book!
    rt_static.append(build_pleated_table_lamp("reading_nook_table_lamp", (tx + 0.06, 0.661, tz - 0.08), mats))
    rt_static.append(build_armillary_sphere("reading_nook_armillary", (tx - 0.15, 0.661, tz + 0.15), 0.115, mats))
    rt_static.append(bk.add_box("side_table_book", (tx - 0.14, 0.678, tz - 0.14), (0.20, 0.034, 0.15), mats["book_spines"], rot_y=math.radians(24), bevel=0.003))

    # 3. Large Gilded Framed Oil Landscape Painting on Right Wall (X = +4.21, Y = 2.12, Z = -4.25)
    rt_static.append(bk.add_box("oil_paint_frame_outer", (HW - 0.040, 2.12, -4.25), (0.068, 1.04, 1.38), mats["brass_embossed"], bevel=0.014))
    rt_static.append(bk.add_box("oil_paint_frame_inner", (HW - 0.066, 2.12, -4.25), (0.030, 0.90, 1.24), mats["gilt"], bevel=0.008))
    rt_static.append(add_facing_panel("oil_paint_canvas", (HW - 0.078, 2.12, -4.25), 1.16, 0.82, mats["oil_landscape"], facing="-X", thickness=0.008))

    # 4. Two Antique Hanging Wooden Pendulum Wall Clocks flanking the Painting on Right Wall
    rt_static.append(build_hanging_wall_clock("wall_clock_regulator", HW, 2.08, -5.60, "regulator", mats))
    rt_static.append(build_hanging_wall_clock("wall_clock_banjo", HW, 2.06, -2.92, "banjo", mats))

    # 5. Front Storefront Bay Window Curio Displays (sitting on interior window display sills Y = 0.676m!)
    sill_top = win_sill + 0.056  # 0.676m
    # Left Bay Window (X in [-3.45, -1.15], Z = -0.58)
    rt_static.append(add_porcelain_vase("win_l_ginger_jar", (-3.12, sill_top, -0.56), 1.25, "ginger_jar", mats["porcelain"]))
    rt_static.append(build_brass_telescope("win_l_telescope", (-2.28, sill_top, -0.58), math.radians(52), math.radians(24), mats))
    rt_static.append(add_porcelain_vase("win_l_baluster_vase", (-1.42, sill_top, -0.56), 1.20, "baluster", mats["porcelain"]))
    # Right Bay Window (X in [+1.15, +3.45], Z = -0.58)
    rt_static.append(add_porcelain_vase("win_r_ginger_jar", (1.42, sill_top, -0.56), 1.18, "ginger_jar", mats["porcelain"]))
    rt_static.append(build_brass_telescope("win_r_telescope", (2.28, sill_top, -0.58), math.radians(-52), math.radians(22), mats))
    rt_static.append(build_antique_globe("win_r_globe", (3.12, sill_top, -0.56), 0.24, mats))

    bk.join_objects_into("right_vitrines_table_art_and_window_displays", rt_static, parent=right_grp)
    bk.join_objects_into("right_vitrines_glass", rt_glass, parent=right_grp)

    # =========================================================================
    # STANDALONE NAMED SEAT FURNITURE (world-scanner + affordance-detector contract!)
    # Seat tops STRICTLY at Y = 0.46m, generous clear floor in front!
    # =========================================================================
    # 1 & 2. Two Vintage Tufted Dark-Brown Leather Wingback Armchairs flanking the Side Table
    build_wingback_armchair("chair_armchair_01", (2.98, -5.22), math.radians(-54), mats, parent=root)
    build_wingback_armchair("chair_armchair_02", (2.98, -3.28), math.radians(-126), mats, parent=root)
    # 3. Compact Antique Upholstered Reading Stool near Front-Right Vitrine (clear of Cam 02/03/04!)
    build_reading_stool("chair_stool_reading", (2.82, -1.78), math.radians(-18), mats, parent=root)

    # =========================================================================
    # TRIANGULATE ALL NGONS (0 MikkTSpace tangent warnings!), AUDIT & EXPORT GLB
    # =========================================================================
    _triangulate_ngons_all()

    bk.audit_scene_and_export(
        glb_path=glb_path,
        expected_w=W,
        expected_d=D,
        expected_h=H,
        door_clear_w=1.40,
        door_clear_h=2.28,
        required_materials=[
            "glass_storefront",
            "light_cove",
            "emissive_sign_antique_shop",
            "emissive_banker_lamp",
            "emissive_chandelier_warm",
            "emissive_table_lamp",
        ],
    )


if __name__ == "__main__":
    build_antique_shop()
