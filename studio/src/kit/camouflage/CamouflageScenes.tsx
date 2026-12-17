import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { TOKENS } from "../../core/tokens";
import { createPrng, lerp, smoothstep } from "../../core/prng";
import { DocumentaryHud } from "../hud/DocumentaryHud";

/**
 * 全編連動：右端の「光学ステルスモード HUD（OPTICAL MODE）」
 */
export const OpticalModeHud: React.FC<{ activeIndex: number }> = ({ activeIndex }) => {
  const modes = [
    { label: "色素胞", sub: "0.2秒変身", color: "#FACC15" },
    { label: "赤血球隠蔽", sub: "透明化", color: "#38BDF8" },
    { label: "ナノ結晶", sub: "構造色", color: "#34D399" },
    { label: "形態・超黒", sub: "99.95%吸収", color: "#FB7185" },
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
          color: "#38BDF8",
          textAlign: "center",
          textShadow: "0 2px 8px rgba(0,0,0,0.9)",
        }}
      >
        OPTICAL MODE
      </div>
      {modes.map((m, idx) => {
        const active = idx === activeIndex;
        return (
          <div
            key={m.label}
            style={{
              background: active ? "rgba(8, 16, 28, 0.92)" : "rgba(4, 8, 16, 0.65)",
              border: active ? `1.5px solid ${m.color}` : "1px solid rgba(148,163,184,0.22)",
              borderLeft: `4px solid ${active ? m.color : "#334155"}`,
              borderRadius: 8,
              padding: "9px 10px",
              opacity: active ? 1 : 0.5,
              boxShadow: active ? `0 0 18px ${m.color}33` : "none",
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 900, color: active ? "#F8FAFC" : "#94A3B8" }}>
              {m.label}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: active ? m.color : "#64748B", marginTop: 2 }}>
              {m.sub}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * CH02 後半: タコ・コウイカ 皮膚「色素胞（クロマトフォア）」0.2秒筋肉開閉 3D ミクロCG
 */
export const Chromatophore3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);

  const cells = useMemo(() => {
    const rand = createPrng(402);
    const palette = ["#FACC15", "#FB7185", "#F97316", "#38BDF8", "#A855F7"];
    const items = [];
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -2; gz <= 2; gz++) {
        items.push({
          x: gx * 0.95 + (rand() - 0.5) * 0.25,
          z: gz * 0.95 + (rand() - 0.5) * 0.25,
          color: palette[Math.floor(rand() * palette.length)],
          phase: rand() * Math.PI * 2,
        });
      }
    }
    return items;
  }, []);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #1D1508 0%, #03050B 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 4.4, 5.2], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 9, 6]} intensity={2.1} color="#FEF9C3" />
        <directionalLight position={[-5, 3, -4]} intensity={1.2} color="#38BDF8" />

        {/* Translucent Skin Base */}
        <mesh position={[0, -0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12, 9]} />
          <meshStandardMaterial color="#0F172A" roughness={0.6} />
        </mesh>

        {/* Array of Expanding / Contracting Chromatophore Pigment Sacs + Radial Muscles */}
        <group rotation={[0, lerp(-0.18, 0.18, progress), 0]}>
          {cells.map((c, idx) => {
            // Rapid 0.2s-feel wave pulsing across the skin
            const wave = 0.5 + 0.5 * Math.sin(progress * 18 + c.x * 0.8 + c.phase);
            const sacScale = lerp(0.18, 0.95, wave);
            return (
              <group key={idx} position={[c.x, 0, c.z]}>
                {/* Expanding Pigment Disk */}
                <mesh scale={[sacScale, 0.14, sacScale]}>
                  <sphereGeometry args={[0.42, 16, 12]} />
                  <meshStandardMaterial
                    color={c.color}
                    emissive={c.color}
                    emissiveIntensity={lerp(0.35, 1.35, wave)}
                    roughness={0.25}
                  />
                </mesh>
                {/* Radial Muscle Fibers pulling outward */}
                {[0, 1, 2, 3].map((m) => (
                  <mesh
                    key={m}
                    rotation={[0, (m * Math.PI) / 4, Math.PI / 2]}
                    position={[0, -0.02, 0]}
                  >
                    <cylinderGeometry args={[0.015, 0.015, 0.78, 6]} />
                    <meshStandardMaterial color="#64748B" transparent opacity={0.55} />
                  </mesh>
                ))}
              </group>
            );
          })}
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 02 • CHROMATOPHORES"
        title="0.2秒で点から面へ広がる「色素胞」"
        subtitle="放射状の筋肉が数百万個の色素袋を一斉に伸縮させる頭足類の瞬間ステルス"
        accentColor="#FACC15"
        callouts={[
          {
            id: "sac",
            targetX: 960,
            targetY: 500,
            labelX: 1300,
            labelY: 300,
            title: "筋肉で開閉する色素の袋",
            detail: "神経の指令で放射状の筋肉が収縮すると、色素が一瞬で面状に広がる",
            accentColor: "#FACC15",
            appearFrame: 40,
          },
          {
            id: "prism",
            targetX: 720,
            targetY: 580,
            labelX: 340,
            labelY: 320,
            title: "色盲でも色を合わせる仮説",
            detail: "瞳孔の色収差（プリズム効果）や皮膚の光受容体で波長を読み取る",
            accentColor: "#38BDF8",
            appearFrame: 560,
          },
        ]}
        scientificNote="※模式図（タコ・コウイカの色素胞開閉メカニズムの3D概念表現）"
      />
    </AbsoluteFill>
  );
};

/**
 * CH03 後半: グラスフロッグ「赤血球の89%を肝臓へ格納して透明化」3D X線透視CG (2022 Science)
 */
export const GlassFrogBlood3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Blood retreats into liver during C03_L05-L06
  const hideT = smoothstep(260, 740, frame);

  const bloodCells = useMemo(() => {
    const rand = createPrng(308);
    return Array.from({ length: 120 }, () => {
      const ang = rand() * Math.PI * 2;
      const dist = 0.6 + rand() * 2.1;
      return {
        startX: Math.cos(ang) * dist,
        startY: (rand() - 0.5) * 1.4,
        startZ: Math.sin(ang) * dist * 0.6,
        liverX: (rand() - 0.5) * 0.45,
        liverY: -0.05 + (rand() - 0.5) * 0.35,
        liverZ: (rand() - 0.5) * 0.35,
        staysInVessel: rand() < 0.11, // ~11% stays circulating, ~89% hides in liver!
      };
    });
  }, []);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #071F2A 0%, #02060D 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 0.75, 6.2], fov: 35, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.2} color="#E0F2FE" />
        <directionalLight position={[-5, 2, 4]} intensity={1.3} color="#38BDF8" />

        <group rotation={[0.14, lerp(-0.28, 0.28, progress), 0]}>
          {/* Translucent Glass Frog Body becoming crystal-clear as blood hides */}
          <mesh scale={[1.75, 0.92, 1.2]}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshPhysicalMaterial
              color="#7DD3FC"
              emissive="#0284C7"
              emissiveIntensity={lerp(0.15, 0.45, hideT)}
              transparent
              opacity={lerp(0.36, 0.16, hideT)}
              roughness={0.08}
              clearcoat={1.0}
            />
          </mesh>

          {/* Central Mirror-Coated Liver Vault glowing crimson as it fills with 89% of RBCs */}
          <mesh position={[0, -0.05, 0]} scale={[lerp(0.45, 0.66, hideT), lerp(0.38, 0.55, hideT), lerp(0.4, 0.58, hideT)]}>
            <dodecahedronGeometry args={[0.92, 1]} />
            <meshPhysicalMaterial
              color="#E11D48"
              emissive="#BE123C"
              emissiveIntensity={lerp(0.4, 1.45, hideT)}
              transparent
              opacity={0.78}
              roughness={0.22}
            />
          </mesh>

          {/* Red Blood Cells (89% streaming smoothly into the liver vault!) */}
          {bloodCells.map((rbc, idx) => {
            const t = rbc.staysInVessel ? 0 : hideT;
            const x = lerp(rbc.startX, rbc.liverX, t);
            const y = lerp(rbc.startY, rbc.liverY, t);
            const z = lerp(rbc.startZ, rbc.liverZ, t);
            return (
              <mesh key={idx} position={[x, y, z]}>
                <sphereGeometry args={[0.065, 8, 8]} />
                <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={1.7} />
              </mesh>
            );
          })}
        </group>
      </ThreeCanvas>

      <DocumentaryHud
        frame={frame}
        fps={fps}
        kicker="CHAPTER 03 • BLOOD CLOAKING (2022 SCIENCE)"
        title="赤血球の89%を「肝臓」へ隠して透明化"
        subtitle="睡眠中に血管から赤い血球を抜き取り、体の透明度を2〜3倍へ高めるグラスフロッグ"
        accentColor="#38BDF8"
        callouts={[
          {
            id: "liver",
            targetX: 960,
            targetY: 540,
            labelX: 1300,
            labelY: 300,
            title: "肝臓の中へ赤血球を集約",
            detail: "血栓ができず凝固しない仕組みは、人間の血栓症研究にも注目されている",
            accentColor: "#FB7185",
            appearFrame: 320,
          },
          {
            id: "clear",
            targetX: 760,
            targetY: 460,
            labelX: 340,
            labelY: 320,
            title: "透明度が2〜3倍に向上",
            detail: "光を吸収する赤血球が血管から消え、葉の上でほぼ見えなくなる",
            accentColor: "#38BDF8",
            appearFrame: 660,
          },
        ]}
        scientificNote="※模式図（Taboada et al., 2022 Science に基づく赤血球格納の3D X線表現）"
      />
    </AbsoluteFill>
  );
};

/**
 * ★本作最大の光学3Dショーケース：CH04 後半 & CH08背景 (showHud={false})
 * カメレオン「グアニン・ナノ結晶格子」の間隔変化による構造色シフト（青 → 緑 → 黄 → オレンジ → 赤）
 */
export const ChameleonNanocrystal3DScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
  showHud?: boolean;
}> = ({ frame, fps, durationInFrames, showHud = true }) => {
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Crystal lattice spacing expands smoothly during C04_L06
  const shiftT = showHud ? smoothstep(520, 1080, frame) : 0.5 + 0.5 * Math.sin(progress * Math.PI * 2);

  // Reflected wavelength color shifts Blue -> Cyan -> Green -> Yellow -> Red-Orange as lattice expands!
  const reflectedColor = useMemo(() => {
    const c1 = new THREE.Color("#38BDF8"); // Short wavelength (Blue, tight lattice)
    const c2 = new THREE.Color("#34D399"); // Mid (Green)
    const c3 = new THREE.Color("#FACC15"); // Yellow
    const c4 = new THREE.Color("#FB7185"); // Long wavelength (Red-Orange, wide lattice)
    if (shiftT < 0.33) return c1.clone().lerp(c2, shiftT / 0.33);
    if (shiftT < 0.66) return c2.clone().lerp(c3, (shiftT - 0.33) / 0.33);
    return c3.clone().lerp(c4, (shiftT - 0.66) / 0.34);
  }, [shiftT]);

  const spacing = lerp(0.62, 1.02, shiftT);

  const latticePoints = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let x = -2; x <= 2; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          pts.push([x, y, z]);
        }
      }
    }
    return pts;
  }, []);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #0A1E1C 0%, #02050B 82%)", overflow: "hidden" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        camera={{ position: [0, 1.25, 6.8], fov: 36, near: 0.1, far: 50 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 6]} intensity={2.2} color="#F8FAFC" />
        <directionalLight position={[-5, 3, 4]} intensity={1.6} color={reflectedColor} />

        {/* 3D Guanine Nanocrystal Photonic Lattice */}
        <group position={[0, -0.38, 0]} rotation={[0.2, lerp(-0.35, 0.35, progress), 0]}>
          {latticePoints.map(([gx, gy, gz], idx) => (
            <mesh key={idx} position={[gx * spacing, gy * spacing, gz * spacing]}>
              <octahedronGeometry args={[0.17, 0]} />
              <meshPhysicalMaterial
                color={reflectedColor}
                emissive={reflectedColor}
                emissiveIntensity={1.15}
                roughness={0.12}
                metalness={0.35}
                clearcoat={1.0}
              />
            </mesh>
          ))}

          {/* Reflected Optical Wave Halo */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 1.32, 0]}>
            <torusGeometry args={[lerp(1.0, 1.95, shiftT), 0.04, 12, 48]} />
            <meshStandardMaterial color={reflectedColor} emissive={reflectedColor} emissiveIntensity={2.2} />
          </mesh>
        </group>
      </ThreeCanvas>

      {showHud && (
        <DocumentaryHud
          frame={frame}
          fps={fps}
          kicker="CHAPTER 04 • PHOTONIC NANOCRYSTALS (2015 NATURE COMM.)"
          title="「ナノ結晶」で光の波長を変える"
          subtitle="皮膚下のグアニン結晶の間隔が伸縮し、反射する光の色が青から黄・赤へシフト"
          accentColor="#34D399"
          callouts={[
            {
              id: "tight",
              targetX: 820,
              targetY: 500,
              labelX: 340,
              labelY: 310,
              title: "リラックス時：狭い結晶間隔",
              detail: "波長の短い「青い光」を反射（黄色色素と重なり緑に見える）",
              accentColor: "#38BDF8",
              appearFrame: 80,
            },
            {
              id: "wide",
              targetX: 1120,
              targetY: 480,
              labelX: 1300,
              labelY: 310,
              title: "興奮時：結晶間隔が広がる",
              detail: "跳ね返す光の波長が長くなり、黄色・オレンジ・赤へ一瞬でシフト",
              accentColor: "#FACC15",
              appearFrame: 560,
            },
          ]}
          scientificNote="※模式図（Teyssier et al., 2015 Nature Communications に基づく構造色シフトの3D表現）"
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * CH08: まとめ——HUDレス ナノ結晶3D背景＋4つの光学ステルス設計図
 */
export const CamouflageConclusionScene: React.FC<{
  frame: number;
  fps: number;
  durationInFrames: number;
}> = ({ frame, fps, durationInFrames }) => {
  const cards = [
    {
      tag: "01 • 色素胞",
      title: "タコ・コウイカ",
      desc: "放射状の筋肉で色素袋を0.2秒で開閉し、凹凸まで再現。",
      color: "#FACC15",
      appear: 160,
    },
    {
      tag: "02 • 赤血球隠蔽",
      title: "グラスフロッグ",
      desc: "血液の約89%を肝臓に隠し、血栓を防ぎつつ透明化。",
      color: "#38BDF8",
      appear: 340,
    },
    {
      tag: "03 • ナノ結晶",
      title: "カメレオン",
      desc: "結晶格子の間隔を伸縮させ、反射する光の波長を自在に操作。",
      color: "#34D399",
      appear: 520,
    },
    {
      tag: "04 • 形態＆超黒",
      title: "擬態昆虫・極楽鳥",
      desc: "動きまで騙す完全擬態と、光を99.95%消し去る超黒構造。",
      color: "#FB7185",
      appear: 700,
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#02050B", fontFamily: TOKENS.typography.fontSans, color: "#F8FAFC" }}>
      {/* Clean HUD-free 3D background (AGENTS.md §6: showHud={false}) */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.38 }}>
        <ChameleonNanocrystal3DScene frame={frame} fps={fps} durationInFrames={durationInFrames} showHud={false} />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 45%, rgba(2,8,16,0.36) 0%, rgba(2,5,11,0.90) 100%)",
        }}
      />

      <div style={{ position: "absolute", left: TOKENS.video.safeMarginX, top: TOKENS.video.safeMarginY }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: "#34D399" }}>
          CHAPTER 08 • CONCLUSION
        </div>
        <div style={{ fontSize: 44, fontWeight: 900, marginTop: 6 }}>
          光を操り姿を消す「4つの光学設計図」
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: TOKENS.video.safeMarginX,
          right: 165,
          top: 235,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 24,
        }}
      >
        {cards.map((c) => {
          const p = smoothstep(c.appear, c.appear + 28, frame);
          return (
            <div
              key={c.tag}
              style={{
                opacity: lerp(0.22, 1, p),
                transform: `translateY(${(1 - p) * 16}px)`,
                background: "rgba(6, 14, 24, 0.88)",
                border: `1px solid ${c.color}66`,
                borderLeft: `5px solid ${c.color}`,
                borderRadius: 14,
                padding: "22px 26px",
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 800, color: c.color, letterSpacing: "0.12em" }}>{c.tag}</div>
              <div style={{ fontSize: 26, fontWeight: 900, marginTop: 6 }}>{c.title}</div>
              <div style={{ fontSize: 18, color: "#CBD5E1", marginTop: 8, lineHeight: 1.55 }}>{c.desc}</div>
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
