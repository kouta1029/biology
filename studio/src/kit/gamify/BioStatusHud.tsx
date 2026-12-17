import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";

export type TierRank = "S" | "A" | "B" | "C" | "D" | "F" | "?" | "RAID";

/** Standard ranks in board order, plus the two special rows (data-deficient "?" and out-of-ranking "RAID"). */
export const STANDARD_RANKS: TierRank[] = ["S", "A", "B", "C", "D", "F"];

/** Short display label for a rank (used on badges and board rows). */
export const rankLabel = (t: TierRank): string => (t === "?" ? "？" : t === "RAID" ? "RAID" : t);

/**
 * 事実と推定を明確に分離するための「※ここからは仮説」標準バッジ（高評価ポイントの継承）
 */
export const HypothesisBadge: React.FC<{ label?: string }> = ({ label = "※ここからは仮説・考察" }) => (
  <div
    style={{
      position: "absolute",
      top: 26,
      left: "50%",
      transform: "translateX(-50%)",
      zIndex: 45,
      background: "rgba(15, 23, 42, 0.92)",
      border: "2px solid #FDE047",
      borderRadius: 999,
      padding: "6px 22px",
      fontFamily: TOKENS.typography.fontSans,
      fontSize: 16,
      fontWeight: 900,
      color: "#FDE047",
      letterSpacing: "0.08em",
      boxShadow: "0 8px 24px rgba(0,0,0,0.75)",
      pointerEvents: "none",
    }}
  >
    {label}
  </div>
);

export const TIER_COLORS: Record<TierRank, { bg: string; border: string; text: string; glow: string }> = {
  S: { bg: "#7F1D1D", border: "#FF3B30", text: "#FFE600", glow: "rgba(255,59,48,0.55)" },
  A: { bg: "#7C2D12", border: "#F97316", text: "#FFEDD5", glow: "rgba(249,115,22,0.45)" },
  B: { bg: "#713F12", border: "#FACC15", text: "#FEF9C3", glow: "rgba(250,204,21,0.42)" },
  C: { bg: "#14532D", border: "#22C55E", text: "#DCFCE7", glow: "rgba(34,197,94,0.42)" },
  D: { bg: "#1E3A8A", border: "#38BDF8", text: "#E0F2FE", glow: "rgba(56,189,248,0.42)" },
  F: { bg: "#312E81", border: "#A855F7", text: "#F3E8FF", glow: "rgba(168,85,247,0.42)" },
  "?": { bg: "#1F2937", border: "#94A3B8", text: "#E2E8F0", glow: "rgba(148,163,184,0.45)" },
  RAID: { bg: "#3B0764", border: "#E11D48", text: "#FDA4AF", glow: "rgba(225,29,72,0.55)" },
};

export interface BioStatAxis {
  /** 例: "POP" / "ECO" / "ENV" / "PVP"（v2の4軸）。旧6軸キーもそのまま使える */
  key: string;
  label: string; // 例: "プレイヤー数", "燃費", "環境耐性", "対天敵PvP"
  value: number; // 0..100
  highlight?: boolean;
  /** データ不足で数値を出せない軸（縞模様のバー＋「？」表示） */
  unknown?: boolean;
  /** 重み表示（例: "×2"） */
  weightLabel?: string;
}

/** 右半分に順番に表示する写真（13〜15秒ごとにクロスフェードで切り替え） */
export interface BioPhoto {
  src: string;
  credit: string;
  fit?: "cover" | "contain";
  invert?: boolean;
  position?: string;
}

/** スコアと最終ランクの算出結果（画面下に1行で表示し、数値とランクの矛盾をなくす） */
export interface BioScoreLine {
  /** null = データ不足で計算不能 */
  score: number | null;
  rawTier: TierRank;
  /** 致命的弱点による一段下げ（なければ省略） */
  penalty?: string;
  finalTier: TierRank;
  appearFrame?: number;
}

export interface BioSkillItem {
  type: "PASSIVE" | "ACTIVE" | "ULTIMATE";
  name: string;
  desc: string;
  appearFrame?: number;
}

export interface BioStatusHudProps {
  frame: number;
  durationInFrames: number;
  speciesName: string;
  scientificName: string;
  buildClass: string; // 例: "知能極振り・ステルス暗殺ビルド"
  tier: TierRank;
  photoSrc: string;
  /** 5〜10秒ごとに自動切替する複数写真配列（60〜90秒静止画の防止） */
  photoSrcList?: string[];
  /** NOAAパブリックドメイン等の実映像MP4がある場合、右半分を動画ベースレイヤーで再生 */
  videoSrc?: string;
  /** 実映像ループ長（フレーム）。既定330f(11秒)でシームレスにループ再生 */
  videoLoopFrames?: number;
  photoCredit: string;
  photoPosition?: string;
  photoFit?: "cover" | "contain";
  photoInvert?: boolean;
  stats: BioStatAxis[];
  /** 4軸平均素点→弱点ペナルティ→最終ランクの連動表示 */
  scoreSummary?: string;
  skills: BioSkillItem[]; // 最大3枠（認知負荷制限）
  accentColor?: string;
  /** 指定すると photoSrc の代わりに複数写真を順番に表示（1枚あたり photoIntervalFrames） */
  photos?: BioPhoto[];
  photoIntervalFrames?: number;
  scoreLine?: BioScoreLine;
}

/**
 * 1. BioStatusHud: 生物の生存戦略をRPG能力値6軸＋最大3スキル枠で可視化する標準コンポーネント
 * - 数値バーは0→実値へ滑らかに伸長し、主役能力（highlight: true）を強調発光
 * - 下部字幕安全領域（bottom: 185px）を厳守
 */
export const BioStatusHud: React.FC<BioStatusHudProps> = ({
  frame,
  durationInFrames,
  speciesName,
  scientificName,
  buildClass,
  tier,
  photoSrc,
  videoSrc,
  videoLoopFrames = 330,
  photoCredit,
  photoPosition = "50% 45%",
  photoFit = "cover",
  photoInvert = false,
  stats,
  scoreSummary,
  skills,
  accentColor = "#38BDF8",
  photos,
  photoIntervalFrames = 405,
  scoreLine,
}) => {
  const rankStyle = TIER_COLORS[tier];
  const slides: BioPhoto[] =
    photos && photos.length > 0
      ? photos
      : [{ src: photoSrc, credit: photoCredit, fit: photoFit, invert: photoInvert, position: photoPosition }];
  const slideIdx = Math.min(slides.length - 1, Math.floor(frame / Math.max(1, photoIntervalFrames)));
  const activeCredit = videoSrc ? photoCredit : slides[slideIdx].credit;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));
  const zoom = lerp(1.04, 1.14, progress);
  const panX = lerp(-1.2, 1.2, progress);
  const visibleSkills = skills.slice(0, 3); // 1画面最大3スキル枠

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#030712",
        overflow: "hidden",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
      }}
    >
      {/* Right Half: High-Contrast Real Wildlife Video (Base Layer) or Photo */}
      <div style={{ position: "absolute", top: 0, bottom: 0, left: "48%", right: 0, overflow: "hidden" }}>
        {videoSrc ? (
          <Loop durationInFrames={videoLoopFrames} layout="none">
            <OffthreadVideo
              src={staticFile(videoSrc)}
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: photoPosition,
                filter: "contrast(1.12) saturate(1.12)",
              }}
            />
          </Loop>
        ) : (
          slides.map((ph, i) => {
            // 各写真は自分の区間だけ表示し、境界で12フレームのクロスフェード
            const segStart = i * photoIntervalFrames;
            const segEnd = i === slides.length - 1 ? Number.MAX_SAFE_INTEGER : (i + 1) * photoIntervalFrames;
            const fadeIn = i === 0 ? 1 : smoothstep(segStart - 6, segStart + 6, frame);
            const fadeOut = i === slides.length - 1 ? 1 : 1 - smoothstep(segEnd - 6, segEnd + 6, frame);
            const op = Math.min(fadeIn, fadeOut);
            if (op <= 0.001) return null;
            const fit = ph.fit ?? "cover";
            const segLen = i === slides.length - 1 ? Math.max(1, durationInFrames - segStart) : photoIntervalFrames;
            const p = Math.min(1, Math.max(0, (frame - segStart) / segLen));
            // 写真ごとにズーム方向を交互にして単調さを避ける
            const z = i % 2 === 0 ? lerp(1.04, 1.14, p) : lerp(1.14, 1.04, p);
            const px = i % 2 === 0 ? lerp(-1.2, 1.2, p) : lerp(1.2, -1.2, p);
            return (
              <Img
                key={ph.src + i}
                src={staticFile(ph.src)}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  opacity: op,
                  objectFit: fit,
                  objectPosition: ph.position ?? photoPosition,
                  padding: fit === "contain" ? "48px 36px 170px 36px" : 0,
                  boxSizing: "border-box",
                  transform: fit === "contain" ? `scale(${lerp(0.95, 1.0, p)})` : `scale(${z}) translateX(${px}%)`,
                  filter: ph.invert ? "invert(0.92) contrast(1.25)" : "contrast(1.12) saturate(1.12)",
                }}
              />
            );
          })
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(90deg, rgba(3,7,18,1) 0%, rgba(3,7,18,0.65) 16%, rgba(3,7,18,0.08) 45%, rgba(3,7,18,0.35) 100%)",
          }}
        />
        {/* Top-Right Tier Rank Badge */}
        <div
          style={{
            position: "absolute",
            right: 48,
            top: 44,
            display: "flex",
            alignItems: "center",
            gap: 14,
            background: "rgba(3, 7, 18, 0.88)",
            border: `2.5px solid ${rankStyle.border}`,
            borderRadius: 16,
            padding: "10px 22px",
            boxShadow: `0 12px 32px rgba(0,0,0,0.8), 0 0 28px ${rankStyle.glow}`,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: "0.14em", color: "#94A3B8" }}>TIER RANK</div>
          <div style={{ fontSize: tier === "RAID" ? 34 : 54, fontWeight: 900, color: rankStyle.text, lineHeight: 1 }}>
            {tier === "RAID" ? "RAID BOSS" : rankLabel(tier)}
          </div>
        </div>
        {/* Credit */}
        <div
          style={{
            position: "absolute",
            right: 24,
            bottom: 14,
            fontSize: 13,
            color: "rgba(203,213,225,0.72)",
          }}
        >
          {activeCredit}
        </div>
      </div>

      {/* Left Half: RPG Character Sheet & Status Panel */}
      <div
        style={{
          position: "absolute",
          top: 42,
          bottom: 188,
          left: 56,
          width: "45%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          zIndex: 10,
        }}
      >
        {/* Header Block */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 900,
                  letterSpacing: "0.08em",
                  color: accentColor,
                  background: "rgba(15, 23, 42, 0.9)",
                  border: `1.5px solid ${accentColor}`,
                  borderRadius: 6,
                  padding: "4px 12px",
                }}
              >
                ビルド解析 / BUILD ANALYSIS
              </span>
            <span style={{ fontSize: 15, fontStyle: "italic", color: "#94A3B8", fontWeight: 600 }}>
              {scientificName}
            </span>
          </div>
          <div style={{ fontSize: 48, fontWeight: 900, color: "#FFFFFF", marginTop: 8, lineHeight: 1.15 }}>
            {speciesName}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: accentColor, marginTop: 6 }}>{buildClass}</div>
        </div>

        {/* 6-Axis Animated Stat Bars */}
        <div
          style={{
            background: "rgba(9, 14, 28, 0.88)",
            border: "1.5px solid rgba(148, 163, 184, 0.24)",
            borderRadius: 14,
            padding: "18px 22px",
            display: "flex",
            flexDirection: "column",
            gap: 11,
          }}
        >
          {stats.map((s, idx) => {
            const barAnim = smoothstep(idx * 5, idx * 5 + 24, frame);
            const curVal = s.unknown ? 0 : Math.round(s.value * barAnim);
            const fillColor = s.highlight ? "#FFE600" : s.value >= 85 ? "#38BDF8" : s.value <= 35 ? "#F43F5E" : "#34D399";
            return (
              <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div
                  style={{
                    width: 44,
                    fontSize: 13,
                    fontWeight: 900,
                    color: s.highlight ? "#FFE600" : "#94A3B8",
                    letterSpacing: "0.08em",
                  }}
                >
                  {s.key}
                </div>
                <div
                  style={{
                    width: 132, whiteSpace: "nowrap",
                    fontSize: 16,
                    fontWeight: 800,
                    color: s.highlight ? "#FFFFFF" : "#CBD5E1",
                  }}
                >
                  {s.label}
                  {s.weightLabel && (
                    <span style={{ fontSize: 13, fontWeight: 900, color: "#FFE600", marginLeft: 4 }}>{s.weightLabel}</span>
                  )}
                </div>
                <div
                  style={{
                    flex: 1,
                    height: 16,
                    background: "rgba(30, 41, 59, 0.9)",
                    borderRadius: 8,
                    overflow: "hidden",
                    border: s.highlight ? "1.5px solid #FFE600" : "1px solid rgba(148,163,184,0.2)",
                  }}
                >
                  {s.unknown && (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        opacity: barAnim,
                        background:
                          "repeating-linear-gradient(135deg, rgba(148,163,184,0.45) 0 8px, rgba(30,41,59,0.2) 8px 16px)",
                      }}
                    />
                  )}
                  <div
                    style={{
                      width: `${curVal}%`,
                      height: "100%",
                      background: s.highlight
                        ? "linear-gradient(90deg, #F59E0B 0%, #FFE600 100%)"
                        : fillColor,
                      boxShadow: s.highlight ? "0 0 14px rgba(255,230,0,0.7)" : "none",
                      borderRadius: 6,
                    }}
                  />
                </div>
                <div
                  style={{
                    width: 44,
                    textAlign: "right",
                    fontSize: 19,
                    fontWeight: 900,
                    color: s.highlight ? "#FFE600" : "#F8FAFC",
                  }}
                >
                  {s.unknown ? "？" : curVal}
                </div>
              </div>
            );
          })}
          {scoreSummary && (
            <div
              style={{
                marginTop: 4,
                paddingTop: 10,
                borderTop: "1px solid rgba(148,163,184,0.25)",
                fontSize: 16,
                fontWeight: 900,
                color: "#FFE600",
                textAlign: "right",
              }}
            >
              {scoreSummary}
            </div>
          )}
        </div>

        {/* Score → Rank (数値とランクを必ず一致させる1行) */}
        {scoreLine && <ScoreStrip frame={frame} line={scoreLine} />}

        {/* Max 3 Skill Slots */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {visibleSkills.map((sk, idx) => {
            const startF = sk.appearFrame ?? 20 + idx * 18;
            const op = smoothstep(startF, startF + 16, frame);
            const tagColor =
              sk.type === "ULTIMATE" ? "#F43F5E" : sk.type === "ACTIVE" ? "#F59E0B" : "#38BDF8";
            return (
              <div
                key={idx}
                style={{
                  opacity: op,
                  transform: `translateX(${(1 - op) * -18}px)`,
                  background: "rgba(9, 14, 28, 0.9)",
                  borderLeft: `5px solid ${tagColor}`,
                  borderRadius: "0 10px 10px 0",
                  padding: "10px 16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 900,
                      color: "#020617",
                      background: tagColor,
                      borderRadius: 4,
                      padding: "2px 8px",
                    }}
                  >
                    {sk.type}
                  </span>
                  <span style={{ fontSize: 19, fontWeight: 900, color: "#FFFFFF" }}>{sk.name}</span>
                </div>
                <div style={{ fontSize: 15, color: "#CBD5E1", marginTop: 4, lineHeight: 1.4 }}>{sk.desc}</div>
              </div>
            );
          })}
          {scoreSummary && (
            <div
              style={{
                marginTop: 4,
                paddingTop: 10,
                borderTop: "1px solid rgba(148,163,184,0.25)",
                fontSize: 16,
                fontWeight: 900,
                color: "#FFE600",
                textAlign: "right",
              }}
            >
              {scoreSummary}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ScoreStrip: React.FC<{ frame: number; line: BioScoreLine }> = ({ frame, line }) => {
  const op = smoothstep(line.appearFrame ?? 40, (line.appearFrame ?? 40) + 14, frame);
  const raw = TIER_COLORS[line.rawTier];
  const fin = TIER_COLORS[line.finalTier];
  const chip = (t: TierRank, c: typeof raw) => (
    <span
      style={{
        fontSize: 22,
        fontWeight: 900,
        color: c.text,
        background: c.bg,
        border: `2px solid ${c.border}`,
        borderRadius: 6,
        padding: "0 10px",
        lineHeight: 1.35,
      }}
    >
      {t === "RAID" ? "RAID" : rankLabel(t)}
    </span>
  );
  return (
    <div
      style={{
        opacity: op,
        transform: `translateY(${(1 - op) * 10}px)`,
        display: "flex",
        alignItems: "center",
        gap: 12,
        background: "rgba(9, 14, 28, 0.92)",
        border: "1.5px solid rgba(255, 230, 0, 0.45)",
        borderRadius: 12,
        padding: "10px 18px",
        fontSize: 18,
        fontWeight: 800,
        color: "#E2E8F0",
      }}
    >
      <span style={{ fontSize: 13, fontWeight: 900, letterSpacing: "0.14em", color: "#FFE600" }}>SCORE</span>
      <span style={{ fontSize: 26, fontWeight: 900, color: "#FFFFFF" }}>
        {line.score === null ? "計算不能" : line.score.toFixed(1)}
      </span>
      {line.score !== null && (
        <>
          <span style={{ color: "#64748B" }}>→</span>
          {chip(line.rawTier, raw)}
          <span style={{ fontSize: 15, color: "#94A3B8" }}>圏</span>
        </>
      )}
      {line.penalty && (
        <>
          <span style={{ color: "#F43F5E", fontWeight: 900 }}>▼ {line.penalty}</span>
          <span style={{ color: "#64748B" }}>→</span>
          {chip(line.finalTier, fin)}
        </>
      )}
    </div>
  );
};
