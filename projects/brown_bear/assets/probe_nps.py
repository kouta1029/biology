import json,re,subprocess,sys,time,html,os
# 使い方: python3 probe_nps.py <ID先頭8桁>...  （先に nps_search.py で nps_cands.json を作る）
keys=sys.argv[1:]
pool={}
for f in [f for f in ['nps_hits.json','nps_cands.json'] if os.path.exists(f)]:
    for d in json.load(open(f)): pool[d['PageURL'].split('=')[-1]]=d
out=[]
for k in keys:
    full=[i for i in pool if i.startswith(k)]
    if not full: print('missing',k); continue
    i=full[0]; d=pool[i]
    h=subprocess.run(['curl','-s','-A','Mozilla/5.0','https://www.nps.gov/media/video/view.htm?id='+i],capture_output=True,text=True).stdout
    if 'no longer available' in h: print('GONE',k,d['Title']); continue
    mp4=sorted(set(re.findall(r'https://www\.nps\.gov/nps-audiovideo/[^"\']+\.mp4',h)))
    def pick(m):
        for pat in ['1080p','1280x720','720p','960x540','480x270']:
            c=[u for u in m if pat in u]
            if c: return c[0]
        return m[0] if m else None
    txt=re.sub(r'<[^>]+>','\n',h); txt=html.unescape(txt)
    lines=[l.strip() for l in txt.split('\n') if l.strip()]
    def after(lbl):
        for j,l in enumerate(lines):
            if l==lbl: return lines[j+1]
    cp=[l for l in lines if re.search(r'copyright info|public domain|©|courtesy',l,re.I) and 'should not be presumed' not in l]
    r=dict(id=i,title=d['Title'],duration=d.get('Duration'),credit=after('Credit'),copyright_lines=cp[:3],mp4=pick(mp4),all_mp4=mp4,page='https://www.nps.gov/media/video/view.htm?id='+i)
    out.append(r); print(r['duration'],'|',r['title'],'|',r['credit'],'|',cp[:2],'|',(r['mp4'] or 'NO MP4')[-40:])
    time.sleep(1.5)
json.dump(out,open('nps_probe.json','w'),ensure_ascii=False,indent=1)
