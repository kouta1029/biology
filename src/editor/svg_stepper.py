"""Generate stepped-reveal SVG frames from layered master SVGs (zero extra dependencies).

Creates progressive step SVG files under `projects/herbivores/assets/svg/steps/` by
toggling visibility/opacity of `<g id="...">` layers so long explanation boards
reveal element-by-element in sync with narration.
"""
from __future__ import annotations

import copy
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Dict, List, Tuple


SVG_NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NS)


# Mapping: (source_rel_svg, step_suffix, hidden_ids, dimmed_ids)
STEP_DEFINITIONS: List[Tuple[str, str, Tuple[str, ...], Tuple[str, ...]]] = [
    # CH01: Two keys roadmap (Step1: Key1 -> Step2: Both keys)
    ("svg/ch01/C01_04_two_keys_roadmap.svg", "C01_04_step1_key1.svg", (), ("key-card-2",)),
    ("svg/ch01/C01_04_two_keys_roadmap.svg", "C01_04_step2_both.svg", (), ()),

    # CH02: Cow X-ray digestive (Step1: Rumen spotlight -> Step2: Full tract + small intestine)
    ("svg/ch02/C02_01_cow_xray_digestive.svg", "C02_01_step1_rumen.svg", ("other-stomachs", "small-intestine"), ()),
    ("svg/ch02/C02_01_cow_xray_digestive.svg", "C02_01_step2_full.svg", (), ()),

    # CH02: Cellulose grid (Step1: Intact wall + scissors X -> Step2: Microbe breakdown)
    ("svg/ch02/C02_03_cellulose_grid.svg", "C02_03_step1_intact.svg", ("cellulose-broken",), ()),
    ("svg/ch02/C02_03_cellulose_grid.svg", "C02_03_step2_broken.svg", (), ()),

    # CH02: Two pathways overview (Step1: Energy -> Step2: Energy + Protein)
    ("svg/ch02/C02_06_two_pathways_overview.svg", "C02_06_step1_energy.svg", ("pathway-protein",), ()),
    ("svg/ch02/C02_06_two_pathways_overview.svg", "C02_06_step2_both.svg", (), ()),

    # CH03: Vitamin B12 puzzle (Step1: B12 role -> Step2: + 3 check cards)
    ("svg/ch03/C03_07_vitamin_b12_puzzle.svg", "C03_07_step1_role.svg", ("b12-check-cards",), ()),
    ("svg/ch03/C03_07_vitamin_b12_puzzle.svg", "C03_07_step2_cards.svg", (), ()),

    # CH04: Foregut vs Hindgut (Step1: Foregut -> Step2: Both compared)
    ("svg/ch04/C04_01_foregut_vs_hindgut.svg", "C04_01_step1_foregut.svg", (), ("hindgut-panel",)),
    ("svg/ch04/C04_01_foregut_vs_hindgut.svg", "C04_01_step2_both.svg", (), ()),

    # CH04: Elephant volume & cost (Step1: Volume 75-150kg -> Step2: + Cost vs Benefit)
    ("svg/ch04/C04_02_elephant_volume_and_cost.svg", "C04_02_step1_volume.svg", ("elephant-cost-benefit",), ()),
    ("svg/ch04/C04_02_elephant_volume_and_cost.svg", "C04_02_step2_both.svg", (), ()),

    # CH05: Giraffe quality & niche (Step1: Plant parts nutrition -> Step2: + Niche partitioning)
    ("svg/ch05/C05_01_giraffe_quality_and_niche.svg", "C05_01_step1_parts.svg", ("niche-partitioning",), ()),
    ("svg/ch05/C05_01_giraffe_quality_and_niche.svg", "C05_01_step2_niche.svg", (), ()),

    # CH06: Rabbit cecotrophy loop (Step1: Tract + dry feces -> Step2: + Cecotrophy loop!)
    ("svg/ch06/C06_01_rabbit_cecotrophy_loop.svg", "C06_01_step1_tract.svg", ("cecotrophy-loop",), ()),
    ("svg/ch06/C06_01_rabbit_cecotrophy_loop.svg", "C06_01_step2_loop.svg", (), ()),

    # CH07: 10% Pyramid (Step1: Pyramid blocks only -> Step2: + Hunting ceiling)
    ("svg/ch07/C07_01_ten_percent_pyramid.svg", "C07_01_step1_pyramid.svg", ("hunting-ceiling",), ()),
    ("svg/ch07/C07_01_ten_percent_pyramid.svg", "C07_01_step2_full.svg", (), ()),

    # CH08: Rum Deer Map + Fact vs Hypothesis (Step1: Map only -> Step2: Full)
    ("svg/ch08/C08_01_rum_deer_fact_vs_hypothesis.svg", "C08_01_step1_map.svg", ("fact-vs-hypothesis",), ()),
    ("svg/ch08/C08_01_rum_deer_fact_vs_hypothesis.svg", "C08_01_step2_full.svg", (), ()),

    # CH08: Hippo & Diet Spectrum (Step1: Hippo report -> Step2: + Spectrum gradient)
    ("svg/ch08/C08_02_herbivore_carnivore_spectrum.svg", "C08_02_step1_hippo.svg", ("diet-spectrum",), ()),
    ("svg/ch08/C08_02_herbivore_carnivore_spectrum.svg", "C08_02_step2_spectrum.svg", (), ()),

    # CH09: Panda digestive + F7 stats (Step1: Short tract -> Step2: + <20% -> Step3: + 48-61%)
    ("svg/ch09/C09_01_panda_digestive_system.svg", "C09_01_step1_tract.svg", ("panda-stat-1", "panda-stat-2"), ()),
    ("svg/ch09/C09_01_panda_digestive_system.svg", "C09_01_step2_digest.svg", ("panda-stat-2",), ()),
    ("svg/ch09/C09_01_panda_digestive_system.svg", "C09_01_step3_full.svg", (), ()),

    # CH09: 4 Strategies Summary Cards (progressive 1 -> 2 -> 3 -> 4 cards!)
    ("svg/ch09/C09_02_four_strategies_cards.svg", "C09_02_step1_cow.svg", ("summary-card-elephant", "summary-card-rabbit", "summary-card-panda"), ()),
    ("svg/ch09/C09_02_four_strategies_cards.svg", "C09_02_step2_elephant.svg", ("summary-card-rabbit", "summary-card-panda"), ()),
    ("svg/ch09/C09_02_four_strategies_cards.svg", "C09_02_step3_rabbit.svg", ("summary-card-panda",), ()),
    ("svg/ch09/C09_02_four_strategies_cards.svg", "C09_02_step4_all4.svg", (), ()),
]


def generate_stepped_svgs(assets_root: Path) -> List[Path]:
    """Build all stepped SVG variants under assets_root / 'svg/steps'."""
    out_dir = assets_root / "svg" / "steps"
    out_dir.mkdir(parents=True, exist_ok=True)
    generated: List[Path] = []

    cache: Dict[str, ET.Element] = {}
    for src_rel, out_name, hidden_ids, dimmed_ids in STEP_DEFINITIONS:
        if src_rel not in cache:
            src_path = assets_root / src_rel
            cache[src_rel] = ET.fromstring(src_path.read_text(encoding="utf-8"))

        root = copy.deepcopy(cache[src_rel])
        for elem in root.iter():
            eid = elem.attrib.get("id")
            if not eid:
                continue
            if eid in hidden_ids:
                elem.attrib["opacity"] = "0"
            elif eid in dimmed_ids:
                elem.attrib["opacity"] = "0.18"

        out_path = out_dir / out_name
        out_path.write_text(
            ET.tostring(root, encoding="unicode"),
            encoding="utf-8",
            newline="\n",
        )
        generated.append(out_path)

    return generated


if __name__ == "__main__":
    root = Path("projects/herbivores/assets")
    files = generate_stepped_svgs(root)
    print(f"Generated {len(files)} stepped SVG frames in {root / 'svg/steps'}")
