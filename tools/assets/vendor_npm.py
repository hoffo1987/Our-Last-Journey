#!/usr/bin/env python3
"""Copia nel repository i file di terze parti presi da tarball npm, con prova di provenienza.

Il gioco è statico (nessun bundler): three.js, inkjs e i caratteri OFL vivono in vendor/.
Per ogni pacchetto lo script:
  1. verifica l'integrità sha512 del tarball contro il valore pubblicato dal registro npm
     (fissato qui sotto, letto con `npm view <pkg>@<ver> dist.integrity`);
  2. estrae SOLO i file elencati (rifiuta percorsi assoluti o con ..);
  3. copia sempre il file di licenza del pacchetto;
  4. scrive vendor/PROVENANCE.json: pacchetto, versione, URL del tarball, integrità, licenza
     SPDX, sha256 di ogni file copiato, data.

Uso: python3 -I tools/assets/vendor_npm.py <cartella_con_i_tgz> [data_iso]
I tarball si scaricano con `npm pack <pkg>@<ver>` in una cartella vuota fuori dal repository.
"""
import base64
import hashlib
import json
import sys
import tarfile
from datetime import date
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
VENDOR = ROOT / "vendor"

THREE_POST = ["EffectComposer", "RenderPass", "ShaderPass", "Pass", "MaskPass", "BokehPass",
              "UnrealBloomPass", "OutputPass", "LUTPass"]
THREE_SHADERS = ["CopyShader", "BokehShader", "LuminosityHighPassShader", "OutputShader"]

PACKAGES = [
    {
        "name": "three", "version": "0.187.0", "spdx": "MIT", "tgz": "three-0.187.0.tgz", "dest": "three",
        "integrity": "sha512-Qiu7R+Cmh8CstZsY1uJOSWnVlfo7ZtNLV7mF8Jltk3LB3AtDu9cRZlcnRKkAk8Y4z6KKw35z7Y7Urd7jWY8etA==",
        "license": "LICENSE",
        "files": ["build/three.module.js", "build/three.core.js"]
        + [f"examples/jsm/postprocessing/{n}.js" for n in THREE_POST]
        + [f"examples/jsm/shaders/{n}.js" for n in THREE_SHADERS]
        + ["examples/jsm/loaders/LUTCubeLoader.js"],
    },
    {
        "name": "inkjs", "version": "2.4.0", "spdx": "MIT", "tgz": "inkjs-2.4.0.tgz", "dest": "inkjs",
        "integrity": "sha512-EoPCYESIbMtfI8SqEDZCJwn+A5is0QozMLw250iic1ReJCgZpRKIezWj0VqgRUzAx0f3MmEbsUjY/ILe2815JQ==",
        "license": "LICENSE.md",
        # Il runtime va nel gioco; il compilatore (ink-full) serve solo agli strumenti e ai test.
        "files": ["dist/ink.mjs", "dist/ink-full.mjs"],
    },
    {
        "name": "@fontsource/cinzel", "version": "5.3.0", "spdx": "OFL-1.1", "tgz": "fontsource-cinzel-5.3.0.tgz",
        "dest": "fonts/cinzel",
        "integrity": "sha512-KEOYTsrRppW0uRIPWBDPrQgunCS6f8u4nzZxYRBfo9SCknKojLYjK7B0ZoVmJhyVLefz271ZQRF9EOpHZlfhRw==",
        "license": "LICENSE",
        "files": [f"files/cinzel-latin-{w}-normal.woff2" for w in (400, 600, 700)],
    },
    {
        "name": "@fontsource/cormorant-garamond", "version": "5.3.0", "spdx": "OFL-1.1",
        "tgz": "fontsource-cormorant-garamond-5.3.0.tgz", "dest": "fonts/cormorant-garamond",
        "integrity": "sha512-weuGsCirGVWBWqpt6YUp0yLThTe4G8YO45noq8wxeJCRvEpq5lFrxNMFSTxcyOyV5k5otzJ8guDzYegdYlcLMQ==",
        "license": "LICENSE",
        "files": [f"files/cormorant-garamond-latin-{w}-normal.woff2" for w in (400, 600, 700)]
        + ["files/cormorant-garamond-latin-400-italic.woff2"],
    },
    {
        "name": "@fontsource/barlow-semi-condensed", "version": "5.3.0", "spdx": "OFL-1.1",
        "tgz": "fontsource-barlow-semi-condensed-5.3.0.tgz", "dest": "fonts/barlow-semi-condensed",
        "integrity": "sha512-EdpQ1GlLMofGqDsQhEw+g6DonNKmzt21p8y/oNbTl4BFzEkqYkFyE2fj25YGxmZBL/LZZGAxe74FlvEWcgc31w==",
        "license": "LICENSE",
        "files": [f"files/barlow-semi-condensed-latin-{w}-normal.woff2" for w in (400, 600, 700)],
    },
]


def sri_sha512(path):
    return "sha512-" + base64.b64encode(hashlib.sha512(path.read_bytes()).digest()).decode()


def safe_member(name):
    p = PurePosixPath(name)
    if p.is_absolute() or ".." in p.parts:
        raise ValueError(f"percorso non sicuro nel tarball: {name}")
    return p


def main(tgz_dir, today):
    tgz_dir = Path(tgz_dir)
    record = {"generated": today, "tool": "tools/assets/vendor_npm.py", "packages": []}
    for pkg in PACKAGES:
        tgz = tgz_dir / pkg["tgz"]
        got = sri_sha512(tgz)
        if got != pkg["integrity"]:
            raise SystemExit(f"Integrità diversa per {pkg['name']}: atteso {pkg['integrity']}, ottenuto {got}")
        dest = VENDOR / pkg["dest"]
        dest.mkdir(parents=True, exist_ok=True)
        wanted = {f"package/{f}": f for f in pkg["files"] + [pkg["license"]]}
        copied = []
        with tarfile.open(tgz, "r:gz") as tf:
            members = {m.name: m for m in tf.getmembers()}
            for full, rel in wanted.items():
                m = members.get(full)
                if m is None or not m.isfile():
                    raise SystemExit(f"{pkg['name']}: file mancante nel tarball: {rel}")
                safe_member(full)
                data = tf.extractfile(m).read()
                out = dest / rel
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_bytes(data)
                copied.append({"path": str(out.relative_to(ROOT)), "bytes": len(data),
                               "sha256": hashlib.sha256(data).hexdigest()})
        record["packages"].append({
            "name": pkg["name"], "version": pkg["version"], "license": pkg["spdx"],
            "tarball": f"https://registry.npmjs.org/{pkg['name']}/-/{pkg['tgz'].replace('fontsource-', '')}",
            "integrity": pkg["integrity"], "files": copied,
        })
    (VENDOR / "PROVENANCE.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total = sum(f["bytes"] for p in record["packages"] for f in p["files"])
    print(f"vendor/: {sum(len(p['files']) for p in record['packages'])} file, {total / 1e6:.2f} MB")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else date.today().isoformat())
