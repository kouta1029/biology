#!/usr/bin/env python3
"""
Fetch commercial-safe (CC0 / PD / CC BY / CC BY-SA) real photos from Wikimedia Commons
for Video #7 (07_deepsea_tier), resize to <=1920px, and generate asset_ledger.json & youtube_credits.txt.
"""
import html
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image
from io import BytesIO

ROOT = Path(__file__).resolve().parents[3]
MEDIA_DIR = ROOT / "studio" / "public" / "media"
ASSETS_DIR = Path(__file__).resolve().parent
MEDIA_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {"User-Agent": "EcologicalArchiveBot/1.0 (https://youtube.com; science-doc-fetcher)"}

BAD_WORDS = (
    "diagram", "chart", "graph", "table", "map", "logo", "icon", "svg",
    "drawing", "illustration", "stamp", "poster", "book", "page", "figure",
    "fluorescent protein", "cladogram", "phylogen", "sketch", "painting", "engraving",
)

ALLOWED_LICENSES = ("cc0", "public domain", "cc by", "cc-by")

TARGETS = [
    ("ds7_angler_1.jpg", "チョウチンアンコウ（深海アンコウ）", ["Melanocetus johnsonii", "Humpback anglerfish", "Ceratiidae anglerfish"]),
    ("ds7_angler_2.jpg", "チョウチンアンコウ（別種・深海アンコウ）", ["Caulophryne", "Himantolophus", "Lophiiformes deep sea"]),
    ("ds7_lanternfish_1.jpg", "ハダカイワシ（日周鉛直移動の覇者）", ["Myctophidae lanternfish", "Myctophum", "Lanternfish NOAA"]),
    ("ds7_bristlemouth_1.jpg", "ヨコエソ（地球最大級バイオマス深海魚）", ["Cyclothone", "Gonostomatidae", "Bristlemouth fish"]),
    ("ds7_giantsquid_1.jpg", "ダイオウイカ（体長13m巨大頭足類）", ["Architeuthis dux", "Giant squid specimen"]),
    ("ds7_giantsquid_2.jpg", "ダイオウイカ（別アングル・深海イカ）", ["Architeuthis", "Deep sea squid NOAA"]),
    ("ds7_barreleye_1.jpg", "デメニギス（透明な頭蓋と管状眼）", ["Macropinna microstoma", "Barreleye fish"]),
    ("ds7_blobfish_1.jpg", "ニュウドウカジカ（ブロブフィッシュ・減圧姿）", ["Psychrolutes marcidus", "Blobfish"]),
    ("ds7_blobfish_2.jpg", "ニュウドウカジカ近縁（深海本来の姿）", ["Psychrolutes phrictus", "Psychrolutes NOAA", "Fathead sculpin"]),
    ("ds7_scalyfoot_1.jpg", "スケーリーフット（硫化鉄の金属鎧）", ["Chrysomallon squamiferum", "Scaly-foot gastropod"]),
    ("ds7_snailfish_1.jpg", "シンカイクサウオ（超深海8,000m魚類）", ["Pseudoliparis", "Liparidae deep sea NOAA", "Snailfish NOAA"]),
    ("ds7_snailfish_2.jpg", "クサウオ科深海魚（別カット）", ["Careproctus", "Paraliparis", "Liparidae fish"]),
    ("ds7_spermwhale_1.jpg", "マッコウクジラ（230dBソナー深海潜水）", ["Physeter macrocephalus underwater", "Sperm whale diving"]),
    ("ds7_spermwhale_2.jpg", "マッコウクジラ（別アングル）", ["Sperm whale fluke", "Physeter macrocephalus"]),
    ("ds7_tubeworm_1.jpg", "ハオリムシ（チューブワーム・化学合成生態系）", ["Riftia pachyptila", "Giant tube worm"]),
    ("ds7_vent_1.jpg", "深海熱水噴出孔（ブラックスモーカー）", ["Black smoker hydrothermal vent NOAA", "Hydrothermal vent chimney"]),
    ("ds7_deepocean_1.jpg", "深海環境（ミッドナイトゾーン背景）", ["Deep sea underwater dark blue", "Bathypelagic ocean"]),
]


def strip_html(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def search_commons(query: str, used_titles: set):
    q = urllib.parse.quote(query)
    url = (
        f"https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrsearch={q}&gsrnamespace=6&gsrlimit=15"
        f"&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=1920&format=json"
    )
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read().decode("utf-8"))
    pages = list(data.get("query", {}).get("pages", {}).values())
    for p in pages:
        title = p.get("title", "")
        if title in used_titles:
            continue
        tlow = title.lower()
        if any(bw in tlow for bw in BAD_WORDS):
            continue
        infos = p.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = info.get("mime", "")
        if mime not in ("image/jpeg", "image/png"):
            continue
        w = info.get("width", 0)
        h = info.get("height", 0)
        if w < 640 or h < 360:
            continue
        em = info.get("extmetadata", {})
        lic = strip_html(em.get("LicenseShortName", {}).get("value", ""))
        if not any(ok in lic.lower() for ok in ALLOWED_LICENSES):
            continue
        if "nc" in lic.lower() or "nd" in lic.lower():
            continue
        artist = strip_html(em.get("Artist", {}).get("value", "")) or "Wikimedia Commons Contributor"
        if len(artist) > 100:
            artist = artist[:97] + "..."
        dl_url = info.get("thumburl") or info.get("url")
        page_url = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"))
        return {
            "wikimedia_title": title,
            "artist": artist,
            "license": lic,
            "page_url": page_url,
            "dl_url": dl_url,
        }
    return None


def download_and_save(dl_url: str, dest: Path) -> str:
    req = urllib.request.Request(dl_url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as r:
        raw = r.read()
    img = Image.open(BytesIO(raw)).convert("RGB")
    if max(img.size) > 1920:
        img.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
    img.save(dest, format="JPEG", quality=88, optimize=True)
    return f"{img.size[0]}x{img.size[1]}"


def main():
    ledger = []
    used_titles = set()
    credits_lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]

    for fname, label, queries in TARGETS:
        found = None
        for q in queries:
            try:
                found = search_commons(q, used_titles)
            except Exception as e:
                print(f"  [WARN] search {q}: {e}")
            if found:
                break
            time.sleep(0.4)
        if not found:
            print(f"[MISS] {fname} ({label})")
            continue
        used_titles.add(found["wikimedia_title"])
        dest = MEDIA_DIR / fname
        try:
            saved_size = download_and_save(found["dl_url"], dest)
        except Exception as e:
            print(f"[ERR] download {fname}: {e}")
            continue
        entry = {
            "filename": fname,
            "label": label,
            "wikimedia_title": found["wikimedia_title"],
            "artist": found["artist"],
            "license": found["license"],
            "page_url": found["page_url"],
            "saved_size": saved_size,
        }
        ledger.append(entry)
        credits_lines.append(f"・{label}：{found['wikimedia_title']} by {found['artist']} ({found['license']})")
        credits_lines.append(found["page_url"])
        print(f"[OK] {fname} ({saved_size}) <- {found['wikimedia_title']} [{found['license']}]")
        time.sleep(0.35)

    (ASSETS_DIR / "asset_ledger.json").write_text(
        json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (ASSETS_DIR / "youtube_credits.txt").write_text("\n".join(credits_lines) + "\n", encoding="utf-8")
    print(f"\nDONE: {len(ledger)}/{len(TARGETS)} assets downloaded & logged.")


if __name__ == "__main__":
    main()
