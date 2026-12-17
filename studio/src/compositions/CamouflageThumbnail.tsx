import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { createPrng } from "../core/prng";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 生態アーカイブ v3 対比サムネイル（第4作：光学迷彩 / カメレオン通常・迷彩時 vs 変色時 対比版）
 * - 右カラム上下に「迷彩時（緑の葉に同化）」vs「変色時（鮮烈な赤オレンジへ激変）」を対比配置
 * - 中央を「▼ わずか数秒で激変」バッジで直結し、0.3秒で変色の衝撃を伝達
 */
export const CamouflageThumbnailComposition: React.FC = () => {
  const rand = createPrng(4040);
  const motes = Array.from({ length: 36 }, () => ({
    x: rand() * 1920,
    y: rand() * 1080,
    r: 1.6 + rand() * 3.8,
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
      {/* 1. Ambient Optical Glow behind Right Comparison Column */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <defs>
          <radialGradient id="camoTopGlow" cx="78%" cy="28%" r="34%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#02060D" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="camoBotGlow" cx="78%" cy="76%" r="34%">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#02060D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#camoTopGlow)" />
        <rect width="1920" height="1080" fill="url(#camoBotGlow)" />
        {motes.map((m, idx) => (
          <circle key={idx} cx={m.x} cy={m.y} r={m.r} fill="#BAE6FD" opacity={m.o} />
        ))}
      </svg>

      {/* 2. Right Comparison Column: Camouflage State (TOP) vs Color-Shift State (BOTTOM) */}
      <div
        style={{
          position: "absolute",
          right: 56,
          top: 48,
          bottom: 48,
          width: 780,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          zIndex: 10,
        }}
      >
        {/* TOP: Camouflage / Normal Green Blending into Foliage */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 454,
            borderRadius: 24,
            overflow: "hidden",
            border: "4px solid rgba(16, 185, 129, 0.9)",
            boxShadow: "0 18px 46px rgba(0,0,0,0.92), 0 0 30px rgba(16,185,129,0.28)",
          }}
        >
          <Img
            src={staticFile("media/camo_chameleon_green.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "52% 48%",
              transform: "scale(1.08)",
              filter: "contrast(1.12) saturate(1.05) brightness(0.96)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 22,
              top: 20,
              background: "rgba(2, 6, 15, 0.88)",
              border: "2.5px solid #10B981",
              borderRadius: 12,
              padding: "8px 24px",
              fontSize: 38,
              fontWeight: 900,
              color: "#6EE7B7",
              letterSpacing: "0.06em",
              boxShadow: "0 6px 20px rgba(0,0,0,0.85)",
            }}
          >
            迷彩時（葉に同化）
          </div>
        </div>

        {/* BOTTOM: Vivid Red-Orange Color-Shift State */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 454,
            borderRadius: 24,
            overflow: "hidden",
            border: "4px solid rgba(249, 115, 22, 0.92)",
            boxShadow: "0 18px 46px rgba(0,0,0,0.92), 0 0 30px rgba(249,115,22,0.34)",
          }}
        >
          <Img
            src={staticFile("media/camo_chameleon_red.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "48% 48%",
              transform: "scale(1.08)",
              filter: "contrast(1.20) saturate(1.36) brightness(1.08)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 22,
              bottom: 20,
              background: "rgba(2, 6, 15, 0.88)",
              border: "2.5px solid #F97316",
              borderRadius: 12,
              padding: "8px 24px",
              fontSize: 38,
              fontWeight: 900,
              color: "#FFE600",
              letterSpacing: "0.06em",
              boxShadow: "0 6px 20px rgba(0,0,0,0.85)",
            }}
          >
            通常・変色時
          </div>
        </div>
      </div>

      {/* 3. Center-Right Connecting Hook Badge */}
      <div
        style={{
          position: "absolute",
          right: 175,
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
          gap: 12,
        }}
      >
        <span style={{ fontSize: 36, fontWeight: 900, color: "#FFE600", lineHeight: 1 }}>▼</span>
        <span
          style={{
            fontSize: 40,
            fontWeight: 900,
            color: "#FFFFFF",
            letterSpacing: "0.06em",
            whiteSpace: "nowrap",
            textShadow: "0 3px 10px rgba(0,0,0,0.8)",
          }}
        >
          一瞬で色と姿を操作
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
          <span style={{ fontSize: 44, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.08em" }}>
            実在する光学迷彩
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ lineHeight: 1.05, whiteSpace: "nowrap" }}>
            <span
              style={{
                fontSize: 148,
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
                fontSize: 168,
                fontWeight: 900,
                color: "#FFE600",
                WebkitTextStroke: "18px #000000",
                paintOrder: "stroke fill",
                textShadow: "0 12px 28px rgba(0,0,0,0.98)",
              }}
            >
              一瞬で
            </span>
          </div>

          <div style={{ lineHeight: 1.02, whiteSpace: "nowrap", display: "flex", alignItems: "baseline" }}>
            <span
              style={{
                fontSize: 154,
                fontWeight: 900,
                color: "#FFFFFF",
                WebkitTextStroke: "16px #000000",
                paintOrder: "stroke fill",
                textShadow: "0 12px 28px rgba(0,0,0,0.98)",
              }}
            >
              姿を
            </span>
            <DoubleStrokeSpan
              text="消せる？"
              fill="#FF1E1E"
              fontSize={196}
              innerStroke="#FFFFFF"
              innerWidth={12}
              outerWidth={28}
            />
          </div>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            background: "rgba(15, 23, 42, 0.88)",
            border: "2px solid rgba(148, 163, 184, 0.4)",
            borderLeft: "6px solid #FFE600",
            borderRadius: 12,
            padding: "14px 28px",
          }}
        >
          <span style={{ fontSize: 34, fontWeight: 900, color: "#E2E8F0", letterSpacing: "0.04em" }}>
            絵の具ではなく<span style={{ color: "#FFE600", marginLeft: 8 }}>「ナノ結晶」</span>で変色
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
