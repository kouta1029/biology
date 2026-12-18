"""カット確認シート：書き出す前に、カット表のすべてのカットを「画面に出る見え方」（反転・寄り）で並べる。

レビュー担当はこのシートと preflight の結果だけを見て、書き出し前レビュー（docs/policy/review-flow.md の G3）をする。
1カットにつき頭・中・尻の3コマ。同じ画の再使用、別ショットの片、寄りすぎ、グロ、文字・ロゴの写り込みを目で確かめる。
プロキシ（720p）から ffmpeg で直接コマを抜くので、全編の書き出し（約40分）は要らない（ヒグマ回の142カットで数分）。

使い方:
  python qa/preflight/make_cut_sheet.py --config projects/<id>/qa/preflight.json --proxy-root <プロキシのフォルダ> [--proxy-root ...] --out <出力フォルダ>
  カットの src（カット表の値）を、--proxy-root の下で順に探す。見つからないカットはシートに「素材なし」と出す。
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TW, TH = 320, 180


def find_src(src: str, roots: list[Path], clip: str) -> Path | None:
    cands = [src, Path(src).name, f"{clip}.mp4"]
    for r in roots:
        for c in cands:
            p = r / c
            if p.exists():
                return p
    return None


def frame(p: Path, t: float, vf: str, out: Path) -> bool:
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{max(t, 0):.3f}", "-i", str(p), "-frames:v", "1",
                        "-vf", vf + f"scale={TW}:{TH}", str(out)], capture_output=True)
    return r.returncode == 0 and out.exists()


def view_filter(c: dict, flip_tbl, strong, prezoom: dict) -> str:
    """コンポジションの見せ方の近似：反転、拡大済み素材のトリミング、強い寄り（1.9倍・focus 中心）"""
    v = c.get("variant", 0)
    flip = c.get("flip", flip_tbl[v % len(flip_tbl)])
    vf = ""
    z = prezoom.get(c["clip"])
    s = (z[0] if z else 1.0) * (1.9 if v in strong and not z else (1.35 if v in strong else 1.0))
    if s > 1.0:
        fx, fy = (c.get("focus") or [0.5, 0.5 + (z[1] if z else 0)])
        vf += f"crop=iw/{s:.3f}:ih/{s:.3f}:max(0\\,min(iw-iw/{s:.3f}\\,iw*{fx:.3f}-iw/{s:.3f}/2)):max(0\\,min(ih-ih/{s:.3f}\\,ih*{fy:.3f}-ih/{s:.3f}/2)),"
    if flip:
        vf += "hflip,"
    return vf


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    ap.add_argument("--cutlist")
    ap.add_argument("--proxy-root", action="append", default=[])
    ap.add_argument("--out", required=True)
    ap.add_argument("--blocks", help="B11,B12 のように一部だけ")
    a = ap.parse_args()
    cfg = json.loads(Path(a.config).read_text(encoding="utf-8"))
    cut = json.loads((ROOT / (a.cutlist or cfg["cutlist"])).read_text(encoding="utf-8"))
    flip_tbl = cfg.get("variant_flip", [False, True, True, False, True, False])
    strong = set(cfg.get("strong_zoom_variants", [4, 5]))
    prezoom = {k: tuple(v) for k, v in cfg.get("prezoom", {}).items()}  # clip: [倍率, 中心の縦ずれ（0〜1）]
    roots = [Path(r) for r in a.proxy_root]
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    tmp = out / "_frames"
    tmp.mkdir(exist_ok=True)
    want = set(a.blocks.split(",")) if a.blocks else None
    html = ["<html><meta charset='utf-8'><body style='background:#111;color:#eee;font-family:sans-serif'>",
            "<h1>カット確認シート</h1><p>反転・寄りはコンポジションの見せ方の近似。1行＝1カット（頭・中・尻）</p>"]
    missing = 0
    for b in cut["blocks"]:
        if want and b["id"] not in want:
            continue
        html.append(f"<h2>{b['id']}　{b.get('component', '')}　{b['start_sec']:.1f}秒〜</h2>")
        for j, c in enumerate(b.get("cuts", [])):
            p = find_src(c.get("src", ""), roots, c["clip"])
            a0 = float(c["in_sec"]); d = float(c["dur_sec"]) * float(c.get("rate", 1.0))
            label = f"{b['id']}_{j:02d}　{c['clip']} {a0:.1f}〜{a0 + d:.1f}s　v{c.get('variant', 0)}{'　枠' if 'panel' in c else ''}　{c.get('start_sec', 0):.1f}秒"
            imgs = []
            if p is None:
                missing += 1
                imgs.append("<span style='color:#f66'>素材なし</span>")
            else:
                vf = view_filter(c, flip_tbl, strong, prezoom)
                for k, t in enumerate((a0 + 0.1, a0 + d / 2, a0 + d - 0.15)):
                    f = tmp / f"{b['id']}_{j:02d}_{k}.jpg"
                    if frame(p, t, vf, f):
                        imgs.append(f"<img src='_frames/{f.name}' width={TW} height={TH}>")
            html.append(f"<div style='margin:4px 0'><div>{label}</div>{''.join(imgs)}</div>")
    html.append("</body></html>")
    (out / "cut_sheet.html").write_text("\n".join(html), encoding="utf-8")
    print(out / "cut_sheet.html", "素材なし", missing)
    return 0


if __name__ == "__main__":
    sys.exit(main())
