#!/usr/bin/env python3
"""Extract 12 representative frames from Video #9 v2 master MP4 + 2 from v2 Shorts MP4 for Gate 5 Blind Review."""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
MASTER = ROOT / "studio" / "out" / "ocean-apex-tier-final-master.mp4"
SHORTS = ROOT / "studio" / "out" / "ocean-apex-tier-shorts.mp4"
OUT = Path(__file__).resolve().parent / "master_qc_frames"
OUT.mkdir(parents=True, exist_ok=True)

# Clean old frames
for p in OUT.glob("*.jpg"):
    p.unlink(missing_ok=True)

SHOTS = [
    ("01_ch01_silhouette_teaser_00m15s.jpg", 15.0),
    ("02_ch01_rules_17s_00m36s.jpg", 36.0),
    ("03_ch02_turtle_47s_start_00m55s.jpg", 55.0),
    ("04_ch03_matchup1_02m26s.jpg", 146.0),
    ("05_ch03_wild_furseal_02m42s.jpg", 162.0),
    ("06_ch04_reefshark_03m40s.jpg", 220.0),
    ("07_ch06_wild_croc_04m55s.jpg", 295.0),
    ("08_ch07_matchup2_05m48s.jpg", 348.0),
    ("09_ch08_climax_s_bumper_06m23s.jpg", 383.5),
    ("10_ch08_sapphire_orca_06m48s.jpg", 408.0),
    ("11_ch08_matchup3_hypothesis_07m20s.jpg", 440.0),
    ("12_ch10_final_tierboard_08m25s.jpg", 505.0),
]

for name, sec in SHOTS:
    dst = OUT / name
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -ss {sec} -i "{MASTER.as_posix()}" -vframes 1 -q:v 2 "{dst.as_posix()}"',
        shell=True,
        check=True,
    )

for name, sec in [("13_shorts_greatwhite_00m08s.jpg", 8.0), ("14_shorts_sapphire_orca_00m27s.jpg", 27.0)]:
    dst = OUT / name
    subprocess.run(
        f'ffmpeg -y -hide_banner -loglevel error -ss {sec} -i "{SHORTS.as_posix()}" -vframes 1 -q:v 2 "{dst.as_posix()}"',
        shell=True,
        check=True,
    )

print(f"Extracted 14 v2 QC frames to {OUT}")
