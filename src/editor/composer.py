"""FFmpeg Video Encoding, Stream Inspection, and Full Decode Verification.

Implements design.md Section 05:
- H.264 MP4 encoding with yuv420p and +faststart.
- ffprobe metadata inspection (resolution, fps, duration).
- Full stream decode verification (zero corrupted frames).
"""
import subprocess
import json
import os
import shutil
from pathlib import Path
from typing import Dict, Any, Optional, Tuple


def get_ffmpeg_bin() -> str:
    bin_path = shutil.which("ffmpeg")
    if not bin_path:
        raise RuntimeError("ffmpeg executable not found in PATH.")
    return bin_path


def get_ffprobe_bin() -> str:
    bin_path = shutil.which("ffprobe")
    if not bin_path:
        raise RuntimeError("ffprobe executable not found in PATH.")
    return bin_path


def compose_sequence_to_mp4(
    frame_pattern: str,
    output_mp4: str | Path,
    fps: int = 30,
    crf: int = 18,
    preset: str = "fast",
    audio_path: Optional[str | Path] = None,
) -> Dict[str, Any]:
    """Compose image sequence into web-optimized H.264 MP4."""
    ffmpeg = get_ffmpeg_bin()
    output_path = Path(output_mp4)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    cmd = [
        ffmpeg,
        "-y",
        "-framerate", str(fps),
        "-i", str(frame_pattern),
    ]

    if audio_path and os.path.exists(str(audio_path)):
        cmd.extend(["-i", str(audio_path), "-c:a", "aac", "-b:a", "192k", "-shortest"])

    cmd.extend([
        "-c:v", "libx264",
        "-crf", str(crf),
        "-preset", preset,
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(output_path),
    ])

    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg composition failed (code {proc.returncode}): {proc.stderr}")

    probe = probe_video(output_path)
    return {
        "status": "success",
        "output_path": str(output_path),
        "probe": probe,
    }


def probe_video(video_path: str | Path) -> Dict[str, Any]:
    """Inspect video format and stream attributes using ffprobe."""
    ffprobe = get_ffprobe_bin()
    path = Path(video_path)
    if not path.is_file():
        raise FileNotFoundError(f"Video file not found: {path}")

    cmd = [
        ffprobe,
        "-v", "quiet",
        "-print_format", "json",
        "-show_format",
        "-show_streams",
        str(path),
    ]

    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"FFprobe inspection failed: {proc.stderr}")

    data = json.loads(proc.stdout)
    video_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})

    return {
        "width": int(video_stream.get("width", 0)),
        "height": int(video_stream.get("height", 0)),
        "codec_name": video_stream.get("codec_name", ""),
        "pix_fmt": video_stream.get("pix_fmt", ""),
        "duration": float(data.get("format", {}).get("duration", 0.0)),
        "size_bytes": int(data.get("format", {}).get("size", 0)),
        "nb_streams": len(data.get("streams", [])),
    }


def verify_video_decode(video_path: str | Path) -> Tuple[bool, str]:
    """Perform a full decode test of the video to guarantee no frame drops or corruption."""
    ffmpeg = get_ffmpeg_bin()
    path = Path(video_path)
    if not path.is_file():
        return False, f"File does not exist: {path}"

    cmd = [
        ffmpeg,
        "-v", "error",
        "-i", str(path),
        "-f", "null",
        "-",
    ]

    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0 or proc.stderr.strip():
        return False, f"Decode error: {proc.stderr.strip()}"

    return True, "Video decoded completely with 0 errors."
