import html
import json
import os
import re
import subprocess
import time

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CANDS_PATH = os.path.join(BASE_DIR, "nps_wolf_cands.json")
OUT_PATH = os.path.join(BASE_DIR, "nps_wolf_probe.json")

TARGET_KEYS = [
    "1A7B740A", "3075E018", "29E0BAF3", "C4F6A099", "A417B376",
    "548A065B", "B6CB8E8E", "FED9DA60", "3552D90B", "AFC35272",
    "90A324AC", "E78D1826", "78CA904B", "48EF4B9C", "C9E1857F",
    "19377E7C", "FF1CE958", "A38B0EF0",
]


def main():
    with open(CANDS_PATH, encoding="utf-8") as f:
        cands = json.load(f)
    pool = {d["PageURL"].split("=")[-1]: d for d in cands}
    out = []
    for k in TARGET_KEYS:
        matches = [i for i in pool if i.startswith(k)]
        if not matches:
            print("MISSING", k)
            continue
        i = matches[0]
        d = pool[i]
        h = subprocess.run(
            ["curl", "-s", "-A", "Mozilla/5.0", f"https://www.nps.gov/media/video/view.htm?id={i}"],
            capture_output=True,
            text=True,
        ).stdout
        if "no longer available" in h:
            print("GONE", k, d["Title"])
            continue
        mp4 = sorted(set(re.findall(r"https://www\.nps\.gov/nps-audiovideo/[^\"']+\.mp4", h)))

        def pick(m):
            for pat in ["1080p", "1920x1080", "1280x720", "720p", "960x540"]:
                c = [u for u in m if pat in u]
                if c:
                    return c[0]
            return m[0] if m else None

        txt = html.unescape(re.sub(r"<[^>]+>", "\n", h))
        lines = [l.strip() for l in txt.split("\n") if l.strip()]

        def after(lbl):
            for j, l in enumerate(lines):
                if l == lbl and j + 1 < len(lines):
                    return lines[j + 1]
            return None

        cp = [l for l in lines if re.search(r"copyright info|public domain|©|courtesy", l, re.I) and "should not be presumed" not in l]
        best = pick(mp4)
        res_tag = "1080p" if best and ("1080" in best) else ("720p" if best and ("720" in best) else "OTHER")
        r = {
            "id": i,
            "title": d["Title"],
            "duration": d.get("Duration"),
            "credit": after("Credit"),
            "copyright_lines": cp[:3],
            "mp4": best,
            "res": res_tag,
            "all_mp4": mp4,
            "page": f"https://www.nps.gov/media/video/view.htm?id={i}",
        }
        out.append(r)
        print(f"{k} | {res_tag:5s} | {str(r['duration']):6s} | {r['title'][:45]:45s} | {str(r['credit'])[:25]} | {cp[:1]}")
        time.sleep(0.5)

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print("Probed:", len(out))


if __name__ == "__main__":
    main()
