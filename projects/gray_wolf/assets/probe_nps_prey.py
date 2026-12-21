import json
import os
import re
import subprocess

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
cands = json.load(open(os.path.join(BASE_DIR, "nps_prey_cands.json"), encoding="utf-8"))
keys = [
    "06DAF9AF", "120F8802", "6D6998B4", "09525E49", "712BEAB7",
    "BD8B25D5", "25C528B1", "A839C7A3", "F2AE8B41", "22BFF1E8",
    "6DE52D72", "E4673DF5", "ACBF67D5",
]
pool = {d["PageURL"].split("=")[-1]: d for d in cands}
out = []
for k in keys:
    m = [i for i in pool if i.startswith(k)]
    if not m:
        continue
    i = m[0]
    d = pool[i]
    h = subprocess.run(
        ["curl", "-s", "-A", "Mozilla/5.0", f"https://www.nps.gov/media/video/view.htm?id={i}"],
        capture_output=True,
        text=True,
    ).stdout
    mp4 = sorted(set(re.findall(r'https://www\.nps\.gov/nps-audiovideo/[^"\']+\.mp4', h)))
    best = next((u for p in ["1080p", "1920x1080", "1280x720", "720p"] for u in mp4 if p in u), mp4[0] if mp4 else None)
    pd = bool(re.search(r"Copyright Info:\s*Public domain", h, re.I))
    res = "1080p" if best and "1080" in best else ("720p" if best and "720" in best else "OTHER")
    out.append({
        "id": i,
        "title": d["Title"],
        "duration": d.get("Duration"),
        "credit": d.get("Credit"),
        "pd": pd,
        "res": res,
        "mp4": best,
        "page": f"https://www.nps.gov/media/video/view.htm?id={i}",
    })
    print(f"{k} | {res:5s} | PD={str(pd):5s} | {str(d.get('Duration')):5s} | {d['Title'][:45]}")

with open(os.path.join(BASE_DIR, "nps_prey_probe.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
print("Probed prey clips:", len(out))
