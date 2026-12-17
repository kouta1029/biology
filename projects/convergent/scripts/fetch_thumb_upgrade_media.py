import json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image
from io import BytesIO

UA = "EcologicalArchiveDocBot/1.0 (https://www.youtube.com; science-education-channel)"
OUT = Path("studio/public/media")
OUT.mkdir(parents=True, exist_ok=True)

TARGETS = [
    ("real_leucochloridium.jpg", ["Leucochloridium paradoxum", "Green-banded broodsac snail"]),
    ("real_barreleye.jpg", ["Macropinna microstoma", "Barreleye fish transparent head"]),
    ("camo_chameleon_green.jpg", ["Panther chameleon (Furcifer pardalis) male Montagne", "Furcifer pardalis green"]),
    ("camo_chameleon_red.jpg", ["Furcifer pardalis red orange", "Panther chameleon red yellow", "Furcifer pardalis Ambilobe"]),
]

BAD = ("diagram", "map", "illustration", "drawing", "stamp", "logo", "svg", "distribution")

def api(params):
    req = urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))

def strip_html(t):
    return re.sub(r"<[^>]+>", "", t or "").strip()

for fn, queries in TARGETS:
    dest = OUT / fn
    found = None
    for q in queries:
        d = api({
            "action": "query", "format": "json", "generator": "search",
            "gsrnamespace": "6", "gsrsearch": f"{q} filetype:bitmap", "gsrlimit": "15",
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1920",
        })
        cands = []
        for p in (d.get("query") or {}).get("pages", {}).values():
            title = p.get("title", "")
            if any(b in title.lower() for b in BAD):
                continue
            ii = (p.get("imageinfo") or [None])[0]
            if not ii or ii.get("mime") not in ("image/jpeg", "image/png"):
                continue
            w, h = ii.get("width", 0), ii.get("height", 0)
            if w < 600 or h < 400:
                continue
            meta = ii.get("extmetadata") or {}
            lic = strip_html((meta.get("LicenseShortName") or {}).get("value", ""))
            if not any(ok in lic.lower() for ok in ("cc0", "cc by", "cc-by", "pd", "public domain")):
                continue
            cands.append((w * h, title, ii.get("thumburl") or ii.get("url"), lic))
        if cands:
            cands.sort(reverse=True)
            found = cands[0]
            break
        time.sleep(0.8)
    assert found, f"Could not find {fn}"
    _, title, url, lic = found
    time.sleep(0.8)
    raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30).read()
    img = Image.open(BytesIO(raw)).convert("RGB")
    if max(img.size) > 1920:
        img.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
    img.save(dest, format="JPEG", quality=90, optimize=True)
    print(f"[OK] {fn} <- {title} ({img.size[0]}x{img.size[1]}, {lic})", flush=True)
    time.sleep(0.8)
