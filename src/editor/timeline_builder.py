"""G4 Timeline, SRT Subtitle, and Timing Table Builder from Script JSONL + WAV Audio.

Reads `narration_v2_line_id.jsonl` and measures real WAV durations in `audio/raw/CH##_L##.wav`
(or estimates provisional durations when WAV files are not yet generated).
Outputs:
- `timeline_v2.json`: Structured timeline with exact start/end seconds and chapter transitions.
- `subtitles_v2.srt`: YouTube separate-track full subtitles (no burned-in subtitles).
- `storyboard_timing_v2.md`: Chapter/line timing reference table for video editing.
"""
from __future__ import annotations

import argparse
import json
import wave
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple


DEFAULT_CHARS_PER_SEC = 5.5
DEFAULT_LINE_GAP_SEC = 0.45
DEFAULT_CHAPTER_GAP_SEC = 2.20


@dataclass
class TimelineEntry:
    line_id: str
    chapter: str
    chapter_title: str
    line_in_chapter: int
    global_index: int
    start_sec: float
    end_sec: float
    duration_sec: float
    duration_source: str  # "wav" or "estimated"
    text: str
    visual_note: str
    wav_path: Optional[str]


def get_wav_duration_sec(wav_path: Path) -> float:
    """Return exact duration in seconds of a PCM WAV file."""
    with wave.open(str(wav_path), "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate()
        if rate <= 0:
            raise ValueError(f"Invalid sample rate ({rate}) in {wav_path}")
        return frames / float(rate)


def estimate_duration_sec(text: str, chars_per_sec: float = DEFAULT_CHARS_PER_SEC) -> float:
    """Estimate Japanese narration duration from character count."""
    cleaned = text.strip()
    if not cleaned:
        return 1.0
    return max(1.5, round(len(cleaned) / chars_per_sec, 3))


def format_srt_timestamp(seconds: float) -> str:
    """Format seconds as SRT timestamp HH:MM:SS,mmm."""
    total_ms = max(0, int(round(seconds * 1000)))
    ms = total_ms % 1000
    total_s = total_ms // 1000
    s = total_s % 60
    total_m = total_s // 60
    m = total_m % 60
    h = total_m // 60
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def format_mmss(seconds: float) -> str:
    """Format seconds as MM:SS for storyboard tables."""
    total_s = max(0, int(round(seconds)))
    m = total_s // 60
    s = total_s % 60
    return f"{m:02d}:{s:02d}"


def build_timeline(
    script_jsonl: Path,
    audio_raw_dir: Path,
    *,
    chars_per_sec: float = DEFAULT_CHARS_PER_SEC,
    line_gap_sec: float = DEFAULT_LINE_GAP_SEC,
    chapter_gap_sec: float = DEFAULT_CHAPTER_GAP_SEC,
    require_wav: bool = False,
) -> Tuple[List[TimelineEntry], Dict[str, object]]:
    """Build synchronized timeline entries and summary metadata."""
    lines = [
        json.loads(line)
        for line in script_jsonl.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]

    entries: List[TimelineEntry] = []
    cursor = 0.0
    prev_chapter: Optional[str] = None
    wav_count = 0
    est_count = 0
    chapter_summaries: List[Dict[str, object]] = []
    current_ch_start = 0.0

    for idx, rec in enumerate(lines):
        ch = rec["chapter"]
        if prev_chapter is not None:
            if ch != prev_chapter:
                # Close previous chapter summary
                chapter_summaries.append({
                    "chapter": prev_chapter,
                    "start_sec": round(current_ch_start, 3),
                    "end_sec": round(cursor, 3),
                    "duration_sec": round(cursor - current_ch_start, 3),
                })
                cursor += chapter_gap_sec
                current_ch_start = cursor
            else:
                cursor += line_gap_sec

        line_id = rec["line_id"]
        wav_file = audio_raw_dir / f"{line_id}.wav"
        if wav_file.is_file():
            dur = round(get_wav_duration_sec(wav_file), 3)
            source = "wav"
            wav_rel = str(wav_file)
            wav_count += 1
        else:
            if require_wav:
                raise FileNotFoundError(f"Missing required WAV file: {wav_file}")
            dur = round(estimate_duration_sec(rec["text"], chars_per_sec), 3)
            source = "estimated"
            wav_rel = None
            est_count += 1

        start_sec = round(cursor, 3)
        end_sec = round(cursor + dur, 3)

        entries.append(
            TimelineEntry(
                line_id=line_id,
                chapter=ch,
                chapter_title=rec.get("chapter_title", ""),
                line_in_chapter=int(rec.get("line_in_chapter", idx + 1)),
                global_index=int(rec.get("global_index", idx + 1)),
                start_sec=start_sec,
                end_sec=end_sec,
                duration_sec=dur,
                duration_source=source,
                text=rec["text"],
                visual_note=rec.get("visual_note", ""),
                wav_path=wav_rel,
            )
        )
        cursor = end_sec
        prev_chapter = ch

    if prev_chapter is not None:
        chapter_summaries.append({
            "chapter": prev_chapter,
            "start_sec": round(current_ch_start, 3),
            "end_sec": round(cursor, 3),
            "duration_sec": round(cursor - current_ch_start, 3),
        })

    summary: Dict[str, object] = {
        "total_lines": len(entries),
        "wav_lines": wav_count,
        "estimated_lines": est_count,
        "is_final_audio_synced": est_count == 0 and wav_count > 0,
        "total_duration_sec": round(cursor, 3),
        "total_duration_mmss": format_mmss(cursor),
        "line_gap_sec": line_gap_sec,
        "chapter_gap_sec": chapter_gap_sec,
        "chapters": chapter_summaries,
    }
    return entries, summary


def export_timeline_artifacts(
    entries: List[TimelineEntry],
    summary: Dict[str, object],
    output_dir: Path,
) -> Dict[str, Path]:
    """Write timeline_v2.json, subtitles_v2.srt, and storyboard_timing_v2.md."""
    output_dir.mkdir(parents=True, exist_ok=True)

    json_path = output_dir / "timeline_v2.json"
    srt_path = output_dir / "subtitles_v2.srt"
    md_path = output_dir / "storyboard_timing_v2.md"

    # 1. JSON
    payload = {
        "summary": summary,
        "entries": [asdict(e) for e in entries],
    }
    json_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )

    # 2. SRT (YouTube separate subtitle track)
    srt_blocks = []
    for i, e in enumerate(entries, start=1):
        start_ts = format_srt_timestamp(e.start_sec)
        end_ts = format_srt_timestamp(e.end_sec)
        srt_blocks.append(f"{i}\n{start_ts} --> {end_ts}\n{e.text}\n")
    srt_path.write_text("\n".join(srt_blocks), encoding="utf-8", newline="\n")

    # 3. Markdown Timing Table
    mode_label = "実WAV同期済み（確定版）" if summary["is_final_audio_synced"] else "仮尺モード（WAV配置後に再実行で確定）"
    md_lines = [
        "# G4 タイムライン同期表（v2）",
        "",
        f"- **状態**：{mode_label}",
        f"- **総尺**：{summary['total_duration_mmss']}（{summary['total_duration_sec']}秒）",
        f"- **音声同期**：WAV {summary['wav_lines']}行 / 仮尺 {summary['estimated_lines']}行（全{summary['total_lines']}行）",
        f"- **間設定**：行間 {summary['line_gap_sec']}秒 / 章転換 {summary['chapter_gap_sec']}秒",
        "",
        "## 章別タイムコード一覧",
        "",
        "| 章 | 開始 | 終了 | 尺 |",
        "|---|---|---|---|",
    ]
    for ch_s in summary["chapters"]:  # type: ignore[index]
        md_lines.append(
            f"| {ch_s['chapter']} | {format_mmss(ch_s['start_sec'])} | {format_mmss(ch_s['end_sec'])} | {format_mmss(ch_s['duration_sec'])} |"
        )

    md_lines.extend([
        "",
        "## 全82行 タイムコード詳細",
        "",
        "| 行ID | 開始 | 終了 | 尺(秒) | 種別 | テロップ／図解メモ |",
        "|---|---|---|---|---|---|",
    ])
    for e in entries:
        src_badge = "WAV" if e.duration_source == "wav" else "仮"
        note = e.visual_note.replace("|", "｜") if e.visual_note else "—"
        md_lines.append(
            f"| `{e.line_id}` | {format_mmss(e.start_sec)} | {format_mmss(e.end_sec)} | {e.duration_sec:.2f} | {src_badge} | {note} |"
        )

    md_path.write_text("\n".join(md_lines) + "\n", encoding="utf-8", newline="\n")

    return {
        "json": json_path,
        "srt": srt_path,
        "markdown": md_path,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build G4 timeline and SRT subtitles from script JSONL and WAV files.")
    parser.add_argument(
        "--script",
        type=Path,
        default=Path("projects/herbivores/script/narration_v2_line_id.jsonl"),
        help="Path to narration JSONL file.",
    )
    parser.add_argument(
        "--audio-dir",
        type=Path,
        default=Path("projects/herbivores/audio/raw"),
        help="Directory containing CH##_L##.wav files.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path("projects/herbivores/timeline"),
        help="Output directory for timeline JSON, SRT, and Markdown.",
    )
    parser.add_argument(
        "--require-wav",
        action="store_true",
        help="Fail if any WAV file is missing.",
    )
    args = parser.parse_args()

    entries, summary = build_timeline(
        args.script,
        args.audio_dir,
        require_wav=args.require_wav,
    )
    outputs = export_timeline_artifacts(entries, summary, args.out_dir)
    print(
        f"Built timeline: {summary['total_lines']} lines, "
        f"total {summary['total_duration_mmss']} "
        f"(wav={summary['wav_lines']}, est={summary['estimated_lines']})"
    )
    for key, path in outputs.items():
        print(f"  {key}: {path}")


if __name__ == "__main__":
    main()
