import React from "react";
import { ChannelThumbnailV2 } from "../kit/common/ChannelThumbnailV2";

/**
 * 生態アーカイブ v2統一サムネイル（第1作：猛毒生物 / 1920×1080）
 */
export const VenomThumbnailComposition: React.FC = () => (
  <ChannelThumbnailV2
    imageSrc="media/venom_thumb_bg.jpg"
    imageMode="cover"
    imageStyle={{
      objectPosition: "56% 50%",
      filter: "contrast(1.16) saturate(1.20) brightness(1.08)",
    }}
    accentStart="#E11D48"
    accentEnd="#9F1239"
    accentBorder="#FDA4AF"
    rimGlowPrimary="#38BDF8"
    rimGlowSecondary="#F43F5E"
    particleColor="#BAE6FD"
    particleSeed={2021}
    pillText="体長わずか数cmで致死量"
    line1White="なぜ"
    line1Yellow="弱者ほど"
    line1WhiteSize={146}
    line1YellowSize={164}
    line2White="最強の"
    line2Red="猛毒？"
    line2WhiteSize={154}
    line2RedSize={204}
    calloutTop="飼育すると"
    calloutHighlight="無毒になる!?"
    calloutHighlightSize={50}
    calloutStyle={{ right: "auto", left: 890, top: 62 }}
    targetX={1210}
    targetY={555}
    targetR={120}
    arrowPath="M 1065 224 Q 1045 380 1125 452"
  />
);
