import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import timelineData from "../data/camouflageTimeline.json";
import { smoothstep } from "../core/prng";
import { SubtitleCue, SubtitleOverlay } from "../kit/hud/SubtitleOverlay";
import { FourTrackAudio } from "../kit/audio/FourTrackAudio";
import { BioSplitExplainScene } from "../kit/common/BioSplitExplainScene";
import { RealPhotoShowcaseScene } from "../kit/venom/VenomUpgradedScenes";
import {
  CamouflageConclusionScene,
  ChameleonNanocrystal3DScene,
  Chromatophore3DScene,
  GlassFrogBlood3DScene,
  OpticalModeHud,
} from "../kit/camouflage/CamouflageScenes";

const CAMO_SUBTITLES: SubtitleCue[] = timelineData.lines.map((l) => ({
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

function getOpticalIndex(frame: number): number {
  if (frame < 4209) return 0; // 色素胞 (CH01-CH02)
  if (frame < 6871) return 1; // 赤血球隠蔽 (CH03)
  if (frame < 9515) return 2; // ナノ結晶 (CH04)
  return 3; // 形態・超黒・まとめ (CH05-CH08)
}

/**
 * 『なぜ生き物は「一瞬で姿・色・形」を消せるのか？』全8章フル本編 (16,294f / 9分03秒)
 * - AGENTS.md §6 準拠: 8分以上 / 全解説50/50スプリット / 同一生物複数実写切替 / 実写コールドオープン
 */
export const CamouflageFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#02050B" }}>
      {/* === CH01 (0 - 1831f): ナレーション1対1同期の実写コールドオープン → 50/50 パラドックス === */}
      <Sequence from={0} durationInFrames={268}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/camo_cuttlefish_1.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="瞬きする間に、岩へと消えるコウイカ"
              subtitle="模様だけでなく、皮膚の凹凸まで0.2秒でコピーする"
              accentColor="#FACC15"
              credit="Photo: Victor Micallef (CC BY-SA 4.0)"
            />
          )}
        />
      </Sequence>
      <Sequence from={268} durationInFrames={274}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/camo_glassfrog_1.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="内臓まで透ける、ガラスのようなカエル"
              subtitle="赤い血が流れているはずなのに、なぜ透明になれるのか？"
              accentColor="#38BDF8"
              credit="Photo: Geoff Gallice (CC BY 2.0)"
            />
          )}
        />
      </Sequence>
      <Sequence from={542} durationInFrames={158}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/camo_chameleon_1.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="宝石のように体色を塗り替えるカメレオン"
              subtitle="絵の具ではなく、光の波長そのものを操る皮膚構造"
              accentColor="#34D399"
              credit="Photo: Charles J. Sharp (CC BY-SA 4.0)"
            />
          )}
        />
      </Sequence>
      <Sequence from={700} durationInFrames={167}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/camo_leafinsect_1.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="枯れ葉の虫食い穴まで再現するコノハムシ"
              subtitle="形だけでなく、風に揺れる動きまで完全に偽装する"
              accentColor="#34D399"
              credit="Photo: Bernard DUPONT (CC BY-SA 2.0)"
            />
          )}
        />
      </Sequence>
      <Sequence from={867} durationInFrames={964}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 01 • OPTICAL STEALTH"
              title="自然界が発明した、驚異の光学ステルス"
              accentColor="#38BDF8"
              mediaSide="right"
              photos={[
                { src: "media/camo_flamboyant.jpg", credit: "Photo: Rickard Zerpe (CC BY-SA 2.0)" },
                { src: "media/camo_glassfrog_2.jpg", credit: "Photo: A. Aury (CC BY-SA 4.0)" },
                { src: "media/camo_chameleon_2.jpg", credit: "Photo: Charles J. Sharp (CC BY-SA 4.0)" },
              ]}
              points={[
                {
                  label: "PARADOX 01 • 色盲の迷彩",
                  heading: "色が見えないのに完璧に色を合わせるタコ",
                  desc: "1種類の光受容体しか持たない頭足類が色をコピーできる理由。",
                  appearFrame: 20,
                },
                {
                  label: "PARADOX 02 • 消えた赤い血",
                  heading: "眠るとき「赤血球を肝臓に隠す」透明ガエル",
                  desc: "2022年サイエンス誌が明かした衝撃の透明化メカニズム。",
                  appearFrame: 280,
                },
                {
                  label: "ROADMAP • 4つの光学技術",
                  heading: "色素胞・赤血球隠蔽・ナノ結晶・超黒構造",
                  desc: "自然界が数億年かけて磨き上げたステルス設計図を解き明かす。",
                  appearFrame: 520,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH02 (1831 - 4209f): コウイカ・タコ 50/50複数実写 → 色素胞3D === */}
      <Sequence from={1831} durationInFrames={650}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 02 • CEPHALOPOD STEALTH"
              title="0.2秒で模様も凹凸も変える海の達人"
              accentColor="#FACC15"
              mediaSide="left"
              photos={[
                { src: "media/camo_cuttlefish_2.jpg", credit: "Photo: Rickard Zerpe (CC BY 2.0)" },
                { src: "media/camo_flamboyant.jpg", credit: "Photo: Rickard Zerpe (CC BY-SA 2.0)" },
              ]}
              points={[
                {
                  label: "SPEED • わずか0.2秒",
                  heading: "瞬きする間に背景へ完全に溶け込む",
                  desc: "脳の神経から皮膚へ直接指令が届き、人間が反応するより速く変身する。",
                  appearFrame: 20,
                },
                {
                  label: "3D TEXTURE • 乳頭突起",
                  heading: "色だけでなく「岩のトゲトゲ」まで立体再現",
                  desc: "皮膚の筋肉を盛り上げることで、光の影や立体感まで完全にコピーする。",
                  appearFrame: 260,
                },
              ]}
            />
          )}
        />
      </Sequence>
      <Sequence from={2481} durationInFrames={1728}>
        <SeqFade render={(f, fp, d) => <Chromatophore3DScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH03 (4209 - 6871f): グラスフロッグ 50/50複数実写 → 赤血球肝臓収納3D X線 === */}
      <Sequence from={4209} durationInFrames={1230}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 03 • TRANSPARENCY PARADOX"
              title="赤い血を持つ脊椎動物が透明になる謎"
              accentColor="#38BDF8"
              mediaSide="right"
              photos={[
                { src: "media/camo_glassfrog_1.jpg", credit: "Photo: Geoff Gallice (CC BY 2.0)" },
                { src: "media/camo_glassfrog_2.jpg", credit: "Photo: A. Aury (CC BY-SA 4.0)" },
              ]}
              points={[
                {
                  label: "HABITAT • 中南米の熱帯雨林",
                  heading: "葉の裏で眠ると、心臓の鼓動まで丸見えに",
                  desc: "ガラスのように透き通る体で、昼間の捕食者の目から逃れている。",
                  appearFrame: 30,
                },
                {
                  label: "THE PROBLEM • 赤血球の壁",
                  heading: "普通なら「赤い血液」が光を吸収して目立つ",
                  desc: "酸素を運ぶ赤血球が全身を流れる限り、完全な透明化は不可能なはずだった。",
                  appearFrame: 620,
                },
              ]}
            />
          )}
        />
      </Sequence>
      <Sequence from={5439} durationInFrames={1432}>
        <SeqFade render={(f, fp, d) => <GlassFrogBlood3DScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH04 (6871 - 9515f): カメレオン 50/50複数実写 → ナノ結晶3D光学 === */}
      <Sequence from={6871} durationInFrames={1180}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 04 • CHAMELEON MYTH"
              title="変色の主目的は「隠れるため」ではなかった"
              accentColor="#34D399"
              mediaSide="left"
              photos={[
                { src: "media/camo_chameleon_1.jpg", credit: "Photo: Charles J. Sharp (CC BY-SA 4.0)" },
                { src: "media/camo_chameleon_2.jpg", credit: "Photo: Charles J. Sharp (CC BY-SA 4.0)" },
              ]}
              points={[
                {
                  label: "COMMUNICATION • 感情と体温",
                  heading: "威嚇・求愛のサインや体温調節が主目的",
                  desc: "背景に合わせるよりも、仲間への感情表現として鮮やかに色を変える。",
                  appearFrame: 30,
                },
                {
                  label: "DISCOVERY • 2015年の常識覆し",
                  heading: "皮膚の色素を動かしているわけではなかった",
                  desc: "本当の正体は、皮膚の下に並ぶ「ナノ結晶の格子」だった。",
                  appearFrame: 640,
                },
              ]}
            />
          )}
        />
      </Sequence>
      <Sequence from={8051} durationInFrames={1464}>
        <SeqFade render={(f, fp, d) => <ChameleonNanocrystal3DScene frame={f} fps={fp} durationInFrames={d} showHud />} />
      </Sequence>

      {/* === CH05 (9515 - 11572f): コノハムシ＆ハナカマキリ 50/50複数実写 === */}
      <Sequence from={9515} durationInFrames={2057}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 05 • FORM & MOTION MIMICRY"
              title="「形」だけでなく「動き」まで偽装する達人"
              accentColor="#34D399"
              mediaSide="right"
              photos={[
                { src: "media/camo_leafinsect_1.jpg", credit: "Photo: Bernard DUPONT (CC BY-SA 2.0)" },
                { src: "media/camo_orchidmantis_1.jpg", credit: "Photo: MicrocosmicWorld (CC BY-SA 4.0)" },
              ]}
              points={[
                {
                  label: "LEAF INSECT • コノハムシ",
                  heading: "虫食い穴・枯れシミ・風に揺れる動きまで再現",
                  desc: "歩くときも小刻みに前後に揺れ、葉っぱの物理的な動きまでコピーする。",
                  appearFrame: 40,
                },
                {
                  label: "ORCHID MANTIS • ハナカマキリ",
                  heading: "本物の花以上に虫を引き寄せる「攻撃擬態」",
                  desc: "隠れるのではなく花びらになりすまし、獲物を自ら誘き寄せる。",
                  appearFrame: 1120,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH06 (11572 - 13381f): 超黒（ウルトラブラック）＆光学工学応用 50/50 === */}
      <Sequence from={11572} durationInFrames={1809}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 06 • ULTRA-BLACK & BIOMIMICRY"
              title="光を99.95%消し去る「超黒」と人間への応用"
              accentColor="#FB7185"
              mediaSide="left"
              photos={[
                { src: "media/camo_ultrablack_1.jpg", credit: "Photo: Dominic Sherony (CC BY-SA 2.0)", objectPosition: "48% 45%" },
                { src: "media/camo_cuttlefish_1.jpg", credit: "Photo: Victor Micallef (CC BY-SA 4.0)" },
              ]}
              points={[
                {
                  label: "LIGHT TRAP • 微細色素の迷路",
                  heading: "入り込んだ光を内部で反射させ完全に吸収",
                  desc: "明るい空の下でも立体感が消え、空間に黒い穴が開いたように見える。",
                  appearFrame: 60,
                },
                {
                  label: "TECHNOLOGY • 人間社会への応用",
                  heading: "太陽電池・宇宙望遠鏡の迷光防止へ活用",
                  desc: "自然界の光学設計が、最先端のエネルギー・宇宙技術を進化させている。",
                  appearFrame: 1100,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH07 (13381 - 14786f): 視覚と擬態の軍拡競争 50/50複数実写 === */}
      <Sequence from={13381} durationInFrames={1405}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 07 • EVOLUTIONARY ARMS RACE"
              title="「見抜く目」と「隠れる姿」の終わらない軍拡競争"
              accentColor="#38BDF8"
              mediaSide="right"
              photos={[
                { src: "media/camo_flamboyant.jpg", credit: "Photo: Rickard Zerpe (CC BY-SA 2.0)" },
                { src: "media/camo_chameleon_2.jpg", credit: "Photo: Charles J. Sharp (CC BY-SA 4.0)" },
                { src: "media/camo_orchidmantis_1.jpg", credit: "Photo: MicrocosmicWorld (CC BY-SA 4.0)" },
              ]}
              points={[
                {
                  label: "COEVOLUTION • 数億年の追いかけっこ",
                  heading: "捕食者の視力が上がるほど、ステルスも進化",
                  desc: "わずかな色の違いを見破る目が進化するたび、隠れる技術が極限まで磨かれた。",
                  appearFrame: 60,
                },
                {
                  label: "RESULT • 究極の光学設計図",
                  heading: "生き残った個体だけが次世代へ設計図を残した",
                  desc: "光と視覚をめぐる果てしない生存競争が、自然界のナノ技術を生んだ。",
                  appearFrame: 720,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH08 (14786 - 16294f): まとめ（HUDレス ナノ結晶3D背景） === */}
      <Sequence from={14786} durationInFrames={1508}>
        <SeqFade render={(f, fp, d) => <CamouflageConclusionScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* Persistent Right-Edge Optical Mode HUD */}
      <OpticalModeHud activeIndex={getOpticalIndex(frame)} />

      {/* Global Real-Audio-Synced Broadcast Subtitles */}
      <SubtitleOverlay frame={frame} fps={fps} cues={CAMO_SUBTITLES} />

      {/* 4-Track Audio */}
      <FourTrackAudio
        narrationSrc="audio/camouflage_narration_full.mp3"
        bgmSrc="audio/camouflage_bgm_full.mp3"
        seCues={[
          { id: "se-ch02", fromFrame: 1831, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch03", fromFrame: 4209, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch04", fromFrame: 6871, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch05", fromFrame: 9515, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch06", fromFrame: 11572, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch07", fromFrame: 13381, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch08", fromFrame: 14786, src: "audio/se_cue.wav", volume: 0.42 },
        ]}
      />
    </AbsoluteFill>
  );
};
