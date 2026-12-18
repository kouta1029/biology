#!/usr/bin/env python3
"""
ツッコミ用の効果音 sfx_tsukkomi.wav を作る（オリジナル。市販ゲーム・番組の音は使わない／似せない）。
- 「ペシッ」と短く鳴る2打：ノイズの破裂音（叩く音）＋下がっていく短い音程（約1.3kHz→0.7kHz）
- 48kHz・モノラル・0.24秒。音量は既存の小さい UI 効果音（sfx_ui_pop 等: 平均 -33dB 前後）より少し前に出る程度
  （平均 約 -27dB、ピーク 約 -16dB）。コンポジション側で vol 0.6 前後で使う
- 乱数は固定シードなので、何度作っても同じ音になる
実行（リポジトリ直下）: python scripts/audio/make_sfx_tsukkomi.py
出力: studio/public/audio/sfx_tsukkomi.wav（git 管理外。作り直せる）
"""
import math
import random
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "studio" / "public" / "audio" / "sfx_tsukkomi.wav"
SR = 48000
DUR = 0.24
PEAK = 0.16  # 約 -16 dBFS


def hit(t: float, t0: float, gain: float, f_start: float, f_end: float, rnd: random.Random, lp_state: list) -> float:
    dt = t - t0
    if dt < 0:
        return 0.0
    # 叩く音：ごく短いノイズを1次ローパスで少し丸める
    noise = rnd.uniform(-1.0, 1.0) * math.exp(-dt / 0.012)
    lp_state[0] += 0.35 * (noise - lp_state[0])
    # 音程：短く下がる
    k = min(dt / 0.09, 1.0)
    f = f_start + (f_end - f_start) * k
    lp_state[1] += 2 * math.pi * f / SR
    tone = math.sin(lp_state[1]) * math.exp(-dt / 0.045)
    attack = min(dt / 0.002, 1.0)
    return gain * attack * (0.55 * lp_state[0] + 0.75 * tone)


def main() -> None:
    rnd = random.Random(20261218)
    n = int(SR * DUR)
    s1, s2 = [0.0, 0.0], [0.0, 0.0]
    raw = []
    for i in range(n):
        t = i / SR
        v = hit(t, 0.000, 1.00, 1300.0, 760.0, rnd, s1) + hit(t, 0.075, 0.70, 1550.0, 900.0, rnd, s2)
        fade = min(1.0, (DUR - t) / 0.03)  # 終わりのクリック防止
        raw.append(v * fade)
    m = max(abs(x) for x in raw) or 1.0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(b"".join(struct.pack("<h", int(x / m * PEAK * 32767)) for x in raw))
    print(OUT, f"{DUR:.2f}s")


if __name__ == "__main__":
    main()
