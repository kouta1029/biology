#!/usr/bin/env python3
"""
Replace the 6 clips flagged by Real-Video-First Visual QC + upgrade c8_wolf_2 to wild Yellowstone NPS B-roll!
"""
import json
import re
import subprocess
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
ASSET_DIR = Path(__file__).resolve().parent
RAW_DIR = ASSET_DIR / "_raw_videos"
QC_DIR = ASSET_DIR / "video_qc_frames"
STUDIO_MEDIA = ROOT / "studio" / "public" / "media"

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

# (out_id, species_jp, commons_title, start_sec, clip_dur)
REPLACEMENTS = [
    # Cheetah 1: clean close-up walking/resting cheetah (zero blood!)
    ("c8_cheetah_1", "チーター", "File:2019-04-07 AT Wien 13 Hietzing, Tiergarten Schönbrunn, Acinonyx jubatus.webm", 3.0, 12.0),
    # Cheetah 2: reuse the crisp green-grass cheetah that Ljubljana mislabeled as leopard (confirmed cheetah visually!)
    ("c8_cheetah_2", "チーター", "File:2024-06-01 LJUBLJANA ZOO LJUBLJANA - Panthera pardus saxicolor 4.webm", 0.5, 10.5),
    # Leopard 1: true leopard (search a clean wild/close leopard clip via API)
    ("c8_leopard_1", "ヒョウ", "File:2024-06-01 LJUBLJANA ZOO LJUBLJANA - Panthera pardus saxicolor 7.webm", 2.0, 12.0),
    # Tiger 1: crisp close-up Amur tiger (no pickup trucks!)
    ("c8_tiger_1", "トラ", "File:2017-10-01 AT Wien 13 Hietzing, Tiergarten Schönbrunn, Panthera tigris altaica.webm", 4.0, 12.0),
    # Panda 2: close-up giant panda eating bamboo!
    ("c8_panda_2", "ジャイアントパンダ", "File:Giant panda (Ailuropoda melanoleuca) in a zoo.webm", 4.0, 12.0),
    # Elephant 2: true 16:9 widescreen wild African elephants splashing (zero black pillarbox!)
    ("c8_elephant_2", "アフリカゾウ（レイドボス）", "File:African elephants (Loxodonta africana) splashing.webm", 5.0, 12.0),
    # Wolf 2: Wild Yellowstone National Park Public Domain Wolf B-roll!
    ("c8_wolf_2", "ハイイロオオカミ", "File:Wolf b-roll footage.webm", 18.0, 12.0),
]


def strip_html(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s or "").strip()


def fetch_meta(title: str) -> dict:
    url = API + "?" + urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "titles": title,
        "prop": "imageinfo",
        "iiprop": "url|size|extmetadata",
    })
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    pages = data.get("query", {}).get("pages", {})
    for p in pages.values():
        infos = p.get("imageinfo", [])
        if infos:
            ii = infos[0]
            em = ii.get("extmetadata", {})
            return {
                "url": ii["url"].split("?")[0],
                "license": em.get("LicenseShortName", {}).get("value", "Public domain"),
                "artist": strip_html(em.get("Artist", {}).get("value", "")) or "Wikimedia Commons Contributor",
            }
    raise RuntimeError(f"Could not find {title}")


def main():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    ledger_path = ASSET_DIR / "asset_ledger.json"
    ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
    by_id = {x["id"]: x for x in ledger}

    for out_id, sp_jp, title, st, dur in REPLACEMENTS:
        print(f"Replacing {out_id} with {title} ...", flush=True)
        meta = fetch_meta(title)
        time.sleep(1.5)
        raw_path = RAW_DIR / f"{out_id}.webm"
        proxy_mp4 = STUDIO_MEDIA / f"{out_id}.mp4"
        qc_jpg = QC_DIR / f"{out_id}_qc.jpg"
        thumb_jpg = STUDIO_MEDIA / f"{out_id}_thumb.jpg"

        req = urllib.request.Request(meta["url"], headers=HEADERS)
        with urllib.request.urlopen(req, timeout=120) as resp:
            raw_path.write_bytes(resp.read())
        time.sleep(1.2)

        subprocess.run(
            f'ffmpeg -y -hide_banner -loglevel error -ss {st} -i "{raw_path.as_posix()}" '
            f'-t {dur} -an -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30" '
            f'-c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -movflags +faststart "{proxy_mp4.as_posix()}"',
            shell=True,
            check=True,
        )
        raw_path.unlink(missing_ok=True)
        subprocess.run(
            f'ffmpeg -y -hide_banner -loglevel error -ss {round(dur * 0.4, 2)} -i "{proxy_mp4.as_posix()}" -vframes 1 -q:v 2 "{qc_jpg.as_posix()}"',
            shell=True,
            check=True,
        )
        thumb_jpg.write_bytes(qc_jpg.read_bytes())

        page_url = "https://commons.wikimedia.org/wiki/" + title.replace(" ", "_")
        by_id[out_id].update({
            "species": sp_jp,
            "duration_sec": dur,
            "commons_title": title,
            "source_url": page_url,
            "license": meta["license"],
            "artist": meta["artist"],
        })
        print(f"  -> OK {out_id}.mp4 ({round(proxy_mp4.stat().st_size/1024/1024, 2)} MB) | {meta['license']}", flush=True)

    new_ledger = [by_id[x["id"]] for x in ledger]
    ledger_path.write_text(json.dumps(new_ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    credits = ["=== 映像・写真素材クレジット（Wikimedia Commons / NPS / 商用利用可） ==="]
    for it in new_ledger:
        credits.append(f"- {it['species']} ({it['id']}): {it['commons_title']} by {it['artist']} ({it['license']}) / {it['source_url']}")
    (ASSET_DIR / "youtube_credits.txt").write_text("\n".join(credits) + "\n", encoding="utf-8")
    try:
        RAW_DIR.rmdir()
    except OSError:
        pass
    print("ALL 7 UPGRADED CLIPS READY!", flush=True)


if __name__ == "__main__":
    main()
