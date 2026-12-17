/**
 * Remotion ロックイン回避のための純粋シーン Props 契約。
 * すべての3D/2Dシーン本体はこの Props のみを受け取り、Remotion API に直接依存しない。
 */
export interface PureSceneProps {
  frame: number;
  fps: number;
  durationInFrames: number;
  width: number;
  height: number;
  seed?: number;
}

/**
 * 既存 projects/<id>/scenes/*.json との共通スキーマ定義
 */
export type RenderEngine =
  | "CYCLES"
  | "THREE_REMOTION"
  | "SVG_REMOTION"
  | "LIVE_FOOTAGE";

export interface SceneSpec {
  scene_id: string;
  chapter_id: string;
  start_frame: number;
  end_frame_exclusive: number;
  fps: number;
  resolution: [number, number];
  engine: RenderEngine;
  visual_goal: string;
  visual_type: string;
  narration_line_ids: string[];
  claim_ids: string[];
  assets: string[];
  seed: number;
  version: string;
  qc_status: "draft" | "preview" | "reviewed" | "rendered" | "accepted" | "blocked";
}
