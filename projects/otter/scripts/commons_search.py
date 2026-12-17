"""Wikimedia Commons candidate lister (license/size) for otter episode asset hunting."""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
UA = "EcologicalArchiveDocBot/1.0 (educational documentary asset research)"
def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
                time.sleep(1.5)
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (i + 1))
    raise RuntimeError("rate limited")
def strip(t): return re.sub(r"<[^>]+>", "", t or "").strip()
def search(q, kind="bitmap", n=12):
    d = api({"action":"query","format":"json","generator":"search","gsrnamespace":"6",
             "gsrsearch": f"{q} filetype:{kind}","gsrlimit":str(n),"prop":"imageinfo",
             "iiprop":"url|size|mime|extmetadata"})
    out=[]
    for p in (d.get("query") or {}).get("pages",{}).values():
        ii=(p.get("imageinfo") or [{}])[0]; m=ii.get("extmetadata") or {}
        out.append((p["title"], ii.get("width"), ii.get("height"), ii.get("mime"),
                    strip((m.get("LicenseShortName") or {}).get("value")),
                    (ii.get("duration") or "")))
    return out
if __name__=="__main__":
    kind=sys.argv[1]
    for q in sys.argv[2:]:
        print("##",q)
        try:
            for t in search(q, kind): print("  ",t[0][:90],t[1],"x",t[2],t[3],"|",t[4])
        except Exception as e: print("ERR",e)
