import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { TOKENS } from "../core/tokens";
import { lerp, smoothstep } from "../core/prng";
import {
  BioStatusHud,
  HypothesisBadge,
  MatchupCard,
  PatchNotesCard,
  ScaleAndBiomeBar,
  SpatialVideoCallout,
  TierBoardScene,
  TierEntry,
  TierRank,
} from "../kit/gamify";
import timeline from "../data/carnivoreTierTimeline.json";

interface TimelineLine {
  id: string;
  chapter: string;
  prosody: string;
  start_frame: number;
  end_frame: number;
  text: string;
}

const LINES = timeline.lines as TimelineLine[];
const MUTES = timeline.bgm_mute_windows as { start_frame: number; end_frame: number }[];
const ALL_RANKS: TierRank[] = ["S", "A", "B", "C", "D", "F", "RAID"];
const EVAL_RULE = "4軸平均（狩猟効率・身体・適応力・防衛力）＋弱点減点(-1段)";

const TIER_ITEMS: Record<string, TierEntry> = {
  panda: {
    id: "panda",
    name: "ジャイアントパンダ",
    tier: "F",
    photoSrc: "media/c8_panda_2_thumb.jpg",
    tag: "40→-1段・竹専食転向",
  },
  cheetah: {
    id: "cheetah",
    name: "チーター",
    tier: "D",
    photoSrc: "media/c8_cheetah_2_thumb.jpg",
    tag: "45点・時速100km紙装甲",
  },
  wilddog: {
    id: "wilddog",
    name: "リカオン",
    tier: "C",
    photoSrc: "media/c8_wilddog_1_thumb.jpg",
    tag: "64点・狩猟効率94/軽量",
  },
  lion: {
    id: "lion",
    name: "ライオン",
    tier: "B",
    photoSrc: "media/c8_lion_1_thumb.jpg",
    tag: "74点・サバンナ特化",
  },
  leopard: {
    id: "leopard",
    name: "ヒョウ",
    tier: "B",
    photoSrc: "media/c8_leopard_2_thumb.jpg",
    tag: "73点・樹上セーフハウス",
  },
  tiger: {
    id: "tiger",
    name: "トラ",
    tier: "A",
    photoSrc: "media/c8_tiger_1_thumb.jpg",
    tag: "82点・単体スペック98",
  },
  grizzly: {
    id: "grizzly",
    name: "ヒグマ（グリズリー）",
    tier: "A",
    photoSrc: "media/c8_grizzly_2_thumb.jpg",
    tag: "88→-1段・冬眠ペナルティ",
  },
  hyena: {
    id: "hyena",
    name: "ブチハイエナ",
    tier: "A",
    photoSrc: "media/c8_hyena_1_thumb.jpg",
    tag: "83点・自力狩猟＆クラン",
  },
  wolf: {
    id: "wolf",
    name: "ハイイロオオカミ",
    tier: "S",
    photoSrc: "media/c8_wolf_2_thumb.jpg",
    tag: "87点・単独S・北半球制覇",
  },
  elephant: {
    id: "elephant",
    name: "アフリカゾウ",
    tier: "RAID",
    photoSrc: "media/c8_elephant_1_thumb.jpg",
    tag: "レイドボス・最大6トン級",
  },
};

const CHAPTER_LABELS: Record<string, string> = {
  C01: "CH01 導入・4軸評価ルール",
  C02: "CH02 [F] ジャイアントパンダ",
  C03: "CH03 [D] チーター vs ハイエナ",
  C04: "CH04 [C] リカオン（狩猟効率94）",
  C05: "CH05 [B] ライオン＆ヒョウ",
  C06: "CH06 [A] ライオン vs トラ",
  C07: "CH07 [A] ヒグマ＆ブチハイエナ",
  C08: "CH08 [単独S] ヒグマ vs オオカミ",
  C09: "CH09 [別枠] RAID BOSS アフリカゾウ",
  C10: "CH10 最終Tier表＆総括",
};

const SFX_EVENTS: { from: number; file: string; vol: number }[] = [
  { from: 290, file: "audio/sfx_ui_pop.wav", vol: 0.55 },
  { from: 750, file: "audio/sfx_ui_pop.wav", vol: 0.55 },
  { from: 2945, file: "audio/sfx_nerf_down.wav", vol: 0.65 },
  { from: 2980, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 4560, file: "audio/sfx_ui_pop.wav", vol: 0.6 },
  { from: 4945, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 7330, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 9000, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 10260, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 10720, file: "audio/sfx_ui_pop.wav", vol: 0.62 },
  { from: 12590, file: "audio/sfx_rank_stamp.wav", vol: 0.68 },
  { from: 14400, file: "audio/sfx_nerf_down.wav", vol: 0.65 },
  { from: 15780, file: "audio/sfx_rank_stamp.wav", vol: 0.68 },
  { from: 16180, file: "audio/sfx_ui_pop.wav", vol: 0.62 },
  // S-Rank Climax Bumper & Reveal
  { from: 16945, file: "audio/sfx_buff_up.wav", vol: 0.74 },
  { from: 17360, file: "audio/sfx_rank_stamp.wav", vol: 0.74 },
  { from: 19065, file: "audio/sfx_buff_up.wav", vol: 0.72 },
  { from: 19100, file: "audio/sfx_rank_stamp.wav", vol: 0.72 },
  // Raid Boss Emergency Alert Bumper & Reveal
  { from: 19480, file: "audio/sfx_nerf_down.wav", vol: 0.75 },
  { from: 19515, file: "audio/sfx_ui_pop.wav", vol: 0.68 },
  { from: 20920, file: "audio/sfx_rank_stamp.wav", vol: 0.72 },
  { from: 21380, file: "audio/sfx_rank_stamp.wav", vol: 0.68 },
];

/**
 * 第8作『陸上肉食獣サーバー 最強Tier表』（6:2:2 実映像新標準）
 * - 全58ブロック（12分28.8秒 / 22,464フレーム）
 * - 20本の商用可実映像プロキシを土台に、導入・ステータス・対戦カードのすべてで実映像を再生！
 * - 5段階ダイナミックRPG BGM＋単独S／レイドボス全画面クライマックススライド搭載
 */
export const CarnivoreTierFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const activeLine = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);
  const lastStartedLine = [...LINES].reverse().find((l) => frame >= l.start_frame);
  const currentChapter = activeLine?.chapter ?? lastStartedLine?.chapter ?? "C01";

  const isMuted = MUTES.some((w) => frame >= w.start_frame && frame <= w.end_frame);
  const bgmVol = isMuted ? 0.03 : 0.24;

  // Hypothesis / Ongoing scientific debate badge (strictly anchored to C08_L07)
  const showHypothesis =
    frame >= 18442 && frame <= 19025
      ? "※栄養カスケードの影響度については研究者の間でも議論継続中"
      : null;

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      {/* Audio Tracks */}
      <Audio src={staticFile("audio/carnivore_tier_narration_full.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/carnivore_tier_bgm_full.mp3")} volume={bgmVol} />
      {SFX_EVENTS.map((ev, i) => (
        <Sequence key={i} from={ev.from} durationInFrames={36}>
          <Audio src={staticFile(ev.file)} volume={ev.vol} />
        </Sequence>
      ))}

      {/* ================= CH01: 0..1168 (Real-Video Cold Open + 4-Axis Rules) ================= */}
      <Sequence from={0} durationInFrames={145}>
        <SpatialVideoCallout
          frame={frame}
          durationInFrames={145}
          videoSrc="media/c8_lion_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_lion_1_thumb.jpg"
          credit="Wikimedia Commons / ZDF (CC BY 4.0)"
          depthTag="陸上肉食獣サーバー・最強候補？"
          headline="百獣の王ライオンは本当にSランクか？"
          subline="サバンナの象徴は最強の環境覇者なのか"
          accentColor="#FACC15"
        />
      </Sequence>
      <Sequence from={145} durationInFrames={142}>
        <SpatialVideoCallout
          frame={frame - 145}
          durationInFrames={142}
          videoSrc="media/c8_tiger_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_tiger_1_thumb.jpg"
          credit="Wikimedia Commons (CC BY-SA 2.0)"
          depthTag="陸上肉食獣サーバー・最強候補？"
          headline="それとも単体最強のトラ？"
          subline="体重300kg級のソロアタッカーが頂点なのか"
          accentColor="#F97316"
        />
      </Sequence>
      <Sequence from={287} durationInFrames={180}>
        <TierBoardScene
          frame={frame - 287}
          title="陸上肉食獣サーバー 最強Tier表（速報）"
          evaluationRule="単独Sを制したのはネコ科でもクマ科でもない意外なハンター"
          ranks={ALL_RANKS}
          highlightRanks={["S"]}
          entries={[]}
        />
      </Sequence>
      <Sequence from={467} durationInFrames={130}>
        <SpatialVideoCallout
          frame={frame - 467}
          durationInFrames={130}
          videoSrc="media/c8_wolf_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_wolf_2_thumb.jpg"
          credit="NPS Yellowstone (Public Domain)"
          depthTag="単独Sランク候補"
          headline="ネコ科でもクマ科でもない王者"
          subline="北半球全域を制した究極のパーティ連携ビルド"
          accentColor="#FF3B30"
        />
      </Sequence>
      <Sequence from={597} durationInFrames={145}>
        <SpatialVideoCallout
          frame={frame - 597}
          durationInFrames={145}
          videoSrc="media/c8_elephant_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_elephant_1_thumb.jpg"
          credit="Wikimedia Commons (CC BY 2.0)"
          depthTag="ランク外：草食系レイドボス"
          headline="ルールごと吹き飛ばす体重6トン級"
          subline="肉食獣の常識を物理で無力化する絶対不可侵の存在"
          accentColor="#E11D48"
        />
      </Sequence>
      {/* 742..1168: 4-Axis Rules & Title Card */}
      <Sequence from={742} durationInFrames={426}>
        <AbsoluteFill style={{ backgroundColor: "#030712", padding: "54px 72px 210px 72px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Img
            src={staticFile("media/c8_lion_1_thumb.jpg")}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.22,
              transform: `scale(${lerp(1.02, 1.1, (frame - 742) / 426)})`,
            }}
          />
          <div style={{ position: "relative", zIndex: 5 }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: "#FFE600", letterSpacing: "0.14em" }}>
              生態アーカイブ・環境メタ解析 / CARNIVORE TIER LIST
            </div>
            <div style={{ fontSize: 56, fontWeight: 900, color: "#FFFFFF", marginTop: 8, lineHeight: 1.15 }}>
              陸上肉食獣サーバー 最強Tier表
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#BAE6FD", marginTop: 8 }}>
              全9種＋別枠レイドボスを「4軸スコア＋弱点減点」で完全格付け
            </div>
          </div>
          <div style={{ position: "relative", zIndex: 5, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
            {[
              { k: "01", name: "狩猟効率", desc: "成功率・戦術の汎用性", col: "#38BDF8" },
              { k: "02", name: "身体スペック", desc: "サイズ・咬合力・機動力", col: "#F97316" },
              { k: "03", name: "生存・適応力", desc: "環境適応・省エネ・分布域", col: "#22C55E" },
              { k: "04", name: "防衛・対抗力", desc: "天敵耐性・獲物防衛・連携", col: "#FACC15" },
            ].map((ax, idx) => {
              const op = smoothstep(idx * 18, idx * 18 + 20, frame - 742);
              return (
                <div
                  key={ax.k}
                  style={{
                    opacity: op,
                    transform: `translateY(${(1 - op) * 18}px)`,
                    background: "rgba(9, 15, 29, 0.92)",
                    border: `2px solid ${ax.col}`,
                    borderRadius: 14,
                    padding: "20px 22px",
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 900, color: ax.col }}>AXIS {ax.k}</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: "#FFFFFF", marginTop: 6 }}>{ax.name}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#CBD5E1", marginTop: 6 }}>{ax.desc}</div>
                </div>
              );
            })}
          </div>
          <div
            style={{
              position: "relative",
              zIndex: 5,
              background: "rgba(15, 23, 42, 0.94)",
              border: "2px solid rgba(255, 230, 0, 0.55)",
              borderRadius: 12,
              padding: "14px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 19,
              fontWeight: 900,
              color: "#FFE600",
            }}
          >
            <span>ランク閾値：S ≥ 85 ／ A = 75〜84 ／ B = 65〜74 ／ C = 55〜64 ／ D = 40〜54 ／ F &lt; 40</span>
            <span style={{ color: "#FCA5A5" }}>※致命的弱点で -1段ペナルティ</span>
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* ================= CH02: 1168..3352 (Fランク ジャイアントパンダ 40→-1段 F) ================= */}
      <Sequence from={1168} durationInFrames={356}>
        <SpatialVideoCallout
          frame={frame - 1168}
          durationInFrames={356}
          videoSrc="media/c8_panda_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_panda_1_thumb.jpg"
          credit="Wikimedia Commons (CC BY 2.0)"
          depthTag="大前提：進化の仕組み"
          headline="進化は「選んで振る」のではない"
          subline="※環境の中で結果的に生き残ったビルドをゲーム用語で可視化します"
          accentColor="#38BDF8"
        />
      </Sequence>
      <Sequence from={1524} durationInFrames={795}>
        <SpatialVideoCallout
          frame={frame - 1524}
          durationInFrames={795}
          videoSrc="media/c8_panda_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_panda_2_thumb.jpg"
          credit="Wikimedia Commons (CC BY 2.0)"
          depthTag="分類：食肉目クマ科（肉食獣サーバー登録キャラ）"
          headline="衝撃のFランク「ジャイアントパンダ」"
          subline="犬歯も消化管も肉食ベースのまま、食事の約99%を竹へ全振りした異端ビルド"
          accentColor="#A855F7"
          callouts={[
            { xPct: 58, yPct: 48, label: "食事の約99%が竹", sub: "1日10〜16時間採食", appearFrame: 360 },
          ]}
        />
      </Sequence>
      <Sequence from={2319} durationInFrames={606}>
        <BioStatusHud
          frame={frame - 2319}
          durationInFrames={606}
          speciesName="ジャイアントパンダ"
          scientificName="Ailuropoda melanoleuca"
          buildClass="狩猟放棄・竹専食転向ビルド"
          tier="F"
          videoSrc="media/c8_panda_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_panda_1_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY 2.0)"
          accentColor="#A855F7"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 5, highlight: true },
            { key: "PHY", label: "身体スペック", value: 62 },
            { key: "ADP", label: "生存・適応力", value: 48 },
            { key: "DEF", label: "防衛・対抗力", value: 45 },
          ]}
          scoreLine={{ score: 40, rawTier: "D", penalty: "肉食獣サーバーでの狩猟放棄(-1段)", finalTier: "F", appearFrame: 40 }}
          skills={[
            { type: "PASSIVE", name: "うま味受容体(TAS1R1)機能喪失", desc: "肉のうま味を感じる遺伝子が不活性化し肉食への意欲オフ" },
            { type: "PASSIVE", name: "超省エネ低代謝", desc: "低栄養の竹で1日10〜16時間採食して生き延びる省電力設計" },
          ]}
        />
      </Sequence>
      <Sequence from={2925} durationInFrames={427}>
        <TierBoardScene
          frame={frame - 2925}
          title="陸上肉食獣 Tier表（1/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[TIER_ITEMS.panda]}
          spotlightId="panda"
          spotlightSummary="素点40点から狩猟放棄ペナルティ(-1段) → Fランク配置！食肉目とは思えない前代未聞の転向。"
        />
      </Sequence>

      {/* ================= CH03: 3352..5332 (Dランク チーター 45点 ＋ マッチアップ#1) ================= */}
      <Sequence from={3352} durationInFrames={795}>
        <SpatialVideoCallout
          frame={frame - 3352}
          durationInFrames={795}
          videoSrc="media/c8_cheetah_2.mp4"
          videoLoopFrames={300}
          photoSrc="media/c8_cheetah_2_thumb.jpg"
          credit="Wikimedia Commons (CC BY 3.0)"
          depthTag="短距離最高時速 100km前後（90〜110km級）"
          headline="サバンナ最速の紙装甲「チーター」"
          subline="引っ込められないスパイク爪＆軽量化で加速に一点振りしたガラスキャノン"
          accentColor="#38BDF8"
          callouts={[
            { xPct: 35, yPct: 58, label: "加速全振り・紙装甲", sub: "格闘パワーは大型最弱級", appearFrame: 380 },
          ]}
        />
      </Sequence>
      <Sequence from={4147} durationInFrames={400}>
        <BioStatusHud
          frame={frame - 4147}
          durationInFrames={400}
          speciesName="チーター"
          scientificName="Acinonyx jubatus"
          buildClass="時速100km一点特化・ガラスキャノン"
          tier="D"
          videoSrc="media/c8_cheetah_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_cheetah_1_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 2.0)"
          accentColor="#38BDF8"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 58 },
            { key: "PHY", label: "身体スペック", value: 54 },
            { key: "ADP", label: "生存・適応力", value: 42 },
            { key: "DEF", label: "防衛・対抗力", value: 26, highlight: true },
          ]}
          scoreLine={{ score: 45, rawTier: "D", finalTier: "D", appearFrame: 35 }}
          skills={[
            { type: "ACTIVE", name: "数秒で時速100km加速", desc: "しなる背骨と半収納スパイク爪による陸上最速スプリント" },
            { type: "PASSIVE", name: "紙装甲＆遺伝的多様性低下", desc: "軽量化の代償で格闘戦が極弱、獲物防衛に失敗しやすい" },
          ]}
        />
      </Sequence>
      <Sequence from={4547} durationInFrames={375}>
        <MatchupCard
          frame={frame - 4547}
          durationInFrames={375}
          title="マッチアップ①：チーター vs ブチハイエナ"
          subtitle="命がけで仕留めた獲物を横取りされる「ルート横取り（盗食）」の現実"
          left={{
            name: "チーター",
            roleTag: "紙装甲スプリンター（被盗食側）",
            videoSrc: "media/c8_cheetah_2.mp4",
            videoLoopFrames: 300,
            photoSrc: "media/c8_cheetah_2_thumb.jpg",
            color: "#38BDF8",
            weapon: "時速100kmの加速力は最強だが、狩り直後は疲労し格闘戦不可",
            advantage: "LOSE",
          }}
          right={{
            name: "ブチハイエナ",
            roleTag: "骨砕きクラン（横取り側）",
            videoSrc: "media/c8_hyena_1.mp4",
            videoLoopFrames: 330,
            photoSrc: "media/c8_hyena_1_thumb.jpg",
            color: "#F97316",
            weapon: "圧倒的な体格・咬合力と群れでチーターから獲物を奪取",
            advantage: "WIN",
          }}
          verdictText="相性判定：ブチハイエナ圧倒的有利（チーターはケガ回避のため撤退一択）"
        />
      </Sequence>
      <Sequence from={4922} durationInFrames={410}>
        <TierBoardScene
          frame={frame - 4922}
          title="陸上肉食獣 Tier表（2/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[TIER_ITEMS.panda, TIER_ITEMS.cheetah]}
          spotlightId="cheetah"
          spotlightSummary="4軸平均 45点 → Dランク配置。圧倒的速度と引き換えに防衛力と遺伝的多様性を失ったロマン型。"
        />
      </Sequence>

      {/* ================= CH04: 5332..7666 (Cランク リカオン 64点 ＋ 狩猟成功率グラフ) ================= */}
      <Sequence from={5332} durationInFrames={842}>
        <SpatialVideoCallout
          frame={frame - 5332}
          durationInFrames={842}
          videoSrc="media/c8_wilddog_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_wilddog_1_thumb.jpg"
          credit="Wikimedia Commons (CC BY 3.0)"
          depthTag="狩猟効率 94点・10頭前後の最強リレー戦術"
          headline="狩猟成功率トップ級「リカオン」"
          subline="獲物を交互に追い立てる高度なチーム連携で成功率60〜85%前後（研究条件差あり）"
          accentColor="#22C55E"
        />
      </Sequence>
      <Sequence from={6174} durationInFrames={330}>
        <ScaleAndBiomeBar
          frame={frame - 6174}
          biomeName="アフリカ・サバンナ（チーム連携メタ）"
          biomeCondition="ライオン・ハイエナによる盗食リスク＆生息地分断（IUCN EN）"
          biomeColor="#22C55E"
          compareTitle="大型肉食獣の狩猟成功率比較（目安・最大100%基準）"
          photoSrc="media/c8_wilddog_2_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 2.0)"
          scale="linear"
          axisNote="※各研究の観測条件・群れ規模により幅があります（バー長は相対比較の目安）"
          items={[
            { label: "ライオン（単独時）", note: "概ね2割前後", value: 22, unitText: "約 20%" },
            { label: "チーター", note: "条件により約40〜50%", value: 45, unitText: "約 45%" },
            { label: "リカオン（群れ）", note: "約60〜85%と報告", value: 75, unitText: "60〜85%", highlight: true },
          ]}
        />
      </Sequence>
      <Sequence from={6504} durationInFrames={804}>
        <BioStatusHud
          frame={frame - 6504}
          durationInFrames={804}
          speciesName="リカオン"
          scientificName="Lycaon pictus"
          buildClass="最強リレー狩猟・軽量パーティビルド"
          tier="C"
          videoSrc="media/c8_wilddog_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_wilddog_2_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 2.0)"
          accentColor="#22C55E"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 94, highlight: true },
            { key: "PHY", label: "身体スペック", value: 46, highlight: true },
            { key: "ADP", label: "生存・適応力", value: 52 },
            { key: "DEF", label: "防衛・対抗力", value: 64 },
          ]}
          scoreLine={{ score: 64, rawTier: "C", finalTier: "C", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "リレー持久追跡（成功率トップ級）", desc: "10頭前後のチーム連携で獲物を追い詰め、子ども・負傷者へ食料分配" },
            { type: "PASSIVE", name: "軽量ボディの壁（20〜30kg）", desc: "ライオン・ハイエナとの直接競合と生息地分断（IUCN EN）が足かせ" },
          ]}
        />
      </Sequence>
      <Sequence from={7308} durationInFrames={358}>
        <TierBoardScene
          frame={frame - 7308}
          title="陸上肉食獣 Tier表（3/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[TIER_ITEMS.panda, TIER_ITEMS.cheetah, TIER_ITEMS.wilddog]}
          spotlightId="wilddog"
          spotlightSummary="4軸平均 64点 → Cランク配置。狩猟効率94点は全種トップだが体格差と絶滅危惧リスクが壁。"
        />
      </Sequence>

      {/* ================= CH05: 7666..10688 (Bランク ライオン 74点 ＆ ヒョウ 73点) ================= */}
      <Sequence from={7666} durationInFrames={845}>
        <SpatialVideoCallout
          frame={frame - 7666}
          durationInFrames={845}
          videoSrc="media/c8_lion_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_lion_1_thumb.jpg"
          credit="Wikimedia Commons / ZDF (CC BY 4.0)"
          depthTag="ネコ科唯一の本格的プライド（群れ）ビルド"
          headline="百獣の王「ライオン」がまさかのBランク？"
          subline="メスたちの連携狩猟とオスの縄張り防衛は強力だが、大型群れの維持コストが重い"
          accentColor="#FACC15"
        />
      </Sequence>
      <Sequence from={8511} durationInFrames={835}>
        <BioStatusHud
          frame={frame - 8511}
          durationInFrames={835}
          speciesName="ライオン"
          scientificName="Panthera leo"
          buildClass="プライド連携・サバンナ特化型ビルド"
          tier="B"
          videoSrc="media/c8_lion_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_lion_2_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 4.0)"
          accentColor="#FACC15"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 64 },
            { key: "PHY", label: "身体スペック", value: 88, highlight: true },
            { key: "ADP", label: "生存・適応力", value: 64 },
            { key: "DEF", label: "防衛・対抗力", value: 80 },
          ]}
          scoreLine={{ score: 74, rawTier: "B", finalTier: "B", appearFrame: 35 }}
          skills={[
            { type: "ACTIVE", name: "プライド（群れ）制圧", desc: "ネコ科唯一の本格的集団戦。サバンナの開けた草原では絶大な防衛力" },
            { type: "PASSIVE", name: "高維持費＆マップ限定", desc: "単独狩猟成功率は概ね2割前後。密林や寒冷地では汎用性が低下" },
          ]}
        />
      </Sequence>
      <Sequence from={9346} durationInFrames={515}>
        <SpatialVideoCallout
          frame={frame - 9346}
          durationInFrames={515}
          videoSrc="media/c8_leopard_2.mp4"
          videoLoopFrames={235}
          photoSrc="media/c8_leopard_2_thumb.jpg"
          credit="Wikimedia Commons (CC BY-SA 4.0)"
          depthTag="アフリカ〜アジア・都市近郊まで適応（適応力88）"
          headline="究極の万能ステルス「ヒョウ」"
          subline="サバンナ・熱帯林・山地までスポーンできる最強クラスの汎用ソロキャラ"
          accentColor="#FACC15"
        />
      </Sequence>
      <Sequence from={9861} durationInFrames={465}>
        <BioStatusHud
          frame={frame - 9861}
          durationInFrames={465}
          speciesName="ヒョウ"
          scientificName="Panthera pardus"
          buildClass="樹上セーフハウス・万能ステルス暗殺者"
          tier="B"
          videoSrc="media/c8_leopard_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_leopard_1_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY 3.0)"
          accentColor="#FACC15"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 72 },
            { key: "PHY", label: "身体スペック", value: 70 },
            { key: "ADP", label: "生存・適応力", value: 88, highlight: true },
            { key: "DEF", label: "防衛・対抗力", value: 62 },
          ]}
          scoreLine={{ score: 73, rawTier: "B", finalTier: "B", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "樹上セーフハウス", desc: "体重級の獲物を木の上へ引き上げ、ライオン・ハイエナの横取りを大幅回避" },
            { type: "PASSIVE", name: "隠密運用必須", desc: "大型肉食獣との正面衝突ではパワー負けするためステルス徹底" },
          ]}
        />
      </Sequence>
      <Sequence from={10326} durationInFrames={362}>
        <TierBoardScene
          frame={frame - 10326}
          title="陸上肉食獣 Tier表（5/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[TIER_ITEMS.panda, TIER_ITEMS.cheetah, TIER_ITEMS.wilddog, TIER_ITEMS.lion, TIER_ITEMS.leopard]}
          spotlightId="lion"
          spotlightSummary="ライオン（74点）＆ヒョウ（73点）が堅実なBランク！ここから上位Aランクの怪物たちが登場。"
        />
      </Sequence>

      {/* ================= CH06: 10688..12915 (マッチアップ#2 ライオン vs トラ ＆ Aランク トラ 82点) ================= */}
      <Sequence from={10688} durationInFrames={418}>
        <MatchupCard
          frame={frame - 10688}
          durationInFrames={418}
          title="マッチアップ②：ライオン vs トラ（永遠の論争）"
          subtitle="サバンナの集団王者か、密林の単体最強か――Aランク領域へ突入！"
          left={{
            name: "ライオン",
            roleTag: "集団戦・プライド王者（Bランク）",
            videoSrc: "media/c8_lion_1.mp4",
            videoLoopFrames: 330,
            photoSrc: "media/c8_lion_1_thumb.jpg",
            color: "#FACC15",
            weapon: "群れによる集団防衛は強力だが、単体体格と隠密性で劣る",
            advantage: "LOSE",
          }}
          right={{
            name: "トラ",
            roleTag: "現生ネコ科最大・単体最強（Aランク）",
            videoSrc: "media/c8_tiger_1.mp4",
            videoLoopFrames: 330,
            photoSrc: "media/c8_tiger_1_thumb.jpg",
            color: "#F97316",
            weapon: "アムールトラ雄は平均180〜200kg超・最大300kg級の圧倒的筋力",
            advantage: "WIN",
          }}
          verdictText="1対1タイマン判定：体格・筋力・単独完結力でトラ有利（ただしソロ特有の弱点も）"
        />
      </Sequence>
      <Sequence from={11106} durationInFrames={792}>
        <BioStatusHud
          frame={frame - 11106}
          durationInFrames={792}
          speciesName="トラ"
          scientificName="Panthera tigris"
          buildClass="現生ネコ科最大・完全無欠ソロアタッカー"
          tier="A"
          videoSrc="media/c8_tiger_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_tiger_2_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY 3.0)"
          accentColor="#F97316"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 72 },
            { key: "PHY", label: "身体スペック", value: 98, highlight: true },
            { key: "ADP", label: "生存・適応力", value: 66 },
            { key: "DEF", label: "防衛・対抗力", value: 92 },
          ]}
          scoreLine={{ score: 82, rawTier: "A", finalTier: "A", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "単体スペック98（最大300kg級）", desc: "遊泳も得意で大型シカ・イノシシ・小型クマ類まで単独制圧" },
            { type: "PASSIVE", name: "完全ソロの致命的リスク", desc: "仲間がいないため大ケガ＝即ゲームオーバー。森林減少も痛手" },
          ]}
        />
      </Sequence>
      <Sequence from={11898} durationInFrames={666}>
        <PatchNotesCard
          frame={frame - 11898}
          versionTag="SOLO RISK / トラ Aランク判定"
          title="なぜ最強クラスのトラがSではなくAなのか"
          subtitle="単体戦闘力は全種トップ級だが、ソロビルド特有の生存リスクが壁"
          photoSrc="media/c8_tiger_1_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 2.0)"
          changes={[
            { kind: "BUFF", stat: "現生ネコ科最大のパワー", delta: "身体スペック 98", detail: "1対1の正面戦・密林アンブッシュ・水辺対応のすべてが高水準" },
            { kind: "NERF", stat: "ケガ即終了のソロ構造", delta: "回復サポートなし", detail: "群れによるケアがなく、狩りの負傷がそのまま餓死リスクに直結" },
            { kind: "NERF", stat: "森林減少＆密猟圧", delta: "個体数減少", detail: "広大な単独縄張りが必要なため環境変化に極めて弱い" },
          ]}
        />
      </Sequence>
      <Sequence from={12564} durationInFrames={351}>
        <TierBoardScene
          frame={frame - 12564}
          title="陸上肉食獣 Tier表（6/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[
            TIER_ITEMS.panda,
            TIER_ITEMS.cheetah,
            TIER_ITEMS.wilddog,
            TIER_ITEMS.lion,
            TIER_ITEMS.leopard,
            TIER_ITEMS.tiger,
          ]}
          spotlightId="tiger"
          spotlightSummary="4軸平均 82点 → 堂々のAランク！単体最強だがソロのリスクでSに一歩届かず。"
        />
      </Sequence>

      {/* ================= CH07: 12915..16148 (Aランク ヒグマ 88→-1段A ＆ ブチハイエナ 83点) ================= */}
      <Sequence from={12915} durationInFrames={775}>
        <SpatialVideoCallout
          frame={frame - 12915}
          durationInFrames={775}
          videoSrc="media/c8_grizzly_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_grizzly_2_thumb.jpg"
          credit="Wikimedia Commons (CC BY-SA 4.0)"
          depthTag="陸上最大級の雑食重戦車タンク（数百kg級）"
          headline="素点88点（S級）の怪物「ヒグマ」"
          subline="サケ・木の実・草・肉まで食す究極のリソース管理と強靭な打撃力"
          accentColor="#F97316"
        />
      </Sequence>
      <Sequence from={13690} durationInFrames={982}>
        <BioStatusHud
          frame={frame - 13690}
          durationInFrames={982}
          speciesName="ヒグマ（グリズリー）"
          scientificName="Ursus arctos"
          buildClass="雑食重戦車タンク・素点S級の怪物"
          tier="A"
          videoSrc="media/c8_grizzly_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_grizzly_1_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 4.0)"
          accentColor="#F97316"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 70 },
            { key: "PHY", label: "身体スペック", value: 98, highlight: true },
            { key: "ADP", label: "生存・適応力", value: 90 },
            { key: "DEF", label: "防衛・対抗力", value: 94 },
          ]}
          scoreLine={{
            score: 88,
            rawTier: "S",
            penalty: "数か月の冬眠（強制ログアウト）＆高維持費(-1段)",
            finalTier: "A",
            appearFrame: 45,
          }}
          skills={[
            { type: "ULTIMATE", name: "雑食リソース管理＋重装甲", desc: "肉・魚・植物まで何でもエネルギー源にする超高安定ビルド" },
            { type: "PASSIVE", name: "冬眠ペナルティ（-1段）", desc: "寒冷地で冬の数か月強制ログアウト＋莫大なカロリー維持コスト" },
          ]}
        />
      </Sequence>
      <Sequence from={14672} durationInFrames={662}>
        <SpatialVideoCallout
          frame={frame - 14672}
          durationInFrames={662}
          videoSrc="media/c8_hyena_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_hyena_1_thumb.jpg"
          credit="Wikimedia Commons (CC BY-SA 2.0)"
          depthTag="誤解を完全払拭！地域により約60〜90%を自力狩猟"
          headline="隠れ最強格「ブチハイエナ」"
          subline="「卑怯な死肉あさり」は映画の誤解。実は超優秀なハンター＆骨砕きクラン！"
          accentColor="#F97316"
        />
      </Sequence>
      <Sequence from={15334} durationInFrames={420}>
        <BioStatusHud
          frame={frame - 15334}
          durationInFrames={420}
          speciesName="ブチハイエナ"
          scientificName="Crocuta crocuta"
          buildClass="骨砕き咬合力・母系クラン統率ビルド"
          tier="A"
          videoSrc="media/c8_hyena_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_hyena_2_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 2.0)"
          accentColor="#F97316"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 82, highlight: true },
            { key: "PHY", label: "身体スペック", value: 80 },
            { key: "ADP", label: "生存・適応力", value: 84 },
            { key: "DEF", label: "防衛・対抗力", value: 86 },
          ]}
          scoreLine={{ score: 83, rawTier: "A", finalTier: "A", appearFrame: 30 }}
          skills={[
            { type: "ACTIVE", name: "骨砕き咬合力＆骨髄回収", desc: "他肉食獣が残す硬い骨まで砕き、資源を100%回収する驚異の効率" },
            { type: "ULTIMATE", name: "メス主導クラン組織", desc: "最大数十頭の結束でライオンのプライドとも真っ向勝負" },
          ]}
        />
      </Sequence>
      <Sequence from={15754} durationInFrames={394}>
        <TierBoardScene
          frame={frame - 15754}
          title="陸上肉食獣 Tier表（8/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[
            TIER_ITEMS.panda,
            TIER_ITEMS.cheetah,
            TIER_ITEMS.wilddog,
            TIER_ITEMS.lion,
            TIER_ITEMS.leopard,
            TIER_ITEMS.tiger,
            TIER_ITEMS.grizzly,
            TIER_ITEMS.hyena,
          ]}
          spotlightId="hyena"
          spotlightSummary="トラ（82）・ヒグマ（88→-1段）・ブチハイエナ（83）がAランク集結！残るは空席の単独S枠のみ。"
        />
      </Sequence>

      {/* ================= CH08: 16148..19470 (マッチアップ#3 → Sランククライマックススライド → 単独S オオカミ) ================= */}
      <Sequence from={16148} durationInFrames={785}>
        <MatchupCard
          frame={frame - 16148}
          durationInFrames={785}
          title="頂上マッチアップ③：ヒグマ vs ハイイロオオカミ"
          subtitle="イエローストーンで実際に起きる「単体最強タンク vs 究極のパーティ連携」"
          left={{
            name: "ヒグマ（グリズリー）",
            roleTag: "単体最強重戦車タンク（Aランク）",
            videoSrc: "media/c8_grizzly_2.mp4",
            videoLoopFrames: 330,
            photoSrc: "media/c8_grizzly_2_thumb.jpg",
            color: "#F97316",
            weapon: "1対1なら圧倒的パワーで優勢。獲物横取りも辞さない重装甲",
            advantage: "EVEN",
          }}
          right={{
            name: "ハイイロオオカミ",
            roleTag: "究極のパック波状攻撃（単独S）",
            videoSrc: "media/c8_wolf_2.mp4",
            videoLoopFrames: 330,
            photoSrc: "media/c8_wolf_2_thumb.jpg",
            color: "#FF3B30",
            weapon: "前後から交互に牽制する組織戦＆冬眠なしの通年稼働",
            advantage: "WIN",
          }}
          verdictText="環境メタ総合判定：単体最強のヒグマに対し、通年稼働×北半球制覇のオオカミが単独Sへ！"
        />
      </Sequence>
      {/* 16933..17350: FULL-SCREEN CLIMAX BUMPER SLIDE — SOLE S-RANK REVEAL */}
      <Sequence from={16933} durationInFrames={417}>
        {(() => {
          const lf = frame - 16933;
          const fadeIn = smoothstep(0, 18, lf);
          const pulse = 0.5 + 0.5 * Math.sin(lf / 5);
          const sweepX = ((lf * 1.4) % 160) - 30;
          return (
            <AbsoluteFill
              style={{
                background: "radial-gradient(circle at 50% 42%, #450A0A 0%, #1C0505 45%, #02060E 100%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "40px 90px 210px 90px",
                gap: 20,
                opacity: fadeIn,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: `${sweepX}%`,
                  width: "26%",
                  height: 6,
                  background: "linear-gradient(90deg, transparent, #FFE600, transparent)",
                }}
              />
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: "0.24em",
                  color: "#FFE600",
                  background: "rgba(127, 29, 29, 0.85)",
                  border: "2px solid #FFE600",
                  borderRadius: 999,
                  padding: "6px 26px",
                }}
              >
                FINAL CLIMAX ／ 単独トップ発表
              </div>
              <div
                style={{
                  width: 170,
                  height: 170,
                  borderRadius: 28,
                  background: "linear-gradient(135deg, #991B1B 0%, #DC2626 100%)",
                  border: "6px solid #FFE600",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: `0 0 ${45 + pulse * 35}px rgba(255, 230, 0, ${0.5 + pulse * 0.35})`,
                  transform: `scale(${0.96 + pulse * 0.06})`,
                }}
              >
                <span style={{ fontSize: 22, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.14em" }}>TIER</span>
                <span style={{ fontSize: 96, fontWeight: 900, color: "#FFE600", lineHeight: 0.95 }}>S</span>
              </div>
              <div style={{ fontSize: 54, fontWeight: 900, color: "#FFFFFF", textAlign: "center", textShadow: "0 6px 28px rgba(0,0,0,0.9)" }}>
                陸上肉食獣サーバー 真の王者、解禁
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#FCA5A5", letterSpacing: "0.06em" }}>
                ネコ科でもクマ科でもない「単独 S ランク（87点）」の正体とは――
              </div>
            </AbsoluteFill>
          );
        })()}
      </Sequence>
      <Sequence from={17350} durationInFrames={675}>
        <SpatialVideoCallout
          frame={frame - 17350}
          durationInFrames={675}
          videoSrc="media/c8_wolf_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_wolf_2_thumb.jpg"
          credit="NPS Yellowstone (Public Domain)"
          depthTag="単独Sランク・北半球全域バイオーム適応（適応力96）"
          headline="単独Sランク王者「ハイイロオオカミ」"
          subline="ツンドラ・針葉樹林・草原・乾燥地帯まで制覇した究極の汎用パックビルド"
          accentColor="#FF3B30"
        />
      </Sequence>
      <Sequence from={18025} durationInFrames={1015}>
        <BioStatusHud
          frame={frame - 18025}
          durationInFrames={1015}
          speciesName="ハイイロオオカミ"
          scientificName="Canis lupus"
          buildClass="単独Sランク・北半球制覇パック連携ビルド"
          tier="S"
          videoSrc="media/c8_wolf_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_wolf_1_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY 3.0)"
          accentColor="#FF3B30"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 86 },
            { key: "PHY", label: "身体スペック", value: 74 },
            { key: "ADP", label: "生存・適応力", value: 96, highlight: true },
            { key: "DEF", label: "防衛・対抗力", value: 92, highlight: true },
          ]}
          scoreLine={{ score: 87, rawTier: "S", finalTier: "S", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "家族パック連携＆持久追跡", desc: "体重30〜60kgでヘラジカやバイソンを組織撃破・冬眠なしで通年稼働" },
            { type: "ACTIVE", name: "生態系影響力（栄養カスケード研究）", desc: "イエローストーン再導入で注目（※影響の大きさは議論継続中）" },
          ]}
        />
      </Sequence>
      <Sequence from={19040} durationInFrames={430}>
        <TierBoardScene
          frame={frame - 19040}
          title="単独Sランク確定！ハイイロオオカミ（87点）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          highlightRanks={["S"]}
          entries={[
            TIER_ITEMS.panda,
            TIER_ITEMS.cheetah,
            TIER_ITEMS.wilddog,
            TIER_ITEMS.lion,
            TIER_ITEMS.leopard,
            TIER_ITEMS.tiger,
            TIER_ITEMS.grizzly,
            TIER_ITEMS.hyena,
            TIER_ITEMS.wolf,
          ]}
          spotlightId="wolf"
          spotlightSummary="4軸平均 87点 → 単独Sランク制覇！北半球全域への適応力とパックの知性が頂点に。"
        />
      </Sequence>

      {/* ================= CH09: 19470..21350 (緊急警報スライド → 別枠RAID BOSS アフリカゾウ) ================= */}
      <Sequence from={19470} durationInFrames={424}>
        {(() => {
          const lf = frame - 19470;
          const fadeIn = smoothstep(0, 14, lf);
          const flash = 0.5 + 0.5 * Math.sin(lf / 3.5);
          return (
            <AbsoluteFill
              style={{
                background: `radial-gradient(circle at 50% 44%, rgba(159, 18, 57, ${0.42 + flash * 0.25}) 0%, #09020A 68%, #02060E 100%)`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "40px 90px 210px 90px",
                gap: 20,
                opacity: fadeIn,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 18,
                  background: "repeating-linear-gradient(-45deg, #E11D48 0px, #E11D48 22px, #02060E 22px, #02060E 44px)",
                  opacity: 0.75 + flash * 0.25,
                }}
              />
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 900,
                  letterSpacing: "0.22em",
                  color: "#FFE600",
                  background: "#9F1239",
                  border: "3px solid #FFE600",
                  borderRadius: 10,
                  padding: "8px 32px",
                  boxShadow: `0 0 ${24 + flash * 26}px rgba(225, 29, 72, 0.85)`,
                }}
              >
                ⚠ WARNING ／ EMERGENCY ALERT ⚠
              </div>
              <div style={{ fontSize: 64, fontWeight: 900, color: "#FFFFFF", textAlign: "center", textShadow: "0 8px 30px rgba(225,29,72,0.85)" }}>
                RAID BOSS 接近中
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: "#FDA4AF", textAlign: "center" }}>
                ランク外：肉食獣のルールを物理で粉砕する「草食系レイドボス」検知
              </div>
              <div
                style={{
                  marginTop: 6,
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "2px solid #E11D48",
                  borderRadius: 12,
                  padding: "10px 28px",
                  fontSize: 20,
                  fontWeight: 800,
                  color: "#FECDD3",
                }}
              >
                THREAT LEVEL: MAX ／ 体重最大 6トン級（ライオンの20〜30倍）
              </div>
            </AbsoluteFill>
          );
        })()}
      </Sequence>
      <Sequence from={19894} durationInFrames={590}>
        <SpatialVideoCallout
          frame={frame - 19894}
          durationInFrames={590}
          videoSrc="media/c8_elephant_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_elephant_1_thumb.jpg"
          credit="Wikimedia Commons (CC BY 2.0)"
          depthTag="体高 3m超 ／ 体重 最大約6トン級（陸上最大の移動要塞）"
          headline="草食系レイドボス「アフリカゾウ」"
          subline="ライオンの群れすら健康な成獣には手出し不能。牙と鼻の一撃で弾き飛ばす"
          accentColor="#E11D48"
        />
      </Sequence>
      <Sequence from={20484} durationInFrames={410}>
        <ScaleAndBiomeBar
          frame={frame - 20484}
          biomeName="アフリカ大陸・絶対不可侵の移動要塞"
          biomeCondition="巨体ゆえ1日100kg超の採食コスト＆乾季の広域移動負荷"
          biomeColor="#E11D48"
          compareTitle="体重スケール比較（比例目盛・雄大型個体目安）"
          photoSrc="media/c8_elephant_2_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 2.0)"
          scale="linear"
          axisNote="※成獣雄の大型個体目安（比例目盛）：アフリカゾウはトラ・ライオンの20〜30倍"
          items={[
            { label: "ハイイロオオカミ（単独S）", note: "30〜60kg前後", value: 50, unitText: "約 50 kg" },
            { label: "アムールトラ（ネコ科最大）", note: "大型雄 200〜300kg級", value: 250, unitText: "約 250 kg" },
            { label: "アフリカゾウ（RAID BOSS）", note: "最大 6トン級", value: 6000, unitText: "最大 6,000 kg", highlight: true },
          ]}
        />
      </Sequence>
      <Sequence from={20894} durationInFrames={456}>
        <BioStatusHud
          frame={frame - 20894}
          durationInFrames={456}
          speciesName="アフリカゾウ"
          scientificName="Loxodonta africana"
          buildClass="絶対不可侵・草食系レイドボス（ランク外）"
          tier="RAID"
          videoSrc="media/c8_elephant_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/c8_elephant_2_thumb.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA 2.0)"
          accentColor="#E11D48"
          stats={[
            { key: "HNT", label: "狩猟効率", value: 0, unknown: true },
            { key: "PHY", label: "身体スペック", value: 100, highlight: true },
            { key: "ADP", label: "環境改変力", value: 96 },
            { key: "DEF", label: "対肉食獣防衛", value: 100, highlight: true },
          ]}
          scoreLine={{ score: null, rawTier: "RAID", finalTier: "RAID", appearFrame: 30 }}
          skills={[
            { type: "ULTIMATE", name: "最大6トン級・移動要塞", desc: "健康な成獣はライオンの群れすら正面攻略不可の絶対的サイズ" },
            { type: "PASSIVE", name: "生態系エンジニア", desc: "樹木を倒し水場を作り、サバンナの地形と植生そのものを書き換える" },
          ]}
        />
      </Sequence>

      {/* ================= CH10: 21350..22464 (最終Tier表【完全版】＋ 二択コメント誘導 ＋ 次回予告) ================= */}
      <Sequence from={21350} durationInFrames={1114}>
        <TierBoardScene
          frame={frame - 21350}
          title="陸上肉食獣サーバー 最終Tier表【完全版】"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          highlightRanks={["S"]}
          entries={[
            TIER_ITEMS.panda,
            TIER_ITEMS.cheetah,
            TIER_ITEMS.wilddog,
            TIER_ITEMS.lion,
            TIER_ITEMS.leopard,
            TIER_ITEMS.tiger,
            TIER_ITEMS.grizzly,
            TIER_ITEMS.hyena,
            TIER_ITEMS.wolf,
            TIER_ITEMS.elephant,
          ]}
          spotlightId="wolf"
          spotlightSummary="単独Sはハイイロオオカミ（87点）。単体の筋力ではなく、北半球全域への適応力とパックの知性が最強の条件。"
        />
        {frame >= 21930 && (
          <AbsoluteFill
            style={{
              background: "rgba(2, 6, 14, 0.86)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "40px 90px 210px 90px",
              gap: 24,
              opacity: smoothstep(21930, 21955, frame),
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 900, color: "#FFE600", letterSpacing: "0.14em" }}>
              コメント欄で議論しよう！ / COMMUNITY DEBATE
            </div>
            <div style={{ fontSize: 46, fontWeight: 900, color: "#FFFFFF", textAlign: "center", lineHeight: 1.3 }}>
              「素点88点のヒグマ」は冬眠ペナルティ込みで
              <br />
              <span style={{ color: "#F97316" }}>Aランク</span> か <span style={{ color: "#FF3B30" }}>Sランク</span> か？
            </div>
            <div
              style={{
                background: "rgba(15, 23, 42, 0.94)",
                border: "2.5px solid #38BDF8",
                borderRadius: 16,
                padding: "18px 36px",
                fontSize: 26,
                fontWeight: 900,
                color: "#BAE6FD",
                marginTop: 8,
              }}
            >
              次回予告：海の頂点捕食者サーバー Tier表（お楽しみに！）
            </div>
          </AbsoluteFill>
        )}
      </Sequence>

      {/* Top-Center Compact Chapter Pill (hidden during HypothesisBadge & Climax Reveal Bumpers to avoid spoilers) */}
      {!showHypothesis && !(frame >= 16933 && frame < 17350) && !(frame >= 19470 && frame < 19894) && (
        <div
          style={{
            position: "absolute",
            top: 12,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 40,
            background: "rgba(3, 7, 18, 0.86)",
            border: "1px solid rgba(56, 189, 248, 0.45)",
            borderRadius: 999,
            padding: "4px 18px",
            fontSize: 14,
            fontWeight: 800,
            color: "#93C5FD",
            pointerEvents: "none",
          }}
        >
          {CHAPTER_LABELS[currentChapter] ?? ""}
        </div>
      )}

      {showHypothesis && <HypothesisBadge label={showHypothesis} />}

      {/* Bottom Broadcast Subtitle Bar */}
      {activeLine && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            bottom: 34,
            zIndex: 50,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              background: "rgba(2, 6, 14, 0.9)",
              border: "1.5px solid rgba(148, 163, 184, 0.35)",
              borderRadius: 14,
              padding: "14px 28px",
              fontSize: 30,
              fontWeight: 800,
              color: "#FFFFFF",
              lineHeight: 1.45,
              textAlign: "center",
              boxShadow: "0 12px 32px rgba(0,0,0,0.85)",
              maxWidth: 1640,
            }}
          >
            {activeLine.text}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
