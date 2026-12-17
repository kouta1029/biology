import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 生態アーカイブ v3 ゾワッと系サムネイル（第3作：寄生生物 / ロイコクロリディウム拡大版）
 * - カタツムリの目が異常膨張した超マクロ実写＋2倍拡大ルーペ＋赤矢印「中身は全部『寄生虫』」
 */
export const ParasiteThumbnailComposition: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#02060B",
      fontFamily: TOKENS.typography.fontSans,
      overflow: "hidden",
    }}
  >
    {/* 1. Swollen Eyestalk Snail Macro shifted right */}
    <Img
      src={staticFile("media/real_leucochloridium.jpg")}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: "36% 64%",
        transform: "scale(1.36) translateX(12%)",
        filter: "contrast(1.24) saturate(1.26) brightness(0.96)",
      }}
    />

    {/* 2. Left Dark Gradient Scrim (keeps right swollen eyestalk ultra-vivid) */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(96deg, rgba(2,6,11,0.96) 0%, rgba(2,6,11,0.86) 38%, rgba(2,6,11,0.22) 56%, rgba(2,6,11,0.05) 75%, rgba(2,6,11,0.34) 100%)",
      }}
    />

    {/* 3. Target Ring + Curved Red Arrow from 2x Zoom Loupe -> Swollen Parasitic Eyestalk */}
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <defs>
        <filter id="pGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <marker id="pArrow" markerWidth="6" markerHeight="6" refX="4.8" refY="3" orient="auto">
          <path d="M0,0.4 L5.4,3 L0,5.6 L1.3,3 Z" fill="#FF2B2B" />
        </marker>
      </defs>

      {/* Yellow Dashed Target Ring on the swollen striped parasitic eyestalk */}
      <circle
        cx="1485"
        cy="915"
        r="122"
        fill="rgba(255, 230, 0, 0.05)"
        stroke="#FFE600"
        strokeWidth="6"
        strokeDasharray="16 10"
        filter="url(#pGlow)"
      />

      {/* Red Arrow curving from Loupe -> Target Ring */}
      <path
        d="M 1665 445 Q 1720 675 1615 835"
        fill="none"
        stroke="#000000"
        strokeWidth="22"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path
        d="M 1665 445 Q 1720 675 1615 835"
        fill="none"
        stroke="#FF2B2B"
        strokeWidth="12"
        strokeLinecap="round"
        markerEnd="url(#pArrow)"
        filter="url(#pGlow)"
      />
    </svg>

    {/* 4. Top-Right Visceral 2x Zoom Loupe of the Pulsating Parasite Eyestalk */}
    <div
      style={{
        position: "absolute",
        right: 68,
        top: 42,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          width: 310,
          height: 310,
          borderRadius: "50%",
          overflow: "hidden",
          border: "7px solid #FF2B2B",
          boxShadow: "0 18px 46px rgba(0,0,0,0.92), 0 0 36px rgba(255,43,43,0.55)",
          position: "relative",
        }}
      >
        <Img
          src={staticFile("media/real_leucochloridium.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "58% 82%",
            transform: "scale(3.4) translate(-9%, -27%)",
            filter: "contrast(1.32) saturate(1.38) brightness(1.06)",
          }}
        />
      </div>
      <div
        style={{
          background: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
          border: "3px solid #FFFFFF",
          borderRadius: 12,
          padding: "8px 22px",
          fontSize: 34,
          fontWeight: 900,
          color: "#FFE600",
          whiteSpace: "nowrap",
          boxShadow: "0 10px 26px rgba(0,0,0,0.9)",
        }}
      >
        中身は全部「寄生虫」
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
          background: "linear-gradient(90deg, #10B981 0%, #047857 100%)",
          border: "3px solid #A7F3D0",
          borderRadius: 14,
          padding: "14px 34px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.88), 0 0 26px rgba(16,185,129,0.45)",
        }}
      >
        <span style={{ fontSize: 44, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.08em" }}>
          実在する寄生操縦
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ lineHeight: 1.05, whiteSpace: "nowrap" }}>
          <span
            style={{
              fontSize: 138,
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
              fontSize: 156,
              fontWeight: 900,
              color: "#FFE600",
              WebkitTextStroke: "18px #000000",
              paintOrder: "stroke fill",
              textShadow: "0 12px 28px rgba(0,0,0,0.98)",
            }}
          >
            脳に触れず
          </span>
        </div>

        <div style={{ lineHeight: 1.02, whiteSpace: "nowrap", display: "flex", alignItems: "baseline" }}>
          <span
            style={{
              fontSize: 162,
              fontWeight: 900,
              color: "#FFFFFF",
              WebkitTextStroke: "16px #000000",
              paintOrder: "stroke fill",
              textShadow: "0 12px 28px rgba(0,0,0,0.98)",
            }}
          >
            体を
          </span>
          <DoubleStrokeSpan
            text="操れる？"
            fill="#FF1E1E"
            fontSize={202}
            innerStroke="#FFFFFF"
            innerWidth={12}
            outerWidth={28}
          />
        </div>
      </div>
    </div>
  </AbsoluteFill>
);
