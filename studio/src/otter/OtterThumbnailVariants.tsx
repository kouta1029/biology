import React from "react";
import { ChannelThumbnailV2 } from "../kit/common/ChannelThumbnailV2";

/**
 * ニホンカワウソ回：チャンネル共通型（ChannelThumbnailV2）のクリック率改善案
 * 共通の改善：顔を大きく寄せて目線を見せる／写真を明るく／文字数を減らして大きく
 * 写真はすべて OT_P03（ユーラシアカワウソ、CC BY-SA 3.0）を左右反転・トリミング
 */
const face: React.CSSProperties = {
  objectPosition: "50% 45%",
  transform: "translate(-120px, -150px) scaleX(-1) scale(1.55)",
  filter: "contrast(1.18) saturate(1.22) brightness(1.1)",
};
const common = {
  imageSrc: "media/otter/ot_p03.jpg",
  imageMode: "cover" as const,
  imageStyle: face,
  accentStart: "#14919B",
  accentEnd: "#0B5F66",
  accentBorder: "#A7E3E8",
  rimGlowPrimary: "#38BDF8",
  rimGlowSecondary: "#F59E0B",
  particleColor: "#BAE6FD",
  particleSeed: 7070,
  calloutTop: "※写真は",
  calloutHighlight: "ユーラシアカワウソ",
  calloutHighlightSize: 40,
  calloutStyle: { padding: "10px 22px" },
  targetX: 1375,
  targetY: 545,
  targetR: 128,
  arrowPath: "M 1690 230 Q 1700 400 1530 470",
};

/** 案A 数字型：「111件」を一番大きく */
export const OtterThumbA: React.FC = () => (
  <ChannelThumbnailV2
    {...common}
    pillText="1979年 高知・新荘川"
    line1White="なぜ"
    line1Yellow="目撃111件"
    line1WhiteSize={130}
    line1YellowSize={176}
    line2Red="1匹じゃない？"
    line2RedSize={172}
  />
);

/** 案B 問い型：「最後の1匹」と言い切れない理由を問う */
export const OtterThumbB: React.FC = () => (
  <ChannelThumbnailV2
    {...common}
    pillText="1979年 目撃111件"
    line1White="なぜ"
    line1Yellow="最後の1匹"
    line1WhiteSize={136}
    line1YellowSize={178}
    line2White="と"
    line2WhiteSize={150}
    line2Red="言えない？"
    line2RedSize={200}
  />
);

/** 案C 対馬型：2017年の対馬の発見をフックに */
export const OtterThumbC: React.FC = () => (
  <ChannelThumbnailV2
    {...common}
    pillText="2017年 対馬で撮影"
    line1White="なぜ"
    line1Yellow="絶滅後に"
    line1WhiteSize={136}
    line1YellowSize={184}
    line2Red="カワウソ？"
    line2RedSize={214}
  />
);
