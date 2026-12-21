"""
11_gray_wolf 本編データ生成 v4（最終公開基準100点版）
反映内容:
  * ビーバー冒頭ロゴ「GLACIERAW」除去 (nps_beaver_glacier min_in=6.0) & 縦動画黒帯 (nps_beaver_buchanan) 除外
  * nps_grizzly_steals の下部英語字幕焼き付きを 上寄せクロップ (scale=1.30->1.36, origin=50% 0%) で画面外へ完全排除
  * ラスト B40（ヒグマ誘導）を確実にヒグマ実映像（nps_grizzly_spring）へ固定
  * 川辺・RECONYX系 (nps_w_*) は 上下10%クロップ (scale=1.24->1.28) で日時・ロゴ透かし排除 & 鼻ボケ nps_w_closeup 除外
  * 白い花のオオカミ (px_wolf_08 / px_wolf_09) を max=1 に制限 & wm_wolf_snow_a min_in=8.0 で空雪面カット
  * B23「が、」1文字孤立行を前後2字幕に分割 & B15/B33/B34/B35/B24 の改訂反映
  * ov14 開始を後ろ倒し (D1図解との重複ゼロ)
  * 放送作家演出: B24ツッコミ・ツッコミ後0.58s余白・B32クイズ発表前0.72sタメ・B37「最終ランクはSだ」直前0.45s無音＋ゴールドフラッシュ＋PvPダークグレーディング
"""

import collections
import json
import os
import re
import shutil

BASE = "projects/gray_wolf"
TL_PATH = os.path.join(BASE, "timeline", "timeline_v0_1.json")
NARR_SRC = os.path.join(BASE, "audio", "narration_gray_wolf_full_v0_1.wav")
NARR_DST = "studio/public/gray_wolf_full/narration_full.wav"
OUT_JSON = "studio/src/data/grayWolfFullData.json"

HIGHLIGHT_RULES = [
    (r"(Sランク|Sだ|88\.5|パーティ特化型タクティカル・コマンダー|栄養段階カスケード)", "gold"),
    (r"(中堅クラス|凡人|2パーセント|ほぼ絶望|7\.5時間|50パーセント以上|10パーセント未満|ガチPvP|タイマン不利|Bランク|B級)", "red"),
    (r"(ヒグマ|バイソン|エルク|ビーバー|イエローストーン|1995年|2024年|9頭から13頭|4頭前後|20倍|30キロから60キロ台|900キロ|20キロから50キロ|50キロから60キロ)", "cyan"),
]

# 2字幕に分割する長い文（1文字落ち・孤立行の根本解消）
SPLIT_TWO_SUBS = {
    "よく「群れの中で一番強いオスが力ずくで勝ち上がり、アルファと呼ばれるボスになる」と言われがちだが、実はこれ、昔の狭い飼育下での観察から広まった誤解だった。": [
        "よく「一番強いオスが勝ち上がり、\nアルファになる」と言われがちだが、",
        "実はこれ、昔の狭い飼育下での観察から\n広まった誤解だった。",
    ],
    "2024年に発表された20年規模の長期実験では、エルクの減少には人間の狩猟や干ばつも大きく影響しており、オオカミを戻しただけで川の地形まで自動で元通りになったわけではない、と慎重に指摘されている。": [
        "2024年の20年規模の長期実験では、\n人間の狩猟や干ばつも大きく影響しており、",
        "オオカミだけで川の地形まで\n自動回復したわけではないと指摘されている。",
    ],
}

EXPLICIT_BREAKS = {
    "北方の大型オスでも多くは40キロから60キロ前後で、400キロを超えるヒグマとは装甲の厚みがまるで違う。":
        "北方の大型オスでも多くは40〜60キロ前後で、\n400キロを超えるヒグマとは装甲の厚みがまるで違う。",
    "イエローストーンの調査では、オオカミが苦労してエルクを仕留めても、においを嗅ぎつけたヒグマに横取りされるケースが何度も記録されている。":
        "イエローストーンの調査では、オオカミがエルクを仕留めても、\nヒグマに横取りされるケースが何度も記録されている。",
    "通常のパトロールでも時速8キロ台から10キロ前後で延々と移動し、獲物を見つければ何キロも追い続ける。":
        "通常のパトロールでも時速8〜10キロ前後で延々と移動し、\n獲物を見つければ何キロも追い続ける。",
    "それでも、エサの行動を変え、食べ残しをカラスやキツネやヒグマに供給し、森のバランス全体を動かす影響力は規格外だ。":
        "エサの行動を変え、食べ残しをカラスやヒグマに供給し、\n森のバランス全体を動かす影響力は規格外だ。",
    "勝敗を決めるのは体格だけでなく、その場にいる頭数の差と、前線で戦える経験豊富な年長個体が何頭いるかだという。":
        "勝敗を決めるのは体格だけでなく、その場にいる頭数の差と、\n前線で戦える経験豊富な年長個体が何頭いるかだという。",
    "だが実際の生態である群れ運用を含めると、分散による実効耐久74、火力92、包囲網を含めた機動92、連携知能96で、平均は88.5まで跳ね上がる。":
        "だが群れ運用を含めると、実効耐久74・火力92・機動92・\n連携知能96で、平均は88.5まで跳ね上がる。",
    "ちなみに、そのオオカミから容赦なく獲物を横取りしていた「北半球の略奪者」ヒグマの真の実力は、こちらの動画で徹底検証している。":
        "そのオオカミから獲物を横取りしていた「北半球の略奪者」\nヒグマの真の実力は、こちらの動画で徹底検証している。",
}

ASSETS = {
    # 専用・クセ強（厳格管理）
    "wm_wolf_river":       {"dur": 58, "min_in": 4,   "max": 1, "cred": "Yellowstone NPS / Wikimedia（PD）"},
    "wm_wolf_snow_a":      {"dur": 20, "min_in": 8.0, "max": 2, "cred": "Yellowstone NPS / Wikimedia（PD）"},
    "wm_wolf_snow_b":      {"dur": 18, "min_in": 2.0, "max": 2, "cred": "Yellowstone NPS / Wikimedia（PD）"},
    # ヒグマ（nps_grizzly_steals は下部英語テロップを追い出すため上寄せ強クロップ！）
    "nps_wolf_01":         {"dur": 14, "min_in": 1.0, "max": 2, "cred": "NPS / Neal Herbert（PD）", "zf": 1.16, "zt": 1.28, "origin": "44% 58%", "no_flip": True},
    "nps_grizzly_spring":  {"dur": 48, "min_in": 2.0, "max": 4, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    "nps_grizzly_steals":  {"dur": 68, "min_in": 6.0, "max": 3, "cred": "NPS / Jacob W. Frank（PD）", "zf": 1.32, "zt": 1.38, "origin": "50% 0%", "no_flip": True},
    # NPS オオカミ群れ・単体
    "nps_wolf_03":         {"dur": 12, "min_in": 0.5, "max": 2, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    "nps_wolf_04":         {"dur": 28, "min_in": 2.0, "max": 2, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    "nps_wolf_05":         {"dur": 22, "min_in": 1.5, "max": 2, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    "nps_wolf_06":         {"dur": 16, "min_in": 1.0, "max": 2, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    # NPS 1080p トレイルカメラ系（上下8-10%クロップで日時・RECONYX排除、後半のレンズ塞ぎ回避で dur 制限、鼻接写 nps_w_closeup は完全除外！）
    "nps_w_play":          {"dur": 18, "min_in": 1.0, "max": 2, "cred": "NPS / T. Lewis（PD）", "zf": 1.24, "zt": 1.30, "origin": "50% 50%", "no_flip": True},
    "nps_w_family":        {"dur": 18, "min_in": 1.0, "max": 2, "cred": "NPS / T. Lewis（PD）", "zf": 1.24, "zt": 1.30, "origin": "50% 50%", "no_flip": True},
    "nps_w_howl":          {"dur": 18, "min_in": 1.0, "max": 2, "cred": "NPS / T. Lewis（PD）", "zf": 1.24, "zt": 1.30, "origin": "50% 50%", "no_flip": True},
    "nps_w_pups1":         {"dur": 22, "min_in": 1.0, "max": 2, "cred": "NPS（PD）", "zf": 1.22, "zt": 1.28, "origin": "50% 50%", "no_flip": True},
    "nps_w_pups2":         {"dur": 22, "min_in": 1.0, "max": 2, "cred": "NPS（PD）", "zf": 1.22, "zt": 1.28, "origin": "50% 50%", "no_flip": True},
    # Pexels オオカミ（白い花の px_wolf_08/09 は max=1 に厳格制限！）
    "px_wolf_01":          {"dur": 13, "min_in": 0.5, "max": 3, "cred": "Nicky Pe / Pexels"},
    "px_wolf_02":          {"dur": 20, "min_in": 1.0, "max": 3, "cred": "Nicky Pe / Pexels"},
    "px_wolf_03":          {"dur": 30, "min_in": 1.0, "max": 3, "cred": "Nicky Pe / Pexels"},
    "px_wolf_04":          {"dur": 30, "min_in": 1.0, "max": 3, "cred": "Nicky Pe / Pexels"},
    "px_wolf_05":          {"dur": 15, "min_in": 0.5, "max": 3, "cred": "Nicky Pe / Pexels"},
    "px_wolf_06":          {"dur": 14, "min_in": 0.5, "max": 3, "cred": "Nicky Pe / Pexels"},
    "px_wolf_07":          {"dur": 25, "min_in": 1.0, "max": 2, "cred": "Nicky Pe / Pexels"},
    "px_wolf_08":          {"dur": 15, "min_in": 0.5, "max": 1, "cred": "Nicky Pe / Pexels"},
    "px_wolf_09":          {"dur": 12, "min_in": 0.5, "max": 1, "cred": "Nicky Pe / Pexels"},
    "px_wolf_10":          {"dur": 15, "min_in": 0.5, "max": 2, "cred": "Gabriele Brancati / Pexels"},
    "px_wolf_11":          {"dur": 17, "min_in": 0.5, "max": 3, "cred": "Nicky Pe / Pexels"},
    "px_wolf_12":          {"dur": 18, "min_in": 0.5, "max": 3, "cred": "Nicky Pe / Pexels"},
    # バイソン・エルク
    "px_bison_01":         {"dur": 59, "min_in": 2.0, "max": 3, "cred": "John Foster Rossi / Pexels"},
    "px_bison_02":         {"dur": 9,  "min_in": 0.5, "max": 2, "cred": "Roger Holzberg / Pexels"},
    "px_bison_03":         {"dur": 6,  "min_in": 0.2, "max": 2, "cred": "David Solce / Pexels"},
    "nps_prey_04":         {"dur": 42, "min_in": 2.0, "max": 3, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    "nps_prey_05":         {"dur": 20, "min_in": 1.0, "max": 2, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    "nps_prey_07":         {"dur": 30, "min_in": 1.0, "max": 3, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    "nps_elk_autumn":      {"dur": 72, "min_in": 2.0, "max": 2, "cred": "NPS（PD）", "no_flip": True},
    "nps_elk_herd":        {"dur": 58, "min_in": 2.0, "max": 2, "cred": "NPS / Ethan Crump（PD）", "no_flip": True},
    "px_elk_01":           {"dur": 18, "min_in": 0.5, "max": 3, "cred": "Ligden E / Pexels"},
    "px_elk_02":           {"dur": 30, "min_in": 1.0, "max": 3, "cred": "Dean Diemert / Pexels"},
    "px_elk_03":           {"dur": 13, "min_in": 0.5, "max": 3, "cred": "AP Vibes / Pexels"},
    "nps_prey_11":         {"dur": 42, "min_in": 1.0, "max": 3, "cred": "NPS / Neal Herbert（PD）", "no_flip": True},
    # ビーバー（GLACIERAW タイトル＆黒転をスキップして 6.0s から開始、縦黒帯 K. Buchanan は除外！）
    "nps_beaver_glacier":  {"dur": 40, "min_in": 6.5, "max": 3, "cred": "NPS / Glacier NP（PD）", "no_flip": True},
    "px_river_01":         {"dur": 10, "min_in": 0.5, "max": 2, "cred": "Physical Pixel / Pexels"},
}

WOLF_POOL = [
    "nps_w_howl", "nps_w_play", "nps_w_family", "nps_w_pups1", "nps_w_pups2",
    "px_wolf_11", "px_wolf_12", "px_wolf_05", "nps_wolf_03", "nps_wolf_06",
    "px_wolf_01", "px_wolf_02", "px_wolf_03", "px_wolf_04", "px_wolf_06",
    "px_wolf_10", "nps_wolf_04", "nps_wolf_05", "px_wolf_07",
    "wm_wolf_snow_a", "wm_wolf_snow_b", "px_wolf_08", "px_wolf_09",
]
FAMILY_POOL = ["nps_w_family", "nps_w_play", "nps_w_pups1", "nps_w_pups2"]
GRIZZLY_POOL = ["nps_grizzly_steals", "nps_grizzly_spring", "nps_wolf_01"]
BISON_POOL = ["px_bison_01", "nps_prey_04", "nps_prey_07", "px_bison_02", "nps_prey_05", "px_bison_03"]
ELK_POOL = ["nps_elk_autumn", "nps_elk_herd", "px_elk_03", "px_elk_02", "nps_prey_11", "px_elk_01"]
BEAVER_POOL = ["nps_beaver_glacier"]
RIVER_POOL = ["px_river_01", "nps_prey_05", "px_elk_02", "px_elk_03"]

BLOCK_POOL = {
    "B05": WOLF_POOL, "B06": ELK_POOL, "B07": WOLF_POOL, "B08": WOLF_POOL,
    "B09": GRIZZLY_POOL, "B10": ["nps_grizzly_steals", "nps_grizzly_spring"], "B11": GRIZZLY_POOL,
    "B12": WOLF_POOL, "B13": WOLF_POOL,
    "B14": BISON_POOL, "B15": ["px_elk_01", "px_elk_03", "nps_prey_11"], "B16": BISON_POOL, "B17": BISON_POOL,
    "B18": ["px_wolf_01", "px_wolf_02", "wm_wolf_snow_a"], "B19": WOLF_POOL, "B20": WOLF_POOL,
    "B21": ["nps_prey_11", "px_elk_02", "px_elk_01", "px_elk_03"],
    "B22": FAMILY_POOL, "B23": WOLF_POOL, "B24": FAMILY_POOL, "B25": FAMILY_POOL,
    "B26": RIVER_POOL, "B27": ["nps_elk_autumn", "nps_elk_herd", "px_elk_03", "px_elk_02"], "B28": BEAVER_POOL,
    "B29": RIVER_POOL,
    "B30": ["px_wolf_11", "px_wolf_12", "nps_w_howl"],
    "B31": ["nps_w_howl"] + WOLF_POOL, "B32": ["nps_w_howl"] + WOLF_POOL, "B33": WOLF_POOL, "B34": WOLF_POOL,
    "B35": WOLF_POOL, "B36": WOLF_POOL, "B37": WOLF_POOL, "B38": WOLF_POOL,
    "B39": WOLF_POOL, "B40": ["nps_grizzly_spring"],  # ラスト誘導は確実にヒグマ実映像！
}


def wrap_ja(text, max_len=24):
    if text in EXPLICIT_BREAKS:
        return EXPLICIT_BREAKS[text]
    if len(text) <= max_len or "\n" in text:
        return text
    mid = len(text) // 2
    commas = [i for i, ch in enumerate(text) if ch == "、"]
    if commas:
        best = min(commas, key=lambda idx: abs(idx - mid))
        if 8 <= best <= len(text) - 8:
            return text[: best + 1] + "\n" + text[best + 1 :]
    return text


def highlight_sub(text):
    out = wrap_ja(text)
    for pat, tone in HIGHLIGHT_RULES:
        out = re.sub(pat, lambda m, t=tone: f"{{{{{t}:{m.group(1)}}}}}", out)
    return out


def split_sents(text):
    return [p.strip() for p in re.split(r"(?<=[。？！])", text) if p.strip()] or [text]


def main():
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    os.makedirs(os.path.dirname(NARR_DST), exist_ok=True)
    if os.path.exists(NARR_SRC):
        shutil.copy2(NARR_SRC, NARR_DST)

    tl = json.load(open(TL_PATH, encoding="utf-8"))
    bmap = {l["id"]: l for l in tl["lines"]}

    uses = collections.Counter()
    last_time = {}
    last_clip = None
    cuts = []

    def add_cut(cid, st, en, cut_id, force_in=None, dark=False):
        nonlocal last_clip
        meta = ASSETS[cid]
        dur = en - st
        k = uses[cid]
        uses[cid] += 1
        last_time[cid] = st
        last_clip = cid
        max_in = max(meta["min_in"], meta["dur"] - dur - 0.6)
        if force_in is not None:
            in_sec = force_in
        elif k == 0:
            in_sec = meta["min_in"]
        else:
            span = max(0.0, max_in - meta["min_in"])
            in_sec = meta["min_in"] + (span * (0.58 if k == 1 else 0.30))
        zf = meta.get("zf", 1.14 if k >= 1 else 1.0)
        zt = meta.get("zt", 1.20 if k >= 1 else 1.06)
        orig = meta.get("origin", "50% 50%")
        cuts.append({
            "id": cut_id,
            "src": f"gray_wolf_full/{cid}.mp4",
            "startSec": round(st, 3),
            "endSec": round(en, 3),
            "trimStartSec": round(min(in_sec, max(0.0, meta["dur"] - dur - 0.4)), 2),
            "zoomFrom": zf,
            "zoomTo": zt,
            "origin": orig,
            "credit": meta["cred"],
            "flipX": (k >= 1 and not meta.get("no_flip")),
            "darkGrade": dark,
        })

    # Chapter 1（確定9カット・重複ゼロ・空雪面ゼロ）
    ch1 = [
        ("px_wolf_01", 0.0, 4.2, 1.0),
        ("px_wolf_06", 4.2, 8.2, 1.5),
        ("px_wolf_02", 8.2, 11.4, 2.0),
        ("nps_wolf_01", 11.4, 15.24, 1.0),
        ("px_wolf_07", 15.24, 18.0, 3.0),
        ("nps_wolf_04", 18.0, 23.0, 2.0),
        ("px_wolf_04", 23.0, 28.0, 2.0),
        ("nps_wolf_05", 28.0, 33.4, 1.5),
        ("px_wolf_03", 33.4, bmap["B05"]["start_sec"], 2.5),
    ]
    for i, (cid, st, en, fin) in enumerate(ch1, 1):
        add_cut(cid, st, en, f"c_ch1_{i:02d}", force_in=fin)

    def pick_best(pool, now_sec):
        cands = [c for c in pool if c != last_clip and uses[c] < ASSETS[c]["max"]]
        if not cands:
            cands = [c for c in pool if c != last_clip] or pool
        cands.sort(key=lambda c: (uses[c], -(now_sec - last_time.get(c, -9999))))
        return cands[0]

    cut_num = 10
    for line in tl["lines"]:
        bid = line["id"]
        if bid in ("B01", "B02", "B03", "B04"):
            continue
        st = line["start_sec"]
        idx = tl["lines"].index(line)
        en = tl["lines"][idx + 1]["start_sec"] if idx + 1 < len(tl["lines"]) else tl["total_sec"]
        pool = BLOCK_POOL[bid]
        dark_mood = bid in ("B32", "B33", "B34")  # PvP・同種抗争シーンは引き締まったダークグレーディング
        if bid == "B28":
            add_cut("nps_beaver_glacier", st, en, f"c_{bid}_{cut_num:03d}", force_in=6.5)
            cut_num += 1
            continue
        if bid == "B40":
            add_cut("nps_grizzly_spring", st, en, f"c_{bid}_{cut_num:03d}", force_in=14.0)
            cut_num += 1
            continue
        t = st
        local_idx = 0
        while t < en - 0.1:
            rem = en - t
            dur = rem if rem <= 7.2 else (5.8 if rem - 5.8 >= 2.4 else rem / 2.0)
            if bid == "B30" and local_idx == 1:
                cid = "wm_wolf_river"  # 専用1回限定！
            elif bid == "B37" and rem <= 7.5:
                cid = "px_wolf_03"  # Sランク宣言時は鋭い群れの王者カット！
            else:
                cid = pick_best(pool, t)
            add_cut(cid, t, t + dur, f"c_{bid}_{cut_num:03d}", dark=dark_mood)
            t += dur
            cut_num += 1
            local_idx += 1

    # 字幕（2分割対応で「が、」孤立行を根絶）
    subs = []
    for line in tl["lines"]:
        sents = split_sents(line["text"])
        expanded = []
        for s in sents:
            if s in SPLIT_TWO_SUBS:
                expanded.extend(SPLIT_TWO_SUBS[s])
            else:
                expanded.append(s)
        total_c = max(1, sum(len(s.replace("\n", "")) for s in expanded))
        t = line["start_sec"]
        span = line["end_sec"] - line["start_sec"]
        for s in expanded:
            d = span * len(s.replace("\n", "")) / total_c
            subs.append({"startSec": round(t, 3), "endSec": round(t + d, 3), "text": highlight_sub(s)})
            t += d

    diagrams = [
        {"id": "D1", "startSec": round(bmap["B14"]["start_sec"], 2), "endSec": round(bmap["B14"]["end_sec"] + 2.5, 2)},
        {"id": "D2", "startSec": round(bmap["B16"]["start_sec"] + 1.0, 2), "endSec": round(bmap["B16"]["start_sec"] + 13.0, 2)},
        {"id": "D3", "startSec": round(bmap["B27"]["start_sec"] + 0.5, 2), "endSec": round(bmap["B27"]["end_sec"], 2)},
        {"id": "D4", "startSec": round(bmap["B36"]["start_sec"] + 1.0, 2), "endSec": round(bmap["B36"]["start_sec"] + 13.0, 2)},
    ]

    tsukkomis = [t for l in tl["lines"] for t in l.get("tsukkomi_sec", [])]
    silence_breaks = [{"startSec": round(t - 0.30, 3), "durationSec": 0.30} for t in tsukkomis]
    for bid in ("B09", "B14", "B26", "B31", "B35"):
        silence_breaks.append({"startSec": round(bmap[bid]["start_sec"] - 0.45, 3), "durationSec": 0.45})
    # クイズ正解発表（B32「意外なことに〜」）前に0.70秒の完全無音タメ！
    silence_breaks.append({"startSec": round(bmap["B32"]["start_sec"] - 0.70, 3), "durationSec": 0.70})
    # 最終Sランク宣言直前に0.45秒の完全無音タメ！
    final_s_sec = round(bmap["B37"]["end_sec"] - 2.3, 2)
    silence_breaks.append({"startSec": round(final_s_sec - 0.45, 3), "durationSec": 0.45})

    def ev_st(bid, offset=0.4):
        return round(bmap[bid]["start_sec"] + offset, 2)

    overlays = [
        {"id": "ov01", "type": "action_hud", "variant": "badge", "startSec": 0.9, "durationSec": 3.0, "badgeText": "タイマン評価：中堅", "accent": "amber", "anchor": "top-right", "sfx": "notify"},
        {"id": "ov02", "type": "stat_pop", "startSec": ev_st("B02", 0.2), "durationSec": 2.7, "label": "成獣体重", "value": "30-60kg台", "ratio": 0.25, "accent": "cyan", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov03", "type": "skill_toast", "startSec": bmap["B02"]["tsukkomi_sec"][0], "durationSec": 2.5, "tag": "DEBUFF", "title": "タイマン不利", "accent": "rose", "anchor": "top-left", "sfx": "debuff"},
        {"id": "ov04", "type": "action_hud", "variant": "badge", "startSec": ev_st("B03", 4.8), "durationSec": 3.2, "badgeText": "最終：？ / 天敵：？", "accent": "amber", "anchor": "top-right", "sfx": "notify"},
        {"id": "ov05", "type": "stat_pop", "startSec": ev_st("B04", 5.8), "durationSec": 3.0, "label": "4軸解析", "value": "HNT / PHY / MOB / IQ", "accent": "cyan", "anchor": "top-right", "sfx": "notify"},
        {"id": "ov06", "type": "stat_pop", "startSec": ev_st("B05", 0.3), "durationSec": 3.5, "label": "PHY 体格", "value": "68", "ratio": 0.68, "accent": "amber", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov07", "type": "stat_pop", "startSec": ev_st("B06", 0.3), "durationSec": 3.5, "label": "HNT 単体火力", "value": "72", "ratio": 0.72, "accent": "amber", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov08", "type": "stat_pop", "startSec": ev_st("B06", 9.5), "durationSec": 3.4, "label": "ソロ対エルク", "value": "成功率 約2%", "ratio": 0.02, "accent": "rose", "anchor": "top-right", "sfx": "debuff"},
        {"id": "ov09", "type": "stat_pop", "startSec": ev_st("B08", 1.5), "durationSec": 3.4, "label": "MOB 機動持久", "value": "90", "ratio": 0.90, "accent": "emerald", "anchor": "top-left", "sfx": "buff"},
        {"id": "ov10", "type": "stat_pop", "startSec": ev_st("B08", 10.5), "durationSec": 3.4, "label": "1日移動距離", "value": "20-50km+", "accent": "cyan", "anchor": "top-right", "sfx": "notify"},
        {"id": "ov11", "type": "action_hud", "variant": "hp_pair", "startSec": ev_st("B09", 0.6), "durationSec": 3.8, "leftName": "オオカミ", "leftHp": 0.42, "rightName": "ヒグマ", "rightHp": 0.95, "accent": "rose", "anchor": "top-right", "sfx": "impact"},
        {"id": "ov12", "type": "stat_pop", "startSec": ev_st("B11", 3.5), "durationSec": 3.6, "label": "強奪後の遅延", "value": "+約7.5時間", "accent": "rose", "anchor": "top-left", "sfx": "debuff"},
        {"id": "ov13", "type": "action_hud", "variant": "badge", "startSec": ev_st("B13", 0.4), "durationSec": 3.2, "badgeText": "パーティ編成解禁", "accent": "emerald", "anchor": "top-right", "sfx": "buff"},
        # D1 体重比較図解との1秒かぶり解消（+2.8秒へ後ろ倒し）
        {"id": "ov14", "type": "stat_pop", "startSec": ev_st("B15", 2.8), "durationSec": 3.4, "label": "対エルク効率", "value": "4頭で頭打ち", "accent": "amber", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov15", "type": "skill_toast", "startSec": ev_st("B17", 0.6), "durationSec": 3.5, "tag": "ACTIVE", "title": "3役シフト連携", "accent": "cyan", "anchor": "top-left", "sfx": "buff"},
        {"id": "ov16", "type": "stat_pop", "startSec": ev_st("B18", 0.8), "durationSec": 3.5, "label": "HNT 群れ火力", "value": "72 → 92", "ratio": 0.92, "accent": "emerald", "anchor": "top-right", "sfx": "buff"},
        {"id": "ov17", "type": "skill_toast", "startSec": ev_st("B19", 0.4), "durationSec": 3.4, "tag": "PASSIVE", "title": "異次元の持久追走", "accent": "cyan", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov18", "type": "skill_toast", "startSec": ev_st("B22", 0.6), "durationSec": 3.4, "tag": "PASSIVE", "title": "家族ユニット社会", "accent": "amber", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov19", "type": "action_hud", "variant": "badge", "startSec": ev_st("B23", 3.5), "durationSec": 3.4, "badgeText": "アルファ説は誤解", "accent": "rose", "anchor": "top-right", "sfx": "debuff"},
        {"id": "ov20", "type": "stat_pop", "startSec": ev_st("B26", 1.2), "durationSec": 3.4, "label": "再導入開始", "value": "1995年", "accent": "cyan", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov21", "type": "action_hud", "variant": "badge", "startSec": ev_st("B29", 1.0), "durationSec": 3.6, "badgeText": "2024年研究の留保", "accent": "amber", "anchor": "top-right", "sfx": "notify"},
        {"id": "ov22", "type": "stat_pop", "startSec": ev_st("B32", 2.0), "durationSec": 3.6, "label": "自然死因トップ", "value": "同種間 50%超", "ratio": 0.52, "accent": "rose", "anchor": "top-left", "sfx": "impact"},
        {"id": "ov23", "type": "stat_pop", "startSec": ev_st("B33", 1.2), "durationSec": 3.4, "label": "抗争の致死率", "value": "10%未満", "ratio": 0.1, "accent": "amber", "anchor": "top-right", "sfx": "notify"},
        {"id": "ov24", "type": "stat_pop", "startSec": ev_st("B37", 0.6), "durationSec": 3.2, "label": "外因ペナルティ", "value": "該当なし", "accent": "emerald", "anchor": "top-left", "sfx": "notify"},
        {"id": "ov24b_final_s", "type": "action_hud", "variant": "badge", "startSec": final_s_sec, "durationSec": 3.6, "badgeText": "FINAL RANK: S", "accent": "amber", "anchor": "top-right", "sfx": "impact"},
        {"id": "ov25", "type": "action_hud", "variant": "badge", "startSec": ev_st("B38", 2.2), "durationSec": 3.6, "badgeText": "タクティカル指揮官", "accent": "emerald", "anchor": "top-right", "sfx": "buff"},
    ]

    diag_sec = sum(d["endSec"] - d["startSec"] for d in diagrams)
    total_sec = tl["total_sec"]
    data = {
        "totalSec": total_sec,
        "totalFrames": tl["total_frames"],
        "fps": 30,
        "chapterStarts": {
            "act1End": round(bmap["B09"]["start_sec"], 2),
            "act2End": round(bmap["B26"]["start_sec"], 2),
        },
        "ratio": {
            "realVideoPct": round(100.0 * (total_sec - diag_sec) / total_sec, 1),
            "diagramPct": round(100.0 * diag_sec / total_sec, 1),
        },
        "cuts": cuts,
        "subs": subs,
        "overlays": overlays,
        "diagrams": diagrams,
        "tsukkomiSec": tsukkomis,
        "silenceBreaks": silence_breaks,
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"WROTE {OUT_JSON}: cuts={len(cuts)} unique={len(uses)} video={data['ratio']['realVideoPct']}% diagram={data['ratio']['diagramPct']}% total={total_sec:.2f}s")
    print("B40 clips:", [c["src"] for c in cuts if c["id"].startswith("c_B40")])
    print("B28 clips:", [c["src"] for c in cuts if c["id"].startswith("c_B28")])
    print("wm_wolf_river count:", uses["wm_wolf_river"])
    print("px_wolf_08/09 counts:", uses["px_wolf_08"], uses["px_wolf_09"])


if __name__ == "__main__":
    main()
