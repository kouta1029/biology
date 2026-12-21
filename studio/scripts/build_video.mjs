/**
 * 差分ビルド・高速QCスクリプト（Remotion チャンクキャッシュ＋音声単独書き出し＋FFmpeg無劣化結合）
 *
 * 使い方:
 *   npm run precheck
 *   npm run render:draft
 *   npm run render:final
 *   npm run render:range -- --range=04:35-04:55
 *   node scripts/build_video.mjs --mode=draft --chunk-sec=60 --concurrency=3 --gl=angle
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const STUDIO_DIR = process.cwd();
const DATA_PATH = path.join(STUDIO_DIR, "src", "data", "grayWolfFullData.json");
const COMP_VIDEO = "GrayWolf-Full";
const COMP_AUDIO = "GrayWolf-Audio";
const COMP_VIDEO_FILE = path.join(STUDIO_DIR, "src", "compositions", "GrayWolfFull.tsx");
const COMP_AUDIO_FILE = path.join(STUDIO_DIR, "src", "compositions", "GrayWolfAudioOnly.tsx");
const OVERLAY_FILE = path.join(STUDIO_DIR, "src", "shared", "components", "EventOverlayLayer.tsx");
const OUT_DIR = path.join(STUDIO_DIR, "out");
const CACHE_CHUNKS_DIR = path.join(STUDIO_DIR, ".cache", "chunks");
const CACHE_AUDIO_DIR = path.join(STUDIO_DIR, ".cache", "audio");
const TMP_SHEET_DIR = path.join(STUDIO_DIR, ".cache", "sheet_frames");

function parseArgs(argv) {
  const args = {
    precheck: false,
    mode: null,
    range: null,
    chunkSec: 60,
    concurrency: process.env.REMOTION_CONCURRENCY || "3",
    gl: process.env.REMOTION_GL || "angle",
    timeout: "90000",
    skipSheet: false,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--precheck") args.precheck = true;
    else if (a === "--skip-sheet") args.skipSheet = true;
    else if (a === "--dry-run") args.dryRun = true;
    else if (a.startsWith("--mode=")) args.mode = a.split("=")[1];
    else if (a.startsWith("--range=")) args.range = a.split("=")[1];
    else if (a.startsWith("--chunk-sec=")) args.chunkSec = Number(a.split("=")[1]);
    else if (a.startsWith("--concurrency=")) args.concurrency = a.split("=")[1];
    else if (a.startsWith("--gl=")) args.gl = a.split("=")[1];
    else if (a.startsWith("--timeout=")) args.timeout = a.split("=")[1];
  }
  return args;
}

function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex").slice(0, 12);
}

function fileHash(p) {
  if (!fs.existsSync(p)) return "missing";
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 12);
}

function parseMMSS(str) {
  const [m, s] = str.split(":").map(Number);
  return m * 60 + s;
}

function formatMMSS(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function stripMarkup(text) {
  return text.replace(/\{\{(gold|red|cyan):([^}]+)\}\}/g, "$2");
}

function runCmd(cmd, cmdArgs, opts = {}) {
  const res = spawnSync(cmd, cmdArgs, {
    stdio: opts.capture ? "pipe" : "inherit",
    shell: process.platform === "win32",
    encoding: "utf-8",
    ...opts,
  });
  if (res.status !== 0 && !opts.allowFail) {
    console.error(`[ERROR] Command failed: ${cmd} ${cmdArgs.join(" ")}`);
    process.exit(res.status ?? 1);
  }
  return res;
}

function runPrecheck(data, args) {
  console.log("=== [1/3] JSON バリデーション ===");
  const warnings = [];
  const errors = [];
  const cuts = data.cuts ?? [];
  const subs = data.subs ?? [];
  const overlays = data.overlays ?? [];
  const diagrams = data.diagrams ?? [];

  // 1. 同一クリップの登場回数（3回以上）・90秒以内再登場・連続重複
  const counts = new Map();
  const lastEnd = new Map();
  let prevSrc = null;
  for (const c of cuts) {
    const base = path.basename(c.src);
    counts.set(base, (counts.get(base) || 0) + 1);
    if (base === prevSrc) {
      errors.push(`連続重複: ${base} @ ${formatMMSS(c.startSec)}`);
    }
    if (lastEnd.has(base) && c.startSec - lastEnd.get(base) < 90) {
      warnings.push(`90秒未満再登場 (${(c.startSec - lastEnd.get(base)).toFixed(1)}s): ${base} @ ${formatMMSS(c.startSec)}`);
    }
    lastEnd.set(base, c.endSec);
    prevSrc = base;
  }
  for (const [base, cnt] of counts.entries()) {
    if (cnt >= 3) warnings.push(`3回以上登場 (${cnt}回): ${base}`);
  }

  // 2. 図解区間とイベントUIの時間重複
  for (const ov of overlays) {
    const ovEnd = ov.startSec + ov.durationSec;
    for (const d of diagrams) {
      if (ov.startSec < d.endSec && ovEnd > d.startSec) {
        warnings.push(`図解×UI重複: ${ov.id} (${formatMMSS(ov.startSec)}-${formatMMSS(ovEnd)}) と ${d.id} (${formatMMSS(d.startSec)}-${formatMMSS(d.endSec)})`);
      }
    }
  }

  // 3. 字幕の1行22文字超過・1〜2文字の孤立改行
  for (const s of subs) {
    const plain = stripMarkup(s.text);
    const lines = plain.split("\n");
    for (const line of lines) {
      const len = [...line.trim()].length;
      if (len > 26) {
        warnings.push(`字幕長め (${len}文字) @ ${formatMMSS(s.startSec)}: ${line.trim()}`);
      } else if (len > 0 && len <= 2 && lines.length > 1) {
        warnings.push(`字幕孤立行 (${len}文字) @ ${formatMMSS(s.startSec)}: "${line.trim()}"`);
      }
    }
  }

  console.log(`  カット数: ${cuts.length} / ユニーク素材: ${counts.size} / 字幕: ${subs.length} / UI: ${overlays.length}`);
  console.log(`  ERROR: ${errors.length} 件 / WARNING: ${warnings.length} 件`);
  for (const e of errors) console.error("  [ERROR]", e);
  for (const w of warnings.slice(0, 40)) console.warn("  [WARN] ", w);
  if (warnings.length > 40) console.warn(`  ... 他 ${warnings.length - 40} 件`);

  // 4. 音声のみ仮結合 (out/tts_check.mp3)
  console.log("\n=== [2/3] 音声のみ仮結合 (out/tts_check.mp3) ===");
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const narrWav = path.join(STUDIO_DIR, "public", "gray_wolf_full", "narration_full.wav");
  const ttsCheckMp3 = path.join(OUT_DIR, "tts_check.mp3");
  if (fs.existsSync(narrWav)) {
    runCmd("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", narrWav, "-c:a", "libmp3lame", "-b:a", "128k", ttsCheckMp3]);
    console.log(`  出力完了: ${ttsCheckMp3}`);
  } else {
    console.warn(`  [WARN] ナレーションWAVが見つかりません: ${narrWav}`);
  }

  // 5. 素材コンタクトシート生成（各使用カットから開始・中間・終了の3フレーム）
  console.log("\n=== [3/3] 素材コンタクトシート生成 (out/precheck_contact_sheet.png) ===");
  if (args.skipSheet) {
    console.log("  --skip-sheet 指定のためスキップしました。");
    return errors.length;
  }
  fs.rmSync(TMP_SHEET_DIR, { recursive: true, force: true });
  fs.mkdirSync(TMP_SHEET_DIR, { recursive: true });

  const uniqueFirstUse = new Map();
  for (const c of cuts) {
    const base = path.basename(c.src);
    if (!uniqueFirstUse.has(base)) uniqueFirstUse.set(base, c);
  }
  const sheetList = [];
  let rowIdx = 0;
  for (const [base, c] of uniqueFirstUse.entries()) {
    const file = path.join(STUDIO_DIR, "public", c.src);
    if (!fs.existsSync(file)) {
      console.warn(`  [WARN] 素材なし: ${file}`);
      continue;
    }
    const dur = Math.max(0.5, c.endSec - c.startSec);
    const t0 = c.trimStartSec + 0.1;
    const t1 = c.trimStartSec + dur * 0.5;
    const t2 = Math.max(t0, c.trimStartSec + dur - 0.15);
    const rowOut = path.join(TMP_SHEET_DIR, `row_${String(rowIdx).padStart(3, "0")}.png`);
    const label = `${base.replace(".mp4", "")} (${formatMMSS(c.startSec)})`;
    // 開始・中間・終了を横3枚に並べて1行PNGにする（Windowsでも確実に動作するようフォント依存を回避）
    const fc = `[0:v]scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2[a];` +
               `[1:v]scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2[b];` +
               `[2:v]scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2[c];` +
               `[a][b][c]hstack=inputs=3[out]`;
    const r = spawnSync("ffmpeg", [
      "-y", "-hide_banner", "-loglevel", "error",
      "-ss", String(t0.toFixed(2)), "-i", file,
      "-ss", String(t1.toFixed(2)), "-i", file,
      "-ss", String(t2.toFixed(2)), "-i", file,
      "-filter_complex", fc,
      "-map", "[out]", "-frames:v", "1", rowOut,
    ], { stdio: "pipe", encoding: "utf-8" });
    if (r.status === 0 && fs.existsSync(rowOut)) {
      sheetList.push(rowOut);
      rowIdx++;
    }
  }
  if (sheetList.length > 0) {
    // 縦に結合して1枚のコンタクトシートPNGにする
    const sheetOut = path.join(OUT_DIR, "precheck_contact_sheet.png");
    const inputs = sheetList.flatMap((p) => ["-i", p]);
    const stack = sheetList.length === 1 ? "copy" : `vstack=inputs=${sheetList.length}`;
    runCmd("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...inputs, "-filter_complex", stack, sheetOut]);
    console.log(`  出力完了 (${sheetList.length}素材×3フレーム): ${sheetOut}`);
  }
  return errors.length;
}

function renderAudioCached(data, args) {
  fs.mkdirSync(CACHE_AUDIO_DIR, { recursive: true });
  const audioKey = sha256(JSON.stringify({
    totalFrames: data.totalFrames,
    chapterStarts: data.chapterStarts,
    silenceBreaks: data.silenceBreaks,
    tsukkomiSec: data.tsukkomiSec,
    diagrams: data.diagrams,
    sfx: (data.overlays ?? []).map((o) => [o.id, o.startSec, o.sfx]),
    compHash: fileHash(COMP_AUDIO_FILE),
  }));
  const audioOut = path.join(CACHE_AUDIO_DIR, `gray_wolf_audio_${audioKey}.wav`);
  if (fs.existsSync(audioOut) && fs.statSync(audioOut).size > 50_000) {
    console.log(`[CACHE HIT] 音声トラック再利用: ${path.basename(audioOut)}`);
    return audioOut;
  }
  console.log(`[RENDER AUDIO] ${COMP_AUDIO} -> ${path.basename(audioOut)}`);
  if (!args.dryRun) {
    runCmd("npx", [
      "remotion", "render", "src/index.ts", COMP_AUDIO, audioOut,
      "--codec=wav",
      `--concurrency=${args.concurrency}`,
      `--timeout=${args.timeout}`,
    ]);
  }
  return audioOut;
}

function buildChunks(data, args) {
  const mode = args.mode;
  const isDraft = mode === "draft";
  const scale = isDraft ? "0.5" : "1";
  const crf = isDraft ? "28" : "19";
  const fps = data.fps || 30;
  const totalFrames = data.totalFrames;
  const chunkFrames = Math.max(fps * 10, Math.round(args.chunkSec * fps));

  fs.mkdirSync(CACHE_CHUNKS_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const compCodeHash = sha256(fileHash(COMP_VIDEO_FILE) + fileHash(OVERLAY_FILE));
  const chunkFiles = [];
  const chunks = [];
  let idx = 0;
  for (let startF = 0; startF < totalFrames; startF += chunkFrames) {
    const endF = Math.min(totalFrames - 1, startF + chunkFrames - 1);
    const stSec = startF / fps;
    const enSec = (endF + 1) / fps;
    const overlap = (aSt, aEn) => aSt < enSec && aEn > stSec;
    const payload = {
      mode, scale, crf, fps, startF, endF, compCodeHash,
      cuts: (data.cuts ?? []).filter((c) => overlap(c.startSec, c.endSec)),
      subs: (data.subs ?? []).filter((s) => overlap(s.startSec, s.endSec)),
      overlays: (data.overlays ?? []).filter((o) => overlap(o.startSec, o.startSec + o.durationSec)),
      diagrams: (data.diagrams ?? []).filter((d) => overlap(d.startSec, d.endSec)),
    };
    const h = sha256(JSON.stringify(payload));
    const chunkName = `chunk_${String(idx).padStart(3, "0")}_${mode}_${h}.mp4`;
    const chunkPath = path.join(CACHE_CHUNKS_DIR, chunkName);
    chunks.push({ idx, startF, endF, chunkPath, chunkName });
    idx++;
  }

  console.log(`=== チャンク差分ビルド (${mode}, scale=${scale}, crf=${crf}, ${chunks.length}チャンク) ===`);
  let hits = 0;
  let rendered = 0;
  for (const ch of chunks) {
    if (fs.existsSync(ch.chunkPath) && fs.statSync(ch.chunkPath).size > 20_000) {
      hits++;
      console.log(`  [SKIP/CACHE] ${ch.chunkName} (${ch.startF}-${ch.endF})`);
    } else {
      rendered++;
      console.log(`  [RENDER ${rendered}] ${ch.chunkName} (${ch.startF}-${ch.endF}, ${formatMMSS(ch.startF / fps)}-${formatMMSS((ch.endF + 1) / fps)})`);
      if (!args.dryRun) {
        const tmpOut = ch.chunkPath + ".part.mp4";
        runCmd("npx", [
          "remotion", "render", "src/index.ts", COMP_VIDEO, tmpOut,
          `--frames=${ch.startF}-${ch.endF}`,
          "--muted",
          "--codec=h264",
          "--pixel-format=yuv420p",
          `--scale=${scale}`,
          `--crf=${crf}`,
          `--concurrency=${args.concurrency}`,
          `--gl=${args.gl}`,
          `--timeout=${args.timeout}`,
        ]);
        fs.renameSync(tmpOut, ch.chunkPath);
      }
    }
    chunkFiles.push(ch.chunkPath);
  }
  console.log(`  キャッシュ再利用: ${hits}/${chunks.length} / 再レンダリング: ${rendered}/${chunks.length}`);

  const audioOut = renderAudioCached(data, args);
  const finalOut = path.join(OUT_DIR, isDraft ? "gray-wolf-draft.mp4" : "gray-wolf-final-master.mp4");
  if (!args.dryRun) {
    const listFile = path.join(CACHE_CHUNKS_DIR, `chunks_${mode}.txt`);
    fs.writeFileSync(listFile, chunkFiles.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"), "utf-8");
    const videoConcat = path.join(CACHE_CHUNKS_DIR, `video_concat_${mode}.mp4`);
    console.log(`[CONCAT] 無劣化結合 -> ${path.basename(videoConcat)}`);
    runCmd("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", videoConcat]);
    console.log(`[MUX] 映像＋通し音声 -> ${finalOut}`);
    runCmd("ffmpeg", [
      "-y", "-hide_banner", "-loglevel", "error",
      "-i", videoConcat, "-i", audioOut,
      "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
      "-movflags", "+faststart", "-shortest",
      finalOut,
    ]);
    console.log(`[DONE] ${finalOut}`);
  }
}

function renderRange(data, args) {
  const m = args.range.match(/^(\d+:\d+)-(\d+:\d+)$/);
  if (!m) {
    console.error("Invalid --range format. Use MM:SS-MM:SS (e.g. --range=04:35-04:55)");
    process.exit(1);
  }
  const fps = data.fps || 30;
  const stSec = parseMMSS(m[1]);
  const enSec = parseMMSS(m[2]);
  const startF = Math.max(0, Math.round(stSec * fps));
  const endF = Math.min(data.totalFrames - 1, Math.round(enSec * fps));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tag = args.range.replace(/:/g, "");
  const outMp4 = path.join(OUT_DIR, `range_${tag}.mp4`);
  console.log(`=== ピンポイント区間書き出し (${args.range}, frames=${startF}-${endF}, 音声付き) ===`);
  if (!args.dryRun) {
    runCmd("npx", [
      "remotion", "render", "src/index.ts", COMP_VIDEO, outMp4,
      `--frames=${startF}-${endF}`,
      "--codec=h264",
      "--pixel-format=yuv420p",
      "--crf=20",
      `--concurrency=${args.concurrency}`,
      `--gl=${args.gl}`,
      `--timeout=${args.timeout}`,
    ]);
  }
  console.log(`[DONE] ${outMp4}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const data = JSON.parse(fs.readFileSync(DATA_PATH, "utf-8"));

  if (args.precheck) {
    const errCount = runPrecheck(data, args);
    if (errCount > 0 && !args.mode && !args.range) {
      process.exit(1);
    }
  }
  if (args.range) {
    renderRange(data, args);
  } else if (args.mode === "draft" || args.mode === "final") {
    buildChunks(data, args);
  } else if (!args.precheck) {
    console.log("Usage: node scripts/build_video.mjs [--precheck] [--mode=draft|final] [--range=MM:SS-MM:SS] [--chunk-sec=60] [--concurrency=3] [--gl=angle]");
  }
}

main();
