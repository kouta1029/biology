import React from "react";
import { AbsoluteFill, Audio, Loop, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { TOKENS } from "../core/tokens";
import {
  HighlightedSubtitle,
  MatchupCard,
  MatchupSide,
  MultiVideoCompare,
  OverlayStatusHud,
  RoleVerdictCard,
  TierBoardScene,
} from "../kit/gamify";
import timeline from "../data/brownBearTimeline.json";
import cutlist from "../data/brownBearCutlist.json";

/**
 * 第10作『ヒグマは本当に「陸上最強のタンク」か？』本編（新方針 v2.0）
 * - 台本 v0_3（語り口強化・「｜」の間とツッコミ音）、ナレーション 玄野武宏、BGM はオリジナル6部構成
 * - 実映像は projects/brown_bear/edit/cutlist_final.json のカット（studio/public/media/bb/<ブロック>_<番号>.mp4）
 * - 画面部品は v2.0 標準（OverlayStatusHud / MultiVideoCompare / MatchupCard / RoleVerdictCard / TierBoardScene）
 *   と、実映像の上に重ねるテロップだけ。静止写真のカードは使わない
 */

interface Sub { start_frame: number; end_frame: number; text: string }
interface Line { id: string; chapter: string; start_frame: number; end_frame: number; text: string; subs?: Sub[] }
interface Cut { clip: string; in_sec: number; dur_sec: number; rate: number; start_sec: number; credit: string; panel?: number; variant?: number; focus?: [number, number]; card_pos?: string }
interface Block { id: string; start_sec: number; end_sec: number; component: string; cuts: Cut[] }

const FPS = 30;
const LINES = timeline.lines as Line[];
const MUTES = timeline.bgm_mute_windows as { start_frame: number; end_frame: number }[];
/** 台本の「｜」（ボケとツッコミの区切り）の間。ここにツッコミ音を置く */
const BEATS = ((timeline as { beats?: { id: string; frame: number }[] }).beats ?? []);
const BLOCKS = (cutlist.blocks as Block[]).map((b, i, arr) => {
  const from = i === 0 ? 0 : LINES[i].start_frame; // 先頭ブロックは0フレームから
  const to = i + 1 < arr.length ? LINES[i + 1].start_frame : timeline.total_frames;
  return { ...b, from, dur: to - from };
});
const BY_ID = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));
const seg = (bid: string, j: number) => `media/bb/${bid}_${String(j).padStart(2, "0")}.mp4`;
// dur_sec はタイムライン上の長さ（スローでも素材側は dur_sec×rate 秒）。ループはタイムラインの長さで回す
const segFrames = (c: Cut) => Math.max(30, Math.round(c.dur_sec * FPS));
const shortCredit = (c: Cut) => c.credit;
/** 同じ区間を再使用するときの見せ方（回数ごとに反転・構図を変え、同じ画が2度出ないようにする） */
const VARIANTS = ["", "scaleX(-1)", "scaleX(-1) scale(1.35) translate(7%, 0)", "scale(1.35) translate(-7%, 0)", "scaleX(-1) scale(1.9) translate(-12%, 8%)", "scale(1.9) translate(12%, -8%)"];
/** 遠景の素材は拡大して被写体を見せる（台帳の「拡大トリミング前提」） */
const ZOOM: Record<string, { s: number; ty: number }> = { cx05: { s: 2.2, ty: -19 }, nps02: { s: 1.5, ty: -8 } };
const cutTransform = (c: Cut) => {
  const v = c.variant ?? 0;
  const z = ZOOM[c.clip];
  // 拡大済みの遠景素材は、これ以上拡大せず反転だけで変える
  // 向き（反転の有無）は VARIANTS と同じ。4・5 は3回目以降の使用なので、さらに寄せて見える範囲をずらす
  const flip = [false, true, true, false, true, false][v % 6];
  const tx = [0, 0, -10, -10, -14, 14][v % 6];
  const zs = z ? (v % 6 >= 4 ? z.s * 1.35 : z.s) : 1;
  // 強い寄り（4・5）は、カット表が選んだ「動きのある所」（素材の座標 0〜1）を中心に見せる
  const f = c.focus;
  const focusT = f ? `scale(1.9) translate(${((0.5 - f[0]) * 100).toFixed(1)}%, ${((0.5 - f[1]) * 100).toFixed(1)}%)` : "";
  // 遠景素材の強い寄りは、拡大範囲の中の focus（0〜1）を中心にする
  const zT = z && f ? `scale(${zs}) translate(${(-(f[0] - 0.5) / z.s * 100).toFixed(1)}%, ${(z.ty - ((f[1] - 0.5) / z.s) * 100).toFixed(1)}%)` : z ? `scale(${zs}) translate(${tx}%, ${z.ty}%)` : "";
  const parts = z ? [flip ? "scaleX(-1)" : "", zT] : f ? [flip ? "scaleX(-1)" : "", focusT] : [VARIANTS[v % VARIANTS.length]];
  return parts.join(" ").trim() || undefined;
};

const CHAPTER_LABELS: Record<string, string> = {
  P1: "① 最強タンク説",
  P2: "② 基礎ステータス",
  P3: "③ 固有スキル3選",
  P4: "④ 弱点",
  P5: "⑤ 実測マッチアップ",
  P6: "⑥ 最終判定",
};

const STATS = [
  { key: "HNT", label: "狩猟・火力", value: 82 },
  { key: "PHY", label: "身体・耐久", value: 92 },
  { key: "MOB", label: "機動・適応", value: 86 },
  { key: "IQ", label: "知能・戦略", value: 85 },
];

// 効果音（市販ゲームの音は使わない。studio/public/audio/sfx_*.wav はオリジナル）
const at = (bid: string, sec = 0) => BY_ID[bid].from + Math.round(sec * FPS);
const SFX: { from: number; file: string; vol: number }[] = [
  { from: at("B01", 5.3), file: "sfx_rank_stamp", vol: 0.6 },
  { from: at("B06", 0.5), file: "sfx_ui_pop", vol: 0.55 },
  { from: at("B08", 2), file: "sfx_nerf_down", vol: 0.6 },
  { from: at("B11", 0.3), file: "sfx_buff_up", vol: 0.6 },
  { from: at("B14", 0.3), file: "sfx_buff_up", vol: 0.6 },
  { from: at("B16", 0.3), file: "sfx_buff_up", vol: 0.6 },
  { from: at("B20", 0.2), file: "sfx_nerf_down", vol: 0.6 },
  { from: at("B21", 6), file: "sfx_nerf_down", vol: 0.55 },
  { from: at("B26"), file: "sfx_vs_clash", vol: 0.75 },
  { from: at("B28"), file: "sfx_vs_clash", vol: 0.75 },
  { from: at("B30"), file: "sfx_bass_drop", vol: 0.85 },
  { from: at("B31"), file: "sfx_vs_clash", vol: 0.78 },
  { from: at("B36"), file: "sfx_bass_drop", vol: 0.88 },
  { from: at("B36", 10), file: "sfx_rank_stamp", vol: 0.72 },
  { from: at("B37", 1), file: "sfx_nerf_down", vol: 0.55 },
  // ツッコミ音（オリジナル。scripts/audio/make_sfx_tsukkomi.py で生成）。間の頭から少し遅らせて鳴らす
  ...BEATS.map((b) => ({ from: b.frame + 2, file: "sfx_tsukkomi", vol: 0.6 })),
];

/* ---------- 小さな部品 ---------- */

const fadeIn = (f: number, start = 0, len = 10) => interpolate(f, [start, start + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** ブロックの実映像カットを順に流す（カット間はハードカット） */
const CutReel: React.FC<{ block: (typeof BLOCKS)[number]; exclude?: string }> = ({ block, exclude }) => {
  const cuts = block.cuts.filter((c) => c.panel === undefined && !(exclude && c.clip === exclude));
  const starts = cuts.map((c) => Math.round((c.start_sec - block.start_sec) * FPS));
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {cuts.map((c, j) => {
        const from = j === 0 && !exclude ? 0 : starts[j];
        const until = j + 1 < cuts.length ? starts[j + 1] : block.dur;
        return (
          <Sequence key={j} from={from} durationInFrames={Math.max(1, until - from)} layout="none">
            <AbsoluteFill>
              <Loop durationInFrames={Math.max(segFrames(c), Math.min(until - from, segFrames(c) + 10))} layout="none">
                <OffthreadVideo src={staticFile(seg(block.id, block.cuts.indexOf(c)))} muted playbackRate={c.rate}
                  style={{ width: "100%", height: "100%", objectFit: "cover", transform: cutTransform(c) }} />
              </Loop>
              <div style={{ position: "absolute", right: 28, bottom: 18, fontSize: 20, color: "rgba(255,255,255,0.72)", textShadow: "0 1px 3px #000" }}>
                {shortCredit(c)}
              </div>
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/** 実映像の上に重ねるテロップ（左上の見出し＋最大3行） */
const Telop: React.FC<{ f: number; title?: string; lines?: { t: string; at?: number; color?: string }[]; tag?: string; tagColor?: string; source?: string; pos?: "left" | "center" }> = ({
  f, title, lines = [], tag, tagColor = "#FACC15", source, pos = "left",
}) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.0) 55%)", inset: 0 }} />
    <div style={{ position: "absolute", top: 96, left: pos === "left" ? 96 : 0, right: pos === "center" ? 0 : undefined, textAlign: pos === "center" ? "center" : "left", maxWidth: pos === "center" ? undefined : 1000 }}>
      {tag && (
        <div style={{ display: "inline-block", opacity: fadeIn(f), padding: "6px 18px", borderRadius: 10, backgroundColor: tagColor, color: "#111", fontWeight: 900, fontSize: 30, letterSpacing: 2, marginBottom: 14 }}>
          {tag}
        </div>
      )}
      {title && (
        <div style={{ opacity: fadeIn(f, 4), fontSize: 58, fontWeight: 900, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,0.9)", lineHeight: 1.2, whiteSpace: "pre-line" }}>{title}</div>
      )}
      {lines.map((l, i) => (
        <div key={i} style={{ opacity: fadeIn(f, l.at ?? 12 + i * 20), transform: `translateX(${(1 - fadeIn(f, l.at ?? 12 + i * 20)) * -24}px)`, marginTop: 14, fontSize: 38, fontWeight: 800, color: l.color ?? "#F4F7FA", textShadow: "0 2px 8px rgba(0,0,0,0.95)" }}>
          {l.t}
        </div>
      ))}
      {source && <div style={{ opacity: fadeIn(f, 8), marginTop: 18, fontSize: 22, fontWeight: 700, color: "rgba(255,255,255,0.85)", textShadow: "0 1px 4px #000" }}>{source}</div>}
    </div>
  </AbsoluteFill>
);

/** 実映像を使わない短い図の画面（14秒以内）。背景の斜線を流し続けて、静止画面にしない */
const GraphicCard: React.FC<{ tag?: string; tagColor?: string; title: string; cards: { label: string; sub?: string; color: string; at: number }[]; footer?: { t: string; at: number } }> = ({ tag, tagColor = "#FB7185", title, cards, footer }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#060B16", overflow: "hidden" }}>
      <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(135deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 18px, rgba(255,255,255,0) 18px, rgba(255,255,255,0) 54px)", backgroundPosition: `${(f * 3) % 76}px 0px` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${50 + 18 * Math.sin(f / 40)}% ${45 + 10 * Math.cos(f / 55)}%, rgba(56,189,248,0.22) 0%, rgba(6,11,22,0) 55%)` }} />
      <div style={{ position: "absolute", top: 110, left: 0, right: 0, textAlign: "center" }}>
        {tag && <div style={{ display: "inline-block", opacity: fadeIn(f), padding: "6px 18px", borderRadius: 10, backgroundColor: tagColor, color: "#111", fontWeight: 900, fontSize: 30, letterSpacing: 2, marginBottom: 16 }}>{tag}</div>}
        <div style={{ opacity: fadeIn(f, 4), fontSize: 64, fontWeight: 900, color: "#fff", textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>{title}</div>
      </div>
      <div style={{ position: "absolute", top: 380, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 56 }}>
        {cards.map((c, i) => {
          const o = fadeIn(f, c.at, 12);
          return (
            <div key={i} style={{ opacity: o, transform: `translateY(${(1 - o) * 40}px) scale(${1 + 0.02 * Math.sin((f + i * 20) / 12)})`, width: 440, height: 300, borderRadius: 24, border: `4px solid ${c.color}`, backgroundColor: "rgba(10,18,34,0.85)", boxShadow: `0 0 ${24 + 10 * Math.sin(f / 9 + i)}px ${c.color}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontSize: 76, fontWeight: 900, color: c.color }}>{c.label}</div>
              {c.sub && <div style={{ marginTop: 12, fontSize: 34, fontWeight: 800, color: "#E5ECF4" }}>{c.sub}</div>}
            </div>
          );
        })}
      </div>
      {footer && <div style={{ position: "absolute", top: 740, left: 0, right: 0, textAlign: "center", opacity: fadeIn(f, footer.at), fontSize: 44, fontWeight: 900, color: "#FACC15", textShadow: "0 2px 8px #000" }}>{footer.t}</div>}
    </AbsoluteFill>
  );
};

/** 実映像＋テロップの標準ブロック */
const VideoBlock: React.FC<{ bid: string; children?: (f: number) => React.ReactNode }> = ({ bid, children }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <CutReel block={BY_ID[bid]} />
      {children?.(f)}
    </AbsoluteFill>
  );
};

/** 長い字幕は語の途中で折り返さないよう、真ん中に近い読点（なければ助詞の後）で2行に分ける */
const SUB_ONE_LINE = 30;
const breakSub = (s: string): string => {
  const plain: number[] = []; // 強調記法の外にある文字の位置（生の文字列の添字）
  let inMark = false;
  for (let i = 0; i < s.length; i++) {
    if (s.startsWith("{{", i)) { inMark = true; continue; }
    if (inMark && s.startsWith("}}", i)) { inMark = false; i++; continue; }
    if (!inMark) plain.push(i);
  }
  const visible = s.replace(/\{\{\w+:([^}]+)\}\}/g, "$1").length;
  if (visible <= SUB_ONE_LINE) return s;
  const mid = s.length / 2;
  const pick = (re: RegExp) => plain.filter((i) => re.test(s[i]) && i > 4 && i < s.length - 5).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
  const at = pick(/[、]/) ?? pick(/[はがをにでともへ]/);
  return at === undefined ? s : s.slice(0, at + 1) + "\n" + s.slice(at + 1);
};

/** 文ごとの字幕（ブロック内の時間を文字数で按分。字幕SRTと同じ規則） */
const Subtitles: React.FC<{ frame: number }> = ({ frame }) => {
  const line = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);
  if (!line) return null;
  if (line.subs?.length) {
    // 生成スクリプトが「｜」の間を除いて文ごとに出した時刻（SRT と同じ）。間のあいだは直前の文を残す
    const cur = [...line.subs].reverse().find((s) => frame >= s.start_frame) ?? line.subs[0];
    return <HighlightedSubtitle text={breakSub(cur.text)} fontSize={42} maxWidth={1720} bottom={56} />;
  }
  const sents = line.text.split(/(?<=[。？！])/).filter((s) => s.trim());
  const total = sents.reduce((a, s) => a + s.length, 0);
  let t = line.start_frame;
  for (const s of sents) {
    const d = ((line.end_frame - line.start_frame) * s.length) / total;
    if (frame < t + d) return <HighlightedSubtitle text={breakSub(s)} fontSize={42} maxWidth={1720} bottom={56} />;
    t += d;
  }
  return null;
};

const sideFromCut = (bid: string, j: number, base: Omit<MatchupSide, "photoSrc" | "videoSrc" | "videoLoopFrames">): MatchupSide => {
  const c = BY_ID[bid].cuts[j];
  return { ...base, photoSrc: "", videoSrc: seg(bid, j), videoLoopFrames: segFrames(c), videoTransform: cutTransform(c), videoPosition: c.card_pos };
};

const firstOf = (bid: string, clipPrefix: string) => BY_ID[bid].cuts.findIndex((c) => c.clip.startsWith(clipPrefix));

/* ---------- ブロックごとの画面 ---------- */

const SCENES: Record<string, React.FC> = {
  B01: () => <VideoBlock bid="B01">{(f) => f > 150 && <Telop f={f - 150} tag="検証対象" title="陸上最強のタンク説" />}</VideoBlock>,
  B02: () => (
    <VideoBlock bid="B02">
      {(f) => <Telop f={f} lines={[{ t: "体重あたりの咬合力：トラに負ける", at: 40, color: "#FB7185" }, { t: "食べ物の大半：植物", at: 170, color: "#4ADE80" }]} />}
    </VideoBlock>
  ),
  B03: () => <GraphicCard tag="最後に明かす" tagColor="#FACC15" title="北半球の頂点にいられる理由は？" cards={[{ label: "？", sub: "最終ランク", color: "#FACC15", at: 40 }, { label: "？", sub: "警戒する天敵", color: "#FB7185", at: 130 }]} />,
  B04: () => (
    <VideoBlock bid="B04">
      {(f) => <Telop f={f} pos="center" tag="10 ヒグマ" title={"ヒグマは本当に\n「陸上最強のタンク」か？"} />}
    </VideoBlock>
  ),
  B05: () => (
    <VideoBlock bid="B05">
      {(f) => (
        <Telop f={f} tag="評価ルール" title="4軸の平均でティアを決める"
          lines={[
            { t: "火力・体格・機動力・知能（IQ）", at: 60 },
            { t: "平均85以上で S", at: 150, color: "#FACC15" },
            { t: "外からの要因で弱っていれば −1段", at: 230, color: "#FB7185" },
          ]} />
      )}
    </VideoBlock>
  ),
  B06: () => <StatusBlock bid="B06" highlight="PHY" source="出典：札幌市円山動物園「エゾヒグマ」" after={{ title: "体格 92：重戦車の体", lines: [{ t: "エゾヒグマのオス 150〜400kg", at: 6 }, { t: "短い距離なら時速 40〜50km", at: 30 }] }} />,
  B07: () => <StatusBlock bid="B07" highlight="HNT" source="出典：Christiansen & Wroe 2007・Ecology 88:347" after={{ title: "火力 82：咬合力", lines: [{ t: "犬歯 約1,410 N", at: 6, color: "#FACC15" }, { t: "裂肉歯 約1,895 N", at: 30 }] }} />,
  B08: () => {
    const f = useCurrentFrame();
    const b = BY_ID.B08;
    const labels = ["ヒグマ", "トラ", "ライオン"];
    const vals = [99.3, 130.4, 123.8];
    return (
      <MultiVideoCompare frame={f} title="体重あたりの咬合力（BFQ）" caption="数字が大きいほど、体格の割に噛む力が強い"
        source="出典：Christiansen & Wroe 2007・Ecology 88:347"
        cells={b.cuts.map((c, j) => ({ label: labels[j], videoSrc: seg("B08", j), credit: shortCredit(c), videoLoopFrames: segFrames(c), videoTransform: cutTransform(c), value: vals[j], valueText: `BFQ ${vals[j]}`, highlight: j === 0, appearFrame: j * 6 }))} />
    );
  },
  B09: () => <StatusBlock bid="B09" highlight="IQ" withScore source="※進化はポイントを自分で振るのではなく、結果として残ったビルド" />,
  B10: () => (
    <VideoBlock bid="B10">
      {(f) => <Telop f={f} tag="固有スキル" title="スキル枠  [ ？ ]  [ ？ ]  [ ？ ]" />}
    </VideoBlock>
  ),
  B11: () => <VideoBlock bid="B11">{(f) => <Telop f={f} tag="SKILL 1" tagColor="#4ADE80" title="雑食最適化" lines={[{ t: "北海道：草や木の実が中心", at: 90 }, { t: "スウェーデン：春夏ヘラジカとアリ → 秋ベリー", at: 220 }]} source="出典：札幌市円山動物園／Stenset et al. 2016" />}</VideoBlock>,
  B12: () => <VideoBlock bid="B12">{(f) => <Telop f={f} title="明治以降、肉を食べる割合が低下" lines={[{ t: "骨に残る成分（安定同位体）から推定", at: 60 }]} source="出典：Matsubayashi et al. 2015・Sci. Rep." />}</VideoBlock>,
  B13: () => <VideoBlock bid="B13">{(f) => <Telop f={f} title="主食：まさかのサラダ" lines={[{ t: "肉がない年も、草と木の実で食いつなぐ", at: 120, color: "#4ADE80" }]} />}</VideoBlock>,
  B14: () => <VideoBlock bid="B14">{(f) => <Telop f={f} tag="SKILL 2" tagColor="#4ADE80" title="クレプトパラシティズム" lines={[{ t: "＝ 他の捕食者の獲物を奪う", at: 80, color: "#FACC15" }]} />}</VideoBlock>,
  B15: () => {
    const f = useCurrentFrame();
    const b = BY_ID.B15;
    const w = firstOf("B15", "cx22");
    const bear = firstOf("B15", "cx02");
    return (
      <MultiVideoCompare frame={f} title="キル泥棒" caption="仕留めるのはオオカミ、持っていくのはヒグマ"
        cells={[
          { label: "仕留める側：オオカミ", videoSrc: seg("B15", w), credit: shortCredit(b.cuts[w]), videoLoopFrames: segFrames(b.cuts[w]), videoTransform: cutTransform(b.cuts[w]) },
          { label: "奪う側：ヒグマ", videoSrc: seg("B15", bear), credit: shortCredit(b.cuts[bear]), videoLoopFrames: segFrames(b.cuts[bear]), videoTransform: cutTransform(b.cuts[bear]), highlight: true, appearFrame: 30 },
        ]} />
    );
  },
  B16: () => <VideoBlock bid="B16">{(f) => <Telop f={f} tag="SKILL 3" tagColor="#4ADE80" title="冬眠" lines={[{ t: "骨の強さ：冬眠の前後で落ちない（グリズリー）", at: 150 }, { t: "人が寝たきりなら、骨はもろくなる", at: 320, color: "#FB7185" }]} source="出典：McGee et al. 2008" />}</VideoBlock>,
  B17: () => <VideoBlock bid="B17">{(f) => <Telop f={f} title="筋力の落ち方も小さい" lines={[{ t: "アメリカクロクマ：約3割（110日）", at: 40 }, { t: "人の寝たきり：約半分（90日）", at: 140, color: "#FB7185" }, { t: "ヒグマの筋肉：冬眠中は省エネモード", at: 330, color: "#38BDF8" }]} source="出典：Harlow et al. 2001（アメリカクロクマ）／De Napoli et al. 2025（ヒグマ）" />}</VideoBlock>,
  B18: () => <VideoBlock bid="B18">{(f) => <Telop f={f} title="冬眠穴の中で出産" lines={[{ t: "子は1〜3頭・約400g", at: 90, color: "#FACC15" }, { t: "母親の体重の数百分の一", at: 220 }]} />}</VideoBlock>,
  B19: () => <VideoBlock bid="B19">{(f) => <Telop f={f} title="燃費・効率・持久力" lines={[{ t: "SKILL 1 雑食最適化", at: 30, color: "#4ADE80" }, { t: "SKILL 2 キル泥棒", at: 60, color: "#4ADE80" }, { t: "SKILL 3 冬眠", at: 90, color: "#4ADE80" }]} />}</VideoBlock>,
  B20: () => <GraphicCard tag="BOTTLENECK" title="強いビルドにも穴がある：弱点 3つ" cards={[{ label: "1", sub: "食いだめ", color: "#FB7185", at: 30 }, { label: "2", sub: "繁殖の遅さ", color: "#FB7185", at: 55 }, { label: "3", sub: "維持コスト", color: "#FB7185", at: 80 }]} />,
  B21: () => <VideoBlock bid="B21">{(f) => <Telop f={f} tag="弱点1" tagColor="#FB7185" title="食いだめのノルマ" lines={[{ t: "▼ NERF　冬眠中に秋の体重の32%を失う", at: 170, color: "#FB7185" }, { t: "（アラスカ・ケナイ半島のメス）", at: 200 }]} source="出典：Hilderbrand et al. 2000・J. Wildl. Manage." />}</VideoBlock>,
  B22: () => <VideoBlock bid="B22">{(f) => <Telop f={f} title="不作の年は人里へ" lines={[{ t: "北海道 2025年度：5件・6人（亡くなった人 2人）", at: 200 }, { t: "全国のクマ類：216件・238人（亡くなった人 13人）", at: 420 }, { t: "山に入る前に、環境省と北海道の注意情報を確認", at: 640, color: "#FACC15" }]} source="出典：北海道庁／環境省 クマ類による人身被害（速報値）" />}</VideoBlock>,
  B23: () => <VideoBlock bid="B23">{(f) => <Telop f={f} tag="弱点2" tagColor="#FB7185" title="繁殖の遅さと子殺しのリスク" lines={[{ t: "子の死亡の約8割が交尾期", at: 120 }, { t: "子の生存率：交尾期 0.63 ／ 前後 0.95", at: 330, color: "#FACC15" }]} source="出典：Gosselin et al. 2016・J. Anim. Ecol.（スウェーデン）" />}</VideoBlock>,
  B24: () => {
    const f = useCurrentFrame();
    const b = BY_ID.B24;
    const labels = ["サケの川（アラスカ）", "内陸（ロッキー山脈）", "沿岸の河口（アラスカ）"];
    return (
      <MultiVideoCompare frame={f} title="弱点3：維持コスト" caption="肉を多く食べる地域ほどメスが重い（相関 r=0.87）"
        source="出典：Hilderbrand et al. 1999・Can. J. Zool."
        cells={b.cuts.map((c, j) => ({ label: labels[j] ?? "", videoSrc: seg("B24", j), credit: shortCredit(c), videoLoopFrames: segFrames(c), videoTransform: cutTransform(c), highlight: j === 0, appearFrame: j * 6 }))} />
    );
  },
  B25: () => <VideoBlock bid="B25">{(f) => <Telop f={f} tag="実測マッチアップ" title="野外データで3番勝負" lines={[{ t: "1戦目 ハイイロオオカミ", at: 40 }, { t: "2戦目 ホッキョクグマ", at: 70 }, { t: "3戦目 ？？？", at: 100, color: "#FB7185" }]} />}</VideoBlock>,
  B26: () => <Matchup bid="B26" foe="ハイイロオオカミ" foeClip="cx22" foeTag="群れで仕留める" foeWeapon="数で勝る群れ" verdict="ヒグマがいると、オオカミが仕留める頻度が下がる（北欧・イエローストーン）" source="出典：Tallian et al. 2017・Proc. R. Soc. B" adv={["WIN", "LOSE"]} />,
  B27: () => <VideoBlock bid="B27">{(f) => <Telop f={f} title="狩る回数そのものが減った" lines={[{ t: "判定：ヒグマ有利", at: 330, color: "#FACC15" }]} source="出典：Tallian et al. 2017・Proc. R. Soc. B" />}</VideoBlock>,
  B28: () => <Matchup bid="B28" foe="ホッキョクグマ" foeClip="cx12" foeTag="体格はこちらが上" foeWeapon="体重・体格" verdict="カクトヴィクの骨の山：137回の遭遇の約半数でグリズリーが追い出した" source="出典：Miller et al. 2015・J. Mammal." adv={["WIN", "LOSE"]} />,
  B29: () => <VideoBlock bid="B29">{(f) => <Telop f={f} title="体格で負けても、引くのは相手" lines={[{ t: "これが略奪型ブルーザーの戦い方", at: 200, color: "#38BDF8" }, { t: "判定：ヒグマやや有利", at: 400, color: "#FACC15" }]} source="出典：Miller et al. 2015" />}</VideoBlock>,
  B30: () => {
    // 名前を言う（約118フレーム）まではシルエット（暗い赤の影）で正体を隠し、名前と同時に解除する
    const f = useCurrentFrame();
    const k = interpolate(f, [104, 120], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const filter = k > 0 ? `brightness(${(1 - 0.6 * k).toFixed(3)}) contrast(${(1 + 0.8 * k).toFixed(3)}) sepia(${k.toFixed(3)}) hue-rotate(${(-35 * k).toFixed(1)}deg) saturate(${(1 + 2 * k).toFixed(3)})` : undefined;
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ filter }}>
          <VideoBlock bid="B30" />
        </AbsoluteFill>
        <Telop f={f} pos="center" tag="3戦目" tagColor="#FB7185" title={f >= 120 ? "アムールトラ" : "？？？"} />
      </AbsoluteFill>
    );
  },
  B31: () => <Matchup bid="B31" foe="アムールトラ" foeClip="cx13" foeTag="待ち伏せの奇襲" foeWeapon="奇襲・体格差" verdict="トラの獲物にクマが来た64例のうち少なくとも11例で、クマが奪った（ツキノワグマを含む）" source="出典：Seryodkin et al. 2018・Biology Bulletin" adv={["EVEN", "EVEN"]} />,
  B32: () => <VideoBlock bid="B32">{(f) => <Telop f={f} title="トラはクマを狩る" lines={[{ t: "トラの獲物763頭のうちクマ 2.2%（冬眠しない時期 4.5%）", at: 120 }, { t: "食べられたヒグマ9頭のうち6頭は大人のメス", at: 420, color: "#FB7185" }]} source="出典：Seryodkin et al. 2018（ツキノワグマを含む）" />}</VideoBlock>,
  B33: () => <VideoBlock bid="B33">{(f) => <Telop f={f} title="条件しだいで入れ替わる" lines={[{ t: "正面から：クマがトラから獲物を奪う場面も", at: 30, color: "#4ADE80" }, { t: "待ち伏せ＋体格差：トラが上", at: 200, color: "#FB7185" }, { t: "判定：条件つきで五分〜不利", at: 420, color: "#FACC15" }]} />}</VideoBlock>,
  B34: () => {
    const f = useCurrentFrame();
    const b = BY_ID.B34;
    const labels = ["ヒグマ（コディアックのオス最大級）", "カバのオス（平均）", "サバンナゾウのオス（平均）"];
    const vals = [635, 1546, 6000];
    return (
      <MultiVideoCompare frame={f} title="本物の陸上タンクと体重比較" caption="カバとゾウは、このサーバーではレイドボス枠" source="出典：米国魚類野生生物局（コディアックヒグマ）／サンディエゴ動物園野生生物連盟（カバ・アフリカゾウ）" maxValue={6000}
        cells={b.cuts.map((c, j) => ({ label: labels[j], videoSrc: seg("B34", j), credit: shortCredit(c), videoLoopFrames: segFrames(c), videoTransform: cutTransform(c), value: vals[j], valueText: `${vals[j].toLocaleString()} kg`, highlight: j === 0, appearFrame: j * 6 }))} />
    );
  },
  B35: () => {
    const f = useCurrentFrame();
    const c = BY_ID.B35.cuts[0];
    return (
      <RoleVerdictCard frame={f} backgroundVideoSrc={seg("B35", 0)} backgroundLoopFrames={segFrames(c)} credit={shortCredit(c)} question="ヒグマのロールは？"
        roles={[
          { id: "tank", name: "タンク", sub: "攻撃を受け止める壁", traits: ["HP（体重）が最大級"] },
          { id: "assassin", name: "アサシン", sub: "隠れて一撃", traits: ["待ち伏せ・奇襲"] },
          { id: "bruiser", name: "略奪型ブルーザー", sub: "殴り込んで、獲物まで奪う", traits: ["耐久＋近接火力＋横取り"] },
        ]}
        verdictId="bruiser" verdictFrame={150} verdictNote="耐久はタンク級、でも自分から殴り込む" />
    );
  },
  B36: () => {
    const f = useCurrentFrame();
    const b = BY_ID.B36;
    return (
      <TierBoardScene frame={f} title="ヒグマ 最終判定" evaluationRule="4軸平均 86.3（S≥85）→ 外因ペナルティ：該当なし"
        entries={[{ id: "bear", name: "ヒグマ", tier: "S", photoSrc: "", tag: "平均86.3・略奪型ブルーザー", appearFrame: 300, videoSrc: seg("B36", 0), videoLoopFrames: segFrames(b.cuts[0]) }]}
        spotlightId="bear" spotlightSummary="タンクではなく、略奪型ブルーザーとしてのS"
        backgroundVideoSrc={seg("B36", 1)} backgroundLoopFrames={segFrames(b.cuts[1])} backgroundCredit={shortCredit(b.cuts[1])} />
    );
  },
  B37: () => <VideoBlock bid="B37">{(f) => <Telop f={f} tag="PATCH 要望" tagColor="#FB7185" title="▼ NERF：冬眠中の体重減少" lines={[{ t: "……できたら手がつけられない", at: 160, color: "#FACC15" }]} />}</VideoBlock>,
  B38: () => <GraphicCard tag="QUESTION" tagColor="#38BDF8" title="ヒグマ vs アムールトラ、どっちが有利？" cards={[{ label: "正面勝負", sub: "獲物の奪い合い", color: "#38BDF8", at: 60 }, { label: "森の奇襲", sub: "待ち伏せ・体格差", color: "#FB7185", at: 110 }]} footer={{ t: "コメントで教えてください", at: 170 }} />,
};

/** 4軸ステータスを実映像に重ねる（最初のカットの実映像） */
const StatusBlock: React.FC<{ bid: string; highlight: string; withScore?: boolean; source?: string; after?: { title: string; lines: { t: string; at?: number; color?: string }[] } }> = ({ bid, highlight, withScore, source, after }) => {
  const f = useCurrentFrame();
  const b = BY_ID[bid];
  // ステータスパネルは1カット目に重ね、2カット目以降は通常の実映像で流す
  const firstLen = b.cuts.length > 1 ? Math.round((b.cuts[1].start_sec - b.start_sec) * FPS) : b.dur;
  const c0 = b.cuts[0];
  return (
    <AbsoluteFill>
      <CutReel block={b} />
      <AbsoluteFill style={{ opacity: f < firstLen ? 1 : 0.0 }}>
        <OverlayStatusHud frame={f} videoSrc={seg(bid, 0)} videoLoopFrames={segFrames(c0)} videoTransform={cutTransform(c0)} credit={shortCredit(c0)}
          speciesName="ヒグマ" scientificName="Ursus arctos" buildTag="雑食ビルド"
          stats={STATS.map((s) => ({ ...s, highlight: s.key === highlight }))}
          scoreLine={withScore ? { score: 86.3, rawTier: "S", finalTier: "S", appearFrame: 70 } : undefined}
          hideFinalTier={withScore} source={source} />
      </AbsoluteFill>
      {after && f >= firstLen && <Telop f={f - firstLen} title={after.title} lines={after.lines} source={source} />}
    </AbsoluteFill>
  );
};

const BEAR_SIDE = { name: "ヒグマ", roleTag: "略奪型ブルーザー", color: "#F59E0B", weapon: "体格・キル泥棒" };

const MATCHUP_CARD_FRAMES = 150;
const STATIC_FOE = ["cx12", "cx13"];
const Matchup: React.FC<{ bid: string; foe: string; foeClip: string; foeTag: string; foeWeapon: string; verdict: string; source: string; adv: ["WIN" | "LOSE" | "EVEN", "WIN" | "LOSE" | "EVEN"] }> = ({ bid, foe, foeClip, foeTag, foeWeapon, verdict, source, adv }) => {
  const f = useCurrentFrame();
  const b = BY_ID[bid];
  const bearIdx = Math.max(0, b.cuts.findIndex((c) => !c.clip.startsWith(foeClip)));
  const foeIdx = Math.max(0, b.cuts.findIndex((c) => c.clip.startsWith(foeClip)));
  const credits = Array.from(new Set([b.cuts[bearIdx].credit, b.cuts[foeIdx].credit]));
  // 対戦カードは冒頭5秒だけ。以降は実映像の全画面に戻す（UI枠だけの静止を避ける）。動きの少ない相手素材は全画面では使わない
  if (f >= MATCHUP_CARD_FRAMES) {
    return (
      <AbsoluteFill>
        <CutReel block={b} exclude={STATIC_FOE.includes(foeClip) ? foeClip : undefined} />
        <Telop f={f - MATCHUP_CARD_FRAMES} tag="実測マッチアップ" title={`ヒグマ vs ${foe}`} lines={[{ t: verdict, at: 6, color: "#FACC15" }]} source={source} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
    <MatchupCard frame={f} durationInFrames={b.dur} title={`ヒグマ vs ${foe}`} subtitle={`野外で観察されたデータ｜${source}`} verdictText={verdict}
      left={sideFromCut(bid, bearIdx, { ...BEAR_SIDE, advantage: adv[0] })}
      right={sideFromCut(bid, foeIdx, { name: foe, roleTag: foeTag, color: "#38BDF8", weapon: foeWeapon, advantage: adv[1] })} />
      <div style={{ position: "absolute", right: 28, bottom: 18, fontSize: 20, color: "rgba(255,255,255,0.78)", textShadow: "0 1px 3px #000" }}>{credits.join("　")}</div>
    </AbsoluteFill>
  );
};

/* ---------- 本体 ---------- */

export const BrownBearFullDocumentaryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const active = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame) ?? [...LINES].reverse().find((l) => frame >= l.start_frame);
  const chapter = active?.chapter ?? "P1";
  const muted = MUTES.some((w) => frame >= w.start_frame && frame <= w.end_frame);
  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      <Audio src={staticFile("audio/brown_bear_narration_full.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/brown_bear_bgm_full.mp3")} volume={muted ? 0.02 : 0.2} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={45}>
          <Audio src={staticFile(`audio/${s.file}.wav`)} volume={s.vol} />
        </Sequence>
      ))}
      {BLOCKS.map((b) => {
        const Scene = SCENES[b.id];
        return (
          <Sequence key={b.id} from={b.from} durationInFrames={b.dur}>
            <Scene />
          </Sequence>
        );
      })}
      {frame > 330 && (
        <div style={{ position: "absolute", top: 28, right: 40, padding: "6px 16px", borderRadius: 999, backgroundColor: "rgba(0,0,0,0.55)", color: "#F4F7FA", fontSize: 22, fontWeight: 700 }}>
          {CHAPTER_LABELS[chapter]}
        </div>
      )}
      <Subtitles frame={frame} />
    </AbsoluteFill>
  );
};
