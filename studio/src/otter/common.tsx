import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile } from "remotion";
import { OT, prog } from "./theme";

/** 方眼紙の背景 */
export const Paper: React.FC<{ children?: React.ReactNode; tint?: string }> = ({ children, tint }) => (
  <AbsoluteFill
    style={{
      background: tint ?? OT.paper,
      backgroundImage: `linear-gradient(${OT.grid} 1px, transparent 1px), linear-gradient(90deg, ${OT.grid} 1px, transparent 1px)`,
      backgroundSize: "48px 48px",
      fontFamily: OT.font,
      color: OT.ink,
    }}
  >
    {children}
  </AbsoluteFill>
);

/** 左下定位置の出典表示 */
export const SourceTag: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => (
  <div
    style={{
      position: "absolute",
      left: 56,
      bottom: 140,
      fontFamily: OT.font,
      fontSize: OT.note,
      fontWeight: 600,
      color: dark ? "rgba(255,255,255,0.92)" : OT.inkSoft,
      background: dark ? "rgba(0,0,0,0.38)" : "rgba(243,237,225,0.85)",
      padding: "6px 14px",
      borderRadius: 6,
      letterSpacing: 0.5,
    }}
  >
    出典：{text}
  </div>
);

/** 写真・映像の権利表記（右下・小） */
export const Credit: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      position: "absolute",
      right: 40,
      bottom: 140,
      maxWidth: 760,
      textAlign: "right",
      fontFamily: OT.font,
      fontSize: 20,
      color: "rgba(255,255,255,0.88)",
      textShadow: "0 1px 4px rgba(0,0,0,0.8)",
    }}
  >
    {text}
  </div>
);

/** 上部中央「ここからは仮説」ラベル */
export const HypothesisLabel: React.FC<{ f: number; from?: number }> = ({ f, from = 0 }) => {
  const a = prog(f, from, from + 10);
  if (a <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: 44,
        left: "50%",
        transform: `translateX(-50%) translateY(${(1 - a) * -20}px)`,
        opacity: a,
        background: OT.amber,
        color: OT.white,
        fontFamily: OT.font,
        fontWeight: 800,
        fontSize: 36,
        padding: "8px 30px",
        borderRadius: 999,
        boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
        zIndex: 30,
      }}
    >
      ここからは仮説
    </div>
  );
};

/** 右上「※模式図」注記 */
export const ModelNote: React.FC<{ text?: string; dark?: boolean }> = ({ text = "※模式図", dark }) => (
  <div
    style={{
      position: "absolute",
      top: 48,
      right: 56,
      fontFamily: OT.font,
      fontSize: OT.note,
      fontWeight: 700,
      color: dark ? "rgba(255,255,255,0.9)" : OT.inkSoft,
    }}
  >
    {text}
  </div>
);

/** 写真/映像の上に置く短いラベル（左上） */
export const Chip: React.FC<{ text: string; f: number; from?: number; color?: string; size?: number }> = ({
  text,
  f,
  from = 6,
  color = OT.river,
  size = 40,
}) => {
  const a = prog(f, from, from + 12);
  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        top: 64,
        opacity: a,
        transform: `translateX(${(1 - a) * -30}px)`,
        background: "rgba(243,237,225,0.94)",
        borderLeft: `10px solid ${color}`,
        color: OT.ink,
        fontFamily: OT.font,
        fontWeight: 800,
        fontSize: size,
        padding: "14px 28px",
        borderRadius: 6,
        boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
      }}
    >
      {text}
    </div>
  );
};

/** 写真の大きな一言カード（中央下寄り）。要点は1枚ずつ。 */
export const BigCard: React.FC<{ text: string; f: number; from?: number; sub?: string; accent?: string }> = ({
  text,
  f,
  from = 10,
  sub,
  accent = OT.red,
}) => {
  const a = prog(f, from, from + 14);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "42%",
        transform: `translate(-50%, -50%) scale(${0.94 + 0.06 * a})`,
        opacity: a,
        background: "rgba(243,237,225,0.95)",
        borderTop: `10px solid ${accent}`,
        padding: "34px 56px",
        borderRadius: 10,
        textAlign: "center",
        fontFamily: OT.font,
        color: OT.ink,
        boxShadow: "0 18px 48px rgba(0,0,0,0.35)",
        width: "max-content",
        maxWidth: 1700,
      }}
    >
      <div style={{ fontSize: OT.head, fontWeight: 900, lineHeight: 1.3, whiteSpace: "pre-line" }}>{text}</div>
      {sub ? <div style={{ fontSize: OT.body, fontWeight: 600, color: OT.inkSoft, marginTop: 12 }}>{sub}</div> : null}
    </div>
  );
};

const Scrim: React.FC = () => (
  <AbsoluteFill
    style={{
      inset: 0,
      background:
        "linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.42) 100%)",
    }}
  />
);

/** 写真ショット（Ken Burns） */
export const PhotoShot: React.FC<{
  src: string;
  f: number;
  dur: number;
  credit: string;
  pos?: string;
  zoom?: [number, number];
  pan?: [number, number];
  children?: React.ReactNode;
}> = ({ src, f, dur, credit, pos = "50% 50%", zoom = [1.04, 1.14], pan = [-1.5, 1.5], children }) => {
  const t = Math.min(1, f / Math.max(1, dur));
  const z = zoom[0] + (zoom[1] - zoom[0]) * t;
  const x = pan[0] + (pan[1] - pan[0]) * t;
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: pos,
          transform: `scale(${z}) translateX(${x}%)`,
        }}
      />
      <Scrim />
      <Credit text={credit} />
      {children}
    </AbsoluteFill>
  );
};

/** 映像ショット */
export const VideoShot: React.FC<{
  src: string;
  credit: string;
  startFrom?: number;
  rate?: number;
  children?: React.ReactNode;
}> = ({ src, credit, startFrom = 0, rate = 1, children }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <OffthreadVideo src={staticFile(src)} startFrom={startFrom} playbackRate={rate} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <Scrim />
    <Credit text={credit} />
    {children}
  </AbsoluteFill>
);

/** 50/50スプリット：半分に実写、半分に見出し＋要点カード1枚ずつ */
export const SplitShot: React.FC<{
  src: string;
  credit: string;
  f: number;
  dur: number;
  heading: string;
  cards: { at: number; text: string; sub?: string }[];
  side?: "left" | "right";
  pos?: string;
  accent?: string;
  source?: string;
}> = ({ src, credit, f, dur, heading, cards, side = "left", pos = "50% 50%", accent = OT.river, source }) => {
  const t = Math.min(1, f / Math.max(1, dur));
  let idx = 0;
  cards.forEach((c, i) => {
    if (f >= c.at) idx = i;
  });
  const card = cards[idx];
  const a = prog(f, card.at, card.at + 12);
  const photo = (
    <div style={{ position: "relative", width: 960, height: 1080, overflow: "hidden" }}>
      <Img
        src={staticFile(src)}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, transform: `scale(${1.05 + 0.08 * t})` }}
      />
      <div style={{ position: "absolute", right: 24, bottom: 24, left: 24, textAlign: "right", fontSize: 20, color: "rgba(255,255,255,0.9)", textShadow: "0 1px 4px rgba(0,0,0,0.9)", fontFamily: OT.font }}>
        {credit}
      </div>
    </div>
  );
  const text = (
    <div style={{ position: "relative", width: 960, height: 1080, padding: "120px 80px 0 80px", boxSizing: "border-box" }}>
      {heading ? (
        <div style={{ fontSize: 56, fontWeight: 900, lineHeight: 1.3, color: OT.ink, borderLeft: `10px solid ${accent}`, paddingLeft: 26, whiteSpace: "pre-line" }}>
          {heading}
        </div>
      ) : (
        <div style={{ height: 73 }} />
      )}
      <div
        style={{
          marginTop: 64,
          opacity: a,
          transform: `translateY(${(1 - a) * 24}px)`,
          background: OT.white,
          borderRadius: 10,
          padding: "36px 40px",
          boxShadow: "0 10px 30px rgba(30,42,47,0.16)",
          borderTop: `8px solid ${accent}`,
        }}
      >
        <div style={{ fontSize: 52, fontWeight: 900, lineHeight: 1.35, whiteSpace: "pre-line" }}>{card.text}</div>
        {card.sub ? <div style={{ fontSize: 36, fontWeight: 600, color: OT.inkSoft, marginTop: 14 }}>{card.sub}</div> : null}
      </div>
      {cards.length > 1 ? (
        <div style={{ position: "absolute", left: 80, top: 640, display: "flex", gap: 12 }}>
          {cards.map((_, i) => (
            <div key={i} style={{ width: 48, height: 8, borderRadius: 4, background: i <= idx ? accent : "rgba(30,42,47,0.15)" }} />
          ))}
        </div>
      ) : null}
    </div>
  );
  return (
    <Paper>
      <div style={{ display: "flex", width: 1920, height: 1080 }}>
        {side === "left" ? (
          <>
            {photo}
            {text}
          </>
        ) : (
          <>
            {text}
            {photo}
          </>
        )}
      </div>
      {source ? <SourceTag text={source} /> : null}
    </Paper>
  );
};
