import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { TOKENS } from "../core/tokens";
import { lerp, smoothstep } from "../core/prng";
import { TIER_COLORS } from "../kit/gamify";
import shortsTimeline from "../data/deepseaTierShortsTimeline.json";

interface LineItem {
  id: string;
  start_frame: number;
  end_frame: number;
  text: string;
}

const LINES = shortsTimeline.lines as LineItem[];
const REAL_AT = Math.max(0, LINES[2].start_frame - 30);
const PROMO_AT = LINES[3].start_frame + 15;
const MUTES = shortsTimeline.bgm_mute_windows as { start_frame: number; end_frame: number }[];

/**
 * 縦型Shorts（1080×1920 / 43.4秒）：ブロブフィッシュ「Fランク → Cランク昇格」逆転劇
 * - 本編（15分46秒）へ送客するための高テンポ縦型UI演出＋SE同期
 */
export const DeepseaTierShortsComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const active = LINES.find((l) => frame >= l.start_frame && frame <= l.end_frame);

  // Dynamic BGM volume with dramatic silence mute windows
  const isMuted = MUTES.some((w) => frame >= w.start_frame && frame <= w.end_frame);
  const bgmVol = isMuted ? 0.03 : 0.24;

  // Timeline beats from shortsTimeline:
  // 0..450: F-rank misconception (decompressed blobfish)
  // 450..900: Real 1,000m underwater Blob Sculpin + zero-energy buoyancy stats
  // 900..1300: PROMOTION F -> C stamp + CTA to full video
  // v2: beats are anchored to script lines (3rd line = real habitat, 4th line = promotion), not fixed frames
  const isRealPhase = frame >= REAL_AT;
  const isPromoted = frame >= PROMO_AT;
  const promoAnim = smoothstep(PROMO_AT, PROMO_AT + 16, frame);
  const rank = isPromoted ? "C" : "F";
  const rc = TIER_COLORS[rank];

  const zoom = lerp(1.04, 1.14, (frame % 450) / 450);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#02060E",
        fontFamily: TOKENS.typography.fontSans,
        color: "#F8FAFC",
        overflow: "hidden",
      }}
    >
      {/* Audio + Dynamic BGM + Game UI SFX */}
      <Audio src={staticFile("audio/deepsea_tier_narration_shorts.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/deepsea_tier_bgm_shorts.mp3")} volume={bgmVol} />
      <Sequence from={18} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_nerf_down.wav")} volume={0.65} />
      </Sequence>
      <Sequence from={REAL_AT} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_ui_pop.wav")} volume={0.65} />
      </Sequence>
      <Sequence from={PROMO_AT} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_buff_up.wav")} volume={0.75} />
      </Sequence>
      <Sequence from={PROMO_AT + 12} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_rank_stamp.wav")} volume={0.75} />
      </Sequence>

      {/* Top Half: Real Deep-Sea Photo */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "54%", overflow: "hidden" }}>
        <Img
          src={staticFile(isRealPhase ? "media/ds7_blobfish_2.jpg" : "media/ds7_blobfish_1.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${zoom})`,
            filter: "contrast(1.16) saturate(1.15)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(2,6,14,0.72) 0%, rgba(2,6,14,0.08) 32%, rgba(2,6,14,1) 100%)",
          }}
        />
      </div>

      {/* Top Title Header */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 48,
          right: 48,
          textAlign: "center",
          zIndex: 15,
        }}
      >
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
          深海生物 TIER格付け
        </div>
        <div
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: "#FFFFFF",
            marginTop: 14,
            textShadow: "0 6px 24px rgba(0,0,0,0.95)",
            lineHeight: 1.2,
          }}
        >
          ブロブフィッシュは
          <br />
          <span style={{ color: isPromoted ? "#22C55E" : "#FFE600" }}>
            {isPromoted ? "実は超省エネCランク！" : "本当にFランクなのか？"}
          </span>
        </div>
      </div>

      {/* Center RPG Rank Card + Promotion Animation */}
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
              {isPromoted ? "▲ RANK UP PROMOTION" : isRealPhase ? "海底での生きた姿（近縁種）" : "世間の誤解"}
            </div>
            <div style={{ fontSize: 42, fontWeight: 900, color: "#FFFFFF", marginTop: 4 }}>ブロブフィッシュ</div>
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
              transform: isPromoted ? `scale(${1 + (1 - promoAnim) * 0.35})` : "scale(1)",
            }}
          >
            <span style={{ fontSize: 20, fontWeight: 900, color: "#FFFFFF" }}>TIER</span>
            <span style={{ fontSize: 78, fontWeight: 900, color: rc.text, lineHeight: 0.9 }}>{rank}</span>
          </div>
        </div>

        {/* 3 Compact Stat Bars (Aligned with v2 4-Axis Scores: 省エネ88 / 環境耐性82) */}
        {[
          { label: "省エネ効率", val: isRealPhase ? 88 : 15, color: "#22C55E" },
          { label: "環境耐性", val: isRealPhase ? 82 : 10, color: "#38BDF8" },
          { label: "陸上見た目", val: 5, color: "#FF3B30" },
        ].map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 155, fontSize: 26, fontWeight: 900, color: "#E2E8F0" }}>{s.label}</span>
            <div style={{ flex: 1, height: 24, background: "rgba(30,41,59,0.95)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${s.val}%`, height: "100%", background: s.color, borderRadius: 8 }} />
            </div>
            <span style={{ width: 58, textAlign: "right", fontSize: 28, fontWeight: 900, color: s.color }}>{s.val}</span>
          </div>
        ))}

        {isPromoted && (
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
            ▼ 本編で深海サーバー9種＋別枠をTier表で完全格付け！
          </div>
        )}
      </div>

      {/* Bottom Large Vertical Subtitle Bar */}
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
