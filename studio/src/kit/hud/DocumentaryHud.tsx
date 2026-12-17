import React from "react";
import { TOKENS } from "../../core/tokens";
import { smoothstep } from "../../core/prng";

export interface CalloutItem {
  id: string;
  /** Target point in 1920x1080 screen coordinates */
  targetX: number;
  targetY: number;
  /** Label anchor in 1920x1080 screen coordinates */
  labelX: number;
  labelY: number;
  title: string;
  detail: string;
  accentColor: string;
  appearFrame: number;
}

export interface DocumentaryHudProps {
  frame: number;
  fps: number;
  kicker: string;
  title: string;
  subtitle: string;
  accentColor: string;
  callouts: CalloutItem[];
  scientificNote: string;
  legend?: Array<{ label: string; color: string; range?: string }>;
}

export const DocumentaryHud: React.FC<DocumentaryHudProps> = ({
  frame,
  kicker,
  title,
  subtitle,
  accentColor,
  callouts,
  scientificNote,
  legend,
}) => {
  const titleOpacity = smoothstep(4, 24, frame);
  const titleTranslateY = (1 - titleOpacity) * 14;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        fontFamily: TOKENS.typography.fontSans,
        color: TOKENS.colors.textPrimary,
      }}
    >
      {/* Subtle cinematic vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 54% 52%, rgba(7,11,18,0) 52%, rgba(3,6,11,0.68) 100%)",
        }}
      />

      {/* Top-left atmospheric scrim so title & subtitle remain 100% legible over bright peaks */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 960,
          height: 310,
          background:
            "radial-gradient(ellipse at 0% 0%, rgba(5,9,16,0.82) 0%, rgba(5,9,16,0.45) 55%, rgba(5,9,16,0) 100%)",
        }}
      />

      {/* SVG Callout lines */}
      <svg
        width={TOKENS.video.width}
        height={TOKENS.video.height}
        viewBox={`0 0 ${TOKENS.video.width} ${TOKENS.video.height}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id="dotGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {callouts.map((c) => {
          const p = smoothstep(c.appearFrame, c.appearFrame + 18, frame);
          if (p <= 0.001) return null;

          const elbowX = c.targetX + (c.labelX - c.targetX) * 0.42;
          const elbowY = c.labelY;

          return (
            <g key={c.id} opacity={p}>
              {/* Outer pulse ring */}
              <circle
                cx={c.targetX}
                cy={c.targetY}
                r={TOKENS.hud.calloutDotRadius + 6}
                fill="none"
                stroke={c.accentColor}
                strokeWidth={1.5}
                opacity={0.45}
              />
              {/* Core target dot */}
              <circle
                cx={c.targetX}
                cy={c.targetY}
                r={TOKENS.hud.calloutDotRadius}
                fill={c.accentColor}
                filter="url(#dotGlow)"
              />
              {/* Subtle dark halo behind line for contrast */}
              <polyline
                points={`${c.targetX},${c.targetY} ${elbowX},${elbowY} ${c.labelX},${c.labelY}`}
                fill="none"
                stroke="rgba(4,8,14,0.65)"
                strokeWidth={TOKENS.hud.calloutStrokeWidth + 2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Crisp foreground leader line */}
              <polyline
                points={`${c.targetX},${c.targetY} ${elbowX},${elbowY} ${c.labelX},${c.labelY}`}
                fill="none"
                stroke={c.accentColor}
                strokeWidth={TOKENS.hud.calloutStrokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.95}
              />
            </g>
          );
        })}
      </svg>

      {/* Callout cards (enforcing 5% safe area margins) */}
      {callouts.map((c) => {
        const p = smoothstep(c.appearFrame + 4, c.appearFrame + 22, frame);
        if (p <= 0.001) return null;
        const alignRight = c.labelX < c.targetX;

        const maxCardWidth = 370;
        const leftPos = alignRight
          ? Math.max(TOKENS.video.safeMarginX, c.labelX - maxCardWidth - 10)
          : Math.min(
              TOKENS.video.width - TOKENS.video.safeMarginX - maxCardWidth,
              c.labelX + 10
            );

        return (
          <div
            key={c.id}
            style={{
              position: "absolute",
              left: leftPos,
              top: c.labelY - 30,
              width: maxCardWidth,
              opacity: p,
              transform: `translateY(${(1 - p) * 8}px)`,
              background: "rgba(9, 15, 25, 0.84)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              borderTop: "1px solid rgba(255, 255, 255, 0.22)",
              borderLeft: `3px solid ${c.accentColor}`,
              borderRadius: TOKENS.hud.borderRadius,
              padding: "11px 16px",
              boxShadow: "0 14px 36px rgba(0, 0, 0, 0.52)",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: "0.02em",
                lineHeight: 1.3,
              }}
            >
              {c.title}
            </div>
            <div
              style={{
                fontSize: 15,
                color: TOKENS.colors.textSecondary,
                marginTop: 4,
                lineHeight: 1.45,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {c.detail}
            </div>
          </div>
        );
      })}

      {/* Top-left Documentary Title Block */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: TOKENS.video.safeMarginY,
          opacity: titleOpacity,
          transform: `translateY(${titleTranslateY}px)`,
          maxWidth: 820,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: "0.16em",
            color: accentColor,
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          <span
            style={{
              width: 24,
              height: 2,
              background: accentColor,
              display: "inline-block",
            }}
          />
          {kicker}
        </div>
        <div
          style={{
            fontSize: 42,
            fontWeight: 800,
            letterSpacing: "0.03em",
            lineHeight: 1.18,
            textShadow: "0 4px 24px rgba(0, 0, 0, 0.75)",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 19,
            color: TOKENS.colors.textSecondary,
            marginTop: 8,
            lineHeight: 1.45,
            textShadow: "0 2px 14px rgba(0, 0, 0, 0.85)",
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Bottom-left Legend (optional) */}
      {legend && legend.length > 0 && (
        <div
          style={{
            position: "absolute",
            left: TOKENS.video.safeMarginX,
            bottom: TOKENS.video.safeMarginY,
            background: "rgba(9, 15, 25, 0.78)",
            border: `1px solid ${TOKENS.colors.borderSubtle}`,
            borderRadius: TOKENS.hud.borderRadius,
            padding: "11px 18px",
            display: "flex",
            gap: 20,
            alignItems: "center",
            opacity: smoothstep(10, 30, frame),
            boxShadow: "0 10px 28px rgba(0,0,0,0.4)",
          }}
        >
          {legend.map((item) => (
            <div
              key={item.label}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 3,
                  background: item.color,
                  display: "inline-block",
                  boxShadow: `0 0 8px ${item.color}66`,
                }}
              />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{item.label}</div>
                {item.range && (
                  <div
                    style={{
                      fontSize: 12,
                      color: TOKENS.colors.textMuted,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {item.range}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom-right Scientific Integrity Note */}
      <div
        style={{
          position: "absolute",
          right: TOKENS.video.safeMarginX,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(9, 15, 25, 0.76)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "7px 14px",
          fontSize: 13.5,
          color: TOKENS.colors.textSecondary,
          letterSpacing: "0.02em",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {scientificNote}
      </div>
    </div>
  );
};
