"""
11_gray_wolf 本編（全40ブロック・8分）用のメディアステージング
projects/gray_wolf/raw/*.mp4 → studio/public/gray_wolf_full/*.mp4
"""
import os
import shutil

RAW_DIR = "projects/gray_wolf/raw"
OUT_DIR = "studio/public/gray_wolf_full"

os.makedirs(OUT_DIR, exist_ok=True)
count = 0
for fn in sorted(os.listdir(RAW_DIR)):
    if fn.endswith(".mp4"):
        src = os.path.join(RAW_DIR, fn)
        dst = os.path.join(OUT_DIR, fn)
        if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(src):
            shutil.copy2(src, dst)
        count += 1
print(f"STAGED {count} verified clips in {OUT_DIR}")
