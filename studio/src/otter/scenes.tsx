import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { createPrng } from "../core/prng";
import geoData from "./data/geo.json";
import { HypothesisLabel, ModelNote, Paper, SourceTag } from "./common";
import { OT, ease, prog } from "./theme";

type GeoMap = {
  w: number;
  h: number;
  countries: Record<string, string>;
  prefs: Record<string, string>;
  points: Record<string, [number, number]>;
  kmPerPx: number;
};
const GEO = geoData as unknown as Record<string, GeoMap>;

export interface SceneProps {
  f: number;
  dur: number;
  /** k番目の字幕チャンクの開始フレーム（ショット内ローカル） */
  at: (k: number) => number;
}

const T: React.FC<{ children: React.ReactNode; size?: number; weight?: number; color?: string; style?: React.CSSProperties }> = ({
  children,
  size = OT.body,
  weight = 800,
  color = OT.ink,
  style,
}) => <div style={{ fontFamily: OT.font, fontSize: size, fontWeight: weight, color, lineHeight: 1.3, whiteSpace: "pre-line", ...style }}>{children}</div>;

/* ------------------------------------------------------------------ */
/* 記録カード（目撃票の再現はしない：抽象化したカード＋実数のみ）           */
/* ------------------------------------------------------------------ */
const CardStack: React.FC<{ f: number; n: number; x: number; y: number; seed?: number }> = ({ f, n, x, y, seed = 3 }) => {
  const r = createPrng(seed);
  const cards = Array.from({ length: n }, (_, i) => ({ rot: (r() - 0.5) * 14, dx: (r() - 0.5) * 60, dy: -i * 6, delay: i * 3 }));
  return (
    <svg width={760} height={760} style={{ position: "absolute", left: x, top: y }} viewBox="0 0 760 760">
      {cards.map((c, i) => {
        const a = prog(f, c.delay, c.delay + 10);
        if (a <= 0) return null;
        return (
          <g key={i} transform={`translate(${380 + c.dx} ${470 + c.dy - (1 - a) * 260}) rotate(${c.rot})`} opacity={a}>
            <rect x={-230} y={-150} width={460} height={300} rx={8} fill="#FBF8F1" stroke="#B9AD93" strokeWidth={2} />
            {Array.from({ length: 6 }, (_, k) => (
              <line key={k} x1={-200} x2={200} y1={-100 + k * 42} y2={-100 + k * 42} stroke="rgba(31,122,140,0.25)" strokeWidth={2} />
            ))}
            <rect x={-200} y={-128} width={120} height={18} rx={3} fill="rgba(30,42,47,0.25)" />
            <rect x={-200} y={-58 + (i % 3) * 42} width={150 + (i % 4) * 40} height={14} rx={3} fill="rgba(30,42,47,0.18)" />
          </g>
        );
      })}
    </svg>
  );
};

export const SightingCounterScene: React.FC<SceneProps> = ({ f, at }) => {
  const c0 = at(1);
  const v = Math.round(111 * ease((f - c0) / 70));
  const vis = prog(f, c0 - 12, c0);
  return (
    <Paper>
      <CardStack f={f} n={14} x={80} y={130} />
      <div style={{ position: "absolute", left: 960, top: 250, width: 860 }}>
        <T size={48} weight={800} color={OT.inkSoft}>1979年の目撃記録</T>
        <div style={{ fontFamily: OT.num, fontVariantNumeric: "tabular-nums", fontSize: 300, fontWeight: 900, color: OT.red, lineHeight: 1.05, opacity: vis }}>
          {Math.max(0, v)}
          <span style={{ fontSize: 110, color: OT.ink, marginLeft: 16 }}>件</span>
        </div>
      </div>
      <SourceTag text="吉川・谷地森・加藤 2017 哺乳類科学" />
    </Paper>
  );
};

/** 276件中111件（棒グラフ） */
export const SightingBarScene: React.FC<SceneProps> = ({ f, at }) => {
  const a1 = prog(f, 6, 46);
  const a2 = prog(f, at(1), at(1) + 30);
  const W = 1500;
  const w111 = (111 / 276) * W;
  return (
    <Paper>
      <div style={{ position: "absolute", left: 210, top: 150 }}>
        <T size={56} weight={900}>新荘川周辺の目撃記録</T>
        <T size={36} weight={600} color={OT.inkSoft} style={{ marginTop: 8 }}>日時と場所を特定できたもの</T>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <rect x={210} y={420} width={W * a1} height={150} rx={10} fill={OT.riverSoft} />
        <rect x={210} y={420} width={w111 * a2} height={150} rx={10} fill={OT.red} />
        <text x={210 + W * a1 - 20} y={520} textAnchor="end" fontFamily={OT.num} fontSize={72} fontWeight={900} fill={OT.ink} opacity={a1}>
          {Math.round(276 * a1)}件
        </text>
        <g opacity={a2}>
          <line x1={210 + w111} x2={210 + w111} y1={400} y2={640} stroke={OT.red} strokeWidth={4} />
          <text x={230} y={690} fontFamily={OT.font} fontSize={64} fontWeight={900} fill={OT.red}>
            うち1979年 111件
          </text>
        </g>
      </svg>
      <SourceTag text="吉川・谷地森・加藤 2017 哺乳類科学" />
    </Paper>
  );
};

/** 資料の電子化 */
export const DigitizeScene: React.FC<SceneProps> = ({ f, dur }) => {
  const rows = 9;
  return (
    <Paper>
      <div style={{ position: "absolute", left: 120, top: 90 }}>
        <T size={60} weight={900}>残された資料を、1件ずつ電子化</T>
      </div>
      <CardStack f={f} n={10} x={40} y={260} seed={11} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d="M 820 560 L 940 560" stroke={OT.river} strokeWidth={8} markerEnd="url(#ar)" opacity={prog(f, 20, 40)} />
        <defs>
          <marker id="ar" markerWidth={8} markerHeight={8} refX={4} refY={4} orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill={OT.river} />
          </marker>
        </defs>
        <rect x={980} y={250} width={820} height={620} rx={14} fill={OT.white} stroke="#C9BFA9" strokeWidth={3} />
        <rect x={980} y={250} width={820} height={80} rx={14} fill={OT.river} />
        <text x={1030} y={305} fontFamily={OT.font} fontSize={38} fontWeight={800} fill={OT.white}>日時</text>
        <text x={1390} y={305} fontFamily={OT.font} fontSize={38} fontWeight={800} fill={OT.white}>場所</text>
        {Array.from({ length: rows }, (_, i) => {
          const a = prog(f, 40 + i * ((dur - 90) / rows), 52 + i * ((dur - 90) / rows));
          return (
            <g key={i} opacity={a}>
              <rect x={1030} y={360 + i * 56} width={260 * a} height={22} rx={4} fill="rgba(30,42,47,0.22)" />
              <rect x={1390} y={360 + i * 56} width={(200 + (i % 3) * 70) * a} height={22} rx={4} fill="rgba(31,122,140,0.35)" />
            </g>
          );
        })}
      </svg>
      <SourceTag text="吉川・谷地森・加藤 2017 哺乳類科学" />
    </Paper>
  );
};

/* ------------------------------------------------------------------ */
/* 首の模様（模式図）                                                    */
/* ------------------------------------------------------------------ */
const OtterHead: React.FC<{ x: number; y: number; patch: boolean; a: number }> = ({ x, y, patch, a }) => (
  <g transform={`translate(${x} ${y}) scale(${0.9 + 0.1 * a})`} opacity={a}>
    {/* 首から胴 */}
    <path d="M -120 330 C -130 200 -110 120 -60 60 L 70 60 C 120 120 140 200 130 330 Z" fill="#6B5644" />
    {/* 頭 */}
    <ellipse cx={0} cy={0} rx={150} ry={118} fill="#7A6250" />
    <ellipse cx={-120} cy={-70} rx={22} ry={18} fill="#6B5644" />
    <ellipse cx={120} cy={-70} rx={22} ry={18} fill="#6B5644" />
    {/* 口吻 */}
    <ellipse cx={0} cy={52} rx={78} ry={52} fill="#A38C76" />
    <ellipse cx={0} cy={30} rx={26} ry={16} fill="#2A2220" />
    <circle cx={-58} cy={-20} r={13} fill="#1B1615" />
    <circle cx={58} cy={-20} r={13} fill="#1B1615" />
    {patch ? (
      <path d="M -70 110 C -40 95 -10 140 20 112 C 50 92 80 128 70 170 C 40 210 -10 190 -40 205 C -75 190 -95 150 -70 110 Z" fill="#E9DFC9" stroke="#CDBF9F" strokeWidth={3} />
    ) : null}
  </g>
);

export const NeckPatternScene: React.FC<SceneProps> = ({ f, at }) => {
  const a1 = prog(f, 4, 20);
  const a2 = prog(f, 14, 30);
  const q = prog(f, at(2), at(2) + 14);
  return (
    <Paper>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <OtterHead x={600} y={420} patch a={a1} />
        <OtterHead x={1320} y={420} patch={false} a={a2} />
        <text x={600} y={830} textAnchor="middle" fontFamily={OT.font} fontSize={54} fontWeight={900} fill={OT.ink} opacity={a1 * (1 - q)}>
          模様あり
        </text>
        <text x={1320} y={830} textAnchor="middle" fontFamily={OT.font} fontSize={54} fontWeight={900} fill={OT.ink} opacity={a2 * (1 - q)}>
          模様なし
        </text>
        <text x={960} y={830} textAnchor="middle" fontFamily={OT.font} fontSize={64} fontWeight={900} fill={OT.red} opacity={q}>
          最後のカワウソは、1匹ではなかった？
        </text>
      </svg>
      <ModelNote text="※模式図（首の模様の違いのイメージ）" />
      <HypothesisLabel f={f} from={at(2)} />
    </Paper>
  );
};

/* ------------------------------------------------------------------ */
/* 地図                                                                 */
/* ------------------------------------------------------------------ */
const MapBase: React.FC<{ m: GeoMap; focus?: string[]; prefFill?: Record<string, string> }> = ({ m, prefFill = {} }) => (
  <>
    <rect x={0} y={0} width={m.w} height={m.h} fill={OT.sea} />
    {Object.entries(m.countries).map(([k, d]) => (
      <path key={k} d={d} fill={k === "Japan" ? OT.land : "#E9E2D0"} stroke={OT.landEdge} strokeWidth={1.2} />
    ))}
    {Object.entries(m.prefs).map(([k, d]) =>
      prefFill[k] ? <path key={k} d={d} fill={prefFill[k]} stroke={OT.landEdge} strokeWidth={1.5} /> : null,
    )}
  </>
);

const Pin: React.FC<{ x: number; y: number; a: number; color?: string; r?: number }> = ({ x, y, a, color = OT.red, r = 14 }) => (
  <g opacity={a} transform={`translate(${x} ${y - (1 - a) * 30})`}>
    <circle r={r * 2.4 * (1 + 0.15 * Math.sin(a * 6))} fill={color} opacity={0.18} />
    <circle r={r} fill={color} stroke={OT.white} strokeWidth={4} />
  </g>
);

/** 新荘川（高知県須崎市）の位置 */
export const ShinjoLocatorScene: React.FC<SceneProps> = ({ f }) => {
  const m = GEO.shikoku;
  const [x, y] = m.points.Shinjo;
  const z = 1 + 0.5 * ease(f / 120);
  return (
    <Paper>
      <svg width={1920} height={1080} viewBox={`0 0 ${m.w} ${m.h}`} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${x} ${y}) scale(${z}) translate(${-x} ${-y})`}>
          <MapBase m={m} prefFill={{ Kochi: "#EBCFB2" }} />
          <Pin x={x} y={y} a={prog(f, 10, 24)} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 120, top: 120, background: "rgba(243,237,225,0.95)", padding: "18px 32px", borderLeft: `10px solid ${OT.red}`, borderRadius: 6 }}>
        <T size={56} weight={900}>1979年　高知県・新荘川</T>
      </div>
      <ModelNote text="地図：Natural Earth" />
    </Paper>
  );
};

/** 日本地図：記録地域が西・南へ縮んでいく（概略） */
export const RangeShrinkScene: React.FC<SceneProps> = ({ f, at }) => {
  const m = GEO.japan;
  const p2 = prog(f, at(2), at(2) + 20);
  const wash = 1 - 0.75 * prog(f, at(1) - 10, at(1) + 40);
  const uwa = m.points.Uwa;
  const kochi = m.points.Kochi;
  const label = p2 > 0.01 ? "最後まで記録が残った\n愛媛と高知" : f >= at(1) ? "見られる場所は\n少しずつ限られた" : "記録をたどると…";
  return (
    <Paper>
      <svg width={1080} height={1080} viewBox="80 80 840 840" style={{ position: "absolute", left: 0, top: 0 }}>
        <MapBase m={m} />
        <path d={m.countries.Japan} fill={OT.river} opacity={0.32 * wash} />
        <g opacity={p2}>
          <circle cx={uwa[0]} cy={uwa[1]} r={16} fill={OT.red} opacity={0.6} />
          <circle cx={kochi[0]} cy={kochi[1] + 6} r={16} fill={OT.red} opacity={0.6} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 1110, top: 380, width: 760 }}>
        <div style={{ background: OT.white, borderTop: `8px solid ${p2 > 0.01 ? OT.red : OT.amber}`, padding: "30px 36px", borderRadius: 10, boxShadow: "0 10px 30px rgba(30,42,47,0.15)", whiteSpace: "pre-line" }}>
          <T size={52} weight={900}>{label}</T>
        </div>
      </div>
      <ModelNote text={p2 > 0.01 ? "※概略（模式図）　出典：高知県RDB・愛媛県資料　地図：Natural Earth" : "※概略（模式図）　地図：Natural Earth"} />
    </Paper>
  );
};

/** 対馬海峡：釜山まで約50km */
export const StraitScene: React.FC<SceneProps> = ({ f, at }) => {
  const m = GEO.strait;
  const [bx, by] = m.points.Busan;
  const [tx, ty] = m.points.TsushimaN;
  const draw = prog(f, 20, 60);
  const lx = tx + (bx - tx) * draw;
  const ly = ty + (by - ty) * draw;
  const h = prog(f, at(1), at(1) + 14);
  return (
    <Paper>
      <svg width={1920} height={1080} viewBox={`0 0 ${m.w} ${m.h}`} style={{ position: "absolute", inset: 0 }}>
        <MapBase m={m} />
        <line x1={tx} y1={ty} x2={lx} y2={ly} stroke={OT.red} strokeWidth={6} strokeDasharray="18 10" />
        <Pin x={bx} y={by} a={prog(f, 6, 18)} color={OT.ink} r={11} />
        <Pin x={tx} y={ty} a={prog(f, 12, 24)} r={11} />
        <text x={bx + 30} y={by - 26} fontFamily={OT.font} fontSize={46} fontWeight={900} fill={OT.ink} opacity={prog(f, 6, 18)}>釜山</text>
        <text x={m.points.Tsushima[0] + 60} y={m.points.Tsushima[1]} fontFamily={OT.font} fontSize={46} fontWeight={900} fill={OT.ink} opacity={prog(f, 12, 24)}>対馬</text>
        <g opacity={prog(f, 50, 64)}>
          <rect x={(tx + bx) / 2 + 30} y={(ty + by) / 2 - 50} width={270} height={84} rx={10} fill={OT.white} stroke={OT.red} strokeWidth={4} />
          <text x={(tx + bx) / 2 + 165} y={(ty + by) / 2 + 12} textAnchor="middle" fontFamily={OT.num} fontSize={52} fontWeight={900} fill={OT.red}>
            約50km
          </text>
        </g>
        <g opacity={h}>
          <path d={`M ${bx + 60} ${by + 70} Q ${(bx + tx) / 2 - 140} ${(by + ty) / 2 + 40} ${tx - 40} ${ty + 30}`} fill="none" stroke={OT.amber} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
          <text x={(bx + tx) / 2 - 200} y={(by + ty) / 2 + 110} fontFamily={OT.font} fontSize={64} fontWeight={900} fill={OT.amber}>？</text>
        </g>
      </svg>
      <HypothesisLabel f={f} from={at(1)} />
      <ModelNote text="地図：Natural Earth" />
    </Paper>
  );
};

/** 四国：愛媛と高知の標本 */
export const ShikokuSpecimenScene: React.FC<SceneProps> = ({ f, at }) => {
  const m = GEO.shikoku;
  const e = m.points.Matsuyama;
  const k = m.points.Kochi;
  const a1 = prog(f, 6, 20);
  const a2 = prog(f, 18, 32);
  const g = prog(f, at(1), at(1) + 16);
  return (
    <Paper>
      <svg width={1920} height={1080} viewBox={`0 0 ${m.w} ${m.h}`} style={{ position: "absolute", inset: 0 }}>
        <MapBase m={m} prefFill={{ Ehime: `rgba(201,133,18,${0.25 + 0.35 * a1})`, Kochi: `rgba(200,64,47,${0.18 + 0.3 * a2})` }} />
        <Pin x={e[0]} y={e[1]} a={a1} color={OT.amber} />
        <Pin x={k[0]} y={k[1]} a={a2} />
        <text x={e[0] - 40} y={e[1] - 50} textAnchor="end" fontFamily={OT.font} fontSize={50} fontWeight={900} fill={OT.ink} opacity={a1}>愛媛 1962年の標本</text>
        <text x={k[0] + 40} y={k[1] + 90} fontFamily={OT.font} fontSize={50} fontWeight={900} fill={OT.ink} opacity={a2}>高知 1977年の標本</text>
        <path d={`M ${e[0]} ${e[1]} Q ${(e[0] + k[0]) / 2} ${e[1] - 260} ${k[0]} ${k[1]}`} fill="none" stroke={OT.river} strokeWidth={8} strokeDasharray="1600" strokeDashoffset={1600 * (1 - g)} />
        <text x={(e[0] + k[0]) / 2} y={e[1] - 170} textAnchor="middle" fontFamily={OT.font} fontSize={52} fontWeight={900} fill={OT.river} opacity={g}>
          同じ系統？
        </text>
      </svg>
      <HypothesisLabel f={f} from={at(1)} />
      <SourceTag text="Waku et al. 2016 PLOS ONE（愛媛標本は短い配列のみ）" />
    </Paper>
  );
};

/** 冒頭：対馬写真に添える地図インセット */
export const TsushimaInset: React.FC<{ f: number }> = ({ f }) => {
  const m = GEO.asia;
  const p = m.points.Tsushima;
  const a = prog(f, 20, 34);
  return (
    <div style={{ position: "absolute", right: 90, top: 120, width: 440, height: 440, borderRadius: 12, overflow: "hidden", border: "6px solid #F3EDE1", boxShadow: "0 16px 40px rgba(0,0,0,0.45)", opacity: prog(f, 10, 22) }}>
      <svg width={440} height={440} viewBox={`${p[0] - 230} ${p[1] - 260} 460 460`}>
        <MapBase m={m} />
        <Pin x={p[0]} y={p[1]} a={a} r={8} />
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 年表・判定                                                            */
/* ------------------------------------------------------------------ */
const yearX = (y: number, y0: number, y1: number) => 200 + ((y - y0) / (y1 - y0)) * 1520;

export const LifespanScene: React.FC<SceneProps> = ({ f, at }) => {
  const y0 = 1970;
  const y1 = 1992;
  const a = (k: number) => prog(f, k, k + 14);
  const band = prog(f, at(3), at(3) + 30);
  const h = prog(f, at(5), at(5) + 16);
  return (
    <Paper>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={160} x2={1760} y1={640} y2={640} stroke={OT.ink} strokeWidth={4} />
        {Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i).map((y) => (
          <g key={y}>
            <line x1={yearX(y, y0, y1)} x2={yearX(y, y0, y1)} y1={630} y2={650} stroke={OT.ink} strokeWidth={2} />
            {y % 5 === 0 ? (
              <text x={yearX(y, y0, y1)} y={700} textAnchor="middle" fontFamily={OT.num} fontSize={36} fontWeight={700} fill={OT.inkSoft}>
                {y}
              </text>
            ) : null}
          </g>
        ))}
        {[
          [1974, 6],
          [1975, 16],
          [1979, 26],
        ].map(([y, d]) => (
          <g key={y} opacity={a(d)}>
            <circle cx={yearX(y, y0, y1)} cy={640} r={18} fill={y === 1979 ? OT.red : OT.river} />
            <text x={yearX(y, y0, y1) + (y === 1974 ? -26 : y === 1975 ? 26 : 0)} y={590} textAnchor={y === 1974 ? "end" : y === 1975 ? "start" : "middle"} fontFamily={OT.num} fontSize={44} fontWeight={900} fill={OT.ink}>
              {y}
            </text>
          </g>
        ))}
        <g opacity={band}>
          <rect x={yearX(1974, y0, y1)} y={430} width={(yearX(1984, y0, y1) - yearX(1974, y0, y1)) * band} height={70} fill={OT.river} opacity={0.5} rx={8} />
          <rect x={yearX(1984, y0, y1)} y={430} width={(yearX(1989, y0, y1) - yearX(1984, y0, y1)) * band} height={70} fill={OT.river} opacity={0.22} rx={8} />
          <text x={yearX(1974, y0, y1) + 20} y={410} fontFamily={OT.font} fontSize={44} fontWeight={800} fill={OT.river}>
            寿命 10〜15年（推定）
          </text>
        </g>
        <g opacity={h}>
          <line x1={yearX(1979, y0, y1)} x2={yearX(1979, y0, y1)} y1={662} y2={770} stroke={OT.red} strokeWidth={5} strokeDasharray="12 8" />
          <text x={yearX(1979, y0, y1)} y={830} textAnchor="middle" fontFamily={OT.font} fontSize={56} fontWeight={900} fill={OT.red}>
            1979年に複数いた可能性
          </text>
        </g>
      </svg>
      <HypothesisLabel f={f} from={at(5)} />
      <SourceTag text="吉川・谷地森・加藤 2017 哺乳類科学" />
    </Paper>
  );
};

export const VerdictTimelineScene: React.FC<SceneProps> = ({ f, at }) => {
  const s = prog(f, at(1), at(1) + 12);
  return (
    <Paper>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={200} x2={200 + 1520 * prog(f, 0, 40)} y1={560} y2={560} stroke={OT.ink} strokeWidth={5} />
        <circle cx={260} cy={560} r={20} fill={OT.river} />
        <text x={260} y={500} textAnchor="middle" fontFamily={OT.num} fontSize={54} fontWeight={900} fill={OT.ink}>1979</text>
        <text x={960} y={500} textAnchor="middle" fontFamily={OT.font} fontSize={40} fontWeight={700} fill={OT.inkSoft} opacity={prog(f, 20, 34)}>
          確かな記録のない年月
        </text>
        <g opacity={prog(f, 34, 46)}>
          <circle cx={1620} cy={560} r={20} fill={OT.red} />
          <text x={1620} y={500} textAnchor="middle" fontFamily={OT.num} fontSize={54} fontWeight={900} fill={OT.ink}>2012.8.28</text>
        </g>
        <g transform={`translate(1620 720) rotate(-8) scale(${1.6 - 0.6 * s})`} opacity={s}>
          <rect x={-200} y={-70} width={400} height={140} rx={14} fill="none" stroke={OT.red} strokeWidth={10} />
          <text x={0} y={26} textAnchor="middle" fontFamily={OT.font} fontSize={80} fontWeight={900} fill={OT.red}>絶滅</text>
        </g>
      </svg>
      <SourceTag text="環境省 報道発表 2012-08-28（第4次レッドリスト）" />
    </Paper>
  );
};

export const TwoVerdictsScene: React.FC<SceneProps> = ({ f, at }) => {
  const a1 = prog(f, 4, 18);
  const a2 = prog(f, at(2), at(2) + 16);
  const jp = GEO.japan;
  const sk = GEO.shikoku;
  const card = (a: number, who: string, label: string, color: string, x: number, map: React.ReactNode) => (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 170,
        width: 720,
        height: 640,
        opacity: a,
        transform: `translateY(${(1 - a) * 30}px)`,
        background: OT.white,
        borderRadius: 14,
        borderTop: `12px solid ${color}`,
        boxShadow: "0 14px 40px rgba(30,42,47,0.18)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 22,
      }}
    >
      {map}
      <T size={44} weight={700} color={OT.inkSoft}>{who}</T>
      <T size={label.length > 4 ? 88 : 120} weight={900} color={color}>{label}</T>
    </div>
  );
  return (
    <Paper>
      {card(
        a1,
        "国（環境省 2012年）",
        "絶滅",
        OT.red,
        180,
        <svg width={260} height={260} viewBox="80 80 840 840" style={{ borderRadius: 10 }}>
          <MapBase m={jp} />
        </svg>,
      )}
      {card(
        a2,
        "高知県（2018年）",
        "絶滅危惧Ⅰ類",
        OT.amber,
        1020,
        <svg width={300} height={260} viewBox={`0 0 ${sk.w} ${sk.h}`} preserveAspectRatio="xMidYMid slice" style={{ borderRadius: 10 }}>
          <MapBase m={sk} prefFill={{ Kochi: "#EBCFB2" }} />
        </svg>,
      )}
      <SourceTag text="環境省 2012／高知県レッドデータブック 2018 動物編　地図：Natural Earth" />
    </Paper>
  );
};

/* ------------------------------------------------------------------ */
/* DNA                                                                  */
/* ------------------------------------------------------------------ */
const BASES = ["#3A8F5C", "#C8402F", "#D99A2B", "#2E6FA8"];
const Strand: React.FC<{ x: number; y: number; seq: number[]; hi?: boolean; a: number }> = ({ x, y, seq, hi, a }) => (
  <g transform={`translate(${x} ${y})`} opacity={a}>
    {seq.map((b, i) => (
      <rect key={i} x={i * 34} y={0} width={30} height={64} rx={4} fill={BASES[b]} opacity={hi ? 1 : 0.8} />
    ))}
    {hi ? <rect x={-8} y={-8} width={seq.length * 34 + 12} height={80} rx={8} fill="none" stroke={OT.ink} strokeWidth={4} /> : null}
  </g>
);

export const DnaMatchScene: React.FC<SceneProps> = ({ f, dur }) => {
  const r = createPrng(21);
  const ref = Array.from({ length: 30 }, () => Math.floor(r() * 4));
  const sak = ref.map((b, i) => (i === 7 || i === 22 ? (b + 1) % 4 : b));
  const slide = prog(f, 10, dur * 0.45);
  const y = 200 + (1 - slide) * 0 + slide * 0;
  const match = prog(f, dur * 0.45, dur * 0.6);
  return (
    <Paper>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <text x={160} y={250} fontFamily={OT.font} fontSize={40} fontWeight={800} fill={OT.ink}>対馬の糞</text>
        <Strand x={560 + (1 - slide) * 900} y={y} seq={ref} a={prog(f, 0, 10)} hi={match > 0.5} />
        <text x={160} y={480} fontFamily={OT.font} fontSize={40} fontWeight={800} fill={OT.inkSoft}>韓国のカワウソ</text>
        <Strand x={560} y={430} seq={ref} a={1} hi={match > 0.5} />
        <text x={160} y={640} fontFamily={OT.font} fontSize={40} fontWeight={800} fill={OT.inkSoft}>サハリンのカワウソ</text>
        <Strand x={560} y={590} seq={sak} a={1} />
        <g opacity={match}>
          <text x={960} y={850} textAnchor="middle" fontFamily={OT.font} fontSize={72} fontWeight={900} fill={OT.red}>
            → ユーラシアカワウソ
          </text>
        </g>
      </svg>
      <ModelNote text="※模式図（実際の配列ではない）" />
      <SourceTag text="環境省 報道発表 2017-10-12" />
    </Paper>
  );
};

/* ------------------------------------------------------------------ */
/* 個体数・家系図（模式図）                                              */
/* ------------------------------------------------------------------ */
const OtterIcon: React.FC<{ x: number; y: number; sex: "m" | "f"; a: number; tone?: string }> = ({ x, y, sex, a, tone }) => (
  <g transform={`translate(${x} ${y}) scale(${0.8 + 0.2 * a})`} opacity={a}>
    <circle r={92} fill={tone ?? (sex === "m" ? "#D8E9EC" : "#F3DCD5")} stroke={sex === "m" ? OT.river : OT.red} strokeWidth={6} />
    <ellipse cx={0} cy={6} rx={46} ry={38} fill="#7A6250" />
    <ellipse cx={-34} cy={-26} rx={9} ry={8} fill="#6B5644" />
    <ellipse cx={34} cy={-26} rx={9} ry={8} fill="#6B5644" />
    <ellipse cx={0} cy={24} rx={22} ry={15} fill="#A38C76" />
    <circle cx={-16} cy={-2} r={5} fill="#1B1615" />
    <circle cx={16} cy={-2} r={5} fill="#1B1615" />
    <text x={0} y={150} textAnchor="middle" fontFamily={OT.font} fontSize={44} fontWeight={900} fill={sex === "m" ? OT.river : OT.red}>
      {sex === "m" ? "オス" : "メス"}
    </text>
  </g>
);

export const IndividualsScene: React.FC<SceneProps> = ({ f, at }) => {
  const k2 = at(2);
  const k4 = at(4);
  const four = prog(f, k2, k2 + 14);
  const label = f >= k4 ? "DNAの型：韓国南東部と一致" : four > 0.01 ? "2018年12月：合わせて4頭" : "2018年：少なくとも3頭";
  return (
    <Paper>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <OtterIcon x={420} y={430} sex="m" a={prog(f, 10, 22)} />
        <OtterIcon x={780} y={430} sex="m" a={prog(f, 18, 30)} />
        <OtterIcon x={1140} y={430} sex="f" a={prog(f, 26, 38)} />
        <OtterIcon x={1500} y={430} sex="f" a={four} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 740, textAlign: "center" }}>
        <T size={64} weight={900} color={f >= k4 ? OT.red : OT.ink}>{label}</T>
      </div>
      <SourceTag text="環境省 報道発表 2018-05-28／2019-06-04" />
    </Paper>
  );
};

export const KinScene: React.FC<SceneProps> = ({ f, at }) => {
  const link = prog(f, 20, 50);
  const k1 = at(1);
  const k2 = at(2);
  const label = f >= k2 ? "遺伝的多様性を失った、小さな集団の出身？" : f >= k1 ? "親子や、きょうだい？" : "遺伝子の型がよく似た2頭";
  return (
    <Paper>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <OtterIcon x={620} y={420} sex="m" a={prog(f, 4, 16)} tone="#E7D9F0" />
        <OtterIcon x={1000} y={420} sex="f" a={prog(f, 8, 20)} tone="#E7D9F0" />
        <OtterIcon x={1380} y={420} sex="m" a={prog(f, 12, 24)} />
        <path d="M 620 300 Q 810 160 1000 300" fill="none" stroke="#7B4FA0" strokeWidth={8} strokeDasharray="600" strokeDashoffset={600 * (1 - link)} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 750, textAlign: "center" }}>
        <T size={60} weight={900} color={f >= k1 ? OT.amber : OT.ink}>{label}</T>
      </div>
      <HypothesisLabel f={f} from={k1} />
      <ModelNote text="※模式図" />
      <SourceTag text="環境省 報道発表 2018-05-28" />
    </Paper>
  );
};

/* ------------------------------------------------------------------ */
/* 系統樹                                                               */
/* ------------------------------------------------------------------ */
export const PhylogenyScene: React.FC<SceneProps & { stage: 0 | 1 }> = ({ f, at, stage }) => {
  const g = stage === 0 ? (t: number) => prog(f, t, t + 24) : () => 1;
  const ax0 = 260;
  const ax1 = 1600;
  const node = 520;
  const kochiY = 330;
  const eurY = 690;
  const q = stage === 1 ? prog(f, at(2), at(2) + 14) : 0;
  const fuku = stage === 1 ? prog(f, 6, 20) : 0;
  return (
    <Paper>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <g transform="translate(0 -90)">
        <line x1={ax0} x2={ax1} y1={920} y2={920} stroke={OT.inkSoft} strokeWidth={3} />
        <text x={node} y={970} textAnchor="middle" fontFamily={OT.num} fontSize={36} fontWeight={800} fill={OT.inkSoft}>約127万年前</text>
        <text x={ax1} y={970} textAnchor="middle" fontFamily={OT.num} fontSize={36} fontWeight={800} fill={OT.inkSoft}>現在</text>
        {/* 根 */}
        <line x1={ax0} x2={ax0 + (node - ax0) * g(4)} y1={510} y2={510} stroke={OT.ink} strokeWidth={8} />
        <line x1={node} x2={node} y1={510 - (510 - kochiY) * g(20)} y2={510 + (eurY - 510) * g(20)} stroke={OT.ink} strokeWidth={8} />
        {/* 95%信頼区間 */}
        <g opacity={g(30)}>
          <rect x={node - 70} y={490} width={140} height={40} rx={6} fill={OT.amber} opacity={0.3} />
          <text x={node - 90} y={470} textAnchor="end" fontFamily={OT.font} fontSize={28} fontWeight={700} fill={OT.amber}>98万〜159万年前（95%）</text>
        </g>
        {/* 高知1977 */}
        <line x1={node} x2={node + (ax1 - 200 - node) * g(at(0) + 30)} y1={kochiY} y2={kochiY} stroke={OT.red} strokeWidth={10} />
        <text x={ax1 - 180} y={kochiY + 14} fontFamily={OT.font} fontSize={44} fontWeight={900} fill={OT.red} opacity={g(at(0) + 40)}>高知 1977年</text>
        {/* ユーラシアカワウソ群 */}
        <line x1={node} x2={node + 420 * g(at(2))} y1={eurY} y2={eurY} stroke={OT.river} strokeWidth={8} />
        {[620, 690, 760, 830].map((yy, i) => (
          <path key={yy} d={`M ${node + 420} ${eurY} L ${node + 480} ${yy} L ${ax1 - 200} ${yy}`} fill="none" stroke={OT.river} strokeWidth={5} opacity={g(at(2) + 10 + i * 4)} />
        ))}
        <text x={ax1 - 180} y={640} fontFamily={OT.font} fontSize={40} fontWeight={900} fill={OT.river} opacity={g(at(2) + 20)}>ユーラシア</text>
        <text x={ax1 - 180} y={690} fontFamily={OT.font} fontSize={40} fontWeight={900} fill={OT.river} opacity={g(at(2) + 20)}>カワウソ</text>
        <g opacity={g(at(2) + 30)}>
          <circle cx={ax1 - 260} cy={830} r={16} fill={OT.amber} />
          <text x={ax1 - 180} y={845} fontFamily={OT.font} fontSize={40} fontWeight={900} fill={OT.ink}>神奈川 1915年ごろ</text>
        </g>
        {stage === 1 ? (
          <>
            <g opacity={q}>
              <text x={ax1 - 310} y={810} textAnchor="middle" fontFamily={OT.font} fontSize={80} fontWeight={900} fill={OT.amber}>？</text>
              <text x={ax1 + 120} y={900} textAnchor="end" fontFamily={OT.font} fontSize={36} fontWeight={800} fill={OT.amber}>持ち込まれた個体の可能性</text>
            </g>
            <g opacity={fuku}>
              <rect x={130} y={750} width={700} height={100} rx={10} fill="rgba(30,42,47,0.07)" stroke="rgba(30,42,47,0.3)" strokeDasharray="10 8" strokeWidth={3} />
              <text x={480} y={813} textAnchor="middle" fontFamily={OT.font} fontSize={36} fontWeight={800} fill={OT.inkSoft}>福島の標本：DNA不足で解析できず</text>
            </g>
          </>
        ) : null}
        </g>
      </svg>
      {stage === 1 ? <HypothesisLabel f={f} from={at(2)} /> : null}
      <ModelNote text="※系統の模式図" />
      <SourceTag text="Waku et al. 2016 PLOS ONE" />
    </Paper>
  );
};

/* ------------------------------------------------------------------ */
/* まとめカード                                                          */
/* ------------------------------------------------------------------ */
export const SummaryScene: React.FC<SceneProps> = ({ f, at }) => {
  const items = [
    { k: at(1), n: "1", t: "1979年の新荘川には\n複数のカワウソがいた可能性" },
    { k: at(3), n: "2", t: "対馬のカワウソは\n韓国と同じ型の\nユーラシアカワウソ" },
    { k: at(5), n: "3", t: "ニホンカワウソが何者かは\nまだ決着していない" },
  ];
  let idx = 0;
  items.forEach((it, i) => {
    if (f >= it.k) idx = i;
  });
  const it = items[idx];
  const a = prog(f, it.k, it.k + 14);
  return (
    <Paper>
      <div style={{ position: "absolute", left: 160, top: 120 }}>
        <T size={60} weight={900}>分かったこと</T>
      </div>
      <div style={{ position: "absolute", left: 160, top: 300, width: 1600, height: 440, background: OT.white, borderRadius: 16, boxShadow: "0 14px 40px rgba(30,42,47,0.16)", display: "flex", alignItems: "center", gap: 60, padding: "0 80px", boxSizing: "border-box", opacity: a, transform: `translateX(${(1 - a) * 40}px)` }}>
        <div style={{ fontFamily: OT.num, fontSize: 170, fontWeight: 900, color: OT.river }}>{it.n}</div>
        <div style={{ flex: 1 }}>
          <T size={56} weight={900}>{it.t}</T>
        </div>
        <svg width={440} height={330} viewBox={idx === 1 ? `0 0 ${GEO.strait.w} ${GEO.strait.h}` : "0 0 440 330"} preserveAspectRatio="xMidYMid slice" style={{ flexShrink: 0, borderRadius: 12, background: OT.paper }}>
          {idx === 0 ? (
            <>
              <OtterIcon x={130} y={130} sex="m" a={1} tone="#E6EEF0" />
              <OtterIcon x={310} y={130} sex="f" a={1} tone="#F5E6E0" />
              <text x={220} y={150} textAnchor="middle" fontFamily={OT.font} fontSize={90} fontWeight={900} fill={OT.amber}>？</text>
            </>
          ) : idx === 1 ? (
            <>
              <MapBase m={GEO.strait} />
              <Pin x={GEO.strait.points.TsushimaN[0]} y={GEO.strait.points.TsushimaN[1] + 40} a={1} />
            </>
          ) : (
            <g transform="translate(40 40)">
              <path d="M 0 125 L 120 125 M 120 125 L 120 40 L 360 40 M 120 125 L 120 210 L 360 210" fill="none" stroke={OT.ink} strokeWidth={10} strokeLinecap="round" />
              <text x={300} y={150} textAnchor="middle" fontFamily={OT.font} fontSize={90} fontWeight={900} fill={OT.amber}>？</text>
            </g>
          )}
        </svg>
      </div>
      <div style={{ position: "absolute", left: 160, top: 790, display: "flex", gap: 14 }}>
        {items.map((_, i) => (
          <div key={i} style={{ width: 80, height: 10, borderRadius: 5, background: i <= idx ? OT.river : "rgba(30,42,47,0.15)" }} />
        ))}
      </div>
    </Paper>
  );
};

/* ------------------------------------------------------------------ */
/* 制作者の考察（ノート風）                                              */
/* ------------------------------------------------------------------ */
export const CreatorNote: React.FC<{
  f: number;
  lines: { at: number; text: string; red?: boolean }[];
  photo?: { src: string; caption: string; credit: string; pos?: string };
  right?: React.ReactNode;
}> = ({ f, lines, photo, right }) => {
  let idx = 0;
  lines.forEach((l, i) => {
    if (f >= l.at) idx = i;
  });
  const l = lines[idx];
  const a = prog(f, l.at, l.at + 14);
  return (
    <AbsoluteFill style={{ background: "#D9CFBC", fontFamily: OT.serif }}>
      {/* 見開きノート */}
      <div style={{ position: "absolute", left: 70, top: 60, width: 1780, height: 900, background: "#FBF7EE", borderRadius: 10, boxShadow: "0 20px 50px rgba(0,0,0,0.22)" }}>
        <div style={{ position: "absolute", left: 890, top: 0, width: 2, height: 900, background: "rgba(0,0,0,0.12)" }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 880,
            height: 900,
            backgroundImage: "repeating-linear-gradient(transparent 0 69px, rgba(31,122,140,0.22) 69px 71px)",
          }}
        />
        <div style={{ position: "absolute", left: 70, top: 40, fontFamily: OT.font, fontSize: 32, fontWeight: 800, color: OT.river, letterSpacing: 2 }}>
          制作者の考察
        </div>
        <div style={{ position: "absolute", left: 70, top: 180, width: 760, opacity: a, transform: `translateY(${(1 - a) * 16}px)` }}>
          <div style={{ fontFamily: OT.serif, fontSize: 64, fontWeight: 700, lineHeight: 1.6, color: l.red ? OT.red : OT.ink, whiteSpace: "pre-line" }}>{l.text}</div>
        </div>
        {photo ? (
          <div
            style={{
              position: "absolute",
              left: 1010,
              top: 110,
              width: 680,
              padding: "22px 22px 80px",
              background: OT.white,
              boxShadow: "0 14px 30px rgba(0,0,0,0.25)",
              transform: `rotate(${2.5 - 1 * ease(f / 200)}deg)`,
            }}
          >
            <div style={{ width: 636, height: 520, overflow: "hidden" }}>
              <Img src={staticFile(photo.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: photo.pos ?? "50% 50%", transform: `scale(${1.04 + 0.06 * ease(f / 400)})` }} />
            </div>
            <div style={{ fontFamily: OT.font, fontSize: 36, fontWeight: 800, color: OT.ink, marginTop: 16 }}>{photo.caption}</div>
            <div style={{ position: "absolute", left: 120, top: -18, width: 160, height: 40, background: "rgba(201,133,18,0.45)", transform: "rotate(-4deg)" }} />
            <div style={{ position: "absolute", right: 22, bottom: 14, fontFamily: OT.font, fontSize: 18, color: OT.inkSoft }}>{photo.credit}</div>
          </div>
        ) : null}
        {right}
      </div>
    </AbsoluteFill>
  );
};

/** 「記録なし」の年表（考察パート右ページ） */
export const NoRecordLedger: React.FC<{ f: number }> = ({ f }) => (
  <svg width={760} height={760} style={{ position: "absolute", left: 980, top: 80 }}>
    {Array.from({ length: 8 }, (_, i) => 1980 + i * 4).map((y, i) => {
      const a = prog(f, 20 + i * 18, 34 + i * 18);
      return (
        <g key={y} opacity={a}>
          <text x={40} y={80 + i * 84} fontFamily={OT.num} fontSize={42} fontWeight={800} fill={OT.ink}>
            {y}年
          </text>
          <line x1={210} x2={560} y1={66 + i * 84} y2={66 + i * 84} stroke="rgba(30,42,47,0.25)" strokeWidth={3} strokeDasharray="10 10" />
          <text x={590} y={80 + i * 84} fontFamily={OT.font} fontSize={36} fontWeight={800} fill={OT.inkSoft}>
            確認なし
          </text>
        </g>
      );
    })}
    <text x={40} y={740} fontFamily={OT.font} fontSize={30} fontWeight={700} fill={OT.inkSoft}>
      ※イメージ（年は目盛りとして表示）
    </text>
  </svg>
);

/** 系統樹の分かれ目だけ（考察パート右ページ） */
export const NodeCloseup: React.FC<{ f: number }> = ({ f }) => {
  const a = prog(f, 10, 40);
  return (
    <svg width={760} height={760} style={{ position: "absolute", left: 980, top: 80 }}>
      <line x1={60} x2={300} y1={380} y2={380} stroke={OT.ink} strokeWidth={10} />
      <line x1={300} x2={300} y1={380 - 200 * a} y2={380 + 200 * a} stroke={OT.ink} strokeWidth={10} />
      <line x1={300} x2={300 + 380 * a} y1={180} y2={180} stroke={OT.red} strokeWidth={10} />
      <line x1={300} x2={300 + 380 * a} y1={580} y2={580} stroke={OT.river} strokeWidth={10} />
      <circle cx={300} cy={380} r={22} fill={OT.amber} opacity={a} />
      <text x={330} y={400} fontFamily={OT.font} fontSize={70} fontWeight={900} fill={OT.amber} opacity={a}>
        種？　亜種？
      </text>
    </svg>
  );
};

/** 足あと（考察パート扉） */
export const PawTrail: React.FC<{ f: number }> = ({ f }) => (
  <svg width={760} height={760} style={{ position: "absolute", left: 980, top: 80 }}>
    {Array.from({ length: 6 }, (_, i) => {
      const a = prog(f, 6 + i * 10, 16 + i * 10);
      const x = 120 + i * 105;
      const y = 600 - i * 95 + (i % 2) * 60;
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${-30})`} opacity={a * 0.75}>
          <ellipse cx={0} cy={0} rx={30} ry={24} fill={OT.inkSoft} />
          {[-30, -11, 11, 30].map((dx, k) => (
            <ellipse key={k} cx={dx} cy={-34 - (k === 1 || k === 2 ? 8 : 0)} rx={10} ry={12} fill={OT.inkSoft} />
          ))}
        </g>
      );
    })}
    <text x={40} y={730} fontFamily={OT.font} fontSize={28} fontWeight={700} fill={OT.inkSoft}>※足あとのイメージ</text>
  </svg>
);

/** コメント呼びかけの吹き出し */
export const AskBubble: React.FC<{ f: number }> = ({ f }) => {
  const a = prog(f, 10, 26);
  return (
    <svg width={760} height={760} style={{ position: "absolute", left: 980, top: 80 }} opacity={a}>
      <path d="M 120 120 H 640 Q 690 120 690 170 V 470 Q 690 520 640 520 H 330 L 220 640 L 240 520 H 120 Q 70 520 70 470 V 170 Q 70 120 120 120 Z" fill={OT.white} stroke={OT.river} strokeWidth={8} />
      <text x={380} y={390} textAnchor="middle" fontFamily={OT.font} fontSize={220} fontWeight={900} fill={OT.red}>？</text>
    </svg>
  );
};
