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
# 画面いっぱいに使う範囲の元素材の幅（px）。台帳の download_url・proxy_vf の crop から。
# Commons（cx）は原本を確かめられていないので、プロキシの幅（原本が 720p 以上なら 1280）を下限として置く
SOURCE_WIDTH = {**{k: 1280 for k in ("nps01", "nps02", "nps19", "nps20")}, **{f"us0{i}": 948 for i in range(1, 8)}, "cx30": 1429,
                **{k: 1920 for k in ("ext01", "ext02", "ext05", "ext08", "ext09", "ext14", "ext15")}, "ext10": 1440, "ext11": 2160,
                "ext16": 2160, "ext17": 1080, "ext18": 1080, "ext12": 3072,
                **{k: 1280 for k in ("cx01", "cx02", "cx03", "cx04", "cx05", "cx10", "cx12", "cx13", "cx14", "cx16", "cx19", "cx20", "cx22")}}
SOURCE_WIDTH_EXACT = {k for k in SOURCE_WIDTH if not k.startswith("cx")} | {"cx30"}
# 中身のタグ（台帳の behaviors が素材全体に付いていて粗いものを、区間ごとに付け直す）。台帳の qc_note_ja から
TAGS = {"cx30": ["coast"], "ext12": ["coast"], "ext17": ["coast"], "ext18": ["coast"], "cx12": ["coast"], "nps01": ["snow"]}
TAGS_REMOVE = {"cx02": ["run", "rear_fight"], "cx04": ["rear_fight"], "us01": ["social", "threat", "forage"], "us03": ["mark", "forage"],
               "cx30": ["social", "forage"]}
TAGS_BY_RANGE = {
    "cx02": [[8, 10, ["run", "charge"]], [15, 17, ["rear_fight"]], [17, 20, ["run"]]],
    "cx04": [[16, 43, ["rear_fight", "fight"]]],
    "us01": [[43.5, 53.5, ["carcass", "cubs"]], [60.5, 296, ["threat", "charge", "cubs", "fight"]]],
    "us03": [[0, 59.6, ["mark", "rear"]], [59.6, 137, ["forage", "dig"]]],
    "cx30": [[54.5, 61.8, ["rear"]], [61.8, 73.2, ["social"]]],
}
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
        **({"source_width": SOURCE_WIDTH[cid], "source_width_exact": cid in SOURCE_WIDTH_EXACT} if cid in SOURCE_WIDTH else {}),
        **({"tags": TAGS[cid]} if cid in TAGS else {}),
        **({"tags_remove": TAGS_REMOVE[cid]} if cid in TAGS_REMOVE else {}),
        **({"tags_by_range": TAGS_BY_RANGE[cid]} if cid in TAGS_BY_RANGE else {}),
        **({"banned": {"severity": BANNED[cid][0], "reason": BANNED[cid][1]}} if cid in BANNED else {}),
    }
out = {"_note": "build_cutlist.py の SEGS/SHOT_CUTS/DISSOLVE/SCENE/FIXEDCAM/NOSTRONG/ZOOMED と素材台帳から export_shot_registry.py で生成。素材の性質の宣言だけを持つ", "clips": clips}
(BB / "qa" / "shot_registry.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(clips), "clips")
