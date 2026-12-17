"""Lightweight local unit tests for Colab video assembler & Whisper sync (no heavy encoding locally)."""
import json
from pathlib import Path

from src.editor.video_assembler import (
    BLOCK_VISUAL_PLAN,
    EXPECTED_BLOCK_ORDER,
    compute_cue_durations,
    verify_all_planned_assets_exist,
)
from src.editor.whisper_sync import (
    SYNCED_BLOCK_CUES,
    TimedSegment,
    align_cues_to_segments,
    detect_block_identity,
    export_synced_srt,
)


def test_all_planned_assets_exist_in_workspace():
    assets_root = Path("projects/herbivores/assets")
    missing = verify_all_planned_assets_exist(assets_root)
    assert missing == [], f"Missing visual assets referenced in video_assembler: {missing}"


def test_all_synced_v2_assets_exist_in_workspace():
    assets_root = Path("projects/herbivores/assets")
    for key in EXPECTED_BLOCK_ORDER:
        assert key in SYNCED_BLOCK_CUES
        for cue in SYNCED_BLOCK_CUES[key]:
            assert (assets_root / cue.rel_path).is_file(), f"Missing v2 asset: {cue.rel_path}"


def test_cue_durations_match_audio_length():
    for block_key in EXPECTED_BLOCK_ORDER:
        assert block_key in BLOCK_VISUAL_PLAN
        pairs = compute_cue_durations(block_key, 120.0)
        total = sum(d for _, d in pairs)
        assert abs(total - 120.0) < 0.05
        assert all(d >= 1.0 for _, d in pairs)


def test_whisper_keyword_sync_and_block_identity(tmp_path: Path):
    segs = [
        TimedSegment(0.0, 6.0, "アフリカの草原に、巨大なゾウが立っています。6トン近くに達します。"),
        TimedSegment(6.5, 11.0, "隣に置いて比べたいのは190キロほどのオスライオン。"),
        TimedSegment(11.2, 15.0, "体重を比べるとおよそ30倍です。"),
        TimedSegment(16.0, 22.0, "ライオンは肉を食べ、ゾウは草や木の葉を食べます。"),
    ]
    assert detect_block_identity(segs) == "01_ch01_ch02"

    cues = SYNCED_BLOCK_CUES["01_ch01_ch02"][:4]
    aligned = align_cues_to_segments(cues, segs, audio_duration_sec=25.0)
    assert len(aligned) == 4
    assert aligned[0][1] == 0.0
    assert aligned[1][1] == 6.5  # Lion starts exactly at 6.5s
    assert aligned[2][1] == 11.2  # 30x board starts exactly at 11.2s
    assert aligned[3][1] == 16.0  # Elephant feeding starts at 16.0s
    assert aligned[-1][2] == 25.0

    srt = export_synced_srt([(0.0, segs)], tmp_path / "out.srt")
    txt = srt.read_text(encoding="utf-8")
    assert "00:00:06,500 --> 00:00:11,000" in txt


def test_colab_final_video_notebook_is_valid_json():
    nb_path = Path("notebooks/build_final_video.ipynb")
    assert nb_path.is_file()
    nb = json.loads(nb_path.read_text(encoding="utf-8"))
    assert nb["nbformat"] == 4
    assert len(nb["cells"]) >= 4
