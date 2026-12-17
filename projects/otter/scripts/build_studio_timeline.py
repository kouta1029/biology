"""timeline_v0_2.json → studio/src/otter/data/timeline.json
- 字幕を1行25字以内のチャンクに分割し、文字数比でフレームを割り当てる
- 末尾にエンドカード用の尺（OUTRO_SEC）を追加
- YouTube用SRT（チャンク単位）も出力
"""
import json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[3]
VER = sys.argv[1] if len(sys.argv) > 1 else "v0_2"
SRC = ROOT / f"projects/otter/timeline/timeline_{VER}.json"
OUT = ROOT / "studio/src/otter/data/timeline.json"
SRT = ROOT / f"projects/otter/timeline/subtitles_{VER}_youtube.srt"
MAX = 25
OUTRO_SEC = 6.0

def best_cut(p):
    lo, hi = max(4, len(p) - MAX), min(MAX, len(p) - 4)
    best, score = None, None
    for i in range(lo, hi + 1):
        a, b = p[i - 1], p[i]
        if a.isascii() and a.isalnum() and b.isascii() and b.isalnum():
            continue
        sc = abs(i - len(p) / 2) - (8 if a in "はをがにでともへ" else 0) - (10 if p[i-2:i] == "から" else 0) + (6 if b in "たてだっでん" else 0)
        if score is None or sc < score: best, score = i, sc
    return best or MAX

def chunks(text):
    # 句読点の直後で区切った最小単位を、25字以内で貪欲に結合する
    parts = [p for p in re.split(r"(?<=[。、！？])", text) if p]
    out, cur = [], ""
    for p in parts:
        while len(p) > MAX:  # 句読点なしで長い場合は、助詞の後ろで中央に近い位置で分割
            if cur: out.append(cur); cur = ""
            k = best_cut(p)
            out.append(p[:k]); p = p[k:]
        if len(cur) + len(p) <= MAX: cur += p
        else:
            if cur: out.append(cur)
            cur = p
    if cur: out.append(cur)
    return [c.rstrip("、") if c.endswith("、") else c for c in out]

t = json.loads(SRC.read_text(encoding="utf-8"))
fps = t["fps"]; subs = []
for l in t["lines"]:
    cs = chunks(l["text"]); total = sum(len(c) for c in cs)
    f0, f1 = l["start_frame"], l["end_frame"]; acc = 0
    for c in cs:
        s = f0 + round((f1 - f0) * acc / total); acc += len(c)
        e = f0 + round((f1 - f0) * acc / total)
        subs.append({"line": l["id"], "start_frame": s, "end_frame": e, "text": c})
    l.pop("kana", None)
total_frames = t["total_frames"] + round(OUTRO_SEC * fps)
out = {"fps": fps, "narration_frames": t["total_frames"], "total_frames": total_frames,
       "chapters": t["chapters"], "lines": t["lines"], "subs": subs}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
def ts(f):
    ms = round(f / fps * 1000); return f"{ms//3600000:02d}:{ms%3600000//60000:02d}:{ms%60000//1000:02d},{ms%1000:03d}"
SRT.write_text("".join(f"{i}\n{ts(s['start_frame'])} --> {ts(s['end_frame'])}\n{s['text']}\n\n" for i, s in enumerate(subs, 1)), encoding="utf-8")
print("lines", len(t["lines"]), "subs", len(subs), "max", max(len(s["text"]) for s in subs), "total", total_frames / fps)
