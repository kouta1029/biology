import json, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image
from io import BytesIO

UA = "EcologicalArchiveDocBot/1.0 (https://www.youtube.com; science-education-channel)"
OUT = Path("studio/public/media")
OUT.mkdir(parents=True, exist_ok=True)
LEDGER = json.loads(Path("projects/convergent/assets/asset_ledger.json").read_text(encoding="utf-8"))

NEEDED = {
    "conv_octopus_eye_1.jpg", "conv_human_eye_1.jpg", "conv_octopus_2.jpg",
    "conv_bird_wing_1.jpg", "conv_bat_1.jpg", "conv_pterosaur_1.jpg", "conv_dragonfly_1.jpg",
    "conv_thylacine_1.jpg", "conv_wolf_1.jpg", "conv_sugarglider_1.jpg", "conv_flyingsquirrel_1.jpg",
    "conv_cactus_1.jpg", "conv_euphorbia_1.jpg", "conv_electric_eel_1.jpg", "conv_crab_1.jpg",
}

for e in LEDGER:
    fn = e["filename"]
    if fn not in NEEDED:
        continue
    dest = OUT / fn
    if dest.exists() and dest.stat().st_size > 10000:
        print(f"[SKIP] {fn}", flush=True)
        continue
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": e["wikimedia_title"],
        "prop": "imageinfo", "iiprop": "url", "iiurlwidth": "1920",
    })
    req = urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers={"User-Agent": UA})
    data = json.loads(urllib.request.urlopen(req, timeout=25).read().decode("utf-8"))
    page = next(iter((data.get("query") or {}).get("pages", {}).values()))
    ii = page["imageinfo"][0]
    url = ii.get("thumburl") or ii.get("url")
    time.sleep(0.8)
    raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30).read()
    img = Image.open(BytesIO(raw)).convert("RGB")
    if max(img.size) > 1920:
        img.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
    img.save(dest, format="JPEG", quality=88, optimize=True)
    print(f"[RESTORED] {fn} ({img.size[0]}x{img.size[1]})", flush=True)
    time.sleep(0.8)

print("ALL 15 MEDIA RESTORED", flush=True)
