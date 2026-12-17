import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { PureSceneProps } from "../../core/types";
import { TOKENS } from "../../core/tokens";
import { lerp } from "../../core/prng";
import { CalloutItem, DocumentaryHud } from "../hud/DocumentaryHud";
import { createClayMaterial, createXrayMaterial } from "../models/AnimatedModel";

/**
 * 関節駆動のプロシージャル草食動物（ウシ）＋ 体内4区画胃（ルーメン発光）モデル
 * ※studio/public/models/cow.glb を配置すれば <AnimatedModel src="models/cow.glb" lookMode="xray" /> へそのまま置換可能。
 */
const ArticulatedXrayCow: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const t = frame / fps;
  const walkCycle = t * Math.PI * 2.2;

  const xrayMat = useMemo(() => createXrayMaterial("#38BDF8", 0.76), []);

  // Leg swing angles (diagonal quadruped gait)
  const flLeg = Math.sin(walkCycle) * 0.34;
  const brLeg = Math.sin(walkCycle) * 0.34;
  const frLeg = Math.sin(walkCycle + Math.PI) * 0.34;
  const blLeg = Math.sin(walkCycle + Math.PI) * 0.34;
  const bodyBob = Math.abs(Math.sin(walkCycle)) * 0.045;
  const headNod = Math.sin(walkCycle * 0.5) * 0.08;
  const rumenPulse = 1.0 + Math.sin(t * 4.0) * 0.035;

  return (
    <group position={[-0.45, -0.35 + bodyBob, 0]} rotation={[0, -0.25, 0]}>
      {/* Torso (X-ray translucent body shell) */}
      <mesh
        position={[0, 1.38, 0]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[1.05, 1.0, 0.82]}
        material={xrayMat}
      >
        <capsuleGeometry args={[0.56, 1.38, 16, 28]} />
      </mesh>

      {/* Neck & Head */}
      <group position={[1.18, 1.62, 0]} rotation={[0, 0, -0.25 + headNod]}>
        <mesh position={[0.18, 0.12, 0]} rotation={[0, 0, -0.55]} material={xrayMat}>
          <capsuleGeometry args={[0.28, 0.55, 10, 20]} />
        </mesh>
        {/* Skull / Snout */}
        <mesh position={[0.58, 0.16, 0]} rotation={[0, 0, Math.PI / 2.4]} material={xrayMat}>
          <capsuleGeometry args={[0.2, 0.36, 10, 18]} />
        </mesh>
        {/* Horns */}
        <mesh position={[0.42, 0.42, 0.22]} rotation={[0.4, 0, -0.3]} material={xrayMat}>
          <coneGeometry args={[0.045, 0.36, 10]} />
        </mesh>
        <mesh position={[0.42, 0.42, -0.22]} rotation={[-0.4, 0, -0.3]} material={xrayMat}>
          <coneGeometry args={[0.045, 0.36, 10]} />
        </mesh>
      </group>

      {/* 4 Articulated Legs */}
      {/* Front-Left */}
      <group position={[0.72, 1.05, 0.32]} rotation={[0, 0, flLeg]}>
        <mesh position={[0, -0.48, 0]} material={xrayMat}>
          <capsuleGeometry args={[0.11, 0.82, 8, 14]} />
        </mesh>
      </group>
      {/* Front-Right */}
      <group position={[0.72, 1.05, -0.32]} rotation={[0, 0, frLeg]}>
        <mesh position={[0, -0.48, 0]} material={xrayMat}>
          <capsuleGeometry args={[0.11, 0.82, 8, 14]} />
        </mesh>
      </group>
      {/* Back-Left */}
      <group position={[-0.76, 1.05, 0.32]} rotation={[0, 0, blLeg]}>
        <mesh position={[0, -0.48, 0]} material={xrayMat}>
          <capsuleGeometry args={[0.12, 0.82, 8, 14]} />
        </mesh>
      </group>
      {/* Back-Right */}
      <group position={[-0.76, 1.05, -0.32]} rotation={[0, 0, brLeg]}>
        <mesh position={[0, -0.48, 0]} material={xrayMat}>
          <capsuleGeometry args={[0.12, 0.82, 8, 14]} />
        </mesh>
      </group>

      {/* Tail */}
      <group position={[-1.22, 1.48, 0]} rotation={[0, 0, 0.35 + Math.sin(walkCycle) * 0.12]}>
        <mesh position={[-0.18, -0.38, 0]} material={xrayMat}>
          <capsuleGeometry args={[0.04, 0.68, 6, 10]} />
        </mesh>
      </group>

      {/* === INTERNAL ANATOMY (Highlighted inside the translucent body!) === */}
      {/* Spine line */}
      <mesh position={[0.05, 1.82, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 2.15, 12]} />
        <meshStandardMaterial
          color="#E2E8F0"
          emissive="#94A3B8"
          emissiveIntensity={0.45}
          roughness={0.5}
        />
      </mesh>

      {/* Esophagus (食道) */}
      <mesh position={[0.92, 1.54, 0]} rotation={[0, 0, 1.15]}>
        <cylinderGeometry args={[0.045, 0.045, 0.92, 12]} />
        <meshStandardMaterial
          color="#4ADE80"
          emissive="#22C55E"
          emissiveIntensity={0.85}
        />
      </mesh>

      {/* Rumen (第一胃・ルーメン — Hero glowing organ, pulsing gently) */}
      <mesh
        position={[-0.24, 1.34, 0.06]}
        scale={[1.18 * rumenPulse, 0.92 * rumenPulse, 0.85 * rumenPulse]}
      >
        <sphereGeometry args={[0.42, 28, 24]} />
        <meshPhysicalMaterial
          color="#F59E0B"
          emissive="#D97706"
          emissiveIntensity={1.15}
          roughness={0.3}
          clearcoat={0.5}
        />
      </mesh>

      {/* Reticulum / Omasum / Abomasum (第二〜第四胃) */}
      <mesh position={[0.38, 1.18, -0.04]} scale={[1.0, 0.85, 0.85]}>
        <sphereGeometry args={[0.22, 20, 18]} />
        <meshStandardMaterial
          color="#4ADE80"
          emissive="#16A34A"
          emissiveIntensity={0.85}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
};

/**
 * 比較用・クレイ模型調の人間シルエット（身長 1.70m スケール基準・歩行モーション付）
 */
const ClayHumanScaleRef: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const t = frame / fps;
  const walk = t * Math.PI * 2.2;
  const clayMat = useMemo(() => createClayMaterial("#94A3B8"), []);

  return (
    <group position={[2.25, -0.35, -0.45]} rotation={[0, -0.35, 0]}>
      {/* Head */}
      <mesh position={[0, 1.62, 0]} material={clayMat}>
        <sphereGeometry args={[0.115, 18, 16]} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 1.18, 0]} material={clayMat}>
        <capsuleGeometry args={[0.17, 0.44, 10, 16]} />
      </mesh>
      {/* Arms */}
      <group position={[0.24, 1.38, 0]} rotation={[Math.sin(walk) * 0.25, 0, -0.1]}>
        <mesh position={[0, -0.26, 0]} material={clayMat}>
          <capsuleGeometry args={[0.055, 0.44, 8, 12]} />
        </mesh>
      </group>
      <group position={[-0.24, 1.38, 0]} rotation={[-Math.sin(walk) * 0.25, 0, 0.1]}>
        <mesh position={[0, -0.26, 0]} material={clayMat}>
          <capsuleGeometry args={[0.055, 0.44, 8, 12]} />
        </mesh>
      </group>
      {/* Legs */}
      <group position={[0.1, 0.85, 0]} rotation={[-Math.sin(walk) * 0.28, 0, 0]}>
        <mesh position={[0, -0.42, 0]} material={clayMat}>
          <capsuleGeometry args={[0.072, 0.72, 8, 12]} />
        </mesh>
      </group>
      <group position={[-0.1, 0.85, 0]} rotation={[Math.sin(walk) * 0.28, 0, 0]}>
        <mesh position={[0, -0.42, 0]} material={clayMat}>
          <capsuleGeometry args={[0.072, 0.72, 8, 12]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 動物（X線体内透視＋歩行）× 人間（クレイ模型スケール比較）LookDev シーン
 */
export const AnatomyXrayLookDevScene: React.FC<PureSceneProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
}) => {
  const progress = frame / Math.max(1, durationInFrames - 1);

  const callouts: CalloutItem[] = [
    {
      id: "rumen",
      targetX: 830,
      targetY: 540,
      labelX: 485,
      labelY: 430,
      title: "第一胃（ルーメン）",
      detail: "体積150〜200Lに達する巨大な発酵タンク。微生物が繊維を分解",
      accentColor: TOKENS.colors.accentMicrobe,
      appearFrame: 16,
    },
    {
      id: "esophagus",
      targetX: 1035,
      targetY: 475,
      labelX: 1365,
      labelY: 320,
      title: "X線・体内透視シェーダー",
      detail: "歩く動物(.glb)の体表を半透明化し、実写では撮れない体内構造を可視化",
      accentColor: TOKENS.colors.accentTerrain,
      appearFrame: 34,
    },
    {
      id: "human",
      targetX: 1320,
      targetY: 575,
      labelX: 1395,
      labelY: 660,
      title: "クレイ模型・人間スケール基準",
      detail: "身長 170cm の人型モデルを併置し、大型草食動物の体格差を直感的に比較",
      accentColor: TOKENS.colors.accentAlpine,
      appearFrame: 52,
    },
  ];

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        background:
          "radial-gradient(circle at 46% 52%, #0F1D2E 0%, #050911 80%)",
        overflow: "hidden",
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{
          position: [lerp(-0.4, 0.5, progress), 1.65, 6.2],
          fov: 35,
          near: 0.1,
          far: 50,
        }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={1.8} color="#F8FAFC" />
        <directionalLight position={[-6, 4, -4]} intensity={1.1} color="#38BDF8" />

        {/* Scientific studio floor grid */}
        <gridHelper
          args={[14, 28, "#1E3A5F", "#0F2035"]}
          position={[0.4, -0.35, 0]}
        />

        <ArticulatedXrayCow frame={frame} fps={fps} />
        <ClayHumanScaleRef frame={frame} fps={fps} />
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="ANIMATED MODEL LOOKDEV • X-RAY & CLAY"
        title="動物体内透視 × 人間スケール比較"
        subtitle="決定論的ボーン歩行アニメーション＋X線透視シェーダー＋クレイ模型ルック検証"
        accentColor={TOKENS.colors.accentTerrain}
        callouts={callouts}
        legend={[
          { label: "X線体表シェーダー", color: TOKENS.colors.accentTerrain },
          { label: "第一胃 (ルーメン)", color: TOKENS.colors.accentMicrobe },
          { label: "消化管経路", color: TOKENS.colors.accentBio },
          { label: "クレイ比較基準", color: "#94A3B8" },
        ]}
        scientificNote="※模式図｜studio/public/models/*.glb を配置すれば Quaternius / Mixamo モデルへそのまま切替可能"
      />
    </div>
  );
};
