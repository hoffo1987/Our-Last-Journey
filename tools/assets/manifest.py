#!/usr/bin/env python3
"""Unisce i frammenti di manifesto in assets/manifest.json (CONTRATTI §6).

Ogni pipeline (sprite, audio, storia…) scrive il proprio frammento in assets/manifest.d/<nome>.json:
  {"assets": [{"id", "type", "url", "group", "license", "provenance", ...campi extra per il caricatore}]}
Lo script:
  - controlla che il file esista, che l'id sia unico, che la licenza sia ammessa (TARGET L3),
    che il file di provenienza citato esista e contenga l'id;
  - calcola bytes e sha256 dal file vero (mai dichiarati a mano);
  - scrive assets/manifest.json ordinato e stampa il peso per gruppo (P4: avvio ≤ 8 MB, totale ≤ 25 MB).
Esce con codice 1 a ogni problema. Uso: python3 -I tools/assets/manifest.py
"""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FRAG_DIR = ROOT / "assets" / "manifest.d"
OUT = ROOT / "assets" / "manifest.json"
ALLOWED = {"CC0-1.0", "PD", "CC-BY-3.0", "CC-BY-4.0", "CC-BY-SA-3.0", "CC-BY-SA-4.0", "OFL-1.1", "MIT", "PROPRIO"}
TYPES = {"image", "audio", "json", "text", "font", "binary"}
BUDGET = {"avvio": 8_000_000}
TOTAL_BUDGET = 25_000_000


def main():
    problems, entries, seen = [], [], set()
    frags = sorted(FRAG_DIR.glob("*.json")) if FRAG_DIR.exists() else []
    for frag in frags:
        data = json.loads(frag.read_text(encoding="utf-8"))
        for a in data.get("assets", []):
            where = f"{frag.name}:{a.get('id')}"
            for k in ("id", "type", "url", "group", "license", "provenance"):
                if not a.get(k):
                    problems.append(f"{where}: campo mancante «{k}»")
            if a.get("id") in seen:
                problems.append(f"{where}: id duplicato")
            seen.add(a.get("id"))
            if a.get("type") not in TYPES:
                problems.append(f"{where}: tipo non valido {a.get('type')}")
            if a.get("license") not in ALLOWED:
                problems.append(f"{where}: licenza non ammessa {a.get('license')}")
            path = ROOT / a.get("url", "")
            if not path.is_file():
                problems.append(f"{where}: file assente {a.get('url')}")
                continue
            prov_file, _, prov_id = a.get("provenance", "").partition("#")
            pf = ROOT / prov_file
            if not pf.is_file():
                problems.append(f"{where}: provenienza assente {prov_file}")
            elif prov_id and prov_id not in pf.read_text(encoding="utf-8"):
                problems.append(f"{where}: «{prov_id}» non compare in {prov_file}")
            blob = path.read_bytes()
            entries.append({**a, "bytes": len(blob), "sha256": hashlib.sha256(blob).hexdigest()})
    if problems:
        print("\n".join(problems), file=sys.stderr)
        sys.exit(1)
    entries.sort(key=lambda e: (e["group"], e["id"]))
    OUT.write_text(json.dumps({"generated_by": "tools/assets/manifest.py", "assets": entries}, ensure_ascii=False, indent=2) + "\n",
                   encoding="utf-8")
    groups = {}
    for e in entries:
        groups[e["group"]] = groups.get(e["group"], 0) + e["bytes"]
    total = sum(groups.values())
    for g, b in sorted(groups.items()):
        lim = BUDGET.get(g)
        flag = "" if lim is None or b <= lim else f"  SUPERA {lim / 1e6:.0f} MB"
        print(f"{g:10s} {b / 1e6:7.2f} MB{flag}")
    print(f"{'totale':10s} {total / 1e6:7.2f} MB{'  SUPERA 25 MB' if total > TOTAL_BUDGET else ''}  ({len(entries)} file)")


if __name__ == "__main__":
    main()
