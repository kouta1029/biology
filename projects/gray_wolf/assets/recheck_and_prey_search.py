import html
import json
import os
import re
import subprocess
import urllib.parse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def search_nps(query, rows=40):
    params = [
        ("fl", "Type,Title,Credit,Duration,Parks,PageURL"),
        ("defType", "edismax"),
        ("fq", 'Category:"Multimedia"'),
        ("fq", 'Type:"Video"'),
        ("q", query),
        ("rows", str(rows)),
        ("wt", "json"),
    ]
    url = "https://www.nps.gov/solr/?" + urllib.parse.urlencode(params)
    out = subprocess.run(["curl", "-s", "-A", "Mozilla/5.0", url], capture_output=True, text=True).stdout
    if not out.strip():
        return []
    return json.loads(out)["response"]["docs"]


def probe_page(page_url):
    h = subprocess.run(["curl", "-s", "-A", "Mozilla/5.0", page_url], capture_output=True, text=True).stdout
    txt = html.unescape(re.sub(r"<[^>]+>", "\n", h))
    lines = [l.strip() for l in txt.split("\n") if l.strip()]
    cp = [
        l for l in lines
        if re.search(r"public domain|copyright|credit|license|cc by|attribution", l, re.I)
        and "should not be presumed" not in l
        and "privacy" not in l.lower()
        and len(l) < 120
    ]
    return cp[:8]


def main():
    # 1. Re-check 7 NPS 1080p wolf pages for license info
    probe = json.load(open(os.path.join(BASE_DIR, "nps_wolf_probe.json"), encoding="utf-8"))
    print("=== NPS 1080p LICENSE RECHECK ===")
    for r in probe:
        if r.get("res") == "1080p":
            lines = probe_page(r["page"])
            print(r["id"][:8], "|", r["title"][:40], "|", lines)

    # 2. Search NPS for bison, elk, beaver, yellowstone river
    print("\n=== NPS BISON / ELK / BEAVER SEARCH ===")
    seen = {}
    for q in ["Neal Herbert bison", "Neal Herbert elk", "bison b-roll", "elk b-roll", "yellowstone beaver", "lamar valley"]:
        for d in search_nps(q, 30):
            seen[d["PageURL"]] = d
    hits = []
    for d in seen.values():
        title = d.get("Title", "")
        dur = d.get("Duration") or ""
        if re.search(r"bison|elk|beaver|lamar|willow|river", title, re.I) and not re.search(r"quiz|safety|interview|podcast|meeting|live|webcam|minute|ranger", title, re.I):
            hits.append(d)
    for d in sorted(hits, key=lambda x: x.get("Title", ""))[:30]:
        print(f"{d.get('Duration')} | {d.get('Title')[:45]:45s} | {(d.get('Credit') or '')[:22]} | {d['PageURL'].split('=')[-1][:8]}")
    with open(os.path.join(BASE_DIR, "nps_prey_cands.json"), "w", encoding="utf-8") as f:
        json.dump(hits, f, ensure_ascii=False, indent=2)
    print("Total prey/cascade candidates:", len(hits))


if __name__ == "__main__":
    main()
