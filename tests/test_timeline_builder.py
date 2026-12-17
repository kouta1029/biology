"""Unit tests for G4 timeline and SRT subtitle builder."""
import json
import wave
from pathlib import Path

import pytest

from src.editor.timeline_builder import (
    build_timeline,
    export_timeline_artifacts,
    format_srt_timestamp,
)


def _write_silent_wav(path: Path, duration_sec: float, sample_rate: int = 24000) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    n_frames = int(round(duration_sec * sample_rate))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * n_frames)


def test_format_srt_timestamp():
    assert format_srt_timestamp(0.0) == "00:00:00,000"
    assert format_srt_timestamp(65.432) == "00:01:05,432"
    assert format_srt_timestamp(3661.5) == "01:01:01,500"


def test_build_timeline_with_real_wavs_and_chapter_gaps(tmp_path: Path):
    script_path = tmp_path / "script.jsonl"
    audio_dir = tmp_path / "raw"
    out_dir = tmp_path / "out"

    records = [
        {"line_id": "CH01_L01", "chapter": "CH01", "chapter_title": "導入", "line_in_chapter": 1, "global_index": 1, "text": "テスト一行目。", "visual_note": "[テロップ: 6000kg]"},
        {"line_id": "CH01_L02", "chapter": "CH01", "chapter_title": "導入", "line_in_chapter": 2, "global_index": 2, "text": "テスト二行目。", "visual_note": ""},
        {"line_id": "CH02_L01", "chapter": "CH02", "chapter_title": "ウシ", "line_in_chapter": 1, "global_index": 3, "text": "次章の一行目。", "visual_note": ""},
    ]
    script_path.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in records) + "\n", encoding="utf-8")

    _write_silent_wav(audio_dir / "CH01_L01.wav", 4.0)
    _write_silent_wav(audio_dir / "CH01_L02.wav", 3.5)
    _write_silent_wav(audio_dir / "CH02_L01.wav", 5.0)

    entries, summary = build_timeline(
        script_path,
        audio_dir,
        line_gap_sec=0.5,
        chapter_gap_sec=2.0,
        require_wav=True,
    )

    assert len(entries) == 3
    assert summary["is_final_audio_synced"] is True
    assert entries[0].start_sec == 0.0
    assert entries[0].end_sec == 4.0
    assert entries[1].start_sec == 4.5
    assert entries[1].end_sec == 8.0
    # Chapter gap of 2.0s between CH01 and CH02
    assert entries[2].start_sec == 10.0
    assert entries[2].end_sec == 15.0

    outputs = export_timeline_artifacts(entries, summary, out_dir)
    assert outputs["json"].is_file()
    assert outputs["srt"].is_file()
    assert outputs["markdown"].is_file()

    srt_content = outputs["srt"].read_text(encoding="utf-8")
    assert "00:00:00,000 --> 00:00:04,000" in srt_content
    assert "00:00:10,000 --> 00:00:15,000" in srt_content


def test_require_wav_raises_when_missing(tmp_path: Path):
    script_path = tmp_path / "script.jsonl"
    script_path.write_text(
        json.dumps({"line_id": "CH01_L01", "chapter": "CH01", "text": "欠損テスト"}, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    with pytest.raises(FileNotFoundError):
        build_timeline(script_path, tmp_path / "empty_audio", require_wav=True)


def test_production_v2_script_builds_cleanly(tmp_path: Path):
    prod_script = Path("projects/herbivores/script/narration_v2_line_id.jsonl")
    assert prod_script.is_file()
    entries, summary = build_timeline(prod_script, tmp_path / "no_wavs_yet")
    assert summary["total_lines"] == 82
    assert len(summary["chapters"]) == 9
    assert 900.0 <= float(summary["total_duration_sec"]) <= 1500.0
