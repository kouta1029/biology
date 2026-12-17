import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 生態アーカイブ v3 ゾワッと拡大ルーペ型サムネイル（第6作：極限生命 / ハダカデバネズミ）
 * - 黒背景スタジオ実写のハダカデバネズミ（imm_molerat_2.jpg、右下透かしは拡大クロップで完全フレーム外）
 * - 赤枠2倍円形拡大ルーペ＋黄色破線リング＋シャープな赤矢印で異形のシワ＆門歯を強調
 * - 左側：上位フックバッジ＋「なぜ」先頭の2行極太ゴシック（尺表記なし・専門用語なし）
 */
export const ImmortalThumbnailComposition: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#02050A",
      fontFamily: TOKENS.typography.fontSans,
      overflow: "hidden",
    }}
  >
    {/* 1. Jet-black Studio Naked Mole-Rat Photo (framed on creepy head & protruding incisors, bottom-right watermark cropped off) */}
    <Img
      src={staticFile("media/imm_molerat_2.jpg")}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: "78% 42%",
        transform: "scale(1.16) translate(2%, 12%)",
        filter: "contrast(1.22) saturate(1.16) brightness(1.04)",
      }}
    />

    {/* 2. Seamless Left Dark Gradient Scrim (keeps right subject crisp & glowing) */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(96deg, rgba(2,5,10,0.97) 0%, rgba(2,5,10,0.88) 38%, rgba(2,5,10,0.22) 56%, rgba(2,5,10,0.04) 76%, rgba(2,5,10,0.30) 100%)",
      }}
    />

    {/* 3. Target Ring + Curved Red Arrow from 2x Zoom Loupe -> Mole-Rat Wrinkled Head & Incisors */}
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <defs>
        <filter id="immGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <marker id="immArrow" markerWidth="6" markerHeight="6" refX="4.8" refY="3" orient="auto">
          <path d="M0,0.4 L5.4,3 L0,5.6 L1.3,3 Z" fill="#FF2B2B" />
        </marker>
      </defs>

      {/* Yellow Dashed Target Ring on the Naked Mole-Rat Head, Tiny Eye & Incisors */}
      <circle
        cx="1620"
        cy="615"
        r="142"
        fill="rgba(255, 230, 0, 0.05)"
        stroke="#FFE600"
        strokeWidth="6"
        strokeDasharray="16 10"
        filter="url(#immGlow)"
      />

      {/* Red Arrow curving from Top-Right Loupe -> Target Ring */}
      <path
        d="M 1500 420 Q 1475 520 1515 565"
        fill="none"
        stroke="#000000"
        strokeWidth="22"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d="M 1500 420 Q 1475 520 1515 565"
        fill="none"
        stroke="#FF2B2B"
        strokeWidth="12"
        strokeLinecap="round"
        markerEnd="url(#immArrow)"
        filter="url(#immGlow)"
      />
    </svg>

    {/* 4. Top-Right Visceral 2x Zoom Loupe of Wrinkled Head, Tiny Eye & Buck Teeth */}
    <div
      style={{
        position: "absolute",
        right: 220,
        top: 32,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          width: 316,
          height: 316,
          borderRadius: "50%",
          overflow: "hidden",
          border: "7px solid #FF2B2B",
          boxShadow: "0 18px 46px rgba(0,0,0,0.92), 0 0 38px rgba(255,43,43,0.58)",
          position: "relative",
        }}
      >
        <Img
          src={staticFile("media/imm_molerat_2.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "96% 45%",
            transform: "scale(2.6) translate(-18%, 2%)",
            filter: "contrast(1.28) saturate(1.22) brightness(1.08)",
          }}
        />
      </div>
      <div
        style={{
          background: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
          border: "3px solid #FFFFFF",
          borderRadius: 12,
          padding: "8px 22px",
          fontSize: 33,
          fontWeight: 900,
          color: "#FFE600",
          whiteSpace: "nowrap",
          boxShadow: "0 10px 26px rgba(0,0,0,0.92)",
        }}
      >
        老化ゼロ・ガンにならない
      </div>
    </div>

    {/* 5. Left Cohesive Typography Lockup (Channel v3 Unified Style) */}
    <div
      style={{
        position: "absolute",
        left: 64,
        bottom: 84,
        display: "flex",
        flexDirection: "column",
        gap: 30,
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          background: "linear-gradient(90deg, #0284C7 0%, #0369A1 100%)",
          border: "3px solid #7DD3FC",
          borderRadius: 14,
          padding: "14px 34px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.88), 0 0 26px rgba(56,189,248,0.45)",
        }}
      >
        <span style={{ fontSize: 44, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.08em" }}>
          死を超越した生命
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
              fontSize: 158,
              fontWeight: 900,
              color: "#FFE600",
              WebkitTextStroke: "18px #000000",
              paintOrder: "stroke fill",
              textShadow: "0 12px 28px rgba(0,0,0,0.98)",
            }}
          >
            寿命を
          </span>
        </div>

        <div style={{ lineHeight: 1.02, whiteSpace: "nowrap", display: "flex", alignItems: "baseline" }}>
          <DoubleStrokeSpan
            text="止められる？"
            fill="#FF1E1E"
            fontSize={186}
            innerStroke="#FFFFFF"
            innerWidth={12}
            outerWidth={28}
          />
        </div>
      </div>
    </div>
  </AbsoluteFill>
);
