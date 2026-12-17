import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";

export interface SplitPhotoItem {
  src: string;
  credit: string;
  objectPosition?: string;
}

export interface SplitPointItem {
  label: string;
  heading: string;
  desc: string;
  appearFrame: number;
}

/**
 * チャンネル標準「半分生物実写＋半分テキスト（50/50 スプリット解説）」コンポーネント v2
 * - 1カットあたり最大約15秒（450f）ごとに写真を自動サイクル切替＋4パターンのKen Burnsカメラワークで単調さを排除
 * - 現在解説中の要点カードをハイライト発光＋進行バー表示し、長尺でも視覚的リズムを維持
 * - 固定ボックス暗幕を使わず、シームレスなグラデーションで写真とテキスト領域を融合
 */
export const BioSplitExplainScene: React.FC<{
  frame: number;
  durationInFrames: number;
  kicker: string;
  title: string;
  accentColor: string;
  photos: SplitPhotoItem[];
  points: SplitPointItem[];
  mediaSide?: "left" | "right";
  rightSafePadding?: number;
  /** 1カットの最大表示フレーム数（デフォルト450f = 15秒） */
  maxPhotoHoldFrames?: number;
}> = ({
  frame,
  durationInFrames,
  kicker,
  title,
  accentColor,
  photos,
  points,
  mediaSide = "right",
  rightSafePadding = 165,
  maxPhotoHoldFrames = 450,
}) => {
  const photoCount = Math.max(1, photos.length);
  // Ensure each photo hold stays <= maxPhotoHoldFrames (~15s) by cycling smoothly across the segment
  const minSlots = Math.max(photoCount, Math.ceil(durationInFrames / Math.max(150, maxPhotoHoldFrames)));
  const slotLen = durationInFrames / minSlots;
  const activeSlot = Math.min(minSlots - 1, Math.floor(frame / Math.max(1, slotLen)));
  const activePhoto = photos[activeSlot % photoCount];

  const isRightMedia = mediaSide === "right";

  // Determine currently active point card (last card whose appearFrame <= frame)
  let activePointIdx = 0;
  for (let i = 0; i < points.length; i++) {
    if (frame >= points[i].appearFrame) activePointIdx = i;
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#03060C",
        overflow: "hidden",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
      }}
    >
      {/* Half-Screen Multi-Photo Panel with ~15s Pacing & Varied Ken Burns Camera Moves */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: isRightMedia ? "46%" : 0,
          right: isRightMedia ? 0 : "46%",
          overflow: "hidden",
        }}
      >
        {Array.from({ length: minSlots }, (_, slotIdx) => {
          const start = slotIdx * slotLen;
          const end = (slotIdx + 1) * slotLen;
          const fadeIn = slotIdx === 0 ? 1 : smoothstep(start - 14, start + 14, frame);
          const fadeOut = slotIdx === minSlots - 1 ? 1 : 1 - smoothstep(end - 14, end + 14, frame);
          const opacity = Math.max(0, Math.min(fadeIn, fadeOut));
          if (opacity <= 0.005) return null;

          const photo = photos[slotIdx % photoCount];
          const localP = Math.min(1, Math.max(0, (frame - start) / Math.max(1, slotLen)));
          // Alternate 4 distinct camera moves so repeated photos still feel like fresh angles
          const moveMode = slotIdx % 4;
          let scale = lerp(1.04, 1.15, localP);
          let tx = 0;
          let ty = 0;
          if (moveMode === 1) {
            scale = lerp(1.16, 1.05, localP);
            tx = lerp(-2.2, 2.2, localP);
          } else if (moveMode === 2) {
            scale = lerp(1.06, 1.17, localP);
            tx = lerp(2.0, -2.0, localP);
            ty = lerp(-1.2, 1.2, localP);
          } else if (moveMode === 3) {
            scale = lerp(1.14, 1.06, localP);
            ty = lerp(1.8, -1.8, localP);
          }

          return (
            <Img
              key={`${photo.src}-${slotIdx}`}
              src={staticFile(photo.src)}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: photo.objectPosition || "50% 50%",
                transform: `scale(${scale}) translate(${tx}%, ${ty}%)`,
                opacity,
                filter: "contrast(1.09) saturate(1.10) brightness(0.91)",
              }}
            />
          );
        })}

        {/* Seamless full-frame gradient feathering the seam into the dark text half */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isRightMedia
              ? "linear-gradient(90deg, #03060C 0%, rgba(3,6,12,0.72) 18%, rgba(3,6,12,0.08) 48%, rgba(3,6,12,0.45) 100%)"
              : "linear-gradient(270deg, #03060C 0%, rgba(3,6,12,0.72) 18%, rgba(3,6,12,0.08) 48%, rgba(3,6,12,0.45) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(3,6,12,0.45) 0%, rgba(3,6,12,0) 24%, rgba(3,6,12,0) 72%, rgba(3,6,12,0.82) 100%)",
          }}
        />
      </div>

      {/* Text & Key-Points Half (50% width) */}
      <div
        style={{
          position: "absolute",
          top: TOKENS.video.safeMarginY,
          bottom: 185,
          left: isRightMedia ? TOKENS.video.safeMarginX : "50%",
          right: isRightMedia ? "50%" : rightSafePadding,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          zIndex: 10,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: "0.18em",
            color: accentColor,
          }}
        >
          <span style={{ width: 24, height: 2, background: accentColor, display: "inline-block" }} />
          {kicker}
        </div>
        <div
          style={{
            fontSize: 36,
            fontWeight: 900,
            lineHeight: 1.24,
            marginTop: 8,
            textShadow: "0 4px 20px rgba(0,0,0,0.9)",
          }}
        >
          {title}
        </div>

        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: points.length >= 4 ? 12 : 16 }}>
          {points.map((pt, idx) => {
            const p = smoothstep(pt.appearFrame, pt.appearFrame + 22, frame);
            const isActive = idx === activePointIdx;
            const nextAppear = idx + 1 < points.length ? points[idx + 1].appearFrame : durationInFrames;
            const cardProg = isActive
              ? Math.min(1, Math.max(0, (frame - pt.appearFrame) / Math.max(1, nextAppear - pt.appearFrame)))
              : idx < activePointIdx
                ? 1
                : 0;
            return (
              <div
                key={pt.label}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  opacity: isActive ? 1 : lerp(0.18, 0.56, p),
                  transform: `translateY(${(1 - p) * 14}px) scale(${isActive ? 1.015 : 0.99})`,
                  background: isActive ? "rgba(10, 18, 34, 0.94)" : "rgba(8, 14, 26, 0.78)",
                  border: `1.5px solid ${isActive ? accentColor : `${accentColor}33`}`,
                  borderLeft: `4px solid ${accentColor}`,
                  borderRadius: 12,
                  padding: points.length >= 4 ? "12px 18px" : "15px 20px",
                  boxShadow: isActive ? `0 12px 32px rgba(0,0,0,0.6), 0 0 22px ${accentColor}33` : "0 8px 20px rgba(0,0,0,0.35)",
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 800, color: accentColor, letterSpacing: "0.12em" }}>
                  {pt.label}
                </div>
                <div style={{ fontSize: points.length >= 4 ? 20 : 22, fontWeight: 800, color: "#F8FAFC", marginTop: 3 }}>
                  {pt.heading}
                </div>
                <div style={{ fontSize: points.length >= 4 ? 15 : 16.5, color: "#CBD5E1", marginTop: 4, lineHeight: 1.5 }}>
                  {pt.desc}
                </div>
                {/* Subtle animated progress line along bottom of active card */}
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    bottom: 0,
                    height: 3,
                    width: `${cardProg * 100}%`,
                    background: accentColor,
                    opacity: isActive ? 0.95 : 0.25,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Photo CC Attribution */}
      <div
        style={{
          position: "absolute",
          right: 40,
          bottom: 14,
          background: "rgba(6, 10, 18, 0.78)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "5px 12px",
          fontSize: 12,
          color: "#CBD5E1",
          zIndex: 15,
        }}
      >
        {activePhoto.credit}
      </div>
    </AbsoluteFill>
  );
};
