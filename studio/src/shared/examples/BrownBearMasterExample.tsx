import React from "react";
import { AbsoluteFill } from "remotion";
import {
  AudioEngine,
  AudioTimelineConfig,
  EventOverlayLayer,
  OverlayEvent,
} from "../index";

const sampleOverlays: OverlayEvent[] = [
  {
    id: "ov-bite",
    type: "stat_pop",
    startSec: 12.5,
    durationSec: 2.8,
    anchor: "top-left",
    accent: "rose",
    label: "体重比 咬合力",
    value: "トラ以下",
    ratio: 0.62,
    sfx: "debuff",
  },
  {
    id: "ov-teeth",
    type: "callout",
    startSec: 28.0,
    durationSec: 2.5,
    targetX: 56,
    targetY: 52,
    labelX: 28,
    labelY: 32,
    label: "雑食型の歯列",
    accent: "cyan",
    sfx: "callout",
  },
  {
    id: "ov-hibernate",
    type: "skill_toast",
    startSec: 165.0,
    durationSec: 3.0,
    tag: "PASSIVE",
    title: "冬眠チート",
    accent: "amber",
    sfx: "buff",
  },
  {
    id: "ov-vs-wolf",
    type: "action_hud",
    startSec: 310.0,
    durationSec: 2.4,
    variant: "hp_pair",
    leftName: "ヒグマ",
    leftHp: 0.94,
    rightName: "オオカミ群",
    rightHp: 0.45,
    sfx: "impact",
  },
];

const sampleAudio: AudioTimelineConfig = {
  narrations: [
    { id: "nar-01", src: "audio/narration/ch01.wav", startSec: 0, durationSec: 180 },
  ],
  bgms: [
    { id: "bgm-act1", src: "audio/bgm/act1_tension.mp3", startSec: 0, durationSec: 210, volumeDb: -16 },
    { id: "bgm-act2", src: "audio/bgm/act2_battle.mp3", startSec: 210.4, durationSec: 240, volumeDb: -15 },
  ],
  ambiences: [
    { id: "amb-forest", presetOrSrc: "forest", startSec: 0, durationSec: 95.8, volumeDb: -30 },
    { id: "amb-river", presetOrSrc: "river", startSec: 95.0, durationSec: 120.8, volumeDb: -28 },
    { id: "amb-snow", presetOrSrc: "snow_wind", startSec: 215.0, durationSec: 110, volumeDb: -31 },
  ],
  silenceBreaks: [
    { startSec: 210.0, durationSec: 0.4, muteAmbience: true },
  ],
  diagramRanges: [
    { startSec: 135.0, endSec: 148.0 },
  ],
};

export const BrownBearMasterExample: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* 1. 1080p実映像（9割）＋図解（1割）レイヤー */}
      {/* <VideoAndDiagramTrack /> */}

      {/* 2. 1〜4秒イベント連動オーバーレイ（同時表示1要素保証） */}
      <EventOverlayLayer events={sampleOverlays} />

      {/* 3. 常時表示：字幕＋右下極小クレジット */}
      {/* <MinimalSubtitleAndCreditLayer /> */}

      {/* 4. 4層音響エンジン（環境音アンビエンス層・UI連動SE・無音ブレイク込み） */}
      <AudioEngine timeline={sampleAudio} overlayEvents={sampleOverlays} />
    </AbsoluteFill>
  );
};
