"""ia_get.py SLUG IDENTIFIER FILENAME -- fetch archive.org details page + metadata + one file into new dl/sfx/SLUG/."""
import sys, os, json, subprocess, hashlib, datetime, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(HERE, "fetch.py")
DL = "/tmp/claude-0/s/006553459578/scratchpad/dl/sfx"
slug, ident, fname = sys.argv[1:4]
d = os.path.join(DL, slug)
if os.path.exists(d) and os.listdir(d): sys.exit("refuse: not empty")
os.makedirs(d)
page_url = "https://archive.org/details/" + ident
page = os.path.join(d, "page.html"); meta = os.path.join(d, "metadata.json")
subprocess.run([sys.executable, "-I", F, page_url, page])
subprocess.run([sys.executable, "-I", F, "https://archive.org/metadata/" + ident, meta])
m = json.load(open(meta))
furl = "https://archive.org/download/" + ident + "/" + urllib.parse.quote(fname)
ext = os.path.splitext(fname)[1].lower()
fpath = os.path.join(d, "original" + ext)
rec = {"slug": slug, "source": "Internet Archive", "title": m["metadata"].get("title"), "page_url": page_url, "file_url": furl, "file_name_in_item": fname,
       "license_short": [m["metadata"].get("licenseurl")], "uploader": m["metadata"].get("uploader"), "creator": m["metadata"].get("creator"),
       "page_sha256": hashlib.sha256(open(page, "rb").read()).hexdigest() if os.path.exists(page) else None,
       "retrieved_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
for f in m["files"]:
    if f["name"] == fname: rec["ia_md5"] = f.get("md5"); rec["ia_sha1"] = f.get("sha1"); rec["ia_length"] = f.get("length")
if subprocess.run([sys.executable, "-I", F, furl, fpath]).returncode == 0:
    rec["file"] = fpath; b = open(fpath, "rb").read(); rec["file_sha256"] = hashlib.sha256(b).hexdigest(); rec["file_bytes"] = len(b)
    rec["md5_ok"] = (hashlib.md5(b).hexdigest() == rec.get("ia_md5"))
json.dump(rec, open(os.path.join(d, "_record.json"), "w"), indent=1, ensure_ascii=False)
print(json.dumps({k: rec.get(k) for k in ("slug", "license_short", "file_bytes", "md5_ok")}))
