import React from "react";
import { Composition, Still } from "remotion";
import timeline from "./data/timeline.json";
import { OtterFullComposition } from "./OtterFull";
import { OtterThumbnail } from "./OtterThumbnail";
import { OtterThumbnailChannel } from "./OtterThumbnailChannel";
import { OtterThumbA, OtterThumbB, OtterThumbC } from "./OtterThumbnailVariants";
import { OtterThumbnailFinal } from "./OtterThumbnailFinal";

/** ニホンカワウソ回専用のエントリ（既存 Root.tsx は変更しない） */
export const OtterRoot: React.FC = () => (
  <>
    <Composition id="Otter-Full-Documentary" component={OtterFullComposition} durationInFrames={timeline.total_frames} fps={30} width={1920} height={1080} />
    <Still id="Thumbnail-Otter-FieldNote" component={OtterThumbnail} width={1920} height={1080} />
    <Still id="Thumbnail-Otter-Channel" component={OtterThumbnailChannel} width={1920} height={1080} />
    <Still id="Thumbnail-Otter-A" component={OtterThumbA} width={1920} height={1080} />
    <Still id="Thumbnail-Otter-B" component={OtterThumbB} width={1920} height={1080} />
    <Still id="Thumbnail-Otter-C" component={OtterThumbC} width={1920} height={1080} />
    <Still id="Thumbnail-Otter-Final" component={OtterThumbnailFinal} width={1920} height={1080} />
  </>
);
