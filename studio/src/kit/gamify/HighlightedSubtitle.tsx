import React from "react";
import { TOKENS } from "../../core/tokens";

export interface HighlightedSubtitleProps {
  /** Supports inline kinetic markup: {{gold:...}}, {{red:...}}, {{cyan:...}} */
  text: string;
  fontSize?: number;
  maxWidth?: number;
  bottom?: number;
}

const TOKEN_COLORS: Record<string, { color: string; glow: string; scale: number }> = {
  gold: { color: "#FFE600", glow: "0 0 14px rgba(255,230,0,0.45)", scale: 1.1 },
  red: { color: "#FF5252", glow: "0 0 14px rgba(255,82,82,0.48)", scale: 1.1 },
  cyan: { color: "#38BDF8", glow: "0 0 12px rgba(56,189,248,0.42)", scale: 1.07 },
};

/**
 * Strip highlight markup when generating plain SRT / VOICEVOX text or telemetry.
 */
export function stripSubtitleMarkup(text: string): string {
  return text.replace(/\{\{(gold|red|cyan):([^}]+)\}\}/g, "$2");
}

/**
 * HighlightedSubtitle (Channel Standard v2 — 9th Video v2 Onward):
 * - Replaces flat monochrome documentary subtitles with high-contrast kinetic keyword emphasis.
 * - Keeps base white crisp for readability while popping key metrics, ranks, and penalties in gold/red/cyan.
 */
export const HighlightedSubtitle: React.FC<HighlightedSubtitleProps> = ({
  text,
  fontSize = 29,
  maxWidth = 1700,
  bottom = 32,
}) => {
  const parts: React.ReactNode[] = [];
  const regex = /\{\{(gold|red|cyan):([^}]+)\}\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={`t-${keyIdx++}`}>{text.slice(lastIndex, match.index)}</span>);
    }
    const kind = match[1];
    const content = match[2];
    const styleCfg = TOKEN_COLORS[kind] ?? TOKEN_COLORS.gold;
    parts.push(
      <span
        key={`h-${keyIdx++}`}
        style={{
          color: styleCfg.color,
          fontSize: Math.round(fontSize * styleCfg.scale),
          fontWeight: 900,
          textShadow: styleCfg.glow,
          padding: "0 2px",
        }}
      >
        {content}
      </span>
    );
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(<span key={`t-${keyIdx++}`}>{text.slice(lastIndex)}</span>);
  }

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom,
        transform: "translateX(-50%)",
        // left:50% の絶対配置は、幅を指定しないと画面の半分（960px）で折り返してしまう
        width: "max-content",
        maxWidth,
        background: "rgba(2, 6, 16, 0.9)",
        border: "1.5px solid rgba(148, 163, 184, 0.34)",
        borderRadius: 12,
        padding: "11px 28px",
        fontFamily: TOKENS.typography.fontSans,
        fontSize,
        fontWeight: 800,
        color: "#FFFFFF",
        lineHeight: 1.4,
        textAlign: "center",
        whiteSpace: "pre-line", // 呼び出し側が入れた改行（文節での折り返し）を活かす
        boxShadow: "0 10px 28px rgba(0,0,0,0.88)",
        zIndex: 50,
        pointerEvents: "none",
      }}
    >
      {parts}
    </div>
  );
};
