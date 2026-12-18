"""ヒグマ回のショット台帳（qa/shot_registry.json）を、build_cutlist.py の定数と素材台帳から作る。

書き出し前チェック（qa/preflight/preflight_cutlist.py）は、カット表を作ったビルダーとは別に、
この台帳だけを見て「同じ画」「境界またぎ」「使えない区間」を数える。ビルダーの判定に穴があっても
同じ穴を共有しないように、台帳は宣言だけ（素材の性質）を持ち、判定のロジックは持たない。

新しい回では、素材の取り込み時に qa/preflight/build_shot_registry.py（ffmpeg のシーン検出）で
下書きを作り、コマ並べを見て fixed_camera / long_takes / zoomable / exclude を人が確定する。
使い方: python projects/brown_bear/qa/export_shot_registry.py
"""
import ast, json
from pathlib import Path

BB = Path(__file__).resolve().parent.parent
SRC = (BB / "edit" / "build_cutlist.py").read_text(encoding="utf-8")


def const(name):
    for node in ast.parse(SRC).body:
        if isinstance(node, ast.Assign) and any(getattr(t, "id", None) == name for t in node.targets):
            return eval(compile(ast.Expression(node.value), name, "eval"), {"range": range})
    raise KeyError(name)


SEGS, SHOT_CUTS, DISSOLVE, SCENE = const("SEGS"), const("SHOT_CUTS"), const("DISSOLVE"), const("SCENE")
FIXEDCAM, NOSTRONG, ZOOMED, NOFLIP = const("FIXEDCAM"), const("NOSTRONG"), const("ZOOMED"), const("NOFLIP")
LED = {a["id"]: a for a in json.loads((BB / "assets" / "asset_ledger.json").read_text(encoding="utf-8"))}
DUR = {}
for ln in (BB / "edit" / "clip_durations.tsv").read_text(encoding="utf-8").splitlines():
    if ln.strip():
        k, v = ln.split("\t"); DUR[k] = float(v)

# 長回しの場面（レビュー #12 の数え直し。cx03 は 28.2〜85 秒が1つの長回し、cx22 は死骸を囲む場面）
LONG_TAKES = {"cx03": [[28.2, 85.0]], "cx22": [[114.0, 190.0]], **{k: v for k, v in SCENE.items() if k not in ("cx03", "cx22")}}
# ショット境界の追加（Gate 5 #12 の監査者が scene>0.22 と1秒差の相関で出し、目視で確かめた境界。
# build_shot_registry.py の soft_cut_candidates でも近い時刻が出る：cx03 28.0/86.25/132.75/139.75/154.5、cx04 57.75）
REVIEW_CUTS = {"cx03": [28.2, 85.0, 92.0, 100.0, 132.0, 140.0, 153.0], "cx01": [4.7, 10.9, 19.5, 32.7],
               "cx04": [4.3, 44.0, 57.5], "us01": [43.5, 53.5, 60.5], "us03": [59.6], "us05": [50.4]}
# 使わない素材（理由つき）。severity P0 は公開不可（権利・グロ）、P1 は方針違反
BANNED = {
    "cx10": ("P0", "赤い肉（クジラの残骸）が映る。引きの区間でも肉が見える（Gate 5 #1・#2）"),
    "cx14": ("P1", "動物園のトラ（方針 §7.8 で使わない）"),
    "nps05": ("P0", "NPS ページで公共ドメインを確認できない"),
    "nps09": ("P0", "NPS ページに「公共ドメインとみなすべきでない」"),
    "nps10": ("P0", "NPS ページに「公共ドメインとみなすべきでない」"),
    "nps11": ("P0", "NPS ページに「公共ドメインとみなすべきでない」"),
    "nps07": ("P1", "4:3 の小窓・低画質"),
    "cx06": ("P1", "352x240 の低画質"),
}
EXCLUDE = {
    "cx12": [[9.7, 14.5, "P0", "手前に肉片が映る"]],
    "cx16": [[0, 3, "P1", "局ロゴ"], [20, 63, "P1", "地図アニメ・ドイツ語の文字"]],
    "us01": [[27, 38, "P0", "エルクの死骸の赤い肉"]],
    "cx22": [[240, 330, "P0", "オオカミの死骸の寄り（グロ）"]],
}
for k, rs in DISSOLVE.items():
    EXCLUDE.setdefault(k, []).extend([[a, b, "P1", "素材内のディゾルブ（二重写し）"] for a, b in rs])

import numpy as np
_VI = np.load(BB / "edit" / "visual_index.npz")
clips = {}
for cid in sorted(set(SEGS) | set(BANNED)):
    a = LED.get(cid, {})
    dur = DUR.get(cid) or a.get("duration_sec")
    exact = dur is not None
    if dur is None and cid in _VI.files:
        dur = len(_VI[cid]) / 2  # 見た目の索引（2fps）のコマ数からの概算
    clips[cid] = {
        "duration": dur,
        "duration_exact": exact,
        "usable": [list(r) for r in SEGS.get(cid, [])],
        "exclude": EXCLUDE.get(cid, []),
        "shot_cuts": sorted({*SHOT_CUTS.get(cid, []), *REVIEW_CUTS.get(cid, [])}),
        "fixed_camera": cid in FIXEDCAM,
        "long_takes": LONG_TAKES.get(cid, []),
        "zoomable": cid not in NOSTRONG and cid not in ZOOMED,
        "prezoomed": cid in ZOOMED,
        "no_flip": cid in NOFLIP,
        **({"banned": {"severity": BANNED[cid][0], "reason": BANNED[cid][1]}} if cid in BANNED else {}),
    }
out = {"_note": "build_cutlist.py の SEGS/SHOT_CUTS/DISSOLVE/SCENE/FIXEDCAM/NOSTRONG/ZOOMED と素材台帳から export_shot_registry.py で生成。素材の性質の宣言だけを持つ", "clips": clips}
(BB / "qa" / "shot_registry.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(clips), "clips")
