import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";

export type ExtremeStage = "rejuvenate" | "cryo" | "anhydro" | "dna";

export const ExtremeModeHud: React.FC<{ active: ExtremeStage }> = ({ active }) => {
  const items: { id: ExtremeStage; label: string; sub: string; color: string }[] = [
    { id: "rejuvenate", label: "若返り・長寿", sub: "分化転換・無老化", color: "#38BDF8" },
    { id: "cryo", label: "凍結・再生", sub: "不凍液・幹細胞", color: "#22D3EE" },
    { id: "anhydro", label: "乾眠・宇宙", sub: "TDPガラス化", color: "#F59E0B" },
    { id: "dna", label: "DNA・進化", sub: "修復と代償", color: "#34D399" },
  ];
  return (
    <div
      style={{
        position: "absolute",
        right: 28,
        top: 120,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        zIndex: 30,
        fontFamily: TOKENS.typography.fontSans,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: "0.14em",
          color: "#7DD3FC",
          textAlign: "right",
        }}
      >
        EXTREME BIOLOGY
      </div>
      {items.map((it) => {
        const isActive = it.id === active;
        return (
          <div
            key={it.id}
            style={{
              width: 124,
              padding: "9px 12px",
              borderRadius: 10,
              background: isActive ? "rgba(8, 16, 30, 0.92)" : "rgba(6, 10, 18, 0.55)",
              border: `1.5px solid ${isActive ? it.color : "rgba(148,163,184,0.22)"}`,
              boxShadow: isActive ? `0 0 18px ${it.color}44` : "none",
              opacity: isActive ? 1 : 0.45,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 900, color: isActive ? "#F8FAFC" : "#94A3B8" }}>
              {it.label}
            </div>
            <div style={{ fontSize: 10.5, color: isActive ? it.color : "#64748B", marginTop: 2 }}>
              {it.sub}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface Scene3DProps {
  frame: number;
  fps: number;
  durationInFrames: number;
  width: number;
  height: number;
  showHud?: boolean;
}

const DiagramOverlayHud: React.FC<{
  kicker: string;
  title: string;
  subtitle: string;
  accent: string;
  badge: string;
  metrics: { label: string; value: string }[];
}> = ({ kicker, title, subtitle, accent, badge, metrics }) => (
  <>
    {/* Seamless top-left dark gradient for legibility */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(120deg, rgba(2,6,14,0.82) 0%, rgba(2,6,14,0.28) 38%, rgba(2,6,14,0.05) 68%, rgba(2,6,14,0.45) 100%)",
        pointerEvents: "none",
      }}
    />
    {/* Top-Left Title Block */}
    <div
      style={{
        position: "absolute",
        left: 56,
        top: 48,
        maxWidth: 740,
        fontFamily: TOKENS.typography.fontSans,
        zIndex: 20,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
        <span
          style={{
            fontSize: 13,
            fontWeight: 900,
            letterSpacing: "0.14em",
            color: accent,
            background: "rgba(6, 12, 24, 0.85)",
            border: `1.5px solid ${accent}`,
            borderRadius: 6,
            padding: "4px 12px",
          }}
        >
          {kicker}
        </span>
        <span
          style={{
            fontSize: 13,
            fontWeight: 800,
            color: "#FDE68A",
            background: "rgba(15, 23, 42, 0.86)",
            border: "1px solid rgba(253, 230, 138, 0.45)",
            borderRadius: 6,
            padding: "4px 10px",
          }}
        >
          ※模式図
        </span>
      </div>
      <div
        style={{
          fontSize: 42,
          fontWeight: 900,
          color: "#F8FAFC",
          lineHeight: 1.2,
          textShadow: "0 4px 20px rgba(0,0,0,0.9)",
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 20,
          fontWeight: 600,
          color: "#CBD5E1",
          marginTop: 8,
          textShadow: "0 2px 12px rgba(0,0,0,0.9)",
        }}
      >
        {subtitle}
      </div>
    </div>

    {/* Left-Side Metric Pills (stacked safely above subtitle safe zone) */}
    <div
      style={{
        position: "absolute",
        left: 56,
        top: 248,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        fontFamily: TOKENS.typography.fontSans,
        zIndex: 20,
      }}
    >
      {metrics.map((m, i) => (
        <div
          key={i}
          style={{
            background: "rgba(6, 12, 24, 0.86)",
            border: `1.5px solid ${accent}66`,
            borderRadius: 10,
            padding: "10px 18px",
            minWidth: 220,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: "#94A3B8" }}>{m.label}</div>
          <div style={{ fontSize: 21, fontWeight: 900, color: "#F8FAFC", marginTop: 2 }}>{m.value}</div>
        </div>
      ))}
    </div>

    {/* Top-Right Status Badge */}
    <div
      style={{
        position: "absolute",
        right: 28,
        top: 48,
        background: "rgba(6, 12, 24, 0.88)",
        border: `1.5px solid ${accent}`,
        borderRadius: 999,
        padding: "8px 20px",
        fontSize: 15,
        fontWeight: 900,
        color: accent,
        fontFamily: TOKENS.typography.fontSans,
        zIndex: 25,
      }}
    >
      {badge}
    </div>
  </>
);

/**
 * 1. Transdifferentiation3DScene (CH02: ベニクラゲの分化転換・若返りサイクル)
 */
const TransdifferentiationMesh: React.FC<{ progress: number; time: number }> = ({ progress, time }) => {
  // Cycle 0 -> 1 -> 0: Medusa -> Cyst -> Polyp -> Medusa
  const cycle = (progress * 1.8) % 1;
  const toCyst = smoothstep(0.15, 0.45, cycle) * (1 - smoothstep(0.55, 0.82, cycle));
  const isPolyp = smoothstep(0.52, 0.78, cycle) * (1 - smoothstep(0.88, 1.0, cycle));
  const medusaScale = Math.max(0.05, 1 - toCyst * 0.72 - isPolyp * 0.85);
  const pulse = 1 + 0.08 * Math.sin(time * 3.4);

  const particles = useMemo(() => {
    const rng = createPrng(202);
    return Array.from({ length: 44 }, (_, i) => ({
      angle: (i / 44) * Math.PI * 2,
      radius: 1.5 + rng() * 2.2,
      y: (rng() - 0.5) * 2.6,
      speed: 0.4 + rng() * 0.8,
    }));
  }, []);

  return (
    <group rotation={[0.18, time * 0.28, 0]}>
      {/* Medusa Umbrella */}
      <group scale={[medusaScale * pulse, medusaScale * (2 - pulse), medusaScale * pulse]} position={[0, 0.45, 0]}>
        <mesh>
          <sphereGeometry args={[1.45, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshPhysicalMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.45}
            roughness={0.18}
            transmission={0.45}
            transparent
            opacity={0.78}
          />
        </mesh>
        {/* Crimson Stomach Core */}
        <mesh position={[0, 0.12, 0]} scale={[0.52, 0.68, 0.52]}>
          <sphereGeometry args={[1, 24, 18]} />
          <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.75} roughness={0.28} />
        </mesh>
        {/* Tentacles */}
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 1.25, -0.75 + Math.sin(time * 2.5 + i) * 0.12, Math.sin(a) * 1.25]}
              rotation={[Math.sin(time * 2 + i) * 0.18, 0, Math.cos(time * 2 + i) * 0.18]}
            >
              <cylinderGeometry args={[0.03, 0.012, 1.7, 8]} />
              <meshStandardMaterial color="#7DD3FC" emissive="#0EA5E9" emissiveIntensity={0.5} />
            </mesh>
          );
        })}
      </group>

      {/* Cellular Reprogramming Cyst Core */}
      <mesh scale={0.35 + toCyst * 1.15}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#EA580C"
          emissiveIntensity={0.5 + toCyst * 0.8}
          wireframe={toCyst < 0.4}
          roughness={0.25}
        />
      </mesh>

      {/* Polyp Colony Branches */}
      <group scale={[isPolyp, isPolyp, isPolyp]} position={[0, -1.1, 0]}>
        {[-1.1, 0, 1.1].map((x, idx) => (
          <group key={idx} position={[x, 0, (idx - 1) * 0.35]} rotation={[0, 0, -x * 0.22]}>
            <mesh position={[0, 0.85, 0]}>
              <cylinderGeometry args={[0.12, 0.18, 1.7, 12]} />
              <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={0.45} />
            </mesh>
            <mesh position={[0, 1.78, 0]}>
              <sphereGeometry args={[0.32, 16, 14]} />
              <meshStandardMaterial color="#FDE047" emissive="#CA8A04" emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Reprogramming Signal Particles */}
      {particles.map((p, idx) => {
        const pull = lerp(p.radius, 0.65, toCyst);
        const ang = p.angle + time * p.speed;
        return (
          <mesh key={idx} position={[Math.cos(ang) * pull, p.y * (1 - toCyst * 0.6), Math.sin(ang) * pull]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color={idx % 2 === 0 ? "#38BDF8" : "#FDE047"} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Transdifferentiation3DScene: React.FC<Scene3DProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
  showHud = true,
}) => {
  const time = frame / fps;
  const progress = frame / Math.max(1, durationInFrames);
  const phase = (progress * 1.8) % 1;
  const phaseLabel =
    phase < 0.28 ? "STAGE 1: 成体メデューサ" : phase < 0.56 ? "STAGE 2: 細胞シスト初期化" : "STAGE 3: ポリプへ若返り";

  return (
    <AbsoluteFill style={{ backgroundColor: "#020814" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.3, 6.2], fov: 44 }}>
        <color attach="background" args={["#020814"]} />
        <ambientLight intensity={0.55} />
        <pointLight position={[5, 6, 5]} intensity={1.8} color="#7DD3FC" />
        <pointLight position={[-5, -4, 4]} intensity={1.2} color="#F59E0B" />
        <TransdifferentiationMesh progress={progress} time={time} />
      </ThreeCanvas>
      {showHud && (
        <DiagramOverlayHud
          kicker="3D MECHANISM • CH02"
          title="ベニクラゲの「分化転換」若返り"
          subtitle="老化した成体細胞が一度シストへ戻り、別種の細胞へ初期化される"
          accent="#38BDF8"
          badge={phaseLabel}
          metrics={[
            { label: "再プログラム対象", value: "筋肉・神経細胞" },
            { label: "修復遺伝子コピー", value: "通常の約2倍" },
            { label: "若返り回数", value: "理論上 無制限" },
          ]}
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * 2. CryoFreeze3DScene (CH05: アメリカアカガエルの細胞外凍結 × 細胞内ブドウ糖不凍液)
 */
const CryoFreezeMesh: React.FC<{ progress: number; time: number }> = ({ progress, time }) => {
  const freezeLevel = 0.5 - 0.5 * Math.cos(progress * Math.PI * 2.0);
  const iceSpikes = useMemo(() => {
    const rng = createPrng(505);
    return Array.from({ length: 28 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 28);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return {
        dir: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        ),
        len: 0.9 + rng() * 0.9,
      };
    });
  }, []);

  const glucoseNodes = useMemo(() => {
    const rng = createPrng(509);
    return Array.from({ length: 36 }, () => ({
      pos: [rng() * 1.9 - 0.95, rng() * 1.9 - 0.95, rng() * 1.9 - 0.95] as [number, number, number],
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  return (
    <group rotation={[0.2, time * 0.25, 0]}>
      {/* Protected Cell Membrane (Semi-transparent) */}
      <mesh>
        <sphereGeometry args={[1.65, 36, 28]} />
        <meshPhysicalMaterial
          color="#38BDF8"
          emissive="#0369A1"
          emissiveIntensity={0.28}
          roughness={0.15}
          transparent
          opacity={0.34}
        />
      </mesh>

      {/* Cell Nucleus (Warm & Safe inside) */}
      <mesh>
        <sphereGeometry args={[0.58, 24, 20]} />
        <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.6} roughness={0.3} />
      </mesh>

      {/* Intracellular Glucose Cryoprotectant Particles (flood inside as freezing deepens) */}
      {glucoseNodes.map((g, idx) => {
        const spread = lerp(1.45, 0.72, freezeLevel);
        return (
          <mesh
            key={idx}
            position={[
              g.pos[0] * spread + Math.sin(time * 2 + g.phase) * 0.08,
              g.pos[1] * spread + Math.cos(time * 1.8 + g.phase) * 0.08,
              g.pos[2] * spread,
            ]}
          >
            <octahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color="#FACC15" emissive="#EAB308" emissiveIntensity={0.75} />
          </mesh>
        );
      })}

      {/* Extracellular Ice Crystals growing OUTSIDE the membrane */}
      {iceSpikes.map((sp, idx) => {
        const dist = lerp(3.4, 2.15, freezeLevel);
        const pos = sp.dir.clone().multiplyScalar(dist);
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), sp.dir);
        return (
          <mesh key={idx} position={[pos.x, pos.y, pos.z]} quaternion={quat} scale={[1, 0.35 + freezeLevel * 0.95, 1]}>
            <coneGeometry args={[0.22, sp.len, 6]} />
            <meshStandardMaterial
              color="#BAE6FD"
              emissive="#0284C7"
              emissiveIntensity={0.45}
              roughness={0.12}
              metalness={0.35}
            />
          </mesh>
        );
      })}
    </group>
  );
};

export const CryoFreeze3DScene: React.FC<Scene3DProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
  showHud = true,
}) => {
  const time = frame / fps;
  const progress = frame / Math.max(1, durationInFrames);
  const freezePct = Math.round((0.5 - 0.5 * Math.cos(progress * Math.PI * 2.0)) * 68);

  return (
    <AbsoluteFill style={{ backgroundColor: "#020A16" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.2, 6.4], fov: 44 }}>
        <color attach="background" args={["#020A16"]} />
        <ambientLight intensity={0.6} />
        <pointLight position={[6, 5, 6]} intensity={1.9} color="#7DD3FC" />
        <pointLight position={[-5, -4, 4]} intensity={1.4} color="#FACC15" />
        <CryoFreezeMesh progress={progress} time={time} />
      </ThreeCanvas>
      {showHud && (
        <DiagramOverlayHud
          kicker="3D MECHANISM • CH05"
          title="細胞外凍結 × 細胞内ブドウ糖不凍液"
          subtitle="氷の針は細胞の外側だけに誘導し、細胞内部は高濃度ブドウ糖で凍結を防ぐ"
          accent="#22D3EE"
          badge={`細胞外凍結率：${freezePct}%`}
          metrics={[
            { label: "血糖値上昇", value: "通常の約100倍" },
            { label: "耐寒限界", value: "マイナス16℃" },
            { label: "心停止期間", value: "最長7か月" },
          ]}
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * 3. Anhydrobiosis3DScene (CH07: クマムシ乾眠TDPガラス化 × Dsup放射線防護)
 */
const AnhydrobiosisMesh: React.FC<{ progress: number; time: number }> = ({ progress, time }) => {
  const glassFactor = 0.5 - 0.5 * Math.cos(progress * Math.PI * 2.0);
  const rays = useMemo(() => {
    const rng = createPrng(707);
    return Array.from({ length: 16 }, (_, i) => ({
      y: (rng() - 0.5) * 3.2,
      z: (rng() - 0.5) * 2.4,
      offset: i * 0.45,
    }));
  }, []);

  return (
    <group rotation={[0.16, time * 0.24, 0]}>
      {/* Central DNA + Dsup Shield Core */}
      <group>
        {Array.from({ length: 14 }, (_, i) => {
          const y = -1.6 + i * 0.25;
          const a = i * 0.55 + time * 0.9;
          return (
            <group key={i} position={[0, y, 0]}>
              <mesh position={[Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55]}>
                <sphereGeometry args={[0.12, 12, 10]} />
                <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={0.7} />
              </mesh>
              <mesh position={[-Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55]}>
                <sphereGeometry args={[0.12, 12, 10]} />
                <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.7} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* TDP Amorphous Glass Shell (solidifies around the cell/DNA) */}
      <mesh scale={lerp(2.25, 1.72, glassFactor)}>
        <dodecahedronGeometry args={[1.05, 1]} />
        <meshPhysicalMaterial
          color="#F59E0B"
          emissive="#B45309"
          emissiveIntensity={0.22 + glassFactor * 0.45}
          roughness={0.08}
          metalness={0.25}
          transparent
          opacity={0.25 + glassFactor * 0.42}
        />
      </mesh>
      <mesh scale={lerp(2.3, 1.76, glassFactor)}>
        <dodecahedronGeometry args={[1.05, 1]} />
        <meshBasicMaterial color="#FDE68A" wireframe transparent opacity={0.35 + glassFactor * 0.5} />
      </mesh>

      {/* Incoming Cosmic Radiation Beams deflected by Glass/Dsup Shield */}
      {rays.map((r, idx) => {
        const x = 4.6 - ((time * 2.8 + r.offset) % 3.2);
        const deflected = x < 2.1;
        return (
          <mesh
            key={idx}
            position={[Math.max(1.95, x), r.y + (deflected ? 0.45 : 0), r.z]}
            rotation={[0, 0, deflected ? 0.85 : 0]}
          >
            <boxGeometry args={[0.75, 0.055, 0.055]} />
            <meshBasicMaterial color={deflected ? "#FACC15" : "#FF3B30"} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Anhydrobiosis3DScene: React.FC<Scene3DProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
  showHud = true,
}) => {
  const time = frame / fps;
  const progress = frame / Math.max(1, durationInFrames);
  const waterPct = Math.max(1, Math.round(85 - (0.5 - 0.5 * Math.cos(progress * Math.PI * 2.0)) * 84));

  return (
    <AbsoluteFill style={{ backgroundColor: "#06040D" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.2, 6.2], fov: 44 }}>
        <color attach="background" args={["#06040D"]} />
        <ambientLight intensity={0.55} />
        <pointLight position={[5, 5, 5]} intensity={1.8} color="#F59E0B" />
        <pointLight position={[-5, -3, 4]} intensity={1.4} color="#38BDF8" />
        <AnhydrobiosisMesh progress={progress} time={time} />
      </ThreeCanvas>
      {showHud && (
        <DiagramOverlayHud
          kicker="3D MECHANISM • CH07"
          title="乾眠「TDPガラス化」×「Dsup」放射線防護"
          subtitle="水分を捨てて細胞を非晶質ガラスで固定し、DNAを保護装甲で包み込む"
          accent="#F59E0B"
          badge={`体内水分率：${waterPct}%`}
          metrics={[
            { label: "宇宙真空生存", value: "10日間（ESA実証）" },
            { label: "DNA損傷軽減", value: "約40%削減（Dsup）" },
            { label: "代謝速度", value: "通常の0.01%以下" },
          ]}
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * 4. DnaRepair3DScene (CH08: デイノコッカス菌のDNA二重鎖切断修復)
 */
const DnaRepairMesh: React.FC<{ progress: number; time: number }> = ({ progress, time }) => {
  // 0..0.35 shattered -> 0.35..0.85 reassembling -> 0.85..1.0 intact
  const cyc = (progress * 1.6) % 1;
  const scatter = smoothstep(0.05, 0.28, cyc) * (1 - smoothstep(0.42, 0.78, cyc));
  const repairGlow = smoothstep(0.35, 0.78, cyc);

  const rungs = useMemo(() => {
    const rng = createPrng(808);
    return Array.from({ length: 24 }, (_, i) => ({
      idx: i,
      dx: (rng() - 0.5) * 3.4,
      dy: (rng() - 0.5) * 2.2,
      dz: (rng() - 0.5) * 2.6,
    }));
  }, []);

  return (
    <group rotation={[0.14, time * 0.32, 0]}>
      {rungs.map((r) => {
        const baseY = -2.3 + r.idx * 0.2;
        const a = r.idx * 0.42 + time * 0.65;
        const ox = r.dx * scatter;
        const oy = r.dy * scatter;
        const oz = r.dz * scatter;
        return (
          <group key={r.idx} position={[ox, baseY + oy, oz]} rotation={[scatter * 0.7, a, scatter * 0.5]}>
            {/* Left Backbone */}
            <mesh position={[-0.78, 0, 0]}>
              <sphereGeometry args={[0.12, 12, 10]} />
              <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={0.6 + repairGlow * 0.5} />
            </mesh>
            {/* Right Backbone */}
            <mesh position={[0.78, 0, 0]}>
              <sphereGeometry args={[0.12, 12, 10]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.6 + repairGlow * 0.5} />
            </mesh>
            {/* Base Pair Bridge */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 1.45, 8]} />
              <meshStandardMaterial
                color={scatter > 0.35 ? "#FB7185" : "#A7F3D0"}
                emissive={scatter > 0.35 ? "#E11D48" : "#10B981"}
                emissiveIntensity={0.55}
              />
            </mesh>
          </group>
        );
      })}

      {/* Mn-Complex Antioxidant Repair Halo */}
      <mesh rotation={[Math.PI / 2, time * 0.5, 0]} scale={1.55 - repairGlow * 0.25}>
        <torusGeometry args={[1.45, 0.04, 12, 48]} />
        <meshBasicMaterial color="#34D399" transparent opacity={0.35 + repairGlow * 0.55} />
      </mesh>
    </group>
  );
};

export const DnaRepair3DScene: React.FC<Scene3DProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
  showHud = true,
}) => {
  const time = frame / fps;
  const progress = frame / Math.max(1, durationInFrames);
  const cyc = (progress * 1.6) % 1;
  const status = cyc < 0.36 ? "被曝：DNA二重鎖切断" : cyc < 0.78 ? "修復中：予備ゲノム照合" : "完全復元（24時間以内）";

  return (
    <AbsoluteFill style={{ backgroundColor: "#020C0A" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.1, 6.4], fov: 44 }}>
        <color attach="background" args={["#020C0A"]} />
        <ambientLight intensity={0.55} />
        <pointLight position={[5, 5, 5]} intensity={1.9} color="#34D399" />
        <pointLight position={[-5, -4, 4]} intensity={1.3} color="#38BDF8" />
        <DnaRepairMesh progress={progress} time={time} />
      </ThreeCanvas>
      {showHud && (
        <DiagramOverlayHud
          kicker="3D MECHANISM • CH08"
          title="デイノコッカス菌の「DNA完全再構築」"
          subtitle="4〜10セットの予備ゲノムとマンガン複合体で、粉砕されたDNAを丸ごと縫い直す"
          accent="#34D399"
          badge={status}
          metrics={[
            { label: "放射線耐性", value: "15,000 Gy（人間の3,000倍）" },
            { label: "予備ゲノム数", value: "4〜10コピー" },
            { label: "修復保護", value: "マンガンイオン複合体" },
          ]}
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * 5. ImmortalConclusionScene (CH10: まとめ — 既存3Dを showHud={false} で背景再利用)
 */
export const ImmortalConclusionScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
  width: number;
  height: number;
}> = ({ frame, fps, durationInFrames, width, height }) => {
  const cards = [
    {
      num: "01",
      title: "「老いない・凍る・蘇る」は実在する",
      desc: "ベニクラゲの分化転換、ハダカデバネズミの無老化、クマムシのガラス化はすべて分子レベルの現実の仕組み。",
      color: "#38BDF8",
      appear: 24,
    },
    {
      num: "02",
      title: "人間が手放した理由は「ガン防御」",
      desc: "強力な再生力や無限分裂はガン化と表裏一体。哺乳類は傷を素早く塞ぐ代わりに、完全再生と不老を封印した。",
      color: "#F59E0B",
      appear: Math.floor(durationInFrames * 0.3),
    },
    {
      num: "03",
      title: "老化は「故障」ではなく進化の設計",
      desc: "限られたエネルギーを次世代へ託し、環境変化に適応し続けるために進化が選び取った戦略こそが「寿命」だった。",
      color: "#34D399",
      appear: Math.floor(durationInFrames * 0.6),
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060C", overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      {/* Reused 3D DNA Background with showHud={false} to prevent any overlapping text */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.34 }}>
        <DnaRepair3DScene
          frame={frame}
          fps={fps}
          durationInFrames={durationInFrames}
          width={width}
          height={height}
          showHud={false}
        />
      </div>

      {/* Seamless Dark Scrim */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 42%, rgba(2,6,14,0.45) 0%, rgba(2,6,14,0.88) 78%, rgba(2,6,14,0.96) 100%)",
        }}
      />

      {/* Foreground Conclusion Pillars */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px 120px 96px",
          gap: 28,
        }}
      >
        <div>
          <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: "0.18em", color: "#34D399" }}>
            CHAPTER 10 • CONCLUSION
          </div>
          <div style={{ fontSize: 52, fontWeight: 900, color: "#F8FAFC", marginTop: 8 }}>
            老化は「故障」ではなく、進化の最適設計だった
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 24 }}>
          {cards.map((c) => {
            const op = smoothstep(c.appear, c.appear + 24, frame);
            return (
              <div
                key={c.num}
                style={{
                  opacity: op,
                  transform: `translateY(${(1 - op) * 20}px)`,
                  background: "rgba(6, 12, 24, 0.88)",
                  border: `2px solid ${c.color}88`,
                  borderRadius: 16,
                  padding: "26px 26px",
                  boxShadow: `0 16px 40px rgba(0,0,0,0.65), 0 0 24px ${c.color}22`,
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 900, color: c.color, letterSpacing: "0.14em" }}>
                  KEY INSIGHT {c.num}
                </div>
                <div style={{ fontSize: 25, fontWeight: 900, color: "#F8FAFC", marginTop: 10, lineHeight: 1.32 }}>
                  {c.title}
                </div>
                <div style={{ fontSize: 18, fontWeight: 500, color: "#CBD5E1", marginTop: 12, lineHeight: 1.55 }}>
                  {c.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
