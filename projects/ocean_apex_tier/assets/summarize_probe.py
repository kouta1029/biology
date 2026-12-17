import json
from pathlib import Path

d = json.loads((Path(__file__).resolve().parent / "ocean_video_probe.json").read_text(encoding="utf-8"))
for k, v in d.items():
    if not v:
        continue
    print(f"=== {k} ({len(v)}) ===")
    for x in v[:6]:
        print(f"  {x['title']} | {x['width']}x{x['height']} | {x['duration']}s | {x['size_mb']}MB | {x['license']}")
