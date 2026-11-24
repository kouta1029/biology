"""Atomic Job Management, Manifest Tracking, and Resumption for Image Sequence Rendering.

Implements design.md Section 04 & Section 05:
- Deterministic job_id calculation based on scene spec, commit hash, and render parameters.
- Two-stage atomic frame write (temp directory -> verified -> target directory).
- Resumption capability: detects missing or corrupted frames on restart.
"""
import os
import sys
import json
import hashlib
import shutil
from pathlib import Path
from typing import List, Dict, Any, Optional, Set
from PIL import Image


def calculate_job_id(scene_id: str, commit_hash: str, resolution: tuple[int, int], samples: int, engine: str) -> str:
    """Calculate deterministic job ID."""
    token = f"{scene_id}_{commit_hash}_{resolution[0]}x{resolution[1]}_{samples}_{engine}"
    h = hashlib.sha256(token.encode("utf-8")).hexdigest()[:12]
    return f"JOB_{scene_id}_{h}"


def verify_image_integrity(filepath: str | Path, expected_resolution: Optional[tuple[int, int]] = None) -> bool:
    """Check if PNG file exists, is non-empty, and can be read by PIL without corruption."""
    path = Path(filepath)
    if not path.is_file() or path.stat().st_size < 100:
        return False
    try:
        with Image.open(path) as img:
            img.verify()  # Verify image integrity
        # Re-open to inspect size after verify() closes the file
        with Image.open(path) as img:
            if expected_resolution is not None and img.size != expected_resolution:
                return False
        return True
    except Exception:
        return False


class JobManager:
    """Manages frame rendering state, manifest persistence, and recovery."""

    def __init__(self, job_id: str, scene_id: str, start_frame: int, end_frame_exclusive: int,
                 target_dir: str | Path, resolution: tuple[int, int] = (1920, 1080),
                 commit_hash: str = "HEAD"):
        self.job_id = job_id
        self.scene_id = scene_id
        self.start_frame = start_frame
        self.end_frame_exclusive = end_frame_exclusive
        self.target_dir = Path(target_dir)
        self.resolution = resolution
        self.commit_hash = commit_hash

        self.frames_dir = self.target_dir / "frames"
        self.manifest_path = self.target_dir / "manifest.json"
        self.frames_dir.mkdir(parents=True, exist_ok=True)

        self.manifest: Dict[str, Any] = self._load_or_init_manifest()

    def _load_or_init_manifest(self) -> Dict[str, Any]:
        if self.manifest_path.exists():
            try:
                with open(self.manifest_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass

        total_frames = self.end_frame_exclusive - self.start_frame
        manifest = {
            "job_id": self.job_id,
            "scene_id": self.scene_id,
            "commit_hash": self.commit_hash,
            "start_frame": self.start_frame,
            "end_frame_exclusive": self.end_frame_exclusive,
            "total_frames": total_frames,
            "resolution": list(self.resolution),
            "completed_frames": [],
            "status": "pending",
        }
        self._save_manifest(manifest)
        return manifest

    def _save_manifest(self, manifest: Dict[str, Any]):
        tmp_path = self.manifest_path.with_suffix(".json.tmp")
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2)
        shutil.move(str(tmp_path), str(self.manifest_path))

    def get_frame_path(self, frame_num: int) -> Path:
        return self.frames_dir / f"f_{frame_num:04d}.png"

    def scan_recovery(self) -> List[int]:
        """Inspect actual files on disk and return list of missing or invalid frames."""
        missing_or_corrupt: List[int] = []
        valid_frames: List[int] = []

        for f in range(self.start_frame, self.end_frame_exclusive):
            frame_path = self.get_frame_path(f)
            if verify_image_integrity(frame_path, expected_resolution=self.resolution):
                valid_frames.append(f)
            else:
                missing_or_corrupt.append(f)

        self.manifest["completed_frames"] = sorted(valid_frames)
        if len(missing_or_corrupt) == 0:
            self.manifest["status"] = "completed"
        elif len(valid_frames) > 0:
            self.manifest["status"] = "in_progress"
        else:
            self.manifest["status"] = "pending"

        self._save_manifest(self.manifest)
        return missing_or_corrupt

    def commit_frame(self, frame_num: int, temp_file_path: str | Path) -> bool:
        """Atomically verify and move temp frame into the target frames directory."""
        temp_path = Path(temp_file_path)
        if not verify_image_integrity(temp_path, expected_resolution=self.resolution):
            return False

        target_path = self.get_frame_path(frame_num)
        shutil.copy2(str(temp_path), str(target_path))

        # Verify target
        if not verify_image_integrity(target_path, expected_resolution=self.resolution):
            return False

        # Add to manifest
        completed = set(self.manifest.get("completed_frames", []))
        completed.add(frame_num)
        self.manifest["completed_frames"] = sorted(list(completed))

        if len(self.manifest["completed_frames"]) == (self.end_frame_exclusive - self.start_frame):
            self.manifest["status"] = "completed"
        else:
            self.manifest["status"] = "in_progress"

        self._save_manifest(self.manifest)
        return True
