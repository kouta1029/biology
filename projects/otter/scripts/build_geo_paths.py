"""Natural Earth (Public Domain) 10m データから、本作の地図シーン用SVGパスを生成する。
入力: ne_10m_admin_0_countries.geojson / ne_10m_admin_1_states_provinces.geojson（引数でフォルダ指定）
出力: studio/src/otter/data/geo.json
"""
import json, math, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
GEO = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "studio/src/otter/data/geo.json"
countries = json.load(open(GEO / "ne10_countries.geojson", encoding="utf-8"))["features"]
admin1 = json.load(open(GEO / "ne10_admin1.geojson", encoding="utf-8"))["features"]

def merc(lat): return math.degrees(math.log(math.tan(math.pi/4 + math.radians(lat)/2)))

class View:
    def __init__(s, lon0, lon1, lat0, lat1, w, h):
        s.lon0, s.lon1, s.y0, s.y1, s.w, s.h = lon0, lon1, merc(lat0), merc(lat1), w, h
        sx = w / (lon1 - lon0); sy = h / (s.y1 - s.y0); s.k = min(sx, sy)
        s.ox = (w - (lon1 - lon0) * s.k) / 2; s.oy = (h - (s.y1 - s.y0) * s.k) / 2
    def p(s, lon, lat): return (s.ox + (lon - s.lon0) * s.k, s.h - (s.oy + (merc(lat) - s.y0) * s.k))

def rings(geom):
    if geom["type"] == "Polygon": return geom["coordinates"]
    return [r for poly in geom["coordinates"] for r in poly]

def path(view, geom, tol=0.8):
    out = []
    for ring in rings(geom):
        pts = [view.p(x, y) for x, y in ring]
        xs = [q[0] for q in pts]; ys = [q[1] for q in pts]
        if max(xs) < -50 or min(xs) > view.w + 50 or max(ys) < -50 or min(ys) > view.h + 50: continue
        if (max(xs) - min(xs)) < 1.5 and (max(ys) - min(ys)) < 1.5: continue
        keep = [pts[0]]
        for q in pts[1:]:
            if abs(q[0] - keep[-1][0]) + abs(q[1] - keep[-1][1]) >= tol: keep.append(q)
        if len(keep) < 3: continue
        out.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in keep) + "Z")
    return "".join(out)

def norm(n): return n.replace("ō","o").replace("Ō","O").replace("ū","u")

def build(name, box, w, h, prefs=(), only=("Japan", "South Korea", "North Korea", "China", "Russia")):
    v = View(*box, w, h)
    res = {"w": w, "h": h, "box": box, "countries": {}, "prefs": {}}
    for f in countries:
        n = f["properties"]["ADMIN"]
        if n in only:
            d = path(v, f["geometry"])
            if d: res["countries"][n] = d
    for f in admin1:
        pr = f["properties"]
        if pr.get("admin") == "Japan" and norm(pr.get("name", "")) in prefs:
            res["prefs"][norm(pr["name"])] = path(v, f["geometry"], 0.6)
    return v, res

maps = {}
pts = {"Busan": (129.07, 35.12), "TsushimaN": (129.35, 34.68), "Tsushima": (129.33, 34.40),
       "Susaki": (133.28, 33.40), "Shinjo": (133.24, 33.42), "Seto": (133.2, 34.3), "Uwa": (132.35, 33.2),
       "Kochi": (133.53, 33.56), "Matsuyama": (132.77, 33.84), "Kyoto": (135.76, 35.01), "Tokyo": (139.69, 35.69),
       "Miura": (139.62, 35.14), "Fukushima": (140.47, 37.75), "Sakhalin": (142.7, 49.5)}
for name, box, w, h, prefs, only in [
    ("japan", (127.5, 146.5, 30.5, 46.0), 1000, 1000, ("Ehime", "Kochi", "Kyoto", "Kanagawa", "Fukushima"), ("Japan", "South Korea", "North Korea", "China", "Russia")),
    ("strait", (128.2, 130.5, 33.55, 35.75), 1920, 1080, (), ("Japan", "South Korea")),
    ("shikoku", (131.9, 134.9, 32.6, 34.55), 1920, 1080, ("Ehime", "Kochi", "Tokushima", "Kagawa"), ("Japan",)),
    ("asia", (120.0, 150.0, 30.0, 52.0), 1000, 1000, (), ("Japan", "South Korea", "North Korea", "China", "Russia")),
]:
    v, res = build(name, box, w, h, prefs, only)
    res["points"] = {k: [round(c, 1) for c in v.p(*ll)] for k, ll in pts.items()}
    res["kmPerPx"] = 111.32 * math.cos(math.radians((box[2] + box[3]) / 2)) / v.k
    maps[name] = res
    print(name, {k: len(x) for k, x in res["countries"].items()}, list(res["prefs"]))
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(maps, ensure_ascii=False), encoding="utf-8")
print(OUT, OUT.stat().st_size)
