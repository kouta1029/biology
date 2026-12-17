# Video QA Checklist Report (`stage: release`)

| ID | Kind | Gate | Check | Status | Note |
|---|---|---|---|---|---|
| CHK-01 | AUTO | Gate 1 | 収益化NGワード自動スキャン | **PASS** | 検出=[] |
| CHK-02 | AUTO | Gate 2 | 広域TTS誤読危険語スキャン | **PASS** | 辞書未登録候補=[] |
| CHK-03 | SUBAGENT | Gate 0 | 独立Gate 0監査（企画・感情曲線・削除テスト） | **PASS** | reports/gate0_planning_audit.md |
| CHK-04 | SUBAGENT | Gate 1 | 独立Gate 1監査（数値・因果・知識台帳・伏線・反例） | **PASS** | reports/gate1_script_audit.md |
| CHK-05 | SUBAGENT | Gate 2 | 独立TTS全行読み仮名監査 | **PASS** | reports/gate2_tts_reading_audit.md |
| CHK-06 | AUTO | Gate 4.5 | exceptions.json スキーマ＆タイムスタンプ明記 | **PASS** | 不備=[] |
| CHK-07 | AUTO | Gate 2-4 | プロジェクト固有事前検証コマンド | **PASS** | cmd /c "cd studio && npx tsc --noEmit" |
| CHK-08 | AUTO | Gate 5 | 本編MP4存在・SHA-256・ffprobe基本検証 | **PASS** | duration=537.69s, sha256=45e83f0640b1, streams=v:1/a:1 |
| CHK-09 | AUTO | Gate 5 | 音量ラウドネス（ebur128 LUFS / True Peak） | **PASS** | I=-14.1 LUFS (target -15.3..-13.8), TruePeak=-2.2 dBFS (<= -1.0) |
| CHK-10 | AUTO | Gate 5 | 黒画面・フリーズ・長時間無音検出（black/freeze/silence） | **PASS** | blacks=0, freezes(>=15.0s)=0, silences(>=4s)=0 |
| CHK-11 | AUTO | Gate 5 | 実MP4代表フレーム抽出（evidence/mp4_verify） | **PASS** | extracted=12 frames in evidence/mp4_verify |
| CHK-12 | SUBAGENT | Gate 5 | 独立Gate 5ブラインド無音ストーリー復元監査 | **PASS** | reports/gate5_blind_silent_review.md |
| CHK-13 | AUTO | Gate 6 | bug_registry.json 未解決P0/P1＝0件 | **PASS** | open_p0_p1=[] |
| CHK-14 | SUBAGENT | Gate 6 | 独立・批判的レビュアー最終承認（VERDICT: PASS + SHA-256一致） | **PASS** | reports/adversarial_review.md (expected sha12=45e83f0640b1) |

## HUMAN_TODO（人手確認必須項目・自動PASS対象外）
| ID | Kind | Gate | Check | Status | Note |
|---|---|---|---|---|---|
| CHK-H1 | HUMAN_TODO | Gate 2/5 | 耳でのナレーション試聴（抑揚・間の自然さ・BGMバランス） | **HUMAN_TODO** | ユーザーによる実試聴が必要 |
| CHK-H2 | HUMAN_TODO | Gate 5/6 | 実機再生通観（YouTube公開前の最終目視確認） | **HUMAN_TODO** | ユーザーによる実機再生確認が必要 |

## MP4 Verification Fingerprint
- File: `studio/out/ocean-apex-tier-final-master.mp4`
- SHA-256 (12): `45e83f0640b1` (`45e83f0640b1f0b2e49a9e3233449b63898b12a0475eb9295cfe6ae7a637ab79`)
- Duration: `537.69s` | Loudness: `-14.1 LUFS` | True Peak: `-2.2 dBFS`
