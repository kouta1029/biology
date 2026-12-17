import json
import os
import time
import urllib.request

HEADERS = {
    "User-Agent": "EcologicalArchiveBot/1.0 (https://github.com/ecological-archive; educational-science-doc)"
}

SELECTED = [
    (
        "blobfish",
        "File:CBNMS Blob Sculpin (49050198258).jpg",
        "real_blob_sculpin_underwater.jpg",
        "ブロブスカルピン（深海での本来の姿）",
    ),
    (
        "blobfish",
        "File:Psyphrcomp.jpg",
        "real_blob_comparison.jpg",
        "ブロブスカルピン（深海 vs 減圧後比較）",
    ),
    (
        "snailfish",
        "File:Pseudoliparis swirei (10.11646-zootaxa.4358.1.7) Figure 4.jpg",
        "real_mariana_snailfish_fig4.jpg",
        "マリアナスネイルフィッシュ（発見論文写真）",
    ),
    (
        "snailfish",
        "File:Pseudoliparis swirei (10.11646-zootaxa.4358.1.7) Figure 8.jpg",
        "real_mariana_snailfish_fig8.jpg",
        "マリアナスネイルフィッシュ（深海撮影）",
    ),
    (
        "barreleye",
        "File:Barreleye-fish GoK.jpg",
        "real_barreleye.jpg",
        "デメニギス",
    ),
    (
        "amphipod",
        "File:Alicella gigantea Japan Trench 2022.jpg",
        "real_hadal_amphipod.jpg",
        "超深海ヨコエビ（日本海溝2022）",
    ),
    (
        "anglerfish_backup",
        "File:Melanocetus johnsonii by NOAA.jpg",
        "real_anglerfish_noaa.jpg",
        "チョウチンアンコウ（NOAA）",
    ),
]


def main():
    with open("projects/deepsea/assets/wikimedia_candidates.json", "r", encoding="utf-8") as f:
        candidates = json.load(f)

    out_dir = "projects/deepsea/assets/raw_footage"
    os.makedirs(out_dir, exist_ok=True)

    ledger = []
    credit_lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]

    for group, target_title, out_name, jp_label in SELECTED:
        match = next((it for it in candidates.get(group, []) if it["title"] == target_title), None)
        if not match:
            print(f"[SKIP] Not found in candidates: {target_title}")
            continue
        out_path = os.path.join(out_dir, out_name)
        if not os.path.exists(out_path):
            print(f"[GET] {out_name} <- {match['url']}")
            req = urllib.request.Request(match["url"], headers=HEADERS)
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
            with open(out_path, "wb") as wf:
                wf.write(data)
            time.sleep(1.0)
        else:
            print(f"[CACHED] {out_name}")

        ledger.append({
            "local_file": f"projects/deepsea/assets/raw_footage/{out_name}",
            "species_jp": jp_label,
            "wikimedia_title": match["title"],
            "author": match["artist"],
            "license": match["license"],
            "source_url": match["desc_url"],
            "width": match["width"],
            "height": match["height"],
        })
        credit_lines.append(
            f"・{jp_label}：{match['title']} by {match['artist'] or 'Unknown'} ({match['license']})\n{match['desc_url']}"
        )

    with open("projects/deepsea/assets/asset_ledger.json", "w", encoding="utf-8") as f:
        json.dump(ledger, f, ensure_ascii=False, indent=2)
    with open("projects/deepsea/assets/youtube_credits.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(credit_lines) + "\n")
    print(f"\nDownloaded {len(ledger)} files. Saved asset_ledger.json & youtube_credits.txt")


if __name__ == "__main__":
    main()
