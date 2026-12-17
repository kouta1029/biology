import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";
import { AnimatedModel, useGlbAsset } from "../models/AnimatedModel";
import { CalloutItem, DocumentaryHud } from "../hud/DocumentaryHud";
import { IonChannelMacroScene } from "../bio/IonChannelMacroScene";

const DARK_BG = "radial-gradient(circle at 50% 45%, #0D1B2C 0%, #03060C 82%)";

/**
 * 許諾確認済み実写写真（Wikimedia Commons）を Ken Burns ズーム＋放送品質グレーディング＋CCクレジット付で表示
 */
export const RealPhotoShowcaseScene: React.FC<{
  frame: number;
  durationInFrames: number;
  src: string;
  kicker: string;
  title: string;
  subtitle: string;
  accentColor: string;
  credit: string;
  objectPosition?: string;
  startScale?: number;
  endScale?: number;
}> = ({
  frame,
  durationInFrames,
  src,
  kicker,
  title,
  subtitle,
  accentColor,
  credit,
  objectPosition = "center center",
  startScale = 1.03,
  endScale = 1.12,
}) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  const scale = lerp(startScale, endScale, progress);
  const titleP = smoothstep(4, 22, frame);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#03060C",
        overflow: "hidden",
        fontFamily: TOKENS.typography.fontSans,
        color: TOKENS.colors.textPrimary,
      }}
    >
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition,
          transform: `scale(${scale})`,
          filter: "contrast(1.06) saturate(1.06) brightness(0.92)",
        }}
      />
      {/* Cinema vignette & top-left scrim */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 46%, rgba(3,6,12,0.72) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 68% 46% at 0% 0%, rgba(4,8,15,0.82) 0%, rgba(4,8,15,0.42) 48%, rgba(4,8,15,0) 100%)",
        }}
      />

      {/* Title Block */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: TOKENS.video.safeMarginY,
          opacity: titleP,
          transform: `translateY(${(1 - titleP) * 12}px)`,
          maxWidth: 820,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: "0.16em",
            color: accentColor,
            marginBottom: 8,
          }}
        >
          <span style={{ width: 24, height: 2, background: accentColor, display: "inline-block" }} />
          {kicker}
        </div>
        <div
          style={{
            fontSize: 42,
            fontWeight: 800,
            letterSpacing: "0.03em",
            textShadow: "0 4px 24px rgba(0,0,0,0.85)",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 20,
            color: "#CBD5E1",
            marginTop: 6,
            textShadow: "0 2px 14px rgba(0,0,0,0.9)",
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Bottom-right CC Photo Attribution */}
      <div
        style={{
          position: "absolute",
          right: TOKENS.video.safeMarginX,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(6, 10, 18, 0.78)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "6px 14px",
          fontSize: 13,
          color: "#CBD5E1",
        }}
      >
        {credit}
      </div>
    </AbsoluteFill>
  );
};

/**
 * 【改善④】CH01 V01_L03: 3種の実3Dモデル (.glb) が暗黒スタジオ空間に勢揃い！
 * ヤドクガエル (+48f) → ヒョウモンダコ (+92f) → アンボイナガイ (+136f) が呼称に同期して出現。
 */
export const VenomTrio3DScaleScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const frogGltf = useGlbAsset("models/ref_poison_dart_frog.glb");
  const octoGltf = useGlbAsset("models/ref_blue_ringed_octopus.glb");
  const snailGltf = useGlbAsset("models/ref_cone_snail.glb");

  const progress = frame / Math.max(1, durationInFrames - 1);
  const spin = lerp(-0.35, 0.95, progress);

  const pFrog = smoothstep(38, 60, frame);
  const pOcto = smoothstep(84, 106, frame);
  const pSnail = smoothstep(128, 150, frame);

  const specs = [
    { name: "モウドクフキヤガエル", size: "約 5 cm", tag: "皮膚毒 (BTX)", color: "#FACC15", p: pFrog },
    { name: "ヒョウモンダコ", size: "約 10 cm", tag: "唾液腺毒 (TTX)", color: "#00E5FF", p: pOcto },
    { name: "アンボイナガイ", size: "約 12 cm", tag: "毒の銛 (コノトキシン)", color: "#FB7185", p: pSnail },
  ];

  return (
    <AbsoluteFill style={{ background: DARK_BG, overflow: "hidden", fontFamily: TOKENS.typography.fontSans }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 1.55, 6.4], fov: 34, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#FFF7ED" />
        <directionalLight position={[-5, 4, -4]} intensity={1.3} color="#38BDF8" />
        <gridHelper args={[16, 32, "#1E3A5F", "#0B1829"]} position={[0, -0.55, 0]} />

        {/* Left: Golden Poison Dart Frog */}
        <AnimatedModel
          gltf={frogGltf}
          frame={frame}
          fps={fps}
          lookMode="xray"
          tintColor="#FACC15"
          position={[-2.15, -0.35, 0]}
          rotation={[0, spin + 0.35, 0]}
          scale={Math.max(0.0001, 0.78 * pFrog)}
        />

        {/* Center: Blue-Ringed Octopus */}
        <AnimatedModel
          gltf={octoGltf}
          frame={frame}
          fps={fps}
          lookMode="xray"
          tintColor="#00E5FF"
          position={[0, -0.35, 0.2]}
          rotation={[0, spin - 0.15, 0]}
          scale={Math.max(0.0001, 0.56 * pOcto)}
        />

        {/* Right: Geography Cone Snail */}
        <AnimatedModel
          gltf={snailGltf}
          frame={frame}
          fps={fps}
          lookMode="xray"
          tintColor="#FB7185"
          position={[2.15, -0.35, 0]}
          rotation={[0, spin - 0.45, 0]}
          scale={Math.max(0.0001, 0.82 * pSnail)}
        />
      </ThreeCanvas>

      {/* Top Header */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: TOKENS.video.safeMarginY,
          color: "#F8FAFC",
          opacity: smoothstep(0, 16, frame),
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#00E5FF" }}>
          CHAPTER 01 • 3D SPECIMEN SCALE
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, marginTop: 6 }}>
          手のひらに収まる「3つの極小化学兵器」
        </div>
      </div>

      {/* Bottom Dark Specimen Badges (clear above subtitle bar) */}
      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: TOKENS.video.safeMarginX,
          bottom: 245,
          display: "flex",
          gap: 36,
        }}
      >
        {specs.map((s) => (
          <div
            key={s.name}
            style={{
              flex: 1,
              opacity: s.p,
              transform: `translateY(${(1 - s.p) * 16}px)`,
              background: "rgba(7, 13, 24, 0.84)",
              border: `1px solid ${s.color}55`,
              borderLeft: `4px solid ${s.color}`,
              borderRadius: 10,
              padding: "14px 20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: s.color }}>{s.tag}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#F8FAFC", marginTop: 3 }}>{s.name}</div>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: s.color, fontVariantNumeric: "tabular-nums" }}>
              {s.size}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * CH03 冒頭: 実3D モウドクフキヤガエル (.glb) の黄金 X線透視ヒーロー回転
 */
export const FrogXrayHeroScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const frogGltf = useGlbAsset("models/ref_poison_dart_frog.glb");
  const progress = frame / Math.max(1, durationInFrames - 1);
  const rotY = lerp(-0.55, Math.PI * 1.15, progress);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #1C1A0B 0%, #04070D 80%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 1.35, 4.4], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#FEF08A" />
        <gridHelper args={[14, 28, "#713F12", "#1C1408"]} position={[0, -0.55, 0]} />
        <AnimatedModel
          gltf={frogGltf}
          frame={frame}
          fps={fps}
          lookMode="xray"
          tintColor="#FACC15"
          position={[0, -0.55, 0]}
          rotation={[0, rotY, 0]}
          scale={1.08}
        />
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 03 • COLOMBIAN RAINFOREST"
        title="モウドクフキヤガエル：自然界屈指の皮膚毒"
        subtitle="コロンビア太平洋岸の多雨林に潜む体長5cmの黄金カエル（バトラコトキシン）"
        accentColor="#FACC15"
        callouts={[
          {
            id: "skin",
            targetX: 980,
            targetY: 460,
            labelX: 1330,
            labelY: 340,
            title: "皮膚腺から分泌される BTX",
            detail: "捕食者を遠ざける鮮やかな黄金色の警告色（アポセマティズム）",
            accentColor: "#FACC15",
            appearFrame: 60,
          },
        ]}
        scientificNote="※3D X線透視モデル（Colab Hunyuan3D-2mini 生成）"
      />
    </AbsoluteFill>
  );
};

const INSULIN_BOKEH_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (240.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const INSULIN_BOKEH_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = exp(-d * d * 24.0);
    float halo = smoothstep(0.5, 0.05, d) * 0.52;
    vec3 col = mix(vec3(0.0, 0.88, 1.0), vec3(0.90, 0.99, 1.0), core);
    gl_FragColor = vec4(col, (core + halo) * vAlpha);
  }
`;

/**
 * 【改善①】CH04 アンボイナガイ 3D X線透視 ＋ 毒の銛（歯舌）射出 ＋ ソフトボケ発光インスリン拡散
 */
export const ConeSnailHarpoonScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
  frameOffset?: number;
}> = ({ frame, fps, durationInFrames, frameOffset = 0 }) => {
  const snailGltf = useGlbAsset("models/ref_cone_snail.glb");
  const absFrame = frame + frameOffset;
  const progress = frame / Math.max(1, durationInFrames - 1);

  const harpoonFire = smoothstep(320, 410, absFrame);
  const insulinCloud = smoothstep(1295, 1460, absFrame);

  const insulinSeeds = useMemo(() => {
    const rand = createPrng(404);
    return Array.from({ length: 160 }, () => ({
      dir: new THREE.Vector3(
        0.2 + rand() * 2.1,
        (rand() - 0.5) * 1.65,
        (rand() - 0.5) * 1.5
      ),
      size: 0.45 + rand() * 1.05,
      phase: rand() * Math.PI * 2,
    }));
  }, []);

  const insulinGeo = useMemo(() => {
    const positions = new Float32Array(insulinSeeds.length * 3);
    const sizes = new Float32Array(insulinSeeds.length);
    const alphas = new Float32Array(insulinSeeds.length);
    insulinSeeds.forEach((pt, idx) => {
      positions[idx * 3] = 0.65 + pt.dir.x * insulinCloud;
      positions[idx * 3 + 1] =
        0.72 + pt.dir.y * insulinCloud + Math.sin(progress * 8 + pt.phase) * 0.06;
      positions[idx * 3 + 2] = pt.dir.z * insulinCloud;
      sizes[idx] = pt.size * (0.4 + 0.6 * insulinCloud);
      alphas[idx] = insulinCloud * 0.82;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    return geo;
  }, [insulinSeeds, insulinCloud, progress]);

  const callouts: CalloutItem[] = [
    {
      id: "gland",
      targetX: 790,
      targetY: 540,
      labelX: 460,
      labelY: 410,
      title: "殻の奥の毒腺＆歯舌（しぜつ）",
      detail: "数百種のペプチド（コノトキシン）を調合する化学工場",
      accentColor: "#FB7185",
      appearFrame: 315,
    },
    {
      id: "harpoon",
      targetX: 1185,
      targetY: 500,
      labelX: 1380,
      labelY: 335,
      title: "使い捨ての「毒の銛（もり）」",
      detail: "動きの遅い巻貝が素早い魚を一瞬で仕留める射出機構",
      accentColor: "#FACC15",
      appearFrame: 365,
    },
    {
      id: "insulin",
      targetX: 1245,
      targetY: 610,
      labelX: 1380,
      labelY: 640,
      title: "水中へ放つ「武器化インスリン」",
      detail: "魚の血糖値を急落させてぼんやりさせ、逃走を防ぐ化学戦術",
      accentColor: "#00E5FF",
      appearFrame: 1295,
    },
  ];

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 46% 50%, #1C1018 0%, #04070E 80%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0.35, 1.2, 5.1], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.0} color="#FFF7ED" />
        <gridHelper args={[14, 28, "#4C1D2F", "#170A12"]} position={[0, -0.65, 0]} />

        <group position={[-0.65, -0.45, 0]} rotation={[0, lerp(-0.18, 0.16, progress), 0]}>
          {/* Real 3D Cone Snail Shell in X-Ray mode */}
          <AnimatedModel
            gltf={snailGltf}
            frame={frame}
            fps={fps}
            lookMode="xray"
            tintColor="#FB7185"
            position={[0, 0, 0]}
            rotation={[0, 0.45, 0]}
            scale={1.12}
          />

          {/* Internal glowing Venom Gland */}
          <mesh position={[-0.12, 0.72, 0]}>
            <sphereGeometry args={[0.24, 20, 18]} />
            <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={1.5} />
          </mesh>

          {/* Proboscis & Firing Barbed Harpoon (毒の銛) */}
          <group position={[lerp(0.25, 1.85, harpoonFire), 0.72, 0]}>
            {/* Harpoon Shaft */}
            <mesh rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 1.15, 10]} />
              <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={1.8} />
            </mesh>
            {/* Barbed Tip */}
            <mesh position={[0.64, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.075, 0.24, 8]} />
              <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={2.2} />
            </mesh>
          </group>

          {/* Soft Glowing Bokeh Weaponized Insulin Cloud (V04_L05) */}
          {insulinCloud > 0.01 && (
            <points geometry={insulinGeo}>
              <shaderMaterial
                vertexShader={INSULIN_BOKEH_VERTEX}
                fragmentShader={INSULIN_BOKEH_FRAGMENT}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </points>
          )}
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={absFrame}
        fps={fps}
        kicker="CHAPTER 04 • MARINE SNIPER"
        title="アンボイナガイ：毒の銛とインスリン"
        subtitle="実3D X線透視モデル＋歯舌射出メカニズム＆武器化インスリン"
        accentColor="#FB7185"
        callouts={callouts}
        scientificNote="※模式図（内部の毒腺・歯舌・インスリン拡散は理解のための概念表現）"
      />
    </AbsoluteFill>
  );
};

/**
 * 【改善②-A】CH05 冒頭: オーストラリア内陸・赤砂漠 3D 地形フライスルー
 */
function desertHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function desertNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  return lerp(
    lerp(desertHash(ix, iy), desertHash(ix + 1, iy), ux),
    lerp(desertHash(ix, iy + 1), desertHash(ix + 1, iy + 1), ux),
    uy
  );
}
function sampleOutback(nx: number, ny: number): number {
  let amp = 1.0;
  let freq = 1.6;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < 5; o++) {
    sum += desertNoise(nx * freq + 5.1, ny * freq + 3.4) * amp;
    norm += amp;
    amp *= 0.45;
    freq *= 2.1;
  }
  const h = sum / norm;
  // Flat-topped mesas (Uluru / Australian Outback tablelands) + dry braided channels
  const mesa = smoothstep(0.46, 0.62, h) * 0.72 + h * 0.25;
  const dryChannel = Math.exp(-Math.pow((nx * 0.7 + ny * 0.5) * 4.0, 2)) * 0.22;
  return Math.max(0.02, mesa - dryChannel);
}

const OUTBACK_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElev;
  void main() {
    vElev = position.y;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OUTBACK_FRAGMENT = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElev;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(vec3(0.85, 0.38, 0.35));
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotl = max(dot(N, L), 0.0);
    float h = clamp(vElev / 1.8, 0.0, 1.0);

    vec3 dryClay   = vec3(0.38, 0.20, 0.12);
    vec3 redSand   = vec3(0.66, 0.31, 0.16);
    vec3 ochreMesa = vec3(0.76, 0.42, 0.22);

    vec3 albedo = mix(dryClay, redSand, smoothstep(0.1, 0.45, h));
    albedo = mix(albedo, ochreMesa, smoothstep(0.55, 0.85, h));

    // Topographic contour lines
    float c = abs(fract(h * 14.0 - 0.5) - 0.5) / max(0.0001, fwidth(h * 14.0));
    float cLine = 1.0 - smoothstep(0.0, 1.2, c);
    albedo = mix(albedo, vec3(0.95, 0.65, 0.35), cLine * 0.22);

    vec3 sunCol = vec3(1.42, 1.08, 0.78);
    vec3 skyFill = vec3(0.22, 0.16, 0.14);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2) * 0.28;
    vec3 col = albedo * (skyFill + sunCol * ndotl) + vec3(0.95, 0.55, 0.25) * rim;

    float dist = length(cameraPosition - vWorldPos);
    float fog = smoothstep(9.0, 22.0, dist);
    col = mix(col, vec3(0.11, 0.06, 0.04), fog * 0.88);
    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export const OutbackDesertTerrainScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(14, 14, 160, 160);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, sampleOutback(x / 7, z / 7) * 1.8);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const progress = frame / Math.max(1, durationInFrames - 1);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #160A06 0%, #090504 100%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [lerp(-1.2, 1.2, progress), 4.2, lerp(9.8, 7.6, progress)], fov: 36, near: 0.1, far: 60 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <mesh geometry={geo} position={[0, -0.6, 0]} rotation={[0, lerp(-0.2, 0.15, progress), 0]}>
          <shaderMaterial vertexShader={OUTBACK_VERTEX} fragmentShader={OUTBACK_FRAGMENT} />
        </mesh>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 05 • AUSTRALIAN OUTBACK"
        title="極限乾燥地が生んだ「最強の毒蛇」"
        subtitle="オーストラリア内陸部の乾燥地帯とナイリクタイパン"
        accentColor="#F59E0B"
        callouts={[
          {
            id: "arid",
            targetX: 980,
            targetY: 530,
            labelX: 1350,
            labelY: 390,
            title: "獲物が極めて少ない乾燥地帯",
            detail: "めったに出会えない小型哺乳類を「一撃で確実に仕留める」ための極限進化",
            accentColor: "#F59E0B",
            appearFrame: 35,
          },
        ]}
        scientificNote="※オーストラリア内陸乾燥地形の3D概念モデル"
      />
    </AbsoluteFill>
  );
};

/**
 * 【改善②-B】CH05 V05_L02–L03: LD50（毒性指標）vs 実際の人的被害リスク 2D 比較グラフ
 */
export const Ld50ParadoxChartScene: React.FC<{ frame: number }> = ({ frame }) => {
  const barP = smoothstep(20, 75, frame);
  const paradoxP = smoothstep(220, 260, frame); // V05_L02 後半「ところが意外なことに…」に同期

  const snakes = [
    { name: "ナイリクタイパン", ld50: "0.025 mg/kg", toxicityPct: 98, riskPct: 4, riskLabel: "極めて稀（奥地・臆病・抗血清あり）", highlight: true },
    { name: "イースタンブラウンスネーク", ld50: "0.053 mg/kg", toxicityPct: 68, riskPct: 62, riskLabel: "人里に近く咬傷リスク高", highlight: false },
    { name: "キングコブラ", ld50: "1.09 mg/kg", toxicityPct: 26, riskPct: 54, riskLabel: "注入量が多く危険", highlight: false },
  ];

  return (
    <AbsoluteFill style={{ background: DARK_BG, fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#F59E0B" }}>
          CHAPTER 05 • THE LD50 PARADOX
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, marginTop: 6 }}>
          「毒の強さ（LD50）」と「実際の危険度」は別物
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: TOKENS.video.safeMarginX,
          top: 235,
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        {snakes.map((s) => (
          <div
            key={s.name}
            style={{
              background: s.highlight ? "rgba(28, 19, 10, 0.90)" : "rgba(10, 17, 29, 0.84)",
              border: s.highlight ? "1px solid rgba(245, 158, 11, 0.65)" : "1px solid rgba(255,255,255,0.12)",
              borderLeft: `5px solid ${s.highlight ? "#F59E0B" : "#64748B"}`,
              borderRadius: 12,
              padding: "22px 28px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div style={{ fontSize: 26, fontWeight: 800 }}>{s.name}</div>
              <div style={{ fontSize: 18, color: "#FDE047", fontVariantNumeric: "tabular-nums" }}>
                LD50 目安：{s.ld50}（数値が小さいほど微量で作用）
              </div>
            </div>

            {/* Bar 1: Toxicity */}
            <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ width: 170, fontSize: 15, color: "#CBD5E1" }}>毒性の強さ (LD50)</div>
              <div style={{ flex: 1, height: 18, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${s.toxicityPct * barP}%`,
                    height: "100%",
                    background: s.highlight
                      ? "linear-gradient(90deg, #D97706 0%, #FACC15 100%)"
                      : "#64748B",
                    borderRadius: 999,
                  }}
                />
              </div>
            </div>

            {/* Bar 2: Actual Human Risk (reveals on paradox beat!) */}
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 16, opacity: paradoxP }}>
              <div style={{ width: 170, fontSize: 15, color: "#38BDF8" }}>実際の人的被害リスク</div>
              <div style={{ flex: 1, height: 18, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${s.riskPct * paradoxP}%`,
                    height: "100%",
                    background: s.highlight ? "#38BDF8" : "#FB7185",
                    borderRadius: 999,
                  }}
                />
              </div>
              <div style={{ width: 320, fontSize: 15, color: s.highlight ? "#38BDF8" : "#CBD5E1", fontWeight: 700 }}>
                {s.riskLabel}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          right: TOKENS.video.safeMarginX,
          bottom: TOKENS.video.safeMarginY,
          background: "rgba(9, 15, 25, 0.78)",
          border: `1px solid ${TOKENS.colors.borderSubtle}`,
          borderRadius: 6,
          padding: "7px 14px",
          fontSize: 13.5,
          color: TOKENS.colors.textSecondary,
        }}
      >
        ※LD50はマウス皮下投与等に基づく参考目安（相対比較用模式グラフ）
      </div>
    </AbsoluteFill>
  );
};

/**
 * 【改善③】CH06 後半 (V06_L03–L04): 「思い出してください」で CH02 の 3D チャネルCG を医療エメラルド調で伏線回収！
 */
export const MedicalCallbackScene: React.FC<{
  frame: number;
  fps?: number;
  durationInFrames?: number;
}> = ({ frame, fps = 30, durationInFrames = 918 }) => {
  const p = smoothstep(10, 32, frame);
  return (
    <AbsoluteFill style={{ backgroundColor: "#030B0A", fontFamily: TOKENS.typography.fontSans }}>
      {/* Clean HUD-free 3D Ion Channel re-graded in emerald medical palette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          filter: "hue-rotate(135deg) saturate(1.15) brightness(0.76)",
        }}
      >
        <IonChannelMacroScene
          frame={frame}
          fps={fps}
          durationInFrames={durationInFrames}
          width={1920}
          height={1080}
          mode="ttx_block"
          showHud={false}
        />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 65% 48%, rgba(6,78,59,0.14) 0%, rgba(3,9,10,0.80) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: TOKENS.video.safeMarginY,
          opacity: p,
          color: "#F8FAFC",
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#34D399" }}>
          CHAPTER 06 • PRECISION MOLECULAR KEY
        </div>
        <div style={{ fontSize: 44, fontWeight: 800, marginTop: 6 }}>
          なぜ猛毒が「副作用の少ない薬」になるのか？
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          top: 340,
          width: 680,
          opacity: smoothstep(28, 52, frame),
          background: "rgba(4, 20, 18, 0.88)",
          border: "1px solid rgba(52, 211, 153, 0.55)",
          borderLeft: "5px solid #34D399",
          borderRadius: 14,
          padding: "28px 34px",
          boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 700, color: "#34D399", letterSpacing: "0.12em" }}>
          数億年の進化が磨いた「選択性」
        </div>
        <div style={{ fontSize: 32, fontWeight: 800, color: "#F8FAFC", marginTop: 8, lineHeight: 1.35 }}>
          特定のイオンチャネルだけを
          <br />
          ピンポイントで狙い撃ちする精密な鍵
        </div>
        <div style={{ fontSize: 20, color: "#CBD5E1", marginTop: 14, lineHeight: 1.6 }}>
          余計な受容体には触れず、痛みや血圧に関わるスイッチだけを操作できる——猛毒の恐ろしいほどの精密さが、次世代医薬品の設計図になっている。
        </div>
      </div>
    </AbsoluteFill>
  );
};
