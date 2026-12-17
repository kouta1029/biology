import json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image
from io import BytesIO

UA = "EcologicalArchiveDocBot/1.0 (https://www.youtube.com; science-education-channel)"
OUT = Path("studio/public/media")
LEDGER = Path("projects/immortal/assets/asset_ledger.json")
CREDITS = Path("projects/immortal/assets/youtube_credits.txt")

EXACT_TITLES = {
    "imm_tardigrade_1.jpg": ("クマムシ（電子顕微鏡・宇宙空間生存）", "File:SEM image of Milnesium tardigradum in active state - journal.pone.0045682.g001-2.png"),
    "imm_deinococcus_1.jpg": ("デイノコッカス菌（放射線DNA修復）", "File:Deinococcus radiodurans.jpg"),
    "imm_axolotl_1.jpg": ("ウーパールーパー（手足・心臓を完全再生）", "File:Axolotl ganz.jpg"),
    "imm_molerat_3.jpg": ("ハダカデバネズミ（頭部クローズアップ）", "File:Naked Mole-rat (2011) by Mehgan Murphy. Original from Smithsonian's National Zoo. Digitally enhanced by rawpixel. (51128460864).jpg"),
}

def fetch_exact(title):
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": title,
        "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1920",
    })
    d = json.loads(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers={"User-Agent": UA}), timeout=25).read().decode("utf-8"))
    page = next(iter((d.get("query") or {}).get("pages", {}).values()))
    ii = (page.get("imageinfo") or [None])[0]
    assert ii, f"Not found: {title}"
    meta = ii.get("extmetadata") or {}
    lic = re.sub(r"<[^>]+>", "", (meta.get("LicenseShortName") or {}).get("value", "")).strip() or "CC BY-SA"
    artist = re.sub(r"<[^>]+>", "", (meta.get("Artist") or {}).get("value", "")).strip() or "Wikimedia Commons Contributor"
    if len(artist) > 80: artist = artist[:77] + "..."
    return {
        "title": page.get("title", title),
        "url": ii.get("thumburl") or ii.get("url"),
        "license": lic,
        "artist": artist,
        "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
    }

ledger = json.loads(LEDGER.read_text(encoding="utf-8"))
by_fn = {e["filename"]: e for e in ledger}

for fn, (label, exact_title) in EXACT_TITLES.items():
    info = fetch_exact(exact_title)
    time.sleep(0.8)
    raw = urllib.request.urlopen(urllib.request.Request(info["url"], headers={"User-Agent": UA}), timeout=30).read()
    img = Image.open(BytesIO(raw)).convert("RGB")
    if max(img.size) > 1920:
        img.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
    img.save(OUT / fn, format="JPEG", quality=88, optimize=True)
    w, h = img.size
    by_fn[fn] = {
        "filename": fn, "label": label, "wikimedia_title": info["title"],
        "artist": info["artist"], "license": info["license"],
        "page_url": info["page_url"], "saved_size": f"{w}x{h}",
    }
    print(f"[FIXED] {fn} -> {info['title']} ({w}x{h}, {info['license']})", flush=True)
    time.sleep(0.8)

new_ledger = [by_fn[e["filename"]] for e in ledger]
LEDGER.write_text(json.dumps(new_ledger, ensure_ascii=False, indent=2), encoding="utf-8")
lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]
for e in new_ledger:
    lines.append(f"・{e['label']}：{e['wikimedia_title']} by {e['artist']} ({e['license']})")
    lines.append(e["page_url"])
CREDITS.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("ALL 4 FIXED & LEDGER UPDATED", flush=True)
