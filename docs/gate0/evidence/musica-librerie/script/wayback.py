"""Interroga https://archive.org/wayback/available?url=<url> per ogni URL; stampa JSON {url: snapshot|null}."""
import sys, json, time, urllib.parse, urllib.request, ssl
UA = 'SolarisFracta-research/0.1 (game design research; generic client)'
out = {}
for u in sys.argv[1:]:
    q = 'https://archive.org/wayback/available?url=' + urllib.parse.quote(u, safe='')
    req = urllib.request.Request(q, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            d = json.load(r)
        snap = d.get('archived_snapshots', {}).get('closest')
        out[u] = {'url': snap['url'], 'timestamp': snap['timestamp'], 'status': snap.get('status')} if snap else None
    except Exception as e:
        out[u] = {'error': str(e)[:200]}
    time.sleep(2)
print(json.dumps(out, indent=1))
