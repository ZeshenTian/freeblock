#!/usr/bin/env python3
"""FreeBlock 3D World Craft Builder — Retro Arcade (`mod_retro_arcade.glb`).
Walk-in 9.0m W x 8.5m D x 3.6m H retro urban arcade strictly matched to
refs/retro_arcade/01..06.jpg.

Run directly via Blender 5.3:
  blender --background --python tools/shop-craft/build_retro_arcade.py

When invoked with `--gen-textures` under system python3, generates all procedural
PBR and emissive textures into `artifacts/shop-craft/retro_arcade/textures/`.
"""

from __future__ import annotations

import math
import os
import random
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
TEX_DIR = os.path.join(REPO_ROOT, "artifacts", "shop-craft", "retro_arcade", "textures")
OUT_GLB = os.path.join(REPO_ROOT, "public", "worlds", "assets", "shops", "mod_retro_arcade.glb")

if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)


# =============================================================================
# PART 1 — PROCEDURAL PBR & BESPOKE ARTWORK TEXTURE GENERATION (system python3)
# =============================================================================

def _load_tex_gen():
    """Load tex_gen.py cleanly on both Python 3.9 (macOS system python3 with PIL) and 3.10+."""
    if sys.version_info >= (3, 10):
        import tex_gen
        return tex_gen
    if "tex_gen" in sys.modules:
        return sys.modules["tex_gen"]
    import types
    tg_path = os.path.join(SCRIPT_DIR, "tex_gen.py")
    with open(tg_path, "r", encoding="utf-8") as f:
        src = "from __future__ import annotations\n" + f.read()
    mod = types.ModuleType("tex_gen")
    mod.__file__ = tg_path
    sys.modules["tex_gen"] = mod
    exec(compile(src, tg_path, "exec"), mod.__dict__)
    return mod


def _gen_charcoal_urban_brick(out_dir: str, prefix: str, size: int = 512, seed: int = 11):
    """Authentic dark charcoal urban running-bond brick with monochrome/soot variation
    (no rainbow per-channel tinting) and tight realistic brick proportions."""
    import numpy as np
    tex_gen = _load_tex_gen()

    n1 = tex_gen.fbm(size, 10, 4, seed)
    n2 = tex_gen.fbm(size, 30, 3, seed + 7)
    rows, cols = 16, 8
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    row_h = size / rows
    col_w = size / cols
    row_idx = (y // row_h).astype(int)
    x_shift = (x + (row_idx % 2) * (col_w * 0.5)) % size
    col_idx = (x_shift // col_w).astype(int)
    ly = (y % row_h) / row_h
    lx = (x_shift % col_w) / col_w
    mortar = (ly < 0.12) | (lx < 0.055)

    # Monochrome tonal value + subtle warm-soot shift (never green/purple!)
    rng = np.random.default_rng(seed + 101)
    b_val = rng.uniform(-0.20, 0.22, (rows + 1, cols + 1)).astype(np.float32)[row_idx % rows, col_idx % cols]
    b_warm = rng.uniform(-0.04, 0.06, (rows + 1, cols + 1)).astype(np.float32)[row_idx % rows, col_idx % cols]

    base = np.array([46.0, 43.0, 42.0], dtype=np.float32)[None, None, :]
    mort = np.array([22.0, 21.0, 22.0], dtype=np.float32)[None, None, :]
    tint = np.stack([1.0 + b_val + b_warm, 1.0 + b_val, 1.0 + b_val - b_warm * 0.8], axis=-1)
    alb = base * tint * (0.86 + 0.24 * n1[..., None] + (n2[..., None] - 0.5) * 0.14)
    alb = np.where(mortar[..., None], mort * (0.85 + 0.30 * n2[..., None]), alb)

    # Crisp recessed mortar joints + rough brick surface relief
    edge_y = np.minimum(ly, 1.0 - ly)
    edge_x = np.minimum(lx, 1.0 - lx)
    chip = np.clip(np.minimum(edge_y / 0.18, edge_x / 0.09), 0.0, 1.0)
    height = np.where(mortar, 0.14 + 0.08 * n2, 0.58 + 0.26 * chip + 0.14 * n1 + 0.06 * n2)
    rough = np.where(mortar, 0.94, np.clip(0.80 + 0.14 * (1.0 - n1), 0.65, 0.96))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=5.2)


def _gen_diagonal_checkerboard(out_dir: str, prefix: str, size: int = 512, seed: int = 31):
    """45-degree diagonal worn black-and-off-white marbleized vinyl floor tile."""
    import numpy as np
    tex_gen = _load_tex_gen()

    n1 = tex_gen.fbm(size, 8, 4, seed)
    n2 = tex_gen.fbm(size, 24, 3, seed + 13)
    n3 = tex_gen.fbm(size, 48, 2, seed + 29)

    coords = np.arange(size, dtype=np.float32) / size
    x = coords[None, :]
    y = coords[:, None]
    tiles_per_diag = 4.0
    du = (x + y) * tiles_per_diag
    dv = (x - y + 2.0) * tiles_per_diag
    iu = np.floor(du).astype(int)
    iv = np.floor(dv).astype(int)
    fu = du - iu
    fv = dv - iv

    is_white = ((iu + iv) % 2 == 0)
    grout_w = 0.028
    grout = (fu < grout_w) | (fu > 1.0 - grout_w) | (fv < grout_w) | (fv > 1.0 - grout_w)

    rng = np.random.default_rng(seed + 77)
    tvar = rng.uniform(-0.06, 0.06, (32, 32)).astype(np.float32)[iu % 32, iv % 32]
    vein = np.abs(np.sin((du * 3.0 + dv * 1.5 + n1 * 4.5) * math.pi)) ** 4.0

    white_col = np.array([204.0, 200.0, 190.0], dtype=np.float32)[None, None, :]
    black_col = np.array([24.0, 26.0, 32.0], dtype=np.float32)[None, None, :]
    grout_col = np.array([38.0, 38.0, 42.0], dtype=np.float32)[None, None, :]

    w_tile = white_col * (0.93 + tvar[..., None] - 0.14 * vein[..., None] + (n2[..., None] - 0.5) * 0.10)
    b_tile = black_col * (1.0 + tvar[..., None] + 0.34 * vein[..., None] + (n2[..., None] - 0.5) * 0.22)
    alb = np.where(is_white[..., None], w_tile, b_tile)
    scuff = np.clip((n3 - 0.68) * 3.0, 0.0, 1.0)
    alb = alb * (1.0 - 0.10 * scuff[..., None]) + np.where(is_white[..., None], -12.0, 14.0) * scuff[..., None]
    alb = np.where(grout[..., None], grout_col * (0.85 + 0.25 * n2[..., None]), alb)

    edge = np.minimum(np.minimum(fu, 1.0 - fu), np.minimum(fv, 1.0 - fv))
    bevel = np.clip(edge / 0.08, 0.0, 1.0)
    height = np.where(grout, 0.15, 0.68 + 0.26 * bevel + 0.04 * n2)
    rough = np.where(
        grout,
        0.88,
        np.clip(0.28 + 0.16 * (n1 - 0.5) + 0.14 * scuff + np.where(is_white, 0.04, -0.02), 0.18, 0.68),
    )
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.0)


def _gen_arcade_side_art(out_dir: str, prefix: str, base_rgb, accent1, accent2, accent3,
                         title: str, size: int = 512, seed: int = 101):
    """Authentic 1980s illustrated arcade cabinet side-panel art rendered at 2x supersampling
    for razor-sharp anti-aliased comic badges, retro starburst arcs, and vintage wear patina."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    ss = size * 2  # 2x supersampling -> silky smooth anti-aliased graphics!
    img = Image.new("RGB", (ss, ss), base_rgb)
    draw = ImageDraw.Draw(img)

    # Diagonal subtle background speed bands
    band_col = tuple(min(255, int(c * 1.18 + 8)) for c in base_rgb)
    draw.polygon([(0, int(ss * 0.62)), (ss, int(ss * 0.24)), (ss, int(ss * 0.34)), (0, int(ss * 0.72))], fill=band_col)

    # Upper retro title emblem badge (ref 05 / 03 classic oval arcade logo!)
    cx, cy = int(ss * 0.54), int(ss * 0.34)
    font = tex_gen._load_font(62, bold=True)
    bbox = draw.textbbox((0, 0), title, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.rounded_rectangle([cx - tw // 2 - 42, cy - th // 2 - 26, cx + tw // 2 + 42, cy + th // 2 + 26],
                           radius=36, fill=accent2, outline=(248, 236, 192), width=10)
    draw.rounded_rectangle([cx - tw // 2 - 28, cy - th // 2 - 16, cx + tw // 2 + 28, cy + th // 2 + 16],
                           radius=24, fill=accent1, outline=(22, 18, 28), width=6)
    draw.text((cx - tw // 2, cy - th // 2 - bbox[1] // 2), title, fill=(254, 240, 166), font=font)

    # Dynamic lower retro sci-fi / arcade action graphic (winged crest + flaming comet + energy rings)
    lx, ly = int(ss * 0.52), int(ss * 0.68)
    # Outer radial retro sunburst beams behind emblem
    for ang in range(0, 360, 24):
        rad = math.radians(ang)
        rad2 = math.radians(ang + 10)
        r_beam = int(ss * 0.32)
        draw.polygon([
            (lx, ly),
            (lx + int(r_beam * math.cos(rad)), ly + int(r_beam * math.sin(rad))),
            (lx + int(r_beam * math.cos(rad2)), ly + int(r_beam * math.sin(rad2))),
        ], fill=accent2 if (ang // 24) % 2 == 0 else accent3)

    # Sweeping cyber-wings & bold dark ink outlines
    draw.polygon([
        (int(ss * 0.14), int(ss * 0.76)),
        (int(ss * 0.34), int(ss * 0.54)),
        (int(ss * 0.72), int(ss * 0.54)),
        (int(ss * 0.90), int(ss * 0.76)),
        (int(ss * 0.68), int(ss * 0.88)),
        (int(ss * 0.34), int(ss * 0.88)),
    ], fill=(22, 20, 30), outline=(248, 236, 192), width=8)
    draw.polygon([
        (lx, ly - 150), (lx + 128, ly + 42), (lx + 46, ly + 112),
        (lx - 46, ly + 112), (lx - 128, ly + 42)
    ], fill=accent1, outline=(248, 236, 192), width=8)
    draw.polygon([
        (lx, ly - 98), (lx + 72, ly + 22), (lx, ly + 62), (lx - 72, ly + 22)
    ], fill=accent2, outline=(20, 18, 26), width=6)
    draw.ellipse([lx - 38, ly - 24, lx + 38, ly + 52], fill=accent3, outline=(20, 18, 26), width=6)

    # Crisp diamond sparkle stars
    rng = random.Random(seed)
    for _ in range(16):
        sx = rng.randint(int(ss * 0.12), int(ss * 0.88))
        sy = rng.randint(int(ss * 0.10), int(ss * 0.90))
        sr = rng.randint(6, 13)
        draw.polygon([(sx, sy - sr), (sx + sr, sy), (sx, sy + sr), (sx - sr, sy)], fill=(252, 240, 182))

    # Downsample 2x with LANCZOS for silky-smooth anti-aliased side art!
    img = img.resize((size, size), Image.Resampling.LANCZOS)

    # Authentic worn vintage arcade laminate patina & subtle lower scuffing
    n1 = tex_gen.fbm(size, 12, 3, seed)
    n2 = tex_gen.fbm(size, 36, 2, seed + 17)
    alb = np.asarray(img, dtype=np.float32) * (0.86 + 0.22 * n1[..., None] + (n2[..., None] - 0.5) * 0.08)
    y_norm = np.linspace(0.0, 1.0, size, dtype=np.float32)[:, None]
    wear = np.clip((y_norm - 0.74) * 2.8, 0.0, 1.0) * np.clip((n2 - 0.42) * 2.4, 0.0, 1.0)
    alb = alb * (1.0 - 0.32 * wear[..., None]) + 26.0 * wear[..., None]

    height = 0.55 + 0.22 * n1 + 0.12 * n2
    rough = np.clip(0.42 + 0.18 * (n1 - 0.5) + 0.22 * wear, 0.26, 0.82)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.6)


def _gen_control_deck_art(out_dir: str, prefix: str, size: int = 512, seed: int = 203):
    """Retro arcade control panel overlay with vibrant cyan/orange/magenta split graphics."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    img = Image.new("RGB", (size, size), (16, 18, 26))
    draw = ImageDraw.Draw(img)
    draw.rectangle([16, 16, size // 2 - 10, size - 16], fill=(24, 108, 146), outline=(235, 224, 190), width=6)
    draw.rectangle([size // 2 + 10, 16, size - 16, size - 16], fill=(176, 54, 30), outline=(235, 224, 190), width=6)
    for i in range(6):
        yy = 40 + i * 74
        draw.line([(20, yy), (size - 20, yy + 32)], fill=(246, 196, 62), width=5)
    c = size // 2
    draw.polygon([(c, c - 90), (c + 56, c), (c, c + 90), (c - 56, c)], fill=(18, 16, 28), outline=(246, 192, 68), width=6)

    n1 = tex_gen.fbm(size, 18, 3, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.90 + 0.16 * n1[..., None])
    height = 0.55 + 0.20 * n1
    rough = np.clip(0.36 + 0.14 * (n1 - 0.5), 0.24, 0.62)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=1.4)


def _gen_claw_housing(out_dir: str, prefix: str, base_rgb, decal_cols, size: int = 512, seed: int = 211):
    """Pastel satin painted steel housing for UFO claw machine with cute lower plush decals."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    img = Image.new("RGB", (size, size), base_rgb)
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed)
    # Cute lower-corner mascot bubbles & stars
    for _ in range(14):
        cx = rng.randint(44, size - 44)
        cy = rng.randint(int(size * 0.62), size - 44)
        r = rng.randint(14, 32)
        col = rng.choice(decal_cols)
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    draw.rectangle([6, 6, size - 6, size - 6], outline=tuple(max(0, c - 28) for c in base_rgb), width=5)

    n1 = tex_gen.fbm(size, 14, 3, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.95 + 0.10 * n1[..., None])
    height = 0.55 + 0.16 * n1
    rough = np.clip(0.32 + 0.12 * (n1 - 0.5), 0.20, 0.52)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.06, normal_strength=1.1)


def _gen_sign_retro_arcade(out_path: str):
    """Saturated electric magenta/cyan neon 'ARCADE' fascia sign (calibrated for AgX)."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    tex_gen = _load_tex_gen()

    w, h = 1024, 256
    bg = Image.new("RGB", (w, h), (10, 11, 18))
    glow = Image.new("RGB", (w, h), (0, 0, 0))
    gd = ImageDraw.Draw(glow)

    # Flanking triple neon accent bars (cyan / magenta / cyan)
    for x0, x1 in ((32, 182), (w - 182, w - 32)):
        gd.rounded_rectangle([x0, 72, x1, 88], radius=7, fill=(14, 232, 255))
        gd.rounded_rectangle([x0, 118, x1, 136], radius=7, fill=(255, 24, 178))
        gd.rounded_rectangle([x0, 166, x1, 182], radius=7, fill=(14, 232, 255))

    font = tex_gen._load_font(154, bold=True)
    text = "ARCADE"
    bbox = gd.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (w - tw) // 2
    ty = (h - th) // 2 - bbox[1] // 2 - 4

    for dx in (-5, 0, 5):
        for dy in (-5, 0, 5):
            gd.text((tx + dx, ty + dy), text, fill=(255, 18, 164), font=font)
    halo = glow.filter(ImageFilter.GaussianBlur(radius=16))

    comp = np.clip(np.asarray(bg, dtype=np.float32) + np.asarray(halo, dtype=np.float32) * 1.05, 0, 255).astype(np.uint8)
    out = Image.fromarray(comp)
    draw = ImageDraw.Draw(out)

    for x0, x1 in ((32, 182), (w - 182, w - 32)):
        draw.rounded_rectangle([x0, 74, x1, 86], radius=6, fill=(76, 244, 255))
        draw.rounded_rectangle([x0, 120, x1, 134], radius=6, fill=(255, 86, 206))
        draw.rounded_rectangle([x0, 168, x1, 180], radius=6, fill=(76, 244, 255))

    draw.text((tx, ty), text, fill=(255, 42, 186), font=font, stroke_width=5, stroke_fill=(230, 12, 148))
    draw.text((tx, ty), text, fill=(255, 162, 230), font=font)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    out.save(out_path)


def _gen_rich_crt_screen(out_path: str, variant: int = 0, size: int = 512):
    """High-craft retro arcade pixel-art CRT screen (3 distinct games + scanlines + bezel vignette)."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img = Image.new("RGB", (size, size), (8, 10, 24))
    draw = ImageDraw.Draw(img)
    rng = random.Random(500 + variant * 41)
    font_sm = tex_gen._load_font(24, bold=True)
    font_md = tex_gen._load_font(30, bold=True)

    if variant == 0:
        for y in range(size):
            t = y / size
            c = (int(10 + 26 * t), int(8 + 16 * t), int(34 + 44 * (1 - abs(t - 0.5))))
            draw.line([(0, y), (size, y)], fill=c)
        bldg_xs = [24, 78, 138, 210, 290, 355, 420]
        for idx, bx in enumerate(bldg_xs):
            bw = 46 + (idx % 3) * 14
            bh = 130 + ((idx * 53) % 140)
            by = 360 - bh
            draw.rectangle([bx, by, bx + bw, 360], fill=(16, 20, 44), outline=(42, 224, 255), width=2)
            for wy in range(by + 12, 345, 18):
                for wx in range(bx + 8, bx + bw - 8, 14):
                    if rng.random() > 0.35:
                        wcol = (255, 64, 198) if rng.random() > 0.5 else (48, 232, 255)
                        draw.rectangle([wx, wy, wx + 7, wy + 10], fill=wcol)
        draw.rectangle([0, 360, size, size], fill=(14, 30, 48))
        for y in range(364, size, 22):
            draw.line([(0, y), (size, y)], fill=(48, 242, 216), width=2)
        for x in range(-120, size + 120, 56):
            draw.line([(size // 2, 360), (x, size)], fill=(255, 56, 188), width=2)
        draw.rectangle([118, 294, 152, 358], fill=(255, 196, 52))
        draw.rectangle([122, 268, 148, 294], fill=(52, 238, 255))
        draw.line([(152, 298), (390, 236)], fill=(255, 68, 186), width=8)
        draw.line([(152, 298), (390, 236)], fill=(255, 242, 168), width=3)
        ex, ey = 386, 236
        for ang in range(0, 360, 30):
            rad = math.radians(ang)
            draw.line([(ex, ey), (ex + int(38 * math.cos(rad)), ey + int(38 * math.sin(rad)))],
                      fill=(255, 206, 62), width=4)
        draw.ellipse([ex - 16, ey - 16, ex + 16, ey + 16], fill=(255, 246, 206))
        draw.text((26, 20), "1UP 075000", fill=(255, 220, 78), font=font_sm)
        draw.text((196, 20), "HI 100000", fill=(255, 68, 128), font=font_sm)
        draw.text((394, 20), "2P", fill=(58, 238, 255), font=font_sm)
        draw.text((146, 452), "INSERT COIN", fill=(255, 224, 82), font=font_md)

    elif variant == 1:
        for _ in range(130):
            sx, sy = rng.randint(16, size - 16), rng.randint(48, size - 48)
            sc = rng.choice([(210, 236, 255), (255, 86, 212), (72, 232, 255), (255, 212, 92)])
            draw.rectangle([sx, sy, sx + 3, sy + 3], fill=sc)
        for row in range(3):
            for col in range(6):
                px = 68 + col * 68
                py = 96 + row * 52
                col_e = [(255, 56, 162), (48, 230, 255), (255, 186, 46)][row]
                draw.polygon([(px, py + 22), (px + 18, py), (px + 36, py + 22), (px + 26, py + 30), (px + 10, py + 30)], fill=col_e)
                draw.rectangle([px + 10, py + 12, px + 15, py + 17], fill=(255, 255, 255))
                draw.rectangle([px + 21, py + 12, px + 26, py + 17], fill=(255, 255, 255))
        draw.rectangle([244, 198, 250, 344], fill=(64, 255, 164))
        draw.rectangle([262, 198, 268, 344], fill=(64, 255, 164))
        draw.polygon([(256, 336), (212, 412), (242, 396), (256, 416), (270, 396), (300, 412)], fill=(232, 240, 255))
        draw.polygon([(256, 352), (242, 386), (270, 386)], fill=(255, 56, 112))
        draw.text((24, 18), "1UP 142800", fill=(72, 255, 164), font=font_sm)
        draw.text((318, 18), "STAGE 04", fill=(255, 208, 62), font=font_sm)
        draw.text((142, 452), "PLAYER 1 READY", fill=(54, 232, 255), font=font_sm)

    else:
        draw.rectangle([32, 64, size - 32, size - 68], outline=(42, 178, 255), width=8)
        walls = [
            (84, 112, 196, 146), (316, 112, 428, 146),
            (84, 198, 148, 310), (364, 198, 428, 310),
            (196, 198, 316, 268), (160, 326, 352, 362),
        ]
        for rect in walls:
            draw.rounded_rectangle(rect, radius=8, fill=(14, 34, 86), outline=(54, 220, 255), width=5)
        for px in range(58, size - 50, 36):
            for py in (88, 172, 296, 404):
                draw.ellipse([px - 4, py - 4, px + 4, py + 4], fill=(255, 220, 96))
        draw.pieslice([224, 374, 272, 422], 32, 328, fill=(255, 218, 36))
        for gx, gy, gcol in ((102, 154, (255, 54, 96)), (382, 154, (255, 98, 224)), (236, 214, (62, 255, 156))):
            draw.rounded_rectangle([gx, gy, gx + 34, gy + 36], radius=12, fill=gcol)
            draw.ellipse([gx + 6, gy + 8, gx + 14, gy + 18], fill=(255, 255, 255))
            draw.ellipse([gx + 20, gy + 8, gx + 28, gy + 18], fill=(255, 255, 255))
        draw.text((28, 18), "SCORE 098400", fill=(255, 220, 72), font=font_sm)
        draw.text((314, 18), "HIGH 120000", fill=(72, 255, 164), font=font_sm)
        draw.text((152, 456), "PRESS START", fill=(255, 86, 204), font=font_sm)

    arr = np.asarray(img, dtype=np.float32)
    arr[::4, :, :] *= 0.72
    yy = np.linspace(-1.0, 1.0, size, dtype=np.float32)[:, None]
    xx = np.linspace(-1.0, 1.0, size, dtype=np.float32)[None, :]
    vig = np.clip(1.0 - 0.34 * (xx * xx * xx * xx + yy * yy * yy * yy), 0.42, 1.0)
    arr *= vig[..., None]
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(out_path)


def _gen_marquee_header(out_path: str, title: str, bg1, bg2, fg, accent):
    """Backlit retro arcade header marquee with rich saturated contrast."""
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    w, h = 512, 160
    img = Image.new("RGB", (w, h), bg1)
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        c = tuple(int(bg1[i] * (1 - t) + bg2[i] * t) for i in range(3))
        draw.line([(0, y), (w, y)], fill=c)
    for ang in range(-60, 240, 18):
        rad = math.radians(ang)
        draw.line([(w // 2, h), (w // 2 + int(320 * math.cos(rad)), h - int(220 * math.sin(rad)))],
                  fill=accent, width=4)
    draw.rectangle([8, 8, w - 8, h - 8], outline=fg, width=6)

    font = tex_gen._load_font(54, bold=True)
    bbox = draw.textbbox((0, 0), title, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx, ty = (w - tw) // 2, (h - th) // 2 - bbox[1] // 2
    draw.text((tx + 4, ty + 4), title, fill=(14, 10, 26), font=font)
    draw.text((tx, ty), title, fill=fg, font=font, stroke_width=3, stroke_fill=accent)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path)


def _gen_token_led(out_path: str):
    """Glowing red 7-segment LED display for brushed steel token exchange machine."""
    from PIL import Image, ImageDraw, ImageFilter
    import numpy as np
    tex_gen = _load_tex_gen()

    w, h = 512, 192
    bg = Image.new("RGB", (w, h), (14, 10, 14))
    glow = Image.new("RGB", (w, h), (0, 0, 0))
    gd = ImageDraw.Draw(glow)

    font_big = tex_gen._load_font(86, bold=True)
    font_sm = tex_gen._load_font(26, bold=True)
    gd.text((34, 24), "286  10", fill=(255, 24, 34), font=font_big)
    gd.text((36, 134), "TOKENS   CHANGE", fill=(255, 62, 74), font=font_sm)
    halo = glow.filter(ImageFilter.GaussianBlur(radius=8))

    comp = np.clip(np.asarray(bg, dtype=np.float32) + np.asarray(halo, dtype=np.float32) * 0.95, 0, 255).astype(np.uint8)
    out = Image.fromarray(comp)
    draw = ImageDraw.Draw(out)
    draw.rectangle([10, 10, w - 10, h - 10], outline=(82, 28, 34), width=4)
    draw.text((34, 24), "286  10", fill=(255, 92, 92), font=font_big)
    draw.text((36, 134), "TOKENS   CHANGE", fill=(255, 126, 126), font=font_sm)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    out.save(out_path)


def _gen_retro_poster(out_dir: str, prefix: str, variant: int = 0, size: int = 384):
    """Vibrant 80s retro arcade game wall poster PBR."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    palettes = [
        ((20, 14, 44), (224, 46, 152), (42, 206, 236), (242, 194, 58), "CYBER"),
        ((28, 12, 26), (228, 104, 34), (244, 204, 62), (62, 212, 242), "GALAXY"),
        ((12, 24, 40), (48, 216, 168), (228, 54, 128), (244, 202, 72), "TURBO"),
    ]
    bg, c1, c2, c3, label = palettes[variant % len(palettes)]
    img = Image.new("RGB", (size, size), bg)
    draw = ImageDraw.Draw(img)
    draw.ellipse([size // 4, 54, size * 3 // 4, 54 + size // 2], fill=c1)
    for y in range(136, 248, 16):
        draw.rectangle([size // 4, y, size * 3 // 4, y + 6], fill=bg)
    for y in range(250, size - 24, 18):
        draw.line([(16, y), (size - 16, y)], fill=c2, width=3)
    draw.polygon([(size // 2, 128), (size // 2 - 74, 294), (size // 2 + 74, 294)], fill=c3, outline=(18, 14, 28), width=5)
    draw.rectangle([10, 10, size - 10, size - 10], outline=c2, width=6)
    font = tex_gen._load_font(44, bold=True)
    bbox = draw.textbbox((0, 0), label, font=font)
    tw = bbox[2] - bbox[0]
    draw.text(((size - tw) // 2, size - 74), label, fill=(246, 238, 216), font=font)

    alb = np.asarray(img, dtype=np.float32)
    h = tex_gen.fbm(size, 18, 2, 700 + variant) * 0.25 + 0.4
    r = np.full((size, size), 0.46, dtype=np.float32)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=1.0)


def generate_all_textures(out_dir: str):
    tex_gen = _load_tex_gen()

    os.makedirs(out_dir, exist_ok=True)
    # Architecture & industrial materials
    _gen_charcoal_urban_brick(out_dir, "brick_charcoal", size=512, seed=11)
    _gen_diagonal_checkerboard(out_dir, "floor_checker_diag", size=512, seed=31)
    tex_gen.gen_plaster_or_concrete(out_dir, "ceiling_matte", base_rgb=(32, 32, 38),
                                    rough_base=0.90, grime=0.26, size=512, seed=51)
    tex_gen.gen_metal(out_dir, "metal_dark_steel", base_rgb=(32, 34, 40), metallic=0.62,
                      rough_base=0.52, brushed=False, size=512, seed=61)
    tex_gen.gen_metal(out_dir, "metal_duct_galv", base_rgb=(42, 46, 54), metallic=0.52,
                      rough_base=0.68, brushed=True, size=512, seed=63)
    tex_gen.gen_metal(out_dir, "metal_brushed_steel", base_rgb=(162, 166, 174), metallic=0.90,
                      rough_base=0.30, brushed=True, size=512, seed=65)
    tex_gen.gen_metal(out_dir, "metal_chrome", base_rgb=(218, 222, 230), metallic=0.96,
                      rough_base=0.14, brushed=False, size=512, seed=67)
    tex_gen.gen_fabric(out_dir, "rubber_mat", base_rgb=(28, 30, 34), rough_base=0.94, size=256, seed=81)

    # Upholstery & housings
    tex_gen.gen_leather(out_dir, "vinyl_red", base_rgb=(148, 24, 30), tufted=False,
                        rough_base=0.32, size=512, seed=71)
    tex_gen.gen_leather(out_dir, "vinyl_dark", base_rgb=(30, 32, 38), tufted=False,
                        rough_base=0.36, size=256, seed=73)
    tex_gen.gen_plaster_or_concrete(out_dir, "candy_white_shell", base_rgb=(228, 226, 220),
                                    rough_base=0.22, grime=0.05, size=512, seed=75)
    tex_gen.gen_plaster_or_concrete(out_dir, "laminate_tintable", base_rgb=(220, 220, 224),
                                    rough_base=0.46, grime=0.08, size=256, seed=77)
    tex_gen.gen_fabric(out_dir, "plush_fabric", base_rgb=(236, 234, 232), rough_base=0.86, size=256, seed=79)

    # Arcade cabinet side-art decals & control panel
    _gen_arcade_side_art(out_dir, "cab_side_art_blue", (26, 98, 158), (208, 48, 44), (236, 182, 46), (40, 200, 230),
                         "MADI", size=512, seed=101)
    _gen_arcade_side_art(out_dir, "cab_side_art_navy", (22, 42, 98), (222, 58, 162), (48, 210, 240), (242, 188, 56),
                         "NOVA", size=512, seed=103)
    _gen_arcade_side_art(out_dir, "cab_side_art_amber", (202, 134, 28), (186, 36, 42), (32, 54, 118), (246, 220, 112),
                         "FURY", size=512, seed=105)
    _gen_arcade_side_art(out_dir, "cab_side_art_dark", (22, 24, 30), (212, 46, 44), (236, 174, 46), (48, 204, 234),
                         "APEX", size=512, seed=107)
    _gen_control_deck_art(out_dir, "control_deck_art", size=512, seed=203)

    # Pastel claw machine housings
    _gen_claw_housing(out_dir, "claw_pastel_pink", (232, 134, 176),
                      [(250, 214, 122), (154, 218, 244), (246, 186, 216)], size=512, seed=211)
    _gen_claw_housing(out_dir, "claw_pastel_cyan", (122, 208, 216),
                      [(250, 218, 126), (242, 158, 202), (186, 242, 234)], size=512, seed=213)

    # Framed retro posters
    _gen_retro_poster(out_dir, "poster_01", variant=0, size=384)
    _gen_retro_poster(out_dir, "poster_02", variant=1, size=384)
    _gen_retro_poster(out_dir, "poster_03", variant=2, size=384)

    # Emissive displays & signs
    _gen_sign_retro_arcade(os.path.join(out_dir, "sign_retro_arcade.png"))
    _gen_rich_crt_screen(os.path.join(out_dir, "crt_01.png"), variant=0, size=512)
    _gen_rich_crt_screen(os.path.join(out_dir, "crt_02.png"), variant=1, size=512)
    _gen_rich_crt_screen(os.path.join(out_dir, "crt_03.png"), variant=2, size=512)

    _gen_marquee_header(os.path.join(out_dir, "marquee_01.png"), "CYBER X",
                        (34, 16, 78), (186, 36, 142), (255, 228, 92), (48, 220, 255))
    _gen_marquee_header(os.path.join(out_dir, "marquee_02.png"), "STAR BLAST",
                        (14, 34, 88), (32, 142, 202), (255, 216, 82), (255, 68, 168))
    _gen_marquee_header(os.path.join(out_dir, "marquee_03.png"), "NEON FURY",
                        (68, 14, 42), (212, 78, 24), (255, 238, 142), (255, 174, 48))

    _gen_marquee_header(os.path.join(out_dir, "claw_header_pink.png"), "UFO CATCHER",
                        (204, 62, 134), (242, 146, 108), (255, 250, 224), (168, 28, 106))
    _gen_marquee_header(os.path.join(out_dir, "claw_header_cyan.png"), "PLUSH UFO",
                        (38, 152, 186), (116, 206, 184), (255, 250, 224), (24, 118, 156))
    _gen_token_led(os.path.join(out_dir, "token_led.png"))
    print(f"[TEX_GEN] Retro Arcade textures generated in {out_dir}")


if "--gen-textures" in sys.argv:
    generate_all_textures(TEX_DIR)
    sys.exit(0)


# =============================================================================
# PART 2 — BLENDER 5.3 SCENE CONSTRUCTION & EXPORT
# =============================================================================

subprocess.run([os.environ.get("SHOP_PYTHON", "python3"), os.path.abspath(__file__), "--gen-textures"], check=True)

import bpy
import bmesh
from mathutils import Matrix, Vector
import blender_kit as bk


# -----------------------------------------------------------------------------
# Custom Geometry Helpers (glTF meters: X right, Y up, Z street / -Z interior)
# -----------------------------------------------------------------------------

def add_display_quad(name: str, center, width: float, height: float, mat, parent=None,
                     rot_y: float = 0.0, tilt_x: float = 0.0, thickness: float = 0.012):
    """Guaranteed un-mirrored, right-side-up UV [0..1] display panel facing local +Z,
    optionally tilted backward (positive tilt_x tilts top away into -Z) and rotated by rot_y."""
    bm = bmesh.new()
    hw, hh, ht = width * 0.5, height * 0.5, thickness * 0.5
    v0 = bm.verts.new((-hw, -ht, -hh))
    v1 = bm.verts.new((hw, -ht, -hh))
    v2 = bm.verts.new((hw, -ht, hh))
    v3 = bm.verts.new((-hw, -ht, hh))
    v4 = bm.verts.new((-hw, ht, -hh))
    v5 = bm.verts.new((hw, ht, -hh))
    v6 = bm.verts.new((hw, ht, hh))
    v7 = bm.verts.new((-hw, ht, hh))

    f_front = bm.faces.new((v0, v1, v2, v3))
    f_back = bm.faces.new((v5, v4, v7, v6))
    f_top = bm.faces.new((v3, v2, v6, v7))
    f_bot = bm.faces.new((v4, v5, v1, v0))
    f_left = bm.faces.new((v4, v0, v3, v7))
    f_right = bm.faces.new((v1, v5, v6, v2))

    uv_layer = bm.loops.layers.uv.verify()
    for loop, uv in zip(f_front.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        loop[uv_layer].uv = uv
    for f in (f_back, f_top, f_bot, f_left, f_right):
        for loop, uv in zip(f.loops, [(0.02, 0.02), (0.08, 0.02), (0.08, 0.08), (0.02, 0.08)]):
            loop[uv_layer].uv = uv

    # tilt_x > 0 tilts top backward (-Z_gltf = +Y_blender) -> negative rotation around Blender X
    mat_r = Matrix.Rotation(rot_y, 4, "Z") @ Matrix.Rotation(-tilt_x, 4, "X")
    bmesh.ops.transform(bm, matrix=mat_r, verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=False, recalc_uvs=False)


def add_single_sided_glass_pane(name: str, center, width: float, height: float, mat,
                                parent=None, rot_y: float = 0.0):
    """Single-sided glass quad facing local +Z (rotated by rot_y). Zero double-wall milky overlap."""
    bm = bmesh.new()
    hw, hh = width * 0.5, height * 0.5
    v0 = bm.verts.new((-hw, 0.0, -hh))
    v1 = bm.verts.new((hw, 0.0, -hh))
    v2 = bm.verts.new((hw, 0.0, hh))
    v3 = bm.verts.new((-hw, 0.0, hh))
    f = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.verify()
    for loop, uv in zip(f.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        loop[uv_layer].uv = uv
    if rot_y:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def add_sphere(name: str, center, radius: float, mat, parent=None, segs: int = 12, rings: int = 8,
               scale_xyz=(1.0, 1.0, 1.0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if scale_xyz != (1.0, 1.0, 1.0):
        bmesh.ops.scale(bm, vec=(scale_xyz[0], scale_xyz[2], scale_xyz[1]), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=True, uv_scale=2.0)


def add_torus_ring(name: str, center, major_r: float, minor_r: float, mat, parent=None,
                   major_segs: int = 24, minor_segs: int = 10, plane: str = "XZ"):
    """Closed tubular ring (chrome stool foot-rings, neon circles)."""
    bm = bmesh.new()
    rings = []
    for i in range(major_segs):
        theta = 2.0 * math.pi * i / major_segs
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_segs):
            phi = 2.0 * math.pi * j / minor_segs
            cp, sp = math.cos(phi), math.sin(phi)
            r = major_r + minor_r * cp
            if plane == "XZ":
                pt = (r * ct, r * st, minor_r * sp)
            elif plane == "XY":
                pt = (r * ct, minor_r * sp, r * st)
            else:
                pt = (minor_r * sp, r * ct, r * st)
            ring.append(bm.verts.new(pt))
        rings.append(ring)
    for i in range(major_segs):
        r0 = rings[i]
        r1 = rings[(i + 1) % major_segs]
        for j in range(minor_segs):
            nj = (j + 1) % minor_segs
            bm.faces.new((r0[j], r1[j], r1[nj], r0[nj]))
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=True, uv_scale=3.0)


def add_tube_segment(name: str, p0, p1, radius: float, mat, parent=None, segs: int = 10):
    """3D cylindrical tube/rod between two glTF points p0 and p1."""
    v0 = bk.to_b(*p0)
    v1 = bk.to_b(*p1)
    delta = v1 - v0
    length = delta.length
    if length < 1e-4:
        return None
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs,
                          radius1=radius, radius2=radius, depth=length)
    z_axis = Vector((0.0, 0.0, 1.0))
    quat = z_axis.rotation_difference(delta.normalized())
    bmesh.ops.transform(bm, matrix=quat.to_matrix().to_4x4(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(v0 + v1) * 0.5, verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=True, uv_scale=2.0)


def add_extruded_side_fit01(name: str, pts_2d: list[tuple[float, float]], thickness: float, center,
                            mat, parent=None, rot_y: float = 0.0, bevel: float = 0.005):
    """Extrude a YZ silhouette panel with un-mirrored [0..1] UVs on BOTH +X and -X outer side faces
    so side-panel arcade artwork & lettering NEVER reads backwards on either side."""
    bm = bmesh.new()
    verts = [bm.verts.new((-thickness * 0.5, -a, b)) for (a, b) in pts_2d]
    face = bm.faces.new(verts)
    res = bmesh.ops.extrude_face_region(bm, geom=[face])
    ext_verts = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=Vector((thickness, 0.0, 0.0)), verts=ext_verts)
    if bevel > 0.0005:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # Custom un-mirrored fit_01 UVs in local space (handles both +X and -X broad faces cleanly!)
    uv_layer = bm.loops.layers.uv.verify()
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    minz, maxz = min(zs), max(zs)
    dx = max(maxx - minx, 1e-4)
    dy = max(maxy - miny, 1e-4)
    dz = max(maxz - minz, 1e-4)
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if ax >= ay and ax >= az:
                # Looking at +X face: viewer's left is -Y_blender (+Z_gltf = miny), right is +Y_blender (maxy)
                # Looking at -X face: viewer's left is +Y_blender (maxy), right is -Y_blender (miny)
                u_raw = (co.y - miny) / dy
                u = u_raw if n.x >= 0.0 else (1.0 - u_raw)
                v = (co.z - minz) / dz
            elif ay >= az:
                u = (co.x - minx) / dx
                v = (co.z - minz) / dz
            else:
                u = (co.x - minx) / dx
                v = (co.y - miny) / dy
            loop[uv_layer].uv = (u, v)

    if rot_y:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=False, recalc_uvs=False)


def local_to_world_gltf(origin, rot_y: float, lx: float, ly: float, lz: float):
    """Transform a local glTF offset (lx, ly, lz) rotated around +Y by rot_y to world glTF."""
    c, s = math.cos(rot_y), math.sin(rot_y)
    wx = origin[0] + lx * c + lz * s
    wy = origin[1] + ly
    wz = origin[2] - lx * s + lz * c
    return (wx, wy, wz)


# -----------------------------------------------------------------------------
# Hero Prop Builders
# -----------------------------------------------------------------------------

def build_upright_arcade_cabinet(
    name: str,
    origin: tuple[float, float, float],
    rot_y: float,
    mat_side_art,
    mat_trim_edge,
    mat_crt,
    mat_marquee,
    mats: dict,
    parent=None,
):
    """Sculpted classic 1980s upright arcade cabinet with genuine 14-pt S-curve side silhouettes,
    colored T-molding trim, 100% unobstructed deeply recessed angled CRT screen, backlit marquee,
    sloped control deck with joysticks & buttons, and glowing red coin slots."""
    parts = []
    w = 0.70
    side_t = 0.030
    inner_w = w - side_t * 2.0

    # Sleek classic 1980s upright S-curve side profile (Z_gltf, Y_gltf):
    # Total depth = 0.76m (-0.36 back to +0.40 control deck jut), height = 1.76m
    side_pts = [
        (-0.36, 0.00),
        (0.29, 0.00),
        (0.29, 0.73),
        (0.41, 0.79),
        (0.42, 0.88),
        (0.28, 0.94),
        (0.18, 1.06),
        (0.16, 1.32),
        (0.22, 1.44),
        (0.35, 1.51),
        (0.35, 1.71),
        (0.26, 1.77),
        (-0.28, 1.77),
        (-0.36, 1.69),
    ]

    # Left & right sculpted S-curve side panels (un-mirrored artwork on both sides!)
    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        lx = sgn * (w * 0.5 - side_t * 0.5)
        pos = local_to_world_gltf(origin, rot_y, lx, 0.0, 0.0)
        parts.append(add_extruded_side_fit01(
            f"{name}_side_{tag}", side_pts, side_t, pos, mat_side_art, parent=parent, rot_y=rot_y, bevel=0.004
        ))
        # Colored T-molding rubber trim along front S-curve profile
        front_edge = side_pts[1:12]
        for k in range(len(front_edge) - 1):
            z0, y0 = front_edge[k]
            z1, y1 = front_edge[k + 1]
            p0 = local_to_world_gltf(origin, rot_y, lx, y0, z0 + 0.004)
            p1 = local_to_world_gltf(origin, rot_y, lx, y1, z1 + 0.004)
            parts.append(add_tube_segment(f"{name}_tmold_{tag}_{k}", p0, p1, 0.011, mat_trim_edge, parent=parent, segs=8))

    mat_body = mats["cab_black"]
    # Back structural panel
    parts.append(bk.add_box(f"{name}_back", local_to_world_gltf(origin, rot_y, 0.0, 0.87, -0.335),
                            (inner_w, 1.74, 0.05), mat_body, parent=parent, rot_y=rot_y))
    # Lower front kickplate box
    parts.append(bk.add_box(f"{name}_lower", local_to_world_gltf(origin, rot_y, 0.0, 0.39, -0.025),
                            (inner_w, 0.78, 0.61), mat_body, parent=parent, rot_y=rot_y, bevel=0.005))
    # Upper roof & marquee box
    parts.append(bk.add_box(f"{name}_top", local_to_world_gltf(origin, rot_y, 0.0, 1.72, -0.03),
                            (inner_w, 0.08, 0.62), mat_body, parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{name}_marquee_box", local_to_world_gltf(origin, rot_y, 0.0, 1.60, 0.14),
                            (inner_w, 0.22, 0.36), mat_body, parent=parent, rot_y=rot_y))
    # Under-marquee speaker soffit + twin recessed circular speaker grilles
    parts.append(bk.add_box(f"{name}_speaker_panel", local_to_world_gltf(origin, rot_y, 0.0, 1.46, 0.22),
                            (inner_w, 0.045, 0.22), mat_body, parent=parent, rot_y=rot_y, rot_x=0.22))
    for sx in (-0.16, 0.16):
        parts.append(bk.add_cylinder(f"{name}_spk_{int(sx*100)}",
                                     local_to_world_gltf(origin, rot_y, sx, 1.445, 0.23),
                                     0.052, 0.052, 0.016, mats["metal_dark"], parent=parent, segs=16, axis="Y"))

    # Glowing backlit marquee header
    parts.append(add_display_quad(f"{name}_marquee", local_to_world_gltf(origin, rot_y, 0.0, 1.61, 0.326),
                                  inner_w - 0.02, 0.185, mat_marquee, parent=parent, rot_y=rot_y, tilt_x=-0.08))
    for my in (1.515, 1.705):
        parts.append(bk.add_box(f"{name}_mq_bar_{int(my*100)}", local_to_world_gltf(origin, rot_y, 0.0, my, 0.336),
                                (inner_w, 0.016, 0.018), mats["metal_dark"], parent=parent, rot_y=rot_y))

    # Recessed backward-tilted CRT monitor: rear backing STRICTLY behind tilted screen (0% z-clipping!)
    # Tilted 20 deg (0.35 rad) backward: screen center at (0, 1.21, 0.186), height 0.44m -> 100% unobstructed!
    tilt = 0.35
    parts.append(bk.add_box(f"{name}_crt_rear_wall", local_to_world_gltf(origin, rot_y, 0.0, 1.21, -0.14),
                            (inner_w, 0.56, 0.34), mat_body, parent=parent, rot_y=rot_y))
    # Dark tilted monitor shroud strictly behind the glowing CRT display
    parts.append(bk.add_box(f"{name}_crt_shroud", local_to_world_gltf(origin, rot_y, 0.0, 1.21, 0.146),
                            (inner_w - 0.006, 0.52, 0.034), mat_body, parent=parent,
                            rot_y=rot_y, rot_x=-tilt, bevel=0.006))
    # Subtle 4-bar matte-black recessed CRT bezel frame around the glowing screen
    for btag, by_off, bz_off, bsz in (
        ("top", 0.232 * math.cos(tilt), -0.232 * math.sin(tilt), (0.58, 0.034, 0.028)),
        ("bot", -0.232 * math.cos(tilt), 0.232 * math.sin(tilt), (0.58, 0.034, 0.028)),
    ):
        parts.append(bk.add_box(f"{name}_bezel_{btag}",
                                local_to_world_gltf(origin, rot_y, 0.0, 1.21 + by_off, 0.184 + bz_off),
                                bsz, mats["metal_dark"], parent=parent, rot_y=rot_y, rot_x=-tilt, bevel=0.004))
    for btag, bx_off in (("l", -0.278), ("r", 0.278)):
        parts.append(bk.add_box(f"{name}_bezel_{btag}",
                                local_to_world_gltf(origin, rot_y, bx_off, 1.21, 0.184),
                                (0.034, 0.49, 0.028), mats["metal_dark"], parent=parent, rot_y=rot_y, rot_x=-tilt, bevel=0.004))
    # Glowing 4:3 pixel-art CRT display sitting cleanly proud inside the bezel (100% unobstructed!)
    parts.append(add_display_quad(f"{name}_crt_screen", local_to_world_gltf(origin, rot_y, 0.0, 1.21, 0.188),
                                  0.525, 0.435, mat_crt, parent=parent, rot_y=rot_y, tilt_x=tilt, thickness=0.014))

    # Sloped control panel deck with graphic overlay + 2 joysticks + 8 colorful buttons
    parts.append(bk.add_box(f"{name}_deck_base", local_to_world_gltf(origin, rot_y, 0.0, 0.835, 0.295),
                            (inner_w, 0.105, 0.26), mat_body, parent=parent, rot_y=rot_y, bevel=0.007))
    parts.append(bk.add_box(f"{name}_deck_art", local_to_world_gltf(origin, rot_y, 0.0, 0.892, 0.302),
                            (inner_w - 0.012, 0.014, 0.22), mats["control_deck"], parent=parent,
                            rot_y=rot_y, rot_x=0.14, fit_01=True))

    btn_mats = [mats["btn_red"], mats["btn_yellow"], mats["btn_cyan"], mats["btn_white"], mats["btn_magenta"]]
    for p_idx, px in enumerate((-0.19, 0.06)):
        parts.append(bk.add_cylinder(f"{name}_joy_base_{p_idx}", local_to_world_gltf(origin, rot_y, px, 0.900, 0.315),
                                     0.025, 0.025, 0.008, mats["metal_dark"], parent=parent, segs=12))
        parts.append(bk.add_cylinder(f"{name}_joy_shaft_{p_idx}", local_to_world_gltf(origin, rot_y, px, 0.936, 0.315),
                                     0.006, 0.006, 0.066, mats["chrome"], parent=parent, segs=10))
        parts.append(add_sphere(f"{name}_joy_ball_{p_idx}", local_to_world_gltf(origin, rot_y, px, 0.975, 0.315),
                                0.019, mats["btn_red"], parent=parent, segs=12, rings=8))
        for b_idx, (bx, bz) in enumerate(((0.072, 0.330), (0.114, 0.320), (0.078, 0.288), (0.120, 0.280))):
            parts.append(bk.add_cylinder(f"{name}_btn_{p_idx}_{b_idx}",
                                         local_to_world_gltf(origin, rot_y, px + bx, 0.906, bz),
                                         0.014, 0.012, 0.016, btn_mats[(p_idx * 2 + b_idx) % len(btn_mats)],
                                         parent=parent, segs=10))

    # Brushed metal coin door + 2 glowing red coin slots + return chutes
    parts.append(bk.add_box(f"{name}_coin_door", local_to_world_gltf(origin, rot_y, 0.0, 0.48, 0.282),
                            (0.30, 0.34, 0.026), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
    for cx in (-0.062, 0.062):
        parts.append(bk.add_box(f"{name}_coin_bezel_{int(cx*100)}", local_to_world_gltf(origin, rot_y, cx, 0.545, 0.298),
                                (0.052, 0.066, 0.010), mats["brushed_steel"], parent=parent, rot_y=rot_y))
        parts.append(bk.add_box(f"{name}_coin_glow_{int(cx*100)}", local_to_world_gltf(origin, rot_y, cx, 0.545, 0.304),
                                (0.030, 0.042, 0.007), mats["emissive_coin_slot"], parent=parent, rot_y=rot_y))
        parts.append(bk.add_box(f"{name}_coin_ret_{int(cx*100)}", local_to_world_gltf(origin, rot_y, cx, 0.39, 0.296),
                                (0.054, 0.060, 0.014), mats["cab_black"], parent=parent, rot_y=rot_y))

    return bk.join_objects_into(name, parts, parent=parent)


def build_arcade_stool(name: str, center_xz: tuple[float, float], mats: dict, parent=None):
    """Standalone chrome-and-red padded round arcade stool (seat top STRICTLY at Y = 0.58m)."""
    cx, cz = center_xz
    parts = []
    cushion_profile = [
        (0.155, 0.475),
        (0.184, 0.486),
        (0.188, 0.515),
        (0.180, 0.525),
        (0.190, 0.542),
        (0.188, 0.566),
        (0.168, 0.578),
        (0.110, 0.580),
        (0.002, 0.580),
    ]
    parts.append(bk.add_lathe(f"{name}_cushion", (cx, 0.0, cz), cushion_profile,
                              mats["vinyl_red"], parent=parent, segs=24, smooth=True))
    parts.append(bk.add_cylinder(f"{name}_pan", (cx, 0.468, cz), 0.145, 0.155, 0.022,
                                 mats["chrome"], parent=parent, segs=20))
    for k in range(4):
        ang = math.radians(45 + k * 90)
        ca, sa = math.cos(ang), math.sin(ang)
        top_p = (cx + 0.115 * ca, 0.470, cz + 0.115 * sa)
        bot_p = (cx + 0.195 * ca, 0.012, cz + 0.195 * sa)
        parts.append(add_tube_segment(f"{name}_leg_{k}", top_p, bot_p, 0.012, mats["chrome"], parent=parent, segs=10))
        parts.append(bk.add_cylinder(f"{name}_foot_{k}", (bot_p[0], 0.009, bot_p[2]),
                                     0.015, 0.013, 0.018, mats["cab_black"], parent=parent, segs=10))
    parts.append(add_torus_ring(f"{name}_ring_lo", (cx, 0.175, cz), 0.185, 0.0095, mats["chrome"], parent=parent))
    parts.append(add_torus_ring(f"{name}_ring_hi", (cx, 0.315, cz), 0.152, 0.0085, mats["chrome"], parent=parent))
    return bk.join_objects_into(name, parts, parent=parent)


def build_claw_machine(
    name: str,
    origin: tuple[float, float, float],
    rot_y: float,
    mat_housing,
    mat_header,
    mat_corner_led,
    mats: dict,
    seed: int = 1,
    parent=None,
):
    """Pastel UFO claw catcher machine with transparent single-sided upper showcase glass,
    glowing vertical LED corner strips, overhead gantry + coiled white cords + 3-prong claw,
    lush 48-plush colorful sphere pile, backlit header, and joystick control box."""
    parts = []
    w, d, h = 0.88, 0.84, 2.04
    base_h = 0.88
    glass_bot = base_h
    glass_top = 1.82

    for sx in (-0.34, 0.34):
        for sz in (-0.32, 0.32):
            parts.append(bk.add_cylinder(f"{name}_wheel_{int(sx*10)}_{int(sz*10)}",
                                         local_to_world_gltf(origin, rot_y, sx, 0.022, sz),
                                         0.022, 0.022, 0.024, mats["cab_black"], parent=parent, segs=10, axis="X"))

    # Lower solid pastel painted metal cabinet body
    parts.append(bk.add_box(f"{name}_base", local_to_world_gltf(origin, rot_y, 0.0, 0.462, 0.0),
                            (w, base_h - 0.045, d), mat_housing, parent=parent, rot_y=rot_y, bevel=0.012))
    # Interior bright white plush floor deck at Y = 0.885
    parts.append(bk.add_box(f"{name}_plush_floor", local_to_world_gltf(origin, rot_y, 0.0, 0.885, 0.0),
                            (w - 0.08, 0.02, d - 0.08), mats["candy_white"], parent=parent, rot_y=rot_y))
    # Recessed prize drop chute door on lower left front
    parts.append(bk.add_box(f"{name}_chute_frame", local_to_world_gltf(origin, rot_y, -0.22, 0.30, d * 0.5 + 0.005),
                            (0.28, 0.34, 0.024), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(bk.add_box(f"{name}_chute_flap", local_to_world_gltf(origin, rot_y, -0.22, 0.30, d * 0.5 + 0.015),
                            (0.23, 0.28, 0.012), mats["brushed_steel"], parent=parent, rot_y=rot_y))

    # Projecting front control box with joystick, glowing button & dual chrome coin slots
    parts.append(bk.add_box(f"{name}_ctrl_box", local_to_world_gltf(origin, rot_y, 0.06, 0.72, d * 0.5 + 0.095),
                            (0.42, 0.26, 0.19), mat_housing, parent=parent, rot_y=rot_y, bevel=0.010))
    parts.append(bk.add_cylinder(f"{name}_joy_s", local_to_world_gltf(origin, rot_y, -0.05, 0.875, d * 0.5 + 0.115),
                                 0.006, 0.006, 0.055, mats["chrome"], parent=parent, segs=8))
    parts.append(add_sphere(f"{name}_joy_b", local_to_world_gltf(origin, rot_y, -0.05, 0.908, d * 0.5 + 0.115),
                            0.019, mats["btn_white"], parent=parent, segs=10, rings=8))
    parts.append(bk.add_cylinder(f"{name}_drop_btn", local_to_world_gltf(origin, rot_y, 0.10, 0.858, d * 0.5 + 0.115),
                                 0.026, 0.024, 0.018, mat_corner_led, parent=parent, segs=12))
    for cx in (-0.07, 0.07):
        parts.append(bk.add_box(f"{name}_coin_{int(cx*100)}", local_to_world_gltf(origin, rot_y, 0.06 + cx, 0.72, d * 0.5 + 0.192),
                                (0.065, 0.10, 0.014), mats["brushed_steel"], parent=parent, rot_y=rot_y))

    # 4 corner vertical showcase frame posts + vivid glowing front LED corner rails
    post_w = 0.055
    glass_h = glass_top - glass_bot
    glass_cy = (glass_bot + glass_top) * 0.5
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            px = sx * (w * 0.5 - post_w * 0.5)
            pz = sz * (d * 0.5 - post_w * 0.5)
            parts.append(bk.add_box(f"{name}_post_{int(sx)}_{int(sz)}",
                                    local_to_world_gltf(origin, rot_y, px, glass_cy, pz),
                                    (post_w, glass_h, post_w), mat_housing, parent=parent, rot_y=rot_y, bevel=0.006))
        parts.append(bk.add_box(f"{name}_led_edge_{int(sx)}",
                                local_to_world_gltf(origin, rot_y, sx * (w * 0.5 - 0.004), 1.04, d * 0.5 - 0.004),
                                (0.024, 1.94, 0.024), mat_corner_led, parent=parent, rot_y=rot_y))

    # Solid back wall inside display cabinet + bright interior LED ceiling light
    parts.append(bk.add_box(f"{name}_back_wall", local_to_world_gltf(origin, rot_y, 0.0, glass_cy, -d * 0.5 + 0.025),
                            (w - 0.06, glass_h, 0.04), mat_housing, parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{name}_top_light", local_to_world_gltf(origin, rot_y, 0.0, glass_top - 0.015, 0.0),
                            (w - 0.14, 0.02, d - 0.14), mats["emissive_claw_interior"], parent=parent, rot_y=rot_y))

    # Top backlit marquee canopy header (Y = 1.82 .. 2.04)
    parts.append(bk.add_box(f"{name}_header_box", local_to_world_gltf(origin, rot_y, 0.0, 1.93, 0.0),
                            (w, 0.22, d), mat_housing, parent=parent, rot_y=rot_y, bevel=0.010))
    parts.append(add_display_quad(f"{name}_header_front", local_to_world_gltf(origin, rot_y, 0.0, 1.93, d * 0.5 + 0.008),
                                  w - 0.08, 0.165, mat_header, parent=parent, rot_y=rot_y))
    parts.append(add_display_quad(f"{name}_header_sideL", local_to_world_gltf(origin, rot_y, -w * 0.5 - 0.008, 1.93, 0.0),
                                  d - 0.08, 0.165, mat_header, parent=parent, rot_y=rot_y - math.pi * 0.5))
    parts.append(add_display_quad(f"{name}_header_sideR", local_to_world_gltf(origin, rot_y, w * 0.5 + 0.008, 1.93, 0.0),
                                  d - 0.08, 0.165, mat_header, parent=parent, rot_y=rot_y + math.pi * 0.5))

    # Overhead gantry steel rails + pastel carriage + looping white cables + 3-prong chrome claw
    for gz in (-0.28, 0.28):
        parts.append(bk.add_cylinder(f"{name}_rail_x_{int(gz*100)}",
                                     local_to_world_gltf(origin, rot_y, 0.0, 1.76, gz),
                                     0.010, 0.010, w - 0.12, mats["chrome"], parent=parent, segs=8,
                                     axis="X" if abs(math.cos(rot_y)) > 0.5 else "Z"))
    parts.append(bk.add_box(f"{name}_gantry_car", local_to_world_gltf(origin, rot_y, 0.04, 1.72, 0.06),
                            (0.14, 0.09, 0.14), mat_housing, parent=parent, rot_y=rot_y, bevel=0.008))
    # Subtle sagging gantry power cord arcs (signature detail from ref 04!)
    for c_i, (x0, x1) in enumerate(((-0.34, -0.02), (0.08, 0.34))):
        xm = (x0 + x1) * 0.5
        p_a = local_to_world_gltf(origin, rot_y, x0, 1.74, -0.18)
        p_m = local_to_world_gltf(origin, rot_y, xm, 1.56, -0.18)
        p_b = local_to_world_gltf(origin, rot_y, x1, 1.74, -0.18)
        parts.append(add_tube_segment(f"{name}_cord_a_{c_i}", p_a, p_m, 0.006, mats["candy_white"], parent=parent, segs=6))
        parts.append(add_tube_segment(f"{name}_cord_b_{c_i}", p_m, p_b, 0.006, mats["candy_white"], parent=parent, segs=6))

    claw_cx, claw_cz = 0.04, 0.06
    parts.append(add_tube_segment(f"{name}_claw_cord",
                                  local_to_world_gltf(origin, rot_y, claw_cx, 1.68, claw_cz),
                                  local_to_world_gltf(origin, rot_y, claw_cx, 1.56, claw_cz),
                                  0.010, mats["chrome"], parent=parent, segs=8))
    parts.append(bk.add_cylinder(f"{name}_claw_hub", local_to_world_gltf(origin, rot_y, claw_cx, 1.54, claw_cz),
                                 0.022, 0.026, 0.045, mats["chrome"], parent=parent, segs=12))
    for p_i in range(3):
        ang = math.radians(p_i * 120 + 25)
        ca, sa = math.cos(ang), math.sin(ang)
        p_top = local_to_world_gltf(origin, rot_y, claw_cx + 0.018 * ca, 1.52, claw_cz + 0.018 * sa)
        p_mid = local_to_world_gltf(origin, rot_y, claw_cx + 0.076 * ca, 1.44, claw_cz + 0.076 * sa)
        p_tip = local_to_world_gltf(origin, rot_y, claw_cx + 0.050 * ca, 1.36, claw_cz + 0.050 * sa)
        parts.append(add_tube_segment(f"{name}_prong_u_{p_i}", p_top, p_mid, 0.006, mats["chrome"], parent=parent, segs=8))
        parts.append(add_tube_segment(f"{name}_prong_l_{p_i}", p_mid, p_tip, 0.005, mats["chrome"], parent=parent, segs=8))

    # Lush 48-plush pastel sphere mound piled solidly from Y=0.95 up to Y=1.30!
    plush_mats = [mats["plush_pink"], mats["plush_yellow"], mats["plush_cyan"],
                  mats["plush_lavender"], mats["plush_mint"], mats["plush_peach"]]
    rng = random.Random(900 + seed * 37)
    parts.append(bk.add_box(f"{name}_chute_div", local_to_world_gltf(origin, rot_y, -0.09, 1.04, 0.22),
                            (0.016, 0.30, 0.30), mats["candy_white"], parent=parent, rot_y=rot_y))
    plush_idx = 0
    for layer, (ly, n_balls, spread) in enumerate(((0.955, 20, 0.33), (1.075, 16, 0.30), (1.195, 12, 0.25))):
        for k in range(n_balls):
            # Stratified grid + jitter so pile fills entire bottom evenly without gaps!
            ang = 2.0 * math.pi * (k / n_balls) + rng.uniform(-0.25, 0.25)
            rad = math.sqrt((k + 0.5) / n_balls) * spread
            px = rad * math.cos(ang) + rng.uniform(-0.04, 0.04)
            pz = rad * math.sin(ang) + rng.uniform(-0.04, 0.04)
            px = max(-0.33, min(0.33, px))
            pz = max(-0.31, min(0.31, pz))
            if px < -0.10 and pz > 0.12:
                px += 0.24
            r = rng.uniform(0.072, 0.098)
            p_pos = local_to_world_gltf(origin, rot_y, px, ly + rng.uniform(-0.015, 0.025), pz)
            parts.append(add_sphere(f"{name}_plush_{plush_idx}", p_pos, r,
                                    plush_mats[(plush_idx + seed) % len(plush_mats)],
                                    parent=parent, segs=10, rings=7,
                                    scale_xyz=(1.0, rng.uniform(0.90, 1.08), 1.0)))
            plush_idx += 1

    # Single-sided transparent display showcase glass
    glass_w = w - post_w * 2.0
    glass_d = d - post_w * 2.0
    add_single_sided_glass_pane(f"{name}_glass_front",
                                local_to_world_gltf(origin, rot_y, 0.0, glass_cy, d * 0.5 - 0.012),
                                glass_w, glass_h - 0.04, mats["glass_claw"], parent=parent, rot_y=rot_y)
    add_single_sided_glass_pane(f"{name}_glass_sideL",
                                local_to_world_gltf(origin, rot_y, -w * 0.5 + 0.012, glass_cy, 0.0),
                                glass_d, glass_h - 0.04, mats["glass_claw"], parent=parent, rot_y=rot_y - math.pi * 0.5)
    add_single_sided_glass_pane(f"{name}_glass_sideR",
                                local_to_world_gltf(origin, rot_y, w * 0.5 - 0.012, glass_cy, 0.0),
                                glass_d, glass_h - 0.04, mats["glass_claw"], parent=parent, rot_y=rot_y + math.pi * 0.5)

    return bk.join_objects_into(name, parts, parent=parent)


def build_token_machine(name: str, origin: tuple[float, float, float], rot_y: float, mats: dict, parent=None):
    """Brushed stainless-steel token / coin exchange machine with glowing red LED readout."""
    parts = []
    w, d, h = 0.66, 0.58, 1.56
    parts.append(bk.add_box(f"{name}_body", local_to_world_gltf(origin, rot_y, 0.0, h * 0.5, 0.0),
                            (w, h, d), mats["brushed_steel"], parent=parent, rot_y=rot_y, bevel=0.012, uv_scale=2.2))
    parts.append(bk.add_box(f"{name}_fascia", local_to_world_gltf(origin, rot_y, 0.0, 1.18, d * 0.5 - 0.005),
                            (w - 0.08, 0.58, 0.03), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(add_display_quad(f"{name}_led", local_to_world_gltf(origin, rot_y, 0.0, 1.34, d * 0.5 + 0.016),
                                  0.46, 0.16, mats["emissive_token_led"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{name}_bill_acc", local_to_world_gltf(origin, rot_y, -0.11, 1.12, d * 0.5 + 0.018),
                            (0.14, 0.14, 0.025), mats["cab_black"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(bk.add_box(f"{name}_bill_slot", local_to_world_gltf(origin, rot_y, -0.11, 1.14, d * 0.5 + 0.032),
                            (0.085, 0.018, 0.010), mats["emissive_neon_cyan"], parent=parent, rot_y=rot_y))
    for bi, by in enumerate((1.16, 1.10, 1.04)):
        parts.append(bk.add_box(f"{name}_btn_{bi}", local_to_world_gltf(origin, rot_y, 0.12, by, d * 0.5 + 0.018),
                                (0.09, 0.035, 0.016), mats["brushed_steel"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{name}_tray_rec", local_to_world_gltf(origin, rot_y, 0.0, 0.94, d * 0.5 + 0.004),
                            (0.24, 0.10, 0.035), mats["cab_black"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{name}_tray_lip", local_to_world_gltf(origin, rot_y, 0.0, 0.895, d * 0.5 + 0.025),
                            (0.26, 0.024, 0.055), mats["brushed_steel"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(bk.add_box(f"{name}_door_seam", local_to_world_gltf(origin, rot_y, 0.0, 0.42, d * 0.5 + 0.004),
                            (w - 0.10, 0.72, 0.012), mats["brushed_steel"], parent=parent, rot_y=rot_y, bevel=0.006, uv_scale=2.2))
    return bk.join_objects_into(name, parts, parent=parent)


def build_candy_cabinet(
    name: str,
    origin: tuple[float, float, float],
    rot_y: float,
    mat_crt,
    mats: dict,
    parent=None,
):
    """Japanese white fiberglass sit-down CRT candy cabinet (Astro City silhouette)."""
    parts = []
    w = 0.76
    side_pts = [
        (-0.42, 0.00),
        (0.32, 0.00),
        (0.32, 0.58),
        (0.49, 0.64),
        (0.50, 0.74),
        (0.34, 0.78),
        (0.26, 0.96),
        (0.14, 1.32),
        (0.18, 1.48),
        (0.08, 1.56),
        (-0.34, 1.56),
        (-0.42, 1.44),
    ]
    parts.append(bk.add_extruded_profile(
        f"{name}_shell", side_pts, w, local_to_world_gltf(origin, rot_y, 0.0, 0.0, 0.0),
        mats["candy_white"], parent=parent, plane="YZ", rot_y=rot_y, bevel=0.018, smooth=False, uv_scale=0.9
    ))
    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        p0 = local_to_world_gltf(origin, rot_y, sgn * (w * 0.5 + 0.004), 0.72, 0.34)
        p1 = local_to_world_gltf(origin, rot_y, sgn * (w * 0.5 + 0.004), 1.44, 0.12)
        parts.append(add_tube_segment(f"{name}_stripe_{tag}", p0, p1, 0.010, mats["candy_accent_green"], parent=parent, segs=8))

    tilt = 0.42
    parts.append(bk.add_box(f"{name}_bezel", local_to_world_gltf(origin, rot_y, 0.0, 1.04, 0.225),
                            (w - 0.10, 0.54, 0.055), mats["cab_black"], parent=parent,
                            rot_y=rot_y, rot_x=-tilt, bevel=0.012))
    parts.append(add_display_quad(f"{name}_crt", local_to_world_gltf(origin, rot_y, 0.0, 1.04, 0.262),
                                  0.52, 0.42, mat_crt, parent=parent, rot_y=rot_y, tilt_x=tilt, thickness=0.014))

    parts.append(add_display_quad(f"{name}_marquee", local_to_world_gltf(origin, rot_y, 0.0, 1.44, 0.185),
                                  0.46, 0.095, mats["emissive_candy_header"], parent=parent, rot_y=rot_y, tilt_x=0.14))
    for sx in (-0.28, 0.28):
        parts.append(bk.add_box(f"{name}_spk_{int(sx*100)}", local_to_world_gltf(origin, rot_y, sx, 1.44, 0.175),
                                (0.09, 0.075, 0.025), mats["metal_dark"], parent=parent, rot_y=rot_y))

    parts.append(bk.add_box(f"{name}_deck_plate", local_to_world_gltf(origin, rot_y, 0.0, 0.742, 0.39),
                            (w - 0.08, 0.016, 0.21), mats["candy_white"], parent=parent, rot_y=rot_y, bevel=0.005))
    j_cols = [mats["btn_green"], mats["btn_red"]]
    b_cols = [mats["btn_cyan"], mats["btn_yellow"], mats["btn_magenta"], mats["btn_green"]]
    for p_idx, px in enumerate((-0.19, 0.06)):
        parts.append(bk.add_cylinder(f"{name}_js_{p_idx}", local_to_world_gltf(origin, rot_y, px, 0.778, 0.40),
                                     0.006, 0.006, 0.056, mats["chrome"], parent=parent, segs=8))
        parts.append(add_sphere(f"{name}_jb_{p_idx}", local_to_world_gltf(origin, rot_y, px, 0.812, 0.40),
                                0.018, j_cols[p_idx], parent=parent, segs=10, rings=8))
        for bi, (bx, bz) in enumerate(((0.065, 0.415), (0.105, 0.405), (0.072, 0.375), (0.112, 0.368))):
            parts.append(bk.add_cylinder(f"{name}_bt_{p_idx}_{bi}",
                                         local_to_world_gltf(origin, rot_y, px + bx, 0.756, bz),
                                         0.014, 0.013, 0.014, b_cols[bi], parent=parent, segs=10))

    parts.append(bk.add_box(f"{name}_coin", local_to_world_gltf(origin, rot_y, 0.20, 0.48, 0.328),
                            (0.08, 0.12, 0.016), mats["metal_dark"], parent=parent, rot_y=rot_y))
    return bk.join_objects_into(name, parts, parent=parent)


def build_candy_bench(name: str, center_xz: tuple[float, float], rot_y: float, mat_seat, mats: dict, parent=None):
    """Standalone Japanese arcade padded bench (seat top STRICTLY at Y = 0.46m)."""
    cx, cz = center_xz
    parts = []
    bw, bd = 0.48, 0.34
    parts.append(bk.add_box(f"{name}_seat", (cx, 0.4225, cz), (bw, 0.075, bd),
                            mat_seat, parent=parent, rot_y=rot_y, bevel=0.022, bevel_segs=3, smooth=True))
    parts.append(bk.add_box(f"{name}_frame", (cx, 0.375, cz), (bw - 0.06, 0.020, bd - 0.06),
                            mats["chrome"], parent=parent, rot_y=rot_y))
    leg_top_pts = [(-0.18, -0.11), (0.18, -0.11), (0.18, 0.11), (-0.18, 0.11)]
    leg_bot_pts = [(-0.22, -0.15), (0.22, -0.15), (0.22, 0.15), (-0.22, 0.15)]
    for k in range(4):
        p0 = local_to_world_gltf((cx, 0.0, cz), rot_y, leg_top_pts[k][0], 0.380, leg_top_pts[k][1])
        p1 = local_to_world_gltf((cx, 0.0, cz), rot_y, leg_bot_pts[k][0], 0.010, leg_bot_pts[k][1])
        parts.append(add_tube_segment(f"{name}_leg_{k}", p0, p1, 0.011, mats["chrome"], parent=parent, segs=10))
        parts.append(bk.add_cylinder(f"{name}_cap_{k}", (p1[0], 0.008, p1[2]),
                                     0.014, 0.012, 0.016, mats["cab_black"], parent=parent, segs=8))
    for sx in (-0.20, 0.20):
        a = local_to_world_gltf((cx, 0.0, cz), rot_y, sx, 0.14, -0.135)
        b = local_to_world_gltf((cx, 0.0, cz), rot_y, sx, 0.14, 0.135)
        parts.append(add_tube_segment(f"{name}_str_{int(sx*100)}", a, b, 0.008, mats["chrome"], parent=parent, segs=8))
    a = local_to_world_gltf((cx, 0.0, cz), rot_y, -0.20, 0.14, 0.0)
    b = local_to_world_gltf((cx, 0.0, cz), rot_y, 0.20, 0.14, 0.0)
    parts.append(add_tube_segment(f"{name}_str_c", a, b, 0.008, mats["chrome"], parent=parent, segs=8))
    return bk.join_objects_into(name, parts, parent=parent)


def build_tufted_red_bench(name: str, center_xz: tuple[float, float], mats: dict, parent=None):
    """Tufted vertical-channel red vinyl waiting bench against rear wall (seat top STRICTLY at Y = 0.45m)."""
    cx, cz = center_xz
    parts = []
    w, d = 2.08, 0.72
    parts.append(bk.add_box(f"{name}_plinth", (cx, 0.12, cz - 0.03), (w - 0.08, 0.24, d - 0.08),
                            mats["cab_black"], parent=parent))
    parts.append(bk.add_box(f"{name}_seat_base", (cx, 0.345, cz + 0.02), (w, 0.21, d - 0.04),
                            mats["vinyl_red"], parent=parent, bevel=0.038, bevel_segs=3, smooth=True))
    parts.append(bk.add_box(f"{name}_back_frame", (cx, 0.65, cz - d * 0.5 + 0.06), (w, 0.78, 0.12),
                            mats["vinyl_red"], parent=parent, bevel=0.018, smooth=True))
    n_channels = 13
    ch_w = (w - 0.06) / n_channels
    for i in range(n_channels):
        rx = cx - (w - 0.06) * 0.5 + (i + 0.5) * ch_w
        parts.append(bk.add_box(f"{name}_ch_{i}", (rx, 0.74, cz - d * 0.5 + 0.14),
                                (ch_w - 0.006, 0.58, 0.095), mats["vinyl_red"], parent=parent,
                                bevel=0.032, bevel_segs=3, smooth=True))
    parts.append(bk.add_cylinder(f"{name}_piping", (cx, 0.435, cz + d * 0.5 - 0.025),
                                 0.012, 0.012, w - 0.04, mats["vinyl_red"], parent=parent, segs=12, axis="X"))
    return bk.join_objects_into(name, parts, parent=parent)


def build_neon_wall_sculpture(center_x: float, center_y: float, wall_z: float, mats: dict, parent=None):
    """Signature geometric cyan + magenta neon wall sculpture on rear brick wall (ref 01/02/04/06)."""
    z = wall_z + 0.06
    r = 0.019  # crisp vivid glowing glass neon thickness
    parts = []

    # Left half — CYAN triangle + circle + twin horizontal inner bars
    t_bot_l = (center_x - 0.90, center_y - 0.36, z)
    t_bot_r = (center_x - 0.12, center_y - 0.36, z)
    t_top = (center_x - 0.51, center_y + 0.34, z)
    parts.append(add_tube_segment("neon_tri_c1", t_bot_l, t_bot_r, r, mats["emissive_neon_cyan"], parent=parent))
    parts.append(add_tube_segment("neon_tri_c2", t_bot_r, t_top, r, mats["emissive_neon_cyan"], parent=parent))
    parts.append(add_tube_segment("neon_tri_c3", t_top, t_bot_l, r, mats["emissive_neon_cyan"], parent=parent))
    parts.append(add_tube_segment("neon_bar_c1", (center_x - 0.58, center_y - 0.10, z),
                                  (center_x - 0.14, center_y - 0.10, z), r * 0.85, mats["emissive_neon_cyan"], parent=parent))
    parts.append(add_tube_segment("neon_bar_c2", (center_x - 0.46, center_y - 0.22, z),
                                  (center_x - 0.02, center_y - 0.22, z), r * 0.85, mats["emissive_neon_cyan"], parent=parent))
    parts.append(add_torus_ring("neon_circle_c", (center_x - 0.20, center_y + 0.26, z),
                                0.125, r, mats["emissive_neon_cyan"], parent=parent, major_segs=24, minor_segs=8, plane="XY"))

    # Right half — MAGENTA inverted triangle + intersecting Z-lightning bar
    m_top_l = (center_x + 0.06, center_y + 0.34, z)
    m_top_r = (center_x + 0.88, center_y + 0.34, z)
    m_bot = (center_x + 0.47, center_y - 0.36, z)
    parts.append(add_tube_segment("neon_tri_m1", m_top_l, m_top_r, r, mats["emissive_neon_magenta"], parent=parent))
    parts.append(add_tube_segment("neon_tri_m2", m_top_r, m_bot, r, mats["emissive_neon_magenta"], parent=parent))
    parts.append(add_tube_segment("neon_tri_m3", m_bot, m_top_l, r, mats["emissive_neon_magenta"], parent=parent))
    parts.append(add_tube_segment("neon_bar_m1", (center_x + 0.04, center_y + 0.04, z),
                                  (center_x + 0.72, center_y + 0.04, z), r * 0.85, mats["emissive_neon_magenta"], parent=parent))
    parts.append(add_tube_segment("neon_bar_m2", (center_x + 0.24, center_y - 0.14, z),
                                  (center_x + 0.88, center_y - 0.14, z), r * 0.85, mats["emissive_neon_magenta"], parent=parent))
    parts.append(add_tube_segment("neon_diag_m", (center_x + 0.74, center_y + 0.32, z),
                                  (center_x + 0.22, center_y - 0.34, z), r * 0.85, mats["emissive_neon_magenta"], parent=parent))

    for sx, sy in ((-0.82, -0.36), (-0.51, 0.28), (0.12, 0.34), (0.80, 0.34), (0.47, -0.30)):
        parts.append(add_tube_segment(f"neon_peg_{int(sx*100)}",
                                      (center_x + sx, center_y + sy, wall_z),
                                      (center_x + sx, center_y + sy, z),
                                      0.008, mats["metal_dark"], parent=parent, segs=6))
    return bk.join_objects_into("neon_wall_sculpture", parts, parent=parent)


def build_framed_poster(name: str, center, width: float, height: float, rot_y: float,
                        mat_art, mats: dict, parent=None):
    parts = []
    ft = 0.032
    fd = 0.028
    parts.append(bk.add_box(f"{name}_f_top", local_to_world_gltf(center, rot_y, 0.0, height * 0.5, fd * 0.5),
                            (width + ft * 2, ft, fd), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(bk.add_box(f"{name}_f_bot", local_to_world_gltf(center, rot_y, 0.0, -height * 0.5, fd * 0.5),
                            (width + ft * 2, ft, fd), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(bk.add_box(f"{name}_f_l", local_to_world_gltf(center, rot_y, -width * 0.5 - ft * 0.5, 0.0, fd * 0.5),
                            (ft, height, fd), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(bk.add_box(f"{name}_f_r", local_to_world_gltf(center, rot_y, width * 0.5 + ft * 0.5, 0.0, fd * 0.5),
                            (ft, height, fd), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(add_display_quad(f"{name}_art", local_to_world_gltf(center, rot_y, 0.0, 0.0, 0.012),
                                  width, height, mat_art, parent=parent, rot_y=rot_y, thickness=0.008))
    return bk.join_objects_into(name, parts, parent=parent)


def build_trash_bin(name: str, center_xz: tuple[float, float], mats: dict, parent=None):
    cx, cz = center_xz
    parts = []
    parts.append(bk.add_box(f"{name}_body", (cx, 0.30, cz), (0.36, 0.60, 0.34),
                            mats["brushed_steel"], parent=parent, bevel=0.025, bevel_segs=3, smooth=True))
    parts.append(bk.add_box(f"{name}_hood", (cx, 0.68, cz), (0.37, 0.22, 0.35),
                            mats["metal_duct"], parent=parent, bevel=0.045, bevel_segs=3, smooth=True))
    parts.append(bk.add_box(f"{name}_flap", (cx, 0.68, cz + 0.172), (0.24, 0.13, 0.015),
                            mats["cab_black"], parent=parent, bevel=0.004))
    return bk.join_objects_into(name, parts, parent=parent)


def triangulate_all_ngons():
    """Triangulate any polygon with >4 vertices so Blender exports 100% MikkTSpace tangents cleanly."""
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        me = obj.data
        if any(len(p.vertices) > 4 for p in me.polygons):
            bm = bmesh.new()
            bm.from_mesh(me)
            ngons = [f for f in bm.faces if len(f.verts) > 4]
            if ngons:
                bmesh.ops.triangulate(bm, faces=ngons)
                bm.to_mesh(me)
            bm.free()


# -----------------------------------------------------------------------------
# Main Scene Assembly
# -----------------------------------------------------------------------------

def build_retro_arcade():
    bk.reset_scene()

    W, D, H = 9.0, 8.5, 3.6
    WALL_T = 0.32
    DOOR_W, DOOR_H = 1.66, 2.28
    WIN_SILL, WIN_TOP = 0.54, 2.68

    # ---- Materials ----
    mats = {
        "brick": bk.make_pbr_mat("brick_charcoal_mat", TEX_DIR, "brick_charcoal", uv_scale=(1.55, 1.55), normal_strength=1.35),
        "floor": bk.make_pbr_mat("floor_checker_mat", TEX_DIR, "floor_checker_diag", uv_scale=(1.0, 1.0), normal_strength=0.85, clearcoat=0.22),
        "ceiling": bk.make_pbr_mat("ceiling_matte_mat", TEX_DIR, "ceiling_matte", uv_scale=(1.0, 1.0), normal_strength=0.8),
        "metal_dark": bk.make_pbr_mat("metal_dark_steel_mat", TEX_DIR, "metal_dark_steel", uv_scale=(1.0, 1.0), normal_strength=0.65),
        "metal_duct": bk.make_pbr_mat("metal_duct_galv_mat", TEX_DIR, "metal_duct_galv", uv_scale=(1.0, 1.0), normal_strength=0.8),
        "brushed_steel": bk.make_pbr_mat("metal_brushed_steel_mat", TEX_DIR, "metal_brushed_steel", uv_scale=(1.0, 1.0), normal_strength=0.7),
        "chrome": bk.make_pbr_mat("metal_chrome_mat", TEX_DIR, "metal_chrome", uv_scale=(1.0, 1.0), normal_strength=0.35),
        "rubber_mat": bk.make_pbr_mat("rubber_mat_mat", TEX_DIR, "rubber_mat", uv_scale=(2.0, 2.0), normal_strength=1.0),
        "vinyl_red": bk.make_pbr_mat("vinyl_red_mat", TEX_DIR, "vinyl_red", uv_scale=(1.6, 1.6), normal_strength=0.85, clearcoat=0.36),
        "vinyl_dark": bk.make_pbr_mat("vinyl_dark_mat", TEX_DIR, "vinyl_dark", uv_scale=(1.6, 1.6), normal_strength=0.7, clearcoat=0.22),
        "vinyl_burgundy": bk.make_pbr_mat("vinyl_burgundy_mat", TEX_DIR, "vinyl_red", tint=(0.64, 0.52, 0.54), uv_scale=(1.6, 1.6), normal_strength=0.7, clearcoat=0.24),
        "candy_white": bk.make_pbr_mat("candy_white_mat", TEX_DIR, "candy_white_shell", uv_scale=(1.0, 1.0), normal_strength=0.45, clearcoat=0.55),
        "candy_accent_green": bk.make_pbr_mat("candy_accent_green_mat", TEX_DIR, "laminate_tintable", tint=(0.24, 0.72, 0.36), normal_strength=0.3),
        # Deep true charcoal-black for upright cabinet fronts, bezels & plinths!
        "cab_black": bk.make_pbr_mat("cab_black_mat", TEX_DIR, "laminate_tintable", tint=(0.035, 0.038, 0.046), normal_strength=0.5),
        "control_deck": bk.make_pbr_mat("control_deck_mat", TEX_DIR, "control_deck_art", normal_strength=0.4, clearcoat=0.25),

        # Cabinet side art & T-molding colors
        "cab_side_blue": bk.make_pbr_mat("cab_side_blue_mat", TEX_DIR, "cab_side_art_blue", normal_strength=0.55, clearcoat=0.18),
        "cab_side_navy": bk.make_pbr_mat("cab_side_navy_mat", TEX_DIR, "cab_side_art_navy", normal_strength=0.55, clearcoat=0.18),
        "cab_side_amber": bk.make_pbr_mat("cab_side_amber_mat", TEX_DIR, "cab_side_art_amber", normal_strength=0.55, clearcoat=0.18),
        "cab_side_dark": bk.make_pbr_mat("cab_side_dark_mat", TEX_DIR, "cab_side_art_dark", normal_strength=0.55, clearcoat=0.18),
        "tmold_red": bk.make_pbr_mat("tmold_red_mat", TEX_DIR, "laminate_tintable", tint=(0.88, 0.14, 0.14), normal_strength=0.3, clearcoat=0.35),
        "tmold_orange": bk.make_pbr_mat("tmold_orange_mat", TEX_DIR, "laminate_tintable", tint=(0.94, 0.38, 0.10), normal_strength=0.3, clearcoat=0.35),
        "tmold_yellow": bk.make_pbr_mat("tmold_yellow_mat", TEX_DIR, "laminate_tintable", tint=(0.95, 0.72, 0.14), normal_strength=0.3, clearcoat=0.35),
        "tmold_cyan": bk.make_pbr_mat("tmold_cyan_mat", TEX_DIR, "laminate_tintable", tint=(0.14, 0.74, 0.90), normal_strength=0.3, clearcoat=0.35),

        # Buttons & joystick balls
        "btn_red": bk.make_pbr_mat("btn_red_mat", TEX_DIR, "laminate_tintable", tint=(0.92, 0.12, 0.14), clearcoat=0.6),
        "btn_yellow": bk.make_pbr_mat("btn_yellow_mat", TEX_DIR, "laminate_tintable", tint=(0.96, 0.78, 0.14), clearcoat=0.6),
        "btn_cyan": bk.make_pbr_mat("btn_cyan_mat", TEX_DIR, "laminate_tintable", tint=(0.14, 0.82, 0.96), clearcoat=0.6),
        "btn_green": bk.make_pbr_mat("btn_green_mat", TEX_DIR, "laminate_tintable", tint=(0.16, 0.80, 0.34), clearcoat=0.6),
        "btn_magenta": bk.make_pbr_mat("btn_magenta_mat", TEX_DIR, "laminate_tintable", tint=(0.92, 0.20, 0.70), clearcoat=0.6),
        "btn_white": bk.make_pbr_mat("btn_white_mat", TEX_DIR, "laminate_tintable", tint=(0.94, 0.94, 0.96), clearcoat=0.6),

        # Claw machines & plushies
        "claw_pink": bk.make_pbr_mat("claw_pink_mat", TEX_DIR, "claw_pastel_pink", normal_strength=0.45, clearcoat=0.28),
        "claw_cyan": bk.make_pbr_mat("claw_cyan_mat", TEX_DIR, "claw_pastel_cyan", normal_strength=0.45, clearcoat=0.28),
        "plush_pink": bk.make_pbr_mat("plush_pink_mat", TEX_DIR, "plush_fabric", tint=(0.98, 0.44, 0.72), normal_strength=0.9),
        "plush_yellow": bk.make_pbr_mat("plush_yellow_mat", TEX_DIR, "plush_fabric", tint=(1.0, 0.84, 0.28), normal_strength=0.9),
        "plush_cyan": bk.make_pbr_mat("plush_cyan_mat", TEX_DIR, "plush_fabric", tint=(0.34, 0.78, 0.98), normal_strength=0.9),
        "plush_lavender": bk.make_pbr_mat("plush_lavender_mat", TEX_DIR, "plush_fabric", tint=(0.70, 0.48, 0.98), normal_strength=0.9),
        "plush_mint": bk.make_pbr_mat("plush_mint_mat", TEX_DIR, "plush_fabric", tint=(0.40, 0.92, 0.64), normal_strength=0.9),
        "plush_peach": bk.make_pbr_mat("plush_peach_mat", TEX_DIR, "plush_fabric", tint=(1.0, 0.62, 0.42), normal_strength=0.9),

        # Framed posters
        "poster_01": bk.make_pbr_mat("poster_01_mat", TEX_DIR, "poster_01", normal_strength=0.35),
        "poster_02": bk.make_pbr_mat("poster_02_mat", TEX_DIR, "poster_02", normal_strength=0.35),
        "poster_03": bk.make_pbr_mat("poster_03_mat", TEX_DIR, "poster_03", normal_strength=0.35),

        # Single-sided low-haze glazing (protected)
        "glass_storefront": bk.make_glass_mat("glass_storefront", tint=(0.74, 0.84, 0.90), alpha=0.12, roughness=0.05),
        "glass_claw": bk.make_glass_mat("glass_claw_showcase", tint=(0.86, 0.94, 0.98), alpha=0.13, roughness=0.04),

        # Protected emissive materials — AgX-calibrated vivid electric saturation (NO white washout!)
        "light_cove": bk.make_emissive_mat("light_cove", color=(0.86, 0.10, 0.78), strength=1.25),
        "emissive_neon_magenta": bk.make_emissive_mat("emissive_neon_magenta", color=(1.0, 0.02, 0.56), strength=1.55),
        "emissive_neon_cyan": bk.make_emissive_mat("emissive_neon_cyan", color=(0.0, 0.80, 1.0), strength=1.55),
        "emissive_sign_retro_arcade": bk.make_emissive_mat(
            "emissive_sign_retro_arcade", strength=1.50,
            tex_path=os.path.join(TEX_DIR, "sign_retro_arcade.png"),
        ),
        "emissive_arcade_crt_01": bk.make_emissive_mat(
            "emissive_arcade_crt_01", strength=1.45,
            tex_path=os.path.join(TEX_DIR, "crt_01.png"),
        ),
        "emissive_arcade_crt_02": bk.make_emissive_mat(
            "emissive_arcade_crt_02", strength=1.45,
            tex_path=os.path.join(TEX_DIR, "crt_02.png"),
        ),
        "emissive_arcade_crt_03": bk.make_emissive_mat(
            "emissive_arcade_crt_03", strength=1.45,
            tex_path=os.path.join(TEX_DIR, "crt_03.png"),
        ),
        "emissive_marquee_01": bk.make_emissive_mat(
            "emissive_marquee_01", strength=1.25,
            tex_path=os.path.join(TEX_DIR, "marquee_01.png"),
        ),
        "emissive_marquee_02": bk.make_emissive_mat(
            "emissive_marquee_02", strength=1.25,
            tex_path=os.path.join(TEX_DIR, "marquee_02.png"),
        ),
        "emissive_marquee_03": bk.make_emissive_mat(
            "emissive_marquee_03", strength=1.25,
            tex_path=os.path.join(TEX_DIR, "marquee_03.png"),
        ),
        "emissive_claw_pink": bk.make_emissive_mat(
            "emissive_claw_pink", strength=1.20,
            tex_path=os.path.join(TEX_DIR, "claw_header_pink.png"),
        ),
        "emissive_claw_cyan": bk.make_emissive_mat(
            "emissive_claw_cyan", strength=1.20,
            tex_path=os.path.join(TEX_DIR, "claw_header_cyan.png"),
        ),
        "emissive_claw_interior": bk.make_emissive_mat("emissive_claw_interior", color=(1.0, 0.96, 0.94), strength=1.7),
        "emissive_candy_header": bk.make_emissive_mat("emissive_candy_header", color=(0.76, 0.98, 0.36), strength=1.35),
        "emissive_token_led": bk.make_emissive_mat(
            "emissive_token_led", strength=2.4,
            tex_path=os.path.join(TEX_DIR, "token_led.png"),
        ),
        "emissive_coin_slot": bk.make_emissive_mat("emissive_coin_slot", color=(1.0, 0.04, 0.02), strength=2.2),
        "emissive_marquee_bulb": bk.make_emissive_mat("emissive_marquee_bulb", color=(1.0, 0.72, 0.24), strength=2.8),
    }

    root = bk.make_empty_group("shop_retro_arcade")

    # =========================================================================
    # 1. ROOM SHELL + REMOVABLE ROOF/CEILING GROUP
    # =========================================================================
    shell_grp, roof_grp = bk.build_room_shell(
        width=W, depth=D, height=H, wall_t=WALL_T,
        door_w=DOOR_W, door_h=DOOR_H, window_sill=WIN_SILL, window_top=WIN_TOP,
        mat_ext_brick=mats["brick"],
        mat_int_left=mats["brick"],
        mat_int_right=mats["brick"],
        mat_int_back=mats["brick"],
        mat_floor=mats["floor"],
        mat_ceiling=mats["ceiling"],
        mat_roof_dark=mats["metal_dark"],
        mat_trim=mats["metal_dark"],
        mat_glass=mats["glass_storefront"],
        mat_cove=mats["light_cove"],
        roof_overhang=0.28,
        parent_root=root,
    )

    # Fix floor_main footprint strictly inside exterior brick perimeter so 0% checkerboard ever bleeds outside!
    floor_obj = bpy.data.objects.get("floor_main")
    if floor_obj:
        old_me = floor_obj.data
        bpy.data.objects.remove(floor_obj, do_unlink=True)
        if old_me and old_me.users == 0:
            bpy.data.meshes.remove(old_me)
    bk.add_box("floor_main", (0.0, -0.055, -D * 0.5 - 0.03), (W + 0.06, 0.11, D - 0.06),
               mats["floor"], parent=shell_grp, uv_scale=0.45)

    # Clean dark masonry foundation plinth skirt around outer perimeter below Y=0 (clean in 01 & 06!)
    hw = W * 0.5
    bk.add_box("plinth_ext_left", (-hw - WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5),
               (WALL_T + 0.01, 0.12, D + WALL_T + 0.01), mats["brick"], parent=shell_grp, uv_scale=0.5)
    bk.add_box("plinth_ext_right", (hw + WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5),
               (WALL_T + 0.01, 0.12, D + WALL_T + 0.01), mats["brick"], parent=shell_grp, uv_scale=0.5)
    bk.add_box("plinth_ext_back", (0.0, -0.06, -D - WALL_T * 0.5),
               (W + WALL_T * 2.0 + 0.01, 0.12, WALL_T + 0.01), mats["brick"], parent=shell_grp, uv_scale=0.5)
    bk.add_box("plinth_ext_front_full", (0.0, -0.06, -WALL_T * 0.5), (W + WALL_T * 2.0 + 0.01, 0.115, WALL_T + 0.01),
               mats["metal_dark"], parent=shell_grp, uv_scale=0.5)

    # Replace double-mullion storefront windows with cleaner 1-center-mullion bays + single-sided glass (matches ref 01!)
    for mname in ("front_mullion_v_left_-18", "front_mullion_v_left_18",
                  "front_mullion_v_right_-18", "front_mullion_v_right_18"):
        old = bpy.data.objects.get(mname)
        if old:
            bpy.data.objects.remove(old, do_unlink=True)

    for gname in ("glass_storefront_left", "glass_storefront_right", "glass_storefront_transom"):
        old = bpy.data.objects.get(gname)
        if old:
            bb = [old.matrix_world @ Vector(c) for c in old.bound_box]
            xs = [p.x for p in bb]
            ys = [p.z for p in bb]
            zs = [-p.y for p in bb]
            cx = (min(xs) + max(xs)) * 0.5
            cy = (min(ys) + max(ys)) * 0.5
            cz = (min(zs) + max(zs)) * 0.5
            gw = max(xs) - min(xs)
            gh = max(ys) - min(ys)
            bpy.data.objects.remove(old, do_unlink=True)
            add_single_sided_glass_pane(gname, (cx, cy, cz), gw, gh, mats["glass_storefront"], parent=shell_grp, rot_y=0.0)
            if gname != "glass_storefront_transom":
                # Single crisp center vertical mullion per storefront bay (ref 01!)
                bk.add_box(f"{gname}_mullion_center", (cx, cy, cz + 0.01), (0.065, gh + 0.04, 0.09),
                           mats["metal_dark"], parent=shell_grp)

    # Remove the overly wide stock roof_front_cornice that created bright horizontal stripes in 01,
    # replace with a clean dark brick parapet + matte dark-steel roof coping cap on roof_ceiling_group!
    old_cornice = bpy.data.objects.get("roof_front_cornice")
    if old_cornice:
        bpy.data.objects.remove(old_cornice, do_unlink=True)

    bk.add_box("front_fascia_beam_left", (-2.72, WIN_TOP + 0.16, 0.01), (3.18, 0.28, 0.07),
               mats["metal_dark"], parent=shell_grp, bevel=0.006)
    bk.add_box("front_fascia_beam_right", (2.72, WIN_TOP + 0.16, 0.01), (3.18, 0.28, 0.07),
               mats["metal_dark"], parent=shell_grp, bevel=0.006)
    # Dark brick parapet & clean overhanging steel coping inside roof_ceiling_group
    bk.add_box("roof_parapet_front", (0.0, H + 0.20, -0.14), (W + WALL_T * 2.0 + 0.06, 0.30, 0.34),
               mats["brick"], parent=roof_grp, uv_scale=0.5)
    bk.add_box("roof_parapet_left", (-hw - WALL_T * 0.5, H + 0.20, -D * 0.5 - WALL_T * 0.5),
               (WALL_T + 0.04, 0.30, D + WALL_T), mats["brick"], parent=roof_grp, uv_scale=0.5)
    bk.add_box("roof_parapet_right", (hw + WALL_T * 0.5, H + 0.20, -D * 0.5 - WALL_T * 0.5),
               (WALL_T + 0.04, 0.30, D + WALL_T), mats["brick"], parent=roof_grp, uv_scale=0.5)
    bk.add_box("roof_parapet_back", (0.0, H + 0.20, -D - WALL_T * 0.5), (W + WALL_T * 2.0 + 0.06, 0.30, WALL_T + 0.04),
               mats["brick"], parent=roof_grp, uv_scale=0.5)
    bk.add_box("roof_coping_front", (0.0, H + 0.38, 0.10), (W + WALL_T * 2.0 + 0.18, 0.08, 0.48),
               mats["metal_dark"], parent=roof_grp, bevel=0.010)
    bk.add_box("roof_coping_left", (-hw - WALL_T * 0.5 - 0.02, H + 0.38, -D * 0.5 - WALL_T * 0.5),
               (WALL_T + 0.14, 0.08, D + WALL_T + 0.16), mats["metal_dark"], parent=roof_grp, bevel=0.010)
    bk.add_box("roof_coping_right", (hw + WALL_T * 0.5 + 0.02, H + 0.38, -D * 0.5 - WALL_T * 0.5),
               (WALL_T + 0.14, 0.08, D + WALL_T + 0.16), mats["metal_dark"], parent=roof_grp, bevel=0.010)

    # Dark textured rubber entrance mat (ultra-thin 1.2cm so zero doorway raycast hit!)
    bk.add_box("entrance_rubber_mat", (0.0, 0.006, -0.45), (1.72, 0.012, 0.96),
               mats["rubber_mat"], parent=shell_grp, bevel=0.003)

    # =========================================================================
    # 2. PROJECTING EXTERIOR "ARCADE" MARQUEE CANOPY (visible in 01 & 06!)
    # =========================================================================
    marquee_parts = []
    mq_w, mq_h, mq_d = 3.16, 0.46, 0.50
    mq_cy = 2.86
    marquee_parts.append(bk.add_box("marquee_canopy_body", (0.0, mq_cy, mq_d * 0.5),
                                    (mq_w, mq_h, mq_d), mats["metal_dark"], parent=shell_grp, bevel=0.022, bevel_segs=3))
    marquee_parts.append(add_display_quad("marquee_sign_front", (0.0, mq_cy, mq_d + 0.008),
                                          mq_w - 0.16, mq_h - 0.06, mats["emissive_sign_retro_arcade"], parent=shell_grp))
    neon_bars = [
        (mq_cy + 0.12, mats["emissive_neon_cyan"]),
        (mq_cy, mats["emissive_neon_magenta"]),
        (mq_cy - 0.12, mats["emissive_neon_cyan"]),
    ]
    for ny, nmat in neon_bars:
        for sgn, tag in ((-1.0, "L"), (1.0, "R")):
            sx = sgn * (mq_w * 0.5 + 0.012)
            marquee_parts.append(add_tube_segment(f"mq_neon_side_{tag}_{int(ny*100)}",
                                                  (sx, ny, 0.04), (sx, ny, mq_d + 0.012),
                                                  0.012, nmat, parent=shell_grp, segs=8))
    for sx in (-1.22, 1.22):
        marquee_parts.append(add_tube_segment(f"mq_rod_{int(sx*100)}",
                                              (sx, mq_cy + mq_h * 0.5, mq_d - 0.08),
                                              (sx, mq_cy + mq_h * 0.5 + 0.34, 0.01),
                                              0.011, mats["metal_dark"], parent=shell_grp, segs=8))
        marquee_parts.append(bk.add_box(f"mq_anchor_{int(sx*100)}", (sx, mq_cy + mq_h * 0.5 + 0.34, 0.015),
                                        (0.08, 0.08, 0.03), mats["metal_dark"], parent=shell_grp))
    for bz in (0.14, 0.36):
        for bx in (-1.15, -0.69, -0.23, 0.23, 0.69, 1.15):
            marquee_parts.append(add_sphere(f"mq_bulb_{int(bx*100)}_{int(bz*100)}",
                                            (bx, mq_cy - mq_h * 0.5 - 0.016, bz),
                                            0.025, mats["emissive_marquee_bulb"], parent=shell_grp, segs=10, rings=7))
    for bx in (-0.64, -0.32, 0.0, 0.32, 0.64):
        marquee_parts.append(add_sphere(f"entry_bulb_{int(bx*100)}",
                                        (bx, DOOR_H + 0.26, -0.26),
                                        0.022, mats["emissive_marquee_bulb"], parent=shell_grp, segs=8, rings=6))
    bk.join_objects_into("exterior_marquee_canopy", marquee_parts, parent=shell_grp)

    # =========================================================================
    # 3. CEILING INDUSTRIAL HVAC DUCTWORK + DUAL NEON PERIMETER COVE (roof_ceiling_group)
    # =========================================================================
    # Remove default light_cove strips if they clash visually, replace with clean cove strips right behind neon
    for lc_name in ("light_cove_left", "light_cove_right", "light_cove_back"):
        old = bpy.data.objects.get(lc_name)
        if old:
            bpy.data.objects.remove(old, do_unlink=True)

    duct_parts = []
    duct_parts.append(bk.add_box("hvac_trunk_main", (0.0, 3.34, -4.25), (0.56, 0.28, 7.80),
                                 mats["metal_duct"], parent=roof_grp, bevel=0.010))
    for dz in (-1.0, -2.4, -3.8, -5.2, -6.6, -7.8):
        duct_parts.append(bk.add_box(f"hvac_collar_{int(-dz*10)}", (0.0, 3.34, dz), (0.62, 0.33, 0.055),
                                     mats["metal_dark"], parent=roof_grp, bevel=0.005))
    for b_idx, bz in enumerate((-2.45, -5.85)):
        duct_parts.append(bk.add_box(f"hvac_cross_{b_idx}", (0.0, 3.36, bz), (7.60, 0.24, 0.38),
                                     mats["metal_duct"], parent=roof_grp, bevel=0.010))
        for vx in (-2.4, 2.4):
            duct_parts.append(bk.add_box(f"hvac_vent_{b_idx}_{int(vx*10)}", (vx, 3.23, bz), (0.48, 0.03, 0.28),
                                         mats["metal_dark"], parent=roof_grp))
            duct_parts.append(bk.add_box(f"hvac_flange_{b_idx}_{int(vx*10)}", (vx, 3.36, bz), (0.05, 0.29, 0.43),
                                         mats["metal_dark"], parent=roof_grp))
    for cx in (-2.1, 2.1):
        duct_parts.append(add_tube_segment(f"ceil_conduit_{int(cx*10)}", (cx, 3.55, -0.4), (cx, 3.55, -8.2),
                                           0.016, mats["metal_dark"], parent=roof_grp, segs=8))
    bk.join_objects_into("ceiling_hvac_ducts", duct_parts, parent=roof_grp)

    # Dual parallel vivid magenta-over-cyan perimeter neon cove tubes + subtle light_cove strip!
    neon_cove_parts = []
    inset = 0.065
    for ny, nmat, tag in (
        (3.38, mats["emissive_neon_magenta"], "mag"),
        (3.28, mats["emissive_neon_cyan"], "cyn"),
        (3.45, mats["light_cove"], "cove"),
    ):
        rad = 0.018 if tag != "cove" else 0.010
        neon_cove_parts.append(add_tube_segment(f"cove_{tag}_L", (-hw + inset, ny, -0.40), (-hw + inset, ny, -D + inset),
                                                rad, nmat, parent=roof_grp, segs=8))
        neon_cove_parts.append(add_tube_segment(f"cove_{tag}_R", (hw - inset, ny, -0.40), (hw - inset, ny, -D + inset),
                                                rad, nmat, parent=roof_grp, segs=8))
        neon_cove_parts.append(add_tube_segment(f"cove_{tag}_B", (-hw + inset, ny, -D + inset), (hw - inset, ny, -D + inset),
                                                rad, nmat, parent=roof_grp, segs=8))
        neon_cove_parts.append(add_tube_segment(f"cove_{tag}_F", (-hw + inset, ny, -0.36), (hw - inset, ny, -0.36),
                                                rad, nmat, parent=roof_grp, segs=8))
    bk.join_objects_into("ceiling_neon_perimeter", neon_cove_parts, parent=roof_grp)

    # Exposed industrial wall electrical conduit pipes + junction boxes
    cond_parts = []
    cond_parts.append(add_tube_segment("wall_cond_back_h", (-4.44, 2.52, -8.46), (4.44, 2.52, -8.46),
                                       0.015, mats["metal_duct"], parent=shell_grp, segs=8))
    cond_parts.append(add_tube_segment("wall_cond_back_v", (-3.50, 3.50, -8.46), (-3.50, 1.48, -8.46),
                                       0.015, mats["metal_duct"], parent=shell_grp, segs=8))
    cond_parts.append(bk.add_box("wall_jbox_back1", (-3.50, 2.52, -8.45), (0.12, 0.14, 0.06),
                                 mats["metal_duct"], parent=shell_grp, bevel=0.005))
    cond_parts.append(bk.add_box("wall_jbox_back2", (-3.50, 1.48, -8.45), (0.10, 0.14, 0.05),
                                 mats["metal_duct"], parent=shell_grp, bevel=0.005))
    cond_parts.append(add_tube_segment("wall_cond_right_h", (4.46, 2.52, -8.44), (4.46, 2.52, -3.85),
                                       0.015, mats["metal_duct"], parent=shell_grp, segs=8))
    cond_parts.append(add_tube_segment("wall_cond_right_v", (4.46, 2.52, -3.85), (4.46, 1.50, -3.85),
                                       0.015, mats["metal_duct"], parent=shell_grp, segs=8))
    cond_parts.append(bk.add_box("wall_jbox_right1", (4.45, 2.52, -4.90), (0.06, 0.14, 0.12),
                                 mats["metal_duct"], parent=shell_grp, bevel=0.005))
    cond_parts.append(bk.add_box("wall_jbox_right2", (4.45, 2.52, -4.00), (0.06, 0.14, 0.12),
                                 mats["metal_duct"], parent=shell_grp, bevel=0.005))
    bk.join_objects_into("wall_conduits", cond_parts, parent=shell_grp)

    # =========================================================================
    # 4. LEFT WALL (-X): 5 SCULPTED UPRIGHT CABINETS + 4 STOOLS + 3 POSTERS
    # =========================================================================
    left_grp = bk.make_empty_group("zone_left_upright_row", parent=root)
    left_cabs = [
        (-2.28, mats["cab_side_blue"], mats["tmold_red"], mats["emissive_arcade_crt_01"], mats["emissive_marquee_01"]),
        (-3.08, mats["cab_side_blue"], mats["tmold_orange"], mats["emissive_arcade_crt_02"], mats["emissive_marquee_02"]),
        (-3.88, mats["cab_side_navy"], mats["tmold_red"], mats["emissive_arcade_crt_03"], mats["emissive_marquee_03"]),
        (-4.68, mats["cab_side_amber"], mats["tmold_yellow"], mats["emissive_arcade_crt_01"], mats["emissive_marquee_02"]),
        (-5.48, mats["cab_side_navy"], mats["tmold_cyan"], mats["emissive_arcade_crt_02"], mats["emissive_marquee_01"]),
    ]
    for idx, (cz, m_side, m_tmold, m_crt, m_mq) in enumerate(left_cabs, start=1):
        build_upright_arcade_cabinet(
            f"arcade_upright_left_{idx:02d}",
            origin=(-4.08, 0.0, cz),
            rot_y=math.pi * 0.5,
            mat_side_art=m_side,
            mat_trim_edge=m_tmold,
            mat_crt=m_crt,
            mat_marquee=m_mq,
            mats=mats,
            parent=left_grp,
        )

    # 4 Standalone Named Chrome-and-Red Arcade Stools (`stool_arcade_01..04`, seat top Y = 0.58m!)
    stool_positions = [
        (-3.16, -2.32),
        (-3.20, -3.20),
        (-3.14, -4.08),
        (-3.22, -5.02),
    ]
    for idx, (sx, sz) in enumerate(stool_positions, start=1):
        build_arcade_stool(f"stool_arcade_{idx:02d}", (sx, sz), mats, parent=root)

    # 3 Framed Retro Posters on Upper Left Brick Wall
    for idx, (pz, m_p) in enumerate(((-2.68, mats["poster_01"]), (-3.95, mats["poster_02"]), (-5.28, mats["poster_03"])), start=1):
        build_framed_poster(f"poster_left_{idx:02d}", (-4.48, 2.38, pz), 0.54, 0.74, math.pi * 0.5, m_p, mats, parent=left_grp)

    # =========================================================================
    # 5. RIGHT WALL (+X): 2 PASTEL CLAW MACHINES + TOKEN EXCHANGER + 3 CANDY CABS + 3 BENCHES
    # =========================================================================
    right_grp = bk.make_empty_group("zone_right_machines", parent=root)

    # Front-Right: 2 Pastel UFO Claw Catcher Machines facing -X
    build_claw_machine(
        "claw_machine_pink",
        origin=(4.04, 0.0, -2.08),
        rot_y=-math.pi * 0.5,
        mat_housing=mats["claw_pink"],
        mat_header=mats["emissive_claw_pink"],
        mat_corner_led=mats["emissive_neon_magenta"],
        mats=mats,
        seed=1,
        parent=right_grp,
    )
    build_claw_machine(
        "claw_machine_cyan",
        origin=(4.04, 0.0, -3.02),
        rot_y=-math.pi * 0.5,
        mat_housing=mats["claw_cyan"],
        mat_header=mats["emissive_claw_cyan"],
        mat_corner_led=mats["emissive_neon_cyan"],
        mats=mats,
        seed=2,
        parent=right_grp,
    )

    # Mid-Right: Brushed Stainless-Steel Token Exchange Machine facing -X
    build_token_machine(
        "token_exchange_machine",
        origin=(4.15, 0.0, -3.96),
        rot_y=-math.pi * 0.5,
        mats=mats,
        parent=right_grp,
    )

    # Rear-Right: 3 Japanese White Sit-Down CRT Candy Cabinets + 3 Standalone Named Benches (`chair_candy_01..03`)
    candy_zs = [-4.92, -5.78, -6.64]
    candy_crts = [mats["emissive_arcade_crt_03"], mats["emissive_arcade_crt_02"], mats["emissive_arcade_crt_01"]]
    bench_mats = [mats["vinyl_dark"], mats["vinyl_burgundy"], mats["vinyl_dark"]]
    for idx, (cz, m_crt, m_seat) in enumerate(zip(candy_zs, candy_crts, bench_mats), start=1):
        build_candy_cabinet(
            f"candy_cabinet_{idx:02d}",
            origin=(4.04, 0.0, cz),
            rot_y=-math.pi * 0.5,
            mat_crt=m_crt,
            mats=mats,
            parent=right_grp,
        )
        build_candy_bench(
            f"chair_candy_{idx:02d}",
            (3.14, cz),
            rot_y=-math.pi * 0.5,
            mat_seat=m_seat,
            mats=mats,
            parent=root,
        )

    # =========================================================================
    # 6. CENTER HERO ISLAND (BACK-TO-BACK 2-CABINET BANK) & REAR WALL (-Z)
    # =========================================================================
    center_grp = bk.make_empty_group("zone_center_rear", parent=root)

    # Strictly 2 back-to-back sculpted upright cabinets at X=+0.98, Z=-3.92
    # Exact geometric midpoint between Shot 02 (-0.55) and Shot 03 (-7.30) so Y=0 floor margin is uncropped in BOTH shots,
    # while clearing the center doorway axis in Shot 03 and keeping rear bench/neon 100% open in Shot 02!
    island_x, island_z = 0.98, -3.92
    build_upright_arcade_cabinet(
        "arcade_island_left",
        origin=(island_x - 0.37, 0.0, island_z),
        rot_y=-math.pi * 0.5,
        mat_side_art=mats["cab_side_blue"],
        mat_trim_edge=mats["tmold_cyan"],
        mat_crt=mats["emissive_arcade_crt_01"],
        mat_marquee=mats["emissive_marquee_02"],
        mats=mats,
        parent=center_grp,
    )
    build_upright_arcade_cabinet(
        "arcade_island_right",
        origin=(island_x + 0.37, 0.0, island_z),
        rot_y=math.pi * 0.5,
        mat_side_art=mats["cab_side_dark"],
        mat_trim_edge=mats["tmold_red"],
        mat_crt=mats["emissive_arcade_crt_03"],
        mat_marquee=mats["emissive_marquee_03"],
        mats=mats,
        parent=center_grp,
    )

    # Rear Wall (-Z, Z = -8.50): Tufted Red Vinyl Waiting Bench (`sofa_arcade_bench`, seat top Y = 0.45m!)
    # Centered at X = -2.18 so 100% of BOTH cyan & magenta neon halves + bench shine unobstructed beside center island in 01 & 02!
    build_tufted_red_bench("sofa_arcade_bench", (-2.18, -8.08), mats, parent=root)

    # Signature Cyan + Magenta Geometric Neon Wall Art right above the red bench
    build_neon_wall_sculpture(center_x=-2.18, center_y=1.84, wall_z=-8.50, mats=mats, parent=center_grp)

    # Metallic Trash Bin to left of red bench
    build_trash_bin("arcade_trash_bin", (-3.50, -8.14), mats, parent=center_grp)

    # Framed Retro Posters on Rear Brick Wall (1 far left, 2 on right side)
    build_framed_poster("poster_back_01", (-4.06, 1.88, -8.48), 0.50, 0.70, 0.0, mats["poster_03"], mats, parent=center_grp)
    build_framed_poster("poster_back_02", (0.95, 1.88, -8.48), 0.54, 0.74, 0.0, mats["poster_01"], mats, parent=center_grp)
    build_framed_poster("poster_back_03", (1.78, 1.88, -8.48), 0.54, 0.74, 0.0, mats["poster_02"], mats, parent=center_grp)

    # Triangulate n-gons for clean MikkTSpace tangent generation (zero Blender warnings!)
    triangulate_all_ngons()

    # =========================================================================
    # 7. PRE-EXPORT AUDIT & NATIVE MESHOPT + WEBP GLB EXPORT
    # =========================================================================
    bk.audit_scene_and_export(
        glb_path=OUT_GLB,
        expected_w=W,
        expected_d=D,
        expected_h=H,
        door_clear_w=1.60,
        door_clear_h=2.25,
        required_materials=[
            "glass_storefront",
            "light_cove",
            "emissive_sign_retro_arcade",
            "emissive_arcade_crt_01",
            "emissive_arcade_crt_02",
            "emissive_arcade_crt_03",
            "emissive_neon_magenta",
            "emissive_neon_cyan",
            "emissive_token_led",
        ],
    )


if __name__ == "__main__":
    build_retro_arcade()
