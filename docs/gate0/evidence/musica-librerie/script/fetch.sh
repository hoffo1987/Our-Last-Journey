#!/bin/bash
# usage: fetch.sh <slug> <url> <outname> [extra curl args...]
# Downloads into a NEW empty dir dl/musica-librerie/<slug>/ ; logs status/size/sha256.
set -u
BASE=/tmp/claude-0/s/006553459578/scratchpad
SLUG="$1"; URL="$2"; OUT="$3"; shift 3
D="$BASE/dl/musica-librerie/$SLUG"
if [ -e "$D" ] && [ -n "$(ls -A "$D" 2>/dev/null)" ]; then echo "ERR: $D exists and not empty" >&2; exit 2; fi
mkdir -p "$D"
UA="SolarisFracta-research/0.1 (game design research; generic client)"
CODE=$(curl -sS -L --max-time ${CURL_MAXTIME:-120} -A "$UA" -o "$D/$OUT" -w '%{http_code}' "$@" "$URL")
RC=$?
SIZE=$(stat -c %s "$D/$OUT" 2>/dev/null || echo 0)
SHA=$(sha256sum "$D/$OUT" 2>/dev/null | cut -d' ' -f1)
NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$NOW" "$CODE" "$RC" "$SIZE" "$SHA" "$D/$OUT" "$URL" >> "$BASE/tools/musica-librerie/fetchlog.tsv"
echo "HTTP $CODE rc=$RC size=$SIZE sha256=$SHA -> $D/$OUT"
