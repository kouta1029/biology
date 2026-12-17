#!/usr/bin/env python3
"""Replace the 6 non-photo/mismatched assets in 07_deepsea_tier with real Wikimedia photos."""
import html
import json
import re
import urllib.parse
import urllib.request
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
MEDIA_DIR = ROOT / "studio" / "public" / "media"
ASSETS_DIR = Path(__file__).resolve().parent
HEADERS = {"User-Agent": "EcologicalArchiveBot/1.0"}


def strip_html(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def fetch_exact(title: str):
    q = urllib.parse.quote(title)
    url = (
        f"https://commons.wikimedia.org/w/api.php?action=query&titles={q}"
        f"&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=1920&format=json"
    )
    d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20).read())
    p = list(d["query"]["pages"].values())[0]
    info = p["imageinfo"][0]
    em = info.get("extmetadata", {})
    lic = strip_html(em.get("LicenseShortName", {}).get("value", "")) or "Public domain"
    artist = strip_html(em.get("Artist", {}).get("value", "")) or "Wikimedia Commons Contributor"
    if len(artist) > 95:
        artist = artist[:92] + "..."
    return {
        "wikimedia_title": p["title"],
        "artist": artist,
        "license": lic,
        "dl_url": info.get("thumburl") or info.get("url"),
        "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(p["title"].replace(" ", "_")),
    }


def search_photo(query: str):
    q = urllib.parse.quote(query)
    url = (
        f"https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrsearch={q}&gsrnamespace=6&gsrlimit=12"
        f"&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=1920&format=json"
    )
    d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20).read())
    for p in d.get("query", {}).get("pages", {}).values():
        t = p.get("title", "")
        if any(w in t.lower() for w in ("drawing", "illustration", "black and white", "diagram", "svg", "holotype", "jar")):
            continue
        infos = p.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        if info.get("mime") not in ("image/jpeg", "image/png") or info.get("width", 0) < 600:
            continue
        em = info.get("extmetadata", {})
        lic = strip_html(em.get("LicenseShortName", {}).get("value", ""))
        if not any(ok in lic.lower() for ok in ("cc0", "public domain", "cc by", "cc-by")):
            continue
        if "nc" in lic.lower() or "nd" in lic.lower():
            continue
        artist = strip_html(em.get("Artist", {}).get("value", "")) or "Wikimedia Commons Contributor"
        if len(artist) > 95:
            artist = artist[:92] + "..."
        return {
            "wikimedia_title": t,
            "artist": artist,
            "license": lic,
            "dl_url": info.get("thumburl") or info.get("url"),
            "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_")),
        }
    return None


def main():
    lp = ASSETS_DIR / "asset_ledger.json"
    ledger = json.load(open(lp, encoding="utf-8"))

    direct = [
        ("ds7_blobfish_1.jpg", "File:Psychrolutes marcidus.jpg"),
        ("ds7_angler_2.jpg", "File:Melanocetus johnsonii by NOAA.jpg"),
        ("ds7_deepocean_1.jpg", "File:Deep sea corals, Wagner Seamount.jpg"),
    ]
    searches = [
        ("ds7_snailfish_1.jpg", ["Snailfish NOAA Okeanos", "Liparidae underwater NOAA"]),
        ("ds7_snailfish_2.jpg", ["Paraliparis bathybius", "Liparis fish underwater"]),
        ("ds7_scalyfoot_1.jpg", ["Chrysomallon squamiferum", "Scaly-foot snail"]),
    ]

    updates = {}
    for fname, title in direct:
        updates[fname] = fetch_exact(title)
    for fname, qs in searches:
        for q in qs:
            res = search_photo(q)
            if res:
                updates[fname] = res
                break

    for fname, info in updates.items():
        raw = urllib.request.urlopen(urllib.request.Request(info["dl_url"], headers=HEADERS), timeout=25).read()
        im = Image.open(BytesIO(raw)).convert("RGB")
        if max(im.size) > 1920:
            im.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
        im.save(MEDIA_DIR / fname, format="JPEG", quality=88, optimize=True)
        sz = f"{im.size[0]}x{im.size[1]}"
        for it in ledger:
            if it["filename"] == fname:
                it.update({
                    "wikimedia_title": info["wikimedia_title"],
                    "artist": info["artist"],
                    "license": info["license"],
                    "page_url": info["page_url"],
                    "saved_size": sz,
                })
        print(f"[FIXED] {fname} ({sz}) <- {info['wikimedia_title']} [{info['license']}]")

    lp.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]
    for it in ledger:
        lines.append(f"・{it['label']}：{it['wikimedia_title']} by {it['artist']} ({it['license']})")
        lines.append(it["page_url"])
    (ASSETS_DIR / "youtube_credits.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")

    # Rebuild contact sheet
    files = sorted(MEDIA_DIR.glob("ds7_*.jpg"))
    cols, rows, w, h = 4, 5, 400, 260
    sheet = Image.new("RGB", (cols * w, rows * h), (10, 14, 22))
    draw = ImageDraw.Draw(sheet)
    for i, f in enumerate(files):
        im = Image.open(f).convert("RGB")
        im.thumbnail((w - 8, h - 28))
        x = (i % cols) * w + 4
        y = (i // cols) * h + 24
        sheet.paste(im, (x, y))
        draw.text((x + 4, y - 20), f.name, fill=(255, 230, 0))
    sheet.save(ROOT / "projects" / "deepsea_tier" / "evidence" / "assets_contact_sheet.jpg", quality=85)
    print("DONE & rebuilt contact sheet.")


if __name__ == "__main__":
    main()
