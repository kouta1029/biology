"""
VOICEVOX 自動ナレーション生成＆完全同期タイムライン（JSON / SRT）ビルダー
プロジェクト: 生態アーカイブ 第5作（convergent / 30分超完全版）
話者: 青山龍星・ノーマル (speaker_id=13, speedScale=0.92)
※ 既存WAVキャッシュ対応（途中中断しても再開可能）
"""

import json
import os
import re
import urllib.parse
import urllib.request
import wave

VOICEVOX_URL = "http://127.0.0.1:50021"
SPEAKER_ID = 13
SPEED_SCALE = 0.92
FPS = 30
GAP_BETWEEN_LINES_SEC = 0.55
GAP_BETWEEN_CHAPTERS_SEC = 1.60

VOICEVOX_TXT = "projects/convergent/script/narration_v1_voicevox.txt"
DISPLAY_TXT = "projects/convergent/script/subtitles_v1_display.txt"
LINES_DIR = "projects/convergent/audio/lines"
FULL_WAV = "projects/convergent/audio/narration_convergent_full.wav"
TIMELINE_JSON = "projects/convergent/timeline/timeline_v1.json"
STUDIO_JSON = "studio/src/data/convergentTimeline.json"
SRT_OUT = "projects/convergent/timeline/subtitles_v1.srt"


def parse_blocks(path: str) -> list[tuple[str, str]]:
    blocks = []
    cur_id = None
    cur_lines = []
    with open(path, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            m = re.match(r"^\[(C\d+_L\d+)\]$", line)
            if m:
                if cur_id:
                    blocks.append((cur_id, "".join(cur_lines)))
                cur_id = m.group(1)
                cur_lines = []
            else:
                cur_lines.append(line)
        if cur_id:
            blocks.append((cur_id, "".join(cur_lines)))
    return blocks


def synth_voicevox(text: str, out_wav: str) -> float:
    if os.path.exists(out_wav) and os.path.getsize(out_wav) > 4096:
        with wave.open(out_wav, "rb") as w:
            return w.getnframes() / float(w.getframerate())

    q_url = f"{VOICEVOX_URL}/audio_query?" + urllib.parse.urlencode(
        {"text": text, "speaker": SPEAKER_ID}
    )
    req = urllib.request.Request(q_url, method="POST")
    with urllib.request.urlopen(req, timeout=45) as resp:
        query = json.loads(resp.read().decode("utf-8"))

    query["speedScale"] = SPEED_SCALE
    query["volumeScale"] = 1.05
    query["prePhonemeLength"] = 0.08
    query["postPhonemeLength"] = 0.12

    s_url = f"{VOICEVOX_URL}/synthesis?" + urllib.parse.urlencode({"speaker": SPEAKER_ID})
    s_req = urllib.request.Request(
        s_url,
        data=json.dumps(query).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(s_req, timeout=90) as resp:
        wav_bytes = resp.read()
    with open(out_wav, "wb") as wf:
        wf.write(wav_bytes)

    with wave.open(out_wav, "rb") as w:
        return w.getnframes() / float(w.getframerate())


def fmt_srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h = ms // 3600000
    m = (ms % 3600000) // 60000
    s = (ms % 60000) // 1000
    r = ms % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{r:03d}"


def main():
    os.makedirs(LINES_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(TIMELINE_JSON), exist_ok=True)
    os.makedirs(os.path.dirname(STUDIO_JSON), exist_ok=True)

    vv_blocks = parse_blocks(VOICEVOX_TXT)
    disp_map = dict(parse_blocks(DISPLAY_TXT))
    assert len(vv_blocks) == len(disp_map), "Block count mismatch!"

    print(f"Loaded {len(vv_blocks)} narration blocks. Checking VOICEVOX engine...", flush=True)
    with urllib.request.urlopen(f"{VOICEVOX_URL}/version", timeout=5) as r:
        print("VOICEVOX Engine version:", r.read().decode("utf-8").strip(), flush=True)

    line_records = []
    pcm_chunks = []
    wav_params = None
    cur_sec = 0.40
    prev_ch = None

    for idx, (bid, vv_text) in enumerate(vv_blocks, 1):
        ch = bid.split("_")[0]
        if prev_ch is not None:
            cur_sec += GAP_BETWEEN_CHAPTERS_SEC if ch != prev_ch else GAP_BETWEEN_LINES_SEC
        prev_ch = ch

        out_wav = os.path.join(LINES_DIR, f"{bid}.wav")
        dur = synth_voicevox(vv_text, out_wav)
        if idx % 10 == 0 or idx == 1 or idx == len(vv_blocks):
            print(f"  [{idx:03d}/{len(vv_blocks)}] {bid}: {dur:.2f}s (cum {cur_sec + dur:.1f}s)", flush=True)

        with wave.open(out_wav, "rb") as w:
            if wav_params is None:
                wav_params = w.getparams()
            sr = w.getframerate()
            sw = w.getsampwidth()
            nc = w.getnchannels()
            cur_samples = sum(len(c) for c in pcm_chunks) // (sw * nc)
            target_samples = int(round(cur_sec * sr))
            if target_samples > cur_samples:
                pcm_chunks.append(b"\x00" * ((target_samples - cur_samples) * sw * nc))
            pcm_chunks.append(w.readframes(w.getnframes()))

        start_sec = round(cur_sec, 3)
        end_sec = round(cur_sec + dur, 3)
        line_records.append(
            {
                "id": bid,
                "chapter": ch,
                "start_sec": start_sec,
                "end_sec": end_sec,
                "start_frame": int(round(start_sec * FPS)),
                "end_frame": int(round(end_sec * FPS)),
                "text": disp_map[bid],
            }
        )
        cur_sec += dur

    total_sec = round(cur_sec + 1.80, 3)
    total_frames = int(round(total_sec * FPS))
    sr = wav_params.framerate
    sw = wav_params.sampwidth
    nc = wav_params.nchannels
    cur_samples = sum(len(c) for c in pcm_chunks) // (sw * nc)
    end_samples = int(round(total_sec * sr))
    if end_samples > cur_samples:
        pcm_chunks.append(b"\x00" * ((end_samples - cur_samples) * sw * nc))

    with wave.open(FULL_WAV, "wb") as out:
        out.setparams(wav_params)
        out.writeframes(b"".join(pcm_chunks))

    chapters = {}
    for rec in line_records:
        ch = rec["chapter"]
        if ch not in chapters:
            chapters[ch] = {"start_frame": rec["start_frame"], "end_frame": rec["end_frame"]}
        else:
            chapters[ch]["end_frame"] = rec["end_frame"]

    timeline = {
        "project": "convergent",
        "fps": FPS,
        "total_sec": total_sec,
        "total_frames": total_frames,
        "chapters": chapters,
        "lines": line_records,
    }
    for path in (TIMELINE_JSON, STUDIO_JSON):
        with open(path, "w", encoding="utf-8") as f:
            json.dump(timeline, f, ensure_ascii=False, indent=2)

    srt_lines = []
    for i, rec in enumerate(line_records, 1):
        srt_lines.append(f"{i}")
        srt_lines.append(f"{fmt_srt_time(rec['start_sec'])} --> {fmt_srt_time(rec['end_sec'])}")
        srt_lines.append(rec["text"])
        srt_lines.append("")
    with open(SRT_OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(srt_lines))

    mins = int(total_sec // 60)
    secs = total_sec % 60
    print(f"\nDONE! Total: {total_sec:.2f}s ({mins}m {secs:05.2f}s / {total_frames} frames @ {FPS}fps)", flush=True)
    print("Chapters:", json.dumps(chapters), flush=True)


if __name__ == "__main__":
    main()
