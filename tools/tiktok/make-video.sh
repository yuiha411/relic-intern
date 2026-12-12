#!/usr/bin/env bash
# スライド画像を TikTok 用の縦長動画（1080x1920, 30fps, MP4）にする
#   bash tools/tiktok/make-video.sh university   → docs/tiktok-university/video.mp4
#   bash tools/tiktok/make-video.sh students     → docs/tiktok/video.mp4
set -euo pipefail
cd "$(dirname "$0")/../.."
SET="${1:-university}"
case "$SET" in
  university) DIR=docs/tiktok-university; DURS=(3.5 4.5 4 4.5 4.5 4 4) ;;
  students)   DIR=docs/tiktok;            DURS=(3.5 4 4 4 4 4 4 4 3.5) ;;
  *) echo "unknown set: $SET" >&2; exit 1 ;;
esac
FPS=30
XF=0.4   # 切り替えの長さ（秒）
TRANS=(slideleft slideup slideleft slideup slideleft slideup slideleft slideup)

inputs=(); filters=""
i=0
for f in "$DIR"/slide-*.png; do
  d=${DURS[$i]}
  frames=$(awk "BEGIN{print int($d*$FPS)}")
  inputs+=(-i "$f")
  # ゆっくりズーム（1.00 → 1.04）
  filters+="[$i:v]scale=2160:3840,zoompan=z='1+0.04*on/$frames':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=$frames:s=1080x1920:fps=$FPS,setsar=1,format=yuv420p[v$i];"
  i=$((i+1))
done
n=$i

# スライドをつなぐ
prev="v0"; offset=0
for ((k=1; k<n; k++)); do
  offset=$(awk "BEGIN{print $offset + ${DURS[$((k-1))]} - $XF}")
  out="x$k"; [ $k -eq $((n-1)) ] && out="vout"
  filters+="[$prev][v$k]xfade=transition=${TRANS[$((k-1))]}:duration=$XF:offset=$offset[$out];"
  prev=$out
done
[ $n -eq 1 ] && filters+="[v0]null[vout];"

ffmpeg -y -loglevel error "${inputs[@]}" \
  -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=44100 \
  -filter_complex "${filters%;}" -map "[vout]" -map "$n:a" -shortest \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r $FPS \
  -c:a aac -b:a 128k -movflags +faststart "$DIR/video.mp4"
echo "saved: $DIR/video.mp4"
