"""
全エピソード共通：カット使い回しバリデータ（§8.5 / 再利用コンテンツ防衛）
チェック内容:
  1. 同一クリップの登場回数が 3回以上 なら WARNING
  2. 同一クリップの前回の登場終了から 90秒未満 での再登場なら WARNING
  3. 隣接カットで同一クリップが連続したら ERROR
使い方:
  python qa/preflight/check_cut_reuse.py studio/src/data/grayWolfFullData.json
"""

import collections
import json
import sys


def main():
    if len(sys.argv) < 2:
        sys.exit("Usage: python qa/preflight/check_cut_reuse.py <data.json>")
    path = sys.argv[1]
    data = json.load(open(path, encoding="utf-8"))
    cuts = data.get("cuts", [])

    counts = collections.Counter()
    last_end = {}
    prev_src = None
    warnings = []
    errors = []

    for c in cuts:
        src = c["src"].split("/")[-1]
        st = float(c["startSec"])
        en = float(c["endSec"])
        counts[src] += 1
        if src == prev_src:
            errors.append(f"[ERROR] 連続重複: {src} @ {st:.1f}s")
        if src in last_end and (st - last_end[src]) < 90.0:
            warnings.append(f"[WARN] 90秒未満再登場 ({st - last_end[src]:.1f}s): {src} @ {st:.1f}s")
        last_end[src] = en
        prev_src = src

    for src, cnt in counts.most_common():
        if cnt >= 3:
            warnings.append(f"[WARN] 3回以上使用 ({cnt}回): {src}")

    print(f"Checked {len(cuts)} cuts, {len(counts)} unique clips.")
    print(f"Errors: {len(errors)}, Warnings: {len(warnings)}")
    for e in errors:
        print(e)
    for w in warnings:
        print(w)

    if errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
