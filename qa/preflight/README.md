# qa/preflight：書き出し前チェック

全編を書き出す前に、カット表の段階で Gate 5 の P0/P1 の型を見つける道具。手順と根拠は [`docs/policy/review-flow.md`](../../docs/policy/review-flow.md)。

| ファイル | 役割 |
|---|---|
| `preflight_cutlist.py` | 書き出し前チェック本体（G2）。P0/P1 があれば終了コード1。部分書き出しで確かめる区間も出す |
| `build_shot_registry.py` | 素材の取り込み時に、ショット台帳の下書き（長さ・ショット境界・ディゾルブ候補・固定カメラ候補）を作る（G1） |
| `make_cut_sheet.py` | カット確認シート。全カットの頭・中・尻のコマを、反転・寄りを当てた見え方で並べる（G3） |
| `topics.json` | 話題の辞書（MATCH）。ナレーションのキーワードと、合う素材のタグ |
| `backtest/` | ヒグマ回の過去のレビュー指摘（P0/P1 35件と、話と映像・画質の5件）と、過去の版に当てて検出できるかを確かめる検証スクリプト |

回ごとの設定は `projects/<id>/qa/preflight.json`、ショット台帳は `projects/<id>/qa/shot_registry.json`。
