"""本作専用の音素材を自作する（外部素材なし＝権利フリー）
- BGM: ピアノ風の減衰音＋弦パッド（小編成・静かな調査ドキュメンタリー調）。既存回のパッドBGMとは別の編成
- 環境音: 川のせせらぎ（ピンクノイズ帯域）、波（ブラウンノイズ＋ゆっくりしたうねり）
- マイクロSE: カード/カウンター確定音、ピン音、紙の音
出力: studio/public/audio/otter_*.wav（48kHz）
"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "studio/public/audio"
SR = 48000
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 620.0
rng = np.random.default_rng(7)


def write(path, x):
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2 if x.ndim == 2 else 1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def piano(freq, dur, vel=0.5):
    t = np.arange(int(dur * SR)) / SR
    env = np.exp(-t * 2.2) * (1 - np.exp(-t * 400))
    x = sum(a * np.sin(2 * np.pi * freq * k * t) * np.exp(-t * k * 0.6) for k, a in [(1, 1), (2, 0.35), (3, 0.12), (4, 0.05)])
    return vel * env * x


def pad(freqs, dur):
    t = np.arange(int(dur * SR)) / SR
    x = np.zeros_like(t)
    for f in freqs:
        for det in (-0.12, 0.0, 0.11):
            ph = rng.uniform(0, 2 * np.pi)
            ff = f * 2 ** (det / 12)
            x += sum((1 / k) * np.sin(2 * np.pi * ff * k * t + ph) for k in (1, 2, 3))
    att = np.minimum(1, t / 2.5)
    rel = np.minimum(1, (dur - t) / 2.5)
    return x * att * rel / (len(freqs) * 3 * 2)


def bgm():
    n = int(DUR * SR)
    L = np.zeros(n)
    R = np.zeros(n)
    # i - VI - III - VII（Am F C G）を基本に、章ごとに少しずつ変える 8小節ループ、BPM 66
    prog = [
        (57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62]),
        (57, [57, 60, 64]), (50, [50, 53, 57]), (52, [52, 56, 59]), (57, [57, 60, 64]),
    ]
    bar = 60 / 66 * 4
    melody_pat = [0, 2, 1, 2, 0, 2, 1, 3]
    t0, i = 0.0, 0
    while t0 < DUR:
        root, chord = prog[i % len(prog)]
        s = int(t0 * SR)
        p = pad([midi(c - 12) for c in chord], bar + 2.5)
        e = min(n, s + len(p))
        L[s:e] += p[: e - s] * 0.9
        R[s:e] += p[: e - s] * 1.0
        # ピアノ：1小節に4音のアルペジオ（たまに休む）
        for b in range(4):
            if (i + b) % 7 == 6:
                continue
            note = chord[melody_pat[(i + b) % 8] % 3] + 12
            ts = t0 + b * bar / 4 + rng.uniform(-0.01, 0.01)
            pn = piano(midi(note), 3.2, 0.32 + 0.08 * rng.random())
            ss = max(0, int(ts * SR))
            if ss >= n:
                continue
            ee = min(n, ss + len(pn))
            pan = 0.35 + 0.3 * rng.random()
            L[ss:ee] += pn[: ee - ss] * (1 - pan)
            R[ss:ee] += pn[: ee - ss] * pan
        # 低音
        bs = piano(midi(root - 24), 4.0, 0.35)
        ee = min(n, s + len(bs))
        L[s:ee] += bs[: ee - s] * 0.5
        R[s:ee] += bs[: ee - s] * 0.5
        t0 += bar
        i += 1
    x = np.stack([L, R], 1)
    fade = np.minimum(1, np.minimum(np.arange(n) / (4 * SR), (n - np.arange(n)) / (6 * SR)))
    x *= fade[:, None]
    x /= np.max(np.abs(x)) + 1e-9
    return x * 0.6


def tone(f, dur, decay):
    t = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * f * t) * np.exp(-t * decay) * (1 - np.exp(-t * 800))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    raw = OUT / "otter_bgm_dry.wav"
    write(raw, bgm())
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(raw), "-af",
                    "lowpass=f=6500,aecho=0.8:0.6:90|170:0.25|0.18,volume=0.9", "-ar", "48000",
                    str(OUT / "otter_bgm.wav")], check=True)
    raw.unlink()
    # 川（ピンクノイズを帯域制限＋ゆらぎ）
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
                    f"anoisesrc=c=pink:r=48000:a=0.5:d=120", "-af",
                    "highpass=f=300,lowpass=f=5000,tremolo=f=0.7:d=0.25,volume=0.5,afade=t=in:d=2,afade=t=out:st=117:d=3",
                    "-ac", "2", str(OUT / "otter_amb_river.wav")], check=True)
    # 波（ブラウンノイズ＋ゆっくりしたうねり）
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
                    f"anoisesrc=c=brown:r=48000:a=0.7:d=120", "-af",
                    "lowpass=f=1800,tremolo=f=0.12:d=0.7,volume=0.6,afade=t=in:d=3,afade=t=out:st=116:d=4",
                    "-ac", "2", str(OUT / "otter_amb_waves.wav")], check=True)
    # SE
    write(OUT / "otter_se_tick.wav", 0.35 * tone(1320, 0.25, 30))
    write(OUT / "otter_se_pin.wav", 0.3 * (tone(880, 0.6, 7) + 0.5 * tone(1760, 0.6, 9)))
    noise = rng.standard_normal(int(0.35 * SR))
    env = np.exp(-np.arange(len(noise)) / SR * 12)
    paper = np.convolve(noise * env, np.ones(6) / 6, mode="same") * 0.25
    write(OUT / "otter_se_paper.wav", paper)
    print("ok")


if __name__ == "__main__":
    main()
