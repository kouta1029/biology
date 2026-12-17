import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import timelineData from "../data/parasiteTimeline.json";
import { smoothstep } from "../core/prng";
import { SubtitleCue, SubtitleOverlay } from "../kit/hud/SubtitleOverlay";
import { FourTrackAudio } from "../kit/audio/FourTrackAudio";
import { BioSplitExplainScene } from "../kit/common/BioSplitExplainScene";
import { RealPhotoShowcaseScene } from "../kit/venom/VenomUpgradedScenes";
import {
  HorizontalGeneTransfer3DScene,
  JewelWaspSurgery3DScene,
  ParasiteConclusionScene,
  ParasiteTargetHud,
  ZombieAntNetwork3DScene,
} from "../kit/parasite/ParasiteScenes";

const PARASITE_SUBTITLES: SubtitleCue[] = timelineData.lines.map((l) => ({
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

function getActiveTargetIndex(frame: number): number {
  if (frame < 4533) return 0; // 遺伝子 (CH01-CH02)
  if (frame < 7147) return 1; // 筋肉繊維 (CH03)
  if (frame < 9294) return 2; // 脳神経節 (CH04)
  if (frame < 10669) return 3; // 走光性 (CH05)
  if (frame < 12964) return 2; // 扁桃体・脳神経 (CH06 トキソプラズマ)
  return 1; // 進化・まとめ (CH07-08)
}

/**
 * 『なぜ「寄生生物」は宿主の脳を乗っ取って操縦できるのか？』v2 完全版（全8章 / 9分04秒 / 16,329f）
 * - AGENTS.md §6 準拠: 8分以上必須 / 全解説シーンで半分生物実写＋半分テキスト(50/50) / 同一生物複数カット切替
 */
export const ParasiteFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#03050B" }}>
      {/* === CH01 (0 - 2116f): ナレーション完全同期の実写コールドオープン → 50/50 パラドックス提示 === */}
      <Sequence from={0} durationInFrames={185}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_mantis.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="泳げないカマキリが、自ら川へ飛び込む"
              subtitle="自然界で起きている奇妙な「行動の乗っ取り」"
              accentColor="#FB7185"
              credit="Photo: Charles J. Sharp (CC BY-SA 4.0)"
            />
          )}
        />
      </Sequence>
      <Sequence from={185} durationInFrames={208}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_zombie_ant_hd.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="葉の裏に噛みつき、頭からキノコを生やすアリ"
              subtitle="決まった高さの葉脈に顎をロックされたまま動かなくなる"
              accentColor="#FB7185"
              credit="Photo: Aloony loon (CC BY 4.0)"
              objectPosition="55% 48%"
            />
          )}
        />
      </Sequence>
      <Sequence from={393} durationInFrames={162}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_mouse.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="天敵を恐れるはずのネズミが、恐怖を失う"
              subtitle="ネコの匂いへの本能的なブレーキが外れてしまう現象"
              accentColor="#FB7185"
              credit="Photo: Hans Hillewaert (CC BY-SA 3.0)"
            />
          )}
        />
      </Sequence>
      <Sequence from={555} durationInFrames={158}>
        <SeqFade
          render={(f, _, d) => (
            <RealPhotoShowcaseScene
              frame={f}
              durationInFrames={d}
              src="media/real_cat.jpg"
              kicker="CHAPTER 01 • COLD OPEN"
              title="自ら捕食者の目の前へと歩み寄ってしまう"
              subtitle="昆虫だけでなく哺乳類の世界でも起きる精密な行動操作"
              accentColor="#FB7185"
              credit="Photo: Bernard DUPONT (CC BY-SA 2.0)"
            />
          )}
        />
      </Sequence>
      <Sequence from={713} durationInFrames={1403}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 01 • BIOLOGICAL HIJACKING"
              title="脳を持たない寄生生物が、宿主を操縦する"
              accentColor="#FB7185"
              mediaSide="right"
              photos={[
                { src: "media/real_horsehair_worm.jpg", credit: "Photo: Gilles San Martin (CC BY-SA 2.0)" },
                { src: "media/real_zombie_ant_2.png", credit: "Photo: David P. Hughes et al. (CC BY 2.5)", objectPosition: "50% 45%" },
                { src: "media/real_jewel_wasp.jpg", credit: "Photo: Sharadpunita (CC BY-SA 3.0)", objectPosition: "50% 45%" },
              ]}
              points={[
                {
                  label: "PARADOX 01 • 脳なき操縦者",
                  heading: "小さな糸クズ・菌類・単細胞が行動を操る",
                  desc: "高度な脳を持たない極小の生き物が、宿主を死の行動へ導く。",
                  appearFrame: 20,
                },
                {
                  label: "PARADOX 02 • 最新研究の衝撃",
                  heading: "ゾンビアリ菌は「脳」には侵入していなかった",
                  desc: "従来の常識を覆す、脳を避けたまま体を動かす驚異の仕組み。",
                  appearFrame: 570,
                },
                {
                  label: "ROADMAP • 4つのハッキング手法",
                  heading: "遺伝子・筋肉・神経スイッチ・恐怖中枢",
                  desc: "昆虫から哺乳類まで操る分子レベルのカラクリを解き明かす。",
                  appearFrame: 940,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH02 (2116 - 4533f): カマキリ＆ハリガネムシ(50/50 複数4カット) → 水平伝播DNA 3D === */}
      <Sequence from={2116} durationInFrames={744}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 02 • HOST & PARASITE"
              title="カマキリを水辺へ導くハリガネムシ"
              accentColor="#FACC15"
              mediaSide="right"
              photos={[
                { src: "media/real_mantis.jpg", credit: "Photo: Charles J. Sharp (CC BY-SA 4.0)" },
                { src: "media/real_mantis_2.jpg", credit: "Photo: Christian Ferrer (CC BY-SA 4.0)" },
                { src: "media/real_horsehair_worm.jpg", credit: "Photo: Gilles San Martin (CC BY-SA 2.0)" },
                { src: "media/real_horsehair_worm_2.jpg", credit: "Photo: Markbenecke (CC BY-SA 4.0)" },
              ]}
              points={[
                {
                  label: "LIFE CYCLE • 繁殖の絶対条件",
                  heading: "陸上のカマキリを川や池へ導く",
                  desc: "体長数十cmに育ったハリガネムシは、水中でなければ繁殖できない。",
                  appearFrame: 20,
                },
                {
                  label: "TRIGGER • 水面の光",
                  heading: "「水平偏光」へ強烈に惹きつける",
                  desc: "寄生されたカマキリは、水面が反射する特定の光に向かって飛び込む。",
                  appearFrame: 320,
                },
              ]}
            />
          )}
        />
      </Sequence>
      <Sequence from={2860} durationInFrames={1673}>
        <SeqFade render={(f, fp, d) => <HorizontalGeneTransfer3DScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH03 (4533 - 7147f): ゾンビアリ菌(50/50 複数2カット) → 脳を避ける3D菌糸ネットワーク === */}
      <Sequence from={4533} durationInFrames={942}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 03 • ZOMBIE ANT FUNGUS"
              title="葉の裏に顎を固定させるゾンビアリ菌"
              accentColor="#FB7185"
              mediaSide="left"
              photos={[
                { src: "media/real_zombie_ant_hd.jpg", credit: "Photo: Aloony loon (CC BY 4.0)", objectPosition: "55% 48%" },
                { src: "media/real_zombie_ant_2.png", credit: "Photo: David P. Hughes et al. (CC BY 2.5)", objectPosition: "50% 45%" },
              ]}
              points={[
                {
                  label: "MICROCLIMATE • 地上約25cm",
                  heading: "菌の成長に最適な温度・湿度の葉へ登らせる",
                  desc: "感染したオオアリは巣を離れ、特定の高さの葉脈に強く噛みつく。",
                  appearFrame: 30,
                },
                {
                  label: "DEATH GRIP • 胞子散布",
                  heading: "顎をロックし、頭からキノコを伸ばす",
                  desc: "真下を通る仲間たちへ胞子を降り注ぐための完璧な発射台となる。",
                  appearFrame: 480,
                },
              ]}
            />
          )}
        />
      </Sequence>
      <Sequence from={5475} durationInFrames={1672}>
        <SeqFade render={(f, fp, d) => <ZombieAntNetwork3DScene frame={f} fps={fp} durationInFrames={d} showHud />} />
      </Sequence>

      {/* === CH04 (7147 - 9294f): エメラルドゴキブリバチ(50/50 複数2カット) → 2段階脳手術3D === */}
      <Sequence from={7147} durationInFrames={818}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 04 • JEWEL WASP"
              title="生きたまま獲物を操る宝石のハチ"
              accentColor="#34D399"
              mediaSide="right"
              photos={[
                { src: "media/real_jewel_wasp.jpg", credit: "Photo: Sharadpunita (CC BY-SA 3.0)", objectPosition: "50% 45%" },
                { src: "media/real_jewel_wasp_2.jpg", credit: "Photo: Dianakc (CC BY-SA 3.0)", objectPosition: "45% 55%" },
              ]}
              points={[
                {
                  label: "WHY NOT KILL? • 鮮度の維持",
                  heading: "殺さず「生きたまま」巣穴へ運ぶ理由",
                  desc: "普通に殺すと幼虫が食べる前に腐ってしまうため、生きた餌にする必要がある。",
                  appearFrame: 30,
                },
                {
                  label: "TECHNIQUE • 精密2段階刺針",
                  heading: "歩く力を残し「逃走意思」だけを消す",
                  desc: "胸の神経節と脳の特定領域へ連続して毒を打ち込む。",
                  appearFrame: 380,
                },
              ]}
            />
          )}
        />
      </Sequence>
      <Sequence from={7965} durationInFrames={1329}>
        <SeqFade render={(f, fp, d) => <JewelWaspSurgery3DScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* === CH05 (9294 - 10669f): ロイコクロリディウム (50/50 スプリット解説) === */}
      <Sequence from={9294} durationInFrames={1375}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 05 • SENSORY HIJACK"
              title="触角をイモムシに変える視覚ハイジャック"
              accentColor="#38BDF8"
              mediaSide="left"
              photos={[
                { src: "media/real_leucochloridium.jpg", credit: "Photo: AfroBrazilian (CC BY-SA 3.0)", objectPosition: "65% 52%" },
                { src: "media/real_leucochloridium.jpg", credit: "Photo: AfroBrazilian (CC BY-SA 3.0)", objectPosition: "35% 48%" },
              ]}
              points={[
                {
                  label: "MIMICRY • 脈動する触角",
                  heading: "鳥の大好物「イモムシ」そっくりに擬態",
                  desc: "鮮やかな緑と縞模様の袋がカタツムリの触角内で激しく脈動する。",
                  appearFrame: 40,
                },
                {
                  label: "PHOTOTAXIS • 走光性の書き換え",
                  heading: "暗所を好む習性を逆転させ、明るい葉上へ",
                  desc: "鳥に食べられることで、寄生虫は最終宿主である鳥の体内へ到達する。",
                  appearFrame: 680,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH06 (10669 - 12964f): NEW 哺乳類の脳を操るトキソプラズマ (50/50 ネズミ×ネコ複数写真) === */}
      <Sequence from={10669} durationInFrames={2295}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 06 • MAMMALIAN BRAIN HACK"
              title="哺乳類の「恐怖の回路」を書き換える単細胞"
              accentColor="#FB7185"
              mediaSide="right"
              photos={[
                { src: "media/real_mouse.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)", objectPosition: "45% 50%" },
                { src: "media/real_cat.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)", objectPosition: "52% 45%" },
                { src: "media/real_mouse.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)", objectPosition: "35% 42%" },
              ]}
              points={[
                {
                  label: "TOXOPLASMA • ネコ科が最終宿主",
                  heading: "天敵の匂いに対する「本能的な恐怖」が薄れる",
                  desc: "通常はネコの尿の匂いで即座に逃げるネズミが、警戒心を失ってしまう。",
                  appearFrame: 40,
                },
                {
                  label: "AMYGDALA • 扁桃体への影響",
                  heading: "恐怖を司る脳領域の神経活動が変化",
                  desc: "恐怖というブレーキを外されたネズミは捕食されやすくなり、ネコへ戻る。",
                  appearFrame: 960,
                },
                {
                  label: "INSIGHT • 単細胞生物の精密さ",
                  heading: "たった1つの細胞が哺乳類の行動すら変える",
                  desc: "脳を持たない微小な生物が、高度な哺乳類の神経回路を静かに操作する。",
                  appearFrame: 1700,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH07 (12964 - 14803f): 延長された表現型 (50/50 複数生物写真切替・文字だけスライド撤廃!) === */}
      <Sequence from={12964} durationInFrames={1839}>
        <SeqFade
          render={(f, _, d) => (
            <BioSplitExplainScene
              frame={f}
              durationInFrames={d}
              kicker="CHAPTER 07 • EXTENDED PHENOTYPE"
              title="なぜ脳を自作せず「宿主」を操るのか？"
              accentColor="#38BDF8"
              mediaSide="left"
              photos={[
                { src: "media/real_mantis_2.jpg", credit: "Photo: Christian Ferrer (CC BY-SA 4.0)" },
                { src: "media/real_zombie_ant_2.png", credit: "Photo: David P. Hughes et al. (CC BY 2.5)" },
                { src: "media/real_jewel_wasp_2.jpg", credit: "Photo: Dianakc (CC BY-SA 3.0)" },
                { src: "media/real_cat.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
              ]}
              points={[
                {
                  label: "CONCEPT • 延長された表現型",
                  heading: "宿主の体は、自分の遺伝子が操る「外部の道具」",
                  desc: "リチャード・ドーキンスが提唱した進化生物学の重要概念。",
                  appearFrame: 160,
                },
                {
                  label: "EFFICIENCY • 究極の省エネ戦略",
                  heading: "巨大な脳や体を自作せず、既存の配線に相乗り",
                  desc: "わずかな分子で宿主の神経・筋肉を動かすほうがはるかに高効率。",
                  appearFrame: 760,
                },
                {
                  label: "EVOLUTION • 数千万年の自然選択",
                  heading: "最も確実にスイッチを押せる分子だけが生き残った",
                  desc: "膨大な世代交代が、現在の精密なハッキング技術を磨き上げた。",
                  appearFrame: 1320,
                },
              ]}
            />
          )}
        />
      </Sequence>

      {/* === CH08 (14803 - 16329f): まとめ（HUDレス3D背景） === */}
      <Sequence from={14803} durationInFrames={1526}>
        <SeqFade render={(f, fp, d) => <ParasiteConclusionScene frame={f} fps={fp} durationInFrames={d} />} />
      </Sequence>

      {/* Right-Edge Hijack Target HUD */}
      <ParasiteTargetHud activeIndex={getActiveTargetIndex(frame)} />

      {/* Global Real-Audio-Synced Broadcast Subtitles */}
      <SubtitleOverlay frame={frame} fps={fps} cues={PARASITE_SUBTITLES} />

      {/* 4-Track Audio */}
      <FourTrackAudio
        narrationSrc="audio/parasite_narration_full.mp3"
        bgmSrc="audio/parasite_bgm_full.mp3"
        seCues={[
          { id: "se-ch02", fromFrame: 2116, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch03", fromFrame: 4533, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch04", fromFrame: 7147, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch05", fromFrame: 9294, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch06", fromFrame: 10669, src: "audio/se_cue.wav", volume: 0.45 },
          { id: "se-ch07", fromFrame: 12964, src: "audio/se_cue.wav", volume: 0.42 },
          { id: "se-ch08", fromFrame: 14803, src: "audio/se_cue.wav", volume: 0.42 },
        ]}
      />
    </AbsoluteFill>
  );
};
