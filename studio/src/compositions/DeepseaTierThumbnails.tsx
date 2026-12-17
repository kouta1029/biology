import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * 第7作『深海生物 最強Tier表』YouTube「テストと比較（A/Bテスト）」用 3案サムネイル（改訂版）
 * - 調査プロトコル準拠：
 *   案1（基準案 / パターンA 簡易Tier表型）: S/A/F 3段ミニTier表（小魚がS・ダイオウイカがA・ブロブがF?）＋「なぜ小魚がS？」
 *   案2（構図変更案 / パターンC 二分割対比型）: 左青（ダイオウイカ）vs 右赤（名もなき小魚）＋中央「VS」＋「真のSランク」
 *   案3（視覚特化案 / パターンB 単体OP極短文字型）: マッコウクジラ単体＋「S-TIER?」＋2本ゲージのみ（極短6文字）
 * - 右下デッドゾーン（タイムスタンプ領域 450×180px @ 1920x1080）・下端20%安全領域を厳守
 */

// 案1（基準案）：パターンA 簡易Tier表型（3段・3体配置・意外性フック）
export const DeepseaTierThumbHook: React.FC = () => {
  const rows = [
    { rank: "S", bg: "#7F1D1D", border: "#FF3B30", text: "#FFE600", img: "media/ds7_bristlemouth_1.jpg", label: "名もなき小魚", note: "地球最大数" },
    { rank: "A", bg: "#7C2D12", border: "#F97316", text: "#FFEDD5", img: "media/ds7_giantsquid_1.jpg", label: "ダイオウイカ", note: "体長13m" },
    { rank: "F?", bg: "#312E81", border: "#A855F7", text: "#F3E8FF", img: "media/ds7_blobfish_2.jpg", label: "ブロブフィッシュ", note: "実は昇格…" },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#030712", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      {/* Dark Subtle Deep-Sea Backdrop */}
      <Img
        src={staticFile("media/ds7_deepocean_1.jpg")}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.25, filter: "blur(4px)" }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(110deg, rgba(2,6,16,0.96) 0%, rgba(2,6,16,0.82) 55%, rgba(2,6,16,0.94) 100%)",
        }}
      />

      {/* Left-Center: 3-Row Mini Tier Grid (Clear of outer 5% & bottom 20% safe zones) */}
      <div
        style={{
          position: "absolute",
          left: 86,
          top: 90,
          width: 960,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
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
                width: 170,
                background: r.bg,
                borderRight: `5px solid ${r.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 108,
                fontWeight: 900,
                color: r.text,
              }}
            >
              {r.rank}
            </div>
            <div style={{ width: 290, height: "100%", overflow: "hidden", flexShrink: 0 }}>
              <Img src={staticFile(r.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ flex: 1, padding: "22px 26px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{ fontSize: 48, fontWeight: 900, color: "#FFFFFF", lineHeight: 1.15 }}>{r.label}</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: r.text, marginTop: 8 }}>{r.note}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Right-Top Headline Block (100% above bottom-right timestamp dead zone!) */}
      <div
        style={{
          position: "absolute",
          right: 84,
          top: 130,
          width: 720,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 28,
        }}
      >
        <div
          style={{
            background: "linear-gradient(90deg, #0284C7 0%, #0369A1 100%)",
            border: "4px solid #7DD3FC",
            borderRadius: 16,
            padding: "14px 32px",
            fontSize: 46,
            fontWeight: 900,
            color: "#FFFFFF",
          }}
        >
          深海生物 最強Tier表
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ lineHeight: 1.05, whiteSpace: "nowrap" }}>
            <span
              style={{
                fontSize: 136,
                fontWeight: 900,
                color: "#FFFFFF",
                WebkitTextStroke: "16px #000000",
                paintOrder: "stroke fill",
              }}
            >
              なぜ
            </span>
            <span
              style={{
                fontSize: 152,
                fontWeight: 900,
                color: "#FFE600",
                WebkitTextStroke: "18px #000000",
                paintOrder: "stroke fill",
              }}
            >
              小魚が
            </span>
          </div>
          <div style={{ lineHeight: 1.02, whiteSpace: "nowrap" }}>
            <DoubleStrokeSpan text="Sランク？" fill="#FF1E1E" fontSize={174} innerStroke="#FFFFFF" innerWidth={12} outerWidth={28} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 案2（構図変更案）：パターンC 二分割対比型（左青・ダイオウイカ vs 右赤・名もなき小魚）
export const DeepseaTierThumbTier: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
    {/* Left Half (Cold Blue): Giant Squid */}
    <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "50%", overflow: "hidden" }}>
      <Img
        src={staticFile("media/ds7_giantsquid_1.jpg")}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.08)", filter: "contrast(1.2) saturate(1.1)" }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(2,30,68,0.72) 0%, rgba(2,30,68,0.18) 50%, rgba(2,18,45,0.88) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 72,
          top: 86,
          background: "#1E3A8A",
          border: "5px solid #38BDF8",
          borderRadius: 16,
          padding: "12px 30px",
          fontSize: 48,
          fontWeight: 900,
          color: "#E0F2FE",
        }}
      >
        Aランク：体長13m
      </div>
    </div>

    {/* Right Half (Hot Red): Bristlemouth / Deep-Sea Small Fish */}
    <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "50%", overflow: "hidden" }}>
      <Img
        src={staticFile("media/ds7_bristlemouth_1.jpg")}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.18)", filter: "contrast(1.26) saturate(1.2)" }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(88,10,16,0.72) 0%, rgba(88,10,16,0.16) 50%, rgba(45,6,10,0.88) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 72,
          top: 86,
          background: "#7F1D1D",
          border: "5px solid #FF3B30",
          borderRadius: 16,
          padding: "12px 30px",
          fontSize: 48,
          fontWeight: 900,
          color: "#FFE600",
        }}
      >
        Sランク：わずか5cm
      </div>
    </div>

    {/* Center Divider + High-Contrast VS / ? Emblem */}
    <div style={{ position: "absolute", top: 0, bottom: 0, left: "50%", width: 10, transform: "translateX(-50%)", background: "#FFFFFF" }} />
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "44%",
        transform: "translate(-50%, -50%)",
        width: 210,
        height: 210,
        borderRadius: "50%",
        background: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
        border: "10px solid #FFFFFF",
        boxShadow: "0 18px 46px rgba(0,0,0,0.95)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 92,
        fontWeight: 900,
        color: "#FFE600",
      }}
    >
      VS
    </div>

    {/* Upper-Center / Lower-Safe Bold Copy (clear of bottom-right timestamp!) */}
    <div
      style={{
        position: "absolute",
        left: 72,
        bottom: 185,
        display: "flex",
        alignItems: "baseline",
        gap: 12,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          fontSize: 142,
          fontWeight: 900,
          color: "#FFFFFF",
          WebkitTextStroke: "18px #000000",
          paintOrder: "stroke fill",
        }}
      >
        深海の
      </span>
      <DoubleStrokeSpan text="真の最強は？" fill="#FFE600" fontSize={156} innerStroke="#000000" innerWidth={14} outerWidth={26} />
    </div>
  </AbsoluteFill>
);

// 案3（視覚特化・極短文字案）：パターンB 単体OP型（極短6文字＋UI記号のみ）
export const DeepseaTierThumbStat: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#02050B", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
    {/* Full-Bleed High-Contrast Sperm Whale */}
    <Img
      src={staticFile("media/ds7_spermwhale_1.jpg")}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: "64% 48%",
        transform: "scale(1.14)",
        filter: "contrast(1.26) saturate(1.22)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(100deg, rgba(2,5,12,0.94) 0%, rgba(2,5,12,0.72) 38%, rgba(2,5,12,0.08) 65%, rgba(2,5,12,0.35) 100%)",
      }}
    />

    {/* Top-Left Ultra-Short Copy + 2 Stat Bars (Clear of bottom-right dead zone & bottom 20%) */}
    <div
      style={{
        position: "absolute",
        left: 84,
        top: 110,
        display: "flex",
        flexDirection: "column",
        gap: 32,
        alignItems: "flex-start",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div
          style={{
            width: 170,
            height: 170,
            borderRadius: 24,
            background: "#7F1D1D",
            border: "8px solid #FF3B30",
            boxShadow: "0 16px 40px rgba(0,0,0,0.9), 0 0 36px rgba(255,59,48,0.6)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 900, color: "#FFFFFF" }}>TIER</span>
          <span style={{ fontSize: 112, fontWeight: 900, color: "#FFE600", lineHeight: 0.9 }}>S</span>
        </div>
        <DoubleStrokeSpan text="最強格付け" fill="#FFE600" fontSize={148} innerStroke="#000000" innerWidth={14} outerWidth={26} />
      </div>

      {/* Minimal 2-Bar RPG Gauge */}
      <div
        style={{
          width: 620,
          background: "rgba(3, 8, 18, 0.9)",
          border: "4px solid #38BDF8",
          borderRadius: 20,
          padding: "24px 30px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {[
          { label: "水深適応", val: 99, text: "8,000m", color: "#FFE600" },
          { label: "音波攻撃", val: 98, text: "230 dB", color: "#FF3B30" },
        ].map((g, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 150, fontSize: 34, fontWeight: 900, color: "#FFFFFF", whiteSpace: "nowrap" }}>{g.label}</span>
            <div style={{ flex: 1, height: 30, background: "rgba(30,41,59,0.95)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${g.val}%`, height: "100%", background: g.color, borderRadius: 8 }} />
            </div>
            <span style={{ width: 130, textAlign: "right", fontSize: 34, fontWeight: 900, color: g.color, whiteSpace: "nowrap" }}>
              {g.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

// 案4（統一エディトリアル版）：F? → D → C → B → A → S（？）横並びシネマティック構図
export const DeepseaTierThumbHorizontalS: React.FC = () => {
  const cols = [
    { rank: "F?", name: "ブロブ", en: "BLOBFISH", img: "media/ds7_blobfish_2.jpg", pos: "42% 58%", scale: 2.1, accent: "#A78BFA" },
    { rank: "D", name: "デメニギス", en: "BARRELEYE", img: "media/ds7_barreleye_1.jpg", pos: "20% 46%", scale: 1.08, accent: "#60A5FA" },
    { rank: "C", name: "鉄の巻貝", en: "SCALY-FOOT", img: "media/ds7_scalyfoot_1.jpg", pos: "50% 50%", scale: 1.15, accent: "#34D399" },
    { rank: "B", name: "ダイオウイカ", en: "GIANT SQUID", img: "media/ds7_giantsquid_1.jpg", pos: "46% 42%", scale: 1.1, accent: "#FBBF24" },
    { rank: "A", name: "熱水生態系", en: "HYDROTHERMAL", img: "media/ds7_vent_1.jpg", pos: "24% 48%", scale: 1.12, accent: "#FB923C" },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#040812", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      {/* Refined Deep-Abyss Matte Obsidian + Subtle Abyssal Cyan & Warm Gold Halo Behind S */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 46% 78% at 86% 58%, rgba(245, 197, 86, 0.18) 0%, rgba(14, 116, 144, 0.14) 44%, rgba(4, 8, 18, 1) 78%)",
        }}
      />

      {/* Top Editorial Header (Unified Channel Branding with Video #8) */}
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
                background: "#38BDF8",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: "0.26em",
                color: "#7DD3FC",
              }}
            >
              ECOLOGICAL ARCHIVE ／ DEEP-SEA TIER LIST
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
            なぜ<span style={{ color: "#F5D061" }}>深海</span>の巨獣はBなのか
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
            DEEP-SEA METAGAME
          </div>
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              color: "#F5D061",
              letterSpacing: "0.08em",
            }}
          >
            深海生物・単独Sの正体 →
          </div>
        </div>
      </div>

      {/* Sleek Magazine-Style 6-Column Strip (F? -> D -> C -> B -> A -> S?) */}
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
              backgroundColor: "#09101E",
              border: "1.5px solid rgba(255, 255, 255, 0.14)",
              boxShadow: "0 20px 44px rgba(0,0,0,0.75)",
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
                filter: "contrast(1.14) saturate(0.96) brightness(0.95)",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(4,8,18,0.88) 0%, rgba(4,8,18,0.16) 28%, rgba(4,8,18,0.1) 58%, rgba(4,8,18,0.94) 100%)",
              }}
            />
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
                  letterSpacing: "0.18em",
                  color: c.accent,
                }}
              >
                {c.en}
              </div>
              <div
                style={{
                  fontSize: 32,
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

        {/* S-Rank Hero Mystery Card */}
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
            src={staticFile("media/ds7_lanternfish_1.jpg")}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 50%",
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

      {/* Ultra-Thin Editorial Footer Scale Line */}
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
