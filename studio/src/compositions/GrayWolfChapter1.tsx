import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { HighlightedSubtitle } from "../kit/gamify/HighlightedSubtitle";
import { EventOverlayLayer, OverlayEvent } from "../shared";

interface CutItem {
  id: string;
  src: string;
  startSec: number;
  endSec: number;
  trimStartSec: number;
  credit: string;
  zoomFrom?: number;
  zoomTo?: number;
  origin?: string;
}

interface SubItem {
  startSec: number;
  endSec: number;
  text: string;
}

/** 台本の1文ごとに映像を一致させた第1章（P1: 0:00〜0:40.0）カットリスト（重複ゼロ・9カット） */
const CH1_CUTS: CutItem[] = [
  // B01前半: 生態系の王者と思われがちなオオカミ
  {
    id: "c01_pack_king",
    src: "gray_wolf_ch1/px_wolf_01.mp4",
    startSec: 0.0,
    endSec: 4.2,
    trimStartSec: 1.0,
    credit: "Nicky Pe / Pexels",
    zoomFrom: 1.0,
    zoomTo: 1.06,
  },
  // B01後半: 1対1のタイマン性能だけ見れば、実は普通に中堅クラスだ
  {
    id: "c02_solo_mid",
    src: "gray_wolf_ch1/px_wolf_06.mp4",
    startSec: 4.2,
    endSec: 8.2,
    trimStartSec: 1.5,
    credit: "Nicky Pe / Pexels",
    zoomFrom: 1.04,
    zoomTo: 1.0,
  },
  // B02前半: 体重は30キロから60キロ台
  {
    id: "c03_body_size",
    src: "gray_wolf_ch1/px_wolf_02.mp4",
    startSec: 8.2,
    endSec: 11.4,
    trimStartSec: 2.0,
    credit: "Nicky Pe / Pexels",
    zoomFrom: 1.0,
    zoomTo: 1.05,
  },
  // B02中盤: ヒグマやトラと正面から殴り合えば、まず勝てない（実映像: オオカミ＋ヒグマ・スマホ向けに中央2頭へ寄り）
  {
    id: "c04_vs_grizzly",
    src: "gray_wolf_ch1/nps_wolf_01.mp4",
    startSec: 11.4,
    endSec: 15.24,
    trimStartSec: 1.0,
    credit: "NPS / Neal Herbert（PD）",
    zoomFrom: 1.14,
    zoomTo: 1.26,
    origin: "44% 58%",
  },
  // B02後半（ツッコミ）: 単体スペックだけなら、わりと凡人
  {
    id: "c05_solo_ordinary",
    src: "gray_wolf_ch1/px_wolf_07.mp4",
    startSec: 15.24,
    endSec: 18.0,
    trimStartSec: 3.0,
    credit: "Nicky Pe / Pexels",
    zoomFrom: 1.05,
    zoomTo: 1.0,
  },
  // B03前半: 最終ランクと天敵は後半へ（イエローストーン群れ）
  {
    id: "c06_lamar_pack_a",
    src: "gray_wolf_ch1/nps_wolf_04.mp4",
    startSec: 18.0,
    endSec: 23.0,
    trimStartSec: 2.0,
    credit: "NPS / Neal Herbert（PD）",
    zoomFrom: 1.0,
    zoomTo: 1.06,
  },
  // B03後半: 最終ランクと、最大の天敵の正体は後半で明かす（雪の冬林）
  {
    id: "c07_northern_snow",
    src: "gray_wolf_ch1/px_wolf_04.mp4",
    startSec: 23.0,
    endSec: 28.0,
    trimStartSec: 2.0,
    credit: "Nicky Pe / Pexels",
    zoomFrom: 1.0,
    zoomTo: 1.06,
  },
  // B04前半: 今回のテーマ。単体B級で生態系の王になれたのか
  {
    id: "c08_lamar_pack_b",
    src: "gray_wolf_ch1/nps_wolf_05.mp4",
    startSec: 28.0,
    endSec: 33.8,
    trimStartSec: 1.5,
    credit: "NPS / Neal Herbert（PD）",
    zoomFrom: 1.02,
    zoomTo: 1.07,
  },
  // B04後半: 火力、体格、機動、知能の4軸で見ていこう
  {
    id: "c09_four_axes",
    src: "gray_wolf_ch1/px_wolf_03.mp4",
    startSec: 33.8,
    endSec: 40.0,
    trimStartSec: 2.5,
    credit: "Nicky Pe / Pexels",
    zoomFrom: 1.0,
    zoomTo: 1.05,
  },
];

/** 第1章のイベント連動UI（1〜4秒・12文字以内・同時1要素・ネタバレ回避・重複回避） */
const CH1_OVERLAYS: OverlayEvent[] = [
  {
    id: "ch1_ov_01",
    type: "action_hud",
    variant: "badge",
    startSec: 0.9,
    durationSec: 3.0,
    badgeText: "タイマン評価：中堅",
    accent: "amber",
    anchor: "top-right",
    sfx: "notify",
  },
  {
    id: "ch1_ov_02",
    type: "stat_pop",
    startSec: 8.6,
    durationSec: 2.7,
    label: "成獣体重",
    value: "30-60kg台",
    ratio: 0.25,
    accent: "cyan",
    anchor: "top-left",
    sfx: "notify",
  },
  {
    id: "ch1_ov_03",
    type: "skill_toast",
    startSec: 15.24,
    durationSec: 2.5,
    tag: "DEBUFF",
    title: "タイマン不利",
    accent: "rose",
    anchor: "top-left",
    sfx: "debuff",
  },
  {
    id: "ch1_ov_mystery",
    type: "action_hud",
    variant: "badge",
    startSec: 23.3,
    durationSec: 3.2,
    badgeText: "最終：？ / 天敵：？",
    accent: "amber",
    anchor: "top-right",
    sfx: "notify",
  },
  {
    id: "ch1_ov_04",
    type: "stat_pop",
    startSec: 34.4,
    durationSec: 3.0,
    label: "4軸解析",
    value: "HNT / PHY / MOB / IQ",
    accent: "cyan",
    anchor: "top-right",
    sfx: "notify",
  },
];

/** 第1章の字幕（timeline_v0_1.json 実測タイミング準拠・重要語色分け） */
const CH1_SUBS: SubItem[] = [
  {
    startSec: 0.3,
    endSec: 8.08,
    text: "生態系の王者と思われがちなオオカミだが、\n{{gold:1対1}}のタイマン性能だけ見れば、実は普通に{{red:中堅クラス}}だ。",
  },
  {
    startSec: 8.5,
    endSec: 11.3,
    text: "体重は{{cyan:30〜60キロ台}}。",
  },
  {
    startSec: 11.3,
    endSec: 15.1,
    text: "{{gold:ヒグマ}}やトラと正面から殴り合えば、まず勝てない。",
  },
  {
    startSec: 15.24,
    endSec: 17.73,
    text: "単体スペックだけなら、わりと{{red:凡人}}。",
  },
  {
    startSec: 18.15,
    endSec: 23.2,
    text: "それなのに、なぜ{{cyan:北半球の生態系}}を塗り替えるほどの影響力を持てるのか。",
  },
  {
    startSec: 23.2,
    endSec: 27.82,
    text: "{{gold:最終ランク}}と、最大の天敵の正体は後半で明かす。",
  },
  {
    startSec: 28.24,
    endSec: 34.2,
    text: "今回のテーマ。タイリクオオカミはなぜ{{red:「単体B級」}}で生態系の王になれたのか。",
  },
  {
    startSec: 34.2,
    endSec: 39.41,
    text: "{{cyan:火力}}・{{cyan:体格}}・{{cyan:機動}}・{{cyan:知能}}の4軸で見ていこう。",
  },
];

const VideoShot: React.FC<{ cut: CutItem }> = ({ cut }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durFrames = Math.max(1, Math.round((cut.endSec - cut.startSec) * fps));
  const scale = interpolate(frame, [0, durFrames], [cut.zoomFrom ?? 1.0, cut.zoomTo ?? 1.04], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeIn = interpolate(frame, [0, 5], [0.82, 1], {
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
          transform: `scale(${scale})`,
          transformOrigin: cut.origin ?? "50% 50%",
          filter: "contrast(1.06) saturate(0.95) brightness(0.94)",
        }}
      />
      {/* 右下の極小クレジット（スクリムの上に出して可読性を確保） */}
    </AbsoluteFill>
  );
};

export const GrayWolfChapter1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  const activeSub = CH1_SUBS.find((s) => nowSec >= s.startSec && nowSec <= s.endSec);
  const activeCut = CH1_CUTS.find((c) => nowSec >= c.startSec && nowSec < c.endSec);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B111A" }}>
      {/* Layer 1: 実映像（台本一致・9カット・重複ゼロ） */}
      {CH1_CUTS.map((cut) => {
        const from = Math.round(cut.startSec * fps);
        const durationInFrames = Math.max(1, Math.round((cut.endSec - cut.startSec) * fps));
        return (
          <Sequence key={cut.id} from={from} durationInFrames={durationInFrames}>
            <VideoShot cut={cut} />
          </Sequence>
        );
      })}

      {/* 字幕視認性用の全画面グラデーションスクリム（§6.3 inset: 0） */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.0) 45%, rgba(2,6,23,0.68) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Layer 2: 1〜4秒 イベント連動ミニマルUIオーバーレイ（スマホ向けに1.2倍拡大） */}
      <EventOverlayLayer events={CH1_OVERLAYS} scale={1.2} />

      {/* Layer 3: 重要語ハイライト字幕（§8.2 常時表示） */}
      {activeSub ? <HighlightedSubtitle text={activeSub.text} fontSize={34} bottom={56} /> : null}

      {/* Layer 3.5: 右下の極小クレジット（スクリムより前面） */}
      {activeCut ? (
        <div
          style={{
            position: "absolute",
            right: 26,
            bottom: 18,
            fontSize: 16,
            color: "rgba(241, 245, 249, 0.85)",
            fontFamily: "'Noto Sans JP', sans-serif",
            textShadow: "0 1px 5px rgba(0,0,0,0.95)",
            letterSpacing: 0.4,
            pointerEvents: "none",
          }}
        >
          映像：{activeCut.credit}
        </div>
      ) : null}

      {/* Layer 4: 音（ナレーション＋オリジナルSE＋環境音アンビエンス -28dB／ツッコミ直前0.3秒完全カット） */}
      <Audio src={staticFile("gray_wolf_ch1/narration_ch1.wav")} volume={1.0} />
      <Audio
        src={staticFile("audio/ambience/winter_wind_snow_loop.wav")}
        volume={(f) => {
          const t = f / fps;
          if (t >= 14.94 && t < 15.24) return 0; // ツッコミ直前の0.3秒ブレイク
          return 0.068;
        }}
      />
      <Sequence from={Math.round(0.9 * fps)} durationInFrames={15}>
        <Audio src={staticFile("audio/sfx/hud_notify.wav")} volume={0.28} />
      </Sequence>
      <Sequence from={Math.round(8.6 * fps)} durationInFrames={15}>
        <Audio src={staticFile("audio/sfx/hud_notify.wav")} volume={0.26} />
      </Sequence>
      <Sequence from={Math.round(15.24 * fps)} durationInFrames={20}>
        <Audio src={staticFile("audio/sfx/sfx_tsukkomi.wav")} volume={0.42} />
      </Sequence>
      <Sequence from={Math.round(15.28 * fps)} durationInFrames={20}>
        <Audio src={staticFile("audio/sfx/hud_debuff.wav")} volume={0.28} />
      </Sequence>
      <Sequence from={Math.round(23.3 * fps)} durationInFrames={15}>
        <Audio src={staticFile("audio/sfx/hud_notify.wav")} volume={0.26} />
      </Sequence>
      <Sequence from={Math.round(34.4 * fps)} durationInFrames={15}>
        <Audio src={staticFile("audio/sfx/hud_notify.wav")} volume={0.26} />
      </Sequence>
    </AbsoluteFill>
  );
};
