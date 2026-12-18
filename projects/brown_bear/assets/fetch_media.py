#!/usr/bin/env python3
"""
ヒグマ回の本編で使う実映像を、レンダリングするPCに用意する。
- カット表（edit/cutlist_final.json）で使う素材だけを対象にする
- NPS（パブリックドメイン）は dl.txt の mp4 を、USGS などは台帳の download_url を、Wikimedia Commons は元ファイルをダウンロード
- AGENTS.md §7.7 の仕様でプロキシ化（1280x720 / 30fps / yuv420p / 無音）し、projects/brown_bear/assets/raw/proxy/<id>.mp4 に置く
  （カット表の in 点は、同じ仕様で作ったプロキシで決めてある）
- カット表の各カットを切り出して studio/public/media/bb/<ブロック>_<番号>.mp4 に置く（コンポジションはこれを先頭から再生）
実行（リポジトリ直下から）: python projects/brown_bear/assets/fetch_media.py
既にあるファイルは作り直さない。raw/ と studio/public/media/ は git 管理外。
"""
import hashlib
import json
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BB = ROOT / "projects" / "brown_bear"
RAW = BB / "assets" / "raw"
OUT = ROOT / "studio" / "public" / "media" / "bb"
PROXY = RAW / "proxy"
UA = {"User-Agent": "EcoArchiveMediaFetcher/1.0 (educational video production)"}
VF = "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p"


def commons_url(file_page: str) -> str:
    name = urllib.parse.unquote(file_page.split("/wiki/File:", 1)[1]).replace(" ", "_")
    h = hashlib.md5(name.encode("utf-8")).hexdigest()
    return f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}"


def download(url: str, dest: Path) -> None:
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
                while chunk := r.read(1 << 20):
                    f.write(chunk)
            return
        except Exception as e:  # noqa: BLE001
            print(f"  retry {attempt + 1}: {e}")
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"download failed: {url}")


def main() -> int:
    cut = json.loads((BB / "edit" / "cutlist_final.json").read_text(encoding="utf-8"))
    used = sorted({c["clip"] for b in cut["blocks"] for c in b["cuts"]})
    ledger = {a["id"]: a for a in json.loads((BB / "assets" / "asset_ledger.json").read_text(encoding="utf-8"))}
    nps = dict(l.split("\t") for l in (BB / "assets" / "dl.txt").read_text(encoding="utf-8").splitlines() if "\t" in l)
    RAW.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    PROXY.mkdir(parents=True, exist_ok=True)
    failed = []
    for cid in used:
        dst = PROXY / f"{cid}.mp4"
        if dst.exists() and dst.stat().st_size > 100_000:
            print(f"{cid}: skip (exists)")
            continue
        url = nps[cid] if cid.startswith("nps") else ledger[cid].get("download_url") or commons_url(ledger[cid]["source_url"])
        raw = RAW / (cid + Path(urllib.parse.urlparse(url).path).suffix)
        try:
            if not raw.exists():
                print(f"{cid}: download {url}")
                download(url, raw)
            vf = ledger.get(cid, {}).get("proxy_vf", VF)  # 画素が正方形でない素材などは台帳で個別に指定
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-an", "-vf", vf,
                            "-c:v", "libx264", "-crf", "23", "-preset", "veryfast", str(dst)], check=True)
            print(f"{cid}: ok ({dst.stat().st_size // 1024} KB)")
        except Exception as e:  # noqa: BLE001
            print(f"{cid}: FAILED {e}")
            failed.append(cid)
    # カットごとに切り出す
    n = 0
    for b in cut["blocks"]:
        for j, c in enumerate(b["cuts"]):
            src, seg = PROXY / f"{c['clip']}.mp4", OUT / f"{b['id']}_{j:02d}.mp4"
            if c["clip"] in failed or (seg.exists() and seg.stat().st_size > 10_000):
                continue
            length = c["dur_sec"] * c["rate"] + 0.4
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{c['in_sec']:.2f}", "-i", str(src), "-t", f"{length:.2f}",
                            "-an", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(seg)], check=True)
            n += 1
    print("used:", len(used), "failed:", failed, "segments made:", n)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
