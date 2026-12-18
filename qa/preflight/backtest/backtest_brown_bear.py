"""ヒグマ回の過去のカット表（各レビューで見た版）に書き出し前チェックを当て、
レビューで P0/P1 になった指摘を書き出し前に見つけられたかを数える。

使い方（リポジトリのルートで）: python qa/preflight/backtest/backtest_brown_bear.py --out reports/review_flow_backtest_brown_bear.md
各回の材料は git の履歴から取り出す（レビュー結果を保存したコミットの1つ前＝レビューで見た版）。
13回目はレビュー結果のコミットが無いので、カット表を最後に変えたコミット（PR #45）の版を使う。
"""
import argparse, json, subprocess, sys, tempfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "qa" / "preflight"))
import preflight_cutlist as pf  # noqa: E402

CFG = ROOT / "projects/brown_bear/qa/preflight.json"
REPORT = "projects/brown_bear/qa_run/reports/gate5_blind_silent_review.md"
FILES = {"cutlist": "projects/brown_bear/edit/cutlist_final.json", "ledger": "projects/brown_bear/assets/asset_ledger.json",
         "timeline": "projects/brown_bear/timeline/timeline_final.json", "composition": "studio/src/compositions/BrownBearFullDocumentary.tsx",
         "subtitles": "projects/brown_bear/timeline/subtitles_final.srt"}
HOW = {"M": "書き出し前チェック（機械）", "V": "カット確認シート（目視）", "P": "部分書き出し", "R": "書き出し後のみ"}


def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout


def rounds():
    commits = git("log", "--reverse", "--format=%h", "--", REPORT).split()
    out = [(i + 1, git("rev-parse", "--short", c + "^").strip()) for i, c in enumerate(commits)]
    last = git("log", "-1", "--format=%h", "--", FILES["cutlist"]).strip()  # 13回目に見た版（PR #45 のカット表）
    out.append((len(commits) + 1, last))
    return out


def run_round(rev, tmp):
    args = {}
    for k, p in FILES.items():
        q = Path(tmp) / f"{rev}_{k}{Path(p).suffix}"
        try:
            q.write_text(git("show", f"{rev}:{p}"), encoding="utf-8")
        except subprocess.CalledProcessError:
            args[k] = None
            continue
        args[k] = str(q)
    ctx = pf.Ctx(CFG, args["cutlist"], args["ledger"], args["timeline"], args["composition"], None, args["subtitles"])
    pf.run(ctx)
    return ctx


def matched(f, ctx):
    # 書き出し前に「直す一覧」に載ったか（P2 も一括で直す運用なので数える）
    hits = [x for x in ctx.findings if x["sev"] in ("P0", "P1", "P2") and (f["rule"] is None or x["rule"] == f["rule"])]
    m = f.get("match", {})
    if m.get("code"):
        hits = [x for x in hits if x["block"] is None]
    if m.get("clips") or m.get("blocks"):
        hits = [x for x in hits if (x["clip"] in m.get("clips", [])) or (x["block"] in m.get("blocks", [])) or
                any(c in x["msg"] for c in m.get("clips", []))]
    return hits


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    a = ap.parse_args()
    labels = json.loads((ROOT / "qa/preflight/backtest/brown_bear_findings.json").read_text(encoding="utf-8"))["findings"]
    res, per_round = [], {}
    with tempfile.TemporaryDirectory() as tmp:
        for rnd, rev in rounds():
            ctx = run_round(rev, tmp)
            c = Counter(x["sev"] for x in ctx.findings)
            per_round[rnd] = (rev, c, Counter(x["rule"] for x in ctx.findings if x["sev"] in ("P0", "P1")))
            for f in [f for f in labels if f["round"] == rnd]:
                h = matched(f, ctx) if f["how"] == "M" or f.get("rule") else []
                res.append({**f, "rev": rev, "hit": len(h) > 0, "example": h[0]["msg"][:120] if h else ""})
    lines = ["# ヒグマ回の過去データでの検証（書き出し前チェック）", "",
             "各回のレビューで見たカット表・台帳・台本・コンポジションに、`qa/preflight/preflight_cutlist.py` を当てた結果。", "",
             "## 各回の検出数（P0/P1）", "", "| 回 | 版 | P0 | P1 | P2 | 主なルール |", "|---|---|---|---|---|---|"]
    for rnd, (rev, c, rc) in per_round.items():
        lines.append(f"| {rnd} | `{rev}` | {c['P0']} | {c['P1']} | {c['P2']} | {', '.join(f'{k} {v}' for k, v in rc.most_common(5))} |")
    lines += ["", "## レビューの P0/P1 を書き出し前に見つけられたか", "",
              "| 回 | 指摘 | 種類 | 見つける段階 | 再実行で検出 | 例 |", "|---|---|---|---|---|---|"]
    for r in res:
        hit = "○" if r["hit"] else ("—" if r["how"] != "M" else "×")
        lines.append(f"| {r['round']} | {r['id']} | {r['cat']} | {HOW[r['how']]} | {hit} | {r['example'].replace('|', '／')} |")
    extra = [r for r in res if r.get("set") == "extra"]
    res = [r for r in res if r.get("set") != "extra"]
    by = Counter(r["how"] for r in res)
    mh = sum(1 for r in res if r["how"] == "M" and r["hit"])
    lines += ["", f"集計: {len(res)}件のうち、書き出し前チェック（機械）で {mh}件／{by['M']}件を再実行で検出、"
              f"部分書き出しで {by['P']}件、カット確認シートで {by['V']}件、書き出し後のみ {by['R']}件。"]
    lines += ["", "## 話と映像の一致（MATCH）・画質（QUALITY）", "",
              "レビューでは P2 だった「話と映像が合わない」「画質」の指摘を、追加したルールで書き出し前に拾えるか。", "",
              "| 回 | 指摘 | 種類 | ルール | 再実行で検出 | 例 |", "|---|---|---|---|---|---|"]
    for r in extra:
        lines.append(f"| {r['round']} | {r['id']} | {r['cat']} | {r['rule']} | {'○' if r['hit'] else '×'} | {r['example'].replace('|', '／')} |")
    lines += ["", f"集計: {len(extra)}件のうち {sum(r['hit'] for r in extra)}件を検出。"]
    md = "\n".join(lines) + "\n"
    if a.out:
        Path(ROOT / a.out).write_text(md, encoding="utf-8")
    print(md)
    miss = [r for r in res + extra if r["how"] == "M" and not r["hit"]]
    return 1 if miss else 0


if __name__ == "__main__":
    sys.exit(main())
