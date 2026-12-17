import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { PureSceneProps } from "../../core/types";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";
import { CalloutItem, DocumentaryHud } from "../hud/DocumentaryHud";

/**
 * 植物セルロース繊維向けカスタムシェーダー
 * - 長手方向の微細フィブリル筋（ストリエーション）
 * - 表層下散乱（Wrap Lighting + 逆光透過SSS）
 * - 顕微鏡風のクールなフレネル輪郭光
 */
const FIBER_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    // Organic surface undulation along the fiber length
    float rib = sin(uv.y * 37.699 + uv.x * 12.0) * 0.012 + sin(uv.x * 48.0) * 0.008;
    vec3 displaced = position + normal * rib;
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FIBER_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform float uDepthFade;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 Lkey = normalize(vec3(0.55, 0.72, 0.55));
    vec3 Lback = normalize(vec3(-0.4, -0.3, -0.85));

    // Longitudinal microfibril striations
    float striation = noise(vec2(vUv.x * 16.0, vUv.y * 42.0)) * 0.55
                    + noise(vec2(vUv.x * 42.0, vUv.y * 110.0)) * 0.45;

    // Wrap diffuse + subsurface translucency
    float wrapDiff = max(0.0, (dot(N, Lkey) + 0.55) / 1.55);
    float backSSS = pow(clamp(dot(V, -Lback), 0.0, 1.0), 2.2) * 0.45;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

    vec3 coreCol = uBaseColor * (0.65 + 0.55 * striation);
    vec3 sssCol = vec3(0.32, 0.78, 0.42);
    vec3 rimCol = vec3(0.35, 0.88, 0.78);

    vec3 color = coreCol * (0.28 + 0.92 * wrapDiff)
               + sssCol * backSSS * (0.5 + 0.5 * striation)
               + rimCol * fresnel * 0.62;

    // Microscopic fluid depth fog
    float dist = length(cameraPosition - vWorldPos);
    float fog = smoothstep(5.5, 13.5, dist);
    color = mix(color, vec3(0.02, 0.06, 0.09), clamp(fog + uDepthFade, 0.0, 0.92));

    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

/**
 * ルーメン微生物向けカスタムシェーダー（半透明膜・内部顆粒感・フレネル発光）
 */
const MICROBE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    float wobble = sin(position.y * 14.0 + position.x * 9.0) * 0.011;
    vec3 p = position + normal * wobble;
    vec4 worldPos = modelMatrix * vec4(p, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const MICROBE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(vec3(0.5, 0.75, 0.6));

    float ndotl = max(0.0, (dot(N, L) + 0.5) / 1.5);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.3);
    float internal = 0.5 + 0.5 * sin(vLocalPos.y * 22.0 + vLocalPos.x * 16.0);

    vec3 deepCore = vec3(0.58, 0.22, 0.04);
    vec3 warmBody = vec3(0.95, 0.56, 0.12);
    vec3 membrane = vec3(1.0, 0.86, 0.45);

    vec3 color = mix(deepCore, warmBody, 0.4 + 0.6 * ndotl) * (0.85 + 0.25 * internal);
    color += membrane * fresnel * 0.95;

    float dist = length(cameraPosition - vWorldPos);
    float fog = smoothstep(5.5, 13.0, dist);
    color = mix(color, vec3(0.02, 0.06, 0.09), fog * 0.85);

    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

/**
 * 発酵産物 (VFA) / 酵素のソフトボケ発光パーティクル（Points ShaderMaterial）
 */
const BOKEH_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;

  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (280.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BOKEH_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = exp(-d * d * 24.0);
    float halo = smoothstep(0.5, 0.05, d) * 0.55;
    vec3 col = mix(vec3(0.14, 0.78, 0.96), vec3(0.85, 0.98, 1.0), core);
    gl_FragColor = vec4(col, (core + halo) * vAlpha);
  }
`;

const BioMacroWorld: React.FC<{
  frame: number;
  durationInFrames: number;
  seed: number;
}> = ({ frame, durationInFrames, seed }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);

  // 1. Multi-depth Cellulose Fiber Bundle (hero focal plane + deep background layers)
  const fibers = useMemo(() => {
    const rand = createPrng(seed);
    const list: Array<{
      geo: THREE.TubeGeometry;
      color: THREE.Color;
      depthFade: number;
    }> = [];
    for (let i = 0; i < 14; i++) {
      const isBackground = i >= 9;
      const yBase = isBackground
        ? (rand() - 0.5) * 5.8
        : (i - 4) * 0.46 + (rand() - 0.5) * 0.2;
      const zBase = isBackground
        ? -2.8 - rand() * 2.4
        : (rand() - 0.5) * 1.4;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 9; s++) {
        const t = s / 9;
        const x = lerp(-7.0, 7.0, t);
        const y = yBase + Math.sin(t * Math.PI * 2.1 + i * 0.85) * 0.32;
        const z = zBase + Math.cos(t * Math.PI * 1.6 + i) * 0.38;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const radius = isBackground ? 0.22 + rand() * 0.14 : 0.14 + rand() * 0.08;
      const geo = new THREE.TubeGeometry(curve, 84, radius, 18, false);
      const col = new THREE.Color().setHSL(
        0.38 + (rand() - 0.5) * 0.07,
        0.54,
        isBackground ? 0.22 : 0.34
      );
      list.push({ geo, color: col, depthFade: isBackground ? 0.42 : 0.0 });
    }
    return list;
  }, [seed]);

  // 2. Microbes (68 hero-sized + smaller organic bacteria clustered around fibers)
  const microbes = useMemo(() => {
    const rand = createPrng(seed + 101);
    return Array.from({ length: 68 }, () => ({
      startPos: new THREE.Vector3(
        (rand() - 0.5) * 9.5,
        (rand() - 0.5) * 5.2,
        (rand() - 0.5) * 3.4 + 0.8
      ),
      targetPos: new THREE.Vector3(
        (rand() - 0.5) * 6.8,
        (rand() - 0.5) * 2.4,
        (rand() - 0.5) * 1.4 + 0.25
      ),
      rot: new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI),
      scale: 0.55 + rand() * 0.72,
      phase: rand() * Math.PI * 2,
    }));
  }, [seed]);

  // 3. Soft glowing bokeh VFA / enzyme particles
  const particleDescriptors = useMemo(() => {
    const rand = createPrng(seed + 202);
    return Array.from({ length: 240 }, () => ({
      origin: new THREE.Vector3(
        (rand() - 0.5) * 8.5,
        (rand() - 0.5) * 3.2,
        (rand() - 0.5) * 3.2
      ),
      drift: new THREE.Vector3(
        (rand() - 0.5) * 2.0,
        0.7 + rand() * 2.2,
        (rand() - 0.5) * 1.8
      ),
      delay: rand() * 0.42,
      size: 0.45 + rand() * 1.35,
      isAmbientDust: rand() < 0.28,
    }));
  }, [seed]);

  const pointsGeo = useMemo(() => {
    const positions = new Float32Array(particleDescriptors.length * 3);
    const sizes = new Float32Array(particleDescriptors.length);
    const alphas = new Float32Array(particleDescriptors.length);

    particleDescriptors.forEach((pt, idx) => {
      if (pt.isAmbientDust) {
        positions[idx * 3] = pt.origin.x + Math.sin(progress * 3.0 + idx) * 0.3;
        positions[idx * 3 + 1] = pt.origin.y + Math.cos(progress * 2.5 + idx) * 0.25;
        positions[idx * 3 + 2] = pt.origin.z + 1.5;
        sizes[idx] = pt.size * 1.6;
        alphas[idx] = 0.22;
      } else {
        const localT = smoothstep(0.25 + pt.delay * 0.5, 0.98, progress);
        positions[idx * 3] = pt.origin.x + pt.drift.x * localT;
        positions[idx * 3 + 1] = pt.origin.y + pt.drift.y * localT;
        positions[idx * 3 + 2] = pt.origin.z + pt.drift.z * localT;
        sizes[idx] = pt.size * (0.5 + 0.7 * Math.sin(localT * Math.PI));
        alphas[idx] = localT <= 0.01 ? 0.0 : Math.sin(localT * Math.PI) * 0.92;
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    return geo;
  }, [particleDescriptors, progress]);

  const attachT = smoothstep(0.08, 0.52, progress);

  return (
    <group
      position={[lerp(0.25, -0.25, progress), lerp(-0.1, 0.1, progress), 0]}
      rotation={[0.06, lerp(-0.1, 0.1, progress), 0]}
    >
      {/* Cellulose Fibers with SSS & Striation Shader */}
      {fibers.map((f, idx) => (
        <mesh key={idx} geometry={f.geo}>
          <shaderMaterial
            vertexShader={FIBER_VERTEX_SHADER}
            fragmentShader={FIBER_FRAGMENT_SHADER}
            uniforms={{
              uBaseColor: { value: f.color },
              uDepthFade: { value: f.depthFade },
            }}
          />
        </mesh>
      ))}

      {/* Organic Rumen Microbes with Translucent Membrane Shader */}
      {microbes.map((m, idx) => {
        const px =
          lerp(m.startPos.x, m.targetPos.x, attachT) +
          Math.sin(progress * 7.5 + m.phase) * 0.08;
        const py =
          lerp(m.startPos.y, m.targetPos.y, attachT) +
          Math.cos(progress * 6.5 + m.phase) * 0.08;
        const pz = lerp(m.startPos.z, m.targetPos.z, attachT);
        return (
          <mesh
            key={idx}
            position={[px, py, pz]}
            rotation={[m.rot.x + progress * 0.5, m.rot.y + progress * 0.7, m.rot.z]}
            scale={m.scale}
          >
            <capsuleGeometry args={[0.075, 0.22, 8, 16]} />
            <shaderMaterial
              vertexShader={MICROBE_VERTEX_SHADER}
              fragmentShader={MICROBE_FRAGMENT_SHADER}
            />
          </mesh>
        );
      })}

      {/* Soft Glowing Bokeh VFA / Enzyme Particles */}
      <points geometry={pointsGeo}>
        <shaderMaterial
          vertexShader={BOKEH_VERTEX_SHADER}
          fragmentShader={BOKEH_FRAGMENT_SHADER}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
};

export const BioMacroLookDevScene: React.FC<PureSceneProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
  seed = 42,
}) => {
  const callouts: CalloutItem[] = [
    {
      id: "fiber",
      targetX: 735,
      targetY: 565,
      labelX: 485,
      labelY: 425,
      title: "セルロース繊維（植物細胞壁）",
      detail: "哺乳類自身の消化酵素では分解できない強固な多糖構造",
      accentColor: TOKENS.colors.accentBio,
      appearFrame: 18,
    },
    {
      id: "microbe",
      targetX: 1055,
      targetY: 465,
      labelX: 1375,
      labelY: 345,
      title: "ルーメン細菌・原生動物",
      detail: "繊維表面へ付着し、セルラーゼ等の酵素で分解を開始",
      accentColor: TOKENS.colors.accentMicrobe,
      appearFrame: 40,
    },
    {
      id: "vfa",
      targetX: 1125,
      targetY: 625,
      labelX: 1385,
      labelY: 685,
      title: "発酵産物（揮発性脂肪酸・VFA）",
      detail: "分解された糖から生成され、ウシの主要エネルギー源として吸収",
      accentColor: TOKENS.colors.accentTerrain,
      appearFrame: 78,
    },
  ];

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        background: "radial-gradient(circle at 52% 48%, #0B1F29 0%, #03070D 80%)",
        overflow: "hidden",
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 0.1, 7.9], fov: 37, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <BioMacroWorld frame={frame} durationInFrames={durationInFrames} seed={seed} />
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="ECOLOGY MACRO LOOKDEV • PHASE 1.5"
        title="植物繊維の分解とルーメン微生物"
        subtitle="擬似SSS繊維シェーダー・半透明微生物膜・ソフトボケ発光粒子の品質検証"
        accentColor={TOKENS.colors.accentBio}
        callouts={callouts}
        legend={[
          { label: "セルロース繊維", color: TOKENS.colors.accentBio },
          { label: "ルーメン微生物", color: TOKENS.colors.accentMicrobe },
          { label: "発酵産物 (VFA)", color: "#22D3EE" },
        ]}
        scientificNote="※模式図（実際の分子スケール・反応速度を忠実に再現したものではありません）"
      />
    </div>
  );
};
