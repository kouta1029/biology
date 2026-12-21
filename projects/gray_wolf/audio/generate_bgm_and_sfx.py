"""
11_gray_wolf 用オリジナル3幕BGM＋不足SE＋環境音生成（100%自作・追加0円・著作権リスク0）
出力先:
  studio/public/audio/bgm/gw_act1.wav   (導入・単体評価: 控えめな低域パルス＋ミステリー)
  studio/public/audio/bgm/gw_act2.wav   (対決・連携・持久戦: 駆動感のあるタクティカル・ビート)
  studio/public/audio/bgm/gw_act3.wav   (カスケード・天敵・結論: 広がりのあるアンビエント＋解決感)
  studio/public/audio/sfx/hud_buff.wav
  studio/public/audio/sfx/hit_impact.wav
  studio/public/audio/ambience/winter_wind_snow_loop.wav
"""

import math
import os
import random
import struct
import wave

SR = 22050  # BGM・環境音は軽量かつ十分な22.05kHzモノラル
SFX_SR = 44100


def write_wav(path, samples, sr):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        buf = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s))
            buf.extend(struct.pack("<h", int(v * 32767)))
        w.writeframes(bytes(buf))


def make_bgm_act1(path, dur=95.0):
    """P1-P2: 低域ドローン＋静かなパルス（導入の緊張感）"""
    n = int(SR * dur)
    samples = []
    # D minor pentatonic bass notes (D2, F2, G2, A2)
    notes = [73.42, 73.42, 87.31, 98.00, 110.00, 98.00, 87.31, 65.41]
    for i in range(n):
        t = i / SR
        idx = int(t / 2.5) % len(notes)
        f = notes[idx]
        beat = (t % 0.625) / 0.625
        pulse = math.exp(-beat * 5.0)
        bass = 0.28 * pulse * math.sin(2 * math.pi * f * t)
        pad = 0.12 * (math.sin(2 * math.pi * f * 2 * t) + 0.5 * math.sin(2 * math.pi * f * 3 * t))
        pad_env = 0.6 + 0.4 * math.sin(2 * math.pi * t / 10.0)
        samples.append(0.55 * (bass + pad * pad_env))
    write_wav(path, samples, SR)


def make_bgm_act2(path, dur=210.0):
    """P3-P4: 群れ連携・対決の駆動感（リズミカルなシンセパルス＋低域）"""
    n = int(SR * dur)
    samples = []
    notes = [82.41, 82.41, 98.00, 82.41, 110.00, 98.00, 73.42, 98.00]
    for i in range(n):
        t = i / SR
        bar_t = t % 0.5
        kick_env = math.exp(-bar_t * 14.0)
        kick = 0.30 * kick_env * math.sin(2 * math.pi * (55.0 + 45.0 * math.exp(-bar_t * 25.0)) * bar_t)
        idx = int(t / 1.0) % len(notes)
        f = notes[idx]
        arp_t = t % 0.25
        arp_env = math.exp(-arp_t * 10.0)
        arp = 0.14 * arp_env * math.sin(2 * math.pi * f * 2 * t)
        pad = 0.08 * math.sin(2 * math.pi * f * t)
        samples.append(0.58 * (kick + arp + pad))
    write_wav(path, samples, SR)


def make_bgm_act3(path, dur=195.0):
    """P5-P6: 広がりのあるコード感＋穏やかな脈動（カスケード・結論）"""
    n = int(SR * dur)
    samples = []
    chords = [
        (110.00, 164.81, 220.00),  # Am
        (87.31, 130.81, 174.61),   # F
        (98.00, 146.83, 196.00),   # G
        (130.81, 196.00, 261.63),  # C
    ]
    for i in range(n):
        t = i / SR
        f1, f2, f3 = chords[int(t / 4.0) % len(chords)]
        env = 0.72 + 0.28 * math.sin(2 * math.pi * t / 4.0 - math.pi / 2)
        pad = 0.14 * (
            math.sin(2 * math.pi * f1 * t)
            + 0.7 * math.sin(2 * math.pi * f2 * t)
            + 0.5 * math.sin(2 * math.pi * f3 * t)
        )
        pulse = 0.09 * math.exp(-(t % 1.0) * 6.0) * math.sin(2 * math.pi * f1 * 0.5 * t)
        samples.append(0.60 * (pad * env + pulse))
    write_wav(path, samples, SR)


def make_buff_sfx(path):
    dur = 0.28
    n = int(SFX_SR * dur)
    samples = []
    for i in range(n):
        t = i / SFX_SR
        freq = 523.25 if t < 0.08 else (659.25 if t < 0.16 else 783.99)
        env = math.exp(-t * 10.0)
        samples.append(0.42 * env * math.sin(2 * math.pi * freq * t))
    write_wav(path, samples, SFX_SR)


def make_impact_sfx(path):
    dur = 0.45
    n = int(SFX_SR * dur)
    samples = []
    rng = random.Random(99)
    for i in range(n):
        t = i / SFX_SR
        env = math.exp(-t * 7.5)
        sub = math.sin(2 * math.pi * (85.0 - 40.0 * t / dur) * t)
        noise = (rng.random() * 2 - 1) * math.exp(-t * 24.0)
        samples.append(0.68 * env * (0.75 * sub + 0.25 * noise))
    write_wav(path, samples, SFX_SR)


def make_wind_ambience(path, dur=60.0):
    n = int(SR * dur)
    rng = random.Random(7)
    lp1, lp2 = 0.0, 0.0
    samples = []
    for i in range(n):
        t = i / SR
        w = rng.random() * 2 - 1
        lp1 += 0.02 * (w - lp1)
        lp2 += 0.01 * (lp1 - lp2)
        swell = 0.65 + 0.35 * math.sin(2 * math.pi * t / 10.0)
        samples.append(0.62 * swell * lp2)
    write_wav(path, samples, SR)


def main():
    make_bgm_act1("studio/public/audio/bgm/gw_act1.wav", 95.0)
    make_bgm_act2("studio/public/audio/bgm/gw_act2.wav", 210.0)
    make_bgm_act3("studio/public/audio/bgm/gw_act3.wav", 195.0)
    make_buff_sfx("studio/public/audio/sfx/hud_buff.wav")
    make_impact_sfx("studio/public/audio/sfx/hit_impact.wav")
    make_wind_ambience("studio/public/audio/ambience/winter_wind_snow_loop.wav", 60.0)
    print("GENERATED 3-act original BGM, buff/impact SFX, and wind ambience")


if __name__ == "__main__":
    main()
