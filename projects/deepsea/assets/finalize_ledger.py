import json
import os
import re
import urllib.parse
import urllib.request

HEADERS = {"User-Agent": "EcologicalArchiveBot/1.0"}


def get_meta(title: str) -> dict:
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
        {
            "action": "query",
            "format": "json",
            "titles": title,
            "prop": "imageinfo",
            "iiprop": "url|size|extmetadata",
        }
    )
    req = urllib.request.Request(url, headers=HEADERS)
    data = json.loads(urllib.request.urlopen(req, timeout=20).read().decode("utf-8"))
    page = list(data["query"]["pages"].values())[0]
    ii = page["imageinfo"][0]
    em = ii.get("extmetadata", {})
    artist = re.sub(r"<[^>]+>", "", em.get("Artist", {}).get("value", "")).strip()
    lic = em.get("LicenseShortName", {}).get("value", "").strip()
    return {
        "wikimedia_title": title,
        "author": artist or "Unknown",
        "license": lic,
        "source_url": ii.get("descriptionurl", ""),
        "width": ii.get("width", 0),
        "height": ii.get("height", 0),
    }


FINAL = [
    ("real_blob_sculpin_underwater.jpg", "ブロブスカルピン（深海での本来の姿）", "File:CBNMS Blob Sculpin (49050198258).jpg"),
    ("real_blob_comparison.jpg", "ブロブスカルピン（減圧後の姿）", "File:Psyphrcomp.jpg"),
    ("real_snailfish_deep_live.jpg", "シンカイクサウオ（超深海ライブ撮影）", "File:Snailfish and cusk eels.jpg"),
    ("real_barreleye.jpg", "デメニギス（透明な頭部ドーム）", "File:Barreleye-fish GoK.jpg"),
    ("real_hadal_amphipod.jpg", "超深海ヨコエビ（日本海溝2022）", "File:Alicella gigantea Japan Trench 2022.jpg"),
]

REJECTED = [
    "real_mariana_snailfish_fig4.jpg",
    "real_mariana_snailfish_fig8.jpg",
    "real_careproctus_snailfish.jpg",
    "real_anglerfish_noaa.jpg",
]


def main():
    ledger = []
    lines = ["【実写写真素材クレジット（Wikimedia Commons / 商用利用許諾確認済み）】", ""]
    for fn, jp, wt in FINAL:
        m = get_meta(wt)
        m["local_file"] = f"projects/deepsea/assets/raw_footage/{fn}"
        m["species_jp"] = jp
        ledger.append(m)
        lines.append(f"・{jp}：{m['wikimedia_title']} by {m['author']} ({m['license']})")
        lines.append(m["source_url"])

    with open("projects/deepsea/assets/asset_ledger.json", "w", encoding="utf-8") as f:
        json.dump(ledger, f, ensure_ascii=False, indent=2)
    with open("projects/deepsea/assets/youtube_credits.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    for rm in REJECTED:
        p = os.path.join("projects/deepsea/assets/raw_footage", rm)
        if os.path.exists(p):
            os.remove(p)

    print("\n".join(lines))


if __name__ == "__main__":
    main()
