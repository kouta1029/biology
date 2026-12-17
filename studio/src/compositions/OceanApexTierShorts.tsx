import React from "react";
import { AbsoluteFill, Audio, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { TOKENS } from "../core/tokens";
import { smoothstep } from "../core/prng";
import { TIER_COLORS } from "../kit/gamify";
import shortsTimeline from "../data/oceanApexTierShortsTimeline.json";

interface LineItem {
  id: string;
  start_frame: number;
  end_frame: number;
  text: string;
  rich_text?: string;
}

const LINES = shortsTimeline.lines as LineItem[];
const ORCA_AT = Math.max(0, LINES[2].start_frame - 8);
const RANK_AT = LINES[3].start_frame + 10;
const MUTES = shortsTimeline.bgm_mute_windows as { start_frame: number; end_frame: number }[];

/**
 * 第9作 縦型Shorts（1080×1920 / 37.0秒）：なぜホホジロザメはSではなくAランクなのか？
 * - 上半分に本物の海洋実映像（ホホジロザメ → シャチ）を常時シームレスループ再生！
 */
export const OceanApexTierShortsComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const active = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);
  const isMuted = MUTES.some((w) => frame >= w.start_frame && frame <= w.end_frame);
  const bgmVol = isMuted ? 0.03 : 0.24;

  const isOrca = frame >= ORCA_AT;
  const isRankReveal = frame >= RANK_AT;
  const stampAnim = smoothstep(RANK_AT, RANK_AT + 16, frame);
  const rank = isOrca ? "S" : "A";
  const rc = TIER_COLORS[rank];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#02060E",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
        overflow: "hidden",
      }}
    >
      <Audio src={staticFile("audio/ocean_apex_tier_narration_shorts.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/ocean_apex_tier_bgm_shorts.mp3")} volume={bgmVol} />
      <Sequence from={ORCA_AT} durationInFrames={36}>
        <Audio src={staticFile("audio/sfx_bass_drop.wav")} volume={0.82} />
      </Sequence>
      <Sequence from={RANK_AT} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_rank_stamp.wav")} volume={0.75} />
      </Sequence>

      {/* Top Half: Real Looping Ocean Wildlife Video (Great White -> Sapphire Graded Wild Orca!) */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "48%", overflow: "hidden" }}>
        {!isOrca ? (
          <Loop durationInFrames={330} layout="none">
            <OffthreadVideo
              src={staticFile("media/o9_greatwhite_2.mp4")}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover", filter: "contrast(1.14) saturate(1.14)" }}
            />
          </Loop>
        ) : (
          <Loop durationInFrames={330} layout="none">
            <OffthreadVideo
              src={staticFile("media/o9_orca_2.mp4")}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover", filter: "contrast(1.14) saturate(1.14)" }}
            />
          </Loop>
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(2,6,14,0.72) 0%, rgba(2,6,14,0.08) 32%, rgba(2,6,14,1) 100%)",
          }}
        />
      </div>

      {/* Top Title Header (Inside Shorts top safe band) */}
      <div style={{ position: "absolute", top: 110, left: 48, right: 48, textAlign: "center", zIndex: 15 }}>
        <div
          style={{
            display: "inline-block",
            background: "rgba(3, 8, 18, 0.9)",
            border: "2.5px solid #38BDF8",
            borderRadius: 999,
            padding: "7px 26px",
            fontSize: 26,
            fontWeight: 900,
            color: "#7DD3FC",
            letterSpacing: "0.1em",
          }}
        >
          海の頂点捕食者 TIER格付け
        </div>
        <div
          style={{
            fontSize: 50,
            fontWeight: 900,
            color: "#FFFFFF",
            marginTop: 12,
            textShadow: "0 6px 24px rgba(0,0,0,0.95)",
            lineHeight: 1.2,
          }}
        >
          なぜホホジロザメは
          <br />
          <span style={{ color: isOrca ? "#FFE600" : "#FB923C" }}>
            {isOrca ? "単独Sのシャチに勝てない？" : "「S」ではなくA止まり？"}
          </span>
        </div>
      </div>

      {/* Center RPG Card (15%+ right margin clear of YouTube Shorts Like/Comment icons) */}
      <div
        style={{
          position: "absolute",
          top: "42%",
          left: 44,
          right: 172,
          background: "rgba(7, 13, 26, 0.94)",
          border: `4px solid ${rc.border}`,
          borderRadius: 22,
          padding: "22px 26px",
          boxShadow: `0 20px 50px rgba(0,0,0,0.9), 0 0 42px ${rc.glow}`,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 108,
              height: 108,
              borderRadius: 18,
              background: rc.bg,
              border: `4px solid ${rc.border}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              transform: isRankReveal ? `scale(${1 + (1 - stampAnim) * 0.3})` : "scale(1)",
            }}
          >
            <span style={{ fontSize: 18, fontWeight: 900, color: "#FFFFFF" }}>TIER</span>
            <span style={{ fontSize: 64, fontWeight: 900, color: rc.text, lineHeight: 0.9 }}>{rank}</span>
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#94A3B8", letterSpacing: "0.06em" }}>
              {isOrca ? "文化伝承・組織戦術の絶対王者" : "素点85.5（S級）→ 単独弱点 −1段"}
            </div>
            <div style={{ fontSize: 40, fontWeight: 900, color: "#FFFFFF", marginTop: 4 }}>
              {isOrca ? "シャチ（単独S）" : "ホホジロザメ"}
            </div>
          </div>
        </div>

        {[
          { label: "狩猟戦術", val: isOrca ? 96 : 90, color: "#38BDF8" },
          { label: "遊泳機動", val: isOrca ? 94 : 88, color: "#22C55E" },
          { label: "知能・連携", val: isOrca ? 98 : 72, color: "#FFE600" },
        ].map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ width: 185, fontSize: 23, fontWeight: 900, color: "#E2E8F0" }}>{s.label}</span>
            <div style={{ flex: 1, height: 22, background: "rgba(30,41,59,0.95)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${s.val}%`, height: "100%", background: s.color, borderRadius: 8 }} />
            </div>
            <span style={{ width: 52, textAlign: "right", fontSize: 25, fontWeight: 900, color: s.color }}>{s.val}</span>
          </div>
        ))}

        {isRankReveal && (
          <div
            style={{
              textAlign: "center",
              background: "linear-gradient(90deg, #B45309 0%, #F5D061 100%)",
              borderRadius: 12,
              padding: "10px 16px",
              fontSize: 25,
              fontWeight: 900,
              color: "#020617",
            }}
          >
            ▼ 本編で海洋全9種＋史上最大レイドボスを完全格付け！
          </div>
        )}
      </div>

      {/* Subtitle Bar (Safe Band y ≈ 66%-75%, strictly clear of bottom Shorts caption & Related Video pill) */}
      {active && (
        <div
          style={{
            position: "absolute",
            left: 44,
            right: 172,
            top: "66.5%",
            background: "rgba(3, 7, 16, 0.94)",
            border: "2px solid rgba(148,163,184,0.4)",
            borderRadius: 16,
            padding: "16px 22px",
            fontSize: 33,
            fontWeight: 900,
            color: "#FFFFFF",
            lineHeight: 1.4,
            textAlign: "center",
            zIndex: 35,
          }}
        >
          {active.text}
        </div>
      )}
    </AbsoluteFill>
  );
};
