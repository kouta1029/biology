# Video QA Checklist Report (`stage: pre-audio`)

| ID | Kind | Gate | Check | Status | Note |
|---|---|---|---|---|---|
| CHK-01 | AUTO | Gate 1 | 収益化NGワード自動スキャン | **PASS** | 検出=[] |
| CHK-02 | AUTO | Gate 2 | 広域TTS誤読危険語スキャン | **PASS** | 辞書未登録候補=[] |
| CHK-03 | SUBAGENT | Gate 0 | 独立Gate 0監査（企画・感情曲線・削除テスト） | **FAIL** | missing: reports/gate0_planning_audit.md |
| CHK-04 | SUBAGENT | Gate 1 | 独立Gate 1監査（数値・因果・知識台帳・伏線・反例） | **FAIL** | missing: reports/gate1_script_audit.md |
| CHK-05 | SUBAGENT | Gate 2 | 独立TTS全行読み仮名監査 | **FAIL** | missing: reports/gate2_tts_reading_audit.md |

## HUMAN_TODO（人手確認必須項目・自動PASS対象外）
| ID | Kind | Gate | Check | Status | Note |
|---|---|---|---|---|---|
| CHK-H1 | HUMAN_TODO | Gate 2/5 | 耳でのナレーション試聴（抑揚・間の自然さ・BGMバランス） | **HUMAN_TODO** | ユーザーによる実試聴が必要 |
| CHK-H2 | HUMAN_TODO | Gate 5/6 | 実機再生通観（YouTube公開前の最終目視確認） | **HUMAN_TODO** | ユーザーによる実機再生確認が必要 |
