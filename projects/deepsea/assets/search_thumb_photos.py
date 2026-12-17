import json
import urllib.parse
import urllib.request

HEADERS = {"User-Agent": "EcologicalArchiveBot/1.0"}
QUERIES = [
    "Anoplogaster cornuta",
    "Chauliodus sloani",
    "Okeanos Explorer fish",
    "deep sea anglerfish NOAA",
    "Lophiiformes Okeanos",
]


def main():
    seen = set()
    for q in QUERIES:
        url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
            {
                "action": "query",
                "format": "json",
                "generator": "search",
                "gsrnamespace": "6",
                "gsrsearch": q,
                "gsrlimit": "6",
                "prop": "imageinfo",
                "iiprop": "url|size|mime|extmetadata",
            }
        )
        d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20).read())
        for p in d.get("query", {}).get("pages", {}).values():
            t = p["title"]
            if t in seen or not p.get("imageinfo"):
                continue
            seen.add(t)
            ii = p["imageinfo"][0]
            if ii.get("width", 0) < 1000 or not ii.get("mime", "").startswith("image/"):
                continue
            lic = ii.get("extmetadata", {}).get("LicenseShortName", {}).get("value", "")
            low = lic.lower()
            if any(k in low for k in ("cc", "public domain", "pd")) and "nc" not in low:
                print(f"{ii['width']}x{ii['height']} | {lic} | {t} | {ii['url']}")


if __name__ == "__main__":
    main()
