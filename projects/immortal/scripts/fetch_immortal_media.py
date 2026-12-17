import json
import re
import time
import urllib.parse
import urllib.request
from io import BytesIO
from pathlib import Path
from PIL import Image

USER_AGENT = "EcologicalArchiveDocBot/1.0 (https://www.youtube.com; science-education-channel)"
OUT_DIR = Path("studio/public/media")
LEDGER_PATH = Path("projects/immortal/assets/asset_ledger.json")
CREDITS_PATH = Path("projects/immortal/assets/youtube_credits.txt")

ALLOWED_LICENSES = ("CC0", "CC BY", "CC-BY", "PD", "Public domain")
BAD_WORDS = (
    "diagram", "map", "illustration", "drawing", "stamp", "logo", "svg",
    "distribution", "life cycle", "sketch", "coin", "coat of arms", "chart", "graph",
)

TARGETS = [
    # CH02: Turritopsis (ベニクラゲ)
    ("imm_jellyfish_1.jpg", "ベニクラゲ（若返りクラゲ）", ["Turritopsis dohrnii", "Turritopsis nutricula", "Turritopsis jellyfish"]),
    ("imm_jellyfish_2.jpg", "発光・透明クラゲ（刺胞動物）", ["Aequorea victoria", "Chrysaora jellyfish dark", "Aurelia aurita dark"]),
    # CH03: Greenland Shark & Extreme Longevity (超長寿)
    ("imm_greenland_shark_1.jpg", "ニシオンデンザメ（寿命400年超）", ["Somniosus microcephalus", "Greenland shark underwater"]),
    ("imm_bowhead_1.jpg", "ホッキョククジラ（寿命200年超）", ["Balaena mysticetus", "Bowhead whale"]),
    ("imm_clam_1.jpg", "アイスランドガイ（507年最長寿動物）", ["Arctica islandica", "Ocean quahog shell"]),
    # CH04: Naked Mole-Rat (ハダカデバネズミ)
    ("imm_molerat_1.jpg", "ハダカデバネズミ（老化ゼロ・ガン耐性）", ["Heterocephalus glaber", "Naked mole-rat close"]),
    ("imm_molerat_2.jpg", "ハダカデバネズミ（別アングル）", ["Naked mole rat zoo", "Heterocephalus glaber colony"]),
    ("imm_molerat_3.jpg", "ハダカデバネズミ（頭部クローズアップ）", ["Heterocephalus glaber head", "Naked mole-rat face"]),
    # CH05: Wood Frog & Freeze Tolerance (凍結蘇生)
    ("imm_woodfrog_1.jpg", "アメリカアカガエル（凍結蘇生）", ["Lithobates sylvaticus", "Rana sylvatica", "Wood frog"]),
    ("imm_woodfrog_2.jpg", "アメリカアカガエル（別アングル）", ["Wood frog leaf", "Lithobates sylvaticus close"]),
    ("imm_arctic_squirrel_1.jpg", "ホッキョクジリス（過冷却冬眠）", ["Urocitellus parryii", "Arctic ground squirrel"]),
    # CH06: Planaria, Axolotl, Hydra (完全再生)
    ("imm_planaria_1.jpg", "プラナリア（279分割から脳まで再生）", ["Dugesia subtentaculata", "Planaria", "Schmidtea mediterranea"]),
    ("imm_axolotl_1.jpg", "ウーパールーパー（手足・心臓を完全再生）", ["Ambystoma mexicanum", "Axolotl underwater"]),
    ("imm_axolotl_2.jpg", "ウーパールーパー（別アングル）", ["Axolotl head", "Ambystoma mexicanum leucistic"]),
    ("imm_hydra_1.jpg", "ヒドラ（老化しない刺胞動物）", ["Hydra vulgaris", "Hydra viridissima", "Hydra oligactis"]),
    # CH07: Tardigrade & Bdelloid Rotifer (乾眠・宇宙耐性)
    ("imm_tardigrade_1.jpg", "クマムシ（電子顕微鏡・宇宙空間生存）", ["Tardigrade SEM", "Hypsibius dujardini SEM", "Milnesium tardigradum"]),
    ("imm_tardigrade_2.jpg", "クマムシ（光学顕微鏡）", ["Tardigrade microscope", "Hypsibius dujardini"]),
    ("imm_rotifer_1.jpg", "ワムシ（24,000年永久凍土から蘇生）", ["Bdelloid rotifer", "Philodina rotifer", "Rotifer microscope"]),
    # CH08: Deinococcus, Hydrothermal Vent, Bristlecone Pine (放射線・極限)
    ("imm_deinococcus_1.jpg", "デイノコッカス菌（放射線DNA修復）", ["Deinococcus radiodurans"]),
    ("imm_hydrothermal_1.jpg", "深海熱水噴出孔（極限環境）", ["Black smoker hydrothermal vent", "Hydrothermal vent NOAA"]),
    ("imm_bristlecone_1.jpg", "ブリッスルコーンパイン（樹齢4,800年超）", ["Pinus longaeva", "Bristlecone pine ancient"]),
    # CH09: Trade-off (ゾウ・ロブスター・ゾウガメ)
    ("imm_elephant_1.jpg", "アフリカゾウ（p53遺伝子20コピー・ペトーのパラドックス）", ["Loxodonta africana portrait", "African bush elephant"]),
    ("imm_lobster_1.jpg", "アメリカンロブスター（テロメラーゼ活性維持）", ["Homarus americanus", "American lobster"]),
    ("imm_tortoise_1.jpg", "ガラパゴスゾウガメ（超長寿爬虫類）", ["Chelonoidis niger", "Galapagos tortoise"]),
    # CH10: Earth & Deep Space (NASA PD)
    ("imm_earth_1.jpg", "宇宙から見た地球（NASA）", ["Earth from space ISS NASA", "Blue Marble Earth NASA"]),
    ("imm_space_1.jpg", "深宇宙星雲（NASA）", ["Carina Nebula JWST", "Hubble deep field"]),
]


def api_get(params: dict) -> dict:
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def strip_html(text: str) -> str:
    return re.sub(r"<[^>]+>", "", text or "").strip()


def find_best_image(queries: list[str], used_titles: set[str]):
    for q in queries:
        data = api_get({
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrnamespace": "6",
            "gsrsearch": f"{q} filetype:bitmap",
            "gsrlimit": "15",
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
            low = title.lower()
            if any(b in low for b in BAD_WORDS):
                continue
            ii = (p.get("imageinfo") or [None])[0]
            if not ii or ii.get("mime") not in ("image/jpeg", "image/png"):
                continue
            w, h = ii.get("width", 0), ii.get("height", 0)
            if w < 640 or h < 420:
                continue
            aspect = w / max(h, 1)
            if aspect < 0.7 or aspect > 2.5:
                continue
            meta = ii.get("extmetadata") or {}
            lic = strip_html((meta.get("LicenseShortName") or {}).get("value", ""))
            if not any(ok.lower() in lic.lower() for ok in ALLOWED_LICENSES):
                continue
            artist = strip_html((meta.get("Artist") or {}).get("value", "")) or "Wikimedia Commons Contributor"
            if len(artist) > 80:
                artist = artist[:77] + "..."
            score = (w * h) * (1.2 if 1.15 <= aspect <= 1.85 else 0.9)
            candidates.append({
                "score": score,
                "title": title,
                "url": ii.get("thumburl") or ii.get("url"),
                "license": lic,
                "artist": artist,
                "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
            })
        if candidates:
            candidates.sort(key=lambda x: x["score"], reverse=True)
            return candidates[0]
        time.sleep(0.8)
    return None


def download_and_resize(url: str, dest: Path) -> tuple[int, int]:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read()
    img = Image.open(BytesIO(raw)).convert("RGB")
    if max(img.size) > 1920:
        img.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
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
                time.sleep(0.8)
                w, h = download_and_resize(info["url"], dest)
                print(f"  [OK] {info['title']} -> {w}x{h} ({info['license']})", flush=True)
            ledger.append({
                "filename": filename,
                "label": label,
                "wikimedia_title": info["title"],
                "artist": info["artist"],
                "license": info["license"],
                "page_url": info["page_url"],
                "saved_size": f"{w}x{h}",
            })
            credits_lines.append(f"・{label}：{info['title']} by {info['artist']} ({info['license']})")
            credits_lines.append(info["page_url"])
        except Exception as e:
            print(f"  [ERR] {filename}: {e}", flush=True)
            failed.append(filename)
        time.sleep(0.8)

    LEDGER_PATH.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    CREDITS_PATH.write_text("\n".join(credits_lines) + "\n", encoding="utf-8")
    print(f"\nDONE: {len(ledger)}/{len(TARGETS)} downloaded. Failed: {failed}", flush=True)


if __name__ == "__main__":
    main()
