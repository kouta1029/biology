import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import {
  AudioEngine,
  AudioTimelineConfig,
  EventOverlayLayer,
  OverlayEvent,
  TimeRange,
} from "../shared";

export interface GrayWolfVideoProps {
  /** 実映像カットリスト（確定後に流し込む） */
  overlays?: OverlayEvent[];
  diagramRanges?: TimeRange[];
  audioTimeline?: AudioTimelineConfig;
}

const DEFAULT_DIAGRAM_RANGES: TimeRange[] = [
  { startSec: 141.56, endSec: 152.5 },
  { startSec: 165.28, endSec: 178.0 },
  { startSec: 307.0, endSec: 320.0 },
  { startSec: 418.0, endSec: 430.0 },
];

const DIAGRAM_META: Array<{ range: TimeRange; title: string; subtitle: string; note: string }> = [
  {
    range: DEFAULT_DIAGRAM_RANGES[0],
    title: "体重比較",
    subtitle: "オオカミ 約45kg ／ ヒグマ 400kg超 ／ バイソン 約900kg",
    note: "図解イメージ（10%枠①）",
  },
  {
    range: DEFAULT_DIAGRAM_RANGES[1],
    title: "狩猟効率と最適頭数",
    subtitle: "エルク：4頭前後で頭打ち ｜ バイソン：9〜13頭以上で上昇",
    note: "出典：MacNulty et al. 2014（10%枠②）",
  },
  {
    range: DEFAULT_DIAGRAM_RANGES[2],
    title: "栄養段階カスケード",
    subtitle: "オオカミ → エルク行動変化 → ヤナギ回復 → ビーバー",
    note: "※複合要因あり（Hobbs et al. 2024）",
  },
  {
    range: DEFAULT_DIAGRAM_RANGES[3],
    title: "最終評価：Sランク（88.5）",
    subtitle: "単体 79.5（B〜A下位） → 群れ 88.5（S）｜ 該当なし",
    note: "パーティ特化型タクティカル・コマンダー",
  },
];

const DiagramCardOverlay: React.FC<{ diagramRanges: TimeRange[] }> = ({ diagramRanges }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const activeIdx = diagramRanges.findIndex((r) => nowSec >= r.startSec && nowSec <= r.endSec);
  if (activeIdx === -1) return null;

  const meta = DIAGRAM_META[activeIdx] ?? {
    range: diagramRanges[activeIdx],
    title: "データ図解",
    subtitle: "",
    note: "構造イメージ",
  };
  const r = diagramRanges[activeIdx];
  const localFrame = Math.max(0, Math.round((nowSec - r.startSec) * fps));
  const totalFrames = Math.max(1, Math.round((r.endSec - r.startSec) * fps));
  const opacity = interpolate(localFrame, [0, 8, totalFrames - 8, totalFrames], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity,
        background:
          "radial-gradient(circle at 50% 42%, rgba(16, 28, 44, 0.90) 0%, rgba(6, 10, 18, 0.96) 100%)",
        justifyContent: "center",
        alignItems: "center",
        color: "#F8FAFC",
        fontFamily: "'Noto Sans JP', sans-serif",
        padding: 80,
      }}
    >
      <div
        style={{
          fontSize: 22,
          letterSpacing: 3,
          color: "#38BDF8",
          marginBottom: 18,
          textTransform: "uppercase",
        }}
      >
        {meta.note}
      </div>
      <div style={{ fontSize: 64, fontWeight: 800, marginBottom: 24 }}>{meta.title}</div>
      <div style={{ fontSize: 30, color: "#CBD5E1", textAlign: "center", maxWidth: 1200 }}>
        {meta.subtitle}
      </div>
    </AbsoluteFill>
  );
};

export const GrayWolfVideo: React.FC<GrayWolfVideoProps> = ({
  overlays = [],
  diagramRanges = DEFAULT_DIAGRAM_RANGES,
  audioTimeline,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B111A" }}>
      {/* Layer 1: 実映像スロット（確定カットリストをここに差し込み） */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(15,23,42,0.2) 0%, rgba(15,23,42,0.05) 70%, rgba(2,6,23,0.72) 100%)",
        }}
      />

      {/* Layer 2: 10% 図解カード（4箇所分散） */}
      <DiagramCardOverlay diagramRanges={diagramRanges} />

      {/* Layer 3: 1〜4秒 イベント連動ミニマルUIオーバーレイ（同時1要素・12文字制約） */}
      <EventOverlayLayer events={overlays} />

      {/* Layer 4: 4層音響エンジン（ナレ + 3幕BGM + 無音ブレイク + UI同期SE + 環境音） */}
      {audioTimeline ? <AudioEngine timeline={audioTimeline} overlayEvents={overlays} /> : null}
    </AbsoluteFill>
  );
};
