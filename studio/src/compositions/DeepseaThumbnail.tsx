import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 生態アーカイブ v3 ゾワッと系サムネイル（第2作：深海魚 / デメニギス透明頭蓋版）
 * - 透明なゼリー頭蓋の中に異質な眼球が丸見えのデメニギス実写＋2倍拡大ルーペ＋赤矢印「頭の中が丸見え」
 */
export const DeepseaThumbnailComposition: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#01060E",
      fontFamily: TOKENS.typography.fontSans,
      overflow: "hidden",
    }}
  >
    {/* 1. Real Barreleye Fish (Flipped horizontally so transparent jelly head sits prominently on right) */}
    <Img
      src={staticFile("media/real_barreleye.jpg")}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: "52% 48%",
        transform: "scaleX(-1) scale(1.24) translateX(-10%)",
        filter: "contrast(1.26) saturate(0.92) brightness(0.92) hue-rotate(-8deg)",
      }}
    />

    {/* 2. Deep-Ocean Abyssal Blue Scrim on Left + Subtle Cool Wash */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(96deg, rgba(1,6,14,0.96) 0%, rgba(1,6,14,0.88) 40%, rgba(2,18,38,0.28) 58%, rgba(2,18,38,0.12) 78%, rgba(1,6,14,0.42) 100%)",
      }}
    />

    {/* 3. Target Ring + Curved Red Arrow pointing to Transparent Jelly Skull */}
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <defs>
        <filter id="dGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <marker id="dArrow" markerWidth="6" markerHeight="6" refX="4.8" refY="3" orient="auto">
          <path d="M0,0.4 L5.4,3 L0,5.6 L1.3,3 Z" fill="#FF2B2B" />
        </marker>
      </defs>

      {/* Yellow Dashed Ring around the Transparent Skull Dome */}
      <circle
        cx="1570"
        cy="475"
        r="128"
        fill="rgba(56, 189, 248, 0.06)"
        stroke="#FFE600"
        strokeWidth="6"
        strokeDasharray="16 10"
        filter="url(#dGlow)"
      />

      {/* Red Arrow curving from Loupe -> Transparent Head */}
      <path
        d="M 1290 250 Q 1450 220 1515 345"
        fill="none"
        stroke="#000000"
        strokeWidth="22"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path
        d="M 1290 250 Q 1450 220 1515 345"
        fill="none"
        stroke="#FF2B2B"
        strokeWidth="12"
        strokeLinecap="round"
        markerEnd="url(#dArrow)"
        filter="url(#dGlow)"
      />
    </svg>

    {/* 4. Upper-Center-Right Visceral 2x Zoom Loupe of the Transparent Skull */}
    <div
      style={{
        position: "absolute",
        left: 960,
        top: 38,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          width: 300,
          height: 300,
          borderRadius: "50%",
          overflow: "hidden",
          border: "7px solid #FF2B2B",
          boxShadow: "0 18px 46px rgba(0,0,0,0.92), 0 0 36px rgba(255,43,43,0.55)",
          position: "relative",
        }}
      >
        <Img
          src={staticFile("media/real_barreleye.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "22% 42%",
            transform: "scaleX(-1) scale(2.8) translate(16%, 4%)",
            filter: "contrast(1.32) saturate(1.10) brightness(1.08)",
          }}
        />
      </div>
      <div
        style={{
          background: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
          border: "3px solid #FFFFFF",
          borderRadius: 12,
          padding: "8px 24px",
          fontSize: 36,
          fontWeight: 900,
          color: "#FFE600",
          whiteSpace: "nowrap",
          boxShadow: "0 10px 26px rgba(0,0,0,0.9)",
        }}
      >
        頭の中が丸見え
      </div>
    </div>

    {/* 5. Left Cohesive Typography Lockup (Channel v2 Unified Style) */}
    <div
      style={{
        position: "absolute",
        left: 64,
        bottom: 84,
        display: "flex",
        flexDirection: "column",
        gap: 32,
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          background: "linear-gradient(90deg, #0EA5E9 0%, #0369A1 100%)",
          border: "3px solid #BAE6FD",
          borderRadius: 14,
          padding: "14px 34px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.88), 0 0 26px rgba(14,165,233,0.45)",
        }}
      >
        <span style={{ fontSize: 44, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.08em" }}>
          水深8,200mの異形
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ lineHeight: 1.05, whiteSpace: "nowrap" }}>
          <span
            style={{
              fontSize: 132,
              fontWeight: 900,
              color: "#FFFFFF",
              WebkitTextStroke: "16px #000000",
              paintOrder: "stroke fill",
              textShadow: "0 12px 28px rgba(0,0,0,0.98)",
            }}
          >
            なぜ
          </span>
          <span
            style={{
              fontSize: 144,
              fontWeight: 900,
              color: "#FFE600",
              WebkitTextStroke: "18px #000000",
              paintOrder: "stroke fill",
              textShadow: "0 12px 28px rgba(0,0,0,0.98)",
            }}
          >
            1,000気圧で
          </span>
        </div>

        <div style={{ lineHeight: 1.02, whiteSpace: "nowrap", display: "flex", alignItems: "baseline" }}>
          <DoubleStrokeSpan
            text="潰れない？"
            fill="#FF1E1E"
            fontSize={196}
            innerStroke="#FFFFFF"
            innerWidth={12}
            outerWidth={28}
          />
        </div>
      </div>
    </div>
  </AbsoluteFill>
);
