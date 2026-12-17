import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { smoothstep } from "../../core/prng";
import { TIER_COLORS, TierRank, rankLabel } from "./BioStatusHud";

export interface RuleAxis {
  key: string; // 例: "POP"
  label: string; // 例: "プレイヤー数"
  desc: string; // 例: "生き残っている数・分布の広さ"
  weightLabel?: string; // 例: "×2"
  appearFrame?: number;
}

export interface TierRulesCardProps {
  frame: number;
  title: string;
  formula: string; // 例: "スコア ＝（プレイヤー数×2＋燃費＋環境耐性＋PvP）÷ 5"
  axes: RuleAxis[]; // 最大4
  thresholds: { tier: TierRank; label: string }[]; // 例: { tier: "S", label: "75以上" }
  thresholdsAppearFrame?: number;
  penaltyText: string;
  penaltyAppearFrame?: number;
  footnote?: string;
  footnoteAppearFrame?: number;
  photoSrc: string;
  photoCredit: string;
}

/**
 * TierRulesCard: 評価ルールを1枚で宣言する（TierZoo型の「ランクの根拠」を冒頭で固定する）
 * - 評価軸 → 重み → 閾値 → 弱点ペナルティの順にナレーションと同期して出す
 * - 下部の字幕安全領域（bottom 200px）には何も置かない
 */
export const TierRulesCard: React.FC<TierRulesCardProps> = ({
  frame,
  title,
  formula,
  axes,
  thresholds,
  thresholdsAppearFrame = 60,
  penaltyText,
  penaltyAppearFrame = 90,
  footnote,
  footnoteAppearFrame = 120,
  photoSrc,
  photoCredit,
}) => {
  const headOp = smoothstep(0, 14, frame);
  const thrOp = smoothstep(thresholdsAppearFrame, thresholdsAppearFrame + 16, frame);
  const penOp = smoothstep(penaltyAppearFrame, penaltyAppearFrame + 16, frame);
  const footOp = footnote ? smoothstep(footnoteAppearFrame, footnoteAppearFrame + 16, frame) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#030712", fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      <Img
        src={staticFile(photoSrc)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.28,
          transform: `scale(${1.05 + frame * 0.00012})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(3,7,18,0.75) 0%, rgba(3,7,18,0.92) 70%, rgba(3,7,18,1) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 72,
          right: 72,
          bottom: 210,
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        <div style={{ opacity: headOp }}>
          <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: "0.18em", color: "#FFE600" }}>
            SERVER RULES • 評価ルール
          </div>
          <div style={{ fontSize: 44, fontWeight: 900, marginTop: 4 }}>{title}</div>
        </div>

        {/* 4 axes */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
          {axes.slice(0, 4).map((a, i) => {
            const op = smoothstep(a.appearFrame ?? 10 + i * 10, (a.appearFrame ?? 10 + i * 10) + 14, frame);
            return (
              <div
                key={a.key}
                style={{
                  opacity: op,
                  transform: `translateY(${(1 - op) * 14}px)`,
                  background: "rgba(9, 14, 28, 0.92)",
                  border: a.weightLabel ? "2px solid #FFE600" : "1.5px solid rgba(56,189,248,0.45)",
                  borderRadius: 14,
                  padding: "16px 18px",
                  boxShadow: a.weightLabel ? "0 0 22px rgba(255,230,0,0.35)" : "none",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 14, fontWeight: 900, letterSpacing: "0.12em", color: "#38BDF8" }}>{a.key}</span>
                  {a.weightLabel && (
                    <span
                      style={{
                        fontSize: 20,
                        fontWeight: 900,
                        color: "#020617",
                        background: "#FFE600",
                        borderRadius: 6,
                        padding: "0 10px",
                      }}
                    >
                      {a.weightLabel}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 30, fontWeight: 900, marginTop: 6 }}>{a.label}</div>
                <div style={{ fontSize: 17, color: "#CBD5E1", marginTop: 6, lineHeight: 1.45 }}>{a.desc}</div>
              </div>
            );
          })}
        </div>

        {/* formula + thresholds */}
        <div style={{ display: "flex", gap: 18, alignItems: "stretch", opacity: thrOp }}>
          <div
            style={{
              flex: 1.1,
              background: "rgba(9, 14, 28, 0.92)",
              border: "1.5px solid rgba(148,163,184,0.3)",
              borderRadius: 14,
              padding: "16px 22px",
              display: "flex",
              alignItems: "center",
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            {formula}
          </div>
          <div style={{ flex: 1, display: "flex", gap: 10 }}>
            {thresholds.map((t) => {
              const c = TIER_COLORS[t.tier];
              return (
                <div
                  key={t.tier}
                  style={{
                    flex: 1,
                    background: c.bg,
                    border: `2px solid ${c.border}`,
                    borderRadius: 10,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "8px 4px",
                  }}
                >
                  <div style={{ fontSize: 30, fontWeight: 900, color: c.text, lineHeight: 1 }}>{rankLabel(t.tier)}</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#F8FAFC", marginTop: 4 }}>{t.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* penalty */}
        <div
          style={{
            opacity: penOp,
            transform: `translateX(${(1 - penOp) * -20}px)`,
            background: "rgba(76, 5, 25, 0.85)",
            borderLeft: "6px solid #F43F5E",
            borderRadius: "0 12px 12px 0",
            padding: "14px 22px",
            fontSize: 24,
            fontWeight: 900,
            color: "#FFE4E6",
          }}
        >
          ▼ 弱点ペナルティ：{penaltyText}
        </div>

        {footnote && (
          <div style={{ opacity: footOp, fontSize: 18, fontWeight: 700, color: "#94A3B8" }}>{footnote}</div>
        )}
      </div>
      <div style={{ position: "absolute", right: 24, bottom: 14, fontSize: 13, color: "rgba(203,213,225,0.68)" }}>
        {photoCredit}
      </div>
    </AbsoluteFill>
  );
};
