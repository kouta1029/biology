"""
VOICEVOX ナレーション生成（ブロックごとwav＋連結wav＋タイムラインJSON/SRT）
プロジェクト: 生態アーカイブ 11_gray_wolf（タイリクオオカミ）
話者: 玄野武宏・ノーマル（/speakers から名前で解決。見つからなければ id=11）
前提: VOICEVOXエンジンが http://127.0.0.1:50021 で起動済み
実行: python projects/gray_wolf/audio/generate_voicevox.py [v0_1]
"""

import json
import os
import re
import sys
import urllib.parse
import urllib.request
import wave

VOICEVOX_URL = "http://127.0.0.1:50021"
SPEAKER_NAME = "玄野武宏"
STYLE_NAME = "ノーマル"
FALLBACK_SPEAKER_ID = 11
SPEED_SCALE = 0.96
TSUKKOMI_SPEAKER_ID = 40  # 玄野武宏・ツンギレ
TSUKKOMI_SPEED_SCALE = 1.05
TSUKKOMI_PITCH_SCALE = 0.02
TSUKKOMI_PAUSE_SEC = 0.45
FPS = 30
GAP_BETWEEN_LINES_SEC = 0.42
GAP_BETWEEN_CHAPTERS_SEC = 1.05
TSUKKOMI_AFTER_GAP_SEC = 0.58  # オチ・ツッコミ後の「笑い待ち」余白（0.4〜0.6秒）
TURN_PAUSE_SEC = 0.72          # クイズ正解発表（B32等）のタメ
TURN_WORDS = ("だが", "ところが", "ただし", "しかし", "では、")
TURN_BLOCKS = {"B09", "B14", "B26", "B31", "B32", "B35"}

# 6部構成: ①導入 ②単体性能 ③前倒し対決(ヒグマ/バイソン) ④スキル(持久・家族) ⑤カスケード/天敵 ⑥判定
CHAPTERS = [
    ("P1", 1, 4),
    ("P2", 5, 8),
    ("P3", 9, 18),
    ("P4", 19, 25),
    ("P5", 26, 34),
    ("P6", 35, 40),
]

BASE = "projects/gray_wolf"
VER = sys.argv[1] if len(sys.argv) > 1 else "v0_1"
DISPLAY_TXT = f"{BASE}/script/narration_{VER}_display.txt"
VOICEVOX_TXT = f"{BASE}/script/narration_{VER}_voicevox.txt"
LINES_DIR = f"{BASE}/audio/lines"
FULL_WAV = f"{BASE}/audio/narration_gray_wolf_full_{VER}.wav"
TIMELINE_JSON = f"{BASE}/timeline/timeline_{VER}.json"
SRT_OUT = f"{BASE}/timeline/subtitles_{VER}.srt"


def parse_blocks(path):
    blocks, cur_id, cur = [], None, []
    with open(path, encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            m = re.match(r"^\[(B\d\d)\]$", line)
            if m:
                if cur_id:
                    blocks.append((cur_id, "".join(cur)))
                cur_id, cur = m.group(1), []
            else:
                cur.append(line)
    if cur_id:
        blocks.append((cur_id, "".join(cur)))
    return blocks


def chapter_of(bid):
    n = int(bid[1:])
    for name, a, b in CHAPTERS:
        if a <= n <= b:
            return name
    return "P?"


def get_json(path, method="GET", data=None):
    req = urllib.request.Request(
        f"{VOICEVOX_URL}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json"} if data else {},
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        return r.read()


def resolve_speaker():
    try:
        for sp in json.loads(get_json("/speakers").decode("utf-8")):
            if sp.get("name") == SPEAKER_NAME:
                for st in sp.get("styles", []):
                    if st.get("name") == STYLE_NAME:
                        return st["id"]
    except Exception as e:  # noqa: BLE001
        print("speakers lookup failed:", e)
    return FALLBACK_SPEAKER_ID


def synth_part(text, speaker, speed_scale=SPEED_SCALE, pitch_scale=0.0):
    query = json.loads(
        get_json("/audio_query?" + urllib.parse.urlencode({"text": text, "speaker": speaker}), method="POST").decode("utf-8")
    )
    query["speedScale"] = speed_scale
    query["pitchScale"] = pitch_scale
    query["volumeScale"] = 1.05
    query["prePhonemeLength"] = 0.08
    query["postPhonemeLength"] = 0.10
    data = get_json("/synthesis?" + urllib.parse.urlencode({"speaker": speaker}), method="POST", data=json.dumps(query).encode("utf-8"))
    return data, query["kana"]


def synth_block(vtext, out_wav, speaker):
    parts = [p.strip() for p in vtext.split("｜") if p.strip()]
    if len(parts) == 1:
        data, kana = synth_part(parts[0], speaker)
        with open(out_wav, "wb") as f:
            f.write(data)
        with wave.open(out_wav, "rb") as w:
            return w.getnframes() / float(w.getframerate()), kana, []

    import io

    combined_pcm = []
    params = None
    kanas = []
    tsukkomi_offsets = []
    cur_sec = 0.0
    for idx, p in enumerate(parts):
        is_tsukkomi = idx > 0
        if is_tsukkomi:
            sw, nc, sr = params.sampwidth, params.nchannels, params.framerate
            pause_frames = int(round(TSUKKOMI_PAUSE_SEC * sr))
            combined_pcm.append(b"\x00" * (pause_frames * sw * nc))
            cur_sec += TSUKKOMI_PAUSE_SEC
            tsukkomi_offsets.append(round(cur_sec, 3))
        data, k = synth_part(
            p,
            TSUKKOMI_SPEAKER_ID if is_tsukkomi else speaker,
            speed_scale=TSUKKOMI_SPEED_SCALE if is_tsukkomi else SPEED_SCALE,
            pitch_scale=TSUKKOMI_PITCH_SCALE if is_tsukkomi else 0.0,
        )
        kanas.append(k)
        with wave.open(io.BytesIO(data), "rb") as w:
            params = params or w.getparams()
            combined_pcm.append(w.readframes(w.getnframes()))
            cur_sec += w.getnframes() / float(w.getframerate())

    with wave.open(out_wav, "wb") as out:
        out.setparams(params)
        out.writeframes(b"".join(combined_pcm))
    return cur_sec, " / ".join(kanas), tsukkomi_offsets


def srt_time(sec):
    ms = int(round(sec * 1000))
    return f"{ms // 3600000:02d}:{ms % 3600000 // 60000:02d}:{ms % 60000 // 1000:02d},{ms % 1000:03d}"


def split_sentences(text):
    clean = text.replace("｜", "")
    parts = [p for p in re.split(r"(?<=[。？！])", clean) if p.strip()]
    return parts or [clean]


def main():
    disp = parse_blocks(DISPLAY_TXT)
    vv = dict(parse_blocks(VOICEVOX_TXT))
    missing = [b for b, _ in disp if b not in vv]
    if missing or len(vv) != len(disp):
        sys.exit(f"display/voicevox のブロックが一致しません: {missing}")
    for d in (LINES_DIR, os.path.dirname(TIMELINE_JSON)):
        os.makedirs(d, exist_ok=True)

    print("VOICEVOX Engine", get_json("/version").decode().strip(), "/ blocks:", len(disp))
    speaker = resolve_speaker()
    print("speaker id:", speaker)

    records, pcm, params, cur, prev_ch, prev_had_ts = [], [], None, 0.30, None, False
    for i, (bid, text) in enumerate(disp, 1):
        ch = chapter_of(bid)
        vtext = vv[bid]
        if prev_ch is not None:
            base_gap = GAP_BETWEEN_CHAPTERS_SEC if ch != prev_ch else GAP_BETWEEN_LINES_SEC
            if prev_had_ts:
                base_gap = max(base_gap, TSUKKOMI_AFTER_GAP_SEC)
            cur += base_gap
            if bid in TURN_BLOCKS or vtext.startswith(TURN_WORDS):
                cur += max(0.0, TURN_PAUSE_SEC - base_gap) if ch == prev_ch else 0
        prev_ch = ch
        out = os.path.join(LINES_DIR, f"{bid}.wav")
        dur, kana, tsukkomi_offsets = synth_block(vtext, out, speaker)
        prev_had_ts = len(tsukkomi_offsets) > 0
        print(f"[{i:02d}/{len(disp)}] {bid}: {dur:.2f}s" + (f" (tsukkomi@{tsukkomi_offsets})" if tsukkomi_offsets else ""))
        with wave.open(out, "rb") as w:
            params = params or w.getparams()
            sw, nc, sr = w.getsampwidth(), w.getnchannels(), w.getframerate()
            have = sum(len(c) for c in pcm) // (sw * nc)
            need = int(round(cur * sr))
            if need > have:
                pcm.append(b"\x00" * ((need - have) * sw * nc))
            pcm.append(w.readframes(w.getnframes()))
        st, en = round(cur, 3), round(cur + dur, 3)
        records.append(
            {
                "id": bid,
                "chapter": ch,
                "start_sec": st,
                "end_sec": en,
                "start_frame": int(round(st * FPS)),
                "end_frame": int(round(en * FPS)),
                "duration_sec": round(dur, 3),
                "text": text.replace("｜", ""),
                "voicevox_text": vtext,
                "kana": kana,
                "tsukkomi_sec": [round(st + off, 3) for off in tsukkomi_offsets],
            }
        )
        cur += dur

    total = round(cur + 4.50, 3)  # ミッドロール広告境界8:00に対し余裕を持たせて8:04前後へ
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
    tl = {
        "project": "gray_wolf",
        "version": VER,
        "speaker": f"{SPEAKER_NAME}・{STYLE_NAME} ({speaker})",
        "speed_scale": SPEED_SCALE,
        "fps": FPS,
        "total_sec": total,
        "total_frames": int(round(total * FPS)),
        "chapters": chapters,
        "lines": records,
    }
    with open(TIMELINE_JSON, "w", encoding="utf-8") as f:
        json.dump(tl, f, ensure_ascii=False, indent=2)

    n = 0
    with open(SRT_OUT, "w", encoding="utf-8") as f:
        for r in records:
            sents = split_sentences(r["text"])
            total_chars = sum(len(s) for s in sents)
            t = r["start_sec"]
            for s in sents:
                d = (r["end_sec"] - r["start_sec"]) * len(s) / total_chars
                n += 1
                f.write(f"{n}\n{srt_time(t)} --> {srt_time(t + d)}\n{s}\n\n")
                t += d
    print(f"DONE total {total:.2f}s ({total/60:.2f} min)")
    print(json.dumps({k: round((v["end_frame"] - v["start_frame"]) / FPS, 1) for k, v in chapters.items()}))


if __name__ == "__main__":
    main()
