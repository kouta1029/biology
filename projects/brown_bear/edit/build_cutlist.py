"""
ヒグマ回 カット表（EDL）生成。
入力: timeline/timeline_v0_2.json（ナレーション実測）、assets/asset_ledger.json（素材台帳）、edit/clip_durations.tsv
出力: edit/cutlist_v0_2.json（ブロックごとのカット：素材ID・開始秒・尺・速度・画面部品）
方針v2.0: 実映像85%以上、カットは3〜5秒、純グラフィック画面は14秒以内。同じ素材区間は使い回さない。
in点は目安。edit/contact/ のコマ画像で目視確認し、必要なら SEEDS を直して再生成する。
"""
import json, os, sys
import numpy as np
BASE = os.path.join(os.path.dirname(__file__), "..")
_TLP = sys.argv[1] if len(sys.argv) > 1 else (f"{BASE}/timeline/timeline_final.json" if os.path.exists(f"{BASE}/timeline/timeline_final.json") else f"{BASE}/timeline/timeline_v0_2.json")
TL = json.load(open(_TLP))
OUT = f"{BASE}/edit/cutlist_final.json" if "final" in _TLP else f"{BASE}/edit/cutlist_v0_2.json"
LED = {a["id"]: a for a in json.load(open(f"{BASE}/assets/asset_ledger.json"))}
DUR = dict(l.split("\t") for l in open(f"{BASE}/edit/clip_durations.tsv").read().split("\n") if l)
FPS = 30

# 素材ごとの使える区間（秒）。edit/contact の密なコマ画像を目視して、ヒグマ・対象種が映る区間だけを残した。
# 除外: タイトル・地図・インタビュー・人物・手元・飼育下・オオカミの死骸の寄り（cx22 4:00〜5:30、グロ回避）
SEGS = {
    "nps02": [(0, 15)], "nps26": [(70, 76)],
    "nps01": [(2, 48)], "nps05": [(6, 68)], "nps19": [(0, 30)], "nps20": [(0, 22)],
    "cx01": [(0, 40)], "cx02": [(0, 29)], "cx03": [(0, 80), (135, 187)], "cx04": [(0, 65)], "cx05": [(0, 121)],
    "cx10": [(18, 26), (36, 44)], "cx12": [(0, 9)], "cx13": [(0, 5)], "cx16": [(5, 19)],
    "cx19": [(0, 150)], "cx20": [(0, 48)],
    "cx22": [(0, 4), (60, 90), (96, 110), (114, 190), (192, 205), (208.5, 236)],  # 205〜208 は雪だけ
    "cx30": [(0.3, 89.2)],
    # USGS Northern Divide Bear Project のセンサーカメラ（パブリックドメイン）。文字画面と、エルクの死骸の赤い肉が見える us01 27〜38秒は除外
    "us01": [(43.5, 53.5), (60.5, 296)], "us02": [(1, 168)], "us03": [(1, 136)], "us04": [(1, 85)],
    "us05": [(1, 49)], "us06": [(0.5, 26.5)], "us07": [(0.5, 29.5)],  # 米国魚類野生生物局・7ショット（干潟・砂の崖・杭のそば）
}
# nps09/nps10/nps11 は権利未確認（NPSページに「公共ドメインとみなすべきでない」、撮影者名なし）のため除外
# nps05 はページで公共ドメインを確認できないため不使用（同撮影者の nps01 は確認済み）
# cx14 は動物園のトラ（§7.8）なので不使用、cx10 は引きの区間でも肉が映るため不使用、cx12 は肉片の映らない区間のみ
# nps07（4:3の小窓・低画質）と cx06（352x240）は書き出し後の確認で除外
# 特定の区間（設計書 §5.1）
FIXED = {
    "B30": [("cx13", 0.7, 4.07, 1.0), ("cx13", 20.95, 1.05, 0.5)],  # 檻の中のトラ → 飛び出しを0.5倍スローで（素材は22秒で空の檻になる）
    "B14": [("cx22", 115.0, 4.0, 1.0), ("cx22", 125.0, 4.0, 1.0)],
    "B26": [("cx22", 96.0, 4.0, 1.0), ("us01", 129.5, 4.0, 1.0)],  # 対戦カード：ヒグマ側はオオカミを追い払う場面（動きが小さいと書き出し後の静止検出にかかる）
    "B28": [("cx12", 0.0, 5.0, 1.0)],              # 対戦カード（冒頭5秒）の相手側だけに使う
    "B31": [("cx13", 0.0, 5.0, 1.0), ("cx04", 30.0, 4.0, 1.0)],  # 対戦カード：トラ側は檻のトラ、ヒグマ側は川の中の2頭（カードの帯の中にクマが入る区間）
    "B15": [("cx22", 135.0, 4.0, 1.0), ("cx02", 17.0, 4.0, 1.0)]  # 奪う側：サケをくわえて歩くヒグマ,
}
# 対戦カードの横長の枠に映す範囲（object-position）。us01 は動物が画面の下3分の1を走る
CARD_POS = {("B26", 1): "50% 88%"}
# ブロック → 使う素材（優先順）と画面部品
PLAN = {
    "B01": (["cx01", "cx02", "cx04", "nps01", "cx03", "cx30"], "QuickCut+HudStamp", 2.5),
    "B02": (["cx01", "nps01", "cx30"], "FloatingHudVideoScene", 4),
    "B03": (["nps02", "cx05"], "MysterySilhouette", 4),
    "B04": (["cx02", "cx01", "cx30"], "TitleOverVideo", 4),
    "B05": (["cx01", "nps01", "cx30"], "TierRulesCard", 4),
    "B06": (["cx02", "cx04", "us05"], "OverlayStatusHud", 4),
    "B07": (["cx04", "cx02", "cx01", "cx30"], "OverlayStatusHud", 4),
    "B08": (["us06", "cx13", "cx16"], "MultiVideoCompare", 0),
    "B09": (["cx04", "cx01", "cx30", "us06"], "OverlayStatusHud(hideFinalTier)", 4),
    "B10": (["cx05", "cx01", "cx30"], "SkillSlots", 4),
    "B11": (["cx03", "cx01", "cx04", "cx30", "us03"], "SkillPopup", 4),
    "B12": (["cx03", "cx02", "cx05", "us02"], "DietChart", 4),
    "B13": (["cx03", "cx04", "cx30", "us04"], "VideoOnly", 4),
    "B14": (["cx22", "cx04", "us01"], "SkillPopup+PinP", 4),
    "B15": (["cx22", "cx02"], "MultiVideoCompare(仕留める側/奪う側)", 4),
    "B16": (["nps01", "cx03"], "SkillPopup+BedRestHud", 4),
    "B17": (["nps01", "cx01", "cx03", "cx30", "us05"], "SpeciesLabel", 4),
    "B18": (["cx03", "nps02", "us02"], "VideoOnly", 4),
    "B19": (["cx04", "cx02", "cx03", "cx30", "us03", "us06"], "SkillCards3", 4),
    "B20": (["cx05", "cx01", "cx30"], "BottleneckBadge", 4),
    "B21": (["cx01", "cx03", "nps01", "cx30", "us04"], "PatchNotesCard(NERF)", 4),
    "B22": (["nps02", "cx05", "cx04", "cx01", "cx30"], "VideoOnly(数字テロップのみ)", 5),
    "B23": (["cx03", "cx05", "cx30", "us02"], "VideoOnly", 4),
    "B24": (["cx04", "us04", "cx30"], "MultiVideoCompare", 0),
    "B25": (["cx04", "cx22", "cx12", "us01"], "MatchupTeaser", 4),
    "B26": (["cx22", "us01", "cx30"], "MatchupCard", 4),
    "B27": (["cx22", "nps19", "nps20", "us01"], "VideoOnly", 4),
    "B28": (["cx02", "cx04", "cx30", "us06"], "MatchupCard", 4),
    "B29": (["cx05", "cx12", "cx30", "us04", "us02"], "RoleTeaser", 4),
    "B30": ([], "SilhouetteReveal", 0),
    "B31": (["cx04", "cx05", "cx03", "cx30", "us07", "us02", "us03"], "MatchupCard", 4),
    "B32": (["cx04", "cx05", "cx03", "cx30", "cx02", "us02", "us04", "us03"], "MatchupCard+Telop", 4),
    "B33": (["cx05", "cx04", "cx03", "cx30", "cx02", "us03", "us02", "us04", "us07"], "ConditionBar", 4),
    "B34": (["cx03", "cx20", "cx19"], "MultiVideoCompare+WeightBar", 0),
    "B35": (["cx05"], "RoleVerdictCard", 0),
    "B36": (["cx03", "cx05"], "TierBoardScene", 0),
    "B37": (["cx03", "cx30", "cx05", "cx02", "cx04", "us05", "us03", "us04", "us02"], "PatchNotesCard", 4),
    "B38": (["cx02", "cx04", "cx01", "cx03", "cx30", "cx05", "us07", "us06"], "NextEpisodeSilhouette", 4),
}
CREDIT = {
    "cx01": "映像：USFWS/NCTC（パブリックドメイン）", "cx02": "映像：Mike's Birds / CC BY-SA 2.0", "cx03": "映像：Jussy / CC BY 3.0",
    "cx04": "映像：Jerry Harlin / CC BY 3.0", "cx05": "映像：Katmai National Park and Preserve / CC BY 2.0",
    "cx10": "映像：Anita Ritenour / CC BY 2.0", "cx12": "映像：Kiliii Yuyan / CC BY 3.0", "cx13": "映像：WWF Tigers / CC BY 3.0",
    "cx16": "映像：ZDF/Tango Film, Pelorus Jack Filmprods / CC BY 4.0", "cx19": "映像：Lennart Hessel / CC BY 3.0",
    "cx20": "映像：Amada44 / CC BY-SA 3.0", "cx22": "映像：Yellowstone National Park（パブリックドメイン）",
    **{f"us0{i}": "映像：USGS Northern Divide Bear Project（パブリックドメイン）" for i in range(1, 8)},
    "cx30": "映像：USFWS/NCTC（パブリックドメイン）",
    **{k: "映像：NPS / Neal Herbert（パブリックドメイン）" for k in ("nps01", "nps02", "nps05", "nps19", "nps20")},
}
# 比較画面などの枠（向きを変えられない）は、各素材の使用可能区間の末尾を先に確保し、全画面のカットとは重ならないようにする
RESERVED = {}  # (block, clip) -> in_sec
_lns = TL["lines"]
for _k, _ln in enumerate(_lns):
    _clips, _comp, _cut = PLAN[_ln["id"]]
    if _cut != 0:
        continue
    _d = (_lns[_k + 1]["start_sec"] if _k + 1 < len(_lns) else TL["total_sec"]) - _ln["start_sec"]
    for _c in _clips:
        segs = SEGS[_c]
        a, b = segs[-1]
        if (b - _d) - segs[0][0] >= 30:  # 全画面用に少なくとも30秒は残す
            RESERVED[(_ln["id"], _c)] = round(b - _d - 0.6, 2)  # 素材の末尾ちょうどだとセグメントが数フレーム短くなるので少し手前から
            segs[-1] = (a, round(b - _d - 0.6, 2))
        # 足りない素材は通常の割り当て（全画面との重なりは反転などで見分ける）
cursor = {k: v[0][0] for k, v in SEGS.items()}  # 前回取った位置の続き
OCC = {}  # clip -> [(a, b)] すでに画面に出す区間（固定カット・比較画面の予約区間を先に登録）
for _bid, _cuts in FIXED.items():
    for _cid, _st, _du, _rate in _cuts:
        OCC.setdefault(_cid, []).append((_st, _st + _du))
for (_bid, _c), _st in RESERVED.items():
    _k = [l["id"] for l in _lns].index(_bid)
    _d = (_lns[_k + 1]["start_sec"] if _k + 1 < len(_lns) else TL["total_sec"]) - _lns[_k]["start_sec"]
    OCC.setdefault(_c, []).append((_st, _st + _d))

_VI = np.load(os.path.join(BASE, "edit", "visual_index.npz")) if os.path.exists(os.path.join(BASE, "edit", "visual_index.npz")) else None
_VN = {}
BGSUB = {f"us0{i}" for i in range(1, 8)}
SIM_T = 0.70  # これ以上なら「同じ画に見える」（2fps・32x18 の相関。レビューで同じ画と指摘された組は 0.729〜0.996）


def _vn(cid):
    if cid not in _VN:
        a = _VI[cid].reshape(len(_VI[cid]), -1).astype(float)
        if cid in BGSUB:  # 固定のセンサーカメラは背景が画面の大半なので、背景（中央値）を引いて動物の位置と姿勢で比べる
            a = a - np.median(a, 0)
        a -= a.mean(1, keepdims=True); a /= a.std(1, keepdims=True) + 1e-6
        _VN[cid] = a
    return _VN[cid]


NEAR = 10.0  # 素材の時刻が10秒以内で隣り合う区間は、少し似ていれば（SIM_NEAR）同じ画とみなす（同じ長回しの続き。境界ちょうども含む）
SIM_NEAR = 0.55


# 固定カメラの長回しで、画の相関は低くても同じ場面に見える区間（雪の川辺でオオカミが死骸を囲む場面）
SCENE = {"cx22": [(114, 190)], "cx03": [(38, 55)]}  # cx03：親子が並ぶ長回し
# 固定カメラで背景が同じ素材は、相関が低めでも同じ画に見える（レビューで 0.677〜0.684 の組が同じ画と指摘）
SIM_T_CLIP = {"cx05": 0.60, **{f"us0{i}": 0.60 for i in range(1, 8)}}  # センサーカメラも固定カメラ


def similar(cid, a, b, x, y):
    if a < y and x < b:
        return True
    if a <= y + 2 and x <= b + 2:  # 動きのあるショットの続き（0.66秒差で同じ画と指摘）は相関によらず同じ画
        return True
    if any(s <= a and b <= e and s <= x and y <= e for s, e in SCENE.get(cid, [])):  # 同じ長回しの場面は時刻が離れていても同じ画
        return True
    v = vsim(cid, a, b, x, y)
    return v >= SIM_T_CLIP.get(cid, SIM_T) or (a <= y + NEAR and x <= b + NEAR and v >= SIM_NEAR)


def vsim(cid, a, b, x, y):
    """区間 [a,b] の各コマが、区間 [x,y] のどれかのコマとどれだけ似ているか（平均）。索引が無ければ区間の重なりで代用"""
    if _VI is None or cid not in _VI.files:
        return 1.0 if (a < y and x < b) else 0.0
    n = _vn(cid)
    A = n[int(a * 2):max(int(b * 2), int(a * 2) + 1)]
    B = n[int(x * 2):max(int(y * 2), int(x * 2) + 1)]
    if len(A) == 0 or len(B) == 0:
        return 0.0
    C = A @ B.T / A.shape[1]
    return float(max(C.max(1).mean(), C.max(0).mean()))  # 両方向（片方の一部だけが同じ画でも拾う）


NOSTRONG = {"nps01", "cx03", "cx30", "cx04", "cx02", "cx05", *(f"us0{i}" for i in range(1, 8))}  # 動物が画面の一部を横切る/小さい素材（強い寄りで外れた）
ZOOMED = {"cx05", "nps02"}  # コンポジション側で拡大済みの遠景素材（ZOOM）
FOCUS_HALF = 0.5 / 1.9  # 1.9倍の寄りで見える範囲の半分


def focus(cid, a, b, half=FOCUS_HALF):
    """1.9倍の寄りで見せる範囲の中心（0〜1）。区間内のコマ差分（動き）がいちばん多い所を選ぶ"""
    if _VI is None or cid not in _VI.files:
        return [0.5, 0.5]
    f = _VI[cid][int(a * 2):max(int(b * 2), int(a * 2) + 2)].astype(float)
    m = np.abs(np.diff(f, axis=0)).mean(0) if len(f) > 1 else np.ones(f.shape[1:])
    m = m + 0.15 * np.abs(f.mean(0) - f.mean())  # 動きが無ければ明暗のはっきりした所
    H, W = m.shape
    best = None
    for cy in np.linspace(half, 1 - half, 7):
        for cx in np.linspace(half, 1 - half, 9):
            y0, y1 = int((cy - half) * H), int(round((cy + half) * H))
            x0, x1 = int((cx - half) * W), int(round((cx + half) * W))
            e = m[y0:y1, x0:x1].mean()
            if best is None or e > best[0]:
                best = (e, [round(float(cx), 3), round(float(cy), 3)])
    return best[1]


def take(cid, dur, peek=False):
    """いちばん使われていない位置を選ぶ（同じ区間の再使用を最小に）。同点なら前回の続きに近い位置"""
    segs, occ, cur = SEGS[cid], OCC.setdefault(cid, []), cursor[cid]
    best = None
    for a, b in segs:
        pos = a
        while True:
            e = pos + dur
            hits = [1 for x, y in occ if similar(cid, pos, e, x, y)]
            score = dur * len(hits)
            if (cid in NOSTRONG and len(hits) >= 2) or len(hits) >= 3:  # 4回目以降は見せ方が尽きる
                score += 1_000_000  # 3回目は強い寄りになるが、この素材は寄ると動物が外れやすいので避ける
            span = max(x for x, y in segs[-1:]) + 1000
            dist = (pos - cur) if pos >= cur else (pos - cur + span)
            key = (round(score, 2), dist)
            if best is None or key < best[0]:
                best = (key, pos)
            if pos + 0.5 + dur > b:
                break
            pos += 0.5
    if peek:
        return best[0][0]
    pos = round(best[1], 2)
    occ.append((pos, pos + dur))
    cursor[cid] = pos + dur + 0.5
    return pos

out = []
USED = {}  # clip -> [(a, b)] 使用済み区間。重なる再使用は左右反転して同じ画に見えないようにする
FLIP = {0: 0, 1: 1, 2: 1, 3: 0, 4: 1, 5: 0}  # VARIANTS の反転の有無
NOFLIP = {"cx13"}  # ナンバープレートなど文字が映る素材
_lines = TL["lines"]
for k, ln in enumerate(_lines):
    nxt = _lines[k + 1]["start_sec"] if k + 1 < len(_lines) else TL["total_sec"]
    bid, d = ln["id"], nxt - (ln["start_sec"] if k else 0.0)
    clips, comp, cut = PLAN[bid]
    cuts = []
    if bid in FIXED:
        for cid, st, du, rate in FIXED[bid]:
            cuts.append({"clip": cid, "in_sec": st, "dur_sec": round(du / rate, 2), "rate": rate})
    if cut == 0:  # 複数の映像を同時に並べる画面
        for i, c in enumerate(clips):
            if (bid, c) in RESERVED:
                st, room = RESERVED[(bid, c)], d
            else:
                st = take(c, d)
                room = min(b2 for a2, b2 in SEGS[c] if a2 <= st < b2) - st if any(a2 <= st < b2 for a2, b2 in SEGS[c]) else d
            cuts.append({"clip": c, "in_sec": st, "dur_sec": round(min(d, room), 2), "rate": 1.0, "panel": i})
    elif bid != "B15":  # B15 は固定の2枠だけ（足しても画面に出ない）
        filled = sum(c["dur_sec"] for c in cuts)
        i = 0
        while filled < d - 0.05:
            du = min(cut, d - filled) if d - filled - cut > 1.5 else d - filled
            # ブロックの候補の中で、同じ区間の再使用がいちばん少なくて済む素材を選ぶ（同点なら順番どおり）
            order = clips[i % len(clips):] + clips[:i % len(clips)]
            # 直前のカットと同じ素材は避ける（単調にしない）
            last = cuts[-1]["clip"] if cuts else None
            c = min(order, key=lambda x: (x == last and len(clips) > 1, take(x, du, peek=True) / du > 0.05, take(x, du, peek=True), order.index(x)))
            cuts.append({"clip": c, "in_sec": take(c, du), "dur_sec": round(du, 2), "rate": 1.0})
            filled += du
            i += 1
    t = ln["start_sec"] if k else 0.0  # 先頭ブロックは動画の0秒から映像を出す
    for ci, c in enumerate(cuts):
        a, b_ = c["in_sec"], c["in_sec"] + c["dur_sec"] * c["rate"]
        prev = USED.setdefault(c["clip"], [])
        hard = {v for x, y, v in prev if similar(c["clip"], a, b_, x, y)}
        taken = hard | {v for x, y, v in prev if v >= 4 and abs(x - a) < 15}  # 近い時刻の強い寄りは同じ構図になりやすい  # 区間が違っても同じ画に見えるものを含む
        v = 0
        fixed_orient = "panel" in c or (comp.split("(")[0] == "OverlayStatusHud" and ci == 0) or (comp == "MatchupCard" and ci <= 1)
        if c["clip"] not in NOFLIP:
            # 重なる既出の画と違う見せ方を選ぶ。向き（反転の有無）が既出と違うものを優先し、
            # 両方の向きが出ていれば強い拡大（1.9倍・見える範囲が既出の半分未満）にする
            if c["clip"] in NOSTRONG:  # 寄ると動物が外れる・画が甘い素材は強い寄りにしない（同じ画の既出だけを見て向きを変える）
                taken = hard
            flips = {FLIP[x % 6] for x in taken}
            cands = [x for x in range(6) if x not in taken and not (c["clip"] in NOSTRONG and x >= 4)]
            pref = [x for x in cands if FLIP[x] not in flips] if len(flips) < 2 else [x for x in cands if x >= 4]
            if not pref and len(flips) == 2 and c["clip"] not in NOSTRONG:
                # 強い寄りが近い時刻で出ていても、同じ画（hard）でなければ、反転・小さな寄り（2・3）より強い寄りを選ぶ
                pref = [x for x in (4, 5) if x not in hard]
            v = (pref or cands or [0])[0] if taken else 0
            if v:
                c["variant"] = v  # 重なる既出の画と違う見せ方（反転・構図）。コンポジションの VARIANTS に対応
            if v >= 4:
                # 遠景素材（ZOOMED）は索引が拡大範囲だけなので、その中で 1.35 倍さらに寄せる位置
                c["focus"] = focus(c["clip"], a, b_, 0.5 / 1.35 if c["clip"] in ZOOMED else FOCUS_HALF)  # 強い寄りは、動き（＝動物）のある所を狙う
        prev.append((a, b_, v))
        if "panel" not in c:
            c["start_sec"] = round(t, 3); t += c["dur_sec"]
        else:
            c["start_sec"] = round(ln["start_sec"], 3)
        if (bid, ci) in CARD_POS:
            c["card_pos"] = CARD_POS[(bid, ci)]
        c["src"] = LED[c["clip"]]["proxy_file"]
        c["credit"] = CREDIT[c["clip"]]
    out.append({"id": bid, "start_sec": ln["start_sec"] if k else 0.0, "end_sec": ln["end_sec"], "component": comp, "cuts": cuts})

json.dump({"version": os.path.basename(_TLP), "fps": FPS, "total_sec": TL["total_sec"], "blocks": out},
          open(OUT, "w"), ensure_ascii=False, indent=1)
if "final" in _TLP:  # コンポジションが読むコピー
    json.dump({"blocks": out}, open(f"{BASE}/../../studio/src/data/brownBearCutlist.json", "w"), ensure_ascii=False, indent=1)
n = sum(len(b["cuts"]) for b in out)
print("blocks", len(out), "cuts", n, "clips used", sorted({c["clip"] for b in out for c in b["cuts"]}))
