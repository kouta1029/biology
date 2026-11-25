"""Tests for BatchRenderer and resumption logic."""
import json
import shutil
from pathlib import Path
from unittest.mock import patch, MagicMock
from PIL import Image

from src.render.batch_renderer import run_batch_render


def test_batch_renderer_resumption(tmp_path):
    # Setup test scene spec
    spec_path = tmp_path / "test_spec.json"
    spec_data = {
        "scene_id": "TEST_BATCH_S01",
        "chapter_id": "C01",
        "start_frame": 1,
        "end_frame_exclusive": 6,  # 5 frames
        "fps": 30,
        "resolution": [640, 360],
        "engine": "CYCLES",
        "cycles_device": "CUDA",
        "samples": 16,
        "visual_goal": "Test batch rendering",
        "visual_type": "3d_animation",
        "action": {"action_type": "test_action"},
    }
    with open(spec_path, "w", encoding="utf-8") as f:
        json.dump(spec_data, f)

    job_dir = tmp_path / "drive_job"
    script_path = tmp_path / "mock_script.py"
    script_path.write_text("# mock", encoding="utf-8")

    # Side effect to simulate Blender creating a valid PNG frame
    def fake_render(cmd, **kwargs):
        # cmd has "--output", tmp_frame_path
        out_idx = cmd.index("--output") + 1
        out_path = Path(cmd[out_idx])
        out_path.parent.mkdir(parents=True, exist_ok=True)
        img = Image.new("RGB", (640, 360), color=(100, 150, 200))
        img.save(out_path)
        proc = MagicMock()
        proc.returncode = 0
        return proc

    with patch("subprocess.run", side_effect=fake_render):
        # 1. Render first 2 frames
        res1 = run_batch_render(
            scene_spec_path=spec_path,
            script_path=script_path,
            job_dir=job_dir,
            blender_bin="blender",
            device="CUDA",
            max_frames=2,
            make_video=False,
        )
        assert res1["completed_count"] == 2
        assert res1["status"] == "in_progress"

        # 2. Simulate disconnect and reconnect: run again to finish all frames
        res2 = run_batch_render(
            scene_spec_path=spec_path,
            script_path=script_path,
            job_dir=job_dir,
            blender_bin="blender",
            device="CUDA",
            make_video=False,
        )
        assert res2["completed_count"] == 5
        assert res2["status"] == "completed"

        # 3. Running again should detect 0 frames to render (skip completely)
        res3 = run_batch_render(
            scene_spec_path=spec_path,
            script_path=script_path,
            job_dir=job_dir,
            blender_bin="blender",
            device="CUDA",
            make_video=False,
        )
        assert res3["completed_count"] == 5
        assert res3["status"] == "completed"
