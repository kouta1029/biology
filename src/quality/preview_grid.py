"""Helper to generate multi-frame QC comparison grid with scientific labels.

Used for Phase 3 review gates (Frames 1, 90, 180, 300).
"""
import os
from pathlib import Path
from typing import List, Tuple
from PIL import Image, ImageDraw, ImageFont


def create_qc_grid(
    frame_paths: List[Tuple[int, str, str]],  # (frame_num, time_str, image_path)
    output_grid_path: str | Path,
    thumb_width: int = 640,
    thumb_height: int = 360,
    title: str = "C02_S004 Plant Fiber & Microbe Decomposition [Schematic CG / 模式図] - Stage Review",
) -> Path:
    """Create a 2x2 labeled comparison image for visual quality inspection."""
    output_path = Path(output_grid_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    grid_w = thumb_width * 2 + 30
    grid_h = thumb_height * 2 + 70

    canvas = Image.new("RGB", (grid_w, grid_h), color=(18, 22, 25))
    draw = ImageDraw.Draw(canvas)

    # Title header
    draw.text((20, 15), title, fill=(230, 240, 245))

    positions = [
        (10, 45),                              # Top-Left
        (thumb_width + 20, 45),                # Top-Right
        (10, thumb_height + 55),               # Bottom-Left
        (thumb_width + 20, thumb_height + 55), # Bottom-Right
    ]

    for idx, (frame_num, label, img_path) in enumerate(frame_paths[:4]):
        p = Path(img_path)
        if not p.is_file():
            continue
        with Image.open(p) as img:
            thumb = img.resize((thumb_width, thumb_height), Image.Resampling.LANCZOS)
            x, y = positions[idx]
            canvas.paste(thumb, (x, y))

            # Banner overlay for label
            draw.rectangle([x, y, x + thumb_width, y + 26], fill=(10, 15, 20))
            caption = f"Frame {frame_num} ({label})"
            draw.text((x + 8, y + 6), caption, fill=(80, 220, 255))

    canvas.save(output_path, "PNG")
    print(f"[QC GRID CREATED] {output_path}")
    return output_path
