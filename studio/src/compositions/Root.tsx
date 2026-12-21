import React from "react";
import { Composition, useCurrentFrame, useVideoConfig } from "remotion";
import { TOKENS } from "../core/tokens";
import { TerrainLookDevScene } from "../kit/terrain/TerrainLookDev";
import { BioMacroLookDevScene } from "../kit/bio/BioMacroLookDev";
import { AnatomyXrayLookDevScene } from "../kit/bio/AnatomyXrayLookDev";
import { IonChannelMacroScene } from "../kit/bio/IonChannelMacroScene";
import { ModelShowcaseLookDevScene } from "../kit/models/ModelShowcaseLookDev";
import { PilotCh02Composition } from "./PilotCh02";
import { VenomThumbnailComposition } from "./VenomThumbnail";
import { DeepseaThumbnailComposition } from "./DeepseaThumbnail";
import { ParasiteThumbnailComposition } from "./ParasiteThumbnail";
import { CamouflageThumbnailComposition } from "./CamouflageThumbnail";
import { ConvergentThumbnailComposition } from "./ConvergentThumbnail";
import { ImmortalThumbnailComposition } from "./ImmortalThumbnail";
import { VenomFullDocumentaryComposition } from "./VenomFullDocumentary";
import { DeepseaFullDocumentaryComposition } from "./DeepseaFullDocumentary";
import { ParasiteFullDocumentaryComposition } from "./ParasiteFullDocumentary";
import { CamouflageFullDocumentaryComposition } from "./CamouflageFullDocumentary";
import { ConvergentFullDocumentaryComposition } from "./ConvergentFullDocumentary";
import { ImmortalFullDocumentaryComposition } from "./ImmortalFullDocumentary";
import { GamifyLookDevComposition } from "./GamifyLookDev";
import { BrownBearKitPreview } from "./BrownBearKitPreview";
import { BrownBearFullDocumentaryComposition } from "./BrownBearFullDocumentary";
import { GrayWolfChapter1 } from "./GrayWolfChapter1";
import { GrayWolfFull } from "./GrayWolfFull";
import { GrayWolfAudioOnly } from "./GrayWolfAudioOnly";
import grayWolfFullData from "../data/grayWolfFullData.json";
import brownBearTimeline from "../data/brownBearTimeline.json";
import { DeepseaTierFullDocumentaryComposition } from "./DeepseaTierFullDocumentary";
import { DeepseaTierShortsComposition } from "./DeepseaTierShorts";
import {
  DeepseaTierThumbHook,
  DeepseaTierThumbHorizontalS,
  DeepseaTierThumbStat,
  DeepseaTierThumbTier,
} from "./DeepseaTierThumbnails";
import deepseaTierTimeline from "../data/deepseaTierTimeline.json";
import deepseaTierShortsTimeline from "../data/deepseaTierShortsTimeline.json";
import { CarnivoreTierFullDocumentaryComposition } from "./CarnivoreTierFullDocumentary";
import { CarnivoreTierShortsComposition } from "./CarnivoreTierShorts";
import {
  CarnivoreTierThumbHook,
  CarnivoreTierThumbHorizontalS,
  CarnivoreTierThumbStat,
  CarnivoreTierThumbTier,
} from "./CarnivoreTierThumbnails";
import carnivoreTierTimeline from "../data/carnivoreTierTimeline.json";
import carnivoreTierShortsTimeline from "../data/carnivoreTierShortsTimeline.json";
import { OceanApexTierFullDocumentaryComposition } from "./OceanApexTierFullDocumentary";
import { OceanApexTierShortsComposition } from "./OceanApexTierShorts";
import {
  OceanApexTierThumbHorizontalS,
  OceanApexTierThumbRaid,
  OceanApexTierThumbVs,
} from "./OceanApexTierThumbnails";
import oceanApexTierTimeline from "../data/oceanApexTierTimeline.json";
import oceanApexTierShortsTimeline from "../data/oceanApexTierShortsTimeline.json";
import venomTimeline from "../data/venomTimeline.json";
import deepseaTimeline from "../data/deepseaTimeline.json";
import parasiteTimeline from "../data/parasiteTimeline.json";
import camouflageTimeline from "../data/camouflageTimeline.json";
import convergentTimeline from "../data/convergentTimeline.json";
import immortalTimeline from "../data/immortalTimeline.json";

const TerrainComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  return (
    <TerrainLookDevScene
      frame={frame}
      fps={fps}
      durationInFrames={durationInFrames}
      width={width}
      height={height}
      seed={42}
    />
  );
};

const BioMacroComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  return (
    <BioMacroLookDevScene
      frame={frame}
      fps={fps}
      durationInFrames={durationInFrames}
      width={width}
      height={height}
      seed={42}
    />
  );
};

const AnatomyXrayComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  return (
    <AnatomyXrayLookDevScene
      frame={frame}
      fps={fps}
      durationInFrames={durationInFrames}
      width={width}
      height={height}
      seed={42}
    />
  );
};

const ModelShowcaseComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  return (
    <ModelShowcaseLookDevScene
      frame={frame}
      fps={fps}
      durationInFrames={durationInFrames}
      width={width}
      height={height}
      seed={42}
    />
  );
};

const VenomTtxComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  return (
    <IonChannelMacroScene
      mode="ttx_block"
      frame={frame}
      fps={fps}
      durationInFrames={durationInFrames}
      width={width}
      height={height}
      seed={102}
    />
  );
};

const VenomBtxComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  return (
    <IonChannelMacroScene
      mode="btx_open"
      frame={frame}
      fps={fps}
      durationInFrames={durationInFrames}
      width={width}
      height={height}
      seed={103}
    />
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LookDev-Terrain"
        component={TerrainComposition}
        durationInFrames={150}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="LookDev-BioMacro"
        component={BioMacroComposition}
        durationInFrames={180}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Pilot-CH02-Herbivores"
        component={PilotCh02Composition}
        durationInFrames={450}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="LookDev-AnatomyXray"
        component={AnatomyXrayComposition}
        durationInFrames={150}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="LookDev-GeneratedModel"
        component={ModelShowcaseComposition}
        durationInFrames={150}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Venom-TTX-Block"
        component={VenomTtxComposition}
        durationInFrames={180}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Venom-BTX-Open"
        component={VenomBtxComposition}
        durationInFrames={180}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-Venom"
        component={VenomThumbnailComposition}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-Deepsea"
        component={DeepseaThumbnailComposition}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-Parasite"
        component={ParasiteThumbnailComposition}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-Camouflage"
        component={CamouflageThumbnailComposition}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-Convergent"
        component={ConvergentThumbnailComposition}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-Immortal"
        component={ImmortalThumbnailComposition}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Venom-Full-Documentary"
        component={VenomFullDocumentaryComposition}
        durationInFrames={venomTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Deepsea-Full-Documentary"
        component={DeepseaFullDocumentaryComposition}
        durationInFrames={deepseaTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Parasite-Full-Documentary"
        component={ParasiteFullDocumentaryComposition}
        durationInFrames={parasiteTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Camouflage-Full-Documentary"
        component={CamouflageFullDocumentaryComposition}
        durationInFrames={camouflageTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Convergent-Full-Documentary"
        component={ConvergentFullDocumentaryComposition}
        durationInFrames={convergentTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Immortal-Full-Documentary"
        component={ImmortalFullDocumentaryComposition}
        durationInFrames={immortalTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="BrownBear-Full"
        component={BrownBearFullDocumentaryComposition}
        durationInFrames={brownBearTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="BrownBear-Kit-Preview"
        component={BrownBearKitPreview}
        durationInFrames={480}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Gamify-UI-LookDev"
        component={GamifyLookDevComposition}
        durationInFrames={450}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-DeepseaTier-Hook"
        component={DeepseaTierThumbHook}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-DeepseaTier-Tier"
        component={DeepseaTierThumbTier}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-DeepseaTier-Stat"
        component={DeepseaTierThumbStat}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-DeepseaTier-HorizontalS"
        component={DeepseaTierThumbHorizontalS}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="DeepseaTier-Full-Documentary"
        component={DeepseaTierFullDocumentaryComposition}
        durationInFrames={deepseaTierTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="DeepseaTier-Shorts"
        component={DeepseaTierShortsComposition}
        durationInFrames={deepseaTierShortsTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="Thumbnail-CarnivoreTier-Hook"
        component={CarnivoreTierThumbHook}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-CarnivoreTier-Tier"
        component={CarnivoreTierThumbTier}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-CarnivoreTier-Stat"
        component={CarnivoreTierThumbStat}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-CarnivoreTier-HorizontalS"
        component={CarnivoreTierThumbHorizontalS}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="CarnivoreTier-Full-Documentary"
        component={CarnivoreTierFullDocumentaryComposition}
        durationInFrames={carnivoreTierTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="CarnivoreTier-Shorts"
        component={CarnivoreTierShortsComposition}
        durationInFrames={carnivoreTierShortsTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="Thumbnail-OceanApexTier-HorizontalS"
        component={OceanApexTierThumbHorizontalS}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-OceanApexTier-Vs"
        component={OceanApexTierThumbVs}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="Thumbnail-OceanApexTier-Raid"
        component={OceanApexTierThumbRaid}
        durationInFrames={1}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="OceanApexTier-Full-Documentary"
        component={OceanApexTierFullDocumentaryComposition}
        durationInFrames={oceanApexTierTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="OceanApexTier-Shorts"
        component={OceanApexTierShortsComposition}
        durationInFrames={oceanApexTierShortsTimeline.total_frames}
        fps={TOKENS.video.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="GrayWolf-Chapter1"
        component={GrayWolfChapter1}
        durationInFrames={1200}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="GrayWolf-Full"
        component={GrayWolfFull}
        durationInFrames={grayWolfFullData.totalFrames}
        fps={TOKENS.video.fps}
        width={TOKENS.video.width}
        height={TOKENS.video.height}
      />
      <Composition
        id="GrayWolf-Audio"
        component={GrayWolfAudioOnly}
        durationInFrames={grayWolfFullData.totalFrames}
        fps={TOKENS.video.fps}
        width={320}
        height={180}
      />
    </>
  );
};
