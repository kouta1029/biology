import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TOKENS } from "../core/tokens";
import { lerp } from "../core/prng";
import timeline from "../data/immortalTimeline.json";
import { BioSplitExplainScene } from "../kit/common/BioSplitExplainScene";
import {
  Anhydrobiosis3DScene,
  CryoFreeze3DScene,
  DnaRepair3DScene,
  ExtremeModeHud,
  ExtremeStage,
  ImmortalConclusionScene,
  Transdifferentiation3DScene,
} from "../kit/immortal/ImmortalScenes";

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

/**
 * CH01: 18カット高テンポ導入（AGENTS.md §6-7 準拠）
 * - 冒頭60秒は3〜7秒ごとにカット・レイアウト切替
 * - サムネ主役のハダカデバネズミを47秒目（C01_L05）で早期顔見せ
 * - タイトル画面に「35分完全版」等の尺表記は入れない
 */
const ColdOpenRealCuts: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const beats: ColdOpenBeat[] = [
    {
      startF: 0, endF: 180, layout: "single",
      panels: [{ src: "media/imm_earth_1.jpg", tag: "地球の絶対法則：老化と死" }],
      kicker: "CHAPTER 01 • COLD OPEN", title: "すべての生命は、老いて死ぬ",
      sub: "私たちが一度も疑ったことのない絶対のルール", accent: "#38BDF8", credit: "Photo: NASA (Public Domain)",
    },
    {
      startF: 180, endF: 360, layout: "split2",
      panels: [
        { src: "media/imm_tortoise_1.jpg", tag: "100年を超える長寿" },
        { src: "media/imm_bristlecone_1.jpg", tag: "4,850年を生きる樹木" },
      ],
      kicker: "CHAPTER 01 • THE RULE", title: "本当に「死」は避けられないのか？",
      sub: "地球の片隅には、その常識を破壊する異端の生命がいる", centerBadge: "常識の破壊", accent: "#38BDF8",
      credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 360, endF: 602, layout: "grid4",
      panels: [
        { src: "media/imm_jellyfish_1.jpg", tag: "不老：ベニクラゲ" },
        { src: "media/imm_molerat_1.jpg", tag: "無老化：ハダカデバネズミ" },
        { src: "media/imm_woodfrog_1.jpg", tag: "凍結蘇生：アカガエル" },
        { src: "media/imm_tardigrade_1.jpg", tag: "宇宙耐性：クマムシ" },
      ],
      kicker: "CHAPTER 01 • EXTREME LIFE", title: "死のルールを破り続ける異端たち",
      sub: "老いない・凍っても蘇る・宇宙でも死なない生命の実在", centerBadge: "6つの極限戦略", accent: "#F59E0B",
      credit: "Photo: Wikimedia Commons (CC BY / CC0)",
    },
    {
      startF: 602, endF: 830, layout: "single",
      panels: [{ src: "media/imm_jellyfish_1.jpg", tag: "ベニクラゲ（体長数mm）" }],
      kicker: "EXTREME 01 • REJUVENATION", title: "① 時間を巻き戻す：ベニクラゲ",
      sub: "寿命が近づくと、自分の体を赤ちゃんの状態へリセットする", accent: "#38BDF8", credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 830, endF: 1076, layout: "split2",
      panels: [
        { src: "media/imm_jellyfish_1.jpg", tag: "成体メデューサ" },
        { src: "media/imm_jellyfish_2.jpg", tag: "何度でも若返る" },
      ],
      kicker: "EXTREME 01 • TRANSDIFFERENTIATION", title: "死の直前から「再び赤ちゃん」へ",
      sub: "蝶がイモムシに戻るように生命サイクルを逆転させる", centerBadge: "理論上 不老", accent: "#38BDF8",
      credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 1076, endF: 1250, layout: "single",
      panels: [{ src: "media/imm_greenland_shark_1.jpg", tag: "ニシオンデンザメ（北極圏深海）" }],
      kicker: "EXTREME 02 • LONGEVITY", title: "② 寿命400年超：ニシオンデンザメ",
      sub: "江戸時代初期に生まれ、今も泳ぎ続ける深海の巨人", accent: "#0EA5E9", credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 1250, endF: 1424, layout: "split3",
      panels: [
        { src: "media/imm_greenland_shark_1.jpg", tag: "サメ：約392歳" },
        { src: "media/imm_bowhead_1.jpg", tag: "ホッキョククジラ：200歳超" },
        { src: "media/imm_clam_1.jpg", tag: "アイスランドガイ：507歳" },
      ],
      kicker: "EXTREME 02 • MARINE GIANTS", title: "500年を生きる海の超長寿生物",
      sub: "極低温・超低代謝が老化の時計を極限まで遅らせる", centerBadge: "最長507歳", accent: "#0EA5E9",
      credit: "Photo: Wikimedia Commons (CC BY / Public Domain)",
    },
    {
      startF: 1424, endF: 1610, layout: "single",
      panels: [{ src: "media/imm_molerat_1.jpg", tag: "ハダカデバネズミ（アフリカ地下）" }],
      kicker: "EXTREME 03 • NEGLIGIBLE SENESCENCE", title: "③ 老いない哺乳類：ハダカデバネズミ",
      sub: "30歳を超えても老化の兆候を見せず、ガンにも極めてなりにくい", accent: "#F43F5E", credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 1610, endF: 1813, layout: "split2",
      panels: [
        { src: "media/imm_molerat_3.jpg", tag: "シワだらけの異形" },
        { src: "media/imm_molerat_2.jpg", tag: "死亡率が上がらない", pos: "40% 35%" },
      ],
      kicker: "EXTREME 03 • ANTI-CANCER", title: "ハツカネズミの10倍以上の寿命",
      sub: "老化の法則（ゴンペルツの法則）が当てはまらない異端の哺乳類", centerBadge: "老化ゼロ・抗ガン", accent: "#F43F5E",
      credit: "Photo: Wikimedia Commons (CC BY / CC0)",
    },
    {
      startF: 1813, endF: 2060, layout: "single",
      panels: [{ src: "media/imm_woodfrog_1.jpg", tag: "アメリカアカガエル" }],
      kicker: "EXTREME 04 • FREEZE TOLERANCE", title: "④ 凍っても蘇る：アメリカアカガエル",
      sub: "冬になると心臓も呼吸も止め、体の65%が氷の塊になる", accent: "#22D3EE", credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 2060, endF: 2331, layout: "split2",
      panels: [
        { src: "media/imm_woodfrog_2.jpg", tag: "最長7か月の心停止" },
        { src: "media/imm_arctic_squirrel_1.jpg", tag: "ホッキョクジリス：-2.9℃過冷却" },
      ],
      kicker: "EXTREME 04 • SPRING REVIVAL", title: "春に解凍され、再び跳ね回る奇跡",
      sub: "高濃度ブドウ糖の不凍液が細胞内部を氷の刃から守る", centerBadge: "心臓停止→蘇生", accent: "#22D3EE",
      credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 2331, endF: 2560, layout: "single",
      panels: [{ src: "media/imm_planaria_1.jpg", tag: "プラナリア（扁形動物）" }],
      kicker: "EXTREME 05 • REGENERATION", title: "⑤ 1/279の破片から復活：プラナリア",
      sub: "極小の破片からでも脳も目も完全に再生する万能幹細胞", accent: "#10B981", credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 2560, endF: 2805, layout: "split3",
      panels: [
        { src: "media/imm_planaria_1.jpg", tag: "プラナリア：1/279再生" },
        { src: "media/imm_axolotl_1.jpg", tag: "ウーパールーパー：手足・心臓再生" },
        { src: "media/imm_hydra_1.jpg", tag: "ヒドラ：老化しない幹細胞" },
      ],
      kicker: "EXTREME 05 • COMPLETE REGENERATION", title: "切断されても「完全再生」する体",
      sub: "脳・心臓・手足まで傷跡ゼロで作り直す驚異のシステム", centerBadge: "完全再生", accent: "#10B981",
      credit: "Photo: Wikimedia Commons (CC BY-SA)",
    },
    {
      startF: 2805, endF: 3020, layout: "single",
      panels: [{ src: "media/imm_tardigrade_1.jpg", tag: "クマムシ（電子顕微鏡）" }],
      kicker: "EXTREME 06 • CRYPTOBIOSIS", title: "⑥ 宇宙真空でも死なない：クマムシ",
      sub: "水分を捨ててガラス化し、-272℃から宇宙空間まで耐え抜く", accent: "#F59E0B", credit: "Photo: Wikimedia Commons (CC BY)",
    },
    {
      startF: 3020, endF: 3234, layout: "split2",
      panels: [
        { src: "media/imm_space_1.jpg", tag: "宇宙空間10日間生存（ESA）" },
        { src: "media/imm_deinococcus_1.jpg", tag: "デイノコッカス菌：15,000Gy" },
      ],
      kicker: "EXTREME 06 • SPACE & RADIATION", title: "宇宙真空 × 致死量3,000倍の放射線",
      sub: "生命の限界を遥かに超えた極限耐性のメカニズム", centerBadge: "宇宙でも生存", accent: "#F59E0B",
      credit: "Photo: NASA / Wikimedia Commons (CC BY)",
    },
    {
      startF: 3234, endF: 3726, layout: "montage6",
      panels: [
        { src: "media/imm_jellyfish_1.jpg", tag: "若返り" },
        { src: "media/imm_greenland_shark_1.jpg", tag: "寿命400年" },
        { src: "media/imm_molerat_1.jpg", tag: "無老化" },
        { src: "media/imm_woodfrog_1.jpg", tag: "凍結蘇生" },
        { src: "media/imm_planaria_1.jpg", tag: "完全再生" },
        { src: "media/imm_tardigrade_1.jpg", tag: "宇宙耐性" },
      ],
      kicker: "THE CENTRAL MYSTERY", title: "なぜ「死の条件」を突破できるのか？",
      sub: "老いない・凍っても蘇る・再生する・宇宙でも生き延びる生命の秘密", centerBadge: "死の常識を覆す", accent: "#38BDF8",
      credit: "Photo: Wikimedia Commons (CC BY / CC0)",
    },
    {
      startF: 3726, endF: durationInFrames, layout: "title",
      panels: [{ src: "media/imm_earth_1.jpg", tag: "生態アーカイブ" }],
      kicker: "ECOLOGICAL ARCHIVE • SCIENCE DOCUMENTARY",
      title: "なぜ「老いない・凍っても蘇る・宇宙でも死なない」生き物が存在するのか？",
      sub: "そして最後に解き明かす——「なぜ私たち人間は、その最強の能力をあえて手放したのか？」",
      accent: "#38BDF8",
      credit: "Photo: NASA (Public Domain)",
    },
  ];

  const active = beats.find((b) => frame >= b.startF && frame < b.endF) ?? beats[beats.length - 1];
  const localF = Math.max(0, frame - active.startF);
  const segLen = Math.max(1, active.endF - active.startF);
  const progress = Math.min(1, localF / segLen);
  const accent = active.accent ?? "#38BDF8";

  const renderPhoto = (p: ColdOpenPanel, idx: number, extraZoom = 1.08) => {
    const z = lerp(1.03, extraZoom, progress);
    const tx = idx % 2 === 0 ? lerp(-1.2, 1.2, progress) : lerp(1.2, -1.2, progress);
    return (
      <div key={idx} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
        <Img
          src={staticFile(p.src)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: p.pos ?? "50% 45%",
            transform: `scale(${z}) translateX(${tx}%)`,
            filter: "contrast(1.1) saturate(1.1)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(2,6,14,0.22) 0%, rgba(2,6,14,0.08) 55%, rgba(2,6,14,0.72) 100%)",
          }}
        />
        {active.layout !== "title" && (
          <div
            style={{
              position: "absolute",
              left: 18,
              top: 18,
              background: "rgba(4, 10, 20, 0.84)",
              border: `1.5px solid ${accent}88`,
              borderRadius: 8,
              padding: "6px 14px",
              fontSize: 18,
              fontWeight: 800,
              color: "#F8FAFC",
              fontFamily: TOKENS.typography.fontSans,
            }}
          >
            {p.tag}
          </div>
        )}
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060C", overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      {active.layout === "single" && renderPhoto(active.panels[0], 0, 1.12)}

      {active.layout === "split2" && (
        <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
          {active.panels.map((p, i) => renderPhoto(p, i, 1.1))}
        </div>
      )}

      {active.layout === "split3" && (
        <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
          {active.panels.map((p, i) => renderPhoto(p, i, 1.09))}
        </div>
      )}

      {active.layout === "grid4" && (
        <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 4 }}>
          {active.panels.map((p, i) => renderPhoto(p, i, 1.09))}
        </div>
      )}

      {active.layout === "montage6" && (
        <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 4 }}>
          {active.panels.map((p, i) => renderPhoto(p, i, 1.08))}
        </div>
      )}

      {active.layout === "title" && (
        <>
          {renderPhoto(active.panels[0], 0, 1.14)}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "radial-gradient(circle at 50% 45%, rgba(2,6,14,0.58) 0%, rgba(2,6,14,0.92) 82%)",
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
              padding: "0 140px 110px 140px",
              textAlign: "center",
              gap: 20,
            }}
          >
            <div
              style={{
                fontSize: 20,
                fontWeight: 900,
                letterSpacing: "0.2em",
                color: accent,
                border: `2px solid ${accent}`,
                borderRadius: 999,
                padding: "8px 28px",
                background: "rgba(4, 10, 22, 0.85)",
              }}
            >
              {active.kicker}
            </div>
            <div
              style={{
                fontSize: 56,
                fontWeight: 900,
                color: "#FFFFFF",
                lineHeight: 1.28,
                textShadow: "0 8px 30px rgba(0,0,0,0.95)",
              }}
            >
              {active.title}
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: "#CBD5E1", maxWidth: 1180, lineHeight: 1.5 }}>
              {active.sub}
            </div>
          </div>
        </>
      )}

      {/* Center Kinetic Badge for multi-panel cuts */}
      {active.centerBadge && active.layout !== "title" && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "44%",
            transform: "translate(-50%, -50%)",
            background: "rgba(4, 10, 20, 0.92)",
            border: `3px solid ${accent}`,
            borderRadius: 16,
            padding: "14px 36px",
            fontSize: 38,
            fontWeight: 900,
            color: "#FFFFFF",
            boxShadow: `0 16px 40px rgba(0,0,0,0.9), 0 0 32px ${accent}55`,
            zIndex: 25,
            whiteSpace: "nowrap",
          }}
        >
          {active.centerBadge}
        </div>
      )}

      {/* Top Banner Overlay for non-title beats (clear of 2-3 line subtitle bar) */}
      {active.layout !== "title" && (
        <div
          style={{
            position: "absolute",
            left: 56,
            bottom: 224,
            maxWidth: 1120,
            background: "rgba(4, 8, 16, 0.84)",
            borderLeft: `6px solid ${accent}`,
            borderRadius: "0 12px 12px 0",
            padding: "14px 26px",
            zIndex: 24,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: "0.14em", color: accent }}>{active.kicker}</div>
          <div style={{ fontSize: 38, fontWeight: 900, color: "#F8FAFC", marginTop: 4 }}>{active.title}</div>
          <div style={{ fontSize: 21, fontWeight: 600, color: "#CBD5E1", marginTop: 4 }}>{active.sub}</div>
        </div>
      )}

      {/* Photo Credit */}
      <div
        style={{
          position: "absolute",
          right: 24,
          bottom: 14,
          fontSize: 13,
          fontWeight: 600,
          color: "rgba(203, 213, 225, 0.72)",
          zIndex: 35,
        }}
      >
        {active.credit}
      </div>
    </AbsoluteFill>
  );
};

export const ImmortalFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const hudStage: ExtremeStage | null =
    frame < CH.C02.start_frame
      ? null
      : frame < CH.C05.start_frame
      ? "rejuvenate"
      : frame < CH.C07.start_frame
      ? "cryo"
      : frame < CH.C08.start_frame
      ? "anhydro"
      : "dna";

  // Helper to safely compute duration between frames
  const dur = (start: number, end: number) => Math.max(1, end - start);

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060C" }}>
      {/* Audio Tracks */}
      <Audio src={staticFile("audio/immortal_narration_full.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/immortal_bgm_full.mp3")} volume={0.14} />

      {/* CH01: High-Tempo 18-Cut Cold Open (0..4329) */}
      <Sequence from={0} durationInFrames={CH.C02.start_frame}>
        <ColdOpenRealCuts durationInFrames={CH.C02.start_frame} />
      </Sequence>

      {/* CH02: ベニクラゲの分化転換 (4329..9873) */}
      <Sequence from={CH.C02.start_frame} durationInFrames={dur(CH.C02.start_frame, 6560)}>
        <BioSplitExplainScene
          frame={frame - CH.C02.start_frame}
          durationInFrames={dur(CH.C02.start_frame, 6560)}
          kicker="CHAPTER 02 • IMMORTAL JELLYFISH"
          title="時間を巻き戻す「ベニクラゲ」"
          accentColor="#38BDF8"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_jellyfish_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_jellyfish_2.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "傘径わずか4〜10mmの小さなクラゲ", desc: "通常のクラゲは受精卵→ポリプ→メデューサと一方通行で死を迎える。", appearFrame: 30 },
            { label: "02", heading: "ストレスで「赤ちゃんの姿」へ逆行", desc: "飢餓や傷を受けると触手を縮め、海底で細胞の塊（シスト）へ変化する。", appearFrame: 760 },
            { label: "03", heading: "数日後に若いポリプとして再誕生", desc: "成体から幼生へライフサイクルを逆転させ、何度でもやり直す。", appearFrame: 1500 },
          ]}
        />
      </Sequence>

      {/* CH02 3D: Transdifferentiation (6560..7910) */}
      <Sequence from={6560} durationInFrames={dur(6560, 7910)}>
        <Transdifferentiation3DScene
          frame={frame - 6560}
          fps={fps}
          durationInFrames={dur(6560, 7910)}
          width={width}
          height={height}
        />
      </Sequence>

      <Sequence from={7910} durationInFrames={dur(7910, CH.C03.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 7910}
          durationInFrames={dur(7910, CH.C03.start_frame)}
          kicker="CHAPTER 02 • GENOMIC EVIDENCE"
          title="DNA修復遺伝子が通常の「約2倍」"
          accentColor="#38BDF8"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_jellyfish_2.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_jellyfish_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "2022年スペイン研究のゲノム解読", desc: "DNA修復・複製・テロメア維持に関わる遺伝子コピーが近縁種の約2倍。", appearFrame: 20 },
            { label: "02", heading: "飼育実験で10回以上の連続若返り", desc: "日本の研究者による観察で、1個体が何度も若返りを繰り返すことを確認。", appearFrame: 680 },
            { label: "03", heading: "「無敵」ではなく「老化死の回避」", desc: "魚に食べられれば死ぬが、寿命による自然死の壁を分子機構で突破した。", appearFrame: 1280 },
          ]}
        />
      </Sequence>

      {/* CH03: 500年を生きる海の怪物 (9873..15861) */}
      <Sequence from={CH.C03.start_frame} durationInFrames={dur(CH.C03.start_frame, 14090)}>
        <BioSplitExplainScene
          frame={frame - CH.C03.start_frame}
          durationInFrames={dur(CH.C03.start_frame, 14090)}
          kicker="CHAPTER 03 • 400-YEAR SHARK"
          title="江戸時代から泳ぐ「ニシオンデンザメ」"
          accentColor="#0EA5E9"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_greenland_shark_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_earth_1.jpg", credit: "Photo: NASA (Public Domain)" },
          ]}
          points={[
            { label: "01", heading: "最大6m・時速1.2kmで北極圏の深海を泳ぐ", desc: "硬い骨や耳石がないため、長年その正確な寿命は深い謎に包まれていた。", appearFrame: 0 },
            { label: "02", heading: "2016年研究：水晶体の核から推定「約392歳」", desc: "一生入れ替わらない目の水晶体の放射性炭素測定で判明（誤差272〜512歳）。", appearFrame: 1197 },
            { label: "03", heading: "150歳で大人＆2024年ゲノムでDNA修復強化を確認", desc: "氷点下近い深海の超低代謝と、重複・強化されたDNA修復ネットワークが長寿を支える。", appearFrame: 2789 },
          ]}
        />
      </Sequence>

      <Sequence from={14090} durationInFrames={dur(14090, CH.C04.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 14090}
          durationInFrames={dur(14090, CH.C04.start_frame)}
          kicker="CHAPTER 03 • 507-YEAR ANIMAL"
          title="200歳のクジラと「507歳」の二枚貝"
          accentColor="#0EA5E9"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_bowhead_1.jpg", credit: "Photo: Wikimedia Commons (Public Domain)" },
            { src: "media/imm_clam_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_tortoise_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "ホッキョククジラ：体内に19世紀の銛", desc: "200歳を超えて生きる哺乳類。冷たい海で傷ついたDNAを正確に修復し続ける。", appearFrame: 0 },
            { label: "02", heading: "アイスランドガイ「ミン」は驚異の507歳", desc: "2006年に採取された貝の年輪から1499年生まれと判明。単独個体動物で世界最長寿。", appearFrame: 458 },
            { label: "03", heading: "共通点は「低体温・低代謝・酸化ストレス抑制」", desc: "低温環境が細胞のサビ（活性酸素）を抑え、長大な寿命を可能にしている。", appearFrame: 1290 },
          ]}
        />
      </Sequence>

      {/* CH04: ハダカデバネズミ (15861..22785) */}
      <Sequence from={CH.C04.start_frame} durationInFrames={dur(CH.C04.start_frame, 19300)}>
        <BioSplitExplainScene
          frame={frame - CH.C04.start_frame}
          durationInFrames={dur(CH.C04.start_frame, 19300)}
          kicker="CHAPTER 04 • NEGLIGIBLE SENESCENCE"
          title="老化の法則を破った「ハダカデバネズミ」"
          accentColor="#F43F5E"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_molerat_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_molerat_3.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_molerat_2.jpg", credit: "Photo: Wikimedia Commons (CC0)", objectPosition: "40% 35%" },
          ]}
          points={[
            { label: "01", heading: "ハツカネズミの10倍以上「37年以上」生きる", desc: "同じげっ歯類なのに寿命が10倍超。30歳を過ぎても筋肉や骨密度が衰えない。", appearFrame: 30 },
            { label: "02", heading: "2018年3,000匹超解析：死亡率が上がらない", desc: "年を取るほど死亡率が倍増する「ゴンペルツの法則」が当てはまらない異例の哺乳類。", appearFrame: 1120 },
            { label: "03", heading: "ガンが「ほとんど発生しない」鉄壁の体", desc: "数千匹規模の長年観察でも、自然発生のガンが極めて稀であることが知られている。", appearFrame: 2280 },
          ]}
        />
      </Sequence>

      <Sequence from={19300} durationInFrames={dur(19300, CH.C05.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 19300}
          durationInFrames={dur(19300, CH.C05.start_frame)}
          kicker="CHAPTER 04 • MOLECULAR ARMOR"
          title="超高分子ヒアルロン酸 × 植物型の無酸素代謝"
          accentColor="#F43F5E"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_molerat_3.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_molerat_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_molerat_2.jpg", credit: "Photo: Wikimedia Commons (CC0)", objectPosition: "40% 35%" },
          ]}
          points={[
            { label: "01", heading: "分子量が人間の「約5倍」のヒアルロン酸", desc: "細胞同士が密集すると即座に増殖を止める強力なブレーキとしてガン化を防ぐ。", appearFrame: 30 },
            { label: "02", heading: "2023年Nature誌：マウスへの遺伝子移植で寿命延長", desc: "ハダカデバネズミのヒアルロン酸合成遺伝子を導入したマウスはガンが減り長寿化。", appearFrame: 1150 },
            { label: "03", heading: "無酸素で18分生存！植物と同じ「果糖代謝」", desc: "酸欠の地下トンネルで脳が果糖を燃やして生き延び、高CO2の痛みも感じない。", appearFrame: 2300 },
          ]}
        />
      </Sequence>

      {/* CH05: アメリカアカガエル凍結蘇生 (22785..29031) */}
      <Sequence from={CH.C05.start_frame} durationInFrames={dur(CH.C05.start_frame, 24648)}>
        <BioSplitExplainScene
          frame={frame - CH.C05.start_frame}
          durationInFrames={dur(CH.C05.start_frame, 24648)}
          kicker="CHAPTER 05 • FREEZE TOLERANCE"
          title="なぜ普通の生き物は凍ると死ぬのか？"
          accentColor="#22D3EE"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_woodfrog_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_woodfrog_2.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "氷の結晶は細胞膜を引き裂く「無数のナイフ」", desc: "人間の凍傷が壊死を招くのは、鋭い氷晶が細胞を物理的に破壊するため。", appearFrame: 30 },
            { label: "02", heading: "アメリカアカガエルは氷点下で「肝臓」が起動", desc: "皮膚が凍結を感知した瞬間、肝臓のグリコーゲンを一斉にブドウ糖へ分解する。", appearFrame: 920 },
          ]}
        />
      </Sequence>

      {/* CH05 3D: CryoFreeze (24648..26316) */}
      <Sequence from={24648} durationInFrames={dur(24648, 26316)}>
        <CryoFreeze3DScene
          frame={frame - 24648}
          fps={fps}
          durationInFrames={dur(24648, 26316)}
          width={width}
          height={height}
        />
      </Sequence>

      <Sequence from={26316} durationInFrames={dur(26316, CH.C06.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 26316}
          durationInFrames={dur(26316, CH.C06.start_frame)}
          kicker="CHAPTER 05 • REVIVAL & SUPERCOOLING"
          title="7か月の心停止から蘇生 × マイナス2.9℃のリス"
          accentColor="#22D3EE"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_woodfrog_2.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_arctic_squirrel_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_woodfrog_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "マイナス16℃・最長7か月の完全な仮死状態", desc: "心臓の鼓動も呼吸も脳波も停止したまま、アラスカの厳冬を越す。", appearFrame: 30 },
            { label: "02", heading: "春の日差しで心臓から先に解凍・再起動", desc: "氷が溶け始めて数時間後、心臓が再び脈打ち始め何事もなかったように跳ね回る。", appearFrame: 920 },
            { label: "03", heading: "ホッキョクジリスは「-2.9℃の過冷却」で凍らない", desc: "哺乳類で唯一、氷点下の体温でも体液を液体のまま保つ別ルートを進化させた。", appearFrame: 1750 },
          ]}
        />
      </Sequence>

      {/* CH06: 切断されても再生する体 (29031..36862) */}
      <Sequence from={CH.C06.start_frame} durationInFrames={dur(CH.C06.start_frame, 32693)}>
        <BioSplitExplainScene
          frame={frame - CH.C06.start_frame}
          durationInFrames={dur(CH.C06.start_frame, 32693)}
          kicker="CHAPTER 06 • PLANARIA REGENERATION"
          title="1/279の極小片から脳まで復活「プラナリア」"
          accentColor="#10B981"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_planaria_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_hydra_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "1898年モーガン実験：体積の1/279から再生", desc: "元の体のわずか279分の1という極小破片からでも、脳も目も完全に再生できる。", appearFrame: 0 },
            { label: "02", heading: "全身の約20〜30%が万能幹細胞「ネオブラスト」", desc: "切断された瞬間に傷口へ集結し、頭と尾の極性を読み取って欠損部を作り直す。", appearFrame: 1823 },
            { label: "03", heading: "分裂のたびにテロメアを修復し、老化を回避", desc: "無性生殖を行うプラナリアは、DNA末端の寿命タイマーを常にリセットし続ける。", appearFrame: 3188 },
          ]}
        />
      </Sequence>

      <Sequence from={32693} durationInFrames={dur(32693, CH.C07.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 32693}
          durationInFrames={dur(32693, CH.C07.start_frame)}
          kicker="CHAPTER 06 • AXOLOTL & HYDRA"
          title="手足も心臓も傷跡ゼロ「ウーパールーパー＆ヒドラ」"
          accentColor="#10B981"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_axolotl_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_axolotl_2.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_hydra_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "ウーパールーパー：傷跡ゼロの「再生芽」で完全再生", desc: "マクロファージが瘢痕化を抑え、骨・筋肉・神経・心臓まで元通りに作り直す。", appearFrame: 0 },
            { label: "02", heading: "淡水生物「ヒドラ」は全身の細胞が常に新品", desc: "約20日で全身が入れ替わり、バラバラの細胞からでも再び個体へ再構築する。", appearFrame: 2249 },
            { label: "03", heading: "なぜ人間にはそのスイッチが眠ったままなのか？", desc: "実は人間も再生関連遺伝子の多くを持っている——その封印の理由は第9章で明かす。", appearFrame: 3716 },
          ]}
        />
      </Sequence>

      {/* CH07: クマムシ乾眠と24,000年ワムシ (36862..44509) */}
      <Sequence from={CH.C07.start_frame} durationInFrames={dur(CH.C07.start_frame, 40759)}>
        <BioSplitExplainScene
          frame={frame - CH.C07.start_frame}
          durationInFrames={dur(CH.C07.start_frame, 40759)}
          kicker="CHAPTER 07 • TARDIGRADE"
          title="宇宙真空でも生き延びる最強生物「クマムシ」"
          accentColor="#F59E0B"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_tardigrade_1.jpg", credit: "Photo: Wikimedia Commons (CC BY)" },
            { src: "media/imm_tardigrade_2.jpg", credit: "Photo: Wikimedia Commons (CC BY)" },
            { src: "media/imm_space_1.jpg", credit: "Photo: NASA (Public Domain)" },
          ]}
          points={[
            { label: "01", heading: "乾燥すると「樽（タル）」になり代謝0.01%以下", desc: "体長0.1〜1mmの緩歩動物。水分を捨てて時間を止める「乾眠」へ移行する。", appearFrame: 0 },
            { label: "02", heading: "-272℃・150℃超・6,000気圧・5,000Gyに耐性", desc: "絶対零度近くから深海6倍の超高圧、致死量1,000倍の放射線すら耐え抜く。", appearFrame: 2262 },
            { label: "03", heading: "2007年ESA宇宙実験：真空10日間後に復活＆産卵", desc: "宇宙船の外に10日間晒された後、地球で水を一滴垂らすと蘇生し子孫を残した。", appearFrame: 3398 },
          ]}
        />
      </Sequence>

      {/* CH07 3D: Anhydrobiosis TDP + Dsup (40759..42788) */}
      <Sequence from={40759} durationInFrames={dur(40759, 42788)}>
        <Anhydrobiosis3DScene
          frame={frame - 40759}
          fps={fps}
          durationInFrames={dur(40759, 42788)}
          width={width}
          height={height}
        />
      </Sequence>

      <Sequence from={42788} durationInFrames={dur(42788, CH.C08.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 42788}
          durationInFrames={dur(42788, CH.C08.start_frame)}
          kicker="CHAPTER 07 • 24,000-YEAR REVIVAL"
          title="氷河期からタイムトラベルした「24,000年前のワムシ」"
          accentColor="#F59E0B"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_rotifer_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_tardigrade_1.jpg", credit: "Photo: Wikimedia Commons (CC BY)" },
          ]}
          points={[
            { label: "01", heading: "2021年シベリア永久凍土・地下3.5mから発掘", desc: "ロシア研究チームが約24,000年前の凍土コアを解凍し、ヒルガタワムシを確認。", appearFrame: 20 },
            { label: "02", heading: "マンモス時代から目覚め、その場でクローン繁殖", desc: "極低温で代謝を完全停止させることで、2万年超の時を超えた生命維持を実証。", appearFrame: 850 },
          ]}
        />
      </Sequence>

      {/* CH08: デイノコッカス菌・熱水噴出孔・4,850年松 (44509..51434) */}
      <Sequence from={CH.C08.start_frame} durationInFrames={dur(CH.C08.start_frame, 46461)}>
        <BioSplitExplainScene
          frame={frame - CH.C08.start_frame}
          durationInFrames={dur(CH.C08.start_frame, 46461)}
          kicker="CHAPTER 08 • CONAN THE BACTERIUM"
          title="放射線3,000倍に耐える「デイノコッカス菌」"
          accentColor="#34D399"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_deinococcus_1.jpg", credit: "Photo: Wikimedia Commons (Public Domain)" },
            { src: "media/imm_space_1.jpg", credit: "Photo: NASA (Public Domain)" },
          ]}
          points={[
            { label: "01", heading: "1956年：放射線滅菌した缶詰肉から発見", desc: "ギリシャ語で「放射線に耐える恐ろしい果実」と名付けられた微生物界の王者。", appearFrame: 0 },
            { label: "02", heading: "人間の致死量3,000倍「15,000グレイ」を生存", desc: "人間はわずか5〜10Gyで致死だが、この細菌は桁違いの放射線下で生き残る。", appearFrame: 1027 },
            { label: "03", heading: "実はDNAは「粉々に切断」されている", desc: "壊れないのではなく、数百個の破片に砕かれたDNAを24時間以内に完全復元する。", appearFrame: 1465 },
          ]}
        />
      </Sequence>

      {/* CH08 3D: DNA Repair (46461..48062) */}
      <Sequence from={46461} durationInFrames={dur(46461, 48062)}>
        <DnaRepair3DScene
          frame={frame - 46461}
          fps={fps}
          durationInFrames={dur(46461, 48062)}
          width={width}
          height={height}
        />
      </Sequence>

      <Sequence from={48062} durationInFrames={dur(48062, CH.C09.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 48062}
          durationInFrames={dur(48062, CH.C09.start_frame)}
          kicker="CHAPTER 08 • EXTREMOPHILES & ANCIENT TREES"
          title="121℃の深海熱水噴出孔と「樹齢4,850年」の松"
          accentColor="#34D399"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_hydrothermal_1.jpg", credit: "Photo: NOAA (Public Domain)" },
            { src: "media/imm_bristlecone_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_earth_1.jpg", credit: "Photo: NASA (Public Domain)" },
          ]}
          points={[
            { label: "01", heading: "放射線耐性の正体は「極限乾燥」への適応", desc: "強い乾燥もDNAを粉砕するため、砂漠を生き抜く能力が放射線耐性へと転用された。", appearFrame: 30 },
            { label: "02", heading: "深海3,000m・121℃で増殖する超好熱古細菌", desc: "沸点を超える熱水噴出孔でも、特殊な膜と耐熱酵素で生命を維持する。", appearFrame: 1120 },
            { label: "03", heading: "樹齢4,850年「メトシェラ」＆クローン林「パンド」", desc: "植物の世界では数千年〜数万年にわたり単一ゲノムを保ち続ける生命網が存在する。", appearFrame: 2220 },
          ]}
        />
      </Sequence>

      {/* CH09: 進化の答え：なぜ人間は不老と再生を捨てたのか (51434..58950) */}
      <Sequence from={CH.C09.start_frame} durationInFrames={dur(CH.C09.start_frame, 55150)}>
        <BioSplitExplainScene
          frame={frame - CH.C09.start_frame}
          durationInFrames={dur(CH.C09.start_frame, 55150)}
          kicker="CHAPTER 09 • THE EVOLUTIONARY ANSWER"
          title="なぜ人間は「完全再生と不老」を封印したのか？"
          accentColor="#F59E0B"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_axolotl_2.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_planaria_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_molerat_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "最大の理由①：無限増殖は「ガン化」と表裏一体", desc: "細胞が自由に若返り増殖する力は、制御を失えばそのまま致死的なガンへ直結する。", appearFrame: 30 },
            { label: "02", heading: "哺乳類は「再生」より「高速止血・傷跡（瘢痕）」を選択", desc: "高代謝・高血圧の温血動物では、手足をゆっくり再生する前に失血死や感染で死ぬ。", appearFrame: 1250 },
            { label: "03", heading: "テロメア短縮と細胞老化は「強力なガン防御装置」", desc: "細胞分裂に回数制限を設けることで、暴走した細胞を強制停止させている。", appearFrame: 2480 },
          ]}
        />
      </Sequence>

      <Sequence from={55150} durationInFrames={dur(55150, CH.C10.start_frame)}>
        <BioSplitExplainScene
          frame={frame - 55150}
          durationInFrames={dur(55150, CH.C10.start_frame)}
          kicker="CHAPTER 09 • TRADE-OFF OF LIFE"
          title="アフリカゾウのp53遺伝子と「使い捨て体細胞理論」"
          accentColor="#F59E0B"
          mediaSide="left"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_elephant_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_lobster_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_tortoise_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "ペトーのパラドックス：ゾウのガン死亡率は5%未満", desc: "人間の約100倍の細胞を持つアフリカゾウは、ガン抑制遺伝子p53を20対（40コピー）保有。", appearFrame: 30 },
            { label: "02", heading: "最大の理由②：使い捨て体細胞理論（エネルギー配分）", desc: "野生では捕食や事故で死ぬため、体を永遠に維持するより繁殖に投資する方が有利。", appearFrame: 1300 },
            { label: "03", heading: "ロブスターですら「物理的限界」からは逃げられない", desc: "テロメラーゼが働き続けても、巨大化による脱皮エネルギー不足で最後は力尽きる。", appearFrame: 2550 },
          ]}
        />
      </Sequence>

      {/* CH10: まとめ (58950..total_frames) */}
      <Sequence from={CH.C10.start_frame} durationInFrames={dur(CH.C10.start_frame, 61065)}>
        <BioSplitExplainScene
          frame={frame - CH.C10.start_frame}
          durationInFrames={dur(CH.C10.start_frame, 61065)}
          kicker="CHAPTER 10 • SCIENCE & FUTURE"
          title="極限生命の設計図が拓く「医療と宇宙の未来」"
          accentColor="#34D399"
          mediaSide="right"
          maxPhotoHoldFrames={390}
          photos={[
            { src: "media/imm_jellyfish_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
            { src: "media/imm_tardigrade_2.jpg", credit: "Photo: Wikimedia Commons (CC BY)" },
            { src: "media/imm_axolotl_1.jpg", credit: "Photo: Wikimedia Commons (CC BY-SA)" },
          ]}
          points={[
            { label: "01", heading: "6つの極限戦略はすべて現実の分子メカニズム", desc: "分化転換・無老化・凍結保護・再生芽・TDPガラス化・DNA再構築。", appearFrame: 20 },
            { label: "02", heading: "臓器凍結保存・放射線防護・再生医療への応用", desc: "アカガエルの不凍液、クマムシのDsup、ウーパールーパーの再生芽研究が進行中。", appearFrame: 1080 },
          ]}
        />
      </Sequence>

      <Sequence from={61065} durationInFrames={dur(61065, durationInFrames)}>
        <ImmortalConclusionScene
          frame={frame - 61065}
          fps={fps}
          durationInFrames={dur(61065, durationInFrames)}
          width={width}
          height={height}
        />
      </Sequence>

      {/* Persistent Right-Side Extreme Biology HUD (CH02..CH10) */}
      {hudStage && <ExtremeModeHud active={hudStage} />}

      {/* Synchronized Broadcast Subtitles */}
      <SubtitleBar frame={frame} />
    </AbsoluteFill>
  );
};
