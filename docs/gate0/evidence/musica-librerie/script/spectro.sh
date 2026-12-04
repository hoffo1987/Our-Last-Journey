#!/bin/bash
# spettrogramma PNG con showspectrumpic (scala freq. log, SENZA start/stop: l'opzione di zoom in ffmpeg
# introduce una riga orizzontale spuria ~1,6 kHz, verificato con rumore rosa)
in="$1"; out="$2"
ffmpeg -hide_banner -v error -y -i "$in" -lavfi "showspectrumpic=s=1000x360:mode=combined:color=intensity:scale=log:fscale=log:legend=1" -frames:v 1 "$out" && convert "$out" -colors 128 -strip "$out"
