"""build_tables.py -- tabelle markdown (candidati, misure, copertura) + JSON per l'output strutturato."""
import os, sys, json, glob
SP = "/tmp/claude-0/s/006553459578/scratchpad"; DL = SP + "/dl/sfx"; W = SP + "/work_sfx"
sys.path.insert(0, SP + "/tools/sfx"); import meta_candidati as M
ok200 = set()
for row in open(SP + "/tools/sfx/fetchlog.tsv", encoding="utf-8"):
    f = row.rstrip("\n").split("\t")
    if len(f) >= 5 and f[1] == "200": ok200.add(f[4])
wb = json.load(open(W + "/wayback.json"))
prove = {p["slug"]: p for p in json.load(open("/home/user/Our-Last-Journey/docs/gate0/evidence/sfx/misure/prove_licenza.json")) if p["tipo"] == "pagina_candidato"}
def c(x, n=1):
    if x is None: return "n/d"
    v = ("%." + str(n) + "f") % float(x)
    if float(v) == 0: v = v.lstrip("-")
    return v.replace(".", ",") if n else str(x)
packs = {}
for f in glob.glob(W + "/packstats/*.tsv"):
    last = open(f).read().strip().splitlines()[-1]; packs[os.path.basename(f)[:-4]] = last.lstrip("# ")
order = []
for slug, (needs, *_ ) in M.META.items(): order.append((int(needs[0][1:]), slug))
order.sort()
rowsA, rowsB, so = [], [], []
for i, (_, slug) in enumerate(order, 1):
    needs, nome, autore, lic, verd, note = M.META[slug]
    r = json.load(open(f"{DL}/{slug}/_record.json"))
    assert r["page_url"] in ok200, slug; assert r["file_url"] in ok200, slug
    mfile = W + "/measure/" + (slug + "_03" if slug == "oga_em_fields" else slug) + ".json"
    m = json.load(open(mfile)); a = m["astats"]; e = m["ebur128"]
    p = prove[slug]; snap = (wb.get(r["page_url"]) or {}).get("closest")
    fmt = f'{m["codec"]} {c(m["sample_rate"]/1000,1)} kHz/{m["bits"] or "lossy"}{" bit" if m["bits"] else ""} {"mono" if m["channels"]==1 else "stereo"}'
    meas = (f'{fmt}, {c(m["duration_s"],2)} s; picco {c(a.get("Peak level dB"),2)} dBFS; TP {c(e.get("TP_dBTP"))} dBTP; '
            f'{c(e.get("I_LUFS"))} LUFS; campioni >=0,999: {m["samples_ge_0999"]}; rumore p10(50 ms) {c(m["noise_floor_p10_dBFS_50ms"])} dBFS; '
            f'rolloff99 {c(m["rolloff99_Hz"]/1000,1)} kHz; energia >16 kHz {c(m["energy_above_16k_dB"])} dB')
    if "I_LUFS" in e and float(e["I_LUFS"]) <= -69.9: meas = meas.replace(f'{c(e.get("I_LUFS"))} LUFS; ', "LUFS n/d (file < 400 ms); ")
    pk = {"oga_bamboo_swoosh": "oga_bamboo_swoosh", "oga_em_fields": "oga_em_fields", "oga_fantozzi_stone": "oga_fantozzi_stone",
          "oga_footsteps_surfaces": "oga_footsteps_surfaces_wood", "oga_swishes_artisticdude": "oga_swishes_artisticdude", "oga_sword_starninjas": "oga_sword_starninjas"}.get(slug)
    if pk: meas += f' [file misurato: {os.path.basename(m["file"])}; pacchetto: {packs[pk]}]'
    rel = p["evidenza"].replace("docs/gate0/evidence/sfx/", "")
    ev = f'`{rel}` sha256 `{p["sha256"]}`'
    if p.get("extra"): ev += f' + `{p["extra"].replace("docs/gate0/evidence/sfx/", "")}`'
    rowsA.append(f'| C{i:02d} | {", ".join(needs)} | {nome} | {autore} | **{lic}** | {r["page_url"]} | {r["file_url"]} | {ev}; recuperata {p["recuperato_utc"]} | {"`"+snap+"`" if snap else "null"} |')
    rowsB.append(f'| C{i:02d} | `{slug}` | {meas} | file sha256 `{r["file_sha256"]}` ({r["file_bytes"]} B){" md5 IA ok" if r.get("md5_ok") else ""} | {verd} |')
    so.append({"id": f"C{i:02d}", "slug": slug, "needs": needs, "name": nome, "author": autore, "page_url": r["page_url"], "file_url": r["file_url"],
               "license": lic, "license_evidence": f'{p["evidenza"]} (sha256 {p["sha256"]}, recuperata {p["recuperato_utc"]})' + (f'; {p["extra"]}' if p.get("extra") else ""),
               "measurements": meas, "verdict": verd, "notes": note, "wayback_url": snap})
hdrA = "| ID | Bisogni | Nome | Autore | Licenza | URL pagina | URL file | Prova di licenza (percorso in evidence/sfx + sha256; data) | Wayback (API) |\n|---|---|---|---|---|---|---|---|---|"
hdrB = "| ID | slug | Misure (ffprobe, astats, ebur128, numpy) | Integrita' | Verdetto |\n|---|---|---|---|---|"
notes = "\n".join(f'- **C{i:02d} `{slug}`** -- {M.META[slug][5]}' for i, (_, slug) in enumerate(order, 1))
open(W + "/tables.md", "w", encoding="utf-8").write(hdrA + "\n" + "\n".join(rowsA) + "\n\nMISURE\n\n" + hdrB + "\n" + "\n".join(rowsB) + "\n\nNOTE\n\n" + notes + "\n")
json.dump(so, open(W + "/so_candidates.json", "w"), indent=1, ensure_ascii=False)
print(len(so), "rows OK; all page/file URLs found with HTTP 200 in fetchlog")
