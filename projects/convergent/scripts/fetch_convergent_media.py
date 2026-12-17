import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image
from io import BytesIO

USER_AGENT = "EcologicalArchiveDocBot/1.0 (https://www.youtube.com; science-education-channel)"
OUT_DIR = Path("studio/public/media")
LEDGER_PATH = Path("projects/convergent/assets/asset_ledger.json")
CREDITS_PATH = Path("projects/convergent/assets/youtube_credits.txt")

ALLOWED_LICENSES = ("CC0", "CC BY", "CC-BY", "PD", "Public domain")

TARGETS = [
    # CH02: Carcinisation (カニ化)
    ("conv_kingcrab_1.jpg", "タラバガニ（カニ化・ヤドカリ系統）", ["Paralithodes camtschaticus", "Red king crab"]),
    ("conv_crab_1.jpg", "真のカニ（ベニイワガニ／鮮烈な赤）", ["Grapsus grapsus", "Sally Lightfoot crab"]),
    ("conv_hermit_1.jpg", "ヤドカリ（タラバガニの祖先型）", ["Pagurus bernhardus", "Coenobita clypeatus"]),
    ("conv_porcelain_1.jpg", "カニダマシ（別系統のカニ化）", ["Petrolisthes", "Porcelain crab"]),
    # CH03: Myrmecophagy (アリクイ化)
    ("conv_anteater_1.jpg", "オオアリクイ（南米・異節類）", ["Myrmecophaga tridactyla"]),
    ("conv_anteater_2.jpg", "オオアリクイ（別アングル）", ["Giant anteater zoo", "Myrmecophaga tridactyla head"]),
    ("conv_pangolin_1.jpg", "センザンコウ（鱗の装甲アリクイ化）", ["Manis javanica", "Smutsia temminckii", "Pangolin"]),
    ("conv_aardvark_1.jpg", "ツチブタ（アフリカ獣類）", ["Orycteropus afer", "Aardvark"]),
    ("conv_echidna_1.jpg", "ハリモグラ（単孔類・卵を産む哺乳類）", ["Tachyglossus aculeatus", "Short-beaked echidna"]),
    # CH04: Hydrodynamic Streamlining (水中完全流線型)
    ("conv_shark_1.jpg", "サメ（軟骨魚類の流線型）", ["Carcharodon carcharias underwater", "Isurus oxyrinchus"]),
    ("conv_dolphin_1.jpg", "バンドウイルカ（哺乳類の流線型）", ["Tursiops truncatus underwater", "Bottlenose dolphin swimming"]),
    ("conv_dolphin_2.jpg", "イルカ群泳（別アングル）", ["Stenella longirostris", "Dolphin underwater"]),
    ("conv_ichthyosaur_1.jpg", "魚竜化石（中生代爬虫類の流線型）", ["Stenopterygius fossil", "Ichthyosaurus fossil"]),
    ("conv_penguin_1.jpg", "ペンギン水中遊泳（鳥類の流線型）", ["Penguin swimming underwater", "Spheniscus underwater"]),
    # CH05: Camera Eye (カメラ眼の奇跡)
    ("conv_octopus_eye_1.jpg", "タコの目（盲点ゼロのカメラ眼）", ["Octopus eye close", "Octopus vulgaris eye"]),
    ("conv_octopus_2.jpg", "マダコ（軟体動物の知性）", ["Octopus vulgaris", "Common octopus underwater"]),
    ("conv_human_eye_1.jpg", "人間の目（脊椎動物のカメラ眼）", ["Human eye macro", "Iris macro"]),
    # CH06: Flight (空への4つの独立した翼)
    ("conv_bird_wing_1.jpg", "猛禽類の飛翔（鳥類の翼）", ["Haliaeetus leucocephalus flying", "Aquila chrysaetos flight"]),
    ("conv_bat_1.jpg", "コウモリの飛翔（哺乳類の翼膜）", ["Pteropus flying", "Bat in flight wings"]),
    ("conv_dragonfly_1.jpg", "トンボの翅（昆虫の飛行）", ["Anax imperator", "Dragonfly wings macro"]),
    ("conv_pterosaur_1.jpg", "翼竜骨格標本（中生代爬虫類の翼）", ["Pteranodon skeleton", "Rhamphorhynchus fossil"]),
    # CH07: Marsupial vs Placental (大陸が分けた瓜二つペア)
    ("conv_thylacine_1.jpg", "フクロオオカミ（有袋類のオオカミ型）", ["Thylacinus cynocephalus"]),
    ("conv_wolf_1.jpg", "タイリクオオカミ（有胎盤類）", ["Canis lupus portrait", "Grey wolf"]),
    ("conv_sugarglider_1.jpg", "フクロモモンガ（有袋類の滑空）", ["Petaurus breviceps", "Sugar glider"]),
    ("conv_flyingsquirrel_1.jpg", "モモンガ（有胎盤類の滑空）", ["Pteromys volans", "Glaucomys volans"]),
    # CH08: Plants & Bioelectricity (植物・発電の収斂)
    ("conv_cactus_1.jpg", "サボテン（南北アメリカの多肉柱状）", ["Carnegiea gigantea", "Saguaro cactus"]),
    ("conv_euphorbia_1.jpg", "柱状ユーフォルビア（アフリカの多肉柱状）", ["Euphorbia ingens", "Euphorbia canariensis"]),
    ("conv_electric_eel_1.jpg", "デンキウナギ（南米の収斂発電魚）", ["Electrophorus electricus", "Electric eel"]),
]


def api_get(params: dict) -> dict:
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def strip_html(text: str) -> str:
    import re
    return re.sub(r"<[^>]+>", "", text or "").strip()


def find_best_image(queries: list[str], used_titles: set[str]):
    for q in queries:
        data = api_get({
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrnamespace": "6",
            "gsrsearch": f"{q} filetype:bitmap",
            "gsrlimit": "12",
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
            "iiurlwidth": "1920",
        })
        pages = list((data.get("query") or {}).get("pages", {}).values())
        candidates = []
        for p in pages:
            title = p.get("title", "")
            if title in used_titles:
                continue
            ii = (p.get("imageinfo") or [None])[0]
            if not ii:
                continue
            mime = ii.get("mime", "")
            if mime not in ("image/jpeg", "image/png"):
                continue
            w, h = ii.get("width", 0), ii.get("height", 0)
            if w < 900 or h < 600:
                continue
            # Prefer landscape or near-square photos
            aspect = w / max(h, 1)
            if aspect < 0.75 or aspect > 2.4:
                continue
            meta = ii.get("extmetadata") or {}
            lic = strip_html((meta.get("LicenseShortName") or {}).get("value", ""))
            if not any(ok.lower() in lic.lower() for ok in ALLOWED_LICENSES):
                continue
            artist = strip_html((meta.get("Artist") or {}).get("value", "")) or "Wikimedia Commons Contributor"
            if len(artist) > 80:
                artist = artist[:77] + "..."
            score = (w * h) * (1.2 if 1.2 <= aspect <= 1.85 else 0.9)
            candidates.append({
                "score": score,
                "title": title,
                "url": ii.get("thumburl") or ii.get("url"),
                "width": w,
                "height": h,
                "license": lic,
                "artist": artist,
                "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
            })
        if candidates:
            candidates.sort(key=lambda x: x["score"], reverse=True)
            return candidates[0]
        time.sleep(1.0)
    return None


def download_and_resize(url: str, dest: Path) -> tuple[int, int]:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read()
    img = Image.open(BytesIO(raw)).convert("RGB")
    max_side = 1920
    if max(img.size) > max_side:
        img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    img.save(dest, format="JPEG", quality=88, optimize=True)
    return img.size


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    LEDGER_PATH.parent.mkdir(parents=True, exist_ok=True)

    ledger = []
    credits_lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]
    used_titles = set()
    failed = []

    for filename, label, queries in TARGETS:
        dest = OUT_DIR / filename
        print(f"Fetching {filename} ({label})...", flush=True)
        try:
            info = find_best_image(queries, used_titles)
            if not info:
                print(f"  [WARN] No suitable CC image found for {filename}", flush=True)
                failed.append(filename)
                continue
            used_titles.add(info["title"])
            if dest.exists() and dest.stat().st_size > 10000:
                with Image.open(dest) as im:
                    w, h = im.size
                print(f"  [CACHED] {info['title']} -> {w}x{h} ({info['license']})", flush=True)
            else:
                time.sleep(1.2)
                w, h = download_and_resize(info["url"], dest)
                print(f"  [OK] {info['title']} -> {w}x{h} ({info['license']})", flush=True)
            entry = {
                "filename": filename,
                "label": label,
                "wikimedia_title": info["title"],
                "artist": info["artist"],
                "license": info["license"],
                "page_url": info["page_url"],
                "saved_size": f"{w}x{h}",
            }
            ledger.append(entry)
            credits_lines.append(f"・{label}：{info['title']} by {info['artist']} ({info['license']})")
            credits_lines.append(info["page_url"])
        except Exception as e:
            print(f"  [ERR] {filename}: {e}", flush=True)
            failed.append(filename)
        time.sleep(1.5)

    LEDGER_PATH.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    CREDITS_PATH.write_text("\n".join(credits_lines) + "\n", encoding="utf-8")
    print(f"\nDONE: {len(ledger)}/{len(TARGETS)} downloaded. Failed: {failed}", flush=True)


if __name__ == "__main__":
    main()
