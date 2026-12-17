import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";
import { TIER_COLORS, TierRank, rankLabel } from "./BioStatusHud";

export interface FloatingStatPill {
  label: string; // e.g. "狩猟効率" or "最高時速"
  valueText: string; // e.g. "96 / 100" or "56 km/h"
  /** 0..100 bar fill (optional; if omitted, renders as pure metric pill) */
  barPct?: number;
  accent?: string;
  appearFrame?: number;
}

export interface FloatingPopupTag {
  kind: "SKILL" | "BUFF" | "NERF" | "CHAT";
  title: string;
  detail?: string;
  appearFrame?: number;
  /** Optional fade-out frame for Progressive Disclosure */
  disappearFrame?: number;
}

export interface FloatingSpatialPin {
  xPct: number;
  yPct: number;
  label: string;
  sub?: string;
  appearFrame?: number;
}

export interface FloatingHudVideoSceneProps {
  frame: number;
  durationInFrames: number;
  speciesName: string;
  scientificName: string;
  buildTag: string;
  tier: TierRank;
  /** Primary full-bleed wildlife proxy MP4 */
  videoSrc: string;
  /** Optional second angle proxy MP4 that replaces primary at switchFrame */
  secondaryVideoSrc?: string;
  /** Frame index to cut from videoSrc to secondaryVideoSrc */
  switchFrame?: number;
  videoLoopFrames?: number;
  secondaryLoopFrames?: number;
  /** Fallback hero still behind video */
  photoSrc: string;
  credit: string;
  secondaryCredit?: string;
  /** Max 3 compact floating metric/stat pills (top-right, Progressive Disclosure) */
  statPills?: FloatingStatPill[];
  /** Optional skill / buff / nerf / server-log popup (above subtitle zone). Channel-original card design; do not imitate any existing game's chat UI (policy v2.0 §7) */
  popup?: FloatingPopupTag;
  /** Optional 1-2 spatial pins directly over the real footage */
  pins?: FloatingSpatialPin[];
  /** Hide final rank badge (e.g. during build-up before reveal) */
  hideRankBadge?: boolean;
  accentColor?: string;
  /** Optional CSS filter for cinema color-grading (e.g. removing green underwater tint) */
  colorGrade?: string;
}

const POPUP_STYLES: Record<FloatingPopupTag["kind"], { border: string; badgeBg: string; badgeText: string; tag: string }> = {
  SKILL: { border: "#38BDF8", badgeBg: "#0284C7", badgeText: "#FFFFFF", tag: "固有スキル / SKILL" },
  BUFF: { border: "#22C55E", badgeBg: "#15803D", badgeText: "#DCFCE7", tag: "▲ 強み / BUFF" },
  NERF: { border: "#F43F5E", badgeBg: "#BE123C", badgeText: "#FFE4E6", tag: "▼ 弱点 / NERF" },
  CHAT: { border: "#FACC15", badgeBg: "#713F12", badgeText: "#FEF08A", tag: "サーバー実況 / LOG" },
};

/**
 * FloatingHudVideoScene (Next-Gen Channel Standard — 9th Video Onward):
 * - 100% full-bleed real wildlife footage as the undisputed visual star.
 * - Translucent floating glass HUD (top-left identity, top-right max 3 stat pills,
 *   bottom-left skill/chat popup above subtitle safe zone) with Progressive Disclosure.
 * - Zero 50/50 split walls; keeps >75% of the frame unobstructed for documentary immersion.
 */
export const FloatingHudVideoScene: React.FC<FloatingHudVideoSceneProps> = ({
  frame,
  durationInFrames,
  speciesName,
  scientificName,
  buildTag,
  tier,
  videoSrc,
  secondaryVideoSrc,
  switchFrame,
  videoLoopFrames = 330,
  secondaryLoopFrames = 330,
  photoSrc,
  credit,
  secondaryCredit,
  statPills = [],
  popup,
  pins = [],
  hideRankBadge = false,
  accentColor,
  colorGrade = "contrast(1.1) saturate(1.14)",
}) => {
  const tc = TIER_COLORS[tier];
  const accent = accentColor ?? tc.border;
  const cutFrame =
    secondaryVideoSrc && switchFrame && switchFrame > 15 && switchFrame < durationInFrames - 15
      ? switchFrame
      : durationInFrames;
  const inSecond = secondaryVideoSrc !== undefined && frame >= cutFrame;
  const activeCredit = inSecond && secondaryCredit ? secondaryCredit : credit;

  const introIn = smoothstep(0, 14, frame);

  return (
    <AbsoluteFill style={{ backgroundColor: "#020712", overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      {/* Layer 0: Fallback Hero Image (guarantees zero black frames) */}
      <Img
        src={staticFile(photoSrc)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: "contrast(1.06) saturate(1.1)",
        }}
      />

      {/* Layer 1: Full-Bleed Real Wildlife Video (Primary -> Optional Secondary Cut) */}
      <Sequence from={0} durationInFrames={cutFrame} layout="none">
        <Loop durationInFrames={videoLoopFrames} layout="none">
          <OffthreadVideo
            src={staticFile(videoSrc)}
            muted
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: colorGrade,
            }}
          />
        </Loop>
      </Sequence>

      {secondaryVideoSrc && cutFrame < durationInFrames && (
        <Sequence from={cutFrame} durationInFrames={durationInFrames - cutFrame} layout="none">
          <Loop durationInFrames={secondaryLoopFrames} layout="none">
            <OffthreadVideo
              src={staticFile(secondaryVideoSrc)}
              muted
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: colorGrade,
              }}
            />
          </Loop>
        </Sequence>
      )}

      {/* Subtle Edge-Only Gradient Scrim (keeps center 70%+ crystal clear) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(2,7,18,0.58) 0%, rgba(2,7,18,0.04) 24%, rgba(2,7,18,0.04) 70%, rgba(2,7,18,0.72) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Layer 2: Spatial Callout Pins (Max 2) */}
      {pins.slice(0, 2).map((pin, idx) => {
        const startF = pin.appearFrame ?? 24 + idx * 45;
        const op = smoothstep(startF, startF + 14, frame);
        if (op <= 0.01) return null;
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: `${pin.xPct}%`,
              top: `${pin.yPct}%`,
              transform: "translate(-50%, -50%)",
              opacity: op,
              display: "flex",
              alignItems: "center",
              gap: 12,
              zIndex: 15,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                border: `3px dashed ${accent}`,
                background: `${accent}22`,
                boxShadow: `0 0 20px ${accent}88`,
                flexShrink: 0,
              }}
            />
            <div
              style={{
                background: "rgba(3, 9, 22, 0.86)",
                border: `1.5px solid ${accent}`,
                borderRadius: 10,
                padding: "7px 14px",
                boxShadow: "0 10px 24px rgba(0,0,0,0.78)",
              }}
            >
              <div style={{ fontSize: 19, fontWeight: 900, color: "#FFE600", whiteSpace: "nowrap" }}>{pin.label}</div>
              {pin.sub && <div style={{ fontSize: 14, fontWeight: 700, color: "#E2E8F0", marginTop: 2 }}>{pin.sub}</div>}
            </div>
          </div>
        );
      })}

      {/* Layer 3: Compact Top-Left Floating Identity Pill */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 44,
          display: "flex",
          alignItems: "center",
          gap: 14,
          background: "rgba(4, 11, 24, 0.82)",
          border: `1.5px solid ${accent}BB`,
          borderRadius: 14,
          padding: "10px 20px 10px 14px",
          boxShadow: "0 12px 30px rgba(0,0,0,0.68)",
          opacity: introIn,
          transform: `translateY(${lerp(-14, 0, introIn)}px)`,
          zIndex: 20,
          maxWidth: 640,
        }}
      >
        {!hideRankBadge && (
          <div
            style={{
              minWidth: 54,
              height: 54,
              padding: "0 10px",
              borderRadius: 10,
              background: tc.bg,
              border: `2.5px solid ${tc.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: tier === "RAID" ? 20 : 32,
              fontWeight: 900,
              color: tc.text,
              boxShadow: `0 0 18px ${tc.glow}`,
              flexShrink: 0,
            }}
          >
            {rankLabel(tier)}
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: 34, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.02em" }}>
              {speciesName}
            </span>
            <span style={{ fontSize: 16, fontStyle: "italic", color: "#94A3B8", fontWeight: 600 }}>
              {scientificName}
            </span>
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: accent, marginTop: 3, letterSpacing: "0.04em" }}>
            {buildTag}
          </div>
        </div>
      </div>

      {/* Layer 4: Progressive Disclosure Floating Stat Pills (Top-Right, Smartphone-Legible, Max 3) */}
      {statPills.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 44,
            right: 44,
            width: 400,
            display: "flex",
            flexDirection: "column",
            gap: 12,
            zIndex: 20,
          }}
        >
          {statPills.slice(0, 3).map((pill, idx) => {
            const startF = pill.appearFrame ?? 14 + idx * 24;
            const pIn = smoothstep(startF, startF + 14, frame);
            const barAnim = smoothstep(startF + 4, startF + 30, frame);
            if (pIn <= 0.01) return null;
            const pAccent = pill.accent ?? accent;
            return (
              <div
                key={idx}
                style={{
                  background: "rgba(4, 11, 24, 0.86)",
                  border: `1.5px solid ${pAccent}AA`,
                  borderLeft: `5px solid ${pAccent}`,
                  borderRadius: 12,
                  padding: "11px 16px",
                  boxShadow: "0 10px 24px rgba(0,0,0,0.68)",
                  opacity: pIn,
                  transform: `translateX(${lerp(28, 0, pIn)}px)`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                  <span style={{ fontSize: 18, fontWeight: 800, color: "#E2E8F0" }}>{pill.label}</span>
                  <span style={{ fontSize: 24, fontWeight: 900, color: "#FFFFFF", fontVariantNumeric: "tabular-nums" }}>
                    {pill.valueText}
                  </span>
                </div>
                {pill.barPct !== undefined && (
                  <div
                    style={{
                      marginTop: 7,
                      height: 9,
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.16)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(2, Math.min(100, pill.barPct)) * barAnim}%`,
                        height: "100%",
                        background: `linear-gradient(90deg, ${pAccent}CC, ${pAccent})`,
                        borderRadius: 999,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Layer 5: Floating Skill / Buff / Nerf / Chat Popup (Safely above even 3-line kinetic subtitles!) */}
      {popup && (() => {
        const startF = popup.appearFrame ?? 22;
        const pIn = smoothstep(startF, startF + 14, frame);
        const pOut = popup.disappearFrame ? 1 - smoothstep(popup.disappearFrame - 12, popup.disappearFrame, frame) : 1;
        const op = pIn * pOut;
        if (op <= 0.01) return null;
        const st = POPUP_STYLES[popup.kind];
        return (
          <div
            style={{
              position: "absolute",
              left: 44,
              bottom: 244,
              maxWidth: 740,
              background: "rgba(4, 11, 24, 0.88)",
              border: `2px solid ${st.border}`,
              borderRadius: 14,
              padding: "13px 20px",
              boxShadow: "0 12px 28px rgba(0,0,0,0.78)",
              opacity: op,
              transform: `translateY(${lerp(18, 0, pIn)}px)`,
              zIndex: 22,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  background: st.badgeBg,
                  color: st.badgeText,
                  fontSize: 15,
                  fontWeight: 900,
                  padding: "4px 11px",
                  borderRadius: 6,
                  letterSpacing: "0.08em",
                  flexShrink: 0,
                }}
              >
                {st.tag}
              </span>
              <span
                style={{
                  fontSize: 25,
                  fontWeight: 900,
                  color: popup.kind === "CHAT" ? "#FDE047" : "#FFFFFF",
                }}
              >
                {popup.title}
              </span>
            </div>
            {popup.detail && (
              <div style={{ fontSize: 19, fontWeight: 700, color: "#E2E8F0", marginTop: 6, lineHeight: 1.4 }}>
                {popup.detail}
              </div>
            )}
          </div>
        );
      })()}

      {/* Layer 6: Subtle Bottom-Right Attribution */}
      <div
        style={{
          position: "absolute",
          right: 24,
          bottom: 14,
          fontSize: 12,
          fontWeight: 600,
          color: "rgba(226, 232, 240, 0.72)",
          textShadow: "0 1px 4px rgba(0,0,0,0.95)",
          zIndex: 25,
          pointerEvents: "none",
        }}
      >
        {activeCredit}
      </div>
    </AbsoluteFill>
  );
};
