import React from "react";
import { AbsoluteFill, Loop, OffthreadVideo, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";
import { BioStatAxis, BioScoreLine, TIER_COLORS, rankLabel } from "./BioStatusHud";

export interface OverlayStatusHudProps {
  frame: number;
  /** 全画面で流す実映像（プロキシMP4、public/ からの相対パス） */
  videoSrc: string;
  videoLoopFrames?: number;
  /** 映像の見せ方（左右反転など） */
  videoTransform?: string;
  /** 実映像のクレジット（右下に小さく表示） */
  credit: string;
  speciesName: string;
  scientificName?: string;
  /** 例: "ブルーザー型 / 雑食ビルド" */
  buildTag?: string;
  /** v2.0 の標準4軸（HNT・PHY・MOB・INT）。順番どおりに伸長する */
  stats: BioStatAxis[];
  /** 最初のバーが伸び始めるフレーム */
  statsStartFrame?: number;
  /** バー同士の伸長開始の間隔（フレーム） */
  statsStaggerFrames?: number;
  /** 素点→外因ペナルティ→最終ランクの1行。最終ランクを伏せたい間は hideFinalTier */
  scoreLine?: BioScoreLine;
  hideFinalTier?: boolean;
  /** 画面左下の定位置に出す出典（例: "出典：Christiansen & Wroe 2007・Ecology"） */
  source?: string;
  /** 映像の色調補正（CSS filter） */
  colorGrade?: string;
  /** パネルの位置。字幕の安全領域（下 232px）には重ねない */
  panelSide?: "left" | "right";
}

/**
 * OverlayStatusHud: 実映像を全画面で流し、その上に4軸ステータスを直接重ねる（方針 v2.0 §7）。
 * - 「左にUI・右に実映像」の2分割をやめ、実映像の占有面積を最大にする
 * - パネルは半透明・コンパクト（幅 560px）で、字幕の安全領域を避ける
 */
export const OverlayStatusHud: React.FC<OverlayStatusHudProps> = ({
  frame,
  videoSrc,
  videoLoopFrames = 330,
  videoTransform,
  credit,
  speciesName,
  scientificName,
  buildTag,
  stats,
  statsStartFrame = 10,
  statsStaggerFrames = 8,
  scoreLine,
  hideFinalTier = false,
  source,
  colorGrade,
  panelSide = "left",
}) => {
  const panelIn = smoothstep(0, 14, frame);
  const sideStyle: React.CSSProperties = panelSide === "left" ? { left: 44 } : { right: 44 };

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      {/* Layer 1: 全画面の実映像 */}
      <Loop durationInFrames={videoLoopFrames} layout="none">
        <OffthreadVideo
          src={staticFile(videoSrc)}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: colorGrade ?? "contrast(1.08) saturate(1.08)", transform: videoTransform }}
        />
      </Loop>
      {/* Layer 2: 全画面グラデーションのスクリム（固定ボックスにしない。AGENTS.md §6.3） */}
      <AbsoluteFill
        style={{
          background:
            panelSide === "left"
              ? "linear-gradient(90deg, rgba(2,6,14,0.72) 0%, rgba(2,6,14,0.35) 38%, rgba(2,6,14,0) 62%)"
              : "linear-gradient(270deg, rgba(2,6,14,0.72) 0%, rgba(2,6,14,0.35) 38%, rgba(2,6,14,0) 62%)",
        }}
      />

      {/* Layer 3: コンパクトなステータスパネル */}
      <div
        style={{
          position: "absolute",
          top: 56,
          ...sideStyle,
          width: 560,
          opacity: panelIn,
          transform: `translateY(${lerp(16, 0, panelIn)}px)`,
          background: "rgba(4, 11, 24, 0.62)",
          border: "1.5px solid rgba(56, 189, 248, 0.45)",
          borderRadius: 16,
          padding: "18px 22px",
          backdropFilter: "blur(2px)",
          boxShadow: "0 14px 32px rgba(0,0,0,0.55)",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 34, fontWeight: 900 }}>{speciesName}</span>
          {scientificName && <span style={{ fontSize: 16, fontStyle: "italic", color: "#94A3B8" }}>{scientificName}</span>}
        </div>
        {buildTag && <div style={{ fontSize: 18, fontWeight: 800, color: "#38BDF8", marginTop: 2 }}>{buildTag}</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
          {stats.map((s, i) => {
            const st = statsStartFrame + i * statsStaggerFrames;
            const grow = smoothstep(st, st + 22, frame);
            const shown = s.unknown ? 0 : Math.round(s.value * grow);
            const barColor = s.highlight ? "#FFE600" : "#38BDF8";
            return (
              <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 12, opacity: smoothstep(st - 6, st + 4, frame) }}>
                <div style={{ width: 150, flexShrink: 0 }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: s.highlight ? "#FFE600" : "#F8FAFC" }}>{s.label}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", color: "#94A3B8" }}>{s.key}</div>
                </div>
                <div style={{ flex: 1, height: 16, borderRadius: 8, background: "rgba(148,163,184,0.22)", overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${s.unknown ? 100 : s.value * grow}%`,
                      height: "100%",
                      borderRadius: 8,
                      background: s.unknown
                        ? "repeating-linear-gradient(45deg, #475569 0 8px, #334155 8px 16px)"
                        : `linear-gradient(90deg, ${barColor}99, ${barColor})`,
                      boxShadow: s.highlight ? "0 0 14px rgba(255,230,0,0.6)" : "none",
                    }}
                  />
                </div>
                <div style={{ width: 52, textAlign: "right", fontSize: 24, fontWeight: 900, color: s.highlight ? "#FFE600" : "#F8FAFC" }}>
                  {s.unknown ? "？" : shown}
                </div>
              </div>
            );
          })}
        </div>

        {scoreLine && (() => {
          const a = scoreLine.appearFrame ?? statsStartFrame + stats.length * statsStaggerFrames + 24;
          const op = smoothstep(a, a + 12, frame);
          if (op <= 0.01) return null;
          const fin = TIER_COLORS[scoreLine.finalTier];
          return (
            <div
              style={{
                opacity: op,
                marginTop: 16,
                paddingTop: 12,
                borderTop: "1px solid rgba(148,163,184,0.3)",
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontSize: 18,
                fontWeight: 800,
                flexWrap: "wrap",
              }}
            >
              <span>素点 {scoreLine.score === null ? "？" : scoreLine.score.toFixed(1)}（{rankLabel(scoreLine.rawTier)}）</span>
              <span style={{ color: "#94A3B8" }}>→</span>
              <span style={{ color: scoreLine.penalty ? "#F43F5E" : "#86EFAC" }}>
                外因ペナルティ：{scoreLine.penalty ?? "該当なし"}
              </span>
              <span style={{ color: "#94A3B8" }}>→</span>
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 900,
                  padding: "2px 14px",
                  borderRadius: 8,
                  background: hideFinalTier ? "#1F2937" : fin.bg,
                  border: `2px solid ${hideFinalTier ? "#94A3B8" : fin.border}`,
                  color: hideFinalTier ? "#E2E8F0" : fin.text,
                }}
              >
                {hideFinalTier ? "？" : rankLabel(scoreLine.finalTier)}
              </span>
            </div>
          );
        })()}
      </div>

      {/* Layer 4: 出典（左下の定位置・字幕の安全領域の上） */}
      {source && (
        <div
          style={{
            position: "absolute",
            left: 44,
            bottom: 238,
            fontSize: 20,
            fontWeight: 700,
            color: "rgba(226,232,240,0.88)",
            textShadow: "0 1px 4px rgba(0,0,0,0.95)",
          }}
        >
          {source}
        </div>
      )}
      {/* Layer 5: 実映像のクレジット */}
      <div
        style={{
          position: "absolute",
          right: 24,
          bottom: 14,
          fontSize: 12,
          fontWeight: 600,
          color: "rgba(226,232,240,0.72)",
          textShadow: "0 1px 4px rgba(0,0,0,0.95)",
        }}
      >
        {credit}
      </div>
    </AbsoluteFill>
  );
};
