$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path "studio/out/parasite_chapters" | Out-Null

$chapters = @(
  @{ name = "ch01"; range = "0-2115" },
  @{ name = "ch02"; range = "2116-4532" },
  @{ name = "ch03"; range = "4533-7146" },
  @{ name = "ch04"; range = "7147-9293" },
  @{ name = "ch05"; range = "9294-10668" },
  @{ name = "ch06"; range = "10669-12963" },
  @{ name = "ch07"; range = "12964-14802" },
  @{ name = "ch08"; range = "14803-16328" }
)

$concatLines = @()
foreach ($ch in $chapters) {
  $outRel = "out/parasite_chapters/parasite_$($ch.name).mp4"
  $outFull = "studio/$outRel"
  if (Test-Path $outFull) {
    Write-Host "[SKIP] $outFull already exists"
  } else {
    Write-Host "[RENDER] $($ch.name) (frames $($ch.range))..."
    Push-Location studio
    try {
      npx remotion render src/index.ts Parasite-Full-Documentary $outRel --frames=$($ch.range) --gl=angle --concurrency=1
      if ($LASTEXITCODE -ne 0) { throw "Render failed for $($ch.name)" }
    } finally {
      Pop-Location
    }
  }
  $concatLines += "file 'parasite_chapters/parasite_$($ch.name).mp4'"
}

$concatFile = "studio/out/concat_parasite.txt"
Set-Content -Path $concatFile -Value $concatLines -Encoding ASCII

Write-Host "[CONCAT + LOUDNORM] Building studio/out/parasite-final-master.mp4 ..."
ffmpeg -y -f concat -safe 0 -i $concatFile -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart studio/out/parasite-final-master.mp4
if ($LASTEXITCODE -ne 0) { throw "FFmpeg concat failed" }

Write-Host "`nDONE! Master video ready: studio/out/parasite-final-master.mp4"
