import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";

export interface MatchupSide {
  name: string;
  roleTag: string; // 例: "早期警戒レーダー型（防御）"
  photoSrc: string;
  /** 実映像MP4がある場合は対戦カード内で動画ループ再生（6:2:2新標準） */
  videoSrc?: string;
  videoLoopFrames?: number;
  /** 映像の見せ方（左右反転など） */
  videoTransform?: string;
  /** 横長の枠に映す範囲（object-position）。動物が画面の端にいる素材で使う */
  videoPosition?: string;
  photoFit?: "cover" | "contain";
  color: string;
  weapon: string; // 例: "直径27cm眼（120m先検知）"
  advantage: "WIN" | "LOSE" | "EVEN";
}

export interface MatchupCardProps {
  frame: number;
  durationInFrames: number;
  title: string;
  subtitle: string;
  left: MatchupSide;
  right: MatchupSide;
  verdictText: string; // 例: "相性判定：マッコウクジラ圧倒的有利（ダイオウイカは逃走特化）"
}

/**
 * 7. MatchupCard: TierZoo式 対戦相性（マッチアップ）比較コンポーネント
 * - 左 vs 右の2ビルドを明確な色分けと有利/不利バッジで可視化
 */
export const MatchupCard: React.FC<MatchupCardProps> = ({
  frame,
  durationInFrames,
  title,
  subtitle,
  left,
  right,
  verdictText,
}) => {
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));
  const zoomL = lerp(1.03, 1.11, progress);
  const zoomR = lerp(1.11, 1.03, progress);
  const verdictOp = smoothstep(28, 44, frame);

  const renderSide = (s: MatchupSide, z: number, isRight: boolean) => {
    const badgeBg = s.advantage === "WIN" ? "#15803D" : s.advantage === "LOSE" ? "#991B1B" : "#1E3A8A";
    const badgeText = s.advantage === "WIN" ? "▲ 相性有利" : s.advantage === "LOSE" ? "▼ 相性不利" : "◆ 戦略対比";
    return (
      <div
        style={{
          flex: 1,
          background: "rgba(9, 15, 29, 0.94)",
          border: `3px solid ${s.color}`,
          borderRadius: 18,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow: `0 18px 42px rgba(0,0,0,0.8), 0 0 28px ${s.color}33`,
        }}
      >
        <div style={{ position: "relative", height: 320, overflow: "hidden", backgroundColor: "#02060E" }}>
          {s.videoSrc ? (
            <Loop durationInFrames={s.videoLoopFrames ?? 330} layout="none">
              <OffthreadVideo
                src={staticFile(s.videoSrc)}
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: s.videoPosition,
                  filter: "contrast(1.12) saturate(1.12)",
                  // 枠の中もゆっくり寄せる（画面の大半が動かないUIなので、動きの小さい素材だと静止に見える）
                  transform: `${s.videoTransform ?? ""} scale(${z})`.trim(),
                }}
              />
            </Loop>
          ) : (
            <Img
              src={staticFile(s.photoSrc)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: s.photoFit ?? "cover",
                transform: `scale(${s.photoFit === "contain" ? 0.96 : z})`,
                filter: "contrast(1.12) saturate(1.12)",
              }}
            />
          )}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(2,6,14,0.12) 0%, rgba(2,6,14,0.78) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: isRight ? 42 : 18,
              top: 18,
              background: badgeBg,
              border: "2px solid #FFFFFF",
              borderRadius: 8,
              padding: "5px 14px",
              fontSize: 18,
              fontWeight: 900,
              color: "#FFE600",
            }}
          >
            {badgeText}
          </div>
          <div style={{ position: "absolute", left: isRight ? 54 : 20, right: 20, bottom: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: s.color }}>{s.roleTag}</div>
            <div style={{ fontSize: 36, fontWeight: 900, color: "#FFFFFF", lineHeight: 1.15 }}>{s.name}</div>
          </div>
        </div>
        <div style={{ padding: "18px 22px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#94A3B8", letterSpacing: "0.1em" }}>主力スキル / KEY WEAPON</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: "#F8FAFC", marginTop: 6, lineHeight: 1.4 }}>{s.weapon}</div>
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#030712",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
        padding: "38px 64px 210px 64px",
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      {/* Japanese-First Bilingual Header */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              fontSize: 15,
              fontWeight: 900,
              color: "#020617",
              background: "#FFE600",
              borderRadius: 6,
              padding: "4px 14px",
            }}
          >
            対戦相性検証
          </span>
          <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: "0.14em", color: "#94A3B8" }}>
            MATCHUP ANALYSIS
          </span>
        </div>
        <div style={{ fontSize: 42, fontWeight: 900, color: "#FFFFFF", marginTop: 6 }}>{title}</div>
        <div style={{ fontSize: 19, color: "#CBD5E1", marginTop: 4 }}>{subtitle}</div>
      </div>

      {/* Left VS Right Panels */}
      <div style={{ flex: 1, display: "flex", gap: 36, alignItems: "stretch", position: "relative" }}>
        {renderSide(left, zoomL, false)}
        {renderSide(right, zoomR, true)}

        {/* Center VS Emblem */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "42%",
            transform: "translate(-50%, -50%)",
            width: 112,
            height: 112,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
            border: "6px solid #FFFFFF",
            boxShadow: "0 14px 36px rgba(0,0,0,0.92)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 46,
            fontWeight: 900,
            color: "#FFE600",
            zIndex: 20,
          }}
        >
          VS
        </div>
      </div>

      {/* Bottom Verdict Strip */}
      <div
        style={{
          opacity: verdictOp,
          background: "rgba(15, 23, 42, 0.94)",
          border: "2px solid #FFE600",
          borderRadius: 12,
          padding: "12px 24px",
          fontSize: 23,
          fontWeight: 900,
          color: "#FFE600",
          textAlign: "center",
        }}
      >
        {verdictText}
      </div>
    </AbsoluteFill>
  );
};
