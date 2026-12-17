import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import timelineData from "../data/venomTimeline.json";
import { smoothstep } from "../core/prng";
import { SubtitleCue, SubtitleOverlay } from "../kit/hud/SubtitleOverlay";
import { FourTrackAudio } from "../kit/audio/FourTrackAudio";
import {
  OctopusXrayHeroScene,
  ScienceCardScene,
  TtxMacroVideoScene,
  TtxVsBtxSplitScene,
  VenomColdOpenScene,
  VenomMysteryQuestionScene,
  VenomVsPoisonScene,
} from "../kit/venom/VenomScenes";
import {
  ConeSnailHarpoonScene,
  FrogXrayHeroScene,
  Ld50ParadoxChartScene,
  MedicalCallbackScene,
  OutbackDesertTerrainScene,
  RealPhotoShowcaseScene,
  VenomTrio3DScaleScene,
} from "../kit/venom/VenomUpgradedScenes";

const VENOM_SUBTITLES: SubtitleCue[] = timelineData.lines.map((l) => ({
  id: l.id,
  startSec: l.start_sec,
  endSec: l.end_sec,
  text: l.text,
}));

const SeqWrapper: React.FC<{
  render: (frame: number, fps: number, durationInFrames: number) => React.ReactNode;
}> = ({ render }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fadeIn = smoothstep(0, 10, frame);
  const fadeOut = 1 - smoothstep(durationInFrames - 10, durationInFrames, frame);
  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      {render(frame, fps, durationInFrames)}
    </AbsoluteFill>
  );
};

/**
 * 『なぜ「弱者」ほど最強の猛毒を持つのか？』全7章フル本編コンポジション（9.0/10 視聴者レビュー反映・完全版）
 * - CH01: 実3D 3種勢揃いX線スケール比較（白背景カード撤廃）
 * - CH02: 実3D ヒョウモンダコX線 ＋ TTX 3D分子マクロ
 * - CH03: 実3D ヤドクガエルX線 ＋ TTX vs BTX 2画面3D比較 ＋ 謎回収
 * - CH04: 実3D アンボイナガイX線 ＋ 毒の銛射出 ＋ 武器化インスリン拡散
 * - CH05: 豪州赤砂漠3D地形フライスルー ＋ LD50 vs 実際の被害リスク 2D比較グラフ
 * - CH06: 創薬カード ＋ CH02チャネル3D CG の医療グリーン伏線回収
 * - CH07: 総括エンディング
 */
export const VenomFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#03060C" }}>
      {/* === CH01 (0 - 2316f) === */}
      <Sequence from={0} durationInFrames={604}>
        <SeqWrapper render={(f, _, d) => <VenomColdOpenScene frame={f} durationInFrames={d} />} />
      </Sequence>
      <Sequence from={604} durationInFrames={379}>
        <SeqWrapper render={(f, _, d) => <VenomMysteryQuestionScene frame={f} durationInFrames={d} />} />
      </Sequence>
      {/* 改善④: 実3Dモデル3種勢揃い（暗黒スタジオ統一） */}
      <Sequence from={983} durationInFrames={394}>
        <SeqWrapper render={(f, fp, d) => <VenomTrio3DScaleScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>
      <Sequence from={1377} durationInFrames={386}>
        <SeqWrapper render={(f) => <VenomVsPoisonScene frame={f} />} />
      </Sequence>
      <Sequence from={1763} durationInFrames={553}>
        <SeqWrapper
          render={(f) => (
            <ScienceCardScene
              frame={f}
              kicker="CHAPTER 01 • ROADMAP"
              title="これからたどる、小さな生き物たちの分子のドラマ"
              accent="#00E5FF"
              points={[
                {
                  label: "CHAPTER 02–03",
                  heading: "神経スイッチを真逆に壊す2つの毒",
                  desc: "「閉じる毒（TTX）」と「開きっぱなしにする毒（BTX）」の驚異の対比。",
                  revealFrame: 20,
                },
                {
                  label: "CHAPTER 04–05",
                  heading: "魚を低血糖にする海の狙撃手と砂漠の毒蛇",
                  desc: "イモガイの毒の銛・武器化インスリンと、乾燥地の一撃必殺。",
                  revealFrame: 155,
                },
                {
                  label: "CHAPTER 06–07",
                  heading: "猛毒が「命を救う薬」に変わる逆転劇",
                  desc: "恐ろしいほど精密な毒分子が、なぜ次世代医薬品の設計図になるのか。",
                  revealFrame: 270,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH02 (2316 - 4785f): 実写真(V02_L01) → 3D X線透視(V02_L02) → TTX 3D分子 === */}
      <Sequence from={2316} durationInFrames={454}>
        <SeqWrapper
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_blue_ringed_octopus.jpg"
              kicker="CHAPTER 02 • REAL WILDLIFE"
              title="ヒョウモンダコ（Hapalochlaena）"
              subtitle="危険を感じた瞬間、体中に蛍光ブルーの警告リングが浮かび上がる"
              accentColor="#00E5FF"
              credit="Photo: Rickard Zerpe (CC BY 2.0 / Wikimedia Commons)"
            />
          )}
        />
      </Sequence>
      <Sequence from={2770} durationInFrames={306}>
        <SeqWrapper render={(f, fp, d) => <OctopusXrayHeroScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>
      <Sequence from={3076} durationInFrames={792}>
        <SeqWrapper render={() => <TtxMacroVideoScene />} />
      </Sequence>
      <Sequence from={3868} durationInFrames={917}>
        <SeqWrapper
          render={(f) => (
            <ScienceCardScene
              frame={f}
              kicker="CHAPTER 02 • BORROWED WEAPON"
              title="猛毒は「借り物」だった——細菌由来の蓄積"
              accent="#00E5FF"
              points={[
                {
                  label: "FACT • 自前ではない",
                  heading: "フグもタコも自分で作っていない",
                  desc: "テトロドトキシンは、彼ら自身の遺伝子でゼロから合成されたものではないと考えられている。",
                  revealFrame: 15,
                },
                {
                  label: "ORIGIN • 生産者",
                  heading: "海の細菌が生み出した毒",
                  desc: "もともと海洋細菌などが合成した物質が、食物連鎖や後部唾液腺での共生を通じて体内へ取り込まれる。",
                  revealFrame: 315,
                },
                {
                  label: "NEXT MYSTERY",
                  heading: "同じ扉を「真逆」に壊す生き物とは？",
                  desc: "栓をして閉じる毒に対し、扉を無理やりこじ開けるもう一つの猛毒へ。",
                  revealFrame: 660,
                },
              ]}
              note="※TTXの起源・蓄積経路は種によって異なり、共生細菌説・食物連鎖説の双方が研究されている"
            />
          )}
        />
      </Sequence>

      {/* === CH03 (4785 - 7487f): 実写真(V03_L01) → 3D X線透視(V03_L02) → 2画面比較 === */}
      <Sequence from={4785} durationInFrames={319}>
        <SeqWrapper
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_poison_dart_frog.jpg"
              kicker="CHAPTER 03 • REAL WILDLIFE"
              title="モウドクフキヤガエル（Phyllobates terribilis）"
              subtitle="コロンビア多雨林に暮らす体長5cmの黄金カエル"
              accentColor="#FACC15"
              credit="Photo: Fungus Guy (CC BY-SA 4.0 / Wikimedia Commons)"
            />
          )}
        />
      </Sequence>
      <Sequence from={5104} durationInFrames={195}>
        <SeqWrapper render={(f, fp, d) => <FrogXrayHeroScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>
      <Sequence from={5299} durationInFrames={773}>
        <SeqWrapper render={(f) => <TtxVsBtxSplitScene frame={f} />} />
      </Sequence>
      <Sequence from={6072} durationInFrames={1415}>
        <SeqWrapper
          render={(f) => (
            <ScienceCardScene
              frame={f}
              kicker="CHAPTER 03 • MYSTERY RESOLVED"
              title="冒頭の謎を解明：無毒化の理由と「毒スポンジ」"
              accent="#FACC15"
              points={[
                {
                  label: "ANSWER 01 • 無毒化の正体",
                  heading: "野生の餌（甲虫・アリ）由来",
                  desc: "毒の材料を森の小型節足動物から得ているため、野生の餌を食べない動物園では毒が消えてしまう。",
                  revealFrame: 20,
                },
                {
                  label: "ANSWER 02 • なぜ死なない？",
                  heading: "毒スポンジタンパク質＋耐性",
                  desc: "毒をスポンジのように包み込んで無害化する特殊なタンパク質や神経側の耐性など、幾重もの安全装置を備える。",
                  revealFrame: 525,
                },
              ]}
              note="※近年の分子生理学研究（サキシフィリン様タンパク質による毒捕捉モデル等）に基づく解説"
            />
          )}
        />
      </Sequence>

      {/* === CH04 (7487 - 9506f): 実写真(V04_L01) → 実3D X線透視＋毒の銛射出＋インスリン === */}
      <Sequence from={7487} durationInFrames={317}>
        <SeqWrapper
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_cone_snail.jpg"
              kicker="CHAPTER 04 • REAL SPECIMEN"
              title="アンボイナガイ（Conus geographus）"
              subtitle="美しい網目模様の殻を持つ、海で最も精巧な狙撃手"
              accentColor="#FB7185"
              credit="Photo: Amada44 (CC BY-SA 3.0 / Wikimedia Commons)"
            />
          )}
        />
      </Sequence>
      <Sequence from={7804} durationInFrames={1702}>
        <SeqWrapper render={(f, fp, d) => <ConeSnailHarpoonScene frame={f} fps={fp} durationInFrames={d} frameOffset={317} />} />
      </Sequence>

      {/* === CH05 (9506 - 11615f): 豪州赤砂漠3D地形 → ナイリクタイパン実写真 → LD50グラフ === */}
      <Sequence from={9506} durationInFrames={145}>
        <SeqWrapper render={(f, fp, d) => <OutbackDesertTerrainScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>
      <Sequence from={9651} durationInFrames={135}>
        <SeqWrapper
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_inland_taipan.jpg"
              kicker="CHAPTER 05 • REAL WILDLIFE"
              title="ナイリクタイパン（Oxyuranus microlepidotus）"
              subtitle="オーストラリア内陸の乾燥地帯に暮らす陸上最強クラスの毒蛇"
              accentColor="#F59E0B"
              credit="Photo: Rangertug (CC BY-SA 4.0 / Wikimedia Commons)"
              objectPosition="78% 48%"
              startScale={1.18}
              endScale={1.26}
            />
          )}
        />
      </Sequence>
      <Sequence from={9786} durationInFrames={818}>
        <SeqWrapper render={(f) => <Ld50ParadoxChartScene frame={f} />} />
      </Sequence>
      <Sequence from={10604} durationInFrames={1011}>
        <SeqWrapper
          render={(f) => (
            <ScienceCardScene
              frame={f}
              kicker="CHAPTER 05 • EVOLUTIONARY NECESSITY"
              title="過酷な乾燥地が求めた「一撃必殺」"
              accent="#F59E0B"
              points={[
                {
                  label: "ENVIRONMENT • 希少な獲物",
                  heading: "逃がせば次の機会はない",
                  desc: "乾燥地帯では小型哺乳類に出会える機会そのものが貴重で、巣穴へ逃げられれば餓死に直結する。",
                  revealFrame: 15,
                },
                {
                  label: "SURVIVAL • 反撃リスクの回避",
                  heading: "傷つかず一瞬で仕留める極限進化",
                  desc: "反撃で自分が傷つけば命取り。だからこそ最小限の接触で即座に無力化する最強の毒が有利に働いた。",
                  revealFrame: 270,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH06 (11615 - 13010f): 創薬2事例 ＋ 改善③ 3Dチャネル医療グリーン伏線回収 === */}
      <Sequence from={11615} durationInFrames={477}>
        <SeqWrapper
          render={(f) => (
            <ScienceCardScene
              frame={f}
              kicker="CHAPTER 06 • FROM VENOM TO MEDICINE"
              title="猛毒が「命を救う薬」に変わる逆転劇"
              accent="#34D399"
              points={[
                {
                  label: "MEDICINE 01 • イモガイ毒",
                  heading: "強力な鎮痛薬（ジコノチド）",
                  desc: "モルヒネでも抑えにくい激しい痛みを和らげる医療用鎮痛薬として実用化。",
                  revealFrame: 15,
                },
                {
                  label: "MEDICINE 02 • 毒ヘビ研究",
                  heading: "高血圧治療薬（カプトプリル等）",
                  desc: "血圧を下げる毒ヘビ成分の研究が、世界中で使われる降圧薬の開発につながった。",
                  revealFrame: 256,
                },
              ]}
            />
          )}
        />
      </Sequence>
      <Sequence from={12092} durationInFrames={918}>
        <SeqWrapper render={(f, fp, d) => <MedicalCallbackScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH07 (13010 - 14000f): まとめ === */}
      <Sequence from={13010} durationInFrames={990}>
        <SeqWrapper
          render={(f) => (
            <ScienceCardScene
              frame={f}
              kicker="CHAPTER 07 • CONCLUSION"
              title="猛毒は「弱者」が発明した最も精密なテクノロジー"
              accent="#38BDF8"
              bgImage="media/venom_thumb_bg.jpg"
              points={[
                {
                  label: "CLOSE • 閉じる毒",
                  heading: "ヒョウモンダコ（TTX）",
                  desc: "海の細菌由来の毒で、神経の扉に栓をする。",
                  revealFrame: 12,
                },
                {
                  label: "OPEN • 開く毒",
                  heading: "モウドクフキヤガエル（BTX）",
                  desc: "森の餌由来の毒で、扉を強制開放する。",
                  revealFrame: 75,
                },
                {
                  label: "SNIPE • 攻めの毒",
                  heading: "イモガイ・ナイリクタイパン",
                  desc: "過酷な環境で生き抜くための、一撃必殺の化学戦術。",
                  revealFrame: 145,
                },
              ]}
              note="生態アーカイブ｜音声：VOICEVOX（青山龍星）"
            />
          )}
        />
      </Sequence>

      {/* Global Real-Audio-Synced Broadcast Subtitles */}
      <SubtitleOverlay frame={frame} fps={fps} cues={VENOM_SUBTITLES} />

      {/* 4-Track Audio */}
      <FourTrackAudio
        narrationSrc="audio/venom_narration_full.mp3"
        bgmSrc="audio/venom_bgm_full.mp3"
        seCues={[
          { id: "se-hook", fromFrame: 312, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch02", fromFrame: 2316, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch03", fromFrame: 4785, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-split", fromFrame: 5299, src: "audio/se_cue.wav", volume: 0.55 },
          { id: "se-ch04", fromFrame: 7487, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-harpoon", fromFrame: 7804, src: "audio/se_cue.wav", volume: 0.55 },
          { id: "se-ch05", fromFrame: 9506, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch06", fromFrame: 11615, src: "audio/se_cue.wav", volume: 0.45 },
        ]}
      />
    </AbsoluteFill>
  );
};
