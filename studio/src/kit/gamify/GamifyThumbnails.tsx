import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { DoubleStrokeSpan } from "../common/ChannelThumbnailV2";
import { TIER_COLORS, TierRank } from "./BioStatusHud";

export type ThumbnailVariant = "hook" | "tier" | "stat";

export interface GamifyThumbnailProps {
  variant: ThumbnailVariant;
  heroPhotoSrc: string;
  heroObjectPosition?: string;
  badgeText: string; // 上位フックバッジ（例: "地球環境メタ解説"）
  line1White: string; // 例: "なぜ"
  line1Yellow: string; // 例: "最強のタコは"
  line2Red: string; // 例: "寿命2年？"（全体で12〜15文字以内厳守）
  // Tier variant props
  tierRank?: TierRank;
  tierCaption?: string; // 例: "Sランクの致命的弱点"
  // Stat variant props
  statRows?: { label: string; value: number; color: string }[]; // 最大3行
}

/**
 * 5. GamifyThumbnails: YouTube公式「テストと比較（A/Bテスト）」用3案ジェネレーター
 * - variant="hook": 初見視聴者向け（直感的な衝撃・疑問フック）
 * - variant="tier": Tier表・格付け訴求型（S/Fランク視覚バッジ）
 * - variant="stat": 数値・RPGステータス対比型（極端な能力値ギャップ）
 */
export const GamifyThumbnailTemplate: React.FC<GamifyThumbnailProps> = ({
  variant,
  heroPhotoSrc,
  heroObjectPosition = "62% 45%",
  badgeText,
  line1White,
  line1Yellow,
  line2Red,
  tierRank = "S",
  tierCaption = "環境破壊ビルド",
  statRows = [
    { label: "知能", value: 99, color: "#FFE600" },
    { label: "擬態", value: 98, color: "#38BDF8" },
    { label: "寿命", value: 8, color: "#FF3B30" },
  ],
}) => {
  const rc = TIER_COLORS[tierRank];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#02050B",
        fontFamily: TOKENS.typography.fontSans,
        overflow: "hidden",
      }}
    >
      {/* Layer 1 & 2: Full-Bleed High-Contrast Hero Subject shifted right */}
      <Img
        src={staticFile(heroPhotoSrc)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: heroObjectPosition,
          transform: "scale(1.16) translateX(8%)",
          filter: "contrast(1.24) saturate(1.22) brightness(1.02)",
        }}
      />

      {/* Seamless Dark Scrim (7:1+ contrast for left typography) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(96deg, rgba(2,5,11,0.97) 0%, rgba(2,5,11,0.88) 38%, rgba(2,5,11,0.22) 56%, rgba(2,5,11,0.06) 76%, rgba(2,5,11,0.34) 100%)",
        }}
      />

      {/* Variant-Specific Right-Top Gamification Visual Hook */}
      {variant === "tier" && (
        <div
          style={{
            position: "absolute",
            right: 54,
            top: 44,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            style={{
              width: 240,
              height: 240,
              borderRadius: 28,
              background: rc.bg,
              border: `8px solid ${rc.border}`,
              boxShadow: `0 20px 50px rgba(0,0,0,0.92), 0 0 44px ${rc.glow}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span style={{ fontSize: 34, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.14em" }}>TIER</span>
            <span style={{ fontSize: 156, fontWeight: 900, color: rc.text, lineHeight: 0.9 }}>{tierRank}</span>
          </div>
          <div
            style={{
              background: "rgba(2, 6, 14, 0.92)",
              border: `3px solid ${rc.border}`,
              borderRadius: 12,
              padding: "8px 22px",
              fontSize: 32,
              fontWeight: 900,
              color: "#FFE600",
              whiteSpace: "nowrap",
            }}
          >
            {tierCaption}
          </div>
        </div>
      )}

      {variant === "stat" && (
        <div
          style={{
            position: "absolute",
            right: 48,
            top: 48,
            width: 470,
            background: "rgba(3, 7, 18, 0.92)",
            border: "4px solid #38BDF8",
            borderRadius: 20,
            padding: "22px 26px",
            boxShadow: "0 20px 48px rgba(0,0,0,0.92), 0 0 36px rgba(56,189,248,0.45)",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 900, color: "#7DD3FC", letterSpacing: "0.14em" }}>
            STATUS ANALYSIS
          </div>
          {statRows.slice(0, 3).map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ width: 112, fontSize: 28, fontWeight: 900, color: "#FFFFFF", whiteSpace: "nowrap" }}>{r.label}</span>
              <div
                style={{
                  flex: 1,
                  height: 28,
                  background: "rgba(30,41,59,0.95)",
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <div style={{ width: `${r.value}%`, height: "100%", background: r.color, borderRadius: 8 }} />
              </div>
              <span style={{ width: 62, textAlign: "right", fontSize: 32, fontWeight: 900, color: r.color }}>
                {r.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Layer 3: Left Cohesive Typography Lockup (<=15 chars, 7:1+ contrast) */}
      <div
        style={{
          position: "absolute",
          left: 64,
          bottom: 84,
          display: "flex",
          flexDirection: "column",
          gap: 28,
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
            padding: "12px 32px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.88), 0 0 24px rgba(56,189,248,0.45)",
          }}
        >
          <span style={{ fontSize: 42, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.08em" }}>
            {badgeText}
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
              {line1White}
            </span>
            <span
              style={{
                fontSize: 148,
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

          <div style={{ lineHeight: 1.02, whiteSpace: "nowrap", display: "flex", alignItems: "baseline" }}>
            <DoubleStrokeSpan
              text={line2Red}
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
};
