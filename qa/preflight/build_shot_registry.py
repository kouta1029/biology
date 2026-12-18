"""素材の取り込み時に、ショット台帳（shot_registry.json）の下書きを作る。

各プロキシについて:
  - 長さ（ffprobe。レンダラーが読むファイルそのものの長さ）
  - ショット境界（ffmpeg の scdet。ディゾルブは境界が2つ近接して出るので、その間を exclude 候補にする）
  - 固定カメラ候補（2fps・32x18 のコマで、背景の画素の多くがほとんど変わらない）
を出す。人はコマ並べ（make_cut_sheet.py --clips）を見て、fixed_camera / long_takes / zoomable / usable / exclude を確定する。
ここで決めた内容が、書き出し前チェックの「同じ画」「境界またぎ」「寄り」の根拠になる。

使い方:
  python qa/preflight/build_shot_registry.py --out draft.json clipA=path/to/a.mp4 clipB=path/to/b.mp4 ...
  既存の台帳に足すときは --merge projects/<id>/qa/shot_registry.json（人が確定した項目は上書きしない）
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

import numpy as np


def duration(p: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                         capture_output=True, text=True).stdout.strip()
    return round(float(out), 3)


def scene_cuts(p: Path, thr: float = 10.0) -> list[float]:
    """scdet のスコア（0〜100）が thr 以上の時刻"""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-vf", f"scdet=threshold={thr}", "-an", "-f", "null", "-"],
                       capture_output=True, text=True)
    ts = [float(m.group(1)) for m in re.finditer(r"lavfi\.scd\.time:\s*([0-9.]+)", r.stderr)]
    return sorted(ts)


def small_frames(p: Path, fps=2, w=32, h=18) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(p), "-vf", f"fps={fps},scale={w}:{h},format=gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(float)


def soft_cuts(f: np.ndarray, fps=2, thr=0.45) -> list[float]:
    """1秒離れたコマの相関が thr を下回る所（ディゾルブ・カメラの大きな振り・場面の変化の候補）。
    動物の大きな動きでも出るので、人がコマ並べで確かめて shot_cuts / long_takes に取り込む"""
    n = f.reshape(len(f), -1)
    n = n - n.mean(1, keepdims=True)
    n /= n.std(1, keepdims=True) + 1e-6
    c = (n[:-fps] * n[fps:]).mean(1)
    out, i = [], 0
    while i < len(c):
        if c[i] < thr:
            j = i
            while j < len(c) and c[j] < thr:
                j += 1
            k = i + int(np.argmin(c[i:j]))
            out.append(round((k + fps / 2) / fps, 2))
            i = j
        else:
            i += 1
    return out


def fixed_camera_score(f: np.ndarray) -> float:
    """背景がほとんど動かない画素の割合（0〜1）。0.6 以上は固定カメラ候補"""
    if len(f) < 4:
        return 0.0
    sd = f.std(0)
    return float((sd < 6.0).mean())


def draft(clip: str, p: Path, thr: float) -> dict:
    d = duration(p)
    cuts = scene_cuts(p, thr)
    # 0.2 秒以内に続く検出は1つにまとめ、0.4〜1.5 秒の近接ペアはディゾルブとして exclude 候補に
    merged = []
    for t in cuts:
        if merged and t - merged[-1] < 0.2:
            continue
        merged.append(round(t, 2))
    excl = [[a, b, "P1", "ディゾルブ候補（目視で確認）"] for a, b in zip(merged, merged[1:]) if 0.4 <= b - a <= 1.5]
    f = small_frames(p)
    fc = fixed_camera_score(f)
    return {
        "duration": d, "duration_exact": True,
        "usable": [[0.0, d]], "exclude": excl, "shot_cuts": merged,
        "fixed_camera": fc >= 0.6, "fixed_camera_score": round(fc, 2),
        "soft_cut_candidates": soft_cuts(f),
        "long_takes": [], "zoomable": None, "prezoomed": False, "no_flip": False,
        "_todo": "usable / exclude / zoomable / long_takes を、コマ並べを見て確定する",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("items", nargs="+", help="clip=path")
    ap.add_argument("--out", required=True)
    ap.add_argument("--merge")
    ap.add_argument("--threshold", type=float, default=10.0)
    a = ap.parse_args()
    base = json.loads(Path(a.merge).read_text(encoding="utf-8")) if a.merge else {"clips": {}}
    for it in a.items:
        clip, path = it.split("=", 1)
        d = draft(clip, Path(path), a.threshold)
        if clip in base["clips"]:
            # 人が確定した項目は残し、検出結果は _scdet_* として並べる（差分を人が見て取り込む）
            old = base["clips"][clip]
            det = d
            d = {**det, **{k: v for k, v in old.items() if k not in ("duration", "duration_exact", "_todo")}}
            d["_scdet_cuts"] = det["shot_cuts"]
            d["_scdet_fixed_score"] = det["fixed_camera_score"]
            d["_soft_cut_candidates"] = det["soft_cut_candidates"]
        base["clips"][clip] = d
        print(clip, d["duration"], "cuts", d.get("_scdet_cuts", d["shot_cuts"]), "soft", d.get("_soft_cut_candidates", d.get("soft_cut_candidates")), "fixed", d.get("_scdet_fixed_score", d.get("fixed_camera_score")))
    Path(a.out).write_text(json.dumps(base, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
