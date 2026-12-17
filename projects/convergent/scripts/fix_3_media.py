import json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image
from io import BytesIO

UA = "EcologicalArchiveDocBot/1.0 (https://www.youtube.com; science-education-channel)"
OUT = Path("studio/public/media")
LEDGER = Path("projects/convergent/assets/asset_ledger.json")
CREDITS = Path("projects/convergent/assets/youtube_credits.txt")

FIXES = {
    "conv_hermit_1.jpg": ("ヤドカリ（タラバガニの祖先型）", ["Coenobita clypeatus", "Caribbean hermit crab", "Hermit crab shell"]),
    "conv_thylacine_1.jpg": ("フクロオオカミ（有袋類のオオカミ型・実写記録）", ["Thylacinus cynocephalus Hobart Zoo", "Thylacinus cynocephalus photo", "Tasmanian tiger zoo"]),
    "conv_flyingsquirrel_1.jpg": ("モモンガ（有胎盤類の滑空）", ["Glaucomys volans", "Southern flying squirrel", "Pteromys volans"]),
}

BAD_WORDS = ("dropping", "guillemot", "illustration", "drawing", "stamp", "map", "diagram", "sketch", "coin", "logo", "skeleton", "skull", "coat of arms", "tracks", "nest")

def api(params):
    req = urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))

def strip_html(t):
    return re.sub(r"<[^>]+>", "", t or "").strip()

def fetch_one(queries):
    for q in queries:
        d = api({
            "action": "query", "format": "json", "generator": "search",
            "gsrnamespace": "6", "gsrsearch": f"{q} filetype:bitmap", "gsrlimit": "20",
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1920",
        })
        cands = []
        for p in (d.get("query") or {}).get("pages", {}).values():
            title = p.get("title", "")
            low = title.lower()
            if any(bad in low for bad in BAD_WORDS):
                continue
            ii = (p.get("imageinfo") or [None])[0]
            if not ii or ii.get("mime") not in ("image/jpeg", "image/png"):
                continue
            w, h = ii.get("width", 0), ii.get("height", 0)
            if w < 700 or h < 500:
                continue
            meta = ii.get("extmetadata") or {}
            lic = strip_html((meta.get("LicenseShortName") or {}).get("value", ""))
            if not any(ok in lic.lower() for ok in ("cc0", "cc by", "cc-by", "pd", "public domain")):
                continue
            artist = strip_html((meta.get("Artist") or {}).get("value", "")) or "Wikimedia Commons Contributor"
            if len(artist) > 80:
                artist = artist[:77] + "..."
            cands.append({
                "score": w * h,
                "title": title,
                "url": ii.get("thumburl") or ii.get("url"),
                "license": lic,
                "artist": artist,
                "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
            })
        if cands:
            cands.sort(key=lambda x: x["score"], reverse=True)
            return cands[0]
        time.sleep(1.0)
    return None

ledger = json.loads(LEDGER.read_text(encoding="utf-8"))
by_fn = {e["filename"]: e for e in ledger}

for fn, (label, qs) in FIXES.items():
    info = fetch_one(qs)
    assert info, f"Failed to find {fn}"
    time.sleep(1.2)
    req = urllib.request.Request(info["url"], headers={"User-Agent": UA})
    raw = urllib.request.urlopen(req, timeout=30).read()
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

new_ledger = [by_fn[e["filename"]] for e in ledger]
LEDGER.write_text(json.dumps(new_ledger, ensure_ascii=False, indent=2), encoding="utf-8")
lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]
for e in new_ledger:
    lines.append(f"・{e['label']}：{e['wikimedia_title']} by {e['artist']} ({e['license']})")
    lines.append(e["page_url"])
CREDITS.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("LEDGER & CREDITS UPDATED", flush=True)
