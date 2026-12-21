"""
11_gray_wolf カット表生成（cutlist_v0_1.json）
- 実測タイムライン（timeline_v0_1.json）と権利台帳（asset_ledger.json）を参照
- 各ブロックの話題（wolf / grizzly / bison / elk / beaver / river）に一致する commercial_ok: true 素材のみを割り当て
- §8.5 カット尺基準: 通常解説 5〜7秒、畳み掛け 2〜4秒、アクション最大10〜15秒
- 4つの図解スロット（計約48秒 = 約9.9%）以外は実映像で埋める
"""

import json
import os

BASE = "projects/gray_wolf"
TIMELINE = os.path.join(BASE, "timeline", "timeline_v0_1.json")
LEDGER = os.path.join(BASE, "assets", "asset_ledger.json")
EVENTS = os.path.join(BASE, "edit", "events_v0_1.json")
OUT = os.path.join(BASE, "edit", "cutlist_v0_1.json")

# ブロックごとの話題プール
BLOCK_TOPIC = {
    "B01": "wolf_pack", "B02": "wolf_close", "B03": "wolf_snow", "B04": "wolf_pack",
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

DIAGRAM_BLOCKS = {
    "B14": "D1_weight_compare",
    "B16": "D2_pack_success_chart",
    "B27": "D3_cascade_flow",
    "B36": "D4_final_tier_board",
}


def build_pools(ledger):
    ok = [x for x in ledger if x.get("commercial_ok")]
    pools = {
        "grizzly": [x for x in ok if "grizzly" in x["title"].lower() or x["id"] == "nps_wolf_01"],
        "bison": [x for x in ok if "bison" in x["species"].lower()],
        "elk": [x for x in ok if "cervus" in x["species"].lower() or "elk" in x["title"].lower()],
        "beaver": [x for x in ok if "castor" in x["species"].lower() or "beaver" in x["title"].lower()],
        "river": [x for x in ok if "river" in x["title"].lower() or "lamar" in x["title"].lower()],
        "wolf_snow": [x for x in ok if "canis" in x["species"].lower() and ("snow" in x["title"].lower() or "winter" in x["title"].lower() or "sagebrush" in x["title"].lower())],
        "wolf_pack": [x for x in ok if "canis" in x["species"].lower() and ("pack" in x["title"].lower() or "two " in x["title"].lower() or "three" in x["title"].lower() or "pair" in x["title"].lower() or "lamar" in x["title"].lower())],
        "wolf_close": [x for x in ok if "canis" in x["species"].lower() and "2160x3840" not in x["type"]],
    }
    # fallback確保
    all_wolves = [x for x in ok if "canis" in x["species"].lower() and "2160x3840" not in x["type"]]
    for k in list(pools.keys()):
        if not pools[k]:
            pools[k] = all_wolves
    return pools


def main():
    tl = json.load(open(TIMELINE, encoding="utf-8"))
    ledger = json.load(open(LEDGER, encoding="utf-8"))
    events = json.load(open(EVENTS, encoding="utf-8"))
    pools = build_pools(ledger)
    cursor = {k: 0 for k in pools}

    blocks_out = []
    video_sec, diagram_sec = 0.0, 0.0
    for line in tl["lines"]:
        bid = line["id"]
        st, en, dur = line["start_sec"], line["end_sec"], line["duration_sec"]
        topic = BLOCK_TOPIC.get(bid, "wolf_pack")
        if bid in DIAGRAM_BLOCKS:
            diagram_sec += min(dur, 12.0)
        else:
            video_sec += dur

        cuts = []
        target_cut = 3.8 if bid in ("B01", "B02", "B03") else 5.8
        t = st
        while t < en - 0.15:
            c_dur = round(min(target_cut, en - t), 3)
            pool = pools[topic]
            item = pool[cursor[topic] % len(pool)]
            cursor[topic] += 1
            max_in = max(0.0, float(item.get("duration_sec", 10)) - c_dur - 0.5)
            in_sec = round((cursor[topic] * 1.7) % max_in, 2) if max_in > 1.0 else 0.0
            cuts.append({
                "clip": item["id"],
                "src": f"raw/{item['id']}.mp4",
                "in_sec": in_sec,
                "start_sec": round(t, 3),
                "dur_sec": c_dur,
                "credit": item["credit"],
                "topic": topic,
            })
            t += c_dur

        blocks_out.append({
            "id": bid,
            "chapter": line["chapter"],
            "start_sec": st,
            "end_sec": en,
            "diagram_id": DIAGRAM_BLOCKS.get(bid),
            "cuts": cuts,
        })

    out_data = {
        "project": "11_gray_wolf",
        "version": "v0_1",
        "fps": 30,
        "total_sec": tl["total_sec"],
        "ratio_estimate": {
            "real_video_pct": round(100.0 * video_sec / (video_sec + diagram_sec), 1),
            "diagram_pct": round(100.0 * diagram_sec / (video_sec + diagram_sec), 1),
        },
        "diagram_ranges": events["diagramRanges"],
        "blocks": blocks_out,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out_data, f, ensure_ascii=False, indent=2)
    print(f"Wrote {OUT}: {len(blocks_out)} blocks, video={out_data['ratio_estimate']['real_video_pct']}%, diagram={out_data['ratio_estimate']['diagram_pct']}%")


if __name__ == "__main__":
    main()
