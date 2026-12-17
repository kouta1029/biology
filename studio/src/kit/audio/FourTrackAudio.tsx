import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

export interface SeCue {
  id: string;
  fromFrame: number;
  src: string;
  volume?: number;
}

export interface FourTrackAudioProps {
  /** Track 1: ナレーション音声（VOICEVOX等のWAV/MP3を配置した場合に指定） */
  narrationSrc?: string;
  /** Track 2: 環境音（草原・風・森など） */
  ambienceSrc?: string;
  /** Track 3: マイクロSE（カット切替・引き出し線・数値確定） */
  seCues?: SeCue[];
  /** Track 4: BGM（ナレーションがある場合は自動で音量を下げる） */
  bgmSrc?: string;
}

/**
 * 4トラック音響ミキサー（設計書 v2.0 柱5）
 * ナレーション / 環境音 / マイクロSE / BGM をフレーム精度で統合する。
 */
export const FourTrackAudio: React.FC<FourTrackAudioProps> = ({
  narrationSrc,
  ambienceSrc,
  seCues = [],
  bgmSrc,
}) => {
  const hasNarration = Boolean(narrationSrc);

  return (
    <>
      {/* Track 1: Narration */}
      {narrationSrc && <Audio src={staticFile(narrationSrc)} volume={1.0} />}

      {/* Track 2: Ambience */}
      {ambienceSrc && (
        <Audio
          src={staticFile(ambienceSrc)}
          volume={hasNarration ? 0.25 : 0.45}
        />
      )}

      {/* Track 3: Micro-SE cues */}
      {seCues.map((se) => (
        <Sequence key={se.id} from={se.fromFrame} durationInFrames={30}>
          <Audio src={staticFile(se.src)} volume={se.volume ?? 0.55} />
        </Sequence>
      ))}

      {/* Track 4: BGM (auto-ducked when narration is present) */}
      {bgmSrc && (
        <Audio
          src={staticFile(bgmSrc)}
          volume={hasNarration ? 0.22 : 0.55}
        />
      )}
    </>
  );
};
