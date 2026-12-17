import React from "react";
import { AbsoluteFill, Audio, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { TOKENS } from "../core/tokens";
import { smoothstep } from "../core/prng";
import { TIER_COLORS } from "../kit/gamify";
import shortsTimeline from "../data/carnivoreTierShortsTimeline.json";

interface LineItem {
  id: string;
  start_frame: number;
  end_frame: number;
  text: string;
}

const LINES = shortsTimeline.lines as LineItem[];
const WILDDOG_AT = Math.max(0, LINES[1].start_frame - 10);
const RANK_AT = LINES[3].start_frame + 10;
const MUTES = shortsTimeline.bgm_mute_windows as { start_frame: number; end_frame: number }[];

/**
 * 第8作 縦型Shorts（1080×1920 / 41.5秒）：チーター vs リカオン「狩猟成功率の衝撃」
 * - 上半分に本物の実映像（チーター → リカオン群れ）を常時ループ再生！
 */
export const CarnivoreTierShortsComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const active = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);
  const isMuted = MUTES.some((w) => frame >= w.start_frame && frame <= w.end_frame);
  const bgmVol = isMuted ? 0.03 : 0.24;

  const isWildDog = frame >= WILDDOG_AT;
  const isRankReveal = frame >= RANK_AT;
  const stampAnim = smoothstep(RANK_AT, RANK_AT + 16, frame);
  const rank = isWildDog ? "C" : "D";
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
      <Audio src={staticFile("audio/carnivore_tier_narration_shorts.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/carnivore_tier_bgm_shorts.mp3")} volume={bgmVol} />
      <Sequence from={WILDDOG_AT} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_buff_up.wav")} volume={0.72} />
      </Sequence>
      <Sequence from={RANK_AT} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_rank_stamp.wav")} volume={0.75} />
      </Sequence>

      {/* Top Half: Real Looping Wildlife Video! */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "54%", overflow: "hidden" }}>
        {!isWildDog ? (
          <Loop durationInFrames={300} layout="none">
            <OffthreadVideo
              src={staticFile("media/c8_cheetah_2.mp4")}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover", filter: "contrast(1.14) saturate(1.14)" }}
            />
          </Loop>
        ) : (
          <Loop durationInFrames={330} layout="none">
            <OffthreadVideo
              src={staticFile("media/c8_wilddog_1.mp4")}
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

      {/* Top Title Header */}
      <div style={{ position: "absolute", top: 92, left: 48, right: 48, textAlign: "center", zIndex: 15 }}>
        <div
          style={{
            display: "inline-block",
            background: "rgba(3, 8, 18, 0.9)",
            border: "2.5px solid #38BDF8",
            borderRadius: 999,
            padding: "8px 28px",
            fontSize: 28,
            fontWeight: 900,
            color: "#7DD3FC",
            letterSpacing: "0.1em",
          }}
        >
          陸上肉食獣 TIER格付け
        </div>
        <div
          style={{
            fontSize: 54,
            fontWeight: 900,
            color: "#FFFFFF",
            marginTop: 14,
            textShadow: "0 6px 24px rgba(0,0,0,0.95)",
            lineHeight: 1.2,
          }}
        >
          狩りが本当にうまいのは
          <br />
          <span style={{ color: isWildDog ? "#22C55E" : "#FFE600" }}>
            {isWildDog ? "成功率60〜85%のリカオン！" : "時速100kmチーターか？"}
          </span>
        </div>
      </div>

      {/* Center RPG Card */}
      <div
        style={{
          position: "absolute",
          top: "49%",
          left: 52,
          right: 52,
          background: "rgba(7, 13, 26, 0.94)",
          border: `4px solid ${rc.border}`,
          borderRadius: 24,
          padding: "28px 32px",
          boxShadow: `0 20px 50px rgba(0,0,0,0.9), 0 0 42px ${rc.glow}`,
          display: "flex",
          flexDirection: "column",
          gap: 18,
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 900, color: "#94A3B8", letterSpacing: "0.12em" }}>
              {isWildDog ? "リレー戦術・最強チーム狩猟" : "加速全振り・ガラスキャノン"}
            </div>
            <div style={{ fontSize: 44, fontWeight: 900, color: "#FFFFFF", marginTop: 4 }}>
              {isWildDog ? "リカオン" : "チーター"}
            </div>
          </div>
          <div
            style={{
              width: 130,
              height: 130,
              borderRadius: 20,
              background: rc.bg,
              border: `5px solid ${rc.border}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              transform: isRankReveal ? `scale(${1 + (1 - stampAnim) * 0.35})` : "scale(1)",
            }}
          >
            <span style={{ fontSize: 20, fontWeight: 900, color: "#FFFFFF" }}>TIER</span>
            <span style={{ fontSize: 78, fontWeight: 900, color: rc.text, lineHeight: 0.9 }}>{rank}</span>
          </div>
        </div>

        {[
          { label: "狩猟効率", val: isWildDog ? 94 : 58, color: "#22C55E" },
          { label: "身体スペック", val: isWildDog ? 46 : 54, color: "#38BDF8" },
          { label: "防衛・連携", val: isWildDog ? 64 : 26, color: "#FACC15" },
        ].map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 170, fontSize: 26, fontWeight: 900, color: "#E2E8F0" }}>{s.label}</span>
            <div style={{ flex: 1, height: 24, background: "rgba(30,41,59,0.95)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${s.val}%`, height: "100%", background: s.color, borderRadius: 8 }} />
            </div>
            <span style={{ width: 58, textAlign: "right", fontSize: 28, fontWeight: 900, color: s.color }}>{s.val}</span>
          </div>
        ))}

        {isRankReveal && (
          <div
            style={{
              textAlign: "center",
              background: "linear-gradient(90deg, #15803D 0%, #22C55E 100%)",
              borderRadius: 12,
              padding: "12px 20px",
              fontSize: 30,
              fontWeight: 900,
              color: "#020617",
            }}
          >
            ▼ 本編でライオン・トラ・オオカミ全9種を完全格付け！
          </div>
        )}
      </div>

      {/* Bottom Subtitle Bar */}
      {active && (
        <div
          style={{
            position: "absolute",
            left: 44,
            right: 44,
            bottom: 180,
            background: "rgba(3, 7, 16, 0.92)",
            border: "2px solid rgba(148,163,184,0.35)",
            borderRadius: 16,
            padding: "20px 26px",
            fontSize: 38,
            fontWeight: 900,
            color: "#FFFFFF",
            lineHeight: 1.42,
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
