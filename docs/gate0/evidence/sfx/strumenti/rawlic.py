"""rawlic.py OUTDIR TITLE... -- fetch Commons wikitext (action=raw), print license templates/author/source."""
import sys, os, re, subprocess, urllib.parse
outdir = sys.argv[1]; F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch.py")
LIC = re.compile(r"\{\{\s*(cc[-_ ]?[^|}]*|self\|[^}]*|pd[^|}]*|public domain[^|}]*|GFDL[^|}]*|LicenseReview[^}]*|Freesound[^}]*|Flickr[^}]*|FAL[^}]*|GPL[^}]*|Copyrighted free use[^}]*|Attribution[^}]*|YouTube[^}]*|LGPL[^}]*)", re.I)
for t in sys.argv[2:]:
    t = t if t.startswith("File:") else "File:" + t
    url = "https://commons.wikimedia.org/w/index.php?title=" + urllib.parse.quote(t.replace(" ", "_")) + "&action=raw"
    out = os.path.join(outdir, "raw_" + re.sub(r"[^A-Za-z0-9]+", "_", t[5:])[:80] + ".txt")
    r = subprocess.run([sys.executable, "-I", F, url, out], capture_output=True, text=True)
    if r.returncode: print("##", t, "FAIL", r.stderr.strip()[:100]); continue
    w = open(out, encoding="utf-8", errors="replace").read()
    lic = sorted(set(m.strip()[:60] for m in LIC.findall(w)))
    au = re.search(r"\|\s*author\s*=\s*([^\n]*)", w, re.I); so = re.search(r"\|\s*source\s*=\s*([^\n]*)", w, re.I)
    de = re.search(r"\|\s*description\s*=\s*([^\n]*)", w, re.I)
    print("##", t); print("   LIC:", lic); print("   AUTH:", (au.group(1) if au else "")[:120]); print("   SRC:", (so.group(1) if so else "")[:140]); print("   DESC:", (de.group(1) if de else "")[:160])
