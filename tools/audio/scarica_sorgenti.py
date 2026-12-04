#!/usr/bin/env python3
"""Riscarica gli archivi esterni dell'audio e ne verifica lo sha256 prima che la pipeline li usi.

Gli URL e gli sha256 sono quelli dei download riusciti nella ricognizione del Gate 0
(docs/gate0/evidence/musica-brani/dati/download-log.tsv, docs/gate0/evidence/sfx/misure/fetchlog.tsv).
Gli archivi sono dati non fidati: finiscono in una cartella nuova e vuota, non vengono estratti né
eseguiti; un file con sha256 diverso viene cancellato e lo script esce con errore.

Uso:  python3 -I tools/audio/scarica_sorgenti.py <cartella nuova o vuota>
Poi:  SF_AUDIO_SORGENTI=<cartella> python3 -I tools/audio/build.py
"""
import hashlib
import sys
import urllib.request
from pathlib import Path

OGA = "https://opengameart.org/sites/default/files/"
ARCHIVI = [
    ("musica-brani/zips/jrpg-pack-1-exploration/pkg.zip",
     OGA + "JRPG%20Music%20Pack%20%231%20%5BExploration%5D%20by%20Juhani%20Junkala.zip",
     "115a36ca3e076e8e4bd6617a205f2b8834ea7bf250f2ba39613a7f1f1834d60a", 16406435),
    ("musica-brani/zips/jrpg-pack-5-action/pkg.zip",
     OGA + "JRPG%20Music%20Pack%20%235%20%5BAction%5D%20by%20Juhani%20Junkala.zip",
     "5a320c6e3d60a8b69700989f84691f6d87eca86e0c2817c3586fb108b64d5ad6", 10266504),
    ("sfx/oga_fantozzi_stone/original_Fantozzi-footsteps.7z",
     OGA + "Fantozzi-footsteps.7z",
     "415d360e0911c1c1c5355ee94023b772e6f4044f59b9b580610e7dbffd1840fd", 476363),
]
TETTO = 64 * 1024 * 1024  # nessun archivio supera i 17 MB: oltre, si interrompe


def scarica(url, dest):
    richiesta = urllib.request.Request(url, headers={"User-Agent": "solaris-fracta-build/1"})
    h = hashlib.sha256()
    n = 0
    with urllib.request.urlopen(richiesta, timeout=120) as r, open(dest, "wb") as f:
        while True:
            blocco = r.read(1 << 16)
            if not blocco:
                break
            n += len(blocco)
            if n > TETTO:
                raise RuntimeError("risposta più grande del previsto")
            h.update(blocco)
            f.write(blocco)
    return h.hexdigest(), n


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    radice = Path(sys.argv[1])
    radice.mkdir(parents=True, exist_ok=True)
    if any(radice.iterdir()):
        raise SystemExit(f"{radice} non è vuota: serve una cartella nuova")
    errori = 0
    for rel, url, atteso, byte_attesi in ARCHIVI:
        dest = radice / rel
        dest.parent.mkdir(parents=True)
        try:
            sha, n = scarica(url, dest)
        except Exception as err:  # rete, HTTP, dimensione
            dest.unlink(missing_ok=True)
            print(f"ERRORE  {rel}: {err}")
            errori += 1
            continue
        if sha != atteso or n != byte_attesi:
            dest.unlink()
            print(f"DIVERSO {rel}: sha256 {sha} ({n} byte), atteso {atteso} ({byte_attesi} byte). File cancellato.")
            errori += 1
        else:
            print(f"ok      {rel}  {n} byte  sha256 {sha}")
    if errori:
        raise SystemExit(1)
    print(f"\nPronto: SF_AUDIO_SORGENTI={radice} python3 -I tools/audio/build.py")


if __name__ == "__main__":
    main()
