import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { PureSceneProps } from "../../core/types";
import { TOKENS } from "../../core/tokens";
import { lerp, smoothstep } from "../../core/prng";
import { CalloutItem, DocumentaryHud } from "../hud/DocumentaryHud";

/**
 * 16bit相当 Float32 DEM 標高データ生成（将来は国土地理院 / OpenTopography の実DEM配列をそのまま流し込む）
 */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function sampleElevation(nx: number, ny: number): number {
  let amp = 1.0;
  let freq = 1.4;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < 7; o++) {
    const n = valueNoise(nx * freq + 12.7, ny * freq + 8.3);
    const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
    sum += ridge * ridge * amp;
    norm += amp;
    amp *= 0.47;
    freq *= 2.06;
  }
  const base = sum / norm;
  // Slightly shift peak right-center so top-left title has clean negative space
  const px = nx - 0.08;
  const py = ny + 0.04;
  const dist = Math.hypot(px * 0.92, py * 0.92);
  const massif = Math.max(0, 1.0 - dist * 0.58);
  const valley = Math.exp(-Math.pow((nx + ny * 0.4 + 0.12) * 3.2, 2)) * 0.34;
  return Math.max(0.03, base * massif * 1.48 - valley);
}

const TERRAIN_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying float vElev;

  void main() {
    vUv = uv;
    vElev = position.y;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const TERRAIN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uHeightMap;
  uniform vec3 uSunDir;
  uniform float uMaxHeight;
  uniform float uHighlightBand;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying float vElev;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.07;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // High-frequency procedural rock micro-detail normal perturbation
    float eps = 0.0025;
    float d0 = fbm(vUv * 58.0);
    float dx = fbm((vUv + vec2(eps, 0.0)) * 58.0) - d0;
    float dy = fbm((vUv + vec2(0.0, eps)) * 58.0) - d0;
    vec3 microN = normalize(N + vec3(-dx, 0.0, -dy) * 5.2);

    float h = clamp(vElev / uMaxHeight, 0.0, 1.0);
    float slope = 1.0 - clamp(microN.y, 0.0, 1.0);

    // 1. Soft heightfield raymarched self-shadow from DEM texture
    float shadow = 1.0;
    vec2 rayStep = normalize(uSunDir.xz) * 0.011;
    float rayH = h;
    float hStep = (uSunDir.y / max(0.001, length(uSunDir.xz))) * 0.011 * (12.0 / uMaxHeight);
    vec2 sampleUv = vUv;
    for (int i = 1; i <= 14; i++) {
      sampleUv += rayStep;
      rayH += hStep;
      if (sampleUv.x < 0.0 || sampleUv.x > 1.0 || sampleUv.y < 0.0 || sampleUv.y > 1.0) break;
      float occ = texture2D(uHeightMap, sampleUv).r;
      if (occ > rayH) {
        shadow = min(shadow, smoothstep(0.09, 0.0, occ - rayH));
      }
    }
    shadow = mix(0.28, 1.0, shadow);

    // 2. Curvature / Cavity AO from DEM neighbors
    float hL = texture2D(uHeightMap, vUv + vec2(-0.006, 0.0)).r;
    float hR = texture2D(uHeightMap, vUv + vec2( 0.006, 0.0)).r;
    float hD = texture2D(uHeightMap, vUv + vec2(0.0, -0.006)).r;
    float hU = texture2D(uHeightMap, vUv + vec2(0.0,  0.006)).r;
    float avgH = 0.25 * (hL + hR + hD + hU);
    float cavity = clamp(0.5 + (h - avgH) * 28.0, 0.0, 1.0);
    float ao = mix(0.52, 1.06, cavity);

    // 3. Naturalistic elevation & slope biome albedo
    float detailVar = (d0 - 0.5) * 0.12;
    vec3 riverBed   = vec3(0.09, 0.19, 0.16);
    vec3 subAlpine  = vec3(0.12, 0.27, 0.16);
    vec3 tundra     = vec3(0.26, 0.29, 0.21);
    vec3 granite    = vec3(0.26, 0.28, 0.31) + detailVar;
    vec3 snow       = vec3(0.90, 0.93, 0.97);

    vec3 albedo = mix(riverBed, subAlpine, smoothstep(0.08, 0.32, h));
    albedo = mix(albedo, tundra, smoothstep(0.42, 0.58, h));
    albedo = mix(albedo, granite, smoothstep(0.56, 0.72, h));
    albedo = mix(albedo, granite * 0.85, smoothstep(0.22, 0.52, slope));

    float snowMask = smoothstep(0.68, 0.84, h + detailVar * 0.6) * (1.0 - smoothstep(0.32, 0.62, slope));
    albedo = mix(albedo, snow, snowMask);

    // 4. Crisp cartographic contour lines (subtle, refined)
    float contourFreq = 20.0;
    float contour = abs(fract(h * contourFreq - 0.5) - 0.5) / max(0.0001, fwidth(h * contourFreq));
    float contourLine = 1.0 - smoothstep(0.0, 1.15, contour);
    albedo = mix(albedo, albedo * 0.68 + vec3(0.05, 0.10, 0.14), contourLine * 0.24);

    // 5. Razor-sharp scientific timberline iso-line (~2,200m, h = 0.56)
    float distTimber = abs(h - 0.56);
    float sharpLine = 1.0 - smoothstep(0.001, 0.0065, distTimber);
    float softAura = exp(-pow(distTimber * 42.0, 2.0)) * 0.25;
    vec3 timberGlow = vec3(0.22, 0.78, 0.98) * (sharpLine * 1.15 + softAura) * uHighlightBand;

    // 6. Golden-hour key sun + cool zenith fill + valley mist
    float ndotl = max(dot(microN, L), 0.0);
    vec3 sunCol = vec3(1.38, 1.18, 0.94);
    vec3 skyFill = vec3(0.15, 0.24, 0.38) * (0.45 + 0.55 * microN.y);
    float rim = pow(1.0 - max(dot(microN, V), 0.0), 3.6) * 0.26;

    vec3 color = albedo * (skyFill * ao + sunCol * ndotl * shadow * ao)
               + vec3(0.35, 0.58, 0.82) * rim * shadow
               + timberGlow;

    // Low-lying valley mist for cinematic depth
    float mist = smoothstep(0.28, 0.03, h) * 0.22;
    color = mix(color, vec3(0.16, 0.24, 0.34), mist);

    // Aerial perspective distance fog
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(10.5, 25.0, dist);
    color = mix(color, vec3(0.04, 0.07, 0.12), fogFactor * 0.88);

    // ACES Filmic ToneMapping
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

const TerrainMesh: React.FC<{ frame: number; durationInFrames: number }> = ({
  frame,
  durationInFrames,
}) => {
  const maxHeight = 3.1;

  const { geometry, heightTexture, strataGeometry } = useMemo(() => {
    const size = 12;
    const seg = 240;
    const texSize = 256;

    // 1. Build 16bit-equivalent Float32 DEM texture
    const data = new Float32Array(texSize * texSize * 4);
    for (let y = 0; y < texSize; y++) {
      for (let x = 0; x < texSize; x++) {
        const u = x / (texSize - 1);
        const v = y / (texSize - 1);
        const nx = (u - 0.5) * 2.0;
        const ny = (0.5 - v) * 2.0;
        const h = sampleElevation(nx, ny);
        const idx = (y * texSize + x) * 4;
        data[idx] = h;
        data[idx + 1] = h;
        data[idx + 2] = h;
        data[idx + 3] = 1.0;
      }
    }
    const tex = new THREE.DataTexture(
      data,
      texSize,
      texSize,
      THREE.RGBAFormat,
      THREE.FloatType
    );
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    // 2. Build high-resolution displaced mesh
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nx = x / (size * 0.5);
      const ny = z / (size * 0.5);
      pos.setY(i, sampleElevation(nx, ny) * maxHeight);
    }
    geo.computeVertexNormals();

    // 3. Geological cutaway base block
    const plinth = new THREE.BoxGeometry(size, 0.55, size);
    plinth.translate(0, -0.275, 0);

    return { geometry: geo, heightTexture: tex, strataGeometry: plinth };
  }, []);

  const progress = frame / Math.max(1, durationInFrames - 1);
  const highlightBand = smoothstep(0.2, 0.55, progress);

  const uniforms = useMemo(
    () => ({
      uHeightMap: { value: heightTexture },
      uSunDir: { value: new THREE.Vector3(0.82, 0.42, 0.38).normalize() },
      uMaxHeight: { value: maxHeight },
      uHighlightBand: { value: highlightBand },
    }),
    [heightTexture, highlightBand]
  );

  const rotY = lerp(-0.28, 0.1, progress);

  return (
    <group rotation={[0, rotY, 0]} position={[0.15, -0.85, 0]}>
      <mesh geometry={geometry}>
        <shaderMaterial
          vertexShader={TERRAIN_VERTEX_SHADER}
          fragmentShader={TERRAIN_FRAGMENT_SHADER}
          uniforms={uniforms}
        />
      </mesh>
      <mesh geometry={strataGeometry}>
        <meshStandardMaterial color="#0b121c" roughness={0.9} metalness={0.1} />
      </mesh>
    </group>
  );
};

export const TerrainLookDevScene: React.FC<PureSceneProps> = ({
  frame,
  fps,
  durationInFrames,
  width,
  height,
}) => {
  const callouts: CalloutItem[] = [
    {
      id: "alpine",
      targetX: 1030,
      targetY: 315,
      labelX: 1370,
      labelY: 220,
      title: "高山帯・雪線（2,800m+）",
      detail: "低温・強風により高木が育たず、高山植物と岩場が支配する領域",
      accentColor: TOKENS.colors.accentAlpine,
      appearFrame: 20,
    },
    {
      id: "timberline",
      targetX: 1125,
      targetY: 505,
      labelX: 1410,
      labelY: 475,
      title: "森林限界（約 2,200m）",
      detail: "気温勾配と積雪が植生と動物生息域の境界を決定する",
      accentColor: TOKENS.colors.accentTerrain,
      appearFrame: 38,
    },
    {
      id: "valley",
      targetX: 785,
      targetY: 660,
      labelX: 490,
      labelY: 700,
      title: "氷食谷・河川流域",
      detail: "融雪水と栄養塩が集まり、大型草食動物の主要な採食地となる",
      accentColor: TOKENS.colors.accentBio,
      appearFrame: 56,
    },
  ];

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        background: "linear-gradient(180deg, #050911 0%, #0B1422 100%)",
        overflow: "hidden",
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0.4, 5.2, 11.4], fov: 35, near: 0.1, far: 80 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 6]} intensity={1.2} />
        <TerrainMesh frame={frame} durationInFrames={durationInFrames} />
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="TERRAIN LOOKDEV • PHASE 1.5"
        title="標高帯と植生限界の立体構造"
        subtitle="Float32 DEMレイマーチ陰影・微細岩肌法線・森林限界等高線シェーダー検証"
        accentColor={TOKENS.colors.accentTerrain}
        callouts={callouts}
        legend={[
          { label: "高山帯・雪線", color: "#E6EEF8", range: "2,800m+" },
          { label: "森林限界", color: "#38BDF8", range: "~2,200m" },
          { label: "亜高山帯林", color: "#2D6A4F", range: "1,200–2,200m" },
          { label: "渓谷・流域", color: "#1B4332", range: "< 1,200m" },
        ]}
        scientificNote="※LookDev検証用 Float32 標高モデル（標高倍率 1.8×）｜本番は国土地理院 / OpenTopography 16bit DEMへ接続"
      />
    </div>
  );
};
