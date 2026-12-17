#!/usr/bin/env python3
"""
Second-pass polite Commons filetype:video search for remaining ocean species
(orca, octopus, lionfish, barracuda, hammerhead, mola mola, sea turtle, manta/ray, penguin, walrus).
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

SEARCHES = [
    ("orca", "Orcinus orca"),
    ("orca2", "killer whale"),
    ("octopus", "octopus underwater"),
    ("lionfish", "Pterois lionfish"),
    ("barracuda", "Sphyraena barracuda"),
    ("hammerhead", "hammerhead shark"),
    ("mola", "Mola mola"),
    ("sea_turtle", "Chelonia mydas"),
    ("manta", "manta ray"),
    ("jellyfish", "jellyfish underwater"),
    ("croc_salt", "Crocodylus porosus"),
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
                time.sleep(5.0 * (attempt + 1))
                continue
            raise


def search_vid(q: str, limit: int = 20) -> list:
    data = api_get({
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrsearch": f"{q} filetype:video",
        "gsrlimit": str(limit),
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
    return sorted(out, key=lambda x: (x["width"] >= 1280, x["width"], min(x["duration"], 30)), reverse=True)


def main():
    probe_path = Path(__file__).resolve().parent / "ocean_video_probe.json"
    results = json.loads(probe_path.read_text(encoding="utf-8"))
    for key, q in SEARCHES:
        try:
            vids = search_vid(q, limit=20)
            results[key] = vids[:10]
            top_str = f" | top: {vids[0]['title']} ({vids[0]['width']}x{vids[0]['height']}, {vids[0]['duration']}s, {vids[0]['license']})" if vids else ""
            print(f"{key:12s}: {len(vids):2d} videos{top_str}", flush=True)
        except Exception as e:
            print(f"  [ERR] {key}: {e}", flush=True)
        time.sleep(2.0)

    probe_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print("UPDATED ocean_video_probe.json", flush=True)


if __name__ == "__main__":
    main()
