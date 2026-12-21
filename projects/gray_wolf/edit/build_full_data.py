"""
11_gray_wolf 本編データ生成 v2（全11項目レビュー反映版）
- 実測 timeline_v0_1.json（8:04前後）＋ 新規 PD US NPS 映像（wm_wolf_river / wm_wolf_snow_a / wm_wolf_snow_b / nps_beaver_glacier / nps_beaver_buchanan / nps_grizzly_spring）
- 反映済み修正:
  * 01:31-01:34 hp_pair 左端見切れ（EventOverlayLayer 側で修正済み）
  * 06:56 D4 の右上バッジは「?」に変更し、B37「最終ランクはSだ。」の瞬間に FINAL RANK: S バッジを表示
  * ビーバー映像をヌートリア疑惑の px_beaver_01 から確実な NPS アメリカビーバー（Glacier NP / Buchanan）へ差替
  * nps_wolf_01（ヒグマ遠景）はヒグマ話題（B02/B09-B11）のみに限定し、B40誘導は近距離ヒグマ（nps_grizzly_spring）へ変更
  * 字幕を文節ベースの自然な改行（1行18〜22文字目安、単語途中・1文字落ち撲滅）
"""

import json
import os
import re
import shutil

BASE = "projects/gray_wolf"
TL_PATH = os.path.join(BASE, "timeline", "timeline_v0_1.json")
LEDGER_PATH = os.path.join(BASE, "assets", "asset_ledger.json")
NARR_SRC = os.path.join(BASE, "audio", "narration_gray_wolf_full_v0_1.wav")
NARR_DST = "studio/public/gray_wolf_full/narration_full.wav"
OUT_JSON = "studio/src/data/grayWolfFullData.json"

# ブロックごとの話題プール
BLOCK_TOPIC = {
    "B01": "wolf_pack", "B02": "grizzly_vs", "B03": "wolf_snow", "B04": "wolf_pack",
    "B05": "wolf_close", "B06": "elk", "B07": "wolf_close", "B08": "wolf_snow",
    "B09": "grizzly_vs", "B10": "grizzly_close", "B11": "grizzly_vs", "B12": "wolf_close",
    "B13": "wolf_snow", "B14": "bison", "B15": "elk", "B16": "bison",
    "B17": "bison", "B18": "wolf_pack", "B19": "wolf_snow", "B20": "wolf_river",
    "B21": "elk", "B22": "wolf_pack", "B23": "wolf_close", "B24": "wolf_pack",
    "B25": "wolf_snow", "B26": "wolf_river", "B27": "elk", "B28": "beaver",
    "B29": "wolf_river", "B30": "wolf_river", "B31": "wolf_snow", "B32": "wolf_snow",
    "B33": "wolf_pack", "B34": "wolf_close", "B35": "wolf_snow", "B36": "wolf_pack",
    "B37": "wolf_snow", "B38": "wolf_river", "B39": "wolf_snow", "B40": "grizzly_close",
}

HIGHLIGHT_RULES = [
    (r"(Sランク|Sだ|88\.5|パーティ特化型タクティカル・コマンダー|栄養段階カスケード)", "gold"),
    (r"(中堅クラス|凡人|2パーセント|ほぼ絶望|7\.5時間|50パーセント以上|10パーセント未満|ガチPvP|タイマン不利|Bランク|B級)", "red"),
    (r"(ヒグマ|バイソン|エルク|ビーバー|イエローストーン|1995年|2024年|9頭から13頭|4頭前後|20倍|30キロから60キロ台|900キロ|20キロから50キロ|50キロから60キロ)", "cyan"),
]

# 単語途中改行・1文字落ちが出た箇所の明示的な文節改行マップ
EXPLICIT_BREAKS = {
    "北方の大型オスでも多くは40キロから60キロ前後で、400キロを超えるヒグマとは装甲の厚みがまるで違う。":
        "北方の大型オスでも多くは40〜60キロ前後で、\n400キロを超えるヒグマとは装甲の厚みがまるで違う。",
    "イエローストーンの調査では、オオカミが苦労してエルクを仕留めても、においを嗅ぎつけたヒグマに横取りされるケースが何度も記録されている。":
        "イエローストーンの調査では、オオカミがエルクを仕留めても、\nヒグマに横取りされるケースが何度も記録されている。",
    "通常のパトロールでも時速8キロ台から10キロ前後で延々と移動し、獲物を見つければ何キロも追い続ける。":
        "通常のパトロールでも時速8〜10キロ前後で延々と移動し、\n獲物を見つければ何キロも追い続ける。",
    "2024年に発表された20年規模の長期実験では、エルクの減少には人間の狩猟や干ばつも大きく影響しており、オオカミを戻しただけで川の地形まで自動で元通りになったわけではない、と慎重に指摘されている。":
        "2024年の20年規模の長期実験では、人間の狩猟や干ばつも影響しており、\nオオカミだけで川の地形まで自動回復したわけではないと指摘されている。",
    "それでも、エサの行動を変え、食べ残しをカラスやキツネやヒグマに供給し、森のバランス全体を動かす影響力は規格外だ。":
        "エサの行動を変え、食べ残しをカラスやヒグマに供給し、\n森のバランス全体を動かす影響力は規格外だ。",
    "勝敗を決めるのは体の大きさだけでなく、その場にいる頭数の差と、前線で戦える経験豊富な年長個体が何頭いるかだという。":
        "勝敗を決めるのは体格だけでなく、その場にいる頭数の差と、\n前線で戦える経験豊富な年長個体が何頭いるかだという。",
    "だが実際の生態である群れ運用を含めると、分散による実効耐久74、火力92、包囲網を含めた機動92、連携知能96で、平均は88.5まで跳ね上がる。":
        "だが群れ運用を含めると、実効耐久74・火力92・機動92・\n連携知能96で、平均は88.5まで跳ね上がる。",
    "ちなみに、そのオオカミから容赦なく獲物を横取りしていた「北半球の略奪者」ヒグマの真の実力は、こちらの動画で徹底検証している。":
        "そのオオカミから獲物を横取りしていた「北半球の略奪者」\nヒグマの真の実力は、こちらの動画で徹底検証している。",
}


def wrap_ja(text, max_len=24):
    if text in EXPLICIT_BREAKS:
        return EXPLICIT_BREAKS[text]
    if len(text) <= max_len or "\n" in text:
        return text
    # 読点（、）が中央付近にあればそこで2行に分ける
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
    parts = [p.strip() for p in re.split(r"(?<=[。？！])", text) if p.strip()]
    return parts or [text]


def make_item(cid, dur, cred, pd=True):
    return {"id": cid, "duration_sec": dur, "credit": cred + ("（PD）" if pd else "")}


def build_pools(ledger):
    # px_beaver_01（ヌートリア疑惑）は完全除外、nps_wolf_01（ヒグマ遠景）は grizzly_vs のみに限定！
    ok = [
        x for x in ledger
        if x.get("commercial_ok")
        and "2160x3840" not in x["type"]
        and x["id"] not in ("px_beaver_01", "nps_wolf_01")
    ]
    all_w = [
        {"id": x["id"], "duration_sec": x.get("duration_sec", 15), "credit": x["credit"] + ("（PD）" if "public domain" in x["license"].lower() else "")}
        for x in ok if "canis" in x["species"].lower()
    ]
    pools = {
        "grizzly_vs": [
            make_item("nps_wolf_01", 14.0, "NPS / Neal Herbert", True),
            make_item("nps_grizzly_spring", 48.0, "NPS / Neal Herbert", True),
        ],
        "grizzly_close": [
            make_item("nps_grizzly_spring", 48.0, "NPS / Neal Herbert", True),
        ],
        "bison": [
            {"id": x["id"], "duration_sec": x.get("duration_sec", 20), "credit": x["credit"] + ("（PD）" if "public domain" in x["license"].lower() else "")}
            for x in ok if "bison" in x["species"].lower()
        ],
        "elk": [
            {"id": x["id"], "duration_sec": x.get("duration_sec", 20), "credit": x["credit"] + ("（PD）" if "public domain" in x["license"].lower() else "")}
            for x in ok if "cervus" in x["species"].lower() or "elk" in x["title"].lower()
        ],
        "beaver": [
            make_item("nps_beaver_glacier", 40.0, "NPS / Glacier NP", True),
            make_item("nps_beaver_buchanan", 70.0, "NPS / R. Buchanan", True),
        ],
        "wolf_river": [
            make_item("wm_wolf_river", 58.0, "Yellowstone NPS / Wikimedia", True),
            make_item("wm_wolf_snow_a", 20.0, "Yellowstone NPS / Wikimedia", True),
            make_item("wm_wolf_snow_b", 18.0, "Yellowstone NPS / Wikimedia", True),
        ],
        "wolf_snow": [
            make_item("wm_wolf_snow_a", 20.0, "Yellowstone NPS / Wikimedia", True),
            make_item("wm_wolf_snow_b", 18.0, "Yellowstone NPS / Wikimedia", True),
            make_item("px_wolf_04", 28.0, "Nicky Pe / Pexels", False),
            make_item("nps_wolf_04", 26.0, "NPS / Neal Herbert", True),
        ],
        "wolf_pack": [
            make_item("wm_wolf_river", 58.0, "Yellowstone NPS / Wikimedia", True),
            make_item("nps_wolf_04", 26.0, "NPS / Neal Herbert", True),
            make_item("nps_wolf_05", 20.0, "NPS / Neal Herbert", True),
            make_item("px_wolf_01", 12.0, "Nicky Pe / Pexels", False),
            make_item("px_wolf_02", 18.0, "Nicky Pe / Pexels", False),
            make_item("px_wolf_03", 28.0, "Nicky Pe / Pexels", False),
        ],
        "wolf_close": [
            make_item("wm_wolf_snow_a", 20.0, "Yellowstone NPS / Wikimedia", True),
            make_item("wm_wolf_snow_b", 18.0, "Yellowstone NPS / Wikimedia", True),
            make_item("px_wolf_06", 13.0, "Nicky Pe / Pexels", False),
            make_item("px_wolf_07", 24.0, "Nicky Pe / Pexels", False),
            make_item("px_wolf_05", 14.0, "Nicky Pe / Pexels", False),
        ],
    }
    for k in list(pools.keys()):
        if not pools[k]:
            pools[k] = all_w
    return pools


def main():
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    os.makedirs(os.path.dirname(NARR_DST), exist_ok=True)
    if os.path.exists(NARR_SRC):
        shutil.copy2(NARR_SRC, NARR_DST)

    tl = json.load(open(TL_PATH, encoding="utf-8"))
    ledger = json.load(open(LEDGER_PATH, encoding="utf-8"))
    pools = build_pools(ledger)
    cursor = {k: 0 for k in pools}
    bmap = {l["id"]: l for l in tl["lines"]}

    cuts = []
    last_clip = None
    ch1_fixed = [
        ("px_wolf_01", 0.0, 4.2, 1.0, 1.0, 1.06, "50% 50%", "Nicky Pe / Pexels"),
        ("wm_wolf_snow_a", 4.2, 8.2, 1.0, 1.02, 1.06, "50% 50%", "Yellowstone NPS / Wikimedia（PD）"),
        ("px_wolf_02", 8.2, 11.4, 2.0, 1.0, 1.05, "50% 50%", "Nicky Pe / Pexels"),
        ("nps_wolf_01", 11.4, 15.24, 1.0, 1.16, 1.28, "44% 58%", "NPS / Neal Herbert（PD）"),
        ("px_wolf_07", 15.24, 18.0, 3.0, 1.05, 1.0, "50% 50%", "Nicky Pe / Pexels"),
        ("nps_wolf_04", 18.0, 23.0, 2.0, 1.0, 1.06, "50% 50%", "NPS / Neal Herbert（PD）"),
        ("wm_wolf_snow_b", 23.0, 28.0, 1.5, 1.0, 1.06, "50% 50%", "Yellowstone NPS / Wikimedia（PD）"),
        ("nps_wolf_05", 28.0, 33.4, 1.5, 1.02, 1.07, "50% 50%", "NPS / Neal Herbert（PD）"),
        ("px_wolf_03", 33.4, bmap["B05"]["start_sec"], 2.5, 1.0, 1.05, "50% 50%", "Nicky Pe / Pexels"),
    ]
    for idx, (cid, st, en, ts, zf, zt, orig, cred) in enumerate(ch1_fixed, 1):
        cuts.append({
            "id": f"c_ch1_{idx:02d}",
            "src": f"gray_wolf_full/{cid}.mp4",
            "startSec": round(st, 3),
            "endSec": round(en, 3),
            "trimStartSec": ts,
            "zoomFrom": zf,
            "zoomTo": zt,
            "origin": orig,
            "credit": cred,
        })
        last_clip = cid

    cut_num = 10
    for line in tl["lines"]:
        bid = line["id"]
        if bid in ("B01", "B02", "B03", "B04"):
            continue
        st = line["start_sec"]
        next_idx = tl["lines"].index(line) + 1
        en = tl["lines"][next_idx]["start_sec"] if next_idx < len(tl["lines"]) else tl["total_sec"]
        topic = BLOCK_TOPIC.get(bid, "wolf_pack")
        pool = pools[topic]
        t = st
        while t < en - 0.1:
            rem = en - t
            dur = rem if rem <= 7.2 else (5.6 if rem - 5.6 >= 2.2 else rem / 2.0)
            item = pool[cursor[topic] % len(pool)]
            if item["id"] == last_clip and len(pool) > 1:
                cursor[topic] += 1
                item = pool[cursor[topic] % len(pool)]
            cursor[topic] += 1
            max_in = max(0.0, float(item.get("duration_sec", 10)) - dur - 0.6)
            in_sec = round((cursor[topic] * 3.1) % max_in, 2) if max_in > 1.0 else 0.0
            is_grizzly_far = item["id"] == "nps_wolf_01"
            cuts.append({
                "id": f"c_{bid}_{cut_num:03d}",
                "src": f"gray_wolf_full/{item['id']}.mp4",
                "startSec": round(t, 3),
                "endSec": round(t + dur, 3),
                "trimStartSec": in_sec,
                "zoomFrom": 1.16 if is_grizzly_far else (1.0 if cut_num % 2 == 0 else 1.05),
                "zoomTo": 1.28 if is_grizzly_far else (1.06 if cut_num % 2 == 0 else 1.0),
                "origin": "44% 58%" if is_grizzly_far else "50% 50%",
                "credit": item["credit"],
            })
            last_clip = item["id"]
            t += dur
            cut_num += 1

    subs = []
    for line in tl["lines"]:
        sents = split_sents(line["text"])
        total_c = max(1, sum(len(s) for s in sents))
        t = line["start_sec"]
        span = line["end_sec"] - line["start_sec"]
        for s in sents:
            d = span * len(s) / total_c
            subs.append({
                "startSec": round(t, 3),
                "endSec": round(t + d, 3),
                "text": highlight_sub(s),
            })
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
        {"id": "ov14", "type": "stat_pop", "startSec": ev_st("B15", 1.0), "durationSec": 3.4, "label": "対エルク効率", "value": "4頭で頭打ち", "accent": "amber", "anchor": "top-left", "sfx": "notify"},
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
        # 07:26「最終ランクはSだ。」の瞬間に初めて S を解禁！
        {"id": "ov24b_final_s", "type": "action_hud", "variant": "badge", "startSec": round(bmap["B37"]["end_sec"] - 2.3, 2), "durationSec": 3.4, "badgeText": "FINAL RANK: S", "accent": "amber", "anchor": "top-right", "sfx": "impact"},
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
    print(f"WROTE {OUT_JSON}: cuts={len(cuts)} subs={len(subs)} overlays={len(overlays)} video={data['ratio']['realVideoPct']}% diagram={data['ratio']['diagramPct']}% total={total_sec:.2f}s")


if __name__ == "__main__":
    main()
