import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import fullData from "../data/grayWolfFullData.json";
import { OverlayEvent } from "../shared";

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

/** 音声専用コンポジション（映像デコードなし・4層音響のみ全編通し書き出し用） */
export const GrayWolfAudioOnly: React.FC = () => {
  const { fps } = useVideoConfig();
  const diagrams = fullData.diagrams as DiagramSlot[];
  const overlays = fullData.overlays as OverlayEvent[];
  const silenceBreaks = fullData.silenceBreaks as SilenceBreak[];
  const tsukkomis = fullData.tsukkomiSec as number[];

  const act1EndF = Math.round(fullData.chapterStarts.act1End * fps);
  const act2EndF = Math.round(fullData.chapterStarts.act2End * fps);
  const totalF = fullData.totalFrames;

  return (
    <AbsoluteFill>
      {/* Layer 1: ナレーション（玄野武宏・全40ブロック） */}
      <Audio src={staticFile("gray_wolf_full/narration_full.wav")} volume={1.0} />

      {/* Layer 2: 3幕オリジナルBGM（無音ブレイクで0へカット） */}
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

      {/* Layer 3: 環境音（図解時は自動減衰・無音ブレイク時は0） */}
      <Audio
        src={staticFile("audio/ambience/winter_wind_snow_loop.wav")}
        loop
        volume={(f) => {
          const t = f / fps;
          if (isInBreak(t, silenceBreaks)) return 0;
          return isInDiagram(t, diagrams) ? 0.02 : 0.068;
        }}
      />

      {/* Layer 4: UI連動SE ＋ ツッコミSE */}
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
