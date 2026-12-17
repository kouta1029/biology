#!/usr/bin/env python3
"""
Fetch NOAA Ocean Exploration Public Domain / CC0 deep-sea ROV video clips from Wikimedia Commons.
STRICT RULE: 100% excludes MBARI (non-commercial) and CC-NC/ND clips.
Transcodes to lightweight 1080p 30fps H.264 muted MP4 (max 12s) in studio/public/media/.
"""
import html
import json
import re
import subprocess
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
MEDIA_DIR = ROOT / "studio" / "public" / "media"
ASSETS_DIR = Path(__file__).resolve().parent
TMP_DIR = ASSETS_DIR / "_tmp_vid"
TMP_DIR.mkdir(parents=True, exist_ok=True)
HEADERS = {"User-Agent": "EcologicalArchiveBot/1.0"}

FORBIDDEN_SOURCES = ("mbari", "monterey bay aquarium", "nc-", "by-nc", "nd-", "non-commercial", "noncommercial")
ALLOWED_LICENSES = ("public domain", "cc0", "cc by", "cc-by")

VIDEO_TARGETS = [
    ("ds7_clip_vent.mp4", "深海熱水噴出孔 ROV実映像（NOAA）", ["hydrothermal vent NOAA filetype:video", "black smoker NOAA filetype:video", "hydrothermal vent filetype:video"]),
    ("ds7_clip_angler.mp4", "深海アンコウ ROV実映像（NOAA）", ["anglerfish NOAA filetype:video", "Lophiiformes NOAA filetype:video", "deep sea fish NOAA filetype:video"]),
    ("ds7_clip_squid.mp4", "深海イカ ROV実映像（NOAA）", ["deep sea squid NOAA filetype:video", "squid Okeanos filetype:video", "cephalopod NOAA filetype:video"]),
    ("ds7_clip_snailfish.mp4", "深海クサウオ・深海魚 ROV実映像（NOAA）", ["snailfish NOAA filetype:video", "Okeanos Explorer fish filetype:video", "deep sea eel NOAA filetype:video"]),
    ("ds7_clip_whale.mp4", "マッコウクジラ実映像（Wikimedia CC）", ["sperm whale filetype:video", "Physeter macrocephalus filetype:video", "whale underwater filetype:video"]),
    ("ds7_clip_deepsea.mp4", "深海探索ROV潜航実映像（NOAA）", ["Okeanos Explorer filetype:video", "deep sea coral NOAA filetype:video", "jellyfish deep sea NOAA filetype:video"]),
]


def strip_html(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def search_video(query: str, used_titles: set):
    q = urllib.parse.quote(query)
    url = (
        f"https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrsearch={q}&gsrnamespace=6&gsrlimit=12"
        f"&prop=imageinfo&iiprop=url|extmetadata|mime|size&format=json"
    )
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read().decode("utf-8"))
    for p in data.get("query", {}).get("pages", {}).values():
        title = p.get("title", "")
        if title in used_titles:
            continue
        infos = p.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = info.get("mime", "")
        if not (mime.startswith("video/") or title.lower().endswith((".webm", ".ogv", ".mp4"))):
            continue
        size = info.get("size", 0)
        if size > 65 * 1024 * 1024:  # Skip huge >65MB files
            continue
        em = info.get("extmetadata", {})
        lic = strip_html(em.get("LicenseShortName", {}).get("value", ""))
        artist = strip_html(em.get("Artist", {}).get("value", "")) or "NOAA / Wikimedia Commons"
        desc = strip_html(em.get("ImageDescription", {}).get("value", ""))
        combined = f"{title} {lic} {artist} {desc}".lower()
        if any(bad in combined for bad in FORBIDDEN_SOURCES):
            continue
        if not any(ok in lic.lower() for ok in ALLOWED_LICENSES):
            continue
        if len(artist) > 95:
            artist = artist[:92] + "..."
        page_url = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"))
        return {
            "wikimedia_title": title,
            "artist": artist,
            "license": lic,
            "page_url": page_url,
            "dl_url": info.get("url"),
        }
    return None


def main():
    lp = ASSETS_DIR / "asset_ledger.json"
    ledger = json.load(open(lp, encoding="utf-8")) if lp.exists() else []
    existing_fnames = {it["filename"] for it in ledger}
    used_titles = {it["wikimedia_title"] for it in ledger}

    added = 0
    for fname, label, queries in VIDEO_TARGETS:
        dest = MEDIA_DIR / fname
        if dest.exists() and dest.stat().st_size > 100_000 and fname in existing_fnames:
            print(f"[SKIP] {fname} already exists")
            continue
        found = None
        for q in queries:
            try:
                found = search_video(q, used_titles)
            except Exception as e:
                print(f"  [WARN] {q}: {e}")
            if found:
                break
            time.sleep(0.35)
        if not found:
            print(f"[MISS] {fname} ({label})")
            continue

        raw_path = TMP_DIR / (fname + ".raw")
        try:
            req = urllib.request.Request(found["dl_url"], headers=HEADERS)
            with urllib.request.urlopen(req, timeout=45) as r:
                raw_path.write_bytes(r.read())
            cmd = (
                f'ffmpeg -y -hide_banner -loglevel error -i "{raw_path.as_posix()}" '
                f'-t 12 -an -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30" '
                f'-c:v libx264 -preset fast -crf 23 -pix_fmt yuv420p -movflags +faststart "{dest.as_posix()}"'
            )
            subprocess.run(cmd, shell=True, check=True)
            raw_path.unlink(missing_ok=True)
        except Exception as e:
            print(f"[ERR] {fname}: {e}")
            raw_path.unlink(missing_ok=True)
            continue

        used_titles.add(found["wikimedia_title"])
        mb = round(dest.stat().st_size / (1024 * 1024), 2)
        entry = {
            "filename": fname,
            "label": label,
            "wikimedia_title": found["wikimedia_title"],
            "artist": found["artist"],
            "license": found["license"],
            "page_url": found["page_url"],
            "saved_size": f"1920x1080 ({mb}MB MP4)",
        }
        ledger = [it for it in ledger if it["filename"] != fname]
        ledger.append(entry)
        added += 1
        print(f"[OK] {fname} ({mb} MB) <- {found['wikimedia_title']} [{found['license']}]")

    if TMP_DIR.exists():
        for f in TMP_DIR.glob("*"):
            f.unlink(missing_ok=True)
        TMP_DIR.rmdir()

    lp.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = ["【実写写真・実映像素材クレジット（Wikimedia Commons / NOAA / 商用利用許諾確認済み・MBARI除外）】", ""]
    for it in ledger:
        lines.append(f"・{it['label']}：{it['wikimedia_title']} by {it['artist']} ({it['license']})")
        lines.append(it["page_url"])
    (ASSETS_DIR / "youtube_credits.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\nDONE: added {added} NOAA/PD video clips. Total ledger entries: {len(ledger)}")


if __name__ == "__main__":
    main()
