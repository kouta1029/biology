import json, re, subprocess, urllib.parse

def q(text, rows=20):
    params = [("fl","Title,Credit,Duration,PageURL"),("fq",'Category:"Multimedia"'),("fq",'Type:"Video"'),("q",text),("rows",str(rows)),("wt","json")]
    url = "https://www.nps.gov/solr/?" + urllib.parse.urlencode(params)
    out = subprocess.run(["curl","-s","-A","Mozilla/5.0",url],capture_output=True,text=True).stdout
    return json.loads(out)["response"]["docs"]

for term in ["beaver", "grizzly bear close", "Neal Herbert grizzly"]:
    print(f"=== {term} ===")
    for d in q(term, 15):
        if not re.search(r"minute|interview|meeting|quiz|podcast", d.get("Title",""), re.I):
            print(f"{d.get('Duration')} | {d.get('Title')[:45]:45s} | {(d.get('Credit') or '')[:22]} | {d['PageURL'].split('=')[-1][:8]}")
