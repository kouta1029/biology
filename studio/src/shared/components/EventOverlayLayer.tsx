import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  AccentTone,
  ActionHudOverlay,
  CalloutOverlay,
  OverlayEvent,
  SafeAnchor,
  SkillToastOverlay,
  StatPopOverlay,
  normalizeAndValidateOverlays,
} from "../types/mediaEngine";

const TONE_COLORS: Record<AccentTone, { main: string; glow: string }> = {
  cyan: { main: "#0EA5E9", glow: "rgba(14, 165, 233, 0.45)" },
  amber: { main: "#F59E0B", glow: "rgba(245, 158, 11, 0.45)" },
  rose: { main: "#F43F5E", glow: "rgba(244, 63, 94, 0.45)" },
  emerald: { main: "#10B981", glow: "rgba(16, 185, 129, 0.45)" },
};

const ANCHOR_POS: Record<SafeAnchor, React.CSSProperties> = {
  "top-left": { top: 64, left: 64 },
  "top-right": { top: 64, right: 64 },
  "mid-left": { top: "38%", left: 64 },
};

const glassStyle = (accent: AccentTone): React.CSSProperties => ({
  backgroundColor: "rgba(15, 23, 42, 0.78)",
  backdropFilter: "blur(10px)",
  WebkitBackdropFilter: "blur(10px)",
  border: `2px solid ${TONE_COLORS[accent].main}`,
  boxShadow: `0 0 18px ${TONE_COLORS[accent].glow}, 0 8px 24px rgba(0,0,0,0.45)`,
  borderRadius: 10,
  color: "#F8FAFC",
  fontFamily: "'Noto Sans JP', 'Inter', sans-serif",
});

const useEnterExit = (durationFrames: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fadeFrames = Math.min(Math.round(fps * 0.22), Math.floor(durationFrames / 3));

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 220, mass: 0.7 },
  });

  const exitOpacity = interpolate(
    frame,
    [durationFrames - fadeFrames, durationFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const opacity = Math.min(enter, exitOpacity);
  const translateY = interpolate(enter, [0, 1], [14, 0]);
  return { frame, enter, opacity, translateY };
};

const StatPopView: React.FC<{ ev: StatPopOverlay; durationFrames: number }> = ({
  ev,
  durationFrames,
}) => {
  const { opacity, translateY, enter } = useEnterExit(durationFrames);
  const accent = ev.accent ?? "cyan";
  const anchor = ANCHOR_POS[ev.anchor ?? "top-left"];

  return (
    <div
      style={{
        position: "absolute",
        ...anchor,
        opacity,
        transform: `translateY(${translateY}px)`,
        ...glassStyle(accent),
        padding: "14px 22px",
        minWidth: 230,
      }}
    >
      <div
        style={{
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: "0.08em",
          color: TONE_COLORS[accent].main,
          marginBottom: 4,
        }}
      >
        {ev.label}
      </div>
      <div style={{ fontSize: 38, fontWeight: 900, lineHeight: 1.1 }}>{ev.value}</div>
      {typeof ev.ratio === "number" && (
        <div
          style={{
            marginTop: 10,
            height: 6,
            width: "100%",
            backgroundColor: "rgba(255,255,255,0.16)",
            borderRadius: 99,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${Math.max(0, Math.min(1, ev.ratio)) * 100 * enter}%`,
              backgroundColor: TONE_COLORS[accent].main,
              boxShadow: `0 0 10px ${TONE_COLORS[accent].glow}`,
            }}
          />
        </div>
      )}
    </div>
  );
};

const SkillToastView: React.FC<{ ev: SkillToastOverlay; durationFrames: number }> = ({
  ev,
  durationFrames,
}) => {
  const { opacity, translateY } = useEnterExit(durationFrames);
  const defaultAccent: AccentTone =
    ev.tag === "DEBUFF" ? "rose" : ev.tag === "BUFF" ? "emerald" : "amber";
  const accent = ev.accent ?? defaultAccent;
  const anchor = ANCHOR_POS[ev.anchor ?? "top-left"];

  return (
    <div
      style={{
        position: "absolute",
        ...anchor,
        opacity,
        transform: `translateY(${translateY}px)`,
        ...glassStyle(accent),
        padding: "10px 20px",
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
      }}
    >
      <span
        style={{
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: "0.1em",
          padding: "4px 10px",
          borderRadius: 6,
          backgroundColor: TONE_COLORS[accent].main,
          color: "#0F172A",
        }}
      >
        {ev.tag}
      </span>
      <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: "0.02em" }}>
        {ev.title}
      </span>
    </div>
  );
};

const CalloutView: React.FC<{ ev: CalloutOverlay; durationFrames: number }> = ({
  ev,
  durationFrames,
}) => {
  const { width, height } = useVideoConfig();
  const { opacity, enter } = useEnterExit(durationFrames);
  const accent = ev.accent ?? "cyan";

  const tx = (ev.targetX / 100) * width;
  const ty = (ev.targetY / 100) * height;
  const lx = (ev.labelX / 100) * width;
  const ly = (ev.labelY / 100) * height;
  const mx = tx + (lx - tx) * 0.45;
  const lineLen = Math.hypot(mx - tx, ly - ty) + Math.abs(lx - mx);

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <polyline
          points={`${tx},${ty} ${mx},${ly} ${lx},${ly}`}
          fill="none"
          stroke={TONE_COLORS[accent].main}
          strokeWidth={2.5}
          strokeDasharray={lineLen}
          strokeDashoffset={lineLen * (1 - enter)}
          style={{ filter: `drop-shadow(0 0 6px ${TONE_COLORS[accent].glow})` }}
        />
        <circle cx={tx} cy={ty} r={6} fill={TONE_COLORS[accent].main} />
        <circle
          cx={tx}
          cy={ty}
          r={14 * enter}
          fill="none"
          stroke={TONE_COLORS[accent].main}
          strokeWidth={1.5}
          opacity={0.7}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          left: lx,
          top: ly - 24,
          transform: lx < tx ? "translateX(-100%)" : "none",
          ...glassStyle(accent),
          padding: "8px 16px",
          fontSize: 24,
          fontWeight: 800,
          whiteSpace: "nowrap",
        }}
      >
        {ev.label}
      </div>
    </AbsoluteFill>
  );
};

const ActionHudView: React.FC<{ ev: ActionHudOverlay; durationFrames: number }> = ({
  ev,
  durationFrames,
}) => {
  const { opacity, translateY } = useEnterExit(durationFrames);
  const accent = ev.accent ?? "amber";

  if (ev.variant === "badge") {
    const anchor = ANCHOR_POS[ev.anchor ?? "top-right"];
    return (
      <div
        style={{
          position: "absolute",
          ...anchor,
          opacity,
          transform: `translateY(${translateY}px)`,
          ...glassStyle(accent),
          padding: "10px 22px",
          fontSize: 28,
          fontWeight: 900,
          letterSpacing: "0.08em",
          color: "#F8FAFC",
        }}
      >
        {ev.badgeText}
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        top: 56,
        left: 64,
        right: 64,
        opacity,
        transform: `translateY(${translateY}px)`,
        display: "flex",
        justifyContent: "space-between",
        gap: 48,
      }}
    >
      {[
        { name: ev.leftName ?? "", hp: ev.leftHp ?? 1, tone: "cyan" as AccentTone },
        { name: ev.rightName ?? "", hp: ev.rightHp ?? 1, tone: "rose" as AccentTone },
      ].map((side, idx) => (
        <div
          key={idx}
          style={{
            flex: 1,
            ...glassStyle(side.tone),
            padding: "10px 16px",
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 6 }}>{side.name}</div>
          <div
            style={{
              height: 10,
              backgroundColor: "rgba(255,255,255,0.16)",
              borderRadius: 99,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${Math.max(0, Math.min(1, side.hp)) * 100}%`,
                backgroundColor: TONE_COLORS[side.tone].main,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export const EventOverlayLayer: React.FC<{ events: OverlayEvent[]; scale?: number }> = ({
  events,
  scale = 1.18,
}) => {
  const { fps } = useVideoConfig();

  const { normalized, warnings } = useMemo(
    () => normalizeAndValidateOverlays(events),
    [events]
  );

  if (process.env.NODE_ENV !== "production" && warnings.length > 0) {
    console.warn("[EventOverlayLayer ガイドライン警告]\n" + warnings.join("\n"));
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {normalized.map((ev) => {
        const from = Math.round(ev.startSec * fps);
        const durationInFrames = Math.max(1, Math.round(ev.durationSec * fps));
        const isFullWidthHp = ev.type === "action_hud" && ev.variant === "hp_pair";
        const effectiveScale = isFullWidthHp ? 1.0 : scale;
        const origin = isFullWidthHp
          ? "top center"
          : ev.anchor === "top-right"
          ? "top right"
          : ev.anchor === "mid-left"
          ? "center left"
          : "top left";

        return (
          <Sequence key={ev.id} from={from} durationInFrames={durationInFrames}>
            <AbsoluteFill
              style={{
                pointerEvents: "none",
                transform: `scale(${effectiveScale})`,
                transformOrigin: origin,
              }}
            >
              {ev.type === "stat_pop" && (
                <StatPopView ev={ev} durationFrames={durationInFrames} />
              )}
              {ev.type === "skill_toast" && (
                <SkillToastView ev={ev} durationFrames={durationInFrames} />
              )}
              {ev.type === "callout" && (
                <CalloutView ev={ev} durationFrames={durationInFrames} />
              )}
              {ev.type === "action_hud" && (
                <ActionHudView ev={ev} durationFrames={durationInFrames} />
              )}
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
