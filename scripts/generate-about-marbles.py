"""Convert uploaded personal photos into calibrated sRGB WebP marble textures.

Usage:
    python scripts/generate-about-marbles.py [source_dir] [--start-index N] [--glob PATTERN]
"""

from __future__ import annotations

import argparse
import io
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
except ImportError:
    pass

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "public" / "images" / "about"
DEFAULT_SOURCE_DIR = Path(
    r"C:\Users\trong\.gemini\antigravity\brain\ab332ff3-0f2c-485c-9182-d371edfb11e8\.user_uploaded"
)
SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".heif", ".heic"}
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
    parser = argparse.ArgumentParser(description="Generate sRGB WebP marble textures.")
    parser.add_argument("source_dir", nargs="?", default=str(DEFAULT_SOURCE_DIR))
    parser.add_argument("--start-index", type=int, default=1)
    parser.add_argument("--glob", dest="pattern", default="*")
    args = parser.parse_args()

    source_dir = Path(args.source_dir)
    if not source_dir.exists():
        raise FileNotFoundError(f"Source directory not found: {source_dir}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    files = sorted(
        p
        for p in source_dir.glob(args.pattern)
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
    )
    if not files:
        raise RuntimeError(f"No supported images found in {source_dir}")

    for idx, src_path in enumerate(files, start=args.start_index):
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
