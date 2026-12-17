#!/usr/bin/env python3
"""Apply v2 cinema-grade wild clip upgrades for Orca (1 & 2), Sea Lion (2), and Saltwater Croc (2)."""
import json
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
ASSET_DIR = Path(__file__).resolve().parent
RAW_DIR = ASSET_DIR / "_v2_raw"
QC_DIR = ASSET_DIR / "video_qc_frames"
STUDIO_MEDIA = ROOT / "studio" / "public" / "media"

# (out_id, raw_file, start_sec, dur, vf_extra, meta_override)
UPGRADES = [
    (
        "o9_orca_1",
        RAW_DIR / "wild_orca.webm",
        0.5,
        9.0,
        "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=contrast=1.14:saturation=1.18:brightness=0.02,fps=30",
        {
            "commons_title": "File:Killer whales swimming in the wild.webm",
            "artist": "Fair Projects",
            "license": "CC BY 3.0",
            "license_url": "https://creativecommons.org/licenses/by/3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Killer_whales_swimming_in_the_wild.webm",
        },
    ),
    (
        "o9_orca_2",
        RAW_DIR / "wild_orca.webm",
        23.5,
        12.0,
        # Cinema deep-sapphire color grading removing underwater green cast!
        "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,"
        "colorbalance=gs=-0.16:gm=-0.18:gh=-0.12:bs=0.22:bm=0.26:bh=0.18:rs=0.04:rm=0.04,"
        "eq=contrast=1.24:brightness=0.03:saturation=1.22,fps=30",
        {
            "commons_title": "File:Killer whales swimming in the wild.webm",
            "artist": "Fair Projects",
            "license": "CC BY 3.0",
            "license_url": "https://creativecommons.org/licenses/by/3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Killer_whales_swimming_in_the_wild.webm",
        },
    ),
    (
        "o9_sealion_2",
        RAW_DIR / "wild_seal.webm",
        38.0,
        12.0,
        "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=contrast=1.08:saturation=1.12,fps=30",
        {
            "commons_title": "File:Fur Seal Pup Following Mom.webm",
            "artist": "Katja Schulz",
            "license": "CC BY 2.0",
            "license_url": "https://creativecommons.org/licenses/by/2.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Fur_Seal_Pup_Following_Mom.webm",
        },
    ),
    (
        "o9_croc_2",
        RAW_DIR / "wild_croc.ogv",
        39.5,
        10.0,
        # Crop out right-edge boat rail completely & boost contrast for dramatic wild river croc!
        "crop=iw*0.80:ih*0.80:0:ih*0.10,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,"
        "eq=contrast=1.16:saturation=1.15,fps=30",
        {
            "commons_title": "File:Jumping crocodile adelaide river australia.ogv",
            "artist": "Mutante",
            "license": "CC BY-SA 3.0",
            "license_url": "https://creativecommons.org/licenses/by-sa/3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Jumping_crocodile_adelaide_river_australia.ogv",
        },
    ),
]

ledger_path = ASSET_DIR / "asset_ledger.json"
ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
by_id = {row["id"]: row for row in ledger}

tiles = []
for out_id, raw_p, st, dur, vf, ov in UPGRADES:
    proxy_mp4 = STUDIO_MEDIA / f"{out_id}.mp4"
    qc_jpg = QC_DIR / f"{out_id}_qc.jpg"
    thumb_jpg = STUDIO_MEDIA / f"{out_id}_thumb.jpg"

    cmd = (
        f'ffmpeg -y -hide_banner -loglevel error -ss {st} -i "{raw_p.as_posix()}" '
        f'-t {dur} -an -vf "{vf}" '
        f'-c:v libx264 -preset fast -crf 21 -pix_fmt yuv420p -movflags +faststart "{proxy_mp4.as_posix()}"'
    )
    subprocess.run(cmd, shell=True, check=True)

    mid_t = round(dur * 0.35, 2)
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -ss {mid_t} -i "{proxy_mp4.as_posix()}" -vframes 1 -q:v 2 "{qc_jpg.as_posix()}"',
        shell=True,
        check=True,
    )
    thumb_jpg.write_bytes(qc_jpg.read_bytes())
    tiles.append((out_id, qc_jpg))

    row = by_id[out_id]
    row["start_sec"] = st
    row["duration_sec"] = dur
    row.update(ov)
    print(f"Upgraded {out_id}.mp4 ({dur}s, st={st}s)", flush=True)

ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")

# Rebuild youtube_credits.txt cleanly
credits = ["=== 映像・写真素材クレジット（Wikimedia Commons / 商用利用可・改変あり：トリミング・色調補正・無音化・UI重畳） ==="]
for row in ledger:
    lic_part = f"{row['license']} ({row['license_url']})" if row.get("license_url") else row["license"]
    credits.append(f"- {row['species']} ({row['id']}): {row['commons_title']} / Author: {row['artist']} / License: {lic_part} / Source: {row['source_url']}")
(ASSET_DIR / "youtube_credits.txt").write_text("\n".join(credits) + "\n", encoding="utf-8")

# Build 2x2 verification sheet
sheet = Image.new("RGB", (1280, 720), (10, 14, 22))
draw = ImageDraw.Draw(sheet)
for idx, (lbl, jp) in enumerate(tiles):
    r, c = divmod(idx, 2)
    im = Image.open(jp).convert("RGB").resize((640, 360), Image.Resampling.LANCZOS)
    sheet.paste(im, (c * 640, r * 360))
    draw.rectangle([c * 640, r * 360, c * 640 + 240, r * 360 + 28], fill=(0, 0, 0))
    draw.text((c * 640 + 8, r * 360 + 6), f"UPGRADED: {lbl}", fill=(255, 230, 80))
sheet.save(ASSET_DIR / "v2_upgraded_4clips_qc.jpg", quality=92)

# Clean up raw downloads immediately
shutil.rmtree(RAW_DIR, ignore_errors=True)
print("ALL 4 CLIPS UPGRADED TO WILD CINEMA-GRADED FOOTAGE!", flush=True)
