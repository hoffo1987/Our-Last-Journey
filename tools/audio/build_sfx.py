#!/usr/bin/env python3
"""Genera tutti gli effetti sonori della slice in assets/audio/sfx/ (OGG Vorbis mono, 44,1 kHz).

Ogni effetto sintetico ha un seme fisso: due esecuzioni danno lo stesso suono. Il livello è un picco
di campione per effetto (tabella PICCO_DB); dopo la codifica si misura il true peak (A2: ≤ −1 dBTP)
e, se serve, si abbassa. Uso: python3 -I tools/audio/build_sfx.py
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
import comune as c  # noqa: E402
import sintesi as s  # noqa: E402
import sfx_campane  # noqa: E402
import sfx_cristallo  # noqa: E402
import sfx_nove  # noqa: E402
import sfx_passi  # noqa: E402

# Picco di campione per effetto (dBFS): l'interfaccia sta sotto, i momenti grossi sopra.
PICCO_DB = {
    "ui-sposta": -15, "ui-conferma": -12, "ui-annulla": -13, "colpo": -6, "colpo-critico": -3.5,
    "risonanza-incrinata": -6, "infranto": -3, "contrattacco": -6, "barriera": -8, "ritardo": -9, "anticipo": -9,
    "sfiato": -5, "servo": -12, "cadenza": -3, "ko": -6, "campana-ponte": -6,
    "passi-pietra-1": -14, "passi-pietra-2": -14, "passi-pietra-3": -14, "passi-pietra-4": -14,
}
TETTO_TP = -1.0


def consegna(ident, y, origine):
    y = s.sfuma(s.taglia_silenzio(np.asarray(y, dtype=np.float64)), 10)
    picco = PICCO_DB[ident]
    wav = c.BUILD / "sfx" / f"{ident}.wav"
    ogg = c.ASSETS / "sfx" / f"{ident}.ogg"
    while True:
        c.scrivi_wav(wav, c.normalizza_picco(y, picco))
        c.codifica_ogg(wav, ogg, qualita=5)
        dec, _ = c.decodifica(ogg)
        tp = c.true_peak_db(dec)
        if tp <= TETTO_TP - 0.1:
            break
        picco -= 0.5
    m = c.misura_ebur128(ogg)
    return {"id": ident, "file": str(ogg.relative_to(c.ROOT)), "origine": origine, "durata_s": round(len(dec) / c.SR, 3),
            "picco_campione_dB": round(float(c.db(np.max(np.abs(dec)))), 2), "TP_dBTP_4x": round(tp, 2),
            "ebur128": m, "bytes": ogg.stat().st_size}


def main():
    info = []
    for modulo in (sfx_cristallo, sfx_campane, sfx_nove):
        for ident, (funzione, seme) in modulo.SUONI.items():
            y = funzione(np.random.default_rng(seme))
            info.append(consegna(ident, y, f"sintesi: tools/audio/{modulo.__name__}.py::{funzione.__name__} (seme {seme})"))
    for i, (membro, sha, y) in enumerate(sfx_passi.leggi(), start=1):
        e = consegna(f"passi-pietra-{i}", y, f"registrazione CC0: {membro}")
        e["sha256_sorgente"] = sha
        info.append(e)
    mancanti = set(PICCO_DB) - {e["id"] for e in info}
    assert not mancanti, mancanti
    (c.BUILD / "sfx_info.json").write_text(json.dumps(info, indent=2, ensure_ascii=False))
    for e in info:
        print(f"{e['id']:22s} {e['durata_s']:6.2f} s  picco {e['picco_campione_dB']:6.1f}  TP {e['ebur128']['TP_dBTP']}  I {e['ebur128']['I_LUFS']}  {e['bytes']:6d} B")
    print("totale", sum(e["bytes"] for e in info), "B")


if __name__ == "__main__":
    main()
