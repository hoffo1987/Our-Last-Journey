"""commons_get.py SLUG "File:Title" -- fetch Commons file page (HTML) + original file into dl/sfx/SLUG/ (must be new/empty).
Writes dl/sfx/SLUG/_record.json"""
import sys, os, re, json, html, subprocess, hashlib, datetime, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(HERE, "fetch.py")
DL = "/tmp/claude-0/s/006553459578/scratchpad/dl/sfx"
slug, title = sys.argv[1], sys.argv[2]
d = os.path.join(DL, slug)
RESUME = os.path.exists(os.path.join(d, "page.html")) and len(sys.argv) > 3 and sys.argv[3] == "--resume"
if os.path.exists(d) and os.listdir(d) and not RESUME: sys.exit("refuse: %s not empty" % d)
os.makedirs(d, exist_ok=True)
page_url = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe=":/()',")
page = os.path.join(d, "page.html")
if not RESUME and subprocess.run([sys.executable, "-I", F, page_url, page]).returncode: sys.exit("page fetch failed")
t = open(page, encoding="utf-8", errors="replace").read()
m = re.search(r'<a href="(https://upload\.wikimedia\.org/wikipedia/commons/[0-9a-f]/[0-9a-f]{2}/[^"]+)"[^>]*class="internal"', t) or \
    re.search(r'class="internal"[^>]*href="(https://upload\.wikimedia\.org/wikipedia/commons/[0-9a-f]/[0-9a-f]{2}/[^"]+)"', t) or \
    re.search(r'href="(https://upload\.wikimedia\.org/wikipedia/commons/[0-9a-f]/[0-9a-f]{2}/[^"]+)"', t)
file_url = html.unescape(m.group(1)).split("?")[0] if m else None
lic_short = sorted(set(html.unescape(x).strip() for x in re.findall(r'class="licensetpl(?:_|&#95;)short"[^>]*>([^<]*)<', t)))
lic_link = sorted(set(html.unescape(x).strip() for x in re.findall(r'class="licensetpl(?:_|&#95;)link"[^>]*>([^<]*)<', t)))
attr = sorted(set(re.sub(r"<[^>]+>", "", html.unescape(x)).strip() for x in re.findall(r'class="licensetpl(?:_|&#95;)attr"[^>]*>(.*?)</span>', t, re.S)))
rec = {"slug": slug, "source": "Wikimedia Commons", "title": title, "page_url": page_url, "file_url": file_url,
       "page_sha256": hashlib.sha256(open(page, "rb").read()).hexdigest(),
       "retrieved_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
       "license_short": lic_short, "license_link": lic_link, "license_attr": attr}
if file_url:
    ext = os.path.splitext(urllib.parse.unquote(urllib.parse.urlparse(file_url).path))[1].lower()
    fpath = os.path.join(d, "original" + ext)
    if subprocess.run([sys.executable, "-I", F, file_url, fpath]).returncode == 0:
        rec["file"] = fpath; rec["file_sha256"] = hashlib.sha256(open(fpath, "rb").read()).hexdigest(); rec["file_bytes"] = os.path.getsize(fpath)
json.dump(rec, open(os.path.join(d, "_record.json"), "w"), indent=1, ensure_ascii=False)
print(json.dumps({k: rec.get(k) for k in ("slug", "file_url", "license_short", "file_bytes")}, ensure_ascii=False))
