"""Convert uploaded personal photos into calibrated sRGB WebP marble textures.

Usage:
    python scripts/generate-about-marbles.py [source_dir]
"""

from __future__ import annotations

import io
import sys
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "public" / "images" / "about"
DEFAULT_SOURCE_DIR = Path(
    r"C:\Users\trong\.gemini\antigravity\brain\ab332ff3-0f2c-485c-9182-d371edfb11e8\.user_uploaded"
)
SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_SIZE = (768, 1024)


def convert_to_srgb(im: Image.Image) -> tuple[Image.Image, str]:
    """Convert any embedded ICC profile (e.g. Display P3) into calibrated sRGB."""
    im = ImageOps.exif_transpose(im)
    icc = im.info.get("icc_profile")
    srgb_profile = ImageCms.createProfile("sRGB")

    if icc:
        try:
            input_profile = ImageCms.getOpenProfile(io.BytesIO(icc))
            profile_name = ImageCms.getProfileName(input_profile).strip()
            converted = ImageCms.profileToProfile(
                im, input_profile, srgb_profile, outputMode="RGB"
            )
            return converted, f"{profile_name} -> sRGB"
        except Exception as exc:  # noqa: BLE001
            print(f"  [warn] ICC conversion skipped ({exc}); falling back to RGB")

    if im.mode != "RGB":
        im = im.convert("RGB")
    return im, "RGB"


def main() -> None:
    source_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SOURCE_DIR
    if not source_dir.exists():
        raise FileNotFoundError(f"Source directory not found: {source_dir}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    files = sorted(
        p
        for p in source_dir.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
    )
    if not files:
        raise RuntimeError(f"No supported images found in {source_dir}")

    for idx, src_path in enumerate(files, start=1):
        with Image.open(src_path) as raw_im:
            im, color_note = convert_to_srgb(raw_im)
            im.thumbnail(MAX_SIZE, Image.Resampling.LANCZOS)

        out_path = OUT_DIR / f"marble-{idx:02d}.webp"
        im.save(out_path, "WEBP", quality=92, method=6)
        size_kb = out_path.stat().st_size / 1024
        print(
            f"{src_path.name} ({color_note}) -> {out_path.relative_to(REPO_ROOT)} "
            f"({im.size[0]}x{im.size[1]}, {size_kb:.1f} KB)"
        )


if __name__ == "__main__":
    main()
