"""
VOICEVOX ナレーション生成（行ごとwav＋連結wav＋タイムラインJSON/SRT）
プロジェクト: 生態アーカイブ 第7作（otter / ニホンカワウソ回）
話者: 青山龍星・ノーマル (speaker_id=13, speedScale=0.96) ※既存回と同じ設定
前提: VOICEVOXエンジンが http://127.0.0.1:50021 で起動済み
実行: python projects/otter/audio/generate_voicevox.py （リポジトリ直下から）
CH07の制作者考察パートは未定のため含めない。
"""

import json
import os
import re
import urllib.parse
import urllib.request
import wave

VOICEVOX_URL = "http://127.0.0.1:50021"
SPEAKER_ID = 13  # 青山龍星・ノーマル
SPEED_SCALE = 0.96
FPS = 30
GAP_BETWEEN_LINES_SEC = 0.45
GAP_BETWEEN_CHAPTERS_SEC = 1.15

BASE = "projects/otter"
import sys
VER = sys.argv[1] if len(sys.argv) > 1 else "v0_1"
DISPLAY_TXT = f"{BASE}/script/narration_{VER}_display.txt"
VOICEVOX_TXT = f"{BASE}/script/narration_{VER}_voicevox.txt"
LINES_DIR = f"{BASE}/audio/lines"
FULL_WAV = f"{BASE}/audio/narration_otter_full_{VER}.wav" if VER != "v0_1" else f"{BASE}/audio/narration_otter_full.wav"
TIMELINE_JSON = f"{BASE}/timeline/timeline_{VER}.json"
SRT_OUT = f"{BASE}/timeline/subtitles_{VER}.srt"

# 読み補正（audio_query の kana で誤読を確認したもの）
READING_FIXES = [
    ("新荘川", "シンジョウガワ"),  # ひらがなだと「シンジョオガ/ワ」と切れるためカタカナ
    ("対馬", "ツシマ"),            # 誤: タイウマ（文脈により発生）
    ("日本", "にほん"),            # ニッポン → ニホン（ニホンカワウソと統一）
    ("糞", "フン"),                # 誤: クソ
    ("雄", "オス"),                # 誤: ユウ
    ("雌", "メス"),
    ("亜種と種の境目", "亜種としゅの境目"),  # 誤: タネ
    ("独立した種なのか", "独立したしゅなのか"),
    ("種なのか亜種なのか", "しゅなのか亜種なのか"),
    ("絶滅危惧Ⅰ類", "絶滅危惧いち類"),
    ("一次資料", "いちじ資料"),
]


def parse_blocks(path):
    blocks, cur_id, cur = [], None, []
    with open(path, encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            m = re.match(r"^\[(C\d+_[LK]\d+[a-z]?)\]$", line)
            if m:
                if cur_id:
                    blocks.append((cur_id, "".join(cur)))
                cur_id, cur = m.group(1), []
            else:
                cur.append(line)
    if cur_id:
        blocks.append((cur_id, "".join(cur)))
    return blocks


def to_voicevox(text):
    for a, b in READING_FIXES:
        text = text.replace(a, b)
    return text


def synth(text, out_wav):
    q = urllib.request.Request(
        f"{VOICEVOX_URL}/audio_query?" + urllib.parse.urlencode({"text": text, "speaker": SPEAKER_ID}),
        method="POST",
    )
    with urllib.request.urlopen(q, timeout=60) as r:
        query = json.loads(r.read().decode("utf-8"))
    query["speedScale"] = SPEED_SCALE
    query["volumeScale"] = 1.05
    query["prePhonemeLength"] = 0.08
    query["postPhonemeLength"] = 0.10
    s = urllib.request.Request(
        f"{VOICEVOX_URL}/synthesis?" + urllib.parse.urlencode({"speaker": SPEAKER_ID}),
        data=json.dumps(query).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(s, timeout=180) as r:
        data = r.read()
    with open(out_wav, "wb") as f:
        f.write(data)
    with wave.open(out_wav, "rb") as w:
        return w.getnframes() / float(w.getframerate()), query["kana"]


def srt_time(sec):
    ms = int(round(sec * 1000))
    return f"{ms // 3600000:02d}:{ms % 3600000 // 60000:02d}:{ms % 60000 // 1000:02d},{ms % 1000:03d}"


def main():
    for d in (LINES_DIR, os.path.dirname(TIMELINE_JSON)):
        os.makedirs(d, exist_ok=True)

    disp = parse_blocks(DISPLAY_TXT)
    with open(VOICEVOX_TXT, "w", encoding="utf-8") as f:
        f.write("# VOICEVOX読み上げ用（表示用テキストに読み補正を適用して自動生成）\n")
        for bid, t in disp:
            f.write(f"[{bid}]\n{to_voicevox(t)}\n")

    with urllib.request.urlopen(f"{VOICEVOX_URL}/version", timeout=5) as r:
        print("VOICEVOX Engine", r.read().decode().strip(), "/ blocks:", len(disp))

    records, pcm, params, cur, prev_ch = [], [], None, 0.30, None
    for i, (bid, text) in enumerate(disp, 1):
        ch = bid.split("_")[0]
        if prev_ch is not None:
            cur += GAP_BETWEEN_CHAPTERS_SEC if ch != prev_ch else GAP_BETWEEN_LINES_SEC
        prev_ch = ch
        out = os.path.join(LINES_DIR, f"{bid}.wav")
        dur, kana = synth(to_voicevox(text), out)
        print(f"[{i:02d}/{len(disp)}] {bid}: {dur:.2f}s")
        with wave.open(out, "rb") as w:
            params = params or w.getparams()
            sw, nc, sr = w.getsampwidth(), w.getnchannels(), w.getframerate()
            have = sum(len(c) for c in pcm) // (sw * nc)
            need = int(round(cur * sr))
            if need > have:
                pcm.append(b"\x00" * ((need - have) * sw * nc))
            pcm.append(w.readframes(w.getnframes()))
        st, en = round(cur, 3), round(cur + dur, 3)
        records.append({"id": bid, "chapter": ch, "start_sec": st, "end_sec": en,
                        "start_frame": int(round(st * FPS)), "end_frame": int(round(en * FPS)),
                        "text": text, "kana": kana})
        cur += dur

    total = round(cur + 1.20, 3)
    sw, nc, sr = params.sampwidth, params.nchannels, params.framerate
    have = sum(len(c) for c in pcm) // (sw * nc)
    end = int(round(total * sr))
    if end > have:
        pcm.append(b"\x00" * ((end - have) * sw * nc))
    with wave.open(FULL_WAV, "wb") as out:
        out.setparams(params)
        out.writeframes(b"".join(pcm))

    chapters = {}
    for r in records:
        c = chapters.setdefault(r["chapter"], {"start_frame": r["start_frame"], "end_frame": r["end_frame"]})
        c["end_frame"] = r["end_frame"]
    tl = {"project": "otter", "version": VER, "speaker": "青山龍星・ノーマル (13)",
          "fps": FPS, "total_sec": total, "total_frames": int(round(total * FPS)),
          
          "chapters": chapters, "lines": records}
    with open(TIMELINE_JSON, "w", encoding="utf-8") as f:
        json.dump(tl, f, ensure_ascii=False, indent=2)
    with open(SRT_OUT, "w", encoding="utf-8") as f:
        for i, r in enumerate(records, 1):
            f.write(f"{i}\n{srt_time(r['start_sec'])} --> {srt_time(r['end_sec'])}\n{r['text']}\n\n")
    print(f"DONE total {total:.2f}s")
    print(json.dumps({k: round((v['end_frame'] - v['start_frame']) / FPS, 1) for k, v in chapters.items()}))


if __name__ == "__main__":
    main()
