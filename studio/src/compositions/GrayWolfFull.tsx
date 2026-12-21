import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  OffthreadVideo,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import fullData from "../data/grayWolfFullData.json";
import { HighlightedSubtitle } from "../kit/gamify/HighlightedSubtitle";
import { EventOverlayLayer, OverlayEvent } from "../shared";

interface CutItem {
  id: string;
  src: string;
  startSec: number;
  endSec: number;
  trimStartSec: number;
  zoomFrom: number;
  zoomTo: number;
  origin: string;
  credit: string;
  flipX?: boolean;
  darkGrade?: boolean;
}

interface DiagramSlot {
  id: string;
  startSec: number;
  endSec: number;
}

interface SilenceBreak {
  startSec: number;
  durationSec: number;
}

const SFX_FILE: Record<string, string> = {
  notify: "audio/sfx/hud_notify.wav",
  buff: "audio/sfx/hud_buff.wav",
  debuff: "audio/sfx/hud_debuff.wav",
  impact: "audio/sfx/hit_impact.wav",
};

const isInBreak = (t: number, breaks: SilenceBreak[]): boolean =>
  breaks.some((b) => t >= b.startSec && t < b.startSec + b.durationSec);

const isInDiagram = (t: number, diagrams: DiagramSlot[]): boolean =>
  diagrams.some((d) => t >= d.startSec && t <= d.endSec);

/** D1: 体重比較アニメーション（オオカミ vs ヒグマ vs バイソン） */
const DiagramWeightCompare: React.FC<{ progress: number }> = ({ progress }) => {
  const rows = [
    { label: "タイリクオオカミ", kg: "約45 kg", pct: 5, color: "#38BDF8" },
    { label: "ヒグマ（大型オス）", kg: "400 kg超", pct: 44, color: "#F59E0B" },
    { label: "バイソン（オス）", kg: "約900 kg", pct: 100, color: "#F43F5E" },
  ];
  return (
    <div style={{ width: 1320 }}>
      <div style={{ fontSize: 22, color: "#38BDF8", letterSpacing: 3, marginBottom: 12 }}>
        体重スケール比較（成獣オス目安）
      </div>
      <div style={{ fontSize: 56, fontWeight: 900, marginBottom: 42 }}>
        体格差は最大で「約20倍」
      </div>
      {rows.map((r, i) => {
        const p = Math.min(1, Math.max(0, (progress - i * 0.12) / 0.55));
        return (
          <div key={r.label} style={{ marginBottom: 34 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 30,
                fontWeight: 700,
                marginBottom: 10,
              }}
            >
              <span>{r.label}</span>
              <span style={{ color: r.color }}>{r.kg}</span>
            </div>
            <div
              style={{
                width: "100%",
                height: 36,
                backgroundColor: "rgba(148,163,184,0.18)",
                borderRadius: 10,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${Math.max(2, r.pct * p)}%`,
                  height: "100%",
                  backgroundColor: r.color,
                  borderRadius: 10,
                  boxShadow: `0 0 18px ${r.color}88`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** D2: 最適頭数＆狩猟成功率（MacNulty et al. 2014） */
const DiagramPackSuccess: React.FC<{ progress: number }> = ({ progress }) => {
  const barW = (val: number) => Math.min(100, val * progress);
  return (
    <div style={{ width: 1320 }}>
      <div style={{ fontSize: 22, color: "#38BDF8", letterSpacing: 3, marginBottom: 12 }}>
        出典：MacNulty et al. 2014（PLOS ONE）
      </div>
      <div style={{ fontSize: 54, fontWeight: 900, marginBottom: 42 }}>
        獲物の危険度で「必要な頭数」が変わる
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
        <div
          style={{
            border: "1.5px solid #F59E0B",
            borderRadius: 16,
            padding: 34,
            backgroundColor: "rgba(15,23,42,0.7)",
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 800, color: "#F59E0B", marginBottom: 18 }}>
            対 エルク（通常獲物）
          </div>
          <div style={{ fontSize: 24, color: "#CBD5E1", marginBottom: 16 }}>
            ソロ勝率：約2% ／ 効率頭打ち：4頭前後
          </div>
          <div style={{ height: 28, backgroundColor: "rgba(148,163,184,0.2)", borderRadius: 8 }}>
            <div
              style={{
                width: `${barW(34)}%`,
                height: "100%",
                backgroundColor: "#F59E0B",
                borderRadius: 8,
              }}
            />
          </div>
          <div style={{ marginTop: 14, fontSize: 22, color: "#94A3B8" }}>
            5頭以上はフリーライドで効率低下
          </div>
        </div>
        <div
          style={{
            border: "1.5px solid #10B981",
            borderRadius: 16,
            padding: 34,
            backgroundColor: "rgba(15,23,42,0.7)",
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 800, color: "#10B981", marginBottom: 18 }}>
            対 バイソン（難易度3倍以上）
          </div>
          <div style={{ fontSize: 24, color: "#CBD5E1", marginBottom: 16 }}>
            ソロ勝率：ほぼ0% ／ 最適：9〜13頭以上
          </div>
          <div style={{ height: 28, backgroundColor: "rgba(148,163,184,0.2)", borderRadius: 8 }}>
            <div
              style={{
                width: `${barW(92)}%`,
                height: "100%",
                backgroundColor: "#10B981",
                borderRadius: 8,
              }}
            />
          </div>
          <div style={{ marginTop: 14, fontSize: 22, color: "#94A3B8" }}>
            13頭超でも協力・成功率が上昇
          </div>
        </div>
      </div>
    </div>
  );
};

/** D3: イエローストーン栄養段階カスケード模式図 */
const DiagramCascadeFlow: React.FC<{ progress: number }> = ({ progress }) => {
  const nodes = [
    { title: "オオカミ再導入", sub: "1995年〜", color: "#38BDF8" },
    { title: "エルク行動変化", sub: "川辺の滞留減", color: "#F59E0B" },
    { title: "ヤナギ・ポプラ回復", sub: "食害が軽減", color: "#10B981" },
    { title: "ビーバー・\n水辺の生態系", sub: "生息環境が変化", color: "#A78BFA" },
  ];
  return (
    <div style={{ width: 1440, textAlign: "center" }}>
      <div style={{ fontSize: 22, color: "#38BDF8", letterSpacing: 3, marginBottom: 12 }}>
        構造イメージ（Ripple & Beschta 2012 ／ ※複合要因：Hobbs et al. 2024）
      </div>
      <div style={{ fontSize: 52, fontWeight: 900, marginBottom: 52 }}>
        栄養段階カスケードの連鎖
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
        {nodes.map((n, i) => {
          const active = progress >= i * 0.2;
          return (
            <React.Fragment key={n.title}>
              <div
                style={{
                  flex: 1,
                  opacity: active ? 1 : 0.22,
                  transform: `translateY(${active ? 0 : 18}px)`,
                  border: `2px solid ${n.color}`,
                  borderRadius: 16,
                  padding: "32px 18px",
                  backgroundColor: "rgba(15,23,42,0.8)",
                  boxShadow: active ? `0 0 24px ${n.color}44` : "none",
                }}
              >
                <div style={{ fontSize: 26, fontWeight: 800, color: n.color, marginBottom: 10, whiteSpace: "pre-line", lineHeight: 1.3 }}>
                  {n.title}
                </div>
                <div style={{ fontSize: 22, color: "#E2E8F0" }}>{n.sub}</div>
              </div>
              {i < nodes.length - 1 && (
                <div style={{ fontSize: 38, color: active ? "#38BDF8" : "#475569", fontWeight: 900 }}>
                  →
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

/** D4: 最終評価ボード（単体 79.5 → 群れ 88.5 Sランク） */
const DiagramFinalTier: React.FC<{ progress: number }> = ({ progress }) => {
  const axes = [
    { key: "PHY 体格・耐久", solo: 68, pack: 74 },
    { key: "HNT 狩猟・火力", solo: 72, pack: 92 },
    { key: "MOB 機動・持久", solo: 90, pack: 92 },
    { key: "IQ  知能・連携", solo: 88, pack: 96 },
  ];
  return (
    <div style={{ width: 1380 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 34 }}>
        <div>
          <div style={{ fontSize: 22, color: "#38BDF8", letterSpacing: 3, marginBottom: 10 }}>
            FINAL VERDICT
          </div>
          <div style={{ fontSize: 52, fontWeight: 900 }}>単体 79.5 → 群れ運用 88.5</div>
        </div>
        <div
          style={{
            fontSize: 82,
            fontWeight: 900,
            color: "#FFE600",
            border: "3px solid #FFE600",
            borderRadius: 16,
            padding: "4px 36px",
            boxShadow: "0 0 32px rgba(255,230,0,0.45)",
            transform: `scale(${0.85 + 0.15 * Math.min(1, progress * 1.6)})`,
          }}
        >
          ?
        </div>
      </div>
      {axes.map((a) => (
        <div key={a.key} style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, fontWeight: 700, marginBottom: 8 }}>
            <span>{a.key}</span>
            <span>
              <span style={{ color: "#94A3B8" }}>単体 {a.solo}</span>
              <span style={{ color: "#10B981", marginLeft: 18 }}>→ 群れ {a.pack}</span>
            </span>
          </div>
          <div style={{ height: 22, backgroundColor: "rgba(148,163,184,0.2)", borderRadius: 8, position: "relative" }}>
            <div
              style={{
                width: `${a.pack * Math.min(1, progress * 1.4)}%`,
                height: "100%",
                backgroundColor: "#10B981",
                borderRadius: 8,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: `${a.solo * Math.min(1, progress * 1.4)}%`,
                height: "100%",
                backgroundColor: "#64748B",
                borderRadius: 8,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

const DiagramLayer: React.FC<{ diagrams: DiagramSlot[] }> = ({ diagrams }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  const active = diagrams.find((d) => nowSec >= d.startSec && nowSec <= d.endSec);
  if (!active) return null;

  const localF = Math.max(0, Math.round((nowSec - active.startSec) * fps));
  const totalF = Math.max(1, Math.round((active.endSec - active.startSec) * fps));
  const opacity = interpolate(localF, [0, 8, totalF - 8, totalF], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const enter = spring({ frame: localF, fps, config: { damping: 20, stiffness: 110 } });
  const progress = Math.min(1, localF / Math.max(1, fps * 2.2));

  return (
    <AbsoluteFill
      style={{
        opacity,
        background:
          "radial-gradient(circle at 50% 44%, rgba(16, 28, 46, 0.92) 0%, rgba(4, 8, 16, 0.97) 100%)",
        justifyContent: "center",
        alignItems: "center",
        color: "#F8FAFC",
        fontFamily: "'Noto Sans JP', sans-serif",
        transform: `scale(${0.96 + 0.04 * enter})`,
      }}
    >
      {active.id === "D1" && <DiagramWeightCompare progress={progress} />}
      {active.id === "D2" && <DiagramPackSuccess progress={progress} />}
      {active.id === "D3" && <DiagramCascadeFlow progress={progress} />}
      {active.id === "D4" && <DiagramFinalTier progress={progress} />}
    </AbsoluteFill>
  );
};

const VideoShot: React.FC<{ cut: CutItem }> = ({ cut }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durF = Math.max(1, Math.round((cut.endSec - cut.startSec) * fps));
  const scale = interpolate(frame, [0, durF], [cut.zoomFrom, cut.zoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeIn = interpolate(frame, [0, 5], [0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ overflow: "hidden", opacity: fadeIn }}>
      <OffthreadVideo
        src={staticFile(cut.src)}
        startFrom={Math.round(cut.trimStartSec * fps)}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale}) scaleX(${cut.flipX ? -1 : 1})`,
          transformOrigin: cut.origin,
          filter: cut.darkGrade
            ? "contrast(1.18) saturate(0.75) brightness(0.78)"
            : "contrast(1.06) saturate(0.95) brightness(0.94)",
        }}
      />
    </AbsoluteFill>
  );
};

export const GrayWolfFull: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const cuts = fullData.cuts as CutItem[];
  const diagrams = fullData.diagrams as DiagramSlot[];
  const overlays = fullData.overlays as OverlayEvent[];
  const silenceBreaks = fullData.silenceBreaks as SilenceBreak[];
  const tsukkomis = fullData.tsukkomiSec as number[];

  const activeSub = fullData.subs.find((s) => nowSec >= s.startSec && nowSec <= s.endSec);
  const activeCut = cuts.find((c) => nowSec >= c.startSec && nowSec < c.endSec);
  const inDiagram = isInDiagram(nowSec, diagrams);

  const act1EndF = Math.round(fullData.chapterStarts.act1End * fps);
  const act2EndF = Math.round(fullData.chapterStarts.act2End * fps);
  const totalF = fullData.totalFrames;
  const finalSOverlay = overlays.find((o) => o.id === "ov24b_final_s");
  const finalSFlash =
    finalSOverlay && nowSec >= finalSOverlay.startSec && nowSec <= finalSOverlay.startSec + 0.45
      ? interpolate(nowSec, [finalSOverlay.startSec, finalSOverlay.startSec + 0.06, finalSOverlay.startSec + 0.45], [0, 0.42, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B111A" }}>
      {/* Layer 1: 実映像（90.2%・94カット・重複抑制） */}
      {cuts.map((cut) => {
        const from = Math.round(cut.startSec * fps);
        const durF = Math.max(1, Math.round((cut.endSec - cut.startSec) * fps));
        return (
          <Sequence key={cut.id} from={from} durationInFrames={durF}>
            <VideoShot cut={cut} />
          </Sequence>
        );
      })}

      {/* 字幕視認性用の全画面グラデーションスクリム */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.0) 46%, rgba(2,6,23,0.68) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Layer 2: 図解4枠（9.8%・アニメーション付き） */}
      <DiagramLayer diagrams={diagrams} />

      {/* Sランク解禁時のゴールドフラッシュ演出 */}
      {finalSFlash > 0 ? (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFE600",
            opacity: finalSFlash,
            pointerEvents: "none",
          }}
        />
      ) : null}

      {/* Layer 3: 1〜4秒 イベント連動ミニマルUI（スマホ向け1.2倍拡大） */}
      <EventOverlayLayer events={overlays} scale={1.2} />

      {/* Layer 4: 重要語ハイライト字幕 */}
      {activeSub ? <HighlightedSubtitle text={activeSub.text} fontSize={34} bottom={56} /> : null}

      {/* Layer 4.5: 右下の極小クレジット（スクリムより前面） */}
      {activeCut && !inDiagram ? (
        <div
          style={{
            position: "absolute",
            right: 26,
            bottom: 18,
            fontSize: 16,
            color: "rgba(241, 245, 249, 0.85)",
            fontFamily: "'Noto Sans JP', sans-serif",
            textShadow: "0 1px 5px rgba(0,0,0,0.95)",
            pointerEvents: "none",
          }}
        >
          映像：{activeCut.credit}
        </div>
      ) : null}

      {/* Audio Layer 1: ナレーション（玄野武宏・全40ブロック） */}
      <Audio src={staticFile("gray_wolf_full/narration_full.wav")} volume={1.0} />

      {/* Audio Layer 2: 3幕オリジナルBGM（無音ブレイクで0へカット） */}
      <Sequence from={0} durationInFrames={act1EndF}>
        <Audio
          src={staticFile("audio/bgm/gw_act1.wav")}
          volume={(f) => (isInBreak(f / fps, silenceBreaks) ? 0 : 0.11)}
        />
      </Sequence>
      <Sequence from={act1EndF} durationInFrames={Math.max(1, act2EndF - act1EndF)}>
        <Audio
          src={staticFile("audio/bgm/gw_act2.wav")}
          volume={(f) => (isInBreak((f + act1EndF) / fps, silenceBreaks) ? 0 : 0.10)}
        />
      </Sequence>
      <Sequence from={act2EndF} durationInFrames={Math.max(1, totalF - act2EndF)}>
        <Audio
          src={staticFile("audio/bgm/gw_act3.wav")}
          volume={(f) => (isInBreak((f + act2EndF) / fps, silenceBreaks) ? 0 : 0.11)}
        />
      </Sequence>

      {/* Audio Layer 3: 環境音（-28dB相当、図解時は自動減衰・無音ブレイク時は0） */}
      <Audio
        src={staticFile("audio/ambience/winter_wind_snow_loop.wav")}
        loop
        volume={(f) => {
          const t = f / fps;
          if (isInBreak(t, silenceBreaks)) return 0;
          return isInDiagram(t, diagrams) ? 0.02 : 0.068;
        }}
      />

      {/* Audio Layer 4: UI連動SE ＋ ツッコミSE */}
      {overlays.map((ev) => {
        const sfxPath = ev.sfx ? SFX_FILE[ev.sfx] : undefined;
        if (!sfxPath) return null;
        return (
          <Sequence key={`sfx-${ev.id}`} from={Math.round(ev.startSec * fps)} durationInFrames={24}>
            <Audio src={staticFile(sfxPath)} volume={0.26} />
          </Sequence>
        );
      })}
      {tsukkomis.map((t, i) => (
        <Sequence key={`ts-${i}`} from={Math.round(t * fps)} durationInFrames={18}>
          <Audio src={staticFile("audio/sfx/sfx_tsukkomi.wav")} volume={0.40} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
