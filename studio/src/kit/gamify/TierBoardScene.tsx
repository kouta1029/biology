import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { smoothstep } from "../../core/prng";
import { STANDARD_RANKS, TIER_COLORS, TierRank, rankLabel } from "./BioStatusHud";

export interface TierEntry {
  id: string;
  name: string;
  tier: TierRank;
  photoSrc: string;
  tag: string; // 例: "知能99・寿命2年"
  appearFrame?: number;
  /** サムネイルの切り抜き位置（object-position） */
  photoPosition?: string;
  /** 行のカードとスポットライト枠で流す実映像（あれば写真の代わりに再生。方針 v2.0 §7） */
  videoSrc?: string;
  videoLoopFrames?: number;
}

export interface SpecialTierSlot {
  badge: string;
  name: string;
  tag: string;
  photoSrc: string;
  color: string;
}

export interface TierBoardSceneProps {
  frame: number;
  title: string;
  evaluationRule: string; // 冒頭で評価基準を明示（TierZoo式）
  entries: TierEntry[];
  spotlightId?: string; // 現在解説中の生物をハイライト＆右サイド詳細表示
  spotlightSummary?: string;
  /** 表示する行。既定は S〜F の6段。v2では ["S",…,"F","?","RAID"] の8段 */
  ranks?: TierRank[];
  /** 強調して点滅させる行（例: 予告で ?・RAID、S発表前の空のS行） */
  highlightRanks?: TierRank[];
  /** 行ラベルの補足（例: { "?": "データ不足", RAID: "ランク外" }） */
  rowCaptions?: Partial<Record<TierRank, string>>;
  specialSlots?: SpecialTierSlot[];
  /** ボード全体の背景に流す実映像。長く映すティア表を静止画面にしない（方針 v2.0 §7） */
  backgroundVideoSrc?: string;
  backgroundLoopFrames?: number;
  /** 背景映像のクレジット（右下） */
  backgroundCredit?: string;
  /** 背景映像の上に敷く暗さ（0〜1、既定0.72） */
  backgroundDim?: number;
}

const ROW_CAPTIONS_DEFAULT: Partial<Record<TierRank, string>> = { "?": "データ不足", RAID: "ランク外" };

/**
 * 2. TierBoardScene: S〜Fの6段Tier表＋評価ルール明示＋解説中スポットライト
 */
export const TierBoardScene: React.FC<TierBoardSceneProps> = ({
  frame,
  title,
  evaluationRule,
  entries,
  spotlightId,
  spotlightSummary,
  ranks = STANDARD_RANKS,
  highlightRanks = [],
  rowCaptions = ROW_CAPTIONS_DEFAULT,
  specialSlots = [],
  backgroundVideoSrc,
  backgroundLoopFrames = 330,
  backgroundCredit,
  backgroundDim = 0.72,
}) => {
  const pulse = 0.5 + 0.5 * Math.sin(frame / 6);
  const spotlight = entries.find((e) => e.id === spotlightId);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: backgroundVideoSrc ? "#02060E" : "#040814",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
        padding: "36px 56px 232px 56px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      {backgroundVideoSrc && (
        <>
          <AbsoluteFill>
            <Loop durationInFrames={backgroundLoopFrames} layout="none">
              <OffthreadVideo
                src={staticFile(backgroundVideoSrc)}
                muted
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </Loop>
          </AbsoluteFill>
          <AbsoluteFill style={{ background: `rgba(2, 6, 14, ${backgroundDim})` }} />
          {backgroundCredit && (
            <div
              style={{
                position: "absolute",
                right: 24,
                bottom: 14,
                fontSize: 12,
                fontWeight: 600,
                color: "rgba(226,232,240,0.72)",
                textShadow: "0 1px 4px rgba(0,0,0,0.95)",
                zIndex: 5,
              }}
            >
              {backgroundCredit}
            </div>
          )}
        </>
      )}
      {/* Subtle Continuous Ambient Scan Sweep (prevents static freeze and adds AAA HUD polish) */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: `${((frame * 0.45) % 140) - 20}%`,
          width: "22%",
          height: 4,
          background: "linear-gradient(90deg, transparent 0%, #38BDF8 50%, transparent 100%)",
          opacity: 0.85,
          pointerEvents: "none",
        }}
      />
      {/* Top Header + Evaluation Rule (Japanese-first bilingual) */}
      <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: "0.12em", color: "#FFE600" }}>
            環境メタ格付け / TIER LIST
          </div>
          <div style={{ fontSize: 42, fontWeight: 900, color: "#FFFFFF", marginTop: 4 }}>{title}</div>
        </div>
        <div
          style={{
            background: "rgba(15, 23, 42, 0.92)",
            border: "1.5px solid rgba(56, 189, 248, 0.5)",
            borderRadius: 10,
            padding: "10px 18px",
            fontSize: 16,
            fontWeight: 700,
            color: "#BAE6FD",
            maxWidth: 640,
          }}
        >
          評価基準：{evaluationRule}
        </div>
      </div>

      {/* Main Content: Tier Rows (Left) + Spotlight Card (Right if set) */}
      <div style={{ position: "relative", flex: 1, display: "flex", gap: 22, minHeight: 0 }}>
        {/* 6 Tier Rows */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 9 }}>
          {ranks.map((rank) => {
            const rc = TIER_COLORS[rank];
            const rowItems = entries.filter((e) => e.tier === rank);
            const isHi = highlightRanks.includes(rank);
            const isSpecial = rank === "?" || rank === "RAID";
            return (
              <div
                key={rank}
                style={{
                  flex: 1,
                  display: "flex",
                  background: "rgba(10, 16, 30, 0.85)",
                  border: isHi ? `2px solid ${rc.border}` : "1px solid rgba(148, 163, 184, 0.2)",
                  boxShadow: isHi ? `0 0 ${10 + pulse * 18}px ${rc.glow}` : "none",
                  borderRadius: 10,
                  overflow: "hidden",
                  marginTop: rank === "?" ? 8 : 0,
                }}
              >
                {/* Rank Label Box */}
                <div
                  style={{
                    width: 84,
                    background: rc.bg,
                    borderRight: `3px solid ${rc.border}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "column",
                    fontSize: isSpecial ? (rank === "RAID" ? 22 : 38) : 42,
                    fontWeight: 900,
                    color: rc.text,
                    lineHeight: 1.05,
                  }}
                >
                  {rankLabel(rank)}
                  {rowCaptions[rank] && (
                    <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.04em", opacity: 0.85 }}>
                      {rowCaptions[rank]}
                    </span>
                  )}
                </div>
                {/* Placed Species Cards */}
                <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 12, padding: "6px 14px" }}>
                  {rowItems.map((item) => {
                    const startF = item.appearFrame ?? 0;
                    const op = smoothstep(startF, startF + 14, frame);
                    // 配置の瞬間だけ大きく弾ませる（ランク確定スタンプ演出）
                    const pop = startF > 0 ? 1 + 0.22 * (1 - smoothstep(startF + 6, startF + 22, frame)) * op : 1;
                    const isSpot = item.id === spotlightId;
                    if (op <= 0.01) return null;
                    return (
                      <div
                        key={item.id}
                        style={{
                          opacity: op,
                          transform: `scale(${(0.86 + op * 0.14) * pop})`,
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          background: isSpot ? "rgba(30, 41, 59, 0.98)" : "rgba(15, 23, 42, 0.9)",
                          border: isSpot ? `2.5px solid #FFE600` : `1.5px solid ${rc.border}88`,
                          boxShadow: isSpot ? "0 0 22px rgba(255,230,0,0.55)" : "none",
                          borderRadius: 8,
                          padding: "5px 12px 5px 6px",
                          height: "88%",
                        }}
                      >
                        <div
                          style={{
                            width: 68,
                            height: "100%",
                            borderRadius: 6,
                            overflow: "hidden",
                            flexShrink: 0,
                          }}
                        >
                          {item.videoSrc ? (
                            <Loop durationInFrames={item.videoLoopFrames ?? 330} layout="none">
                              <OffthreadVideo
                                src={staticFile(item.videoSrc)}
                                muted
                                style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: item.photoPosition ?? "50% 50%" }}
                              />
                            </Loop>
                          ) : (
                            <Img
                              src={staticFile(item.photoSrc)}
                              style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: item.photoPosition ?? "50% 50%" }}
                            />
                          )}
                        </div>
                        <div>
                          <div style={{ fontSize: 18, fontWeight: 900, color: isSpot ? "#FFE600" : "#F8FAFC" }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#94A3B8" }}>{item.tag}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Spotlight Panel */}
        {spotlight && (
          <div
            style={{
              width: 440,
              background: "rgba(9, 15, 29, 0.94)",
              border: `2.5px solid ${TIER_COLORS[spotlight.tier].border}`,
              borderRadius: 16,
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 14,
              boxShadow: `0 16px 40px rgba(0,0,0,0.75), 0 0 30px ${TIER_COLORS[spotlight.tier].glow}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 900, letterSpacing: "0.14em", color: "#FFE600" }}>
                NOW ANALYZING
              </span>
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: TIER_COLORS[spotlight.tier].text,
                  background: TIER_COLORS[spotlight.tier].bg,
                  border: `2px solid ${TIER_COLORS[spotlight.tier].border}`,
                  borderRadius: 8,
                  padding: "2px 14px",
                }}
              >
                {spotlight.tier === "RAID" ? "RAID BOSS" : `${rankLabel(spotlight.tier)} RANK`}
              </span>
            </div>
            <div style={{ width: "100%", height: 240, borderRadius: 12, overflow: "hidden" }}>
              {spotlight.videoSrc ? (
                <Loop durationInFrames={spotlight.videoLoopFrames ?? 330} layout="none">
                  <OffthreadVideo
                    src={staticFile(spotlight.videoSrc)}
                    muted
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: spotlight.photoPosition ?? "50% 50%" }}
                  />
                </Loop>
              ) : (
                <Img
                  src={staticFile(spotlight.photoSrc)}
                  style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: spotlight.photoPosition ?? "50% 50%" }}
                />
              )}
            </div>
            <div style={{ fontSize: 30, fontWeight: 900, color: "#FFFFFF" }}>{spotlight.name}</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#38BDF8" }}>{spotlight.tag}</div>
            {spotlightSummary && (
              <div style={{ fontSize: 18, color: "#CBD5E1", lineHeight: 1.55 }}>{spotlightSummary}</div>
            )}
          </div>
        )}
      </div>

      {/* Special Slots Strip (e.g. RAID BOSS Invader / ? Data Deficient) */}
      {specialSlots.length > 0 && (
        <div style={{ position: "relative", display: "flex", gap: 16 }}>
          {specialSlots.map((sp, idx) => (
            <div
              key={idx}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                gap: 14,
                background: "rgba(9, 15, 29, 0.94)",
                border: `2px solid ${sp.color}`,
                borderRadius: 10,
                padding: "8px 16px",
              }}
            >
              <span
                style={{
                  background: sp.color,
                  color: "#020617",
                  fontSize: 14,
                  fontWeight: 900,
                  borderRadius: 6,
                  padding: "4px 12px",
                  whiteSpace: "nowrap",
                }}
              >
                {sp.badge}
              </span>
              <div style={{ width: 52, height: 42, borderRadius: 6, overflow: "hidden", flexShrink: 0 }}>
                <Img src={staticFile(sp.photoSrc)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 900, color: "#FFFFFF" }}>{sp.name}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#CBD5E1" }}>{sp.tag}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
