#!/bin/sh
# カット表の各カットから1コマずつ抜き出し、ブロック群ごとのコマ画像を作る（目視確認用）
# 使い方: sh edit/contact_sheets.sh <素材のproxyが置かれた親フォルダ> <出力フォルダ>
python3 - "$1" "$2" <<'PY'
import json,subprocess,sys,os
root,out=sys.argv[1],sys.argv[2]; os.makedirs(out+'/f',exist_ok=True)
C=json.load(open('edit/cutlist_final.json'))
def path(src):
    b=src.split('/')[-1]
    return f"{root}/footage/proxy/{b}" if src.startswith('media/') else f"{root}/assets/raw_footage_proxy/{b}"
groups={}
for bl in C['blocks']:
    for j,c in enumerate(bl['cuts']):
        t=c['in_sec']+min(1.0,c['dur_sec']*c['rate']/2); o=f"{out}/f/{bl['id']}_{j:02d}.jpg"
        subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',path(c['src']),'-frames:v','1','-vf',
          f"scale=320:180,drawtext=text='{bl['id']}-{j} {c['clip']} {c['in_sec']:.0f}s':x=4:y=4:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.6",o])
        groups.setdefault(bl['id'][:2],[]).append(o)
for g,fs in groups.items():
    n=len(fs); lay='|'.join(f'{(i%6)*320}_{(i//6)*180}' for i in range(n))
    args=sum([['-i',f] for f in fs],[])
    subprocess.run(['ffmpeg','-v','error','-y',*args,'-filter_complex',''.join(f'[{i}:v]' for i in range(n))+f'xstack=inputs={n}:layout={lay}:fill=black',f'{out}/sheet_{g}.jpg'])
PY
