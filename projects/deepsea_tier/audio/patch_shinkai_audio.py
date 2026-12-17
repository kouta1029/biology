#!/usr/bin/env python3
"""
In-place audio pronunciation patcher for Video #7 (07_deepsea_tier):
Re-synthesizes ONLY lines containing 'しんかい' (fixing VOICEVOX's 'フカウミ' misreading),
splices them at their exact timeline timestamps into the narration track (zero frame drift!),
re-mixes Narration + 4-Act Dynamic BGM (with mute windows) + Game UI SFX,
and remuxes with -c:v copy + -14.5 LUFS loudnorm onto Full MP4 & Vertical Shorts MP4!
"""
import json
import struct
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from scripts.audio.dynamic_audio_engine import synth_voicevox_line

SR = 48000
FPS = 30


def read_wav_mono_f32(path: Path) -> list[float]:
    with wave.open(str(path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
        nch = wf.getnchannels()
    samples = struct.unpack(f"<{len(raw)//2}h", raw)
    if nch == 2:
        return [((samples[i] + samples[i + 1]) * 0.5) / 32768.0 for i in range(0, len(samples), 2)]
    return [s / 32768.0 for s in samples]


def decode_mp3_mono_f32(mp3_path: Path, tmp_wav: Path) -> list[float]:
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -i "{mp3_path.as_posix()}" -ar {SR} -ac 1 -sample_fmt s16 "{tmp_wav.as_posix()}"',
        shell=True,
        check=True,
    )
    data = read_wav_mono_f32(tmp_wav)
    tmp_wav.unlink(missing_ok=True)
    return data


def write_mono_f32_wav(samples: list[float], out_wav: Path) -> None:
    clamped = [max(-32767, min(32767, int(s * 32767.0))) for s in samples]
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(struct.pack(f"<{len(clamped)}h", *clamped))


def patch_and_remux(
    meta_path: Path,
    timeline_path: Path,
    narr_mp3: Path,
    bgm_mp3: Path,
    video_mp4: Path,
    sfx_events: list[tuple[int, str, float]],
    bgm_base_vol: float,
    tag: str,
):
    meta = {m["id"]: m for m in json.loads(meta_path.read_text(encoding="utf-8"))}
    tl = json.loads(timeline_path.read_text(encoding="utf-8"))
    lines = tl["lines"]
    mutes = tl["bgm_mute_windows"]

    tmp_dir = ROOT / "projects" / "deepsea_tier" / "audio" / f"_patch_{tag}"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    # 1. Load existing narration PCM
    narr = decode_mp3_mono_f32(narr_mp3, tmp_dir / "old_narr.wav")

    # 2. Patch ONLY lines containing 'しんかい'
    patched = 0
    for idx, line in enumerate(lines):
        lid = line["id"]
        vv_text = meta[lid]["voicevox"]
        if "しんかい" not in vv_text:
            continue
        wav_new = tmp_dir / f"{lid}_fixed.wav"
        dur_new = synth_voicevox_line(vv_text, wav_new, prosody_tag=line.get("prosody", "NORMAL"))
        new_pcm = read_wav_mono_f32(wav_new)

        s0 = int(round(line["start_sec"] * SR))
        s1_old = int(round(line["end_sec"] * SR))
        next_start = int(round(lines[idx + 1]["start_sec"] * SR)) if idx + 1 < len(lines) else len(narr)
        max_slot = max(s1_old - s0, next_start - s0 - int(0.12 * SR))

        # Zero out old line window cleanly
        for i in range(s0, min(len(narr), max(s1_old, s0 + len(new_pcm)))):
            if i < next_start - int(0.05 * SR):
                narr[i] = 0.0

        # If slightly longer than slot, gently time-compress via FFmpeg atempo
        if len(new_pcm) > max_slot and max_slot > 0:
            ratio = min(1.18, len(new_pcm) / float(max_slot))
            wav_fit = tmp_dir / f"{lid}_fit.wav"
            subprocess.run(
                f'ffmpeg -y -hide_banner -loglevel error -i "{wav_new.as_posix()}" -af "atempo={ratio:.4f}" -ar {SR} -ac 1 "{wav_fit.as_posix()}"',
                shell=True,
                check=True,
            )
            new_pcm = read_wav_mono_f32(wav_fit)

        end_write = min(len(narr), s0 + len(new_pcm))
        for i in range(s0, end_write):
            narr[i] = new_pcm[i - s0]

        patched += 1
        print(f"  [PATCHED {tag}] {lid} ({dur_new:.2f}s) -> {vv_text[:34]}")

    # Save updated narration MP3
    patched_narr_wav = tmp_dir / "patched_narr.wav"
    write_mono_f32_wav(narr, patched_narr_wav)
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -i "{patched_narr_wav.as_posix()}" -ar {SR} -ac 2 -c:a libmp3lame -b:a 192k "{narr_mp3.as_posix()}"',
        shell=True,
        check=True,
    )

    # 3. Mix Narration + 4-Act BGM (with mute windows) + Game UI SFX
    bgm = decode_mp3_mono_f32(bgm_mp3, tmp_dir / "bgm.wav")
    n_len = len(narr)
    mix = list(narr)

    # Add BGM with smooth mute windows
    mute_ranges = [(int(w["start_frame"] / FPS * SR), int(w["end_frame"] / FPS * SR)) for w in mutes]
    mute_mask = [False] * n_len
    for a, b in mute_ranges:
        for i in range(max(0, a), min(n_len, b)):
            mute_mask[i] = True

    b_len = len(bgm)
    for i in range(n_len):
        v = 0.015 if mute_mask[i] else bgm_base_vol
        mix[i] += bgm[i % b_len] * v

    # Add Game UI SFX
    sfx_cache = {}
    for frame_num, sfx_name, vol in sfx_events:
        if sfx_name not in sfx_cache:
            sfx_cache[sfx_name] = read_wav_mono_f32(ROOT / "studio" / "public" / "audio" / sfx_name)
        spcm = sfx_cache[sfx_name]
        s0 = int(round(frame_num / FPS * SR))
        for i, sv in enumerate(spcm):
            pos = s0 + i
            if pos < n_len:
                mix[pos] += sv * vol

    mixed_wav = tmp_dir / "mixed.wav"
    write_mono_f32_wav(mix, mixed_wav)

    # 4. Remux with -c:v copy + -14.5 LUFS loudnorm
    out_tmp = video_mp4.with_suffix(".patched.mp4")
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -i "{video_mp4.as_posix()}" -i "{mixed_wav.as_posix()}" '
        f'-map 0:v:0 -map 1:a:0 -c:v copy -af "loudnorm=I=-14.5:TP=-1.5:LRA=11" '
        f'-c:a aac -b:a 192k -ar {SR} -shortest -movflags +faststart "{out_tmp.as_posix()}"',
        shell=True,
        check=True,
    )
    out_tmp.replace(video_mp4)

    # Cleanup temp
    for f in tmp_dir.glob("*"):
        f.unlink(missing_ok=True)
    tmp_dir.rmdir()
    print(f"DONE [{tag}]: patched {patched} lines & remuxed {video_mp4.name}!")


def main():
    full_sfx = (
        [(f, "sfx_rank_stamp.wav", 0.62) for f in (3517, 6955, 9975, 12625, 15666, 18560, 21862, 24371, 26342)]
        + [(f, "sfx_ui_pop.wav", 0.48) for f in (1823, 4958, 7342, 11182, 14435, 17180, 20212, 22289, 25634)]
        + [(f, "sfx_nerf_down.wav", 0.55) for f in (2461, 9197, 12938)]
        + [(f, "sfx_buff_up.wav", 0.62) for f in (15650, 21024)]
    )
    shorts_sfx = [
        (18, "sfx_nerf_down.wav", 0.65),
        (440, "sfx_ui_pop.wav", 0.65),
        (900, "sfx_buff_up.wav", 0.75),
        (912, "sfx_rank_stamp.wav", 0.75),
    ]

    patch_and_remux(
        ROOT / "projects" / "deepsea_tier" / "script" / "narration_v1_meta.json",
        ROOT / "studio" / "src" / "data" / "deepseaTierTimeline.json",
        ROOT / "studio" / "public" / "audio" / "deepsea_tier_narration_full.mp3",
        ROOT / "studio" / "public" / "audio" / "deepsea_tier_bgm_full.mp3",
        ROOT / "studio" / "out" / "deepsea-tier-final-master.mp4",
        full_sfx,
        0.14,
        "full",
    )
    patch_and_remux(
        ROOT / "projects" / "deepsea_tier" / "script" / "shorts_v1_meta.json",
        ROOT / "studio" / "src" / "data" / "deepseaTierShortsTimeline.json",
        ROOT / "studio" / "public" / "audio" / "deepsea_tier_narration_shorts.mp3",
        ROOT / "studio" / "public" / "audio" / "deepsea_tier_bgm_shorts.mp3",
        ROOT / "studio" / "out" / "deepsea-tier-shorts.mp4",
        shorts_sfx,
        0.16,
        "shorts",
    )


if __name__ == "__main__":
    main()
