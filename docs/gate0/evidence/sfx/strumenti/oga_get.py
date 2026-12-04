"""oga_get.py SLUG OGA_CONTENT_SLUG FILE_URL -- fetch OGA page + file into new dl/sfx/SLUG/; archives listed & safely extracted to x/."""
import sys, os, re, json, html, subprocess, hashlib, datetime, urllib.parse, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(HERE, "fetch.py")
DL = "/tmp/claude-0/s/006553459578/scratchpad/dl/sfx"
slug, cslug, furl = sys.argv[1:4]
d = os.path.join(DL, slug)
if os.path.exists(d) and os.listdir(d): sys.exit("refuse: not empty")
os.makedirs(d)
page_url = "https://opengameart.org/content/" + cslug
page = os.path.join(d, "page.html")
if subprocess.run([sys.executable, "-I", F, page_url, page]).returncode: sys.exit("page failed")
t = open(page, encoding="utf-8", errors="replace").read()
lics = re.findall(r"<div class=.license-name.>([^<]*)</div>", t)
au = re.search(r'field-name-author-submitter.*?<a href="/users/[^"]*">([^<]*)</a>', t, re.S)
if furl not in html.unescape(t): print("WARNING: file url not found on page")
name = urllib.parse.unquote(os.path.basename(urllib.parse.urlparse(furl).path))
fpath = os.path.join(d, "original_" + re.sub(r"[^A-Za-z0-9._-]", "_", name))
rec = {"slug": slug, "source": "OpenGameArt", "title": cslug, "page_url": page_url, "file_url": furl,
       "page_sha256": hashlib.sha256(open(page, "rb").read()).hexdigest(),
       "retrieved_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
       "license_short": lics, "author": au.group(1) if au else None}
if subprocess.run([sys.executable, "-I", F, furl, fpath]).returncode == 0:
    rec["file"] = fpath; rec["file_sha256"] = hashlib.sha256(open(fpath, "rb").read()).hexdigest(); rec["file_bytes"] = os.path.getsize(fpath)
    low = fpath.lower()
    if low.endswith(".zip") or low.endswith(".7z"):
        if low.endswith(".zip"):
            names = zipfile.ZipFile(fpath).namelist()
        else:
            out = subprocess.run(["7z", "l", "-slt", "-ba", fpath], capture_output=True, text=True).stdout
            names = re.findall(r"^Path = (.*)$", out, re.M)
        rec["archive_listing"] = names
        bad = [n for n in names if n.startswith("/") or n.startswith("\\") or ".." in n.replace("\\", "/").split("/") or re.match(r"^[A-Za-z]:", n)]
        if bad: rec["archive_refused"] = bad; print("REFUSED archive paths:", bad)
        else:
            x = os.path.join(d, "x"); os.makedirs(x)
            if low.endswith(".zip"):
                with zipfile.ZipFile(fpath) as z:
                    for n in names:
                        if n.endswith("/"): continue
                        tgt = os.path.realpath(os.path.join(x, n))
                        assert tgt.startswith(os.path.realpath(x) + os.sep)
                        os.makedirs(os.path.dirname(tgt), exist_ok=True)
                        with z.open(n) as src, open(tgt, "wb") as dst: dst.write(src.read())
            else:
                subprocess.run(["7z", "x", "-y", "-snl-", "-o" + x, fpath], capture_output=True)
            for root, _, fs in os.walk(x):
                for f in fs:
                    p = os.path.join(root, f)
                    if os.path.islink(p): os.unlink(p)
            rec["extracted_to"] = x
json.dump(rec, open(os.path.join(d, "_record.json"), "w"), indent=1, ensure_ascii=False)
print(json.dumps({k: rec.get(k) for k in ("slug", "license_short", "author", "file_bytes")}, ensure_ascii=False), "files:", len(rec.get("archive_listing", [])))
