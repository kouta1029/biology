import React from "react";
import { AbsoluteFill, Loop, OffthreadVideo, staticFile } from "remotion";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";

export interface CompareCell {
  label: string; // 例: "ヒグマ"
  videoSrc: string;
  credit: string;
  videoLoopFrames?: number;
  /** 映像の見せ方（左右反転など）。同じ素材の再使用で同じ画に見えないようにする */
  videoTransform?: string;
  /** 比べる数値（例: BFQ 99.3）。value があるとセルの下に横棒を出す */
  value?: number;
  valueText?: string; // 例: "BFQ 99.3"
  /** 主役のセルを強調 */
  highlight?: boolean;
  appearFrame?: number;
  colorGrade?: string;
}

export interface MultiVideoCompareProps {
  frame: number;
  title: string;
  /** 2〜4セル。枠の中で全セルの実映像を同時に再生する */
  cells: CompareCell[];
  /** 横棒の最大値（既定はセルの最大値） */
  maxValue?: number;
  /** 画面左下の定位置に出す出典 */
  source?: string;
  /** 1行の補足（例: "体重あたりの咬合力。数字が大きいほど体格の割に強い"） */
  caption?: string;
}

/**
 * MultiVideoCompare: 比較画面でも実映像を止めない（方針 v2.0 §7）。
 * 2〜4種の実映像を枠の中で同時再生し、必要なら下に数値の横棒を重ねる。
 */
export const MultiVideoCompare: React.FC<MultiVideoCompareProps> = ({ frame, title, cells, maxValue, source, caption }) => {
  const max = maxValue ?? Math.max(1, ...cells.map((c) => c.value ?? 0));
  const titleIn = smoothstep(0, 12, frame);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#040814",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
        padding: "40px 48px 240px 48px",
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      <div style={{ opacity: titleIn, transform: `translateY(${lerp(10, 0, titleIn)}px)` }}>
        <div style={{ fontSize: 40, fontWeight: 900 }}>{title}</div>
        {caption && <div style={{ fontSize: 18, fontWeight: 700, color: "#BAE6FD", marginTop: 4 }}>{caption}</div>}
      </div>
      <div style={{ flex: 1, display: "flex", gap: 18, minHeight: 0 }}>
        {cells.map((c, i) => {
          const a = c.appearFrame ?? 6 + i * 8;
          const op = smoothstep(a, a + 12, frame);
          const grow = smoothstep(a + 10, a + 34, frame);
          return (
            <div
              key={i}
              style={{
                flex: 1,
                opacity: op,
                transform: `scale(${0.95 + 0.05 * op})`,
                position: "relative",
                borderRadius: 16,
                overflow: "hidden",
                border: c.highlight ? "3px solid #FFE600" : "1.5px solid rgba(148,163,184,0.35)",
                boxShadow: c.highlight ? "0 0 26px rgba(255,230,0,0.45)" : "0 10px 26px rgba(0,0,0,0.6)",
                backgroundColor: "#02060E",
              }}
            >
              <Loop durationInFrames={c.videoLoopFrames ?? 330} layout="none">
                <OffthreadVideo
                  src={staticFile(c.videoSrc)}
                  muted
                  style={{ width: "100%", height: "100%", objectFit: "cover", filter: c.colorGrade ?? "contrast(1.08) saturate(1.08)", transform: c.videoTransform }}
                />
              </Loop>
              <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(2,6,14,0) 45%, rgba(2,6,14,0.85) 100%)" }} />
              <div style={{ position: "absolute", left: 16, right: 16, bottom: 14 }}>
                <div style={{ fontSize: 28, fontWeight: 900, color: c.highlight ? "#FFE600" : "#FFFFFF" }}>{c.label}</div>
                {c.value !== undefined && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ height: 14, borderRadius: 7, background: "rgba(148,163,184,0.25)", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${(c.value / max) * 100 * grow}%`,
                          height: "100%",
                          borderRadius: 7,
                          background: c.highlight ? "#FFE600" : "#38BDF8",
                        }}
                      />
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4 }}>{c.valueText ?? c.value}</div>
                  </div>
                )}
                <div style={{ fontSize: 20, fontWeight: 600, color: "rgba(226,232,240,0.85)", marginTop: 4 }}>{c.credit}</div>
              </div>
            </div>
          );
        })}
      </div>
      {source && (
        <div style={{ position: "absolute", left: 48, bottom: 204, fontSize: 20, fontWeight: 700, color: "rgba(226,232,240,0.88)" }}>
          {source}
        </div>
      )}
    </AbsoluteFill>
  );
};
