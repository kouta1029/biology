"""
11_gray_wolf 商用可（commercial_ok: true）実映像クリップの一括ダウンロード
保存先: projects/gray_wolf/raw/<id>.mp4（git除外）
"""

import json
import os
import subprocess
import sys

BASE = "projects/gray_wolf"
LEDGER = os.path.join(BASE, "assets", "asset_ledger.json")
RAW_DIR = os.path.join(BASE, "raw")


def main():
    os.makedirs(RAW_DIR, exist_ok=True)
    with open(LEDGER, encoding="utf-8") as f:
        ledger = json.load(f)

    targets = [x for x in ledger if x.get("commercial_ok") and x.get("download_url")]
    print(f"Downloading {len(targets)} verified clips to {RAW_DIR} ...")
    ok, skip, fail = 0, 0, 0
    for idx, x in enumerate(targets, 1):
        out = os.path.join(RAW_DIR, f"{x['id']}.mp4")
        if os.path.exists(out) and os.path.getsize(out) > 100_000:
            skip += 1
            print(f"[{idx:02d}/{len(targets)}] SKIP {x['id']} (already exists)")
            continue
        url = x["download_url"]
        res = subprocess.run(
            ["curl", "-L", "-s", "-S", "--fail", "-A", "Mozilla/5.0", "-o", out, url],
            capture_output=True,
            text=True,
        )
        if res.returncode == 0 and os.path.exists(out) and os.path.getsize(out) > 50_000:
            ok += 1
            mb = os.path.getsize(out) / (1024 * 1024)
            print(f"[{idx:02d}/{len(targets)}] OK   {x['id']} ({mb:.1f} MB)")
        else:
            fail += 1
            if os.path.exists(out):
                os.remove(out)
            print(f"[{idx:02d}/{len(targets)}] FAIL {x['id']}: {res.stderr.strip()[:100]}")

    print(f"DONE ok={ok} skip={skip} fail={fail}")
    if fail > 0 and ok == 0 and skip == 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
