# 3D Models Directory (`studio/public/models/`)

Colab (`notebooks/generate_3d_model.ipynb`) で生成した `.glb` や、Quaternius / Mixamo / Smithsonian 3D 等から取得した許諾確認済み `.glb` モデルをここに配置します。

## 使い方
```tsx
<AnimatedModel
  src="models/cow_rumen_01.glb"
  lookMode="xray" // "standard" | "clay" | "xray"
  frame={frame}
  fps={fps}
/>
```

※ `.glb` / `.gltf` バイナリ本体は `.gitignore` で除外し、原本とマニフェストは Google Drive (`science-animation-factory/<project>/assets/`) で管理します。
