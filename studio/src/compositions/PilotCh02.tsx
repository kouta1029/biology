import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TOKENS } from "../core/tokens";
import { smoothstep } from "../core/prng";
import { BioMacroLookDevScene } from "../kit/bio/BioMacroLookDev";
import { NutritionDiagramScene } from "../kit/bio/NutritionDiagramScene";
import { SubtitleCue, SubtitleOverlay } from "../kit/hud/SubtitleOverlay";
import { FourTrackAudio } from "../kit/audio/FourTrackAudio";

const PILOT_SUBTITLES: SubtitleCue[] = [
  {
    id: "CH02_L01",
    startSec: 0.3,
    endSec: 4.8,
    text: "ウシは草をかみ、飲み込み、もう一度口に戻してかみ直します。その裏では驚くほど複雑な加工が進んでいます。",
  },
  {
    id: "CH02_L03",
    startSec: 5.2,
    endSec: 10.7,
    text: "植物の細胞壁にはセルロースという丈夫な繊維が含まれます。体内の微生物たちには、それを発酵によって利用する力があります。",
  },
  {
    id: "CH02_L07",
    startSec: 11.1,
    endSec: 14.7,
    text: "ウシが吸収するアミノ酸のうち、じつに50〜80%は微生物から得ているとされています。",
  },
];

/**
 * Shot 1: 実写カット（ウシの採食・反芻）＋ 放送品質カラーグレーディング＆章タイトル
 */
const LiveFootageShot: React.FC = () => {
  const frame = useCurrentFrame();
  const titleP = smoothstep(8, 28, frame);
  const fadeOut = 1 - smoothstep(134, 150, frame);

  return (
    <AbsoluteFill style={{ backgroundColor: "#050911", opacity: fadeOut }}>
      <OffthreadVideo
        src={staticFile("media/ch02_cow_clip.mp4")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: "contrast(1.06) saturate(1.05) brightness(0.92)",
        }}
      />
      {/* Cinematic vignette & top-left scrim */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(4,8,14,0.68) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: TOKENS.video.safeMarginY,
          opacity: titleP,
          transform: `translateY(${(1 - titleP) * 12}px)`,
          fontFamily: TOKENS.typography.fontSans,
          color: TOKENS.colors.textPrimary,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: "0.16em",
            color: TOKENS.colors.accentBio,
            marginBottom: 8,
          }}
        >
          <span
            style={{
              width: 24,
              height: 2,
              background: TOKENS.colors.accentBio,
              display: "inline-block",
            }}
          />
          CHAPTER 02 • 反芻とルーメン
        </div>
        <div
          style={{
            fontSize: 46,
            fontWeight: 800,
            letterSpacing: "0.03em",
            textShadow: "0 4px 24px rgba(0,0,0,0.8)",
          }}
        >
          草から筋肉をつくる「体内の工場」
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Shot 2: 3D 生態マクロ（BioMacroLookDevScene）ラッパー
 */
const BioMacroShot: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const fadeIn = smoothstep(0, 14, frame);
  const fadeOut = 1 - smoothstep(durationInFrames - 14, durationInFrames, frame);

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      <BioMacroLookDevScene
        frame={frame}
        fps={fps}
        durationInFrames={durationInFrames}
        width={width}
        height={height}
        seed={42}
      />
    </AbsoluteFill>
  );
};

/**
 * Shot 3: 2D 科学図解（NutritionDiagramScene）ラッパー
 */
const NutritionDiagramShot: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const fadeIn = smoothstep(0, 14, frame);
  const fadeOut = 1 - smoothstep(durationInFrames - 12, durationInFrames, frame);

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      <NutritionDiagramScene
        frame={frame}
        fps={fps}
        durationInFrames={durationInFrames}
        width={width}
        height={height}
      />
    </AbsoluteFill>
  );
};

/**
 * 実戦パイロット（15秒 / 450フレーム / 1080p / 30fps）
 * 実写（5s）→ 3D生態マクロ（6s）→ 2D科学図解（4s）＋ 字幕 ＋ 4トラック音響
 */
export const PilotCh02Composition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#040810" }}>
      {/* Shot 1: 実写 (0s - 5s) */}
      <Sequence from={0} durationInFrames={150}>
        <LiveFootageShot />
      </Sequence>

      {/* Shot 2: 3D 生態マクロ (5s - 11s) */}
      <Sequence from={150} durationInFrames={180}>
        <BioMacroShot />
      </Sequence>

      {/* Shot 3: 2D 科学図解 (11s - 15s) */}
      <Sequence from={330} durationInFrames={120}>
        <NutritionDiagramShot />
      </Sequence>

      {/* Global Broadcast Subtitles */}
      <SubtitleOverlay frame={frame} fps={fps} cues={PILOT_SUBTITLES} />

      {/* 4-Track Documentary Audio Mixer */}
      <FourTrackAudio
        // VOICEVOX等のナレーションWAVを studio/public/audio/narration.wav へ置いたら下記を有効化:
        // narrationSrc="audio/narration.wav"
        ambienceSrc="audio/ambience.wav"
        bgmSrc="audio/bgm_pad.wav"
        seCues={[
          { id: "cut-to-3d", fromFrame: 150, src: "audio/se_cue.wav", volume: 0.6 },
          { id: "cut-to-2d", fromFrame: 330, src: "audio/se_cue.wav", volume: 0.65 },
        ]}
      />
    </AbsoluteFill>
  );
};
