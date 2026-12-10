#!/usr/bin/env python3
"""Procedural PBR texture generator (Albedo + Sobel Tangent Normal + Roughness/Metallic ORM)
and bespoke in-world artwork (signage, menus, arcade CRTs, Persian rugs, posters)
for FreeBlock walk-in 3D shop modules. 100% original MIT."""

import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def _load_font(size: int, bold: bool = True):
    paths = (
        [
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
        ]
        if bold
        else [
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/System/Library/Fonts/Supplemental/Georgia.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
        ]
    )
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def _tile_noise(size: int, freq: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    grid = rng.random((freq, freq), dtype=np.float32)
    # Periodic bilinear interpolation
    xs = np.linspace(0, freq, size, endpoint=False)
    ys = np.linspace(0, freq, size, endpoint=False)
    x0 = np.floor(xs).astype(int) % freq
    y0 = np.floor(ys).astype(int) % freq
    x1 = (x0 + 1) % freq
    y1 = (y0 + 1) % freq
    fx = (xs - np.floor(xs)).astype(np.float32)
    fy = (ys - np.floor(ys)).astype(np.float32)
    # Smoothstep
    fx = fx * fx * (3.0 - 2.0 * fx)
    fy = fy * fy * (3.0 - 2.0 * fy)
    c00 = grid[np.ix_(y0, x0)]
    c10 = grid[np.ix_(y0, x1)]
    c01 = grid[np.ix_(y1, x0)]
    c11 = grid[np.ix_(y1, x1)]
    top = c00 * (1.0 - fx[None, :]) + c10 * fx[None, :]
    bot = c01 * (1.0 - fx[None, :]) + c11 * fx[None, :]
    return top * (1.0 - fy[:, None]) + bot * fy[:, None]


def fbm(size: int, base_freq: int = 8, octaves: int = 4, seed: int = 42) -> np.ndarray:
    out = np.zeros((size, size), dtype=np.float32)
    amp = 0.5
    norm = 0.0
    for i in range(octaves):
        f = min(size // 2, max(2, base_freq * (2 ** i)))
        out += amp * _tile_noise(size, f, seed + i * 97)
        norm += amp
        amp *= 0.5
    return out / max(norm, 1e-6)


def height_to_normal(height: np.ndarray, strength: float = 2.5) -> np.ndarray:
    """Convert tiled float32 heightmap [0..1] to uint8 RGB tangent-space normal map."""
    h = height.astype(np.float32)
    # Periodic Sobel derivatives
    dx = (
        np.roll(h, -1, axis=1) * 2.0
        + np.roll(np.roll(h, -1, axis=1), -1, axis=0)
        + np.roll(np.roll(h, -1, axis=1), 1, axis=0)
        - np.roll(h, 1, axis=1) * 2.0
        - np.roll(np.roll(h, 1, axis=1), -1, axis=0)
        - np.roll(np.roll(h, 1, axis=1), 1, axis=0)
    ) * (strength * 0.25)
    dy = (
        np.roll(h, -1, axis=0) * 2.0
        + np.roll(np.roll(h, -1, axis=0), -1, axis=1)
        + np.roll(np.roll(h, -1, axis=0), 1, axis=1)
        - np.roll(h, 1, axis=0) * 2.0
        - np.roll(np.roll(h, 1, axis=0), -1, axis=1)
        - np.roll(np.roll(h, 1, axis=0), 1, axis=1)
    ) * (strength * 0.25)
    nx = -dx
    ny = dy  # OpenGL +Y normal
    nz = np.ones_like(h)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    rgb = np.stack([(nx * inv_len * 0.5 + 0.5), (ny * inv_len * 0.5 + 0.5), (nz * inv_len * 0.5 + 0.5)], axis=-1)
    return np.clip(rgb * 255.0, 0, 255).astype(np.uint8)


def save_pbr_triplet(out_dir: str, prefix: str, albedo_rgb: np.ndarray, height: np.ndarray,
                     roughness: np.ndarray, metallic: np.ndarray | float = 0.0, normal_strength: float = 3.0):
    os.makedirs(out_dir, exist_ok=True)
    alb = Image.fromarray(np.clip(albedo_rgb, 0, 255).astype(np.uint8), "RGB")
    nrm = Image.fromarray(height_to_normal(height, normal_strength), "RGB")
    r_arr = np.clip(roughness * 255.0, 0, 255).astype(np.uint8)
    if np.isscalar(metallic):
        m_arr = np.full_like(r_arr, int(np.clip(metallic * 255.0, 0, 255)))
    else:
        m_arr = np.clip(metallic * 255.0, 0, 255).astype(np.uint8)
    ao_arr = np.clip((0.72 + 0.28 * height) * 255.0, 0, 255).astype(np.uint8)
    orm = Image.fromarray(np.stack([ao_arr, r_arr, m_arr], axis=-1), "RGB")
    alb.save(os.path.join(out_dir, f"{prefix}_albedo.png"))
    nrm.save(os.path.join(out_dir, f"{prefix}_normal.png"))
    orm.save(os.path.join(out_dir, f"{prefix}_orm.png"))


def gen_brick(out_dir: str, prefix: str, base_rgb=(118, 62, 48), mortar_rgb=(78, 74, 70),
              dark_variant=False, size: int = 512, seed: int = 11):
    n1 = fbm(size, 10, 4, seed)
    n2 = fbm(size, 28, 3, seed + 7)
    rows, cols = 12, 6
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    row_h = size / rows
    col_w = size / cols
    row_idx = (y // row_h).astype(int)
    x_shift = (x + (row_idx % 2) * (col_w * 0.5)) % size
    col_idx = (x_shift // col_w).astype(int)
    ly = (y % row_h) / row_h
    lx = (x_shift % col_w) / col_w
    mortar = (ly < 0.11) | (lx < 0.055)
    # Per-brick color variation
    rng = np.random.default_rng(seed + 101)
    brick_var = rng.uniform(-0.18, 0.18, (rows + 1, cols + 1, 3)).astype(np.float32)
    bcol = brick_var[row_idx % rows, col_idx % cols]
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    mort = np.array(mortar_rgb, dtype=np.float32)[None, None, :]
    alb = base * (1.0 + bcol + (n1[..., None] - 0.5) * 0.28 + (n2[..., None] - 0.5) * 0.16)
    if dark_variant:
        alb *= 0.85
    alb = np.where(mortar[..., None], mort * (0.85 + 0.3 * n2[..., None]), alb)
    # Slight grime variation
    height = np.where(mortar, 0.18 + 0.12 * n2, 0.72 + 0.22 * n1 + 0.08 * n2)
    rough = np.where(mortar, 0.92, 0.78 + 0.16 * (1.0 - n1))
    save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=4.8)


def gen_wood(out_dir: str, prefix: str, base_rgb=(98, 60, 36), plank_cols=6,
             herringbone=False, fluted=False, rough_base=0.48, size: int = 512, seed: int = 21):
    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    n_fine = fbm(size, 24, 4, seed)
    n_coarse = fbm(size, 6, 3, seed + 5)

    if fluted:
        ribs = 32
        phase = (x * ribs) % 1.0
        rib_h = np.sin(phase * math.pi) ** 0.7
        grain = 0.5 + 0.5 * np.sin((y * 18.0 + n_fine * 3.0) * math.pi)
        base = np.array(base_rgb, dtype=np.float32)[None, None, :]
        alb = base * (0.65 + 0.42 * rib_h[..., None] + (grain[..., None] - 0.5) * 0.14)
        height = 0.2 + 0.75 * rib_h + 0.05 * n_fine
        rough = np.clip(rough_base + 0.12 * (1.0 - rib_h), 0.25, 0.85)
        save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=5.5)
        return

    if herringbone:
        # Crisp herringbone oak tiles
        u = (x * 8.0)
        v = (y * 8.0)
        iu = np.floor(u).astype(int)
        iv = np.floor(v).astype(int)
        fu = u - iu
        fv = v - iv
        diag = (iu + iv) % 2 == 0
        plank_id = np.where(diag, (iu * 7 + iv * 13) % 19, (iu * 11 + iv * 5) % 19)
        seam = (fu < 0.035) | (fv < 0.035)
        grain_coord = np.where(diag, fv * 22.0 + n_fine * 2.5, fu * 22.0 + n_fine * 2.5)
        grain = 0.5 + 0.5 * np.sin(grain_coord * math.pi)
        rng = np.random.default_rng(seed + 33)
        pvar = rng.uniform(-0.14, 0.14, 19)[plank_id]
        base = np.array(base_rgb, dtype=np.float32)[None, None, :]
        alb = base * (1.0 + pvar[..., None] + (grain[..., None] - 0.5) * 0.16 + (n_coarse[..., None] - 0.5) * 0.12)
        alb = np.where(seam[..., None], alb * 0.42, alb)
        height = np.where(seam, 0.15, 0.68 + 0.18 * grain + 0.10 * n_fine)
        rough = np.where(seam, 0.88, np.clip(rough_base + 0.16 * (n_coarse - 0.5) + 0.08 * (1.0 - grain), 0.24, 0.78))
        save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.6)
        return

    # Standard wood planks / slats
    p_idx = np.floor(x * plank_cols).astype(int) % plank_cols
    lx = (x * plank_cols) % 1.0
    seam = (lx < 0.03)
    grain = 0.5 + 0.5 * np.sin((x * plank_cols * 9.0 + n_fine * 4.5 + n_coarse * 2.0) * math.pi)
    rng = np.random.default_rng(seed + 55)
    pvar = rng.uniform(-0.14, 0.14, plank_cols)[p_idx]
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (1.0 + pvar[..., None] + (grain[..., None] - 0.5) * 0.18 + (n_coarse[..., None] - 0.5) * 0.12)
    alb = np.where(seam[..., None], alb * 0.35, alb)
    height = np.where(seam, 0.15, 0.65 + 0.22 * grain + 0.10 * n_fine)
    rough = np.where(seam, 0.88, np.clip(rough_base + 0.16 * (n_coarse - 0.5), 0.22, 0.85))
    save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=3.4)


def gen_tile(out_dir: str, prefix: str, tile_rgb=(32, 74, 58), grout_rgb=(36, 38, 36),
             rows=12, cols=6, stagger=True, checker_rgb=None, rough_base=0.26, size: int = 512, seed: int = 31):
    n1 = fbm(size, 12, 3, seed)
    n2 = fbm(size, 32, 3, seed + 9)
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    rh = size / rows
    cw = size / cols
    ri = (y // rh).astype(int)
    xs = (x + ((ri % 2) * (cw * 0.5) if stagger else 0)) % size
    ci = (xs // cw).astype(int)
    ly = (y % rh) / rh
    lx = (xs % cw) / cw
    grout = (ly < 0.065) | (lx < 0.045)
    rng = np.random.default_rng(seed + 71)
    tvar = rng.uniform(-0.07, 0.07, (rows + 2, cols + 2))[ri % rows, ci % cols]
    t1 = np.array(tile_rgb, dtype=np.float32)[None, None, :]
    if checker_rgb is not None:
        t2 = np.array(checker_rgb, dtype=np.float32)[None, None, :]
        is_alt = ((ri + ci) % 2 == 1)[..., None]
        base = np.where(is_alt, t2, t1)
    else:
        base = t1
    alb = base * (1.0 + tvar[..., None] + (n1[..., None] - 0.5) * 0.12 + (n2[..., None] - 0.5) * 0.06)
    gcol = np.array(grout_rgb, dtype=np.float32)[None, None, :]
    alb = np.where(grout[..., None], gcol * (0.85 + 0.3 * n2[..., None]), alb)
    # Beveled cushion profile per tile
    edge = np.minimum(np.minimum(ly, 1.0 - ly), np.minimum(lx, 1.0 - lx))
    bevel = np.clip(edge / 0.12, 0.0, 1.0)
    height = np.where(grout, 0.12, 0.62 + 0.30 * bevel + 0.06 * n2)
    rough = np.where(grout, 0.90, np.clip(rough_base + 0.14 * (n1 - 0.5), 0.12, 0.80))
    save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=4.2)


def gen_terrazzo(out_dir: str, prefix: str, base_rgb=(54, 58, 62), chip_colors=None,
                 rough_base=0.34, size: int = 512, seed: int = 41):
    if chip_colors is None:
        chip_colors = [(185, 180, 170), (110, 114, 118), (28, 30, 34), (160, 128, 96)]
    n1 = fbm(size, 14, 4, seed)
    img = Image.new("RGB", (size, size), base_rgb)
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed + 19)
    for _ in range(950):
        cx, cy = rng.randint(0, size - 1), rng.randint(0, size - 1)
        r = rng.randint(2, 9)
        pts = []
        verts = rng.randint(4, 6)
        for k in range(verts):
            ang = 2 * math.pi * k / verts + rng.uniform(-0.3, 0.3)
            rad = r * rng.uniform(0.55, 1.15)
            pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
        col = rng.choice(chip_colors)
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                if -20 <= cx + ox <= size + 20 and -20 <= cy + oy <= size + 20:
                    draw.polygon([(px + ox, py + oy) for px, py in pts], fill=col)
    alb = np.asarray(img, dtype=np.float32) * (0.90 + 0.20 * n1[..., None])
    # Subtle floor tile grout grid 2x2
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    grout = (y % (size // 2) < 3) | (x % (size // 2) < 3)
    alb = np.where(grout[..., None], alb * 0.55, alb)
    height = np.where(grout, 0.20, 0.72 + 0.16 * n1)
    rough = np.where(grout, 0.85, np.clip(rough_base + 0.16 * (n1 - 0.5), 0.16, 0.72))
    save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.2)


def gen_plaster_or_concrete(out_dir: str, prefix: str, base_rgb=(176, 162, 142),
                            rough_base=0.82, grime=0.22, size: int = 512, seed: int = 51):
    n1 = fbm(size, 6, 4, seed)
    n2 = fbm(size, 24, 4, seed + 13)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (1.0 + (n1[..., None] - 0.5) * (grime * 1.4) + (n2[..., None] - 0.5) * 0.12)
    height = 0.50 + 0.32 * n1 + 0.18 * n2
    rough = np.clip(rough_base + 0.16 * (n1 - 0.5), 0.45, 0.96)
    save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.8)


def gen_metal(out_dir: str, prefix: str, base_rgb=(188, 192, 196), metallic=0.92,
              rough_base=0.26, brushed=True, size: int = 512, seed: int = 61):
    n1 = fbm(size, 8, 3, seed)
    if brushed:
        rng = np.random.default_rng(seed + 5)
        streaks = rng.normal(0.0, 0.06, (size, 1)).astype(np.float32)
        streaks = np.repeat(streaks, size, axis=1)
        n_fine = fbm(size, 32, 2, seed + 17) * 0.06
        pat = streaks + n_fine
    else:
        pat = (fbm(size, 18, 3, seed + 17) - 0.5) * 0.12
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.94 + 0.12 * n1[..., None] + pat[..., None])
    height = np.clip(0.5 + 0.25 * n1 + pat * 1.8, 0.0, 1.0)
    rough = np.clip(rough_base + 0.14 * (n1 - 0.5) + np.abs(pat) * 0.5, 0.08, 0.72)
    save_pbr_triplet(out_dir, prefix, alb, height, rough, metallic, normal_strength=1.8)


def gen_leather(out_dir: str, prefix: str, base_rgb=(112, 48, 28), tufted=True,
                rough_base=0.42, size: int = 512, seed: int = 71):
    n1 = fbm(size, 10, 3, seed)
    n2 = fbm(size, 40, 3, seed + 23)
    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    if tufted:
        # Diamond button tufting
        u = (x * 6.0 + y * 6.0) % 1.0 - 0.5
        v = (x * 6.0 - y * 6.0) % 1.0 - 0.5
        d = np.sqrt(u * u + v * v)
        pillow = np.clip(d / 0.42, 0.0, 1.0) ** 0.65
        crease = (np.abs(u) < 0.03) | (np.abs(v) < 0.03)
        height = np.where(crease, 0.25, 0.20 + 0.72 * pillow + 0.06 * n2)
        alb = base * (0.68 + 0.42 * pillow[..., None] + (n1[..., None] - 0.5) * 0.14)
        rough = np.clip(rough_base + 0.18 * (1.0 - pillow) + 0.08 * n2, 0.22, 0.80)
        save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=5.2)
    else:
        height = 0.5 + 0.25 * n1 + 0.20 * n2
        alb = base * (0.90 + 0.20 * n1[..., None] + (n2[..., None] - 0.5) * 0.08)
        rough = np.clip(rough_base + 0.15 * (n1 - 0.5), 0.24, 0.72)
        save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.2)


def gen_fabric(out_dir: str, prefix: str, base_rgb=(36, 52, 84), rough_base=0.88, size: int = 512, seed: int = 81):
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    weave = (((x // 3) + (y // 3)) % 2).astype(np.float32)
    n1 = fbm(size, 8, 3, seed)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.86 + 0.16 * weave[..., None] + (n1[..., None] - 0.5) * 0.16)
    height = 0.40 + 0.35 * weave + 0.20 * n1
    rough = np.clip(rough_base + 0.08 * (n1 - 0.5), 0.72, 0.98)
    save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.6)


def gen_persian_rug(out_dir: str, prefix: str, size: int = 512, seed: int = 91):
    img = Image.new("RGB", (size, size), (126, 36, 34))
    draw = ImageDraw.Draw(img)
    # Concentric ornamental borders
    borders = [
        (10, (28, 34, 56)),
        (26, (186, 146, 86)),
        (40, (108, 30, 30)),
        (58, (32, 42, 66)),
        (72, (164, 126, 76)),
        (84, (124, 34, 34)),
    ]
    for inset, col in borders:
        draw.rectangle([inset, inset, size - inset, size - inset], fill=col)
    # Repeating geometric diamonds along outer border
    for i in range(16, size - 16, 28):
        for (px, py) in [(i, 49), (i, size - 49), (49, i), (size - 49, i)]:
            draw.polygon([(px, py - 7), (px + 7, py), (px, py + 7), (px - 7, py)], fill=(196, 162, 102))
    # Central medallion
    c = size // 2
    draw.polygon([(c, c - 110), (c + 86, c), (c, c + 110), (c - 86, c)], fill=(30, 38, 62), outline=(196, 158, 96))
    draw.polygon([(c, c - 72), (c + 56, c), (c, c + 72), (c - 56, c)], fill=(142, 44, 38), outline=(210, 178, 120))
    draw.polygon([(c, c - 34), (c + 26, c), (c, c + 34), (c - 26, c)], fill=(192, 154, 92))
    # Subtle woven texture & wear
    n1 = fbm(size, 14, 3, seed)
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    weave = (((x // 2) + (y // 2)) % 2).astype(np.float32)
    alb = np.asarray(img, dtype=np.float32) * (0.82 + 0.14 * weave[..., None] + 0.18 * n1[..., None])
    height = 0.45 + 0.30 * weave + 0.20 * n1
    rough = np.clip(0.86 + 0.10 * (n1 - 0.5), 0.72, 0.98)
    save_pbr_triplet(out_dir, prefix, alb, height, rough, 0.0, normal_strength=2.5)


def gen_pressed_tin(out_dir: str, prefix: str, base_rgb=(218, 210, 194), size: int = 512, seed: int = 95):
    cells = 4
    y = np.arange(size)[:, None] % (size // cells)
    x = np.arange(size)[None, :] % (size // cells)
    c = size // (2 * cells)
    u = np.abs(x - c) / float(c)
    v = np.abs(y - c) / float(c)
    m = np.maximum(u, v)
    h = np.where(m > 0.88, 0.85, np.where(m > 0.72, 0.45, np.where(m > 0.52, 0.78, 0.55 + 0.25 * (1.0 - np.hypot(u, v)))))
    n1 = fbm(size, 10, 3, seed)
    base = np.array(base_rgb, dtype=np.float32)[None, None, :]
    alb = base * (0.84 + 0.22 * h[..., None] + (n1[..., None] - 0.5) * 0.10)
    rough = np.clip(0.55 + 0.18 * (1.0 - h), 0.32, 0.82)
    save_pbr_triplet(out_dir, prefix, alb, h, rough, 0.12, normal_strength=4.5)


def gen_sign_texture(out_path: str, text: str, bg_rgb=(18, 20, 24), fg_rgb=(255, 206, 130),
                     border_rgb=None, width: int = 1024, height: int = 256, vertical: bool = False):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img = Image.new("RGB", (width, height), bg_rgb)
    draw = ImageDraw.Draw(img)
    if border_rgb:
        draw.rounded_rectangle([12, 12, width - 12, height - 12], radius=22, outline=border_rgb, width=10)
    if vertical:
        font = _load_font(int(width * 0.52), bold=True)
        chars = list(text)
        step = (height - 40) / max(len(chars), 1)
        for i, ch in enumerate(chars):
            bbox = draw.textbbox((0, 0), ch, font=font)
            tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
            cx = (width - tw) // 2
            cy = int(20 + i * step + (step - th) * 0.42)
            draw.text((cx, cy), ch, fill=fg_rgb, font=font)
    else:
        fsize = int(height * 0.52)
        font = _load_font(fsize, bold=True)
        bbox = draw.textbbox((0, 0), text, font=font)
        tw = bbox[2] - bbox[0]
        while tw > width - 80 and fsize > 24:
            fsize -= 6
            font = _load_font(fsize, bold=True)
            bbox = draw.textbbox((0, 0), text, font=font)
            tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        draw.text(((width - tw) // 2, (height - th) // 2 - bbox[1] // 2), text, fill=fg_rgb, font=font)
    img.save(out_path)


def gen_arcade_crt_texture(out_path: str, variant: int = 0, width: int = 512, height: int = 512):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    palettes = [
        ((14, 16, 46), (255, 68, 196), (48, 232, 255), (255, 214, 72)),
        ((18, 10, 36), (72, 255, 168), (255, 86, 112), (255, 224, 96)),
        ((10, 24, 42), (255, 152, 48), (64, 216, 255), (242, 72, 220)),
    ]
    bg, c1, c2, c3 = palettes[variant % len(palettes)]
    img = Image.new("RGB", (width, height), bg)
    draw = ImageDraw.Draw(img)
    rng = random.Random(300 + variant)
    # Starfield / retro grid
    for _ in range(90):
        sx, sy = rng.randint(20, width - 20), rng.randint(20, height // 2)
        draw.rectangle([sx, sy, sx + 4, sy + 4], fill=(220, 235, 255))
    # Horizon synth grid
    for y in range(height // 2, height, 28):
        draw.line([(0, y), (width, y)], fill=c1, width=3)
    for x in range(-width, width * 2, 64):
        draw.line([(width // 2, height // 2), (x, height)], fill=c2, width=2)
    # Retro pixel sprites / ships / HUD
    font = _load_font(32, bold=True)
    draw.text((28, 20), f"1UP  {12500 + variant * 4320:06d}", fill=c3, font=font)
    draw.text((width - 170, 20), "HI 99900", fill=c2, font=font)
    for i in range(5):
        px = 76 + i * 84
        py = 130 + (i % 2) * 38
        draw.rectangle([px, py, px + 44, py + 28], fill=c1)
        draw.rectangle([px + 10, py + 8, px + 18, py + 16], fill=(255, 255, 255))
        draw.rectangle([px + 26, py + 8, px + 34, py + 16], fill=(255, 255, 255))
    # Player fighter + laser beams
    draw.polygon([(256, 330), (220, 396), (292, 396)], fill=c2)
    draw.rectangle([252, 210, 260, 326], fill=c3)
    draw.text((130, 435), "INSERT COIN", fill=c3, font=font)
    # Subtle CRT scanlines
    arr = np.asarray(img, dtype=np.float32)
    arr[::4, :, :] *= 0.72
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(out_path)


def gen_barber_pole_texture(out_dir: str, prefix: str = "barber_pole", size: int = 512):
    os.makedirs(out_dir, exist_ok=True)
    y = np.arange(size, dtype=np.float32)[:, None] / size
    x = np.arange(size, dtype=np.float32)[None, :] / size
    phase = (x * 2.0 + y * 3.0) % 1.0
    alb = np.full((size, size, 3), (242, 238, 230), dtype=np.float32)
    red_mask = (phase < 0.24)
    blue_mask = (phase >= 0.50) & (phase < 0.74)
    alb[red_mask] = (205, 36, 42)
    alb[blue_mask] = (32, 74, 168)
    Image.fromarray(alb.astype(np.uint8), "RGB").save(os.path.join(out_dir, f"{prefix}_emissive.png"))


def gen_framed_art(out_dir: str, prefix: str, theme: str = "cafe", size: int = 256, seed: int = 123):
    os.makedirs(out_dir, exist_ok=True)
    img = Image.new("RGB", (size, size), (42, 36, 30))
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed)
    if theme == "menu":
        draw.rectangle([8, 8, size - 8, size - 8], fill=(24, 26, 28), outline=(140, 108, 66), width=5)
        f = _load_font(22, bold=True)
        draw.text((28, 22), "MENU", fill=(235, 212, 165), font=f)
        for i in range(6):
            yy = 66 + i * 28
            draw.line([(28, yy), (165, yy)], fill=(195, 190, 178), width=4)
            draw.line([(190, yy), (222, yy)], fill=(235, 195, 118), width=4)
    elif theme == "arcade_poster":
        draw.rectangle([0, 0, size, size], fill=(20, 14, 42))
        draw.polygon([(20, 220), (128, 40), (236, 220)], fill=(224, 52, 168))
        draw.ellipse([78, 84, 178, 184], fill=(42, 218, 245))
        draw.rectangle([32, 190, 224, 218], fill=(248, 206, 74))
    elif theme == "oil_landscape":
        # Warm golden classic oil painting
        for y in range(size):
            t = y / size
            col = (int(196 - 110 * t), int(164 - 92 * t), int(102 - 62 * t))
            draw.line([(0, y), (size, y)], fill=col)
        draw.ellipse([155, 42, 210, 97], fill=(238, 212, 148))
        draw.polygon([(0, 165), (65, 118), (138, 152), (210, 112), (256, 158), (256, 256), (0, 256)], fill=(68, 56, 36))
        draw.polygon([(0, 195), (90, 175), (170, 202), (256, 182), (256, 256), (0, 256)], fill=(44, 42, 28))
    else:
        # Vintage sepia print
        draw.rectangle([12, 12, size - 12, size - 12], fill=(212, 198, 172))
        draw.ellipse([76, 48, 180, 152], fill=(82, 68, 54))
        draw.rectangle([58, 158, 198, 224], fill=(64, 52, 42))
    alb = np.asarray(img, dtype=np.float32)
    h = fbm(size, 18, 2, seed) * 0.4 + 0.3
    r = np.full((size, size), 0.55, dtype=np.float32)
    save_pbr_triplet(out_dir, prefix, alb, h, r, 0.0, normal_strength=1.4)
