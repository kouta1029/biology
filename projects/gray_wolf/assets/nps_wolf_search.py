import json
import os
import re
import subprocess
import urllib.parse


def q(text, rows=100):
    params = [
        ("fl", "Type,Title,Credit,Duration,Parks,PageURL"),
        ("defType", "edismax"),
        ("fq", 'Category:"Multimedia"'),
        ("fq", 'Type:"Video"'),
        ("q", text),
        ("rows", str(rows)),
        ("wt", "json"),
    ]
    url = "https://www.nps.gov/solr/?" + urllib.parse.urlencode(params)
    out = subprocess.run(["curl", "-s", "-A", "Mozilla/5.0", url], capture_output=True, text=True).stdout
    if not out.strip():
        return []
    return json.loads(out)["response"]["docs"]


def main():
    seen = {}
    queries = [
        "wolf",
        "wolves",
        "Neal Herbert wolves",
        "gray wolf",
        "yellowstone wolf",
        "wolf pack",
        "bison",
        "elk",
    ]
    for t in queries:
        for d in q(t):
            seen[d["PageURL"]] = d

    docs = list(seen.values())
    wolf_docs = [
        d for d in docs
        if re.search(r"wolf|wolves", d.get("Title", ""), re.I)
        and not re.search(r"psa|safety|quiz|live broadcast|webcam|interview|talk|lecture|ranger minute", d.get("Title", ""), re.I)
    ]
    os.makedirs(os.path.dirname(os.path.abspath(__file__)), exist_ok=True)
    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nps_wolf_cands.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(wolf_docs, f, ensure_ascii=False, indent=2)

    print(f"Total docs: {len(docs)}, Wolf candidates: {len(wolf_docs)}")
    for d in sorted(wolf_docs, key=lambda x: x.get("Title", "")):
        uid = d["PageURL"].split("=")[-1][:8]
        print(f"{d.get('Duration')} | {d.get('Title')} | {(d.get('Credit') or '')[:30]} | {uid}")


if __name__ == "__main__":
    main()
