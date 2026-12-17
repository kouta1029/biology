import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { createPrng } from "../../core/prng";

/**
 * 生態アーカイブ チャンネル統一サムネイル v2 コンポーネント（1920×1080）
 * - 高輝度被写体＋背面リムライトでスマホ一覧での埋没を防止
 * - 右上「違和感・数値バッジ」＋シャープな赤矢印＋黄色破線リングによる0.3秒視覚フック
 * - 左側一体ブロック：上位フックバッジ＋「なぜ」先頭2行極太ゴシック（白×黄×二重縁取り赤）
 */

export interface DoubleStrokeTextProps {
  text: string;
  fill: string;
  fontSize: number;
  innerStroke?: string;
  innerWidth?: number;
  outerWidth?: number;
}

export const DoubleStrokeSpan: React.FC<DoubleStrokeTextProps> = ({
  text,
  fill,
  fontSize,
  innerStroke = "#FFFFFF",
  innerWidth = 12,
  outerWidth = 28,
}) => (
  <span style={{ position: "relative", display: "inline-block", fontSize, fontWeight: 900 }}>
    <span
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        fontWeight: 900,
        color: "#000000",
        WebkitTextStroke: `${outerWidth}px #000000`,
        paintOrder: "stroke fill",
        filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.95))",
      }}
    >
      {text}
    </span>
    <span
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        fontWeight: 900,
        color: innerStroke,
        WebkitTextStroke: `${innerWidth}px ${innerStroke}`,
        paintOrder: "stroke fill",
      }}
    >
      {text}
    </span>
    <span style={{ position: "relative", fontWeight: 900, color: fill }}>{text}</span>
  </span>
);

export interface ChannelThumbnailV2Props {
  /** studio/public/ 配下の画像パス (例: "media/camo_glassfrog_1.jpg") */
  imageSrc: string;
  /** containRight: 黒背景切り抜き風の右寄せ / cover: 全画面実写＋左暗幕 */
  imageMode?: "containRight" | "cover";
  imageStyle?: React.CSSProperties;
  /** テーマのアクセント色 (例: "#0EA5E9", "#10B981") */
  accentStart?: string;
  accentEnd?: string;
  accentBorder?: string;
  rimGlowPrimary?: string;
  rimGlowSecondary?: string;
  particleColor?: string;
  particleSeed?: number;
  /** 左側の上位フックバッジ (例: "実在する光学迷彩") */
  pillText: string;
  /** 1行目: 白文字（「なぜ」推奨）＋ 蛍光イエロー強調語 */
  line1White: string;
  line1Yellow: string;
  line1WhiteSize?: number;
  line1YellowSize?: number;
  /** 2行目: 白文字（省略可）＋ 二重縁取り赤の最強パンチ語 */
  line2White?: string;
  line2Red: string;
  line2WhiteSize?: number;
  line2RedSize?: number;
  /** 右上フックバッジ */
  calloutTop: string;
  calloutHighlight: string;
  calloutSuffix?: string;
  calloutHighlightSize?: number;
  calloutStyle?: React.CSSProperties;
  /** ターゲットリング中心座標と半径 (1920×1080基準) */
  targetX: number;
  targetY: number;
  targetR?: number;
  /** 曲線赤矢印のSVGパス (例: "M 1575 232 Q 1630 440 1445 588") */
  arrowPath: string;
}

export const ChannelThumbnailV2: React.FC<ChannelThumbnailV2Props> = ({
  imageSrc,
  imageMode = "cover",
  imageStyle,
  accentStart = "#0EA5E9",
  accentEnd = "#0284C7",
  accentBorder = "#BAE6FD",
  rimGlowPrimary = "#38BDF8",
  rimGlowSecondary = "#10B981",
  particleColor = "#BAE6FD",
  particleSeed = 2026,
  pillText,
  line1White,
  line1Yellow,
  line1WhiteSize = 152,
  line1YellowSize = 174,
  line2White = "",
  line2Red,
  line2WhiteSize = 162,
  line2RedSize = 204,
  calloutTop,
  calloutHighlight,
  calloutSuffix = "",
  calloutHighlightSize = 62,
  calloutStyle,
  targetX,
  targetY,
  targetR = 112,
  arrowPath,
}) => {
  const rand = createPrng(particleSeed);
  const motes = Array.from({ length: 42 }, () => ({
    x: rand() * 1920,
    y: rand() * 1080,
    r: 1.8 + rand() * 4.4,
    o: 0.16 + rand() * 0.42,
  }));

  const defaultImgStyle: React.CSSProperties =
    imageMode === "containRight"
      ? {
          position: "absolute",
          right: -130,
          top: -36,
          width: "76%",
          height: "108%",
          objectFit: "contain",
          mixBlendMode: "screen",
          filter: "contrast(1.26) saturate(1.30) brightness(1.18)",
        }
      : {
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "62% 50%",
          filter: "contrast(1.22) saturate(1.18) brightness(1.14)",
        };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#02060D",
        fontFamily: TOKENS.typography.fontSans,
        overflow: "hidden",
      }}
    >
      {/* 1. Base Subject Photo (for cover mode, render before glow overlay; for containRight, after glow) */}
      {imageMode === "cover" && (
        <Img src={staticFile(imageSrc)} style={{ ...defaultImgStyle, ...imageStyle }} />
      )}

      {/* 2. Luminous Rim Glow & Volumetric Beam */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          mixBlendMode: imageMode === "cover" ? "screen" : "normal",
        }}
      >
        <defs>
          <radialGradient id="v2RimGlow" cx="69%" cy="52%" r="46%">
            <stop offset="0%" stopColor={rimGlowPrimary} stopOpacity={imageMode === "cover" ? "0.28" : "0.42"} />
            <stop offset="45%" stopColor={rimGlowSecondary} stopOpacity={imageMode === "cover" ? "0.12" : "0.18"} />
            <stop offset="100%" stopColor="#02060D" stopOpacity="0" />
          </radialGradient>
          <filter id="v2BeamBlur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="40" />
          </filter>
          <linearGradient id="v2Beam" x1="0.86" y1="0" x2="0.40" y2="1">
            <stop offset="0%" stopColor={rimGlowPrimary} stopOpacity="0.32" />
            <stop offset="55%" stopColor={rimGlowSecondary} stopOpacity="0.10" />
            <stop offset="100%" stopColor="#02060D" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#v2RimGlow)" />
        <g filter="url(#v2BeamBlur)">
          <polygon points="1220,-40 1680,-40 1120,1120 620,1120" fill="url(#v2Beam)" />
        </g>
      </svg>

      {imageMode === "containRight" && (
        <Img src={staticFile(imageSrc)} style={{ ...defaultImgStyle, ...imageStyle }} />
      )}

      {/* 3. Seamless Left-Side Scrim (Keeps Right-Side Creature Bright & Vivid) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(96deg, rgba(2,6,13,0.94) 0%, rgba(2,6,13,0.78) 38%, rgba(2,6,13,0.20) 58%, rgba(2,6,13,0) 74%)",
        }}
      />

      {/* 4. Atmospheric Motes + Visual Hook (Target Ring & Sleek Red Arrow) */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <defs>
          <filter id="v2HookGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker
            id="v2RedArrowHead"
            markerWidth="6"
            markerHeight="6"
            refX="4.8"
            refY="3"
            orient="auto"
          >
            <path d="M0,0.4 L5.4,3 L0,5.6 L1.3,3 Z" fill="#FF2B2B" />
          </marker>
        </defs>

        {motes.map((m, idx) => (
          <circle key={idx} cx={m.x} cy={m.y} r={m.r} fill={particleColor} opacity={m.o} />
        ))}

        <circle
          cx={targetX}
          cy={targetY}
          r={targetR}
          fill="rgba(56, 189, 248, 0.06)"
          stroke="#FFE600"
          strokeWidth="6"
          strokeDasharray="18 10"
          filter="url(#v2HookGlow)"
        />
        <circle cx={targetX} cy={targetY} r="10" fill="#FF2B2B" stroke="#FFFFFF" strokeWidth="3" />

        <path
          d={arrowPath}
          fill="none"
          stroke="#000000"
          strokeWidth="20"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d={arrowPath}
          fill="none"
          stroke="#FF2B2B"
          strokeWidth="11"
          strokeLinecap="round"
          markerEnd="url(#v2RedArrowHead)"
          filter="url(#v2HookGlow)"
        />
      </svg>

      {/* 5. Top-Right Visual Hook Callout Badge */}
      <div
        style={{
          position: "absolute",
          right: 64,
          top: 60,
          background: "linear-gradient(135deg, rgba(15, 23, 42, 0.94), rgba(30, 10, 15, 0.92))",
          border: "4px solid #FF2B2B",
          borderRadius: 18,
          padding: "16px 30px",
          boxShadow: "0 14px 36px rgba(0, 0, 0, 0.88), 0 0 28px rgba(255, 43, 43, 0.35)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          lineHeight: 1.14,
          ...calloutStyle,
        }}
      >
        <div
          style={{
            fontSize: 34,
            fontWeight: 900,
            color: "#FFFFFF",
            letterSpacing: "0.06em",
          }}
        >
          {calloutTop}
        </div>
        <div
          style={{
            fontSize: calloutHighlightSize,
            fontWeight: 900,
            color: "#FFE600",
            letterSpacing: "0.02em",
            textShadow: "0 4px 12px rgba(0,0,0,0.92)",
          }}
        >
          {calloutHighlight}
          {calloutSuffix && (
            <span style={{ fontSize: Math.round(calloutHighlightSize * 0.7), color: "#FFFFFF" }}>
              {calloutSuffix}
            </span>
          )}
        </div>
      </div>

      {/* 6. Left Cohesive Typography Lockup */}
      <div
        style={{
          position: "absolute",
          left: 64,
          bottom: 84,
          display: "flex",
          flexDirection: "column",
          gap: 34,
          alignItems: "flex-start",
        }}
      >
        {/* Top Readable Hook Pill */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            background: `linear-gradient(90deg, ${accentStart} 0%, ${accentEnd} 100%)`,
            border: `3px solid ${accentBorder}`,
            borderRadius: 14,
            padding: "14px 34px",
            boxShadow: `0 10px 30px rgba(0, 0, 0, 0.88), 0 0 26px ${accentStart}70`,
          }}
        >
          <span
            style={{
              fontSize: 46,
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: "0.08em",
              textShadow: "0 3px 8px rgba(0,0,0,0.7)",
            }}
          >
            {pillText}
          </span>
        </div>

        {/* Main 2-Line Copy */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ lineHeight: 1.05, letterSpacing: "0.01em", whiteSpace: "nowrap" }}>
            <span
              style={{
                fontSize: line1WhiteSize,
                fontWeight: 900,
                color: "#FFFFFF",
                WebkitTextStroke: "16px #000000",
                paintOrder: "stroke fill",
                textShadow: "0 12px 28px rgba(0,0,0,0.98)",
              }}
            >
              {line1White}
            </span>
            <span
              style={{
                fontSize: line1YellowSize,
                fontWeight: 900,
                color: "#FFE600",
                WebkitTextStroke: "18px #000000",
                paintOrder: "stroke fill",
                textShadow: "0 12px 28px rgba(0,0,0,0.98)",
              }}
            >
              {line1Yellow}
            </span>
          </div>

          <div
            style={{
              lineHeight: 1.02,
              letterSpacing: "-0.01em",
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "baseline",
            }}
          >
            {line2White && (
              <span
                style={{
                  fontSize: line2WhiteSize,
                  fontWeight: 900,
                  color: "#FFFFFF",
                  WebkitTextStroke: "16px #000000",
                  paintOrder: "stroke fill",
                  textShadow: "0 12px 28px rgba(0,0,0,0.98)",
                }}
              >
                {line2White}
              </span>
            )}
            <DoubleStrokeSpan
              text={line2Red}
              fill="#FF1E1E"
              fontSize={line2RedSize}
              innerStroke="#FFFFFF"
              innerWidth={12}
              outerWidth={28}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
