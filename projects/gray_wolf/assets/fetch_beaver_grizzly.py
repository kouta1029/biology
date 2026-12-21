import json, re, subprocess, os

targets = [
    ("nps_beaver_glacier", "EFF98E78-"),
    ("nps_beaver_buchanan", "5E9B7477-"),
    ("nps_grizzly_spring", "33B6D18B-8420-4B6F-B1DF-CA1311461886"),
    ("nps_grizzly_steals", "3075E018-"),
]

# Search exact full UUIDs for the prefix ones
def find_full(prefix):
    if len(prefix) > 12:
        return prefix
    url = "https://www.nps.gov/solr/?fl=PageURL,Title&fq=Type:%22Video%22&q=" + prefix.rstrip("-") + "&rows=5&wt=json"
    out = subprocess.run(["curl","-s","-A","Mozilla/5.0",url],capture_output=True,text=True).stdout
    docs = json.loads(out)["response"]["docs"]
    for d in docs:
        uid = d["PageURL"].split("=")[-1]
        if uid.startswith(prefix):
            return uid
    return None

# Direct known IDs from search JSON
def resolve_from_search(q, short_id):
    url = f"https://www.nps.gov/solr/?fl=PageURL,Title&fq=Category:%22Multimedia%22&fq=Type:%22Video%22&q={q}&rows=20&wt=json"
    out = subprocess.run(["curl","-s","-A","Mozilla/5.0",url],capture_output=True,text=True).stdout
    for d in json.loads(out)["response"]["docs"]:
        uid = d["PageURL"].split("=")[-1]
        if uid.startswith(short_id):
            return uid, d["Title"]
    return None, None

items = [
    ("nps_beaver_glacier", "beaver", "EFF98E78"),
    ("nps_beaver_buchanan", "beaver", "5E9B7477"),
    ("nps_grizzly_spring", "Neal+Herbert+grizzly", "33B6D18B"),
    ("nps_grizzly_steals", "Grizzly+Bear+Steals+a+Wolf+Kill", "3075E018"),
]

os.makedirs("projects/gray_wolf/raw", exist_ok=True)
for name, q, sid in items:
    uid, title = resolve_from_search(q, sid)
    if not uid:
        print("NOT FOUND:", name)
        continue
    page = f"https://www.nps.gov/media/video/view.htm?id={uid}"
    h = subprocess.run(["curl","-s","-A","Mozilla/5.0",page],capture_output=True,text=True).stdout
    mp4s = sorted(set(re.findall(r'https://www\.nps\.gov/nps-audiovideo/[^"\']+\.mp4', h)))
    best = next((u for p in ["1080p","1920x1080","1280x720","720p"] for u in mp4s if p in u), mp4s[0] if mp4s else None)
    pd = bool(re.search(r"Public domain", h, re.I))
    print(f"{name} | PD={pd} | {title} | {best}")
    if best:
        dst = f"projects/gray_wolf/raw/{name}.mp4"
        subprocess.run(["curl","-L","-s","-S","--fail","-A","Mozilla/5.0","-o",dst,best],check=False)
        if os.path.exists(dst):
            print(f"  -> SAVED {dst} ({os.path.getsize(dst)/1e6:.1f} MB)")
