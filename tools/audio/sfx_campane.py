#!/usr/bin/env python3
"""Campane e carillon (sintesi modale): rintocco del Vespro, Cadenza, KO, Timeline e interfaccia."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
import sintesi as s  # noqa: E402


def _campana(f_prima, durata, t60, rng, batacchio=1.0):
    y = s.modale(f_prima, s.CAMPANA, durata, t60, rng, battimento=0.0015, attacco_ms=0.6)
    colpo = s.banda(s.rumore(0.012, rng), 1200, 6500) * s.decadimento(0.012, 0.01)
    return s.metti(y, colpo, 0.0, 0.5 * batacchio)


def campana_ponte(rng):
    """Il rintocco del Vespro: una campana del Ponte, Re (prima a Re4, hum a Re3), terza minore."""
    y = s.sfuma(_campana(s.hz(62), 6.0, 6.0, rng), 2500)  # la coda si spegne prima del riverbero
    return s.sfuma(s.riverbero(y, 2.2, 0.18, rng, ritardo_ms=35, taglio=4000), 600)


def cadenza(rng):
    """Cadenza Finale (2,8 s): le campane salgono per quinte, poi il colpo e l'accordo che resta."""
    y = np.zeros(int(2.8 * s.SR))
    for i, midi in enumerate((50, 57, 62, 69)):  # Re3 La3 Re4 La4
        y = s.metti(y, _campana(s.hz(midi), 2.4 - 0.35 * i, 2.2, rng, batacchio=0.6), 0.32 * i, 0.32 + 0.05 * i)
    # il respiro che sale verso il colpo
    n = int(1.25 * s.SR)
    salita = s.banda(s.rumore(1.25, rng), 600, 6000) * np.linspace(0, 1, n) ** 2.5
    y = s.metti(y, salita, 0.0, 0.25)
    t_colpo = 1.28
    y = s.metti(y, s.glissato(140, 36, 0.6, forma=0.5) * s.decadimento(0.6, 0.55), t_colpo, 1.0)
    y = s.metti(y, s.banda(s.rumore(0.1, rng), 700, 8000) * s.decadimento(0.1, 0.08), t_colpo, 0.6)
    for midi, g in ((74, 0.5), (77, 0.35), (81, 0.4), (86, 0.25)):  # Re minore, in alto: cristallo
        y = s.metti(y, s.modale(s.hz(midi), s.VETRO, 1.5, 1.6, rng, battimento=0.004), t_colpo, g)
    y = s.metti(y, _campana(s.hz(62), 1.5, 2.5, rng), t_colpo, 0.6)
    y = s.riverbero(y, 1.4, 0.18, rng, coda=0.25)[: int(2.8 * s.SR)]
    return s.sfuma(y, 450)


def ko(rng):
    """KO: una campana smorzata con la mano, che cala, e il corpo che tocca terra."""
    piega = lambda t: 1.0 - 0.11 * np.minimum(1.0, t / 0.7)  # noqa: E731
    y = s.modale(s.hz(57), s.CAMPANA[:8], 0.9, 0.5, rng, attacco_ms=0.6, piega=piega)
    y = s.metti(y, s.glissato(110, 42, 0.25, forma=0.6) * s.decadimento(0.25, 0.22), 0.28, 0.9)
    y = s.metti(y, s.passa_basso(s.rumore(0.08, rng), 900) * s.decadimento(0.08, 0.06), 0.28, 0.5)
    return s.sfuma(s.riverbero(y, 0.6, 0.12, rng), 80)


def _tic(f, rng, dur=0.09, t60=0.07):
    return s.modale(f, s.CARILLON, dur, t60, rng, attacco_ms=0.3)


def ritardo(rng):
    """Ritardo sulla Timeline: il meccanismo rallenta. Tre lamelle sempre più distanti, a scendere."""
    y = np.zeros(int(0.75 * s.SR))
    for t, midi, g in ((0.0, 81, 0.8), (0.12, 77, 0.7), (0.31, 74, 0.6)):  # La Fa Re: l'accordo che scende
        y = s.metti(y, _tic(s.hz(midi), rng, 0.3, 0.22), t, g)
    y = s.metti(y, s.glissato(520, 300, 0.4, forma=0.7) * s.decadimento(0.4, 0.35, attacco_ms=30), 0.3, 0.12)
    return s.sfuma(s.riverbero(y, 0.4, 0.1, rng), 50)


def anticipo(rng):
    """Anticipo: il meccanismo scatta in avanti. Tre lamelle sempre più vicine, a salire."""
    y = np.zeros(int(0.6 * s.SR))
    for t, midi, g in ((0.0, 74, 0.6), (0.14, 77, 0.7), (0.23, 81, 0.8), (0.29, 86, 0.7)):
        y = s.metti(y, _tic(s.hz(midi), rng, 0.25, 0.18), t, g)
    y = s.metti(y, s.glissato(400, 900, 0.22, forma=1.4) * s.decadimento(0.22, 0.2, attacco_ms=20), 0.08, 0.1)
    return s.sfuma(s.riverbero(y, 0.35, 0.1, rng), 40)


def ui_sposta(rng):
    """Cursore: una lamella di carillon appena sfiorata (La6)."""
    return s.sfuma(_tic(s.hz(93), rng, 0.08, 0.05), 15)


def ui_conferma(rng):
    """Conferma: due lamelle, quarta a salire (La5 → Re6)."""
    y = np.zeros(int(0.4 * s.SR))
    y = s.metti(y, _tic(s.hz(81), rng, 0.25, 0.16), 0.0, 0.7)
    y = s.metti(y, _tic(s.hz(86), rng, 0.3, 0.22), 0.07, 0.8)
    return s.sfuma(s.riverbero(y, 0.3, 0.08, rng), 30)


def ui_annulla(rng):
    """Annulla: due lamelle a scendere (Re6 → La5), più corte e smorzate."""
    y = np.zeros(int(0.3 * s.SR))
    y = s.metti(y, _tic(s.hz(86), rng, 0.15, 0.09), 0.0, 0.7)
    y = s.metti(y, _tic(s.hz(81), rng, 0.2, 0.12), 0.06, 0.6)
    return s.sfuma(s.passa_basso(y, 5000), 30)


SUONI = {
    "campana-ponte": (campana_ponte, 21), "cadenza": (cadenza, 22), "ko": (ko, 23), "ritardo": (ritardo, 24),
    "anticipo": (anticipo, 25), "ui-sposta": (ui_sposta, 26), "ui-conferma": (ui_conferma, 27), "ui-annulla": (ui_annulla, 28),
}
