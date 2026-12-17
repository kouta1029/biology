import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Img, Loop, OffthreadVideo, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";
import { AnimatedModel, useGlbAsset } from "../models/AnimatedModel";

const DARK_BG = "radial-gradient(circle at 50% 42%, #0D1929 0%, #04070E 80%)";

const SectionHeader: React.FC<{
  kicker: string;
  title: string;
  accent: string;
  frame: number;
}> = ({ kicker, title, accent, frame }) => {
  const p = smoothstep(0, 18, frame);
  return (
    <div
      style={{
        position: "absolute",
        left: TOKENS.video.safeMarginX,
        top: TOKENS.video.safeMarginY,
        opacity: p,
        transform: `translateY(${(1 - p) * 10}px)`,
        fontFamily: TOKENS.typography.fontSans,
        color: TOKENS.colors.textPrimary,
        zIndex: 10,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          fontSize: 15,
          fontWeight: 700,
          letterSpacing: "0.18em",
          color: accent,
          marginBottom: 8,
        }}
      >
        <span
          style={{
            width: 24,
            height: 2,
            background: accent,
            display: "inline-block",
          }}
        />
        {kicker}
      </div>
      <div
        style={{
          fontSize: 42,
          fontWeight: 800,
          letterSpacing: "0.03em",
          textShadow: "0 4px 24px rgba(0,0,0,0.85)",
        }}
      >
        {title}
      </div>
    </div>
  );
};

/**
 * CH01 Shot 1 (V01_L01: 0–604f / 0.0s–20.1s)
 * - 0–315f (0.0–10.5s): 黄金カエルの迫力ズーム
 * - 315f (10.5s): 「……ところが、この最強クラスの猛毒カエルを動物園で育てると…」の瞬間にフック点灯！
 */
export const VenomColdOpenScene: React.FC<{
  frame: number;
  durationInFrames: number;
}> = ({ frame, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  const scale = lerp(1.02, 1.13, progress);
  const hookP = smoothstep(310, 338, frame); // 10.3s〜11.2s: 「ところが…」と完全同期
  const bezierPunch = smoothstep(425, 450, frame); // 14.2s: 「無毒のカエル」強調

  return (
    <AbsoluteFill style={{ backgroundColor: "#03060C", overflow: "hidden" }}>
      <Img
        src={staticFile("media/venom_frog_storm.jpg")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale})`,
          filter: `contrast(1.08) brightness(${lerp(0.96, 0.84, hookP)})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(2,5,11,0.90) 0%, rgba(2,5,11,0.48) 46%, rgba(2,5,11,0.16) 100%)",
        }}
      />
      <SectionHeader
        kicker="CHAPTER 01 • MYSTERY OPENING"
        title="体長5cmの黄金カエルに隠された謎"
        accent="#FACC15"
        frame={frame}
      />

      {/* Exact beat sync: 「……ところが、動物園で育てると」 */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: 300,
          opacity: hookP,
          transform: `translateY(${(1 - hookP) * 18}px)`,
          fontFamily: TOKENS.typography.fontSerif,
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: "rgba(225, 29, 72, 0.88)",
            borderLeft: "5px solid #FACC15",
            padding: "7px 20px",
            fontSize: 23,
            fontWeight: 800,
            fontFamily: TOKENS.typography.fontSans,
            color: "#FEF08A",
            letterSpacing: "0.08em",
            marginBottom: 16,
          }}
        >
          ところが……
        </div>
        <div
          style={{
            fontSize: 68,
            fontWeight: 900,
            color: "#F8FAFC",
            lineHeight: 1.24,
            textShadow: "0 8px 32px rgba(0,0,0,0.95)",
          }}
        >
          動物園で育てると
          <br />
          <span
            style={{
              color: "#00E5FF",
              opacity: 0.45 + 0.55 * bezierPunch,
              textShadow: `0 0 ${18 + 26 * bezierPunch}px rgba(0,229,255,0.85)`,
            }}
          >
            「無毒」
          </span>
          に変わる
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH01 Shot 2 (V01_L02: 604–983f / 20.1s–32.8s)
 * 「いったい、なぜでしょうか。鋭い牙も巨大な体も持たないのに…」の問いかけ＋3種集合ビジュアル
 */
export const VenomMysteryQuestionScene: React.FC<{
  frame: number;
  durationInFrames: number;
}> = ({ frame, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  const qP = smoothstep(8, 30, frame);
  const subP = smoothstep(95, 125, frame); // 「鋭い牙も巨大な体も持たないのに…」

  return (
    <AbsoluteFill style={{ backgroundColor: "#02050A", overflow: "hidden" }}>
      <Img
        src={staticFile("media/venom_thumb_bg.jpg")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${lerp(1.03, 1.12, progress)})`,
          filter: "contrast(1.08) brightness(0.90)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(2,5,11,0.94) 0%, rgba(2,5,11,0.68) 44%, rgba(2,5,11,0.12) 100%)",
        }}
      />
      <SectionHeader
        kicker="CHAPTER 01 • THE PARADOX"
        title="小さな弱者が隠し持つ「化学兵器」"
        accent="#00E5FF"
        frame={frame}
      />

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: 320,
          maxWidth: 760,
          fontFamily: TOKENS.typography.fontSerif,
          color: "#F8FAFC",
        }}
      >
        <div
          style={{
            fontSize: 66,
            fontWeight: 900,
            opacity: qP,
            transform: `translateY(${(1 - qP) * 14}px)`,
            textShadow: "0 8px 32px rgba(0,0,0,0.95)",
          }}
        >
          いったい、なぜ？
        </div>
        <div
          style={{
            marginTop: 28,
            fontFamily: TOKENS.typography.fontSans,
            fontSize: 28,
            fontWeight: 700,
            color: "#CBD5E1",
            lineHeight: 1.6,
            opacity: subP,
            transform: `translateY(${(1 - subP) * 12}px)`,
            borderLeft: "4px solid #00E5FF",
            paddingLeft: 22,
          }}
        >
          鋭い牙も、巨大な体も持たないのに、
          <br />
          大型の哺乳類すら麻痺させる猛毒の正体とは。
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH01 Shot 3 (V01_L03: 983–1377f / 32.8s–45.9s)
 * 「人間の足元に並べてみると、ヤドクガエルも(+55f)、ヒョウモンダコも(+95f)、イモガイも(+135f)…」
 * 名前が呼ばれる瞬間に各カードが順番に点灯！
 */
export const VenomTrioScaleScene: React.FC<{
  frame: number;
  durationInFrames: number;
}> = ({ frame, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  const cards = [
    {
      name: "モウドクフキヤガエル",
      size: "約 5 cm",
      tag: "皮膚毒（BTX）",
      color: "#FACC15",
      img: "media/ref_poison_dart_frog.jpg",
      delay: 48, // 「ヤドクガエルも」に同期
    },
    {
      name: "ヒョウモンダコ",
      size: "約 10 cm",
      tag: "唾液腺毒（TTX）",
      color: "#00E5FF",
      img: "media/ref_blue_ringed_octopus.jpg",
      delay: 92, // 「ヒョウモンダコも」に同期
    },
    {
      name: "アンボイナガイ",
      size: "約 12 cm",
      tag: "毒の銛（コノトキシン）",
      color: "#FB7185",
      img: "media/ref_cone_snail.jpg",
      delay: 136, // 「イモガイも」に同期
    },
  ];

  return (
    <AbsoluteFill style={{ background: DARK_BG, overflow: "hidden" }}>
      <Img
        src={staticFile("media/venom_thumb_bg.jpg")}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.2,
          transform: `scale(${lerp(1.04, 1.1, progress)})`,
        }}
      />
      <SectionHeader
        kicker="CHAPTER 01 • SCALE PARADOX"
        title="手のひらに収まる「極小の猛毒生物」"
        accent="#00E5FF"
        frame={frame}
      />

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: TOKENS.video.safeMarginX,
          top: 220,
          display: "flex",
          gap: 32,
          justifyContent: "space-between",
          fontFamily: TOKENS.typography.fontSans,
        }}
      >
        {cards.map((c) => {
          const p = smoothstep(c.delay, c.delay + 20, frame);
          return (
            <div
              key={c.name}
              style={{
                flex: 1,
                opacity: p,
                transform: `translateY(${(1 - p) * 26}px) scale(${0.96 + 0.04 * p})`,
                background: "rgba(9, 16, 28, 0.90)",
                border: `1px solid ${c.color}66`,
                borderTop: `4px solid ${c.color}`,
                borderRadius: 14,
                overflow: "hidden",
                boxShadow: `0 20px 50px rgba(0,0,0,0.55), 0 0 24px ${c.color}22`,
              }}
            >
              <div
                style={{
                  height: 295,
                  background: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 18,
                }}
              >
                <Img
                  src={staticFile(c.img)}
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                  }}
                />
              </div>
              <div style={{ padding: "18px 24px" }}>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: c.color,
                    letterSpacing: "0.08em",
                  }}
                >
                  {c.tag}
                </div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 800,
                    color: "#F8FAFC",
                    marginTop: 5,
                  }}
                >
                  {c.name}
                </div>
                <div
                  style={{
                    fontSize: 36,
                    fontWeight: 900,
                    color: c.color,
                    marginTop: 8,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {c.size}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH01 Shot 4 (V01_L04: 1377–1763f / 45.9s–58.8s)
 * 「ちなみに毒には2つあります。」(0–60f) → 「攻めの毒ベノム」(+65f) → 「守りの毒ポイズン」(+195f)
 */
export const VenomVsPoisonScene: React.FC<{ frame: number }> = ({ frame }) => {
  const leftP = smoothstep(45, 68, frame);
  const rightP = smoothstep(185, 210, frame);

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 42%, #13253D 0%, #050B14 82%)",
        fontFamily: TOKENS.typography.fontSans,
        color: TOKENS.colors.textPrimary,
      }}
    >
      <Img
        src={staticFile("media/venom_thumb_bg.jpg")}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.14,
          filter: "saturate(0.85)",
        }}
      />
      <SectionHeader
        kicker="CHAPTER 01 • TWO TYPES OF TOXINS"
        title="2つの「毒」の決定的な違い"
        accent="#FB7185"
        frame={frame}
      />

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: TOKENS.video.safeMarginX,
          top: 245,
          display: "flex",
          gap: 44,
        }}
      >
        <div
          style={{
            flex: 1,
            opacity: lerp(0.22, 1, leftP),
            transform: `translateX(${(1 - leftP) * -18}px)`,
            background: "rgba(24, 12, 18, 0.88)",
            border: "1px solid rgba(251, 113, 133, 0.55)",
            borderTop: "5px solid #FB7185",
            borderRadius: 16,
            padding: "34px 38px",
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 700, color: "#FB7185", letterSpacing: "0.18em" }}>
            ACTIVE INJECTION • 攻めの毒
          </div>
          <div style={{ fontSize: 56, fontWeight: 900, marginTop: 8 }}>
            VENOM <span style={{ fontSize: 28, color: "#FDA4AF" }}>（ベノム）</span>
          </div>
          <div style={{ fontSize: 24, color: "#CBD5E1", marginTop: 20, lineHeight: 1.65 }}>
            牙・針・嘴（くちばし）などを使って、相手の体内へ<strong>能動的に打ち込む毒</strong>。
          </div>
          <div style={{ marginTop: 26, display: "flex", gap: 12, flexWrap: "wrap" }}>
            {["毒ヘビ", "イモガイ", "ヒョウモンダコ", "ハチ・サソリ"].map((t) => (
              <span
                key={t}
                style={{
                  background: "rgba(251,113,133,0.16)",
                  border: "1px solid rgba(251,113,133,0.45)",
                  padding: "8px 16px",
                  borderRadius: 8,
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div
          style={{
            flex: 1,
            opacity: lerp(0.22, 1, rightP),
            transform: `translateX(${(1 - rightP) * 18}px)`,
            background: "rgba(22, 20, 10, 0.88)",
            border: "1px solid rgba(250, 204, 21, 0.55)",
            borderTop: "5px solid #FACC15",
            borderRadius: 16,
            padding: "34px 38px",
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 700, color: "#FACC15", letterSpacing: "0.18em" }}>
            PASSIVE DEFENSE • 守りの毒
          </div>
          <div style={{ fontSize: 56, fontWeight: 900, marginTop: 8 }}>
            POISON <span style={{ fontSize: 28, color: "#FEF08A" }}>（ポイズン）</span>
          </div>
          <div style={{ fontSize: 24, color: "#CBD5E1", marginTop: 20, lineHeight: 1.65 }}>
            皮膚や臓器に蓄えておき、食べたり触れたりした相手を倒す<strong>受動的な防御の毒</strong>。
          </div>
          <div style={{ marginTop: 26, display: "flex", gap: 12, flexWrap: "wrap" }}>
            {["ヤドクガエル", "フグ", "一部の毒鳥・昆虫"].map((t) => (
              <span
                key={t}
                style={{
                  background: "rgba(250,204,21,0.16)",
                  border: "1px solid rgba(250,204,21,0.45)",
                  padding: "8px 16px",
                  borderRadius: 8,
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH02 Shot 1-2: 生成済みヒョウモンダコ 3Dモデル の X線透視ヒーロー回転
 */
export const OctopusXrayHeroScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const gltf = useGlbAsset("models/cow_rumen_01.glb");
  const progress = frame / Math.max(1, durationInFrames - 1);
  const rotY = lerp(-0.5, Math.PI * 1.35, progress);

  return (
    <AbsoluteFill style={{ background: DARK_BG, overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 1.9, 5.2], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#F8FAFC" />
        <directionalLight position={[-5, 3, -4]} intensity={1.4} color="#00E5FF" />
        <gridHelper args={[14, 28, "#164E63", "#091B26"]} position={[0, -0.55, 0]} />
        <AnimatedModel
          gltf={gltf}
          frame={frame}
          fps={fps}
          lookMode="xray"
          tintColor="#00E5FF"
          position={[0, -0.55, 0]}
          rotation={[0, rotY, 0]}
          scale={1.05}
        />
      </ThreeCanvas>

      <SectionHeader
        kicker="CHAPTER 02 • BLUE-RINGED OCTOPUS"
        title="ヒョウモンダコ：唾液腺に潜むテトロドトキシン"
        accent="#00E5FF"
        frame={frame}
      />

      <div
        style={{
          position: "absolute",
          right: TOKENS.video.safeMarginX,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(9, 15, 25, 0.78)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "7px 14px",
          fontSize: 13.5,
          color: TOKENS.colors.textSecondary,
        }}
      >
        ※3D X線透視モデル（Colab Hunyuan3D-2mini 生成）
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH02 Shot 3: TTX「閉じる毒」3Dマクロ動画 (venom_ttx.mp4)
 */
export const TtxMacroVideoScene: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#04070D" }}>
    <Loop durationInFrames={180}>
      <OffthreadVideo
        src={staticFile("media/venom_ttx.mp4")}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    </Loop>
  </AbsoluteFill>
);

/**
 * CH03 ハイライト: TTX（閉じる毒）vs BTX（開く毒）の 2 画面 3D 同時比較（見切れ解消版）
 * 左が語られる瞬間 (+55f) に左枠発光、右が語られる瞬間 (+190f) に右枠発光！
 */
export const TtxVsBtxSplitScene: React.FC<{ frame: number }> = ({ frame }) => {
  const leftFocus = smoothstep(45, 70, frame);
  const rightFocus = smoothstep(185, 210, frame);

  return (
    <AbsoluteFill style={{ backgroundColor: "#04070D", fontFamily: TOKENS.typography.fontSans }}>
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center" }}>
        {/* Left: TTX Block (contain so zero HUD clipping) */}
        <div
          style={{
            flex: 1,
            height: "100%",
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRight: "2px solid rgba(255,255,255,0.18)",
            opacity: 0.45 + 0.55 * leftFocus,
          }}
        >
          <Loop durationInFrames={180}>
            <OffthreadVideo
              src={staticFile("media/venom_ttx.mp4")}
              style={{ width: "100%", height: "auto", objectFit: "contain" }}
            />
          </Loop>
          <div
            style={{
              position: "absolute",
              left: 48,
              top: 56,
              background: "rgba(18, 9, 14, 0.90)",
              border: "2px solid #FB7185",
              borderRadius: 10,
              padding: "14px 24px",
              boxShadow: "0 0 28px rgba(251, 113, 133, 0.35)",
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: "#FB7185" }}>ヒョウモンダコ・フグ</div>
            <div style={{ fontSize: 34, fontWeight: 900, color: "#F8FAFC" }}>TTX：栓で「閉じる」</div>
          </div>
        </div>

        {/* Right: BTX Force Open */}
        <div
          style={{
            flex: 1,
            height: "100%",
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: 0.35 + 0.65 * rightFocus,
          }}
        >
          <Loop durationInFrames={180}>
            <OffthreadVideo
              src={staticFile("media/venom_btx.mp4")}
              style={{ width: "100%", height: "auto", objectFit: "contain" }}
            />
          </Loop>
          <div
            style={{
              position: "absolute",
              right: 48,
              top: 56,
              background: "rgba(20, 18, 8, 0.90)",
              border: "2px solid #FACC15",
              borderRadius: 10,
              padding: "14px 24px",
              textAlign: "right",
              boxShadow: "0 0 28px rgba(250, 204, 21, 0.35)",
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: "#FACC15" }}>モウドクフキヤガエル</div>
            <div style={{ fontSize: 34, fontWeight: 900, color: "#F8FAFC" }}>BTX：くさびで「開く」</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * 音声完全同期対応の科学解説カードシーン
 * revealFrames に各カードの出現フレーム（セリフの開始に一致）を渡すことで、
 * 話している内容とスライドカードが 1 フレーム単位で連動する！
 */
export const ScienceCardScene: React.FC<{
  frame: number;
  kicker: string;
  title: string;
  accent: string;
  points: Array<{ label: string; heading: string; desc: string; revealFrame?: number }>;
  note?: string;
  bgImage?: string;
}> = ({ frame, kicker, title, accent, points, note, bgImage }) => {
  // Find which card is currently the latest revealed (active speaker focus)
  let activeIdx = 0;
  points.forEach((pt, idx) => {
    const start = pt.revealFrame ?? idx * 90 + 10;
    if (frame >= start) activeIdx = idx;
  });

  return (
    <AbsoluteFill
      style={{
        background: DARK_BG,
        fontFamily: TOKENS.typography.fontSans,
        color: TOKENS.colors.textPrimary,
        overflow: "hidden",
      }}
    >
      {bgImage && (
        <Img
          src={staticFile(bgImage)}
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.16,
          }}
        />
      )}
      <SectionHeader kicker={kicker} title={title} accent={accent} frame={frame} />

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: TOKENS.video.safeMarginX,
          top: 240,
          display: "flex",
          gap: 32,
        }}
      >
        {points.map((pt, idx) => {
          const start = pt.revealFrame ?? idx * 90 + 10;
          const p = smoothstep(start, start + 22, frame);
          const isActive = idx === activeIdx;

          return (
            <div
              key={pt.heading}
              style={{
                flex: 1,
                opacity: p * (isActive ? 1.0 : 0.72),
                transform: `translateY(${(1 - p) * 20}px) scale(${isActive ? 1.015 : 0.99})`,
                background: isActive ? "rgba(12, 22, 38, 0.92)" : "rgba(8, 14, 24, 0.82)",
                border: `1px solid ${isActive ? accent : `${accent}44`}`,
                borderTop: `4px solid ${accent}`,
                borderRadius: 14,
                padding: "30px 32px",
                boxShadow: isActive
                  ? `0 18px 46px rgba(0,0,0,0.55), 0 0 28px ${accent}28`
                  : "0 12px 30px rgba(0,0,0,0.4)",
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 700, color: accent, letterSpacing: "0.14em" }}>
                {pt.label}
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, lineHeight: 1.3 }}>
                {pt.heading}
              </div>
              <div style={{ fontSize: 20, color: "#CBD5E1", marginTop: 16, lineHeight: 1.6 }}>
                {pt.desc}
              </div>
            </div>
          );
        })}
      </div>

      {note && (
        <div
          style={{
            position: "absolute",
            right: TOKENS.video.safeMarginX,
            bottom: TOKENS.video.safeMarginY,
            background: "rgba(9, 15, 25, 0.78)",
            border: `1px solid ${TOKENS.colors.borderSubtle}`,
            borderRadius: 6,
            padding: "7px 14px",
            fontSize: 13.5,
            color: TOKENS.colors.textSecondary,
          }}
        >
          {note}
        </div>
      )}
    </AbsoluteFill>
  );
};
