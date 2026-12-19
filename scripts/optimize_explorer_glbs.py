"""
Optimizes embedded textures inside public/models/explorer-companion.glb and
public/models/explorer-jeep.glb without changing geometry, rigs, morphs, or animations.
- Keeps RGBA PNGs (like museo_crest) untouched as lossless PNG.
- Re-encodes large opaque PNG textures (skin_normal, leather normals, weaves, iris)
  as crisp JPEG (quality 90 for albedo/iris, 92 for normal/roughness) capped at 512px
  for tiling weaves/normals and 1024px for hero face/iris.
"""
from __future__ import annotations

import io
import json
import pathlib
import struct

from PIL import Image


def optimize_glb(path: pathlib.Path) -> None:
    raw = path.read_bytes()
    magic, version, total_len = struct.unpack_from("<III", raw, 0)
    assert magic == 0x46546C67 and version == 2, f"Not a valid glTF 2.0 GLB: {path}"

    json_len, json_type = struct.unpack_from("<II", raw, 12)
    assert json_type == 0x4E4F534A
    gltf = json.loads(raw[20 : 20 + json_len].decode("utf-8"))

    bin_off = 20 + json_len
    bin_len, bin_type = struct.unpack_from("<II", raw, bin_off)
    assert bin_type == 0x004E4942
    bin_data = raw[bin_off + 8 : bin_off + 8 + bin_len]

    images = gltf.get("images", [])
    bvs = gltf.get("bufferViews", [])

    # Rewrite embedded image payloads into bufferViews (keep non-image views intact!)
    img_bv_set = {img["bufferView"] for img in images if "bufferView" in img}
    img_bv_to_img = {img["bufferView"]: img for img in images if "bufferView" in img}

    new_bin = bytearray()
    for idx, bv in enumerate(bvs):
        src_off = bv.get("byteOffset", 0)
        src_len = bv["byteLength"]
        chunk = bin_data[src_off : src_off + src_len]

        if idx in img_bv_set:
            img_meta = img_bv_to_img[idx]
            name = (img_meta.get("name") or "").lower()
            im = Image.open(io.BytesIO(chunk))
            has_alpha = im.mode in ("RGBA", "LA") and im.getextrema()[-1][0] < 250
            if not has_alpha:
                im_rgb = im.convert("RGB")
                max_dim = 1024 if ("iris" in name or "skin_hero" in name) else 512
                if max(im_rgb.size) > max_dim:
                    im_rgb.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                q = 92 if ("normal" in name or "iris" in name or "rough" in name) else 88
                im_rgb.save(buf, format="JPEG", quality=q, optimize=True)
                cand = buf.getvalue()
                if len(cand) < len(chunk):
                    chunk = cand
                    img_meta["mimeType"] = "image/jpeg"

        # 4-byte align
        while len(new_bin) % 4 != 0:
            new_bin.append(0)
        bv["byteOffset"] = len(new_bin)
        bv["byteLength"] = len(chunk)
        new_bin.extend(chunk)

    while len(new_bin) % 4 != 0:
        new_bin.append(0)
    gltf["buffers"][0]["byteLength"] = len(new_bin)

    jb = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jb) % 4 != 0:
        jb += b" "

    total = 12 + 8 + len(jb) + 8 + len(new_bin)
    out = bytearray()
    out.extend(struct.pack("<III", 0x46546C67, 2, total))
    out.extend(struct.pack("<II", len(jb), 0x4E4F534A))
    out.extend(jb)
    out.extend(struct.pack("<II", len(new_bin), 0x004E4942))
    out.extend(new_bin)

    old_sz = len(raw)
    path.write_bytes(out)
    print(f"Optimized {path.name}: {old_sz:,} -> {len(out):,} bytes ({100*(1-len(out)/old_sz):.1f}% smaller)")


def main() -> None:
    root = pathlib.Path(r"C:\Users\DELL\Documents\museverse\public\models")
    for fname in ("explorer-companion.glb", "explorer-jeep.glb"):
        p = root / fname
        if p.exists():
            optimize_glb(p)


if __name__ == "__main__":
    main()
