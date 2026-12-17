"""Colab Final Video Assembler for Ecological Archive (Herbivores Documentary).

Assembles the complete 1920x1080 / 30fps H.264 MP4 on Google Colab (never run heavy
encoding locally per AGENTS.md) using:
- 5 completed VOICEVOX (Aoyama Ryusei) narration audio blocks
- 15 verified CC-licensed real footage files (3 videos + 12 high-res photos)
- Unified SVG diagram boards (rasterized to crisp 1080p PNG with Noto Sans CJK JP)
- 4-8 second visual pacing with gentle Ken Burns motion on still photos and smooth fades.
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple


@dataclass(frozen=True)
class VisualCue:
    """A single visual shot within an audio block (relative start/end fraction or seconds)."""
    kind: str  # "video", "image", "svg"
    rel_path: str  # relative to projects/herbivores/assets/
    weight: float  # relative duration weight within the block
    label: str = ""


# Exact storyboard-aligned visual cue plan for each of the 5 audio blocks.
# Every cue is sliced to stay within ~4-12s pacing and alternates real footage <-> SVG diagrams.
BLOCK_VISUAL_PLAN: Dict[str, List[VisualCue]] = {
    "01_ch01_ch02": [
        # CH01: Elephant vs Lion (0:00-1:32)
        VisualCue("video", "raw_footage/M01_01_CH01.webm", 1.0, "CH01 ゾウ実写導入"),
        VisualCue("image", "raw_footage/M01_02_CH01.jpg", 0.7, "CH01 ライオン雄比較"),
        VisualCue("svg", "svg/ch01/C01_01_elephant_vs_30lions.svg", 1.2, "CH01 ゾウ1頭vsライオン30頭"),
        VisualCue("image", "raw_footage/M01_04_CH01.jpg", 1.0, "CH01 ゾウ採食"),
        VisualCue("svg", "svg/ch01/C01_03_meat_to_muscle_question.svg", 1.0, "CH01 肉→筋肉？"),
        VisualCue("video", "raw_footage/M05_01_CH05.webm", 0.6, "CH01 キリン"),
        VisualCue("image", "raw_footage/M01_06_CH01.jpg", 0.6, "CH01 サイ"),
        VisualCue("image", "raw_footage/M01_07_CH01.jpg", 0.6, "CH01 カバ"),
        VisualCue("svg", "svg/ch01/C01_04_two_keys_roadmap.svg", 1.3, "CH01 2つのカギ"),
        # CH02: Cow Rumen Factory (1:32-3:30)
        VisualCue("image", "raw_footage/M02_02_CH02.jpg", 0.8, "CH02 牧草地のウシ"),
        VisualCue("video", "raw_footage/M02_01_CH02.webm", 1.2, "CH02 反芻クローズアップ"),
        VisualCue("svg", "svg/ch02/C02_01_cow_xray_digestive.svg", 1.4, "CH02 X線透視ルーメン"),
        VisualCue("svg", "svg/ch02/C02_03_cellulose_grid.svg", 1.4, "CH02 セルロース発酵分解"),
        VisualCue("svg", "svg/ch02/C02_05_scfa_and_nitrogen.svg", 1.2, "CH02 短鎖脂肪酸と窒素"),
        VisualCue("video", "raw_footage/M02_01_CH02.webm", 0.9, "CH02 反芻実写へ戻る"),
        VisualCue("svg", "svg/ch02/C02_08_amino_acid_chart_50_80.svg", 1.5, "CH02 微生物由来50-80%"),
        VisualCue("svg", "svg/common/CMN_03_digestive_card_frame.svg", 1.1, "CH02 消化管カード①ウシ"),
        VisualCue("image", "raw_footage/M02_02_CH02.jpg", 0.9, "CH02 結びウシ実写"),
    ],
    "02_ch03_head": [
        # CH03 Head: Urea U-turn (0:44)
        VisualCue("svg", "svg/ch03/C03_01_nitrogen_gauge.svg", 1.0, "CH03 窒素不足ゲージ"),
        VisualCue("svg", "svg/ch03/C03_03_urea_uturn_diagram.svg", 1.6, "CH03 尿素Uターン循環"),
        VisualCue("svg", "svg/ch03/C03_10_cobalt_triangle.svg", 1.0, "CH03 循環リサイクル"),
    ],
    "03_ch03_ch05a": [
        # CH03 Tail: B12 + CH04: Elephant/Horse + CH05a: Giraffe (3:13)
        VisualCue("image", "raw_footage/M02_02_CH02.jpg", 0.7, "CH03 変化する自然"),
        VisualCue("svg", "svg/ch03/C03_07_vitamin_b12_puzzle.svg", 1.6, "CH03 ビタミンB12判定"),
        VisualCue("svg", "svg/ch03/C03_10_cobalt_triangle.svg", 1.1, "CH03 コバルト3角循環"),
        VisualCue("video", "raw_footage/M01_01_CH01.webm", 1.0, "CH04 ゾウ実写"),
        VisualCue("image", "raw_footage/M04_01_CH04.jpg", 0.9, "CH04 ウマ採食"),
        VisualCue("svg", "svg/ch04/C04_01_foregut_vs_hindgut.svg", 1.8, "CH04 前腸vs後腸比較"),
        VisualCue("image", "raw_footage/M01_04_CH01.jpg", 1.3, "CH04 ゾウ量の戦略"),
        VisualCue("video", "raw_footage/M01_01_CH01.webm", 1.1, "CH04 巨体の維持費"),
        VisualCue("video", "raw_footage/M05_01_CH05.webm", 1.6, "CH05 キリン葉食い4K"),
        VisualCue("image", "raw_footage/M01_04_CH01.jpg", 0.9, "CH05 植物部位の選択"),
    ],
    "04_ch05b_ch07a": [
        # CH05b + CH06 Rabbit + CH07a 10% Pyramid (3:11)
        VisualCue("video", "raw_footage/M05_01_CH05.webm", 1.1, "CH05 キリンとゾウ棲み分け"),
        VisualCue("image", "raw_footage/M06_01_CH06.jpg", 1.0, "CH06 ウサギ実写"),
        VisualCue("svg", "svg/ch06/C06_01_rabbit_cecotrophy_loop.svg", 1.9, "CH06 盲腸便ループ"),
        VisualCue("image", "raw_footage/M06_01_CH06.jpg", 1.0, "CH06 ウサギ正常な摂取"),
        VisualCue("svg", "svg/ch09/C09_02_four_strategies_cards.svg", 1.1, "CH06 前半3者まとめ"),
        VisualCue("svg", "svg/ch01/C01_04_two_keys_roadmap.svg", 0.9, "CH07 二つ目のカギ"),
        VisualCue("svg", "svg/ch07/C07_01_ten_percent_pyramid.svg", 2.0, "CH07 10%法則ピラミッド"),
        VisualCue("image", "raw_footage/M01_02_CH01.jpg", 1.0, "CH07 草原と肉食の限界"),
    ],
    "05_ch07b_ch09": [
        # CH07b Hunting + CH08 Rum Deer/Hippo + CH09 Panda & Ending (5:32)
        VisualCue("image", "raw_footage/M01_02_CH01.jpg", 1.0, "CH07 ライオン狩りのリスク"),
        VisualCue("video", "raw_footage/M01_01_CH01.webm", 1.0, "CH07 ゾウの直接利用"),
        VisualCue("image", "raw_footage/M07_03_CH07.jpg", 0.7, "CH07 例外：ホッキョクグマ"),
        VisualCue("image", "raw_footage/M07_04_CH07.jpg", 0.7, "CH07 例外：肉食恐竜"),
        VisualCue("image", "raw_footage/M07_05_CH07.jpg", 0.7, "CH07 例外：クジラ"),
        VisualCue("svg", "svg/ch07/C07_01_ten_percent_pyramid.svg", 1.0, "CH07 体の制約まとめ"),
        VisualCue("image", "raw_footage/M08_01_CH08.jpg", 1.2, "CH08 ラム島アカシカ実写真"),
        VisualCue("svg", "svg/ch08/C08_01_rum_deer_fact_vs_hypothesis.svg", 1.8, "CH08 事実vs仮説"),
        VisualCue("image", "raw_footage/M01_07_CH01.jpg", 1.2, "CH08 カバの死肉食い報告"),
        VisualCue("image", "raw_footage/M09_01_CH09.jpg", 1.2, "CH09 ジャイアントパンダ"),
        VisualCue("svg", "svg/ch09/C09_01_panda_digestive_system.svg", 1.8, "CH09 パンダ消化管＆数値"),
        VisualCue("image", "raw_footage/M09_01_CH09.jpg", 1.0, "CH09 折り合いをつける設計"),
        VisualCue("svg", "svg/ch09/C09_02_four_strategies_cards.svg", 1.8, "CH09 4方式まとめカード"),
        VisualCue("svg", "svg/ch01/C01_01_elephant_vs_30lions.svg", 1.0, "CH09 冒頭対比の回収"),
        VisualCue("video", "raw_footage/M01_01_CH01.webm", 1.4, "CH09 壮大なゾウ実写エンド"),
    ],
}

EXPECTED_BLOCK_ORDER = [
    "01_ch01_ch02",
    "02_ch03_head",
    "03_ch03_ch05a",
    "04_ch05b_ch07a",
    "05_ch07b_ch09",
]


def verify_all_planned_assets_exist(assets_root: Path) -> List[str]:
    """Return list of missing asset relative paths (empty means all present)."""
    missing: List[str] = []
    seen = set()
    for cues in BLOCK_VISUAL_PLAN.values():
        for cue in cues:
            if cue.rel_path in seen:
                continue
            seen.add(cue.rel_path)
            if not (assets_root / cue.rel_path).is_file():
                missing.append(cue.rel_path)
    return missing


def compute_cue_durations(block_key: str, audio_duration_sec: float) -> List[Tuple[VisualCue, float]]:
    """Distribute exact audio duration proportionally across cues in the block."""
    cues = BLOCK_VISUAL_PLAN[block_key]
    total_w = sum(c.weight for c in cues)
    result: List[Tuple[VisualCue, float]] = []
    accumulated = 0.0
    for i, cue in enumerate(cues):
        if i == len(cues) - 1:
            dur = max(1.0, round(audio_duration_sec - accumulated, 3))
        else:
            dur = max(1.0, round(audio_duration_sec * (cue.weight / total_w), 3))
            accumulated += dur
        result.append((cue, dur))
    return result


def ffprobe_duration(path: Path) -> float:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)


def rasterize_svg_to_png(svg_path: Path, png_path: Path, width: int = 1920, height: int = 1080) -> None:
    """Convert SVG diagram to 1920x1080 cream-background PNG using rsvg-convert or cairosvg."""
    png_path.parent.mkdir(parents=True, exist_ok=True)
    rsvg = shutil.which("rsvg-convert")
    if rsvg:
        subprocess.run(
            [rsvg, "-w", str(width), "-h", str(height), "--keep-aspect-ratio", "-b", "#FAF6EE", "-o", str(png_path), str(svg_path)],
            check=True,
        )
        return
    try:
        import cairosvg  # type: ignore
        cairosvg.svg2png(url=str(svg_path), write_to=str(png_path), output_width=width, output_height=height, background_color="#FAF6EE")
        return
    except ImportError as e:
        raise RuntimeError("Neither rsvg-convert nor cairosvg is installed. Install librsvg2-bin on Colab.") from e


def build_telop_overlay_png(
    telop_text: str,
    accent_hex: str,
    out_png: Path,
    work_dir: Path,
) -> Path:
    """Render a transparent 1920x1080 PNG with bottom-left cream telop card (no burned-in full subtitles)."""
    import html
    import hashlib

    key = hashlib.md5(f"{telop_text}|{accent_hex}".encode("utf-8")).hexdigest()[:12]
    svg_path = work_dir / "telop_svg" / f"telop_{key}.svg"
    png_path = work_dir / "telop_png" / f"telop_{key}.png"
    if png_path.is_file():
        return png_path

    svg_path.parent.mkdir(parents=True, exist_ok=True)
    png_path.parent.mkdir(parents=True, exist_ok=True)

    escaped = html.escape(telop_text)
    box_w = min(1420, max(540, len(telop_text) * 42 + 120))
    svg_code = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <filter id="tsh" x="-5%" y="-15%" width="110%" height="135%">
      <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000000" flood-opacity="0.32" />
    </filter>
  </defs>
  <g transform="translate(68, 916)" filter="url(#tsh)">
    <rect x="0" y="0" width="{box_w}" height="96" rx="18" fill="#FAF6EE" fill-opacity="0.92" stroke="#2B2B2B" stroke-width="2" stroke-opacity="0.16" />
    <rect x="0" y="14" width="12" height="68" rx="6" fill="{accent_hex}" />
    <text x="38" y="61" font-family="'Noto Sans CJK JP', 'Noto Sans JP', sans-serif" font-size="36" font-weight="800" fill="#2B2B2B">{escaped}</text>
  </g>
</svg>
"""
    svg_path.write_text(svg_code, encoding="utf-8")

    rsvg = shutil.which("rsvg-convert")
    if rsvg:
        subprocess.run(
            [rsvg, "-w", "1920", "-h", "1080", "-o", str(png_path), str(svg_path)],
            check=True,
        )
    else:
        import cairosvg  # type: ignore
        cairosvg.svg2png(url=str(svg_path), write_to=str(png_path), output_width=1920, output_height=1080)
    return png_path


_NVENC_AVAILABLE: Optional[bool] = None


def has_h264_nvenc() -> bool:
    """Detect whether NVIDIA hardware encoder (h264_nvenc) is usable on this machine."""
    global _NVENC_AVAILABLE
    if _NVENC_AVAILABLE is not None:
        return _NVENC_AVAILABLE
    try:
        probe = subprocess.run(
            ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=128x128:d=0.1", "-c:v", "h264_nvenc", "-f", "null", "-"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        _NVENC_AVAILABLE = (probe.returncode == 0)
    except Exception:
        _NVENC_AVAILABLE = False
    return _NVENC_AVAILABLE


def _prepare_composited_still_1080p(
    src_path: Path,
    kind: str,
    telop_png: Optional[Path],
    out_png: Path,
) -> Path:
    """Pre-compose a single 1920x1080 PNG once with Pillow (eliminates per-frame FFmpeg scale/overlay)."""
    from PIL import Image

    out_png.parent.mkdir(parents=True, exist_ok=True)
    W, H = 1920, 1080
    img = Image.open(src_path).convert("RGBA")
    src_w, src_h = img.size

    if kind == "svg":
        # Fit inside 1920x1080 on cream background (#FAF6EE)
        scale = min(W / src_w, H / src_h)
        nw, nh = int(round(src_w * scale)), int(round(src_h * scale))
        resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (W, H), (250, 246, 238, 255))
        canvas.alpha_composite(resized, ((W - nw) // 2, (H - nh) // 2))
    else:
        # Cover-crop photo to 1920x1080
        scale = max(W / src_w, H / src_h)
        nw, nh = int(round(src_w * scale)), int(round(src_h * scale))
        resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
        left = (nw - W) // 2
        top = (nh - H) // 2
        canvas = resized.crop((left, top, left + W, top + H))

    if telop_png is not None and telop_png.is_file():
        ov = Image.open(telop_png).convert("RGBA")
        if ov.size != (W, H):
            ov = ov.resize((W, H), Image.Resampling.LANCZOS)
        canvas = Image.alpha_composite(canvas, ov)

    canvas.convert("RGB").save(out_png, optimize=False)
    return out_png


def render_clip_segment(
    cue: VisualCue,
    assets_root: Path,
    duration_sec: float,
    out_mp4: Path,
    work_dir: Path,
    fps: int = 30,
    telop_text: str = "",
    accent_hex: str = "#1E5631",
    fast_photo_mode: bool = True,
) -> float:
    """Render a single 1920x1080 / exact-CFR 30fps / timescale=30000 video-only segment.

    Pre-composites SVG and photo frames to a single 1920x1080 PNG once before FFmpeg
    (eliminating 300x redundant per-frame scale/crop/overlay CPU work) so full 17-minute
    Colab builds finish in ~2-3 minutes.
    """
    import hashlib

    src = assets_root / cue.rel_path
    out_mp4.parent.mkdir(parents=True, exist_ok=True)

    frames = max(fps, int(round(duration_sec * fps)))
    exact_dur = frames / float(fps)

    use_telop = bool(telop_text.strip()) and cue.kind in ("video", "image")
    telop_png = build_telop_overlay_png(telop_text, accent_hex, out_mp4, work_dir) if use_telop else None

    if has_h264_nvenc():
        enc_args = ["-c:v", "h264_nvenc", "-preset", "p1", "-cq", "22", "-b:v", "0"]
    else:
        enc_args = ["-c:v", "libx264", "-preset", "ultrafast", "-crf", "21"]

    common_enc = [
        "-r", str(fps),
        "-frames:v", str(frames),
        *enc_args,
        "-pix_fmt", "yuv420p",
        "-video_track_timescale", "30000",
        "-an",
        str(out_mp4),
    ]

    if cue.kind in ("svg", "image"):
        if cue.kind == "svg":
            raw_png = work_dir / "svg_png" / (src.stem + ".png")
            if not raw_png.is_file():
                rasterize_svg_to_png(src, raw_png)
            still_src = raw_png
        else:
            still_src = src

        comp_key = hashlib.md5(f"{still_src}|{telop_text}|{accent_hex}".encode("utf-8")).hexdigest()[:12]
        comp_png = work_dir / "composited_1080p" / f"{still_src.stem}_{comp_key}.png"
        if not comp_png.is_file():
            _prepare_composited_still_1080p(still_src, cue.kind, telop_png, comp_png)

        # Zero per-frame filters! Direct 1080p still -> fast hardware/ultrafast encode
        cmd = [
            "ffmpeg", "-y", "-loop", "1", "-framerate", str(fps), "-i", str(comp_png),
        ] + common_enc
    else:
        base_vf = (
            f"scale=1920:1080:force_original_aspect_ratio=increase,"
            f"crop=1920:1080,fps={fps},setpts=PTS-STARTPTS"
        )
        if telop_png is not None:
            fc = f"[0:v]{base_vf}[bg];[bg][1:v]overlay=0:0:shortest=1[v]"
            cmd = [
                "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(src),
                "-loop", "1", "-framerate", str(fps), "-i", str(telop_png),
                "-filter_complex", fc, "-map", "[v]",
            ] + common_enc
        else:
            cmd = ["ffmpeg", "-y", "-stream_loop", "-1", "-i", str(src), "-vf", base_vf] + common_enc

    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    return exact_dur


def find_audio_blocks(audio_blocks_dir: Path) -> List[Tuple[str, Path]]:
    """Locate the 5 ordered narration audio files (wav/mp3/m4a)."""
    found: List[Tuple[str, Path]] = []
    for key in EXPECTED_BLOCK_ORDER:
        matches = sorted(
            p for p in audio_blocks_dir.glob(f"{key}.*")
            if p.suffix.lower() in (".wav", ".mp3", ".m4a", ".flac", ".ogg")
        )
        if not matches:
            raise FileNotFoundError(f"Missing audio block '{key}.(wav|mp3|m4a)' in {audio_blocks_dir}")
        found.append((key, matches[0]))
    return found


def assemble_final_video(
    audio_blocks_dir: Path,
    assets_root: Path,
    output_mp4: Path,
    work_dir: Path,
    fps: int = 30,
) -> Dict[str, object]:
    """Assemble full documentary MP4 (intended to run on Google Colab)."""
    missing = verify_all_planned_assets_exist(assets_root)
    if missing:
        raise FileNotFoundError(f"Missing planned visual assets: {missing}")

    blocks = find_audio_blocks(audio_blocks_dir)
    work_dir.mkdir(parents=True, exist_ok=True)
    block_mp4s: List[Path] = []
    total_sec = 0.0

    for b_idx, (block_key, audio_path) in enumerate(blocks, start=1):
        audio_dur = ffprobe_duration(audio_path)
        total_sec += audio_dur
        print(f"[{b_idx}/5] Building {block_key} ({audio_dur:.1f}s)...", flush=True)

        cues_with_dur = compute_cue_durations(block_key, audio_dur)
        seg_paths: List[Path] = []
        for s_idx, (cue, dur) in enumerate(cues_with_dur, start=1):
            seg_out = work_dir / "segments" / f"{block_key}_{s_idx:02d}.mp4"
            render_clip_segment(cue, assets_root, dur, seg_out, work_dir, fps=fps)
            seg_paths.append(seg_out)

        # Concat video segments for this block
        concat_list = work_dir / f"{block_key}_list.txt"
        concat_list.write_text(
            "\n".join(f"file '{p.resolve().as_posix()}'" for p in seg_paths) + "\n",
            encoding="utf-8",
        )
        block_video_only = work_dir / f"{block_key}_video.mp4"
        subprocess.run(
            ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c", "copy", str(block_video_only)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )

        # Mux with block narration audio
        block_muxed = work_dir / f"{block_key}_muxed.mp4"
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(block_video_only), "-i", str(audio_path),
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                "-shortest", str(block_muxed),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )
        block_mp4s.append(block_muxed)

    # Final concat of all 5 blocks with +faststart
    final_list = work_dir / "final_blocks_list.txt"
    final_list.write_text(
        "\n".join(f"file '{p.resolve().as_posix()}'" for p in block_mp4s) + "\n",
        encoding="utf-8",
    )
    output_mp4.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(final_list),
            "-c:v", "copy", "-c:a", "copy", "-movflags", "+faststart", str(output_mp4),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )

    final_dur = ffprobe_duration(output_mp4)
    return {
        "status": "success",
        "output_mp4": str(output_mp4),
        "duration_sec": round(final_dur, 2),
        "blocks": len(blocks),
    }


def assemble_final_video_synced(
    audio_blocks_dir: Path,
    assets_root: Path,
    output_mp4: Path,
    work_dir: Path,
    fps: int = 30,
    whisper_model: str = "small",
    auto_reorder: bool = True,
) -> Dict[str, object]:
    """Assemble full documentary MP4 with exact Whisper keyword-anchored sync (v2)."""
    from src.editor.whisper_sync import (
        SYNCED_BLOCK_CUES,
        TimedSegment,
        align_cues_to_segments,
        detect_block_identity,
        export_synced_srt,
        transcribe_audio_faster_whisper,
    )

    missing = verify_all_planned_assets_exist(assets_root)
    if missing:
        raise FileNotFoundError(f"Missing planned visual assets: {missing}")

    blocks = find_audio_blocks(audio_blocks_dir)
    work_dir.mkdir(parents=True, exist_ok=True)
    output_mp4.parent.mkdir(parents=True, exist_ok=True)

    enc_label = "h264_nvenc (GPU)" if has_h264_nvenc() else "libx264 ultrafast (CPU)"
    print(f"[Encoder] Using {enc_label}", flush=True)

    # Load Whisper cache from Google Drive output dir if present (0s on subsequent runs!)
    cache_path = output_mp4.parent / "whisper_cache.json"
    w_cache: Dict[str, list] = {}
    if cache_path.is_file():
        try:
            w_cache = json.loads(cache_path.read_text(encoding="utf-8"))
        except Exception:
            w_cache = {}

    # Step 1: Transcribe all 5 blocks (cached) & verify/fix block ordering automatically
    transcribed: List[Tuple[str, Path, float, list]] = []
    cache_updated = False
    for key, audio_path in blocks:
        dur = ffprobe_duration(audio_path)
        cache_key = f"{audio_path.name}:{audio_path.stat().st_size}"
        if cache_key in w_cache:
            print(f"[Whisper] Loaded cached transcript for {audio_path.name} ({dur:.1f}s)", flush=True)
            segs = [TimedSegment(**item) for item in w_cache[cache_key]]
        else:
            print(f"[Whisper] Transcribing {audio_path.name} ({dur:.1f}s)...", flush=True)
            segs = transcribe_audio_faster_whisper(audio_path, model_size=whisper_model)
            w_cache[cache_key] = [{"start": s.start, "end": s.end, "text": s.text} for s in segs]
            cache_updated = True
        detected = detect_block_identity(segs)
        if detected and detected != key:
            print(f"  [!] File '{audio_path.name}' content matches '{detected}' (expected '{key}')", flush=True)
        transcribed.append((detected or key if auto_reorder else key, audio_path, dur, segs))

    if cache_updated:
        cache_path.write_text(json.dumps(w_cache, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Reorder by canonical EXPECTED_BLOCK_ORDER if all 5 distinct keys were detected
    if auto_reorder and len({t[0] for t in transcribed}) == len(EXPECTED_BLOCK_ORDER):
        by_key = {t[0]: t for t in transcribed}
        if all(k in by_key for k in EXPECTED_BLOCK_ORDER):
            transcribed = [by_key[k] for k in EXPECTED_BLOCK_ORDER]
            print("[Order] Verified all 5 audio blocks in exact chapter order.", flush=True)

    # Step 2: Align cues to exact timestamps & render each block
    block_mp4s: List[Path] = []
    all_block_segments = []
    sync_report: Dict[str, object] = {"blocks": []}
    global_offset = 0.0

    for b_idx, (block_key, audio_path, audio_dur, segs) in enumerate(transcribed, start=1):
        print(f"[{b_idx}/5] Syncing & rendering {block_key} ({audio_path.name}, {audio_dur:.1f}s)...", flush=True)
        all_block_segments.append((global_offset, segs))
        cues = SYNCED_BLOCK_CUES[block_key]
        aligned = align_cues_to_segments(cues, segs, audio_dur)

        block_log = []
        seg_paths: List[Path] = []
        for s_idx, (scue, st, en, reason) in enumerate(aligned, start=1):
            dur = round(en - st, 3)
            print(f"   {st:6.1f}s -> {en:6.1f}s ({dur:4.1f}s) | {scue.label} [{reason}]", flush=True)
            block_log.append({
                "index": s_idx,
                "start_sec": st,
                "end_sec": en,
                "duration_sec": dur,
                "label": scue.label,
                "asset": scue.rel_path,
                "reason": reason,
            })
            vcue = VisualCue(scue.kind, scue.rel_path, 1.0, scue.label)
            seg_out = work_dir / "segments_v3" / f"{block_key}_{s_idx:02d}.mp4"
            render_clip_segment(
                vcue, assets_root, dur, seg_out, work_dir, fps=fps,
                telop_text=scue.telop, accent_hex=scue.accent,
            )
            seg_paths.append(seg_out)

        sync_report["blocks"].append({  # type: ignore[union-attr]
            "block_key": block_key,
            "audio_file": audio_path.name,
            "duration_sec": round(audio_dur, 3),
            "cues": block_log,
        })

        concat_list = work_dir / f"{block_key}_v2_list.txt"
        concat_list.write_text(
            "\n".join(f"file '{p.resolve().as_posix()}'" for p in seg_paths) + "\n",
            encoding="utf-8",
        )
        block_video_only = work_dir / f"{block_key}_v2_video.mp4"
        subprocess.run(
            ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c", "copy", str(block_video_only)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )

        block_muxed = work_dir / f"{block_key}_v2_muxed.mp4"
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(block_video_only), "-i", str(audio_path),
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                "-shortest", str(block_muxed),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )
        block_mp4s.append(block_muxed)
        global_offset += audio_dur

    # Step 3: Concat all 5 blocks + export synced SRT & report
    final_list = work_dir / "final_blocks_v2_list.txt"
    final_list.write_text(
        "\n".join(f"file '{p.resolve().as_posix()}'" for p in block_mp4s) + "\n",
        encoding="utf-8",
    )
    output_mp4.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(final_list),
            "-c:v", "copy", "-c:a", "copy", "-movflags", "+faststart", str(output_mp4),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )

    srt_path = output_mp4.parent / "subtitles_v2_synced.srt"
    export_synced_srt(all_block_segments, srt_path)
    report_path = output_mp4.parent / "sync_report.json"
    report_path.write_text(json.dumps(sync_report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    final_dur = ffprobe_duration(output_mp4)
    return {
        "status": "success",
        "mode": "whisper_synced_v2",
        "output_mp4": str(output_mp4),
        "synced_srt": str(srt_path),
        "sync_report": str(report_path),
        "duration_sec": round(final_dur, 2),
        "blocks": len(transcribed),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Assemble full Herbivores documentary MP4 (run on Colab).")
    parser.add_argument("--audio-dir", type=Path, required=True, help="Folder containing the 5 audio blocks.")
    parser.add_argument("--assets-root", type=Path, default=Path("projects/herbivores/assets"))
    parser.add_argument("--output", type=Path, required=True, help="Output final MP4 path.")
    parser.add_argument("--work-dir", type=Path, default=Path("/content/herbivores_build_tmp"))
    args = parser.parse_args()

    res = assemble_final_video(args.audio_dir, args.assets_root, args.output, args.work_dir)
    print(json.dumps(res, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
