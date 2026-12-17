import React from "react";
import { PureSceneProps } from "../../core/types";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";

/**
 * 2D科学図解テンプレート（SVG/HTML）
 * ウシのルーメン発酵による「エネルギー（短鎖脂肪酸）」と「タンパク質（アミノ酸 50〜80%）」の回収経路
 */
export const NutritionDiagramScene: React.FC<PureSceneProps> = ({
  frame,
  width,
  height,
}) => {
  const headerP = smoothstep(0, 18, frame);
  const flowP = smoothstep(10, 38, frame);
  const barP = smoothstep(28, 72, frame);
  const minPct = Math.round(lerp(0, 50, barP));
  const maxPct = Math.round(lerp(0, 80, barP));

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        background:
          "radial-gradient(circle at 50% 42%, #101E2E 0%, #060B13 78%)",
        fontFamily: TOKENS.typography.fontSans,
        color: TOKENS.colors.textPrimary,
        overflow: "hidden",
      }}
    >
      {/* Subtle scientific dot grid background */}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, opacity: 0.14 }}
      >
        <defs>
          <pattern
            id="grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.2" fill="#94A3B8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Header */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: TOKENS.video.safeMarginY,
          opacity: headerP,
          transform: `translateY(${(1 - headerP) * 12}px)`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: "0.16em",
            color: TOKENS.colors.accentBio,
            marginBottom: 8,
          }}
        >
          <span
            style={{
              width: 24,
              height: 2,
              background: TOKENS.colors.accentBio,
              display: "inline-block",
            }}
          />
          CHAPTER 02 • NUTRIENT RECOVERY
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, letterSpacing: "0.03em" }}>
          ルーメン微生物が生み出す 2 つの栄養経路
        </div>
      </div>

      {/* Main SVG Flow Connectors */}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <linearGradient id="gradEnergy" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id="gradProtein" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#4ADE80" />
          </linearGradient>
        </defs>

        {/* Plant -> Rumen */}
        <line
          x1={430}
          y1={460}
          x2={lerp(430, 610, flowP)}
          y2={460}
          stroke="#4ADE80"
          strokeWidth={3}
          strokeDasharray="8 6"
          opacity={0.85}
        />

        {/* Rumen -> Upper branch (VFA Energy) */}
        <path
          d="M 940 430 C 1030 430, 1040 315, 1135 315"
          fill="none"
          stroke="url(#gradEnergy)"
          strokeWidth={3.5}
          strokeDasharray={320}
          strokeDashoffset={320 * (1 - flowP)}
        />

        {/* Rumen -> Lower branch (Microbial Protein) */}
        <path
          d="M 940 490 C 1030 490, 1040 595, 1135 595"
          fill="none"
          stroke="url(#gradProtein)"
          strokeWidth={3.5}
          strokeDasharray={320}
          strokeDashoffset={320 * (1 - flowP)}
        />
      </svg>

      {/* Node 1: Plant Cellulose */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 382,
          width: 320,
          background: "rgba(10, 18, 30, 0.86)",
          border: "1px solid rgba(74, 222, 128, 0.45)",
          borderTop: "3px solid #4ADE80",
          borderRadius: 12,
          padding: "20px 22px",
          opacity: smoothstep(4, 20, frame),
        }}
      >
        <div style={{ fontSize: 13, color: "#4ADE80", fontWeight: 700 }}>
          INPUT • 採食
        </div>
        <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
          植物繊維（セルロース）
        </div>
        <div
          style={{
            fontSize: 15,
            color: TOKENS.colors.textSecondary,
            marginTop: 6,
            lineHeight: 1.45,
          }}
        >
          草・葉に含まれる多糖類と植物由来の窒素化合物
        </div>
      </div>

      {/* Node 2: Rumen Microbial Factory */}
      <div
        style={{
          position: "absolute",
          left: 610,
          top: 372,
          width: 330,
          background: "rgba(24, 18, 12, 0.88)",
          border: "1px solid rgba(245, 158, 11, 0.55)",
          borderTop: "3px solid #F59E0B",
          borderRadius: 12,
          padding: "22px 24px",
          opacity: smoothstep(10, 26, frame),
          boxShadow: "0 0 40px rgba(245, 158, 11, 0.14)",
        }}
      >
        <div style={{ fontSize: 13, color: "#F59E0B", fontWeight: 700 }}>
          PROCESS • 第一胃（ルーメン）
        </div>
        <div style={{ fontSize: 25, fontWeight: 800, marginTop: 4 }}>
          微生物による発酵・増殖
        </div>
        <div
          style={{
            fontSize: 15,
            color: TOKENS.colors.textSecondary,
            marginTop: 6,
            lineHeight: 1.45,
          }}
        >
          繊維を酵素分解しながら、微生物自身が菌体を増やす
        </div>
      </div>

      {/* Output 1: VFA Energy */}
      <div
        style={{
          position: "absolute",
          left: 1135,
          top: 235,
          width: 670,
          background: "rgba(9, 17, 29, 0.88)",
          border: "1px solid rgba(56, 189, 248, 0.4)",
          borderLeft: "4px solid #38BDF8",
          borderRadius: 12,
          padding: "20px 24px",
          opacity: smoothstep(18, 36, frame),
        }}
      >
        <div style={{ fontSize: 13, color: "#38BDF8", fontWeight: 700 }}>
          PATHWAY 01 • エネルギー源
        </div>
        <div style={{ fontSize: 25, fontWeight: 800, marginTop: 4 }}>
          短鎖脂肪酸（酢酸・プロピオン酸など）
        </div>
        <div
          style={{
            fontSize: 16,
            color: TOKENS.colors.textSecondary,
            marginTop: 6,
          }}
        >
          ルーメン壁から吸収され、体を動かす主要なエネルギー源として利用される
        </div>
      </div>

      {/* Output 2: Microbial Protein (50-80% Amino Acid Hero Bar) */}
      <div
        style={{
          position: "absolute",
          left: 1135,
          top: 475,
          width: 670,
          background: "rgba(8, 21, 19, 0.90)",
          border: "1px solid rgba(74, 222, 128, 0.55)",
          borderLeft: "4px solid #4ADE80",
          borderRadius: 12,
          padding: "22px 24px",
          opacity: smoothstep(22, 42, frame),
          boxShadow: "0 16px 40px rgba(0, 0, 0, 0.45)",
        }}
      >
        <div style={{ fontSize: 13, color: "#4ADE80", fontWeight: 700 }}>
          PATHWAY 02 • 筋肉・乳の材料
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginTop: 4,
          }}
        >
          <div style={{ fontSize: 25, fontWeight: 800 }}>
            微生物タンパク質の消化・吸収
          </div>
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              color: "#4ADE80",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {minPct}–{maxPct}%
          </div>
        </div>
        <div
          style={{
            fontSize: 15,
            color: TOKENS.colors.textSecondary,
            marginTop: 4,
          }}
        >
          ウシが小腸で吸収するアミノ酸のうち、微生物由来が占める割合
        </div>

        {/* Animated range bar */}
        <div
          style={{
            marginTop: 14,
            height: 16,
            background: "rgba(255,255,255,0.08)",
            borderRadius: 999,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${lerp(0, 80, barP)}%`,
              background:
                "linear-gradient(90deg, #16A34A 0%, #4ADE80 65%, #86EFAC 100%)",
              borderRadius: 999,
            }}
          />
          {/* 50% marker */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              bottom: 0,
              width: 2,
              background: "#061018",
            }}
          />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12,
            color: TOKENS.colors.textMuted,
            marginTop: 5,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>0%</span>
          <span>50%</span>
          <span>80%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Scientific Note */}
      <div
        style={{
          position: "absolute",
          right: TOKENS.video.safeMarginX,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(9, 15, 25, 0.78)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "7px 14px",
          fontSize: 13.5,
          color: TOKENS.colors.textSecondary,
        }}
      >
        ※模式図｜反芻動物の栄養生理学知見に基づく概念図（比率は飼料条件により変動）
      </div>
    </div>
  );
};
