import React from "react";
import { ChannelThumbnailV2 } from "../kit/common/ChannelThumbnailV2";

/**
 * ニホンカワウソ回：チャンネル共通型（ChannelThumbnailV2）版サムネイル
 * - 左：フックバッジ「1979年 目撃111件」＋「なぜ」先頭の2行
 * - 右：実写（ユーラシアカワウソ。OT_P03、CC BY-SA 3.0）＋リング＋赤矢印＋種名の注記バッジ
 * - 事実との一致：111件は1979年の目撃件数（吉川ほか2017）。「複数いた可能性」は仮説なので疑問形
 */
export const OtterThumbnailChannel: React.FC = () => (
  <ChannelThumbnailV2
    imageSrc="media/otter/ot_p03.jpg"
    imageMode="cover"
    imageStyle={{ objectPosition: "50% 45%", transform: "scaleX(-1) scale(1.06)" }}
    accentStart="#14919B"
    accentEnd="#0B5F66"
    accentBorder="#A7E3E8"
    rimGlowPrimary="#38BDF8"
    rimGlowSecondary="#F59E0B"
    particleColor="#BAE6FD"
    particleSeed={7070}
    pillText="1979年 目撃111件"
    line1White="なぜ"
    line1Yellow="最後の1匹が"
    line1WhiteSize={128}
    line1YellowSize={144}
    line2Red="疑われる？"
    line2RedSize={186}
    calloutTop="※写真は"
    calloutHighlight="ユーラシアカワウソ"
    calloutHighlightSize={46}
    targetX={1330}
    targetY={630}
    targetR={130}
    arrowPath="M 1640 250 Q 1640 470 1480 560"
  />
);
