# Shared Media Engine (UI Overlay + 4-Layer Audio)

新方針（実映像9割＋1〜4秒イベント連動ゲームUIオーバーレイ＋図解1割＋音の4層設計）に対応した Remotion 共通基盤パッケージです。

## ディレクトリ構成

```text
shared-media-engine/
├── README.md
├── src/
│   └── shared/
│       ├── index.ts
│       ├── types/
│       │   └── mediaEngine.ts             # 型定義・ガイドライン制約バリデータ
│       ├── presets/
│       │   └── sfxAndAmbienceMap.ts       # 共通SE・環境音アセットマップ
│       ├── components/
│       │   ├── EventOverlayLayer.tsx      # 1〜4秒イベント連動オーバーレイ（4種）
│       │   └── AudioEngine.tsx            # 4層音響エンジン（環境音・無音ブレイク対応）
│       └── examples/
│           └── BrownBearMasterExample.tsx # コンポジション組み込みサンプル
└── public/
    └── audio/
        ├── ambience/                      # 汎用ループ環境音（forest / river / snow_wind 等）
        └── sfx/                           # UI通知・インパクトSE
```

## 組み込まれているガイドライン制約

1. **イベント連動オーバーレイ（`EventOverlayLayer`）**
   - 表示尺を **1.0〜4.0秒** にクランプ（範囲外は開発時に警告）
   - テキスト **12文字以内** の超過警告
   - **同時表示1要素** の自動排他制御（重複時は先行UIを0.15秒手前で自動短縮）
   - 背景黒塗りなしの透過＋ぼかし＋細発光ラインデザイン
   - 下部字幕エリアおよび右下20%クレジット帯を避けたアンカー配置
2. **4層音響エンジン（`AudioEngine`）**
   - Layer 1: ナレーション（基準 0dB）
   - Layer 2: BGM（3幕構成フェード＋0.3〜0.5秒無音ブレイク自動カット）
   - Layer 3: SE（`EventOverlayLayer` と同じ配列を渡すだけで出現フレームに自動同期＋手動SE）
   - Layer 4: 環境音アンビエンス（**-25〜-35dB** 自動クランプ・クロスフェード・図解パート区間での `-12dB` 自動ダッキング）

## 導入手順

1. `src/shared/` を既存 Remotion プロジェクトの `src/` 配下にコピーします。
2. 以下の音声ファイルを `public/audio/` に配置します（パスは `src/shared/presets/sfxAndAmbienceMap.ts` で変更可能）。
   - `public/audio/ambience/forest_wind_loop.mp3`
   - `public/audio/ambience/mountain_river_loop.mp3`
   - `public/audio/ambience/winter_wind_snow_loop.mp3`
   - `public/audio/ambience/deep_ocean_loop.mp3`
   - `public/audio/ambience/open_meadow_loop.mp3`
   - `public/audio/sfx/hud_notify.wav`
   - `public/audio/sfx/hud_buff.wav`
   - `public/audio/sfx/hud_debuff.wav`
   - `public/audio/sfx/hud_ping.wav`
   - `public/audio/sfx/hit_impact.wav`
3. `src/shared/examples/BrownBearMasterExample.tsx` を参考に、コンポジションへ `<EventOverlayLayer>` と `<AudioEngine>` を組み込みます。
