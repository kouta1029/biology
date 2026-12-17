import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import assets from "./data/assets.json";
import timeline from "./data/timeline.json";
import { BigCard, Chip, HypothesisLabel, ModelNote, Paper, PhotoShot, SourceTag, SplitShot, VideoShot } from "./common";
import {
  CreatorNote,
  DigitizeScene,
  DnaMatchScene,
  IndividualsScene,
  KinScene,
  LifespanScene,
  NeckPatternScene,
  NodeCloseup,
  PawTrail,
  AskBubble,
  NoRecordLedger,
  PhylogenyScene,
  RangeShrinkScene,
  SceneProps,
  ShikokuSpecimenScene,
  ShinjoLocatorScene,
  SightingBarScene,
  SightingCounterScene,
  StraitScene,
  SummaryScene,
  TsushimaInset,
  TwoVerdictsScene,
  VerdictTimelineScene,
} from "./scenes";
import { OT, prog } from "./theme";

interface Line {
  id: string;
  chapter: string;
  start_frame: number;
  end_frame: number;
  text: string;
}
interface Sub {
  line: string;
  start_frame: number;
  end_frame: number;
  text: string;
}
const LINES = timeline.lines as Line[];
const SUBS = timeline.subs as Sub[];
const A = assets as Record<string, { file: string; artist: string; license: string; label: string }>;

const XFADE = 10;

const clean = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/https?:\/\/www\.flickr\.com\/photos\/gails_pictures\/?/, "gailhampshire (Flickr)")
    .replace(/ from .*$/, "");
/** 権利表記 */
const cr = (id: string, note?: string) => {
  const a = A[id];
  const who = clean(a.artist).slice(0, 48);
  return `${note ? note + "　" : ""}${who} / ${a.license}（Wikimedia Commons）`;
};
const src = (id: string) => A[id].file;

const CHAPTER_TITLES: Record<string, string> = {
  C02: "日本中の川にいた",
  C03: "1979年の記録を読み直す",
  C04: "「絶滅」はこうして決まった",
  C05: "2017年、対馬",
  C06: "ニホンカワウソとは何者か",
  C07: "まとめと考察",
};

/** 字幕（1行25字以内のチャンク） */
const Subtitles: React.FC<{ frame: number }> = ({ frame }) => {
  const s = SUBS.find((x) => frame >= x.start_frame && frame < x.end_frame);
  if (!s) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", zIndex: 50 }}>
      <div
        style={{
          background: "rgba(20, 26, 29, 0.82)",
          color: "#FFFFFF",
          fontFamily: OT.font,
          fontSize: 46,
          fontWeight: 800,
          padding: "10px 34px",
          borderRadius: 10,
          letterSpacing: 1,
          whiteSpace: "nowrap",
        }}
      >
        {s.text}
      </div>
    </div>
  );
};

/** 章タイトル（章頭の4秒だけ右上に小さく） */
const ChapterTag: React.FC<{ frame: number }> = ({ frame }) => {
  const ch = Object.entries(timeline.chapters as Record<string, { start_frame: number }>).find(
    ([k, v]) => CHAPTER_TITLES[k] && frame >= v.start_frame - 8 && frame < v.start_frame + 80,
  );
  if (!ch) return null;
  const [k, v] = ch;
  const a = prog(frame, v.start_frame - 8, v.start_frame + 6) * (1 - prog(frame, v.start_frame + 66, v.start_frame + 80));
  return (
    <div style={{ position: "absolute", right: 56, top: 120, opacity: a, zIndex: 45, textAlign: "right", fontFamily: OT.font }}>
      <div style={{ fontSize: 26, fontWeight: 800, color: "#FFFFFF", background: OT.river, display: "inline-block", padding: "4px 14px", borderRadius: 4 }}>
        第{Number(k.slice(1))}章
      </div>
      <div style={{ fontSize: 40, fontWeight: 900, color: OT.ink, background: "rgba(243,237,225,0.94)", padding: "6px 18px", marginTop: 6, borderRadius: 6 }}>
        {CHAPTER_TITLES[k]}
      </div>
    </div>
  );
};

const MiniOtter: React.FC<{ x: number; y: number; patch: boolean }> = ({ x, y, patch }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={60} rx={70} ry={50} fill="#7A6250" />
    <circle cx={0} cy={0} r={62} fill="#7A6250" />
    <ellipse cx={-44} cy={-40} rx={12} ry={10} fill="#6B5644" />
    <ellipse cx={44} cy={-40} rx={12} ry={10} fill="#6B5644" />
    <ellipse cx={0} cy={22} rx={28} ry={18} fill="#A38C76" />
    <circle cx={-20} cy={-6} r={6} fill="#1B1615" />
    <circle cx={20} cy={-6} r={6} fill="#1B1615" />
    {patch ? <path d="M -34 56 Q -10 40 8 62 Q 26 46 40 66 Q 10 86 -30 76 Z" fill="#EFE6D6" stroke="#C9B79C" strokeWidth={2} /> : null}
  </g>
);

const Person: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} fill={OT.inkSoft}>
    <circle cx={0} cy={-50} r={22} />
    <rect x={-24} y={-24} width={48} height={90} rx={20} />
  </g>
);

const NOTE_EURASIAN = "※映像・写真のカワウソはユーラシアカワウソ";

/** 行IDごとのショット */
const renderShot = (id: string, p: SceneProps) => {
  const { f, dur, at } = p;
  switch (id) {
    case "C01_L01": {
      const cut = at(1);
      return f < cut ? (
        <VideoShot src={src("OT_V01")} credit={cr("OT_V01", "オランダで撮影")}>
          <Chip text="※映像はイメージ（ユーラシアカワウソ）" f={f} from={4} />
        </VideoShot>
      ) : (
        <ShinjoLocatorScene f={f - cut} dur={dur - cut} at={(k) => at(k) - cut} />
      );
    }
    case "C01_L02":
      return <SightingCounterScene {...p} />;
    case "C01_L03":
      return <NeckPatternScene {...p} />;
    case "C01_L04":
      return (
        <PhotoShot src={src("OT_T01")} f={f} dur={dur} credit={cr("OT_T01", "長崎県対馬市・厳原")}>
          <Chip text="2017年　長崎県・対馬" f={f} from={at(1)} color={OT.red} />
          <TsushimaInset f={f} />
        </PhotoShot>
      );
    case "C01_L05":
      return (
        <PhotoShot src={src("OT_S01")} f={f} dur={dur} credit={cr("OT_S01", "ユーラシアカワウソの糞（英国）")} zoom={[1.0, 1.12]}>
          <BigCard text="対馬のカワウソの正体は、糞のDNAから" f={f} from={at(1)} />
        </PhotoShot>
      );
    case "C01_L06":
      return (
        <VideoShot src={src("OT_V02")} credit={cr("OT_V02", NOTE_EURASIAN)}>
          <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(243,237,225,0.92) 0%, rgba(243,237,225,0.75) 45%, rgba(243,237,225,0) 75%)" }} />
          <div style={{ position: "absolute", left: 130, top: 300, opacity: prog(f, 4, 20), fontFamily: OT.font, color: OT.ink }}>
            <div style={{ fontSize: 132, fontWeight: 900, letterSpacing: 6 }}>ニホンカワウソ</div>
            <div style={{ fontSize: 56, fontWeight: 800, color: OT.red, marginTop: 20 }}>「最後の1匹」を検証する</div>
          </div>
        </VideoShot>
      );

    case "C02_L01":
      return (
        <SplitShot
          src={src("OT_P01")}
          credit={cr("OT_P01", "※写真はユーラシアカワウソ")}
          f={f}
          dur={dur}
          heading=""
          cards={[
            { at: 0, text: "尾まで含めて\n約1メートル", sub: "イタチの仲間" },
            { at: at(2), text: "魚やエビを食べる" },
            { at: at(3), text: "かつては日本各地の\n川や海辺に" },
          ]}
        />
      );
    case "C02_L02":
      return <RangeShrinkScene {...p} />;
    case "C02_L03":
      return (
        <VideoShot src={src("OT_V06")} credit={cr("OT_V06", "護岸のある水路を泳ぐユーラシアカワウソ（フランス）")} startFrom={300} rate={0.85}>
          <Chip text={f < at(3) ? "減った理由①　毛皮を目的とした捕獲" : "減った理由②　護岸工事・水の汚れ"} f={f} from={6} color={OT.red} />
          <SourceTag text="Scientific American 2012 ほか" dark />
        </VideoShot>
      );
    case "C02_L04":
      return (
        <SplitShot
          src={src("OT_H01")}
          credit={cr("OT_H01", "川原慶賀 画（江戸時代）Naturalis")}
          pos="88% 55%"
          f={f}
          dur={dur}
          side="right"
          accent={OT.amber}
          heading={"守ると決めたとき"}
          cards={[
            { at: 0, text: "1964年\n愛媛県の「県獣」に" },
            { at: at(2), text: "1965年\n国の特別天然記念物に" },
            { at: at(4), text: "もう、ほとんど\n残っていなかった" },
          ]}
          source="愛媛県資料"
        />
      );

    case "C03_L01":
      return (
        <PhotoShot src={src("OT_R02")} f={f} dur={dur} credit={cr("OT_R02", "高知県須崎市")}>
          <Chip text="高知県須崎市" f={f} from={6} />
          {f >= at(2) ? <BigCard text={"現れるたびに\n日時と場所を記録"} f={f} from={at(2)} accent={OT.river} /> : null}
        </PhotoShot>
      );
    case "C03_L02":
      return <DigitizeScene {...p} />;
    case "C03_L03":
      return <SightingBarScene {...p} />;
    case "C03_L04": {
      const steps = [
        { k: 0, h: "記録を読み比べると…", a: "", b: "" },
        { k: at(1), h: "首の模様", a: "あり", b: "なし" },
        { k: at(2), h: "人への慣れ", a: "慣れている", b: "慣れていない" },
        { k: at(3), h: "短い期間に、同じ場所で", a: "", b: "" },
      ];
      let i = 0;
      steps.forEach((s, j) => {
        if (f >= s.k) i = j;
      });
      const s = steps[i];
      const a = prog(f, s.k, s.k + 12);
      const art = (j: number) =>
        i === 1 ? (
          <MiniOtter x={150} y={110} patch={j === 0} />
        ) : (
          <>
            <MiniOtter x={j === 0 ? 190 : 230} y={120} patch={false} />
            <Person x={j === 0 ? 80 : 40} y={110} />
            {j === 1 ? <line x1={80} x2={170} y1={150} y2={150} stroke={OT.inkSoft} strokeWidth={4} strokeDasharray="10 8" /> : null}
          </>
        );
      return (
        <Paper>
          <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", opacity: a }}>
            <div style={{ fontFamily: OT.font, fontSize: 72, fontWeight: 900, color: i === 3 ? OT.red : OT.ink }}>{s.h}</div>
          </div>
          {s.a ? (
            <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", justifyContent: "center", gap: 80, opacity: a }}>
              {[s.a, s.b].map((t, j) => (
                <div key={t} style={{ width: 600, padding: "30px 0 40px", background: OT.white, borderRadius: 14, textAlign: "center", borderTop: `10px solid ${j === 0 ? OT.river : OT.amber}`, boxShadow: "0 12px 30px rgba(30,42,47,0.15)", fontFamily: OT.font, fontSize: 64, fontWeight: 900 }}>
                  <svg width={300} height={220} viewBox="0 0 300 220" style={{ display: "block", margin: "0 auto 10px" }}>
                    {art(j)}
                  </svg>
                  {t}
                </div>
              ))}
            </div>
          ) : (
            <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: a }}>
              <path d="M 160 700 C 520 560, 760 860, 1100 700 S 1600 560, 1780 680" fill="none" stroke={OT.river} strokeWidth={46} strokeLinecap="round" opacity={0.55} />
              {i === 0 ? (
                [300, 520, 760, 980, 1220, 1460, 1660].map((x, n) => <circle key={x} cx={x} cy={640 + (n % 2) * 90} r={16} fill={OT.red} opacity={prog(f, 6 + n * 4, 16 + n * 4)} />)
              ) : (
                <>
                  <circle cx={960} cy={720} r={150} fill={OT.amber} opacity={0.18} />
                  <MiniOtter x={880} y={640} patch />
                  <MiniOtter x={1040} y={640} patch={false} />
                </>
              )}
            </svg>
          )}
          <ModelNote text="※模式図" />
          <SourceTag text="吉川・谷地森・加藤 2017 哺乳類科学" />
        </Paper>
      );
    }
    case "C03_L05":
      return <LifespanScene {...p} />;
    case "C03_L06":
      return (
        <VideoShot src={src("OT_V03")} credit={cr("OT_V03", NOTE_EURASIAN)} rate={0.9}>
          <BigCard text={f < at(2) ? "何匹いたのかは\n分かっていない" : "「最後の1匹」は\n確かめられていない"} f={f} from={f < at(2) ? 8 : at(2)} />
        </VideoShot>
      );

    case "C04_L01":
      return (
        <PhotoShot src={src("OT_U01")} f={f} dur={dur} credit={cr("OT_U01", "宇和海（愛媛県）")}>
          <Chip text="1979年のあとも捜索は続いた" f={f} from={6} />
          {f >= at(3) ? <BigCard text={"ニホンカワウソだと\n確かめられた記録はない"} f={f} from={at(3)} accent={OT.river} /> : null}
        </PhotoShot>
      );
    case "C04_L02":
      return <VerdictTimelineScene {...p} />;
    case "C04_L02a":
      return <TwoVerdictsScene {...p} />;
    case "C04_L03":
      return (
        <PhotoShot src={src("OT_R01")} f={f} dur={dur} credit={cr("OT_R01", "瀬戸内海")}>
          <BigCard text={f < at(3) ? "「いない」ことの\n証明ではない" : "確かな記録が\n長い間、1つもない"} f={f} from={f < at(3) ? 8 : at(3)} accent={OT.river} />
        </PhotoShot>
      );

    case "C05_L01":
      return (
        <PhotoShot src={src("OT_T03")} f={f} dur={dur} credit={cr("OT_T03", "※写真はツシマヤマネコ（飼育個体）")} pos="50% 16%" zoom={[1.02, 1.1]}>
          <Chip text={f < at(4) ? "2017年2月6日　ヤマネコ調査のカメラにカワウソ" : "国内で38年ぶりの確認"} f={f} from={f < at(4) ? 6 : at(4)} color={OT.red} />
          <SourceTag text="琉球大学 プレス資料 2017-08-17" dark />
        </PhotoShot>
      );
    case "C05_L02":
      return (
        <PhotoShot src={src("OT_P04")} f={f} dur={dur} credit={cr("OT_P04", NOTE_EURASIAN)} pos="45% 40%" zoom={[1.1, 1.3]}>
          <BigCard text={"ニホンカワウソ？\nそれとも別のカワウソ？"} f={f} from={10} />
        </PhotoShot>
      );
    case "C05_L03":
      return (
        <SplitShot
          src={src("OT_S02")}
          credit={cr("OT_S02", "カワウソの糞（英国）")}
          f={f}
          dur={dur}
          heading={"糞からDNAを調べる"}
          cards={[
            { at: 0, text: "① 島じゅうの川や海岸で\n糞を探す" },
            { at: at(2), text: "② 混じった腸の細胞から\nDNAを取り出す" },
            { at: at(4), text: "③ 種類・性別・個体が\n分かる" },
          ]}
          source="環境省 報道発表 2017-10-12"
        />
      );
    case "C05_L04":
      return <DnaMatchScene {...p} />;
    case "C05_L05":
      return <IndividualsScene {...p} />;
    case "C05_L05a":
      return <KinScene {...p} />;
    case "C05_L06":
      return <StraitScene {...p} />;
    case "C05_L07":
      return (
        <PhotoShot src={src("OT_T04")} f={f} dur={dur} credit={cr("OT_T04", "国際宇宙ステーションから見た対馬海峡（夜）")} zoom={[1.0, 1.08]}>
          {f < at(2) ? (
            <Chip text="対馬のカワウソ ＝ ユーラシアカワウソ" f={f} from={6} />
          ) : (
            <BigCard text={"そもそも、ニホンカワウソとは\n何だったのか"} f={f} from={at(2) + 6} accent={OT.river} />
          )}
        </PhotoShot>
      );

    case "C06_L01":
      return (
        <PhotoShot src={src("OT_M01")} f={f} dur={dur} credit={cr("OT_M01", "ニホンカワウソの骨格標本（国立科学博物館）")}>
          <Chip text="2016年　標本からミトコンドリアDNAを読む" f={f} from={6} />
          <SourceTag text="Waku et al. 2016 PLOS ONE" dark />
        </PhotoShot>
      );
    case "C06_L02":
      return <PhylogenyScene {...p} stage={0} />;
    case "C06_L02a":
      return <PhylogenyScene {...p} stage={1} />;
    case "C06_L02b":
      return <ShikokuSpecimenScene {...p} />;
    case "C06_L03":
      return (
        <PhotoShot src={src("OT_H02")} f={f} dur={dur} credit={cr("OT_H02", "石崎融思 画（江戸時代）Naturalis")} pos="50% 62%" zoom={[1.0, 1.06]}>
          <HypothesisLabel f={f} from={6} />
          <BigCard text={"来歴の違うカワウソが\n混じっていた可能性"} f={f} from={10} accent={OT.amber} />
        </PhotoShot>
      );
    case "C06_L04":
      return (
        <SplitShot
          src={src("OT_M03")}
          credit={cr("OT_M03", "ニホンカワウソの剥製")}
          pos="50% 60%"
          f={f}
          dur={dur}
          heading={"種か、亜種か"}
          accent={OT.amber}
          cards={[
            { at: 0, text: "ミトコンドリアDNAを\n丸ごと読めた標本は\nどちらも1つずつ" },
            { at: at(3), text: "2019年の研究", sub: "基準となる標本を調べた" },
            { at: at(4), text: "違いは\n「亜種と種の境目くらい」" },
          ]}
          source={f < at(3) ? "Waku et al. 2016" : "Park et al. 2019 Animal Cells and Systems"}
        />
      );
    case "C06_L05":
      return (
        <PhotoShot src={src("OT_P02")} f={f} dur={dur} credit={cr("OT_P02", NOTE_EURASIAN)} pos="50% 60%">
          <BigCard text={"独立した種？　それとも亜種？"} sub="答えはまだ決まっていない" f={f} from={8} accent={OT.amber} />
        </PhotoShot>
      );

    case "C07_L01":
      return <SummaryScene {...p} />;
    case "C07_L02":
      return (
        <VideoShot src={src("OT_V04")} credit={cr("OT_V04", NOTE_EURASIAN)}>
          <Chip text={f < at(2) ? "高知県：今もカワウソらしい目撃情報" : f < at(4) ? "今世紀、痕跡・死体の確認はない" : "確かめる手がかり＝糞のDNA"} f={f} from={f < at(2) ? 6 : f < at(4) ? at(2) : at(4)} />
          <SourceTag text="高知県レッドデータブック（動物編）" dark />
        </VideoShot>
      );
    case "C07_K01":
      return <CreatorNote f={f} lines={[{ at: 0, text: "ここからは、\nこの動画を作った\n私の考えです。" }]} right={<PawTrail f={f} />} />;
    case "C07_K02":
      return (
        <CreatorNote
          f={f}
          lines={[
            { at: 0, text: "いちばん驚いたこと" },
            { at: at(1), text: "「最後の1匹」は\n確かめられて\nいなかった", red: true },
            { at: at(5), text: "研究者が276件を\n1件ずつ読み直して\n見えてきた" },
          ]}
          photo={{ src: src("OT_R04"), caption: "高知の川（仁淀川）", credit: cr("OT_R04") }}
        />
      );
    case "C07_K03":
      return (
        <CreatorNote
          f={f}
          lines={[
            { at: 0, text: "「絶滅」という判定の意味" },
            { at: at(1), text: "絶滅 ＝\nいないことの証明\nではない", red: true },
            { at: at(5), text: "確かめられなかった、\nというだけ" },
          ]}
          right={<NoRecordLedger f={f} />}
        />
      );
    case "C07_K04":
      return (
        <CreatorNote
          f={f}
          lines={[
            { at: 0, text: "対馬が見せた\n確かめ方" },
            { at: at(2), text: "対馬のカワウソの正体を\n教えたのは川辺の糞", red: true },
            { at: at(4), text: "証明するのも\n小さな痕跡" },
          ]}
          photo={{ src: src("OT_T02"), caption: "対馬（厳原）", credit: cr("OT_T02") }}
        />
      );
    case "C07_K05":
      return (
        <CreatorNote
          f={f}
          lines={[
            { at: 0, text: "種か、亜種か\nまだ決まっていない" },
            { at: at(2), text: "何を失ったのかさえ\nまだ分からない", red: true },
          ]}
          right={<NodeCloseup f={f} />}
        />
      );
    case "C07_K06":
      return (
        <CreatorNote
          f={f}
          lines={[
            { at: 0, text: "残された標本と記録に\n意味がある" },
            { at: at(2), text: "1つの標本から\n百万年以上前の\n分かれ道", red: true },
          ]}
          photo={{ src: src("OT_M02"), caption: "ニホンカワウソの骨格標本", credit: cr("OT_M02") }}
        />
      );
    case "C07_K07":
      return (
        <CreatorNote
          f={f}
          lines={[
            { at: 0, text: "言い伝えと記録のずれを\n一次資料で確かめる" },
            { at: at(2), text: "ニホンカワウソは\nまだどこかにいる？\nコメントで教えて", red: true },
          ]}
          right={<AskBubble f={f} />}
        />
      );
    case "C07_L03":
      return (
        <VideoShot src={src("OT_V07")} credit={cr("OT_V07", "※映像はイメージ（米国オレゴン州の川）")}>
          <BigCard text={"記録を読み直すと\n「絶滅」の重さが変わる"} f={f} from={at(2)} accent={OT.river} />
        </VideoShot>
      );
    default:
      return <Paper />;
  }
};

const EndCard: React.FC<{ f: number }> = ({ f }) => (
  <Paper>
    <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", opacity: prog(f, 0, 20), fontFamily: OT.font }}>
      <div style={{ fontSize: 96, fontWeight: 900, color: OT.ink, letterSpacing: 8 }}>生態アーカイブ</div>
      <div style={{ fontSize: 44, fontWeight: 700, color: OT.inkSoft, marginTop: 30 }}>出典と映像・写真のクレジットは概要欄に</div>
    </div>
    <div style={{ position: "absolute", right: 56, bottom: 48, fontFamily: OT.font, fontSize: 26, color: OT.inkSoft }}>ナレーション VOICEVOX:青山龍星</div>
  </Paper>
);

export const OtterFullComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const total = timeline.total_frames;
  const narrEnd = timeline.narration_frames;

  const shots = LINES.map((l, i) => {
    const start = i === 0 ? 0 : l.start_frame;
    const end = i + 1 < LINES.length ? LINES[i + 1].start_frame : narrEnd;
    return { id: l.id, lineStart: l.start_frame, start, end };
  });

  // BGM ダッキング：発話中は下げる
  const speaking = (fr: number) => LINES.some((l) => fr >= l.start_frame - 6 && fr <= l.end_frame + 6);
  const bgmVol = (fr: number) => {
    const base = speaking(fr) ? 0.07 : 0.16;
    const outro = fr > narrEnd ? 0.2 : base;
    return outro * interpolate(fr, [0, 30, total - 60, total], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  };
  const ch = timeline.chapters as Record<string, { start_frame: number; end_frame: number }>;

  return (
    <AbsoluteFill style={{ background: OT.paper }}>
      {shots.map((s, i) => {
        const from = Math.max(0, s.start - (i === 0 ? 0 : XFADE));
        const len = s.end - from;
        const subStarts = SUBS.filter((x) => x.line === s.id).map((x) => x.start_frame);
        return (
          <Sequence key={s.id} from={from} durationInFrames={len} name={s.id}>
            <ShotFrame
              fadeIn={i === 0 ? 0 : XFADE}
              render={(lf) => {
                const f = lf - (s.start - from);
                const at = (k: number) => (subStarts[Math.min(k, subStarts.length - 1)] ?? s.lineStart) - s.start;
                return renderShot(s.id, { f: Math.max(0, f), dur: s.end - s.start, at });
              }}
            />
          </Sequence>
        );
      })}
      <Sequence from={narrEnd - XFADE} durationInFrames={total - narrEnd + XFADE} name="EndCard">
        <ShotFrame fadeIn={XFADE} render={(lf) => <EndCard f={lf} />} />
      </Sequence>

      <ChapterTag frame={frame} />
      <Subtitles frame={frame} />

      <Audio src={staticFile("audio/otter_narration_v0_2.wav")} />
      <Audio src={staticFile("audio/otter_bgm.mp3")} volume={bgmVol} />
      <Sequence from={0} durationInFrames={ch.C02.start_frame}>
        <Audio src={staticFile("audio/otter_amb_river.wav")} volume={(f) => 0.1 * interpolate(f, [0, 20, ch.C02.start_frame - 30, ch.C02.start_frame], [0, 1, 1, 0], { extrapolateRight: "clamp" })} />
      </Sequence>
      <Sequence from={ch.C03.start_frame} durationInFrames={ch.C04.start_frame - ch.C03.start_frame}>
        <Audio src={staticFile("audio/otter_amb_river.wav")} startFrom={600} volume={(f) => 0.08 * interpolate(f, [0, 30, ch.C04.start_frame - ch.C03.start_frame - 30, ch.C04.start_frame - ch.C03.start_frame], [0, 1, 1, 0], { extrapolateRight: "clamp" })} />
      </Sequence>
      <Sequence from={ch.C05.start_frame} durationInFrames={ch.C06.start_frame - ch.C05.start_frame}>
        <Audio src={staticFile("audio/otter_amb_waves.wav")} volume={(f) => 0.09 * interpolate(f, [0, 30, ch.C06.start_frame - ch.C05.start_frame - 30, ch.C06.start_frame - ch.C05.start_frame], [0, 1, 1, 0], { extrapolateRight: "clamp" })} />
      </Sequence>
      {/* マイクロSE */}
      {[
        { id: "C01_L02", k: 1, off: 70, s: "otter_se_tick.wav" },
        { id: "C01_L04", k: 0, off: 20, s: "otter_se_pin.wav" },
        { id: "C03_L02", k: 0, off: 0, s: "otter_se_paper.wav" },
        { id: "C03_L03", k: 1, off: 30, s: "otter_se_tick.wav" },
        { id: "C04_L02", k: 1, off: 0, s: "otter_se_pin.wav" },
        { id: "C05_L06", k: 0, off: 60, s: "otter_se_tick.wav" },
      ].map((e) => {
        const subs = SUBS.filter((x) => x.line === e.id);
        const line = LINES.find((l) => l.id === e.id)!;
        const at = (subs[e.k]?.start_frame ?? line.start_frame) + e.off;
        return (
          <Sequence key={e.id + e.s} from={at} durationInFrames={45}>
            <Audio src={staticFile(`audio/${e.s}`)} volume={0.5} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

const ShotFrame: React.FC<{ fadeIn: number; render: (lf: number) => React.ReactNode }> = ({ fadeIn, render }) => {
  const lf = useCurrentFrame();
  const o = fadeIn > 0 ? Math.min(1, lf / fadeIn) : 1;
  return <AbsoluteFill style={{ opacity: o }}>{render(lf)}</AbsoluteFill>;
};

