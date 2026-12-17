$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path "studio/out/deepsea_chapters" | Out-Null

$chapters = @(
  @{ name = "ch01"; range = "0-1747" },
  @{ name = "ch02"; range = "1748-3967" },
  @{ name = "ch03"; range = "3968-6903" },
  @{ name = "ch04"; range = "6904-8571" },
  @{ name = "ch05"; range = "8572-11102" },
  @{ name = "ch06"; range = "11103-13380" },
  @{ name = "ch07"; range = "13381-14951" }
)

$concatLines = @()
foreach ($ch in $chapters) {
  $outRel = "out/deepsea_chapters/deepsea_$($ch.name).mp4"
  $outFull = "studio/$outRel"
  if (Test-Path $outFull) {
    Write-Host "[SKIP] $outFull already exists"
  } else {
    Write-Host "[RENDER] $($ch.name) (frames $($ch.range))..."
    Push-Location studio
    try {
      npx remotion render src/index.ts Deepsea-Full-Documentary $outRel --frames=$($ch.range) --gl=angle --concurrency=1
      if ($LASTEXITCODE -ne 0) { throw "Render failed for $($ch.name)" }
    } finally {
      Pop-Location
    }
  }
  $concatLines += "file 'deepsea_chapters/deepsea_$($ch.name).mp4'"
}

$concatFile = "studio/out/concat_deepsea.txt"
Set-Content -Path $concatFile -Value $concatLines -Encoding ASCII

Write-Host "[CONCAT + LOUDNORM] Building studio/out/deepsea-final-master.mp4 ..."
ffmpeg -y -f concat -safe 0 -i $concatFile -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart studio/out/deepsea-final-master.mp4
if ($LASTEXITCODE -ne 0) { throw "FFmpeg concat failed" }

Write-Host "`nDONE! Master video ready: studio/out/deepsea-final-master.mp4"
