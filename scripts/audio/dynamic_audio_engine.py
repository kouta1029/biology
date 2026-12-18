#!/usr/bin/env python3
"""
Ecological Archive — Dynamic VOICEVOX Prosody & Multi-Mood BGM Engine (v2.0)
Addresses auditory monotony in long-form narrated science documentaries:
  1. Per-line prosody profiles (HOOK / NORMAL / TENSION / REVEAL / FINALE)
  2. Automatic 0.72s dramatic silence + BGM mute windows before turning-point lines
  3. 4-Act dynamic ambient BGM synthesis smoothly crossfaded at chapter act boundaries
"""
import hashlib
import json
import subprocess
import urllib.parse
import urllib.request
import wave
from pathlib import Path
from typing import Any, Dict, List, Tuple

VOICEVOX_URL = "http://127.0.0.1:50021"
DEFAULT_SPEAKER_ID = 13  # 青山龍星

PROSODY_PROFILES: Dict[str, Dict[str, float]] = {
    "HOOK":    {"speedScale": 1.03, "pitchScale":  0.025, "intonationScale": 1.32, "pre_gap": 0.34},
    "NORMAL":  {"speedScale": 0.98, "pitchScale":  0.000, "intonationScale": 1.12, "pre_gap": 0.44},
    "TENSION": {"speedScale": 0.91, "pitchScale": -0.025, "intonationScale": 1.24, "pre_gap": 0.74},
    "REVEAL":  {"speedScale": 1.00, "pitchScale":  0.030, "intonationScale": 1.42, "pre_gap": 0.80},
    "FINALE":  {"speedScale": 0.93, "pitchScale": -0.010, "intonationScale": 1.18, "pre_gap": 0.56},
    # ボケ・ツッコミの区切り「｜」の後ろの一言（少し速く・低く、抑揚を抑えたツッコミ口調）
    "TSUKKOMI": {"speedScale": 1.06, "pitchScale": -0.020, "intonationScale": 1.00, "pre_gap": 0.35},
}

TURNING_POINT_PREFIXES = ("しかし", "ところが", "実は", "ところがどっこい", "では、なぜ", "なぜ")


def infer_prosody_tag(line_id: str, text: str, explicit_tag: str = "") -> Tuple[str, bool]:
    """Return (prosody_tag, is_dramatic_pause)."""
    tag = explicit_tag.upper() if explicit_tag.upper() in PROSODY_PROFILES else ""
    is_turn = any(text.lstrip().startswith(p) for p in TURNING_POINT_PREFIXES)
    if not tag:
        if line_id.startswith("C01_"):
            tag = "HOOK"
        elif is_turn:
            tag = "REVEAL"
        else:
            tag = "NORMAL"
    dramatic_pause = is_turn or tag in ("TENSION", "REVEAL")
    return tag, dramatic_pause


def synth_voicevox_line(
    text: str,
    out_wav: Path,
    prosody_tag: str = "NORMAL",
    speaker_id: int = DEFAULT_SPEAKER_ID,
) -> float:
    """Synthesize a single line via local VOICEVOX engine with dynamic prosody and return duration in seconds.

    The cache is keyed by (text, prosody, speaker): a sidecar <name>.key file stores a hash, and the wav is
    re-synthesized whenever the text or prosody changed. (v1 reused any existing wav with the same line ID,
    so an edited line could silently keep its old audio.)
    """
    prof = PROSODY_PROFILES.get(prosody_tag, PROSODY_PROFILES["NORMAL"])
    key = hashlib.sha256(json.dumps([text, prosody_tag, prof, speaker_id], ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()
    key_path = out_wav.with_suffix(".key")
    cached = (
        out_wav.exists()
        and out_wav.stat().st_size >= 1024
        and key_path.exists()
        and key_path.read_text(encoding="utf-8").strip() == key
    )
    if not cached:
        q_url = f"{VOICEVOX_URL}/audio_query?text={urllib.parse.quote(text)}&speaker={speaker_id}"
        req = urllib.request.Request(q_url, method="POST")
        with urllib.request.urlopen(req, timeout=30) as r:
            query = json.loads(r.read().decode("utf-8"))
        query["speedScale"] = prof["speedScale"]
        query["pitchScale"] = prof["pitchScale"]
        query["intonationScale"] = prof["intonationScale"]
        query["volumeScale"] = 1.0
        query["outputSamplingRate"] = 48000

        s_url = f"{VOICEVOX_URL}/synthesis?speaker={speaker_id}"
        s_req = urllib.request.Request(
            s_url,
            data=json.dumps(query).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        out_wav.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(s_req, timeout=60) as sr:
            out_wav.write_bytes(sr.read())
        key_path.write_text(key, encoding="utf-8")

    with wave.open(str(out_wav), "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


BGM_STEM_LUFS = -38.0  # stem loudness; Remotion then mixes it at 0.5 (under speech) / 1.0 (in gaps)


def generate_multi_mood_bgm(
    out_mp3: Path,
    total_sec: float,
    act_ratios: Tuple[float, float, float, float] = (0.12, 0.43, 0.30, 0.15),
    source_dir: Path | None = None,
) -> None:
    """
    Generate a 4-Act dynamic ambient documentary BGM (0 yen via FFmpeg):
      Act 1 (Hook/Mystery)   : Crisp C-minor pulse
      Act 2 (Analysis/Stats) : Steady inquisitive D-dorian pad
      Act 3 (Tension/Twist)  : Deeper F-minor suspense drone
      Act 4 (Warm Finale)    : Warm C-major/9th resolution pad
    Crossfades cleanly between acts; keeps tremolo f >= 0.11 Hz for FFmpeg safety.

    v2 changes:
      - If source_dir contains act1..act4 audio files (.mp3/.wav/.m4a, e.g. free tracks from the
        YouTube Audio Library), those are looped/trimmed per act instead of the synthesized pads.
      - Synth pads are one octave higher (v1's 58–175 Hz drones were inaudible on phone speakers).
      - The final stem is loudness-normalized to BGM_STEM_LUFS (v1 came out at about -49 LUFS, and
        Remotion then multiplied it by 0.14, so the BGM was effectively silent in the master).
    """
    d1 = max(8.0, round(total_sec * act_ratios[0], 1))
    d2 = max(8.0, round(total_sec * act_ratios[1], 1))
    d3 = max(8.0, round(total_sec * act_ratios[2], 1))
    d4 = max(8.0, round(total_sec - d1 - d2 - d3 + 6.0, 1))

    tmp_dir = out_mp3.parent / "_bgm_acts"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    acts = [
        ("act1.wav", d1, 65.41, 98.00, 155.56, 0.22, 820),  # C2 G2 Eb3 (Hook)
        ("act2.wav", d2, 73.42, 110.00, 174.61, 0.16, 760), # D2 A2 F3  (Analysis)
        ("act3.wav", d3, 58.27, 87.31, 138.59, 0.14, 620),  # Bb1 F2 Db3 (Tension)
        ("act4.wav", d4, 65.41, 130.81, 164.81, 0.12, 920), # C2 C3 E3  (Warm Finale)
    ]
    def find_source(i: int) -> Path | None:
        if source_dir is None:
            return None
        for ext in (".mp3", ".wav", ".m4a", ".ogg"):
            cand = source_dir / f"act{i}{ext}"
            if cand.exists():
                return cand
        return None

    wav_paths: List[Path] = []
    for i, (fname, dur, f1, f2, f3, tf, lp) in enumerate(acts, 1):
        wp = tmp_dir / fname
        src = find_source(i)
        if src is not None:
            subprocess.run(
                f'ffmpeg -y -hide_banner -loglevel error -stream_loop -1 -i "{src.as_posix()}" -t {dur} '
                f'-af "afade=t=in:st=0:d=1.5" -ar 48000 -ac 2 "{wp.as_posix()}"',
                shell=True,
                check=True,
            )
            wav_paths.append(wp)
            continue
        f1, f2, f3, lp = f1 * 2, f2 * 2, f3 * 2, lp * 2  # one octave up: audible on phones
        cmd = (
            f'ffmpeg -y -hide_banner -loglevel error '
            f'-f lavfi -i "anoisesrc=d={dur}:c=pink:r=48000:a=0.010" '
            f'-f lavfi -i "sine=f={f1}:d={dur}:r=48000" '
            f'-f lavfi -i "sine=f={f2}:d={dur}:r=48000" '
            f'-f lavfi -i "sine=f={f3}:d={dur}:r=48000" '
            f'-filter_complex "[0:a]lowpass=f=300[n];'
            f'[1:a]volume=0.052,tremolo=f={tf}:d=0.35[s1];'
            f'[2:a]volume=0.036,tremolo=f={round(tf+0.04,2)}:d=0.40[s2];'
            f'[3:a]volume=0.024,tremolo=f={round(tf+0.07,2)}:d=0.45[s3];'
            f'[n][s1][s2][s3]amix=inputs=4:normalize=0,lowpass=f={lp}[out]" '
            f'-map "[out]" -ar 48000 -ac 2 "{wp.as_posix()}"'
        )
        subprocess.run(cmd, shell=True, check=True)
        wav_paths.append(wp)

    # Crossfade all 4 acts seamlessly (3s acrossfade) and encode to MP3
    fade_out_start = max(1.0, total_sec - 5.0)
    merge_cmd = (
        f'ffmpeg -y -hide_banner -loglevel error '
        f'-i "{wav_paths[0].as_posix()}" -i "{wav_paths[1].as_posix()}" '
        f'-i "{wav_paths[2].as_posix()}" -i "{wav_paths[3].as_posix()}" '
        f'-filter_complex "[0:a][1:a]acrossfade=d=3:c1=tri:c2=tri[a01];'
        f'[a01][2:a]acrossfade=d=3:c1=tri:c2=tri[a012];'
        f'[a012][3:a]acrossfade=d=3:c1=tri:c2=tri,'
        f'afade=t=in:st=0:d=2.5,afade=t=out:st={fade_out_start:.1f}:d=5[out]" '
        f'-map "[out]" -ar 48000 -ac 2 "{(tmp_dir / "merged.wav").as_posix()}"'
    )
    subprocess.run(merge_cmd, shell=True, check=True)
    # Normalize the stem so the mix levels in the Remotion composition mean what they say.
    # Measure integrated loudness, then apply one static gain (no dynamic processing on the pad).
    merged = tmp_dir / "merged.wav"
    probe = subprocess.run(
        f'ffmpeg -hide_banner -nostats -i "{merged.as_posix()}" -af "loudnorm=print_format=json" -f null -',
        shell=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    js = probe.stderr[probe.stderr.rindex("{"): probe.stderr.rindex("}") + 1]
    measured = float(json.loads(js)["input_i"])
    gain_db = BGM_STEM_LUFS - measured
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -i "{merged.as_posix()}" -af "volume={gain_db:.2f}dB" '
        f'-ar 48000 -ac 2 -c:a libmp3lame -b:a 128k "{out_mp3.as_posix()}"',
        shell=True,
        check=True,
    )
    print(f"  BGM stem: measured {measured:.1f} LUFS -> {BGM_STEM_LUFS} LUFS (gain {gain_db:+.1f} dB)")
    (tmp_dir / "merged.wav").unlink(missing_ok=True)

    for wp in wav_paths:
        wp.unlink(missing_ok=True)
    tmp_dir.rmdir()


def generate_rpg_chiptune_bgm(out_mp3: Path, total_sec: float) -> None:
    """
    Generate a lively, copyright-free 0-yen RPG / Chiptune-inspired rhythmic procedural BGM
    using pure Python WAV synthesis + FFmpeg lowpass/MP3 mastering.
    Gives an energetic original RPG / game-menu feel without clashing with VOICEVOX narration.
    """
    import math
    import struct

    sr = 48000
    bpm = 112.0
    step_sec = 60.0 / bpm / 2.0  # 8th note (~0.268s)
    loop_steps = 32  # 4 bars (8.57s loop)
    loop_samples = int(round(loop_steps * step_sec * sr))

    # D-minor RPG adventure arpeggio & bassline (frequencies in Hz)
    mel_notes = [
        293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 293.66,  # Dm
        233.08, 293.66, 349.23, 440.00, 349.23, 293.66, 261.63, 233.08,  # Bb
        261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 261.63,  # C
        220.00, 261.63, 329.63, 440.00, 392.00, 329.63, 293.66, 220.00,  # Am
    ]
    bass_notes = [146.83] * 8 + [116.54] * 8 + [130.81] * 8 + [110.00] * 8

    loop_pcm = bytearray()
    step_samps = max(1, loop_samples // loop_steps)
    for i in range(loop_samples):
        st = min(loop_steps - 1, i // step_samps)
        local_t = (i % step_samps) / float(sr)
        t = i / float(sr)
        # Soft plucked square-ish chiptune lead (band-limited 1st + 3rd harmonic)
        env = math.exp(-local_t * 11.0)
        f_mel = mel_notes[st]
        lead = (math.sin(2 * math.pi * f_mel * t) + 0.28 * math.sin(6 * math.pi * f_mel * t)) * env * 0.20
        # Warm triangle-ish bass pulse on every beat
        b_env = math.exp(-((i % (step_samps * 2)) / float(sr)) * 5.5)
        f_bass = bass_notes[st]
        bass = (math.sin(2 * math.pi * f_bass * t) + 0.15 * math.sin(4 * math.pi * f_bass * t)) * b_env * 0.30
        # Subtle rhythmic pulse click on off-beats
        tick = 0.0
        if st % 2 == 1 and local_t < 0.018:
            tick = math.sin(2 * math.pi * 1200.0 * local_t) * math.exp(-local_t * 160.0) * 0.08
        val = max(-0.95, min(0.95, lead + bass + tick))
        loop_pcm.extend(struct.pack("<h", int(val * 32767)))

    tmp_loop = out_mp3.parent / "_rpg_loop.wav"
    with wave.open(str(tmp_loop), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(loop_pcm))

    fade_out_st = max(1.0, total_sec - 4.0)
    cmd = (
        f'ffmpeg -y -hide_banner -loglevel error -stream_loop -1 -i "{tmp_loop.as_posix()}" '
        f'-t {total_sec:.2f} -af "lowpass=f=2400,afade=t=in:st=0:d=1.5,afade=t=out:st={fade_out_st:.2f}:d=4.0" '
        f'-ar {sr} -ac 2 -c:a libmp3lame -b:a 128k "{out_mp3.as_posix()}"'
    )
    subprocess.run(cmd, shell=True, check=True)
    tmp_loop.unlink(missing_ok=True)


def generate_cinematic_sfx(audio_dir: Path, sr: int = 48000) -> None:
    """Generate heavy sub-bass drop & VS clash cinematic SFX (0 yen, pure Python WAV) for high-impact transitions."""
    import math
    import random
    import struct

    audio_dir.mkdir(parents=True, exist_ok=True)
    rng = random.Random(42)

    # 1. sfx_bass_drop.wav (1.1s cinematic sub-bass boom: 115Hz -> 34Hz + warm transient)
    dur_bd = 1.1
    n_bd = int(sr * dur_bd)
    pcm_bd = bytearray()
    phase = 0.0
    for i in range(n_bd):
        t = i / float(sr)
        freq = 34.0 + 86.0 * math.exp(-t * 7.5)
        phase += 2.0 * math.pi * freq / sr
        env = min(1.0, t / 0.012) * math.exp(-t * 3.1)
        sub = math.sin(phase) * 0.72 + math.sin(phase * 2.0) * 0.16
        punch = (rng.uniform(-1, 1) * math.exp(-t * 45.0)) * 0.22
        val = max(-0.92, min(0.92, (sub + punch) * env))
        pcm_bd.extend(struct.pack("<h", int(val * 32767)))
    with wave.open(str(audio_dir / "sfx_bass_drop.wav"), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(pcm_bd))

    # 2. sfx_vs_clash.wav (0.75s metallic impact + low thump for Matchup VS reveals)
    dur_vs = 0.75
    n_vs = int(sr * dur_vs)
    pcm_vs = bytearray()
    phase2 = 0.0
    for i in range(n_vs):
        t = i / float(sr)
        freq = 52.0 + 140.0 * math.exp(-t * 14.0)
        phase2 += 2.0 * math.pi * freq / sr
        thump = math.sin(phase2) * math.exp(-t * 6.5) * 0.62
        clang = (
            math.sin(2 * math.pi * 620.0 * t)
            + 0.6 * math.sin(2 * math.pi * 985.0 * t)
            + 0.4 * math.sin(2 * math.pi * 1480.0 * t)
        ) * math.exp(-t * 11.0) * 0.18
        noise = rng.uniform(-1, 1) * math.exp(-t * 28.0) * 0.20
        val = max(-0.92, min(0.92, (thump + clang + noise) * min(1.0, t / 0.005)))
        pcm_vs.extend(struct.pack("<h", int(val * 32767)))
    with wave.open(str(audio_dir / "sfx_vs_clash.wav"), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(pcm_vs))


def _synth_rpg_mood_loop(mood: str, out_wav: Path, sr: int = 48000) -> None:
    """Synthesize one 4-bar procedural multi-instrument RPG loop with distinct drums, sub-bass, and harmony per mood."""
    import math
    import random
    import struct

    rng = random.Random(100 + hash(mood) % 997)

    presets = {
        # Normal (F-B): Groovy 108 BPM exploration funk-RPG (light kick/hat, warm pluck)
        "normal": {
            "bpm": 108.0,
            "mel": [
                293.66, 0.0, 349.23, 440.00, 523.25, 0.0, 440.00, 349.23,
                233.08, 0.0, 293.66, 349.23, 440.00, 0.0, 349.23, 293.66,
                261.63, 0.0, 329.63, 392.00, 523.25, 0.0, 392.00, 329.63,
                220.00, 0.0, 261.63, 329.63, 440.00, 392.00, 329.63, 0.0,
            ],
            "bass": [146.83] * 8 + [116.54] * 8 + [130.81] * 8 + [110.00] * 8,
            "kick_steps": {0, 6, 8, 14, 16, 22, 24, 30},
            "snare_steps": {4, 12, 20, 28},
            "harm3": 0.16, "pad_gain": 0.05, "lead_gain": 0.18, "bass_gain": 0.28, "kick_gain": 0.26, "snare_gain": 0.10, "decay": 10.0,
        },
        # A-Rank: Driving 126 BPM heroic battle-RPG (punchy 4-on-floor kick, bright power fifths)
        "a_rank": {
            "bpm": 126.0,
            "mel": [
                329.63, 392.00, 493.88, 659.25, 493.88, 392.00, 440.00, 493.88,
                261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 392.00, 440.00,
                293.66, 369.99, 440.00, 587.33, 440.00, 369.99, 440.00, 493.88,
                246.94, 329.63, 369.99, 493.88, 587.33, 493.88, 440.00, 392.00,
            ],
            "bass": [82.41] * 8 + [65.41] * 8 + [73.42] * 8 + [61.74] * 8,
            "kick_steps": {0, 4, 8, 12, 16, 20, 24, 28, 30},
            "snare_steps": {4, 12, 20, 28},
            "harm3": 0.34, "pad_gain": 0.16, "lead_gain": 0.22, "bass_gain": 0.34, "kick_gain": 0.36, "snare_gain": 0.15, "decay": 8.5,
        },
        # S-Rank: Soaring 138 BPM Triumphant Champion Fanfare (epic brassy pad + fast energetic pulse)
        "s_rank": {
            "bpm": 138.0,
            "mel": [
                440.00, 554.37, 659.25, 880.00, 880.00, 659.25, 739.99, 880.00,
                587.33, 739.99, 880.00, 1174.66, 880.00, 739.99, 659.25, 739.99,
                659.25, 830.61, 987.77, 1318.51, 987.77, 830.61, 739.99, 830.61,
                440.00, 554.37, 659.25, 880.00, 987.77, 880.00, 739.99, 659.25,
            ],
            "bass": [110.00] * 8 + [73.42] * 8 + [82.41] * 8 + [110.00] * 8,
            "kick_steps": {0, 3, 4, 8, 11, 12, 16, 19, 20, 24, 27, 28, 30},
            "snare_steps": {4, 12, 20, 28},
            "harm3": 0.30, "pad_gain": 0.22, "lead_gain": 0.23, "bass_gain": 0.36, "kick_gain": 0.38, "snare_gain": 0.16, "decay": 7.0,
        },
        # Raid Boss: Pounding 148 BPM C-Phrygian Emergency Boss Theme (heavy sub-bass + relentless double-kick)
        "raid_boss": {
            "bpm": 148.0,
            "mel": [
                261.63, 277.18, 261.63, 0.0, 261.63, 277.18, 392.00, 311.13,
                261.63, 277.18, 261.63, 0.0, 349.23, 311.13, 277.18, 261.63,
                277.18, 311.13, 349.23, 392.00, 349.23, 311.13, 277.18, 0.0,
                392.00, 415.30, 392.00, 349.23, 311.13, 277.18, 261.63, 233.08,
            ],
            "bass": [65.41, 65.41, 69.30, 69.30] * 4 + [58.27, 58.27, 65.41, 69.30] * 4,
            "kick_steps": {0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30},
            "snare_steps": {4, 12, 20, 28, 31},
            "harm3": 0.48, "pad_gain": 0.22, "lead_gain": 0.20, "bass_gain": 0.42, "kick_gain": 0.42, "snare_gain": 0.20, "decay": 12.0,
        },
        # Finale: Warm 94 BPM Emotional Documentary Strings/Piano Pad (no harsh ticks, lush resolution!)
        "finale": {
            "bpm": 94.0,
            "mel": [
                293.66, 0.0, 369.99, 0.0, 440.00, 0.0, 587.33, 440.00,
                392.00, 0.0, 440.00, 0.0, 493.88, 0.0, 587.33, 493.88,
                329.63, 0.0, 392.00, 0.0, 493.88, 0.0, 659.25, 493.88,
                293.66, 0.0, 369.99, 440.00, 587.33, 0.0, 440.00, 0.0,
            ],
            "bass": [73.42] * 8 + [98.00] * 8 + [82.41] * 8 + [73.42] * 8,
            "kick_steps": {0, 8, 16, 24},
            "snare_steps": set(),
            "harm3": 0.08, "pad_gain": 0.24, "lead_gain": 0.16, "bass_gain": 0.26, "kick_gain": 0.18, "snare_gain": 0.0, "decay": 4.2,
        },
    }
    p = presets[mood]
    step_sec = 60.0 / p["bpm"] / 2.0
    loop_steps = 32
    loop_samples = int(round(loop_steps * step_sec * sr))
    step_samps = max(1, loop_samples // loop_steps)

    pcm = bytearray()
    for i in range(loop_samples):
        st = min(loop_steps - 1, i // step_samps)
        local_t = (i % step_samps) / float(sr)
        t = i / float(sr)
        f_mel = p["mel"][st]
        f_bass = p["bass"][st]

        lead = 0.0
        if f_mel > 0.0:
            env = math.exp(-local_t * p["decay"])
            lead = (math.sin(2 * math.pi * f_mel * t) + p["harm3"] * math.sin(6 * math.pi * f_mel * t)) * env * p["lead_gain"]

        b_env = math.exp(-((i % (step_samps * 2)) / float(sr)) * 4.5)
        bass = (math.sin(2 * math.pi * f_bass * t) + 0.35 * math.sin(4 * math.pi * f_bass * t)) * b_env * p["bass_gain"]

        # Warm sustained fifth + octave pad for depth across phone & desktop speakers
        pad = (
            math.sin(2 * math.pi * (f_bass * 2.0) * t)
            + 0.55 * math.sin(2 * math.pi * (f_bass * 3.0) * t)
            + 0.28 * math.sin(2 * math.pi * (f_bass * 4.0) * t)
        ) * p["pad_gain"]

        kick = 0.0
        if st in p["kick_steps"] and local_t < 0.16:
            kf = 44.0 + 95.0 * math.exp(-local_t * 32.0)
            kick = math.sin(2 * math.pi * kf * local_t) * math.exp(-local_t * 18.0) * p["kick_gain"]

        snare = 0.0
        if st in p["snare_steps"] and local_t < 0.11:
            snare = (rng.uniform(-1, 1) * 0.7 + math.sin(2 * math.pi * 190.0 * local_t) * 0.3) * math.exp(-local_t * 28.0) * p["snare_gain"]

        val = max(-0.94, min(0.94, lead + bass + pad + kick + snare))
        pcm.extend(struct.pack("<h", int(val * 32767)))

    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(pcm))


def generate_multi_mood_rpg_bgm(out_mp3: Path, segments: List[Tuple[str, float]]) -> None:
    """
    Generate a dynamic multi-mood RPG/Chiptune BGM that switches atmosphere cleanly
    across chapters (Normal -> Heroic A-Rank -> Triumphant S-Rank -> Raid Boss -> Warm Finale)
    with smooth crossfades.
    """
    sr = 48000
    tmp_dir = out_mp3.parent / "_rpg_mood_tmp"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    seg_wavs: List[Path] = []
    xfade = 1.5

    for idx, (mood, dur) in enumerate(segments):
        loop_wav = tmp_dir / f"loop_{idx}_{mood}.wav"
        seg_wav = tmp_dir / f"seg_{idx}_{mood}.wav"
        _synth_rpg_mood_loop(mood, loop_wav, sr=sr)
        # Add crossfade overlap on non-final segments so total length matches sum of durations
        ext_dur = max(3.0, dur + (xfade if idx < len(segments) - 1 else 0.0))
        lp_freq = 2800 if mood in ("s_rank", "raid_boss") else 2400
        subprocess.run(
            f'ffmpeg -y -hide_banner -loglevel error -stream_loop -1 -i "{loop_wav.as_posix()}" '
            f'-t {ext_dur:.3f} -af "lowpass=f={lp_freq}" -ar {sr} -ac 2 "{seg_wav.as_posix()}"',
            shell=True,
            check=True,
        )
        loop_wav.unlink(missing_ok=True)
        seg_wavs.append(seg_wav)

    # Chain acrossfade across all segments
    inputs = " ".join(f'-i "{w.as_posix()}"' for w in seg_wavs)
    total_dur = sum(d for _, d in segments)
    fade_out_st = max(1.0, total_dur - 4.0)
    if len(seg_wavs) == 1:
        fc = f"[0:a]afade=t=in:st=0:d=1.5,afade=t=out:st={fade_out_st:.2f}:d=4.0[out]"
    else:
        parts = []
        prev = "[0:a]"
        for i in range(1, len(seg_wavs)):
            nxt = f"[{i}:a]"
            out_lbl = f"[m{i}]" if i < len(seg_wavs) - 1 else "[merged]"
            parts.append(f"{prev}{nxt}acrossfade=d={xfade}:c1=tri:c2=tri{out_lbl}")
            prev = out_lbl
        parts.append(f"[merged]afade=t=in:st=0:d=1.5,afade=t=out:st={fade_out_st:.2f}:d=4.0[out]")
        fc = ";".join(parts)

    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error {inputs} -filter_complex "{fc}" '
        f'-map "[out]" -ar {sr} -ac 2 -c:a libmp3lame -b:a 128k "{out_mp3.as_posix()}"',
        shell=True,
        check=True,
    )
    for w in seg_wavs:
        w.unlink(missing_ok=True)
    tmp_dir.rmdir()
    print(f"  Multi-Mood RPG BGM ready: {[(m, round(d, 1)) for m, d in segments]}")


if __name__ == "__main__":
    print("Dynamic VOICEVOX & Multi-Mood BGM Engine v2.1 ready.")
    print("Supported prosody profiles:", list(PROSODY_PROFILES.keys()))
