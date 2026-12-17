"""Asset Ledger License Validator & YouTube Credits Generator.

Validates `projects/herbivores/assets/asset_ledger.json` against strict rights rules
(rejects NC / ND / non-commercial assets) and generates ready-to-paste YouTube
description credits including the mandatory VOICEVOX credit.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import List, Tuple

from src.quality.schema import AssetLedger


FORBIDDEN_LICENSE_TOKENS = ("NC", "ND", "ALL RIGHTS RESERVED", "UNKNOWN")


def validate_ledger_rights(ledger: AssetLedger) -> List[str]:
    """Return a list of rights violation errors (empty list means pass)."""
    errors: List[str] = []
    for asset in ledger.assets:
        if not asset.commercial_allowed:
            errors.append(f"[{asset.asset_id}] commercial_allowed is False")
        lic_upper = asset.license.upper()
        for bad in FORBIDDEN_LICENSE_TOKENS:
            if bad in lic_upper:
                errors.append(f"[{asset.asset_id}] Forbidden license token '{bad}' in '{asset.license}'")
        if asset.attribution_required and not asset.author.strip():
            errors.append(f"[{asset.asset_id}] attribution_required is True but author is empty")
    return errors


def generate_youtube_credits(ledger: AssetLedger) -> str:
    """Build YouTube description credit block from verified ledger entries."""
    lines = [
        "【クレジット・素材出典】",
        "声：青山龍星（VOICEVOX）",
        "",
    ]

    attributed = [a for a in ledger.assets if a.attribution_required]
    if attributed:
        lines.append("■ 映像・写真・素材出典（CC BY / CC BY-SA 等）")
        for a in attributed:
            lines.append(f"- {a.name} / {a.author} ({a.license}) {a.source_url}")
    else:
        lines.append("■ 映像・写真・素材出典")
        lines.append("（現在、帰属表示が必要な外部素材は未登録です。G3実写素材を asset_ledger.json に追加して再実行してください）")

    lines.append("")
    lines.append("※ 図解・一部再現イメージには模式図および生成補完素材を含みます。")
    return "\n".join(lines) + "\n"


def run_check_and_export(ledger_path: Path, out_path: Path) -> Tuple[List[str], str]:
    data = json.loads(ledger_path.read_text(encoding="utf-8"))
    ledger = AssetLedger(**data)
    errors = validate_ledger_rights(ledger)
    credits_text = generate_youtube_credits(ledger)
    if not errors:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(credits_text, encoding="utf-8", newline="\n")
    return errors, credits_text


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate asset ledger rights and export YouTube credits.")
    parser.add_argument(
        "--ledger",
        type=Path,
        default=Path("projects/herbivores/assets/asset_ledger.json"),
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("projects/herbivores/assets/youtube_credits.txt"),
    )
    args = parser.parse_args()

    errors, _ = run_check_and_export(args.ledger, args.out)
    if errors:
        print("RIGHTS VALIDATION FAILED:")
        for e in errors:
            print(f"  - {e}")
        raise SystemExit(1)

    print(f"Rights validation PASSED. Credits exported to: {args.out}")


if __name__ == "__main__":
    main()
