#!/usr/bin/env python3
"""Procedural PBR texture generator + Blender 5.3 3D builder for FreeBlock Ramen Shop.
Produces: public/worlds/assets/shops/mod_ramen_shop.glb

Dual-mode entry point:
  - Python >= 3.10 (`python3.11 build_ramen_shop.py --gen-textures`): generates all
    procedural PBR texture triplets and custom Japanese signage/menu/lantern art into
    `build_tmp/ramen_shop/textures/`.
  - Blender 5.3 (`blender --background --python tools/shop-craft/build_ramen_shop.py`):
    invokes system Python to refresh textures, builds the 8.0m x 7.5m x 3.4m walk-in
    Ramen Shop strictly matching refs/ramen_shop/01..06.jpg, runs pre-export audit, and
    exports Meshopt+WebP GLB with MikkTSpace tangents.
"""

import math
import os
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
TEX_DIR = os.path.join(REPO_ROOT, "build_tmp", "ramen_shop", "textures")
GLB_OUT = os.path.join(REPO_ROOT, "public", "worlds", "assets", "shops", "mod_ramen_shop.glb")

if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)


# ==============================================================================
# PART 1: PROCEDURAL PBR TEXTURES & JAPANESE ARTWORK (RUNS IN PYTHON >= 3.10)
# ==============================================================================

def _find_cjk_font(size: int):
    from PIL import ImageFont
    candidates = [
        "/System/Library/Fonts/Hiragino Sans GB.ttc",
        "/System/Library/Fonts/Supplemental/Songti.ttc",
        "/System/Library/Fonts/AppleSDGothicNeo.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def _find_latin_bold_font(size: int):
    from PIL import ImageFont
    candidates = [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def gen_charred_cedar_horizontal(out_dir: str, prefix: str = "charred_cedar", size: int = 512, seed: int = 101):
    """Crisp horizontal shou sugi ban charred Japanese cedar weatherboard siding."""
    import numpy as np
    import tex_gen

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n_fine = tex_gen.fbm(size, 24, 3, seed)
    n_coarse = tex_gen.fbm(size, 6, 3, seed + 13)
    # Stretched horizontal fiber streaks
    rng = np.random.default_rng(seed + 19)
    h_streaks = rng.normal(0.0, 0.08, (size, 1)).astype(np.float32)
    h_streaks = np.repeat(h_streaks, size, axis=1)

    planks = 8
    p_idx = np.floor(y * planks).astype(int) % planks
    ly = (y * planks) % 1.0
    seam = ly < 0.065
    bevel = np.clip((ly - 0.065) / 0.09, 0.0, 1.0)
    # Straight subtle charred wood grain (minimal warp, crisp plank profile)
    grain = 0.5 + 0.5 * np.sin((y * planks * 18.0 + n_coarse * 0.55 + n_fine * 0.30) * math.pi)
    pvar = rng.uniform(-0.16, 0.16, planks)[p_idx]

    base = np.array((25.0, 22.0, 20.0), dtype=np.float32)[None, None, :]
    ember = np.array((44.0, 34.0, 26.0), dtype=np.float32)[None, None, :]
    alb = base * (1.0 + pvar[..., None]) + (ember - base) * (grain[..., None] * 0.42 + n_coarse[..., None] * 0.22)
    alb *= (0.78 + 0.22 * bevel[..., None] + h_streaks[..., None] * 0.6)
    alb = np.where(seam[..., None], alb * 0.25, alb)

    height = np.where(seam, 0.08, 0.48 + 0.34 * bevel + 0.10 * grain + 0.05 * n_fine)
    rough = np.where(seam, 0.94, np.clip(0.68 + 0.14 * (1.0 - grain) + 0.08 * (n_coarse - 0.5), 0.46, 0.92))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.8)


def gen_hinoki_slab(out_dir: str, prefix: str = "hinoki_pale", size: int = 512, seed: int = 111):
    """Straight-grained oiled pale golden-honey hinoki cypress lumber slab."""
    import numpy as np
    import tex_gen

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n_fine = tex_gen.fbm(size, 18, 3, seed)
    n_coarse = tex_gen.fbm(size, 4, 3, seed + 19)

    # Fine, straight longitudinal cypress wood grain (gentle drift, ZERO marble swirl)
    rng = np.random.default_rng(seed + 7)
    fiber_rows = rng.normal(0.0, 0.035, (size, 1)).astype(np.float32)
    fiber_rows = np.repeat(fiber_rows, size, axis=1)
    grain_main = 0.5 + 0.5 * np.sin((y * 34.0 + n_coarse * 0.55 + n_fine * 0.18) * math.pi)
    grain_fine = 0.5 + 0.5 * np.sin((y * 110.0 + n_coarse * 0.85) * math.pi)
    # Subtle 3-board butcher-join lamination lines
    seam = ((y * 3.0) % 1.0) < 0.008

    base = np.array((206.0, 158.0, 102.0), dtype=np.float32)[None, None, :]
    light = np.array((228.0, 184.0, 128.0), dtype=np.float32)[None, None, :]
    dark = np.array((172.0, 124.0, 74.0), dtype=np.float32)[None, None, :]

    alb = base * 0.52 + light * (0.34 * grain_main[..., None]) + dark * (0.16 * (1.0 - grain_main[..., None]))
    alb *= (0.95 + 0.05 * grain_fine[..., None] + fiber_rows[..., None] + 0.06 * (n_coarse[..., None] - 0.5))
    alb = np.where(seam[..., None], alb * 0.80, alb)

    height = np.where(seam, 0.42, 0.68 + 0.14 * grain_main + 0.08 * grain_fine + 0.04 * n_fine)
    rough = np.where(seam, 0.62, np.clip(0.42 + 0.10 * (1.0 - grain_main) + 0.06 * (n_coarse - 0.5), 0.30, 0.60))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.1)


def gen_japanese_timber(out_dir: str, prefix: str, base_rgb=(64, 39, 24), plank_cols: int = 8,
                        seam_width: float = 0.028, rough_base: float = 0.52, size: int = 512, seed: int = 21):
    """Straight-grained rich dark Japanese cedar/walnut timber without noisy swirl."""
    import numpy as np
    import tex_gen

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n_fine = tex_gen.fbm(size, 16, 3, seed)
    n_coarse = tex_gen.fbm(size, 4, 3, seed + 5)

    p_idx = np.floor(x * plank_cols).astype(int) % plank_cols
    lx = (x * plank_cols) % 1.0
    seam = (lx < seam_width) if plank_cols > 1 else np.zeros((size, size), dtype=bool)
    # Crisp vertical straight timber fibers
    grain = 0.5 + 0.5 * np.sin((x * max(plank_cols, 4) * 14.0 + n_coarse * 0.65 + n_fine * 0.25) * math.pi)
    fine_g = 0.5 + 0.5 * np.sin((x * max(plank_cols, 4) * 42.0 + n_coarse * 0.9) * math.pi)
    rng = np.random.default_rng(seed + 55)
    pvar = rng.uniform(-0.12, 0.12, max(plank_cols, 1))[p_idx]

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (1.0 + pvar[..., None] + (grain[..., None] - 0.5) * 0.18 + (fine_g[..., None] - 0.5) * 0.08 + (n_coarse[..., None] - 0.5) * 0.10)
    alb = np.where(seam[..., None], alb * 0.30, alb)

    height = np.where(seam, 0.16, 0.68 + 0.14 * grain + 0.06 * fine_g + 0.04 * n_fine)
    rough = np.where(seam, 0.88, np.clip(rough_base + 0.12 * (1.0 - grain) + 0.08 * (n_coarse - 0.5), 0.32, 0.82))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.2)


def gen_stoneware_speckled(out_dir: str, prefix: str = "ceramic_stoneware", size: int = 512, seed: int = 121):
    """Artisanal Japanese speckled stoneware ceramic with subtle wheel-thrown ridges."""
    import numpy as np
    import tex_gen

    y = np.arange(size, dtype=np.float32)[:, None] / size
    n1 = tex_gen.fbm(size, 10, 3, seed)
    n2 = tex_gen.fbm(size, 44, 3, seed + 7)
    rings = 0.5 + 0.5 * np.sin((y * 56.0 + n1 * 0.8) * math.pi)

    rng = np.random.default_rng(seed + 55)
    speck_mask = rng.random((size, size)) > 0.984
    base = np.array((162.0, 148.0, 128.0), dtype=np.float32)[None, None, :]
    alb = base * (0.88 + 0.14 * n1[..., None] + 0.06 * rings[..., None])
    alb = np.where(speck_mask[..., None], np.array((52.0, 40.0, 32.0), dtype=np.float32), alb)

    height = 0.58 + 0.22 * rings + 0.10 * n2
    rough = np.where(speck_mask, 0.60, np.clip(0.30 + 0.12 * (n1 - 0.5), 0.20, 0.48))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.8)


def gen_slate_floor(out_dir: str, prefix: str = "floor_slate", size: int = 512, seed: int = 131):
    """Deep charcoal-slate Japanese stone floor tiles with fine grout and rich mineral mottling."""
    import numpy as np
    import tex_gen

    n1 = tex_gen.fbm(size, 7, 4, seed)
    n2 = tex_gen.fbm(size, 22, 4, seed + 17)
    n3 = tex_gen.fbm(size, 48, 3, seed + 31)
    rows, cols = 4, 4
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    rh = size / rows
    cw = size / cols
    ri = (y // rh).astype(int)
    xs = (x + (ri % 2) * (cw * 0.5)) % size
    ci = (xs // cw).astype(int)
    ly = (y % rh) / rh
    lx = (xs % cw) / cw
    grout = (ly < 0.018) | (lx < 0.018)

    rng = np.random.default_rng(seed + 77)
    tvar = rng.uniform(-0.18, 0.18, (rows + 2, cols + 2))[ri % rows, ci % cols]
    base = np.array((42.0, 44.0, 46.0), dtype=np.float32)[None, None, :]
    warm_vein = np.array((62.0, 58.0, 52.0), dtype=np.float32)[None, None, :]
    alb = base * (1.0 + tvar[..., None] + (n1[..., None] - 0.5) * 0.36) + (warm_vein - base) * (n2[..., None] * 0.32)
    grout_col = np.array((22.0, 23.0, 25.0), dtype=np.float32)[None, None, :]
    alb = np.where(grout[..., None], grout_col * (0.85 + 0.3 * n3[..., None]), alb)

    edge = np.minimum(np.minimum(ly, 1.0 - ly), np.minimum(lx, 1.0 - lx))
    bevel = np.clip(edge / 0.04, 0.0, 1.0)
    height = np.where(grout, 0.18, 0.55 + 0.18 * bevel + 0.16 * n1 + 0.10 * n2)
    rough = np.where(grout, 0.92, np.clip(0.46 + 0.20 * (n1 - 0.5) + 0.10 * (n2 - 0.5), 0.26, 0.72))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.8)


def gen_kawara_tile(out_dir: str, prefix: str = "roof_kawara", size: int = 512, seed: int = 141):
    """Dark glazed charcoal-blue-grey Japanese kawara ceramic roof tile texture."""
    import numpy as np
    import tex_gen

    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n1 = tex_gen.fbm(size, 10, 3, seed)
    wave = 0.5 + 0.5 * np.cos(x * 8.0 * 2.0 * math.pi)
    course = (y * 8.0) % 1.0
    lap = course < 0.08
    base = np.array((40.0, 46.0, 54.0), dtype=np.float32)[None, None, :]
    alb = base * (0.72 + 0.38 * wave[..., None] + 0.14 * (n1[..., None] - 0.5))
    alb = np.where(lap[..., None], alb * 0.40, alb)

    height = np.where(lap, 0.15, 0.34 + 0.54 * wave + 0.10 * course)
    rough = np.where(lap, 0.80, np.clip(0.30 + 0.16 * (1.0 - wave) + 0.08 * (n1 - 0.5), 0.16, 0.62))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.08, normal_strength=4.6)


def gen_ramen_sign_texture(out_path: str):
    """Vertical warm amber-cream backlit lightbox sign reading RAMEN in bold charcoal."""
    from PIL import Image, ImageDraw
    import numpy as np

    w, h = 256, 1024
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w - 0.5) * 2.0
    ny = (yy / h - 0.5) * 2.0
    vig = np.clip(1.0 - 0.22 * (nx * nx) - 0.12 * (ny * ny), 0.68, 1.0)
    # Rich golden amber-cream so AgX keeps warm glow without white clipping
    bg = np.stack([
        255.0 * vig,
        204.0 * vig,
        118.0 * vig,
    ], axis=-1)
    img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGB")
    draw = ImageDraw.Draw(img)
    draw.rectangle([10, 10, w - 10, h - 10], outline=(98, 62, 32), width=6)

    font = _find_latin_bold_font(156)
    chars = list("RAMEN")
    top_pad, bot_pad = 42, 42
    step = (h - top_pad - bot_pad) / len(chars)
    for i, ch in enumerate(chars):
        bbox = draw.textbbox((0, 0), ch, font=font)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        cx = (w - tw) // 2 - bbox[0]
        cy = int(top_pad + i * step + (step - th) * 0.5) - bbox[1]
        # Slight bold stroke by drawing at 1px offsets for crisp legibility at distance
        for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1), (0, 0)):
            draw.text((cx + ox, cy + oy), ch, fill=(24, 14, 10), font=font)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path)


def gen_lantern_textures(out_dir: str):
    """Warm golden-ivory ribbed washi lanterns tuned for AgX tone mapping (zero white washout)."""
    from PIL import Image, ImageDraw
    import numpy as np
    import tex_gen

    size = 512
    y = np.arange(size, dtype=np.float32)[:, None] / size
    n1 = tex_gen.fbm(size, 12, 3, 211)
    # Warm golden center glow tapering smoothly to rich amber at top & bottom poles
    glow = 0.68 + 0.34 * (np.sin(y * math.pi) ** 0.72)
    # Crisp dark-amber horizontal bamboo ribs (14 ribs) clearly visible under AgX
    rib_phase = (y * 14.0) % 1.0
    rib_dark = np.where((rib_phase < 0.085) | (rib_phase > 0.915), 0.64, 1.0)
    washi = np.stack([
        255.0 * glow * rib_dark * (0.95 + 0.06 * n1),
        204.0 * glow * rib_dark * (0.94 + 0.07 * n1),
        122.0 * glow * rib_dark * (0.92 + 0.08 * n1),
    ], axis=-1)
    os.makedirs(out_dir, exist_ok=True)
    img_washi = Image.fromarray(np.clip(washi, 0, 255).astype(np.uint8), "RGB")
    img_washi.save(os.path.join(out_dir, "lantern_washi_emissive.png"))

    # Exterior chochin version with crisp dark sumi circular crest on front (u=0.5) & angled-left (u=0.0) faces
    img_chochin = img_washi.copy()
    draw = ImageDraw.Draw(img_chochin)
    font = _find_cjk_font(70)
    text = "麺"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    # Center front (+Z, u=0.5) plus subtle rear crest (u=0.0 wrap)
    for cx in (int(size * 0.46),):
        cy, r = size // 2, 76
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(28, 16, 10), width=8)
        draw.ellipse([cx - r + 13, cy - r + 13, cx + r - 13, cy + r - 13], outline=(54, 34, 20), width=3)
        for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1), (0, 0)):
            draw.text((cx - tw // 2 - bbox[0] + ox, cy - th // 2 - bbox[1] + oy), text, fill=(24, 14, 8), font=font)
    img_chochin.save(os.path.join(out_dir, "lantern_chochin_emissive.png"))


def gen_menu_plaques_pbr(out_dir: str, prefix: str = "menu_plaques"):
    """12-plaque wooden Japanese ramen menu calligraphy strip (Albedo + Normal + ORM)."""
    from PIL import Image, ImageDraw
    import numpy as np
    import tex_gen

    w, h = 1024, 512
    n_wood = tex_gen.fbm(w, 14, 3, 251)[:h, :w]
    base = np.array((178.0, 132.0, 82.0), dtype=np.float32)[None, None, :]
    alb = base * (0.90 + 0.16 * n_wood[..., None])
    img = Image.fromarray(np.clip(alb, 0, 255).astype(np.uint8), "RGB")
    draw = ImageDraw.Draw(img)

    items = [
        ("醤油麺", "850"),
        ("味噌麺", "900"),
        ("豚骨麺", "920"),
        ("塩拉麺", "850"),
        ("叉焼麺", "1100"),
        ("味玉麺", "980"),
        ("辛味噌", "950"),
        ("つけ麺", "950"),
        ("焼餃子", "450"),
        ("炒飯", "680"),
        ("替え玉", "150"),
        ("生麦酒", "550"),
    ]
    n_cols = len(items)
    col_w = w / n_cols
    font_jp = _find_cjk_font(46)
    font_num = _find_latin_bold_font(28)

    for idx, (label, price) in enumerate(items):
        x0 = int(idx * col_w)
        x1 = int((idx + 1) * col_w)
        shade = (idx % 3 - 1) * 10
        draw.rectangle([x0 + 3, 8, x1 - 3, h - 8],
                       fill=(186 + shade, 134 + shade, 76 + shade),
                       outline=(68, 42, 22), width=4)
        # Small top hanging nail hole accent
        draw.ellipse([int((x0 + x1) * 0.5) - 4, 15, int((x0 + x1) * 0.5) + 4, 23], fill=(42, 26, 16))
        chars = list(label)
        start_y = 34
        step_y = 88
        for ci, ch in enumerate(chars):
            bbox = draw.textbbox((0, 0), ch, font=font_jp)
            tw = bbox[2] - bbox[0]
            cx = int((x0 + x1) * 0.5 - tw * 0.5) - bbox[0]
            cy = start_y + ci * step_y - bbox[1]
            for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 0)):
                draw.text((cx + ox, cy + oy), ch, fill=(22, 14, 9), font=font_jp)
        pb = draw.textbbox((0, 0), price, font=font_num)
        pw = pb[2] - pb[0]
        draw.text((int((x0 + x1) * 0.5 - pw * 0.5) - pb[0], h - 66), price, fill=(92, 26, 14), font=font_num)

    alb_arr = np.asarray(img, dtype=np.float32)
    xx = np.arange(w)[None, :]
    gap = (xx % int(col_w)) < 4
    height = np.where(gap, 0.15, 0.72 + 0.16 * n_wood)
    rough = np.where(gap, 0.90, np.clip(0.56 + 0.10 * (n_wood - 0.5), 0.38, 0.78))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb_arr, height, rough, 0.0, normal_strength=2.2)


def generate_all_textures():
    """Generate all shop-specific PBR textures and signage art into TEX_DIR."""
    import tex_gen

    os.makedirs(TEX_DIR, exist_ok=True)
    # Custom Ramen Shop textures
    gen_charred_cedar_horizontal(TEX_DIR, "charred_cedar", size=512, seed=101)
    gen_hinoki_slab(TEX_DIR, "hinoki_pale", size=512, seed=111)
    gen_stoneware_speckled(TEX_DIR, "ceramic_stoneware", size=512, seed=121)
    gen_slate_floor(TEX_DIR, "floor_slate", size=512, seed=131)
    gen_kawara_tile(TEX_DIR, "roof_kawara", size=512, seed=141)
    gen_ramen_sign_texture(os.path.join(TEX_DIR, "sign_ramen_emissive.png"))
    gen_lantern_textures(TEX_DIR)
    gen_menu_plaques_pbr(TEX_DIR, "menu_plaques")

    # Crisp straight-grain Japanese dark cedar/walnut timbers tuned to Refs 01-06
    gen_japanese_timber(TEX_DIR, "cedar_dark", base_rgb=(64, 40, 25), plank_cols=4, seam_width=0.02, rough_base=0.50, size=512, seed=21)
    gen_japanese_timber(TEX_DIR, "cedar_wainscot", base_rgb=(54, 34, 21), plank_cols=10, seam_width=0.042, rough_base=0.52, size=512, seed=29)
    gen_japanese_timber(TEX_DIR, "cedar_slats", base_rgb=(78, 49, 29), plank_cols=6, seam_width=0.02, rough_base=0.48, size=512, seed=37)
    gen_japanese_timber(TEX_DIR, "cedar_stool", base_rgb=(88, 56, 34), plank_cols=2, seam_width=0.01, rough_base=0.44, size=512, seed=39)
    gen_japanese_timber(TEX_DIR, "bamboo_pale", base_rgb=(194, 156, 102), plank_cols=8, seam_width=0.018, rough_base=0.50, size=512, seed=43)

    # Glazed ceramic kitchen tiles (vintage olive-cream-sage)
    tex_gen.gen_tile(TEX_DIR, "kitchen_tile", tile_rgb=(144, 140, 104), grout_rgb=(76, 72, 58),
                     rows=8, cols=8, stagger=False, rough_base=0.22, size=512, seed=53)
    # Warm aged beige-grey Japanese clay plaster
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "plaster_warm", base_rgb=(138, 126, 108),
                                    rough_base=0.86, grime=0.34, size=512, seed=61)
    # Dark basalt/slate foundation & counter plinth
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "stone_plinth", base_rgb=(46, 48, 52),
                                    rough_base=0.64, grime=0.28, size=512, seed=67)
    # Deep indigo woven linen noren
    tex_gen.gen_fabric(TEX_DIR, "noren_indigo", base_rgb=(22, 34, 62), rough_base=0.92, size=512, seed=73)
    # Brushed commercial stainless steel & dark cast iron
    tex_gen.gen_metal(TEX_DIR, "stainless_brushed", base_rgb=(188, 192, 196),
                      metallic=0.88, rough_base=0.26, brushed=True, size=512, seed=83)
    tex_gen.gen_metal(TEX_DIR, "dark_iron", base_rgb=(34, 36, 40),
                      metallic=0.74, rough_base=0.44, brushed=False, size=512, seed=89)
    # Deep espresso booth leather
    tex_gen.gen_leather(TEX_DIR, "leather_booth", base_rgb=(46, 28, 20),
                        tufted=False, rough_base=0.44, size=512, seed=97)
    # Accent culinary materials
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "broth_amber", base_rgb=(156, 78, 22),
                                    rough_base=0.16, grime=0.14, size=256, seed=107)
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "soy_dark", base_rgb=(24, 14, 10),
                                    rough_base=0.14, grime=0.06, size=256, seed=109)
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "cap_red", base_rgb=(176, 32, 22),
                                    rough_base=0.30, grime=0.08, size=256, seed=113)
    print(f"[TEX_GEN] Generated all Ramen Shop PBR textures in {TEX_DIR}")


# ==============================================================================
# PART 2: BLENDER 5.3 SCENE CONSTRUCTION
# ==============================================================================

def _find_tex_python() -> str:
    """Find a Python >= 3.10 interpreter with numpy and PIL installed."""
    candidates = [
        "/opt/homebrew/bin/python3.11",
        "/opt/homebrew/bin/python3.12",
        "/opt/homebrew/bin/python3.13",
        "/opt/homebrew/bin/python3",
        "python3",
    ]
    for exe in candidates:
        if exe != "python3" and not os.path.exists(exe):
            continue
        res = subprocess.run(
            [exe, "-c", "import sys, numpy, PIL; assert sys.version_info >= (3, 10)"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        if res.returncode == 0:
            return exe
    return "python3"


def build_blender_scene():
    import bpy
    import bmesh
    from mathutils import Matrix, Vector
    import blender_kit as bk

    # Ensure textures are freshly generated via Python >= 3.10 with numpy + PIL
    subprocess.run([_find_tex_python(), os.path.abspath(__file__), "--gen-textures"], check=True)

    bk.reset_scene()

    # Dimensions contract: 8.0m W x 7.5m D x 3.4m H
    W = 8.0
    D = 7.5
    H = 3.4
    HW = W * 0.5  # 4.0
    WALL_T = 0.32
    DOOR_W = 1.72  # >= 1.50m clear width
    DOOR_H = 2.76  # noren hangs in [2.23, 2.74] -> clear walk-in >= 2.23m
    WIN_SILL = 0.86
    WIN_TOP = 2.38

    # ------------------------------------------------------------------
    # MATERIALS (100% PBR wired + protected names)
    # ------------------------------------------------------------------
    mat_charred = bk.make_pbr_mat("mat_charred_cedar", TEX_DIR, "charred_cedar", uv_scale=(0.75, 0.75), normal_strength=0.9)
    mat_hinoki = bk.make_pbr_mat("mat_hinoki_pale", TEX_DIR, "hinoki_pale", uv_scale=(0.8, 0.8), normal_strength=0.45, clearcoat=0.06)
    mat_cedar = bk.make_pbr_mat("mat_cedar_dark", TEX_DIR, "cedar_dark", uv_scale=(0.85, 0.85), normal_strength=0.65)
    mat_wainscot = bk.make_pbr_mat("mat_cedar_wainscot", TEX_DIR, "cedar_wainscot", uv_scale=(0.95, 0.95), normal_strength=0.85)
    mat_slats = bk.make_pbr_mat("mat_cedar_slats", TEX_DIR, "cedar_slats", uv_scale=(0.9, 0.9), normal_strength=0.65)
    mat_stool_wood = bk.make_pbr_mat("mat_cedar_stool", TEX_DIR, "cedar_stool", uv_scale=(1.0, 1.0), normal_strength=0.60)
    mat_bamboo = bk.make_pbr_mat("mat_bamboo_pale", TEX_DIR, "bamboo_pale", uv_scale=(1.2, 1.2), normal_strength=0.5)
    mat_tile = bk.make_pbr_mat("mat_kitchen_tile", TEX_DIR, "kitchen_tile", uv_scale=(1.05, 1.05), normal_strength=0.95, clearcoat=0.32)
    mat_plaster = bk.make_pbr_mat("mat_plaster_warm", TEX_DIR, "plaster_warm", uv_scale=(0.50, 0.50), normal_strength=0.9)
    mat_slate = bk.make_pbr_mat("mat_floor_slate", TEX_DIR, "floor_slate", uv_scale=(0.68, 0.68), normal_strength=0.95)
    mat_plinth = bk.make_pbr_mat("mat_stone_plinth", TEX_DIR, "stone_plinth", uv_scale=(0.8, 0.8), normal_strength=0.9)
    mat_noren = bk.make_pbr_mat("mat_noren_indigo", TEX_DIR, "noren_indigo", uv_scale=(1.6, 1.6), normal_strength=0.85, double_sided=True)
    mat_kawara = bk.make_pbr_mat("mat_roof_kawara", TEX_DIR, "roof_kawara", uv_scale=(0.95, 0.95), normal_strength=1.1, clearcoat=0.22)
    mat_steel = bk.make_pbr_mat("mat_stainless_brushed", TEX_DIR, "stainless_brushed", uv_scale=(1.0, 1.0), normal_strength=0.55)
    mat_iron = bk.make_pbr_mat("mat_dark_iron", TEX_DIR, "dark_iron", uv_scale=(1.2, 1.2), normal_strength=0.65)
    mat_stoneware = bk.make_pbr_mat("mat_ceramic_stoneware", TEX_DIR, "ceramic_stoneware", uv_scale=(1.35, 1.35), normal_strength=0.65, clearcoat=0.22)
    mat_leather = bk.make_pbr_mat("mat_leather_booth", TEX_DIR, "leather_booth", uv_scale=(1.2, 1.2), normal_strength=0.75)
    mat_broth = bk.make_pbr_mat("mat_broth_amber", TEX_DIR, "broth_amber", uv_scale=(1.5, 1.5), normal_strength=0.45, clearcoat=0.45)
    mat_soy = bk.make_pbr_mat("mat_soy_dark", TEX_DIR, "soy_dark", uv_scale=(1.0, 1.0), normal_strength=0.3, clearcoat=0.6)
    mat_red = bk.make_pbr_mat("mat_cap_red", TEX_DIR, "cap_red", uv_scale=(1.0, 1.0), normal_strength=0.3)
    mat_menu = bk.make_pbr_mat("mat_menu_plaques", TEX_DIR, "menu_plaques", uv_scale=(1.0, 1.0), normal_strength=0.6)

    # Protected Glass & Emissive Materials (AgX-calibrated warm strengths so texture detail stays crisp!)
    mat_glass = bk.make_glass_mat("glass_storefront", tint=(0.76, 0.84, 0.86), alpha=0.14, roughness=0.06)
    mat_cove = bk.make_emissive_mat("light_cove", color=(1.0, 0.76, 0.42), strength=3.2)
    mat_sign = bk.make_emissive_mat("emissive_sign_ramen_shop", strength=1.55,
                                    tex_path=os.path.join(TEX_DIR, "sign_ramen_emissive.png"))
    mat_lantern = bk.make_emissive_mat("emissive_lantern_warm", strength=1.42,
                                       tex_path=os.path.join(TEX_DIR, "lantern_washi_emissive.png"))
    mat_chochin = bk.make_emissive_mat("emissive_lantern_chochin", strength=1.38,
                                       tex_path=os.path.join(TEX_DIR, "lantern_chochin_emissive.png"))
    mat_hood_light = bk.make_emissive_mat("emissive_kitchen_hood", color=(1.0, 0.84, 0.56), strength=3.6)

    # ------------------------------------------------------------------
    # LOCAL GEOMETRY HELPERS
    # ------------------------------------------------------------------
    def add_lantern_lathe(name: str, origin, profile_rz, mat, parent=None, segs: int = 28):
        """Revolved lantern with seamless cylindrical UVs (u=0.5 faces +Z street)."""
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.verify()
        h_min = min(h for _, h in profile_rz)
        h_max = max(h for _, h in profile_rz)
        h_span = max(h_max - h_min, 1e-4)

        rings = []
        for r, h in profile_rz:
            rr = max(r, 0.001)
            v_coord = (h - h_min) / h_span
            ring = []
            for i in range(segs + 1):
                u_coord = i / segs
                ang = 2.0 * math.pi * u_coord + math.pi * 0.5
                vert = bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), h))
                ring.append((vert, u_coord, v_coord))
            rings.append(ring)

        for k in range(len(rings) - 1):
            r0, r1 = rings[k], rings[k + 1]
            for i in range(segs):
                v00, u00, w00 = r0[i]
                v10, u10, w10 = r0[i + 1]
                v11, u11, w11 = r1[i + 1]
                v01, u01, w01 = r1[i]
                f = bm.faces.new((v00, v10, v11, v01))
                for loop, uv in zip(f.loops, ((u00, w00), (u10, w10), (u11, w11), (u01, w01))):
                    loop[uv_layer].uv = uv

        bmesh.ops.translate(bm, vec=bk.to_b(*origin), verts=bm.verts)
        return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=True, recalc_uvs=False)

    def add_menu_plaque_strip(name: str, center, total_w: float, plaque_h: float, count: int,
                              mat_board, mat_wood, parent=None):
        """12 distinct 3D hanging wooden menu plaques UV-mapped cleanly to menu_plaques texture."""
        objs = []
        cx, cy, cz = center
        step = total_w / count
        pw = step * 0.85
        objs.append(bk.add_box(f"{name}_rail", (cx, cy + plaque_h * 0.42, cz - 0.012),
                               (total_w + 0.08, 0.026, 0.018), mat_wood, parent=parent))
        for i in range(count):
            px = cx - total_w * 0.5 + (i + 0.5) * step
            bm = bmesh.new()
            bmesh.ops.create_cube(bm, size=1.0)
            bmesh.ops.scale(bm, vec=(pw, 0.020, plaque_h), verts=bm.verts)
            bmesh.ops.translate(bm, vec=bk.to_b(px, cy, cz), verts=bm.verts)
            uv_layer = bm.loops.layers.uv.verify()
            u0 = i / count
            u1 = (i + 1) / count
            b_center = bk.to_b(px, cy, cz)
            for face in bm.faces:
                for loop in face.loops:
                    co = loop.vert.co - b_center
                    u_loc = (co.x / pw) + 0.5
                    v_loc = (co.z / plaque_h) + 0.5
                    if abs(face.normal.x) > 0.7:
                        u_loc = (co.y / 0.020) * 0.08 + 0.5
                    elif abs(face.normal.z) > 0.7:
                        v_loc = (co.y / 0.020) * 0.08 + 0.5
                    u = u0 + max(0.02, min(0.98, u_loc)) * (u1 - u0)
                    v = max(0.02, min(0.98, v_loc))
                    loop[uv_layer].uv = (u, v)
            objs.append(bk.finalize_mesh(f"{name}_{i:02d}", bm, mat_board, parent=parent, smooth=False, recalc_uvs=False))
        return bk.join_objects_into(name, objs, parent=parent)

    # ------------------------------------------------------------------
    # ROOT GROUPS
    # ------------------------------------------------------------------
    root = bk.make_empty_group("shop_ramen_shop")
    shell_grp = bk.make_empty_group("room_shell", parent=root)
    roof_grp = bk.make_empty_group("roof_ceiling_group", parent=root)
    kitchen_grp = bk.make_empty_group("kitchen_zone", parent=root)
    counter_grp = bk.make_empty_group("counter_zone", parent=root)
    booth_grp = bk.make_empty_group("booth_zone", parent=root)

    # ------------------------------------------------------------------
    # 1. FLOOR & EXTERIOR STONE PLINTH
    # ------------------------------------------------------------------
    bk.add_box("floor_main", (0.0, -0.06, -D * 0.5), (W + WALL_T * 2.0, 0.12, D + WALL_T * 2.0),
               mat_slate, parent=shell_grp, uv_scale=0.68)

    plinth_objs = []
    plinth_objs.append(bk.add_box("plinth_ext_left", (-HW - WALL_T - 0.05, 0.10, -D * 0.5 - WALL_T * 0.5),
                                  (0.12, 0.20, D + WALL_T + 0.20), mat_plinth, parent=shell_grp, bevel=0.008))
    plinth_objs.append(bk.add_box("plinth_ext_right", (HW + WALL_T + 0.05, 0.10, -D * 0.5 - WALL_T * 0.5),
                                  (0.12, 0.20, D + WALL_T + 0.20), mat_plinth, parent=shell_grp, bevel=0.008))
    front_plinth_span = (HW + WALL_T + 0.10) - (DOOR_W * 0.5 + 0.09)
    for side, sgn in (("l", -1.0), ("r", 1.0)):
        px = sgn * ((DOOR_W * 0.5 + 0.09) + front_plinth_span * 0.5)
        plinth_objs.append(bk.add_box(f"plinth_front_{side}", (px, 0.10, 0.05),
                                      (front_plinth_span, 0.20, 0.12), mat_plinth, parent=shell_grp, bevel=0.008))
    plinth_objs.append(bk.add_box("door_threshold", (0.0, -0.015, -WALL_T * 0.5),
                                  (DOOR_W + 0.06, 0.03, WALL_T + 0.08), mat_plinth, parent=shell_grp))
    bk.join_objects_into("exterior_stone_plinth", plinth_objs, parent=shell_grp)

    # ------------------------------------------------------------------
    # 2. SOLID PERIMETER WALLS (>= 0.32m THICK) — EXTERIOR & INTERIOR
    # ------------------------------------------------------------------
    ext_t = 0.18
    int_t = WALL_T - ext_t  # 0.14

    # Left Wall (-X): stops cleanly behind front corner post (Z <= -0.18) to avoid coplanar overlap
    bk.add_box("wall_ext_left", (-HW - int_t - ext_t * 0.5, H * 0.5, (-D - WALL_T - 0.18) * 0.5),
               (ext_t, H, D + WALL_T - 0.18), mat_charred, parent=shell_grp, uv_scale=0.48)
    bk.add_box("wall_int_left_kitchen", (-HW - int_t * 0.5, H * 0.5, -5.175),
               (int_t, H, 4.65), mat_tile, parent=shell_grp, uv_scale=0.82)
    bk.add_box("wall_int_left_front_plaster", (-HW - int_t * 0.5, 2.16, (-2.85 - WALL_T) * 0.5),
               (int_t, 2.48, 2.85 - WALL_T), mat_plaster, parent=shell_grp, uv_scale=0.52)
    bk.add_box("wall_int_left_front_wainscot", (-HW - int_t * 0.5, 0.46, (-2.85 - WALL_T) * 0.5),
               (int_t, 0.92, 2.85 - WALL_T), mat_wainscot, parent=shell_grp, uv_scale=0.9)

    # Right Wall (+X): stops cleanly behind front corner post (Z <= -0.18)
    bk.add_box("wall_ext_right", (HW + int_t + ext_t * 0.5, H * 0.5, (-D - WALL_T - 0.18) * 0.5),
               (ext_t, H, D + WALL_T - 0.18), mat_charred, parent=shell_grp, uv_scale=0.48)
    bk.add_box("wall_int_right_plaster", (HW + int_t * 0.5, 2.16, (-D - WALL_T) * 0.5),
               (int_t, 2.48, D - WALL_T), mat_plaster, parent=shell_grp, uv_scale=0.52)
    bk.add_box("wall_int_right_wainscot", (HW + int_t * 0.5, 0.46, (-D - WALL_T) * 0.5),
               (int_t, 0.92, D - WALL_T), mat_wainscot, parent=shell_grp, uv_scale=0.9)

    # Back Wall (-Z): outer watertight charred cedar + inner kitchen tile, recessed staff doorway, right plaster+wainscot
    bk.add_box("wall_ext_back", (0.0, H * 0.5, -D - WALL_T + ext_t * 0.5),
               (W + WALL_T * 2.0, H, ext_t), mat_charred, parent=shell_grp, uv_scale=0.48)
    bk.add_box("wall_int_back_kitchen", (-1.79, H * 0.5, -D - int_t * 0.5),
               (4.42, H, int_t), mat_tile, parent=shell_grp, uv_scale=0.82)
    bk.add_box("wall_int_back_staff_header", (1.00, 2.89, -D - int_t * 0.5),
               (1.16, 1.02, int_t), mat_plaster, parent=shell_grp, uv_scale=0.52)
    bk.add_box("wall_int_back_staff_alcove_back", (1.00, 1.19, -D - int_t - 0.01),
               (1.16, 2.38, 0.04), mat_plinth, parent=shell_grp, uv_scale=0.65)
    bk.add_box("wall_int_back_right_plaster", (2.79, 2.16, -D - int_t * 0.5),
               (2.42, 2.48, int_t), mat_plaster, parent=shell_grp, uv_scale=0.52)
    bk.add_box("wall_int_back_right_wainscot", (2.79, 0.46, -D - int_t * 0.5),
               (2.42, 0.92, int_t), mat_wainscot, parent=shell_grp, uv_scale=0.9)

    # Clean dark-cedar wall-top coping beams (makes Shot 06 cutaway crisp and museum-grade!)
    coping_objs = [
        bk.add_box("wall_cap_left", (-HW - WALL_T * 0.5, H - 0.01, -D * 0.5 - WALL_T * 0.5), (WALL_T + 0.02, 0.05, D + WALL_T + 0.02), mat_cedar, parent=shell_grp),
        bk.add_box("wall_cap_right", (HW + WALL_T * 0.5, H - 0.01, -D * 0.5 - WALL_T * 0.5), (WALL_T + 0.02, 0.05, D + WALL_T + 0.02), mat_cedar, parent=shell_grp),
        bk.add_box("wall_cap_back", (0.0, H - 0.01, -D - WALL_T * 0.5), (W + WALL_T * 2.0 + 0.02, 0.05, WALL_T + 0.02), mat_cedar, parent=shell_grp),
        bk.add_box("wall_cap_front", (0.0, H - 0.01, -WALL_T * 0.5), (W + WALL_T * 2.0 + 0.02, 0.05, WALL_T + 0.02), mat_cedar, parent=shell_grp),
    ]
    bk.join_objects_into("wall_top_coping", coping_objs, parent=shell_grp)

    # Staff doorway timber frame + 2-panel indigo split curtain (Refs 02 & 04)
    staff_objs = [
        bk.add_box("staff_jamb_l", (0.45, 1.22, -D - 0.02), (0.09, 2.44, 0.14), mat_cedar, parent=shell_grp),
        bk.add_box("staff_jamb_r", (1.55, 1.22, -D - 0.02), (0.09, 2.44, 0.14), mat_cedar, parent=shell_grp),
        bk.add_box("staff_lintel", (1.00, 2.40, -D - 0.02), (1.20, 0.09, 0.14), mat_cedar, parent=shell_grp),
        bk.add_cylinder("staff_noren_rod", (1.00, 2.33, -D - 0.05), 0.014, 0.014, 1.08, mat_cedar, parent=shell_grp, axis="X", segs=12),
    ]
    bk.join_objects_into("staff_doorway_frame", staff_objs, parent=shell_grp)
    staff_curtain = [
        bk.add_box("staff_curtain_l", (0.74, 1.66, -D - 0.05), (0.48, 1.32, 0.018), mat_noren, parent=shell_grp, uv_scale=1.2),
        bk.add_box("staff_curtain_r", (1.26, 1.66, -D - 0.05), (0.48, 1.32, 0.018), mat_noren, parent=shell_grp, uv_scale=1.2),
    ]
    bk.join_objects_into("staff_doorway_curtain", staff_curtain, parent=shell_grp)

    # ------------------------------------------------------------------
    # 3. FRONT FACADE (Z = 0.0 EXTERIOR -> Z = -0.32 INTERIOR)
    # ------------------------------------------------------------------
    facade_wood = []
    facade_charred = []

    for side, sgn in (("l", -1.0), ("r", 1.0)):
        facade_wood.append(bk.add_box(f"corner_post_{side}", (sgn * (HW + WALL_T - 0.12), H * 0.5, -0.06),
                                      (0.24, H, 0.24), mat_cedar, parent=shell_grp, bevel=0.01))
        facade_wood.append(bk.add_box(f"rear_post_{side}", (sgn * (HW + WALL_T - 0.10), H * 0.5, -D - WALL_T + 0.10),
                                      (0.20, H, 0.20), mat_cedar, parent=shell_grp, bevel=0.01))

    # Upper front fascia tucks 4cm inside corner posts (ends at +-4.12, zero coplanar face at +-4.08!)
    side_span = (HW + WALL_T - 0.20) - (DOOR_W * 0.5)
    for side, sgn in (("l", -1.0), ("r", 1.0)):
        sx = sgn * (DOOR_W * 0.5 + side_span * 0.5)
        facade_charred.append(bk.add_box(f"front_upper_ext_{side}", (sx, 2.89, -ext_t * 0.5 - 0.005),
                                         (side_span, H - WIN_TOP, ext_t - 0.01), mat_charred, parent=shell_grp, uv_scale=0.48))
    facade_charred.append(bk.add_box("front_upper_ext_center", (0.0, (DOOR_H + H) * 0.5, -ext_t * 0.5),
                                     (DOOR_W + 0.04, H - DOOR_H, ext_t), mat_charred, parent=shell_grp, uv_scale=0.48))

    bk.add_box("front_upper_int_l", (-2.46, 2.89, -ext_t - int_t * 0.5),
               (3.08, H - WIN_TOP, int_t), mat_plaster, parent=shell_grp, uv_scale=0.52)
    bk.add_box("front_upper_int_r", (2.46, 2.89, -ext_t - int_t * 0.5),
               (3.08, H - WIN_TOP, int_t), mat_plaster, parent=shell_grp, uv_scale=0.52)
    bk.add_box("front_door_header_int", (0.0, (DOOR_H + H) * 0.5, -ext_t - int_t * 0.5),
               (DOOR_W + 0.20, H - DOOR_H, int_t), mat_plaster, parent=shell_grp, uv_scale=0.52)

    # Doorway cedar jambs (STRICTLY outside [-DOOR_W/2, +DOOR_W/2]) + lintel
    jamb_w = 0.13
    for side, sgn in (("l", -1.0), ("r", 1.0)):
        jx = sgn * (DOOR_W * 0.5 + jamb_w * 0.5)
        facade_wood.append(bk.add_box(f"door_jamb_{side}", (jx, H * 0.5, -WALL_T * 0.5),
                                      (jamb_w, H, WALL_T + 0.04), mat_cedar, parent=shell_grp, bevel=0.012))
    facade_wood.append(bk.add_box("door_lintel", (0.0, DOOR_H + 0.05, -WALL_T * 0.5),
                                  (DOOR_W + jamb_w * 2.0, 0.10, WALL_T + 0.04), mat_cedar, parent=shell_grp, bevel=0.01))

    # 3-Panel Split Indigo Linen Noren Curtain strictly in Y in [2.23, 2.75] (ZERO raycast hits!)
    bk.add_cylinder("noren_rod", (0.0, 2.75, -0.06), 0.015, 0.015, DOOR_W - 0.02,
                    mat_cedar, parent=shell_grp, axis="X", segs=12)
    noren_panels = []
    panel_w = (DOOR_W - 0.10) / 3.0
    for i in range(3):
        nx = -DOOR_W * 0.5 + 0.05 + (i + 0.5) * panel_w
        noren_panels.append(bk.add_box(f"noren_panel_{i}", (nx, 2.49, -0.06),
                                       (panel_w - 0.026, 0.52, 0.018), mat_noren, parent=shell_grp, uv_scale=1.2))
        for tx in (-panel_w * 0.32, panel_w * 0.32):
            noren_panels.append(bk.add_box(f"noren_tab_{i}_{tx:.2f}", (nx + tx, 2.755, -0.06),
                                           (0.034, 0.048, 0.038), mat_noren, parent=shell_grp))
    bk.join_objects_into("exterior_noren_curtain", noren_panels, parent=shell_grp)

    # Front Left & Right Storefront Bays (charred bulkhead + recessed wood-mullioned windows + vertical cedar slats)
    bay_inner = DOOR_W * 0.5 + jamb_w  # 0.99
    bay_outer = HW + WALL_T - 0.24     # 4.08
    bay_span = bay_outer - bay_inner   # 3.09

    for side, sgn in (("left", -1.0), ("right", 1.0)):
        bx = sgn * (bay_inner + bay_span * 0.5)
        facade_charred.append(bk.add_box(f"front_bulkhead_ext_{side}", (bx, WIN_SILL * 0.5, -ext_t * 0.5),
                                         (bay_span + 0.04, WIN_SILL, ext_t), mat_charred, parent=shell_grp, uv_scale=0.48))
        bk.add_box(f"front_bulkhead_int_{side}", (bx, WIN_SILL * 0.5, -ext_t - int_t * 0.5),
                   (bay_span + 0.04, WIN_SILL, int_t), mat_wainscot, parent=shell_grp, uv_scale=0.9)

        facade_wood.append(bk.add_box(f"front_band_bot_{side}", (bx, WIN_SILL + 0.035, -0.08),
                                      (bay_span + 0.06, 0.07, 0.22), mat_cedar, parent=shell_grp, bevel=0.006))
        facade_wood.append(bk.add_box(f"front_band_top_{side}", (bx, WIN_TOP - 0.035, -0.08),
                                      (bay_span + 0.06, 0.07, 0.22), mat_cedar, parent=shell_grp, bevel=0.006))

        win_w = 1.66
        slat_w = (bay_span - win_w) * 0.5  # 0.715
        win_h = WIN_TOP - WIN_SILL - 0.14  # 1.38
        win_cy = (WIN_SILL + WIN_TOP) * 0.5
        win_cx = bx

        for sub, ssgn in (("in", -1.0), ("out", 1.0)):
            sx = win_cx + ssgn * (win_w * 0.5 + slat_w * 0.5)
            facade_charred.append(bk.add_box(f"front_slat_back_ext_{side}_{sub}", (sx, win_cy, -0.155),
                                             (slat_w - 0.02, win_h + 0.04, 0.09), mat_charred, parent=shell_grp, uv_scale=0.5))
            bk.add_box(f"front_slat_back_int_{side}_{sub}", (sx, win_cy, -0.255),
                       (slat_w - 0.02, win_h + 0.04, 0.13), mat_plaster, parent=shell_grp, uv_scale=0.52)
            n_slats = 8
            for k in range(n_slats):
                lx = sx - slat_w * 0.5 + (k + 0.5) * (slat_w / n_slats)
                facade_wood.append(bk.add_box(f"ext_slat_{side}_{sub}_{k}", (lx, win_cy, -0.04),
                                              (0.038, win_h, 0.065), mat_slats, parent=shell_grp, bevel=0.003))
            stile_x = win_cx + ssgn * (win_w * 0.5 + 0.03)
            facade_wood.append(bk.add_box(f"win_stile_{side}_{sub}", (stile_x, win_cy, -WALL_T * 0.5),
                                          (0.065, win_h + 0.06, WALL_T + 0.02), mat_cedar, parent=shell_grp))

        bk.add_panel_quad(f"glass_storefront_{side}", (win_cx, win_cy, -0.18),
                          win_w - 0.06, win_h - 0.04, mat_glass, parent=shell_grp, facing="+Z", thickness=0.012)
        facade_wood.append(bk.add_box(f"win_center_stile_{side}", (win_cx, win_cy, -0.16),
                                      (0.055, win_h, 0.07), mat_cedar, parent=shell_grp))
        for frac in (-0.25, 0.25):
            facade_wood.append(bk.add_box(f"win_mull_v_{side}_{int(frac*100)}", (win_cx + frac * win_w, win_cy, -0.16),
                                          (0.032, win_h, 0.048), mat_cedar, parent=shell_grp))
        for hfrac in (-0.26, 0.0, 0.26):
            facade_wood.append(bk.add_box(f"win_mull_h_{side}_{int(hfrac*100)}", (win_cx, win_cy + hfrac * win_h, -0.16),
                                          (win_w, 0.030, 0.048), mat_cedar, parent=shell_grp))
        facade_wood.append(bk.add_box(f"win_sill_trim_{side}", (win_cx, WIN_SILL + 0.06, -WALL_T * 0.5),
                                      (win_w + 0.04, 0.045, WALL_T + 0.04), mat_cedar, parent=shell_grp))

    bk.join_objects_into("facade_charred_siding", facade_charred, parent=shell_grp)
    bk.join_objects_into("facade_cedar_framing", facade_wood, parent=shell_grp)

    # Vertical Backlit "RAMEN" Lightbox Sign on Right Corner Pier (facing +Z street!)
    sign_objs = []
    sign_cx, sign_cy, sign_cz = HW + WALL_T - 0.02, 1.66, 0.16
    sign_w, sign_h, sign_d = 0.36, 1.20, 0.16
    sign_objs.append(bk.add_box("sign_frame_l", (sign_cx - sign_w * 0.5 - 0.02, sign_cy, sign_cz),
                                (0.04, sign_h + 0.08, sign_d + 0.02), mat_cedar, parent=shell_grp, bevel=0.005))
    sign_objs.append(bk.add_box("sign_frame_r", (sign_cx + sign_w * 0.5 + 0.02, sign_cy, sign_cz),
                                (0.04, sign_h + 0.08, sign_d + 0.02), mat_cedar, parent=shell_grp, bevel=0.005))
    sign_objs.append(bk.add_box("sign_frame_t", (sign_cx, sign_cy + sign_h * 0.5 + 0.02, sign_cz),
                                (sign_w + 0.08, 0.04, sign_d + 0.02), mat_cedar, parent=shell_grp, bevel=0.005))
    sign_objs.append(bk.add_box("sign_frame_b", (sign_cx, sign_cy - sign_h * 0.5 - 0.02, sign_cz),
                                (sign_w + 0.08, 0.04, sign_d + 0.02), mat_cedar, parent=shell_grp, bevel=0.005))
    sign_objs.append(bk.add_box("sign_back", (sign_cx, sign_cy, sign_cz - sign_d * 0.48),
                                (sign_w + 0.04, sign_h + 0.04, 0.03), mat_cedar, parent=shell_grp))
    for by in (sign_cy - 0.38, sign_cy + 0.38):
        sign_objs.append(bk.add_box(f"sign_bracket_{by:.2f}", (sign_cx - 0.14, by, 0.04),
                                    (0.18, 0.045, 0.12), mat_iron, parent=shell_grp))
    bk.join_objects_into("exterior_ramen_sign_frame", sign_objs, parent=shell_grp)
    bk.add_panel_quad("exterior_ramen_sign_face", (sign_cx, sign_cy, sign_cz + sign_d * 0.48),
                      sign_w, sign_h, mat_sign, parent=shell_grp, facing="+Z", thickness=0.014)

    # ------------------------------------------------------------------
    # 4. INTERIOR ARCHITECTURAL MILLWORK & 3 KUMIKO SCREEN BAYS (+X WALL)
    # ------------------------------------------------------------------
    millwork_objs = []
    bay_zs = (-0.22, -2.56, -4.94, -7.32)
    for bz in bay_zs:
        millwork_objs.append(bk.add_box(f"right_post_{bz:.2f}", (HW - 0.045, H * 0.5, bz),
                                        (0.11, H, 0.12), mat_cedar, parent=shell_grp, bevel=0.006))
    for ry, rh in ((0.06, 0.12), (0.94, 0.08), (2.56, 0.09), (3.30, 0.10)):
        millwork_objs.append(bk.add_box(f"right_rail_{ry:.2f}", (HW - 0.04, ry, -D * 0.5),
                                        (0.09, rh, D), mat_cedar, parent=shell_grp))
    # 3 Detailed Cedar Vertical Kumiko Lattice Screen Bays
    for bi in range(3):
        z_a, z_b = bay_zs[bi], bay_zs[bi + 1]
        z_mid = (z_a + z_b) * 0.5
        bay_len = abs(z_a - z_b) - 0.14
        millwork_objs.append(bk.add_box(f"kumiko_top_{bi}", (HW - 0.03, 2.48, z_mid), (0.045, 0.05, bay_len), mat_cedar, parent=shell_grp))
        millwork_objs.append(bk.add_box(f"kumiko_bot_{bi}", (HW - 0.03, 1.02, z_mid), (0.045, 0.05, bay_len), mat_cedar, parent=shell_grp))
        for ky in (1.18, 1.32, 2.20, 2.34):
            millwork_objs.append(bk.add_box(f"kumiko_h_{bi}_{ky:.2f}", (HW - 0.025, ky, z_mid),
                                            (0.032, 0.024, bay_len), mat_slats, parent=shell_grp))
        n_bars = 13
        for k in range(n_bars):
            kz = z_b + 0.07 + (k + 0.5) * (bay_len / n_bars)
            millwork_objs.append(bk.add_box(f"kumiko_v_{bi}_{k}", (HW - 0.028, 1.75, kz),
                                            (0.034, 1.44, 0.024), mat_slats, parent=shell_grp))

    # Back wall & Front interior wall cedar framing beams
    for ry in (0.94, 2.46, 3.30):
        millwork_objs.append(bk.add_box(f"back_rail_{ry:.2f}", (2.78, ry, -D + 0.035), (2.44, 0.08, 0.08), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("back_kitchen_top_rail", (-1.78, 3.30, -D + 0.035), (4.46, 0.09, 0.08), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("back_kitchen_mid_rail", (-1.78, 2.54, -D + 0.03), (4.46, 0.06, 0.06), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("back_kitchen_div_post", (0.40, H * 0.5, -D + 0.04), (0.11, H, 0.10), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("front_int_top_beam", (0.0, 3.30, -WALL_T - 0.035), (W, 0.10, 0.09), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("front_int_mid_beam_l", (-2.48, 2.40, -WALL_T - 0.03), (3.04, 0.08, 0.07), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("front_int_mid_beam_r", (2.48, 2.40, -WALL_T - 0.03), (3.04, 0.08, 0.07), mat_cedar, parent=shell_grp))
    # Left wall framing + front-left kumiko screen accent panel (enriches Shot 03 right side!)
    millwork_objs.append(bk.add_box("left_top_rail", (-HW + 0.035, 3.30, -D * 0.5), (0.08, 0.10, D), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("left_div_post", (-HW + 0.04, H * 0.5, -2.85), (0.10, H, 0.11), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("left_front_post", (-HW + 0.04, H * 0.5, -0.36), (0.10, H, 0.11), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("left_front_rail_bot", (-HW + 0.035, 0.94, -1.60), (0.08, 0.07, 2.50), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("left_front_rail_top", (-HW + 0.035, 2.52, -1.60), (0.08, 0.08, 2.50), mat_cedar, parent=shell_grp))
    for ky in (1.20, 2.24):
        millwork_objs.append(bk.add_box(f"left_kumiko_h_{ky:.2f}", (-HW + 0.025, ky, -1.60), (0.032, 0.024, 2.38), mat_slats, parent=shell_grp))
    for k in range(11):
        kz = -2.74 + (k + 0.5) * (2.28 / 11)
        millwork_objs.append(bk.add_box(f"left_kumiko_v_{k}", (-HW + 0.028, 1.73, kz), (0.034, 1.48, 0.024), mat_slats, parent=shell_grp))

    millwork_objs.append(bk.add_box("baseboard_back_r", (2.78, 0.06, -D + 0.02), (2.44, 0.12, 0.04), mat_cedar, parent=shell_grp))
    millwork_objs.append(bk.add_box("baseboard_left", (-HW + 0.02, 0.06, -D * 0.5), (0.04, 0.12, D), mat_cedar, parent=shell_grp))
    bk.join_objects_into("interior_kumiko_and_millwork", millwork_objs, parent=shell_grp)

    # ------------------------------------------------------------------
    # 5. ROOF, EXPOSED TIMBER CEILING, COVE LIGHT, DOORWAY CANOPY & LANTERNS
    #    (ALL INSIDE REMOVABLE `roof_ceiling_group`)
    # ------------------------------------------------------------------
    ceil_objs = []
    # Coffered dark timber ceiling deck + dense beam & purlin grid (Refs 02, 03, 04)
    ceil_objs.append(bk.add_box("ceiling_deck_main", (0.0, H + 0.05, -D * 0.5 - WALL_T * 0.5),
                                (W + WALL_T * 2.0, 0.10, D + WALL_T), mat_wainscot, parent=roof_grp, uv_scale=0.6))
    for bz in (-0.85, -2.35, -3.85, -5.35, -6.85):
        ceil_objs.append(bk.add_box(f"ceil_beam_x_{bz:.2f}", (0.0, H - 0.14, bz),
                                    (W + 0.04, 0.20, 0.16), mat_cedar, parent=roof_grp, bevel=0.008))
    for bx in (-2.70, -0.90, 0.90, 2.70):
        ceil_objs.append(bk.add_box(f"ceil_beam_z_{bx:.2f}", (bx, H - 0.09, -D * 0.5),
                                    (0.14, 0.15, D + 0.04), mat_cedar, parent=roof_grp, bevel=0.006))
    # Secondary rafters between beams for extra Japanese ceiling craft
    for rx in (-3.55, -1.80, 0.0, 1.80, 3.55):
        ceil_objs.append(bk.add_box(f"ceil_rafter_z_{rx:.2f}", (rx, H - 0.04, -D * 0.5),
                                    (0.06, 0.07, D), mat_cedar, parent=roof_grp))
    ceil_objs.append(bk.add_box("cove_valance_l", (-HW + 0.16, H - 0.14, -D * 0.5), (0.06, 0.08, D - 0.2), mat_cedar, parent=roof_grp))
    ceil_objs.append(bk.add_box("cove_valance_r", (HW - 0.16, H - 0.14, -D * 0.5), (0.06, 0.08, D - 0.2), mat_cedar, parent=roof_grp))
    ceil_objs.append(bk.add_box("cove_valance_b", (0.0, H - 0.14, -D + 0.16), (W - 0.2, 0.08, 0.06), mat_cedar, parent=roof_grp))
    ceil_objs.append(bk.add_box("cove_valance_f", (0.0, H - 0.14, -WALL_T - 0.16), (W - 0.2, 0.08, 0.06), mat_cedar, parent=roof_grp))
    bk.join_objects_into("ceiling_timber_grid", ceil_objs, parent=roof_grp)

    cove_objs = [
        bk.add_box("light_cove_l", (-HW + 0.07, H - 0.04, -D * 0.5), (0.06, 0.035, D - 0.2), mat_cove, parent=roof_grp),
        bk.add_box("light_cove_r", (HW - 0.07, H - 0.04, -D * 0.5), (0.06, 0.035, D - 0.2), mat_cove, parent=roof_grp),
        bk.add_box("light_cove_b", (0.0, H - 0.04, -D + 0.07), (W - 0.2, 0.035, 0.06), mat_cove, parent=roof_grp),
        bk.add_box("light_cove_f", (0.0, H - 0.04, -WALL_T - 0.07), (W - 0.2, 0.035, 0.06), mat_cove, parent=roof_grp),
    ]
    bk.join_objects_into("light_cove_perimeter", cove_objs, parent=roof_grp)

    # Exterior Pitched Japanese Kawara Ceramic Tiled Roof (steep authentic pitch visible in Shot 01!)
    roof_objs = []
    roof_w = W + WALL_T * 2.0 + 0.48  # 9.12m wide
    ridge_z = -D * 0.5 - WALL_T * 0.5  # -3.91
    ridge_y = H + 1.48                 # 4.88 (generous pitch so kawara tiles shine in Shot 01!)
    eave_y = H - 0.10                  # 3.30 at front eave tip
    front_eave_z = 0.52                # +0.52m overhang (>= +0.28m!)
    back_eave_z = -D - WALL_T - 0.44   # -8.26

    # Charred gable triangles on left & right ends
    for side, sgn in (("l", -1.0), ("r", 1.0)):
        gx = sgn * (HW + WALL_T - 0.08)
        gable_pts = [(0.0, H - 0.04), (-D - WALL_T, H - 0.04), (ridge_z, ridge_y - 0.05)]
        roof_objs.append(bk.add_extruded_profile(f"roof_gable_{side}", gable_pts, 0.16,
                                                 (gx, 0.0, 0.0), mat_charred, parent=roof_grp, plane="YZ", bevel=0.006))

    # Pitched roof slabs + 34 dense sculpted kawara barrel ribs + circular front eave end-caps (`nokimarugawara`)!
    for slope_name, z_end in (("front", front_eave_z), ("back", back_eave_z)):
        dz = z_end - ridge_z
        dy = eave_y - ridge_y
        slope_len = math.hypot(dz, dy)
        nx = -dy / slope_len
        ny = dz / slope_len
        if ny < 0:
            nx, ny = -nx, -ny
        t_roof = 0.14
        pts = [
            (ridge_z, ridge_y),
            (z_end, eave_y),
            (z_end - nx * t_roof, eave_y - ny * t_roof),
            (ridge_z - nx * t_roof, ridge_y - ny * t_roof),
        ]
        roof_objs.append(bk.add_extruded_profile(f"roof_slab_{slope_name}", pts, roof_w,
                                                 (0.0, 0.0, 0.0), mat_kawara, parent=roof_grp, plane="YZ", bevel=0.008))
        n_ribs = 34
        for ri in range(n_ribs):
            rx = -roof_w * 0.485 + ri * (roof_w * 0.97 / (n_ribs - 1))
            rib_pts = [
                (ridge_z, ridge_y + 0.062),
                (z_end, eave_y + 0.062),
                (z_end, eave_y - 0.005),
                (ridge_z, ridge_y - 0.005),
            ]
            roof_objs.append(bk.add_extruded_profile(f"kawara_rib_{slope_name}_{ri}", rib_pts, 0.072,
                                                     (rx, 0.0, 0.0), mat_kawara, parent=roof_grp, plane="YZ", bevel=0.014))
            # Iconic round ceramic eave end-disc (`nokimarugawara`) on front slope!
            if slope_name == "front":
                roof_objs.append(bk.add_cylinder(f"kawara_cap_{ri}", (rx, eave_y + 0.026, z_end + 0.015),
                                                 0.044, 0.044, 0.04, mat_kawara, parent=roof_grp, axis="Z", segs=10))

    # Layered Ridge Cap (`mune`) & Ornamental End Tiles (`onigawara`)
    roof_objs.append(bk.add_box("roof_ridge_base", (0.0, ridge_y + 0.11, ridge_z),
                                (roof_w + 0.08, 0.18, 0.26), mat_kawara, parent=roof_grp, bevel=0.015))
    roof_objs.append(bk.add_box("roof_ridge_cap", (0.0, ridge_y + 0.22, ridge_z),
                                (roof_w + 0.14, 0.09, 0.18), mat_kawara, parent=roof_grp, bevel=0.018))
    for sgn in (-1.0, 1.0):
        roof_objs.append(bk.add_box(f"roof_onigawara_{sgn:.0f}", (sgn * (roof_w * 0.5 + 0.03), ridge_y + 0.28, ridge_z),
                                    (0.11, 0.26, 0.24), mat_kawara, parent=roof_grp, bevel=0.015))

    # Front Eave Dark-Charred Underside Soffit & Exposed Cedar Rafter Tails (matches Ref 01 cleanly)
    eave_wood = []
    eave_wood.append(bk.add_box("roof_front_eave_fascia", (0.0, eave_y - 0.055, 0.22),
                                (roof_w, 0.075, 0.56), mat_charred, parent=roof_grp))
    for ri in range(19):
        rx = -roof_w * 0.47 + ri * (roof_w * 0.94 / 18)
        eave_wood.append(bk.add_box(f"eave_rafter_{ri}", (rx, eave_y - 0.11, 0.24),
                                    (0.062, 0.085, 0.54), mat_cedar, parent=roof_grp))

    # Doorway Pitched Ceramic-Tiled Mini-Canopy (`hisashi`) — raised cleanly above chochin lanterns!
    canopy_w = 2.54
    cz0, cy0 = -0.02, 3.12
    cz1, cy1 = 0.86, 2.80
    c_pts = [(cz0, cy0), (cz1, cy1), (cz1, cy1 - 0.085), (cz0, cy0 - 0.085)]
    roof_objs.append(bk.add_extruded_profile("door_canopy_slab", c_pts, canopy_w,
                                             (0.0, 0.0, 0.0), mat_kawara, parent=roof_grp, plane="YZ", bevel=0.008))
    # 13 dense kawara ribs + circular eave end-caps on doorway mini-canopy!
    for ci in range(13):
        cx = -canopy_w * 0.465 + ci * (canopy_w * 0.93 / 12)
        rib_c = [(cz0, cy0 + 0.052), (cz1, cy1 + 0.052), (cz1, cy1 - 0.005), (cz0, cy0 - 0.005)]
        roof_objs.append(bk.add_extruded_profile(f"canopy_rib_{ci}", rib_c, 0.064,
                                                 (cx, 0.0, 0.0), mat_kawara, parent=roof_grp, plane="YZ", bevel=0.012))
        roof_objs.append(bk.add_cylinder(f"canopy_cap_{ci}", (cx, cy1 + 0.022, cz1 + 0.014),
                                         0.038, 0.038, 0.035, mat_kawara, parent=roof_grp, axis="Z", segs=10))
    # Canopy underside horizontal header beam, pitched rafters, and diagonal corbel brackets!
    eave_wood.append(bk.add_box("canopy_front_beam", (0.0, cy1 - 0.10, cz1 - 0.14),
                                (canopy_w - 0.08, 0.075, 0.085), mat_cedar, parent=roof_grp, bevel=0.005))
    for ri in range(7):
        rx = -canopy_w * 0.43 + ri * (canopy_w * 0.86 / 6)
        raf_pts = [(cz0, cy0 - 0.07), (cz1 - 0.04, cy1 - 0.07), (cz1 - 0.04, cy1 - 0.13), (cz0, cy0 - 0.13)]
        eave_wood.append(bk.add_extruded_profile(f"canopy_rafter_{ri}", raf_pts, 0.052,
                                                 (rx, 0.0, 0.0), mat_cedar, parent=roof_grp, plane="YZ", bevel=0.003))
    for sgn in (-1.0, 1.0):
        bx = sgn * 1.04
        eave_wood.append(bk.add_box(f"canopy_arm_{sgn:.0f}", (bx, cy1 - 0.10, 0.36),
                                    (0.09, 0.09, 0.74), mat_cedar, parent=roof_grp, bevel=0.005))
        brace_pts = [(0.0, 2.38), (0.0, 2.48), (0.58, cy1 - 0.11), (0.48, cy1 - 0.11)]
        eave_wood.append(bk.add_extruded_profile(f"canopy_brace_{sgn:.0f}", brace_pts, 0.075,
                                                 (bx, 0.0, 0.0), mat_cedar, parent=roof_grp, plane="YZ", bevel=0.004))

    bk.join_objects_into("roof_kawara_tiled", roof_objs, parent=roof_grp)
    bk.join_objects_into("roof_eave_woodwork", eave_wood, parent=roof_grp)

    # 3 Lathed Exterior Glowing Golden-Cream Paper Chochin Lanterns cleanly suspended under Canopy
    # Bottom cap at Y = 2.24m (strictly above 2.22m walk-in clearance!), visible wire up to canopy beam!
    chochin_profile = [
        (0.068, -0.180), (0.112, -0.150), (0.140, -0.092), (0.150, 0.0),
        (0.140, 0.092), (0.112, 0.150), (0.068, 0.180),
    ]
    chochin_trim = []
    for idx, lx in enumerate((-0.96, 0.0, 0.96)):
        ly, lz = 2.45, 0.68
        add_lantern_lathe(f"ext_chochin_lantern_{idx+1}", (lx, ly, lz), chochin_profile, mat_chochin, parent=roof_grp, segs=28)
        chochin_trim.append(bk.add_cylinder(f"chochin_cap_t_{idx}", (lx, ly + 0.188, lz), 0.076, 0.072, 0.028, mat_iron, parent=roof_grp, segs=20))
        chochin_trim.append(bk.add_cylinder(f"chochin_cap_b_{idx}", (lx, ly - 0.188, lz), 0.072, 0.076, 0.028, mat_iron, parent=roof_grp, segs=20))
        chochin_trim.append(bk.add_cylinder(f"chochin_wire_{idx}", (lx, ly + 0.255, lz), 0.006, 0.006, 0.13, mat_iron, parent=roof_grp, segs=8))
    bk.join_objects_into("ext_chochin_hardware", chochin_trim, parent=roof_grp)

    # 4 Lathed Interior Ribbed Round Washi Paper Pendant Lanterns
    washi_profile = [
        (0.075, -0.195), (0.158, -0.165), (0.218, -0.095), (0.238, 0.0),
        (0.218, 0.095), (0.158, 0.165), (0.075, 0.195),
    ]
    pendant_coords = [
        (-2.55, 2.44, -3.65),
        (-0.85, 2.44, -3.65),
        (2.12, 2.28, -3.65),
        (2.12, 2.28, -5.80),
    ]
    pendant_hw = []
    for idx, (lx, ly, lz) in enumerate(pendant_coords):
        add_lantern_lathe(f"int_pendant_lantern_{idx+1}", (lx, ly, lz), washi_profile, mat_lantern, parent=roof_grp, segs=28)
        pendant_hw.append(bk.add_cylinder(f"pend_cap_t_{idx}", (lx, ly + 0.205, lz), 0.082, 0.076, 0.024, mat_iron, parent=roof_grp, segs=20))
        pendant_hw.append(bk.add_cylinder(f"pend_cap_b_{idx}", (lx, ly - 0.205, lz), 0.076, 0.082, 0.024, mat_iron, parent=roof_grp, segs=20))
        cord_h = max(0.2, H - (ly + 0.21))
        pendant_hw.append(bk.add_cylinder(f"pend_cord_{idx}", (lx, ly + 0.21 + cord_h * 0.5, lz),
                                          0.006, 0.006, cord_h, mat_iron, parent=roof_grp, segs=8))
    bk.join_objects_into("int_pendant_hardware", pendant_hw, parent=roof_grp)

    # ------------------------------------------------------------------
    # 6. LEFT & CENTER-LEFT: L-SHAPED HINOKI BAR COUNTER + 7 STOOLS
    # ------------------------------------------------------------------
    # Front leg at outer Z = -2.98 so ALL 4 front stools + dark stone plinth
    # frame cleanly inside Shot 02, Shot 04, and Shot 05 (matching Refs 02, 04, 05)!
    # Front leg: X in [-3.96, +0.02], outer bar Z = -2.98, depth = 0.56 -> Z in [-3.54, -2.98]
    # Right leg: Z in [-6.30, -2.98], outer bar X = +0.02, depth = 0.56 -> X in [-0.54, +0.02]
    def _rotate_top_uvs_90(obj):
        """Rotate UVs 90 deg on Z-oriented hinoki slabs so wood grain runs longitudinally along Z."""
        me = obj.data
        if not me.uv_layers:
            return
        uv_data = me.uv_layers.active.data
        for poly in me.polygons:
            if abs(poly.normal.z) > 0.65:
                for li in poly.loop_indices:
                    u, v = uv_data[li].uv
                    uv_data[li].uv = (v, -u)

    counter_hinoki = []
    counter_base = []
    counter_plinth = []

    # Thick oiled straight-grained pale hinoki slabs (top Y = 0.92m, thickness = 0.076m)
    counter_hinoki.append(bk.add_box("hinoki_slab_front", (-1.97, 0.882, -3.26), (3.98, 0.076, 0.56),
                                     mat_hinoki, parent=counter_grp, bevel=0.007, smooth=True, uv_scale=0.65))
    slab_r = bk.add_box("hinoki_slab_right", (-0.26, 0.882, -4.92), (0.56, 0.076, 2.76),
                        mat_hinoki, parent=counter_grp, bevel=0.007, smooth=True, uv_scale=0.65)
    _rotate_top_uvs_90(slab_r)
    counter_hinoki.append(slab_r)
    # Raised inner serving ledge (top Y = 1.09m)
    counter_hinoki.append(bk.add_box("hinoki_riser_front", (-2.18, 0.99, -3.53), (3.56, 0.14, 0.06),
                                     mat_hinoki, parent=counter_grp, bevel=0.004, uv_scale=0.7))
    counter_hinoki.append(bk.add_box("hinoki_cap_front", (-2.16, 1.06, -3.54), (3.60, 0.06, 0.22),
                                     mat_hinoki, parent=counter_grp, bevel=0.007, smooth=True, uv_scale=0.65))
    counter_hinoki.append(bk.add_box("hinoki_riser_right", (-0.53, 0.99, -4.90), (0.06, 0.14, 2.80),
                                     mat_hinoki, parent=counter_grp, bevel=0.004, uv_scale=0.7))
    cap_r = bk.add_box("hinoki_cap_right", (-0.54, 1.06, -4.86), (0.22, 0.06, 2.88),
                       mat_hinoki, parent=counter_grp, bevel=0.007, smooth=True, uv_scale=0.65)
    _rotate_top_uvs_90(cap_r)
    counter_hinoki.append(cap_r)
    bk.join_objects_into("counter_hinoki_slabs", counter_hinoki, parent=counter_grp)

    # Recessed dark vertical slatted wood apron under counter
    counter_base.append(bk.add_box("counter_apron_front", (-2.06, 0.49, -3.32), (3.80, 0.72, 0.36),
                                   mat_wainscot, parent=counter_grp, uv_scale=0.95))
    counter_base.append(bk.add_box("counter_apron_right", (-0.34, 0.49, -4.88), (0.36, 0.72, 2.78),
                                   mat_wainscot, parent=counter_grp, uv_scale=0.95))
    counter_base.append(bk.add_box("counter_end_back", (-0.28, 0.49, -6.28), (0.52, 0.82, 0.06),
                                   mat_cedar, parent=counter_grp, bevel=0.006))
    bk.join_objects_into("counter_wood_apron", counter_base, parent=counter_grp)

    # Dark stone step plinth wrapping base of counter (Y = 0..0.13m)
    counter_plinth.append(bk.add_box("counter_plinth_front", (-1.96, 0.065, -3.24), (4.00, 0.13, 0.56),
                                     mat_plinth, parent=counter_grp, bevel=0.006))
    counter_plinth.append(bk.add_box("counter_plinth_right", (-0.26, 0.065, -4.90), (0.56, 0.13, 2.80),
                                     mat_plinth, parent=counter_grp, bevel=0.006))
    bk.join_objects_into("counter_stone_plinth", counter_plinth, parent=counter_grp)

    # 7 Standalone Named Round Solid-Wood Counter Stools (`stool_counter_01..07`, seat top = 0.58m!)
    def build_counter_stool(name: str, cx: float, cz: float):
        parts = []
        seat_prof = [
            (0.145, 0.536), (0.172, 0.544), (0.178, 0.560), (0.174, 0.576), (0.158, 0.580), (0.002, 0.580),
        ]
        parts.append(bk.add_lathe(f"{name}_seat", (cx, 0.0, cz), seat_prof, mat_stool_wood, parent=counter_grp, segs=24))
        parts.append(bk.add_cylinder(f"{name}_apron", (cx, 0.515, cz), 0.118, 0.125, 0.045, mat_stool_wood, parent=counter_grp, segs=18))
        leg_angles = (0.785, 2.356, 3.927, 5.498)
        top_r, bot_r = 0.105, 0.168
        for li, ang in enumerate(leg_angles):
            ca, sa = math.cos(ang), math.sin(ang)
            p_top = Vector((cx + top_r * ca, 0.535, cz + top_r * sa))
            p_bot = Vector((cx + bot_r * ca, 0.0, cz + bot_r * sa))
            mid = (p_top + p_bot) * 0.5
            vec = p_top - p_bot
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12,
                                  radius1=0.017, radius2=0.023, depth=vec.length)
            b_vec = bk.to_b(*p_top) - bk.to_b(*p_bot)
            q = Vector((0.0, 0.0, 1.0)).rotation_difference(b_vec.normalized())
            bmesh.ops.transform(bm, matrix=q.to_matrix().to_4x4(), verts=bm.verts)
            bmesh.ops.translate(bm, vec=bk.to_b(*mid), verts=bm.verts)
            parts.append(bk.finalize_mesh(f"{name}_leg_{li}", bm, mat_stool_wood, parent=counter_grp, smooth=True))
        for ry, r_rad in ((0.19, 0.145), (0.35, 0.126)):
            for li in range(4):
                a0 = leg_angles[li]
                a1 = leg_angles[(li + 1) % 4]
                p0 = Vector((cx + r_rad * math.cos(a0), ry, cz + r_rad * math.sin(a0)))
                p1 = Vector((cx + r_rad * math.cos(a1), ry, cz + r_rad * math.sin(a1)))
                mid = (p0 + p1) * 0.5
                b_vec = bk.to_b(*p1) - bk.to_b(*p0)
                bm = bmesh.new()
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=10,
                                      radius1=0.011, radius2=0.011, depth=b_vec.length)
                q = Vector((0.0, 0.0, 1.0)).rotation_difference(b_vec.normalized())
                bmesh.ops.transform(bm, matrix=q.to_matrix().to_4x4(), verts=bm.verts)
                bmesh.ops.translate(bm, vec=bk.to_b(*mid), verts=bm.verts)
                parts.append(bk.finalize_mesh(f"{name}_rung_{ry:.2f}_{li}", bm, mat_stool_wood, parent=counter_grp, smooth=True))
        return bk.join_objects_into(name, parts, parent=counter_grp)

    stool_positions = [
        ("stool_counter_01", -3.38, -2.66),
        ("stool_counter_02", -2.44, -2.66),
        ("stool_counter_03", -1.50, -2.66),
        ("stool_counter_04", -0.56, -2.66),
        ("stool_counter_05",  0.32, -3.62),
        ("stool_counter_06",  0.32, -4.64),
        ("stool_counter_07",  0.32, -5.66),
    ]
    for sname, sx, sz in stool_positions:
        build_counter_stool(sname, sx, sz)

    # ------------------------------------------------------------------
    # 7. COUNTERTOP DRESSINGS: HERO RAMEN BOWLS, CHOPSTICK CADDIES, CRUETS, PITCHERS
    # ------------------------------------------------------------------
    props_objs = []

    def add_ramen_bowl(prefix: str, cx: float, cy: float, cz: float, scale: float = 1.0, filled: bool = False):
        prof = [
            (0.044 * scale, 0.0),
            (0.048 * scale, 0.014 * scale),
            (0.086 * scale, 0.044 * scale),
            (0.114 * scale, 0.090 * scale),
            (0.118 * scale, 0.100 * scale),
            (0.108 * scale, 0.100 * scale),
            (0.098 * scale, 0.072 * scale),
            (0.062 * scale, 0.028 * scale),
            (0.002 * scale, 0.022 * scale),
        ]
        props_objs.append(bk.add_lathe(f"{prefix}_bowl", (cx, cy, cz), prof, mat_stoneware, parent=counter_grp, segs=24))
        if filled:
            props_objs.append(bk.add_cylinder(f"{prefix}_broth", (cx, cy + 0.068 * scale, cz),
                                              0.088 * scale, 0.092 * scale, 0.008, mat_broth, parent=counter_grp, segs=20))

    def add_condiment_station(prefix: str, cx: float, cy: float, cz: float, along_z: bool = False):
        dx, dz = (0.0, 1.0) if along_z else (1.0, 0.0)
        props_objs.append(bk.add_box(f"{prefix}_caddy", (cx, cy + 0.068, cz), (0.072, 0.136, 0.072),
                                     mat_cedar, parent=counter_grp, bevel=0.004))
        for ci in range(9):
            ang = ci * 0.72
            ox = math.cos(ang) * 0.018
            oz = math.sin(ang) * 0.018
            props_objs.append(bk.add_cylinder(f"{prefix}_chop_{ci}", (cx + ox, cy + 0.132, cz + oz),
                                              0.0032, 0.0026, 0.21, mat_bamboo, parent=counter_grp, segs=6))
        jx, jz = cx + dx * 0.11, cz + dz * 0.11
        props_objs.append(bk.add_cylinder(f"{prefix}_chili", (jx, cy + 0.036, jz), 0.024, 0.024, 0.072, mat_broth, parent=counter_grp, segs=14))
        props_objs.append(bk.add_cylinder(f"{prefix}_chili_cap", (jx, cy + 0.078, jz), 0.025, 0.025, 0.014, mat_steel, parent=counter_grp, segs=14))
        sx, sz = cx + dx * 0.175, cz + dz * 0.175
        soy_prof = [(0.022, 0.0), (0.025, 0.055), (0.013, 0.088), (0.012, 0.105)]
        props_objs.append(bk.add_lathe(f"{prefix}_soy", (sx, cy, sz), soy_prof, mat_soy, parent=counter_grp, segs=14))
        props_objs.append(bk.add_cylinder(f"{prefix}_soy_cap", (sx, cy + 0.112, sz), 0.014, 0.017, 0.020, mat_red, parent=counter_grp, segs=14))
        px, pz = cx + dx * 0.23, cz + dz * 0.23
        props_objs.append(bk.add_cylinder(f"{prefix}_pep", (px, cy + 0.034, pz), 0.016, 0.015, 0.068, mat_stoneware, parent=counter_grp, segs=12))
        props_objs.append(bk.add_cylinder(f"{prefix}_pep_cap", (px, cy + 0.072, pz), 0.016, 0.014, 0.012, mat_steel, parent=counter_grp, segs=12))
        wx, wz = cx + dx * 0.34, cz + dz * 0.34
        pitch_prof = [(0.050, 0.0), (0.058, 0.065), (0.052, 0.145), (0.048, 0.185), (0.042, 0.185)]
        props_objs.append(bk.add_lathe(f"{prefix}_pitcher", (wx, cy, wz), pitch_prof, mat_stoneware, parent=counter_grp, segs=18))
        hx = wx + (0.056 if not along_z else 0.0)
        hz = wz + (0.056 if along_z else 0.0)
        props_objs.append(bk.add_box(f"{prefix}_pitch_h", (hx, cy + 0.105, hz),
                                     (0.036 if not along_z else 0.016, 0.095, 0.016 if not along_z else 0.036),
                                     mat_stoneware, parent=counter_grp, bevel=0.004))

    # Hero stoneware ramen bowl right in Camera 05's foreground sweet spot + 2 counter bowls
    add_ramen_bowl("hero_bowl_01", -0.82, 0.92, -3.20, scale=1.18, filled=False)
    # Dark lacquer ramen spoon (`renge`) resting next to hero bowl
    props_objs.append(bk.add_box("hero_renge_handle", (-1.02, 0.932, -3.16), (0.018, 0.010, 0.105),
                                 mat_soy, parent=counter_grp, rot_y=0.22, bevel=0.003))
    props_objs.append(bk.add_cylinder("hero_renge_scoop", (-1.00, 0.930, -3.10), 0.022, 0.024, 0.012,
                                      mat_soy, parent=counter_grp, segs=12))
    add_ramen_bowl("counter_bowl_02", -2.52, 0.92, -3.18, scale=1.05, filled=True)
    add_ramen_bowl("counter_bowl_03", -0.22, 0.92, -4.72, scale=1.05, filled=True)

    add_condiment_station("cond_f1", -3.65, 0.92, -3.36, along_z=False)
    add_condiment_station("cond_f2", -2.35, 0.92, -3.36, along_z=False)
    add_condiment_station("cond_f3", -0.58, 0.92, -3.36, along_z=False)
    add_condiment_station("cond_r1", -0.36, 0.92, -3.92, along_z=True)
    add_condiment_station("cond_r2", -0.36, 0.92, -5.32, along_z=True)

    bk.join_objects_into("counter_tableware_props", props_objs, parent=counter_grp)

    # ------------------------------------------------------------------
    # 8. OPEN COMMERCIAL STAINLESS-STEEL RAMEN KITCHEN (-X, -Z)
    # ------------------------------------------------------------------
    k_steel = []
    k_iron = []
    k_misc = []

    # A. Double Commercial Gas Range along rear-left wall (X in [-3.94, -2.06], Z in [-7.44, -6.58])
    k_steel.append(bk.add_box("range_body", (-3.00, 0.43, -7.02), (1.88, 0.86, 0.84), mat_steel, parent=kitchen_grp, bevel=0.008))
    k_steel.append(bk.add_box("range_backsplash", (-3.00, 0.95, -7.42), (1.88, 0.22, 0.04), mat_steel, parent=kitchen_grp))
    for ox in (-3.46, -2.54):
        k_steel.append(bk.add_box(f"oven_door_{ox:.2f}", (ox, 0.36, -6.59), (0.82, 0.52, 0.03), mat_steel, parent=kitchen_grp, bevel=0.006))
        k_steel.append(bk.add_cylinder(f"oven_handle_{ox:.2f}", (ox, 0.56, -6.54), 0.011, 0.011, 0.68, mat_steel, parent=kitchen_grp, axis="X", segs=10))
    for ki in range(8):
        kx = -3.82 + ki * 0.235
        k_iron.append(bk.add_cylinder(f"range_knob_{ki}", (kx, 0.74, -6.57), 0.026, 0.024, 0.032, mat_iron, parent=kitchen_grp, axis="Z", segs=12))
    # Individual cast-iron stove grates with circular burner rings
    for gx in (-3.64, -3.20, -2.76, -2.32):
        k_iron.append(bk.add_box(f"stove_grate_frame_{gx:.2f}", (gx, 0.876, -7.00), (0.38, 0.032, 0.68), mat_iron, parent=kitchen_grp))
        k_iron.append(bk.add_cylinder(f"burner_ring_{gx:.2f}", (gx, 0.896, -6.96), 0.11, 0.11, 0.012, mat_iron, parent=kitchen_grp, segs=16))

    # Left-Wall Commercial Range Wing (X in [-3.94, -3.14], Z in [-6.58, -5.05])
    k_steel.append(bk.add_box("range_side_body", (-3.54, 0.43, -5.82), (0.80, 0.86, 1.54), mat_steel, parent=kitchen_grp, bevel=0.008))
    k_steel.append(bk.add_box("range_side_door", (-3.13, 0.36, -5.82), (0.03, 0.52, 1.24), mat_steel, parent=kitchen_grp, bevel=0.006))
    k_steel.append(bk.add_cylinder("range_side_handle", (-3.08, 0.56, -5.82), 0.011, 0.011, 1.05, mat_steel, parent=kitchen_grp, axis="Z", segs=10))
    for ki in range(4):
        kz = -6.36 + ki * 0.36
        k_iron.append(bk.add_cylinder(f"range_side_knob_{ki}", (-3.11, 0.74, kz), 0.025, 0.023, 0.030, mat_iron, parent=kitchen_grp, axis="X", segs=12))
    k_iron.append(bk.add_box("range_side_grate", (-3.54, 0.876, -5.82), (0.64, 0.032, 1.38), mat_iron, parent=kitchen_grp))

    # B. 3 Large Lathed Brushed-Stainless Broth Stockpots (hero proportions matching Ref 05!)
    pot_specs = [
        ("pot_1", -3.52, 0.89, -5.66, 0.225, 0.40),
        ("pot_2", -3.48, 0.89, -6.96, 0.215, 0.38),
        ("pot_3", -2.82, 0.89, -6.96, 0.225, 0.40),
    ]
    for pname, px, py, pz, pr, ph in pot_specs:
        prof = [
            (pr * 0.94, 0.0), (pr, 0.02), (pr, ph - 0.015), (pr + 0.015, ph),
            (pr - 0.012, ph), (pr - 0.014, 0.04), (0.002, 0.04),
        ]
        k_steel.append(bk.add_lathe(f"{pname}_body", (px, py, pz), prof, mat_steel, parent=kitchen_grp, segs=24))
        for sgn in (-1.0, 1.0):
            k_steel.append(bk.add_box(f"{pname}_h_{sgn:.0f}", (px + sgn * (pr + 0.028), py + ph * 0.78, pz),
                                      (0.048, 0.026, 0.095), mat_steel, parent=kitchen_grp, bevel=0.004))
        k_misc.append(bk.add_cylinder(f"{pname}_broth", (px, py + ph * 0.82, pz), pr - 0.016, pr - 0.016, 0.012,
                                      mat_broth, parent=kitchen_grp, segs=20))
    # Stainless broth ladle handle resting diagonally inside Pot #1
    pot_ladle_pts = [(-5.66, 1.18), (-5.64, 1.17), (-5.50, 1.44), (-5.52, 1.45)]
    k_steel.append(bk.add_extruded_profile("pot_1_ladle", pot_ladle_pts, 0.016,
                                           (-3.46, 0.0, 0.0), mat_steel, parent=kitchen_grp, plane="YZ", bevel=0.002))

    # C. Recessed Stainless Noodle-Boiling Vat (`yudemenki`) with 3 Mesh Strainer Baskets (`tebo`) & Angled Wood Handles
    def add_noodle_vat(prefix: str, vx: float, vz: float, width_x: float, depth_z: float):
        k_steel.append(bk.add_box(f"{prefix}_cab", (vx, 0.42, vz), (width_x, 0.84, depth_z), mat_steel, parent=kitchen_grp, bevel=0.008))
        k_steel.append(bk.add_box(f"{prefix}_rim_f", (vx, 0.86, vz + depth_z * 0.44), (width_x, 0.06, 0.07), mat_steel, parent=kitchen_grp))
        k_steel.append(bk.add_box(f"{prefix}_rim_b", (vx, 0.86, vz - depth_z * 0.44), (width_x, 0.06, 0.07), mat_steel, parent=kitchen_grp))
        k_steel.append(bk.add_box(f"{prefix}_rim_l", (vx - width_x * 0.45, 0.86, vz), (0.07, 0.06, depth_z), mat_steel, parent=kitchen_grp))
        k_steel.append(bk.add_box(f"{prefix}_rim_r", (vx + width_x * 0.45, 0.86, vz), (0.07, 0.06, depth_z), mat_steel, parent=kitchen_grp))
        k_misc.append(bk.add_box(f"{prefix}_water", (vx, 0.835, vz), (width_x - 0.14, 0.01, depth_z - 0.14), mat_glass, parent=kitchen_grp))
        for bi in range(3):
            bx = vx - width_x * 0.28 + bi * (width_x * 0.28)
            bz = vz
            basket_prof = [
                (0.062, 0.0), (0.074, 0.12), (0.084, 0.148), (0.090, 0.156),
                (0.078, 0.156), (0.064, 0.02), (0.002, 0.02),
            ]
            k_steel.append(bk.add_lathe(f"{prefix}_basket_{bi}", (bx, 0.80, bz), basket_prof, mat_steel, parent=kitchen_grp, segs=18))
            # Angled stainless stem + wooden handle leaning toward counter (+Z) using exact YZ extrusion
            neck_pts = [(bz + 0.06, 0.92), (bz + 0.08, 0.91), (bz + 0.16, 1.07), (bz + 0.14, 1.08)]
            k_steel.append(bk.add_extruded_profile(f"{prefix}_neck_{bi}", neck_pts, 0.016,
                                                   (bx, 0.0, 0.0), mat_steel, parent=kitchen_grp, plane="YZ", bevel=0.002))
            hand_pts = [(bz + 0.13, 1.05), (bz + 0.165, 1.035), (bz + 0.255, 1.215), (bz + 0.22, 1.23)]
            k_misc.append(bk.add_extruded_profile(f"{prefix}_handle_{bi}", hand_pts, 0.030,
                                                  (bx, 0.0, 0.0), mat_bamboo, parent=kitchen_grp, plane="YZ", bevel=0.006))

    # Hero foreground noodle vat right behind counter (featured in Shot 05!) + rear vat next to range
    add_noodle_vat("noodle_vat_front", -2.28, -4.65, 0.96, 0.62)
    add_noodle_vat("noodle_vat_back", -1.70, -7.00, 0.72, 0.78)

    # D. Rear Stainless Prep Counter + Left Return Prep Bench
    k_steel.append(bk.add_box("prep_counter_back", (-0.54, 0.43, -7.04), (1.60, 0.86, 0.80), mat_steel, parent=kitchen_grp, bevel=0.008))
    k_steel.append(bk.add_box("prep_counter_left", (-3.54, 0.43, -4.25), (0.80, 0.86, 1.60), mat_steel, parent=kitchen_grp, bevel=0.008))
    k_misc.append(bk.add_box("cutting_board", (-0.86, 0.878, -6.92), (0.44, 0.032, 0.28), mat_bamboo, parent=kitchen_grp, bevel=0.004))
    for ti in range(3):
        k_steel.append(bk.add_box(f"hotel_pan_{ti}", (-1.18 + ti * 0.20, 0.91, -7.24), (0.17, 0.10, 0.22),
                                  mat_steel, parent=kitchen_grp, bevel=0.004))

    # E. Large Brushed-Stainless Commercial Exhaust Hood (shifted slightly left so ladles/shelf/menus shine in Shot 05!)
    # X in [-3.96, -2.02], Z in [-7.46, -6.08], Y in [1.96, 2.58]
    hood_pts = [
        (-7.46, 1.96),
        (-6.08, 1.96),
        (-6.08, 2.18),
        (-6.50, 2.58),
        (-7.46, 2.58),
    ]
    k_steel.append(bk.add_extruded_profile("exhaust_hood_body", hood_pts, 1.94,
                                           (-2.99, 0.0, 0.0), mat_steel, parent=kitchen_grp, plane="YZ", bevel=0.010))
    # Front bottom beveled stainless drip-rail lip on exhaust hood (matching Ref 05!)
    k_steel.append(bk.add_box("exhaust_hood_lip", (-2.99, 1.975, -6.075), (1.96, 0.036, 0.036),
                              mat_steel, parent=kitchen_grp, bevel=0.005))
    for dx in (-3.44, -2.54):
        k_steel.append(bk.add_box(f"exhaust_duct_{dx:.2f}", (dx, 2.98, -7.12), (0.52, 0.82, 0.54),
                                  mat_steel, parent=kitchen_grp, bevel=0.008))
    for bi in range(4):
        bx = -3.72 + bi * 0.48
        baffle_pts = [(-7.32, 2.24), (-6.86, 2.00), (-6.84, 2.04), (-7.30, 2.28)]
        k_iron.append(bk.add_extruded_profile(f"hood_baffle_{bi}", baffle_pts, 0.40,
                                              (bx, 0.0, 0.0), mat_iron, parent=kitchen_grp, plane="YZ", bevel=0.002))
    bk.add_box("exhaust_hood_light", (-2.99, 1.965, -6.54), (1.72, 0.026, 0.12), mat_hood_light, parent=kitchen_grp)

    # F. Stainless Wall Rail with 3 Hanging Ladles + Steel Wall Shelf with Stacked Ramen Bowls (shifted left into Shot 05!)
    k_steel.append(bk.add_cylinder("ladle_rail", (-1.72, 1.80, -7.42), 0.010, 0.010, 0.56, mat_steel, parent=kitchen_grp, axis="X", segs=10))
    for li, lx in enumerate((-1.90, -1.72, -1.54)):
        k_steel.append(bk.add_cylinder(f"ladle_stem_{li}", (lx, 1.58, -7.42), 0.007, 0.007, 0.42, mat_steel, parent=kitchen_grp, segs=8))
        # Hemispherical stainless ladle bowl facing +Z toward viewer
        cup_prof = [(0.004, 0.0), (0.044, 0.014), (0.056, 0.044), (0.048, 0.044), (0.004, 0.010)]
        k_steel.append(bk.add_lathe(f"ladle_cup_{li}", (lx, 1.35, -7.43), cup_prof, mat_steel, parent=kitchen_grp, axis="Z", segs=16))

    # Brushed-steel wall shelf (X in [-1.36, +0.08], Y = 1.66, Z = -7.30)
    k_steel.append(bk.add_box("kitchen_wall_shelf", (-0.64, 1.66, -7.30), (1.44, 0.034, 0.34), mat_steel, parent=kitchen_grp, bevel=0.004))
    for sx in (-1.22, -0.06):
        br_pts = [(-7.46, 1.65), (-7.16, 1.65), (-7.46, 1.44)]
        k_steel.append(bk.add_extruded_profile(f"shelf_bracket_{sx:.2f}", br_pts, 0.024,
                                               (sx, 0.0, 0.0), mat_steel, parent=kitchen_grp, plane="YZ", bevel=0.002))

    def add_bowl_stack(prefix: str, cx: float, base_y: float, cz: float, count: int, scale: float = 0.92):
        for i in range(count):
            by = base_y + i * 0.032 * scale
            prof = [
                (0.042 * scale, 0.0), (0.046 * scale, 0.012 * scale),
                (0.088 * scale, 0.045 * scale), (0.105 * scale, 0.072 * scale),
                (0.095 * scale, 0.072 * scale), (0.056 * scale, 0.020 * scale),
            ]
            k_misc.append(bk.add_lathe(f"{prefix}_{i}", (cx, by, cz), prof, mat_stoneware, parent=kitchen_grp, segs=18))

    add_bowl_stack("shelf_stack_1", -1.16, 1.68, -7.28, 5, scale=0.96)
    add_bowl_stack("shelf_stack_2", -0.88, 1.68, -7.28, 5, scale=0.96)
    add_bowl_stack("shelf_stack_3", -0.34, 1.68, -7.28, 6, scale=0.84)
    add_bowl_stack("shelf_stack_4", -0.10, 1.68, -7.28, 5, scale=0.84)
    k_misc.append(bk.add_cylinder("shelf_bottle_1", (-0.61, 1.78, -7.28), 0.044, 0.036, 0.20, mat_soy, parent=kitchen_grp, segs=14))
    k_misc.append(bk.add_cylinder("shelf_bottle_cap", (-0.61, 1.89, -7.28), 0.022, 0.022, 0.03, mat_red, parent=kitchen_grp, segs=12))
    add_bowl_stack("prep_stack_1", -0.52, 0.86, -7.12, 6, scale=0.98)
    add_bowl_stack("prep_stack_2", -0.24, 0.86, -7.12, 6, scale=0.98)
    add_bowl_stack("prep_stack_3",  0.04, 0.86, -7.12, 5, scale=0.92)

    # G. Row of 12 Wooden Hanging Menu Plaques (shifted left into Shot 05 & Shot 02 sweet spot!)
    add_menu_plaque_strip("kitchen_menu_plaques", (-0.82, 2.24, -7.46), 1.64, 0.44, 12,
                          mat_menu, mat_cedar, parent=kitchen_grp)

    bk.join_objects_into("kitchen_stainless_equipment", k_steel, parent=kitchen_grp)
    bk.join_objects_into("kitchen_iron_hardware", k_iron, parent=kitchen_grp)
    bk.join_objects_into("kitchen_ceramics_and_prep", k_misc, parent=kitchen_grp)

    # ------------------------------------------------------------------
    # 9. RIGHT ZONE (+X): WAITING BENCH + 2 COMPACT DARK-WOOD BOOTH ALCOVES
    # ------------------------------------------------------------------
    # A. Front-Right Wooden Waiting Bench (`sofa_wait_bench`, seat top strictly at Y = 0.45m!)
    # Positioned at Z = -2.02 so it sits prominently in Shot 02, Shot 03, AND Shot 04!
    bench_objs = []
    bx, bz = 3.52, -2.02
    bench_len = 1.44
    for pi in range(3):
        px = bx - 0.145 + pi * 0.145
        bench_objs.append(bk.add_box(f"wait_plank_{pi}", (px, 0.428, bz), (0.132, 0.044, bench_len),
                                     mat_cedar, parent=booth_grp, bevel=0.006, smooth=True))
    bench_objs.append(bk.add_box("wait_apron_l", (bx - 0.14, 0.36, bz), (0.036, 0.09, bench_len - 0.14), mat_cedar, parent=booth_grp))
    bench_objs.append(bk.add_box("wait_apron_r", (bx + 0.14, 0.36, bz), (0.036, 0.09, bench_len - 0.14), mat_cedar, parent=booth_grp))
    for sgn_z in (-1.0, 1.0):
        lz = bz + sgn_z * (bench_len * 0.5 - 0.10)
        for sgn_x in (-1.0, 1.0):
            lx = bx + sgn_x * 0.15
            bench_objs.append(bk.add_box(f"wait_leg_{sgn_x:.0f}_{sgn_z:.0f}", (lx, 0.205, lz),
                                         (0.065, 0.41, 0.065), mat_cedar, parent=booth_grp, bevel=0.005))
        bench_objs.append(bk.add_box(f"wait_end_stretcher_{sgn_z:.0f}", (bx, 0.16, lz),
                                     (0.32, 0.055, 0.045), mat_cedar, parent=booth_grp))
    bench_objs.append(bk.add_box("wait_long_stretcher", (bx, 0.16, bz),
                                 (0.045, 0.055, bench_len - 0.20), mat_cedar, parent=booth_grp))
    bk.join_objects_into("sofa_wait_bench", bench_objs, parent=booth_grp)

    # B. 2 Compact Dark-Wood Booth Alcoves (dividers at Z = -2.94, -5.04, -7.14)
    div_objs = []
    div_x_min, div_x_max = 1.78, 3.96
    div_cx = (div_x_min + div_x_max) * 0.5
    div_w = div_x_max - div_x_min

    for di, dz in enumerate((-2.94, -5.04, -7.14)):
        div_objs.append(bk.add_box(f"booth_div_low_{di}", (div_cx, 0.52, dz),
                                   (div_w, 1.04, 0.085), mat_wainscot, parent=booth_grp, bevel=0.004))
        div_objs.append(bk.add_box(f"booth_div_mid_{di}", (div_cx, 1.06, dz),
                                   (div_w + 0.04, 0.065, 0.105), mat_cedar, parent=booth_grp, bevel=0.006))
        div_objs.append(bk.add_box(f"booth_div_top_{di}", (div_cx, 1.54, dz),
                                   (div_w + 0.04, 0.068, 0.105), mat_cedar, parent=booth_grp, bevel=0.008))
        div_objs.append(bk.add_box(f"booth_post_aisle_{di}", (div_x_min + 0.04, 0.785, dz),
                                   (0.09, 1.57, 0.105), mat_cedar, parent=booth_grp, bevel=0.006))
        div_objs.append(bk.add_box(f"booth_post_wall_{di}", (div_x_max - 0.04, 0.785, dz),
                                   (0.08, 1.57, 0.105), mat_cedar, parent=booth_grp))
        n_slats = 14
        slat_span = div_w - 0.22
        for si in range(n_slats):
            sx = div_x_min + 0.11 + (si + 0.5) * (slat_span / n_slats)
            div_objs.append(bk.add_box(f"booth_slat_{di}_{si}", (sx, 1.30, dz),
                                       (0.032, 0.42, 0.048), mat_cedar, parent=booth_grp, bevel=0.003))
    bk.join_objects_into("booth_slatted_dividers", div_objs, parent=booth_grp)

    # C. 4 Individually Named Dark-Leather Booth Bench Seats (`chair_booth_01..04`, seat top = 0.45m!)
    def build_booth_bench(name: str, z_back: float, facing_sgn: float):
        parts = []
        seat_w = 2.02
        seat_cx = 2.91
        seat_d = 0.48
        z_seat = z_back + facing_sgn * (0.05 + seat_d * 0.5)
        parts.append(bk.add_box(f"{name}_base", (seat_cx, 0.18, z_seat - facing_sgn * 0.03),
                                (seat_w, 0.36, seat_d - 0.06), mat_cedar, parent=booth_grp, bevel=0.005))
        parts.append(bk.add_box(f"{name}_cheek", (seat_cx - seat_w * 0.5 - 0.025, 0.28, z_seat),
                                (0.05, 0.56, seat_d + 0.02), mat_cedar, parent=booth_grp, bevel=0.006))
        parts.append(bk.add_box(f"{name}_cushion", (seat_cx, 0.4025, z_seat + facing_sgn * 0.01),
                                (seat_w - 0.02, 0.095, seat_d), mat_leather, parent=booth_grp, bevel=0.018, smooth=True))
        z_rest = z_back + facing_sgn * 0.105
        parts.append(bk.add_box(f"{name}_backrest", (seat_cx, 0.72, z_rest),
                                (seat_w - 0.02, 0.54, 0.10), mat_leather, parent=booth_grp, bevel=0.018, smooth=True))
        return bk.join_objects_into(name, parts, parent=booth_grp)

    build_booth_bench("chair_booth_01", -2.94, -1.0)
    build_booth_bench("chair_booth_02", -5.04, +1.0)
    build_booth_bench("chair_booth_03", -5.04, -1.0)
    build_booth_bench("chair_booth_04", -7.14, +1.0)

    # D. 2 Walnut Booth Tables with Dark-Iron Pedestals & Condiment Dressings
    table_objs = []
    for ti, tz in enumerate((-3.99, -6.09)):
        tx = 2.96
        table_objs.append(bk.add_box(f"booth_table_top_{ti}", (tx, 0.73, tz), (1.76, 0.044, 0.74),
                                     mat_stool_wood, parent=booth_grp, bevel=0.008, smooth=True, uv_scale=0.8))
        table_objs.append(bk.add_box(f"booth_table_post_{ti}", (tx - 0.38, 0.36, tz), (0.075, 0.70, 0.075), mat_iron, parent=booth_grp))
        table_objs.append(bk.add_box(f"booth_table_post2_{ti}", (tx + 0.52, 0.36, tz), (0.075, 0.70, 0.075), mat_iron, parent=booth_grp))
        table_objs.append(bk.add_box(f"booth_table_foot1_{ti}", (tx - 0.38, 0.02, tz), (0.08, 0.04, 0.54), mat_iron, parent=booth_grp, bevel=0.005))
        table_objs.append(bk.add_box(f"booth_table_foot2_{ti}", (tx + 0.52, 0.02, tz), (0.08, 0.04, 0.54), mat_iron, parent=booth_grp, bevel=0.005))
        table_objs.append(bk.add_box(f"booth_table_tie_{ti}", (tx + 0.07, 0.06, tz), (0.94, 0.04, 0.05), mat_iron, parent=booth_grp))
        cx_t = tx + 0.64
        table_objs.append(bk.add_box(f"bt_caddy_{ti}", (cx_t, 0.818, tz), (0.068, 0.132, 0.068), mat_cedar, parent=booth_grp, bevel=0.004))
        for ci in range(6):
            table_objs.append(bk.add_cylinder(f"bt_chop_{ti}_{ci}", (cx_t + (ci - 2.5) * 0.007, 0.88, tz),
                                              0.003, 0.0025, 0.19, mat_bamboo, parent=booth_grp, segs=6))
        table_objs.append(bk.add_cylinder(f"bt_soy_{ti}", (cx_t - 0.10, 0.798, tz - 0.08), 0.022, 0.015, 0.095, mat_soy, parent=booth_grp, segs=12))
        table_objs.append(bk.add_cylinder(f"bt_soy_cap_{ti}", (cx_t - 0.10, 0.855, tz - 0.08), 0.014, 0.016, 0.018, mat_red, parent=booth_grp, segs=12))
        table_objs.append(bk.add_cylinder(f"bt_chili_{ti}", (cx_t - 0.10, 0.784, tz + 0.06), 0.022, 0.022, 0.068, mat_broth, parent=booth_grp, segs=12))
        table_objs.append(bk.add_cylinder(f"bt_chili_cap_{ti}", (cx_t - 0.10, 0.822, tz + 0.06), 0.023, 0.023, 0.012, mat_steel, parent=booth_grp, segs=12))
        table_objs.append(bk.add_cylinder(f"bt_pep_{ti}", (cx_t - 0.18, 0.784, tz), 0.015, 0.014, 0.065, mat_stoneware, parent=booth_grp, segs=10))

    bk.join_objects_into("booth_tables_and_props", table_objs, parent=booth_grp)

    # ------------------------------------------------------------------
    # 10. TRIANGULATE N-GONS FOR 100% CLEAN MIKKTSPACE TANGENTS + EXPORT
    # ------------------------------------------------------------------
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        me = obj.data
        if any(len(p.vertices) > 4 for p in me.polygons):
            bm = bmesh.new()
            bm.from_mesh(me)
            ngons = [f for f in bm.faces if len(f.verts) > 4]
            bmesh.ops.triangulate(bm, faces=ngons)
            bm.to_mesh(me)
            bm.free()
            me.update()

    bk.audit_scene_and_export(
        glb_path=GLB_OUT,
        expected_w=W,
        expected_d=D,
        expected_h=H,
        door_clear_w=1.50,
        door_clear_h=2.25,
        required_materials=[
            "glass_storefront",
            "light_cove",
            "emissive_sign_ramen_shop",
            "emissive_lantern_warm",
            "emissive_kitchen_hood",
        ],
    )


if __name__ == "__main__":
    if "--gen-textures" in sys.argv:
        generate_all_textures()
    else:
        build_blender_scene()
