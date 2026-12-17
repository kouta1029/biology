import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TOKENS } from "../core/tokens";
import { lerp } from "../core/prng";
import timeline from "../data/convergentTimeline.json";
import { BioSplitExplainScene } from "../kit/common/BioSplitExplainScene";
import {
  CameraEye3DScene,
  Carcinisation3DScene,
  ConvergentConclusionScene,
  EvolutionModeHud,
  EvolutionStage,
  FitnessLandscape3DScene,
  Hydrodynamic3DScene,
} from "../kit/convergent/ConvergentScenes";

interface LineItem {
  id: string;
  chapter: string;
  start_frame: number;
  end_frame: number;
  text: string;
}

const LINES = timeline.lines as LineItem[];
const CH = timeline.chapters as Record<string, { start_frame: number; end_frame: number }>;

const SubtitleBar: React.FC<{ frame: number }> = ({ frame }) => {
  const active = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);
  if (!active) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 62,
        display: "flex",
        justifyContent: "center",
        zIndex: 40,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          background: "rgba(4, 8, 16, 0.86)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          borderRadius: 12,
          padding: "14px 32px",
          fontFamily: TOKENS.typography.fontSans,
          fontSize: 30,
          fontWeight: 800,
          color: "#F8FAFC",
          lineHeight: 1.48,
          textAlign: "center",
          boxShadow: "0 12px 32px rgba(0,0,0,0.75)",
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

/**
 * CH01: 1:1 ナレーション単語同期・18カット高テンポ導入（視聴維持率最適化）
 * - 冒頭60秒は3〜7秒ごとに視覚変化（単体→2分割比較→4分割グリッド→3分割比較→6分割モンタージュ→タイトル着地）
 */
interface ColdOpenPanel {
  src: string;
  tag: string;
  pos?: string;
}

interface ColdOpenBeat {
  startF: number;
  endF: number;
  layout: "single" | "split2" | "split3" | "grid4" | "montage6" | "title";
  panels: ColdOpenPanel[];
  kicker: string;
  title: string;
  sub: string;
  centerBadge?: string;
  accent?: string;
  credit: string;
}

const ColdOpenRealCuts: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const beats: ColdOpenBeat[] = [
    {
      startF: 0, endF: 215, layout: "single",
      panels: [{ src: "media/conv_kingcrab_1.jpg", tag: "タラバガニ（異尾類）" }],
      kicker: "CHAPTER 01 • COLD OPEN", title: "タラバガニは「カニ」ではない",
      sub: "誰もがカニと信じる巨大な甲殻類の正体とは？", accent: "#F59E0B", credit: "Photo: YPM IZ (CC0)",
    },
    {
      startF: 215, endF: 410, layout: "split2",
      panels: [
        { src: "media/conv_kingcrab_1.jpg", tag: "タラバガニ" },
        { src: "media/conv_hermit_1.jpg", tag: "ヤドカリ（祖先系統）" },
      ],
      kicker: "CHAPTER 01 • CARCINISATION", title: "生物学上「ヤドカリの仲間」",
      sub: "貝殻を捨てて甲羅を広げ、カニそっくりへ変身した", centerBadge: "実はヤドカリの仲間", accent: "#F59E0B",
      credit: "Photo: YPM IZ (CC0) / Daniel Kraft (CC BY-SA 3.0)",
    },
    {
      startF: 410, endF: 505, layout: "single",
      panels: [{ src: "media/conv_anteater_1.jpg", tag: "南米・異節類" }],
      kicker: "CHAPTER 01 • MYRMECOPHAGY", title: "① 南米：オオアリクイ",
      sub: "歯ゼロ・60cmの粘着舌を持つアリ食の王者", accent: "#FB923C", credit: "Photo: Giles Laurent (CC BY-SA 4.0)",
    },
    {
      startF: 505, endF: 595, layout: "single",
      panels: [{ src: "media/conv_aardvark_1.jpg", tag: "アフリカ・アフリカ獣類" }],
      kicker: "CHAPTER 01 • MYRMECOPHAGY", title: "② アフリカ：ツチブタ",
      sub: "系統的にはゾウに近い、まったく別の哺乳類", accent: "#FB923C", credit: "Photo: Theo Kruse (CC BY-SA 4.0)",
    },
    {
      startF: 595, endF: 685, layout: "single",
      panels: [{ src: "media/conv_pangolin_1.jpg", tag: "アジア/アフリカ・食肉目近縁" }],
      kicker: "CHAPTER 01 • MYRMECOPHAGY", title: "③ 鱗の装甲：センザンコウ",
      sub: "実はライオンやクマの親戚なのに、歯を捨てて長い舌を獲得", accent: "#FB923C", credit: "Photo: Andreas Christian (CC BY-SA 4.0)",
    },
    {
      startF: 685, endF: 780, layout: "single",
      panels: [{ src: "media/conv_echidna_1.jpg", tag: "オーストラリア・単孔類" }],
      kicker: "CHAPTER 01 • MYRMECOPHAGY", title: "④ 卵を産む哺乳類：ハリモグラ",
      sub: "1.8億年前に分岐した原始的系統まで同じ姿へ", accent: "#FB923C", credit: "Photo: Charles J. Sharp (CC BY-SA 4.0)",
    },
    {
      startF: 780, endF: 1025, layout: "grid4",
      panels: [
        { src: "media/conv_anteater_1.jpg", tag: "オオアリクイ（異節類）" },
        { src: "media/conv_aardvark_1.jpg", tag: "ツチブタ（アフリカ獣類）" },
        { src: "media/conv_pangolin_1.jpg", tag: "センザンコウ（鱗甲目）" },
        { src: "media/conv_echidna_1.jpg", tag: "ハリモグラ（単孔類）" },
      ],
      kicker: "CHAPTER 01 • 4 SEPARATE LINEAGES", title: "1億年前に分かれた「まったくの赤の他人」",
      sub: "それでも全員が、細長い吻・巨大な爪・極端に長い粘着舌を手に入れた", centerBadge: "全員「赤の他人」", accent: "#FB923C",
      credit: "Photos: Wikimedia Commons (CC BY-SA 4.0)",
    },
    {
      startF: 1025, endF: 1255, layout: "split2",
      panels: [
        { src: "media/conv_anteater_1.jpg", tag: "オオアリクイ" },
        { src: "media/conv_pangolin_1.jpg", tag: "センザンコウ" },
      ],
      kicker: "CHAPTER 01 • 12+ INDEPENDENT ORIGINS", title: "哺乳類で「12回以上」繰り返されたアリクイ化",
      sub: "同じ食性が、骨格から粘着舌まで同一の設計図へ導く", centerBadge: "12回以上独立進化", accent: "#FB923C",
      credit: "Photos: Giles Laurent / Andreas Christian (CC BY-SA 4.0)",
    },
    {
      startF: 1255, endF: 1375, layout: "single",
      panels: [{ src: "media/conv_shark_1.jpg", tag: "軟骨魚類・4億年前〜" }],
      kicker: "CHAPTER 01 • HYDRODYNAMICS", title: "海の王者：軟骨魚類のサメ",
      sub: "背骨を左右に振って高速遊泳する魚類", accent: "#38BDF8", credit: "Photo: Sharkcrew (CC BY-SA 4.0)",
    },
    {
      startF: 1375, endF: 1495, layout: "single",
      panels: [{ src: "media/conv_dolphin_1.jpg", tag: "哺乳類・5千万年前に海へ" }],
      kicker: "CHAPTER 01 • HYDRODYNAMICS", title: "陸から海へ戻った哺乳類：イルカ",
      sub: "背骨を上下にしならせて泳ぐ、まったく別系統の泳者", accent: "#38BDF8", credit: "Photo: Talia Cohen (CC0)",
    },
    {
      startF: 1495, endF: 1680, layout: "split3",
      panels: [
        { src: "media/conv_shark_1.jpg", tag: "サメ（魚類）" },
        { src: "media/conv_dolphin_1.jpg", tag: "イルカ（哺乳類）" },
        { src: "media/conv_ichthyosaur_1.jpg", tag: "魚竜（中生代爬虫類）" },
      ],
      kicker: "CHAPTER 01 • SAME BLUEPRINT", title: "同じ金型から作られたような「完全流線型」",
      sub: "魚類・哺乳類・中生代の爬虫類まで、シルエットが完全に一致", centerBadge: "完全一致の流線型", accent: "#38BDF8",
      credit: "Photos: Wikimedia Commons (CC0 / CC BY-SA)",
    },
    {
      startF: 1680, endF: 1920, layout: "single",
      panels: [{ src: "media/conv_octopus_eye_1.jpg", tag: "軟体動物・タコの目" }],
      kicker: "CHAPTER 01 • CAMERA EYE", title: "海底から見つめ返す「タコの目」",
      sub: "角膜・虹彩・水晶体・網膜——光学カメラと同じ部品構成", accent: "#34D399", credit: "Photo: Federico Stefanelli (CC BY-SA 4.0)",
    },
    {
      startF: 1920, endF: 2125, layout: "split2",
      panels: [
        { src: "media/conv_octopus_eye_1.jpg", tag: "タコの目（正立網膜）" },
        { src: "media/conv_human_eye_1.jpg", tag: "人間の目（逆転網膜）" },
      ],
      kicker: "CHAPTER 01 • IDENTICAL OPTICS", title: "人間の目と瓜二つ——しかもタコの方が優秀",
      sub: "まったく別系統の2種が、独立に最高性能のカメラ眼を完成させた", centerBadge: "構造が完全一致", accent: "#34D399",
      credit: "Photos: Federico Stefanelli / Osmo Lundell (CC BY-SA 4.0)",
    },
    {
      startF: 2125, endF: 2435, layout: "split2",
      panels: [
        { src: "media/conv_octopus_2.jpg", tag: "マダコ（5億年前に分岐）" },
        { src: "media/conv_octopus_eye_1.jpg", tag: "盲点ゼロのカメラ眼" },
      ],
      kicker: "CHAPTER 01 • 500 MILLION YEARS APART", title: "5億年前の共通祖先に、カメラ眼はなかった",
      sub: "光の物理法則が、独立に2回同じ光学設計を生み出した", centerBadge: "5億年前の分岐後に2回発明", accent: "#34D399",
      credit: "Photos: Diego Delso / Federico Stefanelli (CC BY-SA 4.0)",
    },
    {
      startF: 2435, endF: 2655, layout: "split2",
      panels: [
        { src: "media/conv_thylacine_1.jpg", tag: "フクロオオカミ（有袋類）" },
        { src: "media/conv_wolf_1.jpg", tag: "タイリクオオカミ（有胎盤類）" },
      ],
      kicker: "CHAPTER 01 • CONTINENTAL MIRROR", title: "海を隔てたオーストラリアの「瓜二つペア」",
      sub: "カンガルーの親戚が、頭骨までオオカミそっくりに進化した", centerBadge: "有袋類 vs 有胎盤類", accent: "#F43F5E",
      credit: "Photos: Amgueddfa Cymru / Artur Galicki (CC BY-SA / CC BY)",
    },
    {
      startF: 2655, endF: 2870, layout: "split2",
      panels: [
        { src: "media/conv_cactus_1.jpg", tag: "サボテン（アメリカ大陸）" },
        { src: "media/conv_euphorbia_1.jpg", tag: "ユーフォルビア（アフリカ大陸）" },
      ],
      kicker: "CHAPTER 01 • BOTANICAL CONVERGENCE", title: "植物界でも起きる「海を隔てた完全一致」",
      sub: "まったく別系統の植物が、乾燥砂漠で同じトゲと柱状の姿へ", centerBadge: "アメリカ vs アフリカ", accent: "#10B981",
      credit: "Photos: Laurens R. Krol / Dinkun Chen (CC BY / CC BY-SA)",
    },
    {
      startF: 2870, endF: 3390, layout: "montage6",
      panels: [
        { src: "media/conv_kingcrab_1.jpg", tag: "01 カニ化" },
        { src: "media/conv_anteater_1.jpg", tag: "02 アリクイ化" },
        { src: "media/conv_dolphin_1.jpg", tag: "03 水中流線型" },
        { src: "media/conv_octopus_eye_1.jpg", tag: "04 カメラ眼" },
        { src: "media/conv_thylacine_1.jpg", tag: "05 大陸ペア" },
        { src: "media/conv_cactus_1.jpg", tag: "06 植物・電気" },
      ],
      kicker: "CHAPTER 01 • THE GRAND MYSTERY", title: "進化は偶然のはずなのに、なぜ同じ設計図へ？",
      sub: "数億年と海を隔てた「赤の他人」たちが、何度も同じ姿に辿り着く理由", centerBadge: "なぜ同じ設計図へ？", accent: "#F59E0B",
      credit: "Photos: Wikimedia Commons (CC0 / CC BY / CC BY-SA)",
    },
    {
      startF: 3390, endF: durationInFrames + 10, layout: "title",
      panels: [
        { src: "media/conv_kingcrab_1.jpg", tag: "" },
        { src: "media/conv_anteater_1.jpg", tag: "" },
        { src: "media/conv_dolphin_1.jpg", tag: "" },
        { src: "media/conv_octopus_eye_1.jpg", tag: "" },
        { src: "media/conv_thylacine_1.jpg", tag: "" },
        { src: "media/conv_cactus_1.jpg", tag: "" },
      ],
      kicker: "ECOLOGICAL ARCHIVE • SPECIAL DOCUMENTARY", title: "収斂進化",
      sub: "生命の形を裏で支配する「宇宙の物理法則」を解き明かす", accent: "#38BDF8",
      credit: "Photos: Wikimedia Commons (CC0 / CC BY / CC BY-SA)",
    },
  ];

  const cur = beats.find((b) => frame >= b.startF && frame < b.endF) || beats[beats.length - 1];
  const localF = Math.max(0, frame - cur.startF);
  const segLen = Math.max(1, cur.endF - cur.startF);
  const localP = Math.min(1, localF / segLen);
  const zoom = lerp(1.03, 1.13, localP);
  const accent = cur.accent || "#F59E0B";

  const renderGridStyle = (): React.CSSProperties => {
    if (cur.layout === "split2") return { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 };
    if (cur.layout === "split3") return { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 };
    if (cur.layout === "grid4") return { display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 6 };
    if (cur.layout === "montage6" || cur.layout === "title") {
      return { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 6 };
    }
    return { display: "block" };
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#02050B", overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      {/* Dynamic Multi-Panel / Full-Bleed Visual Layer */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          ...renderGridStyle(),
          opacity: cur.layout === "title" ? 0.34 : 1,
        }}
      >
        {cur.panels.map((p, i) => (
          <div key={`${p.src}-${i}`} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
            <Img
              src={staticFile(p.src)}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: p.pos || "50% 50%",
                transform: `scale(${zoom + (i % 2 === 0 ? 0 : 0.03)})`,
                filter: "contrast(1.12) saturate(1.14) brightness(0.86)",
              }}
            />
            {p.tag && cur.layout !== "single" && (
              <div
                style={{
                  position: "absolute",
                  left: 18,
                  bottom: cur.layout === "grid4" || cur.layout === "montage6" ? 18 : 195,
                  background: "rgba(2, 6, 15, 0.82)",
                  borderLeft: `4px solid ${accent}`,
                  borderRadius: 6,
                  padding: "6px 14px",
                  fontSize: 18,
                  fontWeight: 900,
                  color: "#F8FAFC",
                  zIndex: 12,
                }}
              >
                {p.tag}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Seamless Gradient Scrim */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            cur.layout === "title"
              ? "radial-gradient(circle at 50% 46%, rgba(2,6,15,0.45) 0%, rgba(2,6,15,0.94) 100%)"
              : "linear-gradient(180deg, rgba(2,5,11,0.82) 0%, rgba(2,5,11,0.12) 34%, rgba(2,5,11,0.16) 66%, rgba(2,5,11,0.88) 100%)",
        }}
      />

      {/* Center Kinetic Comparison Badge (for split2 / split3 / grid4 / montage6) */}
      {cur.centerBadge && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: `translate(-50%, -50%) scale(${lerp(0.86, 1.0, Math.min(1, localF / 12))})`,
            background: "rgba(4, 9, 20, 0.92)",
            border: `3px solid ${accent}`,
            borderRadius: 16,
            padding: "16px 38px",
            boxShadow: `0 16px 48px rgba(0,0,0,0.9), 0 0 32px ${accent}55`,
            zIndex: 25,
          }}
        >
          <div style={{ fontSize: 38, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>
            {cur.centerBadge}
          </div>
        </div>
      )}

      {/* Title Slam or Top-Left Documentary Header */}
      {cur.layout === "title" ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            paddingBottom: 90,
            zIndex: 25,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "0.28em", color: accent }}>
            {cur.kicker}
          </div>
          <div
            style={{
              fontSize: 124,
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: "0.14em",
              marginTop: 10,
              textShadow: `0 12px 42px rgba(0,0,0,0.98), 0 0 36px ${accent}66`,
              transform: `scale(${lerp(0.92, 1.02, localP)})`,
            }}
          >
            {cur.title}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#E2E8F0", marginTop: 14, letterSpacing: "0.06em" }}>
            {cur.sub}
          </div>
        </div>
      ) : (
        <div style={{ position: "absolute", left: 68, top: 52, zIndex: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.18em", color: accent }}>
            — {cur.kicker}
          </div>
          <div style={{ fontSize: 46, fontWeight: 900, color: "#F8FAFC", marginTop: 6, textShadow: "0 6px 24px rgba(0,0,0,0.98)" }}>
            {cur.title}
          </div>
          <div style={{ fontSize: 20, color: "#CBD5E1", marginTop: 4, textShadow: "0 4px 16px rgba(0,0,0,0.98)" }}>
            {cur.sub}
          </div>
        </div>
      )}

      <div
        style={{
          position: "absolute",
          right: 40,
          bottom: 14,
          background: "rgba(6, 10, 18, 0.78)",
          border: "1px solid rgba(148,163,184,0.25)",
          borderRadius: 6,
          padding: "5px 12px",
          fontSize: 12,
          color: "#CBD5E1",
          zIndex: 20,
        }}
      >
        {cur.credit}
      </div>
    </AbsoluteFill>
  );
};

const getHudStage = (frame: number): EvolutionStage => {
  if (frame < CH.C04.start_frame) return "crab";
  if (frame < CH.C05.start_frame) return "hydro";
  if (frame < CH.C06.start_frame) return "eye";
  if (frame < CH.C07.start_frame) return "hydro";
  return "physics";
};

export const ConvergentFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const chDur = (id: string, nextId?: string) => {
    const start = id === "C01" ? 0 : CH[id].start_frame;
    const end = nextId ? CH[nextId].start_frame : timeline.total_frames;
    return { start, dur: Math.max(1, end - start) };
  };

  const c01 = chDur("C01", "C02");
  const c02 = chDur("C02", "C03");
  const c03 = chDur("C03", "C04");
  const c04 = chDur("C04", "C05");
  const c05 = chDur("C05", "C06");
  const c06 = chDur("C06", "C07");
  const c07 = chDur("C07", "C08");
  const c08 = chDur("C08", "C09");
  const c09 = chDur("C09", "C10");
  const c10 = chDur("C10");

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060D" }}>
      <Audio src={staticFile("audio/convergent_narration_full.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/convergent_bgm_full.mp3")} volume={0.22} />

      {/* CH01: 導入（実写クイックカット） */}
      <Sequence from={c01.start} durationInFrames={c01.dur}>
        <ColdOpenRealCuts durationInFrames={c01.dur} />
      </Sequence>

      {/* CH02: カニ化（50/50 → 3D模式図 → 50/50） */}
      <Sequence from={c02.start} durationInFrames={Math.floor(c02.dur * 0.36)}>
        <BioSplitExplainScene
          frame={frame - c02.start}
          durationInFrames={Math.floor(c02.dur * 0.36)}
          kicker="CHAPTER 02 • CARCINISATION"
          title="なぜ甲殻類は「5回以上」もカニになるのか？"
          accentColor="#F59E0B"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_kingcrab_1.jpg", credit: "Photo: Paralithodes camtschaticus / YPM IZ (CC0)" },
            { src: "media/conv_crab_1.jpg", credit: "Photo: Grapsus grapsus / Diego Delso (CC BY-SA 4.0)" },
            { src: "media/conv_hermit_1.jpg", credit: "Photo: Hermit Crab Dry Tortugas (CC BY-SA 3.0)" },
            { src: "media/conv_porcelain_1.jpg", credit: "Photo: Petrolisthes coccineus / MNHN (CC BY 4.0)" },
          ]}
          points={[
            { label: "1916 • ボラデイルの発見", heading: "細長い甲殻類が何度もカニへ変身", desc: "エビやヤドカリ型から、丸く平たい甲羅を持つ姿へ変化する現象を「カニ化」と呼ぶ。", appearFrame: 30 },
            { label: "ANOMURA • 異尾類の正体", heading: "タラバガニは「脚が8本」しか見えない", desc: "本物のカニは脚10本。タラバガニは残り2本が甲羅内でエラ掃除用に縮小したヤドカリ系統。", appearFrame: 950 },
            { label: "CONVERGENCE • 5回以上の独立進化", heading: "カニダマシ・コシオリエビも別系統", desc: "2,500万年前に貝殻を脱ぎ捨てたタラバガニをはじめ、5回以上も独立してカニ型が誕生。", appearFrame: 1950 },
          ]}
        />
      </Sequence>
      <Sequence from={c02.start + Math.floor(c02.dur * 0.36)} durationInFrames={Math.floor(c02.dur * 0.30)}>
        <Carcinisation3DScene
          frame={frame - (c02.start + Math.floor(c02.dur * 0.36))}
          durationInFrames={Math.floor(c02.dur * 0.30)}
          width={width}
          height={height}
        />
      </Sequence>
      <Sequence
        from={c02.start + Math.floor(c02.dur * 0.66)}
        durationInFrames={c02.dur - Math.floor(c02.dur * 0.66)}
      >
        <BioSplitExplainScene
          frame={frame - (c02.start + Math.floor(c02.dur * 0.66))}
          durationInFrames={c02.dur - Math.floor(c02.dur * 0.66)}
          kicker="CHAPTER 02 • EVOLUTIONARY FOOTPRINT"
          title="腹部に残る「ヤドカリ時代」の痕跡と脱カニ化"
          accentColor="#F59E0B"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_hermit_1.jpg", credit: "Photo: Hermit Crab Dry Tortugas (CC BY-SA 3.0)" },
            { src: "media/conv_porcelain_1.jpg", credit: "Photo: Petrolisthes coccineus / MNHN (CC BY 4.0)" },
            { src: "media/conv_kingcrab_1.jpg", credit: "Photo: Paralithodes camtschaticus / YPM IZ (CC0)" },
            { src: "media/conv_crab_1.jpg", credit: "Photo: Grapsus grapsus / Diego Delso (CC BY-SA 4.0)" },
          ]}
          points={[
            { label: "ASYMMETRY • 左右非対称の証拠", heading: "巻貝にねじ込んでいた名残が腹部に残る", desc: "タラバガニのメスの腹部はわずかに左右非対称。かつて右巻きの貝殻に住んでいた歴史の証拠。", appearFrame: 30 },
            { label: "LAND & DEEP SEA • ヤシガニと熱水孔", heading: "陸上でも深海でもカニ型へ収束", desc: "世界最大の陸上節足動物ヤシガニや深海ゴエモンコシオリエビも独自のカニ化を遂げた。", appearFrame: 950 },
            { label: "DECARCINISATION • 脱カニ化", heading: "環境が変われば再び細長くなる（7回以上）", desc: "砂に潜るアサヒガニなど「脱カニ化」も確認。進化は一本道ではなく環境への最適応答。", appearFrame: 1900 },
          ]}
        />
      </Sequence>

      {/* CH03: アリクイ化（50/50 2パート・5枚の実写高回転切替） */}
      <Sequence from={c03.start} durationInFrames={Math.floor(c03.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - c03.start}
          durationInFrames={Math.floor(c03.dur * 0.5)}
          kicker="CHAPTER 03 • MYRMECOPHAGY"
          title="なぜ哺乳類は「12回以上」もアリクイになるのか？"
          accentColor="#FB923C"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_anteater_1.jpg", credit: "Photo: Giant anteater / Giles Laurent (CC BY-SA 4.0)" },
            { src: "media/conv_anteater_2.jpg", credit: "Photo: Giant Anteater / Wikimedia Commons (CC BY 2.0)" },
            { src: "media/conv_pangolin_1.jpg", credit: "Photo: Manis javanica / MZB (CC BY-SA 4.0)" },
            { src: "media/conv_aardvark_1.jpg", credit: "Photo: Orycteropus afer / Wikimedia Commons (CC BY-SA 4.0)" },
          ]}
          points={[
            { label: "2025 STUDY • 12回以上の独立進化", heading: "哺乳類の歴史で最も極端な収斂", desc: "アリ・シロアリ専門食への進化は、哺乳類だけで少なくとも12回以上独立して発生した。", appearFrame: 30 },
            { label: "SOUTH AMERICA • オオアリクイ", heading: "歯ゼロ・60cm粘着舌・1日3万匹", desc: "胸骨まで繋がる長い舌を毎分150回出し入れし、巨大なカギ爪で硬いシロアリ塚を引き裂く。", appearFrame: 1200 },
            { label: "CARNIVORA RELATIVE • センザンコウ", heading: "実はライオンやクマに近い食肉目の親戚", desc: "肉食獣の祖先から分岐しながら歯を捨て、鱗の装甲と体の長さほどの粘着舌を独立獲得。", appearFrame: 2550 },
          ]}
        />
      </Sequence>
      <Sequence from={c03.start + Math.floor(c03.dur * 0.5)} durationInFrames={c03.dur - Math.floor(c03.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - (c03.start + Math.floor(c03.dur * 0.5))}
          durationInFrames={c03.dur - Math.floor(c03.dur * 0.5)}
          kicker="CHAPTER 03 • METABOLIC CONVERGENCE"
          title="ツチブタ・ハリモグラまで「32℃の低体温」へ収斂"
          accentColor="#FB923C"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_aardvark_1.jpg", credit: "Photo: Orycteropus afer / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_echidna_1.jpg", credit: "Photo: Tachyglossus aculeatus (CC BY-SA 4.0)" },
            { src: "media/conv_pangolin_1.jpg", credit: "Photo: Manis javanica / MZB (CC BY-SA 4.0)" },
            { src: "media/conv_anteater_2.jpg", credit: "Photo: Giant Anteater / Wikimedia Commons (CC BY 2.0)" },
          ]}
          points={[
            { label: "AFROTHERIA & MONOTREME", heading: "ゾウの親戚ツチブタ＆卵を産むハリモグラ", desc: "1.8億年前に分岐した単孔類まで「長い吻・爪・粘着舌」という同じ設計図へ吸い寄せられた。", appearFrame: 30 },
            { label: "BIOMASS • 圧倒的な資源の偏り", heading: "アリ・シロアリ総重量は野生哺乳類＋鳥類超", desc: "恐竜絶滅後に爆発した莫大なタンパク質資源を独占するため、同じ専用装備へ収束した。", appearFrame: 1350 },
            { label: "METABOLISM • 32〜34℃の省エネ体温", heading: "骨格だけでなく体温・代謝・鼻孔構造まで一致", desc: "低栄養なアリ食に適応するため全員が極端な低体温へ収斂し、兵隊アリ対策の厚い皮膚を獲得。", appearFrame: 2700 },
          ]}
        />
      </Sequence>

      {/* CH04: 水中完全流線型（50/50 → 3D模式図 → 50/50） */}
      <Sequence from={c04.start} durationInFrames={Math.floor(c04.dur * 0.34)}>
        <BioSplitExplainScene
          frame={frame - c04.start}
          durationInFrames={Math.floor(c04.dur * 0.34)}
          kicker="CHAPTER 04 • HYDRODYNAMICS"
          title="サメとイルカ — 骨格も泳ぎ方も違うのに瓜二つ"
          accentColor="#38BDF8"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_shark_1.jpg", credit: "Photo: Great White Shark / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_dolphin_1.jpg", credit: "Photo: Bottlenose dolphin / Unsplash (CC0)" },
            { src: "media/conv_dolphin_2.jpg", credit: "Photo: Spinner dolphin / Panglao (CC BY-SA 4.0)" },
          ]}
          points={[
            { label: "400M VS 50M YEARS • 起源の違い", heading: "軟骨魚類のサメ vs 陸から戻ったイルカ", desc: "4億年の歴史を持つ魚類と、5千万年前に四足歩行の哺乳類から海へ戻った生き物が瓜二つ。", appearFrame: 30 },
            { label: "HORIZONTAL VS VERTICAL • 尾びれの向き", heading: "横振り（サメ）vs 縦振り（イルカ）", desc: "推進方法も呼吸器官もまったく違うのに、背びれ・胸びれ・体の輪郭だけは完全に一致する。", appearFrame: 950 },
            { label: "WATER DENSITY • 空気の800倍の壁", heading: "圧力抗力と乱流を抑える唯一の正解", desc: "重く粘り気のある水中では、流体力学的に「紡錘形」以外はエネルギーが瞬時に尽きる。", appearFrame: 1900 },
          ]}
        />
      </Sequence>
      <Sequence from={c04.start + Math.floor(c04.dur * 0.34)} durationInFrames={Math.floor(c04.dur * 0.30)}>
        <Hydrodynamic3DScene
          frame={frame - (c04.start + Math.floor(c04.dur * 0.34))}
          width={width}
          height={height}
        />
      </Sequence>
      <Sequence from={c04.start + Math.floor(c04.dur * 0.64)} durationInFrames={c04.dur - Math.floor(c04.dur * 0.64)}>
        <BioSplitExplainScene
          frame={frame - (c04.start + Math.floor(c04.dur * 0.64))}
          durationInFrames={c04.dur - Math.floor(c04.dur * 0.64)}
          kicker="CHAPTER 04 • MESOZOIC TO MODERN"
          title="魚竜・ペンギン・熱交換器・そして「尾からの出産」まで一致"
          accentColor="#38BDF8"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_ichthyosaur_1.jpg", credit: "Photo: Stenopterygius fossil / HMNS (CC BY-SA 2.0)" },
            { src: "media/conv_penguin_1.jpg", credit: "Photo: Spheniscus demersus swimming (CC BY-SA 2.0)" },
            { src: "media/conv_dolphin_2.jpg", credit: "Photo: Spinner dolphin / Panglao (CC BY-SA 4.0)" },
            { src: "media/conv_shark_1.jpg", credit: "Photo: Great White Shark / Wikimedia Commons (CC BY-SA 4.0)" },
          ]}
          points={[
            { label: "4 CLASSES • 魚・爬虫類・鳥・哺乳類", heading: "2.5億年前の魚竜＆鳥類ペンギンも紡錘形", desc: "中生代の爬虫類「魚竜」は、イルカ誕生の2億年前に同じ紡錘形と背びれを完成させていた。", appearFrame: 30 },
            { label: "COUNTERSHADING & RETE MIRABILE", heading: "光学迷彩の体色と筋肉を温める「奇網」", desc: "背が暗く腹が白い保護色や、クロマグロとホホジロザメの熱交換血管網まで独立に進化。", appearFrame: 1050 },
            { label: "LIVE BIRTH • 海中での胎生と尾からの出産", heading: "魚竜もイルカと同じ「尾から出産」へ収斂", desc: "溺れないよう尾から先に生まれる完全水中出産まで、中生代爬虫類と現代哺乳類が一致した。", appearFrame: 2100 },
          ]}
        />
      </Sequence>

      {/* CH05: カメラ眼の奇跡（50/50 → 3D模式図 → 50/50） */}
      <Sequence from={c05.start} durationInFrames={Math.floor(c05.dur * 0.32)}>
        <BioSplitExplainScene
          frame={frame - c05.start}
          durationInFrames={Math.floor(c05.dur * 0.32)}
          kicker="CHAPTER 05 • CAMERA EYE"
          title="5.5億年前に分岐した2系統が「同じカメラ」を発明"
          accentColor="#34D399"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_octopus_eye_1.jpg", credit: "Photo: Octopus eye macro / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_human_eye_1.jpg", credit: "Photo: Human iris macro / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_octopus_2.jpg", credit: "Photo: Octopus vulgaris / Diego Delso (CC BY-SA 4.0)" },
          ]}
          points={[
            { label: "INDEPENDENT INVENTION • 2回の発明", heading: "角膜・虹彩・水晶体・網膜が完全一致", desc: "タコと人間の共通祖先は単純な眼点しか持たなかった。光の屈折法則が同じ光学構造へ導いた。", appearFrame: 30 },
            { label: "550M YEARS AGO • カンブリア紀以前の分岐", heading: "別々の進化ルートで精密臓器を独立構築", desc: "体の外形だけでなく、極めて複雑な精密光学カメラまでもが独立して二度誕生している。", appearFrame: 950 },
            { label: "DESIGN PARADOX • タコの方が優秀", heading: "人間の目には歴史由来の「配線ミス」がある", desc: "顕微鏡で断面を比べると、頭足類の網膜の方が光学的に無駄のない設計であることが判明する。", appearFrame: 1850 },
          ]}
        />
      </Sequence>
      <Sequence from={c05.start + Math.floor(c05.dur * 0.32)} durationInFrames={Math.floor(c05.dur * 0.34)}>
        <CameraEye3DScene
          frame={frame - (c05.start + Math.floor(c05.dur * 0.32))}
          width={width}
          height={height}
        />
      </Sequence>
      <Sequence from={c05.start + Math.floor(c05.dur * 0.66)} durationInFrames={c05.dur - Math.floor(c05.dur * 0.66)}>
        <BioSplitExplainScene
          frame={frame - (c05.start + Math.floor(c05.dur * 0.66))}
          durationInFrames={c05.dur - Math.floor(c05.dur * 0.66)}
          kicker="CHAPTER 05 • DEEP HOMOLOGY & POLARIZATION"
          title="共通スイッチ「Pax6」と、40回以上誕生した眼"
          accentColor="#34D399"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_octopus_2.jpg", credit: "Photo: Octopus vulgaris / Diego Delso (CC BY-SA 4.0)" },
            { src: "media/conv_octopus_eye_1.jpg", credit: "Photo: Octopus eye macro / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_human_eye_1.jpg", credit: "Photo: Human iris macro / Wikimedia Commons (CC BY-SA 4.0)" },
          ]}
          points={[
            { label: "PAX6 • 深い相同性", heading: "5億年前の古いスイッチ遺伝子を共有", desc: "目を作るマスター遺伝子Pax6は共通だが、その先に組まれた光学カメラは独立に完成した。", appearFrame: 30 },
            { label: "POLARIZATION • 透明な獲物を見抜く偏光視覚", heading: "人間には見えない光の偏光を識別", desc: "タコやイカの直交視細胞は、海中で透明に隠れる魚やプランクトンの輪郭すら浮かび上がらせる。", appearFrame: 1000 },
            { label: "40+ ORIGINS • ハコクラゲの24個の眼", heading: "脳のないクラゲすらレンズ眼を獲得", desc: "地球史全体で視覚器官は40回以上独立誕生。光がある限り生命は何度でもカメラを発明する。", appearFrame: 2050 },
          ]}
        />
      </Sequence>

      {/* CH06: 空への収斂（50/50 2パート・4枚の実写高回転切替） */}
      <Sequence from={c06.start} durationInFrames={Math.floor(c06.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - c06.start}
          durationInFrames={Math.floor(c06.dur * 0.5)}
          kicker="CHAPTER 06 • FOUR INDEPENDENT WINGS"
          title="地球史40億年で「自力飛行」を叶えた4系統"
          accentColor="#A78BFA"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_bird_wing_1.jpg", credit: "Photo: Bald Eagle flying / NPS (Public domain)" },
            { src: "media/conv_bat_1.jpg", credit: "Photo: Flying fox wings / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_dragonfly_1.jpg", credit: "Photo: Anax imperator / Luc Viatour (CC BY-SA 3.0)" },
            { src: "media/conv_pterosaur_1.jpg", credit: "Photo: Pteranodon skeleton / Wikimedia Commons (CC BY-SA 2.0)" },
          ]}
          points={[
            { label: "ONLY 4 LINEAGES • 昆虫・翼竜・鳥・コウモリ", heading: "4系統が別々の時代・祖先から空へ進出", desc: "3.5億年前の昆虫から新生代のコウモリまで、自力で羽ばたく動力飛行はたった4回独立発生。", appearFrame: 30 },
            { label: "DIFFERENT BLUEPRINTS • 別々の骨格改造", heading: "鳥「前肢＋羽毛」vs コウモリ「4本指の飛膜」", desc: "鳥は指を減らして羽毛を並べ、コウモリは4本の指を傘の骨のように伸ばして伸縮飛膜を張った。", appearFrame: 1350 },
            { label: "AERODYNAMICS • 揚力の翼型は一致", heading: "材料が別でも断面形状は航空力学で一致", desc: "空気抵抗を抑えて上向きの揚力を生む翼断面は、昆虫から旅客機まで物理法則で共通する。", appearFrame: 2700 },
          ]}
        />
      </Sequence>
      <Sequence from={c06.start + Math.floor(c06.dur * 0.5)} durationInFrames={c06.dur - Math.floor(c06.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - (c06.start + Math.floor(c06.dur * 0.5))}
          durationInFrames={c06.dur - Math.floor(c06.dur * 0.5)}
          kicker="CHAPTER 06 • MOLECULAR CONVERGENCE"
          title="翼竜・トンボの翅、そして「DNA文字」まで一致するソナー"
          accentColor="#A78BFA"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_pterosaur_1.jpg", credit: "Photo: Pteranodon skeleton / Wikimedia Commons (CC BY-SA 2.0)" },
            { src: "media/conv_dragonfly_1.jpg", credit: "Photo: Anax imperator / Luc Viatour (CC BY-SA 3.0)" },
            { src: "media/conv_bat_1.jpg", credit: "Photo: Flying fox wings / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_dolphin_1.jpg", credit: "Photo: Bottlenose dolphin / Unsplash (CC0)" },
          ]}
          points={[
            { label: "PTEROSAUR & INSECT • 薬指1本と外骨格", heading: "翼竜は薬指1本、昆虫は背中の張り出し", desc: "手持ちの骨格という限られた部品をやりくりし、4系統がまったく別のやり方で重力を克服。", appearFrame: 30 },
            { label: "PRESTIN GENE • 分子収斂の衝撃", heading: "コウモリとイルカの聴覚遺伝子がピンポイント一致", desc: "超音波ソナーを使う両者は、内耳タンパク質Prestinのアミノ酸変異の位置まで独立に一致。", appearFrame: 1400 },
            { label: "HOVERING • ハチドリ vs ホウジャク", heading: "鳥とガが同じホバリングと長い口へ収斂", desc: "花の蜜を空中で吸う戦略が、脊椎動物と昆虫を見間違えるほど瓜二つの姿へ変えた。", appearFrame: 2800 },
          ]}
        />
      </Sequence>

      {/* CH07: 大陸が分けた瓜二つペア（50/50 2パート・4枚の実写高回転切替） */}
      <Sequence from={c07.start} durationInFrames={Math.floor(c07.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - c07.start}
          durationInFrames={Math.floor(c07.dur * 0.5)}
          kicker="CHAPTER 07 • CONTINENTAL MIRROR PAIRS"
          title="孤立大陸オーストラリアの「鏡写し進化」"
          accentColor="#F43F5E"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_thylacine_1.jpg", credit: "Photo: Thylacinus cynocephalus / Amgueddfa Cymru (CC BY-SA 4.0)" },
            { src: "media/conv_wolf_1.jpg", credit: "Photo: Canis lupus / Wikimedia Commons (CC BY 4.0)" },
            { src: "media/conv_sugarglider_1.jpg", credit: "Photo: Petaurus breviceps (CC0)" },
          ]}
          points={[
            { label: "GONDWANA • 1.6億年の自然実験室", heading: "有袋類と有胎盤類が海を隔てて独立進化", desc: "ゴンドワナ分裂で孤立したオーストラリアと他大陸は、互いに顔を合わせない2つの実験室に。", appearFrame: 30 },
            { label: "THYLACINE VS WOLF • 頭骨まで瓜二つ", heading: "カンガルーの親戚が「オオカミ」になった", desc: "フクロオオカミとタイリクオオカミは、犬歯も頭骨形状も専門家でさえ迷うほど酷似した。", appearFrame: 1350 },
            { label: "ECOLOGICAL NICHE • 空いた椅子が形を決める", heading: "モグラ・アリクイまで鏡写しのペアが誕生", desc: "環境の中に空いた「職業」の形が同じなら、有袋類でも有胎盤類でも同じ姿へ削り出される。", appearFrame: 2800 },
          ]}
        />
      </Sequence>
      <Sequence from={c07.start + Math.floor(c07.dur * 0.5)} durationInFrames={c07.dur - Math.floor(c07.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - (c07.start + Math.floor(c07.dur * 0.5))}
          durationInFrames={c07.dur - Math.floor(c07.dur * 0.5)}
          kicker="CHAPTER 07 • GLIDERS & SOUTH AMERICA"
          title="モモンガの鏡ペアと、南米の有袋サーベルタイガー"
          accentColor="#F43F5E"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_sugarglider_1.jpg", credit: "Photo: Petaurus breviceps (CC0)" },
            { src: "media/conv_flyingsquirrel_1.jpg", credit: "Photo: Glaucomys volans / Arlington VA (CC BY 2.0)" },
            { src: "media/conv_thylacine_1.jpg", credit: "Photo: Thylacinus cynocephalus / Amgueddfa Cymru (CC BY-SA 4.0)" },
            { src: "media/conv_wolf_1.jpg", credit: "Photo: Canis lupus / Wikimedia Commons (CC BY 4.0)" },
          ]}
          points={[
            { label: "GLIDING PAIR • 樹上滑空の完全一致", heading: "フクロモモンガ vs リス科モモンガ", desc: "手足をつなぐ飛膜、暗闇を測る大きな目、舵取り用のフサフサの尾まで別の大陸で2度誕生。", appearFrame: 30 },
            { label: "SOUTH AMERICA • ティラコスミルスとトアテリウム", heading: "南米でも有袋サーベルタイガーと単蹄獣が出現", desc: "かつて孤立していた南米大陸でも、牙獣やウマそっくりの1本蹄の草食獣が独立進化した。", appearFrame: 1450 },
            { label: "GREAT AMERICAN INTERCHANGE • 再現性の証明", heading: "300万年前の陸橋形成が示した進化の必然", desc: "絶滅したフクロオオカミや南米化石は、環境条件が揃えば同じシルエットが再現される証拠。", appearFrame: 2900 },
          ]}
        />
      </Sequence>

      {/* CH08: 植物と電気の収斂（50/50 2パート・高回転切替） */}
      <Sequence from={c08.start} durationInFrames={Math.floor(c08.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - c08.start}
          durationInFrames={Math.floor(c08.dur * 0.5)}
          kicker="CHAPTER 08 • BOTANICAL CONVERGENCE"
          title="海を隔てた「サボテン」と「ユーフォルビア」"
          accentColor="#10B981"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_cactus_1.jpg", credit: "Photo: Saguaro cactus / Arizona (CC BY 4.0)" },
            { src: "media/conv_euphorbia_1.jpg", credit: "Photo: Euphorbia ingens (CC BY-SA 4.0)" },
          ]}
          points={[
            { label: "AMERICAS VS AFRICA • 植物界のそっくりさん", heading: "葉をトゲに、茎を貯水タンクへ", desc: "アメリカ大陸のサボテン科とアフリカのトウダイグサ科はまったくの他人。乾燥砂漠が姿を一致させた。", appearFrame: 30 },
            { label: "CAM PHOTOSYNTHESIS • 生化学まで一致", heading: "夜に気孔を開く「CAM型光合成」も独立獲得", desc: "昼の水分蒸発を防ぐため、見た目だけでなく光合成の化学システムまでも独立に獲得した。", appearFrame: 1250 },
            { label: "CARNIVOROUS PLANTS • 食虫植物の落とし穴", heading: "10回以上独立進化し、防御遺伝子を消化酵素へ転用", desc: "ウツボカズラやサラセニアなど別系統の植物が、同じ遺伝子転用で虫を溶かす罠を発明した。", appearFrame: 2500 },
          ]}
        />
      </Sequence>
      <Sequence from={c08.start + Math.floor(c08.dur * 0.5)} durationInFrames={c08.dur - Math.floor(c08.dur * 0.5)}>
        <BioSplitExplainScene
          frame={frame - (c08.start + Math.floor(c08.dur * 0.5))}
          durationInFrames={c08.dur - Math.floor(c08.dur * 0.5)}
          kicker="CHAPTER 08 • BIOELECTRICITY & ANTIFREEZE"
          title="6回以上誕生した「発電魚」と、両極の「不凍タンパク質」"
          accentColor="#10B981"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_electric_eel_1.jpg", credit: "Photo: Electrophorus electricus / Gdynia Oceanarium (CC BY 4.0)" },
            { src: "media/conv_shark_1.jpg", credit: "Photo: Great White Shark / Wikimedia Commons (CC BY-SA 4.0)" },
            { src: "media/conv_penguin_1.jpg", credit: "Photo: Spheniscus demersus swimming (CC BY-SA 2.0)" },
          ]}
          points={[
            { label: "BIO-BATTERY • 最大800ボルトの収斂", heading: "筋肉を電池へ改造した魚が6系統以上", desc: "南米デンキウナギとアフリカ電気ナマズ等は、筋肉細胞を「電気板」へ独立改造した。", appearFrame: 30 },
            { label: "ION CHANNEL SWITCH • 遺伝子流用の一致", heading: "別系統の魚が同じナトリウムチャネル遺伝子を流用", desc: "目に見えない電気の兵器さえ、限られた分子スイッチの同じ抜け道を使って構築されていた。", appearFrame: 1250 },
            { label: "ANTIFREEZE PROTEINS • 南極と北極の奇跡", heading: "別々の起源遺伝子から同じ「不凍液」を発明", desc: "氷点下2℃の海で凍らない不凍タンパク質を、南極魚と北極魚はまったく別の遺伝子から独立生成。", appearFrame: 2500 },
          ]}
        />
      </Sequence>

      {/* CH09: 進化の制約と答え（3D適応度地形 → 50/50限界解説） */}
      <Sequence from={c09.start} durationInFrames={Math.floor(c09.dur * 0.58)}>
        <FitnessLandscape3DScene
          frame={frame - c09.start}
          width={width}
          height={height}
        />
      </Sequence>
      <Sequence from={c09.start + Math.floor(c09.dur * 0.58)} durationInFrames={c09.dur - Math.floor(c09.dur * 0.58)}>
        <BioSplitExplainScene
          frame={frame - (c09.start + Math.floor(c09.dur * 0.58))}
          durationInFrames={c09.dur - Math.floor(c09.dur * 0.58)}
          kicker="CHAPTER 09 • LIMITS OF EVOLUTION"
          title="なぜ動物は「車輪」を進化させられなかったのか？"
          accentColor="#F43F5E"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/conv_crab_1.jpg", credit: "Photo: Grapsus grapsus / Diego Delso (CC BY-SA 4.0)" },
            { src: "media/conv_dragonfly_1.jpg", credit: "Photo: Anax imperator / Luc Viatour (CC BY-SA 3.0)" },
            { src: "media/conv_bird_wing_1.jpg", credit: "Photo: Bald Eagle flying / NPS (Public domain)" },
          ]}
          points={[
            { label: "4 INVISIBLE WALLS • 4つの見えない壁", heading: "物理・エネルギー・生態的地位・発生制約", desc: "突然変異はランダムでも、サイコロが転がる地形そのものが物理法則によって彫り込まれている。", appearFrame: 30 },
            { label: "NO WHEELS • 到達できない最適解", heading: "回転軸には血管や神経を通せない", desc: "完全分離した車軸では栄養を送れず、自然界の凸凹した地面では関節のある脚の方が有利。", appearFrame: 1050 },
            { label: "STEP-BY-STEP • 進化のガイドライン", heading: "一歩ずつ有利な道しか歩めない歴史的制約", desc: "未完成の谷は飛び越えられない。到達できる最適解と制約のせめぎ合いが法則性を生む。", appearFrame: 2150 },
          ]}
        />
      </Sequence>

      {/* CH10: まとめ（showHud={false} 3D背景再利用＋6大収斂設計図） */}
      <Sequence from={c10.start} durationInFrames={c10.dur}>
        <ConvergentConclusionScene
          frame={frame - c10.start}
          width={width}
          height={height}
        />
      </Sequence>

      <EvolutionModeHud active={getHudStage(frame)} />
      <SubtitleBar frame={frame} />
    </AbsoluteFill>
  );
};
