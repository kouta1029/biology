import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { PureSceneProps } from "../../core/types";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";
import { CalloutItem, DocumentaryHud } from "../hud/DocumentaryHud";

export type IonChannelMode = "ttx_block" | "btx_open";

export interface IonChannelMacroProps extends PureSceneProps {
  mode: IonChannelMode;
  showHud?: boolean;
}

const PROTEIN_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PROTEIN_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uCoreColor;
  uniform vec3 uRimColor;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(vec3(0.5, 0.8, 0.6));
    float wrap = max(0.0, (dot(N, L) + 0.5) / 1.5);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
    vec3 col = uCoreColor * (0.35 + 0.85 * wrap) + uRimColor * fresnel * 1.15;
    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

const ION_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (300.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ION_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uIonColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = exp(-d * d * 24.0);
    float halo = smoothstep(0.5, 0.05, d) * 0.55;
    vec3 col = mix(uIonColor, vec3(0.95, 0.99, 1.0), core);
    gl_FragColor = vec4(col, (core + halo) * vAlpha);
  }
`;

const IonChannelWorld: React.FC<{
  frame: number;
  durationInFrames: number;
  mode: IonChannelMode;
  seed: number;
}> = ({ frame, durationInFrames, mode, seed }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  const bindT = smoothstep(0.15, 0.55, progress);

  // Phospholipid bilayer heads surrounding the central pore
  const lipids = useMemo(() => {
    const rand = createPrng(seed);
    const items: Array<{ x: number; z: number; yOff: number; r: number }> = [];
    for (let i = 0; i < 240; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 1.65 + rand() * 5.2;
      items.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        yOff: (rand() - 0.5) * 0.12,
        r: 0.11 + rand() * 0.035,
      });
    }
    return items;
  }, [seed]);

  // Na+ ion particles flowing through or blocked by the channel
  const ionSeeds = useMemo(() => {
    const rand = createPrng(seed + 77);
    return Array.from({ length: 180 }, () => ({
      angle: rand() * Math.PI * 2,
      radius: rand() * 0.58,
      phase: rand(),
      size: 0.55 + rand() * 1.15,
      speed: 0.65 + rand() * 0.6,
    }));
  }, [seed]);

  const ionGeometry = useMemo(() => {
    const positions = new Float32Array(ionSeeds.length * 3);
    const sizes = new Float32Array(ionSeeds.length);
    const alphas = new Float32Array(ionSeeds.length);

    ionSeeds.forEach((ion, idx) => {
      const cycle = (ion.phase + progress * ion.speed * (mode === "btx_open" ? 2.4 : 1.3)) % 1;
      let y = lerp(3.4, -3.2, cycle);
      let r = ion.radius;
      let alpha = Math.sin(cycle * Math.PI) * 0.95;

      if (mode === "ttx_block") {
        // Blocked at the outer vestibule (y ~ 1.35) once TTX binds
        const blockedY = 1.35 + (ion.phase * 1.4);
        if (y < blockedY && bindT > 0.35) {
          y = lerp(y, blockedY + Math.sin(progress * 14 + idx) * 0.12, bindT);
          r = lerp(r, 0.35 + ion.radius * 1.35, bindT);
        }
        // Intracellular ions fade out when channel is sealed
        if (y < 0.2) {
          alpha *= 1 - bindT * 0.92;
        }
      } else {
        // BTX: forced open -> surging bright torrent through the wide pore
        const funnel = smoothstep(2.6, 0.8, Math.abs(y));
        r = lerp(ion.radius * 1.8, ion.radius * 0.72, funnel);
        alpha = Math.sin(cycle * Math.PI) * lerp(0.75, 1.0, bindT);
      }

      positions[idx * 3] = Math.cos(ion.angle + progress * 1.8) * r;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(ion.angle + progress * 1.8) * r;
      sizes[idx] = ion.size * (mode === "btx_open" ? 1.15 : 0.95);
      alphas[idx] = alpha;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    return geo;
  }, [ionSeeds, progress, bindT, mode]);

  // 4 transmembrane subunits open wider in BTX mode, constrict slightly in TTX mode
  const subunitRadius =
    mode === "btx_open" ? lerp(0.86, 1.12, bindT) : lerp(0.92, 0.82, bindT);
  const subunitTilt = mode === "btx_open" ? lerp(0.08, 0.24, bindT) : 0.06;

  const proteinCore =
    mode === "ttx_block"
      ? new THREE.Color("#1E3A5F")
      : new THREE.Color("#164E63");
  const proteinRim =
    mode === "ttx_block"
      ? new THREE.Color("#FB7185").lerp(new THREE.Color("#38BDF8"), 1 - bindT)
      : new THREE.Color("#00E5FF");

  // Toxin molecule cluster geometry
  const toxinY =
    mode === "ttx_block"
      ? lerp(2.8, 1.18, bindT) // TTX plugs the top opening
      : lerp(2.5, 0.25, bindT); // BTX wedges into the channel wall
  const toxinX = mode === "ttx_block" ? 0 : lerp(1.9, 0.78, bindT);
  const toxinColor = mode === "ttx_block" ? "#FB7185" : "#FACC15";
  const toxinEmissive = mode === "ttx_block" ? "#E11D48" : "#CA8A04";

  return (
    <group rotation={[0.18, lerp(-0.22, 0.22, progress), 0]}>
      {/* Upper & Lower Phospholipid Bilayer Sheets */}
      <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.55, 8.5, 64]} />
        <meshStandardMaterial
          color="#0F2537"
          transparent
          opacity={0.48}
          roughness={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.55, 8.5, 64]} />
        <meshStandardMaterial
          color="#0A1B29"
          transparent
          opacity={0.44}
          roughness={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Phospholipid Head Spheres */}
      {lipids.map((lp, idx) => (
        <React.Fragment key={idx}>
          <mesh position={[lp.x, 0.78 + lp.yOff, lp.z]}>
            <sphereGeometry args={[lp.r, 10, 8]} />
            <meshStandardMaterial color="#1E3A5F" roughness={0.45} />
          </mesh>
          <mesh position={[lp.x, -0.78 - lp.yOff, lp.z]}>
            <sphereGeometry args={[lp.r, 10, 8]} />
            <meshStandardMaterial color="#172F4D" roughness={0.5} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Voltage-Gated Sodium Channel (4 Symmetrical Transmembrane Subunits) */}
      {[0, 1, 2, 3].map((i) => {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const sx = Math.cos(ang) * subunitRadius;
        const sz = Math.sin(ang) * subunitRadius;
        return (
          <group
            key={i}
            position={[sx, 0, sz]}
            rotation={[Math.sin(ang) * subunitTilt, -ang, -Math.cos(ang) * subunitTilt]}
          >
            <mesh>
              <capsuleGeometry args={[0.42, 1.65, 14, 24]} />
              <shaderMaterial
                vertexShader={PROTEIN_VERTEX_SHADER}
                fragmentShader={PROTEIN_FRAGMENT_SHADER}
                uniforms={{
                  uCoreColor: { value: proteinCore },
                  uRimColor: { value: proteinRim },
                }}
              />
            </mesh>
          </group>
        );
      })}

      {/* Toxin Molecule Cluster (TTX plug or BTX wedge) */}
      <group
        position={[toxinX, toxinY, 0]}
        rotation={[progress * 1.4, progress * 2.1, 0]}
      >
        {[
          [0, 0, 0, 0.28],
          [0.24, 0.14, 0.12, 0.18],
          [-0.24, 0.12, -0.1, 0.19],
          [0.1, -0.22, 0.18, 0.17],
          [-0.14, -0.18, -0.16, 0.16],
          [0, 0.28, -0.14, 0.16],
        ].map(([x, y, z, r], idx) => (
          <mesh key={idx} position={[x, y, z]}>
            <icosahedronGeometry args={[r, 2]} />
            <meshPhysicalMaterial
              color={toxinColor}
              emissive={toxinEmissive}
              emissiveIntensity={1.25}
              roughness={0.22}
              clearcoat={0.75}
            />
          </mesh>
        ))}
      </group>

      {/* Na+ Luminous Bokeh Ions */}
      <points geometry={ionGeometry}>
        <shaderMaterial
          vertexShader={ION_VERTEX_SHADER}
          fragmentShader={ION_FRAGMENT_SHADER}
          uniforms={{
            uIonColor: {
              value: new THREE.Color(
                mode === "btx_open" ? "#00E5FF" : "#38BDF8"
              ),
            },
          }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
};

export const IonChannelMacroScene: React.FC<IonChannelMacroProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
  seed = 102,
  mode,
  showHud = true,
}) => {
  const isTTX = mode === "ttx_block";

  const callouts: CalloutItem[] = isTTX
    ? [
        {
          id: "toxin",
          targetX: 960,
          targetY: 365,
          labelX: 1330,
          labelY: 265,
          title: "テトロドトキシン（TTX）",
          detail: "開口部に「栓」のように精密結合し、イオンの通り道を物理的に遮断",
          accentColor: "#FB7185",
          appearFrame: 20,
        },
        {
          id: "channel",
          targetX: 830,
          targetY: 545,
          labelX: 485,
          labelY: 455,
          title: "電位依存性ナトリウムチャネル",
          detail: "神経の電気信号（活動電位）を伝える細胞膜上の分子スイッチ",
          accentColor: "#38BDF8",
          appearFrame: 36,
        },
        {
          id: "stopped",
          targetX: 960,
          targetY: 710,
          labelX: 1350,
          labelY: 670,
          title: "神経信号の停止（呼吸麻痺）",
          detail: "細胞内への Na+ 流入が止まり、筋肉への指令が途絶える",
          accentColor: "#94A3B8",
          appearFrame: 56,
        },
      ]
    : [
        {
          id: "toxin",
          targetX: 1085,
          targetY: 500,
          labelX: 1365,
          labelY: 350,
          title: "バトラコトキシン（BTX）",
          detail: "チャネル側壁に結合し、閉じるはずの扉を「開きっぱなし」に固定",
          accentColor: "#FACC15",
          appearFrame: 20,
        },
        {
          id: "channel",
          targetX: 815,
          targetY: 545,
          labelX: 485,
          labelY: 455,
          title: "強制開放されたチャネル",
          detail: "TTX（閉じる毒）とは真逆の作用で神経制御を破綻させる",
          accentColor: "#00E5FF",
          appearFrame: 36,
        },
        {
          id: "surge",
          targetX: 960,
          targetY: 700,
          labelX: 1365,
          labelY: 670,
          title: "Na+ イオンの暴走流入",
          detail: "電気信号が止まらなくなり、激しい痙攣・心停止を引き起こす",
          accentColor: "#FB7185",
          appearFrame: 56,
        },
      ];

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        background: isTTX
          ? "radial-gradient(circle at 50% 48%, #101A2C 0%, #04070D 80%)"
          : "radial-gradient(circle at 50% 48%, #0C2330 0%, #04070D 80%)",
        overflow: "hidden",
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 1.35, 6.8], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.42} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#FFF7ED" />
        <directionalLight position={[-6, -3, 4]} intensity={1.2} color="#00E5FF" />
        <IonChannelWorld
          frame={frame}
          durationInFrames={durationInFrames}
          mode={mode}
          seed={seed}
        />
      </ThreeCanvas>

      {showHud && (
        <DocumentaryHud
          frame={frame}
          fps={fps}
          kicker={
            isTTX
              ? "VENOM CH02 • TETRODOTOXIN (BLOCK)"
              : "VENOM CH03 • BATRACHOTOXIN (FORCE OPEN)"
          }
          title={
            isTTX
              ? "神経スイッチを「閉じる」猛毒"
              : "神経スイッチを「開きっぱなしにする」猛毒"
          }
          subtitle={
            isTTX
              ? "ヒョウモンダコ・フグが持つテトロドトキシン（TTX）のチャネル遮断メカニズム"
              : "モウドクフキヤガエルが持つバトラコトキシン（BTX）の強制開放メカニズム"
          }
          accentColor={isTTX ? "#FB7185" : "#FACC15"}
          callouts={callouts}
          legend={
            isTTX
              ? [
                  { label: "TTX 毒分子（栓）", color: "#FB7185" },
                  { label: "Na+ イオン", color: "#38BDF8" },
                  { label: "ナトリウムチャネル", color: "#1E3A5F" },
                ]
              : [
                  { label: "BTX 毒分子（くさび）", color: "#FACC15" },
                  { label: "Na+ 暴走流入", color: "#00E5FF" },
                  { label: "強制開放チャネル", color: "#164E63" },
                ]
          }
          scientificNote="※模式図（実際の分子形状・イオン移動速度は理解のための概念表現）"
        />
      )}
    </div>
  );
};
