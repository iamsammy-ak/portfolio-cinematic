"""Builds the graded figure and portrait layers in public/img from the supplied cut-outs.

Usage (from the project root):  python scripts/make-images.py <folder with headshot.webp and portrait.webp>

Each photo becomes two layers that the page stacks:
  *-base  the cut-out, graded to a warm monochrome with a directional key light
  *-rim   only the light that catches his outline: tungsten amber on the key side
          and along the top, a restrained teal on the shadow side
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else '../_shared')
OUT = Path(__file__).resolve().parent.parent / 'public' / 'img'
OUT.mkdir(parents=True, exist_ok=True)

AMBER = np.array([255, 176, 92], dtype=np.float32)
HOT = np.array([255, 226, 180], dtype=np.float32)
TEAL = np.array([64, 168, 166], dtype=np.float32)


def blur(a, radius):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32) / 255


def shift(a, dx, dy):
    out = np.zeros_like(a)
    h, w = a.shape
    xs0, xs1 = max(0, -dx), min(w, w - dx)
    ys0, ys1 = max(0, -dy), min(h, h - dy)
    out[ys0 + dy:ys1 + dy, xs0 + dx:xs1 + dx] = a[ys0:ys1, xs0:xs1]
    return out


def edge_light(alpha, dx, dy, soft):
    """Light on the edges that face (-dx, -dy): alpha minus a blurred copy pushed inward."""
    inner = shift(blur(alpha, soft), dx, dy)
    return np.clip(alpha - inner, 0, 1) * alpha


def build(name, src_file, heights, fade_bottom, fade_sides=0.0, key_from_right=True):
    im = Image.open(SRC / src_file).convert('RGBA')
    im = im.crop(im.getbbox())
    arr = np.asarray(im, dtype=np.float32) / 255
    lum = arr[..., :3].mean(axis=2)
    alpha = arr[..., 3]
    h, w = alpha.shape
    unit = h / 1900  # every radius below is relative to the standing figure's height

    # --- matte: melt the cut edges of the photograph into the dark -------------
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    xx = np.linspace(0, 1, w, dtype=np.float32)[None, :]
    matte = np.clip((1 - yy) / fade_bottom, 0, 1) ** 1.4
    if fade_sides:
        matte = matte * np.clip(xx / fade_sides, 0, 1) * np.clip((1 - xx) / fade_sides, 0, 1)
    alpha = alpha * matte

    # --- base grade: crushed blacks, warm monochrome, key light from one side --
    tone = np.clip((lum - 0.04) / 0.96, 0, 1) ** 1.22
    key = 0.46 + 0.62 * (xx if key_from_right else 1 - xx)
    key = key * (1.0 - 0.22 * yy)  # the light falls off toward the floor
    tone = tone * key
    warm = np.stack([tone * 1.00, tone * 0.86, tone * 0.66], axis=2)
    cool = np.stack([tone * 0.80, tone * 0.93, tone * 0.96], axis=2)
    shadow_side = (1 - xx if key_from_right else xx)[..., None] * np.ones((h, 1, 1), dtype=np.float32)
    rgb = warm * (1 - 0.20 * shadow_side) + cool * (0.20 * shadow_side)
    base = np.dstack([np.clip(rgb, 0, 1), alpha])

    # --- rim: the light that only catches the outline --------------------------
    sx = int(round(15 * unit))
    s = 1 if key_from_right else -1
    key_rim = edge_light(alpha, -s * sx, int(round(5 * unit)), 7 * unit)
    top_rim = edge_light(alpha, -s * int(round(5 * unit)), int(round(13 * unit)), 6 * unit)
    fill_rim = edge_light(alpha, s * int(round(11 * unit)), 0, 7 * unit)
    surface = 0.55 + 0.75 * lum
    key_rim = np.clip(key_rim * 1.25 * surface, 0, 1) * (1.0 - 0.55 * yy)
    top_rim = np.clip(top_rim * 0.9 * surface, 0, 1) * np.clip(1.2 - yy * 2.2, 0, 1) * np.clip(((xx if key_from_right else 1 - xx) - 0.30) / 0.35, 0, 1)
    fill_rim = np.clip(fill_rim * 0.34 * surface, 0, 1) * (1.0 - 0.5 * yy)
    warm_a = np.clip(key_rim + top_rim, 0, 1)
    warm_rgb = AMBER[None, None, :] + (HOT - AMBER)[None, None, :] * (warm_a ** 2)[..., None]
    rim_a = np.clip(warm_a + fill_rim * 0.8, 0, 1)
    mix = (warm_a / np.maximum(warm_a + fill_rim, 1e-4))[..., None]
    rim_rgb = warm_rgb * mix + TEAL[None, None, :] * (1 - mix)
    rim = np.dstack([rim_rgb / 255, blur(rim_a, 1.2 * unit) * matte])

    for height in heights:
        size = (round(w * height / h), height)
        for layer, data, quality in (('base', base, 82), ('rim', rim, 70)):
            out = Image.fromarray(np.clip(data * 255, 0, 255).astype(np.uint8), 'RGBA')
            out = out.resize(size, Image.LANCZOS)
            path = OUT / f'{name}-{layer}-{height}.webp'
            out.save(path, 'WEBP', quality=quality, alpha_quality=88, method=6)
            print(f'{path.name}: {size[0]}x{size[1]}, {path.stat().st_size // 1024} KB')
    print(f'{name} aspect (w/h): {w / h:.4f}')


build('figure', 'headshot.webp', (1480, 860), fade_bottom=0.14)
build('portrait', 'portrait.webp', (1040, 640), fade_bottom=0.30, fade_sides=0.10, key_from_right=False)
