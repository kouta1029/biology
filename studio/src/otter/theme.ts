/**
 * ニホンカワウソ回（otter）ローカル定数。tokens.ts は変更しない。
 * 文字ルール: 本文36px以上・見出し56px以上・字幕1行25字まで・同時表示の文字要素は原則3つまで・要点カードは1枚ずつ。
 * ルック: 明るい「フィールドノート」（生成り色の方眼紙＋墨色＋川の青緑＋朱）。
 */
export const OT = {
  paper: "#F3EDE1",
  paperDeep: "#E7DECB",
  grid: "rgba(31, 122, 140, 0.10)",
  ink: "#1E2A2F",
  inkSoft: "#4C5A60",
  river: "#1F7A8C",
  riverSoft: "#A9D3DA",
  sea: "#D6E8EA",
  land: "#E3D8BF",
  landEdge: "#9C8F74",
  red: "#C8402F",
  amber: "#C98512",
  white: "#FFFFFF",
  font: '"Noto Sans JP", "Yu Gothic UI", "Meiryo", sans-serif',
  serif: '"Noto Serif JP", "Yu Mincho", serif',
  num: '"Noto Sans JP", "Yu Gothic UI", sans-serif',
  body: 40,
  head: 64,
  note: 26,
} as const;

export const ease = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

export const prog = (f: number, a: number, b: number) => ease((f - a) / Math.max(1, b - a));
