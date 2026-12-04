#!/usr/bin/env bash
# usage: wayback.sh <url>  -> appends JSON line to wayback.jsonl
U="$1"
UA="SolarisFracta-research/0.1 (game design research; generic client)"
ENC=$(python3 -I -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe=""))' "$U")
R=$(curl -sS --max-time 60 -A "$UA" -w '\n%{http_code}' "https://archive.org/wayback/available?url=$ENC")
CODE=$(echo "$R" | tail -1); BODY=$(echo "$R" | sed '$d')
python3 -I -c 'import sys,json
u,code,body=sys.argv[1],sys.argv[2],sys.argv[3]
try:
  j=json.loads(body); s=j.get("archived_snapshots",{}).get("closest")
except Exception as e:
  s=None; j=None
print(json.dumps({"url":u,"api_http":code,"snapshot":s["url"] if s else None,"timestamp":s["timestamp"] if s else None,"status":s.get("status") if s else None}))' "$U" "$CODE" "$BODY" >> /tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani/wayback.jsonl
tail -1 /tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani/wayback.jsonl
