import json
import re
import urllib.parse
import urllib.request

HEADERS = {"User-Agent": "EcologicalArchiveBot/1.0 (https://github.com/ecological-archive; science-doc)"}

QUERIES = {
    "cephalopod": ["Sepia officinalis camouflage", "Octopus vulgaris camouflage", "cuttlefish underwater"],
    "glass_frog": ["Hyalinobatrachium", "glass frog Centrolenidae", "Centrolene"],
    "chameleon": ["Chamaeleo calyptratus", "Furcifer pardalis", "Panther chameleon close up"],
    "insect_mimic": ["Phyllium leaf insect", "Hymenopus coronatus orchid mantis"],
    "ultra_black": ["Lophorina superba bird of paradise", "Ptiloris paradiseus", "deep sea dragonfish"],
}


def search_group(queries: list[str]) -> list[dict]:
    seen = {}
    for q in queries:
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
            ii = p["imageinfo"][0]
            mime = ii.get("mime", "")
            if not mime.startswith("image/jpeg"):
                continue
            w, h = ii.get("width", 0), ii.get("height", 0)
            if w < 1000 or h < 650:
                continue
            em = ii.get("extmetadata", {})
            lic = (em.get("LicenseShortName", {}).get("value") or "").strip()
            low = lic.lower()
            if not (any(k in low for k in ("cc", "public domain", "pd")) and "nc" not in low and "nd" not in low):
                continue
            artist = re.sub(r"<[^>]+>", "", (em.get("Artist", {}).get("value") or "")).strip()[:80]
            seen[t] = {
                "title": t,
                "width": w,
                "height": h,
                "license": lic,
                "artist": artist or "Unknown",
                "url": ii.get("url", ""),
                "desc_url": ii.get("descriptionurl", ""),
            }
    return sorted(seen.values(), key=lambda x: x["width"] * x["height"], reverse=True)[:6]


def main():
    out = {}
    for k, qs in QUERIES.items():
        print(f"=== {k} ===")
        res = search_group(qs)
        out[k] = res
        for it in res:
            print(f"  [{it['width']}x{it['height']}] {it['license']} | {it['title']} | by {it['artist']}")
    with open("projects/camouflage/assets/wikimedia_candidates.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print("\nSaved: projects/camouflage/assets/wikimedia_candidates.json")


if __name__ == "__main__":
    main()
