import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { continueRender, delayRender, staticFile } from "remotion";

export type ModelLookMode = "standard" | "clay" | "xray";

export interface LoadedModelAsset {
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
}

/**
 * Remotion メインツリー（ThreeCanvas の外側）で .glb を確実にプリロードするフック。
 */
export function useGlbAsset(src: string): LoadedModelAsset | null {
  const [renderHandle] = useState(() => delayRender(`Preloading GLB: ${src}`));
  const [asset, setAsset] = useState<LoadedModelAsset | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();

    fetch(staticFile(src))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${src}`);
        return res.arrayBuffer();
      })
      .then((buf) => loader.parseAsync(buf, ""))
      .then((parsed: GLTF) => {
        if (cancelled) return;
        setAsset({ scene: parsed.scene, animations: parsed.animations });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => continueRender(renderHandle));
        });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(`Failed to preload GLB: ${src}`, err);
        continueRender(renderHandle);
      });

    return () => {
      cancelled = true;
    };
  }, [src, renderHandle]);

  return asset;
}

/**
 * Mixamo 等から書き出した .fbx（ボーンアニメーション付き）をそのままプリロードするフック。
 * FBX を GLB に再変換する手間なしで直接 AnimatedModel へ渡せる。
 */
export function useFbxAsset(src: string): LoadedModelAsset | null {
  const [renderHandle] = useState(() => delayRender(`Preloading FBX: ${src}`));
  const [asset, setAsset] = useState<LoadedModelAsset | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new FBXLoader();

    fetch(staticFile(src))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${src}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        const group = loader.parse(buf, "");
        if (cancelled) return;
        setAsset({ scene: group, animations: group.animations ?? [] });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => continueRender(renderHandle));
        });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(`Failed to preload FBX: ${src}`, err);
        continueRender(renderHandle);
      });

    return () => {
      cancelled = true;
    };
  }, [src, renderHandle]);

  return asset;
}

export interface AnimatedModelProps {
  /** useGlbAsset / useFbxAsset でプリロード済みのモデルアセット */
  gltf: LoadedModelAsset | null;
  /** 現在のフレーム番号（決定論的再生用） */
  frame: number;
  fps: number;
  /** 再生するアニメーションクリップ名（省略時は先頭クリップ） */
  clipName?: string;
  /** 再生速度倍率 (default: 1.0) */
  speed?: number;
  /** ルック切替: 通常 / クレイ模型 / X線体内透視 */
  lookMode?: ModelLookMode;
  /** クレイまたはX線モード時の基本色 */
  tintColor?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
}

/**
 * X線・体内透視（フレネル半透明）シェーダーマテリアルを生成
 */
export function createXrayMaterial(
  hexColor = "#38BDF8",
  opacity = 0.82
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndotv, 2.0);
        float core = 0.14 + 0.16 * (1.0 - ndotv);
        vec3 col = uColor * (0.65 + 1.45 * fresnel);
        float alpha = clamp((core + fresnel * 0.92) * uOpacity, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * 博物館・ドキュメンタリー向けマット・クレイ模型マテリアルを生成
 */
export function createClayMaterial(hexColor = "#CBD5E1"): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hexColor),
    roughness: 0.72,
    metalness: 0.08,
  });
}

/**
 * 汎用 GLB/GLTF ボーンアニメーション決定論的再生コンポーネント
 */
export const AnimatedModel: React.FC<AnimatedModelProps> = ({
  gltf,
  frame,
  fps,
  clipName,
  speed = 1.0,
  lookMode = "standard",
  tintColor,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}) => {
  const styledScene = useMemo(() => {
    if (!gltf) return null;
    const cloned = SkeletonUtils.clone(gltf.scene);
    if (lookMode === "standard") return cloned;

    const overrideMat =
      lookMode === "xray"
        ? createXrayMaterial(tintColor ?? "#38BDF8")
        : createClayMaterial(tintColor ?? "#CBD5E1");

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (!mesh.geometry.attributes.normal) {
          mesh.geometry.computeVertexNormals();
        }
        mesh.material = overrideMat;
      }
    });
    return cloned;
  }, [gltf, lookMode, tintColor]);

  const mixer = useMemo(() => {
    if (!styledScene || !gltf || gltf.animations.length === 0) return null;
    const m = new THREE.AnimationMixer(styledScene);
    const clip =
      (clipName
        ? gltf.animations.find((c) => c.name === clipName)
        : gltf.animations[0]) ?? gltf.animations[0];
    const action = m.clipAction(clip);
    action.play();
    return m;
  }, [styledScene, gltf, clipName]);

  if (mixer) {
    mixer.setTime((frame / fps) * speed);
  }

  if (!styledScene) return null;

  const scaleVec: [number, number, number] = Array.isArray(scale)
    ? scale
    : [scale, scale, scale];

  return (
    <primitive
      object={styledScene}
      position={position}
      rotation={rotation}
      scale={scaleVec}
    />
  );
};
