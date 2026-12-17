import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { PureSceneProps } from "../../core/types";
import { TOKENS } from "../../core/tokens";
import { lerp } from "../../core/prng";
import { AnimatedModel, useGlbAsset } from "./AnimatedModel";
import { CalloutItem, DocumentaryHud } from "../hud/DocumentaryHud";

/**
 * Colab (Hunyuan3D-2mini) で生成した実 .glb モデルを 3 角度・2 ルックで検証するシーン
 */
export const ModelShowcaseLookDevScene: React.FC<PureSceneProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
}) => {
  const gltf = useGlbAsset("models/cow_rumen_01.glb");
  const progress = frame / Math.max(1, durationInFrames - 1);
  const spin = lerp(-0.35, Math.PI * 1.65, progress);

  const callouts: CalloutItem[] = [
    {
      id: "clay-front",
      targetX: 540,
      targetY: 500,
      labelX: 390,
      labelY: 365,
      title: "クレイ模型ルック（正面）",
      detail: "サイズ比較・骨格比較に最適なマット質感（リムライト強調）",
      accentColor: TOKENS.colors.accentAlpine,
      appearFrame: 10,
    },
    {
      id: "xray-hero",
      targetX: 960,
      targetY: 465,
      labelX: 1320,
      labelY: 310,
      title: "X線・体内透視ルック（回転）",
      detail: "Hunyuan3D-2mini 生成 .glb にフレネル透視シェーダーを自動適用",
      accentColor: TOKENS.colors.accentTerrain,
      appearFrame: 18,
    },
    {
      id: "clay-back",
      targetX: 1380,
      targetY: 545,
      labelX: 1410,
      labelY: 665,
      title: "背面メッシュ品質確認",
      detail: "単一正面画像から自動推論された背面形状・Aポーズ分離の検証",
      accentColor: TOKENS.colors.accentBio,
      appearFrame: 26,
    },
  ];

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        background:
          "radial-gradient(circle at 50% 48%, #102033 0%, #050911 82%)",
        overflow: "hidden",
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 0.25, 4.8], fov: 34, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.48} />
        <directionalLight position={[4, 7, 5]} intensity={2.2} color="#FFF7ED" />
        <directionalLight position={[-5, 4, -3]} intensity={1.4} color="#38BDF8" />
        <directionalLight position={[0, 3, -5]} intensity={1.2} color="#94A3B8" />

        <group position={[0, -0.82, 0]}>
          {/* Studio floor grid */}
          <gridHelper args={[12, 24, "#1E3A5F", "#0F2035"]} position={[0, 0, 0]} />

          {/* Left: Matte Clay Front */}
          <AnimatedModel
            gltf={gltf}
            frame={frame}
            fps={fps}
            lookMode="clay"
            tintColor="#CBD5E1"
            position={[-1.35, 0, 0]}
            rotation={[0, 0.2 + spin * 0.25, 0]}
            scale={1.0}
          />

          {/* Center Hero: X-Ray Fresnel Turntable */}
          <AnimatedModel
            gltf={gltf}
            frame={frame}
            fps={fps}
            lookMode="xray"
            tintColor="#38BDF8"
            position={[0, 0, 0.25]}
            rotation={[0, spin, 0]}
            scale={1.06}
          />

          {/* Right: Matte Clay Back View */}
          <AnimatedModel
            gltf={gltf}
            frame={frame}
            fps={fps}
            lookMode="clay"
            tintColor="#94A3B8"
            position={[1.35, 0, 0]}
            rotation={[0, Math.PI - 0.2 + spin * 0.25, 0]}
            scale={1.0}
          />
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="COLAB AI 3D MODEL • LIVE VERIFICATION"
        title="生成3Dモデル（Hunyuan3D-2mini）実描画検証"
        subtitle="studio/public/models/cow_rumen_01.glb を Remotion + Three.js で 3 ルック同時レンダリング"
        accentColor={TOKENS.colors.accentTerrain}
        callouts={callouts}
        legend={[
          { label: "クレイ正面", color: "#CBD5E1" },
          { label: "X線透視（回転）", color: TOKENS.colors.accentTerrain },
          { label: "クレイ背面", color: "#94A3B8" },
        ]}
        scientificNote="※Colab 無料 T4 GPU で生成した .glb（2.28 MB）をローカル Remotion Studio で実描画"
      />
    </div>
  );
};
