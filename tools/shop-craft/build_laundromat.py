#!/usr/bin/env python3
"""FreeBlock 3D World Craft Builder — 24h Laundromat (`mod_laundromat.glb`).
Walk-in 8.5m W x 8.0m D x 3.5m H atmospheric urban 24-hour laundromat strictly
matched to refs/laundromat/01..06.jpg.

Run directly via Blender 5.3:
  blender --background --python tools/shop-craft/build_laundromat.py

When invoked with `--gen-textures` under system python3, generates all procedural
PBR and emissive textures into `artifacts/shop-craft/laundromat/textures/`.
"""

from __future__ import annotations

import math
import os
import random
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
TEX_DIR = os.path.join(REPO_ROOT, "artifacts", "shop-craft", "laundromat", "textures")
OUT_GLB = os.path.join(REPO_ROOT, "public", "worlds", "assets", "shops", "mod_laundromat.glb")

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


def _gen_weathered_concrete(out_dir: str, prefix: str, base_rgb=(104, 106, 102),
                            exterior: bool = True, rough_base: float = 0.85,
                            size: int = 512, seed: int = 11):
    """Smooth, fine-grained architectural cast concrete with organic troweled clouds,
    delicate subtle micro-pitting (zero cow-spot blotches!), and soft weathering."""
    import numpy as np
    tex_gen = _load_tex_gen()

    n_macro = tex_gen.fbm(size, 4, 4, seed)
    n_med = tex_gen.fbm(size, 14, 4, seed + 13)
    n_fine = tex_gen.fbm(size, 48, 3, seed + 29)
    rng = np.random.default_rng(seed + 41)
    micro_grain = rng.normal(0.0, 0.025, (size, size)).astype(np.float32)

    y = np.linspace(0.0, 1.0, size, dtype=np.float32)[:, None]
    weather = np.zeros((size, size), dtype=np.float32)
    if exterior:
        # Soft organic damp urban weathering under roofline and near sidewalk splash zone
        col_n = tex_gen.fbm(size, 8, 3, seed + 71)[0:1, :]
        top_stain = np.exp(-y * 3.0) * (0.14 + 0.16 * col_n)
        bot_stain = np.exp(-(1.0 - y) * 4.2) * (0.16 + 0.14 * n_med)
        weather = -top_stain - bot_stain
    else:
        # Subtle warm interior concrete wall patina (very soft, zero vertical stripes!)
        weather = -0.06 * np.exp(-y * 3.5) * n_macro - 0.05 * np.exp(-(1.0 - y) * 4.5) * n_med

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    # Subtle warm/cool mineral variation
    warm_shift = (n_macro - 0.5) * 0.06
    tint = np.stack([1.0 + warm_shift, 1.0 + warm_shift * 0.4, 1.0 - warm_shift * 0.5], axis=-1)
    alb = base * tint * (0.88 + 0.20 * n_macro[..., None] + (n_med[..., None] - 0.5) * 0.12
                         + (n_fine[..., None] - 0.5) * 0.07 + micro_grain[..., None] + weather[..., None])

    # Delicate architectural formwork hairline joint (exterior only, subtle!)
    height = 0.50 + 0.24 * n_macro + 0.16 * n_med + 0.10 * n_fine + micro_grain * 1.5
    if exterior:
        yi = np.arange(size)[:, None]
        xi = np.arange(size)[None, :]
        seam = (yi == 0) | (yi == size // 2) | (xi == 0) | (xi == size // 2)
        alb = np.where(seam[..., None], alb * 0.86, alb)
        height = np.where(seam, 0.34, height)

    height = np.clip(height, 0.05, 0.98)
    rough = np.clip(rough_base + 0.12 * (n_macro - 0.5) + 0.06 * (n_fine - 0.5), 0.62, 0.96)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.0)


def _gen_brushed_stainless(out_dir: str, prefix: str, base_rgb=(156, 160, 164),
                           metallic: float = 0.88, rough_base: float = 0.28,
                           size: int = 512, seed: int = 55):
    """Sleek fine-grain commercial brushed stainless steel (zero loud corduroy stripes!)."""
    import numpy as np
    tex_gen = _load_tex_gen()

    n_broad = tex_gen.fbm(size, 6, 3, seed)
    n_med = tex_gen.fbm(size, 18, 3, seed + 11)
    rng = np.random.default_rng(seed + 23)
    # Ultra-fine horizontal brushed satin sheen (gentle amplitude!)
    row_grain = rng.normal(0.0, 0.018, (size, 1)).astype(np.float32)
    row_grain = np.repeat(row_grain, size, axis=1)
    fine_noise = rng.normal(0.0, 0.008, (size, size)).astype(np.float32)

    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.94 + 0.10 * n_broad[..., None] + (n_med[..., None] - 0.5) * 0.05
                  + row_grain[..., None] + fine_noise[..., None])
    height = np.clip(0.50 + 0.12 * n_broad + row_grain * 1.4 + fine_noise * 0.8, 0.0, 1.0)
    rough = np.clip(rough_base + 0.12 * (n_broad - 0.5) + 0.06 * (n_med - 0.5) + np.abs(row_grain) * 0.8, 0.14, 0.52)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, metallic, normal_strength=0.65)


def _gen_mint_subway_tile(out_dir: str, prefix: str, size: int = 512, seed: int = 33):
    """Aged pale seafoam-mint glazed ceramic subway tile with dark charcoal grout & cushioned bevels."""
    import numpy as np
    tex_gen = _load_tex_gen()

    n1 = tex_gen.fbm(size, 10, 4, seed)
    n2 = tex_gen.fbm(size, 32, 3, seed + 17)
    rows, cols = 14, 7
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    rh = size / rows
    cw = size / cols
    ri = (y // rh).astype(int)
    xs = (x + (ri % 2) * (cw * 0.5)) % size
    ci = (xs // cw).astype(int)
    ly = (y % rh) / rh
    lx = (xs % cw) / cw
    grout = (ly < 0.072) | (lx < 0.040)

    rng = np.random.default_rng(seed + 83)
    t_val = rng.uniform(-0.07, 0.07, (rows + 2, cols + 2)).astype(np.float32)[ri % rows, ci % cols]
    t_hue = rng.uniform(-0.025, 0.025, (rows + 2, cols + 2)).astype(np.float32)[ri % rows, ci % cols]

    # Authentic muted vintage seafoam-mint ceramic matching Refs 01..06
    tile_base = np.array([116.0, 156.0, 144.0], dtype=np.float32)[None, None, :]
    grout_col = np.array([38.0, 44.0, 42.0], dtype=np.float32)[None, None, :]
    tint = np.stack([1.0 + t_val - t_hue, 1.0 + t_val + t_hue * 0.5, 1.0 + t_val + t_hue], axis=-1)

    alb = tile_base * tint * (0.91 + 0.16 * n1[..., None] + (n2[..., None] - 0.5) * 0.06)
    grime = np.clip((n1 - 0.62) * 2.2, 0.0, 1.0)
    alb = alb * (1.0 - 0.16 * grime[..., None]) + np.array([78.0, 86.0, 76.0]) * (0.16 * grime[..., None])
    alb = np.where(grout[..., None], grout_col * (0.82 + 0.34 * n2[..., None]), alb)

    edge = np.minimum(np.minimum(ly, 1.0 - ly), np.minimum(lx, 1.0 - lx))
    bevel = np.clip(edge / 0.14, 0.0, 1.0)
    height = np.where(grout, 0.10, 0.58 + 0.34 * bevel + 0.05 * n2)
    rough = np.where(grout, 0.92, np.clip(0.22 + 0.10 * (n1 - 0.5) + 0.14 * grime, 0.14, 0.54))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=4.0)


def _gen_cream_terrazzo(out_dir: str, prefix: str, size: int = 512, seed: int = 41):
    """Slightly scuffed speckled warm cream-grey terrazzo floor tiles (Refs 02..06)."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    n1 = tex_gen.fbm(size, 10, 4, seed)
    n2 = tex_gen.fbm(size, 28, 3, seed + 19)
    base_rgb = (148, 142, 130)
    chip_colors = [
        (48, 46, 42),
        (78, 74, 66),
        (114, 104, 88),
        (182, 176, 162),
        (136, 114, 86),
        (62, 66, 64),
        (196, 190, 178),
    ]
    img = Image.new("RGB", (size, size), base_rgb)
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed + 109)
    for _ in range(1600):
        cx, cy = rng.randint(0, size - 1), rng.randint(0, size - 1)
        r = rng.randint(2, 7)
        verts = rng.randint(4, 6)
        pts = []
        for k in range(verts):
            ang = 2.0 * math.pi * k / verts + rng.uniform(-0.35, 0.35)
            rad = r * rng.uniform(0.55, 1.15)
            pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
        col = rng.choice(chip_colors)
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                if -16 <= cx + ox <= size + 16 and -16 <= cy + oy <= size + 16:
                    draw.polygon([(px + ox, py + oy) for px, py in pts], fill=col)

    alb = np.asarray(img, dtype=np.float32) * (0.87 + 0.22 * n1[..., None] + (n2[..., None] - 0.5) * 0.08)
    # 2x2 square terrazzo tile grout seams
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    grout = (y % (size // 2) < 3) | (x % (size // 2) < 3)
    alb = np.where(grout[..., None], alb * 0.46, alb)
    height = np.where(grout, 0.16, 0.72 + 0.16 * n1 + 0.06 * n2)
    rough = np.where(grout, 0.88, np.clip(0.30 + 0.16 * (n1 - 0.5) + 0.08 * n2, 0.16, 0.58))
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.2)


def _gen_perforated_drum(out_dir: str, prefix: str, size: int = 512, seed: int = 67):
    """Deep dark glossy perforated stainless inner drum (rich interior depth in Shot 05!)."""
    import numpy as np
    tex_gen = _load_tex_gen()

    n1 = tex_gen.fbm(size, 10, 3, seed)
    cells = 28
    coords = (np.arange(size, dtype=np.float32) / size) * cells
    fx = (coords[None, :] % 1.0) - 0.5
    fy = (coords[:, None] % 1.0) - 0.5
    dist = np.sqrt(fx * fx + fy * fy)
    hole = dist < 0.25
    dimple = np.clip((dist - 0.25) / 0.15, 0.0, 1.0)

    # Dark moody shadowed interior stainless steel so portholes look deep & cinematic (Ref 05!)
    steel = np.array([38.0, 42.0, 46.0], dtype=np.float32)[None, None, :]
    alb = steel * (0.84 + 0.28 * n1[..., None]) * (0.68 + 0.32 * dimple[..., None])
    alb = np.where(hole[..., None], np.array([6.0, 7.0, 9.0], dtype=np.float32), alb)
    height = np.where(hole, 0.05, 0.45 + 0.45 * dimple + 0.08 * n1)
    rough = np.where(hole, 0.94, np.clip(0.24 + 0.12 * (n1 - 0.5), 0.14, 0.42))
    metal = np.where(hole, 0.05, 0.90)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, metal, normal_strength=4.2)


def _gen_dryer_warm_glow(out_path: str, size: int = 256):
    """Radial warm golden-amber interior tumbler drum glow texture (Refs 01, 02, 04, 06!)."""
    import numpy as np
    from PIL import Image

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    y = np.linspace(-1.0, 1.0, size, dtype=np.float32)[:, None]
    x = np.linspace(-1.0, 1.0, size, dtype=np.float32)[None, :]
    # Off-center warm interior lamp glow (upper-right warm pool fading smoothly into deep moody amber shadow)
    d_lamp = np.sqrt((x - 0.30) ** 2 + (y + 0.24) ** 2)
    d_center = np.sqrt(x * x + y * y)
    core = np.exp(-(d_lamp ** 2) * 5.2)
    ambient = np.clip(1.0 - d_center * 1.02, 0.0, 1.0) ** 1.65

    # Subtle perforated drum vignette dots
    cells = 22.0
    gx = ((x + 1.0) * 0.5 * cells) % 1.0 - 0.5
    gy = ((y + 1.0) * 0.5 * cells) % 1.0 - 0.5
    dots = np.where(np.sqrt(gx * gx + gy * gy) < 0.22, 0.45, 1.0)

    r = (16.0 + 132.0 * ambient + 255.0 * core) * dots
    g = (10.0 + 66.0 * ambient + 168.0 * core) * dots
    b = (6.0 + 20.0 * ambient + 60.0 * core) * dots
    rgb = np.clip(np.stack([r, g, b], axis=-1), 0, 255).astype(np.uint8)
    Image.fromarray(rgb).save(out_path)


def _gen_sign_laundromat(out_path: str, width: int = 1024, height: int = 256):
    """2x supersampled glowing cyan-teal & warm-orange backlit lightbox sign: '24H LAUNDROMAT'."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    tex_gen = _load_tex_gen()

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    ss_w, ss_h = width * 2, height * 2

    img = Image.new("RGB", (ss_w, ss_h), (10, 24, 28))
    glow = Image.new("RGB", (ss_w, ss_h), (0, 0, 0))
    gdraw = ImageDraw.Draw(glow)

    pad = 34
    gdraw.rounded_rectangle([pad, pad, ss_w - pad, ss_h - pad], radius=46, outline=(32, 226, 212), width=26)

    font = tex_gen._load_font(216, bold=True)
    t_left = "24H"
    t_right = "LAUNDROMAT"
    b_l = gdraw.textbbox((0, 0), t_left, font=font)
    b_r = gdraw.textbbox((0, 0), t_right, font=font)
    wl, hl = b_l[2] - b_l[0], b_l[3] - b_l[1]
    wr, hr = b_r[2] - b_r[0], b_r[3] - b_r[1]
    gap = 56
    total_w = wl + gap + wr
    x0 = (ss_w - total_w) // 2
    y_text = (ss_h - max(hl, hr)) // 2 - b_r[1] // 2 - 6

    gdraw.text((x0, y_text), t_left, fill=(42, 236, 222), font=font)
    gdraw.text((x0 + wl + gap, y_text), t_right, fill=(255, 112, 28), font=font)
    glow_blur = glow.filter(ImageFilter.GaussianBlur(radius=22))

    comp = np.clip(np.asarray(img, dtype=np.float32) + np.asarray(glow_blur, dtype=np.float32) * 0.80, 0, 255).astype(np.uint8)
    img = Image.fromarray(comp)
    draw = ImageDraw.Draw(img)

    draw.rounded_rectangle([pad, pad, ss_w - pad, ss_h - pad], radius=46, outline=(124, 252, 242), width=16)
    draw.rounded_rectangle([pad + 4, pad + 4, ss_w - pad - 4, ss_h - pad - 4], radius=42, outline=(228, 255, 252), width=6)

    draw.text((x0, y_text), t_left, fill=(182, 255, 248), font=font)
    draw.text((x0 + wl + gap, y_text), t_right, fill=(255, 138, 48), font=font)

    img = img.resize((width, height), Image.Resampling.LANCZOS)
    img.save(out_path)


def _gen_washer_fascia(out_dir: str, prefix: str, size_w: int = 512, size_h: int = 192, seed: int = 121):
    """Commercial stainless washer dark control panel fascia with dials, cycle chart, and crisp labels."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    ss_w, ss_h = size_w * 2, size_h * 2
    img = Image.new("RGB", (ss_w, ss_h), (20, 23, 26))
    draw = ImageDraw.Draw(img)

    draw.rectangle([8, 8, ss_w - 8, ss_h - 8], outline=(82, 88, 94), width=4)
    draw.line([(16, 48), (ss_w - 16, 48)], fill=(64, 70, 76), width=3)

    f_sm = tex_gen._load_font(22, bold=True)
    f_xs = tex_gen._load_font(16, bold=False)
    draw.text((34, 16), "COMMERCIAL WASHER-EXTRACTOR", fill=(186, 192, 198), font=f_sm)
    draw.text((ss_w - 220, 16), "HEAVY DUTY", fill=(224, 128, 46), font=f_sm)

    draw.ellipse([48, 72, 128, 152], fill=(42, 46, 50), outline=(146, 152, 158), width=4)
    draw.ellipse([66, 90, 110, 134], fill=(22, 24, 28), outline=(182, 188, 194), width=3)
    draw.line([(88, 112), (104, 96)], fill=(232, 236, 240), width=5)

    for row in range(4):
        yy = 74 + row * 24
        draw.rectangle([162, yy, 182, yy + 14], fill=(46, 52, 54), outline=(96, 102, 108), width=2)
        draw.line([(194, yy + 7), (318, yy + 7)], fill=(154, 160, 166), width=5)

    for idx, col in enumerate(((48, 158, 78), (48, 126, 174), (206, 132, 42), (178, 56, 44))):
        bx = 362 + idx * 54
        draw.rounded_rectangle([bx, 76, bx + 42, 110], radius=6, fill=col, outline=(206, 210, 214), width=2)
        draw.rounded_rectangle([bx, 122, bx + 42, 150], radius=5, fill=(38, 42, 46), outline=(112, 118, 124), width=2)

    draw.rectangle([606, 74, 742, 152], fill=(10, 18, 12), outline=(96, 104, 110), width=4)
    draw.text((624, 88), "WASH 24", fill=(86, 232, 112), font=f_sm)
    draw.text((624, 120), "INSERT $3.50", fill=(224, 158, 54), font=f_xs)

    draw.rectangle([812, 62, 982, 174], fill=(54, 58, 62), outline=(136, 142, 148), width=4)
    draw.rectangle([884, 78, 912, 154], fill=(16, 18, 20), outline=(168, 174, 180), width=3)

    img = img.resize((size_w, size_h), Image.Resampling.LANCZOS)
    n1 = tex_gen.fbm(size_w, 16, 3, seed)[:size_h, :size_w]
    alb = np.asarray(img, dtype=np.float32) * (0.92 + 0.14 * n1[..., None])
    height = 0.50 + 0.18 * n1
    rough = np.clip(0.36 + 0.12 * (n1 - 0.5), 0.24, 0.58)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.25, normal_strength=1.2)


def _gen_dryer_strip(out_dir: str, prefix: str, size_w: int = 512, size_h: int = 192, seed: int = 131):
    """Double-stacked commercial dryer center control strip with upper/lower coin slots and arrows."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    ss_w, ss_h = size_w * 2, size_h * 2
    img = Image.new("RGB", (ss_w, ss_h), (22, 25, 28))
    draw = ImageDraw.Draw(img)
    draw.rectangle([8, 8, ss_w - 8, ss_h - 8], outline=(88, 94, 100), width=4)
    draw.line([(ss_w // 2, 14), (ss_w // 2, ss_h - 14)], fill=(74, 80, 86), width=4)
    f_md = tex_gen._load_font(26, bold=True)

    for xoff, lbl, arrow_up in ((42, "UPPER", True), (ss_w // 2 + 42, "LOWER", False)):
        for i, col in enumerate(((196, 68, 46), (218, 152, 48), (64, 148, 186))):
            bx = xoff + i * 58
            draw.rounded_rectangle([bx, 58, bx + 44, 96], radius=6, fill=col, outline=(212, 216, 220), width=2)
        draw.text((xoff, 18), lbl, fill=(192, 198, 204), font=f_md)
        ax = xoff + 216
        if arrow_up:
            draw.polygon([(ax, 42), (ax + 24, 86), (ax - 24, 86)], fill=(236, 174, 58))
            draw.rectangle([ax - 8, 86, ax + 8, 128], fill=(236, 174, 58))
        else:
            draw.rectangle([ax - 8, 42, ax + 8, 84], fill=(82, 204, 188))
            draw.polygon([(ax, 128), (ax + 24, 84), (ax - 24, 84)], fill=(82, 204, 188))
        cx = xoff + 296
        draw.rectangle([cx, 38, cx + 112, 154], fill=(48, 52, 56), outline=(146, 152, 158), width=4)
        draw.rectangle([cx + 46, 56, cx + 68, 134], fill=(14, 16, 18), outline=(176, 182, 188), width=3)

    img = img.resize((size_w, size_h), Image.Resampling.LANCZOS)
    n1 = tex_gen.fbm(size_w, 16, 3, seed)[:size_h, :size_w]
    alb = np.asarray(img, dtype=np.float32) * (0.92 + 0.14 * n1[..., None])
    height = 0.50 + 0.18 * n1
    rough = np.clip(0.36 + 0.12 * (n1 - 0.5), 0.24, 0.58)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.25, normal_strength=1.2)


def _gen_cork_bulletin(out_dir: str, prefix: str, size: int = 512, seed: int = 141):
    """Warm cork bulletin board covered with neatly pinned flyers, notices, and colored pushpins."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    n1 = tex_gen.fbm(size, 18, 4, seed)
    n2 = tex_gen.fbm(size, 52, 3, seed + 17)
    base = np.array([148.0, 108.0, 68.0], dtype=np.float32)[None, None, :]
    cork = base * (0.82 + 0.30 * n1[..., None] + (n2[..., None] - 0.5) * 0.22)
    img = Image.fromarray(np.clip(cork, 0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(img)

    flyers = [
        (34, 38, 198, 252, (236, 228, 212), (206, 62, 38), "RULES"),
        (222, 48, 358, 210, (240, 230, 192), (34, 122, 140), "WASH"),
        (378, 36, 480, 186, (228, 236, 232), (218, 142, 36), "LOST"),
        (48, 276, 174, 464, (236, 220, 200), (48, 128, 82), "ROOM"),
        (198, 238, 344, 456, (238, 236, 226), (182, 52, 44), "24HR"),
        (362, 218, 476, 412, (222, 230, 238), (42, 92, 156), "BIKE"),
    ]
    f_hdr = tex_gen._load_font(20, bold=True)
    for x0, y0, x1, y1, bg, pin_col, title in flyers:
        draw.rectangle([x0 + 4, y0 + 5, x1 + 4, y1 + 5], fill=(78, 54, 34))
        draw.rectangle([x0, y0, x1, y1], fill=bg, outline=(170, 164, 152), width=2)
        draw.rectangle([x0 + 8, y0 + 18, x1 - 8, y0 + 42], fill=pin_col)
        draw.text((x0 + 14, y0 + 19), title, fill=(248, 246, 240), font=f_hdr)
        for ly in range(y0 + 56, y1 - 16, 16):
            lw = (x1 - x0 - 24) if ((ly // 16) % 3 != 0) else int((x1 - x0 - 24) * 0.65)
            draw.line([(x0 + 12, ly), (x0 + 12 + lw, ly)], fill=(92, 88, 82), width=4)
        px = (x0 + x1) // 2
        py = y0 + 10
        draw.ellipse([px - 6, py - 6, px + 6, py + 6], fill=pin_col, outline=(28, 24, 22), width=2)

    alb = np.asarray(img, dtype=np.float32) * (0.94 + 0.10 * n1[..., None])
    height = 0.45 + 0.35 * n2 + 0.15 * n1
    rough = np.clip(0.84 + 0.10 * (n1 - 0.5), 0.72, 0.96)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.2)


def _gen_wall_clock(out_dir: str, prefix: str, size: int = 512, seed: int = 151):
    """High-contrast vintage commercial wall clock dial readable even at 6m distance."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    ss = size * 2
    img = Image.new("RGB", (ss, ss), (206, 200, 188))
    draw = ImageDraw.Draw(img)
    c = ss // 2

    # Crisp dark outer chapter ring
    draw.ellipse([48, 48, ss - 48, ss - 48], outline=(32, 34, 38), width=12)

    for i in range(60):
        ang = math.radians(i * 6.0 - 90.0)
        is_hr = (i % 5 == 0)
        r0 = int(ss * (0.365 if is_hr else 0.410))
        r1 = int(ss * 0.445)
        w = 18 if is_hr else 7
        draw.line([
            (c + int(r0 * math.cos(ang)), c + int(r0 * math.sin(ang))),
            (c + int(r1 * math.cos(ang)), c + int(r1 * math.sin(ang))),
        ], fill=(18, 20, 24), width=w)

    f_num = tex_gen._load_font(92, bold=True)
    for hr in range(1, 13):
        ang = math.radians(hr * 30.0 - 90.0)
        rn = int(ss * 0.285)
        tx = c + int(rn * math.cos(ang))
        ty = c + int(rn * math.sin(ang))
        s = str(hr)
        bb = draw.textbbox((0, 0), s, font=f_num)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        draw.text((tx - tw // 2, ty - th // 2 - bb[1] // 2), s, fill=(16, 18, 22), font=f_num)

    # Bold high-contrast hands at 10:10
    ang_hr = math.radians(10.17 * 30.0 - 90.0)
    ang_min = math.radians(10.0 * 6.0 - 90.0)
    ang_sec = math.radians(38.0 * 6.0 - 90.0)
    draw.line([(c, c), (c + int(ss * 0.23 * math.cos(ang_hr)), c + int(ss * 0.23 * math.sin(ang_hr)))],
              fill=(14, 16, 20), width=30)
    draw.line([(c, c), (c + int(ss * 0.34 * math.cos(ang_min)), c + int(ss * 0.34 * math.sin(ang_min)))],
              fill=(14, 16, 20), width=20)
    draw.line([(c, c), (c + int(ss * 0.36 * math.cos(ang_sec)), c + int(ss * 0.36 * math.sin(ang_sec)))],
              fill=(196, 42, 34), width=8)
    draw.ellipse([c - 28, c - 28, c + 28, c + 28], fill=(16, 18, 22))

    img = img.resize((size, size), Image.Resampling.LANCZOS)
    alb = np.asarray(img, dtype=np.float32)
    h = np.full((size, size), 0.55, dtype=np.float32)
    r = np.full((size, size), 0.34, dtype=np.float32)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=0.4)


def _gen_vending_led(out_path: str, width: int = 256, height: int = 96):
    """Glowing orange-amber LED price readout for detergent vending machine."""
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img = Image.new("RGB", (width, height), (14, 10, 8))
    draw = ImageDraw.Draw(img)
    draw.rectangle([4, 4, width - 4, height - 4], outline=(62, 34, 16), width=4)
    font = tex_gen._load_font(54, bold=True)
    txt = "$2.50"
    bb = draw.textbbox((0, 0), txt, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    draw.text(((width - tw) // 2, (height - th) // 2 - bb[1] // 2), txt, fill=(255, 134, 30), font=font)
    img.save(out_path)


def _gen_detergent_pack(out_dir: str, prefix: str, bg_rgb, band_rgb, label: str, size: int = 256, seed: int = 161):
    """Colorful boxed detergent / fabric softener pack wrap texture."""
    import numpy as np
    from PIL import Image, ImageDraw
    tex_gen = _load_tex_gen()

    img = Image.new("RGB", (size, size), bg_rgb)
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, int(size * 0.26), size, int(size * 0.72)], fill=band_rgb)
    draw.ellipse([int(size * 0.24), int(size * 0.20), int(size * 0.76), int(size * 0.72)],
                 fill=(248, 246, 240), outline=bg_rgb, width=6)
    font = tex_gen._load_font(38, bold=True)
    bb = draw.textbbox((0, 0), label, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    draw.text(((size - tw) // 2, int(size * 0.46) - th // 2 - bb[1] // 2), label, fill=bg_rgb, font=font)
    n1 = tex_gen.fbm(size, 14, 2, seed)
    alb = np.asarray(img, dtype=np.float32) * (0.94 + 0.12 * n1[..., None])
    h = 0.50 + 0.15 * n1
    r = np.full((size, size), 0.34, dtype=np.float32)
    tex_gen.save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=0.8)


def generate_all_textures():
    """Generate every procedural PBR triplet & bespoke emissive image into TEX_DIR."""
    tex_gen = _load_tex_gen()
    os.makedirs(TEX_DIR, exist_ok=True)

    # Architectural surfaces (refined fine-grain concrete, zero cow-spot pores!)
    _gen_weathered_concrete(TEX_DIR, "concrete_ext", base_rgb=(92, 96, 92), exterior=True, rough_base=0.86, seed=11)
    _gen_weathered_concrete(TEX_DIR, "concrete_int", base_rgb=(132, 128, 118), exterior=False, rough_base=0.85, seed=17)
    _gen_weathered_concrete(TEX_DIR, "concrete_soffit_warm", base_rgb=(176, 152, 118), exterior=False, rough_base=0.82, seed=19)
    _gen_weathered_concrete(TEX_DIR, "concrete_ceil", base_rgb=(112, 110, 104), exterior=False, rough_base=0.88, seed=23)
    _gen_mint_subway_tile(TEX_DIR, "tile_mint", seed=33)
    tex_gen.gen_tile(TEX_DIR, "tile_plinth", tile_rgb=(184, 180, 172), grout_rgb=(84, 82, 78),
                     rows=8, cols=8, stagger=False, rough_base=0.28, size=512, seed=37)
    _gen_cream_terrazzo(TEX_DIR, "terrazzo_floor", seed=41)

    # Metals & sleek fine-grain brushed stainless steel
    tex_gen.gen_metal(TEX_DIR, "steel_teal", base_rgb=(22, 58, 62), metallic=0.45, rough_base=0.44, brushed=False, seed=51)
    _gen_brushed_stainless(TEX_DIR, "stainless_brushed", base_rgb=(148, 152, 154), metallic=0.88, rough_base=0.28, seed=55)
    tex_gen.gen_metal(TEX_DIR, "chrome_polished", base_rgb=(226, 230, 234), metallic=0.96, rough_base=0.11, brushed=False, seed=59)
    tex_gen.gen_metal(TEX_DIR, "metal_dark", base_rgb=(26, 30, 34), metallic=0.62, rough_base=0.42, brushed=False, seed=63)
    _gen_brushed_stainless(TEX_DIR, "galvanized_duct", base_rgb=(128, 134, 138), metallic=0.72, rough_base=0.44, seed=65)
    tex_gen.gen_metal(TEX_DIR, "bronze_sconce", base_rgb=(82, 58, 38), metallic=0.82, rough_base=0.36, brushed=False, seed=69)
    _gen_perforated_drum(TEX_DIR, "drum_perforated", seed=67)

    # Laminate, molded resin, terrycloth, rubber, plastic, wood frame
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "laminate_cream", base_rgb=(202, 194, 174), rough_base=0.36, grime=0.07, seed=71)
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "fiberglass_base", base_rgb=(236, 234, 228), rough_base=0.24, grime=0.06, seed=75)
    tex_gen.gen_fabric(TEX_DIR, "towel_terry", base_rgb=(222, 218, 208), rough_base=0.92, seed=81)
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "rubber_black", base_rgb=(22, 24, 26), rough_base=0.82, grime=0.08, seed=85)
    tex_gen.gen_plaster_or_concrete(TEX_DIR, "plastic_bin_grey", base_rgb=(104, 106, 104), rough_base=0.58, grime=0.14, seed=89)
    tex_gen.gen_wood(TEX_DIR, "wood_oak_frame", base_rgb=(132, 90, 52), plank_cols=4, rough_base=0.52, size=256, seed=93)

    # Bespoke commercial laundromat graphics
    _gen_washer_fascia(TEX_DIR, "washer_fascia", seed=121)
    _gen_dryer_strip(TEX_DIR, "dryer_strip", seed=131)
    _gen_cork_bulletin(TEX_DIR, "cork_bulletin", seed=141)
    _gen_wall_clock(TEX_DIR, "wall_clock", seed=151)

    # Detergent box packs (4 vivid commercial colorways)
    _gen_detergent_pack(TEX_DIR, "pack_orange", (222, 76, 24), (248, 182, 42), "TIDE", seed=161)
    _gen_detergent_pack(TEX_DIR, "pack_blue", (28, 92, 178), (68, 192, 224), "SURF", seed=163)
    _gen_detergent_pack(TEX_DIR, "pack_teal", (22, 134, 122), (242, 212, 70), "GAIN", seed=165)
    _gen_detergent_pack(TEX_DIR, "pack_red", (188, 38, 42), (244, 212, 84), "OXY", seed=167)

    # Emissive textures
    _gen_sign_laundromat(os.path.join(TEX_DIR, "sign_laundromat.png"))
    _gen_vending_led(os.path.join(TEX_DIR, "vending_led.png"))
    _gen_dryer_warm_glow(os.path.join(TEX_DIR, "dryer_warm_glow.png"))
    print(f"[TEX_GEN] Generated all 24h Laundromat textures in {TEX_DIR}")


if "--gen-textures" in sys.argv:
    generate_all_textures()
    sys.exit(0)


# =============================================================================
# PART 2 — BLENDER 5.3 SCENE CONSTRUCTION & EXPORT
# =============================================================================

import bpy
import bmesh
from mathutils import Matrix, Vector
import blender_kit as bk


def ensure_textures_ready():
    """Invoke system python3 to generate textures if missing or if --regen-textures is passed."""
    sentinel = os.path.join(TEX_DIR, "dryer_warm_glow.png")
    if ("--regen-textures" in sys.argv) or (not os.path.exists(sentinel)):
        subprocess.check_call([os.environ.get("SHOP_PYTHON", "python3"), os.path.abspath(__file__), "--gen-textures"])


# -----------------------------------------------------------------------------
# Geometry Helpers (glTF coordinates: X right, Y up, Z toward street)
# -----------------------------------------------------------------------------

def local_to_world_gltf(origin, rot_y: float, lx: float, ly: float, lz: float):
    """Transform a local glTF offset (lx, ly, lz) rotated around +Y by rot_y to world glTF."""
    c, s = math.cos(rot_y), math.sin(rot_y)
    wx = origin[0] + lx * c + lz * s
    wy = origin[1] + ly
    wz = origin[2] - lx * s + lz * c
    return (wx, wy, wz)


def add_display_quad(name: str, center, width: float, height: float, mat,
                     parent=None, rot_y: float = 0.0, tilt_x: float = 0.0, thickness: float = 0.012):
    """Thin display panel with exact un-flipped [0..1] UV on front (+Z_gltf) face."""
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

    mat_r = Matrix.Rotation(rot_y, 4, "Z") @ Matrix.Rotation(-tilt_x, 4, "X")
    bmesh.ops.transform(bm, matrix=mat_r, verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=False, recalc_uvs=False)


def add_single_sided_glass_pane(name: str, center, width: float, height: float, mat,
                                parent=None, rot_y: float = 0.0):
    """Single-sided glass quad facing local +Z_gltf (rotated by rot_y). Zero double-wall haze."""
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


def add_single_sided_glass_disc(name: str, center, radius: float, mat,
                                parent=None, rot_y: float = 0.0, segs: int = 24):
    """Single-sided circular glass disc facing local +Z_gltf (for washer/dryer portholes)."""
    bm = bmesh.new()
    vc = bm.verts.new((0.0, 0.0, 0.0))
    ring = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        ring.append(bm.verts.new((radius * math.cos(ang), 0.0, radius * math.sin(ang))))
    uv_layer = bm.loops.layers.uv.verify()
    for i in range(segs):
        ni = (i + 1) % segs
        f = bm.faces.new((vc, ring[i], ring[ni]))
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * ni / segs
        uvs = [(0.5, 0.5), (0.5 + 0.5 * math.cos(a0), 0.5 + 0.5 * math.sin(a0)),
               (0.5 + 0.5 * math.cos(a1), 0.5 + 0.5 * math.sin(a1))]
        for loop, uv in zip(f.loops, uvs):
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


def add_sphere(name: str, center, radius: float, mat, parent=None, segs: int = 14, rings: int = 10,
               scale_xyz=(1.0, 1.0, 1.0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if scale_xyz != (1.0, 1.0, 1.0):
        bmesh.ops.scale(bm, vec=(scale_xyz[0], scale_xyz[2], scale_xyz[1]), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=True, uv_scale=2.0)


def add_porthole_ring(name: str, center, profile_rz: list[tuple[float, float]], mat,
                      parent=None, rot_y: float = 0.0, segs: int = 28):
    """Revolve a closed 2D cross-section (radius, z_local_gltf) around the local +Z_gltf axis."""
    bm = bmesh.new()
    n_prof = len(profile_rz)
    rings = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        ca, sa = math.cos(ang), math.sin(ang)
        ring = []
        for r, z_loc in profile_rz:
            ring.append(bm.verts.new((r * ca, -z_loc, r * sa)))
        rings.append(ring)
    for i in range(segs):
        r0 = rings[i]
        r1 = rings[(i + 1) % segs]
        for j in range(n_prof):
            nj = (j + 1) % n_prof
            bm.faces.new((r0[j], r1[j], r1[nj], r0[nj]))
    if rot_y:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    return bk.finalize_mesh(name, bm, mat, parent=parent, smooth=True, uv_scale=2.2)


def add_open_drum(name: str, center, radius: float, depth: float, mat,
                  parent=None, rot_y: float = 0.0, segs: int = 24):
    """Hollow recessed cylindrical drum facing local +Z_gltf with inward-facing walls + closed back wall."""
    bm = bmesh.new()
    front_ring = []
    back_ring = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        ca, sa = math.cos(ang), math.sin(ang)
        front_ring.append(bm.verts.new((radius * ca, 0.0, radius * sa)))
        back_ring.append(bm.verts.new((radius * ca, depth, radius * sa)))
    uv_layer = bm.loops.layers.uv.verify()
    for i in range(segs):
        ni = (i + 1) % segs
        f = bm.faces.new((front_ring[i], back_ring[i], back_ring[ni], front_ring[ni]))
        u0 = i / segs * 3.0
        u1 = (i + 1) / segs * 3.0
        for loop, uv in zip(f.loops, [(u0, 0.0), (u0, 1.0), (u1, 1.0), (u1, 0.0)]):
            loop[uv_layer].uv = uv
    vc = bm.verts.new((0.0, depth, 0.0))
    for i in range(segs):
        ni = (i + 1) % segs
        f = bm.faces.new((vc, back_ring[i], back_ring[ni]))
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * ni / segs
        for loop, uv in zip(f.loops, [
            (0.5, 0.5),
            (0.5 + 0.48 * math.cos(a0), 0.5 + 0.48 * math.sin(a0)),
            (0.5 + 0.48 * math.cos(a1), 0.5 + 0.48 * math.sin(a1)),
        ]):
            loop[uv_layer].uv = uv

    if rot_y:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*center), verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def add_clock_disc(name: str, center, radius: float, mat, parent=None, rot_y: float = 0.0, segs: int = 28):
    """Flat circular dial/glow disc with exact radial [0..1] UVs facing local +Z_gltf."""
    bm = bmesh.new()
    vc = bm.verts.new((0.0, 0.0, 0.0))
    ring = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        ring.append(bm.verts.new((radius * math.cos(ang), 0.0, radius * math.sin(ang))))
    uv_layer = bm.loops.layers.uv.verify()
    for i in range(segs):
        ni = (i + 1) % segs
        f = bm.faces.new((vc, ring[i], ring[ni]))
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * ni / segs
        for loop, uv in zip(f.loops, [
            (0.5, 0.5),
            (0.5 + 0.49 * math.cos(a0), 0.5 + 0.49 * math.sin(a0)),
            (0.5 + 0.49 * math.cos(a1), 0.5 + 0.49 * math.sin(a1)),
        ]):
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


def triangulate_all_ngons():
    """Triangulate all n-gons (faces with > 4 verts) across every mesh so MikkTSpace tangents emit 0 warnings."""
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        me = obj.data
        if not any(len(p.vertices) > 4 for p in me.polygons):
            continue
        bm = bmesh.new()
        bm.from_mesh(me)
        ngons = [f for f in bm.faces if len(f.verts) > 4]
        if ngons:
            bmesh.ops.triangulate(bm, faces=ngons, quad_method="BEAUTY", ngon_method="BEAUTY")
            bm.to_mesh(me)
        bm.free()


# -----------------------------------------------------------------------------
# Hero Prop & Zone Builders
# -----------------------------------------------------------------------------

def build_washer_unit(prefix: str, origin, rot_y: float, mats: dict, parts: list, parent=None, idx: int = 0):
    """Commercial brushed-stainless front-loading washing machine (`0.84m W x 1.12m H x 0.84m D`)
    with sculpted lathed chrome porthole bezel, rubber gasket, deep dark perforated inner drum,
    dark control fascia with glowing green/amber LEDs, coin slide, warning badge, and chrome lock."""
    w, h, d = 0.835, 1.12, 0.84
    hd = d * 0.5

    # Rear chassis strictly BEHIND recessed drum depth (drum ends at z = +0.025, chassis front at z = -0.06 -> 100% hollow drum!)
    parts.append(bk.add_box(f"{prefix}_body_rear", local_to_world_gltf(origin, rot_y, 0.0, h * 0.5, -0.24),
                            (w, h, 0.36), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.008))
    # Side cabinet walls spanning full depth so unit is 100% light-tight from the sides
    parts.append(bk.add_box(f"{prefix}_side_L", local_to_world_gltf(origin, rot_y, -w * 0.5 + 0.035, h * 0.5, 0.0),
                            (0.07, h, d), mats["stainless"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{prefix}_side_R", local_to_world_gltf(origin, rot_y, w * 0.5 - 0.035, h * 0.5, 0.0),
                            (0.07, h, d), mats["stainless"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{prefix}_top_cap", local_to_world_gltf(origin, rot_y, 0.0, h + 0.014, 0.0),
                            (w + 0.004, 0.028, d + 0.006), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box(f"{prefix}_front_bot", local_to_world_gltf(origin, rot_y, 0.0, 0.105, 0.27),
                            (w, 0.21, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box(f"{prefix}_seam_bot", local_to_world_gltf(origin, rot_y, 0.0, 0.212, hd + 0.002),
                            (w - 0.01, 0.008, 0.008), mats["metal_dark"], parent=parent, rot_y=rot_y))

    parts.append(bk.add_box(f"{prefix}_cheek_L", local_to_world_gltf(origin, rot_y, -0.325, 0.555, 0.27),
                            (0.185, 0.69, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(bk.add_box(f"{prefix}_cheek_R", local_to_world_gltf(origin, rot_y, 0.325, 0.555, 0.27),
                            (0.185, 0.69, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(bk.add_box(f"{prefix}_front_mid_top", local_to_world_gltf(origin, rot_y, 0.0, 0.855, 0.27),
                            (0.49, 0.09, 0.30), mats["stainless"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{prefix}_front_mid_bot", local_to_world_gltf(origin, rot_y, 0.0, 0.255, 0.27),
                            (0.49, 0.09, 0.30), mats["stainless"], parent=parent, rot_y=rot_y))
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            parts.append(bk.add_box(f"{prefix}_spandrel_{int(sx)}_{int(sy)}",
                                    local_to_world_gltf(origin, rot_y, sx * 0.215, 0.555 + sy * 0.225, 0.375),
                                    (0.11, 0.11, 0.09), mats["stainless"], parent=parent, rot_y=rot_y))

    # Upper control header box (Y = 0.90 to 1.12)
    parts.append(bk.add_box(f"{prefix}_hdr_box", local_to_world_gltf(origin, rot_y, 0.0, 1.01, 0.27),
                            (w, 0.22, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(add_display_quad(f"{prefix}_fascia", local_to_world_gltf(origin, rot_y, 0.0, 1.01, hd + 0.006),
                                  w - 0.055, 0.175, mats["washer_fascia"], parent=parent, rot_y=rot_y))
    # Crisp emerald-green & warm-amber glowing cycle LEDs (`emissive_washer_led` + `emissive_amber_led`)
    led_g_x = 0.095 if (idx % 2 == 0) else 0.065
    parts.append(bk.add_box(f"{prefix}_led_green", local_to_world_gltf(origin, rot_y, led_g_x, 1.018, hd + 0.014),
                            (0.052, 0.026, 0.008), mats["emissive_washer_led"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{prefix}_led_amber", local_to_world_gltf(origin, rot_y, 0.165, 1.018, hd + 0.014),
                            (0.028, 0.018, 0.008), mats["emissive_amber_led"], parent=parent, rot_y=rot_y))

    # Chrome coin slide mechanism + key lock cylinder + orange caution badge (signature Ref 05 detail!)
    parts.append(bk.add_box(f"{prefix}_coin_plate", local_to_world_gltf(origin, rot_y, 0.31, 1.01, hd + 0.018),
                            (0.088, 0.145, 0.024), mats["chrome"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(bk.add_box(f"{prefix}_coin_handle", local_to_world_gltf(origin, rot_y, 0.31, 0.99, hd + 0.036),
                            (0.032, 0.056, 0.026), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.004))
    parts.append(bk.add_box(f"{prefix}_keybox", local_to_world_gltf(origin, rot_y, 0.315, 0.835, hd + 0.012),
                            (0.072, 0.072, 0.022), mats["chrome"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(bk.add_cylinder(f"{prefix}_keycyl", local_to_world_gltf(origin, rot_y, 0.315, 0.835, hd + 0.024),
                                 0.020, 0.020, 0.014, mats["metal_dark"], parent=parent, segs=16, axis="X"))
    parts.append(bk.add_box(f"{prefix}_det_slot", local_to_world_gltf(origin, rot_y, -0.32, 0.835, hd + 0.006),
                            (0.074, 0.056, 0.012), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.003))
    # Small orange caution label beside latch handle (Ref 05!)
    parts.append(bk.add_box(f"{prefix}_warn_lbl", local_to_world_gltf(origin, rot_y, -0.345, 0.515, hd + 0.004),
                            (0.058, 0.086, 0.004), mats["metal_dark"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{prefix}_warn_hdr", local_to_world_gltf(origin, rot_y, -0.345, 0.546, hd + 0.006),
                            (0.054, 0.020, 0.004), mats["chair_orange"], parent=parent, rot_y=rot_y))

    # Sculpted lathed chrome porthole bezel + rubber gaskets + deep dark perforated drum
    port_c = local_to_world_gltf(origin, rot_y, 0.0, 0.555, hd)
    bezel_shadow_prof = [
        (0.242, -0.010), (0.292, -0.010), (0.295, 0.012), (0.278, 0.024), (0.242, 0.024),
    ]
    parts.append(add_porthole_ring(f"{prefix}_collar", port_c, bezel_shadow_prof,
                                   mats["rubber_black"], parent=parent, rot_y=rot_y, segs=28))
    chrome_prof = [
        (0.205, 0.008), (0.212, 0.044), (0.232, 0.062), (0.262, 0.062),
        (0.282, 0.044), (0.286, 0.016), (0.274, 0.006), (0.215, 0.006),
    ]
    parts.append(add_porthole_ring(f"{prefix}_chrome_bezel", port_c, chrome_prof,
                                   mats["chrome"], parent=parent, rot_y=rot_y, segs=32))
    gasket_prof = [
        (0.178, -0.065), (0.208, -0.065), (0.212, 0.026), (0.194, 0.036), (0.178, 0.018),
    ]
    parts.append(add_porthole_ring(f"{prefix}_gasket", port_c, gasket_prof,
                                   mats["rubber_black"], parent=parent, rot_y=rot_y, segs=28))

    drum_c = local_to_world_gltf(origin, rot_y, 0.0, 0.555, hd - 0.055)
    parts.append(add_open_drum(f"{prefix}_drum", drum_c, 0.196, 0.34,
                               mats["drum_perforated"], parent=parent, rot_y=rot_y, segs=24))
    for b_i in range(3):
        ang = math.radians(b_i * 120.0 + idx * 35.0)
        bx = 0.165 * math.cos(ang)
        by = 0.555 + 0.165 * math.sin(ang)
        parts.append(bk.add_box(f"{prefix}_baffle_{b_i}",
                                local_to_world_gltf(origin, rot_y, bx, by, hd - 0.22),
                                (0.026, 0.032, 0.26), mats["stainless"], parent=parent, rot_y=rot_y, rot_z=ang))

    parts.append(bk.add_box(f"{prefix}_handle_base", local_to_world_gltf(origin, rot_y, -0.258, 0.555, hd + 0.055),
                            (0.095, 0.036, 0.032), mats["rubber_black"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box(f"{prefix}_hinge_R", local_to_world_gltf(origin, rot_y, 0.288, 0.555, hd + 0.024),
                            (0.034, 0.095, 0.034), mats["chrome"], parent=parent, rot_y=rot_y, bevel=0.004))

    return add_single_sided_glass_disc(
        f"{prefix}_glass", local_to_world_gltf(origin, rot_y, 0.0, 0.555, hd + 0.028),
        0.204, mats["glass_washer_porthole"], parent=parent, rot_y=rot_y, segs=24,
    )


def build_stacked_dryer_unit(prefix: str, origin, rot_y: float, mats: dict, parts: list, glass_list: list,
                             parent=None, idx: int = 0):
    """Double-stacked commercial stainless-steel tumble dryer (`1.02m W x 2.18m H x 0.90m D`)
    with 2 large circular porthole drums, central dual-coin strip, and rich warm golden-amber upper drum glow."""
    w, h, d = 1.02, 2.18, 0.90
    hd = d * 0.5

    parts.append(bk.add_box(f"{prefix}_kick", local_to_world_gltf(origin, rot_y, 0.0, 0.07, -0.02),
                            (w - 0.01, 0.14, d - 0.04), mats["metal_dark"], parent=parent, rot_y=rot_y))
    # Rear chassis strictly BEHIND drum depth (drum ends at z = -0.005, chassis front at z = -0.10 -> 100% hollow & glowing!)
    parts.append(bk.add_box(f"{prefix}_chassis", local_to_world_gltf(origin, rot_y, 0.0, 1.16, -0.275),
                            (w, h - 0.14, 0.35), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.008))
    parts.append(bk.add_box(f"{prefix}_side_L", local_to_world_gltf(origin, rot_y, -w * 0.5 + 0.04, 1.16, 0.0),
                            (0.08, h - 0.14, d), mats["stainless"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{prefix}_side_R", local_to_world_gltf(origin, rot_y, w * 0.5 - 0.04, 1.16, 0.0),
                            (0.08, h - 0.14, d), mats["stainless"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box(f"{prefix}_top_deck", local_to_world_gltf(origin, rot_y, 0.0, h - 0.03, 0.0),
                            (w, 0.06, d), mats["stainless"], parent=parent, rot_y=rot_y))

    parts.append(bk.add_box(f"{prefix}_cheek_L", local_to_world_gltf(origin, rot_y, -0.425, 1.16, 0.265),
                            (0.17, h - 0.14, 0.37), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box(f"{prefix}_cheek_R", local_to_world_gltf(origin, rot_y, 0.425, 1.16, 0.265),
                            (0.17, h - 0.14, 0.37), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box(f"{prefix}_hdr_top", local_to_world_gltf(origin, rot_y, 0.0, 2.11, 0.265),
                            (w, 0.14, 0.37), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box(f"{prefix}_badge", local_to_world_gltf(origin, rot_y, -0.39, 2.12, hd + 0.006),
                            (0.11, 0.026, 0.008), mats["chair_orange"], parent=parent, rot_y=rot_y))

    parts.append(bk.add_box(f"{prefix}_mid_box", local_to_world_gltf(origin, rot_y, 0.0, 1.16, 0.265),
                            (w, 0.28, 0.37), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(add_display_quad(f"{prefix}_ctrl_strip", local_to_world_gltf(origin, rot_y, 0.0, 1.16, hd + 0.006),
                                  w - 0.05, 0.23, mats["dryer_strip"], parent=parent, rot_y=rot_y))
    for lx, m_led in ((-0.36, mats["emissive_washer_led"]), (0.14, mats["emissive_amber_led"])):
        parts.append(bk.add_box(f"{prefix}_led_{int(lx*100)}", local_to_world_gltf(origin, rot_y, lx, 1.19, hd + 0.014),
                                (0.042, 0.018, 0.008), m_led, parent=parent, rot_y=rot_y))

    parts.append(bk.add_box(f"{prefix}_bot_band", local_to_world_gltf(origin, rot_y, 0.0, 0.18, 0.265),
                            (w, 0.08, 0.37), mats["stainless"], parent=parent, rot_y=rot_y))

    for tier, cy, is_lit in (("lower", 0.61, idx in (1, 3)), ("upper", 1.67, True)):
        for sx in (-1.0, 1.0):
            for sy in (-1.0, 1.0):
                parts.append(bk.add_box(f"{prefix}_{tier}_sp_{int(sx)}_{int(sy)}",
                                        local_to_world_gltf(origin, rot_y, sx * 0.295, cy + sy * 0.295, 0.395),
                                        (0.16, 0.16, 0.11), mats["stainless"], parent=parent, rot_y=rot_y))
        port_c = local_to_world_gltf(origin, rot_y, 0.0, cy, hd)
        outer_gasket = [
            (0.325, -0.012), (0.382, -0.012), (0.386, 0.014), (0.368, 0.024), (0.325, 0.024),
        ]
        parts.append(add_porthole_ring(f"{prefix}_{tier}_ogask", port_c, outer_gasket,
                                       mats["rubber_black"], parent=parent, rot_y=rot_y, segs=30))
        bezel_prof = [
            (0.292, 0.006), (0.298, 0.044), (0.318, 0.058), (0.352, 0.058),
            (0.370, 0.040), (0.372, 0.014), (0.358, 0.004), (0.300, 0.004),
        ]
        parts.append(add_porthole_ring(f"{prefix}_{tier}_bezel", port_c, bezel_prof,
                                       mats["chrome"], parent=parent, rot_y=rot_y, segs=32))
        inner_gask = [
            (0.268, -0.065), (0.296, -0.065), (0.298, 0.024), (0.282, 0.032), (0.268, 0.016),
        ]
        parts.append(add_porthole_ring(f"{prefix}_{tier}_igask", port_c, inner_gask,
                                       mats["rubber_black"], parent=parent, rot_y=rot_y, segs=28))

        drum_c = local_to_world_gltf(origin, rot_y, 0.0, cy, hd - 0.055)
        parts.append(add_open_drum(f"{prefix}_{tier}_drum", drum_c, 0.288, 0.40,
                                   mats["drum_perforated"], parent=parent, rot_y=rot_y, segs=26))
        for b_i in range(3):
            ang = math.radians(b_i * 120.0 + idx * 42.0 + (20.0 if tier == "upper" else 0.0))
            bx = 0.252 * math.cos(ang)
            by = cy + 0.252 * math.sin(ang)
            parts.append(bk.add_box(f"{prefix}_{tier}_baf_{b_i}",
                                    local_to_world_gltf(origin, rot_y, bx, by, hd - 0.25),
                                    (0.030, 0.040, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, rot_z=ang))

        # Warm golden-amber glowing radial interior drum light (`emissive_dryer_warm`!)
        if is_lit:
            glow_mat = mats["emissive_dryer_warm"] if tier == "upper" else mats["emissive_dryer_dim"]
            parts.append(add_clock_disc(
                f"{prefix}_{tier}_warm_back", local_to_world_gltf(origin, rot_y, 0.0, cy, hd - 0.425),
                0.282, glow_mat, parent=parent, rot_y=rot_y, segs=24,
            ))

        parts.append(bk.add_box(f"{prefix}_{tier}_handle", local_to_world_gltf(origin, rot_y, 0.345, cy, hd + 0.054),
                                (0.040, 0.13, 0.030), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
        parts.append(bk.add_box(f"{prefix}_{tier}_hinge", local_to_world_gltf(origin, rot_y, -0.376, cy, hd + 0.024),
                                (0.032, 0.11, 0.032), mats["chrome"], parent=parent, rot_y=rot_y, bevel=0.004))

        glass_list.append(add_single_sided_glass_disc(
            f"{prefix}_{tier}_glass", local_to_world_gltf(origin, rot_y, 0.0, cy, hd + 0.026),
            0.292, mats["glass_washer_porthole"], parent=parent, rot_y=rot_y, segs=24,
        ))


def build_vending_machine(origin, rot_y: float, mats: dict, parent=None):
    """Brushed-steel detergent & snack vending machine with illuminated showcase shelves stocked
    with colorful 3D detergent packs, glowing orange LED readout (`emissive_vending_led`), and clear glass front."""
    parts = []
    w, h, d = 1.06, 1.88, 0.78
    hd = d * 0.5

    for sx in (-0.42, 0.42):
        for sz in (-0.28, 0.28):
            parts.append(bk.add_cylinder(f"vend_foot_{int(sx*10)}_{int(sz*10)}",
                                         local_to_world_gltf(origin, rot_y, sx, 0.025, sz),
                                         0.026, 0.022, 0.05, mats["metal_dark"], parent=parent, segs=10))
    parts.append(bk.add_box("vend_back", local_to_world_gltf(origin, rot_y, 0.0, 0.965, -0.14),
                            (w, h - 0.05, 0.50), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.008))
    parts.append(bk.add_box("vend_side_L", local_to_world_gltf(origin, rot_y, -w * 0.5 + 0.045, 0.965, 0.24),
                            (0.09, h - 0.05, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box("vend_side_R", local_to_world_gltf(origin, rot_y, w * 0.5 - 0.145, 0.965, 0.24),
                            (0.29, h - 0.05, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box("vend_top", local_to_world_gltf(origin, rot_y, 0.0, h - 0.055, 0.24),
                            (w, 0.11, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box("vend_bot", local_to_world_gltf(origin, rot_y, 0.0, 0.29, 0.24),
                            (w, 0.48, 0.30), mats["stainless"], parent=parent, rot_y=rot_y, bevel=0.006))

    bay_cx = -0.10
    bay_w = 0.68
    parts.append(bk.add_box("vend_light_back", local_to_world_gltf(origin, rot_y, bay_cx, 1.15, 0.116),
                            (bay_w, 1.24, 0.016), mats["emissive_vending_interior"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box("vend_light_top", local_to_world_gltf(origin, rot_y, bay_cx, 1.755, 0.24),
                            (bay_w - 0.04, 0.02, 0.08), mats["emissive_fluorescent_cool"], parent=parent, rot_y=rot_y))

    pack_mats = [mats["pack_orange"], mats["pack_blue"], mats["pack_teal"], mats["pack_red"]]
    shelf_ys = (0.62, 0.91, 1.20, 1.49)
    for row_i, sy in enumerate(shelf_ys):
        parts.append(bk.add_box(f"vend_shelf_{row_i}", local_to_world_gltf(origin, rot_y, bay_cx, sy, 0.23),
                                (bay_w, 0.018, 0.23), mats["metal_dark"], parent=parent, rot_y=rot_y))
        for col_i in range(4):
            px = bay_cx - 0.24 + col_i * 0.16
            pm = pack_mats[(row_i * 2 + col_i) % len(pack_mats)]
            ph = 0.20 if (row_i % 2 == 0) else 0.18
            pw = 0.115
            parts.append(bk.add_box(f"vend_pack_{row_i}_{col_i}",
                                    local_to_world_gltf(origin, rot_y, px, sy + 0.01 + ph * 0.5, 0.255),
                                    (pw, ph, 0.095), pm, parent=parent, rot_y=rot_y, bevel=0.005, fit_01=True))
            parts.append(bk.add_cylinder(f"vend_coil_{row_i}_{col_i}",
                                         local_to_world_gltf(origin, rot_y, px, sy + 0.032, 0.315),
                                         0.022, 0.022, 0.020, mats["chrome"], parent=parent, segs=10, axis="Z"))

    for fx, fy, sx, sy in (
        (bay_cx, 1.77, bay_w + 0.04, 0.032),
        (bay_cx, 0.53, bay_w + 0.04, 0.032),
        (bay_cx - bay_w * 0.5 - 0.012, 1.15, 0.028, 1.27),
        (bay_cx + bay_w * 0.5 + 0.012, 1.15, 0.028, 1.27),
    ):
        parts.append(bk.add_box(f"vend_frm_{int(fx*100)}_{int(fy*100)}",
                                local_to_world_gltf(origin, rot_y, fx, fy, hd + 0.004),
                                (sx, sy, 0.022), mats["metal_dark"], parent=parent, rot_y=rot_y))

    rx = 0.385
    parts.append(bk.add_box("vend_ctrl_bezel", local_to_world_gltf(origin, rot_y, rx, 1.15, hd + 0.008),
                            (0.20, 0.92, 0.024), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(add_display_quad("vend_led_screen", local_to_world_gltf(origin, rot_y, rx, 1.50, hd + 0.023),
                                  0.155, 0.062, mats["emissive_vending_led"], parent=parent, rot_y=rot_y))
    for kr in range(4):
        for kc in range(3):
            kx = rx - 0.045 + kc * 0.045
            ky = 1.32 - kr * 0.045
            parts.append(bk.add_box(f"vend_key_{kr}_{kc}", local_to_world_gltf(origin, rot_y, kx, ky, hd + 0.024),
                                    (0.028, 0.028, 0.012), mats["chrome"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box("vend_bill_slot", local_to_world_gltf(origin, rot_y, rx, 1.02, hd + 0.022),
                            (0.11, 0.075, 0.018), mats["rubber_black"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box("vend_bill_led", local_to_world_gltf(origin, rot_y, rx, 1.04, hd + 0.032),
                            (0.065, 0.008, 0.005), mats["emissive_washer_led"], parent=parent, rot_y=rot_y))
    parts.append(bk.add_box("vend_coin_ret", local_to_world_gltf(origin, rot_y, rx, 0.80, hd + 0.016),
                            (0.10, 0.11, 0.024), mats["rubber_black"], parent=parent, rot_y=rot_y))

    parts.append(bk.add_box("vend_chute_outer", local_to_world_gltf(origin, rot_y, bay_cx, 0.28, hd + 0.006),
                            (0.56, 0.24, 0.024), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.006))
    parts.append(bk.add_box("vend_chute_flap", local_to_world_gltf(origin, rot_y, bay_cx, 0.28, hd + 0.016),
                            (0.48, 0.16, 0.014), mats["rubber_black"], parent=parent, rot_y=rot_y))

    body_obj = bk.join_objects_into("vending_machine_detergent", parts, parent=parent)
    glass_obj = add_single_sided_glass_pane(
        "glass_vending_front", local_to_world_gltf(origin, rot_y, bay_cx, 1.15, hd - 0.004),
        bay_w, 1.22, mats["glass_vending"], parent=parent, rot_y=rot_y,
    )
    return body_obj, glass_obj


def build_folding_table(name: str, center_xz: tuple[float, float], mats: dict, parts: list,
                        with_towels: bool = False, parent=None):
    """Commercial laundromat folding table (`1.74m W along X x 0.84m H x 0.78m D along Z`)
    with pale cream laminate top, brushed stainless tubular legs, apron rails, and lower shelf."""
    cx, cz = center_xz
    tw, th, td = 1.74, 0.84, 0.78
    top_t = 0.042

    parts.append(bk.add_box(f"{name}_top", (cx, th - top_t * 0.5, cz), (tw, top_t, td),
                            mats["laminate_cream"], parent=parent, bevel=0.008))
    apron_y = th - top_t - 0.024
    parts.append(bk.add_box(f"{name}_apron_F", (cx, apron_y, cz + td * 0.5 - 0.052), (tw - 0.10, 0.046, 0.024),
                            mats["stainless"], parent=parent))
    parts.append(bk.add_box(f"{name}_apron_B", (cx, apron_y, cz - td * 0.5 + 0.052), (tw - 0.10, 0.046, 0.024),
                            mats["stainless"], parent=parent))
    parts.append(bk.add_box(f"{name}_apron_L", (cx - tw * 0.5 + 0.052, apron_y, cz), (0.024, 0.046, td - 0.10),
                            mats["stainless"], parent=parent))
    parts.append(bk.add_box(f"{name}_apron_R", (cx + tw * 0.5 - 0.052, apron_y, cz), (0.024, 0.046, td - 0.10),
                            mats["stainless"], parent=parent))

    leg_dx = tw * 0.5 - 0.062
    leg_dz = td * 0.5 - 0.062
    leg_h = th - top_t
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            lx = cx + sx * leg_dx
            lz = cz + sz * leg_dz
            parts.append(bk.add_cylinder(f"{name}_leg_{int(sx)}_{int(sz)}", (lx, leg_h * 0.5 + 0.012, lz),
                                         0.020, 0.020, leg_h - 0.024, mats["stainless"], parent=parent, segs=14))
            parts.append(bk.add_cylinder(f"{name}_foot_{int(sx)}_{int(sz)}", (lx, 0.012, lz),
                                         0.023, 0.020, 0.024, mats["rubber_black"], parent=parent, segs=12))

    shelf_y = 0.23
    parts.append(bk.add_box(f"{name}_shelf", (cx, shelf_y, cz), (tw - 0.12, 0.026, td - 0.12),
                            mats["stainless"], parent=parent, bevel=0.005))
    parts.append(bk.add_box(f"{name}_shelf_rail_F", (cx, shelf_y - 0.013, cz + leg_dz), (tw - 0.12, 0.030, 0.020),
                            mats["stainless"], parent=parent))
    parts.append(bk.add_box(f"{name}_shelf_rail_B", (cx, shelf_y - 0.013, cz - leg_dz), (tw - 0.12, 0.030, 0.020),
                            mats["stainless"], parent=parent))

    if with_towels:
        tx, tz = cx - tw * 0.5 + 0.22, cz + td * 0.5 - 0.20
        for k in range(3):
            ty = th + 0.022 + k * 0.042
            rot = (-0.05, 0.04, -0.02)[k]
            parts.append(bk.add_box(f"{name}_towel_{k}", (tx, ty, tz), (0.32, 0.042, 0.24),
                                    mats["towel_terry"], parent=parent, rot_y=rot, bevel=0.014, bevel_segs=3, smooth=True))


def build_wire_laundry_cart(name: str, center_xz: tuple[float, float], rot_y: float, mats: dict,
                            parts: list, parent=None):
    """Commercial wheeled chrome wire laundry cart (`0.52m W x 0.72m basket H x 0.62m L`)
    with 4 swivel casters, open wire-grid basket, dark rubber rim bumper, and tall overhead hanging rail (`1.66m H`)."""
    origin = (center_xz[0], 0.0, center_xz[1])
    bw, bl = 0.52, 0.62
    base_y = 0.14
    bot_y = 0.42
    top_y = 0.72

    for sx in (-0.22, 0.22):
        for sz in (-0.26, 0.26):
            parts.append(bk.add_cylinder(f"{name}_whl_{int(sx*10)}_{int(sz*10)}",
                                         local_to_world_gltf(origin, rot_y, sx, 0.044, sz),
                                         0.044, 0.044, 0.024, mats["rubber_black"], parent=parent, segs=14, axis="X"))
            parts.append(bk.add_cylinder(f"{name}_hub_{int(sx*10)}_{int(sz*10)}",
                                         local_to_world_gltf(origin, rot_y, sx, 0.044, sz),
                                         0.019, 0.019, 0.028, mats["chrome"], parent=parent, segs=10, axis="X"))
            parts.append(bk.add_box(f"{name}_fork_{int(sx*10)}_{int(sz*10)}",
                                    local_to_world_gltf(origin, rot_y, sx, 0.090, sz),
                                    (0.030, 0.086, 0.034), mats["stainless"], parent=parent, rot_y=rot_y))

    corners_b = [(-0.22, -0.26), (0.22, -0.26), (0.22, 0.26), (-0.22, 0.26)]
    for i in range(4):
        x0, z0 = corners_b[i]
        x1, z1 = corners_b[(i + 1) % 4]
        parts.append(add_tube_segment(f"{name}_base_{i}",
                                      local_to_world_gltf(origin, rot_y, x0, base_y, z0),
                                      local_to_world_gltf(origin, rot_y, x1, base_y, z1),
                                      0.012, mats["chrome"], parent=parent, segs=8))
        parts.append(add_tube_segment(f"{name}_leg_{i}",
                                      local_to_world_gltf(origin, rot_y, x0, base_y, z0),
                                      local_to_world_gltf(origin, rot_y, x0 * 0.94, bot_y, z0 * 0.94),
                                      0.011, mats["chrome"], parent=parent, segs=8))
    parts.append(add_tube_segment(f"{name}_base_mid",
                                  local_to_world_gltf(origin, rot_y, -0.22, base_y, 0.0),
                                  local_to_world_gltf(origin, rot_y, 0.22, base_y, 0.0),
                                  0.010, mats["chrome"], parent=parent, segs=8))

    ring_levels = (
        (bot_y, 0.42, 0.52, 0.008, mats["chrome"]),
        (bot_y + 0.10, 0.45, 0.55, 0.005, mats["chrome"]),
        (bot_y + 0.20, 0.48, 0.58, 0.005, mats["chrome"]),
        (top_y, bw, bl, 0.013, mats["rubber_black"]),
    )
    for r_i, (ry, rw, rl, rad, rmat) in enumerate(ring_levels):
        pts = [(-rw * 0.5, -rl * 0.5), (rw * 0.5, -rl * 0.5), (rw * 0.5, rl * 0.5), (-rw * 0.5, rl * 0.5)]
        for k in range(4):
            x0, z0 = pts[k]
            x1, z1 = pts[(k + 1) % 4]
            parts.append(add_tube_segment(f"{name}_ring_{r_i}_{k}",
                                          local_to_world_gltf(origin, rot_y, x0, ry, z0),
                                          local_to_world_gltf(origin, rot_y, x1, ry, z1),
                                          rad, rmat, parent=parent, segs=8))

    for frac in (-1.0, -0.6, -0.2, 0.2, 0.6, 1.0):
        for sgn in (-1.0, 1.0):
            parts.append(add_tube_segment(f"{name}_wv_fb_{int(frac*10)}_{int(sgn)}",
                                          local_to_world_gltf(origin, rot_y, frac * 0.21, bot_y, sgn * 0.26),
                                          local_to_world_gltf(origin, rot_y, frac * 0.26, top_y, sgn * 0.31),
                                          0.0042, mats["chrome"], parent=parent, segs=6))
            parts.append(add_tube_segment(f"{name}_wv_lr_{int(frac*10)}_{int(sgn)}",
                                          local_to_world_gltf(origin, rot_y, sgn * 0.21, bot_y, frac * 0.26),
                                          local_to_world_gltf(origin, rot_y, sgn * 0.26, top_y, frac * 0.31),
                                          0.0042, mats["chrome"], parent=parent, segs=6))
    for frac in (-0.6, -0.2, 0.2, 0.6):
        parts.append(add_tube_segment(f"{name}_bg_x_{int(frac*10)}",
                                      local_to_world_gltf(origin, rot_y, frac * 0.21, bot_y, -0.26),
                                      local_to_world_gltf(origin, rot_y, frac * 0.21, bot_y, 0.26),
                                      0.0042, mats["chrome"], parent=parent, segs=6))
        parts.append(add_tube_segment(f"{name}_bg_z_{int(frac*10)}",
                                      local_to_world_gltf(origin, rot_y, -0.21, bot_y, frac * 0.26),
                                      local_to_world_gltf(origin, rot_y, 0.21, bot_y, frac * 0.26),
                                      0.0042, mats["chrome"], parent=parent, segs=6))

    rail_h = 1.66
    rail_x = 0.235
    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        parts.append(add_tube_segment(f"{name}_pole_{tag}",
                                      local_to_world_gltf(origin, rot_y, sgn * rail_x, base_y, 0.0),
                                      local_to_world_gltf(origin, rot_y, sgn * rail_x, rail_h, 0.0),
                                      0.011, mats["chrome"], parent=parent, segs=10))
    parts.append(add_tube_segment(f"{name}_pole_top",
                                  local_to_world_gltf(origin, rot_y, -rail_x, rail_h, 0.0),
                                  local_to_world_gltf(origin, rot_y, rail_x, rail_h, 0.0),
                                  0.011, mats["chrome"], parent=parent, segs=10))


def build_molded_waiting_chair(name: str, center_xz: tuple[float, float], rot_y: float,
                               mat_shell, mats: dict, parent=None):
    """Standalone named mid-century molded scoop-shell waiting chair (`chair_wait_01..05`).
    Genuine lofted double-curved shell (seat top strictly at Y = 0.45m, rounded crest at Y = 0.89m)
    on a sleek matte-black steel T-pedestal base matching Refs 02 & 04."""
    origin = (center_xz[0], 0.0, center_xz[1])
    parts = []

    stations = [
        (0.245, 0.405, 0.215, 0.000),
        (0.235, 0.440, 0.235, 0.008),
        (0.180, 0.450, 0.245, 0.018),
        (0.080, 0.444, 0.248, 0.026),
        (-0.040, 0.442, 0.242, 0.036),
        (-0.135, 0.468, 0.228, 0.044),
        (-0.185, 0.540, 0.216, 0.040),
        (-0.215, 0.635, 0.212, 0.032),
        (-0.238, 0.735, 0.205, 0.022),
        (-0.252, 0.830, 0.186, 0.010),
        (-0.258, 0.885, 0.145, 0.000),
    ]
    n_u = 9
    shell_t = 0.014

    bm = bmesh.new()
    top_grid = []
    bot_grid = []
    for s_i, (zl, yl, hw, lip) in enumerate(stations):
        if s_i == 0:
            dz, dy = stations[1][0] - zl, stations[1][1] - yl
        elif s_i == len(stations) - 1:
            dz, dy = zl - stations[s_i - 1][0], yl - stations[s_i - 1][1]
        else:
            dz, dy = stations[s_i + 1][0] - stations[s_i - 1][0], stations[s_i + 1][1] - stations[s_i - 1][1]
        tlen = max(math.hypot(dz, dy), 1e-5)
        nz = -dy / tlen
        ny = dz / tlen

        row_top = []
        row_bot = []
        for u_i in range(n_u):
            u = -1.0 + 2.0 * u_i / (n_u - 1)
            x_loc = u * hw
            edge_u2 = u * u
            back_blend = max(0.0, min(1.0, (yl - 0.46) / 0.20))
            dy_scoop = lip * edge_u2 * (1.0 - 0.55 * back_blend)
            dz_scoop = lip * edge_u2 * (0.85 * back_blend)
            zt = zl + dz_scoop
            yt = yl + dy_scoop
            zb = zt + nz * shell_t
            yb = yt + ny * shell_t
            row_top.append(bm.verts.new((x_loc, -zt, yt)))
            row_bot.append(bm.verts.new((x_loc, -zb, yb)))
        top_grid.append(row_top)
        bot_grid.append(row_bot)

    n_s = len(stations)
    for s in range(n_s - 1):
        for u in range(n_u - 1):
            bm.faces.new((top_grid[s][u], top_grid[s][u + 1], top_grid[s + 1][u + 1], top_grid[s + 1][u]))
            bm.faces.new((bot_grid[s][u], bot_grid[s + 1][u], bot_grid[s + 1][u + 1], bot_grid[s][u + 1]))
    for s in range(n_s - 1):
        bm.faces.new((top_grid[s][0], top_grid[s + 1][0], bot_grid[s + 1][0], bot_grid[s][0]))
        bm.faces.new((top_grid[s][-1], bot_grid[s][-1], bot_grid[s + 1][-1], top_grid[s + 1][-1]))
    for u in range(n_u - 1):
        bm.faces.new((top_grid[0][u], bot_grid[0][u], bot_grid[0][u + 1], top_grid[0][u + 1]))
        bm.faces.new((top_grid[-1][u], top_grid[-1][u + 1], bot_grid[-1][u + 1], bot_grid[-1][u]))

    if rot_y:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=bk.to_b(*origin), verts=bm.verts)
    parts.append(bk.finalize_mesh(f"{name}_shell", bm, mat_shell, parent=parent, smooth=True, uv_scale=1.6))

    # Sleek matte-black steel T-pedestal base (exact silhouette from Refs 02 & 04!)
    parts.append(bk.add_box(f"{name}_mount", local_to_world_gltf(origin, rot_y, 0.0, 0.415, 0.01),
                            (0.24, 0.036, 0.26), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(bk.add_box(f"{name}_post", local_to_world_gltf(origin, rot_y, 0.0, 0.215, -0.02),
                            (0.068, 0.39, 0.088), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
    # Front-to-back skid foot bar resting cleanly at Y = 0.0 (inverted-T pedestal!)
    parts.append(bk.add_box(f"{name}_foot_skid", local_to_world_gltf(origin, rot_y, 0.0, 0.020, 0.01),
                            (0.064, 0.040, 0.46), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.005))
    parts.append(bk.add_box(f"{name}_foot_rear_bar", local_to_world_gltf(origin, rot_y, 0.0, 0.020, -0.19),
                            (0.32, 0.034, 0.056), mats["metal_dark"], parent=parent, rot_y=rot_y, bevel=0.004))
    for gx, gz in ((-0.14, -0.19), (0.14, -0.19), (0.0, 0.22)):
        parts.append(bk.add_cylinder(f"{name}_pad_{int(gx*100)}_{int(gz*100)}",
                                     local_to_world_gltf(origin, rot_y, gx, 0.005, gz),
                                     0.024, 0.024, 0.010, mats["rubber_black"], parent=parent, segs=10))

    return bk.join_objects_into(name, parts, parent=parent)


def build_wall_sconce(prefix: str, pos, rot_y: float, mats: dict, parts: list, parent=None):
    """Substantial vintage bronze & glowing warm-amber glass jar bulkhead wall sconce (`emissive_sconce_warm`)."""
    # Bronze wall backplate
    parts.append(bk.add_cylinder(f"{prefix}_plate", local_to_world_gltf(pos, rot_y, 0.0, 0.0, 0.016),
                                 0.078, 0.072, 0.032, mats["bronze_sconce"], parent=parent, segs=20, axis="Z"))
    # Curved industrial arm
    parts.append(add_tube_segment(f"{prefix}_arm1",
                                  local_to_world_gltf(pos, rot_y, 0.0, 0.0, 0.020),
                                  local_to_world_gltf(pos, rot_y, 0.0, 0.035, 0.155),
                                  0.017, mats["bronze_sconce"], parent=parent, segs=10))
    parts.append(add_tube_segment(f"{prefix}_arm2",
                                  local_to_world_gltf(pos, rot_y, 0.0, 0.035, 0.155),
                                  local_to_world_gltf(pos, rot_y, 0.0, -0.028, 0.180),
                                  0.017, mats["bronze_sconce"], parent=parent, segs=10))
    # Bronze flanged socket bell
    parts.append(bk.add_cylinder(f"{prefix}_cap", local_to_world_gltf(pos, rot_y, 0.0, -0.056, 0.180),
                                 0.064, 0.044, 0.056, mats["bronze_sconce"], parent=parent, segs=18))
    # Rich glowing warm amber glass jar dome (`emissive_sconce_warm`)
    parts.append(add_sphere(f"{prefix}_bulb", local_to_world_gltf(pos, rot_y, 0.0, -0.155, 0.180),
                            0.074, mats["emissive_sconce_warm"], parent=parent, segs=16, rings=12,
                            scale_xyz=(0.94, 1.34, 0.94)))
    # Protective bronze wire guard ring around glass jar
    parts.append(bk.add_cylinder(f"{prefix}_guard", local_to_world_gltf(pos, rot_y, 0.0, -0.145, 0.180),
                                 0.080, 0.080, 0.014, mats["bronze_sconce"], parent=parent, segs=18))


def build_trash_bin(center_xz: tuple[float, float], mats: dict, parts: list, parent=None):
    """Tapered grey commercial laundromat plastic trash bin with rolled top rim (rear-left)."""
    cx, cz = center_xz
    bm = bmesh.new()
    bw0, bd0 = 0.16, 0.135
    bw1, bd1 = 0.21, 0.175
    h = 0.76
    bverts = [
        bm.verts.new((-bw0, -bd0, 0.0)), bm.verts.new((bw0, -bd0, 0.0)),
        bm.verts.new((bw0, bd0, 0.0)), bm.verts.new((-bw0, bd0, 0.0)),
    ]
    tverts = [
        bm.verts.new((-bw1, -bd1, h)), bm.verts.new((bw1, -bd1, h)),
        bm.verts.new((bw1, bd1, h)), bm.verts.new((-bw1, bd1, h)),
    ]
    bm.faces.new(list(reversed(bverts)))
    for i in range(4):
        ni = (i + 1) % 4
        bm.faces.new((bverts[i], bverts[ni], tverts[ni], tverts[i]))
    iverts = [
        bm.verts.new((-bw1 + 0.025, -bd1 + 0.025, h)),
        bm.verts.new((bw1 - 0.025, -bd1 + 0.025, h)),
        bm.verts.new((bw1 - 0.025, bd1 - 0.025, h)),
        bm.verts.new((-bw1 + 0.025, bd1 - 0.025, h)),
    ]
    dverts = [
        bm.verts.new((-bw1 + 0.032, -bd1 + 0.032, h - 0.14)),
        bm.verts.new((bw1 - 0.032, -bd1 + 0.032, h - 0.14)),
        bm.verts.new((bw1 - 0.032, bd1 - 0.032, h - 0.14)),
        bm.verts.new((-bw1 + 0.032, bd1 - 0.032, h - 0.14)),
    ]
    for i in range(4):
        ni = (i + 1) % 4
        bm.faces.new((tverts[i], tverts[ni], iverts[ni], iverts[i]))
        bm.faces.new((iverts[i], iverts[ni], dverts[ni], dverts[i]))
    bm.faces.new(dverts)
    bmesh.ops.translate(bm, vec=bk.to_b(cx, 0.0, cz), verts=bm.verts)
    parts.append(bk.finalize_mesh("trash_bin_body", bm, mats["plastic_bin"], parent=parent, smooth=False, uv_scale=1.5))
    parts.append(bk.add_box("trash_bin_rim", (cx, h - 0.015, cz), (bw1 * 2.0 + 0.032, 0.044, bd1 * 2.0 + 0.032),
                            mats["plastic_bin"], parent=parent, bevel=0.008))


# =============================================================================
# MAIN BUILDER
# =============================================================================

def build_laundromat():
    ensure_textures_ready()
    bk.reset_scene()

    W, D, H = 8.50, 8.00, 3.50
    HW = W * 0.5  # 4.25m
    WALL_T = 0.34
    DOOR_W = 1.56  # Clear width >= 1.45m (zero door-leaf obstruction!)
    DOOR_H = 2.28  # Clear height >= 2.25m
    WIN_SILL = 0.56
    WIN_TOP = 2.66
    ROOF_OVERHANG = 0.28  # >= +0.24m

    # -------------------------------------------------------------------------
    # PBR, Glass & Emissive Materials (100% wired Normal + ORM, AgX-calibrated)
    # -------------------------------------------------------------------------
    mats = {
        "concrete_ext": bk.make_pbr_mat("concrete_ext_mat", TEX_DIR, "concrete_ext", normal_strength=0.95),
        "concrete_int": bk.make_pbr_mat("concrete_int_mat", TEX_DIR, "concrete_int", normal_strength=0.75),
        "concrete_soffit_warm": bk.make_pbr_mat("concrete_soffit_warm_mat", TEX_DIR, "concrete_soffit_warm", normal_strength=0.70),
        "concrete_ceil": bk.make_pbr_mat("concrete_ceil_mat", TEX_DIR, "concrete_ceil", normal_strength=0.75),
        "tile_mint": bk.make_pbr_mat("tile_mint_mat", TEX_DIR, "tile_mint", normal_strength=1.10, clearcoat=0.45),
        "tile_plinth": bk.make_pbr_mat("tile_plinth_mat", TEX_DIR, "tile_plinth", normal_strength=0.95, clearcoat=0.28),
        "terrazzo_floor": bk.make_pbr_mat("terrazzo_floor_mat", TEX_DIR, "terrazzo_floor", normal_strength=0.80, clearcoat=0.20),

        "steel_teal": bk.make_pbr_mat("steel_teal_mat", TEX_DIR, "steel_teal", normal_strength=0.65),
        "stainless": bk.make_pbr_mat("stainless_brushed_mat", TEX_DIR, "stainless_brushed", normal_strength=0.45),
        "chrome": bk.make_pbr_mat("chrome_polished_mat", TEX_DIR, "chrome_polished", normal_strength=0.40),
        "metal_dark": bk.make_pbr_mat("metal_dark_mat", TEX_DIR, "metal_dark", normal_strength=0.70),
        "galvanized_duct": bk.make_pbr_mat("galvanized_duct_mat", TEX_DIR, "galvanized_duct", normal_strength=0.55),
        "bronze_sconce": bk.make_pbr_mat("bronze_sconce_mat", TEX_DIR, "bronze_sconce", normal_strength=0.75),
        "drum_perforated": bk.make_pbr_mat("drum_perforated_mat", TEX_DIR, "drum_perforated", normal_strength=1.25),

        "laminate_cream": bk.make_pbr_mat("laminate_cream_mat", TEX_DIR, "laminate_cream", normal_strength=0.40),
        "towel_terry": bk.make_pbr_mat("towel_terry_mat", TEX_DIR, "towel_terry", normal_strength=1.05),
        "rubber_black": bk.make_pbr_mat("rubber_black_mat", TEX_DIR, "rubber_black", normal_strength=0.80),
        "plastic_bin": bk.make_pbr_mat("plastic_bin_mat", TEX_DIR, "plastic_bin_grey", normal_strength=0.60),
        "wood_frame": bk.make_pbr_mat("wood_oak_frame_mat", TEX_DIR, "wood_oak_frame", normal_strength=0.75),

        # Deep saturated mid-century molded resin chair shells (AgX-calibrated rich glossy colors!)
        "chair_orange": bk.make_pbr_mat("chair_molded_orange", TEX_DIR, "fiberglass_base",
                                        tint=(0.68, 0.09, 0.01), normal_strength=0.35, clearcoat=0.62),
        "chair_yellow": bk.make_pbr_mat("chair_molded_yellow", TEX_DIR, "fiberglass_base",
                                        tint=(0.74, 0.38, 0.02), normal_strength=0.35, clearcoat=0.62),
        "chair_teal": bk.make_pbr_mat("chair_molded_teal", TEX_DIR, "fiberglass_base",
                                      tint=(0.03, 0.25, 0.34), normal_strength=0.35, clearcoat=0.62),

        # Bespoke machine & prop graphics
        "washer_fascia": bk.make_pbr_mat("washer_fascia_mat", TEX_DIR, "washer_fascia", normal_strength=0.40),
        "dryer_strip": bk.make_pbr_mat("dryer_strip_mat", TEX_DIR, "dryer_strip", normal_strength=0.40),
        "cork_bulletin": bk.make_pbr_mat("cork_bulletin_mat", TEX_DIR, "cork_bulletin", normal_strength=0.70),
        "wall_clock": bk.make_pbr_mat("wall_clock_mat", TEX_DIR, "wall_clock", normal_strength=0.20),

        # Detergent vending packs
        "pack_orange": bk.make_pbr_mat("det_pack_orange", TEX_DIR, "pack_orange", normal_strength=0.35),
        "pack_blue": bk.make_pbr_mat("det_pack_blue", TEX_DIR, "pack_blue", normal_strength=0.35),
        "pack_teal": bk.make_pbr_mat("det_pack_teal", TEX_DIR, "pack_teal", normal_strength=0.35),
        "pack_red": bk.make_pbr_mat("det_pack_red", TEX_DIR, "pack_red", normal_strength=0.35),

        # Single-sided low-haze architectural glazing (protected)
        "glass_storefront": bk.make_glass_mat("glass_storefront", tint=(0.76, 0.88, 0.90), alpha=0.11, roughness=0.05),
        "glass_washer_porthole": bk.make_glass_mat("glass_washer_porthole", tint=(0.80, 0.88, 0.92), alpha=0.13, roughness=0.04),
        "glass_vending": bk.make_glass_mat("glass_vending", tint=(0.84, 0.92, 0.96), alpha=0.11, roughness=0.04),

        # Protected & atmospheric emissive materials (AgX-calibrated teal & orange contrast!)
        "emissive_sign_laundromat": bk.make_emissive_mat(
            "emissive_sign_laundromat", strength=1.80,
            tex_path=os.path.join(TEX_DIR, "sign_laundromat.png"),
        ),
        "emissive_sign_border": bk.make_emissive_mat("emissive_sign_border", color=(0.12, 0.96, 0.88), strength=1.90),
        "light_cove": bk.make_emissive_mat("light_cove", color=(1.0, 0.66, 0.24), strength=2.40),
        "emissive_fluorescent_cool": bk.make_emissive_mat("emissive_fluorescent_cool", color=(0.66, 0.98, 0.96), strength=2.60),
        "emissive_sconce_warm": bk.make_emissive_mat("emissive_sconce_warm", color=(1.0, 0.42, 0.05), strength=2.55),
        "emissive_washer_led": bk.make_emissive_mat("emissive_washer_led", color=(0.02, 0.88, 0.14), strength=1.75),
        "emissive_amber_led": bk.make_emissive_mat("emissive_amber_led", color=(1.0, 0.36, 0.02), strength=2.10),
        "emissive_dryer_warm": bk.make_emissive_mat(
            "emissive_dryer_warm", strength=1.18,
            tex_path=os.path.join(TEX_DIR, "dryer_warm_glow.png"),
        ),
        "emissive_dryer_dim": bk.make_emissive_mat(
            "emissive_dryer_dim", strength=0.38,
            tex_path=os.path.join(TEX_DIR, "dryer_warm_glow.png"),
        ),
        "emissive_vending_led": bk.make_emissive_mat(
            "emissive_vending_led", strength=2.40,
            tex_path=os.path.join(TEX_DIR, "vending_led.png"),
        ),
        "emissive_vending_interior": bk.make_emissive_mat("emissive_vending_interior", color=(0.94, 0.96, 1.0), strength=1.30),
    }

    root = bk.make_empty_group("shop_laundromat")
    shell_grp = bk.make_empty_group("room_shell", parent=root)
    roof_grp = bk.make_empty_group("roof_ceiling_group", parent=root)

    # =========================================================================
    # 1. WATERTIGHT ARCHITECTURAL ROOM SHELL (ZERO BLEED, ZERO Z-FIGHTING!)
    # =========================================================================
    bk.add_box("floor_main", (0.0, -0.055, -D * 0.5 - 0.02), (W + 0.04, 0.11, D - 0.04),
               mats["terrazzo_floor"], parent=shell_grp, uv_scale=0.52)

    shell_parts = []
    # Exterior dark concrete foundation curb/threshold skirt below Y=0
    shell_parts.append(bk.add_box("curb_ext_left", (-HW - WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5),
                                  (WALL_T + 0.01, 0.12, D + WALL_T + 0.01), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    shell_parts.append(bk.add_box("curb_ext_right", (HW + WALL_T * 0.5, -0.06, -D * 0.5 - WALL_T * 0.5),
                                  (WALL_T + 0.01, 0.12, D + WALL_T + 0.01), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    shell_parts.append(bk.add_box("curb_ext_back", (0.0, -0.06, -D - WALL_T * 0.5),
                                  (W + WALL_T * 2.0 + 0.01, 0.12, WALL_T + 0.01), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    shell_parts.append(bk.add_box("curb_ext_front", (0.0, -0.06, -WALL_T * 0.5),
                                  (W + WALL_T * 2.0 + 0.01, 0.116, WALL_T + 0.01), mats["metal_dark"], parent=shell_grp, uv_scale=0.45))

    # Solid dual-layered perimeter walls (interior linings stop at H - 0.032 so top wall caps have ZERO Z-fighting!)
    ext_t = 0.20
    int_t = WALL_T - ext_t  # 0.14m
    int_h = H - 0.035  # 3.465m -> leaves clean 3.5cm cap zone at top (zero Z-fighting in Shot 06!)

    shell_parts.append(bk.add_box("wall_ext_left", (-HW - int_t - ext_t * 0.5, int_h * 0.5, -D * 0.5 - WALL_T * 0.5),
                                  (ext_t, int_h, D + WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.42))
    shell_parts.append(bk.add_box("wall_int_left", (-HW - int_t * 0.5, int_h * 0.5, -D * 0.5 - 0.17),
                                  (int_t, int_h, D - 0.34), mats["concrete_int"], parent=shell_grp, uv_scale=0.42))
    shell_parts.append(bk.add_box("wall_ext_right", (HW + int_t + ext_t * 0.5, int_h * 0.5, -D * 0.5 - WALL_T * 0.5),
                                  (ext_t, int_h, D + WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.42))
    shell_parts.append(bk.add_box("wall_int_right", (HW + int_t * 0.5, int_h * 0.5, -D * 0.5 - 0.17),
                                  (int_t, int_h, D - 0.34), mats["tile_mint"], parent=shell_grp, uv_scale=0.58))
    shell_parts.append(bk.add_box("wall_ext_back", (0.0, int_h * 0.5, -D - int_t - ext_t * 0.5),
                                  (W + WALL_T * 2.0, int_h, ext_t), mats["concrete_ext"], parent=shell_grp, uv_scale=0.42))
    shell_parts.append(bk.add_box("wall_int_back", (0.0, int_h * 0.5, -D - int_t * 0.5),
                                  (W, int_h, int_t), mats["concrete_int"], parent=shell_grp, uv_scale=0.42))

    # Clean continuous concrete top wall coping caps at Y in [3.465, 3.50] (100% Z-fight-free in Shot 06!)
    shell_parts.append(bk.add_box("wall_cap_left", (-HW - WALL_T * 0.5, H - 0.0175, -D * 0.5 - WALL_T * 0.5),
                                  (WALL_T, 0.035, D + WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    shell_parts.append(bk.add_box("wall_cap_right", (HW + WALL_T * 0.5, H - 0.0175, -D * 0.5 - WALL_T * 0.5),
                                  (WALL_T, 0.035, D + WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    shell_parts.append(bk.add_box("wall_cap_back", (0.0, H - 0.0175, -D - WALL_T * 0.5),
                                  (W + WALL_T * 2.0, 0.035, WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))

    # Exterior left-side architectural relief pilasters (dark-teal steel columns along -X facade)
    for pz in (-0.16, -2.75, -5.45, -8.18):
        shell_parts.append(bk.add_box(f"ext_steel_col_L_{int(-pz*10)}", (-HW - WALL_T - 0.035, H * 0.5, pz),
                                      (0.09, H, 0.24), mats["steel_teal"], parent=shell_grp, bevel=0.008))
    shell_parts.append(bk.add_box("ext_left_baseband", (-HW - WALL_T - 0.015, 0.28, -D * 0.5 - WALL_T * 0.5),
                                  (0.04, 0.56, D + WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    shell_parts.append(bk.add_box("ext_left_topband", (-HW - WALL_T - 0.015, 3.08, -D * 0.5 - WALL_T * 0.5),
                                  (0.04, 0.82, D + WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    for bay_z in (-1.45, -4.10, -6.82):
        shell_parts.append(bk.add_box(f"ext_left_trim_{int(-bay_z*10)}", (-HW - WALL_T - 0.012, 1.62, bay_z),
                                      (0.03, 2.08, 2.24), mats["steel_teal"], parent=shell_grp, bevel=0.006))
        shell_parts.append(bk.add_box(f"ext_left_recess_{int(-bay_z*10)}", (-HW - WALL_T - 0.022, 1.62, bay_z),
                                      (0.02, 1.94, 2.10), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))

    # Front Storefront Facade (Z = 0 to Z = -WALL_T):
    # Open center doorway (1.56m wide) + slim glazed sidelights (0.28m each) flanked by proud dark-teal steel columns!
    # Entrance inner span between dark-teal steel columns = 2.30m -> fits '24H LAUNDROMAT' lightbox 100% UNOBSTRUCTED!
    pier_w = 0.42
    door_half = DOOR_W * 0.5  # 0.78m
    jamb_w = 0.08
    sidelight_w = 0.29
    col_w = 0.24
    col_inner_x = door_half + jamb_w + sidelight_w  # 1.15m -> 2.30m clear span between teal columns!

    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        px_out = sgn * (HW + WALL_T - pier_w * 0.5)
        shell_parts.append(bk.add_box(f"front_pier_{tag}", (px_out, H * 0.5, -WALL_T * 0.5),
                                      (pier_w, H, WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
        shell_parts.append(bk.add_box(f"front_steel_corner_{tag}", (sgn * (HW + WALL_T - 0.13), H * 0.5, 0.01),
                                      (0.26, H, 0.30), mats["steel_teal"], parent=shell_grp, bevel=0.010))

    header_h = H - WIN_TOP  # 0.84m
    shell_parts.append(bk.add_box("wall_front_header", (0.0, WIN_TOP + header_h * 0.5, -WALL_T * 0.5),
                                  (W + WALL_T * 2.0, header_h, WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
    shell_parts.append(bk.add_box("front_steel_lintel", (0.0, WIN_TOP + 0.055, 0.005),
                                  (W + WALL_T * 2.0 + 0.02, 0.11, WALL_T + 0.06), mats["steel_teal"], parent=shell_grp, bevel=0.008))

    # Entrance doorway jambs + slim sidelights + flanking dark-teal structural columns (matches Ref 01!)
    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        # Inner dark aluminum door jamb strictly outside [-0.78, +0.78]
        jx = sgn * (door_half + jamb_w * 0.5)
        shell_parts.append(bk.add_box(f"front_door_jamb_{tag}", (jx, WIN_TOP * 0.5, -0.15),
                                      (jamb_w, WIN_TOP, 0.11), mats["metal_dark"], parent=shell_grp, bevel=0.008))
        # Slim sidelight base kick & glass between jamb and entrance teal steel column
        sl_cx = sgn * (door_half + jamb_w + sidelight_w * 0.5)
        shell_parts.append(bk.add_box(f"front_sl_kick_{tag}", (sl_cx, 0.16, -0.15),
                                      (sidelight_w + 0.02, 0.32, 0.11), mats["metal_dark"], parent=shell_grp))
        shell_parts.append(bk.add_box(f"front_sl_transom_{tag}", (sl_cx, DOOR_H + 0.035, -0.15),
                                      (sidelight_w + 0.02, 0.07, 0.11), mats["metal_dark"], parent=shell_grp))
        shell_parts.append(bk.add_box(f"front_sl_top_{tag}", (sl_cx, WIN_TOP - 0.03, -0.15),
                                      (sidelight_w + 0.02, 0.06, 0.11), mats["metal_dark"], parent=shell_grp))
        add_single_sided_glass_pane(f"glass_storefront_sl_{tag}", (sl_cx, (0.32 + WIN_TOP - 0.06) * 0.5, -0.17),
                                    sidelight_w - 0.02, WIN_TOP - 0.38, mats["glass_storefront"], parent=shell_grp)
        # Proud dark-teal steel structural column flanking the entrance (at X = ±1.27m -> ZERO sign clipping!)
        cx_col = sgn * (col_inner_x + col_w * 0.5)
        shell_parts.append(bk.add_box(f"front_steel_doorcol_{tag}", (cx_col, H * 0.5, 0.01),
                                      (col_w, H, WALL_T + 0.08), mats["steel_teal"], parent=shell_grp, bevel=0.010))

    # Door transom header bar & single-sided transom glass above DOOR_H (2.28 -> 2.66m)
    tr_h = WIN_TOP - DOOR_H
    shell_parts.append(bk.add_box("front_door_transom_bar", (0.0, DOOR_H + 0.035, -0.15),
                                  (DOOR_W + jamb_w * 2.0, 0.07, 0.11), mats["metal_dark"], parent=shell_grp))
    shell_parts.append(bk.add_box("front_door_top_bar", (0.0, WIN_TOP - 0.03, -0.15),
                                  (DOOR_W + jamb_w * 2.0, 0.06, 0.11), mats["metal_dark"], parent=shell_grp))
    add_single_sided_glass_pane("glass_storefront_transom", (0.0, DOOR_H + 0.07 + (tr_h - 0.10) * 0.5, -0.17),
                                DOOR_W, tr_h - 0.10, mats["glass_storefront"], parent=shell_grp)

    # Left & Right storefront window bays (between outer pier and entrance teal steel column)
    win_outer = HW + WALL_T - pier_w  # 4.17m
    win_inner = col_inner_x + col_w  # 1.39m
    win_span = win_outer - win_inner  # 2.78m per bay
    for sgn, tag in ((-1.0, "left"), (1.0, "right")):
        wx = sgn * (win_inner + win_span * 0.5)
        shell_parts.append(bk.add_box(f"wall_front_bulkhead_{tag}", (wx, WIN_SILL * 0.5, -WALL_T * 0.5),
                                      (win_span + 0.04, WIN_SILL, WALL_T), mats["concrete_ext"], parent=shell_grp, uv_scale=0.45))
        shell_parts.append(bk.add_box(f"front_sill_{tag}", (wx, WIN_SILL + 0.028, -WALL_T * 0.44),
                                      (win_span + 0.02, 0.056, WALL_T + 0.07), mats["metal_dark"], parent=shell_grp, bevel=0.006))
        win_bot = WIN_SILL + 0.056
        win_h = WIN_TOP - win_bot
        win_cy = win_bot + win_h * 0.5
        shell_parts.append(bk.add_box(f"front_frm_top_{tag}", (wx, WIN_TOP - 0.03, -0.17),
                                      (win_span, 0.06, 0.10), mats["metal_dark"], parent=shell_grp))
        shell_parts.append(bk.add_box(f"front_frm_bot_{tag}", (wx, win_bot + 0.025, -0.17),
                                      (win_span, 0.05, 0.10), mats["metal_dark"], parent=shell_grp))
        shell_parts.append(bk.add_box(f"front_mullion_v_{tag}", (wx, win_cy, -0.16),
                                      (0.065, win_h, 0.095), mats["metal_dark"], parent=shell_grp))
        shell_parts.append(bk.add_box(f"front_mullion_h_{tag}", (wx, DOOR_H + 0.035, -0.16),
                                      (win_span, 0.060, 0.095), mats["metal_dark"], parent=shell_grp))
        add_single_sided_glass_pane(f"glass_storefront_{tag}", (wx, win_cy, -0.18),
                                    win_span - 0.04, win_h - 0.04, mats["glass_storefront"], parent=shell_grp)

    # Interior dark baseboards along right (mint tile), back, and front interior bulkheads
    shell_parts.append(bk.add_box("trim_baseboard_right", (HW - 0.014, 0.065, -D * 0.5 - 0.15),
                                  (0.028, 0.13, D - 0.36), mats["metal_dark"], parent=shell_grp))
    shell_parts.append(bk.add_box("trim_baseboard_back", (0.0, 0.065, -D + 0.014),
                                  (W, 0.13, 0.028), mats["metal_dark"], parent=shell_grp))
    shell_parts.append(bk.add_box("trim_baseboard_front_L", (-win_inner - win_span * 0.5, 0.065, -WALL_T - 0.014),
                                  (win_span, 0.13, 0.028), mats["metal_dark"], parent=shell_grp))
    shell_parts.append(bk.add_box("trim_baseboard_front_R", (win_inner + win_span * 0.5, 0.065, -WALL_T - 0.014),
                                  (win_span, 0.13, 0.028), mats["metal_dark"], parent=shell_grp))
    # Flush dark aluminum entrance threshold strip (8mm high -> zero raycast hit, crisp finish at doorway!)
    shell_parts.append(bk.add_box("door_threshold_plate", (0.0, 0.004, -0.15),
                                  (DOOR_W, 0.008, 0.24), mats["metal_dark"], parent=shell_grp))

    # Exterior "24H LAUNDROMAT" Backlit Lightbox Sign — fits 100% UNOBSTRUCTED between the 2 teal columns!
    # Clear span between columns is 2.30m ([-1.15, +1.15]); sign width = 2.22m ([-1.11, +1.11])!
    sign_w, sign_h, sign_d = 2.22, 0.54, 0.22
    sign_cy = 3.06
    shell_parts.append(bk.add_box("sign_housing", (0.0, sign_cy, sign_d * 0.5),
                                  (sign_w, sign_h, sign_d), mats["steel_teal"], parent=shell_grp, bevel=0.018, bevel_segs=3))
    shell_parts.append(add_display_quad("sign_laundromat_face", (0.0, sign_cy, sign_d + 0.008),
                                        sign_w - 0.06, sign_h - 0.06, mats["emissive_sign_laundromat"], parent=shell_grp))
    sw2, sh2 = (sign_w - 0.04) * 0.5, (sign_h - 0.04) * 0.5
    sz_tube = sign_d + 0.015
    for p0, p1, tag in (
        ((-sw2, sign_cy + sh2, sz_tube), (sw2, sign_cy + sh2, sz_tube), "T"),
        ((-sw2, sign_cy - sh2, sz_tube), (sw2, sign_cy - sh2, sz_tube), "B"),
        ((-sw2, sign_cy - sh2, sz_tube), (-sw2, sign_cy + sh2, sz_tube), "L"),
        ((sw2, sign_cy - sh2, sz_tube), (sw2, sign_cy + sh2, sz_tube), "R"),
    ):
        shell_parts.append(add_tube_segment(f"sign_neon_{tag}", p0, p1, 0.011, mats["emissive_sign_border"], parent=shell_grp, segs=8))

    bk.join_objects_into("room_shell_structure", shell_parts, parent=shell_grp)

    # =========================================================================
    # 2. REMOVABLE CEILING, ROOF CORNICE, HVAC DUCTS, FLUORESCENTS & LEFT SOFFIT (`roof_ceiling_group`)
    # =========================================================================
    roof_parts = []

    # Interior concrete ceiling slab strictly at Y in [3.50, 3.58], inset inside walls (ZERO Z-fighting!)
    roof_parts.append(bk.add_box("ceiling_slab", (0.0, H + 0.04, -D * 0.5 - WALL_T * 0.5),
                                 (W, 0.08, D - WALL_T), mats["concrete_ceil"], parent=roof_grp, uv_scale=0.45))

    # Exterior dark-teal steel roof cap & stepped cornice strictly ABOVE Y = 3.59 (ZERO overlap with ceiling_slab!)
    roof_parts.append(bk.add_box("roof_cap_slab", (0.0, H + 0.16, -D * 0.5 - WALL_T * 0.5 + ROOF_OVERHANG * 0.5),
                                 (W + WALL_T * 2.0 + 0.28, 0.14, D + WALL_T + ROOF_OVERHANG + 0.12),
                                 mats["steel_teal"], parent=roof_grp, bevel=0.012))
    roof_parts.append(bk.add_box("roof_cornice_top_cap", (0.0, H + 0.26, -D * 0.5 - WALL_T * 0.5 + ROOF_OVERHANG * 0.52),
                                 (W + WALL_T * 2.0 + 0.36, 0.07, D + WALL_T + ROOF_OVERHANG + 0.20),
                                 mats["steel_teal"], parent=roof_grp, bevel=0.010))
    # Exterior dark-metal cornice soffit lip strictly OUTSIDE the building perimeter (front + left + right)!
    roof_parts.append(bk.add_box("roof_cornice_lip_F", (0.0, H + 0.06, ROOF_OVERHANG * 0.5 + 0.02),
                                 (W + WALL_T * 2.0 + 0.24, 0.11, ROOF_OVERHANG + 0.02),
                                 mats["metal_dark"], parent=roof_grp, bevel=0.008))
    roof_parts.append(bk.add_box("roof_cornice_lip_L", (-HW - WALL_T - 0.06, H + 0.06, -D * 0.5 - WALL_T * 0.5),
                                 (0.14, 0.11, D + WALL_T + 0.06), mats["metal_dark"], parent=roof_grp, bevel=0.008))
    roof_parts.append(bk.add_box("roof_cornice_lip_R", (HW + WALL_T + 0.06, H + 0.06, -D * 0.5 - WALL_T * 0.5),
                                 (0.14, 0.11, D + WALL_T + 0.06), mats["metal_dark"], parent=roof_grp, bevel=0.008))

    # 2 Exposed structural concrete transverse ceiling beams
    for b_i, bz in enumerate((-2.75, -5.55)):
        roof_parts.append(bk.add_box(f"ceil_beam_{b_i}", (0.0, H - 0.12, bz), (W - 0.04, 0.24, 0.30),
                                     mats["concrete_ceil"], parent=roof_grp, uv_scale=0.45))

    # Left-wall concrete drop soffit bulkhead & warm indirect cove light (`light_cove`) over washers!
    soffit_z0, soffit_z1 = -0.38, -7.96
    soffit_cz = (soffit_z0 + soffit_z1) * 0.5
    soffit_len = soffit_z0 - soffit_z1
    roof_parts.append(bk.add_box("washer_soffit_apron", (-3.48, 2.87, soffit_cz),
                                 (0.16, 1.26, soffit_len), mats["concrete_int"], parent=roof_grp, uv_scale=0.42))
    roof_parts.append(bk.add_box("washer_soffit_inner_ceil", (-3.88, 2.40, soffit_cz),
                                 (0.72, 0.10, soffit_len), mats["concrete_soffit_warm"], parent=roof_grp, uv_scale=0.42))
    # Seamless corner-to-corner warm cove-washed concrete lining under the left soffit (ZERO vertical cutoff seam!)
    roof_parts.append(bk.add_box("washer_soffit_warm_wash", (-HW + 0.008, 1.80, soffit_cz),
                                 (0.016, 1.12, soffit_len), mats["concrete_soffit_warm"], parent=roof_grp, uv_scale=0.42))
    for c_i in range(5):
        cz_seg = -1.65 - c_i * 1.12
        roof_parts.append(bk.add_box(f"light_cove_washer_{c_i}", (-3.76, 2.33, cz_seg),
                                     (0.28, 0.025, 1.04), mats["light_cove"], parent=roof_grp))

    # Galvanized HVAC ductwork: main center trunk + rear cross duct + right-wall upper soffit duct
    roof_parts.append(bk.add_box("hvac_trunk_center", (-0.15, H - 0.16, -4.18), (0.48, 0.28, 7.50),
                                 mats["galvanized_duct"], parent=roof_grp, bevel=0.008))
    for dz in (-1.2, -2.4, -3.6, -4.8, -6.0, -7.2):
        roof_parts.append(bk.add_box(f"hvac_collar_{int(-dz*10)}", (-0.15, H - 0.16, dz), (0.53, 0.32, 0.045),
                                     mats["metal_dark"], parent=roof_grp))
    for vz in (-2.9, -5.8):
        roof_parts.append(bk.add_box(f"hvac_vent_c_{int(-vz*10)}", (-0.15, H - 0.308, vz), (0.34, 0.025, 0.34),
                                     mats["metal_dark"], parent=roof_grp))
    roof_parts.append(bk.add_box("hvac_duct_back", (0.0, H - 0.16, -7.76), (W - 0.08, 0.26, 0.36),
                                 mats["galvanized_duct"], parent=roof_grp, bevel=0.008))
    roof_parts.append(bk.add_box("hvac_duct_right", (HW - 0.22, H - 0.18, -4.18), (0.40, 0.30, 7.45),
                                 mats["galvanized_duct"], parent=roof_grp, bevel=0.008))
    for vz in (-2.15, -5.45):
        roof_parts.append(bk.add_box(f"hvac_grille_R_{int(-vz*10)}", (HW - 0.425, H - 0.18, vz), (0.025, 0.18, 0.42),
                                     mats["metal_dark"], parent=roof_grp))

    # Exposed industrial dark steel electrical conduit pipes
    for cx in (-1.85, 1.55):
        roof_parts.append(add_tube_segment(f"ceil_cond_z_{int(cx*10)}", (cx, H - 0.055, -0.42), (cx, H - 0.055, -7.85),
                                           0.016, mats["metal_dark"], parent=roof_grp, segs=8))
    for cz in (-1.85, -4.15, -6.55):
        roof_parts.append(add_tube_segment(f"ceil_cond_x_{int(-cz*10)}", (-3.45, H - 0.055, cz), (HW - 0.42, H - 0.055, cz),
                                           0.015, mats["metal_dark"], parent=roof_grp, segs=8))

    # 4 Twin-Tube Cool-Cyan Linear Fluorescent Ceiling Fixtures (`emissive_fluorescent_cool`)
    for f_i, (fx, fz) in enumerate(((-1.75, -2.05), (1.75, -2.05), (-1.75, -5.05), (1.75, -5.05))):
        fy = H - 0.08
        roof_parts.append(bk.add_box(f"fluor_body_{f_i}", (fx, fy + 0.025, fz), (0.20, 0.05, 1.38),
                                     mats["stainless"], parent=roof_grp, bevel=0.006))
        for ez in (-0.67, 0.67):
            roof_parts.append(bk.add_box(f"fluor_end_{f_i}_{int(ez*10)}", (fx, fy - 0.01, fz + ez), (0.18, 0.045, 0.04),
                                         mats["metal_dark"], parent=roof_grp))
        for tx in (-0.048, 0.048):
            roof_parts.append(add_tube_segment(f"fluor_tube_{f_i}_{int(tx*100)}",
                                               (fx + tx, fy - 0.022, fz - 0.65),
                                               (fx + tx, fy - 0.022, fz + 0.65),
                                               0.018, mats["emissive_fluorescent_cool"], parent=roof_grp, segs=10))

    bk.join_objects_into("ceiling_and_roof_assembly", roof_parts, parent=roof_grp)

    # =========================================================================
    # 3. LEFT WALL (-X): TILED PLINTH + 6 COMMERCIAL FRONT-LOAD WASHERS
    # =========================================================================
    washer_grp = bk.make_empty_group("zone_left_washer_bank", parent=root)
    washer_parts = []
    washer_glass_parts = []

    washer_parts.append(bk.add_box("washer_tiled_plinth", (-3.765, 0.07, -4.43), (0.97, 0.14, 5.30),
                                   mats["tile_plinth"], parent=washer_grp, uv_scale=1.15, bevel=0.005))

    washer_zs = [-2.26, -3.12, -3.98, -4.84, -5.70, -6.56]
    for idx, wz in enumerate(washer_zs):
        g_obj = build_washer_unit(
            f"washer_{idx + 1:02d}",
            origin=(-3.80, 0.14, wz),
            rot_y=math.pi * 0.5,
            mats=mats,
            parts=washer_parts,
            parent=washer_grp,
            idx=idx,
        )
        washer_glass_parts.append(g_obj)

    bk.join_objects_into("washer_bank_left", washer_parts, parent=washer_grp)
    bk.join_objects_into("glass_washer_portholes", washer_glass_parts, parent=washer_grp)

    # =========================================================================
    # 4. BACK WALL (-Z): 4 DOUBLE-STACKED DRYERS + DETERGENT VENDING + CLOCK + TRASH BIN
    # =========================================================================
    back_grp = bk.make_empty_group("zone_back_dryers_vending", parent=root)
    dryer_parts = []
    dryer_glass_parts = []

    dryer_xs = [-2.42, -1.39, -0.36, 0.67]
    for idx, dx in enumerate(dryer_xs):
        build_stacked_dryer_unit(
            f"dryer_stack_{idx + 1:02d}",
            origin=(dx, 0.0, -7.52),
            rot_y=0.0,
            mats=mats,
            parts=dryer_parts,
            glass_list=dryer_glass_parts,
            parent=back_grp,
            idx=idx,
        )

    build_trash_bin((-3.62, -7.56), mats, dryer_parts, parent=back_grp)

    # Round vintage commercial wall clock above detergent vending machine (`X = +2.38, Y = 2.42, Z = -7.96`)
    clock_c = (2.38, 2.42, -7.96)
    clock_bezel = [
        (0.200, 0.0), (0.226, 0.0), (0.228, 0.052), (0.208, 0.060), (0.198, 0.044),
    ]
    dryer_parts.append(add_porthole_ring("wall_clock_bezel", clock_c, clock_bezel,
                                         mats["metal_dark"], parent=back_grp, rot_y=0.0, segs=28))
    dryer_parts.append(add_clock_disc("wall_clock_dial", (2.38, 2.42, -7.922), 0.206,
                                      mats["wall_clock"], parent=back_grp, rot_y=0.0, segs=28))

    bk.join_objects_into("dryer_bank_and_rear_props", dryer_parts, parent=back_grp)
    bk.join_objects_into("glass_dryer_portholes", dryer_glass_parts, parent=back_grp)

    build_vending_machine(origin=(2.38, 0.0, -7.54), rot_y=0.0, mats=mats, parent=back_grp)

    # =========================================================================
    # 5. CENTER ZONE: 2 PARALLEL FOLDING TABLES + 2 WHEELED CHROME WIRE CARTS
    # =========================================================================
    center_grp = bk.make_empty_group("zone_center_folding_carts", parent=root)
    table_parts = []
    # Exact balanced longitudinal midpoint (Z = -3.22 & -4.48) so BOTH Shot 02 & Shot 03 show FULL legs + terrazzo floor!
    build_folding_table("folding_table_front", (0.28, -3.22), mats, table_parts, with_towels=True, parent=center_grp)
    build_folding_table("folding_table_back", (0.28, -4.48), mats, table_parts, with_towels=False, parent=center_grp)
    bk.join_objects_into("center_folding_tables", table_parts, parent=center_grp)

    cart_parts = []
    # Parked neatly beside left edges of the 2 tables (100% clear of Shot 05 washer hero & clean in Shots 01..04, 06!)
    build_wire_laundry_cart("laundry_cart_01", (-0.96, -3.32), rot_y=0.06, mats=mats, parts=cart_parts, parent=center_grp)
    build_wire_laundry_cart("laundry_cart_02", (-1.04, -4.58), rot_y=-0.04, mats=mats, parts=cart_parts, parent=center_grp)
    bk.join_objects_into("center_laundry_carts", cart_parts, parent=center_grp)

    # =========================================================================
    # 6. RIGHT WALL (+X): 5 STANDALONE COLORFUL WAITING CHAIRS + SCONCES + BULLETIN BOARD + SIDE TABLE
    # =========================================================================
    right_grp = bk.make_empty_group("zone_right_waiting_lounge", parent=root)

    # 5 Standalone Named Mid-Century Molded Chairs (`chair_wait_01..05`, seat top Y = 0.45m!)
    # Golden sweet spot Z = -2.42..-5.82 so Shot 01, 02, 03, 04 ALL showcase the colorful mid-century row!
    chair_specs = [
        ("chair_wait_01", -2.42, mats["chair_yellow"]),
        ("chair_wait_02", -3.27, mats["chair_orange"]),
        ("chair_wait_03", -4.12, mats["chair_teal"]),
        ("chair_wait_04", -4.97, mats["chair_yellow"]),
        ("chair_wait_05", -5.82, mats["chair_orange"]),
    ]
    for cname, cz, cmat in chair_specs:
        build_molded_waiting_chair(cname, (3.82, cz), rot_y=-math.pi * 0.5, mat_shell=cmat, mats=mats, parent=root)

    right_prop_parts = []
    # 2 Substantial Warm Amber Wall Sconces (`emissive_sconce_warm`) on mint subway tile wall
    build_wall_sconce("sconce_front", (HW - 0.005, 2.06, -2.55), rot_y=-math.pi * 0.5, mats=mats, parts=right_prop_parts, parent=right_grp)
    build_wall_sconce("sconce_back", (HW - 0.005, 2.06, -5.85), rot_y=-math.pi * 0.5, mats=mats, parts=right_prop_parts, parent=right_grp)

    # Oak-Framed Cork Bulletin Board with pinned flyers near back-right corner (Refs 02 & 04!)
    bb_z, bb_y, bb_w, bb_h = -7.02, 1.66, 0.90, 0.78
    right_prop_parts.append(add_display_quad("cork_board_face", (HW - 0.022, bb_y, bb_z),
                                             bb_w - 0.08, bb_h - 0.08, mats["cork_bulletin"],
                                             parent=right_grp, rot_y=-math.pi * 0.5, thickness=0.016))
    for dy, dz, sy, sz in (
        (bb_h * 0.5 - 0.022, 0.0, 0.044, bb_w),
        (-bb_h * 0.5 + 0.022, 0.0, 0.044, bb_w),
        (0.0, bb_w * 0.5 - 0.022, bb_h - 0.088, 0.044),
        (0.0, -bb_w * 0.5 + 0.022, bb_h - 0.088, 0.044),
    ):
        right_prop_parts.append(bk.add_box(f"cork_frm_{int(dy*100)}_{int(dz*100)}",
                                           (HW - 0.026, bb_y + dy, bb_z + dz),
                                           (0.036, sy, sz), mats["wood_frame"], parent=right_grp, bevel=0.005))

    # Small Brushed-Stainless Side Table tucked under bulletin board (`X = +3.90, Z = -7.02`)
    stx, stz = 3.90, -7.02
    stw, sth, std = 0.52, 0.56, 0.56
    right_prop_parts.append(bk.add_box("side_tbl_top", (stx, sth - 0.016, stz), (stw, 0.032, std),
                                       mats["stainless"], parent=right_grp, bevel=0.005))
    right_prop_parts.append(bk.add_box("side_tbl_shelf", (stx, 0.16, stz), (stw - 0.06, 0.022, std - 0.06),
                                       mats["stainless"], parent=right_grp, bevel=0.004))
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            right_prop_parts.append(bk.add_box(f"side_tbl_leg_{int(sx)}_{int(sz)}",
                                               (stx + sx * (stw * 0.5 - 0.03), (sth - 0.03) * 0.5, stz + sz * (std * 0.5 - 0.03)),
                                               (0.028, sth - 0.03, 0.028), mats["stainless"], parent=right_grp))

    bk.join_objects_into("right_lounge_fixtures", right_prop_parts, parent=right_grp)

    # =========================================================================
    # 7. TRIANGULATE N-GONS & EXPORT MESHOPT + WEBP GLB WITH MIKKTSPACE TANGENTS
    # =========================================================================
    triangulate_all_ngons()

    bk.audit_scene_and_export(
        glb_path=OUT_GLB,
        expected_w=W,
        expected_d=D,
        expected_h=H,
        door_clear_w=1.45,
        door_clear_h=2.25,
        required_materials=[
            "glass_storefront",
            "light_cove",
            "emissive_sign_laundromat",
            "emissive_washer_led",
            "emissive_fluorescent_cool",
            "emissive_sconce_warm",
            "emissive_dryer_warm",
            "emissive_vending_led",
        ],
    )


if __name__ == "__main__":
    build_laundromat()
