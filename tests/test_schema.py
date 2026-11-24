"""Unit tests for SceneSpec, AssetLedger, and ShotScore schemas."""
import json
from pathlib import Path
import pytest
from src.quality.schema import SceneSpec, AssetLedger, ShotScore


def test_scene_spec_validation():
    scene_file = Path("projects/herbivores/scenes/C02_S004.json")
    assert scene_file.exists(), f"Scene specification file not found: {scene_file}"
    
    with open(scene_file, "r", encoding="utf-8") as f:
        data = json.load(f)
        
    scene = SceneSpec(**data)
    assert scene.scene_id == "C02_S004"
    assert scene.chapter_id == "C02"
    assert scene.start_frame < scene.end_frame_exclusive
    assert scene.resolution == (1920, 1080)
    assert scene.engine == "CYCLES"
    assert scene.cycles_device == "CUDA"


def test_asset_ledger_validation():
    ledger_file = Path("projects/herbivores/assets/asset_ledger.json")
    assert ledger_file.exists(), f"Asset ledger file not found: {ledger_file}"
    
    with open(ledger_file, "r", encoding="utf-8") as f:
        data = json.load(f)
        
    ledger = AssetLedger(**data)
    assert ledger.project == "herbivores"
    assert len(ledger.assets) >= 2
    for asset in ledger.assets:
        assert asset.commercial_allowed is True
        assert len(asset.sha256) > 0


def test_shot_score_acceptance_gate():
    # Pass scenario (all gates passed, score >= 90)
    passing_score = ShotScore(
        shot_id="C02_S004",
        reviewer="ChatGPT Reviewer",
        modeling_score=14.0,
        lighting_score=9.5,
        animation_score=13.5,
        camera_score=9.0,
        visual_impact_score=14.0,
        narration_sync_score=9.0,
        scientific_accuracy_score=14.0,
        clarity_score=9.0,
        scientific_accuracy_pass=True,
        rights_clearance_pass=True,
        technical_defect_pass=True,
    )
    assert passing_score.total_score == 92.0
    assert passing_score.is_accepted is True

    # Fail scenario: scientific error exists
    failing_gate = ShotScore(
        shot_id="C02_S004",
        reviewer="ChatGPT Reviewer",
        modeling_score=15.0,
        lighting_score=10.0,
        animation_score=15.0,
        camera_score=10.0,
        visual_impact_score=15.0,
        narration_sync_score=10.0,
        scientific_accuracy_score=15.0,
        clarity_score=10.0,
        scientific_accuracy_pass=False,  # Scientific error!
        rights_clearance_pass=True,
        technical_defect_pass=True,
    )
    assert failing_gate.total_score == 100.0
    assert failing_gate.is_accepted is False, "Must fail if scientific error exists regardless of points"
