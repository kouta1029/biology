# 『なぜ「弱者」ほど最強の猛毒を持つのか？』章別・中断復旧対応フル書き出し＆-14 LUFS仕上げスクリプト
# 使い方: powershell -ExecutionPolicy Bypass -File studio/scripts/render_venom_chapters.ps1
$ErrorActionPreference = "Stop"

$chapters = @(
  @{ Name = "ch01"; Range = "0-2315" },
  @{ Name = "ch02"; Range = "2316-4784" },
  @{ Name = "ch03"; Range = "4785-7486" },
  @{ Name = "ch04"; Range = "7487-9505" },
  @{ Name = "ch05"; Range = "9506-11614" },
  @{ Name = "ch06"; Range = "11615-13009" },
  @{ Name = "ch07"; Range = "13010-13999" }
)

New-Item -ItemType Directory -Force -Path "studio/out/chapters" | Out-Null
$concatLines = @()

foreach ($ch in $chapters) {
  $outFile = "studio/out/chapters/venom_$($ch.Name).mp4"
  $concatLines += "file 'chapters/venom_$($ch.Name).mp4'"
  if (Test-Path $outFile) {
    Write-Host "[SKIP] Already exists: $outFile" -ForegroundColor Yellow
    continue
  }
  Write-Host "`n[RENDER] $($ch.Name) (frames $($ch.Range))..." -ForegroundColor Cyan
  Push-Location "studio"
  try {
    npx remotion render src/index.ts Venom-Full-Documentary "out/chapters/venom_$($ch.Name).mp4" --frames=$($ch.Range) --concurrency=1 --gl=angle
    if ($LASTEXITCODE -ne 0) { throw "Remotion render failed for $($ch.Name)" }
  } finally {
    Pop-Location
  }
}

$listPath = "studio/out/concat_venom.txt"
$concatLines | Set-Content -Path $listPath -Encoding Ascii

Write-Host "`n[CONCAT + LOUDNORM -14 LUFS] Building final master MP4..." -ForegroundColor Green
ffmpeg -y -f concat -safe 0 -i $listPath -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart studio/out/venom-final-master.mp4

Write-Host "`nDONE! Master video ready: studio/out/venom-final-master.mp4" -ForegroundColor Green
