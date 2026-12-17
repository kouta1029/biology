import React from "react";
import { AbsoluteFill, Loop, OffthreadVideo, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";

export interface RoleOption {
  id: string; // 例: "tank"
  name: string; // 例: "タンク"
  sub: string; // 例: "耐久特化・低速"
  /** 判定に使う目安（例: ["HP（体重）", "防御", "低速でもよい"]） */
  traits?: string[];
}

export interface RoleVerdictCardProps {
  frame: number;
  /** 背景に流す実映像（静止画面にしない） */
  backgroundVideoSrc: string;
  backgroundLoopFrames?: number;
  credit: string;
  question: string; // 例: "ヒグマのロールは？"
  roles: RoleOption[]; // 2〜4
  /** 判定するロールの id */
  verdictId: string;
  /** 判定スタンプを押すフレーム（それまでは全ロールを同じ強さで表示） */
  verdictFrame?: number;
  /** 判定の一言（例: "耐久はタンク級、でも時速50km。正体はブルーザー"） */
  verdictNote?: string;
}

/**
 * RoleVerdictCard: ティアとは別に「ロール（役割）」を判定するカード。
 * 実映像を背景に流したまま、候補のロールを並べて1つに判定スタンプを押す。
 */
export const RoleVerdictCard: React.FC<RoleVerdictCardProps> = ({
  frame,
  backgroundVideoSrc,
  backgroundLoopFrames = 330,
  credit,
  question,
  roles,
  verdictId,
  verdictFrame = 60,
  verdictNote,
}) => {
  const v = smoothstep(verdictFrame, verdictFrame + 10, frame);
  const stampPop = 1 + 0.25 * (1 - smoothstep(verdictFrame + 4, verdictFrame + 20, frame)) * v;
  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      <Loop durationInFrames={backgroundLoopFrames} layout="none">
        <OffthreadVideo src={staticFile(backgroundVideoSrc)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </Loop>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(2,6,14,0.55) 0%, rgba(2,6,14,0.35) 45%, rgba(2,6,14,0.8) 100%)" }} />
      <div style={{ position: "absolute", top: 56, left: 0, right: 0, textAlign: "center", fontSize: 44, fontWeight: 900 }}>{question}</div>
      <div style={{ position: "absolute", top: 150, left: 80, right: 80, display: "flex", gap: 24, justifyContent: "center" }}>
        {roles.map((r, i) => {
          const a = 8 + i * 8;
          const op = smoothstep(a, a + 12, frame);
          const isV = r.id === verdictId;
          const dim = isV ? 1 : lerp(1, 0.45, v);
          return (
            <div
              key={r.id}
              style={{
                flex: 1,
                maxWidth: 480,
                opacity: op * dim,
                transform: `translateY(${lerp(14, 0, op)}px) scale(${isV ? 1 + 0.04 * v : 1})`,
                background: "rgba(4, 11, 24, 0.72)",
                border: isV ? `3px solid rgba(255,230,0,${0.4 + 0.6 * v})` : "1.5px solid rgba(148,163,184,0.4)",
                boxShadow: isV ? `0 0 ${30 * v}px rgba(255,230,0,0.5)` : "0 10px 24px rgba(0,0,0,0.5)",
                borderRadius: 18,
                padding: "22px 24px",
                position: "relative",
              }}
            >
              <div style={{ fontSize: 40, fontWeight: 900, color: isV && v > 0.5 ? "#FFE600" : "#FFFFFF" }}>{r.name}</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: "#BAE6FD", marginTop: 4 }}>{r.sub}</div>
              {r.traits && (
                <ul style={{ margin: "12px 0 0 0", paddingLeft: 22, fontSize: 18, fontWeight: 700, color: "#E2E8F0", lineHeight: 1.6 }}>
                  {r.traits.map((t, j) => (
                    <li key={j}>{t}</li>
                  ))}
                </ul>
              )}
              {isV && v > 0.01 && (
                <div
                  style={{
                    position: "absolute",
                    top: -22,
                    right: -14,
                    transform: `rotate(-8deg) scale(${stampPop})`,
                    opacity: v,
                    background: "#FF1E1E",
                    color: "#FFFFFF",
                    fontSize: 22,
                    fontWeight: 900,
                    padding: "6px 16px",
                    borderRadius: 8,
                    border: "3px solid #FFFFFF",
                    letterSpacing: "0.08em",
                  }}
                >
                  判定
                </div>
              )}
            </div>
          );
        })}
      </div>
      {verdictNote && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 250,
            textAlign: "center",
            fontSize: 30,
            fontWeight: 900,
            opacity: smoothstep(verdictFrame + 14, verdictFrame + 26, frame),
            textShadow: "0 2px 10px rgba(0,0,0,0.9)",
          }}
        >
          {verdictNote}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          right: 24,
          bottom: 14,
          fontSize: 12,
          fontWeight: 600,
          color: "rgba(226,232,240,0.72)",
          textShadow: "0 1px 4px rgba(0,0,0,0.95)",
        }}
      >
        {credit}
      </div>
    </AbsoluteFill>
  );
};
