"""wayback.py OUTJSON URL... -- query archive.org/wayback/available for each URL (closest snapshot), polite."""
import sys, os, json, subprocess, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(HERE, "fetch.py")
out = sys.argv[1]; res = json.load(open(out)) if os.path.exists(out) else {}
tmpd = "/tmp/claude-0/s/006553459578/scratchpad/dl/sfx/_wayback"; os.makedirs(tmpd, exist_ok=True)
for i, u in enumerate(sys.argv[2:]):
    if u in res and res[u].get("api_status") == 200: continue
    api = "https://archive.org/wayback/available?url=" + urllib.parse.quote(u, safe="")
    tf = os.path.join(tmpd, "wb_%d_%d.json" % (len(res), i))
    rc = subprocess.run([sys.executable, "-I", F, api, tf], capture_output=True).returncode
    snap = None; ts = None
    if rc == 0:
        try:
            d = json.load(open(tf)); c = d.get("archived_snapshots", {}).get("closest")
            if c and c.get("available"): snap = c.get("url"); ts = c.get("timestamp")
        except Exception: pass
    res[u] = {"api_url": api, "api_status": 200 if rc == 0 else "fail", "closest": snap, "timestamp": ts}
    print(u[:90], "->", snap)
json.dump(res, open(out, "w"), indent=1)
