"""素材の見た目の索引を作る（2fps・32x18 のグレースケール）。
build_cutlist.py が「区間は違っても同じ画に見える」再使用を見分けるのに使う。
入力: assets/raw/proxy/<clip>.mp4 / 出力: edit/visual_index.npz（git 管理）"""
import subprocess, sys
from pathlib import Path
import numpy as np

BB = Path(__file__).resolve().parent.parent
W, H, FPS = 32, 18, 2


# 拡大して見せる遠景素材は、画面に出る範囲（コンポジションの ZOOM と同じ）だけで索引を作る
CROP = {"cx05": (2.2, 0.19), "nps02": (1.5, 0.08)}


def frames(path: Path, clip: str) -> np.ndarray:
    vf = f"fps={FPS},"
    if clip in CROP:
        s, ty = CROP[clip]
        vf += f"crop=iw/{s}:ih/{s}:(iw-iw/{s})/2:ih*{0.5 + ty}-ih/{s}/2,"
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-vf", vf + f"scale={W}:{H},format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, H, W)
    return a


def main(clips):
    out = {}
    for c in clips:
        p = BB / "assets" / "raw" / "proxy" / f"{c}.mp4"
        out[c] = frames(p, c)
        print(c, out[c].shape)
    np.savez_compressed(BB / "edit" / "visual_index.npz", **out)


if __name__ == "__main__":
    main(sys.argv[1:])
