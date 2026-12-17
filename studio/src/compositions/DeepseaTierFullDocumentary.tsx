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
import timeline from "../data/deepseaTierTimeline.json";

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
const ALL_RANKS: TierRank[] = ["S", "A", "B", "C", "D", "F", "RAID", "?"];
const EVAL_RULE = "4軸平均（プレイヤー数・省エネ・環境耐性・天敵耐性）＋弱点減点(-1〜-2段)";

// Canonical Tier Entries (S=1, A=3, B=2, C=2, D=1, RAID=1, ?=1)
const TIER_ITEMS: Record<string, TierEntry> = {
  barreleye: {
    id: "barreleye",
    name: "デメニギス",
    tier: "D",
    photoSrc: "media/ds7_barreleye_1.jpg",
    tag: "52点・索敵一点特化",
  },
  blobfishF: {
    id: "blobfish",
    name: "ブロブフィッシュ",
    tier: "F",
    photoSrc: "media/ds7_blobfish_1.jpg",
    tag: "誤解（減圧バグ）",
  },
  blobfishC: {
    id: "blobfish",
    name: "ブロブフィッシュ",
    tier: "C",
    photoSrc: "media/ds7_blobfish_2.jpg",
    tag: "64点・F→C昇格！",
  },
  scalyfoot: {
    id: "scalyfoot",
    name: "スケーリーフット",
    tier: "C",
    photoSrc: "media/ds7_scalyfoot_1.jpg",
    tag: "76→-2段・BANリスク",
  },
  angler: {
    id: "angler",
    name: "チョウチンアンコウ亜目",
    tier: "B",
    photoSrc: "media/ds7_angler_1.jpg",
    tag: "74点・約160〜170種",
  },
  giantsquid: {
    id: "giantsquid",
    name: "ダイオウイカ",
    tier: "B",
    photoSrc: "media/ds7_giantsquid_1.jpg",
    tag: "76→-1段・対クジラ不利",
  },
  tubeworm: {
    id: "tubeworm",
    name: "チューブワーム生態系",
    tier: "A",
    photoSrc: "media/ds7_tubeworm_1_crop.jpg",
    tag: "84点・外部電源パッシブ",
  },
  snailfish: {
    id: "snailfish",
    name: "クサウオ科",
    tier: "A",
    photoSrc: "media/ds7_snailfish_1.jpg",
    tag: "84点・8,336m最深記録",
  },
  bristlemouth: {
    id: "bristlemouth",
    name: "オニハダカ属",
    tier: "A",
    photoSrc: "media/ds7_bristlemouth_1.jpg",
    tag: "83点・定住型・数百兆匹",
  },
  lanternfish: {
    id: "lanternfish",
    name: "ハダカイワシ類",
    tier: "S",
    photoSrc: "media/ds7_lanternfish_1.jpg",
    tag: "88点・単独S・表層レイド",
  },
  spermwhale: {
    id: "spermwhale",
    name: "マッコウクジラ",
    tier: "RAID",
    photoSrc: "media/ds7_spermwhale_1.jpg",
    tag: "侵入者・脅威度MAX",
  },
  unknown: {
    id: "unknown",
    name: "未探査・超深海ビルド群",
    tier: "?",
    photoSrc: "media/ds7_deepocean_1.jpg",
    tag: "データ不足（未解明）",
  },
};

const CHAPTER_LABELS: Record<string, string> = {
  C01: "CH01 導入・4軸評価ルール",
  C02: "CH02 [D] デメニギス",
  C03: "CH03 [F→C] ブロブフィッシュ",
  C04: "CH04 [C] スケーリーフット",
  C05: "CH05 [B] チョウチンアンコウ亜目",
  C06: "CH06 [B] ダイオウイカ vs クジラ",
  C07: "CH07 [A] チューブワーム＆クサウオ",
  C08: "CH08 [A/S] オニハダカ vs ハダカイワシ",
  C09: "CH09 [別枠] 侵入者＆未探査枠",
  C10: "CH10 最終Tier表＆総括",
};

// Fixed 4 Game UI SFX Events (Series Sound Logo)
const SFX_EVENTS: { from: number; file: string; vol: number }[] = [
  { from: 248, file: "audio/sfx_ui_pop.wav", vol: 0.55 },
  { from: 660, file: "audio/sfx_ui_pop.wav", vol: 0.55 },
  { from: 2515, file: "audio/sfx_ui_pop.wav", vol: 0.55 },
  { from: 3220, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 4380, file: "audio/sfx_nerf_down.wav", vol: 0.6 },
  { from: 5610, file: "audio/sfx_buff_up.wav", vol: 0.7 },
  { from: 5640, file: "audio/sfx_rank_stamp.wav", vol: 0.7 },
  { from: 7265, file: "audio/sfx_nerf_down.wav", vol: 0.65 },
  { from: 8095, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 10205, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 11260, file: "audio/sfx_ui_pop.wav", vol: 0.6 },
  { from: 12445, file: "audio/sfx_nerf_down.wav", vol: 0.65 },
  { from: 12475, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 15680, file: "audio/sfx_rank_stamp.wav", vol: 0.68 },
  { from: 16080, file: "audio/sfx_ui_pop.wav", vol: 0.6 },
  // S-Rank Climax Bumper & Reveal SFX
  { from: 17855, file: "audio/sfx_buff_up.wav", vol: 0.72 },
  { from: 18264, file: "audio/sfx_rank_stamp.wav", vol: 0.74 },
  { from: 19360, file: "audio/sfx_buff_up.wav", vol: 0.72 },
  { from: 19395, file: "audio/sfx_rank_stamp.wav", vol: 0.72 },
  // Raid Boss Emergency Warning Bumper & Reveal SFX
  { from: 19790, file: "audio/sfx_nerf_down.wav", vol: 0.74 },
  { from: 19825, file: "audio/sfx_ui_pop.wav", vol: 0.65 },
  { from: 21660, file: "audio/sfx_ui_pop.wav", vol: 0.65 },
  { from: 22110, file: "audio/sfx_ui_pop.wav", vol: 0.6 },
  { from: 22610, file: "audio/sfx_rank_stamp.wav", vol: 0.68 },
];

/**
 * 第7作 v2（完全再構築）：『深海で一番“ぶっ壊れ”な生き物は誰？【深海サーバーTier表】』
 * - 全60ブロック（12分41.9秒 / 22,858フレーム）
 * - 5〜10秒ごとの視覚変化・3大マッチアップ・4軸スコア連動・単独S枠・別枠(RAID/?)・RPGリズムBGM
 */
export const DeepseaTierFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const activeLine = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);
  const lastStartedLine = [...LINES].reverse().find((l) => frame >= l.start_frame);
  const currentChapter = activeLine?.chapter ?? lastStartedLine?.chapter ?? "C01";

  // Rhythmic RPG/Chiptune BGM with dramatic ducking on turning-point silence windows
  const isMuted = MUTES.some((w) => frame >= w.start_frame && frame <= w.end_frame);
  const bgmVol = isMuted ? 0.03 : 0.24;

  // Hypothesis badges strictly anchored to scientific hypothesis lines
  const showHypothesis =
    (frame >= 2512 && frame <= 2871)
      ? "※クダクラゲ毒針防御は仮説"
      : (frame >= 15195 && frame <= 15655)
      ? "※8,200〜8,400m TMAO浸透圧限界は仮説"
      : (frame >= 21320 && frame <= 21623)
      ? "※音響気絶説（音波兵器説）は未確定仮説"
      : null;

  // CH10 finale always spotlights the sole S-rank winner (ハダカイワシ類) to match narration
  const ch10Spotlight = "lanternfish";

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      {/* Master Audio Tracks */}
      <Audio src={staticFile("audio/deepsea_tier_narration_full.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/deepsea_tier_bgm_full.mp3")} volume={bgmVol} />
      {SFX_EVENTS.map((ev, i) => (
        <Sequence key={i} from={ev.from} durationInFrames={36}>
          <Audio src={staticFile(ev.file)} volume={ev.vol} />
        </Sequence>
      ))}

      {/* ================= CH01: 0..1070 (High-Tempo 1:1 Cold Open + 4-Axis Rules) ================= */}
      <Sequence from={0} durationInFrames={120}>
        <SpatialVideoCallout
          frame={frame}
          durationInFrames={120}
          photoSrc="media/ds7_giantsquid_1.jpg"
          credit="Wikimedia Commons (CC BY)"
          depthTag="深海サーバー・最強候補？"
          headline="ダイオウイカは本当にSランクか？"
          subline="見た目と巨体だけで選ばれがちな伝説のボスキャラ"
          accentColor="#F97316"
        />
      </Sequence>
      <Sequence from={120} durationInFrames={124}>
        <SpatialVideoCallout
          frame={frame - 120}
          durationInFrames={124}
          photoSrc="media/ds7_angler_1.jpg"
          credit="NOAA Ocean Exploration (Public Domain)"
          depthTag="深海サーバー・最強候補？"
          headline="それともチョウチンアンコウ？"
          subline="暗黒帯の待ち伏せハンターは環境トップなのか"
          accentColor="#FACC15"
        />
      </Sequence>
      <Sequence from={244} durationInFrames={206}>
        <TierBoardScene
          frame={frame - 244}
          title="深海サーバー 最強Tier表（速報）"
          evaluationRule="単独Sランクを制したのは、牙も毒もない“数センチの小魚”"
          ranks={ALL_RANKS}
          highlightRanks={["S"]}
          entries={[]}
        />
      </Sequence>
      <Sequence from={450} durationInFrames={100}>
        <SpatialVideoCallout
          frame={frame - 450}
          durationInFrames={100}
          photoSrc="media/ds7_lanternfish_1.jpg"
          credit="Wikimedia Commons (CC BY)"
          depthTag="単独Sランク候補"
          headline="牙も毒もない“数センチの小魚”"
          subline="環境コストを極限まで最適化した真の環境覇者"
          accentColor="#FF3B30"
        />
      </Sequence>
      <Sequence from={550} durationInFrames={100}>
        <SpatialVideoCallout
          frame={frame - 550}
          durationInFrames={100}
          photoSrc="media/ds7_spermwhale_1.jpg"
          credit="Wikimedia Commons (CC BY-SA)"
          depthTag="ランク外：侵入者レイドボス"
          headline="表層から潜り込む“ルール違反の侵入者”"
          subline="温血パワーと236dBソナーで深海を荒らす遠征ハンター"
          accentColor="#E11D48"
        />
      </Sequence>
      {/* 650..1070: 4-Axis Evaluation Rules + Title Card */}
      <Sequence from={650} durationInFrames={420}>
        <AbsoluteFill style={{ backgroundColor: "#030712", padding: "54px 72px 210px 72px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Img
            src={staticFile("media/ds7_deepocean_1.jpg")}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.25,
              transform: `scale(${lerp(1.02, 1.1, (frame - 650) / 420)})`,
            }}
          />
          <div style={{ position: "relative", zIndex: 5 }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: "#FFE600", letterSpacing: "0.14em" }}>
              生態アーカイブ・環境メタ解析 / DEEP-SEA TIER LIST
            </div>
            <div style={{ fontSize: 56, fontWeight: 900, color: "#FFFFFF", marginTop: 8, lineHeight: 1.15 }}>
              深海サーバー 最強Tier表
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#BAE6FD", marginTop: 8 }}>
              全9種＋別枠（侵入者・データ不足）を「4軸スコア＋弱点ペナルティ」で完全格付け
            </div>
          </div>
          <div style={{ position: "relative", zIndex: 5, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
            {[
              { k: "01", name: "プレイヤーベース", desc: "個体数・種数の繁栄度", col: "#38BDF8" },
              { k: "02", name: "省エネ効率", desc: "飢餓・低栄養への最適化", col: "#22C55E" },
              { k: "03", name: "環境耐性", desc: "水圧・暗闇・熱水への適応", col: "#FACC15" },
              { k: "04", name: "天敵耐性", desc: "捕食回避・防御・相性", col: "#F97316" },
            ].map((ax, idx) => {
              const op = smoothstep(idx * 18, idx * 18 + 20, frame - 650);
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
            <span style={{ color: "#FCA5A5" }}>※致命的弱点で -1〜-2段ペナルティ</span>
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* ================= CH02: 1070..3540 (デメニギス Dランク 52点) ================= */}
      <Sequence from={1070} durationInFrames={345}>
        <SpatialVideoCallout
          frame={frame - 1070}
          durationInFrames={345}
          photoSrc="media/ds7_deepocean_1.jpg"
          credit="NOAA Ocean Exploration (Public Domain)"
          depthTag="大前提：進化の仕組み"
          headline="進化は「選んで振る」のではない"
          subline="※環境の中で結果的に生き残ったビルドをゲーム用語で可視化します"
          accentColor="#38BDF8"
        />
      </Sequence>
      <Sequence from={1415} durationInFrames={680}>
        <SpatialVideoCallout
          frame={frame - 1415}
          durationInFrames={680}
          photoSrc="media/ds7_barreleye_1.jpg"
          credit="Wikimedia Commons (CC BY-SA)"
          depthTag="スポーン帯：水深 600〜800m"
          headline="透明ドームの異形ビルド「デメニギス」"
          subline="正面の2つの穴は鼻の穴。本物の目は頭の中で緑色に光る管状眼"
          accentColor="#22C55E"
          callouts={[
            { xPct: 36, yPct: 45, label: "正面の穴＝鼻の穴", sub: "目ではない！", appearFrame: 280 },
            { xPct: 46, yPct: 34, label: "回転する緑の管状眼", sub: "真上→正面へ回転", appearFrame: 380 },
          ]}
        />
      </Sequence>
      <Sequence from={2095} durationInFrames={410}>
        <BioStatusHud
          frame={frame - 2095}
          durationInFrames={410}
          speciesName="デメニギス"
          scientificName="Macropinna microstoma"
          buildClass="索敵センサー全振り・一点特化ビルド"
          tier="D"
          photoSrc="media/ds7_barreleye_1.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA)"
          accentColor="#38BDF8"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 30 },
            { key: "ECO", label: "省エネ効率", value: 60 },
            { key: "ENV", label: "環境耐性", value: 72 },
            { key: "PVP", label: "天敵耐性", value: 48, highlight: true },
          ]}
          scoreLine={{ score: 52, rawTier: "D", finalTier: "D", appearFrame: 35 }}
          skills={[
            { type: "ACTIVE", name: "回転式・管状眼（2008年Copeia発表）", desc: "真上を見張る目を真正面へ回転させて獲物を捕捉（2009年話題化）" },
            { type: "PASSIVE", name: "透明ゼリー状ドーム", desc: "デリケートな管状眼を保護する生体カバー" },
          ]}
        />
      </Sequence>
      <Sequence from={2505} durationInFrames={377}>
        <MatchupCard
          frame={frame - 2505}
          durationInFrames={377}
          title="マッチアップ検証：デメニギス vs クダクラゲ"
          subtitle="毒針を持つクダクラゲの周囲からエサを横取りする戦術仮説"
          left={{
            name: "デメニギス",
            roleTag: "透明シールド横取り型（仮説）",
            photoSrc: "media/ds7_barreleye_1.jpg",
            color: "#38BDF8",
            weapon: "透明ドームで刺胞の毒針を防御し、クダクラゲの獲物を狙う仮説",
            advantage: "EVEN",
          }}
          right={{
            name: "クダクラゲ類",
            roleTag: "触手トラップ型（供給源）",
            photoSrc: "media/ds7_deepocean_1.jpg",
            color: "#A855F7",
            weapon: "長い刺胞触手で小動物を捕獲する浮遊トラップ群",
            advantage: "EVEN",
          }}
          verdictText="相性検証：クダクラゲ周辺を安全に狙える可能性（ただし遊泳力が極端に低い）"
        />
      </Sequence>
      <Sequence from={2882} durationInFrames={322}>
        <PatchNotesCard
          frame={frame - 2882}
          versionTag="BUILD TRADEOFF / デメニギス"
          title="センサー全振りの代償"
          subtitle="視界の精度と引き換えに機動力と汎用性を失ったニッチ設計"
          photoSrc="media/ds7_barreleye_1.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA)"
          changes={[
            { kind: "BUFF", stat: "上方・前方の精密索敵", delta: "+200%", detail: "2008年研究で判明した回転管状眼による高感度探知" },
            { kind: "NERF", stat: "遊泳スピード・機動力", delta: "-85%", detail: "高速回避ができず、中深層で静止ホバリング待ちが基本" },
            { kind: "NERF", stat: "プレイヤーベース（個体数）", delta: "希少", detail: "観測例が少なく、汎用メタには食い込めない" },
          ]}
        />
      </Sequence>
      <Sequence from={3204} durationInFrames={336}>
        <TierBoardScene
          frame={frame - 3204}
          title="深海サーバー Tier表（1/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[TIER_ITEMS.barreleye]}
          spotlightId="barreleye"
          spotlightSummary="4軸平均 52点 → Dランク配置。回転管状眼は驚異的だが、機動力と個体数が伸び悩む一点特化ビルド。"
        />
      </Sequence>

      {/* ================= CH03: 3540..5960 (ブロブフィッシュ F→C 昇格劇 64点) ================= */}
      <Sequence from={3540} durationInFrames={448}>
        <SpatialVideoCallout
          frame={frame - 3540}
          durationInFrames={448}
          photoSrc="media/ds7_blobfish_1.jpg"
          credit="Wikimedia Commons (CC BY)"
          depthTag="世間の評価：Fランク最弱キャラ？"
          headline="「世界一ブサイク」ブロブフィッシュ"
          subline="分類はニュウドウカジカ属（Psychrolutes marcidus）。本当に失敗作なのか？"
          accentColor="#A855F7"
        />
      </Sequence>
      <Sequence from={3988} durationInFrames={372}>
        <SpatialVideoCallout
          frame={frame - 3988}
          durationInFrames={372}
          photoSrc="media/ds7_blobfish_2.jpg"
          credit="NOAA Ocean Exploration (Public Domain)"
          depthTag="スポーン帯：豪州南東部・水深 600〜1,200m"
          headline="水深1,000mでの本来の姿"
          subline="100気圧の海底ではしっかりした輪郭を持つごく普通のカジカ"
          accentColor="#22C55E"
        />
      </Sequence>
      <Sequence from={4360} durationInFrames={436}>
        <PatchNotesCard
          frame={frame - 4360}
          versionTag="BUG REPORT / 減圧ダメージ"
          title="あの顔は「ログアウト時の表示バグ」"
          subtitle="100気圧の深海から1気圧の船上へ急激に引き揚げられた組織損傷"
          photoSrc="media/ds7_blobfish_1.jpg"
          photoCredit="Wikimedia Commons (CC BY)"
          changes={[
            { kind: "NERF", stat: "強制ログアウト（減圧ダメージ）", delta: "100気圧→1気圧", detail: "支えを失ったゼラチン組織が崩れ、有名なブヨブヨ顔になる" },
            { kind: "BUFF", stat: "深海本来の中立浮力", delta: "消費電力ほぼ0", detail: "潰れる浮袋も重い筋肉も捨て、水圧を体の支えに逆利用" },
          ]}
        />
      </Sequence>
      <Sequence from={4796} durationInFrames={669}>
        <BioStatusHud
          frame={frame - 4796}
          durationInFrames={669}
          speciesName="ブロブフィッシュ"
          scientificName="Psychrolutes marcidus"
          buildClass="超省エネ・水圧逆利用ビルド"
          tier="C"
          photoSrc="media/ds7_blobfish_2.jpg"
          photos={[
            { src: "media/ds7_blobfish_2.jpg", credit: "NOAA Ocean Exploration (Public Domain)" },
            { src: "media/ds7_blobfish_1.jpg", credit: "Wikimedia Commons (CC BY) ※減圧後" },
          ]}
          photoIntervalFrames={300}
          photoCredit="NOAA Ocean Exploration (Public Domain)"
          accentColor="#22C55E"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 50 },
            { key: "ECO", label: "省エネ効率", value: 88, highlight: true },
            { key: "ENV", label: "環境耐性", value: 82 },
            { key: "PVP", label: "天敵耐性", value: 35 },
          ]}
          scoreLine={{ score: 64, rawTier: "C", finalTier: "C", appearFrame: 35 }}
          skills={[
            { type: "PASSIVE", name: "ゼラチン中立浮力", desc: "海水よりわずかに軽い体でヒレを動かさず省エネ待機" },
            { type: "PASSIVE", name: "浮袋パージ", desc: "高水圧で破裂・圧縮される浮袋を完全廃止" },
          ]}
        />
      </Sequence>
      <Sequence from={5465} durationInFrames={495}>
        <TierBoardScene
          frame={frame - 5465}
          title={frame < 5620 ? "誤解のFランクから再評価…" : "▲ 昇格！ブロブフィッシュ F → Cランク"}
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          highlightRanks={frame >= 5620 ? ["C"] : ["F"]}
          entries={[TIER_ITEMS.barreleye, frame < 5620 ? TIER_ITEMS.blobfishF : TIER_ITEMS.blobfishC]}
          spotlightId="blobfish"
          spotlightSummary="4軸平均 64点 → 誤解のFランクを撤回しCランクへ昇格！水圧デバフを味方に変えた逆転設計。"
        />
      </Sequence>

      {/* ================= CH04: 5960..8475 (スケーリーフット 素点76→-2段 Cランク) ================= */}
      <Sequence from={5960} durationInFrames={460}>
        <SpatialVideoCallout
          frame={frame - 5960}
          durationInFrames={460}
          videoSrc="media/ds7_clip_vent.mp4"
          videoStartFrom={45}
          videoDurationFrames={420}
          photoSrc="media/ds7_vent_1.jpg"
          credit="NOAA Ocean Exploration (Public Domain)"
          depthTag="インド洋・熱水噴出域（水深 2,400〜2,900m）"
          headline="地球唯一の金属装甲「スケーリーフット」"
          subline="300℃超の熱水煙突の周囲に棲む、硫化鉄アーマー装備の巻貝"
          accentColor="#F97316"
        />
      </Sequence>
      <Sequence from={6420} durationInFrames={826}>
        <BioStatusHud
          frame={frame - 6420}
          durationInFrames={826}
          speciesName="スケーリーフット"
          scientificName="Chrysomallon squamiferum"
          buildClass="硫化鉄3層アーマー・要塞タンクビルド"
          tier="C"
          photoSrc="media/ds7_scalyfoot_1.jpg"
          photos={[
            { src: "media/ds7_scalyfoot_1.jpg", credit: "Wikimedia Commons (CC BY-SA)", fit: "contain" },
            { src: "media/ds7_vent_1.jpg", credit: "NOAA Ocean Exploration (Public Domain)", fit: "cover" },
          ]}
          photoIntervalFrames={380}
          photoCredit="Wikimedia Commons (CC BY-SA)"
          accentColor="#22C55E"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 18, highlight: true },
            { key: "ECO", label: "省エネ効率", value: 92 },
            { key: "ENV", label: "環境耐性", value: 96 },
            { key: "PVP", label: "天敵耐性", value: 99, highlight: true },
          ]}
          scoreLine={{
            score: 76,
            rawTier: "A",
            penalty: "生息地3か所・採掘BANリスク(-2段)",
            finalTier: "C",
            appearFrame: 45,
          }}
          skills={[
            { type: "PASSIVE", name: "硫化鉄3層装甲（防御99）", desc: "深海ガニのハサミを弾き、硫黄解毒の場とする説も議論" },
            { type: "PASSIVE", name: "共生細菌・自給自足", desc: "硫化水素から栄養を合成し、成体は食事不要" },
          ]}
        />
      </Sequence>
      <Sequence from={7246} durationInFrames={830}>
        <PatchNotesCard
          frame={frame - 7246}
          versionTag="CRITICAL PENALTY / -2 TIER NERF"
          title="致命的弱点：サーバー撤去計画（深海採掘）"
          subtitle="防御力は最高級でも生息地が狭すぎるBANリスクが発動"
          photoSrc="media/ds7_scalyfoot_1.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA)"
          changes={[
            { kind: "BUFF", stat: "物理防御＆化学合成", delta: "防御99 / 耐性96", detail: "素点平均は76点（Aランク帯）を叩き出す要塞スペック" },
            { kind: "NERF", stat: "生息マップ極小", delta: "インド洋3か所のみ", detail: "合計面積はわずかサッカー場2面分ほどしかない" },
            { kind: "NERF", stat: "運営の保護フラグ（IUCN EN）", delta: "2019年 絶滅危惧種", detail: "熱水生物初の指定。深海鉱物資源採掘による全滅リスクで-2段" },
          ]}
        />
      </Sequence>
      <Sequence from={8076} durationInFrames={399}>
        <TierBoardScene
          frame={frame - 8076}
          title="深海サーバー Tier表（3/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[TIER_ITEMS.barreleye, TIER_ITEMS.blobfishC, TIER_ITEMS.scalyfoot]}
          spotlightId="scalyfoot"
          spotlightSummary="素点 76点（A級）から、生息地3か所のBANリスクで-2段ペナルティ → Cランクへ降格。"
        />
      </Sequence>

      {/* ================= CH05: 8475..10545 (チョウチンアンコウ亜目 Bランク 74点) ================= */}
      <Sequence from={8475} durationInFrames={700}>
        <SpatialVideoCallout
          frame={frame - 8475}
          durationInFrames={700}
          photoSrc="media/ds7_angler_1.jpg"
          credit="NOAA Ocean Exploration (Public Domain)"
          depthTag="漸深層（水深 1,000m以深）最多グループ"
          headline="深海の顔役「チョウチンアンコウ亜目」"
          subline="11科・約160〜170種を擁する漸深層最大の脊椎動物グループ"
          accentColor="#FACC15"
          callouts={[
            { xPct: 34, yPct: 38, label: "発光バクテリア疑似餌", sub: "省エネ待ち伏せトラップ", appearFrame: 320 },
            { xPct: 62, yPct: 58, label: "11科・約160〜170種", sub: "漸深層で圧倒的な種数", appearFrame: 120 },
          ]}
        />
      </Sequence>
      <Sequence from={9175} durationInFrames={575}>
        <BioStatusHud
          frame={frame - 9175}
          durationInFrames={575}
          speciesName="チョウチンアンコウ亜目"
          scientificName="Ceratioidei（11科 約160〜170種）"
          buildClass="省エネ待ち伏せ・暗黒帯ハンター"
          tier="B"
          photoSrc="media/ds7_angler_2.jpg"
          photos={[
            { src: "media/ds7_angler_2.jpg", credit: "NOAA Ocean Exploration (Public Domain)" },
            { src: "media/ds7_angler_1.jpg", credit: "NOAA Ocean Exploration (Public Domain)" },
          ]}
          photoIntervalFrames={280}
          photoCredit="NOAA Ocean Exploration (Public Domain)"
          accentColor="#FACC15"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 78 },
            { key: "ECO", label: "省エネ効率", value: 90, highlight: true },
            { key: "ENV", label: "環境耐性", value: 82 },
            { key: "PVP", label: "天敵耐性", value: 46 },
          ]}
          scoreLine={{ score: 74, rawTier: "B", finalTier: "B", appearFrame: 35 }}
          skills={[
            { type: "ACTIVE", name: "発光疑似餌ルアー", desc: "最小のエネルギー消費で獲物を口元へ誘導" },
            { type: "PASSIVE", name: "伸縮式・巨大胃袋", desc: "一度の捕食で数週間の絶食を耐え抜く" },
          ]}
        />
      </Sequence>
      <Sequence from={9750} durationInFrames={438}>
        <PatchNotesCard
          frame={frame - 9750}
          versionTag="META ANALYSIS / 繁殖ジレンマ"
          title="種数は豊富だが「出会い」が運ゲー"
          subtitle="広い暗黒帯ゆえの低密度と、一部グループだけの極端な対策"
          photoSrc="media/ds7_angler_2.jpg"
          photoCredit="NOAA Ocean Exploration (Public Domain)"
          changes={[
            { kind: "BUFF", stat: "性的寄生（血管融合）", delta: "11科中5科・約23種", detail: "オスがメスに噛みつき一体化する極端な繁殖戦略を進化" },
            { kind: "NERF", stat: "個体密度の低さ＆機動力", delta: "出会えなければ即終了", detail: "広大な漸深層で相手を探し当てる難易度と天敵耐性の低さが課題" },
          ]}
        />
      </Sequence>
      <Sequence from={10188} durationInFrames={357}>
        <TierBoardScene
          frame={frame - 10188}
          title="深海サーバー Tier表（4/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[TIER_ITEMS.barreleye, TIER_ITEMS.blobfishC, TIER_ITEMS.scalyfoot, TIER_ITEMS.angler]}
          spotlightId="angler"
          spotlightSummary="4軸平均 74点 → 堅実な中堅Bランク。種数と省エネ力は優秀だが機動力と個体密度に制約。"
        />
      </Sequence>

      {/* ================= CH06: 10545..12810 (ダイオウイカ 素点76→-1段 Bランク) ================= */}
      <Sequence from={10545} durationInFrames={695}>
        <BioStatusHud
          frame={frame - 10545}
          durationInFrames={695}
          speciesName="ダイオウイカ"
          scientificName="Architeuthis dux"
          buildClass="超巨大早期警戒レーダー・巨体ビルド"
          tier="B"
          photoSrc="media/ds7_giantsquid_1.jpg"
          photos={[
            { src: "media/ds7_giantsquid_1.jpg", credit: "Wikimedia Commons (CC BY)" },
            { src: "media/ds7_giantsquid_2.jpg", credit: "Wikimedia Commons (CC BY-SA)" },
          ]}
          photoIntervalFrames={340}
          photoCredit="Wikimedia Commons (CC BY)"
          accentColor="#FACC15"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 64 },
            { key: "ECO", label: "省エネ効率", value: 72 },
            { key: "ENV", label: "環境耐性", value: 82 },
            { key: "PVP", label: "天敵耐性", value: 86, highlight: true },
          ]}
          scoreLine={{
            score: 76,
            rawTier: "A",
            penalty: "対マッコウクジラ相性不利(-1段)",
            finalTier: "B",
            appearFrame: 45,
          }}
          skills={[
            { type: "PASSIVE", name: "直径約27cmの巨大眼", desc: "動物界最大級の視覚センサー（確認最大全長 12〜13m）" },
            { type: "PASSIVE", name: "塩化アンモニウム中立浮力", desc: "重い浮袋なしで巨体を維持する化学浮力システム" },
          ]}
        />
      </Sequence>
      <Sequence from={11240} durationInFrames={744}>
        <MatchupCard
          frame={frame - 11240}
          durationInFrames={744}
          title="深海最大マッチアップ：ダイオウイカ vs マッコウクジラ"
          subtitle="27cmの巨大眼は「戦うため」ではなく「クジラから逃げるため」だった（Nilsson et al., 2012）"
          left={{
            name: "ダイオウイカ",
            roleTag: "早期警戒レーダー型（被食側）",
            photoSrc: "media/ds7_giantsquid_1.jpg",
            color: "#FACC15",
            weapon: "発光プランクトンの揺らぎから120m以上先のクジラを早期検知",
            advantage: "LOSE",
          }}
          right={{
            name: "マッコウクジラ",
            roleTag: "表層遠征レイドボス（捕食側）",
            photoSrc: "media/ds7_spermwhale_1.jpg",
            color: "#E11D48",
            weapon: "水中最大236dBソナー＆温血パワーによる圧倒的追撃力",
            advantage: "WIN",
          }}
          verdictText="相性判定：マッコウクジラ圧倒的有利 → ダイオウイカに弱点ペナルティ(-1段)"
        />
      </Sequence>
      <Sequence from={11984} durationInFrames={438}>
        <PatchNotesCard
          frame={frame - 11984}
          versionTag="MATCHUP PENALTY / -1 TIER NERF"
          title="Aランク級の素点だが天敵相性が絶望的"
          subtitle="早期警戒レーダー＋短命（寿命数年・議論あり）のハイリスク設計"
          photoSrc="media/ds7_giantsquid_2.jpg"
          photoCredit="Wikimedia Commons (CC BY-SA)"
          changes={[
            { kind: "BUFF", stat: "120m先・早期警戒眼", delta: "眼径約27cm", detail: "2012年研究：クジラが光らせるプランクトンを遠距離検知" },
            { kind: "NERF", stat: "対マッコウクジラ相性", delta: "-1段ペナルティ", detail: "素点76点（A級）だが最大天敵への不利相性によりBランクへ" },
            { kind: "NERF", stat: "寿命の短さ（議論あり）", delta: "数年程度と推定", detail: "超高速成長の代償でアカウント寿命が極めて短い" },
          ]}
        />
      </Sequence>
      <Sequence from={12422} durationInFrames={388}>
        <TierBoardScene
          frame={frame - 12422}
          title="深海サーバー Tier表（5/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[
            TIER_ITEMS.barreleye,
            TIER_ITEMS.blobfishC,
            TIER_ITEMS.scalyfoot,
            TIER_ITEMS.angler,
            TIER_ITEMS.giantsquid,
          ]}
          spotlightId="giantsquid"
          spotlightSummary="素点 76点から対クジラ相性ペナルティ(-1段) → Bランク着地！巨体だけではSになれない。"
        />
      </Sequence>

      {/* ================= CH07: 12810..16060 (チューブワーム A 84点 & クサウオ科 A 84点) ================= */}
      <Sequence from={12810} durationInFrames={768}>
        <SpatialVideoCallout
          frame={frame - 12810}
          durationInFrames={768}
          videoSrc="media/ds7_clip_vent.mp4"
          videoStartFrom={180}
          videoDurationFrames={360}
          photoSrc="media/ds7_tubeworm_1_crop.jpg"
          credit="NOAA Ocean Exploration (Public Domain)"
          depthTag="東太平洋海膨・熱水噴出孔（太陽光ゼロ）"
          headline="太陽光に依存しない「チューブワーム生態系」"
          subline="成体は口も消化管もゼロ。硫化水素から化学合成する外部電源パッシブ"
          accentColor="#F97316"
        />
      </Sequence>
      <Sequence from={13578} durationInFrames={526}>
        <BioStatusHud
          frame={frame - 13578}
          durationInFrames={526}
          speciesName="チューブワーム生態系"
          scientificName="Riftia pachyptila"
          buildClass="外部電源パッシブ・独立エコシステム"
          tier="A"
          photoSrc="media/ds7_tubeworm_1_crop.jpg"
          photos={[
            { src: "media/ds7_tubeworm_1_crop.jpg", credit: "NOAA Ocean Exploration (Public Domain)" },
            { src: "media/ds7_vent_1.jpg", credit: "NOAA Ocean Exploration (Public Domain)" },
          ]}
          photoIntervalFrames={260}
          photoCredit="NOAA Ocean Exploration (Public Domain)"
          accentColor="#F97316"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 72 },
            { key: "ECO", label: "省エネ効率", value: 96, highlight: true },
            { key: "ENV", label: "環境耐性", value: 95 },
            { key: "PVP", label: "天敵耐性", value: 72 },
          ]}
          scoreLine={{ score: 84, rawTier: "A", finalTier: "A", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "外部電源パッシブ（化学合成）", desc: "赤いエラで硫化水素と酸素を取り込み共生細菌が有機物を生産" },
            { type: "PASSIVE", name: "サーバー依存リスク", desc: "熱水噴出が停止するとコロニーごと全滅するためSに一歩届かず" },
          ]}
        />
      </Sequence>
      <Sequence from={14104} durationInFrames={730}>
        <ScaleAndBiomeBar
          frame={frame - 14104}
          biomeName="超深海帯（Hadal Zone：水深 6,000m超）"
          biomeCondition="水圧 800気圧・水温 1〜2℃・ライバル不在の独占マップ"
          biomeColor="#38BDF8"
          compareTitle="水深記録比較（クサウオ科 Pseudoliparis 属の独占領域）"
          photoSrc="media/ds7_snailfish_1.jpg"
          photoCredit="Wikimedia Commons (CC BY)"
          scale="linear"
          axisNote="※凡例：潜水記録／標本捕獲記録／映像観測記録を区別表示（比例目盛）"
          items={[
            { label: "マッコウクジラ", note: "潜水記録（最大）", value: 2250, unitText: "2,000m超" },
            { label: "クサウオ（日本海溝）", note: "標本捕獲（P. belyaevi）", value: 8022, unitText: "8,022 m", highlight: true },
            { label: "クサウオ幼魚（伊豆小笠原海溝）", note: "最深映像観測（未捕獲）", value: 8336, unitText: "8,336 m", highlight: true },
          ]}
        />
      </Sequence>
      <Sequence from={14834} durationInFrames={828}>
        <BioStatusHud
          frame={frame - 14834}
          durationInFrames={828}
          speciesName="クサウオ科（シュードリパリス属）"
          scientificName="Pseudoliparis spp."
          buildClass="800気圧分子装甲・超深海独占ビルド"
          tier="A"
          photoSrc="media/ds7_snailfish_2.jpg"
          photos={[
            { src: "media/ds7_snailfish_2.jpg", credit: "Wikimedia Commons (Public Domain)", fit: "contain", invert: true },
            { src: "media/ds7_snailfish_1.jpg", credit: "Wikimedia Commons (CC BY)", fit: "cover" },
          ]}
          photoIntervalFrames={410}
          photoCredit="Wikimedia Commons (Public Domain)"
          accentColor="#F97316"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 68 },
            { key: "ECO", label: "省エネ効率", value: 84 },
            { key: "ENV", label: "環境耐性", value: 98, highlight: true },
            { key: "PVP", label: "天敵耐性", value: 86 },
          ]}
          scoreLine={{ score: 84, rawTier: "A", finalTier: "A", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "分子装甲「TMAO」", desc: "800気圧下でタンパク質変性を防ぐ細胞内圧耐性パッシブ" },
            { type: "PASSIVE", name: "水深上限キャップ（仮説）", desc: "8,200〜8,400m超はTMAO浸透圧限界で魚類が生存困難とされる" },
          ]}
        />
      </Sequence>
      <Sequence from={15662} durationInFrames={398}>
        <TierBoardScene
          frame={frame - 15662}
          title="深海サーバー Tier表（7/9種 確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          entries={[
            TIER_ITEMS.barreleye,
            TIER_ITEMS.blobfishC,
            TIER_ITEMS.scalyfoot,
            TIER_ITEMS.angler,
            TIER_ITEMS.giantsquid,
            TIER_ITEMS.tubeworm,
            TIER_ITEMS.snailfish,
          ]}
          spotlightId="snailfish"
          spotlightSummary="チューブワーム（84点）＆クサウオ科（84点）が堂々のAランク入り！残る頂上決戦へ。"
        />
      </Sequence>

      {/* ================= CH08: 16060..19400 (オニハダカ属 A 83 vs ハダカイワシ類 単独S 88) ================= */}
      <Sequence from={16060} durationInFrames={628}>
        <MatchupCard
          frame={frame - 16060}
          durationInFrames={628}
          title="頂上決戦・戦略対比：オニハダカ属 vs ハダカイワシ類"
          subtitle="よく混同される2つの小魚グループは、実は「定住型」と「表層レイド型」で戦略が真逆！"
          left={{
            name: "オニハダカ属（ヨコエソ科）",
            roleTag: "定住・受け身・数押しビルド",
            photoSrc: "media/ds7_bristlemouth_1.jpg",
            photoFit: "contain",
            color: "#F97316",
            weapon: "成魚は日周移動せず深海に居座り、圧倒的省エネと個体数で押す",
            advantage: "EVEN",
          }}
          right={{
            name: "ハダカイワシ類",
            roleTag: "移動・光学迷彩・表層レイド型",
            photoSrc: "media/ds7_lanternfish_1.jpg",
            photoFit: "contain",
            color: "#FF3B30",
            weapon: "毎晩の日周鉛直移動（表層レイド）＋腹部発光の光学迷彩",
            advantage: "WIN",
          }}
          verdictText="戦略判定：同じ超繁栄グループでも、攻防一体のハダカイワシが単独Sを制覇！"
        />
      </Sequence>
      <Sequence from={16688} durationInFrames={816}>
        <ScaleAndBiomeBar
          frame={frame - 16688}
          biomeName="中深層（水深 200〜1,000m・地球最大の魚類バイオマス帯）"
          biomeCondition="オニハダカ属（Cyclothone）は成魚が移動しない定住型省エネ戦略"
          biomeColor="#F97316"
          compareTitle="地球最大級の脊椎動物プレイヤーベース比較（対数スケール）"
          photoSrc="media/ds7_bristlemouth_1.jpg"
          photoCredit="Wikimedia Commons (Public Domain)"
          scale="log"
          logFloor={9}
          axisNote="※対数目盛（Log10）：目盛が1つ増えるごとに10倍（個体数には大きな推定幅あり）"
          items={[
            { label: "人類（ホモ・サピエンス）", note: "約80億人", value: 8e9, unitText: "約 80億" },
            { label: "オニハダカ属（下限推定）", note: "Cyclothone 属", value: 1e14, unitText: "数百兆匹〜", highlight: true },
            { label: "オニハダカ属（上限推定）", note: "地球最大級の脊椎動物属", value: 1e15, unitText: "〜数千兆匹", highlight: true },
          ]}
        />
      </Sequence>
      <Sequence from={17504} durationInFrames={341}>
        <BioStatusHud
          frame={frame - 17504}
          durationInFrames={341}
          speciesName="オニハダカ属（ヨコエソ科）"
          scientificName="Cyclothone spp."
          buildClass="定住・省エネ・数の暴力ビルド"
          tier="A"
          photoSrc="media/ds7_bristlemouth_1.jpg"
          photoFit="contain"
          photoCredit="Wikimedia Commons (Public Domain)"
          accentColor="#F97316"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 99, highlight: true },
            { key: "ECO", label: "省エネ効率", value: 94 },
            { key: "ENV", label: "環境耐性", value: 84 },
            { key: "PVP", label: "天敵耐性", value: 55 },
          ]}
          scoreLine={{ score: 83, rawTier: "A", finalTier: "A", appearFrame: 25 }}
          skills={[
            { type: "ULTIMATE", name: "地球最大級のプレイヤー数", desc: "数百兆〜数千兆匹（推定幅大）。個体数では全脊椎動物トップ級" },
            { type: "PASSIVE", name: "非移動・定住省エネ", desc: "成魚は表層レイドをせず深海定住。受け身ゆえ天敵耐性55でA" },
          ]}
        />
      </Sequence>
      {/* 17845..18252: FULL-SCREEN CLIMAX BUMPER SLIDE — SOLE S-RANK REVEAL */}
      <Sequence from={17845} durationInFrames={407}>
        {(() => {
          const lf = frame - 17845;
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
              {/* Animated Golden Sweep Bar */}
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
                深海サーバー 真の王者、解禁
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#FCA5A5", letterSpacing: "0.06em" }}>
                牙も毒も巨体もない「単独 S ランク（88点）」の正体とは――
              </div>
            </AbsoluteFill>
          );
        })()}
      </Sequence>
      <Sequence from={18252} durationInFrames={1088}>
        <BioStatusHud
          frame={frame - 18252}
          durationInFrames={1088}
          speciesName="ハダカイワシ類"
          scientificName="Myctophidae"
          buildClass="単独Sランク・表層レイド＆光学迷彩覇者"
          tier="S"
          photoSrc="media/ds7_lanternfish_1.jpg"
          photos={[
            { src: "media/ds7_lanternfish_1.jpg", credit: "Wikimedia Commons (CC BY)", fit: "contain" },
            { src: "media/ds7_deepocean_1.jpg", credit: "NOAA Ocean Exploration (Public Domain)", fit: "cover" },
            { src: "media/ds7_lanternfish_1.jpg", credit: "Wikimedia Commons (CC BY)", fit: "contain" },
          ]}
          photoIntervalFrames={360}
          photoCredit="Wikimedia Commons (CC BY)"
          accentColor="#FF3B30"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 96, highlight: true },
            { key: "ECO", label: "省エネ効率", value: 84 },
            { key: "ENV", label: "環境耐性", value: 82 },
            { key: "PVP", label: "天敵耐性", value: 90, highlight: true },
          ]}
          scoreLine={{ score: 88, rawTier: "S", finalTier: "S", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "毎晩の「表層レイド」", desc: "日没と同時に大群で浮上する日周鉛直移動（中深層魚類は数十億トン規模推定）" },
            { type: "ACTIVE", name: "カウンターイルミネーション", desc: "腹部発光器を上から差す光に合わせ、下からのシルエットを完全消去" },
          ]}
        />
      </Sequence>
      <Sequence from={19340} durationInFrames={440}>
        <TierBoardScene
          frame={frame - 19340}
          title="単独Sランク確定！ハダカイワシ類（88点）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          highlightRanks={["S"]}
          entries={[
            TIER_ITEMS.barreleye,
            TIER_ITEMS.blobfishC,
            TIER_ITEMS.scalyfoot,
            TIER_ITEMS.angler,
            TIER_ITEMS.giantsquid,
            TIER_ITEMS.tubeworm,
            TIER_ITEMS.snailfish,
            TIER_ITEMS.bristlemouth,
            TIER_ITEMS.lanternfish,
          ]}
          spotlightId="lanternfish"
          spotlightSummary="4軸平均 88点 → 単独Sランク制覇！オニハダカ属（83点・A）との戦略差が明暗を分けた。"
        />
      </Sequence>

      {/* ================= CH09: 19780..22578 (緊急警報スライド → 別枠：侵入者マッコウクジラ & ?データ不足枠) ================= */}
      {/* 19780..20144: FULL-SCREEN EMERGENCY WARNING BUMPER SLIDE — RAID BOSS */}
      <Sequence from={19780} durationInFrames={364}>
        {(() => {
          const lf = frame - 19780;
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
              {/* Top & Bottom Hazard Warning Bars */}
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
              <div style={{ fontSize: 64, fontWeight: 900, color: "#FFFFFF", textAlign: "center", letterSpacing: "0.04em", textShadow: "0 8px 30px rgba(225,29,72,0.85)" }}>
                RAID BOSS 接近中
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: "#FDA4AF", textAlign: "center" }}>
                ランク外：ルールを破壊する「表層からの侵入者」を検知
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
                THREAT LEVEL: MAX ／ 水中最大 236dB ソナー反応あり
              </div>
            </AbsoluteFill>
          );
        })()}
      </Sequence>
      <Sequence from={20144} durationInFrames={716}>
        <SpatialVideoCallout
          frame={frame - 20144}
          durationInFrames={716}
          photoSrc="media/ds7_spermwhale_1.jpg"
          credit="Wikimedia Commons (CC BY-SA)"
          depthTag="表層からの遠征：日常 400〜1,200m（最大2,000m超・約2時間）"
          headline="ランク外・侵入者レイドボス「マッコウクジラ」"
          subline="表層の酸素と温血パワーを深海へ持ち込む規格外の遠征プレイヤー"
          accentColor="#E11D48"
        />
      </Sequence>
      <Sequence from={20860} durationInFrames={774}>
        <BioStatusHud
          frame={frame - 20860}
          durationInFrames={774}
          speciesName="マッコウクジラ"
          scientificName="Physeter macrocephalus"
          buildClass="表層サーバー遠征・レイドボス（ランク外）"
          tier="RAID"
          photoSrc="media/ds7_spermwhale_2.jpg"
          photos={[
            { src: "media/ds7_spermwhale_2.jpg", credit: "Wikimedia Commons (CC BY-SA)" },
            { src: "media/ds7_spermwhale_1.jpg", credit: "Wikimedia Commons (CC BY-SA)" },
          ]}
          photoIntervalFrames={380}
          photoCredit="Wikimedia Commons (CC BY-SA)"
          accentColor="#E11D48"
          stats={[
            { key: "POP", label: "プレイヤー数", value: 45 },
            { key: "ECO", label: "省エネ効率", value: 40 },
            { key: "ENV", label: "潜水耐性", value: 95 },
            { key: "PVP", label: "対深海PvP", value: 100, highlight: true },
          ]}
          scoreLine={{ score: null, rawTier: "RAID", finalTier: "RAID", appearFrame: 35 }}
          skills={[
            { type: "ULTIMATE", name: "水中最大 236dB クリック音ソナー", desc: "※水中dBは空気中と基準が異なる。生物界最強クラスの反響定位" },
            { type: "ACTIVE", name: "音響気絶説（未確定仮説）", desc: "音波で獲物を気絶させる説は直接証拠が限られ現時点で未確定" },
          ]}
        />
      </Sequence>
      <Sequence from={21634} durationInFrames={944}>
        <TierBoardScene
          frame={frame - 21634}
          title={frame < 22088 ? "別枠追加：侵入者レイドボス（マッコウクジラ）" : "別枠追加：「？」データ不足（未探査の超深海）"}
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          highlightRanks={frame < 22088 ? ["RAID"] : ["?"]}
          entries={
            frame < 22088
              ? [
                  TIER_ITEMS.barreleye,
                  TIER_ITEMS.blobfishC,
                  TIER_ITEMS.scalyfoot,
                  TIER_ITEMS.angler,
                  TIER_ITEMS.giantsquid,
                  TIER_ITEMS.tubeworm,
                  TIER_ITEMS.snailfish,
                  TIER_ITEMS.bristlemouth,
                  TIER_ITEMS.lanternfish,
                  TIER_ITEMS.spermwhale,
                ]
              : [
                  TIER_ITEMS.barreleye,
                  TIER_ITEMS.blobfishC,
                  TIER_ITEMS.scalyfoot,
                  TIER_ITEMS.angler,
                  TIER_ITEMS.giantsquid,
                  TIER_ITEMS.tubeworm,
                  TIER_ITEMS.snailfish,
                  TIER_ITEMS.bristlemouth,
                  TIER_ITEMS.lanternfish,
                  TIER_ITEMS.spermwhale,
                  TIER_ITEMS.unknown,
                ]
          }
          spotlightId={frame < 22088 ? "spermwhale" : "unknown"}
          spotlightSummary={
            frame < 22088
              ? "深海の定住者ではないためランク外「侵入者（RAID）」へ配置。脅威度MAXの遠征ボス。"
              : "深海の大部分はいまだ未探査。私たちが知らない真のSランクの可能性を「？」枠に残す。"
          }
        />
      </Sequence>

      {/* ================= CH10: 22578..23596 (最終Tier表総括 ＋ 二択コメント誘導 ＋ 次回予告) ================= */}
      <Sequence from={22578} durationInFrames={1018}>
        <TierBoardScene
          frame={frame - 22578}
          title="深海サーバー 最終Tier表【完全版】"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          highlightRanks={["S"]}
          entries={[
            TIER_ITEMS.barreleye,
            TIER_ITEMS.blobfishC,
            TIER_ITEMS.scalyfoot,
            TIER_ITEMS.angler,
            TIER_ITEMS.giantsquid,
            TIER_ITEMS.tubeworm,
            TIER_ITEMS.snailfish,
            TIER_ITEMS.bristlemouth,
            TIER_ITEMS.lanternfish,
            TIER_ITEMS.spermwhale,
            TIER_ITEMS.unknown,
          ]}
          spotlightId={ch10Spotlight}
          spotlightSummary="単独Sはハダカイワシ類（88点）。最強の条件は派手な牙や巨体ではなく、環境コストの徹底的な最適化。"
        />
        {frame >= 23118 && (
          <AbsoluteFill
            style={{
              background: "rgba(2, 6, 14, 0.86)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "40px 90px 210px 90px",
              gap: 24,
              opacity: smoothstep(23118, 23143, frame),
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 900, color: "#FFE600", letterSpacing: "0.14em" }}>
              コメント欄で議論しよう！ / COMMUNITY DEBATE
            </div>
            <div style={{ fontSize: 46, fontWeight: 900, color: "#FFFFFF", textAlign: "center", lineHeight: 1.3 }}>
              「数の暴力のオニハダカ属」は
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
              次回予告：陸上肉食獣サーバー Tier表（お楽しみに！）
            </div>
          </AbsoluteFill>
        )}
      </Sequence>

      {/* Top-Center Compact Chapter Pill (hidden when HypothesisBadge occupies top-center) */}
      {!showHypothesis && (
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

      {/* Scientific Hypothesis Badge (when active) */}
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
