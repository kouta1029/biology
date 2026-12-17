#!/usr/bin/env python3
"""Quick polite probe for clean zero-text lionfish and wild sea lion clips on Wikimedia Commons."""
import json, re, time, urllib.parse, urllib.request
from pathlib import Path

HEADERS = {"User-Agent": "EcologicalArchiveDocumentary/2.0 (https://example.org/ecological-archive; polite-bot)"}

QUERIES = {
    "lionfish": ["Pterois webm", "lionfish webm", "Rotfeuerfisch webm"],
    "sealion": ["Zalophus webm", "sea lion webm", "Otaria webm", "Phoca vitulina webm"],
}

def search(q):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "format": "json", "list": "search",
        "srsearch": q, "srnamespace": 6, "srlimit": 12
    })
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read())
    return [x["title"] for x in data.get("query", {}).get("search", []) if x["title"].lower().endswith((".webm", ".ogv"))]

def info(titles):
    if not titles:
        return []
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "format": "json", "prop": "imageinfo",
        "iiprop": "url|size|extmetadata", "titles": "|".join(titles[:12])
    })
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as r:
        pages = json.loads(r.read()).get("query", {}).get("pages", {})
    out = []
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]
        ext = ii.get("extmetadata") or {}
        lic = re.sub(r"<[^>]+>", "", (ext.get("LicenseShortName") or {}).get("value", "")).strip()
        if "NC" in lic.upper() or "ND" in lic.upper():
            continue
        w, h = ii.get("width", 0) or 0, ii.get("height", 0) or 0
        mb = round((ii.get("size", 0) or 0) / (1024 * 1024), 1)
        if w >= 640 and mb <= 120:
            out.append((p.get("title"), w, h, mb, lic))
    return sorted(out, key=lambda x: (-x[1], x[3]))

for k, qs in QUERIES.items():
    seen = []
    for q in qs:
        for t in search(q):
            if t not in seen:
                seen.append(t)
        time.sleep(1.2)
    print(f"=== {k} ===")
    for row in info(seen):
        print(f"  {row[0]} | {row[1]}x{row[2]} | {row[3]}MB | {row[4]}")
    time.sleep(1.2)
