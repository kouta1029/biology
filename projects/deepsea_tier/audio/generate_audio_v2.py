#!/usr/bin/env python3
"""
Synthesize Dynamic VOICEVOX Narration (5 prosody profiles + 0.72-0.78s dramatic silences
before turning points) + 4-Act Dynamic Ambient BGM for Video #7 (Full + 45s Shorts).
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from scripts.audio.dynamic_audio_engine import (
    PROSODY_PROFILES,
    generate_multi_mood_rpg_bgm,
    generate_rpg_chiptune_bgm,
    infer_prosody_tag,
    synth_voicevox_line,
)

PROJECT_DIR = ROOT / "projects" / "deepsea_tier"
SCRIPT_DIR = PROJECT_DIR / "script"
AUDIO_DIR = PROJECT_DIR / "audio"
TIMELINE_DIR = PROJECT_DIR / "timeline"
STUDIO_DATA = ROOT / "studio" / "src" / "data"
STUDIO_AUDIO = ROOT / "studio" / "public" / "audio"

FPS = 30
SAMPLE_RATE = 48000
CHAPTER_GAP_SEC = 1.25


def fmt_srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_track(meta_path: Path, cache_dir: Path, out_wav: Path, out_mp3: Path, out_timeline: Path, out_srt: Path, project_tag: str):
    rows = json.loads(meta_path.read_text(encoding="utf-8"))
    cache_dir.mkdir(parents=True, exist_ok=True)
    TIMELINE_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DATA.mkdir(parents=True, exist_ok=True)
    STUDIO_AUDIO.mkdir(parents=True, exist_ok=True)

    pcm_chunks = []
    lines_out = []
    chapters = {}
    bgm_mute_windows = []

    cursor = 0.25  # Crisp 0.25s lead-in (zero wasted time in cold open!)
    pcm_chunks.append(b"\x00\x00" * int(cursor * SAMPLE_RATE))

    prev_ch = None
    for idx, row in enumerate(rows, 1):
        lid = row["id"]
        ch = row["chapter"]
        tag, is_dramatic = infer_prosody_tag(lid, row["display"], row.get("prosody", ""))
        prof = PROSODY_PROFILES[tag]

        # Insert inter-line, inter-chapter, or climax pre-reveal dramatic pause
        if prev_ch is not None:
            is_climax_pause = lid in ("C08_L05B", "C09_L00")
            if is_climax_pause:
                gap = 2.0  # Full 2.0s dramatic climax pause + BGM mute for bumper slide!
                bgm_mute_windows.append({
                    "start_frame": int(round(cursor * FPS)),
                    "end_frame": int(round((cursor + gap) * FPS)),
                    "reason": f"climax_bumper_before_{lid}",
                })
            else:
                gap = CHAPTER_GAP_SEC if ch != prev_ch else prof["pre_gap"]
                if is_dramatic and ch == prev_ch:
                    # Record dramatic silence window so Remotion can duck/mute BGM cleanly!
                    bgm_mute_windows.append({
                        "start_frame": int(round(cursor * FPS)),
                        "end_frame": int(round((cursor + gap) * FPS)),
                        "reason": f"turning_point_before_{lid}",
                    })
            pcm_chunks.append(b"\x00\x00" * int(round(gap * SAMPLE_RATE)))
            cursor += gap
        prev_ch = ch

        wav_path = cache_dir / f"{lid}.wav"
        dur = synth_voicevox_line(row["voicevox"], wav_path, prosody_tag=tag)
        with wave.open(str(wav_path), "rb") as wf:
            frames = wf.readframes(wf.getnframes())
            nch = wf.getnchannels()
            sw = wf.getsampwidth()
            if nch == 2 and sw == 2:
                # Downmix stereo to mono if needed
                import audioop
                frames = audioop.tomono(frames, 2, 0.5, 0.5)
        start_sec = cursor
        end_sec = cursor + dur
        start_f = int(round(start_sec * FPS))
        end_f = int(round(end_sec * FPS))

        pcm_chunks.append(frames)
        cursor = end_sec

        lines_out.append({
            "id": lid,
            "chapter": ch,
            "prosody": tag,
            "start_sec": round(start_sec, 3),
            "end_sec": round(end_sec, 3),
            "start_frame": start_f,
            "end_frame": end_f,
            "text": row["display"],
        })
        if ch not in chapters:
            chapters[ch] = {"start_frame": start_f, "end_frame": end_f}
        else:
            chapters[ch]["end_frame"] = end_f

        if idx == 1 or idx % 10 == 0 or idx == len(rows):
            print(f"  [{project_tag} {idx:03d}/{len(rows)}] {lid} ({tag}): {dur:.2f}s (cum {cursor:.1f}s)")

    # Trailing 1.2s pad
    pcm_chunks.append(b"\x00\x00" * int(1.2 * SAMPLE_RATE))
    total_sec = cursor + 1.2
    total_frames = int(round(total_sec * FPS))

    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(b"".join(pcm_chunks))

    # Encode to 48kHz stereo MP3
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -i "{out_wav.as_posix()}" -ar 48000 -ac 2 -c:a libmp3lame -b:a 192k "{out_mp3.as_posix()}"',
        shell=True,
        check=True,
    )

    timeline = {
        "project": project_tag,
        "fps": FPS,
        "total_sec": round(total_sec, 3),
        "total_frames": total_frames,
        "chapters": chapters,
        "bgm_mute_windows": bgm_mute_windows,
        "lines": lines_out,
    }
    out_timeline.write_text(json.dumps(timeline, ensure_ascii=False, indent=2), encoding="utf-8")

    # Write SRT
    srt_blocks = []
    for i, l in enumerate(lines_out, 1):
        srt_blocks.append(f"{i}\n{fmt_srt_time(l['start_sec'])} --> {fmt_srt_time(l['end_sec'])}\n{l['text']}\n")
    out_srt.write_text("\n".join(srt_blocks), encoding="utf-8")
    print(f"DONE [{project_tag}]: {total_sec:.2f}s ({int(total_sec//60)}m {total_sec%60:.1f}s / {total_frames}f), mute_windows={len(bgm_mute_windows)}")
    return total_sec, lines_out


def main():
    print("Synthesizing Video #7 (07_deepsea_tier v2.1) FULL + SHORTS with Dynamic VOICEVOX...")
    full_sec, full_lines = build_track(
        SCRIPT_DIR / "narration_v1_meta.json",
        AUDIO_DIR / "wav_cache_full",
        AUDIO_DIR / "narration_deepsea_tier_full.wav",
        STUDIO_AUDIO / "deepsea_tier_narration_full.mp3",
        STUDIO_DATA / "deepseaTierTimeline.json",
        TIMELINE_DIR / "subtitles_v1.srt",
        "deepsea_tier_full",
    )
    shorts_sec, _ = build_track(
        SCRIPT_DIR / "shorts_v1_meta.json",
        AUDIO_DIR / "wav_cache_shorts",
        AUDIO_DIR / "narration_deepsea_tier_shorts.wav",
        STUDIO_AUDIO / "deepsea_tier_narration_shorts.mp3",
        STUDIO_DATA / "deepseaTierShortsTimeline.json",
        TIMELINE_DIR / "shorts_v1.srt",
        "deepsea_tier_shorts",
    )
    print("Generating 5-Mood Dynamic RPG/Chiptune BGM (Normal / Heroic A / Champion S / Raid Boss / Finale)...")
    by_id = {l["id"]: l for l in full_lines}
    t_a = by_id["C07_L01"]["start_sec"]
    t_s = by_id["C08_L05B"]["start_sec"]
    t_raid = by_id["C09_L00"]["start_sec"]
    t_fin = by_id["C10_L01"]["start_sec"]
    segments = [
        ("normal", t_a),
        ("a_rank", t_s - t_a),
        ("s_rank", t_raid - t_s),
        ("raid_boss", t_fin - t_raid),
        ("finale", (full_sec + 4.0) - t_fin),
    ]
    generate_multi_mood_rpg_bgm(STUDIO_AUDIO / "deepsea_tier_bgm_full.mp3", segments)
    generate_rpg_chiptune_bgm(STUDIO_AUDIO / "deepsea_tier_bgm_shorts.mp3", shorts_sec + 4.0)
    print("ALL v2.1 AUDIO & 5-MOOD RPG BGM READY!")


if __name__ == "__main__":
    main()
