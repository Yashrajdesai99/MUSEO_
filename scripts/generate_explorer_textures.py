"""
Generates crisp, museum-grade procedural PBR textures (albedo, normal, roughness)
for the rebuilt MUSEO Explorer AI Tutor and Expedition Jeep GLBs.

Output directory: passed via --out <dir> (defaults to scripts/_explorer_tex).
"""
from __future__ import annotations

import math
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def hash_noise(h: int, w: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    return rng.random((h, w), dtype=np.float32)


def smooth_noise(h: int, w: int, scale: int, seed: int) -> np.ndarray:
    sh = max(2, h // scale)
    sw = max(2, w // scale)
    small = (hash_noise(sh, sw, seed) * 255.0).astype(np.uint8)
    im = Image.fromarray(small, mode="L").resize((w, h), Image.Resampling.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def fbm(h: int, w: int, seed: int, octaves=(64, 32, 16, 8, 4)) -> np.ndarray:
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 0.5
    tot = 0.0
    for i, sc in enumerate(octaves):
        acc += smooth_noise(h, w, sc, seed + i * 31) * amp
        tot += amp
        amp *= 0.5
    return acc / max(tot, 1e-6)


def height_to_normal(height: np.ndarray, strength: float = 2.0) -> Image.Image:
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * strength
    dz = np.ones_like(height)
    ln = np.sqrt(dx * dx + dy * dy + dz * dz)
    nx = (-dx / ln) * 0.5 + 0.5
    ny = (dy / ln) * 0.5 + 0.5
    nz = (dz / ln) * 0.5 + 0.5
    rgb = np.stack([nx, ny, nz], axis=-1)
    return Image.fromarray(np.clip(rgb * 255.0, 0, 255).astype(np.uint8), mode="RGB")


def generate_iris(out_dir: pathlib.Path, size: int = 1024) -> None:
    """
    Feature-film fibrous amber-hazel iris with ZERO baked white fake-catchlight dots.
    Real-time specular glints come from the curved physical Cornea dome in Three.js.
    """
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    nx = (xx - size * 0.5) / (size * 0.5)
    ny = (yy - size * 0.5) / (size * 0.5)
    r = np.sqrt(nx * nx + ny * ny)
    ang = np.arctan2(ny, nx)

    # Multi-frequency radial stroma fibers (high-frequency organic filaments)
    ang_bins = 720
    rng = np.random.default_rng(1042)
    f1 = rng.random(ang_bins, dtype=np.float32)
    f2 = rng.random(ang_bins // 3, dtype=np.float32)
    a_norm = (ang + math.pi) / (2.0 * math.pi)
    idx1 = np.clip((a_norm * ang_bins).astype(np.int32), 0, ang_bins - 1)
    idx2 = np.clip((a_norm * (ang_bins // 3)).astype(np.int32), 0, len(f2) - 1)
    fiber = 0.65 * f1[idx1] + 0.35 * f2[idx2]
    # Soft radial waviness
    wiggle = np.sin(ang * 28.0 + r * 20.0) * 0.5 + 0.5
    fiber = 0.62 * fiber + 0.38 * wiggle

    # Base warm ivory sclera with soft outer edge tint & subtle corner warmth
    sclera_r = np.full((size, size), 246.0, dtype=np.float32)
    sclera_g = np.full((size, size), 240.0, dtype=np.float32)
    sclera_b = np.full((size, size), 230.0, dtype=np.float32)
    edge_shade = np.clip((r - 0.50) / 0.50, 0.0, 1.0)
    sclera_r -= edge_shade * 16.0
    sclera_g -= edge_shade * 26.0
    sclera_b -= edge_shade * 30.0
    # Soft bluish shadow band just around outer sclera
    img = np.stack([sclera_r, sclera_g, sclera_b], axis=-1)

    iris_r = 0.44
    pupil_r = 0.165

    # Soft limbal feather transition
    t_iris = np.clip((r - pupil_r) / (iris_r - pupil_r), 0.0, 1.0)
    mask_iris = np.clip((iris_r + 0.015 - r) / 0.024, 0.0, 1.0)

    # Rich amber-honey-hazel palette (inner gold -> mid burnished amber -> dark espresso limbal ring)
    col_inner = np.array([228.0, 154.0, 56.0], dtype=np.float32)
    col_mid = np.array([154.0, 82.0, 26.0], dtype=np.float32)
    col_outer = np.array([62.0, 32.0, 12.0], dtype=np.float32)
    col_limbal = np.array([18.0, 10.0, 6.0], dtype=np.float32)

    ir = np.zeros_like(img)
    w_mid = np.clip(t_iris / 0.58, 0.0, 1.0)[..., None]
    w_out = np.clip((t_iris - 0.50) / 0.40, 0.0, 1.0)[..., None]
    w_lim = np.clip((t_iris - 0.80) / 0.20, 0.0, 1.0)[..., None]

    ir = col_inner * (1.0 - w_mid) + col_mid * w_mid
    ir = ir * (1.0 - w_out) + col_outer * w_out
    ir = ir * (1.0 - w_lim) + col_limbal * w_lim

    # Overlay radial glowing stroma highlights
    streak = (fiber - 0.42)[..., None]
    ir += streak * np.array([68.0, 42.0, 14.0], dtype=np.float32) * (1.0 - w_lim)

    # Golden lower caustic bounce inside bottom iris (classic Pixar eye warmth!)
    caustic = np.clip((ny - 0.06) / 0.34, 0.0, 1.0) * (1.0 - np.abs(nx) * 1.4)
    caustic = np.clip(caustic, 0.0, 1.0) * np.clip(1.0 - w_lim[..., 0], 0.0, 1.0)
    ir += caustic[..., None] * np.array([62.0, 46.0, 12.0], dtype=np.float32)

    # Subtle upper-lid ambient shadow darkening top of iris for depth
    top_ao = np.clip((-ny - 0.08) / 0.36, 0.0, 1.0) * 0.30
    ir *= (1.0 - top_ao[..., None])

    # Crisp dark collarette ring just outside pupil
    collar = np.exp(-((t_iris - 0.16) / 0.04) ** 2) * 0.25
    ir *= (1.0 - collar[..., None])

    # Composite iris onto sclera
    m = mask_iris[..., None]
    img = img * (1.0 - m) + np.clip(ir, 0, 255) * m

    # Deep obsidian pupil with ultra-soft edge
    mask_pupil = np.clip((pupil_r + 0.008 - r) / 0.015, 0.0, 1.0)[..., None]
    img = img * (1.0 - mask_pupil) + np.array([5.0, 4.0, 5.0], dtype=np.float32) * mask_pupil

    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), mode="RGB").filter(
        ImageFilter.GaussianBlur(radius=0.6)
    ).save(out_dir / "iris_amber_hazel.png")


def generate_skin_maps(out_dir: pathlib.Path, size: int = 1024) -> None:
    """
    Soft warm Pixar peach-terracotta skin texture with subtle cheeks blush, nose freckles,
    pore micro-normal variation, and dewy/matte roughness map.
    UV convention for ExplorerHead: planar front projection u in [0,1] (left->right), v in [0,1] (chin->crown).
    """
    n_fine = fbm(size, size, 17, (32, 16, 8, 4))
    n_blotch = fbm(size, size, 53, (128, 64, 32))

    # Warm olive-peach subsurface skin base
    base = np.zeros((size, size, 3), dtype=np.float32)
    base[..., 0] = 228.0 + (n_blotch - 0.5) * 14.0 + (n_fine - 0.5) * 6.0
    base[..., 1] = 166.0 + (n_blotch - 0.5) * 12.0 + (n_fine - 0.5) * 5.0
    base[..., 2] = 128.0 + (n_blotch - 0.5) * 10.0 + (n_fine - 0.5) * 4.0

    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = xx / size  # 0 left -> 1 right
    v = yy / size  # 0 top (crown) -> 1 bottom (chin)

    # Warm rosy cheek blush (symmetrical ovals)
    for cu in (0.31, 0.69):
        d = np.sqrt(((u - cu) / 0.13) ** 2 + ((v - 0.58) / 0.085) ** 2)
        blush = np.clip(1.0 - d, 0.0, 1.0) ** 1.7
        base[..., 0] += blush * 20.0
        base[..., 1] -= blush * 12.0
        base[..., 2] -= blush * 10.0

    # Warm nose-tip & nose-bridge subsurface kiss
    dn = np.sqrt(((u - 0.50) / 0.095) ** 2 + ((v - 0.54) / 0.07) ** 2)
    nose_warm = np.clip(1.0 - dn, 0.0, 1.0) ** 1.6
    base[..., 0] += nose_warm * 18.0
    base[..., 1] -= nose_warm * 8.0
    base[..., 2] -= nose_warm * 8.0

    # Subtle lower forehead & chin warm tone variation
    fore = np.clip(1.0 - np.abs(v - 0.25) / 0.22, 0.0, 1.0)
    base[..., 0] += fore * 4.0
    base[..., 1] += fore * 3.0

    # Soft eye-socket warm terracotta ambient occlusion around sockets
    for eu in (0.365, 0.635):
        de = np.sqrt(((u - eu) / 0.105) ** 2 + ((v - 0.44) / 0.085) ** 2)
        ao = np.clip(1.0 - de, 0.0, 1.0) ** 1.8
        base[..., 0] -= ao * 18.0
        base[..., 1] -= ao * 24.0
        base[..., 2] -= ao * 22.0

    # Subtle cute nose/cheek freckles (deterministic seeded scatter)
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), mode="RGB")
    draw = ImageDraw.Draw(img, "RGBA")
    rng = np.random.default_rng(771)
    for _ in range(42):
        side = -1 if rng.random() < 0.5 else 1
        fu = 0.50 + side * rng.uniform(0.03, 0.20)
        fv = rng.uniform(0.51, 0.61)
        fr = rng.uniform(1.8, 3.6)
        alpha = int(rng.uniform(42, 85))
        draw.ellipse(
            [fu * size - fr, fv * size - fr, fu * size + fr, fv * size + fr],
            fill=(142, 82, 48, alpha),
        )
    img = img.filter(ImageFilter.GaussianBlur(radius=0.5))
    img.save(out_dir / "skin_hero.png")

    # Roughness map: dewier on nose/cheeks (0.42), softer matte elsewhere (0.60)
    rough = np.full((size, size), 0.59, dtype=np.float32) + (n_fine - 0.5) * 0.06
    rough -= nose_warm * 0.16
    for cu in (0.31, 0.69):
        dc = np.sqrt(((u - cu) / 0.12) ** 2 + ((v - 0.57) / 0.08) ** 2)
        rough -= np.clip(1.0 - dc, 0.0, 1.0) ** 1.6 * 0.10
    Image.fromarray(np.clip(rough * 255.0, 0, 255).astype(np.uint8), mode="L").save(
        out_dir / "skin_roughness.png"
    )

    # Subtle skin pore normal map
    pores = fbm(size, size, 211, (8, 4, 2))
    height_to_normal(pores, strength=0.65).save(out_dir / "skin_normal.png")


def generate_fabric_twill(
    out_dir: pathlib.Path,
    prefix: str,
    base_rgb: tuple[float, float, float],
    rough_base: float,
    seed: int,
    size: int = 512,
) -> None:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    diag = np.sin((xx + yy) * (math.pi / 2.5)) * 0.5 + 0.5
    cross = np.sin((xx - yy) * (math.pi / 5.0)) * 0.5 + 0.5
    weave = 0.68 * diag + 0.32 * cross
    slub = fbm(size, size, seed, (64, 32, 16, 8))

    col = np.zeros((size, size, 3), dtype=np.float32)
    mod = (weave - 0.5) * 0.09 + (slub - 0.5) * 0.10
    for c in range(3):
        col[..., c] = base_rgb[c] * (1.0 + mod)
    Image.fromarray(np.clip(col * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(
        out_dir / f"{prefix}.png"
    )

    rough = rough_base + (weave - 0.5) * 0.09 + (slub - 0.5) * 0.08
    Image.fromarray(np.clip(rough * 255.0, 0, 255).astype(np.uint8), mode="L").save(
        out_dir / f"{prefix}_rough.png"
    )

    height_to_normal(weave * 0.72 + slub * 0.28, strength=1.7).save(
        out_dir / f"{prefix}_normal.png"
    )


def generate_leather(
    out_dir: pathlib.Path,
    prefix: str,
    base_rgb: tuple[float, float, float],
    rough_base: float,
    seed: int,
    size: int = 512,
) -> None:
    pebble = fbm(size, size, seed, (16, 8, 4, 2))
    wear = fbm(size, size, seed + 19, (128, 64, 32))
    # Create subtle organic pebble cells
    grain = np.sin(pebble * 18.0) * 0.5 + 0.5
    col = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        col[..., c] = base_rgb[c] * (0.86 + wear * 0.26 + (grain - 0.5) * 0.08)
    Image.fromarray(np.clip(col * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(
        out_dir / f"{prefix}.png"
    )
    rough = rough_base - (wear - 0.5) * 0.14 + (grain - 0.5) * 0.08
    Image.fromarray(np.clip(rough * 255.0, 0, 255).astype(np.uint8), mode="L").save(
        out_dir / f"{prefix}_rough.png"
    )
    height_to_normal(grain * 0.65 + pebble * 0.35, strength=2.2).save(
        out_dir / f"{prefix}_normal.png"
    )


def generate_hair_strands(out_dir: pathlib.Path, size: int = 512) -> None:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    rng = np.random.default_rng(309)
    col_profile = rng.random(size, dtype=np.float32)
    s_raw = np.broadcast_to(col_profile[None, :], (size, size)).copy()
    # Gentle flowing wave along strand axis
    wave = np.sin(xx * 0.26 + np.sin(yy * 0.025) * 3.0) * 0.5 + 0.5
    strands = 0.55 * s_raw + 0.45 * wave
    strands = np.asarray(
        Image.fromarray((strands * 255).astype(np.uint8), "L").filter(
            ImageFilter.GaussianBlur(radius=0.8)
        ),
        dtype=np.float32,
    ) / 255.0

    # Rich layered chestnut-auburn tones (dark roots -> sunlit golden-brown highlights)
    col = np.zeros((size, size, 3), dtype=np.float32)
    col[..., 0] = 0.17 + strands * 0.24
    col[..., 1] = 0.075 + strands * 0.12
    col[..., 2] = 0.032 + strands * 0.055
    Image.fromarray(np.clip(col * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(
        out_dir / "hair_strand.png"
    )
    height_to_normal(strands, strength=2.8).save(out_dir / "hair_strand_normal.png")


def generate_museo_crest(out_dir: pathlib.Path, size: int = 512) -> None:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx = cy = size // 2
    # Outer brass rim
    d.ellipse([12, 12, size - 12, size - 12], fill=(214, 158, 42, 255))
    # Obsidian inner enamel
    d.ellipse([44, 44, size - 44, size - 44], fill=(14, 14, 14, 255))
    # Cadmium yellow compass ring
    d.ellipse([70, 70, size - 70, size - 70], outline=(255, 212, 0, 255), width=12)
    # 4-point explorer compass star
    pts = [
        (cx, 108), (cx + 34, cy - 34), (size - 108, cy), (cx + 34, cy + 34),
        (cx, size - 108), (cx - 34, cy + 34), (108, cy), (cx - 34, cy - 34),
    ]
    d.polygon(pts, fill=(255, 212, 0, 255))
    d.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=(237, 233, 224, 255))
    img.save(out_dir / "museo_crest.png")


def generate_jeep_maps(out_dir: pathlib.Path, size: int = 512) -> None:
    n = fbm(size, size, 991, (128, 64, 32, 16))
    fine = fbm(size, size, 411, (8, 4, 2))
    # Heritage museum expedition olive drab (matte satin enamel)
    col = np.zeros((size, size, 3), dtype=np.float32)
    col[..., 0] = 0.24 + (n - 0.5) * 0.06 + (fine - 0.5) * 0.02
    col[..., 1] = 0.29 + (n - 0.5) * 0.07 + (fine - 0.5) * 0.02
    col[..., 2] = 0.17 + (n - 0.5) * 0.05 + (fine - 0.5) * 0.015
    Image.fromarray(np.clip(col * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(
        out_dir / "jeep_olive.png"
    )
    rough = 0.48 + (n - 0.5) * 0.18 + (fine - 0.5) * 0.06
    Image.fromarray(np.clip(rough * 255.0, 0, 255).astype(np.uint8), mode="L").save(
        out_dir / "jeep_olive_rough.png"
    )
    height_to_normal(fine * 0.7 + n * 0.3, strength=0.8).save(out_dir / "jeep_olive_normal.png")


def main() -> None:
    out_dir = pathlib.Path(r"C:\Users\DELL\.gemini\antigravity\brain\0f20aaa7-1226-4ebb-9c65-3cf937cde67c\scratch\explorer_tex")
    if "--out" in sys.argv:
        out_dir = pathlib.Path(sys.argv[sys.argv.index("--out") + 1])
    out_dir.mkdir(parents=True, exist_ok=True)

    generate_iris(out_dir, 1024)
    generate_skin_maps(out_dir, 1024)
    # Tailored warm sandstone-khaki jacket
    generate_fabric_twill(out_dir, "jacket_khaki", (0.76, 0.65, 0.47), 0.80, 101, 512)
    # Crisp lighter warm-cream hat canvas
    generate_fabric_twill(out_dir, "hat_canvas", (0.86, 0.80, 0.66), 0.78, 202, 512)
    # Deep heritage field-olive trousers (bold contrast against sandstone jacket!)
    generate_fabric_twill(out_dir, "pants_olive", (0.28, 0.32, 0.24), 0.84, 303, 512)
    # Saddle brown & dark espresso full-grain leathers
    generate_leather(out_dir, "leather_saddle", (0.40, 0.20, 0.085), 0.42, 404, 512)
    generate_leather(out_dir, "leather_espresso", (0.17, 0.085, 0.038), 0.38, 505, 512)
    # Flowing chestnut hair strands
    generate_hair_strands(out_dir, 512)
    # Crisp MUSEO crest badge
    generate_museo_crest(out_dir, 512)
    # Jeep heritage olive enamel
    generate_jeep_maps(out_dir, 512)

    print(f"Generated {len(list(out_dir.glob('*.png')))} PBR texture maps in {out_dir}")


if __name__ == "__main__":
    main()
