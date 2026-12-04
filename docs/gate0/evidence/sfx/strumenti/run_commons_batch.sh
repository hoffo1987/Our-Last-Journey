#!/bin/bash
T=/tmp/claude-0/s/006553459578/scratchpad/tools/sfx
while IFS='|' read -r slug title; do
  [ -z "$slug" ] && continue
  if [ -f /tmp/claude-0/s/006553459578/scratchpad/dl/sfx/$slug/_record.json ] && grep -q file_sha256 /tmp/claude-0/s/006553459578/scratchpad/dl/sfx/$slug/_record.json; then echo "skip $slug"; continue; fi
  if [ -f /tmp/claude-0/s/006553459578/scratchpad/dl/sfx/$slug/page.html ]; then python3 -I $T/commons_get.py "$slug" "$title" --resume; else python3 -I $T/commons_get.py "$slug" "$title"; fi
done < $T/commons_batch.txt
echo BATCH_DONE
