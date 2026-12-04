"""msearch.py OUTDIR "query1" "query2" ... -- Commons Special:MediaSearch (audio), print titles per query."""
import sys, os, re, subprocess, html, urllib.parse
outdir = sys.argv[1]; F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch.py")
for q in sys.argv[2:]:
    url = "https://commons.wikimedia.org/w/index.php?" + urllib.parse.urlencode({"search": q, "title": "Special:MediaSearch", "type": "audio", "limit": "100"})
    out = os.path.join(outdir, "ms_" + re.sub(r"[^a-z0-9]+", "_", q.lower()) + ".html")
    subprocess.run([sys.executable, "-I", F, url, out], stdout=subprocess.DEVNULL)
    if not os.path.exists(out): print("## FAIL", q); continue
    t = open(out, encoding="utf-8", errors="replace").read()
    titles = []
    for x in re.findall(r'title="(File:[^"]*)"', t):
        x = html.unescape(x)
        if x not in titles: titles.append(x)
    print("## " + q + " (" + str(len(titles)) + ")")
    for x in titles: print("  " + x)
