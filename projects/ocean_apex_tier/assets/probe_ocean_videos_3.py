#!/usr/bin/env python3
"""
Third-pass exact Commons video category probe for ocean predators/creatures.
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

CATS = [
    ("orca_cat", "Category:Videos of whales"),
    ("orca_cat2", "Category:Videos of dolphins"),
    ("octo_cat", "Category:Videos of octopuses"),
    ("octo_cat2", "Category:Videos of cephalopods"),
    ("ray_cat", "Category:Videos of Batoidea"),
    ("ray_cat2", "Category:Videos of rays"),
    ("jelly_cat", "Category:Videos of jellyfish"),
    ("fish_cat", "Category:Videos of Actinopterygii"),
    ("penguin_cat", "Category:Videos of penguins"),
    ("turtle_cat", "Category:Videos of sea turtles"),
    ("orca_search", "SEARCH:killer whale"),
    ("orca_search2", "SEARCH:orca"),
    ("lionfish_search", "SEARCH:lionfish"),
    ("barracuda_search", "SEARCH:barracuda"),
    ("sunfish_search", "SEARCH:sunfish"),
]

ALLOWED = ("cc0", "public domain", "pd", "cc-by", "cc by", "usgov", "nps", "fws", "noaa")
BAD = ("nc", "nd", "noncommercial", "fair use", "copyrighted")


def ok_lic(lic: str) -> bool:
    l = (lic or "").lower()
    return (not any(b in l for b in BAD)) and any(a in l for a in ALLOWED)


def api_get(params: dict) -> dict:
    url = API + "?" + urllib.parse.urlencode(params)
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 2:
                time.sleep(5.0 * (attempt + 1))
                continue
            raise


def fetch(target: str) -> list:
    if target.startswith("SEARCH:"):
        q = target.split(":", 1)[1]
        params = {
            "action": "query", "format": "json", "generator": "search",
            "gsrnamespace": "6", "gsrsearch": f"{q} intitle:webm", "gsrlimit": "30",
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata|mediatype",
        }
    else:
        params = {
            "action": "query", "format": "json", "generator": "categorymembers",
            "gcmtitle": target, "gcmtype": "file", "gcmlimit": "40",
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata|mediatype",
        }
    pages = api_get(params).get("query", {}).get("pages", {})
    out = []
    for p in pages.values():
        infos = p.get("imageinfo", [])
        if not infos:
            continue
        ii = infos[0]
        if ii.get("mediatype") != "VIDEO":
            continue
        w, h = int(ii.get("width", 0) or 0), int(ii.get("height", 0) or 0)
        dur = float(ii.get("duration", 0) or 0)
        em = ii.get("extmetadata", {})
        lic = em.get("LicenseShortName", {}).get("value", "")
        artist = em.get("Artist", {}).get("value", "")
        if w < 640 or dur < 4.0 or h > w or not ok_lic(lic):
            continue
        out.append({
            "title": p.get("title", ""), "url": ii.get("url", ""),
            "width": w, "height": h, "duration": round(dur, 1),
            "license": lic, "artist": artist[:120],
            "size_mb": round((ii.get("size", 0) or 0) / (1024 * 1024), 1),
        })
    return sorted(out, key=lambda x: (x["width"] >= 1280, x["width"], min(x["duration"], 30)), reverse=True)


def main():
    p = Path(__file__).resolve().parent / "ocean_video_probe.json"
    res = json.loads(p.read_text(encoding="utf-8"))
    for k, t in CATS:
        try:
            v = fetch(t)
            res[k] = v[:15]
            top = f" | top: {v[0]['title']} ({v[0]['width']}x{v[0]['height']}, {v[0]['duration']}s)" if v else ""
            print(f"{k:16s}: {len(v):2d} videos{top}", flush=True)
        except Exception as e:
            print(f"  [ERR] {k}: {e}", flush=True)
        time.sleep(1.5)
    p.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print("DONE PASS 3", flush=True)


if __name__ == "__main__":
    main()
