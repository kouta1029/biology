$ErrorActionPreference = "Stop"
# ニホンカワウソ回（otter）本番書き出し
# - 映像は章ごとに無音で書き出して -c copy で連結（途中失敗しても再開できる）
# - 音声は全体を1本のWAVで書き出し（連結による音の継ぎ目を避ける）
# - 最後に映像＋音声を結合し、ラウドネスを -14.5 LUFS / TP -1.5 dBFS に正規化

$studioDir = Split-Path -Parent $PSScriptRoot
Set-Location $studioDir
$entry = "src/otter/index.ts"
$comp = "Otter-Full-Documentary"
$chDir = Join-Path $studioDir "out\otter_chapters"
New-Item -ItemType Directory -Force -Path $chDir | Out-Null

$chapters = @(
  @{ name = "ch01"; range = "0-1582" },
  @{ name = "ch02"; range = "1583-3231" },
  @{ name = "ch03"; range = "3232-5675" },
  @{ name = "ch04"; range = "5676-7395" },
  @{ name = "ch05"; range = "7396-10579" },
  @{ name = "ch06"; range = "10580-13465" },
  @{ name = "ch07"; range = "13466-18444" }
)
$conc = if ($env:OTTER_CONC) { $env:OTTER_CONC } else { "3" }

foreach ($ch in $chapters) {
  $outFile = Join-Path $chDir "$($ch.name).mp4"
  if ((Test-Path $outFile) -and ((Get-Item $outFile).Length -gt 1048576)) {
    Write-Host "[SKIP] $($ch.name)"
    continue
  }
  Write-Host "[RENDER] $($ch.name) frames=$($ch.range)"
  npx remotion render $entry $comp $outFile --frames=$($ch.range) --concurrency=$conc --gl=angle --crf=20 --pixel-format=yuv420p --muted --log=error
  if ($LASTEXITCODE -ne 0) { throw "render failed on $($ch.name)" }
}

$audio = Join-Path $chDir "audio_full.wav"
if (-not (Test-Path $audio)) {
  Write-Host "[AUDIO] full mix"
  npx remotion render $entry $comp $audio --codec=wav --log=error
  if ($LASTEXITCODE -ne 0) { throw "audio render failed" }
}

$concatTxt = Join-Path $chDir "concat_list.txt"
$lines = $chapters | ForEach-Object { "file '" + ((Join-Path $chDir "$($_.name).mp4") -replace "\\", "/") + "'" }
[System.IO.File]::WriteAllLines($concatTxt, $lines, [System.Text.UTF8Encoding]::new($false))
$videoOnly = Join-Path $chDir "video_concat.mp4"
ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i $concatTxt -c copy $videoOnly
if ($LASTEXITCODE -ne 0) { throw "concat failed" }

$final = Join-Path $studioDir "out\otter-final-master.mp4"
Write-Host "[MUX+LOUDNORM]"
ffmpeg -y -hide_banner -loglevel error -i $videoOnly -i $audio -map 0:v:0 -map 1:a:0 -c:v copy `
  -af "loudnorm=I=-14.5:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest $final
if ($LASTEXITCODE -ne 0) { throw "mux failed" }
Write-Host "[ALL DONE] $final ($([math]::Round((Get-Item $final).Length / 1MB, 1)) MB)"
