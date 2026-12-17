$ErrorActionPreference = "Stop"

$studioDir = Split-Path -Parent $PSScriptRoot
Set-Location $studioDir

# v2: chapter ranges are computed from the timeline (no hard-coded frame numbers)
$timelinePath = Join-Path $studioDir "src\data\deepseaTierTimeline.json"
$tl = Get-Content -Raw -Encoding UTF8 $timelinePath | ConvertFrom-Json
if ($tl.provisional) {
  throw "deepseaTierTimeline.json is PROVISIONAL (estimate_timeline.py). Run generate_audio_v2.py first."
}
$total = [int]$tl.total_frames
Write-Host "[TIMELINE] total_frames=$total ($([math]::Round($total / 30.0, 1)) s)"

# Output folder is keyed by total frames so stale v1 chapter files are never reused by the SKIP logic
$chDir = Join-Path $studioDir "out\deepsea_tier_v2_chapters_$total"
New-Item -ItemType Directory -Force -Path $chDir | Out-Null

$chunk = 3000
$chapters = @()
$i = 1
for ($start = 0; $start -lt $total; $start += $chunk) {
  $end = [math]::Min($start + $chunk - 1, $total - 1)
  $chapters += @{ name = ("ch{0:D2}" -f $i); range = "$start-$end"; conc = 2 }
  $i++
}

foreach ($ch in $chapters) {
  $outFile = Join-Path $chDir "$($ch.name).mp4"
  if ((Test-Path $outFile) -and ((Get-Item $outFile).Length -gt 524288)) {
    Write-Host "[SKIP] $($ch.name) already exists ($(([math]::Round((Get-Item $outFile).Length / 1MB, 1))) MB)"
    continue
  }
  Write-Host "[RENDER] $($ch.name) frames=$($ch.range) concurrency=$($ch.conc) ..."
  $ok = $false
  for ($attempt = 1; $attempt -le 2; $attempt++) {
    npx remotion render src/index.ts DeepseaTier-Full-Documentary $outFile `
      --frames=$($ch.range) `
      --concurrency=$($ch.conc) `
      --timeout=90000 `
      --gl=angle `
      --crf=22 `
      --pixel-format=yuv420p `
      --log=error
    if ($LASTEXITCODE -eq 0) { $ok = $true; break }
    Write-Host "[RETRY] $($ch.name) attempt $attempt failed (exit=$LASTEXITCODE), retrying..."
    Start-Sleep -Seconds 3
  }
  if (-not $ok) {
    throw "Remotion render failed on $($ch.name)"
  }
  Write-Host "[DONE] $($ch.name) ($(([math]::Round((Get-Item $outFile).Length / 1MB, 1))) MB)"
}

# Concat all chapters
$concatTxt = Join-Path $chDir "concat_list.txt"
$lines = $chapters | ForEach-Object {
  $p = (Join-Path $chDir "$($_.name).mp4") -replace "\\", "/"
  "file '$p'"
}
[System.IO.File]::WriteAllLines($concatTxt, $lines, [System.Text.UTF8Encoding]::new($false))

$rawConcat = Join-Path $studioDir "out\deepsea-tier-raw-concat.mp4"
$finalMaster = Join-Path $studioDir "out\deepsea-tier-final-master.mp4"

Write-Host "[CONCAT] Merging $($chapters.Count) chapters..."
ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i $concatTxt -c copy $rawConcat
if ($LASTEXITCODE -ne 0) { throw "FFmpeg concat failed" }

Write-Host "[LOUDNORM] Normalizing FULL audio to -14.5 LUFS / -1.5 dBFS TP..."
ffmpeg -y -hide_banner -loglevel error -i $rawConcat `
  -c:v copy `
  -af "loudnorm=I=-14.5:TP=-1.5:LRA=11,alimiter=level=disabled:limit=0.72:attack=1:release=50" `
  -c:a aac -b:a 192k -ar 48000 `
  -movflags +faststart `
  $finalMaster
if ($LASTEXITCODE -ne 0) { throw "FFmpeg loudnorm failed on full" }
Remove-Item -Force -ErrorAction SilentlyContinue $rawConcat

# Render 43.4s Vertical Shorts (1080x1920) if not already rendered
$rawShort = Join-Path $studioDir "out\deepsea-tier-shorts-raw.mp4"
$finalShort = Join-Path $studioDir "out\deepsea-tier-shorts.mp4"
if ((Test-Path $finalShort) -and ((Get-Item $finalShort).Length -gt 1048576)) {
  Write-Host "[SKIP SHORTS] $finalShort already exists"
} else {
  Write-Host "[RENDER SHORTS] DeepseaTier-Shorts (1080x1920, 43.4s)..."
  npx remotion render src/index.ts DeepseaTier-Shorts $rawShort `
    --concurrency=2 `
    --timeout=90000 `
    --gl=angle `
    --crf=21 `
    --pixel-format=yuv420p `
    --log=error
  if ($LASTEXITCODE -ne 0) { throw "Remotion render failed on Shorts" }

  Write-Host "[LOUDNORM] Normalizing SHORTS audio to -14.5 LUFS / -1.5 dBFS TP..."
  ffmpeg -y -hide_banner -loglevel error -i $rawShort `
    -c:v copy `
    -af "loudnorm=I=-14.5:TP=-1.5:LRA=11,alimiter=level=disabled:limit=0.72:attack=1:release=50" `
    -c:a aac -b:a 192k -ar 48000 `
    -movflags +faststart `
    $finalShort
  if ($LASTEXITCODE -ne 0) { throw "FFmpeg loudnorm failed on shorts" }
  Remove-Item -Force -ErrorAction SilentlyContinue $rawShort
}

$fullMB = [math]::Round((Get-Item $finalMaster).Length / 1MB, 1)
$shortMB = [math]::Round((Get-Item $finalShort).Length / 1MB, 1)
Write-Host "[ALL DONE] FULL: $finalMaster ($fullMB MB) | SHORTS: $finalShort ($shortMB MB)"
