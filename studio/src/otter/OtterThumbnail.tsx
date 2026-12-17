import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { OT } from "./theme";

/**
 * サムネ案A「フィールドノート型」（新構図。ChannelThumbnailV2は使わない）
 * 文字要素は3つ：①「111件の目撃」 ②「最後の1匹じゃない？」 ③写真の種名注記
 */
export const OtterThumbnail: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "#F1E8D2",
      backgroundImage:
        "linear-gradient(rgba(31,122,140,0.16) 2px, transparent 2px), linear-gradient(90deg, rgba(31,122,140,0.16) 2px, transparent 2px)",
      backgroundSize: "64px 64px",
      fontFamily: OT.font,
      overflow: "hidden",
    }}
  >
    {/* 右：テープで貼った写真 */}
    <div
      style={{
        position: "absolute",
        right: 70,
        top: 110,
        width: 820,
        padding: "26px 26px 70px",
        background: "#FFFFFF",
        transform: "rotate(4deg)",
        boxShadow: "0 24px 50px rgba(0,0,0,0.35)",
      }}
    >
      <div style={{ width: 768, height: 640, overflow: "hidden" }}>
        <Img src={staticFile("media/otter/ot_p03.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "42% 50%", transform: "scale(1.25)" }} />
      </div>
      <div style={{ position: "absolute", left: 30, bottom: 16, fontSize: 30, fontWeight: 700, color: "#4C5A60" }}>※写真はユーラシアカワウソ</div>
      <div style={{ position: "absolute", left: 60, top: -26, width: 220, height: 56, background: "rgba(201,133,18,0.55)", transform: "rotate(-6deg)" }} />
      <div style={{ position: "absolute", right: 50, top: -22, width: 200, height: 56, background: "rgba(201,133,18,0.55)", transform: "rotate(5deg)" }} />
    </div>
    {/* 左：数字 */}
    <div
      style={{
        position: "absolute",
        left: 60,
        top: 40,
        fontFamily: OT.num,
        fontSize: 430,
        fontWeight: 900,
        color: "#1E2A2F",
        letterSpacing: -20,
        lineHeight: 1,
        transform: "rotate(-4deg)",
        display: "flex",
        alignItems: "flex-end",
      }}
    >
      111
      <span style={{ fontFamily: OT.font, fontSize: 100, letterSpacing: 0, lineHeight: 1.05, marginLeft: 28, marginBottom: 40, whiteSpace: "pre-line" }}>{"件の\n目撃"}</span>
    </div>
    <div style={{ position: "absolute", left: 80, top: 560, width: 900, height: 20, background: "rgba(200,64,47,0.75)", transform: "rotate(-3deg)" }} />
    <div style={{ position: "absolute", left: 80, top: 620, fontSize: 150, fontWeight: 900, color: "#1E2A2F", lineHeight: 1.12 }}>
      最後の1匹
      <br />
      <span style={{ color: "#C8402F" }}>じゃない？</span>
    </div>
  </AbsoluteFill>
);
