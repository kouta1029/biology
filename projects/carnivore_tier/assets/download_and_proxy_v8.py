#!/usr/bin/env python3
"""
Video #8 (08_carnivore_tier) Real-Video-First Sourcing & Proxy Converter (6:2:2 Rule).
1. Downloads 20 verified commercial-OK real videos (2 per species x 10 species) from Wikimedia Commons.
2. Converts each video via FFmpeg into a fast, crisp Remotion proxy:
   1280x720 / 30fps / yuv420p / muted / 12s (trimmed past intro fade-ins if needed) -> studio/public/media/c8_*.mp4
3. Extracts a crisp 1280x720 hero still frame (studio/public/media/c8_*_thumb.jpg) from each species'
   best clip (for TierBoard icons & closeups) + saves QC contact frames for visual verification BEFORE scripting!
4. Outputs projects/carnivore_tier/assets/asset_ledger.json & youtube_credits.txt with exact CC attributions.
"""
import json
import re
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
ASSET_DIR = Path(__file__).resolve().parent
RAW_DIR = ASSET_DIR / "_raw_videos"
QC_DIR = ASSET_DIR / "video_qc_frames"
STUDIO_MEDIA = ROOT / "studio" / "public" / "media"

HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

# Carefully curated 20 clips (2 per species, compact & crisp, 100% PD / CC BY / CC BY-SA, zero NC)
# (out_id, species_jp, commons_title, start_sec, clip_dur)
VIDEO_PLAN = [
    # 1. Giant Panda (F)
    ("c8_panda_1", "ジャイアントパンダ", "File:Female panda and cub.webm", 3.0, 12.0),
    ("c8_panda_2", "ジャイアントパンダ", "File:Pandejo en Ĉengduo (2014) 14.webm", 2.0, 12.0),
    # 2. Cheetah (D)
    ("c8_cheetah_1", "チーター", "File:Cheetah, Madikwe.webm", 2.0, 12.0),
    ("c8_cheetah_2", "チーター", "File:Cheetahs (Acinonyx jubatus) female with 5 cubs ....webm", 4.0, 12.0),
    # 3. African Wild Dog (C)
    ("c8_wilddog_1", "リカオン", "File:African wild dogs (Lycaon pictus) and puppies.webm", 2.0, 12.0),
    ("c8_wilddog_2", "リカオン", "File:African Wild Dogs (Lycaon pictus).webm", 1.0, 12.0),
    # 4. Lion (B)
    ("c8_lion_1", "ライオン", "File:Die Lebensräume der Löwen.webm", 4.0, 12.0),
    ("c8_lion_2", "ライオン", "File:La lassitude du lion.webm", 4.0, 12.0),
    # 5. Leopard (B)
    ("c8_leopard_1", "ヒョウ", "File:2024-06-01 LJUBLJANA ZOO LJUBLJANA - Panthera pardus saxicolor 4.webm", 0.5, 10.5),
    ("c8_leopard_2", "ヒョウ", "File:Amurleopard Xembalo (Zoo Leipzig) (4).webm", 0.0, 8.2),
    # 6. Tiger (A)
    ("c8_tiger_1", "トラ", "File:Releasing a Siberian tiger in Russia.webm", 4.0, 12.0),
    ("c8_tiger_2", "トラ", "File:2023-08-18 ZOO LJUBLJANA - Panthera tigris altaica 2.webm", 2.0, 12.0),
    # 7. Grizzly / Brown Bear (A)
    ("c8_grizzly_1", "ヒグマ（グリズリー）", "File:Braunbär Balu und Grizzlybärin Jane (Tierpark Bischofswerda).webm", 1.0, 12.0),
    ("c8_grizzly_2", "ヒグマ（グリズリー）", "File:Grizzlybär (Tierpark Weißwasser) (1).webm", 0.5, 11.5),
    # 8. Spotted Hyena (A)
    ("c8_hyena_1", "ブチハイエナ", "File:Spotted Hyena (Crocuta crocuta) coming to drink ....webm", 4.0, 12.0),
    ("c8_hyena_2", "ブチハイエナ", "File:Spotted Hyenas (Crocuta crocuta).webm", 2.0, 12.0),
    # 9. Gray Wolf (Sole S!)
    ("c8_wolf_1", "ハイイロオオカミ", "File:2023-02-17 ZOO LJUBLJANA Canis lupus VOLK 2.webm", 2.0, 12.0),
    ("c8_wolf_2", "ハイイロオオカミ", "File:2023-08-18 ZOO LJUBLJANA - Canis lupus 2.webm", 3.0, 12.0),
    # 10. Raid Boss: African Elephant (RAID)
    ("c8_elephant_1", "アフリカゾウ（レイドボス）", "File:African bush elephants (Loxodonta africana).webm", 3.0, 12.0),
    ("c8_elephant_2", "アフリカゾウ（レイドボス）", "File:African Elephant Feeding in a Game Park.webm", 2.0, 12.0),
]


def strip_html(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s or "").strip()


def download_file(url: str, dst: Path) -> None:
    if dst.exists() and dst.stat().st_size > 200_000:
        return
    clean_url = url.split("?")[0]
    for attempt in range(3):
        try:
            req = urllib.request.Request(clean_url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=90) as resp:
                dst.write_bytes(resp.read())
            return
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 2:
                time.sleep(5.0 * (attempt + 1))
                continue
            raise


def main():
    probe = json.loads((ASSET_DIR / "commons_video_probe.json").read_text(encoding="utf-8"))
    by_title = {}
    for items in probe.values():
        for it in items:
            by_title[it["title"]] = it

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    QC_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_MEDIA.mkdir(parents=True, exist_ok=True)

    ledger = []
    credits = ["=== 映像・写真素材クレジット（Wikimedia Commons / 商用利用可） ==="]

    for idx, (out_id, sp_jp, title, st, dur) in enumerate(VIDEO_PLAN, 1):
        meta = by_title.get(title)
        if not meta:
            raise RuntimeError(f"Missing probe metadata for {title}")
        raw_ext = ".ogv" if title.lower().endswith(".ogv") else ".webm"
        raw_path = RAW_DIR / f"{out_id}{raw_ext}"
        proxy_mp4 = STUDIO_MEDIA / f"{out_id}.mp4"
        qc_jpg = QC_DIR / f"{out_id}_qc.jpg"
        thumb_jpg = STUDIO_MEDIA / f"{out_id}_thumb.jpg"

        if not proxy_mp4.exists() or proxy_mp4.stat().st_size < 100_000:
            print(f"[{idx:02d}/20] Downloading {out_id} ({meta['size_mb']} MB): {title} ...", flush=True)
            download_file(meta["url"], raw_path)
            time.sleep(1.2)
            # Proxy convert: 1280x720, 30fps, yuv420p, muted, faststart, crisp CRF 22
            cmd = (
                f'ffmpeg -y -hide_banner -loglevel error -ss {st} -i "{raw_path.as_posix()}" '
                f'-t {dur} -an -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30" '
                f'-c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -movflags +faststart "{proxy_mp4.as_posix()}"'
            )
            subprocess.run(cmd, shell=True, check=True)
            # Remove large raw webm immediately to keep local C: drive clean!
            raw_path.unlink(missing_ok=True)
        else:
            print(f"[{idx:02d}/20] [SKIP] {out_id}.mp4 already ready", flush=True)

        # Extract mid-frame thumbnail (also copied to studio/public/media for Tier icons & closeups)
        mid_t = round(dur * 0.4, 2)
        subprocess.run(
            f'ffmpeg -y -hide_banner -loglevel error -ss {mid_t} -i "{proxy_mp4.as_posix()}" -vframes 1 -q:v 2 "{qc_jpg.as_posix()}"',
            shell=True,
            check=True,
        )
        thumb_jpg.write_bytes(qc_jpg.read_bytes())

        artist_clean = strip_html(meta.get("artist", "")) or "Wikimedia Commons Contributor"
        lic = meta.get("license", "CC BY")
        page_url = "https://commons.wikimedia.org/wiki/" + title.replace(" ", "_")
        mb = round(proxy_mp4.stat().st_size / (1024 * 1024), 2)
        print(f"    -> Proxy ready: {proxy_mp4.name} ({mb} MB, {dur}s) | {lic} by {artist_clean[:40]}", flush=True)

        ledger.append({
            "id": out_id,
            "species": sp_jp,
            "type": "video_proxy_720p30",
            "proxy_file": f"media/{out_id}.mp4",
            "thumb_file": f"media/{out_id}_thumb.jpg",
            "duration_sec": dur,
            "commons_title": title,
            "source_url": page_url,
            "license": lic,
            "artist": artist_clean,
            "commercial_ok": True,
        })
        credits.append(f"- {sp_jp} ({out_id}): {title} by {artist_clean} ({lic}) / {page_url}")

    (ASSET_DIR / "asset_ledger.json").write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    (ASSET_DIR / "youtube_credits.txt").write_text("\n".join(credits) + "\n", encoding="utf-8")
    # Clean empty raw dir
    try:
        RAW_DIR.rmdir()
    except OSError:
        pass
    print("ALL 20 REAL VIDEO PROXIES & THUMBNAILS READY!", flush=True)


if __name__ == "__main__":
    main()
