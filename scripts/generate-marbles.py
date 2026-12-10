"""Convert uploaded personal photos into calibrated sRGB WebP marble textures.

Usage:
    python scripts/generate-marbles.py <source_dir> [--start-index N] [--glob PATTERN]
"""

from __future__ import annotations

import argparse
import io
import re
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
except ImportError:
    pass

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "public" / "images" / "marbles"
MARBLES_DATA_PATH = REPO_ROOT / "src" / "features" / "marbles" / "data" / "marblesData.ts"
SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".heif", ".heic"}
MAX_SIZE = (768, 1024)
MARBLE_FILE_RE = re.compile(r"^marble-(\d+)\.webp$")
DIMENSIONS_BLOCK_RE = re.compile(
    r"(const MARBLE_IMAGE_DIMENSIONS:[^\[]*=\s*\[)(.*?)(\])",
    re.DOTALL,
)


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


def detect_next_index(out_dir: Path) -> int:
    max_idx = 0
    if out_dir.exists():
        for path in out_dir.iterdir():
            match = MARBLE_FILE_RE.match(path.name)
            if match:
                max_idx = max(max_idx, int(match.group(1)))
    return max_idx + 1


def sync_marbles_data_dimensions(out_dir: Path, data_path: Path) -> int:
    """Updates MARBLE_IMAGE_DIMENSIONS in marblesData.ts from public/images/marbles/*.webp."""
    marble_files: list[tuple[int, Path]] = []
    for path in out_dir.iterdir():
        match = MARBLE_FILE_RE.match(path.name)
        if match and path.is_file():
            marble_files.append((int(match.group(1)), path))
    marble_files.sort(key=lambda item: item[0])

    dims: list[tuple[int, int]] = []
    for _, path in marble_files:
        with Image.open(path) as im:
            dims.append(im.size)

    if data_path.exists() and dims:
        source = data_path.read_text(encoding="utf-8")
        rows: list[str] = []
        for i in range(0, len(dims), 5):
            chunk = ", ".join(f"[{w}, {h}]" for w, h in dims[i : i + 5])
            rows.append(f"  {chunk},")
        formatted = "\n" + "\n".join(rows) + "\n"
        updated, count = DIMENSIONS_BLOCK_RE.subn(rf"\1{formatted}\3", source, count=1)
        if count == 1 and updated != source:
            data_path.write_text(updated, encoding="utf-8")

    return len(dims)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate sRGB WebP marble textures.")
    parser.add_argument(
        "source_dir",
        nargs="?",
        help="Directory containing source images to convert (omit with --sync-only).",
    )
    parser.add_argument(
        "--start-index",
        type=int,
        default=None,
        help="1-based marble index for the first output file (defaults to next unused index).",
    )
    parser.add_argument("--glob", dest="pattern", default="*")
    parser.add_argument(
        "--sync-only",
        action="store_true",
        help="Only refresh MARBLE_IMAGE_DIMENSIONS in marblesData.ts from existing WebPs.",
    )
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    if not args.sync_only:
        if not args.source_dir:
            parser.error("source_dir is required unless --sync-only is specified")

        source_dir = Path(args.source_dir)
        if not source_dir.exists():
            raise FileNotFoundError(f"Source directory not found: {source_dir}")

        files = sorted(
            p
            for p in source_dir.glob(args.pattern)
            if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
        )
        if not files:
            raise RuntimeError(f"No supported images found in {source_dir}")

        start_index = args.start_index if args.start_index is not None else detect_next_index(OUT_DIR)
        for idx, src_path in enumerate(files, start=start_index):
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

    total = sync_marbles_data_dimensions(OUT_DIR, MARBLES_DATA_PATH)
    print(f"Synced {total} marble dimensions in {MARBLES_DATA_PATH.relative_to(REPO_ROOT)}")


if __name__ == "__main__":
    main()
