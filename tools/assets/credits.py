#!/usr/bin/env python3
"""Genera i riconoscimenti dai metadati di provenienza (target L4): mai scritti a mano.

Ingressi:
  vendor/PROVENANCE.json      codice e caratteri di terze parti (da tools/assets/vendor_npm.py)
  assets/provenance/*.json    asset del gioco e testi citati: {"voci": [{opera, autori, licenza, fonte, note}]}
Uscite:
  assets/credits.json         letto dalla finestra «Riconoscimenti» del gioco
  CREDITS.md                  la stessa lista, leggibile nel repository

Uso: python3 -I tools/assets/credits.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

LICENSE_NAMES = {
    "MIT": "Licenza MIT",
    "OFL-1.1": "SIL Open Font License 1.1",
    "CC0-1.0": "CC0 1.0 (pubblico dominio)",
    "CC-BY-3.0": "CC BY 3.0",
    "CC-BY-4.0": "CC BY 4.0",
    "CC-BY-SA-3.0": "CC BY-SA 3.0",
}

INTRO = ("Solaris Fracta usa soltanto materiale con licenza libera o in pubblico dominio. "
         "Questo elenco è generato dai metadati di provenienza del repository.")


def first_copyright(license_path):
    """La prima riga «Copyright …» del file di licenza del pacchetto."""
    text = license_path.read_text(encoding="utf-8", errors="replace")
    for line in text.splitlines():
        m = re.search(r"Copyright\s+(?:\(c\)|©)?\s*(.+)", line, re.I)
        if m:
            # Alcuni pacchetti ripetono la riga per ogni file .ttf sulla stessa riga: si tiene la prima.
            return re.split(r"\s+\S+\.ttf:", re.sub(r"\s+", " ", m.group(1)).strip())[0].strip()
    return "autori del pacchetto"


def vendor_entries():
    prov = json.loads((ROOT / "vendor" / "PROVENANCE.json").read_text(encoding="utf-8"))
    out = []
    for p in prov["packages"]:
        lic_file = next(ROOT / f["path"] for f in p["files"] if re.search(r"LICENSE(\.md)?$", f["path"]))
        out.append({
            "opera": f"{p['name']} {p['version']}",
            "autori": first_copyright(lic_file),
            "licenza": LICENSE_NAMES.get(p["license"], p["license"]),
            "fonte": f"https://www.npmjs.com/package/{p['name']}/v/{p['version']}",
            "note": f"Copia in {lic_file.relative_to(ROOT).parent}/, integrità {p['integrity'][:22]}…",
        })
    return out


def asset_entries():
    out = []
    for f in sorted((ROOT / "assets" / "provenance").glob("*.json")):
        data = json.loads(f.read_text(encoding="utf-8"))
        for v in data["voci"]:
            for k in ("opera", "autori", "licenza"):
                if not v.get(k):
                    raise SystemExit(f"{f.name}: voce senza «{k}»: {v}")
            out.append(v)
    return out


def main():
    voci = asset_entries() + vendor_entries()
    data = {"intro": INTRO, "voci": voci}
    (ROOT / "assets" / "credits.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md = ["# Riconoscimenti", "",
          "> File generato da `tools/assets/credits.py` a partire da `vendor/PROVENANCE.json` e `assets/provenance/`. "
          "Non modificarlo a mano.", "", INTRO, "",
          "| Opera | Autori | Licenza | Fonte |", "|---|---|---|---|"]
    for v in voci:
        cell = lambda s: str(s or "—").replace("|", "\\|")
        md.append(f"| {cell(v['opera'])} | {cell(v['autori'])} | {cell(v['licenza'])} | {cell(v.get('fonte'))} |")
    (ROOT / "CREDITS.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"{len(voci)} voci → assets/credits.json, CREDITS.md")


if __name__ == "__main__":
    main()
