import json
import os
import time
import urllib.request

HEADERS = {"User-Agent": "EcologicalArchiveBot/1.0 (https://github.com/ecological-archive; science-doc)"}

SELECTED = [
    ("cephalopod", "File:Cuttlefish at night.jpg", "camo_cuttlefish_1.jpg", "コウイカ（暗所ステルス）"),
    ("cephalopod", "File:Sepia smithi.jpg", "camo_cuttlefish_2.jpg", "コウイカ（皮膚質感変形）"),
    ("cephalopod", "File:Flamboyant cuttlefish (Ascarosepion pfefferi) (14217841147).jpg", "camo_flamboyant.jpg", "ハナイカ（鮮烈な色素胞）"),
    ("glass_frog", "File:Flickr - ggallice - Glass frog (4) cropped.jpg", "camo_glassfrog_1.jpg", "グラスフロッグ（透明な体）"),
    ("glass_frog", "File:Hyalinobatrachium kawense.jpg", "camo_glassfrog_2.jpg", "グラスフロッグ（別アングル）"),
    ("chameleon", "File:Panther chameleon (Furcifer pardalis) male Nosy Be.jpg", "camo_chameleon_1.jpg", "パンサーカメレオン（青緑構造色）"),
    ("chameleon", "File:Panther chameleon (Furcifer pardalis) male Montagne d’Ambre.jpg", "camo_chameleon_2.jpg", "パンサーカメレオン（鮮やか変色）"),
    ("insect_mimic", "File:Giant Leaf Insect (Phyllium giganteum) (8758260988).jpg", "camo_leafinsect_1.jpg", "コノハムシ（葉の完全擬態）"),
    ("insect_mimic", "File:Hymenopus coronatus Resting on Orchid Petals.jpg", "camo_orchidmantis_1.jpg", "ハナカマキリ（花びら攻撃擬態）"),
    ("ultra_black", "File:Paradise Riflebird (Ptiloris paradiseus) (31418919975).jpg", "camo_ultrablack_1.jpg", "フウチョウの仲間（超黒の羽）"),
]


def main():
    with open("projects/camouflage/assets/wikimedia_candidates.json", "r", encoding="utf-8") as f:
        cands = json.load(f)

    out_dir = "projects/camouflage/assets/raw_footage"
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs("studio/public/media", exist_ok=True)

    ledger = []
    lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]

    for group, target_title, out_name, jp_label in SELECTED:
        match = next((it for it in cands.get(group, []) if it["title"] == target_title), None)
        if not match:
            print(f"[SKIP] Missing: {target_title}")
            continue
        out_path = os.path.join(out_dir, out_name)
        if not os.path.exists(out_path) or os.path.getsize(out_path) < 5000:
            print(f"[GET] {out_name}")
            req = urllib.request.Request(match["url"], headers=HEADERS)
            data = urllib.request.urlopen(req, timeout=30).read()
            with open(out_path, "wb") as wf:
                wf.write(data)
            time.sleep(2.0)
        else:
            print(f"[CACHED] {out_name}")

        # Resize copy for studio/public/media to <= 2000px wide if PIL available (keeps Remotion fast!)
        dst = os.path.join("studio/public/media", out_name)
        try:
            from PIL import Image
            im = Image.open(out_path)
            if im.width > 2000:
                ratio = 2000 / float(im.width)
                im = im.resize((2000, int(im.height * ratio)), Image.LANCZOS)
            im.convert("RGB").save(dst, "JPEG", quality=90)
        except Exception:
            with open(out_path, "rb") as rf, open(dst, "wb") as wf:
                wf.write(rf.read())

        ledger.append({
            "local_file": f"projects/camouflage/assets/raw_footage/{out_name}",
            "species_jp": jp_label,
            "wikimedia_title": match["title"],
            "author": match["artist"],
            "license": match["license"],
            "source_url": match["desc_url"],
            "width": match["width"],
            "height": match["height"],
        })
        lines.append(f"・{jp_label}：{match['title']} by {match['artist']} ({match['license']})")
        lines.append(match["desc_url"])

    with open("projects/camouflage/assets/asset_ledger.json", "w", encoding="utf-8") as f:
        json.dump(ledger, f, ensure_ascii=False, indent=2)
    with open("projects/camouflage/assets/youtube_credits.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"\nDONE! Downloaded & staged {len(ledger)} photos.")


if __name__ == "__main__":
    main()
