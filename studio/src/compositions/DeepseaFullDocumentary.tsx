import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import timelineData from "../data/deepseaTimeline.json";
import { lerp, smoothstep } from "../core/prng";
import { SubtitleCue, SubtitleOverlay } from "../kit/hud/SubtitleOverlay";
import { FourTrackAudio } from "../kit/audio/FourTrackAudio";
import { RealPhotoShowcaseScene } from "../kit/venom/VenomUpgradedScenes";
import {
  AluminumArmor3DScene,
  BarreleyeOptics3DScene,
  BlobfishComparisonScene,
  DeepseaColdOpenScene,
  DeepseaConclusionScene,
  DepthGaugeHud,
  DepthLimit8200ChartScene,
  SnailfishXraySkeletonScene,
  SwimBladder3DXrayScene,
  TmaoMolecularScene,
} from "../kit/deepsea/DeepseaScenes";

const DEEPSEA_SUBTITLES: SubtitleCue[] = timelineData.lines.map((l) => ({
  id: l.id,
  startSec: l.start_sec,
  endSec: l.end_sec,
  text: l.text,
}));

const SeqFade: React.FC<{
  render: (frame: number, fps: number, durationInFrames: number) => React.ReactNode;
}> = ({ render }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fadeIn = smoothstep(0, 8, frame);
  const fadeOut = 1 - smoothstep(durationInFrames - 8, durationInFrames, frame);
  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      {render(frame, fps, durationInFrames)}
    </AbsoluteFill>
  );
};

function computeDepthTelemetry(frame: number): { depth: number; zone: string } {
  if (frame < 1748) {
    // CH01: Rapid dive 0 -> 10,000m -> settle at 8,200m
    const d = frame < 630 ? lerp(0, 10000, smoothstep(0, 480, frame)) : lerp(10000, 8200, smoothstep(630, 900, frame));
    return { depth: d, zone: "超深海帯" };
  }
  if (frame < 3968) {
    return { depth: 1000, zone: "漸深層" };
  }
  if (frame < 6904) {
    return { depth: 8100, zone: "超深海帯" };
  }
  if (frame < 8572) {
    return { depth: 700, zone: "中深層" };
  }
  if (frame < 11103) {
    const d = lerp(200, 8336, smoothstep(8850, 9850, frame));
    return { depth: d, zone: "魚類の限界" };
  }
  if (frame < 13381) {
    return { depth: 10900, zone: "海溝最深部" };
  }
  return { depth: 10900, zone: "海溝最深部" };
}

/**
 * 『なぜ深海魚は「水圧1,000気圧」で潰れないのか？』全7章フル本編コンポジション (14,952f @ 30fps)
 */
export const DeepseaFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const telemetry = computeDepthTelemetry(frame);

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E" }}>
      {/* === CH01 (0 - 1748f): コールドオープン＆2大パラドックス === */}
      <Sequence from={0} durationInFrames={1748}>
        <SeqFade render={(f, fp, d) => <DeepseaColdOpenScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH02 (1748 - 3968f): ブロブスカルピン実写真対比 → 浮袋3D X線比較 === */}
      <Sequence from={1748} durationInFrames={900}>
        <SeqFade render={(f, _, d) => <BlobfishComparisonScene frame={f} durationInFrames={d} />} />
      </Sequence>
      <Sequence from={2648} durationInFrames={1320}>
        <SeqFade render={(f, fp, d) => <SwimBladder3DXrayScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH03 (3968 - 6904f): シンカイクサウオ実写真 → 軟骨3D X線 → TMAO分子3D === */}
      <Sequence from={3968} durationInFrames={945}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_snailfish_deep_live.jpg"
              kicker="CHAPTER 03 • HADAL ZONE LIVE"
              title="シンカイクサウオの仲間（Liparidae）"
              subtitle="水深7,000〜8,000m超の暗黒を泳ぐ、半透明で華奢な超深海魚"
              accentColor="#F472B6"
              credit="Photo: OldMateWA (CC BY-SA 4.0 / Wikimedia Commons)"
              objectPosition="55% 65%"
            />
          )}
        />
      </Sequence>
      <Sequence from={4913} durationInFrames={375}>
        <SeqFade render={(f, fp, d) => <SnailfishXraySkeletonScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>
      <Sequence from={5288} durationInFrames={1616}>
        <SeqFade render={(f, fp, d) => <TmaoMolecularScene frame={f} fps={fp} durationInFrames={d} showHud />} />
      </Sequence>

      {/* === CH04 (6904 - 8572f): デメニギス実写真 → 液体ドーム＆回転管状眼3D === */}
      <Sequence from={6904} durationInFrames={685}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_barreleye.jpg"
              kicker="CHAPTER 04 • REAL WILDLIFE"
              title="デメニギス（Macropinna microstoma）"
              subtitle="手のひらサイズの体と、ガラスのように透き通る頭部ドーム"
              accentColor="#34D399"
              credit="Photo: Public domain / Wikimedia Commons"
              objectPosition="50% 48%"
              startScale={1.04}
              endScale={1.14}
            />
          )}
        />
      </Sequence>
      <Sequence from={7589} durationInFrames={983}>
        <SeqFade render={(f, fp, d) => <BarreleyeOptics3DScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH05 (8572 - 11103f): 水深8,200mの壁 浸透圧グラフ＆謎回収 === */}
      <Sequence from={8572} durationInFrames={2531}>
        <SeqFade render={(f) => <DepthLimit8200ChartScene frame={f} />} />
      </Sequence>

      {/* === CH06 (11103 - 13381f): 超深海ヨコエビ実写真 → アルミニウムの鎧3D === */}
      <Sequence from={11103} durationInFrames={863}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_hadal_amphipod.jpg"
              kicker="CHAPTER 06 • BEYOND THE FISH LIMIT"
              title="超深海ヨコエビの仲間（日本海溝標本）"
              subtitle="魚類すら絶える水深1万mの底で繁栄する甲殻類たち"
              accentColor="#38BDF8"
              credit="Photo: Hadal Zone (CC BY-SA 4.0 / Wikimedia Commons)"
              objectPosition="50% 50%"
            />
          )}
        />
      </Sequence>
      <Sequence from={11966} durationInFrames={1415}>
        <SeqFade render={(f, fp, d) => <AluminumArmor3DScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH07 (13381 - 14952f): まとめ（HUDレスTMAO 3D背景） === */}
      <Sequence from={13381} durationInFrames={1571}>
        <SeqFade render={(f, fp, d) => <DeepseaConclusionScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* Persistent Right-Edge Depth & Pressure Meter */}
      <DepthGaugeHud depthMeters={telemetry.depth} zoneLabel={telemetry.zone} />

      {/* Global Real-Audio-Synced Broadcast Subtitles */}
      <SubtitleOverlay frame={frame} fps={fps} cues={DEEPSEA_SUBTITLES} />

      {/* 4-Track Audio */}
      <FourTrackAudio
        narrationSrc="audio/deepsea_narration_full.mp3"
        bgmSrc="audio/deepsea_bgm_full.mp3"
        seCues={[
          { id: "se-ch02", fromFrame: 1748, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch03", fromFrame: 3968, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-tmao", fromFrame: 5288, src: "audio/se_cue.wav", volume: 0.48 },
          { id: "se-ch04", fromFrame: 6904, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch05", fromFrame: 8572, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch06", fromFrame: 11103, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch07", fromFrame: 13381, src: "audio/se_cue.wav", volume: 0.42 },
        ]}
      />
    </AbsoluteFill>
  );
};
