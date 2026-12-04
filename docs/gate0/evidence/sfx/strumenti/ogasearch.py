"""ogasearch.py OUTDIR kw... -- OGA advanced search (sound effects), print node titles + license labels."""
import sys, os, re, subprocess, html, urllib.parse
outdir = sys.argv[1]; F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch.py")
for kw in sys.argv[2:]:
    url = "https://opengameart.org/art-search-advanced?" + urllib.parse.urlencode([("keys", kw), ("field_art_type_tid[]", "13"), ("sort_by", "count"), ("sort_order", "DESC"), ("items_per_page", "48")])
    out = os.path.join(outdir, "oga_" + re.sub(r"[^a-z0-9]+", "_", kw.lower()) + ".html")
    subprocess.run([sys.executable, "-I", F, url, out], stdout=subprocess.DEVNULL)
    if not os.path.exists(out): print("## FAIL", kw); continue
    t = open(out, encoding="utf-8", errors="replace").read()
    items = re.findall(r'<a href="(/content/[^"]+)">([^<]+)</a>', t)
    seen = []
    for u, ti in items:
        if u not in [s[0] for s in seen]: seen.append((u, html.unescape(ti)))
    print("##", kw, len(seen))
    for u, ti in seen[:25]: print("  ", u, "|", ti)
