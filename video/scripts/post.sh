#!/bin/sh
# Make the 720p copy, extract check frames, and print ffprobe facts. Run inside the igor-video image.
set -e
cd /work
ffmpeg -y -loglevel error -i out/igor-demo-1080p.mp4 -vf scale=1280:720 -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart out/igor-demo-720p.mp4
for t in 3 12 39.33 87.33 99.67 108.67 114 124 130 137.33 148; do
  ffmpeg -y -loglevel error -ss "$t" -i out/igor-demo-1080p.mp4 -frames:v 1 "out/stills/t$t.png"
done
for f in out/igor-demo-1080p.mp4 out/igor-demo-720p.mp4; do
  echo "$f"
  ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames -of compact "$f"
done
# Decode the whole file once to prove it plays end to end.
ffmpeg -v error -i out/igor-demo-1080p.mp4 -f null - && echo "decode ok"
