"""Multi-Version Visual Comparison Matrix Generator (v1 vs v2 vs v3).

Used to visually evaluate iterative progress across F1, F90, F180, F300.
"""
import os
from pathlib import Path
from typing import Dict, List, Optional
from PIL import Image, ImageDraw, ImageFont


def create_version_comparison_matrix(
    version_data: Dict[str, List[Path | str]],  # {"v1": [f1, f90, f180, f300], ...}
    stage_titles: List[str],                    # ["F1 (0.0s)", "F90 (3.0s)", "F180 (6.0s)", "F300 (10.0s)"]
    output_path: str | Path,
    thumb_w: int = 400,
    thumb_h: int = 225,
) -> Path:
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)

    versions = list(version_data.keys())
    num_cols = len(stage_titles)
    num_rows = len(versions)

    header_h = 50
    row_label_w = 120
    pad = 12

    total_w = row_label_w + (thumb_w + pad) * num_cols + pad
    total_h = header_h + (thumb_h + pad) * num_rows + pad

    canvas = Image.new("RGB", (total_w, total_h), color=(14, 18, 22))
    draw = ImageDraw.Draw(canvas)

    # Main Title
    ver_chain = " -> ".join(versions)
    draw.text((20, 15), f"Plant Fiber Decomposition - Multi-Version Progression Matrix ({ver_chain}) [Schematic CG]", fill=(230, 240, 250))

    # Column Headers (Stage Titles)
    for col_idx, stage_title in enumerate(stage_titles):
        x = row_label_w + col_idx * (thumb_w + pad) + pad
        draw.text((x, 30), stage_title, fill=(80, 220, 255))

    # Rows (Versions)
    for row_idx, ver in enumerate(versions):
        y = header_h + row_idx * (thumb_h + pad)
        # Version Row Label
        draw.text((15, y + thumb_h // 2 - 10), f"[{ver.upper()}]", fill=(255, 200, 80))

        file_list = version_data[ver]
        for col_idx in range(num_cols):
            x = row_label_w + col_idx * (thumb_w + pad) + pad
            if col_idx < len(file_list):
                img_path = Path(file_list[col_idx])
                if img_path.is_file():
                    with Image.open(img_path) as img:
                        thumb = img.resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
                        canvas.paste(thumb, (x, y))
                        continue

            # Placeholder if image does not exist
            draw.rectangle([x, y, x + thumb_w, y + thumb_h], fill=(25, 30, 35), outline=(50, 60, 70))
            draw.text((x + 20, y + thumb_h // 2), f"{ver} F{stage_titles[col_idx][:4]} (Pending)", fill=(120, 130, 140))

    canvas.save(out_file, "PNG")
    print(f"[COMPARISON MATRIX CREATED] {out_file}")
    return out_file
