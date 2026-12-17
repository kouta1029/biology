#!/usr/bin/env python3
"""
Probe timestamps of ZDF/Terra X wild Orca documentary + wild Orca surface shots + wild Adelaide River croc
so we pick ONLY zero-text, zero-bait-stick, broadcast-grade wild ocean segments for Video #9 v2!
"""
import json, re, subprocess, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw

ASSET_DIR = Path(__file__).resolve().parent
RAW_DIR = ASSET_DIR / "_v2_raw"
RAW_DIR.mkdir(parents=True, exist_ok=True)
HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

FILES = [
    ("zdf_orca", "File:Die Jagdtechniken von Orcas.webm", [4, 12, 20, 28, 36, 44]),
    ("wild_orca", "File:Killer whales swimming in the wild.webm", [2, 10, 26, 38, 54, 64]),
    ("wild_croc", "File:Jumping crocodile adelaide river australia.ogv", [1, 14, 22, 34, 42]),
    ("wild_seal", "File:Fur Seal Pup Following Mom.webm", [26, 40, 56, 66]),
]

def get_url(title):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "format": "json", "prop": "imageinfo", "iiprop": "url", "titles": title
    })
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as r:
        pages = json.loads(r.read())["query"]["pages"]
    return next(iter(pages.values()))["imageinfo"][0]["url"].split("?")[0]

tiles = []
for key, title, times in FILES:
    ext = ".ogv" if title.endswith(".ogv") else ".webm"
    p = RAW_DIR / f"{key}{ext}"
    if not p.exists():
        print(f"Downloading {title}...", flush=True)
        u = get_url(title)
        req = urllib.request.Request(u, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=120) as r:
            p.write_bytes(r.read())
        time.sleep(1.3)
    for t in times:
        jpg = RAW_DIR / f"{key}_{t:02d}s.jpg"
        subprocess.run(
            f'ffmpeg -y -hide_banner -loglevel error -ss {t} -i "{p.as_posix()}" -vframes 1 -q:v 3 "{jpg.as_posix()}"',
            shell=True, check=True
        )
        tiles.append((f"{key} @{t}s", jpg))

cols, rows = 4, (len(tiles) + 3) // 4
tw, th = 320, 180
sheet = Image.new("RGB", (cols * tw, rows * th), (10, 14, 22))
draw = ImageDraw.Draw(sheet)
for idx, (lbl, jp) in enumerate(tiles):
    r, c = divmod(idx, cols)
    im = Image.open(jp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
    sheet.paste(im, (c * tw, r * th))
    draw.rectangle([c * tw, r * th, c * tw + 180, r * th + 22], fill=(0, 0, 0))
    draw.text((c * tw + 6, r * th + 4), lbl, fill=(255, 230, 80))
out = ASSET_DIR / "v2_upgrade_candidates_sheet.jpg"
sheet.save(out, quality=90)
print(f"Saved {out} ({len(tiles)} frames)", flush=True)
