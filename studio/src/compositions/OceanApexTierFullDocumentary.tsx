import React from "react";
import { AbsoluteFill, Audio, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { TOKENS } from "../core/tokens";
import { smoothstep } from "../core/prng";
import {
  BioStatusHud,
  FloatingHudVideoScene,
  HighlightedSubtitle,
  HypothesisBadge,
  MatchupCard,
  PatchNotesCard,
  ScaleAndBiomeBar,
  SpatialVideoCallout,
  TierBoardScene,
  TierEntry,
  TierRank,
  TierRulesCard,
} from "../kit/gamify";
import timeline from "../data/oceanApexTierTimeline.json";

interface TimelineLine {
  id: string;
  chapter: string;
  prosody: string;
  start_frame: number;
  end_frame: number;
  text: string;
  rich_text?: string;
}

const LINES = timeline.lines as TimelineLine[];
const MUTES = timeline.bgm_mute_windows as { start_frame: number; end_frame: number }[];
const ALL_RANKS: TierRank[] = ["S", "A", "B", "C", "D", "F", "RAID"];
const EVAL_RULE = "4軸平均（狩猟・身体・機動・知能）＋外因ペナルティ(-1段)";

const TIER_ITEMS: Record<string, TierEntry> = {
  turtle: {
    id: "turtle",
    name: "アオウミガメ",
    tier: "F",
    photoSrc: "media/o9_turtle_1_thumb.jpg",
    tag: "40.0→-1段・草食転向",
  },
  lionfish: {
    id: "lionfish",
    name: "ミノカサゴ",
    tier: "D",
    photoSrc: "media/o9_lionfish_1_thumb.jpg",
    tag: "46.0点・毒棘＆小型",
  },
  moray: {
    id: "moray",
    name: "ウツボ",
    tier: "C",
    photoSrc: "media/o9_moray_2_thumb.jpg",
    tag: "56.0点・咽頭顎待伏せ",
  },
  sealion: {
    id: "sealion",
    name: "オットセイ・アシカ類",
    tier: "C",
    photoSrc: "media/o9_sealion_2_thumb.jpg",
    tag: "69.0→-1段・被食圧",
  },
  barracuda: {
    id: "barracuda",
    name: "オニカマス",
    tier: "B",
    photoSrc: "media/o9_barracuda_1_thumb.jpg",
    tag: "67.0点・魚雷級加速",
  },
  reefshark: {
    id: "reefshark",
    name: "メジロザメ類",
    tier: "B",
    photoSrc: "media/o9_reefshark_1_thumb.jpg",
    tag: "73.0点・電気感覚",
  },
  croc: {
    id: "croc",
    name: "イリエワニ",
    tier: "A",
    photoSrc: "media/o9_croc_1_thumb.jpg",
    tag: "86.0→-1段・冷水不可",
  },
  greatwhite: {
    id: "greatwhite",
    name: "ホホジロザメ",
    tier: "A",
    photoSrc: "media/o9_greatwhite_2_thumb.jpg",
    tag: "85.5→-1段・単独限界",
  },
  orca: {
    id: "orca",
    name: "シャチ",
    tier: "S",
    photoSrc: "media/o9_orca_2_thumb.jpg",
    tag: "95.0点・単独S・文化",
  },
  bluewhale: {
    id: "bluewhale",
    name: "シロナガスクジラ",
    tier: "RAID",
    photoSrc: "media/o9_bluewhale_1_thumb.jpg",
    tag: "レイドボス・30m/150t",
  },
};

const CHAPTER_LABELS: Record<string, string> = {
  C01: "CH01 導入・4軸ルール",
  C02: "CH02 [F/D] ウミガメ＆ミノカサゴ",
  C03: "CH03 [C] ウツボ＆アシカ科＋対決①",
  C04: "CH04 [B] オニカマス＆メジロザメ類",
  C05: "CH05 中間Tier表＆S級予告",
  C06: "CH06 [A] イリエワニ（咬合力1.6t超）",
  C07: "CH07 [A] ホホジロザメ＋対決②",
  C08: "CH08 [単独S] シャチ＋頂上対決③",
  C09: "CH09 [別枠] RAID BOSS シロナガスクジラ",
  C10: "CH10 最終Tier表＆総括",
};

// High-impact cinematic SFX events: bass drops on every -1 penalty & climax, metallic clash on every VS!
const SFX_EVENTS: { from: number; file: string; vol: number }[] = [
  { from: 736, file: "audio/sfx_ui_pop.wav", vol: 0.6 },
  { from: 2292, file: "audio/sfx_bass_drop.wav", vol: 0.72 },
  { from: 2330, file: "audio/sfx_rank_stamp.wav", vol: 0.66 },
  { from: 3140, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 4002, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  // Matchup #1 VS clash
  { from: 4238, file: "audio/sfx_vs_clash.wav", vol: 0.75 },
  // Sea Lion -1 penalty bass drop
  { from: 5308, file: "audio/sfx_bass_drop.wav", vol: 0.72 },
  { from: 5345, file: "audio/sfx_rank_stamp.wav", vol: 0.66 },
  { from: 6225, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 7025, file: "audio/sfx_rank_stamp.wav", vol: 0.65 },
  { from: 7290, file: "audio/sfx_ui_pop.wav", vol: 0.62 },
  // Saltwater Croc -1 penalty bass drop
  { from: 9384, file: "audio/sfx_bass_drop.wav", vol: 0.78 },
  { from: 9424, file: "audio/sfx_rank_stamp.wav", vol: 0.68 },
  // Matchup #2 VS clash
  { from: 10266, file: "audio/sfx_vs_clash.wav", vol: 0.78 },
  // Great White -1 penalty bass drop
  { from: 11198, file: "audio/sfx_bass_drop.wav", vol: 0.8 },
  { from: 11238, file: "audio/sfx_rank_stamp.wav", vol: 0.7 },
  // Sole S-Rank 2.0s Climax Silence -> Heavy Sub-Bass Drop + Fanfare!
  { from: 11480, file: "audio/sfx_bass_drop.wav", vol: 0.88 },
  { from: 11535, file: "audio/sfx_buff_up.wav", vol: 0.76 },
  // Matchup #3 VS clash
  { from: 12685, file: "audio/sfx_vs_clash.wav", vol: 0.82 },
  { from: 13355, file: "audio/sfx_buff_up.wav", vol: 0.74 },
  { from: 13390, file: "audio/sfx_rank_stamp.wav", vol: 0.74 },
  // Raid Boss 2.0s Alarm -> Heavy Sub-Bass Drop + Alert!
  { from: 13676, file: "audio/sfx_bass_drop.wav", vol: 0.9 },
  { from: 13712, file: "audio/sfx_nerf_down.wav", vol: 0.72 },
  // Final Board Lock-in
  { from: 14890, file: "audio/sfx_rank_stamp.wav", vol: 0.7 },
];

/**
 * 第9作 v2『海の頂点捕食者サーバー 最強Tier表』（98点超・実視聴没入アップグレード版）
 * - 冒頭ネタバレ完全封鎖（mysterySilhouette={true}）＋16秒ルール圧縮（開始47秒でF突入！）
 * - 二重計上ゼロの4軸（狩猟・身体・機動・知能）×外因ペナルティ（-1段）完全分離
 * - 野生シャチポッド＋サファイア色調補正水中カット・野生オットセイ・餌付け棒除去ワニ採用
 * - スマホ視認性強化HUD＋キネティック強調字幕＋重低音ドロップSE＋ドラム入り5段階新BGM
 */
export const OceanApexTierFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const activeLine = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);
  const lastStartedLine = [...LINES].reverse().find((l) => frame >= l.start_frame);
  const currentChapter = activeLine?.chapter ?? lastStartedLine?.chapter ?? "C01";

  const isMuted = MUTES.some((w) => frame >= w.start_frame && frame <= w.end_frame);
  const bgmVol = isMuted ? 0.02 : 0.25;

  // Hypothesis badge anchored strictly to C08_L05 (13050 - 13335)
  const showHypothesis = frame >= 13050 && frame <= 13335;
  // Hide top-center chapter pill during both 2.0s Climax Bumpers & HypothesisBadge
  const isClimaxBumper = (frame >= 11477 && frame < 11537) || (frame >= 13673 && frame < 13733);
  const showChapterPill = !showHypothesis && !isClimaxBumper && frame >= 736 && frame < 15758;

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      {/* Master Audio: High-Contrast VOICEVOX + Upgraded 5-Mood Drum/Bass RPG BGM + Cinematic SFX */}
      <Audio src={staticFile("audio/ocean_apex_tier_narration_full.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/ocean_apex_tier_bgm_full.mp3")} volume={bgmVol} />
      {SFX_EVENTS.map((ev, idx) => (
        <Sequence key={idx} from={ev.from} durationInFrames={42}>
          <Audio src={staticFile(ev.file)} volume={ev.vol} />
        </Sequence>
      ))}

      {/* ================= CH01: Spoiler-Free Cold Open + 5s Title + 17s Rules (0 - 1400) ================= */}
      <Sequence from={0} durationInFrames={375}>
        <SpatialVideoCallout
          frame={frame}
          durationInFrames={375}
          videoSrc="media/o9_greatwhite_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_greatwhite_1_thumb.jpg"
          credit="Footage: Gremly Media (CC BY 3.0) / Wikimedia Commons"
          depthTag="OCEAN APEX SERVER • 海洋頂点捕食者格付け"
          headline="海の王者ホホジロザメは「Sランク」ではない？"
          subline="4軸スペック採点×外因ペナルティで海洋サーバー全9種を厳密検証"
          accentColor="#38BDF8"
          callouts={[
            { xPct: 58, yPct: 48, label: "全長5〜6m・部分内温性", sub: "素点S級…なのにA止まり？", appearFrame: 36 },
          ]}
        />
      </Sequence>

      {/* ZERO SPOILER: Full Silhouette + Heavy Blur + Glowing "?" until 06:22 Reveal! (375 - 576) */}
      <Sequence from={375} durationInFrames={201}>
        <SpatialVideoCallout
          frame={frame - 375}
          durationInFrames={201}
          videoSrc="media/o9_greatwhite_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_greatwhite_2_thumb.jpg"
          credit="Mystery Silhouette • Revealed in CH08"
          depthTag="SOLE S-RANK TEASER • 単独Sの正体"
          headline="サメを狩場から追い出す「知能特化の怪物」"
          subline="全海洋サーバーただ1種の単独Sランク──正体は後半クライマックスで解禁"
          accentColor="#F5D061"
          mysterySilhouette={true}
        />
      </Sequence>

      <Sequence from={576} durationInFrames={160}>
        <SpatialVideoCallout
          frame={frame - 576}
          durationInFrames={160}
          videoSrc="media/o9_bluewhale_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_bluewhale_1_thumb.jpg"
          credit="Footage: Blagoj Klincharski (CC BY 3.0) / Wikimedia Commons"
          depthTag="⚠ OUT-OF-RANKING RAID BOSS"
          headline="体長30m・150トン超のランク外レイドボスも潜む"
          subline="捕食者格付けの枠外に君臨する地球史上最大の生命体"
          accentColor="#F43F5E"
        />
      </Sequence>

      {/* Snappy 5-Second Editorial Title Card (736 - 890) */}
      <Sequence from={736} durationInFrames={154}>
        <AbsoluteFill style={{ backgroundColor: "#030712" }}>
          <Loop durationInFrames={330} layout="none">
            <OffthreadVideo
              src={staticFile("media/o9_greatwhite_2.mp4")}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.42, filter: "contrast(1.16) saturate(1.1)" }}
            />
          </Loop>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "radial-gradient(ellipse 75% 70% at 50% 48%, rgba(3,10,24,0.45) 0%, rgba(2,6,14,0.92) 82%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 120px",
              textAlign: "center",
              opacity: smoothstep(0, 14, frame - 736),
            }}
          >
            <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "0.28em", color: "#F5D061" }}>
              ECOLOGICAL ARCHIVE ／ OCEAN APEX TIER LIST
            </div>
            <div style={{ fontSize: 84, fontWeight: 900, color: "#FFFFFF", marginTop: 16, lineHeight: 1.15, textShadow: "0 12px 34px rgba(0,0,0,0.9)" }}>
              海の頂点捕食者サーバー
              <br />
              <span style={{ color: "#38BDF8" }}>最強Tier表</span>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, color: "#CBD5E1", marginTop: 18 }}>
              全9種 ＋ ランク外レイドボス ── 4軸スコア徹底解析
            </div>
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* Ultra-Crisp 17-Second Compressed Rulebook (890 - 1400) -> F-Rank starts at 00:47! */}
      <Sequence from={890} durationInFrames={510}>
        <TierRulesCard
          frame={frame - 890}
          title="海洋捕食者サーバー ── 4軸スペック＋外因ペナルティ"
          formula="素点 ＝（狩猟戦術 ＋ 身体スペック ＋ 遊泳機動 ＋ 知能・連携）÷ 4"
          axes={[
            { key: "HNT", label: "狩猟戦術", desc: "捕獲技術・武器運用・奇襲精度", appearFrame: 12 },
            { key: "PHY", label: "身体スペック", desc: "体格・咬合力・装甲・耐久力", appearFrame: 32 },
            { key: "MOB", label: "遊泳機動", desc: "瞬間加速・旋回性能・巡航力", appearFrame: 52 },
            { key: "INT", label: "知能・連携", desc: "戦術学習・群れ協調・問題解決", appearFrame: 72 },
          ]}
          thresholds={[
            { tier: "S", label: "85.0以上" },
            { tier: "A", label: "75.0〜84.9" },
            { tier: "B", label: "65.0〜74.9" },
            { tier: "C", label: "55.0〜64.9" },
            { tier: "D", label: "40.0〜54.9" },
            { tier: "F", label: "39.9以下" },
          ]}
          thresholdsAppearFrame={175}
          penaltyText="4軸外の構造的ボトルネック（草食転向・変温冷水不可・対群れ相性負け）のみ −1段 降格"
          penaltyAppearFrame={265}
          photoSrc="media/o9_greatwhite_1_thumb.jpg"
          photoCredit="Photo frame: Gremly Media (CC BY 3.0) / Wikimedia Commons"
        />
      </Sequence>

      {/* ================= CH02: F-Rank (Green Sea Turtle) & D-Rank (Lionfish) (1400 - 3445) ================= */}
      <Sequence from={1400} durationInFrames={886}>
        <FloatingHudVideoScene
          frame={frame - 1400}
          durationInFrames={886}
          speciesName="アオウミガメ"
          scientificName="Chelonia mydas"
          buildTag="爬虫類枠の異端・成体で海草食転向"
          tier="F"
          videoSrc="media/o9_turtle_1.mp4"
          secondaryVideoSrc="media/o9_turtle_2.mp4"
          switchFrame={460}
          videoLoopFrames={330}
          secondaryLoopFrames={230}
          photoSrc="media/o9_turtle_1_thumb.jpg"
          credit="Footage: Piyush Kumar (CC BY 2.0) / Wikimedia Commons"
          secondaryCredit="Footage: Adam Fish (CC BY 3.0) / Wikimedia Commons"
          statPills={[
            { label: "狩猟戦術 (HNT)", valueText: "12 / 100", barPct: 12, accent: "#A855F7", appearFrame: 120 },
            { label: "ペナルティ", valueText: "−1段（捕食離脱）", accent: "#F43F5E", appearFrame: 560 },
          ]}
          popup={{
            kind: "CHAT",
            title: "※進化は結果論のビルド（自ら点は振らない）",
            detail: "成体で海草・藻類食へ転向。甲羅は堅いが大型サメに加速で勝てない。",
            appearFrame: 240,
          }}
        />
      </Sequence>

      <Sequence from={2286} durationInFrames={266}>
        <BioStatusHud
          frame={frame - 2286}
          durationInFrames={266}
          speciesName="アオウミガメ"
          scientificName="Chelonia mydas"
          buildClass="重装甲・草食転向ビルド"
          tier="F"
          videoSrc="media/o9_turtle_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_turtle_1_thumb.jpg"
          photoCredit="Piyush Kumar (CC BY 2.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 12, highlight: true },
            { key: "PHY", label: "身体スペック", value: 52 },
            { key: "MOB", label: "遊泳機動", value: 46 },
            { key: "INT", label: "知能・連携", value: 50 },
          ]}
          scoreLine={{ score: 40.0, rawTier: "D", penalty: "捕食戦線から離脱（−1段）", finalTier: "F", appearFrame: 30 }}
          skills={[
            { type: "PASSIVE", name: "重装甲キャラペース", desc: "堅牢な甲羅を持つが大型サメには加速で逃げ切れない" },
            { type: "ACTIVE", name: "成体・海草食シフト", desc: "幼体は雑食だが成体でほぼ完全な草食へ移行" },
          ]}
        />
      </Sequence>

      <Sequence from={2552} durationInFrames={580}>
        <FloatingHudVideoScene
          frame={frame - 2552}
          durationInFrames={580}
          speciesName="ミノカサゴ"
          scientificName="Pterois volitans"
          buildTag="毒棘カウンター＆大西洋の外来種ブレイク"
          tier="D"
          videoSrc="media/o9_lionfish_1.mp4"
          secondaryVideoSrc="media/o9_lionfish_2.mp4"
          switchFrame={290}
          videoLoopFrames={330}
          secondaryLoopFrames={330}
          photoSrc="media/o9_lionfish_1_thumb.jpg"
          credit="Footage: Vassia Atanassova - Spiritia (CC BY 3.0) / Wikimedia Commons"
          statPills={[
            { label: "体長レンジ", valueText: "約 30〜40 cm", accent: "#FACC15", appearFrame: 250 },
            { label: "身体スペック (PHY)", valueText: "26 / 100", barPct: 26, accent: "#F43F5E", appearFrame: 360 },
          ]}
          pins={[
            { xPct: 58, yPct: 30, label: "背びれ・腹びれの毒棘", sub: "接触カウンター武器", appearFrame: 80 },
          ]}
          popup={{
            kind: "BUFF",
            title: "大西洋サンゴ礁での外来種ブレイク",
            detail: "天敵不在の海では暴れるが、本来の海では小型・低速が致命傷。",
            appearFrame: 260,
          }}
        />
      </Sequence>

      <Sequence from={3132} durationInFrames={313}>
        <BioStatusHud
          frame={frame - 3132}
          durationInFrames={313}
          speciesName="ミノカサゴ"
          scientificName="Pterois volitans"
          buildClass="毒棘カウンター・サンゴ礁侵略者"
          tier="D"
          videoSrc="media/o9_lionfish_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_lionfish_2_thumb.jpg"
          photoCredit="Vassia Atanassova - Spiritia (CC BY 3.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 68 },
            { key: "PHY", label: "身体スペック", value: 26, highlight: true },
            { key: "MOB", label: "遊泳機動", value: 44 },
            { key: "INT", label: "知能・連携", value: 46 },
          ]}
          scoreLine={{ score: 46.0, rawTier: "D", finalTier: "D", appearFrame: 30 }}
          skills={[
            { type: "PASSIVE", name: "毒棘アーマー", desc: "背びれ・腹びれの毒棘で同格以下を牽制" },
            { type: "ACTIVE", name: "胸びれ包囲＆吸引", desc: "小魚を追い込み一気に吸い込む（Albins & Hixon 2008）" },
          ]}
        />
      </Sequence>

      {/* ================= CH03: C-Rank (Moray + Matchup 1 + Wild Fur Seal) (3445 - 5605) ================= */}
      <Sequence from={3445} durationInFrames={548}>
        <FloatingHudVideoScene
          frame={frame - 3445}
          durationInFrames={548}
          speciesName="ウツボ"
          scientificName="Muraenidae"
          buildTag="第二の顎「咽頭顎」・岩礁待ち伏せ職人"
          tier="C"
          videoSrc="media/o9_moray_2.mp4"
          secondaryVideoSrc="media/o9_moray_1.mp4"
          switchFrame={300}
          videoLoopFrames={330}
          secondaryLoopFrames={330}
          photoSrc="media/o9_moray_2_thumb.jpg"
          credit="Footage: Nesnad (CC BY-SA 4.0) / Wikimedia Commons"
          secondaryCredit="Footage: Christopher, Tania and Isabelle Luna (CC BY 2.0)"
          statPills={[
            { label: "狩猟戦術 (HNT)", valueText: "70 / 100", barPct: 70, accent: "#22C55E", appearFrame: 60 },
            { label: "遊泳機動 (MOB)", valueText: "46 / 100（外洋弱）", barPct: 46, accent: "#F43F5E", appearFrame: 310 },
          ]}
          pins={[
            { xPct: 36, yPct: 48, label: "喉奥の「咽頭顎」", sub: "獲物を喉へ強制牽引", appearFrame: 120 },
          ]}
          popup={{
            kind: "SKILL",
            title: "二段階ジャウ・グラップル（咽頭顎）",
            detail: "内側の顎を射出して大型獲物を喉へ引き込む（Mehta & Wainwright 2007）。",
            appearFrame: 130,
          }}
        />
      </Sequence>

      <Sequence from={3993} durationInFrames={243}>
        <BioStatusHud
          frame={frame - 3993}
          durationInFrames={243}
          speciesName="ウツボ"
          scientificName="Muraenidae"
          buildClass="咽頭顎・岩礁待ち伏せ特化"
          tier="C"
          videoSrc="media/o9_moray_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_moray_2_thumb.jpg"
          photoCredit="Nesnad (CC BY-SA 4.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 70, highlight: true },
            { key: "PHY", label: "身体スペック", value: 56 },
            { key: "MOB", label: "遊泳機動", value: 46 },
            { key: "INT", label: "知能・連携", value: 52 },
          ]}
          scoreLine={{ score: 56.0, rawTier: "C", finalTier: "C", appearFrame: 25 }}
          skills={[
            { type: "ULTIMATE", name: "咽頭顎（第二の顎）", desc: "喉奥から内側の顎を突き出し逃さず嚥下" },
            { type: "PASSIVE", name: "岩礁ステルス", desc: "狭い岩陰では無類だが開けた外洋では無力" },
          ]}
        />
      </Sequence>

      {/* Matchup #1: Moray Eel vs Lionfish (4236 - 4738) */}
      <Sequence from={4236} durationInFrames={502}>
        <MatchupCard
          frame={frame - 4236}
          durationInFrames={502}
          title="中盤対戦①：サンゴ礁の主導権争い"
          subtitle="岩陰の奇襲リーチ＆咽頭顎 vs 背びれ毒棘"
          left={{
            name: "ウツボ (C)",
            roleTag: "岩礁奇襲・咽頭顎",
            photoSrc: "media/o9_moray_2_thumb.jpg",
            videoSrc: "media/o9_moray_2.mp4",
            videoLoopFrames: 330,
            color: "#22C55E",
            weapon: "喉奥の咽頭顎＆岩陰奇襲（毒魚の捕食記録あり）",
            advantage: "WIN",
          }}
          right={{
            name: "ミノカサゴ (D)",
            roleTag: "毒棘カウンター",
            photoSrc: "media/o9_lionfish_1_thumb.jpg",
            videoSrc: "media/o9_lionfish_1.mp4",
            videoLoopFrames: 330,
            color: "#38BDF8",
            weapon: "背びれ・腹びれの毒棘（体格30〜40cm級）",
            advantage: "LOSE",
          }}
          verdictText="相性判定：ウツボ優勢（奇襲リーチと体格差で押し切る）"
        />
      </Sequence>

      {/* Wild Fur Seal (100% Wild Coastline Footage — Zero Zoo Pool!) (4738 - 5300) */}
      <Sequence from={4738} durationInFrames={562}>
        <FloatingHudVideoScene
          frame={frame - 4738}
          durationInFrames={562}
          speciesName="オットセイ・アシカ類"
          scientificName="Otariidae"
          buildTag="前脚ヒレ高機動＆水流探知ハンター"
          tier="C"
          videoSrc="media/o9_sealion_2.mp4"
          secondaryVideoSrc="media/o9_sealion_1.mp4"
          switchFrame={285}
          videoLoopFrames={330}
          secondaryLoopFrames={330}
          photoSrc="media/o9_sealion_2_thumb.jpg"
          credit="Footage: Katja Schulz (CC BY 2.0) / Wikimedia Commons"
          statPills={[
            { label: "遊泳機動 (MOB)", valueText: "78 / 100", barPct: 78, accent: "#22C55E", appearFrame: 70 },
            { label: "外因ペナルティ", valueText: "−1段（上位の被食圧）", accent: "#F43F5E", appearFrame: 310 },
          ]}
          popup={{
            kind: "NERF",
            title: "「皮下脂肪が美味しすぎる」頂点勢の最優先標的",
            detail: "素点は69.0点のB級だが、サメとシャチに狙われ続ける環境被食圧で降格。",
            appearFrame: 300,
          }}
        />
      </Sequence>

      <Sequence from={5300} durationInFrames={305}>
        <BioStatusHud
          frame={frame - 5300}
          durationInFrames={305}
          speciesName="オットセイ・アシカ類"
          scientificName="Otariidae"
          buildClass="高機動ハンター（上位被食圧 −1段）"
          tier="C"
          videoSrc="media/o9_sealion_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_sealion_2_thumb.jpg"
          photoCredit="Katja Schulz (CC BY 2.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 72 },
            { key: "PHY", label: "身体スペック", value: 58 },
            { key: "MOB", label: "遊泳機動", value: 78, highlight: true },
            { key: "INT", label: "知能・連携", value: 68 },
          ]}
          scoreLine={{ score: 69.0, rawTier: "B", penalty: "頂点勢の主要標的（被食圧 −1段）", finalTier: "C", appearFrame: 30 }}
          skills={[
            { type: "PASSIVE", name: "ヒゲ水流トラッキング", desc: "魚が残した水流の渦を感知して追尾" },
            { type: "ACTIVE", name: "前脚ヒレの3D旋回", desc: "高い小回り性能で魚群を翻弄" },
          ]}
        />
      </Sequence>

      {/* ================= CH04: B-Rank (Barracuda & Reef/Bull Sharks) (5605 - 7284) ================= */}
      <Sequence from={5605} durationInFrames={612}>
        <FloatingHudVideoScene
          frame={frame - 5605}
          durationInFrames={612}
          speciesName="オニカマス（バラクーダ）"
          scientificName="Sphyraena barracuda"
          buildTag="銀色の魚雷・瞬間加速スプリンター"
          tier="B"
          videoSrc="media/o9_barracuda_1.mp4"
          secondaryVideoSrc="media/o9_barracuda_2.mp4"
          switchFrame={310}
          videoLoopFrames={330}
          secondaryLoopFrames={330}
          photoSrc="media/o9_barracuda_1_thumb.jpg"
          credit="Footage: Kora27 (CC BY-SA 4.0) / Wikimedia Commons"
          statPills={[
            { label: "瞬間加速（推定）", valueText: "40〜58 km/h級", accent: "#FACC15", appearFrame: 120 },
            { label: "遊泳機動 (MOB)", valueText: "82 / 100", barPct: 82, accent: "#38BDF8", appearFrame: 360 },
          ]}
          popup={{
            kind: "SKILL",
            title: "魚雷バースト＆カミソリ牙の一閃",
            detail: "短距離の爆発的ダッシュは驚異的だが、持久戦と大型サメ戦が苦手。",
            appearFrame: 340,
          }}
        />
      </Sequence>

      <Sequence from={6217} durationInFrames={228}>
        <BioStatusHud
          frame={frame - 6217}
          durationInFrames={228}
          speciesName="オニカマス（バラクーダ）"
          scientificName="Sphyraena barracuda"
          buildClass="高火力スプリンター・単独魚雷ビルド"
          tier="B"
          videoSrc="media/o9_barracuda_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_barracuda_1_thumb.jpg"
          photoCredit="Kora27 (CC BY-SA 4.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 76 },
            { key: "PHY", label: "身体スペック", value: 64 },
            { key: "MOB", label: "遊泳機動", value: 82, highlight: true },
            { key: "INT", label: "知能・連携", value: 46 },
          ]}
          scoreLine={{ score: 67.0, rawTier: "B", finalTier: "B", appearFrame: 25 }}
          skills={[
            { type: "ACTIVE", name: "瞬間バースト突進", desc: "推定時速40〜58km級の初速で獲物を一撃離脱" },
            { type: "PASSIVE", name: "単独軽量フレーム", desc: "持久力・耐久力に限界があり大型サメには劣勢" },
          ]}
        />
      </Sequence>

      <Sequence from={6445} durationInFrames={572}>
        <FloatingHudVideoScene
          frame={frame - 6445}
          durationInFrames={572}
          speciesName="メジロザメ類"
          scientificName="Carcharhinus amblyrhynchos / C. leucas"
          buildTag="電気レーダー＆海水〜淡水対応の万能パトロール"
          tier="B"
          videoSrc="media/o9_reefshark_1.mp4"
          secondaryVideoSrc="media/o9_reefshark_2.mp4"
          switchFrame={265}
          videoLoopFrames={330}
          secondaryLoopFrames={300}
          photoSrc="media/o9_reefshark_1_thumb.jpg"
          credit="Footage: EMMA TOLMIE (CC BY 3.0) / Wikimedia Commons"
          secondaryCredit="Footage: Brunnschweiler J, Baensch H (CC BY 2.5) / PLOS ONE"
          statPills={[
            { label: "固有センサー", valueText: "ロレンチーニ器官", accent: "#38BDF8", appearFrame: 90 },
            { label: "狩猟戦術 (HNT)", valueText: "78 / 100", barPct: 78, accent: "#22C55E", appearFrame: 280 },
          ]}
          popup={{
            kind: "BUFF",
            title: "オオメジロザメ：浸透圧調節で淡水河川へ侵入",
            detail: "海〜大河まで活動域を広げる万能ビルド。体格2〜3m上限で惜しくもB上位。",
            appearFrame: 270,
          }}
        />
      </Sequence>

      <Sequence from={7017} durationInFrames={267}>
        <BioStatusHud
          frame={frame - 7017}
          durationInFrames={267}
          speciesName="メジロザメ類"
          scientificName="Carcharhinus spp."
          buildClass="サンゴ礁・沿岸パトロール主力"
          tier="B"
          videoSrc="media/o9_reefshark_2.mp4"
          videoLoopFrames={300}
          photoSrc="media/o9_reefshark_1_thumb.jpg"
          photoCredit="Brunnschweiler J, Baensch H (CC BY 2.5)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 78, highlight: true },
            { key: "PHY", label: "身体スペック", value: 74 },
            { key: "MOB", label: "遊泳機動", value: 78 },
            { key: "INT", label: "知能・連携", value: 62 },
          ]}
          scoreLine={{ score: 73.0, rawTier: "B", finalTier: "B", appearFrame: 25 }}
          skills={[
            { type: "PASSIVE", name: "ロレンチーニ器官", desc: "砂下の獲物の微弱な生体電気を正確に捕捉" },
            { type: "PASSIVE", name: "広塩性（オオメジロザメ）", desc: "浸透圧調節で海水・汽水・淡水河川まで往来" },
          ]}
        />
      </Sequence>

      {/* ================= CH05: Mid-point Tier Board & S-Grade Teaser (7284 - 7882) ================= */}
      <Sequence from={7284} durationInFrames={300}>
        <TierBoardScene
          frame={frame - 7284}
          title="海洋捕食者サーバー 中間Tier表（F〜B確定）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          highlightRanks={["S", "A"]}
          entries={[
            TIER_ITEMS.turtle,
            TIER_ITEMS.lionfish,
            TIER_ITEMS.moray,
            TIER_ITEMS.sealion,
            TIER_ITEMS.barracuda,
            TIER_ITEMS.reefshark,
          ]}
        />
      </Sequence>

      <Sequence from={7584} durationInFrames={298}>
        <PatchNotesCard
          frame={frame - 7584}
          versionTag="OCEAN META // TOP-3 PREVIEW"
          title="残る3種：全員「素点S級（平均85点以上）」"
          subtitle="ここから先は桁違いの怪物帯──なぜ2種はAランクへ落とされるのか？"
          photoSrc="media/o9_greatwhite_2_thumb.jpg"
          photoCredit="Photo frame: Gremly Media (CC BY 3.0) / Wikimedia Commons"
          changes={[
            { kind: "BUFF", stat: "素点S級 3強", delta: "平均 85.5〜95.0", detail: "イリエワニ(86.0)・ホホジロザメ(85.5)・シャチ(95.0)" },
            { kind: "NERF", stat: "外因ペナルティ", delta: "−1段 降格", detail: "「変温の壁」と「単独行動の限界」が単独Sを分かつ" },
          ]}
        />
      </Sequence>

      {/* ================= CH06: A-Rank #1 (Saltwater Crocodile — Driving Heroic BGM!) (7882 - 9658) ================= */}
      <Sequence from={7882} durationInFrames={1496}>
        <FloatingHudVideoScene
          frame={frame - 7882}
          durationInFrames={1496}
          speciesName="イリエワニ"
          scientificName="Crocodylus porosus"
          buildTag="現生最強クラス咬合力・河口＆沿岸の重戦車"
          tier="A"
          videoSrc="media/o9_croc_1.mp4"
          secondaryVideoSrc="media/o9_croc_2.mp4"
          switchFrame={760}
          videoLoopFrames={330}
          secondaryLoopFrames={285}
          photoSrc="media/o9_croc_1_thumb.jpg"
          credit="Footage: Fernanda (CC BY 3.0) / Wikimedia Commons"
          secondaryCredit="Footage: Mutante (CC BY-SA 3.0) / Wikimedia Commons"
          statPills={[
            { label: "実測咬合力", valueText: "約 16,400 N（1.6t超）", barPct: 98, accent: "#F97316", appearFrame: 260 },
            { label: "身体スペック (PHY)", valueText: "98 / 100", barPct: 98, accent: "#FACC15", appearFrame: 860 },
            { label: "外因ペナルティ", valueText: "−1段（変温・冷水不可）", accent: "#F43F5E", appearFrame: 1220 },
          ]}
          popup={{
            kind: "NERF",
            title: "変温動物の壁：温帯・極海サーバー不可",
            detail: "舌の塩類腺で島渡りは可能だが、低水温と外洋長期戦で行動制限。",
            appearFrame: 1210,
          }}
        />
      </Sequence>

      <Sequence from={9378} durationInFrames={280}>
        <BioStatusHud
          frame={frame - 9378}
          durationInFrames={280}
          speciesName="イリエワニ"
          scientificName="Crocodylus porosus"
          buildClass="咬合力1.6t超・河口＆沿岸の重戦車"
          tier="A"
          videoSrc="media/o9_croc_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_croc_1_thumb.jpg"
          photoCredit="Fernanda (CC BY 3.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 86 },
            { key: "PHY", label: "身体スペック", value: 98, highlight: true },
            { key: "MOB", label: "遊泳機動", value: 76 },
            { key: "INT", label: "知能・連携", value: 84 },
          ]}
          scoreLine={{ score: 86.0, rawTier: "S", penalty: "変温ゆえ寒冷海域・外洋不可（−1段）", finalTier: "A", appearFrame: 30 }}
          skills={[
            { type: "ULTIMATE", name: "16,400N クラッシュバイト", desc: "現生動物最強クラスの咬合力（Erickson et al. 2012）" },
            { type: "PASSIVE", name: "舌の塩類腺", desc: "余分な塩分を排出し海流で数百km遠征可能" },
          ]}
        />
      </Sequence>

      {/* ================= CH07: A-Rank #2 (Great White Shark) + Matchup 2 (9658 - 11477) ================= */}
      <Sequence from={9658} durationInFrames={606}>
        <FloatingHudVideoScene
          frame={frame - 9658}
          durationInFrames={606}
          speciesName="ホホジロザメ"
          scientificName="Carcharodon carcharias"
          buildTag="部分内温性（奇網）・冷海対応の単独暗殺者"
          tier="A"
          videoSrc="media/o9_greatwhite_2.mp4"
          secondaryVideoSrc="media/o9_greatwhite_1.mp4"
          switchFrame={300}
          videoLoopFrames={330}
          secondaryLoopFrames={330}
          photoSrc="media/o9_greatwhite_2_thumb.jpg"
          credit="Footage: Gremly Media (CC BY 3.0) / Wikimedia Commons"
          statPills={[
            { label: "全長レンジ", valueText: "最大 5〜6 m級", accent: "#38BDF8", appearFrame: 50 },
            { label: "固有機構", valueText: "奇網（部分内温性）", accent: "#F97316", appearFrame: 290 },
          ]}
          popup={{
            kind: "BUFF",
            title: "部分内温性：冷たい海でも高速奇襲を起動",
            detail: "血管網（奇網）で筋肉を海水より高温に保ち深場から急襲（Goldman 1997）。",
            appearFrame: 290,
          }}
        />
      </Sequence>

      {/* Matchup #2: Saltwater Crocodile vs Great White Shark (10264 - 10856) */}
      <Sequence from={10264} durationInFrames={592}>
        <MatchupCard
          frame={frame - 10264}
          durationInFrames={592}
          title="Aランク頂上対決：マップで勝敗が割れる二大巨獣"
          subtitle="河口・浅瀬の咬合力1.6t重戦車 vs 外洋・冷水域の部分内温暗殺者"
          left={{
            name: "イリエワニ (A)",
            roleTag: "河口・浅瀬の重装甲待ち伏せ",
            photoSrc: "media/o9_croc_1_thumb.jpg",
            videoSrc: "media/o9_croc_1.mp4",
            videoLoopFrames: 330,
            color: "#F97316",
            weapon: "実測16,400N咬合力（濁った河口・浅瀬で無敵）",
            advantage: "EVEN",
          }}
          right={{
            name: "ホホジロザメ (A)",
            roleTag: "外洋・冷水域の高速奇襲",
            photoSrc: "media/o9_greatwhite_2_thumb.jpg",
            videoSrc: "media/o9_greatwhite_2.mp4",
            videoLoopFrames: 330,
            color: "#38BDF8",
            weapon: "部分内温性（奇網）＆遊泳機動88点",
            advantage: "EVEN",
          }}
          verdictText="相性判定：マップ完全依存（河口＝イリエワニ ／ 外洋・冷水＝ホホジロザメ）"
        />
      </Sequence>

      <Sequence from={10856} durationInFrames={621}>
        <BioStatusHud
          frame={frame - 10856}
          durationInFrames={621}
          speciesName="ホホジロザメ"
          scientificName="Carcharodon carcharias"
          buildClass="単独最強の暗殺者（対群れ相性 −1段）"
          tier="A"
          videoSrc="media/o9_greatwhite_1.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_greatwhite_1_thumb.jpg"
          photoCredit="Gremly Media (CC BY 3.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 90, highlight: true },
            { key: "PHY", label: "身体スペック", value: 92 },
            { key: "MOB", label: "遊泳機動", value: 88 },
            { key: "INT", label: "知能・連携", value: 72 },
          ]}
          scoreLine={{ score: 85.5, rawTier: "S", penalty: "単独ビルドゆえ集団天敵に相性負け（−1段）", finalTier: "A", appearFrame: 345 }}
          skills={[
            { type: "PASSIVE", name: "奇網（部分内温性）", desc: "冷水域でも爆発的加速を維持する魚類最強級エンジン" },
            { type: "ACTIVE", name: "下方ステルス奇襲", desc: "深場から上方シルエットを突き上げる一撃離脱戦術" },
          ]}
        />
      </Sequence>

      {/* ================= CH08: 2.0s Climax Bumper + Wild Ocean Sole S-Rank Orca + Matchup 3 (11477 - 13673) ================= */}
      <Sequence from={11477} durationInFrames={60}>
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse 70% 70% at 50% 50%, #450A0A 0%, #09030A 65%, #02040A 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "0.34em", color: "#F5D061" }}>
            APEX TIER S — SOLE CHAMPION
          </div>
          <div
            style={{
              fontSize: 98,
              fontWeight: 900,
              color: "#FFE600",
              marginTop: 18,
              textShadow: "0 0 48px rgba(255,230,0,0.55), 0 12px 30px rgba(0,0,0,0.95)",
            }}
          >
            単独 S ランク 解禁
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "#FEE2E2", marginTop: 18 }}>
            全海洋サーバーを支配する、ただ一種の絶対王者
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* UPGRADED WILD OCEAN POD (o9_orca_1) -> DEEP-SAPPHIRE GRADED UNDERWATER ORCA (o9_orca_2)! */}
      <Sequence from={11537} durationInFrames={1146}>
        <FloatingHudVideoScene
          frame={frame - 11537}
          durationInFrames={1146}
          speciesName="シャチ"
          scientificName="Orcinus orca"
          buildTag="全海域制覇×文化伝承×組織戦術の絶対王者"
          tier="S"
          videoSrc="media/o9_orca_1.mp4"
          secondaryVideoSrc="media/o9_orca_2.mp4"
          switchFrame={540}
          videoLoopFrames={255}
          secondaryLoopFrames={330}
          photoSrc="media/o9_orca_2_thumb.jpg"
          credit="Footage: Fair Projects (CC BY 3.0) / Wikimedia Commons (Wild Ocean)"
          statPills={[
            { label: "全長・体重", valueText: "8〜9 m ／ 6トン超", accent: "#F5D061", appearFrame: 225 },
            { label: "知能・連携 (INT)", valueText: "98 / 100", barPct: 98, accent: "#FF3B30", appearFrame: 575 },
          ]}
          popup={{
            kind: "SKILL",
            title: "文化伝承：ウェーブウォッシング＆包囲戦術",
            detail: "母系集団で戦術を世代継承。南極では大波を起こし氷上のアザラシを落とす（Pitman & Durban 2012）。",
            appearFrame: 860,
          }}
        />
      </Sequence>

      {/* Matchup #3: Great White Shark vs Sapphire Wild Orca (12683 - 13347) */}
      <Sequence from={12683} durationInFrames={664}>
        <MatchupCard
          frame={frame - 12683}
          durationInFrames={664}
          title="頂上決戦③：ホホジロザメ vs シャチ"
          subtitle="南アフリカ沿岸で記録された「肝臓狙い」と数ヶ月の狩場放棄（Towner et al. 2022）"
          left={{
            name: "ホホジロザメ (A)",
            roleTag: "単独行動・高速暗殺ビルド",
            photoSrc: "media/o9_greatwhite_2_thumb.jpg",
            videoSrc: "media/o9_greatwhite_2.mp4",
            videoLoopFrames: 330,
            color: "#FB923C",
            weapon: "素点85.5の単体火力（集団戦術への対処手段なし）",
            advantage: "LOSE",
          }}
          right={{
            name: "シャチ (単独S)",
            roleTag: "組織連携・知能98＆巨体",
            photoSrc: "media/o9_orca_2_thumb.jpg",
            videoSrc: "media/o9_orca_2.mp4",
            videoLoopFrames: 330,
            color: "#FF3B30",
            weapon: "平均95.0・肝臓精密摘出＆数ヶ月の海域追放",
            advantage: "WIN",
          }}
          verdictText="相性判定：シャチ圧勝（サメが数ヶ月も海域を放棄する構造的格差）"
        />
      </Sequence>

      <Sequence from={13347} durationInFrames={326}>
        <BioStatusHud
          frame={frame - 13347}
          durationInFrames={326}
          speciesName="シャチ"
          scientificName="Orcinus orca"
          buildClass="知能×文化×全海域制覇・単独S王者"
          tier="S"
          videoSrc="media/o9_orca_2.mp4"
          videoLoopFrames={330}
          photoSrc="media/o9_orca_2_thumb.jpg"
          photoCredit="Fair Projects (CC BY 3.0)"
          stats={[
            { key: "HNT", label: "狩猟戦術", value: 96 },
            { key: "PHY", label: "身体スペック", value: 92 },
            { key: "MOB", label: "遊泳機動", value: 94 },
            { key: "INT", label: "知能・連携", value: 98, highlight: true },
          ]}
          scoreLine={{ score: 95.0, rawTier: "S", finalTier: "S", appearFrame: 30 }}
          skills={[
            { type: "ULTIMATE", name: "文化伝承・連携戦術", desc: "群れ固有の狩猟スキルを次世代へ受け継ぐ海洋唯一の戦術体系" },
            { type: "PASSIVE", name: "全海洋サーバー適応", desc: "赤道から両極まで恒温性と持久力で完全制覇（天敵ゼロ）" },
          ]}
        />
      </Sequence>

      {/* ================= CH09: 2.0s Raid Boss Alarm + Blue Whale (13673 - 14877) ================= */}
      <Sequence from={13673} durationInFrames={60}>
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse 75% 75% at 50% 50%, #4C0519 0%, #14041A 62%, #02040A 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "0.3em", color: "#FDA4AF" }}>
            ⚠ WARNING : OUT-OF-RANKING ENTITY DETECTED ⚠
          </div>
          <div
            style={{
              fontSize: 96,
              fontWeight: 900,
              color: "#FFE600",
              marginTop: 18,
              textShadow: "0 0 44px rgba(225,29,72,0.75)",
            }}
          >
            ランク外 レイドボス出現
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "#FECDD3", marginTop: 18 }}>
            地球史上最大の生命体 ── 捕食者格付けの枠外
          </div>
        </AbsoluteFill>
      </Sequence>

      <Sequence from={13733} durationInFrames={872}>
        <FloatingHudVideoScene
          frame={frame - 13733}
          durationInFrames={872}
          speciesName="シロナガスクジラ"
          scientificName="Balaenoptera musculus"
          buildTag="地球史上最大・絶対不可侵の移動要塞"
          tier="RAID"
          videoSrc="media/o9_bluewhale_1.mp4"
          secondaryVideoSrc="media/o9_bluewhale_2.mp4"
          switchFrame={440}
          videoLoopFrames={330}
          secondaryLoopFrames={330}
          photoSrc="media/o9_bluewhale_1_thumb.jpg"
          credit="Footage: Blagoj Klincharski (CC BY 3.0) / Wikimedia Commons"
          statPills={[
            { label: "全長・体重", valueText: "最大 30m ／ 150t超", barPct: 100, accent: "#F43F5E", appearFrame: 295 },
            { label: "心臓重量", valueText: "約 180 kg", accent: "#FACC15", appearFrame: 420 },
            { label: "1回の突進摂食", valueText: "海水 70トン超", accent: "#38BDF8", appearFrame: 630 },
          ]}
          popup={{
            kind: "CHAT",
            title: "「恐竜時代のどの巨獣よりも重い規格外」",
            detail: "オキアミを濾過摂食する平和な巨人。健康な成体は圧倒的質量で通常不可侵。",
            appearFrame: 320,
          }}
        />
      </Sequence>

      <Sequence from={14605} durationInFrames={272}>
        <ScaleAndBiomeBar
          frame={frame - 14605}
          biomeName="全外洋・南極海サーバー（レイドボス領域）"
          biomeCondition="巨大質量ゆえの超高カロリー需要（1日最大数トンのオキアミ）"
          biomeColor="#E11D48"
          compareTitle="地球史上最大の質量比較（トン・比例目盛）"
          items={[
            { label: "ホホジロザメ (A)", value: 2, unitText: "約 2 t" },
            { label: "シャチ (単独S)", value: 6, unitText: "約 6 t+" },
            { label: "シロナガスクジラ (RAID)", value: 150, unitText: "150 t超", highlight: true },
          ]}
          photoSrc="media/o9_bluewhale_2_thumb.jpg"
          photoCredit="Photo frame: Blagoj Klincharski (CC BY 3.0) / Wikimedia Commons"
          axisNote="※稀にシャチの大群による襲撃報告もあるが（Totterdell et al. 2022）、健康な成体は通常不可侵"
        />
      </Sequence>

      {/* ================= CH10: Final Tier Board & Condensed Finale (14877 - 16126) ================= */}
      <Sequence from={14877} durationInFrames={881}>
        <TierBoardScene
          frame={frame - 14877}
          title="海の頂点捕食者サーバー 最終Tier表（全9種＋RAID）"
          evaluationRule={EVAL_RULE}
          ranks={ALL_RANKS}
          spotlightId="orca"
          spotlightSummary="全海域適応×知能と文化伝承（98）×天敵ゼロ。海洋サーバーただ一種の単独S王者！"
          entries={[
            TIER_ITEMS.orca,
            TIER_ITEMS.croc,
            TIER_ITEMS.greatwhite,
            TIER_ITEMS.reefshark,
            TIER_ITEMS.barracuda,
            TIER_ITEMS.sealion,
            TIER_ITEMS.moray,
            TIER_ITEMS.lionfish,
            TIER_ITEMS.turtle,
            TIER_ITEMS.bluewhale,
          ]}
        />
      </Sequence>

      <Sequence from={15758} durationInFrames={368}>
        <AbsoluteFill style={{ backgroundColor: "#02060E" }}>
          <Loop durationInFrames={330} layout="none">
            <OffthreadVideo
              src={staticFile("media/o9_orca_2.mp4")}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.45, filter: "contrast(1.12) saturate(1.12)" }}
            />
          </Loop>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(2,6,14,0.62) 0%, rgba(2,6,14,0.86) 100%)" }} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 120px",
              textAlign: "center",
              gap: 22,
            }}
          >
            <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "0.24em", color: "#F5D061" }}>
              ECOLOGICAL ARCHIVE ／ NEXT SERVER
            </div>
            <div style={{ fontSize: 64, fontWeight: 900, color: "#FFFFFF", lineHeight: 1.2 }}>
              あなたが最強と思う海の捕食者は？
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, color: "#7DD3FC" }}>
              ぜひコメント欄で教えてください！
            </div>
            <div
              style={{
                marginTop: 12,
                background: "rgba(15, 23, 42, 0.9)",
                border: "2px solid #F5D061",
                borderRadius: 16,
                padding: "16px 36px",
                fontSize: 28,
                fontWeight: 900,
                color: "#FDE68A",
              }}
            >
              次回予告：空の頂点『猛禽類サーバー 最強Tier表』
            </div>
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* Top-Center Chapter Progress Pill */}
      {showChapterPill && (
        <div
          style={{
            position: "absolute",
            top: 18,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(3, 9, 22, 0.86)",
            border: "1.5px solid rgba(148, 163, 184, 0.38)",
            borderRadius: 999,
            padding: "5px 20px",
            fontSize: 15,
            fontWeight: 800,
            color: "#E2E8F0",
            letterSpacing: "0.08em",
            zIndex: 40,
            pointerEvents: "none",
          }}
        >
          {CHAPTER_LABELS[currentChapter] ?? CHAPTER_LABELS.C01}
        </div>
      )}

      {/* Hypothesis Badge (strictly anchored to C08_L05) */}
      {showHypothesis && <HypothesisBadge label="※擬死利用の機序は研究上の仮説・検証継続中" />}

      {/* Kinetic Highlighted Subtitle (with {{gold:...}} / {{red:...}} / {{cyan:...}} emphasis!) */}
      {activeLine && <HighlightedSubtitle text={activeLine.rich_text ?? activeLine.text} />}
    </AbsoluteFill>
  );
};
