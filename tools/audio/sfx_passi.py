#!/usr/bin/env python3
"""Passi su pietra: l'unico effetto registrato della slice (strato CC0 già nella ricognizione).

Sorgente: «Fantozzi's Footsteps (Grass/Sand & Stone)», registrazioni di Fantozzi (Freesound, CC0),
tagli di qubodup, da OpenGameArt. L'archivio .7z è quello scaricato dalla ricognizione SFX: se ne
verifica lo sha256, si elenca, e si leggono solo quattro FLAC «Stone» (mai estratto su disco).
Lavorazione: mono, passa-alto a 60 Hz, sfumatura ai bordi. Livelli e codifica in build_sfx.py.
"""
import hashlib
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
import comune as c  # noqa: E402
import sintesi as s  # noqa: E402

ARCHIVIO = "sfx/oga_fantozzi_stone/original_Fantozzi-footsteps.7z"  # sotto SF_AUDIO_SORGENTI (comune.py)
SHA_ARCHIVIO = "415d360e0911c1c1c5355ee94023b772e6f4044f59b9b580610e7dbffd1840fd"  # docs/gate0/evidence/sfx
MEMBRI = ["Fantozzi-footsteps/flac/Fantozzi-StoneL1.flac", "Fantozzi-footsteps/flac/Fantozzi-StoneR1.flac",
          "Fantozzi-footsteps/flac/Fantozzi-StoneL2.flac", "Fantozzi-footsteps/flac/Fantozzi-StoneR2.flac"]


def leggi():
    """Restituisce [(membro, sha256 del FLAC, suono mono)]."""
    archivio = c.sorgente(ARCHIVIO)
    assert hashlib.sha256(archivio.read_bytes()).hexdigest() == SHA_ARCHIVIO, "archivio diverso dalla ricognizione"
    elenco = subprocess.run(["7z", "l", "-slt", str(archivio)], check=True, capture_output=True, text=True).stdout
    out = []
    dest = c.BUILD / "passi"
    dest.mkdir(parents=True, exist_ok=True)
    for i, membro in enumerate(MEMBRI):
        assert f"Path = {membro}\n" in elenco, membro
        dati = subprocess.run(["7z", "e", "-so", str(archivio), membro], check=True, capture_output=True).stdout
        assert 1000 < len(dati) < 2_000_000
        f = dest / f"passo{i + 1}.flac"
        f.write_bytes(dati)
        x, sr = c.decodifica(f, canali=1)
        assert sr == c.SR
        y = s.sfuma(s.passa_alto(x[:, 0], 60), ms_fine=25, ms_inizio=1.0)
        out.append((membro, hashlib.sha256(dati).hexdigest(), y))
    return out
