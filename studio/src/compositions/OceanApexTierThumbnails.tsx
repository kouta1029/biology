import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 第9作『海の頂点捕食者サーバー 最強Tier表』YouTubeサムネイル（チャンネル統一マガジン版＋A/B 3案）
 * - 主案（OceanApexTierThumbHorizontalS）: チャンネル統一 マットオブシディアン×シャンパンゴールド 横並び F→D→C→B→A→S（？）
 * - 案2（OceanApexTierThumbVs）: ホホジロザメ（A）vs 単独S（？）二分割対比型
 * - 案3（OceanApexTierThumbRaid）: ランク外レイドボス シロナガスクジラ（30m / 150トン超）数値型
 */

export const OceanApexTierThumbHorizontalS: React.FC = () => {
  const cols = [
    { rank: "F", name: "ウミガメ", en: "SEA TURTLE", img: "media/o9_turtle_1_thumb.jpg", pos: "34% 52%", scale: 1.0, accent: "#A78BFA" },
    { rank: "D", name: "ミノカサゴ", en: "LIONFISH", img: "media/o9_lionfish_1_thumb.jpg", pos: "40% 48%", scale: 1.0, accent: "#60A5FA" },
    { rank: "C", name: "ウツボ", en: "MORAY EEL", img: "media/o9_moray_2_thumb.jpg", pos: "16% 42%", scale: 1.0, accent: "#34D399" },
    { rank: "B", name: "メジロザメ", en: "REEF SHARK", img: "media/o9_reefshark_1_thumb.jpg", pos: "62% 54%", scale: 1.15, accent: "#FBBF24" },
    { rank: "A", name: "ホホジロザメ", en: "GREAT WHITE", img: "media/o9_greatwhite_1_thumb.jpg", pos: "42% 52%", scale: 1.04, accent: "#FB923C" },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#06080D", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      {/* Refined Atmospheric Matte Obsidian + Subtle Deep Ocean & Warm Gold Halo Behind S */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 46% 78% at 86% 58%, rgba(245, 197, 86, 0.16) 0%, rgba(14, 116, 144, 0.09) 42%, rgba(6, 8, 13, 1) 78%)",
        }}
      />

      {/* Top Editorial Header */}
      <div
        style={{
          position: "absolute",
          top: 42,
          left: 64,
          right: 64,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ width: 28, height: 3, background: "#F5D061", display: "inline-block" }} />
            <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "0.24em", color: "#E2C275" }}>
              ECOLOGICAL ARCHIVE ／ OCEAN APEX TIER LIST
            </span>
          </div>
          <div
            style={{
              fontSize: 74,
              fontWeight: 900,
              color: "#F8FAFC",
              letterSpacing: "0.02em",
              lineHeight: 1.08,
            }}
          >
            なぜ<span style={{ color: "#F5D061" }}>ホホジロザメ</span>はAなのか
          </div>
        </div>

        {/* Right Minimalist Tag */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, paddingBottom: 6 }}>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "0.2em", color: "#94A3B8" }}>
            OCEAN PREDATOR RANKING
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: "#F5D061", letterSpacing: "0.08em" }}>
            海の捕食者・単独Sの正体 →
          </div>
        </div>
      </div>

      {/* Sleek Magazine-Style 6-Column Strip (F -> D -> C -> B -> A -> S?) */}
      <div
        style={{
          position: "absolute",
          top: 208,
          left: 64,
          right: 64,
          bottom: 78,
          display: "flex",
          gap: 14,
          alignItems: "stretch",
        }}
      >
        {cols.map((c) => (
          <div
            key={c.rank}
            style={{
              flex: 1,
              position: "relative",
              borderRadius: 14,
              overflow: "hidden",
              backgroundColor: "#0B101B",
              border: "1.5px solid rgba(255, 255, 255, 0.14)",
              boxShadow: "0 20px 44px rgba(0,0,0,0.72)",
            }}
          >
            <Img
              src={staticFile(c.img)}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: c.pos,
                transform: `scale(${c.scale})`,
                filter: "contrast(1.12) saturate(0.96) brightness(0.94)",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(6,8,13,0.88) 0%, rgba(6,8,13,0.16) 28%, rgba(6,8,13,0.08) 58%, rgba(6,8,13,0.92) 100%)",
              }}
            />
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, background: c.accent }} />
            <div
              style={{
                position: "absolute",
                top: 22,
                left: 0,
                right: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  fontSize: 78,
                  fontWeight: 900,
                  color: "#FFFFFF",
                  lineHeight: 0.95,
                  textShadow: "0 6px 20px rgba(0,0,0,0.85)",
                }}
              >
                {c.rank}
              </div>
              <div style={{ width: 34, height: 3, background: c.accent, borderRadius: 99, marginTop: 10 }} />
            </div>

            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 24,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 4,
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: c.accent }}>{c.en}</div>
              <div
                style={{
                  fontSize: c.name.length >= 6 ? 31 : 36,
                  fontWeight: 900,
                  color: "#F8FAFC",
                  letterSpacing: "0.02em",
                  textShadow: "0 4px 16px rgba(0,0,0,0.95)",
                  whiteSpace: "nowrap",
                }}
              >
                {c.name}
              </div>
            </div>
          </div>
        ))}

        {/* S-Rank Hero Mystery Card (Champagne Gold × Matte Obsidian) */}
        <div
          style={{
            flex: 1.38,
            position: "relative",
            borderRadius: 16,
            overflow: "hidden",
            background: "linear-gradient(180deg, #1E1609 0%, #100C06 52%, #070604 100%)",
            border: "2.5px solid #F5D061",
            boxShadow: "0 0 56px rgba(245, 208, 97, 0.28), 0 24px 54px rgba(0,0,0,0.92)",
          }}
        >
          <Img
            src={staticFile("media/o9_orca_1_thumb.jpg")}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 45%",
              opacity: 0.14,
              filter: "blur(14px) grayscale(100%) contrast(1.2)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse 80% 60% at 50% 18%, rgba(245, 208, 97, 0.28) 0%, rgba(245, 208, 97, 0.04) 55%, rgba(0,0,0,0.5) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 6,
              background: "linear-gradient(90deg, #B45309 0%, #FDE68A 50%, #B45309 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 22,
              left: 0,
              right: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                fontSize: 84,
                fontWeight: 900,
                color: "#FDE68A",
                lineHeight: 0.95,
                textShadow: "0 0 28px rgba(245,208,97,0.65)",
              }}
            >
              S
            </div>
            <div style={{ width: 48, height: 3, background: "#F5D061", borderRadius: 99, marginTop: 10 }} />
          </div>

          <div
            style={{
              position: "absolute",
              top: 165,
              left: 0,
              right: 0,
              bottom: 130,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                fontSize: 310,
                fontWeight: 900,
                color: "#FDE68A",
                lineHeight: 0.88,
                textShadow: "0 0 46px rgba(245, 208, 97, 0.55), 0 14px 30px rgba(0,0,0,0.9)",
              }}
            >
              ？
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 112,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                background: "rgba(245, 208, 97, 0.14)",
                border: "1.5px solid rgba(245, 208, 97, 0.65)",
                borderRadius: 999,
                padding: "8px 24px",
                fontSize: 24,
                fontWeight: 800,
                color: "#FDE68A",
                letterSpacing: "0.14em",
                whiteSpace: "nowrap",
              }}
            >
              APEX ／ 単独王者
            </div>
          </div>
        </div>
      </div>

      {/* Footer Scale Line */}
      <div
        style={{
          position: "absolute",
          left: 64,
          right: 520,
          bottom: 26,
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0.2em", color: "#94A3B8" }}>LOW TIER</span>
        <div
          style={{
            flex: 1,
            height: 2,
            background:
              "linear-gradient(90deg, rgba(167,139,250,0.5) 0%, rgba(96,165,250,0.6) 28%, rgba(52,211,153,0.7) 52%, rgba(251,191,36,0.85) 78%, #FDE68A 100%)",
          }}
        />
        <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: "0.2em", color: "#F5D061" }}>APEX S ▶</span>
      </div>
    </AbsoluteFill>
  );
};

export const OceanApexTierThumbVs: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "50%", overflow: "hidden", borderRight: "8px solid #FFE600" }}>
      <Img
        src={staticFile("media/o9_greatwhite_1_thumb.jpg")}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "42% 52%", transform: "scale(1.16)", filter: "contrast(1.18) saturate(1.16)" }}
      />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(15,23,66,0.68) 0%, rgba(15,23,66,0.14) 45%, rgba(2,6,23,0.9) 100%)" }} />
      <div style={{ position: "absolute", left: 56, top: 56, background: "#7C2D12", border: "5px solid #FB923C", borderRadius: 16, padding: "10px 28px", fontSize: 54, fontWeight: 900, color: "#FFEDD5" }}>
        Aランク
      </div>
      <div style={{ position: "absolute", left: 56, bottom: 175, fontSize: 68, fontWeight: 900, color: "#FFFFFF", textShadow: "0 8px 24px rgba(0,0,0,0.95)" }}>
        ホホジロザメ
      </div>
    </div>
    <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "50%", overflow: "hidden" }}>
      <Img
        src={staticFile("media/o9_orca_2_thumb.jpg")}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "52% 48%", transform: "scale(1.14)", filter: "contrast(1.14) saturate(1.12)" }}
      />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(127,29,29,0.68) 0%, rgba(127,29,29,0.16) 45%, rgba(2,6,23,0.9) 100%)" }} />
      <div style={{ position: "absolute", right: 56, top: 56, background: "#991B1B", border: "5px solid #FFE600", borderRadius: 16, padding: "10px 28px", fontSize: 54, fontWeight: 900, color: "#FFE600" }}>
        単独 Sランク
      </div>
      <div style={{ position: "absolute", right: 56, bottom: 175, fontSize: 72, fontWeight: 900, color: "#FFE600", textShadow: "0 8px 24px rgba(0,0,0,0.95)" }}>
        シャチ
      </div>
    </div>
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "44%",
        transform: "translate(-50%, -50%)",
        width: 190,
        height: 190,
        borderRadius: 999,
        background: "linear-gradient(135deg, #DC2626 0%, #7F1D1D 100%)",
        border: "8px solid #FFE600",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 84,
        fontWeight: 900,
        color: "#FFE600",
        boxShadow: "0 16px 48px rgba(0,0,0,0.92)",
      }}
    >
      VS
    </div>
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: 64,
        transform: "translateX(-50%)",
        background: "rgba(2,6,16,0.92)",
        border: "4px solid #FFFFFF",
        borderRadius: 18,
        padding: "10px 32px",
        fontSize: 52,
        fontWeight: 900,
        color: "#FFFFFF",
        whiteSpace: "nowrap",
      }}
    >
      なぜ<span style={{ color: "#FFE600" }}>サメは勝てない</span>？
    </div>
  </AbsoluteFill>
);

export const OceanApexTierThumbRaid: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
    <Img
      src={staticFile("media/o9_bluewhale_1_thumb.jpg")}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.06)", filter: "contrast(1.18) saturate(1.15)" }}
    />
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(2,6,16,0.94) 0%, rgba(2,6,16,0.72) 50%, rgba(2,6,16,0.22) 100%)" }} />
    <div style={{ position: "absolute", left: 82, top: 100, width: 920, display: "flex", flexDirection: "column", gap: 26 }}>
      <div style={{ display: "inline-block", alignSelf: "flex-start", background: "#9F1239", border: "4px solid #FFE600", borderRadius: 14, padding: "10px 28px", fontSize: 44, fontWeight: 900, color: "#FFE600" }}>
        ⚠ ランク外 RAID BOSS
      </div>
      <div style={{ fontSize: 106, fontWeight: 900, lineHeight: 1.12, color: "#FFFFFF", textShadow: "0 10px 28px rgba(0,0,0,0.95)" }}>
        史上最大150トン
        <br />
        <DoubleStrokeSpan text="海の絶対要塞" fill="#FF1E1E" fontSize={120} />
      </div>
    </div>
  </AbsoluteFill>
);
