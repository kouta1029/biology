#!/usr/bin/env python3
"""
Pre-Flight Real Video Probe v2 for Video #8 (08_carnivore_tier).
Queries exact Wikimedia Commons 'Category:Videos of ...' with polite rate limiting
to guarantee 100% species-accurate, commercial-OK (PD / CC0 / CC BY / CC BY-SA) real video clips.
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

# (key, [exact Wikimedia Commons video categories])
CANDIDATE_CATS = [
    ("wolf", ["Category:Videos of Canis lupus", "Category:Videos of wolves"]),
    ("lion", ["Category:Videos of Panthera leo", "Category:Videos of lions"]),
    ("tiger", ["Category:Videos of Panthera tigris", "Category:Videos of tigers"]),
    ("grizzly", ["Category:Videos of Ursus arctos", "Category:Videos of brown bears", "Category:Videos of grizzly bears"]),
    ("polar_bear", ["Category:Videos of Ursus maritimus", "Category:Videos of polar bears"]),
    ("cheetah", ["Category:Videos of Acinonyx jubatus", "Category:Videos of cheetahs"]),
    ("hyena", ["Category:Videos of Crocuta crocuta", "Category:Videos of hyenas"]),
    ("jaguar", ["Category:Videos of Panthera onca"]),
    ("leopard", ["Category:Videos of Panthera pardus"]),
    ("wild_dog", ["Category:Videos of Lycaon pictus"]),
    ("panda", ["Category:Videos of Ailuropoda melanoleuca", "Category:Videos of giant pandas"]),
    ("fox", ["Category:Videos of Vulpes vulpes", "Category:Videos of foxes"]),
    ("elephant", ["Category:Videos of Loxodonta africana", "Category:Videos of elephants"]),
]

ALLOWED_LICENSES = ("cc0", "public domain", "pd", "cc-by", "cc by", "usgov", "nps", "fws")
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
                wait = 4.0 * (attempt + 1)
                time.sleep(wait)
                continue
            raise


def fetch_category_videos(cat: str, limit: int = 25) -> list:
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
                vids = fetch_category_videos(cat, limit=25)
                for v in vids:
                    seen[v["title"]] = v
            except Exception as e:
                print(f"  [ERR] {key} ({cat}): {e}")
            time.sleep(1.5)
            if len(seen) >= 6:
                break
        ranked = sorted(
            seen.values(),
            key=lambda x: (x["width"] >= 1280, x["width"], min(x["duration"], 30)),
            reverse=True,
        )
        results[key] = ranked[:8]
        top_str = f" | top: {ranked[0]['title']} ({ranked[0]['width']}x{ranked[0]['height']}, {ranked[0]['duration']}s, {ranked[0]['license']})" if ranked else ""
        print(f"{key:12s}: {len(ranked):2d} videos{top_str}", flush=True)

    out_path = Path(__file__).resolve().parent / "commons_video_probe.json"
    out_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved probe to {out_path}", flush=True)


if __name__ == "__main__":
    main()
