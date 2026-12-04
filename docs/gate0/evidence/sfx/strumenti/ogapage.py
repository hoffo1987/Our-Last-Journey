"""ogapage.py OUTDIR slug... -- fetch OGA content pages, print license(s), author, file links."""
import sys, os, re, subprocess, html
outdir = sys.argv[1]; F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch.py")
for slug in sys.argv[2:]:
    url = "https://opengameart.org/content/" + slug
    out = os.path.join(outdir, "oga_page_" + slug + ".html")
    subprocess.run([sys.executable, "-I", F, url, out], stdout=subprocess.DEVNULL)
    if not os.path.exists(out): print("##", slug, "FAIL"); continue
    t = open(out, encoding="utf-8", errors="replace").read()
    lic = re.search(r'field-name-field-art-licenses(.*?)</div>\s*</div>\s*</div>', t, re.S)
    lics = re.findall(r"<div class=.license-name.>([^<]*)</div>", t) or re.findall(r'title="([^"]*CC[^"]*)"', lic.group(1) if lic else "")
    au = re.search(r'field-name-author-submitter.*?<a href="/users/[^"]*">([^<]*)</a>', t, re.S)
    files = re.findall(r'href="(https://opengameart.org/sites/default/files/[^"]+)"', t)
    date = re.search(r'field-name-post-date.*?<div class="field-item even">([^<]*)<', t, re.S)
    print("##", slug, "| LIC:", sorted(set(lics)), "| AUTH:", au.group(1) if au else "?", "| DATE:", date.group(1).strip() if date else "?")
    for f in sorted(set(files)): print("     ", f)
