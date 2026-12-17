#!/usr/bin/env python3
"""
Pre-Flight Real Video Probe for Video #9 (09_ocean_apex_tier).
Queries exact Wikimedia Commons 'Category:Videos of ...' with polite rate limiting
for commercial-OK (PD / CC0 / CC BY / CC BY-SA) real wildlife videos.
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

CANDIDATE_CATS = [
    ("orca", ["Category:Videos of Orcinus orca", "Category:Orcinus orca"]),
    ("great_white", ["Category:Videos of Carcharodon carcharias", "Category:Videos of sharks", "Category:Videos of Selachimorpha"]),
    ("hammerhead", ["Category:Videos of Sphyrnidae", "Category:Videos of Sphyrna"]),
    ("reef_shark", ["Category:Videos of Carcharhinidae", "Category:Videos of Carcharhinus"]),
    ("saltwater_croc", ["Category:Videos of Crocodylus porosus", "Category:Videos of Crocodylidae", "Category:Videos of crocodiles"]),
    ("moray", ["Category:Videos of Muraenidae", "Category:Videos of Gymnothorax"]),
    ("barracuda", ["Category:Videos of Sphyraena", "Category:Videos of Sphyraena barracuda"]),
    ("lionfish", ["Category:Videos of Pterois", "Category:Videos of Pterois volitans"]),
    ("octopus", ["Category:Videos of Octopoda", "Category:Videos of Octopus vulgaris"]),
    ("sunfish", ["Category:Videos of Mola mola", "Category:Videos of Molidae"]),
    ("sea_lion", ["Category:Videos of Otariidae", "Category:Videos of Zalophus californianus", "Category:Videos of Phocidae"]),
    ("blue_whale", ["Category:Videos of Balaenoptera musculus", "Category:Videos of Megaptera novaeangliae", "Category:Videos of Mysticeti"]),
    ("dolphin", ["Category:Videos of Tursiops truncatus", "Category:Videos of Delphinidae"]),
]

ALLOWED_LICENSES = ("cc0", "public domain", "pd", "cc-by", "cc by", "usgov", "nps", "fws", "noaa")
FORBIDDEN_LICENSES = ("nc", "nd", "noncommercial", "fair use", "copyrighted")


def is_commercial_ok(lic: str) -> bool:
    low = (lic or "").lower()
    if any(bad in low for bad in FORBIDDEN_LICENSES):
        return False
    return any(ok in low for ok in ALLOWED_LICENSES)


def api_get(params: dict) -> dict:
    url = API + "?" + urllib.parse.urlencode(params)
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=25) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 2:
                time.sleep(4.0 * (attempt + 1))
                continue
            raise


def fetch_cat(cat: str, limit: int = 30) -> list:
    data = api_get({
        "action": "query",
        "format": "json",
        "generator": "categorymembers",
        "gcmtitle": cat,
        "gcmtype": "file",
        "gcmlimit": str(limit),
        "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata|mediatype",
    })
    pages = data.get("query", {}).get("pages", {})
    out = []
    for p in pages.values():
        infos = p.get("imageinfo", [])
        if not infos:
            continue
        ii = infos[0]
        if ii.get("mediatype") != "VIDEO":
            continue
        w = int(ii.get("width", 0) or 0)
        h = int(ii.get("height", 0) or 0)
        dur = float(ii.get("duration", 0) or 0)
        meta = ii.get("extmetadata", {})
        lic = meta.get("LicenseShortName", {}).get("value", "")
        artist = meta.get("Artist", {}).get("value", "")
        if w < 640 or dur < 4.0 or h > w or not is_commercial_ok(lic):
            continue
        out.append({
            "title": p.get("title", ""),
            "url": ii.get("url", ""),
            "width": w,
            "height": h,
            "duration": round(dur, 1),
            "license": lic,
            "artist": artist[:120],
            "size_mb": round((ii.get("size", 0) or 0) / (1024 * 1024), 1),
        })
    return out


def main():
    results = {}
    for key, cats in CANDIDATE_CATS:
        seen = {}
        for cat in cats:
            try:
                vids = fetch_cat(cat, limit=30)
                for v in vids:
                    seen[v["title"]] = v
            except Exception as e:
                print(f"  [ERR] {key} ({cat}): {e}", flush=True)
            time.sleep(1.3)
            if len(seen) >= 6:
                break
        ranked = sorted(
            seen.values(),
            key=lambda x: (x["width"] >= 1280, x["width"], min(x["duration"], 30)),
            reverse=True,
        )
        results[key] = ranked[:10]
        top_str = f" | top: {ranked[0]['title']} ({ranked[0]['width']}x{ranked[0]['height']}, {ranked[0]['duration']}s, {ranked[0]['license']})" if ranked else ""
        print(f"{key:15s}: {len(ranked):2d} videos{top_str}", flush=True)

    out_path = Path(__file__).resolve().parent / "ocean_video_probe.json"
    out_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved probe to {out_path}", flush=True)


if __name__ == "__main__":
    main()
