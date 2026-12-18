"""書き出し前チェック（preflight）。カット表・台本・素材台帳・ショット台帳・コンポジションだけで、
過去の独立レビュー（ヒグマ回 Gate 5 を12回）で P0/P1 になった型を、書き出す前に見つける。

カット表を作ったビルダーとは独立に判定する（ビルダーの穴を共有しない）。判定の材料は宣言だけ:
  - ショット台帳（shot_registry.json）: 素材ごとの使える区間・使わない区間・ショット境界・固定カメラ・長回し・寄れるか
  - 素材台帳（asset_ledger.json）: 商用可・権利確認日
  - 見た目の索引（visual_index.npz、任意）: 2fps・32x18 のコマ。別の秒数でも同じ画に見える組を拾う

使い方:
  python qa/preflight/preflight_cutlist.py --config projects/<id>/qa/preflight.json [--cutlist 別のカット表] [--json 出力] [--md 出力]
終了コード: P0/P1 が1件でもあれば 1、無ければ 0（P2 と「部分書き出しの対象」は報告だけ）。

ルール（ID は docs/policy/review-flow.md の表と対応）:
  RIGHTS   素材の権利（commercial_ok が true、license_checked あり）、使わない素材
  EXCLUDE  使える区間の外・使わない区間（グロ・地図・ロゴ・ディゾルブ）
  CREDIT   カットのクレジット（作者・ライセンス、内部メモの混入）、映像を出す部品にクレジットを渡しているか
  SHOT     ショット境界をまたぐ（別ショットの片・フラッシュ）／境界の余白
  REUSE    同じ画の使用回数（固定カメラ・長回し・同じショット・見た目の類似を推移的にまとめて数える）
           2回まで・2回目は向きを変える・同じブロックで2回使わない
  ZOOM     寄りに向かない素材（動物が小さい・拡大済み）の強い寄り
  LENGTH   素材の終わりを越える（最後のコマで止まる）
  COVER    ブロックの尺とカットの合計のずれ（黒・巻き戻り）、映像の無いブロック
  SOURCE   数字を言うブロックに画面の出典が無い、出典・クレジットに内部文書の参照
  SUBS     字幕が3行以上になる長さ（出典や画面文字を隠す）
  CAPACITY 見た目の違うショットの数と、全画面カットの数（素材不足の早期警告）
  MATCH    ナレーションの1文の話題（サケ・冬眠・オオカミなど）と、その間に映るカットの中身が合っているか。
           合う素材が台帳に1本も無い話題は「図解に切り替えるか、素材を足す」（G1 で止める。--script-only で台本だけでも回せる）
  QUALITY  画面に出る画素の引き伸ばし（元素材の解像度・プロキシの上限・拡大の倍率）
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

DEFAULT_RULES = {
    "max_uses": 2,            # 同じ画を使うのは2回まで（通常＋反転）
    "sim": 0.70,              # 見た目の相関がこれ以上なら同じ画
    "sim_fixed": 0.60,        # 固定カメラ
    "near_sec": 10.0,         # 素材の時刻がこの範囲で隣り合い、相関 sim_near 以上なら同じ画
    "sim_near": 0.55,
    "cont_sec": 2.0,          # 素材の時刻がこの範囲で続く区間は相関によらず同じ画
    "long_shot_sec": 16.0,    # これより長い手持ちのショットは、中身が変われば別の画として数える
    "long_shot_split_sim": 0.50,
    "edge_in": 0.3,           # ショット境界からの余白（頭）
    "edge_out": 0.4,          # ショット境界からの余白（尻。切り出しの余白ぶん）
    "seg_pad": 0.4,           # 切り出しの余白（fetch_media.py の +0.4 秒）
    "frame_tol": 1.5,         # ブロック尺の許容（フレーム）
    "min_gap_same_image_sec": 20.0,  # 同じ画の2回の間隔（これより近いと続けて見える。P2）
    "graphic_max_sec": 14.0,  # 実映像の無い画面は1回14秒まで
    "sub_max_chars": 50,      # 字幕1枚の文字数（25字×2行）
    "sub_line_chars": 25,
    "credit_forbidden": ["設計書", "§", "kota", "API", "confirm", "verify", "確認済", "ダウンロード提供", "要確認", "TODO", "presumed"],
    "capacity_uses_per_shot": 2,
    "capacity_margin": 1.5,
}


# ───────── 読み込み ─────────

def jload(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def resolve(base: Path, p):
    if p is None:
        return None
    q = Path(p)
    return q if q.is_absolute() else (base / q)


def attach_srt(tl, text):
    """タイムラインに字幕の区切り（subs）が無い版では、SRT の各字幕を時刻でブロックに割り当てる"""
    def sec(t):
        h, m, r = t.split(":"); s_, ms = r.split(",")
        return int(h) * 3600 + int(m) * 60 + int(s_) + int(ms) / 1000
    for blk in re.split(r"\n\s*\n", text.strip()):
        rows = blk.strip().splitlines()
        if len(rows) < 3 or "-->" not in rows[1]:
            continue
        a, _ = [x.strip() for x in rows[1].split("-->")]
        st = sec(a)
        body = "".join(rows[2:])
        for ln in tl["lines"]:
            if ln["start_sec"] - 0.05 <= st < ln["end_sec"] + 0.05:
                ln.setdefault("subs", []).append({"start_sec": st, "text": body})
                break


class Ctx:
    def __init__(self, cfg_path: Path, cutlist=None, ledger=None, timeline=None, composition=None, registry=None, subtitles=None):
        self.cfg = jload(cfg_path)
        base = ROOT
        self.rules = {**DEFAULT_RULES, **self.cfg.get("rules", {})}
        self.fps = self.cfg.get("fps", 30)
        self.script_only = cutlist == "-"
        self.cut = {"blocks": []} if self.script_only else jload(resolve(base, cutlist or self.cfg["cutlist"]))
        self.blocks = self.cut["blocks"]
        self.reg = jload(resolve(base, registry or self.cfg["shot_registry"]))["clips"]
        lp = resolve(base, ledger or self.cfg.get("ledger"))
        self.led = {a["id"]: a for a in jload(lp)} if lp and lp.exists() else {}
        tp = resolve(base, timeline or self.cfg.get("timeline"))
        self.tl = jload(tp) if tp and tp.exists() else None
        sp = resolve(base, subtitles or self.cfg.get("subtitles"))
        if self.tl and sp and sp.exists() and not any(l.get("subs") for l in self.tl["lines"]):
            attach_srt(self.tl, sp.read_text(encoding="utf-8"))
        cp = resolve(base, composition or self.cfg.get("composition"))
        self.comp = cp.read_text(encoding="utf-8") if cp and cp.exists() else None
        self.vi = None
        vp = resolve(base, self.cfg.get("visual_index"))
        if vp and vp.exists():
            import numpy as np
            self.np = np
            self.vi = np.load(vp)
        self.variant_flip = self.cfg.get("variant_flip", [False, True, True, False, True, False])
        self.strong = set(self.cfg.get("strong_zoom_variants", [4, 5]))
        self.graphic_components = self.cfg.get("graphic_components", ["GraphicCard", "MysterySilhouette", "SilhouetteReveal"])
        self.panel_components = self.cfg.get("panel_components", ["MultiVideoCompare"])
        self.allow = {(a["rule"], a.get("block"), a.get("clip")): a.get("reason", "") for a in self.cfg.get("allow", [])}
        seg = self.cfg.get("segments")
        self.seg_dir = resolve(base, seg["dir"]) if seg else None
        self.seg_pattern = seg["pattern"] if seg else None
        tp_default = json.loads((Path(__file__).parent / "topics.json").read_text(encoding="utf-8"))
        topics = {t["id"]: t for t in tp_default["topics"]}
        for t in self.cfg.get("topics", []):
            topics[t["id"]] = {**topics.get(t["id"], {}), **t}
        self.topics = [t for t in topics.values() if not t.get("disabled")]
        self.topic_ignore = list(tp_default.get("ignore", [])) + list(self.cfg.get("topic_ignore", []))
        self.species_tags = {**tp_default.get("species_tags", {}), **self.cfg.get("species_tags", {})}
        self.render = {"output_width": 1920, "source_max_width": None, "variant_zoom": [1, 1, 1.35, 1.35, 1.9, 1.9], **self.cfg.get("render", {})}
        self.findings = []
        self.partial = []  # 部分書き出しで確かめる区間
        self._vn = {}

    def add(self, sev, rule, msg, block=None, clip=None, t=None):
        key = (rule, block, clip)
        if key in self.allow or (rule, block, None) in self.allow or (rule, None, clip) in self.allow:
            sev = "ALLOWED"
        self.findings.append({"sev": sev, "rule": rule, "block": block, "clip": clip, "t": t, "msg": msg})


# ───────── ショットと同じ画 ─────────

def shots(reg, cid):
    r = reg[cid]
    dur = r.get("duration") or max([b for _, b in r.get("usable", [])] or [0])
    bs = sorted({0.0, float(dur), *[float(x) for x in r.get("shot_cuts", []) if 0 < x < dur]})
    return list(zip(bs, bs[1:]))


def shot_touch(reg, cid, a, b):
    return [i for i, (s, e) in enumerate(shots(reg, cid)) if a < e - 1e-6 and s < b - 1e-6]


def group_of(reg, cid, i):
    """使用回数を数える単位。固定カメラは素材全体、長回しは場面全体、それ以外は物理ショット"""
    r = reg[cid]
    if r.get("fixed_camera"):
        return "FIX"
    s, e = shots(reg, cid)[i]
    for k, (la, lb) in enumerate(r.get("long_takes", [])):
        if s < lb and la < e:
            return f"LT{k}"
    return f"S{i}"


def vnorm(ctx, cid):
    if cid not in ctx._vn:
        np = ctx.np
        a = ctx.vi[cid].reshape(len(ctx.vi[cid]), -1).astype(float)
        a -= a.mean(1, keepdims=True)
        a /= a.std(1, keepdims=True) + 1e-6
        ctx._vn[cid] = a
    return ctx._vn[cid]


def vsim(ctx, cid, a, b, x, y):
    if ctx.vi is None or cid not in ctx.vi.files:
        return None
    n = vnorm(ctx, cid)
    A = n[int(a * 2):max(int(b * 2), int(a * 2) + 1)]
    B = n[int(x * 2):max(int(y * 2), int(x * 2) + 1)]
    if len(A) == 0 or len(B) == 0:
        return None
    C = A @ B.T / A.shape[1]
    return float(max(C.max(1).mean(), C.max(0).mean()))


def same_image(ctx, u, w):
    """2つの使用 u, w（同じ素材）が、画面上で同じ画に見えるか。理由を返す（違えば None）"""
    R, reg, cid = ctx.rules, ctx.reg, u["clip"]
    a, b, x, y = u["a"], u["b"], w["a"], w["b"]
    if a < y and x < b:
        return "区間が重なる"
    if a <= y + R["cont_sec"] and x <= b + R["cont_sec"]:
        return f"{R['cont_sec']:.0f}秒以内の続き"
    gu, gw = u["groups"], w["groups"]
    common = gu & gw
    v = vsim(ctx, cid, a, b, x, y)
    for g in common:
        if g == "FIX":
            return "同じ固定カメラ"
        if g.startswith("LT"):
            return "同じ長回しの場面"
        i = int(g[1:])
        s, e = shots(reg, cid)[i]
        gap = max(x - b, a - y)
        if e - s <= R["long_shot_sec"] or gap <= R["near_sec"] or (v is not None and v >= R["long_shot_split_sim"]) or v is None:
            return "同じショット"
    if v is not None:
        thr = R["sim_fixed"] if reg[cid].get("fixed_camera") else R["sim"]
        if v >= thr:
            return f"見た目の相関 {v:.2f}"
        if a <= y + R["near_sec"] and x <= b + R["near_sec"] and v >= R["sim_near"]:
            return f"{R['near_sec']:.0f}秒以内で相関 {v:.2f}"
    return None


# ───────── 各ルール ─────────

def orientation(ctx, c):
    if "flip" in c:
        return bool(c["flip"])
    return bool(ctx.variant_flip[c.get("variant", 0) % len(ctx.variant_flip)])


def is_panel(ctx, b, c):
    return "panel" in c or any(b.get("component", "").startswith(p) for p in ctx.panel_components)


def collect_uses(ctx):
    uses = []
    for b in ctx.blocks:
        for j, c in enumerate(b.get("cuts", [])):
            cid = c["clip"]
            a = float(c["in_sec"])
            e = a + float(c["dur_sec"]) * float(c.get("rate", 1.0))
            t = c.get("start_sec", b.get("start_sec"))
            u = {"block": b["id"], "j": j, "clip": cid, "a": a, "b": e, "t": t, "flip": orientation(ctx, c),
                 "variant": c.get("variant", 0), "panel": is_panel(ctx, b, c), "rate": float(c.get("rate", 1.0)), "cut": c}
            if cid in ctx.reg:
                u["shots"] = shot_touch(ctx.reg, cid, a, e)
                u["groups"] = {group_of(ctx.reg, cid, i) for i in u["shots"]}
            else:
                u["shots"], u["groups"] = [], set()
            uses.append(u)
    return uses


def r_rights(ctx, uses):
    seen = set()
    for u in uses:
        cid = u["clip"]
        if cid in seen:
            continue
        seen.add(cid)
        r = ctx.reg.get(cid)
        if r is None:
            ctx.add("P1", "RIGHTS", f"{cid} がショット台帳に無い（使える区間・ショット境界が未確認）", u["block"], cid, u["t"])
        elif r.get("banned"):
            ctx.add(r["banned"].get("severity", "P1"), "RIGHTS", f"{cid} は使わない素材：{r['banned']['reason']}", u["block"], cid, u["t"])
        a = ctx.led.get(cid)
        if ctx.led and a is None:
            ctx.add("P0", "RIGHTS", f"{cid} が素材台帳に無い", u["block"], cid, u["t"])
        elif a is not None:
            if a.get("commercial_ok") is not True:
                ctx.add("P0", "RIGHTS", f"{cid} の商用可が確認されていない（commercial_ok={a.get('commercial_ok')!r}）", u["block"], cid, u["t"])
            if not a.get("license_checked"):
                ctx.add("P2", "RIGHTS", f"{cid} の license_checked が空（ページで確かめた日付と内容を書く）", u["block"], cid, u["t"])


def r_exclude_shot(ctx, uses):
    R = ctx.rules
    for u in uses:
        r = ctx.reg.get(u["clip"])
        if r is None or r.get("banned"):
            continue
        a, b = u["a"], u["b"]
        if not any(s - 1e-6 <= a and b <= e + 1e-6 for s, e in r.get("usable", [])):
            ctx.add("P1", "EXCLUDE", f"{u['clip']} {a:.2f}〜{b:.2f}秒が使える区間 {r.get('usable')} の外", u["block"], u["clip"], u["t"])
        for ex in r.get("exclude", []):
            s, e, sev, why = ex
            if a < e and s < b:
                ctx.add(sev, "EXCLUDE", f"{u['clip']} {a:.2f}〜{b:.2f}秒が使わない区間 {s}〜{e}秒（{why}）に入る", u["block"], u["clip"], u["t"])
        if len(u["shots"]) > 1:
            sh = shots(ctx.reg, u["clip"])
            inner = [x for x in r.get("shot_cuts", []) if a < x < b]
            ctx.add("P1", "SHOT", f"{u['clip']} {a:.2f}〜{b:.2f}秒がショット境界 {inner} をまたぐ（別ショットの片が入る）", u["block"], u["clip"], u["t"])
        elif len(u["shots"]) == 1 and not r.get("fixed_camera"):
            s, e = shots(ctx.reg, u["clip"])[u["shots"][0]]
            if (s > 0 and a < s + R["edge_in"] - 1e-6) or (e < (r.get("duration") or e) and b > e - R["edge_out"] + 1e-6):
                ctx.add("P2", "SHOT", f"{u['clip']} {a:.2f}〜{b:.2f}秒がショット {s}〜{e}秒の境界に近い（頭 {R['edge_in']}秒・尻 {R['edge_out']}秒の余白）", u["block"], u["clip"], u["t"])
        dur = r.get("duration")
        if dur and b > dur + 1e-6:
            sev = "P1" if r.get("duration_exact") else "P2"
            ctx.add(sev, "LENGTH", f"{u['clip']} {a:.2f}〜{b:.2f}秒が素材の長さ {dur:.2f}秒を越える（{b - dur:.2f}秒、最後のコマで止まる）", u["block"], u["clip"], u["t"])
        elif dur and b + R["seg_pad"] > dur + 1e-6:
            ctx.add("P2", "LENGTH", f"{u['clip']} {a:.2f}〜{b:.2f}秒＋切り出しの余白{R['seg_pad']}秒が素材の長さ {dur:.2f}秒を越える（ループの頭で数コマずれる）", u["block"], u["clip"], u["t"])
        if u["variant"] in ctx.strong and not r.get("zoomable", True):
            ctx.add("P1", "ZOOM", f"{u['clip']} は寄りに向かない素材（動物が小さい・画面の一部を横切る・拡大済み）なのに強い寄り（variant {u['variant']}）", u["block"], u["clip"], u["t"])
        if u["rate"] != 1.0:
            ctx.partial.append((u["t"], u["block"], f"{u['clip']} を {u['rate']}倍速（ループ・尺の確認）"))
        if u["variant"] in ctx.strong:
            ctx.partial.append((u["t"], u["block"], f"{u['clip']} の強い寄り（動物が枠に入っているか）"))


def r_reuse(ctx, uses):
    R = ctx.rules
    by = {}
    for u in uses:
        if u["clip"] in ctx.reg:
            by.setdefault(u["clip"], []).append(u)
    for cid, us in by.items():
        n = len(us)
        parent = list(range(n))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i
        why = {}
        for i in range(n):
            for k in range(i + 1, n):
                w = same_image(ctx, us[i], us[k])
                if w:
                    why[(i, k)] = w
                    parent[find(i)] = find(k)
        comps = {}
        for i in range(n):
            comps.setdefault(find(i), []).append(i)
        for members in comps.values():
            if len(members) < 2:
                continue
            ms = sorted(members, key=lambda i: (us[i]["t"] or 0))
            desc = "、".join(f"{us[i]['block']}_{us[i]['j']:02d}（{us[i]['t']:.1f}秒・{us[i]['a']:.1f}s・{'反転' if us[i]['flip'] else '通常'}{'・枠' if us[i]['panel'] else ''}）" for i in ms)
            reasons = sorted({w for (i, k), w in why.items() if i in members and k in members})
            first = us[ms[0]]
            if len(ms) > R["max_uses"]:
                ctx.add("P1", "REUSE", f"{cid} の同じ画を{len(ms)}回使用（{R['max_uses']}回まで）：{desc}。根拠：{' / '.join(reasons)}", first["block"], cid, first["t"])
            else:
                fl = [us[i]["flip"] for i in ms]
                if len(set(fl)) < len(fl) and not ctx.reg[cid].get("no_flip"):
                    ctx.add("P1", "REUSE", f"{cid} の同じ画の2回が同じ向き：{desc}。根拠：{' / '.join(reasons)}", first["block"], cid, first["t"])
            blocks = [us[i]["block"] for i in ms]
            for bid in {x for x in blocks if blocks.count(x) > 1}:
                ctx.add("P1", "REUSE", f"{cid} の同じ画を同じブロック {bid} で2回：{desc}", bid, cid, first["t"])
            ts = [us[i]["t"] for i in ms if us[i]["t"] is not None]
            for p, q in zip(ts, ts[1:]):
                if 0 < q - p < R["min_gap_same_image_sec"]:
                    ctx.add("P2", "REUSE", f"{cid} の同じ画が {q - p:.1f}秒の間隔で続けて出る：{desc}", first["block"], cid, first["t"])
                    break


def block_spans(ctx):
    bl = ctx.blocks
    out = []
    for k, b in enumerate(bl):
        st = b["start_sec"]
        en = bl[k + 1]["start_sec"] if k + 1 < len(bl) else ctx.cut.get("total_sec", b.get("end_sec"))
        out.append((b, st, en))
    return out


def r_cover(ctx):
    tol = ctx.rules["frame_tol"] / ctx.fps
    for k, (b, st, en) in enumerate(block_spans(ctx)):
        cuts = [c for c in b.get("cuts", []) if not is_panel(ctx, b, c)]
        panels = [c for c in b.get("cuts", []) if is_panel(ctx, b, c)]
        comp = b.get("component", "")
        is_graphic = any(comp.startswith(g) for g in ctx.graphic_components)
        if not b.get("cuts"):
            if is_graphic and en - st > ctx.rules["graphic_max_sec"] + tol:
                ctx.add("P2", "COVER", f"実映像の無い画面 {comp} が {en - st:.1f}秒（{ctx.rules['graphic_max_sec']}秒まで）", b["id"], None, st)
            elif not is_graphic:
                ctx.add("P1", "COVER", f"{b['id']}（{comp}）にカットが無い", b["id"], None, st)
            if is_graphic:
                ctx.partial.append((st, b["id"], f"{comp}（静止しないか freezedetect）"))
            continue
        if panels and not cuts:
            for c in panels:
                d = float(c["dur_sec"])
                if d < en - st - tol:
                    loops = (en - st) / max(d, 0.1)
                    ctx.add("P2", "COVER", f"枠の映像 {c['clip']} が {d:.1f}秒で、{en - st:.1f}秒の画面で約{loops:.1f}回ループする", b["id"], c["clip"], st)
            continue
        first = cuts[0].get("start_sec", st)
        if k == 0 and abs(first - 0.0) > tol and abs(first - st) <= tol:
            ctx.add("P1", "COVER", f"先頭ブロックの映像が {first:.2f}秒から始まる（0〜{first:.2f}秒が黒になるか、ずれる）", b["id"], None, 0.0)
        elif k and abs(first - st) > tol:
            ctx.add("P1", "COVER", f"最初のカットが {first:.2f}秒から（ブロックは {st:.2f}秒から）", b["id"], None, st)
        t = first
        for c in cuts:
            cs = c.get("start_sec", t)
            if abs(cs - t) > tol:
                ctx.add("P1", "COVER", f"カットの間に {cs - t:+.2f}秒のすき間・重なり（{c['clip']}）", b["id"], c["clip"], t)
            t = cs + float(c["dur_sec"])
        target = en
        if abs(t - target) > tol:
            kind = "足りない（最後のカットが巻き戻るか、黒になる）" if t < target else "長い（次のブロックに食い込む）"
            ctx.add("P1", "COVER", f"カットの合計が {t:.2f}秒まで、ブロックの終わりは {target:.2f}秒：{abs(target - t):.2f}秒{kind}", b["id"], None, t)


def comp_blocks(src):
    """コンポジションの `B01: () => ...` の定義をブロックごとに切り出す"""
    keys = [(m.start(), m.group(1)) for m in re.finditer(r"^\s*(B\d\d)\s*:\s*\(\)\s*=>", src, re.M)]
    out = {}
    for i, (p, bid) in enumerate(keys):
        q = keys[i + 1][0] if i + 1 < len(keys) else len(src)
        out[bid] = src[p:q]
    return out


def r_partial_text(ctx):
    """出典・数値テロップを出すブロックは、静止画で「実際に画面に出ているか」を確かめる（部品が props を描かない不具合は機械で読めない）"""
    if not ctx.comp:
        return
    cb = comp_blocks(ctx.comp)
    st = {b["id"]: b["start_sec"] for b in ctx.blocks}
    for bid, body in cb.items():
        if "source" in body or "出典" in body:
            ctx.partial.append((st.get(bid, 0), bid, "出典・数値テロップが画面に出ているか（静止画）"))


def helper_used_with_credit(rows, ln):
    """videoSrc が補助関数（const name = (...) =>）の中なら、その関数を呼ぶ側の近くで credit を出しているか"""
    for k in range(ln - 1, max(-1, ln - 15), -1):
        m = re.match(r"\s*const\s+(\w+)\s*=\s*\(", rows[k])
        if m:
            name = m.group(1)
            for i, r in enumerate(rows):
                if i != k and re.search(rf"\b{name}\(", r):
                    near = "\n".join(rows[max(0, i - HELPER_WINDOW):i + HELPER_WINDOW])
                    if re.search(r"credit|Credit", near):
                        return True
            return False
    return False


def r_source_credit(ctx, uses):
    forb = ctx.rules["credit_forbidden"]
    for u in uses:
        cr = u["cut"].get("credit")
        if not cr:
            ctx.add("P1", "CREDIT", f"{u['clip']} のカットにクレジットが無い", u["block"], u["clip"], u["t"])
            continue
        bad = [w for w in forb if w.lower() in cr.lower()]
        if bad:
            ctx.add("P1", "CREDIT", f"クレジットに内部メモ {bad}：「{cr}」", u["block"], u["clip"], u["t"])
        lic = (ctx.led.get(u["clip"], {}).get("license") or "")
        if re.search(r"CC BY", lic) and not re.search(r"[^\s／/：:]+\s*/\s*CC BY", cr):
            ctx.add("P1", "CREDIT", f"CC BY 素材のクレジットに作者名が無い：「{cr}」", u["block"], u["clip"], u["t"])
    # 重複を1件に
    seen, keep = set(), []
    for f in ctx.findings:
        k = (f["rule"], f["clip"], f["msg"]) if f["rule"] == "CREDIT" else id(f)
        if k in seen:
            continue
        seen.add(k)
        keep.append(f)
    ctx.findings[:] = keep
    if not ctx.comp:
        return
    src = ctx.comp
    # 映像を出す部品にクレジットを渡しているか（videoSrc を持つオブジェクト・要素に credit が無い）
    rows = src.split("\n")
    for m in re.finditer(r"videoSrc\s*[:=]", src):
        ln = src.count("\n", 0, m.start()) + 1
        line = rows[ln - 1]
        near = "\n".join(rows[max(0, ln - 1 - CREDIT_WINDOW):ln + CREDIT_WINDOW])
        if "credit" not in line and not re.search(r"credit|Credit", near) and not helper_used_with_credit(rows, ln):
            ctx.add("P1", "CREDIT", f"コンポジション {ln}行目：映像（videoSrc）を出すのにクレジット（credit）を渡していない：{line.strip()[:90]}", None, None, None)
    for m in re.finditer(r"(出典：[^\"'`<]*)", src):
        s = m.group(1)
        bad = [w for w in forb if w.lower() in s.lower()]
        if bad:
            ln = src.count("\n", 0, m.start()) + 1
            ctx.add("P1", "SOURCE", f"コンポジション {ln}行目：出典に内部の参照 {bad}：「{s[:60]}」", None, None, None)
    if ctx.tl:
        cb = comp_blocks(src)
        for ln in ctx.tl["lines"]:
            bid = ln["id"]
            txt = ln.get("text", "")
            nums = [m.group(0) for m in DATA_NUM.finditer(txt)]
            if not nums or bid not in cb:
                continue
            body = cb[bid]
            if "source" not in body and "出典" not in body:
                ctx.add("P1", "SOURCE", f"ナレーションで数字（{'・'.join(nums[:4])}）を言うのに、画面に出典が無い", bid, None, ln.get("start_sec"))


# 出典が要る「データの数字」：小数、2桁以上、割合（%・割・パーセント）。「4軸」「3つ」のような数え方は除く
DATA_NUM = re.compile(r"[0-9０-９]+[.．][0-9０-９]+|[0-9０-９]{2,}[0-9０-９,，]*|[0-9０-９]+\s*(?:%|％|割|パーセント)")
CREDIT_WINDOW = 20  # videoSrc の前後この行数に credit の受け渡しが無ければ、その部品はクレジットを描かない
HELPER_WINDOW = 15  # 補助関数を呼ぶ所の前後（同じ部品の中）
BREAK_BAD = re.compile(r"([ァ-ヴー]{2}$|[0-9０-９]$|[一-龥]$)")


def r_subs(ctx):
    if not ctx.tl:
        return
    R = ctx.rules
    cb = comp_blocks(ctx.comp) if ctx.comp else {}
    for ln in ctx.tl["lines"]:
        for s in ln.get("subs", []):
            t = s["text"]
            n = len(t)
            if n > R["sub_max_chars"]:
                has_src = "出典" in cb.get(ln["id"], "") or "source" in cb.get(ln["id"], "")
                ctx.add("P2", "SUBS", f"字幕 {n}字（{R['sub_line_chars']}字×2行を越え3行になる{'・画面の出典を隠すおそれ' if has_src else ''}）：「{t[:30]}…」", ln["id"], None, s.get("start_sec"))
            elif n > R["sub_line_chars"]:
                # 機械的に折り返したとき、語の途中で切れるか（カタカナ・数字・漢字の連なりの中）
                k = R["sub_line_chars"] if n <= R["sub_line_chars"] * 2 else R["sub_line_chars"]
                left, right = t[:k], t[k:]
                if right and re.match(r"[ァ-ヴーぁ-ん一-龥0-9０-９]", right[0]) and BREAK_BAD.search(left) and not re.search(r"[、。，．！？]$", left):
                    ctx.add("P2", "SUBS", f"自動の折り返しで語の途中が切れる（「{left[-4:]}／{right[:4]}」）。文節で改行を指定する", ln["id"], None, s.get("start_sec"))


def r_capacity(ctx, uses):
    R = ctx.rules
    full = [u for u in uses if not u["panel"]]
    used_clips = {u["clip"] for u in uses if u["clip"] in ctx.reg}
    groups = set()
    for cid, r in ctx.reg.items():
        if r.get("banned"):
            continue
        for i, (s, e) in enumerate(shots(ctx.reg, cid)):
            ok = any(min(e, ue) - max(s, us_) >= 3.0 for us_, ue in r.get("usable", []))
            if ok:
                groups.add((cid, group_of(ctx.reg, cid, i)))
    supply = len(groups) * R["capacity_uses_per_shot"]
    need = len(full)
    msg = f"見た目の違うショット {len(groups)}（×{R['capacity_uses_per_shot']}回＝{supply}カット）に対して、全画面カット {need}本"
    if supply < need:
        ctx.add("P1", "CAPACITY", msg + "：素材不足。ショットを足すか、カット数・構成を見直す", None, None, None)
    elif supply < need * R["capacity_margin"]:
        ctx.add("P2", "CAPACITY", msg + f"：余裕が {R['capacity_margin']}倍未満（組み直しで使い回しが出やすい）", None, None, None)
    ctx.capacity = {"shots": len(groups), "supply_cuts": supply, "full_cuts": need, "clips_used": len(used_clips)}


def r_segments(ctx):
    if not ctx.seg_dir or not ctx.seg_dir.exists():
        return
    for b in ctx.blocks:
        for j, c in enumerate(b.get("cuts", [])):
            p = ctx.seg_dir / ctx.seg_pattern.format(block=b["id"], idx=j)
            if not p.exists():
                ctx.add("P1", "LENGTH", f"切り出し {p.name} が無い", b["id"], c["clip"], c.get("start_sec"))
                continue
            try:
                d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout.strip())
            except ValueError:
                continue
            need = float(c["dur_sec"]) * float(c.get("rate", 1.0))
            if d + 1e-3 < need:
                ctx.add("P1", "LENGTH", f"切り出し {p.name} が {d:.2f}秒で、必要な {need:.2f}秒より短い（最後のコマで止まる）", b["id"], c["clip"], c.get("start_sec"))


# ───────── 話と映像（MATCH） ─────────

def clip_tags(ctx, cid, a=None, b=None):
    tags = set()
    led = ctx.led.get(cid, {})
    tags |= set(led.get("behaviors") or [])
    sp = led.get("species") or ""
    for k, v in ctx.species_tags.items():
        if k in sp:
            tags.add(v)
    r = ctx.reg.get(cid, {})
    tags |= set(r.get("tags", []))
    tags -= set(r.get("tags_remove", []))  # 素材全体に付いた粗いタグを外し、区間ごとのタグで付け直す
    for ra, rb, ts in r.get("tags_by_range", []):
        if a is None or (a < rb and ra < b):
            tags |= set(ts)
    return tags


def sentence_topics(ctx, text):
    for w in ctx.topic_ignore:
        text = text.replace(w, "")
    return [t for t in ctx.topics if any(k in text for k in t["keywords"])]


def supply(ctx, topic):
    """台帳の中で、この話題に合う素材（使わない素材を除く）"""
    want = set(topic["tags"])
    return sorted(cid for cid, r in ctx.reg.items() if not r.get("banned") and clip_tags(ctx, cid) & want)


def r_match(ctx):
    if not ctx.tl:
        return
    spans = {b["id"]: (b, st, en) for b, st, en in block_spans(ctx)} if ctx.blocks else {}
    for ln in ctx.tl["lines"]:
        bid = ln["id"]
        subs = ln.get("subs") or [{"start_sec": ln["start_sec"], "end_sec": ln.get("end_sec"), "text": ln.get("text", "")}]
        for k, sb in enumerate(subs):
            tps = sentence_topics(ctx, sb["text"])
            if not tps:
                continue
            s0 = sb["start_sec"]
            s1 = sb.get("end_sec") or (subs[k + 1]["start_sec"] if k + 1 < len(subs) else ln.get("end_sec", s0 + 3))
            label = "・".join(t["label"] for t in tps)
            avail = sorted({c for t in tps for c in supply(ctx, t)})
            if not avail:
                ctx.add("P1", "MATCH", f"話題「{label}」に合う素材が台帳に無い：「{sb['text'][:32]}…」。図解に切り替えるか、素材集め（G1）で足す", bid, None, s0)
                continue
            if ctx.script_only or bid not in spans:
                continue
            b, st, en = spans[bid]
            comp = b.get("component", "")
            if not b.get("cuts") or any(comp.startswith(g) for g in ctx.graphic_components):
                continue
            shown = []
            for c in b["cuts"]:
                cs = c.get("start_sec", st)
                ce = cs + float(c["dur_sec"]) if not is_panel(ctx, b, c) else en
                if is_panel(ctx, b, c):
                    cs = st
                if cs < s1 - 0.3 and s0 + 0.3 < ce:  # 0.3秒以上重なるカット
                    a = float(c["in_sec"]); e = a + float(c["dur_sec"]) * float(c.get("rate", 1.0))
                    shown.append((c, clip_tags(ctx, c["clip"], a, e)))
            if not shown:
                continue
            want = set().union(*[set(t["tags"]) for t in tps])
            if not any(tg & want for _, tg in shown):
                clips = "、".join(sorted({c["clip"] for c, _ in shown}))
                ctx.add("P1", "MATCH", f"「{sb['text'][:30]}…」（{label}）の間に映るのは {clips} で、話題に合わない。合う素材：{'、'.join(avail[:6])}", bid, None, s0)


# ───────── 画質（QUALITY） ─────────

def r_quality(ctx, uses):
    R = ctx.render
    out_w = R["output_width"]
    cap = R.get("source_max_width")
    if cap and cap < out_w:
        ctx.add("P1", "QUALITY", f"本番の書き出しの映像が {cap}px 幅のプロキシから作られる。{out_w}px に出すと、元素材が良くても全カットが {out_w / cap:.2f}倍に引き伸ばされる。元素材（か {out_w}px 以上の中間素材）から書き出す", None, None, None)
    prezoom = {k: v[0] for k, v in ctx.cfg.get("prezoom", {}).items()}
    vz = R["variant_zoom"]
    agg = {}
    for u in uses:
        if u["panel"]:
            continue
        r = ctx.reg.get(u["clip"], {})
        sw = r.get("source_width")
        if not sw:
            continue
        v = u["variant"] if isinstance(u["variant"], int) else 0
        z = prezoom[u["clip"]] * (1.35 if v in ctx.strong else 1.0) if u["clip"] in prezoom else vz[v % len(vz)]
        eff = min(sw, cap or sw) / z
        up = out_w / eff
        d = float(u["cut"]["dur_sec"])
        src_part = max(1.0, out_w / sw)
        proxy_part = sw / min(sw, cap or sw)
        key = (u["clip"], round(up, 2))
        a = agg.setdefault(key, {"sec": 0.0, "n": 0, "first": u, "src": src_part, "proxy": proxy_part, "zoom": z, "sw": sw})
        a["sec"] += d; a["n"] += 1
    for (cid, up), a in sorted(agg.items(), key=lambda x: -x[0][1]):
        if up <= 1.5 + 1e-6:
            continue
        sev = "P1" if up > 2.0 + 1e-6 else "P2"
        why = f"元素材 {a['sw']}px（×{a['src']:.2f}）"
        if a["proxy"] > 1.001:
            why += f"・プロキシ（×{a['proxy']:.2f}）"
        if a["zoom"] > 1.001:
            why += f"・拡大（×{a['zoom']:.2f}）"
        ctx.add(sev, "QUALITY", f"{cid} の{a['n']}カット（{a['sec']:.1f}秒）が {up:.2f}倍に引き伸ばされる：{why}", a["first"]["block"], cid, a["first"]["t"])
    for cid in sorted({u["clip"] for u in uses if not u["panel"]}):
        g = ctx.led.get(cid, {}).get("qc_grade")
        if g == "C":
            ctx.add("P2", "QUALITY", f"{cid} は台帳の画質評価 C（{(ctx.led[cid].get('label_ja') or '')[:30]}）。全画面より枠の中で使う", None, cid, None)


def run(ctx):
    uses = collect_uses(ctx)
    if ctx.script_only:
        r_match(ctx)
        ctx.findings.sort(key=lambda f: (f["sev"], f["t"] or 0))
        return ctx.findings
    r_rights(ctx, uses)
    r_exclude_shot(ctx, uses)
    r_reuse(ctx, uses)
    r_cover(ctx)
    r_source_credit(ctx, uses)
    r_subs(ctx)
    r_partial_text(ctx)
    r_capacity(ctx, uses)
    r_segments(ctx)
    r_match(ctx)
    r_quality(ctx, uses)
    order = {"P0": 0, "P1": 1, "P2": 2, "ALLOWED": 3}
    ctx.findings.sort(key=lambda f: (order[f["sev"]], f["rule"], f["t"] if f["t"] is not None else -1))
    return ctx.findings


def to_md(ctx, title):
    from collections import Counter
    c = Counter(f["sev"] for f in ctx.findings)
    ok = c["P0"] == 0 and c["P1"] == 0
    lines = [f"# 書き出し前チェック（preflight）: {title}", "",
             f"判定: **{'PASS' if ok else 'FAIL'}**（P0 {c['P0']}件、P1 {c['P1']}件、P2 {c['P2']}件、例外として許可 {c['ALLOWED']}件）", ""]
    if getattr(ctx, "capacity", None):
        k = ctx.capacity
        lines += [f"素材の量: 見た目の違うショット {k['shots']}（2回ずつで {k['supply_cuts']}カット分）／全画面カット {k['full_cuts']}本", ""]
    lines += ["| 重さ | ルール | ブロック | 時刻 | 内容 |", "|---|---|---|---|---|"]
    for f in ctx.findings:
        t = f"{f['t']:.1f}" if isinstance(f["t"], (int, float)) else ""
        lines.append(f"| {f['sev']} | {f['rule']} | {f['block'] or ''} | {t} | {f['msg'].replace('|', '／')} |")
    if ctx.partial:
        lines += ["", "## 部分書き出しで確かめる区間（全編の書き出しの前に）", "", "| 時刻 | ブロック | 確かめること |", "|---|---|---|"]
        for t, bid, why in sorted({(round(t or 0, 1), b, w) for t, b, w in ctx.partial}):
            lines.append(f"| {t:.1f} | {bid} | {why} |")
    return "\n".join(lines) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    ap.add_argument("--cutlist", help="「-」で台本だけのチェック（G1：話題に合う素材があるか）")
    ap.add_argument("--ledger")
    ap.add_argument("--timeline")
    ap.add_argument("--composition")
    ap.add_argument("--registry")
    ap.add_argument("--subtitles")
    ap.add_argument("--json")
    ap.add_argument("--md")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args(argv)
    ctx = Ctx(Path(a.config), a.cutlist, a.ledger, a.timeline, a.composition, a.registry, a.subtitles)
    run(ctx)
    md = to_md(ctx, a.cutlist or ctx.cfg["cutlist"])
    if a.md:
        Path(a.md).write_text(md, encoding="utf-8")
    if a.json:
        Path(a.json).write_text(json.dumps({"findings": ctx.findings, "partial": ctx.partial, "capacity": getattr(ctx, "capacity", None)}, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    if not a.quiet:
        print(md)
    bad = [f for f in ctx.findings if f["sev"] in ("P0", "P1")]
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
