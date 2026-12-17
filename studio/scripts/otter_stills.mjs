// ニホンカワウソ回：代表フレームの静止画を一括出力（バンドル1回）
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";

const frames = process.argv.slice(2).map(Number);
const entry = path.resolve("src/otter/index.ts");
const outDir = path.resolve("out/otter_check");
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: entry });
const comp = await selectComposition({ serveUrl, id: process.env.COMP ?? "Otter-Full-Documentary", chromiumOptions: { gl: "angle" } });
for (const f of frames) {
  const output = path.join(outDir, `${comp.id}_${String(f).padStart(5, "0")}.jpg`);
  await renderStill({ serveUrl, composition: comp, frame: f, output, imageFormat: "jpeg", jpegQuality: 80, scale: Number(process.env.SCALE ?? 0.5), chromiumOptions: { gl: "angle" } });
  console.log("ok", f);
}
