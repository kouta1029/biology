#!/usr/bin/env python3
"""
Universal 4-Stage Video QA Pipeline Gate (QA Standard v2.0)
Workspace-local copy for Ecological Archive (qa/pipeline_gate_generic.py).
Stages:
  --stage pre-audio   : CHK-01..05 (NG words, TTS risky scan, Gate 0/1/2 independent audits)
  --stage pre-render  : pre-audio + CHK-06 (exceptions.json) + CHK-07 (custom_pre_render_cmd)
                        + CHK-08 (preflight_config: qa/preflight/preflight_cutlist.py) + CHK-09 (prerender_review_required: reports/prerender_review.md)
  --stage post-render : pre-render + ffprobe / ebur128 / blackdetect / freezedetect / silencedetect / SHA-256 / frame extraction + Gate 5 blind silent audit
  --stage release     : post-render + bug_registry P0/P1=0 + Gate 6 adversarial_review (VERDICT: PASS + SHA-256 12-hex match) + HUMAN_TODO separation
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def read_text_safe(path: Path) -> str:
    if not path.exists():
        return ""
    return path.read_text(encoding="utf-8", errors="replace")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def check_audit_report(path: Path, required_tokens: List[str]) -> Tuple[bool, str]:
    if not path.exists():
        return False, f"missing: {path.as_posix()}"
    txt = read_text_safe(path)
    missing = [tok for tok in required_tokens if tok not in txt]
    if missing:
        return False, f"{path.as_posix()} missing tokens={missing}"
    if re.search(r"(?:VERDICT:\s*FAIL|TTS_AUDIT:\s*FAIL|\*\*FAIL\*\*)", txt):
        return False, f"{path.as_posix()} contains FAIL verdict"
    return True, path.as_posix()


def run_cmd_capture(cmd: str) -> Tuple[int, str]:
    proc = subprocess.run(
        cmd,
        shell=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    return proc.returncode, proc.stdout


def probe_mp4(mp4_path: Path, cfg: Dict[str, Any], evidence_dir: Path) -> Tuple[List[Dict[str, Any]], Optional[Dict[str, Any]]]:
    items: List[Dict[str, Any]] = []
    if not mp4_path.exists():
        items.append({
            "id": "CHK-08",
            "kind": "AUTO",
            "gate": "Gate 5",
            "title": "本編MP4存在・SHA-256・ffprobe基本検証",
            "status": "FAIL",
            "note": f"missing: {mp4_path.as_posix()}",
        })
        return items, None

    file_sha = sha256_file(mp4_path)
    sha12 = file_sha[:12]

    # ffprobe metadata
    rc, out = run_cmd_capture(
        f'ffprobe -v error -print_format json -show_format -show_streams "{mp4_path.as_posix()}"'
    )
    meta = json.loads(out) if rc == 0 and out.strip().startswith("{") else {}
    duration = float(meta.get("format", {}).get("duration", 0.0) or 0.0)
    streams = meta.get("streams", [])
    v_streams = [s for s in streams if s.get("codec_type") == "video"]
    a_streams = [s for s in streams if s.get("codec_type") == "audio"]
    ok_basic = rc == 0 and duration > 0 and len(v_streams) >= 1 and len(a_streams) >= 1
    items.append({
        "id": "CHK-08",
        "kind": "AUTO",
        "gate": "Gate 5",
        "title": "本編MP4存在・SHA-256・ffprobe基本検証",
        "status": "PASS" if ok_basic else "FAIL",
        "note": f"duration={duration:.2f}s, sha256={sha12}, streams=v:{len(v_streams)}/a:{len(a_streams)}",
    })

    # ebur128 loudness
    rc_e, out_e = run_cmd_capture(
        f'ffmpeg -hide_banner -nostats -i "{mp4_path.as_posix()}" -filter_complex ebur128=peak=true -f null -'
    )
    i_match = re.findall(r"I:\s*(-?\d+(?:\.\d+)?)\s*LUFS", out_e)
    tp_match = re.findall(r"Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS", out_e)
    lufs = float(i_match[-1]) if i_match else None
    tpeak = float(tp_match[-1]) if tp_match else None
    lufs_min = float(cfg.get("lufs_min", -15.3))
    lufs_max = float(cfg.get("lufs_max", -13.8))
    peak_max = float(cfg.get("peak_max_dbfs", -1.0))
    ok_loud = (
        lufs is not None
        and tpeak is not None
        and (lufs_min <= lufs <= lufs_max)
        and (tpeak <= peak_max)
    )
    items.append({
        "id": "CHK-09",
        "kind": "AUTO",
        "gate": "Gate 5",
        "title": "音量ラウドネス（ebur128 LUFS / True Peak）",
        "status": "PASS" if ok_loud else "FAIL",
        "note": f"I={lufs} LUFS (target {lufs_min}..{lufs_max}), TruePeak={tpeak} dBFS (<= {peak_max})",
    })

    # blackdetect & freezedetect & silencedetect
    freeze_max = float(cfg.get("freeze_max_sec", 15.0))
    rc_b, out_b = run_cmd_capture(
        f'ffmpeg -hide_banner -nostats -i "{mp4_path.as_posix()}" '
        f'-vf "blackdetect=d=1.0:pix_th=0.05,freezedetect=n=-60dB:d={freeze_max}" '
        f'-af "silencedetect=n=-50dB:d=4.0" -f null -'
    )
    blacks = re.findall(r"black_duration:(\d+(?:\.\d+)?)", out_b)
    freezes = re.findall(r"freeze_duration:\s*(\d+(?:\.\d+)?)", out_b)
    silences = re.findall(r"silence_duration:\s*(\d+(?:\.\d+)?)", out_b)
    ok_bfs = len(blacks) == 0 and len(freezes) == 0
    items.append({
        "id": "CHK-10",
        "kind": "AUTO",
        "gate": "Gate 5",
        "title": "黒画面・フリーズ・長時間無音検出（black/freeze/silence）",
        "status": "PASS" if ok_bfs else "FAIL",
        "note": f"blacks={len(blacks)}, freezes(>={freeze_max}s)={len(freezes)}, silences(>=4s)={len(silences)}",
    })

    # Extract verification frames into evidence/mp4_verify/
    evidence_dir.mkdir(parents=True, exist_ok=True)
    timestamps = cfg.get("motion_sample_timestamps", [10.0, 35.0, 240.0])
    # Also add evenly spaced chapter-like timestamps across the whole video for blind review
    if duration > 60:
        for frac in [0.02, 0.10, 0.22, 0.35, 0.48, 0.60, 0.72, 0.85, 0.96]:
            ts = round(duration * frac, 1)
            if ts not in timestamps:
                timestamps.append(ts)
    extracted = 0
    for idx, ts in enumerate(sorted(set(timestamps))):
        if ts >= duration:
            continue
        out_png = evidence_dir / f"frame_{idx:02d}_{int(ts):04d}s.png"
        rc_f, _ = run_cmd_capture(
            f'ffmpeg -y -hide_banner -loglevel error -ss {ts} -i "{mp4_path.as_posix()}" -frames:v 1 -vf scale=960:-1 "{out_png.as_posix()}"'
        )
        if rc_f == 0 and out_png.exists():
            extracted += 1
    items.append({
        "id": "CHK-11",
        "kind": "AUTO",
        "gate": "Gate 5",
        "title": "実MP4代表フレーム抽出（evidence/mp4_verify）",
        "status": "PASS" if extracted >= 3 else "FAIL",
        "note": f"extracted={extracted} frames in {evidence_dir.as_posix()}",
    })

    mp4_info = {
        "path": mp4_path.as_posix(),
        "sha256": file_sha,
        "sha256_12": sha12,
        "duration_sec": round(duration, 2),
        "lufs": lufs,
        "true_peak_dbfs": tpeak,
        "blacks": len(blacks),
        "freezes": len(freezes),
        "silences": len(silences),
    }
    return items, mp4_info


def write_checklist_md(path: Path, stage: str, items: List[Dict[str, Any]], mp4_info: Optional[Dict[str, Any]]) -> None:
    lines = [
        f"# Video QA Checklist Report (`stage: {stage}`)",
        "",
        "| ID | Kind | Gate | Check | Status | Note |",
        "|---|---|---|---|---|---|",
    ]
    for it in items:
        lines.append(
            f"| {it['id']} | {it['kind']} | {it['gate']} | {it['title']} | **{it['status']}** | {it['note']} |"
        )
    lines.extend([
        "",
        "## HUMAN_TODO（人手確認必須項目・自動PASS対象外）",
        "| ID | Kind | Gate | Check | Status | Note |",
        "|---|---|---|---|---|---|",
        "| CHK-H1 | HUMAN_TODO | Gate 2/5 | 耳でのナレーション試聴（抑揚・間の自然さ・BGMバランス） | **HUMAN_TODO** | ユーザーによる実試聴が必要 |",
        "| CHK-H2 | HUMAN_TODO | Gate 5/6 | 実機再生通観（YouTube公開前の最終目視確認） | **HUMAN_TODO** | ユーザーによる実機再生確認が必要 |",
    ])
    if mp4_info:
        lines.extend([
            "",
            "## MP4 Verification Fingerprint",
            f"- File: `{mp4_info['path']}`",
            f"- SHA-256 (12): `{mp4_info['sha256_12']}` (`{mp4_info['sha256']}`)",
            f"- Duration: `{mp4_info['duration_sec']}s` | Loudness: `{mp4_info['lufs']} LUFS` | True Peak: `{mp4_info['true_peak_dbfs']} dBFS`",
        ])
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", default="qa/project_qa_config.json")
    parser.add_argument("--stage", required=True, choices=["pre-audio", "pre-render", "post-render", "release"])
    args = parser.parse_args()

    cfg_path = Path(args.config)
    if not cfg_path.exists():
        print(f"ERROR: config not found: {cfg_path}", file=sys.stderr)
        return 1

    cfg = load_json(cfg_path)
    reports_dir = Path("reports")
    reports_dir.mkdir(parents=True, exist_ok=True)
    items: List[Dict[str, Any]] = []

    script_path = Path(cfg["script_path"])
    script_text = read_text_safe(script_path)

    # CHK-01: NG words
    ng_hits = [w for w in cfg.get("ng_words", []) if w in script_text]
    items.append({
        "id": "CHK-01",
        "kind": "AUTO",
        "gate": "Gate 1",
        "title": "収益化NGワード自動スキャン",
        "status": "PASS" if (script_path.exists() and not ng_hits) else "FAIL",
        "note": f"検出={ng_hits}" if script_path.exists() else f"missing script: {script_path}",
    })

    # CHK-02: TTS risky patterns
    tts_hits = []
    for pat, desc in cfg.get("tts_risky_patterns", []):
        if re.search(pat, script_text):
            tts_hits.append(f"{pat}({desc})")
    items.append({
        "id": "CHK-02",
        "kind": "AUTO",
        "gate": "Gate 2",
        "title": "広域TTS誤読危険語スキャン",
        "status": "PASS" if (script_path.exists() and not tts_hits) else "FAIL",
        "note": f"辞書未登録候補={tts_hits}" if script_path.exists() else f"missing script: {script_path}",
    })

    # CHK-03, 04, 05: Independent Gate 0/1/2 reports
    ok0, note0 = check_audit_report(reports_dir / "gate0_planning_audit.md", ["PASS"])
    items.append({
        "id": "CHK-03",
        "kind": "SUBAGENT",
        "gate": "Gate 0",
        "title": "独立Gate 0監査（企画・感情曲線・削除テスト）",
        "status": "PASS" if ok0 else "FAIL",
        "note": note0,
    })

    ok1, note1 = check_audit_report(reports_dir / "gate1_script_audit.md", ["PASS"])
    items.append({
        "id": "CHK-04",
        "kind": "SUBAGENT",
        "gate": "Gate 1",
        "title": "独立Gate 1監査（数値・因果・知識台帳・伏線・反例）",
        "status": "PASS" if ok1 else "FAIL",
        "note": note1,
    })

    ok2, note2 = check_audit_report(reports_dir / "gate2_tts_reading_audit.md", ["TTS_AUDIT: PASS"])
    items.append({
        "id": "CHK-05",
        "kind": "SUBAGENT",
        "gate": "Gate 2",
        "title": "独立TTS全行読み仮名監査",
        "status": "PASS" if ok2 else "FAIL",
        "note": note2,
    })

    # Stage >= pre-render
    if args.stage in ("pre-render", "post-render", "release"):
        exc_path = Path("qa/exceptions.json")
        exc_ok = False
        exc_note = "missing qa/exceptions.json"
        if exc_path.exists():
            try:
                exc_data = load_json(exc_path)
                bad = []
                entries = exc_data.get("exceptions", []) if isinstance(exc_data, dict) else exc_data
                if isinstance(entries, list):
                    for i, e in enumerate(entries):
                        if not isinstance(e, dict) or not e.get("reason") or not e.get("timestamp"):
                            bad.append(i)
                    exc_ok = len(bad) == 0
                    exc_note = f"不備={bad}"
                else:
                    exc_note = "invalid schema"
            except Exception as ex:
                exc_note = str(ex)
        items.append({
            "id": "CHK-06",
            "kind": "AUTO",
            "gate": "Gate 4.5",
            "title": "exceptions.json スキーマ＆タイムスタンプ明記",
            "status": "PASS" if exc_ok else "FAIL",
            "note": exc_note,
        })

        custom_cmd = cfg.get("custom_pre_render_cmd", "").strip()
        if custom_cmd:
            rc_c, out_c = run_cmd_capture(custom_cmd)
            items.append({
                "id": "CHK-07",
                "kind": "AUTO",
                "gate": "Gate 2-4",
                "title": "プロジェクト固有事前検証コマンド",
                "status": "PASS" if rc_c == 0 else "FAIL",
                "note": custom_cmd if rc_c == 0 else f"exit={rc_c}: {out_c[-200:].strip()}",
            })

        # 書き出し前チェック（docs/policy/review-flow.md の G2）。カット表・台帳・ショット台帳だけで P0/P1 を0件にしてから書き出す
        pf_cfg = cfg.get("preflight_config", "").strip()
        if pf_cfg:
            repo_root = Path(__file__).resolve().parents[1]
            pf_cfg_path = Path(pf_cfg) if Path(pf_cfg).is_absolute() else (repo_root / pf_cfg)
            rep = reports_dir / "preflight_cutlist.md"
            cmd = [sys.executable, str(repo_root / "qa" / "preflight" / "preflight_cutlist.py"), "--config", str(pf_cfg_path), "--md", str(rep), "--quiet"]
            rc_p = subprocess.run(cmd, capture_output=True, text=True).returncode
            items.append({
                "id": "CHK-08",
                "kind": "AUTO",
                "gate": "G2 書き出し前チェック",
                "title": "カット表の書き出し前チェック（使い回し・境界・寄り・権利・出典・尺）P0/P1=0",
                "status": "PASS" if rc_p == 0 else "FAIL",
                "note": f"{rep}" if rc_p == 0 else f"exit={rc_p}: {rep} を見て直す",
            })
        # 書き出し前レビュー（G3）。カット確認シートと preflight の結果で、P0〜P2 を一括で出してもらう
        if cfg.get("prerender_review_required"):
            ok_r, note_r = check_audit_report(reports_dir / "prerender_review.md", ["VERDICT: PASS"])
            items.append({
                "id": "CHK-09",
                "kind": "AUTO",
                "gate": "G3 書き出し前レビュー",
                "title": "独立レビュー（カット確認シート・静止画）VERDICT: PASS",
                "status": "PASS" if ok_r else "FAIL",
                "note": note_r,
            })

    mp4_info: Optional[Dict[str, Any]] = None
    # Stage >= post-render
    if args.stage in ("post-render", "release"):
        mp4_path = Path(cfg["full_mp4"])
        mp4_items, mp4_info = probe_mp4(mp4_path, cfg, Path("evidence/mp4_verify"))
        items.extend(mp4_items)

        ok5, note5 = check_audit_report(reports_dir / "gate5_blind_silent_review.md", ["PASS"])
        items.append({
            "id": "CHK-12",
            "kind": "SUBAGENT",
            "gate": "Gate 5",
            "title": "独立Gate 5ブラインド無音ストーリー復元監査",
            "status": "PASS" if ok5 else "FAIL",
            "note": note5,
        })

    # Stage == release
    if args.stage == "release":
        bug_path = Path("qa/bug_registry.json")
        open_p01 = []
        if bug_path.exists():
            bdata = load_json(bug_path)
            bugs = bdata.get("bugs", []) if isinstance(bdata, dict) else bdata
            for b in bugs:
                if isinstance(b, dict):
                    sev = str(b.get("severity", "")).upper()
                    st = str(b.get("status", "")).upper()
                    if sev in ("P0", "P1") and st not in ("FIXED", "CLOSED", "RESOLVED"):
                        open_p01.append(b.get("id", "unknown"))
        items.append({
            "id": "CHK-13",
            "kind": "AUTO",
            "gate": "Gate 6",
            "title": "bug_registry.json 未解決P0/P1＝0件",
            "status": "PASS" if (bug_path.exists() and not open_p01) else "FAIL",
            "note": f"open_p0_p1={open_p01}" if bug_path.exists() else "missing qa/bug_registry.json",
        })

        adv_path = reports_dir / "adversarial_review.md"
        sha12 = mp4_info["sha256_12"] if mp4_info else ""
        req_tokens = ["VERDICT: PASS"] + ([sha12] if sha12 else [])
        ok6, note6 = check_audit_report(adv_path, req_tokens)
        items.append({
            "id": "CHK-14",
            "kind": "SUBAGENT",
            "gate": "Gate 6",
            "title": "独立・批判的レビュアー最終承認（VERDICT: PASS + SHA-256一致）",
            "status": "PASS" if (ok6 and bool(sha12)) else "FAIL",
            "note": f"{note6} (expected sha12={sha12})",
        })

    result = {
        "stage": args.stage,
        "project": cfg.get("project_name", ""),
        "items": items,
        "full_mp4": mp4_info,
        "short_mp4": None,
    }
    (reports_dir / "pipeline_gate_result.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    write_checklist_md(reports_dir / "qa_checklist.md", args.stage, items, mp4_info)

    failed = [it for it in items if it["status"] != "PASS"]
    for it in items:
        print(f"[{it['status']}] {it['id']} ({it['gate']} / {it['kind']}): {it['title']} -> {it['note']}")
    if failed:
        print(f"\nSTAGE '{args.stage}' FAILED ({len(failed)} failed checks).")
        return 1
    print(f"\nSTAGE '{args.stage}' PASSED ({len(items)}/{len(items)} checks PASS).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
