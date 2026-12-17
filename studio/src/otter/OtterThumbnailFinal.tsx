import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { TOKENS } from "../core/tokens";
import { createPrng } from "../core/prng";
import { DoubleStrokeSpan } from "../kit/common/ChannelThumbnailV2";

/**
 * ニホンカワウソ回 最終サムネイル（チャンネル共通型 ChannelThumbnailV2 の見た目を踏襲）
 * kota指定：種名注記・矢印なし、文言「なぜニホンカワウソは絶滅したのか」
 * 既存コンポーネントは変更せず、右上バッジ・リング・矢印を持たない版をここで描く
 * 写真：OT_P03（CC BY-SA 3.0）を左右反転・トリミング・色調整
 */
const stroke = (w: number): React.CSSProperties => ({
  fontWeight: 900,
  WebkitTextStroke: `${w}px #000000`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 28px rgba(0,0,0,0.98)",
});

export const OtterThumbnailFinal: React.FC = () => {
  const rand = createPrng(7070);
  const motes = Array.from({ length: 42 }, () => ({ x: rand() * 1920, y: rand() * 1080, r: 1.8 + rand() * 4.4, o: 0.16 + rand() * 0.42 }));
  return (
    <AbsoluteFill style={{ backgroundColor: "#02060D", fontFamily: TOKENS.typography.fontSans, overflow: "hidden" }}>
      <Img
        src={staticFile("media/otter/ot_p03.jpg")}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "50% 45%",
          transform: "translate(-120px, -150px) scaleX(-1) scale(1.55)",
          filter: "contrast(1.18) saturate(1.22) brightness(1.1)",
        }}
      />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
        <defs>
          <radialGradient id="otRim" cx="69%" cy="52%" r="46%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#02060D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#otRim)" />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(96deg, rgba(2,6,13,0.94) 0%, rgba(2,6,13,0.80) 40%, rgba(2,6,13,0.22) 62%, rgba(2,6,13,0) 76%)",
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {motes.map((m, i) => (
          <circle key={i} cx={m.x} cy={m.y} r={m.r} fill="#BAE6FD" opacity={m.o} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 64, bottom: 84, display: "flex", flexDirection: "column", gap: 34, alignItems: "flex-start" }}>
        <div
          style={{
            display: "inline-flex",
            background: "linear-gradient(90deg, #14919B 0%, #0B5F66 100%)",
            border: "3px solid #A7E3E8",
            borderRadius: 14,
            padding: "14px 34px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.88), 0 0 26px #14919B70",
          }}
        >
          <span style={{ fontSize: 46, fontWeight: 900, color: "#FFFFFF", letterSpacing: "0.08em", textShadow: "0 3px 8px rgba(0,0,0,0.7)" }}>
            最後の記録は1979年
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ lineHeight: 1.05, whiteSpace: "nowrap" }}>
            <span style={{ ...stroke(16), fontSize: 124, color: "#FFFFFF" }}>なぜ</span>
            <span style={{ ...stroke(18), fontSize: 150, color: "#FFE600" }}>ニホンカワウソは</span>
          </div>
          <div style={{ lineHeight: 1.02, whiteSpace: "nowrap", display: "flex", alignItems: "baseline" }}>
            <DoubleStrokeSpan text="絶滅したのか" fill="#FF1E1E" fontSize={200} innerStroke="#FFFFFF" innerWidth={12} outerWidth={28} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
