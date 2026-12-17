#!/usr/bin/env python3
from pathlib import Path
from PIL import Image, ImageDraw

qc_dir = Path(__file__).resolve().parent / "video_qc_frames"
files = sorted(qc_dir.glob("c8_*_qc.jpg"))
cols, rows = 5, 4
tw, th = 320, 180
sheet = Image.new("RGB", (cols * tw, rows * th), (10, 14, 24))
draw = ImageDraw.Draw(sheet)

for idx, fp in enumerate(files[:20]):
    im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
    x = (idx % cols) * tw
    y = (idx // cols) * th
    sheet.paste(im, (x, y))
    lbl = fp.stem.replace("_qc", "")
    draw.rectangle([x + 4, y + 4, x + 150, y + 26], fill=(0, 0, 0))
    draw.text((x + 8, y + 8), lbl, fill=(255, 230, 0))

out = qc_dir / "contact_sheet_20.jpg"
sheet.save(out, quality=90)
print(f"Saved {out} ({len(files)} clips)")
