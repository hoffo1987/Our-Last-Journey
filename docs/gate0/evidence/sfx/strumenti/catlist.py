"""catlist.py CATEGORY OUTPREFIX -- paginate a Commons category (HTML view), print file titles."""
import sys, os, re, subprocess, html, urllib.parse
cat, outp = sys.argv[1], sys.argv[2]
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch.py")
url = "https://commons.wikimedia.org/w/index.php?title=" + urllib.parse.quote(cat.replace(" ", "_"))
seen = []; page = 0; nxt = url
while nxt and page < 15:
    out = f"{outp}_{page}.html"
    if subprocess.run([sys.executable, "-I", F, nxt, out]).returncode != 0: break
    t = open(out, encoding="utf-8", errors="replace").read()
    m = t.find('id="mw-category-media"'); seg = t[m:] if m >= 0 else t
    for x in re.findall(r'title="(File:[^"]*)"', seg):
        x = html.unescape(x)
        if x not in seen: seen.append(x)
    subs = re.findall(r'href="/wiki/(Category:[^"#]*)"', t[t.find('id="mw-subcategories"'):m] if t.find('id="mw-subcategories"')>=0 else "")
    for s in sorted(set(subs)): print("SUBCAT\t" + urllib.parse.unquote(s), file=sys.stderr)
    nm = re.search(r'href="([^"]*filefrom=[^"#]*)#mw-category-media"[^>]*>next page', t)
    nxt = ("https://commons.wikimedia.org" + html.unescape(nm.group(1))) if nm else None
    page += 1
for s in seen: print(s)
