import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

SPEC = {
    "square_px": 157.5,
    "base_rgb": [163, 163, 162],
    "grain_within_std": 8.0,
    "grain_low_boost": 1.6,
    "speck_rgb": [126, 121, 116],
    "specks_per_10k_px": 52,
    "speck_size_px": [1, 2, 2, 2, 3, 4, 4, 6],
    "speck_radius_k": 0.62,
    "speck_strength": [0.55, 1.0],
    "pigment_rgb": [181, 125, 57],
    "alpha_mean": 0.49,
    "alpha_low_boost": 1.0,
    "alpha_square_tilt_std": 0.18,
    "alpha_skew": [0.7, 1.05],
    "alpha_within_std": 0.156,
    "alpha_edge_boost": 0.20,
    "alpha_edge_falloff_px": 9.4,
    "alpha_square_mean_std": 0.09,
}

PSD = json.loads(Path(__file__).with_name("board-texture-psd.json").read_text())


def srgb_to_lin(c):
    c = np.asarray(c, float) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255


def oklch_to_srgb(L, C, h):
    a, b = C * np.cos(np.radians(h)), C * np.sin(np.radians(h))
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    rgb = np.array([
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ])
    return lin_to_srgb(rgb)


def srgb_to_oklch(rgb):
    r, g, b = srgb_to_lin(rgb)
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = np.cbrt([l, m, s])
    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return L, float(np.hypot(a, b)), float(np.degrees(np.arctan2(b, a)) % 360)


def psd_noise(rng, n, psd, window, low_boost=1.0):
    w = rng.standard_normal((n, n))
    fy = np.fft.fftfreq(n)[:, None]
    fx = np.fft.fftfreq(n)[None, :]
    k = np.hypot(fx, fy) * window
    bins = np.arange(len(psd), dtype=float)
    p = np.asarray(psd, float).copy()
    p[1] *= low_boost
    p[0] = p[1]
    amp = np.sqrt(np.interp(np.maximum(k, 1), bins, p, right=p[-1]))
    out = np.real(np.fft.ifft2(np.fft.fft2(w) * amp))
    return out - out.mean()


def scale_within(field, sq, target_std):
    stds = []
    for r in range(8):
        for c in range(8):
            ya, xa = int(round(r * sq)), int(round(c * sq))
            stds.append(field[ya:ya + int(sq), xa:xa + int(sq)].std())
    return field * (target_std / np.mean(stds))


def build(seed, pigment_rgb, size):
    rng = np.random.default_rng(seed)
    sq = size / 8
    n = int(2 ** np.ceil(np.log2(size)))

    window = PSD["psd_window_px"] * sq / SPEC["square_px"]
    lum_noise = psd_noise(rng, n, PSD["gray_lum_psd"], window, SPEC["grain_low_boost"])[:size, :size]
    lum_noise = scale_within(lum_noise, sq, SPEC["grain_within_std"])

    base = np.array(SPEC["base_rgb"], float)
    img = base[None, None, :] + lum_noise[..., None]

    alpha_field = psd_noise(rng, n, PSD["alpha_psd"], window, SPEC["alpha_low_boost"])[:size, :size]
    alpha_field = scale_within(alpha_field, sq, SPEC["alpha_within_std"])
    yy, xx = np.indices((size, size)).astype(float)
    tint = np.array(pigment_rgb, float) - base
    alpha_out = np.zeros((size, size))
    for r in range(8):
        for c in range(8):
            if (r + c) % 2 == 0:
                continue
            ya, yb = int(round(r * sq)), int(round((r + 1) * sq))
            xa, xb = int(round(c * sq)), int(round((c + 1) * sq))
            sl = (slice(ya, yb), slice(xa, xb))
            ly, lx = yy[sl] - ya, xx[sl] - xa
            h, w = ly.shape
            dist = np.minimum.reduce([lx, ly, w - 1 - lx, h - 1 - ly])
            field = alpha_field[sl] - alpha_field[sl].mean()
            field = np.where(field > 0, field * SPEC["alpha_skew"][1], field * SPEC["alpha_skew"][0])
            theta = rng.uniform(0, 2 * np.pi)
            tilt = rng.normal(0, SPEC["alpha_square_tilt_std"])
            ramp = ((lx / w - 0.5) * np.cos(theta) + (ly / h - 0.5) * np.sin(theta)) * tilt * 2
            a = (SPEC["alpha_mean"] + rng.normal(0, SPEC["alpha_square_mean_std"])
                 + field
                 + ramp
                 + SPEC["alpha_edge_boost"] * np.exp(-dist / SPEC["alpha_edge_falloff_px"]))
            a = np.clip(a, 0, 1)
            alpha_out[sl] = a
            img[sl] = img[sl] + a[..., None] * tint

    n_specks = rng.poisson(SPEC["specks_per_10k_px"] * size * size / 1e4)
    speck = np.array(SPEC["speck_rgb"], float)
    for _ in range(n_specks):
        cy, cx = rng.uniform(0, size, 2)
        rad = rng.choice(SPEC["speck_size_px"]) ** 0.5 * SPEC["speck_radius_k"]
        y0, y1 = int(max(cy - 3, 0)), int(min(cy + 4, size))
        x0, x1 = int(max(cx - 3, 0)), int(min(cx + 4, size))
        d = np.hypot(yy[y0:y1, x0:x1] - cy, xx[y0:y1, x0:x1] - cx)
        k = np.clip(rad + 0.5 - d, 0, 1)[..., None] * rng.uniform(*SPEC["speck_strength"])
        img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - k) + speck * k

    return np.clip(img, 0, 255).astype(np.uint8), alpha_out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--size", type=int, default=1260)
    ap.add_argument("--seed", type=int, default=68)
    ap.add_argument("--hues", default="")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    L, C, h = srgb_to_oklch(SPEC["pigment_rgb"])
    variants = {"orange": SPEC["pigment_rgb"]}
    for hue in [float(x) for x in args.hues.split(",") if x]:
        variants[f"purple-h{int(hue)}"] = oklch_to_srgb(L, C, hue).round().astype(int).tolist()

    meta = {"pigment_oklch": [round(L, 4), round(C, 4), round(h, 1)], "variants": {}}
    for name, rgb in variants.items():
        img, alpha = build(args.seed, rgb, args.size)
        Image.fromarray(img).save(out / f"board-{name}.png")
        meta["variants"][name] = "#" + "".join(f"{v:02X}" for v in rgb)
    Image.fromarray((alpha * 255).astype(np.uint8)).save(out / "board-alpha.png")
    (out / "board-meta.json").write_text(json.dumps(meta, indent=2))
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
