import React, { useMemo } from "react";
import { Audio, Sequence, interpolate, staticFile, useVideoConfig } from "remotion";
import {
  AudioTimelineConfig,
  OverlayEvent,
  SilenceBreak,
  TimeRange,
  dbToGain,
  normalizeAndValidateOverlays,
} from "../types/mediaEngine";
import { AMBIENCE_PRESETS, SFX_PRESETS } from "../presets/sfxAndAmbienceMap";

const resolveAudioPath = (keyOrPath: string, map: Record<string, string>): string => {
  const mapped = map[keyOrPath] ?? keyOrPath;
  return mapped.startsWith("http") ? mapped : staticFile(mapped);
};

/** 無音ブレイク区間でのカット係数（0.0〜1.0） */
const getSilenceBreakFactor = (
  absSec: number,
  breaks: SilenceBreak[],
  isAmbience: boolean
): number => {
  const edge = 0.04; // 40msのクリックノイズ防止ランプ
  for (const b of breaks) {
    if (isAmbience && b.muteAmbience === false) continue;
    const end = b.startSec + b.durationSec;
    if (absSec >= b.startSec && absSec <= end) {
      if (absSec < b.startSec + edge) {
        return interpolate(absSec, [b.startSec, b.startSec + edge], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
      }
      if (absSec > end - edge) {
        return interpolate(absSec, [end - edge, end], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
      }
      return 0;
    }
  }
  return 1;
};

/** 図解パート（1割枠）での環境音自動ダッキング係数（-12dB 減衰） */
const getDiagramDuckFactor = (absSec: number, ranges: TimeRange[]): number => {
  const ramp = 0.35;
  const duckedGain = dbToGain(-12); // 約 0.25
  for (const r of ranges) {
    if (absSec >= r.startSec - ramp && absSec <= r.endSec + ramp) {
      if (absSec < r.startSec) {
        return interpolate(absSec, [r.startSec - ramp, r.startSec], [1, duckedGain], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
      }
      if (absSec > r.endSec) {
        return interpolate(absSec, [r.endSec, r.endSec + ramp], [duckedGain, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
      }
      return duckedGain;
    }
  }
  return 1;
};

interface AudioEngineProps {
  timeline: AudioTimelineConfig;
  /** EventOverlayLayer と同じ配列を渡すとUI出現にSEを自動同期 */
  overlayEvents?: OverlayEvent[];
  /** UI自動SEの基準音量（既定: -11dB） */
  uiSfxVolumeDb?: number;
}

export const AudioEngine: React.FC<AudioEngineProps> = ({
  timeline,
  overlayEvents = [],
  uiSfxVolumeDb = -11,
}) => {
  const { fps } = useVideoConfig();
  const silenceBreaks = timeline.silenceBreaks ?? [];
  const diagramRanges = timeline.diagramRanges ?? [];

  const syncedUiSfx = useMemo(() => {
    const { normalized } = normalizeAndValidateOverlays(overlayEvents);
    return normalized.filter((ev) => ev.sfx && ev.sfx !== "none");
  }, [overlayEvents]);

  return (
    <>
      {/* Layer 1: ナレーション（基準 0dB） */}
      {timeline.narrations.map((nar) => {
        const from = Math.round(nar.startSec * fps);
        const durationInFrames = Math.max(1, Math.round(nar.durationSec * fps));
        const gain = dbToGain(nar.volumeDb ?? 0);
        return (
          <Sequence key={nar.id} from={from} durationInFrames={durationInFrames}>
            <Audio src={resolveAudioPath(nar.src, {})} volume={gain} />
          </Sequence>
        );
      })}

      {/* Layer 2: BGM（3幕構成＋無音ブレイク自動カット） */}
      {timeline.bgms.map((bgm) => {
        const from = Math.round(bgm.startSec * fps);
        const durationInFrames = Math.max(1, Math.round(bgm.durationSec * fps));
        const baseGain = dbToGain(bgm.volumeDb ?? -16);
        const fadeInFrames = Math.min(
          Math.round((bgm.fadeInSec ?? 0.8) * fps),
          Math.floor(durationInFrames / 3)
        );
        const fadeOutFrames = Math.min(
          Math.round((bgm.fadeOutSec ?? 1.0) * fps),
          Math.floor(durationInFrames / 3)
        );

        return (
          <Sequence key={bgm.id} from={from} durationInFrames={durationInFrames}>
            <Audio
              src={resolveAudioPath(bgm.src, {})}
              loop={bgm.loop ?? true}
              volume={(localFrame) => {
                const envIn =
                  fadeInFrames > 0
                    ? interpolate(localFrame, [0, fadeInFrames], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    : 1;
                const envOut =
                  fadeOutFrames > 0
                    ? interpolate(
                        localFrame,
                        [durationInFrames - fadeOutFrames, durationInFrames],
                        [1, 0],
                        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                      )
                    : 1;
                const absSec = (from + localFrame) / fps;
                const breakFactor = getSilenceBreakFactor(absSec, silenceBreaks, false);
                return baseGain * envIn * envOut * breakFactor;
              }}
            />
          </Sequence>
        );
      })}

      {/* Layer 3: SE（UIイベント自動同期＋手動SE） */}
      {syncedUiSfx.map((ev) => {
        const from = Math.round(ev.startSec * fps);
        const src = resolveAudioPath(ev.sfx!, SFX_PRESETS);
        return (
          <Sequence key={`ui-sfx-${ev.id}`} from={from} durationInFrames={Math.round(fps * 1.5)}>
            <Audio src={src} volume={dbToGain(uiSfxVolumeDb)} />
          </Sequence>
        );
      })}

      {(timeline.manualSfx ?? []).map((sfx) => {
        const from = Math.round(sfx.startSec * fps);
        const src = resolveAudioPath(sfx.kindOrSrc, SFX_PRESETS);
        return (
          <Sequence key={sfx.id} from={from} durationInFrames={Math.round(fps * 2.5)}>
            <Audio src={src} volume={dbToGain(sfx.volumeDb ?? -10)} />
          </Sequence>
        );
      })}

      {/* Layer 4: 環境音アンビエンス層（-25〜-35dB / クロスフェード / 図解時自動減衰） */}
      {timeline.ambiences.map((amb) => {
        const from = Math.round(amb.startSec * fps);
        const durationInFrames = Math.max(1, Math.round(amb.durationSec * fps));
        // ガイドライン範囲（-35dB〜-25dB）に安全クランプ（既定 -29dB）
        const clampedDb = Math.max(-35, Math.min(-25, amb.volumeDb ?? -29));
        const baseGain = dbToGain(clampedDb);
        const cfFrames = Math.min(
          Math.round((amb.crossfadeSec ?? 0.8) * fps),
          Math.floor(durationInFrames / 3)
        );

        return (
          <Sequence key={amb.id} from={from} durationInFrames={durationInFrames}>
            <Audio
              src={resolveAudioPath(amb.presetOrSrc, AMBIENCE_PRESETS)}
              loop={amb.loop ?? true}
              volume={(localFrame) => {
                const fadeIn =
                  cfFrames > 0
                    ? interpolate(localFrame, [0, cfFrames], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    : 1;
                const fadeOut =
                  cfFrames > 0
                    ? interpolate(
                        localFrame,
                        [durationInFrames - cfFrames, durationInFrames],
                        [1, 0],
                        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                      )
                    : 1;
                const absSec = (from + localFrame) / fps;
                const breakFactor = getSilenceBreakFactor(absSec, silenceBreaks, true);
                const diagramFactor = getDiagramDuckFactor(absSec, diagramRanges);
                return baseGain * fadeIn * fadeOut * breakFactor * diagramFactor;
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
