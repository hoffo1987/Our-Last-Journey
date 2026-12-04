"""collect_evidence2.py -- (1) copia pagine licenza di tutti i candidati scaricati, (2) pagine Commons senza file (429),
(3) wikitext action=raw dei candidati Commons identificati, (4) license.txt del pacchetto passi; scrive misure/prove_licenza.json."""
import os, json, glob, shutil, hashlib, csv
SP = "/tmp/claude-0/s/006553459578/scratchpad"; DL = SP + "/dl/sfx"; EV = "/home/user/Our-Last-Journey/docs/gate0/evidence/sfx"
REPO = "/home/user/Our-Last-Journey"
def sha(p): return hashlib.sha256(open(p, "rb").read()).hexdigest()
# fetch log: out path -> (time,url,sha) per status 200
log = {}
for row in open(SP + "/tools/sfx/fetchlog.tsv", encoding="utf-8"):
    f = row.rstrip("\n").split("\t")
    if len(f) >= 6 and f[1] == "200":
        log[f[5].split(" (")[0]] = (f[0], f[4], f[3])
wb = json.load(open(SP + "/work_sfx/wayback.json"))
def wbk(u):
    e = wb.get(u); return (e or {}).get("closest"), (e or {}).get("api_url"), (e or {}).get("api_status")
for sub in ("licenze", "licenze/commons_wikitext", "licenze/commons_pagine_senza_file", "misure"):
    os.makedirs(os.path.join(EV, sub), exist_ok=True)
prove = []; cands = []
for rf in sorted(glob.glob(DL + "/*/_record.json")):
    r = json.load(open(rf)); d = os.path.dirname(rf); slug = r["slug"]
    src = os.path.join(d, "page.html"); dst = os.path.join(EV, "licenze", slug + ".html"); shutil.copyfile(src, dst)
    s = sha(dst); assert s == r["page_sha256"], slug
    r["evidence_html"] = os.path.relpath(dst, REPO); r["evidence_html_sha256"] = s
    mj = os.path.join(d, "metadata.json")
    if os.path.exists(mj):
        dm = os.path.join(EV, "licenze", slug + ".ia_metadata.json"); shutil.copyfile(mj, dm)
        r["evidence_metadata"] = os.path.relpath(dm, REPO); r["evidence_metadata_sha256"] = sha(dm)
    snap, api, st = wbk(r["page_url"]); r["wayback_closest"] = snap; r["wayback_api_url"] = api; r["wayback_api_status"] = st
    cands.append(r)
    prove.append({"tipo": "pagina_candidato", "slug": slug, "url": r["page_url"], "evidenza": r["evidence_html"], "sha256": s,
                  "recuperato_utc": r.get("retrieved_utc"), "wayback": snap, "wayback_api": api, "extra": r.get("evidence_metadata")})
# pagine Commons senza file (upload.wikimedia.org 429)
for slug in ("gs_flick_glass", "gs_glass_breaking_2"):
    src = os.path.join(DL, slug, "page.html"); t, u, s0 = log[src]
    dst = os.path.join(EV, "licenze/commons_pagine_senza_file", slug + ".html"); shutil.copyfile(src, dst); s = sha(dst); assert s == s0
    snap, api, st = wbk(u)
    prove.append({"tipo": "pagina_commons_file_bloccato_429", "slug": slug, "url": u, "evidenza": os.path.relpath(dst, REPO), "sha256": s,
                  "recuperato_utc": t, "wayback": snap, "wayback_api": api})
# wikitext action=raw
for src in sorted(glob.glob(DL + "/_search/raw_*.txt")):
    if src not in log: print("NO LOG", src); continue
    t, u, s0 = log[src]
    dst = os.path.join(EV, "licenze/commons_wikitext", os.path.basename(src)); shutil.copyfile(src, dst); s = sha(dst); assert s == s0, src
    prove.append({"tipo": "wikitext_commons", "slug": os.path.basename(src)[4:-4], "url": u, "evidenza": os.path.relpath(dst, REPO),
                  "sha256": s, "recuperato_utc": t, "wayback": None, "wayback_api": None})
# license.txt del pacchetto passi (dal zip OGA)
src = DL + "/oga_footsteps_surfaces/x/footsteps/wood/license.txt"; dst = EV + "/licenze/oga_footsteps_surfaces.wood_license_dallo_zip.txt"
shutil.copyfile(src, dst)
prove.append({"tipo": "file_licenza_nell_archivio", "slug": "oga_footsteps_surfaces", "url": None, "evidenza": os.path.relpath(dst, REPO), "sha256": sha(dst),
              "recuperato_utc": None, "nota": "estratto da original_footsteps_0.zip (vedi candidati_record.json)"})
for extra in ("oga_bamboo_swoosh.readme_dal_7z.txt", "ia_sse_PROVENIENZA_sound-effect-libraries-red-gold-sunset-editorial.metadata.json"):
    p = os.path.join(EV, "licenze", extra); prove.append({"tipo": "documento_aggiuntivo", "slug": extra, "url": None, "evidenza": os.path.relpath(p, REPO), "sha256": sha(p)})
json.dump(cands, open(EV + "/misure/candidati_record.json", "w"), indent=1, ensure_ascii=False)
json.dump(prove, open(EV + "/misure/prove_licenza.json", "w"), indent=1, ensure_ascii=False)
tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(EV + "/licenze") for f in fs)
print(len(cands), "candidati;", len(prove), "prove;", round(tot / 1e6, 2), "MB in licenze/")
