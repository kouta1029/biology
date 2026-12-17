import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { smoothstep } from "../../core/prng";

export interface PatchNoteChange {
  kind: "BUFF" | "NERF";
  stat: string; // 例: "知能・擬態能力"
  delta: string; // 例: "+300% (環境トップ)" / "-90% (寿命わずか2年)"
  detail: string;
  appearFrame?: number;
}

export interface PatchNotesCardProps {
  frame: number;
  versionTag: string; // 例: "EVOLUTION PATCH v4.2"
  title: string;
  subtitle: string;
  photoSrc: string;
  photoCredit: string;
  changes: PatchNoteChange[]; // 最大4件推奨（BUFF/NERF対比）
}

/**
 * 3. PatchNotesCard: 進化のトレードオフをゲームのバランス調整（▲BUFF / ▼NERF）として可視化
 */
export const PatchNotesCard: React.FC<PatchNotesCardProps> = ({
  frame,
  versionTag,
  title,
  subtitle,
  photoSrc,
  photoCredit,
  changes,
}) => {
  const buffs = changes.filter((c) => c.kind === "BUFF");
  const nerfs = changes.filter((c) => c.kind === "NERF");

  const renderItem = (c: PatchNoteChange, idx: number, baseDelay: number) => {
    const startF = c.appearFrame ?? baseDelay + idx * 18;
    const op = smoothstep(startF, startF + 16, frame);
    const isBuff = c.kind === "BUFF";
    const color = isBuff ? "#22C55E" : "#FF3B30";
    return (
      <div
        key={idx}
        style={{
          opacity: op,
          transform: `translateY(${(1 - op) * 14}px)`,
          background: "rgba(8, 13, 25, 0.92)",
          border: `1.5px solid ${color}77`,
          borderLeft: `6px solid ${color}`,
          borderRadius: 12,
          padding: "16px 20px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontSize: 13,
                fontWeight: 900,
                color: "#020617",
                background: color,
                borderRadius: 5,
                padding: "3px 10px",
              }}
            >
              {isBuff ? "▲ BUFF" : "▼ NERF"}
            </span>
            <span style={{ fontSize: 22, fontWeight: 900, color: "#FFFFFF" }}>{c.stat}</span>
          </div>
          <span style={{ fontSize: 18, fontWeight: 900, color }}>{c.delta}</span>
        </div>
        <div style={{ fontSize: 16, color: "#CBD5E1", marginTop: 8, lineHeight: 1.5 }}>{c.detail}</div>
      </div>
    );
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#030712",
        overflow: "hidden",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
      }}
    >
      {/* Subtle Background Photo + Full-Screen Gradient Scrim */}
      <Img
        src={staticFile(photoSrc)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.24,
          filter: "blur(3px) contrast(1.15)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(3,7,18,0.88) 0%, rgba(3,7,18,0.72) 45%, rgba(3,7,18,0.95) 100%)",
        }}
      />

      {/* Content Container */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "48px 68px 190px 68px",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div>
          <span
            style={{
              fontSize: 14,
              fontWeight: 900,
              letterSpacing: "0.18em",
              color: "#FFE600",
              background: "rgba(15,23,42,0.9)",
              border: "1.5px solid #FFE600",
              borderRadius: 6,
              padding: "5px 14px",
            }}
          >
            {versionTag} • EVOLUTION TRADE-OFF
          </span>
          <div style={{ fontSize: 44, fontWeight: 900, color: "#FFFFFF", marginTop: 12 }}>{title}</div>
          <div style={{ fontSize: 20, color: "#CBD5E1", marginTop: 6 }}>{subtitle}</div>
        </div>

        {/* 2-Column BUFF vs NERF Comparison */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#22C55E", letterSpacing: "0.1em" }}>
              ▲ 獲得した超能力（強化 / BUFF）
            </div>
            {buffs.map((b, i) => renderItem(b, i, 12))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#FF3B30", letterSpacing: "0.1em" }}>
              ▼ 支払った代償（弱体化 / NERF）
            </div>
            {nerfs.map((n, i) => renderItem(n, i, 36))}
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", right: 24, bottom: 14, fontSize: 13, color: "rgba(203,213,225,0.68)" }}>
        {photoCredit}
      </div>
    </AbsoluteFill>
  );
};
