import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";

export interface SpatialCalloutPin {
  xPct: number; // 0..100
  yPct: number; // 0..100
  label: string;
  sub?: string;
  appearFrame?: number;
}

export interface SpatialVideoCalloutProps {
  frame: number;
  durationInFrames: number;
  videoSrc?: string;
  photoSrc: string;
  credit: string;
  depthTag: string; // 例: "水深 1,000m • 100気圧"
  headline: string;
  subline: string;
  accentColor?: string;
  callouts?: SpatialCalloutPin[]; // 最大2点（認知負荷・空間UI原則）
  /** 動画の再生開始位置（フレーム）。冒頭のロゴ等を飛ばす */
  videoStartFrom?: number;
  /** 動画を見せる長さ（フレーム）。指定すると、その後は photoSrc にクロスフェードする（動画切れの黒画面防止） */
  videoDurationFrames?: number;
  /** 指定すると動画クリップをこのフレーム数でシームレスにループ再生（6:2:2実映像標準） */
  videoLoopFrames?: number;
  /** 写真の切り抜き位置 */
  photoPosition?: string;
  /** trueにすると映像・写真を完全黒シルエット＋強ブラー＋中央「？」にして冒頭ネタバレを完全防止 */
  mysterySilhouette?: boolean;
}

/**
 * 6. SpatialVideoCallout: 4層レイヤー合成（実映像ベース＋段階的空間UIコールアウト＋深度HUD）
 * - 実映像を全画面ベースレイヤーに敷き、不要なHUD面積を最小化（Progressive Disclosure）
 * - シグナリング原則に基づき、重要部位にハイライト円と簡潔な空間ラベルを重畳
 */
export const SpatialVideoCallout: React.FC<SpatialVideoCalloutProps> = ({
  frame,
  durationInFrames,
  videoSrc,
  photoSrc,
  credit,
  depthTag,
  headline,
  subline,
  accentColor = "#38BDF8",
  callouts = [],
  videoStartFrom = 0,
  videoDurationFrames,
  videoLoopFrames,
  photoPosition = "50% 50%",
  mysterySilhouette = false,
}) => {
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));
  const zoom = lerp(1.03, 1.12, progress);
  const mediaFilter = mysterySilhouette
    ? "brightness(0.08) contrast(1.4) grayscale(100%) blur(18px)"
    : "contrast(1.12) saturate(1.12)";

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      {/* Layer 1: Full-Bleed Real Video or Photo Base Layer */}
      {/* Photo base (always present: also the fallback after the video segment ends) */}
      <Img
        src={staticFile(photoSrc)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: photoPosition,
          transform: `scale(${zoom})`,
          filter: mediaFilter,
        }}
      />
      {videoSrc && (
        <Sequence durationInFrames={videoDurationFrames ?? durationInFrames} layout="none">
          {videoLoopFrames ? (
            <Loop durationInFrames={videoLoopFrames} layout="none">
              <OffthreadVideo
                src={staticFile(videoSrc)}
                startFrom={videoStartFrom}
                muted
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  filter: mediaFilter,
                }}
              />
            </Loop>
          ) : (
            <OffthreadVideo
              src={staticFile(videoSrc)}
              startFrom={videoStartFrom}
              muted
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: mediaFilter,
                opacity: videoDurationFrames
                  ? 1 - smoothstep(videoDurationFrames - 12, videoDurationFrames, frame)
                  : 1,
              }}
            />
          )}
        </Sequence>
      )}

      {mysterySilhouette && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 12,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: 260,
              height: 260,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(245,208,97,0.22) 0%, rgba(2,6,14,0.85) 72%)",
              border: `4px solid ${accentColor}`,
              boxShadow: `0 0 64px ${accentColor}77`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 170,
              fontWeight: 900,
              color: "#FFE600",
              textShadow: "0 0 32px rgba(255,230,0,0.65)",
            }}
          >
            ？
          </div>
        </div>
      )}

      {/* Subtle Edge Vignette (keeps center real footage completely clear) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(2,6,14,0.68) 0%, rgba(2,6,14,0.06) 28%, rgba(2,6,14,0.08) 65%, rgba(2,6,14,0.82) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Layer 2: Spatial UI Signaling Callouts (Max 2 simultaneous) */}
      {callouts.slice(0, 2).map((pin, idx) => {
        const startF = pin.appearFrame ?? 18 + idx * 35;
        const op = smoothstep(startF, startF + 16, frame);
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
              gap: 14,
              zIndex: 15,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                border: `3.5px dashed ${accentColor}`,
                background: "rgba(56, 189, 248, 0.14)",
                boxShadow: `0 0 22px ${accentColor}88`,
                flexShrink: 0,
              }}
            />
            <div
              style={{
                background: "rgba(3, 8, 18, 0.9)",
                border: `2px solid ${accentColor}`,
                borderRadius: 10,
                padding: "8px 16px",
                boxShadow: "0 10px 26px rgba(0,0,0,0.85)",
              }}
            >
              <div style={{ fontSize: 20, fontWeight: 900, color: "#FFE600", whiteSpace: "nowrap" }}>{pin.label}</div>
              {pin.sub && <div style={{ fontSize: 15, fontWeight: 700, color: "#E2E8F0", marginTop: 2 }}>{pin.sub}</div>}
            </div>
          </div>
        );
      })}

      {/* Layer 3: Compact Top-Left Depth/Headline HUD (Progressive Disclosure) */}
      <div
        style={{
          position: "absolute",
          left: 56,
          top: 42,
          maxWidth: 920,
          zIndex: 20,
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: "rgba(3, 8, 18, 0.88)",
            border: `1.5px solid ${accentColor}`,
            borderRadius: 8,
            padding: "5px 14px",
            fontSize: 15,
            fontWeight: 900,
            color: accentColor,
            letterSpacing: "0.1em",
          }}
        >
          {depthTag}
        </div>
        <div
          style={{
            fontSize: 42,
            fontWeight: 900,
            color: "#FFFFFF",
            marginTop: 8,
            textShadow: "0 4px 20px rgba(0,0,0,0.95)",
          }}
        >
          {headline}
        </div>
        <div
          style={{
            fontSize: 21,
            fontWeight: 700,
            color: "#CBD5E1",
            marginTop: 4,
            textShadow: "0 2px 12px rgba(0,0,0,0.95)",
          }}
        >
          {subline}
        </div>
      </div>

      {/* Credit */}
      <div style={{ position: "absolute", right: 24, bottom: 14, fontSize: 13, color: "rgba(203,213,225,0.75)", zIndex: 25 }}>
        {credit}
      </div>
    </AbsoluteFill>
  );
};
