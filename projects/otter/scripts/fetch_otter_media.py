"""
ニホンカワウソ回（otter）素材取得スクリプト
- Wikimedia Commons から、手で選んだファイルだけを取得する（自動選択はしない）
- 画像: 長辺1920pxのJPEGに縮小して studio/public/media/otter/ へ
- 動画: 元ファイルを取得し、ffmpeg で 1920x1080 / 30fps / H.264 / 無音 / 先頭から最大24秒 の mp4 に変換
- 権利台帳 projects/otter/assets/asset_ledger.json と youtube_credits.txt を出力
実行: python -I projects/otter/scripts/fetch_otter_media.py （リポジトリ直下から）
"""
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from io import BytesIO
from pathlib import Path

from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
UA = "EcologicalArchiveDocBot/1.0 (educational documentary asset research)"
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "studio/public/media/otter"
RAW = Path(__import__("os").environ.get("OTTER_RAW_DIR", ROOT / "projects/otter/assets/raw_download"))
LEDGER = ROOT / "projects/otter/assets/asset_ledger.json"
CREDITS = ROOT / "projects/otter/assets/youtube_credits.txt"

# (素材ID, 種別, Commons検索語, タイトル先頭一致, 日本語ラベル, 使用シーン)
TARGETS = [
    ("OT_V01", "video", "Zwemmende otter Onlanden", "File:Zwemmende otter in de Onlanden", "泳ぐユーラシアカワウソ（オランダ）", "C01_L01"),
    ("OT_V02", "video", "Eurasian Otter Lutra lutra webm", "File:Eurasian Otter (Lutra lutra).webm", "ユーラシアカワウソ", "C01_L06"),
    ("OT_V03", "video", "Eurasian Otter Lutra lutra Mustelidae", "File:Eurasian Otter. Lutra lutra. Mustelidae", "ユーラシアカワウソ", "C03_L06"),
    ("OT_V04", "video", "Otter Lutra lutra grooming", "File:Otter (Lutra lutra) grooming.webm", "毛づくろいするユーラシアカワウソ", "C05_L02"),
    ("OT_V05", "video", "European otter Lutra lutra Czech Republic", "File:European otter (Lutra lutra) in Czech", "ユーラシアカワウソ（チェコ）", "C06_L05"),
    ("OT_V06", "video", "Loutre nageant2", "File:Loutre nageant2", "泳ぐユーラシアカワウソ（フランス）", "C07_L02"),
    ("OT_V07", "video", "Sixes River 33895113543", "File:Sixes River (33895113543)", "川の流れ（米国オレゴン州）", "C07_L03"),
    ("OT_P01", "image", "European otter 01", "File:European otter 01.jpg", "ユーラシアカワウソ", "C02_L01"),
    ("OT_P02", "image", "Otter Eurasian otter Lutra lutra", "File:Otter - Eurasian otter - Lutra lutra.jpg", "ユーラシアカワウソ", "C05_L04"),
    ("OT_P04", "image", "Eurasian Otter Lutra lutra beach Norwick", "File:Eurasian Otter (Lutra lutra) on the beach at Norwick", "海岸のユーラシアカワウソ（英国）", "THUMB"),
    ("OT_P03", "image", "Lutra lutra Zoo Salzburg 20140330", "File:Lutra lutra Zoo Salzburg 20140330 03", "ユーラシアカワウソ（動物園）", "C05_L07"),
    ("OT_S01", "image", "Otter Spraint gailhampshire", "File:Otter spraint - Flickr - gailhampshire", "カワウソの糞（スプレイント）", "C01_L05"),
    ("OT_S02", "image", "otter spraint", "File:Otter spraint (32462748671)", "カワウソの糞（スプレイント）", "C05_L03"),
    ("OT_T01", "image", "Izuhara Tsushima", "File:Izuhara, Tsushima-1", "対馬・厳原", "C01_L04"),
    ("OT_T02", "image", "Izuhara Tsushima", "File:Izuhara, Tsushima-2", "対馬・厳原（別カット）", "C07_K04"),
    ("OT_T03", "image", "Tsushima Cat 001", "File:Tsushima Cat 001", "ツシマヤマネコ", "C05_L01"),
    ("OT_T04", "image", "Korea Strait separates Busan Fukuoka iss072e436132", "File:The Korea Strait separates Busan", "宇宙から見た対馬海峡（NASA）", "C05_L06"),
    ("OT_U01", "image", "宇和海 panoramio", "File:宇和海 - panoramio.jpg", "宇和海", "C04_L01"),
    ("OT_R01", "image", "Seto Inland Sea 6453260509", "File:Seto Inland Sea (6453260509)", "瀬戸内海", "C04_L03"),
    ("OT_R02", "image", "Susaki city view", "File:Susaki city view", "高知県須崎市", "C03_L01"),
    ("OT_R03", "image", "Strong revetment panoramio", "File:Strong revetment", "コンクリート護岸", "C02_L03"),
    ("OT_R04", "image", "Niyodo river 02", "File:Niyodo river 02", "高知県・仁淀川", "C07_K02"),
    ("OT_H01", "image", "Lutra lutra whiteleyi", "File:Naturalis Biodiversity Center - RMNH.ART.100", "川原慶賀が描いたカワウソ（江戸時代）", "C02_L04"),
    ("OT_H02", "image", "Lutra lutra whiteleyi Yushi Ishizaki", "File:Naturalis Biodiversity Center - RMNH.ART.101", "石崎融思が描いたカワウソ（江戸時代）", "C06_L03"),
    ("OT_M01", "image", "Lutra nippon skeleton National Museum of Nature and Science", "File:Lutra nippon (skeleton)", "ニホンカワウソの骨格標本（国立科学博物館）", "C06_L01"),
    ("OT_M02", "image", "Japanese River Otter Skelton", "File:Japanese River Otter Skelton", "ニホンカワウソの骨格標本", "C07_K06"),
    ("OT_M03", "image", "Lutra nippon", "File:Lutra nippon.jpg", "ニホンカワウソ（標本）", "C06_L04"),
]


def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                time.sleep(1.5)
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(15 * (i + 1))
    raise RuntimeError("rate limited")


def fetch(url, dest):
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=300) as r:
                dest.write_bytes(r.read())
            time.sleep(2)
            return
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(20 * (i + 1))
    raise RuntimeError("download rate limited")


def strip(t):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", t or "")).strip()


def find(kind, query, prefix):
    ft = "video" if kind == "video" else "bitmap"
    d = api({"action": "query", "format": "json", "generator": "search", "gsrnamespace": "6",
             "gsrsearch": f"{query} filetype:{ft}", "gsrlimit": "20", "prop": "imageinfo",
             "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1920"})
    for p in (d.get("query") or {}).get("pages", {}).values():
        if p["title"].startswith(prefix):
            return p
    return None


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)
    ledger, failed = [], []
    for aid, kind, query, prefix, label, scene in TARGETS:
        ext = "mp4" if kind == "video" else "jpg"
        dest = OUT / f"{aid.lower()}.{ext}"
        try:
            p = find(kind, query, prefix)
            if not p:
                print(f"[MISS] {aid} {prefix}")
                failed.append(aid)
                continue
            ii = p["imageinfo"][0]
            meta = ii.get("extmetadata") or {}
            lic = strip((meta.get("LicenseShortName") or {}).get("value"))
            if not re.search(r"CC0|CC BY|Public domain|PD", lic, re.I) or re.search(r"NC|ND", lic):
                print(f"[LICENSE NG] {aid} {lic}")
                failed.append(aid)
                continue
            if not (dest.exists() and dest.stat().st_size > 10000):
                if kind == "image":
                    raw = RAW / f"{aid}.bin"
                    fetch(ii.get("thumburl") or ii["url"], raw)
                    img = Image.open(BytesIO(raw.read_bytes())).convert("RGB")
                    img.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
                    img.save(dest, "JPEG", quality=90, optimize=True)
                else:
                    raw = RAW / f"{aid}{Path(ii['url']).suffix}"
                    if not raw.exists():
                        fetch(ii["url"], raw)
                    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(raw), "-t", "24",
                                    "-vf", "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30",
                                    "-an", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", str(dest)], check=True)
            ledger.append({
                "asset_id": aid, "file": f"media/otter/{dest.name}", "kind": kind, "label": label,
                "used_in": [scene], "commons_title": p["title"],
                "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(p["title"].replace(" ", "_")),
                "artist": strip((meta.get("Artist") or {}).get("value"))[:120] or "Wikimedia Commons contributor",
                "credit": strip((meta.get("Credit") or {}).get("value"))[:160],
                "license": lic, "license_url": strip((meta.get("LicenseUrl") or {}).get("value")),
                "commercial_use": True, "modification": "縮小・トリミング・色調整（動画は24秒以内に切り出し、音声削除）",
                "attribution_required": not re.search(r"CC0|Public domain", lic, re.I),
                "checked_on": date.today().isoformat(),
            })
            print(f"[OK] {aid} {p['title'][:70]} | {lic}")
        except Exception as e:  # noqa: BLE001
            print(f"[ERR] {aid}: {e}")
            failed.append(aid)
    LEDGER.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = ["【映像・写真クレジット】", "※映像のカワウソはすべてユーラシアカワウソ（Lutra lutra）です。", ""]
    for a in ledger:
        lines.append(f"・{a['label']}：{a['artist']} / {a['license']}（Wikimedia Commons）")
        lines.append(f"  {a['page_url']}")
    CREDITS.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"DONE {len(ledger)}/{len(TARGETS)} failed={failed}")


if __name__ == "__main__":
    main()
