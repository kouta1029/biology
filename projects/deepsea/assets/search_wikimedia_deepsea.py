import json
import urllib.parse
import urllib.request

HEADERS = {
    "User-Agent": "EcologicalArchiveBot/1.0 (https://github.com/ecological-archive; educational-science-doc)"
}

QUERIES = {
    "blobfish": ["Psychrolutes marcidus", "Psychrolutes phrictus", "Blobfish"],
    "snailfish": ["Pseudoliparis swirei", "Pseudoliparis", "Liparidae deep sea", "Careproctus"],
    "barreleye": ["Macropinna microstoma", "barreleye fish", "Opisthoproctidae"],
    "amphipod": ["Hirondellea gigas", "Alicella gigantea", "deep sea amphipod", "Bathynomus giganteus"],
    "anglerfish_backup": ["Melanocetus johnsonii", "Humpback anglerfish", "Ceratioidei"],
}

ALLOWED_KEYWORDS = ("cc-by", "cc by", "cc0", "public domain", "pd-", "noaa", "usgov")


def api_get(params: dict) -> dict:
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def search_species(label: str, queries: list[str]) -> list[dict]:
    found = {}
    for q in queries:
        data = api_get({
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrnamespace": "6",
            "gsrsearch": q,
            "gsrlimit": "8",
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
        })
        pages = data.get("query", {}).get("pages", {})
        for pid, p in pages.items():
            title = p.get("title", "")
            ii = (p.get("imageinfo") or [{}])[0]
            mime = ii.get("mime", "")
            if not mime.startswith("image/") or mime == "image/svg+xml":
                continue
            w = ii.get("width", 0)
            h = ii.get("height", 0)
            if w < 640:
                continue
            meta = ii.get("extmetadata", {})
            lic = (meta.get("LicenseShortName", {}).get("value") or "").strip()
            artist = (meta.get("Artist", {}).get("value") or "").strip()
            # strip simple html tags from artist
            import re
            artist_clean = re.sub(r"<[^>]+>", "", artist).strip()[:80]
            lic_low = lic.lower()
            is_commercial_ok = any(k in lic_low for k in ALLOWED_KEYWORDS) and "nc" not in lic_low and "nd" not in lic_low
            if not is_commercial_ok:
                continue
            if title not in found:
                found[title] = {
                    "title": title,
                    "width": w,
                    "height": h,
                    "license": lic,
                    "artist": artist_clean,
                    "url": ii.get("url", ""),
                    "desc_url": ii.get("descriptionurl", ""),
                }
    results = sorted(found.values(), key=lambda x: x["width"] * x["height"], reverse=True)
    return results[:6]


def main():
    report = {}
    for label, qs in QUERIES.items():
        print(f"=== {label} ===")
        items = search_species(label, qs)
        report[label] = items
        if not items:
            print("  (NO commercial-ok high-res photo found)")
        for it in items:
            print(f"  [{it['width']}x{it['height']}] {it['license']} | {it['title']} | by {it['artist']}")
    with open("projects/deepsea/assets/wikimedia_candidates.json", "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print("\nSaved: projects/deepsea/assets/wikimedia_candidates.json")


if __name__ == "__main__":
    main()
