# 第9作 v2 絵コンテ・構成表（`09_ocean_apex_tier` v2）
- **想定尺**：約9分00秒〜10分00秒（全56セリフブロック）／縦型Shorts 約37秒（全4ブロック）
- **テンポ設計**：冒頭フック＋タイトル（〜26秒）→ ルール説明圧縮（約16秒）→ **開始42〜45秒でFランク突入！** 前半（F〜B）を30〜40秒/種で軽快に回し、後半（A・単独S・レイドボス）へ尺と熱量を集中。

| CH | タイトル | 主な演出コンポーネント | 強化ポイント（v2） |
|---|---|---|---|
| **CH01** | コールドオープン＆16秒ルール宣言 | `SpatialVideoCallout`（**`mysterySilhouette={true}`**）→ タイトル → `TierRulesCard` | 単独Sの映像ネタバレ完全封鎖＆ルール16秒圧縮で開始45秒以内にF突入 |
| **CH02** | F・Dランク：草食転向と毒棘の侵略者 | `FloatingHudVideoScene` → `BioStatusHud` | 非目的論の補足をFランク実例で自然導入、下位テンポアップ |
| **CH03** | Cランク：咽頭顎＆被食圧＋対戦① | `FloatingHudVideoScene` → `MatchupCard`①（`sfx_vs_clash`）→ `BioStatusHud` | オットセイ野生魚咥えカット採用、VS切替に重低音クラッシュSE |
| **CH04** | Bランク：魚雷加速＆電気感覚 | `FloatingHudVideoScene` → `BioStatusHud` | スマホ大文字UI・シンプル情報密度でB帯を爽快に進行 |
| **CH05** | 中間Tier表＆S級予告 | `TierBoardScene` → `PatchNotesCard` | 「ここから残る3種は全員素点S級」の中盤引きを維持 |
| **CH06** | Aランク①：咬合力1.6t超・イリエワニ | `FloatingHudVideoScene` → `BioStatusHud` | 船縁・餌付け棒除去カット採用、`a_rank`英雄調ビートへ切替＋降格重低音ドロップ |
| **CH07** | Aランク②：ホホジロザメ＋A級頂上対決② | `FloatingHudVideoScene` → `MatchupCard`② → `BioStatusHud` | 単独ビルド限界の伏線回収、降格時に `sfx_bass_drop` |
| **CH08** | 単独Sランク：野生シャチ解禁＆頂上対決③ | **2.0秒無音＋重低音ドロップ** → `FloatingHudVideoScene` → `MatchupCard`③（仮説バッジ）→ `BioStatusHud` | 野生ポッド浮上＋サファイア色調水中シャチで最大カタルシス、`s_rank`王者BGMへ切替 |
| **CH09** | ランク外レイドボス：シロナガスクジラ | **2.0秒無音＋警報ドロップ** → `FloatingHudVideoScene` → `ScaleAndBiomeBar` | `raid_boss`ダブルキック警報BGM＋150トン対比 |
| **CH10** | 最終Tier表・結論・次回予告（約45秒凝縮） | `TierBoardScene`（単独Sシャチ集中）→ エンディング | 温かな `finale` ストリングス調BGM＋猛禽類サーバー予告 |
