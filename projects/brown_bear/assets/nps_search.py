import json,subprocess,sys,urllib.parse,re
def q(text,rows=300):
    params=[('fl','Type,Title,Credit,Duration,Parks,PageURL'),('defType','edismax'),('fq','Category:"Multimedia"'),('fq','Type:"Video"'),('q',text),('rows',str(rows)),('wt','json')]
    url='https://www.nps.gov/solr/?'+urllib.parse.urlencode(params)
    out=subprocess.run(['curl','-s','-A','Mozilla/5.0',url],capture_output=True,text=True).stdout
    return json.loads(out)['response']['docs']
seen={}
for t in ['grizzly bear','Neal Herbert grizzly','Neal Herbert wolves','Neal Herbert bison','b-roll bear','grizzly','bear','wolf','wolves','salmon','bison','elk','moose','caribou','polar']:
    for d in q(t): seen[d['PageURL']]=d
L=[d for d in seen.values() if re.search(r'neal herbert|jacob w\. frank|nps',d.get('Credit') or '',re.I) or (d.get('Duration') and re.match(r'^0:\d\d$',d['Duration']))]
L=[d for d in L if not re.search(r'black bear|sleeping bear|smokey|safety|spray|brown v|teddy|quiz|cars|storage|hazing|trash|trap|byte|PSA|management|live broadcast|webcam',d.get('Title',''),re.I)]
json.dump(L,open('nps_cands.json','w'),ensure_ascii=False,indent=1)
for d in sorted(L,key=lambda d:d['Title']): print(d.get('Duration'),'|',d['Title'],'|',(d.get('Credit') or '')[:25],'|',d['PageURL'].split('=')[-1][:8])
print(len(L))
