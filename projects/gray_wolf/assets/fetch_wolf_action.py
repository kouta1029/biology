"""
NPS 1080p オオカミ行動バリエーション6本（家族・遊び・クローズアップ・遠吠え・子オオカミ）＋エルク2本をダウンロード
"""
import json, os, subprocess

OUT_DIR = "studio/public/gray_wolf_full"
os.makedirs(OUT_DIR, exist_ok=True)

def dl_from_probe(probe_path, keys_map):
    data = json.load(open(probe_path, encoding="utf-8"))
    for r in data:
        sid = r["id"][:8]
        if sid in keys_map and r.get("mp4"):
            name = keys_map[sid]
            dst = os.path.join(OUT_DIR, f"{name}.mp4")
            if os.path.exists(dst) and os.path.getsize(dst) > 100_000:
                print("EXISTS", name)
                continue
            res = subprocess.run(["curl", "-L", "-s", "-S", "--fail", "-A", "Mozilla/5.0", "-o", dst, r["mp4"]], capture_output=True, text=True)
            if res.returncode == 0 and os.path.exists(dst):
                print(f"OK   {name}.mp4 ({os.path.getsize(dst)/1e6:.1f} MB) | {r['title']}")
            else:
                print(f"FAIL {name}: {res.stderr.strip()[:80]}")

dl_from_probe("projects/gray_wolf/assets/nps_wolf_probe.json", {
    "B6CB8E8E": "nps_w_play",     # Wolf Family Caught Playing (1080p, 30s)
    "FED9DA60": "nps_w_family",   # Wolf Family (1080p, 30s)
    "3552D90B": "nps_w_closeup",  # Wolf Gets a Closeup (1080p, 20s)
    "AFC35272": "nps_w_howl",     # Wolf Howl (1080p, 30s)
    "48EF4B9C": "nps_w_pups1",    # Pups with Helper Wolves (1080p, 30s)
    "C9E1857F": "nps_w_pups2",    # Pup Attendance (1080p, 30s)
})
dl_from_probe("projects/gray_wolf/assets/nps_prey_probe.json", {
    "06DAF9AF": "nps_elk_autumn", # Elk in Autumn (1080p, 74s)
    "E4673DF5": "nps_elk_herd",   # Elk Herd (1080p, 59s)
})
