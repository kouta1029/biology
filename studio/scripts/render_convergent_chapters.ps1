$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path "studio/out/convergent_chapters" | Out-Null

$chapters = @(
  @{ name = "ch01"; range = "0-3961";     conc = 2 },
  @{ name = "ch02"; range = "3962-12830"; conc = 1 },
  @{ name = "ch03"; range = "12831-21289"; conc = 2 },
  @{ name = "ch04"; range = "21290-30019"; conc = 1 },
  @{ name = "ch05"; range = "30020-39176"; conc = 1 },
  @{ name = "ch06"; range = "39177-47716"; conc = 2 },
  @{ name = "ch07"; range = "47717-56476"; conc = 2 },
  @{ name = "ch08"; range = "56477-64373"; conc = 2 },
  @{ name = "ch09"; range = "64374-72428"; conc = 1 },
  @{ name = "ch10"; range = "72429-78771"; conc = 1 }
)

$concatLines = @()
foreach ($ch in $chapters) {
  $outRel = "out/convergent_chapters/convergent_$($ch.name).mp4"
  $outFull = "studio/$outRel"
  if ((Test-Path $outFull) -and ((Get-Item $outFull).Length -gt 100000)) {
    Write-Host "[SKIP] $outFull already exists"
  } else {
    Write-Host "[RENDER] $($ch.name) (frames $($ch.range), concurrency=$($ch.conc))..."
    Push-Location studio
    try {
      npx remotion render src/index.ts Convergent-Full-Documentary $outRel --frames=$($ch.range) --gl=angle --concurrency=$($ch.conc)
      if ($LASTEXITCODE -ne 0) { throw "Render failed for $($ch.name)" }
    } finally {
      Pop-Location
    }
  }
  $concatLines += "file 'convergent_chapters/convergent_$($ch.name).mp4'"
}

$concatFile = "studio/out/concat_convergent.txt"
Set-Content -Path $concatFile -Value $concatLines -Encoding ASCII

Write-Host "[CONCAT + LOUDNORM] Building studio/out/convergent-final-master.mp4 ..."
ffmpeg -y -f concat -safe 0 -i $concatFile -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart studio/out/convergent-final-master.mp4
if ($LASTEXITCODE -ne 0) { throw "FFmpeg concat failed" }

Write-Host "`nDONE! Master video ready: studio/out/convergent-final-master.mp4"
