# 品質第一・生態×地形アニメーション制作スタジオ設計書 (v2.0)

> 位置づけ: Remotion・Three.js・音響などの制作スタジオの技術設計書で、新旧どちらの方針にも共通。本文の「ドキュメンタリー」「4〜8秒の画面変化」などの演出の記述は旧方針 v1 時代のもので、新作の演出は [policy/channel-policy-v2.md](policy/channel-policy-v2.md) と AGENTS.md §7.9 に従う。

プロジェクト: 生態アーカイブ (Ecological Archive)  
作成日: 2026年12月2日  
位置づけ: [design.md](../design.md)（v1.0: クラウドBlender基盤）を拡張し、**動物の生態・地形解説ドキュメンタリーで 9.0/10 以上の放送品質**を達成するための統合制作アーキテクチャ正本。

---

## 01｜目的と設計原則（品質第一）

### 目的
動物の生態・地形をテーマとする科学ドキュメンタリー動画において、一般視聴者視点で **9.0 / 10.0 以上**（100点満点中90点以上）の映像品質を、**追加費用0円・再現可能・再利用可能**な基盤で安定制作する。

### 5つの厳格な原則
1. **適材適所の最高品質エンジン使い分け**: 無理に1ツールへ詰め込まず、各領域で最も品質が高い手段を選び、最終段で統一ルックへ統合する。
2. **ローカルGPU非依存・Blenderローカル描画禁止**: `AGENTS.md` を厳守。ローカルPC（Windows 11 / Ryzen 5 7430U / 内蔵Radeon / 16GB RAM）では Blender を一切実行しない。
3. **追加費用 0円**: Remotion（個人〜3人以下無料）、Three.js、D3、Google Colab / Kaggle 無料枠、CC0/PD素材のみで完結する。
4. **単一の正本（Single Source of Truth）**: `projects/<id>/scenes/*.json` と `asset_ledger.json` を Blender 側・Remotion 側で共通利用する。
5. **LookDev 先行（画の品質を最初に証明）**: 巨大なパイプラインを組む前に、まず静止画1枚（LookDevゲート）で 9.0/10 の質感が出るかを検証する。

---

## 02｜技術選定と役割分担

### 採用コアスタック（MVP 4本柱）

| 役割 | 採用技術 | 実行場所 | 選定理由 |
|---|---|---|---|
| **動画母艦・編集・統合** | **Remotion** | ローカル / クラウド | 実写・3D・2D図解・地図・字幕・4トラック音響を1本のフレーム精度タイムラインで統合 |
| **データ連動3D・地形・マクロ** | **Three.js (`@remotion/three`) + PostFX** | ローカル / クラウドGPU | 標高データ（16bit DEM）の3D地形、標高帯ハイライト、3D空間追従ラベル、パーティクル表現 |
| **2D図解・地図・字幕・グラフ** | **HTML / CSS / SVG + D3-geo** | ローカルPC | ベクター描画により1080p/4Kでも文字・線・引き出し線が一切ボケない。地図は完全オフライン静的データで白飛び・規約違反ゼロ |
| **重厚なフォトリアル3D特撮** | **Blender Cycles**（既存基盤） | **クラウドGPU専用** | 16bit DEM マイクロディスプレイスメント、大気散乱、生体組織の表層下散乱（SSS）、本物の被写界深度が必要な特撮ショットのみ生成し、MP4として Remotion へ統合 |

### 初期構成からあえて外す技術（YAGNI原則）
- **VRoid Studio / Mixamo / リップシンク**: 本格的な生態・地形ドキュメンタリーでは人型アニメキャラが世界観と干渉しやすいため初期除外（案内役が必要になった場合のみプラグイン追加）。
- **GSAP**: Remotion 標準の `interpolate()` / `spring()` と役割が重複するため除外し、タイムライン記述を1系統に統一。
- **PixiJS / Rapier / Theatre.js / MapLibre**: 初期保守負荷を抑えるため保留。物理シミュレーション（Rapier事前ベイク）や大量2D粒子（PixiJS）が不可欠なショットが発生した段階で拡張モジュールとして追加する。

---

## 03｜品質を 9.0/10 以上にする「5つの品質設計柱」

### 柱1: カラーマネジメントと統一ルック
- **3Dトーンマッピング**: Blender は **AgX**、Three.js は **ACESFilmicToneMapping** を標準固定。
- **照明規約**: Poly Haven / ambientCG（CC0）の自然光HDRI＋明確な主光（Key）・環境補助光（Fill）・輪郭光（Rim）で立体感を確保。
- **統一仕上げ**: 最終合成段で黒レベル・コントラスト・ごく控えめなビネットを揃え、実写・Blender・Three.js・2D間の違和感を消す。

### 柱2: 放送品質タイポグラフィ & デザインシステム (`studio/src/core/tokens.ts`)
- **フォント同梱固定**: 日本語フォント（Noto Sans JP 等）および等幅数値フォント（`tabular-nums`）を WOFF2 形式で同梱し、Windows（ローカル）と Linux（クラウド）間の描画ズレを完全排除する。
- **Design Tokens**: 画面セーフエリア（5%マージン）、カラーパレット、タイポグラフィ階層、引き出し線（Callout）の線幅・角度・イージングをコードで一元管理。
- **科学注記の標準化**: 「※模式図」「標高倍率 2.0×」「出典：国土地理院」などの注記を定位置・定書式で自動表示。

### 柱3: 地形（Terrain）の最高品質レシピ
- **16bit 標高データ（DEM）必須**: 国土地理院標高タイル / OpenTopography（SRTM）等の16bitデータを使用（8bit PNGは段差・バンディングが出るため本番禁止）。
- **使い分け**:
  - 映画水準の自然山岳・渓谷・地層断面 → **Blender Cycles（Colab GPU）**
  - 標高帯・森林限界・移動ルートを動的にハイライトする3D地形 → **Three.js + カスタムシェーダー + SVG追従ラベル**
  - 広域の生息域・回遊マップ → **D3-geo + Natural Earth（PD）＋ 規約確認済み静的陰影図**（オフライン完全同期）

### 柱4: 生態（Ecology）の最高品質レシピ
- **動物本体の動き**: Pexels / Pixabay / Wikimedia Commons 等の**高品質実写を最優先**。
- **体内・微生物・物質循環**: Three.js（カスタムフレネル／疑似SSSシェーダー・`InstancedMesh`）または Blender Cycles（物理SSS）で描き、情報ラベルは Remotion 側の SVG で鮮明に重ねる。
- **骨格・サイズ比較**: Smithsonian 3D 等の博物館スキャン標本（CC0）＋ スタジオ照明 ＋ SVGスケールバー。

### 柱5: 4トラック音響設計
Remotion タイムライン上で以下4トラックをフレーム同期管理し、FFmpeg でラウドネス正規化（**-14 LUFS** 目安）を行う。
1. **ナレーション**（最優先・字幕とフレーム同期）
2. **環境音（アンビエンス）**（風・森・水流などシーン連動）
3. **マイクロSE**（引き出し線・数値確定・地形切替の控えめな効果音）
4. **BGM**（ナレーション中は自動ダッキング）

---

## 04｜ローカルPC × クラウドGPU ハイブリッド運用設計

```mermaid
flowchart TD
    subgraph SPEC["1. 単一の正本 (GitHub)"]
        S1["projects/<id>/scenes/*.json"]
        S2["asset_ledger.json (権利台帳)"]
        S3["tokens.ts + WOFF2フォント"]
    end

    subgraph LOCAL["2. 制作・プレビュー・軽量書き出し (ローカルPC)"]
        L1["Remotion Studio (編集・音声同期)"]
        L2["前処理 (16bit DEM変換 / 字幕)"]
        L3["2D図解・地図・軽量Three.js書き出し"]
    end

    subgraph CLOUD["3. 重量級3D書き出し (クラウドGPU: Colab / Kaggle)"]
        C1["Blender Cycles GPU (高精細DEM / SSS生体マクロ)"]
        C2["Three.js GPU書き出し (実GPU動作確認時のみ)"]
    end

    subgraph FINAL["4. 統合・自動QC・品質ゲート"]
        F1["4トラック音響 + 実写 + 3D + SVG統合"]
        F2["ffprobe / 黒画面・欠落検知 / ラウドネス検査"]
        F3["90/100 独立採点・承認"]
    end

    SPEC --> LOCAL
    SPEC --> CLOUD
    LOCAL --> FINAL
    CLOUD --> FINAL
```

### 現実的な撤退ライン（独立レビュー反映）
- Colab（Linux Headless Chromium）で Three.js が実 GPU（非SwiftShader）を安定取得できるかを Phase 2 で `WEBGL_debug_renderer_info` により実測する。
- 実 GPU 取得が不安定な場合は無理に粘らず、**「Colab GPU ＝ Blender Cycles 専用」「Three.js ＝ ローカル内蔵GPUでショット小分け書き出し（`--concurrency=1`〜`2`）」**に明確割り切りする。

---

## 05｜データ契約とロックイン回避

### `scene.json` の共通スキーマ拡張
既存の `projects/herbivores/scenes/C02_S004.json` と完全後方互換を維持しつつ、`engine` フィールドで描画経路を振り分ける。

| `engine` 値 | 担当レンダラー | 主な実行場所 |
|---|---|---|
| `"CYCLES"` | Blender Cycles | クラウドGPU (Colab) |
| `"THREE_REMOTION"` | Three.js + Remotion SVG | ローカル / クラウドGPU |
| `"SVG_REMOTION"` | Remotion HTML/SVG/D3 | ローカルPC |
| `"LIVE_FOOTAGE"` | 実写素材 + Remotion オーバーレイ | ローカルPC |

### Remotion ロックイン回避ルール
すべての3D/2Dシーン本体コンポーネントは Remotion API（`useCurrentFrame()` 等）を直接呼ばず、**`{ frame, fps, durationInFrames, width, height }` を props で受け取る純粋コンポーネント**として実装する。Remotion 側（`src/compositions/`）は薄いラッパーに徹する。

---

## 06｜段階的導入ロードマップ（LookDev 先行型）

| Phase | 実施内容 | 合格ゲート |
|---|---|---|
| **Phase 0** | 本設計書（`docs/studio-architecture.md`）確定、`tokens.ts`・`studio/` 雛形作成 | TypeScript ビルド通過、デザインシステム確定 |
| **Phase 1（LookDevゲート）** | ① 3D地形（標高帯シェーダー＋SVG引き出し線）② 生態マクロ（植物繊維・微生物＋模式図注記）の **1080p 静止画** を出力 | 静止画単体で 9.0/10 方向の質感・文字視認性・構図を審査 |
| **Phase 2（性能・クラウド検証）** | 5秒テスト動画（150f / 1080p / 30fps）をローカルPCで書き出し実測＋Colab GPU での WebGL 実GPU確認 | 1フレーム描画時間・決定論性100%・実GPU有無を記録 |
| **Phase 3（実戦パイロット）** | 生態10秒（`C02_S004`）＋地形10秒を4トラック音響込みで制作 | 独立採点 90/100 以上、科学・権利・再生検査クリア |
| **Phase 4（量産・展開）** | 合格コンポーネントを共通ライブラリ化し、本編全章および他企画へ展開 | `scene.json` 差し替えによる再利用性を確認 |
