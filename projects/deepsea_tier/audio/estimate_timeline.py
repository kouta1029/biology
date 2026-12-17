#!/usr/bin/env python3
"""
Provisional timeline for layout checks BEFORE VOICEVOX synthesis (no audio engine needed).

Writes studio/src/data/deepseaTierTimeline.json using the same gap rules as generate_audio_v2.py,
with each line's duration estimated from its character count. The file is marked "provisional": true.
Running generate_audio_v2.py afterwards overwrites it with the real, measured timeline — and because
the composition anchors every scene to line IDs, nothing else needs to change.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from scripts.audio.dynamic_audio_engine import PROSODY_PROFILES, infer_prosody_tag  # noqa: E402

FPS = 30
CHAPTER_GAP_SEC = 1.25
CHARS_PER_SEC_AT_NORMAL = 5.76  # measured on the v1 master (display chars / speech seconds)

META = ROOT / "projects" / "deepsea_tier" / "script" / "narration_v1_meta.json"
OUT = ROOT / "studio" / "src" / "data" / "deepseaTierTimeline.json"


def main() -> None:
    rows = json.loads(META.read_text(encoding="utf-8"))
    cursor = 0.25
    prev_ch = None
    lines, chapters, mutes = [], {}, []
    for row in rows:
        lid, ch = row["id"], row["chapter"]
        tag, dramatic = infer_prosody_tag(lid, row["display"], row.get("prosody", ""))
        prof = PROSODY_PROFILES[tag]
        if prev_ch is not None:
            gap = CHAPTER_GAP_SEC if ch != prev_ch else prof["pre_gap"]
            if dramatic and ch == prev_ch:
                mutes.append({
                    "start_frame": int(round(cursor * FPS)),
                    "end_frame": int(round((cursor + gap) * FPS)),
                    "reason": f"turning_point_before_{lid}",
                })
            cursor += gap
        prev_ch = ch
        rate = CHARS_PER_SEC_AT_NORMAL * prof["speedScale"] / PROSODY_PROFILES["NORMAL"]["speedScale"]
        dur = len(row["display"]) / rate
        s, e = cursor, cursor + dur
        lines.append({
            "id": lid, "chapter": ch, "prosody": tag,
            "start_sec": round(s, 3), "end_sec": round(e, 3),
            "start_frame": int(round(s * FPS)), "end_frame": int(round(e * FPS)),
            "text": row["display"],
        })
        chapters.setdefault(ch, {"start_frame": int(round(s * FPS)), "end_frame": int(round(e * FPS))})
        chapters[ch]["end_frame"] = int(round(e * FPS))
        cursor = e
    total = cursor + 1.2
    OUT.write_text(json.dumps({
        "project": "deepsea_tier_full",
        "provisional": True,
        "fps": FPS,
        "total_sec": round(total, 3),
        "total_frames": int(round(total * FPS)),
        "chapters": chapters,
        "bgm_mute_windows": mutes,
        "lines": lines,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"provisional timeline: {total:.1f}s ({int(total // 60)}m{total % 60:04.1f}s), {len(lines)} lines -> {OUT}")


if __name__ == "__main__":
    main()
