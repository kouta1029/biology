"""
11_gray_wolf 第1章（B01-B04）の B02（ツッコミ抑揚・話速UP）と B04（カギ括弧削除）のみ VOICEVOX で再生成し、
studio/public/gray_wolf_ch1/narration_ch1.wav を即座に再構築する
"""

import json
import os
import wave
import sys

sys.path.insert(0, os.path.abspath("projects/gray_wolf/audio"))
import generate_voicevox as gv

def main():
    disp = dict(gv.parse_blocks(gv.DISPLAY_TXT))
    vv = dict(gv.parse_blocks(gv.VOICEVOX_TXT))
    speaker = gv.resolve_speaker()
    print("Speaker id:", speaker)

    for bid in ("B02", "B04"):
        out = os.path.join(gv.LINES_DIR, f"{bid}.wav")
        dur, kana, ts = gv.synth_block(vv[bid], out, speaker)
        print(f"REGEN {bid}: {dur:.2f}s ts={ts}")

    # B01-B04 を 0.30s 開始 / 0.42s 間隔で連結して narration_ch1.wav を書き出し
    pcm, params, cur = [], None, 0.30
    for i, bid in enumerate(("B01", "B02", "B03", "B04")):
        if i > 0:
            cur += gv.GAP_BETWEEN_LINES_SEC
        path = os.path.join(gv.LINES_DIR, f"{bid}.wav")
        with wave.open(path, "rb") as w:
            params = params or w.getparams()
            sw, nc, sr = w.getsampwidth(), w.getnchannels(), w.getframerate()
            have = sum(len(c) for c in pcm) // (sw * nc)
            need = int(round(cur * sr))
            if need > have:
                pcm.append(b"\x00" * ((need - have) * sw * nc))
            frames = w.readframes(w.getnframes())
            pcm.append(frames)
            dur = w.getnframes() / float(sr)
            print(f"  {bid}: {cur:.2f}s - {cur + dur:.2f}s ({dur:.2f}s)")
            cur += dur

    total_frames = int(round(40.0 * params.framerate))
    sw, nc = params.sampwidth, params.nchannels
    have = sum(len(c) for c in pcm) // (sw * nc)
    if total_frames > have:
        pcm.append(b"\x00" * ((total_frames - have) * sw * nc))

    dst = "studio/public/gray_wolf_ch1/narration_ch1.wav"
    with wave.open(dst, "wb") as out:
        out.setparams(params)
        out.writeframes(b"".join(pcm)[: total_frames * sw * nc])
    print("WROTE", dst)

if __name__ == "__main__":
    main()
