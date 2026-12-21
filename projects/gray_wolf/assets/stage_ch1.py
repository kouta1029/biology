"""
11_gray_wolf 第1章（P1: 0.0-40.0s）用の素材ステージング＆オリジナルSE/環境音生成
- 8本の重複なし実映像クリップを studio/public/gray_wolf_ch1/ へコピー
- VOICEVOX 全編WAVの先頭40秒を narration_ch1.wav として切り出し
- オリジナルUI通知SE・デバフSE・ツッコミSE・冬の森の風アンビエンス（-28dB用）を生成
"""

import math
import os
import random
import shutil
import struct
import wave

RAW_DIR = "projects/gray_wolf/raw"
NARR_FULL = "projects/gray_wolf/audio/narration_gray_wolf_full_v0_1.wav"
OUT_DIR = "studio/public/gray_wolf_ch1"
SFX_DIR = "studio/public/audio/sfx"
AMB_DIR = "studio/public/audio/ambience"

CLIPS = [
    "px_wolf_01",
    "px_wolf_06",
    "px_wolf_02",
    "nps_wolf_01",
    "px_wolf_07",
    "px_wolf_04",
    "nps_wolf_04",
    "nps_wolf_05",
    "px_wolf_03",
]

SR = 44100


def write_wav(path, samples, sr=SR):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        frames = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s))
            frames.extend(struct.pack("<h", int(v * 32767)))
        w.writeframes(bytes(frames))


def make_notify_sfx(path):
    dur = 0.22
    n = int(SR * dur)
    samples = []
    for i in range(n):
        t = i / SR
        freq = 880.0 if t < 0.07 else 1320.0
        env = math.exp(-t * 18.0)
        samples.append(0.45 * env * math.sin(2 * math.pi * freq * t))
    write_wav(path, samples)


def make_debuff_sfx(path):
    dur = 0.34
    n = int(SR * dur)
    samples = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        freq = 440.0 - 240.0 * (t / dur)
        phase += 2 * math.pi * freq / SR
        env = math.exp(-t * 8.0)
        samples.append(0.48 * env * math.sin(phase))
    write_wav(path, samples)


def make_tsukkomi_sfx(path):
    dur = 0.14
    n = int(SR * dur)
    samples = []
    rng = random.Random(42)
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 28.0)
        tone = math.sin(2 * math.pi * (520.0 - 220.0 * t / dur) * t)
        snap = (rng.random() * 2 - 1) * math.exp(-t * 55.0)
        samples.append(0.65 * env * (0.65 * tone + 0.35 * snap))
    write_wav(path, samples)


def make_wind_ambience(path, dur=42.0):
    n = int(SR * dur)
    rng = random.Random(7)
    lp1, lp2 = 0.0, 0.0
    samples = []
    for i in range(n):
        t = i / SR
        w = rng.random() * 2 - 1
        lp1 += 0.015 * (w - lp1)
        lp2 += 0.008 * (lp1 - lp2)
        swell = 0.65 + 0.35 * math.sin(2 * math.pi * t / 9.5)
        samples.append(0.55 * swell * lp2)
    write_wav(path, samples)


def trim_wav(src, dst, max_sec=40.0):
    with wave.open(src, "rb") as r:
        params = r.getparams()
        frames_to_read = min(r.getnframes(), int(round(max_sec * r.getframerate())))
        data = r.readframes(frames_to_read)
    with wave.open(dst, "wb") as w:
        w.setparams(params)
        w.writeframes(data)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for cid in CLIPS:
        src = os.path.join(RAW_DIR, f"{cid}.mp4")
        dst = os.path.join(OUT_DIR, f"{cid}.mp4")
        if os.path.exists(src) and not os.path.exists(dst):
            shutil.copy2(src, dst)
            print("COPIED", cid)
        elif os.path.exists(dst):
            print("EXISTS", cid)
        else:
            print("MISSING", src)

    trim_wav(NARR_FULL, os.path.join(OUT_DIR, "narration_ch1.wav"), 40.0)
    print("TRIMMED narration_ch1.wav")

    make_notify_sfx(os.path.join(SFX_DIR, "hud_notify.wav"))
    make_debuff_sfx(os.path.join(SFX_DIR, "hud_debuff.wav"))
    make_tsukkomi_sfx(os.path.join(SFX_DIR, "sfx_tsukkomi.wav"))
    make_wind_ambience(os.path.join(AMB_DIR, "winter_wind_snow_loop.wav"), 42.0)
    print("GENERATED original SFX & winter wind ambience")


if __name__ == "__main__":
    main()
