import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { createPrng } from "../core/prng";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 生態アーカイブ v2統一サムネイル（第5作：収斂進化 / タコの目 vs 人間の目 対比版 / 1920×1080）
 * コアメッセージ：「まったく別の生き物（赤の他人）なのに、なぜ同じ姿・同じ構造になるのか？」を0.3秒で直感伝達
 */
export const ConvergentThumbnailComposition: React.FC = () => {
  const rand = createPrng(5050);
  const motes = Array.from({ length: 40 }, () => ({
    x: rand() * 1920,
    y: rand() * 1080,
    r: 1.6 + rand() * 4.0,
    o: 0.14 + rand() * 0.36,
  }));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#02060D",
        fontFamily: TOKENS.typography.fontSans,
        overflow: "hidden",
      }}
    >
      {/* 1. Ambient Optical Glow behind Right Eye Comparison Column */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <defs>
          <radialGradient id="eyeTopGlow" cx="78%" cy="28%" r="34%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#02060D" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="eyeBotGlow" cx="78%" cy="76%" r="34%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#02060D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#eyeTopGlow)" />
        <rect width="1920" height="1080" fill="url(#eyeBotGlow)" />
        {motes.map((m, idx) => (
          <circle key={idx} cx={m.x} cy={m.y} r={m.r} fill="#BAE6FD" opacity={m.o} />
        ))}
      </svg>

      {/* 2. Right Comparison Column: Octopus Eye (TOP) vs Human Eye (BOTTOM) */}
      <div
        style={{
          position: "absolute",
          right: 56,
          top: 48,
          bottom: 48,
          width: 760,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          zIndex: 10,
        }}
      >
        {/* TOP: Octopus Eye Macro */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 454,
            borderRadius: 24,
            overflow: "hidden",
            border: "4px solid rgba(245, 158, 11, 0.85)",
            boxShadow: "0 18px 46px rgba(0,0,0,0.92), 0 0 32px rgba(245,158,11,0.28)",
          }}
        >
          <Img
            src={staticFile("media/conv_octopus_eye_1.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "52% 48%",
              transform: "scale(1.22)",
              filter: "contrast(1.22) saturate(1.26) brightness(1.12)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 22,
              top: 20,
              background: "rgba(2, 6, 15, 0.88)",
              border: "2.5px solid #F59E0B",
              borderRadius: 12,
              padding: "8px 24px",
              fontSize: 40,
              fontWeight: 900,
              color: "#FFE600",
              letterSpacing: "0.06em",
              boxShadow: "0 6px 20px rgba(0,0,0,0.85)",
            }}
          >
            タコの目
          </div>
        </div>

        {/* BOTTOM: Human Eye Macro */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 454,
            borderRadius: 24,
            overflow: "hidden",
            border: "4px solid rgba(56, 189, 248, 0.85)",
            boxShadow: "0 18px 46px rgba(0,0,0,0.92), 0 0 32px rgba(56,189,248,0.28)",
          }}
        >
          <Img
            src={staticFile("media/conv_human_eye_1.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 50%",
              transform: "scale(1.14)",
              filter: "contrast(1.22) saturate(1.28) brightness(1.14)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 22,
              bottom: 20,
              background: "rgba(2, 6, 15, 0.88)",
              border: "2.5px solid #38BDF8",
              borderRadius: 12,
              padding: "8px 24px",
              fontSize: 40,
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: "0.06em",
              boxShadow: "0 6px 20px rgba(0,0,0,0.85)",
            }}
          >
            人間の目
          </div>
        </div>
      </div>

      {/* 3. Center-Right Connecting Hook Badge ("＝ 構造が完全一致") */}
      <div
        style={{
          position: "absolute",
          right: 176,
          top: "50%",
          transform: "translateY(-50%)",
          background: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
          border: "4px solid #FFFFFF",
          borderRadius: 18,
          padding: "14px 36px",
          boxShadow: "0 14px 40px rgba(0,0,0,0.95), 0 0 34px rgba(255,43,43,0.65)",
          zIndex: 25,
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <span style={{ fontSize: 46, fontWeight: 900, color: "#FFE600", lineHeight: 1 }}>＝</span>
        <span
          style={{
            fontSize: 42,
            fontWeight: 900,
            color: "#FFFFFF",
            letterSpacing: "0.06em",
            whiteSpace: "nowrap",
            textShadow: "0 3px 10px rgba(0,0,0,0.8)",
          }}
        >
          構造が完全一致
        </span>
      </div>

      {/* 4. Left Cohesive Typography Lockup (Channel v2 Unified Style) */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 0,
          bottom: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          gap: 36,
          zIndex: 20,
        }}
      >
        {/* Top Readable Hook Pill */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            background: "linear-gradient(90deg, #0EA5E9 0%, #0284C7 100%)",
            border: "3px solid #BAE6FD",
            borderRadius: 14,
            padding: "14px 34px",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.88), 0 0 26px rgba(14, 165, 233, 0.45)",
          }}
        >
          <span
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: "0.08em",
              textShadow: "0 3px 8px rgba(0,0,0,0.7)",
            }}
          >
            進化の不思議な法則
          </span>
        </div>

        {/* Main 2-Line Copy: 「なぜ」先頭・動画の本質を直球で言語化 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ lineHeight: 1.05, letterSpacing: "0.01em", whiteSpace: "nowrap" }}>
            <span
              style={{
                fontSize: 132,
                fontWeight: 900,
                color: "#FFFFFF",
                WebkitTextStroke: "15px #000000",
                paintOrder: "stroke fill",
                textShadow: "0 12px 28px rgba(0,0,0,0.98)",
              }}
            >
              なぜ
            </span>
            <span
              style={{
                fontSize: 142,
                fontWeight: 900,
                color: "#FFE600",
                WebkitTextStroke: "16px #000000",
                paintOrder: "stroke fill",
                textShadow: "0 12px 28px rgba(0,0,0,0.98)",
              }}
            >
              赤の他人が
            </span>
          </div>

          <div
            style={{
              lineHeight: 1.04,
              letterSpacing: "-0.01em",
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "baseline",
            }}
          >
            <DoubleStrokeSpan
              text="同じ姿"
              fill="#FF1E1E"
              fontSize={174}
              innerStroke="#FFFFFF"
              innerWidth={12}
              outerWidth={26}
            />
            <span
              style={{
                fontSize: 118,
                fontWeight: 900,
                color: "#FFFFFF",
                WebkitTextStroke: "14px #000000",
                paintOrder: "stroke fill",
                textShadow: "0 12px 28px rgba(0,0,0,0.98)",
                marginLeft: 6,
              }}
            >
              になる？
            </span>
          </div>
        </div>

        {/* Concise Bottom Sub-Proof (5億年前に分岐) */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            background: "rgba(15, 23, 42, 0.88)",
            border: "2px solid rgba(148, 163, 184, 0.4)",
            borderLeft: "6px solid #FFE600",
            borderRadius: 12,
            padding: "14px 28px",
          }}
        >
          <span style={{ fontSize: 36, fontWeight: 900, color: "#E2E8F0", letterSpacing: "0.04em" }}>
            5億年前に分岐した
            <span style={{ color: "#FFE600", marginLeft: 8 }}>タコと人間</span>
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
