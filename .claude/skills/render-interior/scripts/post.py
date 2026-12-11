"""Photographic finishing for a linear EXR render.

Adds what a real lens and sensor add: veiling glare around bright areas, a light
vignette, a film-like tone curve (AgX) and fine grain. Works on the saved EXR, so
the look can be changed without rendering again.

Standalone:
  blender -b --factory-startup --python post.py -- --exr <render.exr> --out <image.png> [--set bloom=0.1]
"""
import json
import math
import os
import sys

import bpy
import numpy as np

# The house look. Keep these equal to the finishing block of DEFAULTS in render_lib.py.
DEFAULTS = dict(
    exposure=-0.7,    # stops, applied before everything else
    look="High Contrast",
    wb_temp=5800.0,   # scene white point in kelvin: higher warms, lower cools, 0 = off
    wb_tint=0.0,
    bloom=0.05,       # strength of the glow around windows and lamps
    bloom_thr=2.0,    # brightness (after exposure) above which things start to glow
    veil=0.004,       # overall lens flare haze
    vignette=0.14,    # corner darkening, 0..1
    grain=0.006,      # sensor grain amplitude in display space; about 0.009 for a final at 200 %
    hl_thr=1.0,       # highlight recovery: brightness above this is compressed...
    hl_soft=3.0,      # ...towards hl_thr + hl_soft, keeping detail in the curtains. 0 = off
)


def sidecar_path(exr_path):
    """Where the finishing settings used for a render are remembered, next to its EXR."""
    return os.path.splitext(os.path.abspath(exr_path))[0] + ".finish.json"


def gaussian_blur(img, sigma):
    """Blur an H x W x C float image. Reflect-padded, done in the frequency domain."""
    h0, w0 = img.shape[:2]
    pad = int(max(1, min(3 * sigma, h0 - 1, w0 - 1)))
    p = np.pad(img, ((pad, pad), (pad, pad), (0, 0)), mode="reflect")
    h, w = p.shape[:2]
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    tf = np.exp(-2.0 * (math.pi ** 2) * (sigma ** 2) * (fx * fx + fy * fy)).astype(np.float32)
    out = np.empty_like(p)
    for c in range(p.shape[2]):
        out[:, :, c] = np.fft.irfft2(np.fft.rfft2(p[:, :, c]) * tf, s=(h, w))
    return out[pad:pad + h0, pad:pad + w0]


def load_pixels(path):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    bpy.data.images.remove(img)
    return buf.reshape(h, w, 4)


def apply_view(scene, cfg):
    vs = scene.view_settings
    vs.view_transform = "AgX"
    for look in (cfg["look"], "AgX - " + cfg["look"], "None"):
        try:
            vs.look = look
            break
        except Exception:
            continue
    vs.exposure = 0.0  # exposure is applied to the pixels in process()
    try:
        if cfg["wb_temp"] > 0:
            vs.use_white_balance = True
            vs.white_balance_temperature = cfg["wb_temp"]
            vs.white_balance_tint = cfg["wb_tint"]
        else:
            vs.use_white_balance = False
    except Exception as ex:
        print("white balance skipped", ex)


def process(exr_path, png_path, overrides=None, remember=True):
    """Finish a linear EXR into a PNG. With `remember`, the settings used are saved beside the EXR,
    so a later run of this script alone starts from the same look."""
    cfg = dict(DEFAULTS)
    if overrides:
        cfg.update({k: v for k, v in overrides.items() if k in cfg})
    # Blender resolves relative paths against the drive root, not the working folder: make them absolute.
    exr_path, png_path = os.path.abspath(exr_path), os.path.abspath(png_path)
    if remember:
        with open(sidecar_path(exr_path), "w", encoding="utf-8") as f:
            json.dump(cfg, f, indent=1)

    px = load_pixels(exr_path)
    rgb = np.nan_to_num(px[:, :, :3].astype(np.float32), nan=0.0, posinf=100.0, neginf=0.0)
    h, w = rgb.shape[:2]
    rgb = rgb * np.float32(2.0 ** cfg["exposure"])

    # --- lens glare: light from very bright areas spreads into its surroundings
    if cfg["bloom"] > 0 or cfg["veil"] > 0:
        hot = np.clip(rgb - cfg["bloom_thr"], 0.0, 60.0)
        tight = gaussian_blur(hot, 0.006 * w)
        wide = gaussian_blur(hot, 0.035 * w)
        rgb = rgb + cfg["bloom"] * (0.65 * tight + 0.35 * wide)
        if cfg["veil"] > 0:
            haze = gaussian_blur(np.clip(rgb, 0.0, 60.0), 0.12 * w)
            rgb = rgb * (1.0 - cfg["veil"]) + haze * cfg["veil"]

    # --- highlight recovery, as a photographer would pull back a bright window
    if cfg["hl_soft"] > 0:
        lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
        over = np.maximum(lum - cfg["hl_thr"], 0.0)
        lum2 = np.where(lum > cfg["hl_thr"], cfg["hl_thr"] + over / (1.0 + over / cfg["hl_soft"]), lum)
        rgb = rgb * (lum2 / np.maximum(lum, 1e-6))[:, :, None]

    # --- vignette
    if cfg["vignette"] > 0:
        yy = (np.arange(h, dtype=np.float32)[:, None] - (h - 1) / 2) / (h / 2)
        xx = (np.arange(w, dtype=np.float32)[None, :] - (w - 1) / 2) / (w / 2)
        r2 = (xx * xx + yy * yy) / 2.0  # 1.0 in the corners
        rgb = rgb * (1.0 - cfg["vignette"] * r2 ** 1.3)[:, :, None]

    # --- tone mapping through Blender's own colour management
    scene = bpy.context.scene
    apply_view(scene, cfg)
    out = np.ones((h, w, 4), dtype=np.float32)
    out[:, :, :3] = rgb
    img = bpy.data.images.new("RN_post", w, h, alpha=False, float_buffer=True)
    img.pixels.foreach_set(out.ravel())
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    os.makedirs(os.path.dirname(png_path) or ".", exist_ok=True)
    img.save_render(png_path, scene=scene)
    bpy.data.images.remove(img)

    # --- grain, added in display space where the eye judges it
    if cfg["grain"] > 0:
        disp = load_pixels(png_path)
        rng = np.random.default_rng(7)
        noise = rng.normal(0.0, 1.0, (h, w, 1)).astype(np.float32)
        noise = gaussian_blur(noise, 0.55)
        noise /= max(float(noise.std()), 1e-6)
        luma = disp[:, :, :3].mean(axis=2, keepdims=True)
        weight = 0.35 + 0.65 * np.sqrt(np.clip(4.0 * luma * (1.0 - luma), 0.0, 1.0))  # strongest in midtones
        disp[:, :, :3] = np.clip(disp[:, :, :3] + noise * weight * cfg["grain"], 0.0, 1.0)
        disp[:, :, 3] = 1.0
        final = bpy.data.images.new("RN_final", w, h, alpha=False, float_buffer=False)
        final.pixels.foreach_set(disp.ravel())
        final.filepath_raw = png_path
        final.file_format = "PNG"
        final.save()
        bpy.data.images.remove(final)
    print("POST", png_path, {k: cfg[k] for k in ("exposure", "look", "wb_temp", "bloom", "veil", "vignette", "grain")})
    return png_path


if __name__ == "__main__":
    import argparse

    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--exr", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--set", action="append", default=[])
    a = ap.parse_args(argv)
    # Start from the settings the render itself was finished with, then apply the changes asked for.
    ov = {}
    side = sidecar_path(a.exr)
    if os.path.exists(side):
        with open(side, encoding="utf-8") as f:
            ov = {k: v for k, v in json.load(f).items() if k in DEFAULTS}
        print("POST starting from", side)
    else:
        print("POST no saved settings beside the EXR: starting from the house look")
    for kv in a.set:
        k, v = kv.split("=", 1)
        if k not in DEFAULTS:
            raise SystemExit("unknown setting: %s (known: %s)" % (k, ", ".join(sorted(DEFAULTS))))
        ov[k] = v if isinstance(DEFAULTS[k], str) else float(v)
    process(a.exr, a.out, ov, remember=False)
