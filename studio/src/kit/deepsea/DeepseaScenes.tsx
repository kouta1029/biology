import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";
import { CalloutItem, DocumentaryHud } from "../hud/DocumentaryHud";

const ABYSS_BG = "radial-gradient(circle at 50% 45%, #071A2F 0%, #02060E 82%)";

/**
 * 全編連動：右端のリアルタイム水深＆水圧ゲージ HUD（Depth & Pressure Meter）
 */
export const DepthGaugeHud: React.FC<{
  depthMeters: number;
  zoneLabel: string;
}> = ({ depthMeters, zoneLabel }) => {
  const atm = Math.max(1, Math.round(depthMeters / 10) + 1);
  const pct = Math.min(1, Math.max(0, depthMeters / 10900));

  return (
    <div
      style={{
        position: "absolute",
        right: 34,
        top: 120,
        bottom: 185,
        width: 82,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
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
          color: "#38BDF8",
          marginBottom: 8,
          textShadow: "0 2px 8px rgba(0,0,0,0.9)",
        }}
      >
        DEPTH
      </div>

      {/* Vertical Track */}
      <div
        style={{
          position: "relative",
          flex: 1,
          width: 6,
          borderRadius: 999,
          background: "rgba(148, 163, 184, 0.22)",
          border: "1px solid rgba(56, 189, 248, 0.28)",
        }}
      >
        {/* Filled bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: `${pct * 100}%`,
            borderRadius: 999,
            background: "linear-gradient(180deg, #38BDF8 0%, #2563EB 60%, #FB7185 100%)",
          }}
        />
        {/* 8,200m Fish Limit Tick */}
        <div
          style={{
            position: "absolute",
            top: `${(8200 / 10900) * 100}%`,
            left: -8,
            width: 22,
            height: 2,
            background: "#FB7185",
          }}
        />
        {/* Active Marker Dot */}
        <div
          style={{
            position: "absolute",
            top: `calc(${pct * 100}% - 7px)`,
            left: -5,
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: "#E0F2FE",
            border: "2px solid #00E5FF",
            boxShadow: "0 0 14px #00E5FF",
          }}
        />
      </div>

      {/* Telemetry Readout */}
      <div
        style={{
          marginTop: 12,
          background: "rgba(4, 12, 24, 0.84)",
          border: "1px solid rgba(56, 189, 248, 0.35)",
          borderRadius: 8,
          padding: "7px 8px",
          textAlign: "center",
          width: 96,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 900, color: "#F8FAFC", fontVariantNumeric: "tabular-nums" }}>
          {Math.round(depthMeters).toLocaleString()}m
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#38BDF8", marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
          約{atm.toLocaleString()}気圧
        </div>
        <div style={{ fontSize: 10, color: "#94A3B8", marginTop: 2 }}>{zoneLabel}</div>
      </div>
    </div>
  );
};

/**
 * CH01 (0 - 1748f): コールドオープン・超深海潜航＆1,000気圧タンク圧壊3D＋2大パラドックス提示
 */
export const DeepseaColdOpenScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Implosion occurs during D01_L02 (384 - 625f)
  const crush = smoothstep(380, 560, frame);
  const paradoxCardP = smoothstep(640, 700, frame);
  const secondParadoxP = smoothstep(1015, 1070, frame);
  const titleP = smoothstep(1265, 1320, frame);

  const snowSeeds = useMemo(() => {
    const rand = createPrng(901);
    return Array.from({ length: 220 }, () => ({
      x: (rand() - 0.5) * 14,
      y: (rand() - 0.5) * 10,
      z: (rand() - 0.5) * 8,
      speed: 0.5 + rand() * 1.4,
      size: 0.025 + rand() * 0.04,
    }));
  }, []);

  const tankGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1.15, 1.15, 2.7, 36, 20);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.sqrt(x * x + z * z);
      const ang = Math.atan2(z, x);
      const midWeight = Math.max(0, 1 - Math.abs(y) / 1.35);
      // Buckling lobes under external 1,000 atm hydrostatic pressure
      const buckle = 1 - crush * midWeight * (0.48 + 0.24 * Math.cos(ang * 3 + y * 1.6));
      if (r > 0.05) {
        pos.setX(i, x * buckle);
        pos.setZ(i, z * buckle);
      }
    }
    g.computeVertexNormals();
    return g;
  }, [crush]);

  return (
    <AbsoluteFill style={{ background: ABYSS_BG, overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.4, lerp(6.8, 5.4, progress)], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 7, 6]} intensity={2.2} color="#BAE6FD" />
        <directionalLight position={[-5, -3, 3]} intensity={1.1} color="#0284C7" />

        {/* Rising marine snow particles (camera diving downward) */}
        {snowSeeds.map((s, idx) => {
          const yy = ((s.y + progress * 14 * s.speed + 5) % 10) - 5;
          return (
            <mesh key={idx} position={[s.x, yy, s.z]}>
              <sphereGeometry args={[s.size, 6, 6]} />
              <meshBasicMaterial color="#7DD3FC" transparent opacity={0.45} />
            </mesh>
          );
        })}

        {/* Pressurized Steel Tank buckling under 1,000 atm */}
        <group
          position={[lerp(0, 1.65, paradoxCardP), 0.15, 0]}
          rotation={[0.22, progress * 2.2, 0.12]}
          scale={lerp(0.95, 0.78, paradoxCardP)}
        >
          <mesh geometry={tankGeo}>
            <meshStandardMaterial
              color={crush > 0.4 ? "#94A3B8" : "#CBD5E1"}
              metalness={0.55}
              roughness={0.28}
            />
          </mesh>
          {/* Inward Pressure Arrows */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i * Math.PI * 2) / 6;
            const dist = lerp(2.15, 1.35, crush);
            return (
              <group key={i} position={[Math.cos(ang) * dist, 0, Math.sin(ang) * dist]} rotation={[0, -ang, Math.PI / 2]}>
                <mesh>
                  <coneGeometry args={[0.14, 0.42, 10]} />
                  <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={1.6} />
                </mesh>
              </group>
            );
          })}
        </group>
      </ThreeCanvas>

      {/* Top Kicker & Title */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: TOKENS.video.safeMarginY,
          color: "#F8FAFC",
          opacity: smoothstep(0, 18, frame),
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.2em", color: "#38BDF8" }}>
          CHAPTER 01 • 1,000 ATMOSPHERES
        </div>
        <div style={{ fontSize: 48, fontWeight: 900, marginTop: 6, textShadow: "0 6px 24px rgba(0,0,0,0.9)" }}>
          指先1cm²に「軽自動車1台分」の水圧
        </div>
      </div>

      {/* Left Paradox Cards (synced to D01_L03 & D01_L04) */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: 265,
          width: 760,
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        <div
          style={{
            opacity: paradoxCardP,
            transform: `translateY(${(1 - paradoxCardP) * 18}px)`,
            background: "rgba(6, 18, 34, 0.88)",
            border: "1px solid rgba(56, 189, 248, 0.55)",
            borderLeft: "5px solid #38BDF8",
            borderRadius: 14,
            padding: "22px 28px",
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: "#38BDF8", letterSpacing: "0.14em" }}>
            PARADOX 01 • 水深8,000m超の住人
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#F8FAFC", marginTop: 6 }}>
            鉄すら潰れる暗黒の底を「ブヨブヨの魚」が泳ぐ
          </div>
        </div>

        <div
          style={{
            opacity: secondParadoxP,
            transform: `translateY(${(1 - secondParadoxP) * 18}px)`,
            background: "rgba(28, 12, 20, 0.88)",
            border: "1px solid rgba(251, 113, 133, 0.55)",
            borderLeft: "5px solid #FB7185",
            borderRadius: 14,
            padding: "22px 28px",
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: "#FB7185", letterSpacing: "0.14em" }}>
            PARADOX 02 • 逆転の脆弱性
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#F8FAFC", marginTop: 6 }}>
            安全な浅瀬（1気圧）に上げると、逆に生きていけない
          </div>
        </div>

        <div
          style={{
            opacity: titleP,
            transform: `translateY(${(1 - titleP) * 14}px)`,
            background: "rgba(4, 24, 34, 0.90)",
            border: "1px solid rgba(0, 229, 255, 0.65)",
            borderRadius: 14,
            padding: "20px 26px",
            fontSize: 22,
            fontWeight: 700,
            color: "#E0F2FE",
          }}
        >
          なぜ潰れないのか？ そしてなぜ <span style={{ color: "#FB7185" }}>水深8,200m</span> に魚類の限界があるのか？
        </div>
      </div>

      {/* Scientific Note */}
      <div
        style={{
          position: "absolute",
          right: 150,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(6, 12, 22, 0.78)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "6px 14px",
          fontSize: 13,
          color: "#94A3B8",
        }}
      >
        ※水圧による金属容器圧壊の3D概念モデル
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH02 Part 1 (1748 - 2648f): ブロブスカルピン「減圧後 vs 深海本来の姿」実写2枚対比
 */
export const BlobfishComparisonScene: React.FC<{
  frame: number;
  durationInFrames: number;
}> = ({ frame, durationInFrames }) => {
  // D02_L01 (0-430f): decompressed photo focus; D02_L02 (430-900f): reveal underwater normal photo side-by-side
  const revealUnderwater = smoothstep(420, 480, frame);
  const zoom = lerp(1.02, 1.1, frame / Math.max(1, durationInFrames - 1));

  return (
    <AbsoluteFill style={{ background: ABYSS_BG, fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      {/* Header */}
      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY, zIndex: 10 }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#38BDF8" }}>
          CHAPTER 02 • THE BLOBFISH MYTH
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, marginTop: 6 }}>
          「世界一醜い魚」の正体は、急激な減圧だった
        </div>
      </div>

      {/* Two Real Photos Side by Side */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: 145,
          top: 205,
          bottom: 205,
          display: "flex",
          gap: 32,
        }}
      >
        {/* Left: Decompressed on deck */}
        <div
          style={{
            flex: 1,
            position: "relative",
            borderRadius: 16,
            overflow: "hidden",
            border: "2px solid rgba(251, 113, 133, 0.6)",
            backgroundColor: "#040812",
          }}
        >
          <Img
            src={staticFile("media/real_blob_comparison.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 62%",
              transform: `scale(${zoom})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(4,8,15,0.75) 0%, rgba(4,8,15,0) 35%, rgba(4,8,15,0.8) 100%)",
            }}
          />
          <div style={{ position: "absolute", left: 22, top: 20 }}>
            <span
              style={{
                background: "#E11D48",
                color: "#FFF",
                fontWeight: 800,
                fontSize: 14,
                padding: "5px 12px",
                borderRadius: 6,
              }}
            >
              1気圧（船上へ引き上げ後）
            </span>
            <div style={{ fontSize: 26, fontWeight: 800, marginTop: 10 }}>減圧で組織が膨張・崩壊</div>
          </div>
          <div style={{ position: "absolute", left: 22, bottom: 16, fontSize: 12.5, color: "#CBD5E1" }}>
            Photo: NOAA Fisheries (Public domain)
          </div>
        </div>

        {/* Right: Real Underwater Deep-Sea Form */}
        <div
          style={{
            flex: 1,
            position: "relative",
            borderRadius: 16,
            overflow: "hidden",
            border: "2px solid rgba(56, 189, 248, 0.7)",
            backgroundColor: "#040812",
            opacity: lerp(0.18, 1, revealUnderwater),
            transform: `translateX(${(1 - revealUnderwater) * 20}px)`,
          }}
        >
          <Img
            src={staticFile("media/real_blob_sculpin_underwater.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "44% 58%",
              transform: `scale(${lerp(1.18, 1.32, frame / Math.max(1, durationInFrames - 1))})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(4,8,15,0.75) 0%, rgba(4,8,15,0) 35%, rgba(4,8,15,0.8) 100%)",
            }}
          />
          <div style={{ position: "absolute", left: 22, top: 20 }}>
            <span
              style={{
                background: "#0284C7",
                color: "#FFF",
                fontWeight: 800,
                fontSize: 14,
                padding: "5px 12px",
                borderRadius: 6,
              }}
            >
              本来の姿（深海の高圧下）
            </span>
            <div style={{ fontSize: 26, fontWeight: 800, marginTop: 10 }}>水圧に支えられた自然な流線形</div>
          </div>
          <div style={{ position: "absolute", left: 22, bottom: 16, fontSize: 12.5, color: "#CBD5E1" }}>
            Photo: National Marine Sanctuaries (CC BY 2.0)
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH02 Part 2 (2648 - 3968f): 浅海魚（空気の浮袋が圧壊）vs 深海魚（浮袋ゼロ・液体で受け流す）3D X線比較
 */
export const SwimBladder3DXrayScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Collapse happens during D02_L04 (475 - 820f)
  const crushT = smoothstep(460, 740, frame);
  const deepHighlight = smoothstep(820, 900, frame);

  return (
    <AbsoluteFill style={{ background: ABYSS_BG, overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.7, 7.6], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#E0F2FE" />
        <gridHelper args={[18, 36, "#1E3A5F", "#091426"]} position={[0, -1.35, 0]} />

        {/* LEFT: Shallow Fish with Air-Filled Swim Bladder (Crushed!) */}
        <group position={[-2.35, 0.05, 0]} rotation={[0, Math.sin(progress * 4) * 0.18, 0]}>
          {/* Translucent X-Ray Fish Body */}
          <mesh scale={[1.65, 0.72, 0.55]}>
            <sphereGeometry args={[1, 28, 20]} />
            <meshPhysicalMaterial
              color="#94A3B8"
              transparent
              opacity={0.26}
              wireframe
            />
          </mesh>
          {/* Tail */}
          <mesh position={[-1.75, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.58, 0.9, 6]} />
            <meshPhysicalMaterial color="#94A3B8" transparent opacity={0.26} wireframe />
          </mesh>
          {/* Air-filled Swim Bladder (imploding!) */}
          <mesh scale={[lerp(0.85, 0.25, crushT), lerp(0.36, 0.06, crushT), lerp(0.32, 0.08, crushT)]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial
              color="#FB7185"
              emissive="#E11D48"
              emissiveIntensity={lerp(1.2, 2.5, crushT)}
            />
          </mesh>
        </group>

        {/* RIGHT: Deep-Sea Fish (Zero Swim Bladder, Liquid + Gelatin Filled) */}
        <group position={[2.25, 0.05, 0]} rotation={[0, -Math.sin(progress * 4) * 0.18, 0]}>
          {/* Smooth Translucent Gelatinous Body */}
          <mesh scale={[1.65, 0.72, 0.55]}>
            <sphereGeometry args={[1, 28, 20]} />
            <meshPhysicalMaterial
              color="#38BDF8"
              emissive="#0284C7"
              emissiveIntensity={lerp(0.35, 0.85, deepHighlight)}
              transparent
              opacity={0.42}
              roughness={0.15}
            />
          </mesh>
          {/* Tail */}
          <mesh position={[-1.75, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.52, 1.05, 8]} />
            <meshPhysicalMaterial color="#38BDF8" transparent opacity={0.35} />
          </mesh>
          {/* Internal Flexible Spine (No Air Cavity) */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.03, 2.5, 10]} />
            <meshStandardMaterial color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={1.4} />
          </mesh>
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 02 • PHYSICS OF PRESSURE"
        title="潰れるのは「空気の空間」だけ"
        subtitle="浅海魚の浮袋（空気）vs 深海魚の液体・ゼラチン構造"
        accentColor="#38BDF8"
        callouts={[
          {
            id: "shallow",
            targetX: 540,
            targetY: 540,
            labelX: 250,
            labelY: 315,
            title: "浅海魚：空気入りの「浮袋」",
            detail: "気体は水圧で急激に圧縮され、深海では一瞬で押し潰される",
            accentColor: "#FB7185",
            appearFrame: 420,
          },
          {
            id: "deep",
            targetX: 1320,
            targetY: 540,
            labelX: 1330,
            labelY: 315,
            title: "深海魚：浮袋ゼロ＋水・ゼラチン",
            detail: "液体はほぼ圧縮されないため、内外の圧力が釣り合い潰れない",
            accentColor: "#00E5FF",
            appearFrame: 800,
          },
        ]}
        scientificNote="※模式図（浮袋の有無による水圧応答の3D X線概念比較）"
      />
    </AbsoluteFill>
  );
};

/**
 * CH03 Part 1 (4913 - 5288f): シンカイクサウオ 3D X線 軟骨骨格（開いた頭蓋骨）
 */
export const SnailfishXraySkeletonScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #0E1F38 0%, #02060E 80%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.8, 5.8], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 7, 5]} intensity={2.0} color="#E0F2FE" />
        <gridHelper args={[14, 28, "#1E3A5F", "#091426"]} position={[0, -1.1, 0]} />

        <group rotation={[0.1, lerp(-0.45, 0.45, progress), 0]}>
          {/* Gelatinous Tadpole-like Outer Envelope */}
          <mesh position={[0.45, 0.05, 0]} scale={[1.35, 0.82, 0.72]}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshPhysicalMaterial color="#F472B6" emissive="#9D174D" emissiveIntensity={0.35} transparent opacity={0.28} roughness={0.15} />
          </mesh>
          <mesh position={[-1.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.62, 2.7, 20]} />
            <meshPhysicalMaterial color="#F472B6" emissive="#9D174D" emissiveIntensity={0.25} transparent opacity={0.24} />
          </mesh>

          {/* Unclosed Flexible Cartilage Skull (open top gap!) */}
          <mesh position={[0.95, 0.18, 0.25]} rotation={[0, 0.2, 0.35]}>
            <torusGeometry args={[0.48, 0.055, 10, 24, Math.PI * 1.25]} />
            <meshStandardMaterial color="#38BDF8" emissive="#00E5FF" emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0.95, 0.18, -0.25]} rotation={[0, -0.2, 0.35]}>
            <torusGeometry args={[0.48, 0.055, 10, 24, Math.PI * 1.25]} />
            <meshStandardMaterial color="#38BDF8" emissive="#00E5FF" emissiveIntensity={1.6} />
          </mesh>

          {/* Flexible Vertebrae */}
          {Array.from({ length: 14 }).map((_, i) => {
            const x = 0.5 - i * 0.22;
            const y = Math.sin(progress * 6 + i * 0.45) * 0.06;
            const r = Math.max(0.03, 0.12 - i * 0.006);
            return (
              <mesh key={i} position={[x, y, 0]}>
                <sphereGeometry args={[r, 10, 10]} />
                <meshStandardMaterial color="#E0F2FE" emissive="#38BDF8" emissiveIntensity={1.2} />
              </mesh>
            );
          })}
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 03 • CARTILAGE X-RAY"
        title="頭蓋骨すら「閉じていない」軟骨構造"
        subtitle="硬い骨で水圧に逆らわず、柔らかな軟骨で圧力を逃がすシンカイクサウオ"
        accentColor="#F472B6"
        callouts={[
          {
            id: "skull",
            targetX: 1120,
            targetY: 440,
            labelX: 1320,
            labelY: 290,
            title: "開いた軟骨の頭蓋骨",
            detail: "骨の隙間と柔らかい軟骨により、極限の高圧でも破損しない",
            accentColor: "#00E5FF",
            appearFrame: 35,
          },
        ]}
        scientificNote="※模式図（シンカイクサウオの軟骨骨格・ゼラチン構造の3D X線表現）"
      />
    </AbsoluteFill>
  );
};

/**
 * ★本作最大の3D分子ショーケース：CH03 Part 2 (5288 - 6904f) & CH07背景 (showHud={false})
 * 左：高圧で歪むタンパク質＆固まる細胞膜 vs 右：TMAO保護殻で守られるタンパク質＆しなやかな不飽和脂肪酸膜
 */
export const TmaoMolecularScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
  showHud?: boolean;
}> = ({ frame, fps, durationInFrames, showHud = true }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // TMAO protection activates during D03_L05 (560f+)
  const tmaoP = showHud ? smoothstep(540, 680, frame) : 1.0;
  const crushP = smoothstep(40, 260, frame);

  const tmaoRing = useMemo(() => {
    const rand = createPrng(303);
    return Array.from({ length: 34 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 34);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return {
        x: Math.sin(phi) * Math.cos(theta) * 1.45,
        y: Math.cos(phi) * 1.45,
        z: Math.sin(phi) * Math.sin(theta) * 1.45,
        phase: rand() * Math.PI * 2,
      };
    });
  }, []);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #0B2038 0%, #02060E 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.75, 7.6], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.1} color="#F8FAFC" />
        <directionalLight position={[-6, -3, 4]} intensity={1.3} color="#00E5FF" />

        {/* LEFT: Unprotected Protein Denaturing + Stiff Membrane */}
        <group position={[-2.35, 0.35, 0]} rotation={[0.2, progress * 1.2, 0]}>
          <mesh scale={[lerp(1, 1.38, crushP), lerp(1, 0.48, crushP), lerp(1, 0.65, crushP)]}>
            <torusKnotGeometry args={[0.72, 0.22, 96, 16]} />
            <meshPhysicalMaterial
              color="#FB7185"
              emissive="#9F1239"
              emissiveIntensity={0.65}
              roughness={0.35}
            />
          </mesh>
          {/* Rigid frozen membrane below */}
          <mesh position={[0, -1.75, 0]}>
            <boxGeometry args={[3.4, 0.24, 1.5]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
        </group>

        {/* RIGHT: Deep-Sea Protein Shielded by TMAO Cushion + Flexible Membrane */}
        <group position={[2.25, 0.35, 0]} rotation={[0.18, -progress * 1.4, 0]}>
          {/* Intact Healthy Protein */}
          <mesh>
            <torusKnotGeometry args={[0.75, 0.23, 96, 16]} />
            <meshPhysicalMaterial
              color="#38BDF8"
              emissive="#0284C7"
              emissiveIntensity={0.85}
              roughness={0.18}
              clearcoat={0.8}
            />
          </mesh>

          {/* TMAO + Water Molecular Cushion Shell */}
          {tmaoRing.map((m, idx) => {
            const rad = lerp(2.6, 1.0, tmaoP);
            const bob = Math.sin(progress * 10 + m.phase) * 0.05;
            return (
              <mesh
                key={idx}
                position={[m.x * rad, m.y * rad + bob, m.z * rad]}
                scale={Math.max(0.001, tmaoP)}
              >
                <icosahedronGeometry args={[0.12, 1]} />
                <meshStandardMaterial
                  color="#FACC15"
                  emissive="#F59E0B"
                  emissiveIntensity={1.6}
                />
              </mesh>
            );
          })}

          {/* Translucent Cushion Halo */}
          <mesh scale={Math.max(0.001, tmaoP)}>
            <sphereGeometry args={[1.42, 28, 22]} />
            <meshPhysicalMaterial
              color="#00E5FF"
              transparent
              opacity={0.14}
              roughness={0.1}
            />
          </mesh>

          {/* Flexible Unsaturated Fatty Acid Membrane (rippling beads) */}
          {Array.from({ length: 12 }).map((_, idx) => {
            const x = -1.55 + idx * 0.28;
            const waveY = -1.75 + Math.sin(progress * 9 + idx * 0.65) * 0.12;
            return (
              <mesh key={idx} position={[x, waveY, 0]}>
                <sphereGeometry args={[0.16, 12, 10]} />
                <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={0.9} />
              </mesh>
            );
          })}
        </group>
      </ThreeCanvas>

      {showHud && (
        <DocumentaryHud
          frame={frame}
          fps={fps}
          kicker="CHAPTER 03 • MOLECULAR SHIELD (TMAO)"
          title="高圧から細胞を守る「分子のクッション」"
          subtitle="TMAO（トリメチルアミン-N-オキシド）と不飽和脂肪酸による分子レベルの防御"
          accentColor="#FACC15"
          callouts={[
            {
              id: "denature",
              targetX: 540,
              targetY: 470,
              labelX: 250,
              labelY: 280,
              title: "通常のタンパク質：高圧で歪む",
              detail: "酵素の立体構造が崩れ、細胞膜もバターのように固まる",
              accentColor: "#FB7185",
              appearFrame: 60,
            },
            {
              id: "tmao",
              targetX: 1320,
              targetY: 450,
              labelX: 1310,
              labelY: 270,
              title: "TMAO 分子の保護殻",
              detail: "水分子と強く結合してクッションを作り、タンパク質の形を守る",
              accentColor: "#FACC15",
              appearFrame: 560,
            },
            {
              id: "membrane",
              targetX: 1320,
              targetY: 740,
              labelX: 1310,
              labelY: 660,
              title: "不飽和脂肪酸の柔らかい細胞膜",
              detail: "極限の低温・高圧でも固まらず、しなやかさを維持",
              accentColor: "#34D399",
              appearFrame: 1020,
            },
          ]}
          scientificNote="※模式図（TMAOによるタンパク質安定化・細胞膜流動性の3D概念表現）"
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * CH04 Part 2 (7589 - 8572f): デメニギス 透明な液体ドーム＆真上→正面へ回転するエメラルド管状眼 3D
 */
export const BarreleyeOptics3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Eyes rotate from straight UP (0 rad) to FORWARD (-Math.PI/2) during D04_L04 (420 - 800f)
  const rotateT = smoothstep(520, 720, frame);
  const eyePitch = lerp(0, Math.PI * 0.46, rotateT);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #072226 0%, #02060D 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0.4, 0.85, 5.6], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[4, 8, 6]} intensity={2.2} color="#ECFDF5" />
        <directionalLight position={[-5, 2, 4]} intensity={1.3} color="#34D399" />

        <group rotation={[0.08, lerp(-0.28, 0.22, progress), 0]}>
          {/* Dark Fish Body */}
          <mesh position={[-1.05, -0.25, 0]} scale={[1.45, 0.72, 0.62]}>
            <sphereGeometry args={[1, 28, 22]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.35} />
          </mesh>

          {/* Crystal-Clear Fluid-Filled Transparent Head Dome */}
          <mesh position={[0.45, 0.12, 0]} scale={[1.28, 0.96, 0.88]}>
            <sphereGeometry args={[1, 36, 28]} />
            <meshPhysicalMaterial
              color="#7DD3FC"
              transparent
              opacity={0.26}
              roughness={0.05}
              clearcoat={1.0}
            />
          </mesh>

          {/* Two Luminous Emerald-Green Tubular Eyes Rotating UP -> FORWARD */}
          {[-0.32, 0.32].map((zOff, idx) => (
            <group key={idx} position={[0.55, 0.02, zOff]} rotation={[0, 0, -eyePitch]}>
              <mesh position={[0, 0.22, 0]}>
                <cylinderGeometry args={[0.24, 0.2, 0.56, 20]} />
                <meshStandardMaterial color="#065F46" emissive="#059669" emissiveIntensity={0.9} />
              </mesh>
              {/* Glowing Emerald Lens Cap */}
              <mesh position={[0, 0.52, 0]}>
                <sphereGeometry args={[0.24, 18, 14]} />
                <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={2.0} />
              </mesh>
              {/* Sightline Cone */}
              <mesh position={[0, 1.35, 0]}>
                <coneGeometry args={[0.38, 1.4, 16, 1, true]} />
                <meshBasicMaterial color="#34D399" transparent opacity={0.18} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 04 • LIQUID OPTICS"
        title="デメニギス：液体ドームと回転する眼"
        subtitle="透明な液体で満たされた頭部が60気圧を受け流し、筒状の眼が真上から正面へ回転"
        accentColor="#34D399"
        callouts={[
          {
            id: "dome",
            targetX: 1030,
            targetY: 420,
            labelX: 1320,
            labelY: 280,
            title: "透明な液体で満たされたドーム",
            detail: "空気がないため高圧下でも潰れず、繊細な眼を完全に保護",
            accentColor: "#38BDF8",
            appearFrame: 45,
          },
          {
            id: "eyes",
            targetX: 1040,
            targetY: 530,
            labelX: 1320,
            labelY: 560,
            title: "真上 → 正面へ回転する管状眼",
            detail: "頭上の獲物の影を捉え、捕食の瞬間だけ正面へ視線を向ける",
            accentColor: "#34D399",
            appearFrame: 440,
          },
        ]}
        scientificNote="※模式図（デメニギスの液体頭部ドーム・管状眼回転の3D概念モデル）"
      />
    </AbsoluteFill>
  );
};

/**
 * CH05 (8572 - 11103f): 水深8,200mの壁（TMAO濃度 vs 海水浸透圧 限界グラフ＋冒頭の謎回収）
 */
export const DepthLimit8200ChartScene: React.FC<{ frame: number }> = ({ frame }) => {
  const curveP = smoothstep(320, 920, frame);
  const wallP = smoothstep(1150, 1260, frame);
  const shallowAnswerP = smoothstep(1820, 1920, frame);

  return (
    <AbsoluteFill style={{ background: ABYSS_BG, fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#FB7185" }}>
          CHAPTER 05 • THE 8,200M PHYSICAL LIMIT
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, marginTop: 6 }}>
          なぜ水深8,200mより深い場所に「魚」はいないのか？
        </div>
      </div>

      {/* Main Chart Card */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: 155,
          top: 205,
          height: 410,
          background: "rgba(6, 15, 28, 0.88)",
          border: "1px solid rgba(56, 189, 248, 0.35)",
          borderRadius: 16,
          padding: "26px 34px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, color: "#94A3B8" }}>
          <span>体内 TMAO 濃度（浸透圧）</span>
          <span style={{ color: "#FB7185", fontWeight: 700 }}>魚類最深撮影記録：8,336 m（2023年）</span>
        </div>

        <svg width="100%" height="310" viewBox="0 0 1400 310" style={{ marginTop: 12 }}>
          {/* Grid lines */}
          {[60, 140, 220, 270].map((y) => (
            <line key={y} x1="60" y1={y} x2="1340" y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
          ))}
          {/* Seawater Osmotic Limit Horizontal Line */}
          <line x1="60" y1="88" x2="1340" y2="88" stroke="#FB7185" strokeWidth="2.5" strokeDasharray="10 8" />
          <text x="80" y="76" fill="#FDA4AF" fontSize="18" fontWeight="700">
            海水の浸透圧ライン（これを超えると海水が細胞へ流入・破裂）
          </text>

          {/* 8,200m Vertical Wall */}
          <g opacity={wallP}>
            <rect x="970" y="30" width="370" height="240" fill="rgba(225, 29, 72, 0.14)" />
            <line x1="970" y1="30" x2="970" y2="270" stroke="#FB7185" strokeWidth="3" />
            <text x="990" y="135" fill="#FB7185" fontSize="24" fontWeight="900">
              魚類の限界線（約8,200m）
            </text>
            <text x="990" y="168" fill="#CBD5E1" fontSize="17">
              これ以上 TMAO を増やせない
            </text>
          </g>

          {/* Linear TMAO Curve climbing from 0m (60,260) to 8,200m (970,88) */}
          <line
            x1="60"
            y1="260"
            x2={lerp(60, 970, curveP)}
            y2={lerp(260, 88, curveP)}
            stroke="#38BDF8"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx={lerp(60, 970, curveP)} cy={lerp(260, 88, curveP)} r="10" fill="#FACC15" />

          {/* Depth Axis Labels */}
          <text x="60" y="298" fill="#94A3B8" fontSize="16">0 m（浅海）</text>
          <text x="480" y="298" fill="#94A3B8" fontSize="16">4,000 m</text>
          <text x="920" y="298" fill="#FB7185" fontSize="17" fontWeight="800">8,200 m</text>
          <text x="1220" y="298" fill="#94A3B8" fontSize="16">10,900 m</text>
        </svg>
      </div>

      {/* Bottom Mystery Resolved Card (D05_L05) */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: 155,
          top: 642,
          opacity: shallowAnswerP,
          transform: `translateY(${(1 - shallowAnswerP) * 16}px)`,
          background: "rgba(10, 26, 44, 0.92)",
          border: "1px solid rgba(250, 204, 21, 0.55)",
          borderLeft: "5px solid #FACC15",
          borderRadius: 14,
          padding: "20px 28px",
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 700, color: "#FACC15", letterSpacing: "0.14em" }}>
          MYSTERY RESOLVED • なぜ浅瀬（1気圧）で生きられないのか？
        </div>
        <div style={{ fontSize: 24, fontWeight: 800, color: "#F8FAFC", marginTop: 6 }}>
          高圧前提の高濃度TMAO・柔らかい細胞膜は、1気圧の浅瀬では逆にバランスが崩壊してしまう
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          right: 155,
          bottom: TOKENS.video.safeMarginY,
          fontSize: 13,
          color: "#94A3B8",
        }}
      >
        ※Yancey et al. (2014, PNAS) 等の知見に基づく概念模式グラフ
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH06 Part 2 (11966 - 13381f): カイコウオオソコエビ「炭酸カルシウム溶解 → 水酸化アルミニウムの鎧」3DミクロCG
 */
export const AluminumArmor3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Al(OH)3 gel armor coating rises during D06_L04 (500 - 920f)
  const armorP = smoothstep(500, 760, frame);

  const mudParticles = useMemo(() => {
    const rand = createPrng(606);
    return Array.from({ length: 70 }, () => ({
      x: (rand() - 0.5) * 4.2,
      z: (rand() - 0.5) * 2.2,
      phase: rand(),
    }));
  }, []);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #0D1E2E 0%, #02050B 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 1.0, 5.8], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.2} color="#E0F2FE" />
        <directionalLight position={[-4, -2, 4]} intensity={1.4} color="#38BDF8" />

        {/* Segmented Exoskeleton Shell */}
        <group rotation={[0.14, lerp(-0.32, 0.32, progress), 0]}>
          {[-1.5, -0.75, 0, 0.75, 1.5].map((x, idx) => (
            <group key={idx} position={[x, Math.cos(x * 0.55) * 0.25, 0]}>
              {/* Base CaCO3 Shell */}
              <mesh scale={[0.52, 0.78, 0.92]}>
                <cylinderGeometry args={[0.72, 0.72, 1.25, 22, 1, false, 0, Math.PI]} />
                <meshStandardMaterial
                  color={armorP > 0.35 ? "#CBD5E1" : "#94A3B8"}
                  roughness={lerp(0.75, 0.22, armorP)}
                  metalness={lerp(0.1, 0.55, armorP)}
                />
              </mesh>
              {/* Shimmering Aluminum Hydroxide Gel Shield Coating */}
              <mesh scale={[0.56, 0.84, 0.98]}>
                <cylinderGeometry args={[0.74, 0.74, 1.28, 22, 1, false, 0, Math.PI]} />
                <meshPhysicalMaterial
                  color="#38BDF8"
                  emissive="#00E5FF"
                  emissiveIntensity={armorP * 1.15}
                  transparent
                  opacity={armorP * 0.42}
                  roughness={0.08}
                  clearcoat={1.0}
                />
              </mesh>
            </group>
          ))}

          {/* Aluminum Ions rising from trench sediment */}
          {mudParticles.map((p, idx) => {
            const cyc = (p.phase + progress * 1.8) % 1;
            const y = lerp(-2.2, 0.4, cyc);
            return (
              <mesh key={idx} position={[p.x, y, p.z]} scale={Math.max(0.001, armorP)}>
                <octahedronGeometry args={[0.06, 0]} />
                <meshStandardMaterial color="#7DD3FC" emissive="#00E5FF" emissiveIntensity={1.8} />
              </mesh>
            );
          })}
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 06 • 10,900M ALUMINUM SHIELD"
        title="水深1万mの泥から作る「アルミニウムの鎧」"
        subtitle="溶けてしまうカルシウムの殻を、水酸化アルミニウムのゲル被膜で保護するカイコウオオソコエビ"
        accentColor="#38BDF8"
        callouts={[
          {
            id: "dissolve",
            targetX: 740,
            targetY: 500,
            labelX: 340,
            labelY: 320,
            title: "高圧・低温で溶けるカルシウム殻",
            detail: "超深海では通常のエビ・カニの外骨格は維持できない",
            accentColor: "#FB7185",
            appearFrame: 40,
          },
          {
            id: "al",
            targetX: 1120,
            targetY: 460,
            labelX: 1320,
            labelY: 310,
            title: "水酸化アルミニウムのゲル鎧",
            detail: "海底の泥からアルミニウムを取り込み、全身をコーティングして殻を守る",
            accentColor: "#00E5FF",
            appearFrame: 520,
          },
        ]}
        scientificNote="※模式図（カイコウオオソコエビの水酸化アルミニウム被膜の3D概念表現）"
      />
    </AbsoluteFill>
  );
};

/**
 * CH07 (13381 - 14952f): まとめ——HUDレスTMAO 3D背景＋「捨てる・守る・借りる」3戦略
 */
export const DeepseaConclusionScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const cards = [
    {
      tag: "STRATEGY 01 • 捨てる",
      title: "浮袋・硬い骨を放棄",
      desc: "空気の空間をなくし、水とゼラチンで水圧をそのまま受け流す。",
      color: "#38BDF8",
      appear: 250,
    },
    {
      tag: "STRATEGY 02 • 守る",
      title: "TMAO分子のクッション",
      desc: "高圧で歪むタンパク質と固まる細胞膜を、分子レベルで守り抜く。",
      color: "#FACC15",
      appear: 490,
    },
    {
      tag: "STRATEGY 03 • 借りる",
      title: "泥のアルミニウムの鎧",
      desc: "魚類が越えられない水深8,200mの壁を、化学の力で突破する。",
      color: "#34D399",
      appear: 730,
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060E", fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      {/* Clean HUD-free 3D TMAO background (AGENTS.md Rule 6: showHud={false}) */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.42 }}>
        <TmaoMolecularScene frame={frame} fps={fps} durationInFrames={durationInFrames} showHud={false} />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 45%, rgba(2,8,20,0.35) 0%, rgba(2,6,14,0.88) 100%)",
        }}
      />

      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#38BDF8" }}>
          CHAPTER 07 • CONCLUSION
        </div>
        <div style={{ fontSize: 44, fontWeight: 900, marginTop: 6 }}>
          水圧に逆らわず「味方につける」3つの設計思想
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: 155,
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
                background: "rgba(6, 15, 28, 0.88)",
                border: `1px solid ${c.color}66`,
                borderTop: `5px solid ${c.color}`,
                borderRadius: 14,
                padding: "28px 26px",
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 800, color: c.color, letterSpacing: "0.14em" }}>{c.tag}</div>
              <div style={{ fontSize: 28, fontWeight: 900, marginTop: 10 }}>{c.title}</div>
              <div style={{ fontSize: 19, color: "#CBD5E1", marginTop: 14, lineHeight: 1.6 }}>{c.desc}</div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          right: 155,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(6, 12, 22, 0.8)",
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
