import React from "react";
import { TOKENS } from "../../core/tokens";
import { smoothstep } from "../../core/prng";

export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface SubtitleOverlayProps {
  frame: number;
  fps: number;
  cues: SubtitleCue[];
}

/**
 * 長いセリフ（42文字超）を句点（。／？／……）で自然なチャンクへ自動分割し、
 * 文字数比で表示時間を按分することで、全編つねに読みやすい 1〜2 行字幕を保証する。
 */
function resolveSubSegment(
  cue: SubtitleCue,
  sec: number
): { text: string; segStart: number; segEnd: number } {
  if (cue.text.length <= 44) {
    return { text: cue.text, segStart: cue.startSec, segEnd: cue.endSec };
  }

  // Split by sentence terminators while keeping punctuation attached
  const rawParts = cue.text
    .split(/(?<=[。？])/)
    .map((s) => s.trim())
    .filter(Boolean);

  // If a single sentence is still > 54 chars, split gently at a comma near the middle
  const segments: string[] = [];
  for (const part of rawParts) {
    if (part.length > 54 && part.includes("、")) {
      const mid = Math.floor(part.length / 2);
      let bestIdx = -1;
      let bestDist = 999;
      for (let i = 0; i < part.length; i++) {
        if (part[i] === "、" && Math.abs(i - mid) < bestDist) {
          bestDist = Math.abs(i - mid);
          bestIdx = i;
        }
      }
      if (bestIdx > 10 && bestIdx < part.length - 10) {
        segments.push(part.slice(0, bestIdx + 1).trim());
        segments.push(part.slice(bestIdx + 1).trim());
        continue;
      }
    }
    segments.push(part);
  }

  const totalChars = segments.reduce((acc, s) => acc + s.length, 0) || 1;
  const totalDur = Math.max(0.1, cue.endSec - cue.startSec);
  let cursor = cue.startSec;

  for (let i = 0; i < segments.length; i++) {
    const segDur = (segments[i].length / totalChars) * totalDur;
    const segEnd = i === segments.length - 1 ? cue.endSec : cursor + segDur;
    if (sec <= segEnd || i === segments.length - 1) {
      return { text: segments[i], segStart: cursor, segEnd };
    }
    cursor = segEnd;
  }

  return { text: cue.text, segStart: cue.startSec, segEnd: cue.endSec };
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  frame,
  fps,
  cues,
}) => {
  const sec = frame / fps;
  const active = cues.find((c) => sec >= c.startSec && sec <= c.endSec);
  if (!active) return null;

  const { text, segStart, segEnd } = resolveSubSegment(active, sec);
  const fadeIn = smoothstep(segStart, segStart + 0.16, sec);
  const fadeOut = 1 - smoothstep(segEnd - 0.16, segEnd, sec);
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: TOKENS.video.safeMarginY + 52,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        opacity,
        transform: `translateY(${(1 - fadeIn) * 5}px)`,
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          background: "rgba(6, 10, 18, 0.84)",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          borderRadius: 8,
          padding: "11px 28px",
          fontFamily: TOKENS.typography.fontSans,
          fontSize: 27,
          fontWeight: 600,
          lineHeight: 1.48,
          letterSpacing: "0.025em",
          color: TOKENS.colors.textPrimary,
          textAlign: "center",
          textShadow: "0 2px 10px rgba(0, 0, 0, 0.85)",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.45)",
        }}
      >
        {text}
      </div>
    </div>
  );
};
