$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path "studio/out/camouflage_chapters" | Out-Null

$chapters = @(
  @{ name = "ch01"; range = "0-1830" },
  @{ name = "ch02"; range = "1831-4208" },
  @{ name = "ch03"; range = "4209-6870" },
  @{ name = "ch04"; range = "6871-9514" },
  @{ name = "ch05"; range = "9515-11571" },
  @{ name = "ch06"; range = "11572-13380" },
  @{ name = "ch07"; range = "13381-14785" },
  @{ name = "ch08"; range = "14786-16293" }
)

$concatLines = @()
foreach ($ch in $chapters) {
  $outRel = "out/camouflage_chapters/camouflage_$($ch.name).mp4"
  $outFull = "studio/$outRel"
  if (Test-Path $outFull) {
    Write-Host "[SKIP] $outFull already exists"
  } else {
    Write-Host "[RENDER] $($ch.name) (frames $($ch.range))..."
    Push-Location studio
    try {
      npx remotion render src/index.ts Camouflage-Full-Documentary $outRel --frames=$($ch.range) --gl=angle --concurrency=1
      if ($LASTEXITCODE -ne 0) { throw "Render failed for $($ch.name)" }
    } finally {
      Pop-Location
    }
  }
  $concatLines += "file 'camouflage_chapters/camouflage_$($ch.name).mp4'"
}

$concatFile = "studio/out/concat_camouflage.txt"
Set-Content -Path $concatFile -Value $concatLines -Encoding ASCII

Write-Host "[CONCAT + LOUDNORM] Building studio/out/camouflage-final-master.mp4 ..."
ffmpeg -y -f concat -safe 0 -i $concatFile -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart studio/out/camouflage-final-master.mp4
if ($LASTEXITCODE -ne 0) { throw "FFmpeg concat failed" }

Write-Host "`nDONE! Master video ready: studio/out/camouflage-final-master.mp4"
