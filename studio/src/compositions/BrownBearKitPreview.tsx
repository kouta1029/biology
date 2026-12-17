import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { MultiVideoCompare, OverlayStatusHud, RoleVerdictCard, TierBoardScene } from "../kit/gamify";

/** 10_brown_bear 用の新UI部品の確認用（実映像の代わりに public/lookdev_tmp/*.mp4 を使う。素材は git 管理外） */
const V = (n: "a" | "b" | "c" | "d") => `lookdev_tmp/${n}.mp4`;

const Stats: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <OverlayStatusHud
      frame={f}
      videoSrc={V("a")}
      credit="(placeholder clip)"
      speciesName="ヒグマ"
      scientificName="Ursus arctos"
      buildTag="ブルーザー型 / 雑食ビルド"
      stats={[
        { key: "HNT", label: "狩猟・火力", value: 82 },
        { key: "PHY", label: "身体・耐久", value: 92, highlight: true },
        { key: "MOB", label: "機動・適応", value: 86 },
        { key: "INT", label: "知能・戦略", value: 85 },
      ]}
      scoreLine={{ score: 86.3, rawTier: "S", finalTier: "S", appearFrame: 70 }}
      source="出典：Christiansen & Wroe 2007・Ecology／札幌市円山動物園"
    />
  );
};

const Compare: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <MultiVideoCompare
      frame={f}
      title="体重あたりの咬合力（BFQ）"
      caption="数字が大きいほど、体格の割に噛む力が強い"
      cells={[
        { label: "ヒグマ", videoSrc: V("a"), credit: "(placeholder)", value: 99.3, valueText: "BFQ 99.3", highlight: true },
        { label: "トラ", videoSrc: V("b"), credit: "(placeholder)", value: 130.4, valueText: "BFQ 130.4" },
        { label: "ライオン", videoSrc: V("c"), credit: "(placeholder)", value: 123.8, valueText: "BFQ 123.8" },
      ]}
      source="出典：Christiansen & Wroe 2007・Ecology 88:347"
    />
  );
};

const Role: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <RoleVerdictCard
      frame={f}
      backgroundVideoSrc={V("d")}
      credit="(placeholder clip)"
      question="ヒグマのロールは？"
      roles={[
        { id: "tank", name: "タンク", sub: "耐久特化・低速", traits: ["HP（体重）が最大級", "動きは遅くてよい"] },
        { id: "bruiser", name: "ブルーザー", sub: "耐久＋近接火力＋機動", traits: ["タンク並みの耐久", "時速40〜50km"] },
        { id: "assassin", name: "アサシン", sub: "奇襲特化", traits: ["待ち伏せ・一撃"] },
      ]}
      verdictId="bruiser"
      verdictFrame={40}
      verdictNote="耐久はタンク級、でも時速50km。正体はブルーザー"
    />
  );
};

const Board: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <TierBoardScene
      frame={f}
      title="ヒグマ 最終判定"
      evaluationRule="4軸平均（S≥85）→ 外因ペナルティ（該当なし）"
      entries={[{ id: "bear", name: "ヒグマ", tier: "S", photoSrc: "", tag: "素点86.3・ブルーザー", appearFrame: 20, videoSrc: V("a") }]}
      spotlightId="bear"
      spotlightSummary="質量ではゾウに勝てないが、北半球サーバーの総合力はS"
      backgroundVideoSrc={V("b")}
      backgroundCredit="(placeholder clip)"
    />
  );
};

export const BrownBearKitPreview: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={120}><Stats /></Sequence>
    <Sequence from={120} durationInFrames={120}><Compare /></Sequence>
    <Sequence from={240} durationInFrames={120}><Role /></Sequence>
    <Sequence from={360} durationInFrames={120}><Board /></Sequence>
  </AbsoluteFill>
);
