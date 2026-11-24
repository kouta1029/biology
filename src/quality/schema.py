"""Quality and Data Contract Schema Definitions.

Based on design.md (v1.0) Section 04 and Section 08.
"""
from __future__ import annotations

from typing import List, Dict, Any, Optional, Tuple, Literal
from pydantic import BaseModel, Field, field_validator


class CameraSpec(BaseModel):
    camera_type: str = Field(default="macro_tracking", description="Camera motion preset or style")
    lens_mm: float = Field(default=50.0, description="Focal length in mm")
    dof_enabled: bool = Field(default=True, description="Depth of Field enabled")
    target: Optional[str] = Field(default=None, description="Tracking target object name")


class LightingSpec(BaseModel):
    style: str = Field(default="microscopic", description="Lighting preset (e.g., microscopic, studio, rim)")
    key_light_intensity: float = Field(default=1000.0)
    fill_light_intensity: float = Field(default=400.0)
    rim_light_intensity: float = Field(default=800.0)


class ActionSpec(BaseModel):
    action_type: str = Field(description="Action name or animation generator function")
    parameters: Dict[str, Any] = Field(default_factory=dict)


class SceneSpec(BaseModel):
    scene_id: str = Field(..., description="Unique scene identifier, e.g. C02_S004")
    chapter_id: str = Field(..., description="Chapter identifier, e.g. C02")
    start_frame: int = Field(default=1, ge=0)
    end_frame_exclusive: int = Field(default=301, gt=0)
    fps: int = Field(default=30, ge=1)
    resolution: Tuple[int, int] = Field(default=(1920, 1080))
    engine: Literal["CYCLES", "BLENDER_EEVEE_NEXT"] = Field(default="CYCLES")
    cycles_device: Literal["CUDA", "OPTIX"] = Field(default="CUDA")
    samples: int = Field(default=64, ge=1)
    visual_goal: str = Field(..., description="High-level communication goal")
    visual_type: Literal["3d_animation", "real_footage", "2d_diagram", "hybrid"] = Field(default="3d_animation")
    narration_line_ids: List[str] = Field(default_factory=list)
    claim_ids: List[str] = Field(default_factory=list)
    assets: List[str] = Field(default_factory=list)
    camera: CameraSpec = Field(default_factory=CameraSpec)
    lighting: LightingSpec = Field(default_factory=LightingSpec)
    action: ActionSpec
    seed: int = Field(default=42)
    version: str = Field(default="1.0.0")
    qc_status: Literal["draft", "preview", "reviewed", "rendered", "accepted", "blocked"] = Field(default="draft")

    @field_validator("end_frame_exclusive")
    @classmethod
    def check_frame_order(cls, v: int, info) -> int:
        start = info.data.get("start_frame", 0)
        if v <= start:
            raise ValueError(f"end_frame_exclusive ({v}) must be greater than start_frame ({start})")
        return v


class AssetEntry(BaseModel):
    asset_id: str = Field(..., description="Asset identifier, e.g. AST-PLANT-FIBER-01")
    name: str = Field(..., description="Human readable name")
    asset_type: Literal["3d_model", "texture", "footage", "audio", "subtitle", "script"]
    source_url: str = Field(..., description="Source origin URL or 'internal' if self-made")
    author: str = Field(..., description="Creator/Author name")
    license: str = Field(..., description="License identifier (e.g. CC0, CC-BY, Self-Made)")
    commercial_allowed: bool = Field(default=True)
    attribution_required: bool = Field(default=False)
    verified_date: str = Field(..., description="ISO verification date YYYY-MM-DD")
    storage_path: str = Field(..., description="Relative repo path or Drive path")
    sha256: str = Field(..., description="SHA-256 hash of the asset file")


class AssetLedger(BaseModel):
    project: str = Field(default="herbivores")
    version: str = Field(default="1.0.0")
    assets: List[AssetEntry] = Field(default_factory=list)


class JobManifest(BaseModel):
    job_id: str
    commit_hash: str
    scene_id: str
    total_frames: int
    completed_frames: List[int] = Field(default_factory=list)
    render_device: str = "CUDA"
    status: Literal["pending", "in_progress", "completed", "failed"] = "pending"
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    drive_output_dir: str


class ShotScore(BaseModel):
    shot_id: str
    reviewer: str
    modeling_score: float = Field(ge=0, le=15, description="造形・素材の適切さ (max 15)")
    lighting_score: float = Field(ge=0, le=10, description="質感・照明・立体感 (max 10)")
    animation_score: float = Field(ge=0, le=15, description="動き・アニメーションの自然さ (max 15)")
    camera_score: float = Field(ge=0, le=10, description="カメラ・構図 (max 10)")
    visual_impact_score: float = Field(ge=0, le=15, description="映像の迫力・魅力 (max 15)")
    narration_sync_score: float = Field(ge=0, le=10, description="ナレーションとの一致 (max 10)")
    scientific_accuracy_score: float = Field(ge=0, le=15, description="科学的正確性 (max 15)")
    clarity_score: float = Field(ge=0, le=10, description="理解しやすさ (max 10)")

    scientific_accuracy_pass: bool = Field(..., description="科学的誤りがないこと (必須ゲート)")
    rights_clearance_pass: bool = Field(..., description="権利・許諾が確認済みであること (必須ゲート)")
    technical_defect_pass: bool = Field(..., description="黒画面・破損等がないこと (必須ゲート)")

    @property
    def total_score(self) -> float:
        return (
            self.modeling_score
            + self.lighting_score
            + self.animation_score
            + self.camera_score
            + self.visual_impact_score
            + self.narration_sync_score
            + self.scientific_accuracy_score
            + self.clarity_score
        )

    @property
    def is_accepted(self) -> bool:
        return (
            self.scientific_accuracy_pass
            and self.rights_clearance_pass
            and self.technical_defect_pass
            and (self.total_score >= 90.0)
        )
