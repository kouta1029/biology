# 第9作 v2 設計書：`09_ocean_apex_tier`（98点超・実視聴没入アップグレード版）
> 適用方針: AGENTS.md §7（新方針 v2.0 以前のTier作）。この回の修正は §7.1〜§7.8 のまま行う。新作は v2.0 → [docs/policy/README.md](../../docs/policy/README.md)
## タイトル案
**『海の最強捕食者Tier表｜咬合力1.6tワニもホホジロザメも「A止まり」──全海域を制す単独Sの正体』**

---

## 1. v2 大改修のコア改善点（実視聴3視点レビュー完全反映）
1. **冒頭ネタバレ完全禁止**：00:10〜00:18の単独S予告を `mysterySilhouette={true}`（黒シルエット＋強ブラー＋中央「？」）へ変更し、8分台クライマックス解禁まで正体を完全秘匿。
2. **ルール説明を約16秒へ圧縮**：開始45秒以内に最初の1種目（Fランク）へ突入。非目的論の補足（「進化はポイントを自分で振らない」）は最初の種の実例に添えて自然導入。
3. **二重計上ゼロの4軸×外因ペナルティ分離**：
   - **4軸（生物固有の戦闘・身体スペック各100点）**：`HNT 狩猟戦術` / `PHY 身体スペック` / `MOB 遊泳機動` / `INT 知能・連携`
   - **外因ペナルティ（-1段）**：4軸に含まれない海洋サーバー側の構造的ボトルネック（草食転向・上位捕食者からの被食圧・変温による寒冷海域ログイン不可・単独行動の対群れ相性）のみへ厳格分離。
4. **クライマックス実映像の野生＆シネマ色調刷新**：シャチ（野生ポッド浮上＋ディープサファイア色調補正水中カット）、オットセイ（魚を咥えた野生岩礁カット）、イリエワニ（餌付け棒・船縁除去カット）へ差し替え。
5. **スマホ視認性・強調字幕・重低音音響**：UI文字を20〜24px+へ拡大、字幕に `{{gold:...}}`/`{{red:...}}`/`{{cyan:...}}` のキネティック強調を導入、VOICEVOX抑揚拡大＋キック/スネア/サブベース差別化5段階BGM＋`sfx_bass_drop.wav`/`sfx_vs_clash.wav`を同期。
6. **緩急テンポ最適化**：下位（F〜B）を1種30〜40秒で軽快に回し、人気種が集まるA・単独S・レイドボスへ尺と熱量を集中（全体約9分〜10分台）。

---

## 2. 二重計上ゼロ 4軸スコアと最終Tier表（全9種＋別枠レイドボス1種）
- **素点閾値**：`S = 85.0以上` / `A = 75.0〜84.9` / `B = 65.0〜74.9` / `C = 55.0〜64.9` / `D = 40.0〜54.9` / `F = 39.9以下`

| 種名（学名） | HNT 狩猟 | PHY 身体 | MOB 機動 | INT 知能 | 4軸平均 | 素点 | サーバー外因ペナルティ（-1段） | 最終ランク |
|---|---:|---:|---:|---:|---:|:---:|---|:---:|
| **アオウミガメ** (*Chelonia mydas*) | 12 | 52 | 46 | 50 | 40.0 | D | 成体で海草食へ転向し捕食戦線から離脱 | **F** |
| **ミノカサゴ** (*Pterois volitans*) | 68 | 26 | 44 | 46 | 46.0 | D | なし（小型・低速だが毒棘と侵略性でD維持） | **D** |
| **ウツボ** (*Muraenidae*) | 70 | 56 | 46 | 52 | 56.0 | C | なし（咽頭顎の岩礁待ち伏せ特化） | **C** |
| **オットセイ・アシカ類** (*Otariidae*) | 72 | 58 | 78 | 68 | 69.0 | B | 頂点勢（サメ・シャチ）の主要標的となる被食圧 | **C** |
| **オニカマス／バラクーダ** (*Sphyraena barracuda*) | 76 | 64 | 82 | 46 | 67.0 | B | なし（魚雷級の瞬間加速スプリンター） | **B** |
| **メジロザメ類** (*Carcharhinus* spp.) | 78 | 74 | 78 | 62 | 73.0 | B | なし（ロレンチーニ器官＋広塩性パトロール） | **B** |
| **イリエワニ** (*Crocodylus porosus*) | 86 | 98 | 76 | 84 | 86.0 | S | 変温動物ゆえ寒冷海域・外洋サーバー不可 | **A** |
| **ホホジロザメ** (*Carcharodon carcharias*) | 90 | 92 | 88 | 72 | 85.5 | S | 単独行動ゆえシャチ集団戦術に構造的相性負け | **A** |
| **シャチ** (*Orcinus orca*) | 96 | 92 | 94 | 98 | 95.0 | S | なし（全海域適応・文化伝承・天敵ゼロ） | **単独S** |
| **シロナガスクジラ** (*Balaenoptera musculus*) | — | — | — | — | — | 対象外 | 濾過摂食（オキアミ主食）の絶対不可侵巨体 | **RAID** |

---

## 3. 主要一次出典（科学考証）
1. Bjorndal, K. A. (1997). *Foraging ecology and nutrition of sea turtles*. In *The Biology of Sea Turtles*.
2. Albins, M. A., & Hixon, M. A. (2008). *Invasive Indo-Pacific lionfish Pterois volitans reduce recruitment of Atlantic coral-reef fishes*. Marine Ecology Progress Series, 367, 233–238.
3. Mehta, R. S., & Wainwright, P. C. (2007). *Raptorial jaws in the throat help moray eels swallow large prey*. Nature, 449, 79–82.
4. Erickson, G. M., et al. (2012). *Insights into the Ecology and Evolutionary Success of Crocodilians Revealed through Bite-Force and Tooth-Pressure Experimentation*. PLOS ONE, 7(3), e31781.
5. Goldman, K. J. (1997). *Regulation of body temperature in the white shark, Carcharodon carcharias*. Journal of Comparative Physiology B, 167, 423–429.
6. Towner, A. V., et al. (2022). *Fear at the top: killer whale predation drives white shark absence at South Africa's largest aggregation site*. African Journal of Marine Science, 44(2), 139–152.
7. Pitman, R. L., & Durban, J. W. (2012). *Cooperative hunting behavior, prey selectivity and prey handling by pack ice killer whales (Orcinus orca), type B, in Antarctic Peninsula waters*. Marine Mammal Science, 28(1), 16–36.
8. Totterdell, J. A., et al. (2022). *The first three records of killer whales (Orcinus orca) killing and eating blue whales (Balaenoptera musculus)*. Marine Mammal Science, 38(3), 1286–1301.
