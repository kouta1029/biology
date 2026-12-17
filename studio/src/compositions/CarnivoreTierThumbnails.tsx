import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 第8作『陸上肉食獣サーバー 最強Tier表』YouTube A/Bテスト用 3案サムネイル
 * - 案1（簡易Tier表型）: S オオカミ / B ライオン / F パンダ ＋ 「なぜライオンはB？」
 * - 案2（二分割VS対比型・主案推奨）: 左青（ライオン B）vs 右赤（オオカミ 単独S）＋ 中央VS
 * - 案3（単体レイドボス極短文字型）: アフリカゾウ（6トン・RAID BOSS）＋ 2本ゲージ
 */

export const CarnivoreTierThumbHook: React.FC = () => {
  const rows = [
    { rank: "S", bg: "#7F1D1D", border: "#FF3B30", text: "#FFE600", img: "media/c8_wolf_2_thumb.jpg", label: "ハイイロオオカミ", note: "単独S王者" },
    { rank: "B", bg: "#713F12", border: "#FACC15", text: "#FEF9C3", img: "media/c8_lion_1_thumb.jpg", label: "ライオン", note: "まさかのB" },
    { rank: "F", bg: "#312E81", border: "#A855F7", text: "#F3E8FF", img: "media/c8_panda_2_thumb.jpg", label: "パンダ", note: "食肉目の異端" },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#030712", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      <Img
        src={staticFile("media/c8_lion_1_thumb.jpg")}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.22, filter: "blur(5px)" }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(110deg, rgba(2,6,16,0.96) 0%, rgba(2,6,16,0.82) 55%, rgba(2,6,16,0.95) 100%)",
        }}
      />
      <div style={{ position: "absolute", left: 84, top: 86, width: 960, display: "flex", flexDirection: "column", gap: 24 }}>
        {rows.map((r) => (
          <div
            key={r.rank}
            style={{
              height: 230,
              display: "flex",
              background: "rgba(9, 15, 29, 0.94)",
              border: `5px solid ${r.border}`,
              borderRadius: 20,
              overflow: "hidden",
              boxShadow: "0 16px 38px rgba(0,0,0,0.85)",
            }}
          >
            <div
              style={{
                width: 165,
                background: r.bg,
                borderRight: `5px solid ${r.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 110,
                fontWeight: 900,
                color: r.text,
              }}
            >
              {r.rank}
            </div>
            <div style={{ width: 295, height: "100%", overflow: "hidden", flexShrink: 0 }}>
              <Img src={staticFile(r.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ flex: 1, padding: "22px 26px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{ fontSize: 44, fontWeight: 900, color: "#FFFFFF", lineHeight: 1.15 }}>{r.label}</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: r.text, marginTop: 8 }}>{r.note}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", right: 80, top: 120, width: 730, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 26 }}>
        <div
          style={{
            background: "#DC2626",
            border: "4px solid #FFE600",
            borderRadius: 14,
            padding: "10px 28px",
            fontSize: 42,
            fontWeight: 900,
            color: "#FFE600",
            letterSpacing: "0.06em",
          }}
        >
          陸上肉食獣 TIER表
        </div>
        <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 1.15, color: "#FFFFFF", textShadow: "0 10px 28px rgba(0,0,0,0.95)" }}>
          <span style={{ whiteSpace: "nowrap" }}>
            なぜ<span style={{ color: "#FFE600" }}>百獣の王</span>が
          </span>
          <br />
          <DoubleStrokeSpan text="Bランク？" fill="#FF1E1E" fontSize={126} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CarnivoreTierThumbTier: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
    {/* Left Blue Side: Lion (B-Rank) */}
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "50%", overflow: "hidden", borderRight: "8px solid #FFE600" }}>
      <Img
        src={staticFile("media/c8_lion_1_thumb.jpg")}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.12)", filter: "contrast(1.18) saturate(1.15)" }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(15,23,66,0.72) 0%, rgba(15,23,66,0.18) 45%, rgba(2,6,23,0.92) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 60,
          top: 56,
          background: "#1E3A8A",
          border: "5px solid #38BDF8",
          borderRadius: 16,
          padding: "10px 30px",
          fontSize: 56,
          fontWeight: 900,
          color: "#E0F2FE",
        }}
      >
        Bランク
      </div>
      <div style={{ position: "absolute", left: 60, bottom: 195, fontSize: 72, fontWeight: 900, color: "#FFFFFF", textShadow: "0 8px 24px rgba(0,0,0,0.95)" }}>
        ライオン
      </div>
    </div>

    {/* Right Red Side: Gray Wolf (Sole S-Rank) */}
    <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "50%", overflow: "hidden" }}>
      <Img
        src={staticFile("media/c8_wolf_1_thumb.jpg")}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "42% 48%", transform: "scale(1.16)", filter: "contrast(1.22) saturate(1.18)" }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(127,29,29,0.72) 0%, rgba(127,29,29,0.18) 45%, rgba(2,6,23,0.92) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 60,
          top: 56,
          background: "#991B1B",
          border: "5px solid #FFE600",
          borderRadius: 16,
          padding: "10px 30px",
          fontSize: 56,
          fontWeight: 900,
          color: "#FFE600",
        }}
      >
        単独 Sランク
      </div>
      <div style={{ position: "absolute", right: 60, bottom: 195, fontSize: 72, fontWeight: 900, color: "#FFE600", textShadow: "0 8px 24px rgba(0,0,0,0.95)" }}>
        オオカミ
      </div>
    </div>

    {/* Center VS Badge */}
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "43%",
        transform: "translate(-50%, -50%)",
        width: 196,
        height: 196,
        borderRadius: 999,
        background: "linear-gradient(135deg, #DC2626 0%, #7F1D1D 100%)",
        border: "8px solid #FFE600",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 88,
        fontWeight: 900,
        color: "#FFE600",
        boxShadow: "0 16px 48px rgba(0,0,0,0.92)",
      }}
    >
      VS
    </div>

    {/* Top Center Hook Banner */}
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: 66,
        transform: "translateX(-50%)",
        background: "rgba(2,6,16,0.92)",
        border: "4px solid #FFFFFF",
        borderRadius: 18,
        padding: "10px 34px",
        fontSize: 54,
        fontWeight: 900,
        color: "#FFFFFF",
        whiteSpace: "nowrap",
        boxShadow: "0 12px 32px rgba(0,0,0,0.9)",
      }}
    >
      なぜ<span style={{ color: "#FFE600" }}>真の最強</span>はコイツ？
    </div>
  </AbsoluteFill>
);

export const CarnivoreTierThumbHorizontalS: React.FC = () => {
  const cols = [
    { rank: "F", name: "パンダ", en: "PANDA", img: "media/c8_panda_2_thumb.jpg", pos: "58% 42%", scale: 1.04, accent: "#A78BFA" },
    { rank: "D", name: "チーター", en: "CHEETAH", img: "media/c8_cheetah_2_thumb.jpg", pos: "26% 62%", scale: 1.18, accent: "#60A5FA" },
    { rank: "C", name: "リカオン", en: "WILD DOG", img: "media/c8_wilddog_2_thumb.jpg", pos: "32% 48%", scale: 1.02, accent: "#34D399" },
    { rank: "B", name: "ライオン", en: "LION", img: "media/c8_lion_1_thumb.jpg", pos: "48% 35%", scale: 1.12, accent: "#FBBF24" },
    { rank: "A", name: "ヒグマ", en: "GRIZZLY", img: "media/c8_grizzly_2_thumb.jpg", pos: "42% 44%", scale: 1.14, accent: "#FB923C" },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#06080D", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      {/* Refined Atmospheric Matte Obsidian + Subtle Warm Gold Halo Behind S */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 46% 78% at 86% 58%, rgba(245, 197, 86, 0.16) 0%, rgba(180, 83, 9, 0.08) 38%, rgba(6, 8, 13, 1) 75%)",
        }}
      />

      {/* Top Editorial Header (Clean, Minimalist, High-Contrast Prestige Documentary Feel) */}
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
            <span
              style={{
                width: 28,
                height: 3,
                background: "#F5D061",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: "0.26em",
                color: "#E2C275",
              }}
            >
              ECOLOGICAL ARCHIVE ／ CARNIVORE TIER LIST
            </span>
          </div>
          <div
            style={{
              fontSize: 78,
              fontWeight: 900,
              color: "#F8FAFC",
              letterSpacing: "0.02em",
              lineHeight: 1.08,
            }}
          >
            なぜ<span style={{ color: "#F5D061" }}>肉食獣</span>の王はBなのか
          </div>
        </div>

        {/* Right Minimalist Tag */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 6,
            paddingBottom: 6,
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "0.2em",
              color: "#94A3B8",
            }}
          >
            APEX PREDATOR RANKING
          </div>
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              color: "#F5D061",
              letterSpacing: "0.08em",
            }}
          >
            陸上肉食獣・単独Sの正体 →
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
            {/* Full-Bleed Harmonized Wildlife Photo */}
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
                filter: "contrast(1.12) saturate(0.92) brightness(0.94)",
              }}
            />
            {/* Cinematic Top & Bottom Scrim Gradients */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(6,8,13,0.88) 0%, rgba(6,8,13,0.18) 28%, rgba(6,8,13,0.08) 58%, rgba(6,8,13,0.92) 100%)",
              }}
            />
            {/* Top Subtle Accent Hairline */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 5,
                background: c.accent,
              }}
            />
            {/* Floating Editorial Rank Typography */}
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
                  letterSpacing: "0.02em",
                  textShadow: "0 6px 20px rgba(0,0,0,0.85)",
                }}
              >
                {c.rank}
              </div>
              <div
                style={{
                  width: 34,
                  height: 3,
                  background: c.accent,
                  borderRadius: 99,
                  marginTop: 10,
                }}
              />
            </div>

            {/* Bottom Clean Species Name */}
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
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "0.2em",
                  color: c.accent,
                }}
              >
                {c.en}
              </div>
              <div
                style={{
                  fontSize: 38,
                  fontWeight: 900,
                  color: "#F8FAFC",
                  letterSpacing: "0.04em",
                  textShadow: "0 4px 16px rgba(0,0,0,0.95)",
                }}
              >
                {c.name}
              </div>
            </div>
          </div>
        ))}

        {/* S-Rank Hero Mystery Card (Champagne Gold × Matte Obsidian Prestige) */}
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
          {/* Subtle Blurred Silhouette Texture */}
          <Img
            src={staticFile("media/c8_wolf_2_thumb.jpg")}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "25% 40%",
              opacity: 0.14,
              filter: "blur(14px) grayscale(100%) contrast(1.2)",
            }}
          />
          {/* Top Golden Spotlight Cone */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse 80% 60% at 50% 18%, rgba(245, 208, 97, 0.28) 0%, rgba(245, 208, 97, 0.04) 55%, rgba(0,0,0,0.5) 100%)",
            }}
          />
          {/* Top Metallic Gold Bar */}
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

          {/* Top S Rank Label */}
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
            <div
              style={{
                width: 48,
                height: 3,
                background: "#F5D061",
                borderRadius: 99,
                marginTop: 10,
              }}
            />
          </div>

          {/* Center Iconic Sleek "?" (Well above YouTube bottom-right timestamp!) */}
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

          {/* Subtle Editorial Caption (Positioned clear of bottom-right corner) */}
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

      {/* Ultra-Thin Editorial Footer Scale Line (Clear of bottom-right timestamp) */}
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
            background: "linear-gradient(90deg, rgba(167,139,250,0.5) 0%, rgba(96,165,250,0.6) 28%, rgba(52,211,153,0.7) 52%, rgba(251,191,36,0.85) 78%, #FDE68A 100%)",
          }}
        />
        <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: "0.2em", color: "#F5D061" }}>APEX S ▶</span>
      </div>
    </AbsoluteFill>
  );
};

export const CarnivoreTierThumbStat: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
    <Img
      src={staticFile("media/c8_elephant_1_thumb.jpg")}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.08)", filter: "contrast(1.18) saturate(1.12)" }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(90deg, rgba(2,6,16,0.94) 0%, rgba(2,6,16,0.72) 48%, rgba(2,6,16,0.22) 100%)",
      }}
    />
    <div style={{ position: "absolute", left: 82, top: 100, width: 920, display: "flex", flexDirection: "column", gap: 26 }}>
      <div
        style={{
          display: "inline-block",
          alignSelf: "flex-start",
          background: "#9F1239",
          border: "4px solid #FFE600",
          borderRadius: 14,
          padding: "10px 28px",
          fontSize: 44,
          fontWeight: 900,
          color: "#FFE600",
        }}
      >
        ⚠ ランク外 RAID BOSS
      </div>
      <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 1.12, color: "#FFFFFF", textShadow: "0 10px 28px rgba(0,0,0,0.95)" }}>
        なぜ肉食獣は
        <br />
        <DoubleStrokeSpan text="勝てない？" fill="#FF1E1E" fontSize={126} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, width: 680, marginTop: 12 }}>
        {[
          { label: "体格・重量", val: "最大 6トン級", pct: 100, col: "#FFE600" },
          { label: "対肉食獣防衛", val: "MAX", pct: 100, col: "#FF3B30" },
        ].map((b) => (
          <div key={b.label} style={{ background: "rgba(9,15,29,0.9)", border: "2px solid rgba(255,255,255,0.25)", borderRadius: 14, padding: "14px 22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 900, color: "#FFFFFF" }}>
              <span>{b.label}</span>
              <span style={{ color: b.col }}>{b.val}</span>
            </div>
            <div style={{ height: 22, background: "#1E293B", borderRadius: 999, marginTop: 10, overflow: "hidden" }}>
              <div style={{ width: `${b.pct}%`, height: "100%", background: b.col }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);
