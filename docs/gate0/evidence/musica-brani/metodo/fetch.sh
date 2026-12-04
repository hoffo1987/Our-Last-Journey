#!/usr/bin/env bash
# usage: fetch.sh <url> <slug-subdir> <filename>
# Downloads into a NEW dir under dl/musica-brani/<slug-subdir>/ ; logs to fetchlog.tsv
set -u
URL="$1"; SUB="$2"; NAME="$3"
BASE=/tmp/claude-0/s/006553459578/scratchpad/dl/musica-brani
DIR="$BASE/$SUB"
LOG=/tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani/fetchlog.tsv
mkdir -p "$DIR"
OUT="$DIR/$NAME"
if [ -e "$OUT" ]; then echo "EXISTS $OUT"; exit 3; fi
UA="SolarisFracta-research/0.1 (game design research; generic client)"
CODE=$(curl -sS -L --max-time 300 -A "$UA" -o "$OUT" -w "%{http_code}" "$URL")
RC=$?
SHA=$( [ -f "$OUT" ] && sha256sum "$OUT" | cut -d' ' -f1 || echo none)
SIZE=$( [ -f "$OUT" ] && stat -c %s "$OUT" || echo 0)
DATE=$(date -u +%Y-%m-%dT%H:%M:%SZ)
printf "%s\t%s\t%s\t%s\t%s\t%s\t%s\n" "$DATE" "$CODE" "$RC" "$SIZE" "$SHA" "$URL" "$OUT" >> "$LOG"
echo "$CODE rc=$RC size=$SIZE $OUT"
