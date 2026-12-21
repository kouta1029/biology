"""
11_gray_wolf 本編データ生成（studio/src/data/grayWolfFullData.json）
- 実測 timeline_v0_1.json（480.57s・全40ブロック）＋ asset_ledger.json（commercial_ok: true 29本）から
  カット表・ハイライト字幕・イベント連動UI・ツッコミSE・無音ブレイク・図解4枠を一括生成
- 第1章レビュー反映済み:
  * 0:01 は「タイマン評価：中堅」（S? ネタバレ撤去）、B03 に「最終：？ / 天敵：？」
  * B04 UI は「HNT / PHY / MOB / IQ」（字幕重複ゼロ・3秒）
  * nps_wolf_01（ヒグマ vs オオカミ）は中央2頭へ寄りズーム（1.14→1.26, origin 44% 58%）
  * 1.5秒未満の端数カットゼロ、同一クリップの連続禁止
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

BLOCK_TOPIC = {
    "B01": "wolf_pack", "B02": "grizzly", "B03": "wolf_snow", "B04": "wolf_pack",
    "B05": "wolf_close", "B06": "elk", "B07": "wolf_close", "B08": "wolf_pack",
    "B09": "grizzly", "B10": "grizzly", "B11": "grizzly", "B12": "wolf_close",
    "B13": "wolf_pack", "B14": "bison", "B15": "elk", "B16": "bison",
    "B17": "bison", "B18": "wolf_pack", "B19": "wolf_snow", "B20": "wolf_pack",
    "B21": "elk", "B22": "wolf_pack", "B23": "wolf_close", "B24": "wolf_pack",
    "B25": "wolf_pack", "B26": "river", "B27": "elk", "B28": "beaver",
    "B29": "river", "B30": "wolf_pack", "B31": "wolf_snow", "B32": "wolf_pack",
    "B33": "wolf_pack", "B34": "wolf_close", "B35": "wolf_snow", "B36": "wolf_pack",
    "B37": "wolf_snow", "B38": "wolf_pack", "B39": "wolf_snow", "B40": "grizzly",
}

HIGHLIGHT_RULES = [
    (r"(Sランク|Sだ|88\.5|パーティ特化型タクティカル・コマンダー|栄養段階カスケード)", "gold"),
    (r"(中堅クラス|凡人|2パーセント|ほぼ絶望|7\.5時間|50パーセント以上|10パーセント未満|ガチPvP|タイマン不利|Bランク|B級)", "red"),
    (r"(ヒグマ|バイソン|エルク|ビーバー|イエローストーン|1995年|2024年|9頭から13頭|4頭前後|20倍|30キロから60キロ台|900キロ|20キロから50キロ|50キロから60キロ)", "cyan"),
]


def highlight_sub(text):
    out = text
    for pat, tone in HIGHLIGHT_RULES:
        out = re.sub(pat, lambda m, t=tone: f"{{{{{t}:{m.group(1)}}}}}", out)
    return out


def split_sents(text):
    parts = [p.strip() for p in re.split(r"(?<=[。？！])", text) if p.strip()]
    return parts or [text]


def build_pools(ledger):
    ok = [x for x in ledger if x.get("commercial_ok") and "2160x3840" not in x["type"]]
    all_w = [x for x in ok if "canis" in x["species"].lower()]
    pools = {
        "grizzly": [x for x in ok if "grizzly" in x["title"].lower() or x["id"] == "nps_wolf_01"],
        "bison": [x for x in ok if "bison" in x["species"].lower()],
        "elk": [x for x in ok if "cervus" in x["species"].lower() or "elk" in x["title"].lower()],
        "beaver": [x for x in ok if "castor" in x["species"].lower() or "beaver" in x["title"].lower()],
        "river": [x for x in ok if "river" in x["title"].lower() or "lamar" in x["title"].lower()],
        "wolf_snow": [x for x in all_w if any(w in x["title"].lower() for w in ("snow", "winter", "sagebrush", "lamar"))],
        "wolf_pack": [x for x in all_w if any(w in x["title"].lower() for w in ("pack", "two ", "three", "pair", "lamar"))],
        "wolf_close": all_w,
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

    # Chapter 1 (0-39s) の確定カット（レビュー反映済み・重複ゼロ）
    cuts = []
    last_clip = None
    ch1_fixed = [
        ("px_wolf_01", 0.0, 4.2, 1.0, 1.0, 1.06, "50% 50%", "Nicky Pe / Pexels"),
        ("px_wolf_06", 4.2, 8.2, 1.5, 1.04, 1.0, "50% 50%", "Nicky Pe / Pexels"),
        ("px_wolf_02", 8.2, 11.4, 2.0, 1.0, 1.05, "50% 50%", "Nicky Pe / Pexels"),
        ("nps_wolf_01", 11.4, 15.24, 1.0, 1.14, 1.26, "44% 58%", "NPS / Neal Herbert（PD）"),
        ("px_wolf_07", 15.24, 18.0, 3.0, 1.05, 1.0, "50% 50%", "Nicky Pe / Pexels"),
        ("nps_wolf_04", 18.0, 23.0, 2.0, 1.0, 1.06, "50% 50%", "NPS / Neal Herbert（PD）"),
        ("px_wolf_04", 23.0, 28.0, 2.0, 1.0, 1.06, "50% 50%", "Nicky Pe / Pexels"),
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

    # Chapter 2-6 (B05-B40) 自動割当（端数1.5s未満マージ＋連続重複回避）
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
            # 連続同一クリップ回避
            item = pool[cursor[topic] % len(pool)]
            if item["id"] == last_clip and len(pool) > 1:
                cursor[topic] += 1
                item = pool[cursor[topic] % len(pool)]
            cursor[topic] += 1
            max_in = max(0.0, float(item.get("duration_sec", 10)) - dur - 0.5)
            in_sec = round((cursor[topic] * 1.9) % max_in, 2) if max_in > 1.0 else 0.0
            is_grizzly_far = item["id"] == "nps_wolf_01"
            cuts.append({
                "id": f"c_{bid}_{cut_num:03d}",
                "src": f"gray_wolf_full/{item['id']}.mp4",
                "startSec": round(t, 3),
                "endSec": round(t + dur, 3),
                "trimStartSec": in_sec,
                "zoomFrom": 1.14 if is_grizzly_far else (1.0 if cut_num % 2 == 0 else 1.05),
                "zoomTo": 1.26 if is_grizzly_far else (1.06 if cut_num % 2 == 0 else 1.0),
                "origin": "44% 58%" if is_grizzly_far else "50% 50%",
                "credit": item["credit"] + ("（PD）" if "public domain" in item["license"].lower() else ""),
            })
            last_clip = item["id"]
            t += dur
            cut_num += 1

    # 字幕（文ごと按分・重要語色分け）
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

    # 4つの図解スロット（計約46.5s / 480.6s = 9.7%、実映像 90.3%！）
    diagrams = [
        {"id": "D1", "startSec": round(bmap["B14"]["start_sec"], 2), "endSec": round(bmap["B14"]["end_sec"] + 2.5, 2)},
        {"id": "D2", "startSec": round(bmap["B16"]["start_sec"] + 1.0, 2), "endSec": round(bmap["B16"]["start_sec"] + 13.0, 2)},
        {"id": "D3", "startSec": round(bmap["B27"]["start_sec"] + 0.5, 2), "endSec": round(bmap["B27"]["end_sec"], 2)},
        {"id": "D4", "startSec": round(bmap["B36"]["start_sec"] + 1.0, 2), "endSec": round(bmap["B36"]["start_sec"] + 13.0, 2)},
    ]

    # 無音ブレイク（ツッコミ直前0.3s ＋ 章転換0.45s）
    tsukkomis = [t for l in tl["lines"] for t in l.get("tsukkomi_sec", [])]
    silence_breaks = [{"startSec": round(t - 0.30, 3), "durationSec": 0.30} for t in tsukkomis]
    for bid in ("B09", "B14", "B26", "B31", "B35"):
        silence_breaks.append({"startSec": round(bmap[bid]["start_sec"] - 0.45, 3), "durationSec": 0.45})

    # イベント連動UI（ネタバレ回避・重複回避・1〜4秒・12文字以内）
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
        {"id": "ov24", "type": "stat_pop", "startSec": ev_st("B37", 0.6), "durationSec": 3.4, "label": "外因ペナルティ", "value": "該当なし", "accent": "emerald", "anchor": "top-left", "sfx": "buff"},
        {"id": "ov25", "type": "action_hud", "variant": "badge", "startSec": ev_st("B38", 1.0), "durationSec": 3.6, "badgeText": "タクティカル指揮官", "accent": "emerald", "anchor": "top-right", "sfx": "buff"},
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
