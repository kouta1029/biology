"""Batch Frame Renderer with Atomic Google Drive Persistence and Auto-Recovery.

Supports seamless resumption across Colab runtime reconnects:
- Scans target Google Drive directory for verified existing frames.
- Renders only missing/corrupted frames.
- Enforces --python-use-system-env, --python-exit-code 1, and PYTHONPATH injection.
- Atomically commits each rendered frame and updates manifest.
- Automatically encodes MP4 with FFmpeg and performs decode verification on completion.
"""
import os
import sys
import json
import shutil
import subprocess
import argparse
from pathlib import Path
from typing import Dict, Any, Optional

from src.quality.schema import SceneSpec
from src.render.job_manager import JobManager, calculate_job_id
from src.editor.composer import compose_sequence_to_mp4, verify_video_decode
from src.render.blender_runner import (
    run_blender_script,
    resolve_blender_binary,
    get_project_root,
)


def run_batch_render(
    scene_spec_path: str | Path,
    script_path: str | Path,
    job_dir: str | Path,
    blender_bin: Optional[str | Path] = None,
    device: str = "CUDA",
    commit_hash: str = "HEAD",
    max_frames: Optional[int] = None,
    make_video: bool = True,
    fps: int = 30,
) -> Dict[str, Any]:
    spec_path = Path(scene_spec_path)
    if not spec_path.exists():
        raise FileNotFoundError(f"Scene specification not found: {spec_path}")

    with open(spec_path, "r", encoding="utf-8") as f:
        spec_data = json.load(f)
    scene_spec = SceneSpec(**spec_data)

    target_job_dir = Path(job_dir)
    target_job_dir.mkdir(parents=True, exist_ok=True)

    resolved_bin = resolve_blender_binary(blender_bin)

    job_id = calculate_job_id(
        scene_id=scene_spec.scene_id,
        commit_hash=commit_hash,
        resolution=scene_spec.resolution,
        samples=scene_spec.samples,
        engine=scene_spec.engine,
    )

    manager = JobManager(
        job_id=job_id,
        scene_id=scene_spec.scene_id,
        start_frame=scene_spec.start_frame,
        end_frame_exclusive=scene_spec.end_frame_exclusive,
        target_dir=target_job_dir,
        resolution=scene_spec.resolution,
        commit_hash=commit_hash,
    )

    # 1. Recovery scan
    missing_frames = manager.scan_recovery()
    total_frames = scene_spec.end_frame_exclusive - scene_spec.start_frame
    completed_count = len(manager.manifest.get("completed_frames", []))

    print("==================================================")
    print(f"[JOB ID] {job_id}")
    print(f"[SCENE] {scene_spec.scene_id} ({scene_spec.visual_goal})")
    print(f"[BLENDER] {resolved_bin}")
    print(f"[PROGRESS] {completed_count}/{total_frames} frames already completed.")
    print(f"[REMAINING] {len(missing_frames)} frames to render.")
    print("==================================================")

    if max_frames is not None and max_frames > 0:
        missing_frames = missing_frames[:max_frames]

    tmp_dir = Path("/content/tmp_render_frames" if os.path.exists("/content") else "tmp_render_frames")
    tmp_dir.mkdir(parents=True, exist_ok=True)

    # 2. Render missing frames
    for idx, frame_num in enumerate(missing_frames, 1):
        tmp_frame_path = tmp_dir / f"tmp_f_{frame_num:04d}.png"
        print(f"[{idx}/{len(missing_frames)}] Rendering Frame {frame_num}...")

        script_args = [
            "--frame", str(frame_num),
            "--output", str(tmp_frame_path),
            "--samples", str(scene_spec.samples),
            "--res-x", str(scene_spec.resolution[0]),
            "--res-y", str(scene_spec.resolution[1]),
            "--device", device,
        ]

        # Use unified runner: checks returncode, logs errors, and verifies output existence
        run_blender_script(
            script_path=script_path,
            script_args=script_args,
            blender_bin=resolved_bin,
            expected_output=tmp_frame_path,
        )

        # Atomic commit to target Drive directory
        committed = manager.commit_frame(frame_num, tmp_frame_path)
        if not committed:
            raise RuntimeError(f"Integrity check failed when committing frame {frame_num}")

        if tmp_frame_path.exists():
            tmp_frame_path.unlink()

    # 3. Final status check & video encoding
    final_missing = manager.scan_recovery()
    mp4_result = None

    if len(final_missing) == 0 and make_video:
        print("[COMPOSING VIDEO] All frames completed! Encoding H.264 MP4 with FFmpeg...")
        frame_pattern = target_job_dir / "frames" / "f_%04d.png"
        output_mp4 = target_job_dir / "preview.mp4"
        mp4_result = compose_sequence_to_mp4(str(frame_pattern), output_mp4, fps=fps)
        is_valid, msg = verify_video_decode(output_mp4)
        print(f"[DECODE VERIFICATION] {is_valid}: {msg}")
        if not is_valid:
            raise RuntimeError(f"Video verification failed: {msg}")
        print(f"[SUCCESS] Preview video saved at: {output_mp4}")

    return {
        "job_id": job_id,
        "completed_count": len(manager.manifest.get("completed_frames", [])),
        "total_frames": total_frames,
        "status": manager.manifest["status"],
        "video": mp4_result,
    }


def parse_args():
    parser = argparse.ArgumentParser(description="Batch Frame Renderer with Google Drive Persistence")
    parser.add_argument("--spec", required=True, help="Path to SceneSpec JSON")
    parser.add_argument("--script", required=True, help="Path to Blender scene generator script")
    parser.add_argument("--job-dir", required=True, help="Target storage directory on Drive")
    parser.add_argument("--blender-bin", default=None, help="Blender executable path (optional)")
    parser.add_argument("--device", default="CUDA", choices=["CUDA", "OPTIX"])
    parser.add_argument("--commit-hash", default="HEAD")
    parser.add_argument("--max-frames", type=int, default=None)
    parser.add_argument("--fps", type=int, default=30)
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    run_batch_render(
        scene_spec_path=args.spec,
        script_path=args.script,
        job_dir=args.job_dir,
        blender_bin=args.blender_bin,
        device=args.device,
        commit_hash=args.commit_hash,
        max_frames=args.max_frames,
        fps=args.fps,
    )
