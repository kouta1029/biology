import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";

export type EvolutionStage = "crab" | "hydro" | "eye" | "physics";

export const EvolutionModeHud: React.FC<{ active: EvolutionStage }> = ({ active }) => {
  const items: { id: EvolutionStage; label: string; sub: string; color: string }[] = [
    { id: "crab", label: "カニ化・食性", sub: "形態の収斂", color: "#F59E0B" },
    { id: "hydro", label: "流線型・翼", sub: "流体・揚力", color: "#38BDF8" },
    { id: "eye", label: "カメラ眼", sub: "光学・分子", color: "#34D399" },
    { id: "physics", label: "大陸・法則", sub: "適応度地形", color: "#F43F5E" },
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
        EVOLUTION MODE
      </div>
      {items.map((it) => {
        const isActive = it.id === active;
        return (
          <div
            key={it.id}
            style={{
              width: 116,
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

/**
 * 1. Carcinisation3DScene (CH02)
 * 細長いヤドカリ型ボディが腹部を腹側へ折り畳み、甲羅が横へ広がってカニ型へ変形する3D模式図
 */
const CarcinisationMesh: React.FC<{ progress: number; time: number }> = ({ progress, time }) => {
  const morph = 0.5 - 0.5 * Math.cos(progress * Math.PI * 2.2);
  const carapaceW = lerp(1.0, 2.35, morph);
  const carapaceL = lerp(2.1, 1.55, morph);
  const tailFold = lerp(0.0, Math.PI * 0.92, morph);

  return (
    <group rotation={[0.42, time * 0.35, 0]} position={[0, -0.25, 0]}>
      {/* Carapace (甲羅) */}
      <mesh scale={[carapaceW, 0.58, carapaceL]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#EA580C" roughness={0.32} metalness={0.22} emissive="#7C2D12" emissiveIntensity={0.25} />
      </mesh>
      {/* Center of Gravity Ring */}
      <mesh position={[0, 0.68, lerp(0.45, 0, morph)]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.045, 16, 40]} />
        <meshBasicMaterial color="#FACC15" />
      </mesh>
      {/* Folding Abdomen (腹部が腹側へ折り畳まれる) */}
      <group position={[0, -0.1, carapaceL * 0.78]} rotation={[-tailFold, 0, 0]}>
        {[0, 1, 2, 3].map((seg) => (
          <mesh key={seg} position={[0, -seg * 0.08, 0.42 + seg * 0.48]} scale={[0.68 - seg * 0.1, 0.32, 0.44]}>
            <sphereGeometry args={[0.7, 16, 12]} />
            <meshStandardMaterial color="#FDBA74" roughness={0.5} />
          </mesh>
        ))}
      </group>
      {/* Walking Legs (4 pairs) */}
      {[-1, 1].map((side) =>
        [0, 1, 2, 3].map((leg) => {
          const zOff = -0.65 + leg * 0.45;
          const spread = lerp(0.45, 0.95, morph);
          return (
            <group key={`${side}-${leg}`} position={[side * carapaceW * 0.85, -0.1, zOff]} rotation={[0, 0, side * (-0.35 - spread * 0.25)]}>
              <mesh position={[side * 0.85, -0.15, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.09, 0.06, 1.75, 12]} />
                <meshStandardMaterial color="#F97316" roughness={0.38} />
              </mesh>
            </group>
          );
        })
      )}
      {/* Claws (ハサミ) */}
      {[-1, 1].map((side) => (
        <mesh key={`claw-${side}`} position={[side * (carapaceW * 0.72), 0.02, -carapaceL * 0.98]} scale={[0.42, 0.34, 0.65]}>
          <dodecahedronGeometry args={[0.9, 0]} />
          <meshStandardMaterial color="#DC2626" roughness={0.28} metalness={0.25} />
        </mesh>
      ))}
    </group>
  );
};

export const Carcinisation3DScene: React.FC<{
  frame: number;
  durationInFrames: number;
  width: number;
  height: number;
  showHud?: boolean;
}> = ({ frame, durationInFrames, width, height, showHud = true }) => {
  const progress = frame / Math.max(1, durationInFrames);
  const time = frame / 30;

  return (
    <AbsoluteFill style={{ backgroundColor: "#030710", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 2.2, 6.8], fov: 42 }}>
        <color attach="background" args={["#030710"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 8, 5]} intensity={1.8} color="#FFF7ED" />
        <pointLight position={[-4, 3, 4]} intensity={1.2} color="#38BDF8" />
        <CarcinisationMesh progress={progress} time={time} />
      </ThreeCanvas>

      {showHud && (
        <>
          <div style={{ position: "absolute", left: 64, top: 52, zIndex: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.18em", color: "#F59E0B" }}>
              — CHAPTER 02 • CARCINISATION MECHANICS
            </div>
            <div style={{ fontSize: 42, fontWeight: 900, color: "#F8FAFC", marginTop: 6 }}>
              腹部を折り畳み、重心を中央へ集める「カニ化」
            </div>
            <div style={{ fontSize: 18, color: "#94A3B8", marginTop: 4 }}>
              柔らかい腹部を甲羅下へ格納し、防御力・横歩き機動力・岩場隠蔽を同時に最大化
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              left: 64,
              top: 235,
              width: 340,
              background: "rgba(8, 14, 26, 0.88)",
              border: "1px solid rgba(245,158,11,0.45)",
              borderLeft: "4px solid #F59E0B",
              borderRadius: 12,
              padding: "16px 20px",
              color: "#F8FAFC",
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 800, color: "#FBBF24" }}>力学的な最適解</div>
            <div style={{ fontSize: 16, color: "#CBD5E1", marginTop: 6, lineHeight: 1.55 }}>
              長い腹部（エビ・ヤドカリ型）を折り畳むことで重心が真中央へ集中し、全方向への素早い回避が可能になる。
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              right: 40,
              bottom: 14,
              background: "rgba(6, 10, 18, 0.82)",
              border: "1px solid rgba(148,163,184,0.25)",
              borderRadius: 6,
              padding: "6px 14px",
              fontSize: 13,
              color: "#94A3B8",
            }}
          >
            ※模式図（甲殻類のカニ化における腹部折りたたみ・重心集中の3D概念表現）
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/**
 * 2. Hydrodynamic3DScene (CH04)
 * 紡錘形ボディ周囲の層流パーティクルを可視化する3D模式図
 */
const HydrodynamicMesh: React.FC<{ time: number }> = ({ time }) => {
  const rand = createPrng(404);
  const particles = useMemo(
    () =>
      Array.from({ length: 140 }, () => ({
        x0: (rand() - 0.5) * 10,
        y: (rand() - 0.5) * 3.4,
        z: (rand() - 0.5) * 2.4,
        speed: 2.2 + rand() * 1.4,
      })),
    []
  );

  return (
    <group position={[0, -0.2, 0]} rotation={[0.18, -0.25, 0]}>
      {/* Fusiform Streamlined Body (サメ・イルカ・魚竜共通の紡錘形) */}
      <mesh scale={[2.6, 0.72, 0.72]}>
        <sphereGeometry args={[1, 40, 28]} />
        <meshStandardMaterial color="#0EA5E9" roughness={0.22} metalness={0.35} emissive="#0369A1" emissiveIntensity={0.35} />
      </mesh>
      {/* Dorsal Fin */}
      <mesh position={[0.15, 0.92, 0]} rotation={[0, 0, -0.35]}>
        <coneGeometry args={[0.42, 0.95, 4]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.28} metalness={0.3} />
      </mesh>
      {/* Tail Fin */}
      <mesh position={[2.65, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.1, 0.35, 0.14]}>
        <coneGeometry args={[0.85, 1.1, 4]} />
        <meshStandardMaterial color="#7DD3FC" roughness={0.25} />
      </mesh>
      {/* Laminar Flow Streamlines */}
      {particles.map((p, i) => {
        const rawX = ((p.x0 + time * p.speed + 5) % 10) - 5;
        const distFromBody = Math.sqrt(p.y * p.y + p.z * p.z);
        const deflect = Math.abs(rawX) < 2.6 && distFromBody < 1.25 ? (1.25 - distFromBody) * 0.65 : 0;
        const yPos = p.y + Math.sign(p.y || 1) * deflect;
        return (
          <mesh key={i} position={[rawX, yPos, p.z]}>
            <boxGeometry args={[0.38, 0.035, 0.035]} />
            <meshBasicMaterial color={deflect > 0.1 ? "#67E8F9" : "#38BDF8"} transparent opacity={0.72} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Hydrodynamic3DScene: React.FC<{
  frame: number;
  width: number;
  height: number;
  showHud?: boolean;
}> = ({ frame, width, height, showHud = true }) => {
  const time = frame / 30;
  return (
    <AbsoluteFill style={{ backgroundColor: "#020814", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 1.2, 6.8], fov: 42 }}>
        <color attach="background" args={["#020814"]} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 7, 5]} intensity={1.7} color="#E0F2FE" />
        <HydrodynamicMesh time={time} />
      </ThreeCanvas>
      {showHud && (
        <>
          <div style={{ position: "absolute", left: 64, top: 52, zIndex: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.18em", color: "#38BDF8" }}>
              — CHAPTER 04 • HYDRODYNAMIC STREAMLINING
            </div>
            <div style={{ fontSize: 42, fontWeight: 900, color: "#F8FAFC", marginTop: 6 }}>
              水の密度800倍が強制する「紡錘形」の最適解
            </div>
            <div style={{ fontSize: 18, color: "#94A3B8", marginTop: 4 }}>
              サメ・イルカ・魚竜・ペンギンすべてが、乱流と圧力抗力を最小化する涙滴型へ収斂
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              right: 40,
              bottom: 14,
              background: "rgba(6, 10, 18, 0.82)",
              border: "1px solid rgba(148,163,184,0.25)",
              borderRadius: 6,
              padding: "6px 14px",
              fontSize: 13,
              color: "#94A3B8",
            }}
          >
            ※模式図（水中における紡錘形ボディ周囲の層流・抗力低減の3D概念表現）
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/**
 * 3. CameraEye3DScene (CH05)
 * 脊椎動物（逆転網膜＋盲点）vs 頭足類タコ（正立網膜＋盲点ゼロ）の3D対比模式図
 */
const CameraEyePairMesh: React.FC<{ time: number }> = ({ time }) => {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.5);
  return (
    <group position={[0, -0.55, 0]}>
      {/* Left: Human Inverted Retina + Blind Spot (Cutaway facing camera) */}
      <group position={[-2.5, 0, 0]} rotation={[0.15, -0.35, 0]}>
        <mesh rotation={[0, Math.PI * 0.78, 0]}>
          <sphereGeometry args={[1.38, 32, 24, 0, Math.PI * 1.35]} />
          <meshStandardMaterial color="#334155" side={THREE.DoubleSide} roughness={0.42} />
        </mesh>
        {/* Inner Retina Arc */}
        <mesh rotation={[0, Math.PI * 0.85, 0]}>
          <sphereGeometry args={[1.28, 28, 20, 0, Math.PI * 1.15]} />
          <meshStandardMaterial color="#F59E0B" side={THREE.BackSide} emissive="#B45309" emissiveIntensity={0.45} />
        </mesh>
        {/* Lens */}
        <mesh position={[-1.08, 0, 0.35]} scale={[0.36, 0.72, 0.72]}>
          <sphereGeometry args={[0.72, 24, 24]} />
          <meshStandardMaterial color="#93C5FD" transparent opacity={0.82} roughness={0.08} />
        </mesh>
        {/* Nerve bundle passing IN FRONT of retina -> Blind Spot Hole */}
        <mesh position={[0.55, -0.22, 0.45]} rotation={[0.2, 0, -0.45]}>
          <cylinderGeometry args={[0.15, 0.15, 1.9, 16]} />
          <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.7 + pulse * 0.5} />
        </mesh>
      </group>

      {/* Right: Octopus Everted Retina (Zero Blind Spot, Cutaway facing camera) */}
      <group position={[2.5, 0, 0]} rotation={[0.15, 0.35, 0]}>
        <mesh rotation={[0, Math.PI * 0.88, 0]}>
          <sphereGeometry args={[1.38, 32, 24, 0, Math.PI * 1.35]} />
          <meshStandardMaterial color="#0F766E" side={THREE.DoubleSide} roughness={0.35} />
        </mesh>
        {/* Inner Clean Retina Arc */}
        <mesh rotation={[0, Math.PI * 0.92, 0]}>
          <sphereGeometry args={[1.28, 28, 20, 0, Math.PI * 1.15]} />
          <meshStandardMaterial color="#34D399" side={THREE.BackSide} emissive="#059669" emissiveIntensity={0.5} />
        </mesh>
        {/* Lens */}
        <mesh position={[-1.08, 0, 0.35]} scale={[0.42, 0.72, 0.72]}>
          <sphereGeometry args={[0.72, 24, 24]} />
          <meshStandardMaterial color="#5EEAD4" transparent opacity={0.85} roughness={0.08} />
        </mesh>
        {/* Clean Rear Optic Nerve behind retina */}
        <mesh position={[1.65, 0, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 1.1, 16]} />
          <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={0.7 + pulse * 0.4} />
        </mesh>
      </group>
    </group>
  );
};

export const CameraEye3DScene: React.FC<{
  frame: number;
  width: number;
  height: number;
  showHud?: boolean;
}> = ({ frame, width, height, showHud = true }) => {
  const time = frame / 30;
  return (
    <AbsoluteFill style={{ backgroundColor: "#030811", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.8, 7.6], fov: 42 }}>
        <color attach="background" args={["#030811"]} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 6, 6]} intensity={1.7} />
        <CameraEyePairMesh time={time} />
      </ThreeCanvas>
      {showHud && (
        <>
          <div style={{ position: "absolute", left: 64, top: 52, zIndex: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.18em", color: "#34D399" }}>
              — CHAPTER 05 • CAMERA EYE CONVERGENCE
            </div>
            <div style={{ fontSize: 42, fontWeight: 900, color: "#F8FAFC", marginTop: 6 }}>
              人間「逆転網膜（盲点あり）」vs タコ「正立網膜（盲点ゼロ）」
            </div>
            <div style={{ fontSize: 18, color: "#94A3B8", marginTop: 4 }}>
              5億年以上前に分岐した2系統が独立にカメラ眼を発明 — 発生経路の違いが配線精度を分けた
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              left: 64,
              top: 205,
              width: 440,
              background: "rgba(15, 23, 42, 0.88)",
              border: "1px solid rgba(239,68,68,0.5)",
              borderLeft: "4px solid #EF4444",
              borderRadius: 12,
              padding: "14px 20px",
              color: "#F8FAFC",
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 800, color: "#F87171" }}>人間の眼（逆転網膜）</div>
            <div style={{ fontSize: 15.5, color: "#CBD5E1", marginTop: 4 }}>
              視神経が光の手前を通り、網膜に穴を開けて裏へ抜けるため「盲点」が生じる。
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              right: 175,
              top: 205,
              width: 440,
              background: "rgba(15, 23, 42, 0.88)",
              border: "1px solid rgba(52,211,153,0.5)",
              borderLeft: "4px solid #34D399",
              borderRadius: 12,
              padding: "14px 20px",
              color: "#F8FAFC",
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 800, color: "#34D399" }}>タコの眼（正立網膜）</div>
            <div style={{ fontSize: 15.5, color: "#CBD5E1", marginTop: 4 }}>
              視細胞が手前に並び神経が裏へ直結。光を遮らず盲点ゼロ＋偏光まで識別できる。
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              right: 40,
              bottom: 14,
              background: "rgba(6, 10, 18, 0.82)",
              border: "1px solid rgba(148,163,184,0.25)",
              borderRadius: 6,
              padding: "6px 14px",
              fontSize: 13,
              color: "#94A3B8",
            }}
          >
            ※模式図（脊椎動物と頭足類のカメラ眼網膜配線比較の3D概念表現）
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/**
 * 4. FitnessLandscape3DScene (CH09 & CH10 background with showHud={false})
 * 適応度地形（3D山脈メッシュ）の同じ頂点へ、別々の谷から進化系統が収束する3D模式図
 */
const FitnessLandscapeMesh: React.FC<{ time: number }> = ({ time }) => {
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(10, 7, 42, 30);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const peak1 = 1.9 * Math.exp(-((x + 2.2) ** 2 + (y - 0.6) ** 2) * 0.45);
      const peak2 = 2.2 * Math.exp(-((x - 1.8) ** 2 + (y + 0.4) ** 2) * 0.42);
      const peak3 = 1.45 * Math.exp(-((x - 0.1) ** 2 + (y - 1.8) ** 2) * 0.55);
      pos.setZ(i, peak1 + peak2 + peak3 - 0.6);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const climbers = [
    { start: [-4.0, -2.0], peak: [-2.2, 0.6], color: "#F59E0B" },
    { start: [-0.8, 2.6], peak: [-2.2, 0.6], color: "#FBBF24" },
    { start: [4.0, 2.2], peak: [1.8, -0.4], color: "#38BDF8" },
    { start: [0.5, -2.5], peak: [1.8, -0.4], color: "#34D399" },
    { start: [-1.5, 2.8], peak: [0.1, 1.8], color: "#F43F5E" },
  ];

  const climbP = (time * 0.12) % 1;

  return (
    <group rotation={[-0.95, 0, time * 0.08]} position={[0, -0.35, 0]}>
      <mesh geometry={geom}>
        <meshStandardMaterial color="#0F172A" wireframe emissive="#38BDF8" emissiveIntensity={0.42} />
      </mesh>
      {climbers.map((c, idx) => {
        const x = lerp(c.start[0], c.peak[0], climbP);
        const y = lerp(c.start[1], c.peak[1], climbP);
        const z =
          1.9 * Math.exp(-((x + 2.2) ** 2 + (y - 0.6) ** 2) * 0.45) +
          2.2 * Math.exp(-((x - 1.8) ** 2 + (y + 0.4) ** 2) * 0.42) +
          1.45 * Math.exp(-((x - 0.1) ** 2 + (y - 1.8) ** 2) * 0.55) -
          0.42;
        return (
          <mesh key={idx} position={[x, y, z]}>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshBasicMaterial color={c.color} />
          </mesh>
        );
      })}
    </group>
  );
};

export const FitnessLandscape3DScene: React.FC<{
  frame: number;
  width: number;
  height: number;
  showHud?: boolean;
}> = ({ frame, width, height, showHud = true }) => {
  const time = frame / 30;
  return (
    <AbsoluteFill style={{ backgroundColor: "#02060F", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 1.8, 8.2], fov: 42 }}>
        <color attach="background" args={["#02060F"]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 8, 6]} intensity={1.5} />
        <FitnessLandscapeMesh time={time} />
      </ThreeCanvas>
      {showHud && (
        <>
          <div style={{ position: "absolute", left: 64, top: 52, zIndex: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.18em", color: "#F43F5E" }}>
              — CHAPTER 09 • EVOLUTIONARY FITNESS LANDSCAPE
            </div>
            <div style={{ fontSize: 42, fontWeight: 900, color: "#F8FAFC", marginTop: 6 }}>
              物理法則が彫り込む「適応度地形」の頂上へ
            </div>
            <div style={{ fontSize: 18, color: "#94A3B8", marginTop: 4 }}>
              異なる谷から出発した系統が、自然選択に押し上げられ同じ最適解の頂上へ収束する
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              right: 40,
              bottom: 14,
              background: "rgba(6, 10, 18, 0.82)",
              border: "1px solid rgba(148,163,184,0.25)",
              borderRadius: 6,
              padding: "6px 14px",
              fontSize: 13,
              color: "#94A3B8",
            }}
          >
            ※模式図（適応度地形における独立系統の最適解収束プロセスの3D概念表現）
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/**
 * 5. ConvergentConclusionScene (CH10)
 * 6大収斂設計図サマリー（FitnessLandscape3DScene を showHud={false} で背景再利用）
 */
export const ConvergentConclusionScene: React.FC<{
  frame: number;
  width: number;
  height: number;
}> = ({ frame, width, height }) => {
  const cards = [
    { num: "01", tag: "カニ化", title: "タラバガニ・カニダマシ", desc: "腹部折りたたみで防御・機動を最大化（5回以上独立進化）", color: "#F59E0B" },
    { num: "02", tag: "アリクイ化", title: "アリクイ・センザンコウ・ハリモグラ", desc: "莫大なアリ資源へ12回以上収斂（低体温代謝まで一致）", color: "#FB923C" },
    { num: "03", tag: "水中流線型", title: "サメ・イルカ・魚竜・ペンギン", desc: "水の密度800倍の流体力学が紡錘形と胎生まで強制", color: "#38BDF8" },
    { num: "04", tag: "カメラ眼", title: "タコ vs 人間・ハコクラゲ", desc: "Pax6を共有しつつ独立に40回以上進化。タコは盲点ゼロ", color: "#34D399" },
    { num: "05", tag: "4つの翼＆分子", title: "鳥・コウモリ・翼竜・昆虫", desc: "別骨格で同一翼型へ。コウモリ×イルカは遺伝子レベルで一致", color: "#A78BFA" },
    { num: "06", tag: "大陸・植物・電気", title: "有袋類ペア・サボテン・発電魚", desc: "同じ物理制約と生態的地位が、海を隔てて同じ設計を生む", color: "#F43F5E" },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#02060F", fontFamily: TOKENS.typography.fontSans }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.32 }}>
        <FitnessLandscape3DScene frame={frame} width={width} height={height} showHud={false} />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 45%, rgba(2,6,15,0.45) 0%, rgba(2,6,15,0.92) 100%)",
        }}
      />

      <div style={{ position: "relative", zIndex: 10, padding: "56px 175px 0 68px" }}>
        <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.18em", color: "#34D399" }}>
          — CHAPTER 10 • CONCLUSION
        </div>
        <div style={{ fontSize: 44, fontWeight: 900, color: "#F8FAFC", marginTop: 6 }}>
          物理法則が彫り上げた「6つの収斂設計図」
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 20,
            marginTop: 32,
          }}
        >
          {cards.map((c, idx) => {
            const p = smoothstep(idx * 45, idx * 45 + 30, frame);
            return (
              <div
                key={c.num}
                style={{
                  opacity: lerp(0.28, 1, p),
                  transform: `translateY(${(1 - p) * 16}px)`,
                  background: "rgba(8, 14, 26, 0.88)",
                  border: `1px solid ${c.color}55`,
                  borderLeft: `4px solid ${c.color}`,
                  borderRadius: 14,
                  padding: "18px 22px",
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, color: c.color, letterSpacing: "0.1em" }}>
                  {c.num} • {c.tag}
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, color: "#F8FAFC", marginTop: 4 }}>
                  {c.title}
                </div>
                <div style={{ fontSize: 15.5, color: "#CBD5E1", marginTop: 6, lineHeight: 1.5 }}>
                  {c.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          right: 170,
          bottom: 44,
          background: "rgba(6, 10, 18, 0.82)",
          border: "1px solid rgba(148,163,184,0.25)",
          borderRadius: 6,
          padding: "6px 14px",
          fontSize: 13,
          color: "#94A3B8",
        }}
      >
        生態アーカイブ｜音声：VOICEVOX（青山龍星）
      </div>
    </AbsoluteFill>
  );
};
