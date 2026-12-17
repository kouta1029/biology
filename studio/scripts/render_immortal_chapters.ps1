$ErrorActionPreference = "Stop"

$studioDir = Split-Path -Parent $PSScriptRoot
Set-Location $studioDir

$chDir = Join-Path $studioDir "out\immortal_chapters"
New-Item -ItemType Directory -Force -Path $chDir | Out-Null

$chapters = @(
  @{ name = "ch01"; range = "0-4328";      conc = 2 },
  @{ name = "ch02"; range = "4329-9872";   conc = 1 },
  @{ name = "ch03"; range = "9873-15860";  conc = 2 },
  @{ name = "ch04"; range = "15861-22784"; conc = 2 },
  @{ name = "ch05"; range = "22785-29030"; conc = 1 },
  @{ name = "ch06"; range = "29031-36861"; conc = 2 },
  @{ name = "ch07"; range = "36862-44508"; conc = 1 },
  @{ name = "ch08"; range = "44509-51433"; conc = 1 },
  @{ name = "ch09"; range = "51434-58949"; conc = 2 },
  @{ name = "ch10"; range = "58950-63728"; conc = 1 }
)

foreach ($ch in $chapters) {
  $outFile = Join-Path $chDir "$($ch.name).mp4"
  if ((Test-Path $outFile) -and ((Get-Item $outFile).Length -gt 1048576)) {
    Write-Host "[SKIP] $($ch.name) already exists ($(([math]::Round((Get-Item $outFile).Length / 1MB, 1))) MB)"
    continue
  }
  Write-Host "[RENDER] $($ch.name) frames=$($ch.range) concurrency=$($ch.conc) ..."
  npx remotion render src/index.ts Immortal-Full-Documentary $outFile `
    --frames=$($ch.range) `
    --concurrency=$($ch.conc) `
    --gl=angle `
    --crf=22 `
    --pixel-format=yuv420p `
    --log=error
  if ($LASTEXITCODE -ne 0) {
    throw "Remotion render failed on $($ch.name) (exit=$LASTEXITCODE)"
  }
  Write-Host "[DONE] $($ch.name) ($(([math]::Round((Get-Item $outFile).Length / 1MB, 1))) MB)"
}

# Build concat list
$concatTxt = Join-Path $chDir "concat_list.txt"
$lines = $chapters | ForEach-Object {
  $p = (Join-Path $chDir "$($_.name).mp4") -replace "\\", "/"
  "file '$p'"
}
[System.IO.File]::WriteAllLines($concatTxt, $lines, [System.Text.UTF8Encoding]::new($false))

$rawConcat = Join-Path $studioDir "out\immortal-raw-concat.mp4"
$finalMaster = Join-Path $studioDir "out\immortal-final-master.mp4"

Write-Host "[CONCAT] Merging 10 chapters..."
ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i $concatTxt -c copy $rawConcat
if ($LASTEXITCODE -ne 0) { throw "FFmpeg concat failed" }

Write-Host "[LOUDNORM] Normalizing audio to -14.5 LUFS / -1.5 dBFS TP..."
ffmpeg -y -hide_banner -loglevel error -i $rawConcat `
  -c:v copy `
  -af "loudnorm=I=-14.5:TP=-1.5:LRA=11" `
  -c:a aac -b:a 192k -ar 48000 `
  -movflags +faststart `
  $finalMaster
if ($LASTEXITCODE -ne 0) { throw "FFmpeg loudnorm failed" }

Remove-Item -Force -ErrorAction SilentlyContinue $rawConcat
$sizeMB = [math]::Round((Get-Item $finalMaster).Length / 1MB, 1)
Write-Host "[ALL DONE] $finalMaster ($sizeMB MB)"
