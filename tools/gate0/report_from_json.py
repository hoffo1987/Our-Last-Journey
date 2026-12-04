#!/usr/bin/env python3
"""Trasforma il risultato strutturato di una ricognizione del Gate 0 in REPORT.md.

Gli agenti di ricognizione restituiscono i risultati come dati (non possono scrivere
file di rapporto); questo script li rende leggibili e li mette accanto alle prove.
Uso: python3 tools/gate0/report_from_json.py <risultato.json> <cartella_evidence>
"""
import json
import sys
from pathlib import Path

VERDICT = {
    "feasible": "fattibile",
    "feasible_with_caveats": "fattibile con riserve",
    "not_feasible": "non fattibile",
}


def cell(s):
    return str(s or "—").replace("|", "\\|").replace("\n", " ")


def main(src, outdir):
    r = json.loads(Path(src).read_text(encoding="utf-8"))
    o = [f"# Ricognizione Gate 0 — {r['category']}", ""]
    o.append(f"**Esito:** {VERDICT.get(r['verdict'], r['verdict'])}")
    o += ["", "> Rapporto generato da `tools/gate0/report_from_json.py` a partire dal risultato strutturato "
          "dell'agente di ricognizione. Le prove citate (HTML delle licenze, misure, render, contact sheet) "
          "sono in questa cartella; `SHA256SUMS`, dove presente, ne fissa l'integrità.", ""]
    o += ["## Raccomandazione", "", r["recommendation"], ""]
    o += ["## Candidati", "", "| Candidato | Autore | Licenza | Esito |", "|---|---|---|---|"]
    for c in r["candidates"]:
        o.append(f"| {cell(c['name'])} | {cell(c['author'])} | {cell(c['license'])} | {cell(c['verdict'])} |")
    o.append("")
    for c in r["candidates"]:
        o += [f"### {c['name']}", ""]
        o.append(f"- **Pagina:** {c['page_url']}")
        if c.get("file_url"):
            o.append(f"- **File:** {c['file_url']}")
        o.append(f"- **Licenza:** {c['license']}")
        o.append(f"- **Prova di licenza:** {c['license_evidence']}")
        if c.get("wayback_url"):
            o.append(f"- **Wayback:** {c['wayback_url']}")
        o.append(f"- **Misure:** {c['measurements']}")
        o.append(f"- **Esito:** {c['verdict']}")
        if c.get("notes"):
            o.append(f"- **Note:** {c['notes']}")
        o.append("")
    for key, title in (("coverage_gaps", "Lacune di copertura"),
                       ("blocked_or_failed", "Bloccato o fallito"),
                       ("needs_human_check", "Da verificare da un umano")):
        o += [f"## {title}", ""]
        o += [f"- {x}" for x in r.get(key) or ["nessuno"]]
        o.append("")
    out = Path(outdir) / "REPORT.md"
    out.write_text("\n".join(o), encoding="utf-8")
    print(out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
