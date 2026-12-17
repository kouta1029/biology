#!/usr/bin/env bash
# dl.txt（id<TAB>url）を読み、原本をraw/へ、720p30・無音・yuv420pのプロキシをproxy/へ、
# 24コマのコンタクトシートをthumbs/へ作る。原本とプロキシはgit管理外（Drive保存）。
set -euo pipefail
mkdir -p raw proxy thumbs
while IFS=$'\t' read -r id url; do
  [ -s "raw/$id.mp4" ] || curl -s -A "Mozilla/5.0" --retry 3 -o "raw/$id.mp4" "$url"
  [ -s "proxy/$id.mp4" ] || ffmpeg -loglevel error -y -i "raw/$id.mp4" -an \
    -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p" \
    -c:v libx264 -crf 23 -preset veryfast "proxy/$id.mp4"
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "proxy/$id.mp4")
  iv=$(python3 -c "print(max($d/24,0.5))")
  ffmpeg -loglevel error -y -i "proxy/$id.mp4" \
    -vf "fps=1/$iv,scale=320:-1,drawtext=text='%{pts\:hms}':x=4:y=4:fontsize=18:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x4" \
    -frames:v 1 "thumbs/$id.jpg"
done < dl.txt
