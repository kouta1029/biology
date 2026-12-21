# 方針の適用範囲（最初に読む）

このチャンネルには、制作時期によって3つの時代の方針があります。動画を設計・修正する前に、**その回にどの方針が効くか**をこのページで確認してください。異なる時代の方針を1本の動画に混ぜてはいけません。

## 1. 方針の一覧

| 区分 | 方針 | 中身 | 正本 | 使う場面 |
|---|---|---|---|---|
| **現行（新作標準）** | **新方針 v2.0 ＋ 最終決定版 §8** | 地球を「ゲーム」、生き物を「プレイヤーキャラ」として評価。実映像90%以上・イベント連動UI・カット尺・音4層を最優先標準とする | [`channel-policy-v2.md`](./channel-policy-v2.md) ＋ [`AGENTS.md`](../../AGENTS.md) §8・§7.9 | **これから作るすべての新作** |
| **現行（品質手順）** | レビューフロー v1 | 書き出し前チェック（使い回し・境界・寄り・権利・出典・尺）と、書き出し前レビューで、書き出し後の修正を1回にする手順 | [`review-flow.md`](./review-flow.md) | 新方針 v2.0 の新作（実映像のカット表を組む回） |
| **凍結（移行期）** | Tier作移行期 v1.5 | 旧Tier3作で使っていた「6:2:2比率・5大HUDコンポーネント・第9作v2ガードレール」 | [`../legacy/tier-era-rules-v1.5.md`](../legacy/tier-era-rules-v1.5.md) | Tier3作（deepsea_tier / carnivore_tier / ocean_apex_tier）の保守・再編集だけ |
| **凍結（旧作）** | 旧方針 v1（ドキュメンタリー型） | 重厚なナレーションの科学ドキュメンタリー。50/50スプリット、「なぜ」型サムネ | [`../legacy/video-design-rules-v1.md`](../legacy/video-design-rules-v1.md) | 旧方針で作った回の修正・再編集だけ |

**全時代に共通するルール**（どの方針でも守る）：[`AGENTS.md`](../../AGENTS.md) の §1〜§5（制約、役割、品質ゲート、保存場所）と §6.1〜§6.4（両面レビュー、実写の先行確保、Remotionのガードレール、本番QC）、[`design.md`](../../design.md) と [`studio-architecture.md`](../studio-architecture.md)（制作基盤の技術仕様）。

## 2. 優先順位

ルールがぶつかったときは、上のものを優先します。

1. 本人（kota）の明示的な指示
2. その回の `projects/<id>/design.md`（回ごとの例外は、ここに理由つきで書く）
3. 現行・新作なら `AGENTS.md §8（最終決定版）` → `channel-policy-v2.md` → `AGENTS.md §7.9`
4. 凍結アーカイブ（Tier3作は `legacy/tier-era-rules-v1.5.md`、旧作は `legacy/video-design-rules-v1.md`）※新作には適用しない
5. `design.md`、`studio-architecture.md`（技術基盤）

## 3. どの回にどの方針が効くか

| 回（`projects/<id>`） | 内容 | 適用方針 |
|---|---|---|
| `herbivores` | 植物だけで6トンに（草食動物） | 旧方針 v1 |
| `venom` | 猛毒 | 旧方針 v1 |
| `deepsea` | 深海（水圧） | 旧方針 v1 |
| `parasite` | 寄生 | 旧方針 v1 |
| `camouflage` | 擬態 | 旧方針 v1 |
| `convergent` | 収斂進化 | 旧方針 v1 |
| `immortal` | 不老 | 旧方針 v1 |
| `otter` | ニホンカワウソ（制作中） | 旧方針 v1（新方針の「サービス終了」枠に寄せるかは未決） |
| `deepsea_tier` | 深海サーバー Tier表 | 凍結（Tier作移行期）：[`../legacy/tier-era-rules-v1.5.md`](../legacy/tier-era-rules-v1.5.md)（§8・§7.9は適用しない） |
| `carnivore_tier` | 陸上肉食獣サーバー Tier表 | 同上 |
| `ocean_apex_tier` | 海の頂点捕食者 Tier表 | 同上 |
| `brown_bear` | ヒグマは本当に「陸上最強のタンク」か？（単体深掘り） | **新方針 v2.0** |
| **新しく作る回** | — | **新方針 v2.0 ＋ `AGENTS.md` §8（最終決定版）** |

## 4. 新しい回を作るときの決まり

- `projects/<id>/design.md` の2行目に、必ず次の1行を書く：
  `> 適用方針: 新方針 v2.0（docs/policy/channel-policy-v2.md）`
- この表の「どの回にどの方針が効くか」に1行追加する。
- 旧方針のファイル（`docs/legacy/` 以下）や旧作の `design.md` を、新作の雛形としてコピーしない。雛形に使ってよいのは Tier作（`*_tier`）の技術実装だけで、語り口・テンポ・BGMは v2.0 に合わせて直す。
- Google ドライブの保存先番号（`生態アーカイブ/<NN>_<id>/`）は、既存の番号と重ならないように振る。

## 5. 方針を変えるとき

- 方針の正本（`channel-policy-v2.md`）を書き換え、版番号と日付を上げる。
- 古い版は消さずに `docs/legacy/` へ移し、冒頭に「旧方針・新作には使わない」の注記を入れる。
- このページの表と `AGENTS.md` の該当箇所を同じPRで直す。
