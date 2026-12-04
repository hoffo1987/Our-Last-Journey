"""collect_evidence.py -- copy license pages (HTML) + small metadata of every candidate into evidence/sfx/licenze; build candidates.json."""
import os, json, glob, shutil, hashlib
DL = "/tmp/claude-0/s/006553459578/scratchpad/dl/sfx"; EV = "/home/user/Our-Last-Journey/docs/gate0/evidence/sfx"
os.makedirs(EV + "/licenze", exist_ok=True); os.makedirs(EV + "/misure", exist_ok=True)
cands = []
for rf in sorted(glob.glob(DL + "/*/_record.json")):
    r = json.load(open(rf)); d = os.path.dirname(rf); slug = r["slug"]
    src = os.path.join(d, "page.html")
    if not os.path.exists(src): continue
    dst = os.path.join(EV, "licenze", slug + ".html"); shutil.copyfile(src, dst)
    r["evidence_html"] = os.path.relpath(dst, "/home/user/Our-Last-Journey")
    r["evidence_html_sha256"] = hashlib.sha256(open(dst, "rb").read()).hexdigest()
    assert r["evidence_html_sha256"] == r["page_sha256"], slug
    mj = os.path.join(d, "metadata.json")
    if os.path.exists(mj):
        dm = os.path.join(EV, "licenze", slug + ".ia_metadata.json"); shutil.copyfile(mj, dm)
        r["evidence_metadata"] = os.path.relpath(dm, "/home/user/Our-Last-Journey"); r["evidence_metadata_sha256"] = hashlib.sha256(open(dm, "rb").read()).hexdigest()
    cands.append(r)
json.dump(cands, open(EV + "/misure/candidati_record.json", "w"), indent=1, ensure_ascii=False)
print(len(cands), "candidates;", sum(os.path.getsize(os.path.join(EV, "licenze", f)) for f in os.listdir(EV + "/licenze")) / 1e6, "MB in licenze/")
