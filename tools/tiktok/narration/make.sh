#!/usr/bin/env bash
# ナレーション音声を作る（Open JTalk + MMDAgent の mei 音声）
#   VOICE=/path/to/mei_normal.htsvoice bash tools/tiktok/narration/make.sh
set -euo pipefail
cd "$(dirname "$0")"
VOICE=${VOICE:?mei_normal.htsvoice のパスを VOICE に指定してください}
DIC=/var/lib/mecab/dic/open-jtalk/naist-jdic
while IFS=$'\t' read -r id text; do
  [ -z "$id" ] && continue
  echo "$text" | open_jtalk -x "$DIC" -m "$VOICE" -r 0.95 -fm 1 -jf 0.6 -ow "$id.raw.wav"
  # 少しだけ聞きやすく整える
  ffmpeg -nostdin -y -loglevel error -i "$id.raw.wav" -af "highpass=f=80,loudnorm=I=-16:TP=-1.5" -ar 44100 -ac 1 "$id.wav"
  rm "$id.raw.wav"
  printf "%s %s\n" "$id" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$id.wav")"
done < script.txt
