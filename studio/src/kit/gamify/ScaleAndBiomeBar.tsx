import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { smoothstep } from "../../core/prng";

export interface ScaleCompareItem {
  label: string; // 例: "人間（1.7m）", "ダイオウイカ（13m）"
  value: number; // 数値（バー比較用）
  unitText: string; // 例: "13.0 m" / "800 気圧"
  highlight?: boolean;
  /** 指標の種類など、ラベル横の小さな補足（例: "潜水記録" / "生息水深"） */
  note?: string;
}

export interface ScaleAndBiomeBarProps {
  frame: number;
  biomeName: string; // 例: "深海ゾーン（水深 1,000〜4,000m）"
  biomeCondition: string; // 例: "光ゼロ・水温2℃・水圧400気圧"
  biomeColor?: string;
  compareTitle: string;
  items: ScaleCompareItem[]; // 最大3件（同時表示ラベル3つ以内ルール厳守）
  photoSrc: string;
  photoCredit: string;
  /** "log" にすると棒の長さを log10 で計算（桁が大きく違う比較用）。既定 "linear" */
  scale?: "linear" | "log";
  /** log目盛の左端（log10値）。例: 9 → 10億 を棒の0%とする */
  logFloor?: number;
  /** 目盛の説明（例: "※対数目盛：棒が1目盛のびるごとに10倍"） */
  axisNote?: string;
}

/**
 * 4. ScaleAndBiomeBar: 生息域（バイオーム）＋2段階分離アニメーション（①軸表示 → ②数値バー伸長）
 * - 知覚研究の原則に基づき、軸と数値変化を2段階に分離し、同時表示ラベルは最大3件に制限
 */
export const ScaleAndBiomeBar: React.FC<ScaleAndBiomeBarProps> = ({
  frame,
  biomeName,
  biomeCondition,
  biomeColor = "#38BDF8",
  compareTitle,
  items,
  photoSrc,
  photoCredit,
  scale = "linear",
  logFloor,
  axisNote,
}) => {
  const safeItems = items.slice(0, 3);
  const maxVal = Math.max(1, ...safeItems.map((i) => i.value));
  const logMax = Math.log10(maxVal);
  const logMin = logFloor ?? Math.floor(Math.log10(Math.max(1, Math.min(...safeItems.map((i) => i.value))))) - 1;
  const ratioOf = (v: number) =>
    scale === "log" ? (Math.log10(Math.max(1, v)) - logMin) / Math.max(1e-6, logMax - logMin) : v / maxVal;

  // Stage 1 (0..18f): Axis & labels appear
  const axisOp = smoothstep(0, 18, frame);
  // Stage 2 (20..52f): Numeric bars animate smoothly
  const barProgress = smoothstep(20, 52, frame);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#030712",
        overflow: "hidden",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
      }}
    >
      {/* Background Photo with Seamless Dark Scrim */}
      <Img
        src={staticFile(photoSrc)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.28,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(125deg, rgba(3,7,18,0.95) 0%, rgba(3,7,18,0.78) 55%, rgba(3,7,18,0.94) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "48px 72px 190px 72px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Top Biome Environment Card */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "rgba(9, 15, 29, 0.92)",
            border: `2px solid ${biomeColor}`,
            borderRadius: 14,
            padding: "18px 28px",
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: "0.16em", color: biomeColor }}>
              BIOME / HABITAT META
            </div>
            <div style={{ fontSize: 34, fontWeight: 900, color: "#FFFFFF", marginTop: 4 }}>{biomeName}</div>
          </div>
          <div
            style={{
              background: "rgba(15, 23, 42, 0.95)",
              border: "1.5px solid rgba(255,230,0,0.45)",
              borderRadius: 10,
              padding: "10px 20px",
              fontSize: 20,
              fontWeight: 800,
              color: "#FFE600",
            }}
          >
            環境デバフ：{biomeCondition}
          </div>
        </div>

        {/* Scale / Metric Comparison Panel (Max 3 Labels) */}
        <div
          style={{
            opacity: axisOp,
            background: "rgba(8, 13, 25, 0.9)",
            border: "1.5px solid rgba(148,163,184,0.28)",
            borderRadius: 18,
            padding: "30px 36px",
            display: "flex",
            flexDirection: "column",
            gap: 26,
          }}
        >
          <div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "#FFFFFF" }}>{compareTitle}</div>
            {axisNote && (
              <div style={{ fontSize: 17, fontWeight: 700, color: "#94A3B8", marginTop: 6 }}>{axisNote}</div>
            )}
          </div>

          {safeItems.map((it, idx) => {
            // 項目ごとに少しずつ遅らせて伸ばす（比較の順番が目で追える）
            const itemProgress = smoothstep(20 + idx * 14, 52 + idx * 14, frame) * (barProgress > 0 ? 1 : 0);
            const pct = Math.max(4, ratioOf(it.value) * 100 * itemProgress);
            return (
              <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span
                    style={{
                      fontSize: 26,
                      fontWeight: 900,
                      color: it.highlight ? "#FFE600" : "#E2E8F0",
                    }}
                  >
                    {it.label}
                    {it.note && (
                      <span style={{ fontSize: 17, fontWeight: 700, color: "#94A3B8", marginLeft: 10 }}>（{it.note}）</span>
                    )}
                  </span>
                  <span
                    style={{
                      fontSize: 32,
                      fontWeight: 900,
                      color: it.highlight ? "#FFE600" : "#38BDF8",
                    }}
                  >
                    {it.unitText}
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: 36,
                    background: "rgba(30, 41, 59, 0.9)",
                    borderRadius: 10,
                    overflow: "hidden",
                    border: it.highlight ? "2px solid #FFE600" : "1px solid rgba(148,163,184,0.25)",
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      background: it.highlight
                        ? "linear-gradient(90deg, #F59E0B 0%, #FFE600 100%)"
                        : `linear-gradient(90deg, #0284C7 0%, ${biomeColor} 100%)`,
                      boxShadow: it.highlight ? "0 0 22px rgba(255,230,0,0.65)" : "none",
                      borderRadius: 8,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ position: "absolute", right: 24, bottom: 14, fontSize: 13, color: "rgba(203,213,225,0.68)" }}>
        {photoCredit}
      </div>
    </AbsoluteFill>
  );
};
