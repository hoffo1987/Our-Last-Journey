#!/usr/bin/env bash
# usage: spectro.sh <audio> <label> <outpng>
IN="$1"; LABEL="$2"; OUT="$3"
TMP=$(mktemp -d /tmp/claude-0/s/006553459578/scratchpad/work/sp.XXXX)
ffmpeg -nostdin -hide_banner -loglevel error -i "$IN" -lavfi "showspectrumpic=s=900x220:legend=0:scale=log:fscale=lin:color=magma:mode=combined:drange=90" -frames:v 1 "$TMP/s.png"
ffmpeg -nostdin -hide_banner -loglevel error -i "$IN" -lavfi "aformat=channel_layouts=mono,showwavespic=s=900x70:colors=0x88ccff:scale=sqrt" -frames:v 1 "$TMP/w.png"
convert "$TMP/w.png" -background black -flatten "$TMP/w2.png"
convert -background '#202020' -fill white -font DejaVu-Sans -pointsize 15 label:"$LABEL" "$TMP/l.png"
convert "$TMP/l.png" "$TMP/w2.png" "$TMP/s.png" -background '#202020' -gravity west -append -depth 8 -colors 128 "$OUT"
rm -rf "$TMP"
