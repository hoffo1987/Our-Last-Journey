#!/usr/bin/env python3
"""Resa del cue «titolo»: MIDI → fluidsynth + MuseScore General → loop di 80 s → −16 LUFS → OGG.

Il loop è campione-accurato per costruzione: si rendono tre ripetizioni e si taglia quella di mezzo
[L, 2L). Code di riverbero e rilasci della fine rientrano così nell'inizio, e la fine prosegue
naturalmente nella ripetizione successiva. Uso: python3 -I tools/audio/render_titolo.py
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
import comune as c  # noqa: E402
import compose_titolo as partitura  # noqa: E402
from giunzione import misura_giunzione, raccordo  # noqa: E402

SF2 = Path("/usr/share/sounds/sf2/MuseScore_General_Full.sf2")
L = int(round(partitura.N_BATTUTE * partitura.METRO[0] * 60 / partitura.BPM * c.SR))  # 3.528.000
BERSAGLIO_LUFS = -16.0
TETTO_TP = -1.3


def rendi():
    midi_dir = c.BUILD / "midi"
    midi_dir.mkdir(parents=True, exist_ok=True)
    p = partitura.componi()
    partitura.scrivi(p, 1, midi_dir / "titolo_1x.mid")
    partitura.scrivi(p, 3, midi_dir / "titolo_3x.mid")
    grezzo = c.BUILD / "titolo_3x.wav"
    subprocess.run(["fluidsynth", "-n", "-i", "-q", "-a", "file", "-F", str(grezzo), "-T", "wav", "-O", "float",
                    "-r", str(c.SR), "-g", "0.6", "-R", "1", "-C", "0", "-o", "synth.polyphony=256",
                    "-o", "synth.reverb.room-size=0.82", "-o", "synth.reverb.damp=0.35",
                    "-o", "synth.reverb.width=0.9", "-o", "synth.reverb.level=0.75",
                    str(SF2), str(midi_dir / "titolo_3x.mid")], check=True)
    x, sr = c.decodifica(grezzo)
    assert sr == c.SR and len(x) >= 3 * L, (sr, len(x))
    return x


def main():
    x3 = rendi()
    giro = x3[L:2 * L]
    # quanto la ripetizione di mezzo è davvero periodica: confronto fra l'attacco del 2° e del 3° giro
    k = c.SR // 2
    residuo = c.db(np.sqrt(np.mean((x3[L:L + k] - x3[2 * L:2 * L + k]) ** 2)) / np.sqrt(np.mean(x3[L:L + k] ** 2)))
    wav = c.BUILD / "titolo_loop.wav"
    ogg = c.ASSETS / "musica" / "titolo.ogg"
    guadagno, limit, usato_raccordo = 0.0, 0.0, False
    y = giro
    for _ in range(6):  # il guadagno si aggiusta sul file codificato, che è quello che si consegna
        y = giro * c.lin(guadagno)
        y, limit = c.limitatore(y, soglia_db=TETTO_TP - 0.4, anello=True)
        if usato_raccordo:
            y = raccordo(y, c.SR)
        c.scrivi_wav(wav, y)
        c.codifica_ogg(wav, ogg, qualita=4)
        m = c.misura_ebur128(ogg)
        if abs(m["I_LUFS"] - BERSAGLIO_LUFS) <= 0.15:
            dec, _ = c.decodifica(ogg)
            e = misura_giunzione(dec, c.SR)["esiti"]
            # il micro-raccordo serve solo contro un gradino o un click (G1, G2), non contro la dinamica
            if not usato_raccordo and not (e["G1_salto_su_p99"] and e["G2_click_su_p999"]):
                usato_raccordo = True
                continue
            break
        guadagno += BERSAGLIO_LUFS - m["I_LUFS"]
    dec, _ = c.decodifica(ogg)
    assert len(dec) == L, (len(dec), L)
    info = {"file": str(ogg.relative_to(c.ROOT)), "campioni": L, "sr": c.SR, "guadagno_dB": round(guadagno, 2),
            "riduzione_massima_limitatore_dB": round(limit, 2), "raccordo_8ms": usato_raccordo,
            "periodicita_residuo_dB": round(float(residuo), 1), "ebur128": c.misura_ebur128(ogg),
            "giunzione": misura_giunzione(dec, c.SR)}
    (c.BUILD / "titolo_info.json").write_text(json.dumps(info, indent=2, ensure_ascii=False))
    print(json.dumps(info, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
