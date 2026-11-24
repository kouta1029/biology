"""Tests for JobManager recovery, FFmpeg composition, and Benchmark estimation."""
import os
import shutil
from pathlib import Path
from PIL import Image, ImageDraw
import pytest

from src.render.job_manager import JobManager, calculate_job_id, verify_image_integrity
from src.editor.composer import compose_sequence_to_mp4, probe_video, verify_video_decode
from src.render.benchmark import BenchmarkRunner, calculate_projection


def test_job_id_and_manifest_recovery(tmp_path):
    target_dir = tmp_path / "job_test"
    job_id = calculate_job_id("C02_S004", "commit123", (640, 360), 32, "CYCLES")
    assert job_id.startswith("JOB_C02_S004_")

    manager = JobManager(
        job_id=job_id,
        scene_id="C02_S004",
        start_frame=1,
        end_frame_exclusive=6,  # 5 frames: 1, 2, 3, 4, 5
        target_dir=target_dir,
        resolution=(640, 360),
    )

    # Create dummy rendered frames and commit them
    temp_dir = tmp_path / "temp_render"
    temp_dir.mkdir()

    for f in range(1, 6):
        temp_img = temp_dir / f"f_{f:04d}.png"
        img = Image.new("RGB", (640, 360), color=(f * 40, 100, 150))
        img.save(temp_img)
        success = manager.commit_frame(f, temp_img)
        assert success is True

    # Check that all 5 frames are completed
    missing = manager.scan_recovery()
    assert len(missing) == 0
    assert manager.manifest["status"] == "completed"

    # Simulate interruption:
    # 1. Delete frame 3
    frame_3_path = manager.get_frame_path(3)
    frame_3_path.unlink()

    # 2. Corrupt frame 4 (overwrite with invalid garbage bytes)
    frame_4_path = manager.get_frame_path(4)
    with open(frame_4_path, "wb") as f:
        f.write(b"NOT_A_VALID_PNG_FILE_CONTENT")

    # Rescan recovery
    missing_after_interruption = manager.scan_recovery()
    assert missing_after_interruption == [3, 4], f"Expected [3, 4] missing, got {missing_after_interruption}"
    assert manager.manifest["status"] == "in_progress"

    # Now recover frame 3 and frame 4
    for f in [3, 4]:
        temp_img = temp_dir / f"recovered_{f:04d}.png"
        img = Image.new("RGB", (640, 360), color=(f * 40, 100, 150))
        img.save(temp_img)
        assert manager.commit_frame(f, temp_img) is True

    final_missing = manager.scan_recovery()
    assert len(final_missing) == 0
    assert manager.manifest["status"] == "completed"


def test_ffmpeg_composition_and_decode(tmp_path):
    frames_dir = tmp_path / "video_frames"
    frames_dir.mkdir()

    # Generate 15 test frames (0.5 seconds at 30 fps)
    for i in range(1, 16):
        frame_file = frames_dir / f"f_{i:04d}.png"
        img = Image.new("RGB", (320, 240), color=(i * 15, 120, 200))
        draw = ImageDraw.Draw(img)
        draw.text((20, 20), f"Frame {i}", fill=(255, 255, 255))
        img.save(frame_file)

    output_mp4 = tmp_path / "output.mp4"
    frame_pattern = frames_dir / "f_%04d.png"

    # Compose to MP4
    res = compose_sequence_to_mp4(str(frame_pattern), output_mp4, fps=30)
    assert res["status"] == "success"
    assert output_mp4.exists()

    # Probe video
    probe = probe_video(output_mp4)
    assert probe["width"] == 320
    assert probe["height"] == 240
    assert probe["codec_name"] == "h264"
    assert probe["duration"] > 0.4

    # Full decode test
    is_valid, msg = verify_video_decode(output_mp4)
    assert is_valid is True, f"Video decode test failed: {msg}"


def test_benchmark_runner(tmp_path):
    runner = BenchmarkRunner(output_dir=tmp_path)
    runner.record_run("360p", (640, 360), 16, 0.85, 120000, "NVIDIA Tesla T4", 15.0)
    runner.record_run("720p", (1280, 720), 32, 2.40, 450000, "NVIDIA Tesla T4", 15.0)
    runner.record_run("1080p", (1920, 1080), 64, 6.50, 1100000, "NVIDIA Tesla T4", 15.0)

    json_file = runner.save_benchmark_json(tmp_path / "benchmark.json")
    md_file = runner.generate_report_md(tmp_path / "qc_report.md")

    assert json_file.exists()
    assert md_file.exists()

    content = md_file.read_text(encoding="utf-8")
    assert "Tesla T4" in content
    assert "1080p" in content
