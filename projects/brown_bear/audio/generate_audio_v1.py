#!/usr/bin/env python3
"""
ヒグマ回（10_brown_bear）本編の音声一式を作る。
- ナレーション: VOICEVOX 玄野武宏・ノーマル（id 11）を、AGENTS.md の動的抑揚（HOOK/NORMAL/TENSION/REVEAL/FINALE）で合成
- 転換点（だが・ところが・ただし 等）の前に間を入れ、その区間は BGM をミュート（bgm_mute_windows）
- 試合（B25〜B33）とクライマックス（B30・B36）の前に 1.2 秒の無音ブレイク
- 台本の「｜」（ボケとツッコミの区切り）で文を分けて合成し、間（BEAT_GAP＋エンジンの前後の無音で約0.55秒）を入れる。
  「｜」の後ろの最初の1文（ツッコミ・一言）だけ TSUKKOMI の抑揚（少し速く・低く）にする。間の位置は timeline の beats に書き、コンポジションがツッコミ音を置く
- BGM: dynamic_audio_engine のオリジナル RPG 調 BGM を4つのムードでつなぐ（市販ゲームの曲は使わない）
前提: VOICEVOX エンジンが http://127.0.0.1:50021 で起動済み。リポジトリ直下から実行:
    python projects/brown_bear/audio/generate_audio_v1.py
出力:
    studio/public/audio/brown_bear_narration_full.mp3, brown_bear_bgm_full.mp3（git 管理外）
    studio/src/data/brownBearTimeline.json（コンポジションが読むタイムライン）
    projects/brown_bear/timeline/timeline_final.json と subtitles_final.srt
"""
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from scripts.audio.dynamic_audio_engine import (  # noqa: E402
    PROSODY_PROFILES,
    generate_multi_mood_rpg_bgm,
    synth_voicevox_line,
)

SPEAKER_ID = 11  # 玄野武宏・ノーマル（v0_2 の試し合成で /speakers から確認済み）
VER = "v0_3"
PROJECT = ROOT / "projects" / "brown_bear"
CACHE = PROJECT / "audio" / "wav_cache_full"
OUT_WAV = PROJECT / "audio" / "narration_brown_bear_final.wav"
STUDIO_AUDIO = ROOT / "studio" / "public" / "audio"
STUDIO_DATA = ROOT / "studio" / "src" / "data"
FPS = 30
SR = 48000

# 6部構成
CHAPTERS = [("P1", 1, 4), ("P2", 5, 9), ("P3", 10, 19), ("P4", 20, 24), ("P5", 25, 33), ("P6", 34, 38)]
CHAPTER_GAP = 1.15
BREAK_GAP = 1.2                      # 試合の前の無音ブレイク（VS SE を置く）
CLIMAX_GAP = 2.0                     # トラ解禁・S解禁の前（AGENTS.md §7.7）
BREAK_BEFORE = {"B26", "B28", "B30", "B36"}
CLIMAX_BEFORE = {"B30", "B36"}
TURN_WORDS = ("だが", "ところが", "ただし", "しかし", "では、")
BEAT = "｜"
BEAT_GAP = 0.35                      # 「｜」の間。VOICEVOX の前後の無音（約0.1秒ずつ）と合わせて約0.55秒
# 抑揚（明示）。ほかは NORMAL、転換点は REVEAL
PROSODY = {**{f"B{i:02d}": "HOOK" for i in range(1, 5)},
           "B22": "TENSION", "B23": "TENSION", "B30": "TENSION", "B32": "TENSION",
           "B36": "REVEAL", "B34": "FINALE", "B35": "FINALE", "B37": "FINALE", "B38": "FINALE"}


def parse(path: Path):
    blocks, cur = [], None
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"^\[(B\d\d)\]$", line)
        if m:
            cur = [m.group(1), ""]
            blocks.append(cur)
        else:
            cur[1] += line
    return blocks


def chapter_of(bid: str) -> str:
    n = int(bid[1:])
    return next(name for name, a, b in CHAPTERS if a <= n <= b)


def srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    return f"{ms // 3600000:02d}:{ms % 3600000 // 60000:02d}:{ms % 60000 // 1000:02d},{ms % 1000:03d}"


def main():
    disp = parse(PROJECT / "script" / f"narration_{VER}_display.txt")
    vv = dict(parse(PROJECT / "script" / f"narration_{VER}_voicevox.txt"))
    for d in (CACHE, STUDIO_AUDIO, STUDIO_DATA, PROJECT / "timeline"):
        d.mkdir(parents=True, exist_ok=True)

    pcm, lines, chapters, mutes, beats = [], [], {}, [], []
    cursor = 0.30
    pcm.append(b"\x00\x00" * int(cursor * SR))
    prev = None

    def synth_part(text: str, wav_path: Path, tag: str):
        dur = synth_voicevox_line(text, wav_path, prosody_tag=tag, speaker_id=SPEAKER_ID)
        with wave.open(str(wav_path), "rb") as wf:
            frames = wf.readframes(wf.getnframes())
            rate, nch = wf.getframerate(), wf.getnchannels()
        if rate != SR or nch != 1:  # エンジンの出力形式が違うときは 48kHz モノラルにそろえる
            conv = wav_path.with_name(wav_path.stem + "_48k.wav")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path), "-ar", str(SR), "-ac", "1", str(conv)], check=True)
            with wave.open(str(conv), "rb") as wf:
                frames = wf.readframes(wf.getnframes())
                dur = wf.getnframes() / SR
        return frames, dur

    def split_sents(t: str):
        return [x for x in re.split(r"(?<=[。？！])", t) if x.strip()] or [t]

    for i, (bid, text) in enumerate(disp, 1):
        ch = chapter_of(bid)
        d_parts = text.split(BEAT)
        v_parts = vv[bid].split(BEAT)
        if len(d_parts) != len(v_parts):
            raise SystemExit(f"{bid}: 表示用と読み上げ用で「｜」の数が違う（{len(d_parts) - 1} / {len(v_parts) - 1}）")
        is_turn = v_parts[0].startswith(TURN_WORDS)
        tag = PROSODY.get(bid) or ("REVEAL" if is_turn else "NORMAL")
        if prev is not None:
            if bid in BREAK_BEFORE:
                gap = CLIMAX_GAP if bid in CLIMAX_BEFORE else BREAK_GAP
                reason = f"break_before_{bid}"
            elif ch != prev:
                gap, reason = CHAPTER_GAP, ""
            elif is_turn:
                gap, reason = 0.75, f"turning_point_before_{bid}"
            else:
                gap, reason = PROSODY_PROFILES[tag]["pre_gap"], ""
            if reason:
                mutes.append({"start_frame": int(round(cursor * FPS)), "end_frame": int(round((cursor + gap) * FPS)), "reason": reason})
            pcm.append(b"\x00\x00" * int(round(gap * SR)))
            cursor += gap
        prev = ch

        st = cursor
        subs = []
        for k, (dp, vp) in enumerate(zip(d_parts, v_parts)):
            if k > 0:  # ボケとツッコミの間（ここにツッコミ音を置く）
                beats.append({"id": bid, "frame": int(round(cursor * FPS)), "sec": round(cursor, 3)})
                pcm.append(b"\x00\x00" * int(round(BEAT_GAP * SR)))
                cursor += BEAT_GAP
            # 「｜」の後ろは、最初の1文（ツッコミ・一言）だけ TSUKKOMI の抑揚。残りの文はブロックの抑揚に戻す
            if k == 0:
                pieces = [(dp, vp, tag)]
            else:
                ds, vs = split_sents(dp), split_sents(vp)
                pieces = [(ds[0], vs[0], "TSUKKOMI")]
                if len(vs) > 1:
                    pieces.append(("".join(ds[1:]), "".join(vs[1:]), tag))
            for q, (dq, vq, qtag) in enumerate(pieces):
                name = f"{bid}.wav" if len(v_parts) == 1 else f"{bid}_{k}{'abc'[q]}.wav"
                frames, dur = synth_part(vq, CACHE / name, qtag)
                pcm.append(frames)
                # 字幕：この部分の中だけで文字数按分（「｜」の間で字幕がずれないように）
                sents = split_sents(dq)
                tot, t = sum(len(x) for x in sents), cursor
                for x in sents:
                    d = dur * len(x) / tot
                    subs.append({"start_sec": round(t, 3), "end_sec": round(t + d, 3),
                                 "start_frame": int(round(t * FPS)), "end_frame": int(round((t + d) * FPS)), "text": x})
                    t += d
                cursor += dur
        en = cursor
        lines.append({"id": bid, "chapter": ch, "prosody": tag, "start_sec": round(st, 3), "end_sec": round(en, 3),
                      "start_frame": int(round(st * FPS)), "end_frame": int(round(en * FPS)),
                      "text": text.replace(BEAT, ""), "beats": len(v_parts) - 1, "subs": subs})
        c = chapters.setdefault(ch, {"start_frame": int(round(st * FPS)), "end_frame": 0})
        c["end_frame"] = int(round(en * FPS))
        print(f"[{i:02d}/{len(disp)}] {bid} {tag}{' +' + str(len(v_parts) - 1) + 'beat' if len(v_parts) > 1 else ''}: {en - st:.2f}s (cum {cursor:.1f}s)", flush=True)

    pcm.append(b"\x00\x00" * int(2.0 * SR))
    total = cursor + 2.0
    with wave.open(str(OUT_WAV), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(b"".join(pcm))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(OUT_WAV), "-ar", "48000", "-ac", "2",
                    "-c:a", "libmp3lame", "-b:a", "192k", str(STUDIO_AUDIO / "brown_bear_narration_full.mp3")], check=True)

    tl = {"project": "brown_bear_full", "script": VER, "speaker": f"玄野武宏・ノーマル ({SPEAKER_ID})", "fps": FPS,
          "total_sec": round(total, 3), "total_frames": int(round(total * FPS)),
          "chapters": chapters, "bgm_mute_windows": mutes, "beats": beats, "lines": lines}
    for p in (STUDIO_DATA / "brownBearTimeline.json", PROJECT / "timeline" / "timeline_final.json"):
        p.write_text(json.dumps(tl, ensure_ascii=False, indent=2), encoding="utf-8")

    n = 0
    with open(PROJECT / "timeline" / "subtitles_final.srt", "w", encoding="utf-8") as f:
        for ln in lines:
            for sb in ln["subs"]:
                n += 1
                f.write(f"{n}\n{srt_time(sb['start_sec'])} --> {srt_time(sb['end_sec'])}\n{sb['text']}\n\n")

    # BGM（方針 v2.0 §7.9: 単体回は6部構成の区切りで切り替え）
    # ①フック a_rank → ②基礎ステ normal → ③固有スキル a_rank → ④弱点 normal → ⑤3番勝負 raid_boss
    # → ⑥結論 s_rank（S解禁まで）→ finale（B37〜）
    by = {ln["id"]: ln["start_sec"] for ln in lines}
    cuts = [0.0, by["B05"], by["B10"], by["B20"], by["B25"], by["B34"], by["B37"], total + 2.0]
    moods = ["a_rank", "normal", "a_rank", "normal", "raid_boss", "s_rank", "finale"]
    segments = [(m, cuts[i + 1] - cuts[i]) for i, m in enumerate(moods)]
    generate_multi_mood_rpg_bgm(STUDIO_AUDIO / "brown_bear_bgm_full.mp3", segments)
    print(f"DONE total {total:.2f}s ({int(total // 60)}m{total % 60:.1f}s), mute_windows={len(mutes)}, beats={len(beats)}")
    print(json.dumps({k: round((v['end_frame'] - v['start_frame']) / FPS, 1) for k, v in chapters.items()}))


if __name__ == "__main__":
    main()
