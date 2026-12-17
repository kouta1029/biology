import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";
import { DocumentaryHud } from "../hud/DocumentaryHud";

const DARK_BIO_BG = "radial-gradient(circle at 50% 45%, #160A18 0%, #03050B 82%)";

/**
 * 全編連動：右端の「乗っ取りターゲットHUD（HIJACK TARGET）」
 */
export const ParasiteTargetHud: React.FC<{
  activeIndex: number; // 0: 遺伝子, 1: 筋肉, 2: 脳神経節, 3: 視覚・光
}> = ({ activeIndex }) => {
  const targets = [
    { label: "遺伝子", sub: "DNA模倣", color: "#FACC15" },
    { label: "筋肉繊維", sub: "脳を回避", color: "#FB7185" },
    { label: "脳神経節", sub: "逃走遮断", color: "#34D399" },
    { label: "走光性", sub: "視覚操作", color: "#38BDF8" },
  ];

  return (
    <div
      style={{
        position: "absolute",
        right: 30,
        top: 135,
        width: 112,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        pointerEvents: "none",
        fontFamily: TOKENS.typography.fontSans,
        zIndex: 25,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: "0.14em",
          color: "#FB7185",
          textAlign: "center",
          textShadow: "0 2px 8px rgba(0,0,0,0.9)",
        }}
      >
        HIJACK TARGET
      </div>
      {targets.map((t, idx) => {
        const active = idx === activeIndex;
        return (
          <div
            key={t.label}
            style={{
              background: active ? "rgba(18, 10, 22, 0.92)" : "rgba(6, 10, 18, 0.65)",
              border: active ? `1.5px solid ${t.color}` : "1px solid rgba(148,163,184,0.22)",
              borderLeft: `4px solid ${active ? t.color : "#334155"}`,
              borderRadius: 8,
              padding: "9px 10px",
              opacity: active ? 1 : 0.52,
              boxShadow: active ? `0 0 18px ${t.color}33` : "none",
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 900, color: active ? "#F8FAFC" : "#94A3B8" }}>
              {t.label}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: active ? t.color : "#64748B", marginTop: 2 }}>
              {t.sub}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * CH01 (0 - 1683f): コールドオープン・3D神経ネットワーク上書き＆2大パラドックス提示
 */
export const ParasiteColdOpenScene: React.FC<{
  frame: number;
  durationInFrames: number;
}> = ({ frame, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  const hijackWave = smoothstep(120, 720, frame);
  const card1 = smoothstep(660, 720, frame);
  const card2 = smoothstep(900, 960, frame);
  const card3 = smoothstep(1270, 1330, frame);

  const nodes = useMemo(() => {
    const rand = createPrng(701);
    return Array.from({ length: 42 }, (_, i) => ({
      x: (rand() - 0.5) * 4.4,
      y: (rand() - 0.5) * 3.0,
      z: (rand() - 0.5) * 2.4,
      threshold: i / 42,
      r: 0.08 + rand() * 0.09,
    }));
  }, []);

  return (
    <AbsoluteFill style={{ background: DARK_BIO_BG, overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.3, lerp(6.6, 5.6, progress)], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 7, 6]} intensity={2.0} color="#F8FAFC" />
        <directionalLight position={[-5, -3, 4]} intensity={1.3} color="#FB7185" />

        {/* 3D Host Neural Network being hijacked from cyan -> crimson */}
        <group position={[lerp(0.2, 1.85, card1), 0.1, 0]} rotation={[0.15, progress * 1.1, 0]}>
          {nodes.map((n, idx) => {
            const infected = hijackWave > n.threshold;
            return (
              <mesh key={idx} position={[n.x, n.y, n.z]}>
                <sphereGeometry args={[n.r, 14, 12]} />
                <meshStandardMaterial
                  color={infected ? "#FB7185" : "#38BDF8"}
                  emissive={infected ? "#E11D48" : "#0284C7"}
                  emissiveIntensity={infected ? 1.8 : 1.0}
                />
              </mesh>
            );
          })}
          {/* Central Brain Core */}
          <mesh>
            <icosahedronGeometry args={[0.72, 2]} />
            <meshPhysicalMaterial
              color={hijackWave > 0.55 ? "#FB7185" : "#38BDF8"}
              emissive={hijackWave > 0.55 ? "#BE123C" : "#0369A1"}
              emissiveIntensity={0.8}
              wireframe
            />
          </mesh>
        </group>
      </ThreeCanvas>

      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY, color: "#F8FAFC" }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.2em", color: "#FB7185" }}>
          CHAPTER 01 • BIOLOGICAL HIJACKING
        </div>
        <div style={{ fontSize: 48, fontWeight: 900, marginTop: 6, textShadow: "0 6px 24px rgba(0,0,0,0.9)" }}>
          脳を持たない寄生生物が、宿主を操縦する
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: 255,
          width: 780,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div
          style={{
            opacity: card1,
            transform: `translateY(${(1 - card1) * 16}px)`,
            background: "rgba(18, 8, 22, 0.88)",
            border: "1px solid rgba(251, 113, 133, 0.55)",
            borderLeft: "5px solid #FB7185",
            borderRadius: 14,
            padding: "20px 26px",
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: "#FB7185", letterSpacing: "0.14em" }}>
            PARADOX 01 • 脳なき操縦者
          </div>
          <div style={{ fontSize: 27, fontWeight: 800, color: "#F8FAFC", marginTop: 6 }}>
            小さな糸クズやキノコが、昆虫を死の行動へ導く
          </div>
        </div>

        <div
          style={{
            opacity: card2,
            transform: `translateY(${(1 - card2) * 16}px)`,
            background: "rgba(8, 20, 34, 0.90)",
            border: "1px solid rgba(56, 189, 248, 0.55)",
            borderLeft: "5px solid #38BDF8",
            borderRadius: 14,
            padding: "20px 26px",
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: "#38BDF8", letterSpacing: "0.14em" }}>
            PARADOX 02 • 最新研究の衝撃
          </div>
          <div style={{ fontSize: 27, fontWeight: 800, color: "#F8FAFC", marginTop: 6 }}>
            ゾンビアリ菌は、実はアリの「脳」に侵入していなかった
          </div>
        </div>

        <div
          style={{
            opacity: card3,
            transform: `translateY(${(1 - card3) * 14}px)`,
            background: "rgba(26, 20, 8, 0.90)",
            border: "1px solid rgba(250, 204, 21, 0.6)",
            borderRadius: 14,
            padding: "18px 26px",
            fontSize: 22,
            fontWeight: 700,
            color: "#FEF08A",
          }}
        >
          遺伝子・筋肉・神経スイッチ——3つのハッキング手法を解き明かす
        </div>
      </div>

      <div style={{ position: "absolute", right: 165, bottom: TOKENS.video.safeMarginY, fontSize: 13, color: "#94A3B8" }}>
        ※神経ネットワーク乗っ取りの3D概念モデル
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH02 Part 2 (2240 - 3638f): ハリガネムシ 水平偏光＆遺伝子「水平伝播」3D DNA ミクロCG
 */
export const HorizontalGeneTransfer3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Gene transfer animation fires during P02_L04-L05 (470f+)
  const transferP = smoothstep(460, 740, frame);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #1A1608 0%, #03050B 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.5, 7.2], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#FEF9C3" />
        <directionalLight position={[-5, -2, 4]} intensity={1.2} color="#38BDF8" />

        {/* Left: Host Mantis DNA Helix (Emerald/Green) */}
        <group position={[-2.2, 0.1, 0]} rotation={[0, progress * 2.2, 0.15]}>
          {Array.from({ length: 18 }).map((_, i) => {
            const y = -2.0 + i * 0.23;
            const ang = i * 0.52;
            const x = Math.cos(ang) * 0.55;
            const z = Math.sin(ang) * 0.55;
            const isStolen = i >= 6 && i <= 11;
            return (
              <React.Fragment key={i}>
                <mesh position={[x, y, z]}>
                  <sphereGeometry args={[0.1, 12, 10]} />
                  <meshStandardMaterial
                    color={isStolen ? "#FACC15" : "#34D399"}
                    emissive={isStolen ? "#F59E0B" : "#059669"}
                    emissiveIntensity={1.4}
                  />
                </mesh>
                <mesh position={[-x, y, -z]}>
                  <sphereGeometry args={[0.1, 12, 10]} />
                  <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={1.1} />
                </mesh>
              </React.Fragment>
            );
          })}
        </group>

        {/* Flying Stolen Gene Packets moving Left -> Right (Horizontal Gene Transfer) */}
        {[0, 1, 2, 3, 4].map((idx) => {
          const t = Math.min(1, Math.max(0, transferP * 1.4 - idx * 0.12));
          const x = lerp(-1.8, 1.8, t);
          const y = Math.sin(t * Math.PI) * 0.85 + (idx - 2) * 0.25;
          return (
            <mesh key={idx} position={[x, y, 0.4]} scale={transferP > 0.02 ? 1 : 0.001}>
              <octahedronGeometry args={[0.15, 0]} />
              <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={2.2} />
            </mesh>
          );
        })}

        {/* Right: Horsehair Worm DNA Helix receiving stolen Mantis Genes */}
        <group position={[2.1, 0.1, 0]} rotation={[0, -progress * 2.2, -0.15]}>
          {Array.from({ length: 18 }).map((_, i) => {
            const y = -2.0 + i * 0.23;
            const ang = i * 0.52;
            const x = Math.cos(ang) * 0.55;
            const z = Math.sin(ang) * 0.55;
            const stolenSlot = i >= 6 && i <= 11 && transferP > 0.6;
            return (
              <React.Fragment key={i}>
                <mesh position={[x, y, z]}>
                  <sphereGeometry args={[0.1, 12, 10]} />
                  <meshStandardMaterial
                    color={stolenSlot ? "#FACC15" : "#FB7185"}
                    emissive={stolenSlot ? "#F59E0B" : "#E11D48"}
                    emissiveIntensity={stolenSlot ? 2.0 : 1.1}
                  />
                </mesh>
                <mesh position={[-x, y, -z]}>
                  <sphereGeometry args={[0.1, 12, 10]} />
                  <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={1.0} />
                </mesh>
              </React.Fragment>
            );
          })}
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 02 • HORIZONTAL GENE TRANSFER"
        title="宿主の設計図を盗む「遺伝子ハッキング」"
        subtitle="ハリガネムシのDNAに組み込まれたカマキリ由来の遺伝子（2023年最新研究）"
        accentColor="#FACC15"
        callouts={[
          {
            id: "polarized",
            targetX: 540,
            targetY: 500,
            labelX: 250,
            labelY: 300,
            title: "宿主カマキリのDNA",
            detail: "水面が反射する「水平偏光」へ引き寄せる行動変化の標的",
            accentColor: "#34D399",
            appearFrame: 40,
          },
          {
            id: "hgt",
            targetX: 960,
            targetY: 460,
            labelX: 960,
            labelY: 270,
            title: "数百個の遺伝子を水平伝播",
            detail: "進化の過程で宿主そっくりの遺伝子を獲得し模倣タンパク質を合成",
            accentColor: "#FACC15",
            appearFrame: 480,
          },
        ]}
        scientificNote="※模式図（Mishina et al., 2023 Current Biology に基づく遺伝子水平伝播の概念表現）"
      />
    </AbsoluteFill>
  );
};

/**
 * ★本作最大の3D X線ショーケース：CH03 Part 2 (4544 - 5833f) & CH07背景 (showHud={false})
 * ゾンビアリ菌：青い脳は完全に無傷のまま避け、赤い菌糸3Dネットワークが全身の筋肉繊維を操り人形のように包み込む！
 */
export const ZombieAntNetwork3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
  showHud?: boolean;
}> = ({ frame, fps, durationInFrames, showHud = true }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  const netP = showHud ? smoothstep(260, 560, frame) : 1.0;

  const muscleFibers = useMemo(() => {
    const rand = createPrng(313);
    return Array.from({ length: 28 }, (_, i) => ({
      x: -1.6 + (i % 14) * 0.24,
      y: (rand() - 0.5) * 0.72,
      z: (rand() - 0.5) * 0.65,
      rotZ: (rand() - 0.5) * 0.4,
    }));
  }, []);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #1C0A14 0%, #03050B 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.9, 6.2], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#FFF1F2" />
        <directionalLight position={[-5, 2, 4]} intensity={1.3} color="#38BDF8" />
        <gridHelper args={[16, 32, "#4C1D2F", "#12060C"]} position={[0, -1.25, 0]} />

        <group rotation={[0.12, lerp(-0.35, 0.35, progress), 0]}>
          {/* Ant Head Shell (Translucent X-Ray) */}
          <mesh position={[1.45, 0.25, 0]} scale={[0.82, 0.72, 0.75]}>
            <sphereGeometry args={[1, 24, 20]} />
            <meshPhysicalMaterial color="#94A3B8" transparent opacity={0.22} wireframe />
          </mesh>

          {/* INTACT BLUE BRAIN (completely untouched by fungus!) */}
          <mesh position={[1.48, 0.32, 0]}>
            <icosahedronGeometry args={[0.38, 2]} />
            <meshStandardMaterial color="#38BDF8" emissive="#00E5FF" emissiveIntensity={1.85} />
          </mesh>

          {/* Ant Thorax & Abdomen X-Ray Envelope */}
          <mesh position={[0.05, 0.05, 0]} scale={[1.15, 0.62, 0.58]}>
            <sphereGeometry args={[1, 24, 18]} />
            <meshPhysicalMaterial color="#94A3B8" transparent opacity={0.18} wireframe />
          </mesh>
          <mesh position={[-1.65, -0.1, 0]} scale={[1.1, 0.72, 0.68]}>
            <sphereGeometry args={[1, 24, 18]} />
            <meshPhysicalMaterial color="#94A3B8" transparent opacity={0.18} wireframe />
          </mesh>

          {/* Crimson Fungal Hyphae 3D Mesh wrapping ONLY the muscles (bypassing brain!) */}
          {muscleFibers.map((f, idx) => (
            <group key={idx} position={[f.x, f.y, f.z]} rotation={[0, 0, f.rotZ]} scale={Math.max(0.001, netP)}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.045, 0.045, 0.85, 8]} />
                <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={1.65} />
              </mesh>
              <mesh position={[0.25, 0.08, 0]}>
                <sphereGeometry args={[0.075, 10, 8]} />
                <meshStandardMaterial color="#FDA4AF" emissive="#F43F5E" emissiveIntensity={1.8} />
              </mesh>
            </group>
          ))}

          {/* Fungal Stalk Sprouting from Back of Head */}
          <mesh position={[1.15, 1.35, 0]} rotation={[0, 0, 0.22]} scale={[1, Math.max(0.001, netP), 1]}>
            <cylinderGeometry args={[0.05, 0.09, 1.9, 12]} />
            <meshStandardMaterial color="#FB7185" emissive="#BE123C" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </ThreeCanvas>

      {showHud && (
        <DocumentaryHud
          frame={frame}
          fps={fps}
          kicker="CHAPTER 03 • 3D PUPPETEER NETWORK"
          title="菌は「脳」を避けて筋肉を操る"
          subtitle="3次元電子顕微鏡解析（2017年 PNAS）が明かした操り人形メカニズム"
          accentColor="#FB7185"
          callouts={[
            {
              id: "brain",
              targetX: 1230,
              targetY: 460,
              labelX: 1320,
              labelY: 280,
              title: "無傷のまま残された「脳」",
              detail: "菌糸は脳細胞にはほとんど侵入せず、宿主の意識を残したままにする",
              accentColor: "#00E5FF",
              appearFrame: 320,
            },
            {
              id: "muscles",
              targetX: 860,
              targetY: 540,
              labelX: 340,
              labelY: 320,
              title: "全身の筋肉を包む菌糸ネットワーク",
              detail: "筋肉繊維と神経のつなぎ目を直接囲み、操り人形のように顎をロック",
              accentColor: "#FB7185",
              appearFrame: 460,
            },
          ]}
          scientificNote="※模式図（Fredericksen et al., 2017 PNAS に基づく3D菌糸ネットワーク概念表現）"
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * CH04 Part 2 (6504 - 7748f): エメラルドゴキブリバチ 2段階刺針＆脳オクトパミン遮断 3D
 */
export const JewelWaspSurgery3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // 1st sting (thoracic ganglion): 30-260f; 2nd sting (brain escape switch): 320-620f
  const sting1 = smoothstep(20, 140, frame);
  const sting2 = smoothstep(320, 480, frame);
  const switchOff = smoothstep(500, 620, frame);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #07221B 0%, #02060B 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.85, 6.2], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.1} color="#ECFDF5" />
        <directionalLight position={[-5, 2, 4]} intensity={1.3} color="#34D399" />

        <group rotation={[0.1, lerp(-0.22, 0.22, progress), 0]}>
          {/* Host Head & Thorax X-Ray Silhouette */}
          <mesh position={[1.15, 0.05, 0]} scale={[0.95, 0.82, 0.8]}>
            <sphereGeometry args={[1, 26, 20]} />
            <meshPhysicalMaterial color="#64748B" transparent opacity={0.22} wireframe />
          </mesh>
          <mesh position={[-0.75, -0.05, 0]} scale={[1.35, 0.72, 0.72]}>
            <sphereGeometry args={[1, 26, 20]} />
            <meshPhysicalMaterial color="#64748B" transparent opacity={0.22} wireframe />
          </mesh>

          {/* 1st Target: Thoracic Ganglion (turns dim amber when paralyzed) */}
          <mesh position={[-0.55, -0.05, 0]}>
            <sphereGeometry args={[0.28, 18, 16]} />
            <meshStandardMaterial
              color={sting1 > 0.5 ? "#FACC15" : "#38BDF8"}
              emissive={sting1 > 0.5 ? "#CA8A04" : "#0284C7"}
              emissiveIntensity={1.5}
            />
          </mesh>

          {/* 2nd Target: Brain Escape Switch (Octopamine -> turns off!) */}
          <mesh position={[1.15, 0.12, 0]}>
            <sphereGeometry args={[0.34, 20, 18]} />
            <meshStandardMaterial
              color={switchOff > 0.5 ? "#475569" : "#34D399"}
              emissive={switchOff > 0.5 ? "#1E293B" : "#10B981"}
              emissiveIntensity={lerp(2.0, 0.35, switchOff)}
            />
          </mesh>

          {/* Precision Stinger Needle targeting Ganglion 1 -> Brain 2 */}
          <group
            position={[
              lerp(-0.55, 1.15, sting2),
              lerp(1.9, 0.68, Math.max(sting1, sting2)),
              0,
            ]}
          >
            <mesh>
              <coneGeometry args={[0.08, 1.15, 12]} />
              <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={2.0} />
            </mesh>
          </group>
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 04 • PRECISION NEUROSURGERY"
        title="脳の「逃走スイッチ」だけを遮断"
        subtitle="エメラルドゴキブリバチによるピンポイント化学手術"
        accentColor="#34D399"
        callouts={[
          {
            id: "sting1",
            targetX: 830,
            targetY: 560,
            labelX: 340,
            labelY: 320,
            title: "第1刺針：胸の神経節",
            detail: "前脚を一時麻痺させて抵抗を完全に止める",
            accentColor: "#FACC15",
            appearFrame: 35,
          },
          {
            id: "sting2",
            targetX: 1170,
            targetY: 510,
            labelX: 1300,
            labelY: 310,
            title: "第2刺針：脳のオクトパミン遮断",
            detail: "歩く力は残したまま「逃げる意思」だけをピンポイントでオフにする",
            accentColor: "#34D399",
            appearFrame: 380,
          },
        ]}
        scientificNote="※模式図（エメラルドゴキブリバチの2段階刺針・神経遮断の3D概念表現）"
      />
    </AbsoluteFill>
  );
};

/**
 * CH06 (9086 - 10925f): 進化生物学「延長された表現型（Extended Phenotype）」2D+図解
 */
export const ExtendedPhenotypeScene: React.FC<{ frame: number }> = ({ frame }) => {
  const step1 = smoothstep(180, 260, frame);
  const step2 = smoothstep(640, 720, frame);
  const step3 = smoothstep(930, 1020, frame);

  return (
    <AbsoluteFill style={{ background: DARK_BIO_BG, fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#38BDF8" }}>
          CHAPTER 06 • EXTENDED PHENOTYPE
        </div>
        <div style={{ fontSize: 42, fontWeight: 900, marginTop: 6 }}>
          なぜ「脳を自作する」より「宿主をハッキング」するのか？
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: 165,
          top: 220,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div
          style={{
            opacity: lerp(0.25, 1, step1),
            background: "rgba(10, 18, 32, 0.88)",
            border: "1px solid rgba(56, 189, 248, 0.45)",
            borderLeft: "5px solid #38BDF8",
            borderRadius: 14,
            padding: "24px 30px",
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 700, color: "#38BDF8" }}>CONCEPT • 延長された表現型（リチャード・ドーキンス）</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 6 }}>
            遺伝子の影響力は、自分の体の外側——「宿主の行動」にまで及ぶ
          </div>
        </div>

        <div
          style={{
            opacity: lerp(0.25, 1, step2),
            background: "rgba(22, 12, 24, 0.88)",
            border: "1px solid rgba(251, 113, 133, 0.45)",
            borderLeft: "5px solid #FB7185",
            borderRadius: 14,
            padding: "24px 30px",
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 700, color: "#FB7185" }}>COST vs BENEFIT • 究極の省エネ戦略</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 6 }}>
            巨大な体や脳を自作せず、宿主の「既存の神経・筋肉配線」へ分子で相乗りする
          </div>
        </div>

        <div
          style={{
            opacity: lerp(0.25, 1, step3),
            background: "rgba(24, 20, 10, 0.90)",
            border: "1px solid rgba(250, 204, 21, 0.55)",
            borderLeft: "5px solid #FACC15",
            borderRadius: 14,
            padding: "24px 30px",
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 700, color: "#FACC15" }}>EVOLUTION • 数千万年の自然選択</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 6 }}>
            宿主のスイッチを最も確実に押せる分子を持つ個体だけが生き残り、精密化が進んだ
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH07 (10925 - 12431f): まとめ——HUDレス 3D菌糸ネットワーク背景＋3つのハッキング戦略
 */
export const ParasiteConclusionScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const cards = [
    {
      tag: "HACK 01 • 遺伝子を盗む",
      title: "ハリガネムシ",
      desc: "宿主の遺伝子を水平伝播で獲得し、水面の光（水平偏光）へ誘い込む。",
      color: "#FACC15",
      appear: 190,
    },
    {
      tag: "HACK 02 • 筋肉を直接操る",
      title: "ゾンビアリ菌",
      desc: "脳を無傷のまま避け、全身の筋肉繊維を菌糸の網で操り人形にする。",
      color: "#FB7185",
      appear: 430,
    },
    {
      tag: "HACK 03 • スイッチだけ切る",
      title: "エメラルドゴキブリバチ",
      desc: "脳のオクトパミン受容体だけを遮断し、逃走意思だけをオフにする。",
      color: "#34D399",
      appear: 680,
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#03050B", fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      {/* Clean HUD-free 3D background (AGENTS.md Rule 6: showHud={false}) */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.38 }}>
        <ZombieAntNetwork3DScene frame={frame} fps={fps} durationInFrames={durationInFrames} showHud={false} />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 45%, rgba(6,4,12,0.38) 0%, rgba(3,5,11,0.90) 100%)",
        }}
      />

      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#FB7185" }}>
          CHAPTER 07 • CONCLUSION
        </div>
        <div style={{ fontSize: 44, fontWeight: 900, marginTop: 6 }}>
          宿主の配線を乗っ取る「3つのハッキング戦略」
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: 165,
          top: 255,
          display: "flex",
          gap: 28,
        }}
      >
        {cards.map((c) => {
          const p = smoothstep(c.appear, c.appear + 28, frame);
          return (
            <div
              key={c.tag}
              style={{
                flex: 1,
                opacity: lerp(0.22, 1, p),
                transform: `translateY(${(1 - p) * 18}px)`,
                background: "rgba(10, 8, 18, 0.88)",
                border: `1px solid ${c.color}66`,
                borderTop: `5px solid ${c.color}`,
                borderRadius: 14,
                padding: "28px 26px",
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 800, color: c.color, letterSpacing: "0.12em" }}>{c.tag}</div>
              <div style={{ fontSize: 28, fontWeight: 900, marginTop: 10 }}>{c.title}</div>
              <div style={{ fontSize: 19, color: "#CBD5E1", marginTop: 14, lineHeight: 1.6 }}>{c.desc}</div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          right: 165,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(6, 10, 18, 0.82)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "7px 14px",
          fontSize: 13.5,
          color: "#94A3B8",
        }}
      >
        生態アーカイブ｜音声：VOICEVOX（青山龍星）
      </div>
    </AbsoluteFill>
  );
};
