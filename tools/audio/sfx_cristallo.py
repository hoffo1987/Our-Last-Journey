#!/usr/bin/env python3
"""Effetti di cristallo (sintesi modale): colpi, Risonanza incrinata, Infranto, barriera, contrattacco.

Ogni funzione restituisce il suono mono a 44,1 kHz; livelli e codifica sono in build_sfx.py.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
import sintesi as s  # noqa: E402
from motivo import MOTIVO  # noqa: E402


def colpo(rng, forte=False):
    """Un colpo su qualcosa che ha dentro del cristallo: tonfo, schiocco, e un vetro che risponde."""
    dur = 0.55 if not forte else 0.9
    y = np.zeros(int(dur * s.SR))
    tonfo = s.glissato(190, 55, 0.16, forma=0.6) * s.decadimento(0.16, 0.14)
    y = s.metti(y, tonfo, 0.0, 1.0)
    schiocco = s.banda(s.rumore(0.07, rng), 900, 5200) * s.decadimento(0.07, 0.05)
    y = s.metti(y, schiocco, 0.0, 0.7)
    f0 = s.hz(86) if not forte else s.hz(81)  # Re6 / La5
    vetro = s.modale(f0, s.VETRO, dur - 0.01, 0.32 if not forte else 0.6, rng, battimento=0.004)
    y = s.metti(y, vetro, 0.008, 0.28 if not forte else 0.42)
    if forte:
        # secondo transiente ravvicinato e una quinta sopra: il critico «spacca» e brilla
        y = s.metti(y, s.banda(s.rumore(0.05, rng), 2500, 9000) * s.decadimento(0.05, 0.04), 0.035, 0.6)
        y = s.metti(y, s.modale(f0 * 1.5, s.VETRO, 0.7, 0.5, rng, battimento=0.005), 0.04, 0.3)
        y = s.metti(y, s.glissato(120, 40, 0.3, forma=0.5) * s.decadimento(0.3, 0.28), 0.0, 0.9)
    return s.sfuma(s.riverbero(y, 0.5 if not forte else 0.8, 0.12, rng), 40)


def colpo_critico(rng):
    return colpo(rng, forte=True)


def risonanza_incrinata(rng):
    """Incrinato: una crepa che corre (scricchiolii fitti) e il cristallo che perde intonazione."""
    dur = 0.9
    y = np.zeros(int(dur * s.SR))
    # la nota del cristallo cala di quasi un semitono mentre si incrina, e i modi battono larghi
    piega = lambda t: 1.0 - 0.05 * np.minimum(1.0, t / 0.5) ** 1.5  # noqa: E731
    y = s.metti(y, s.modale(s.hz(81), s.VETRO, dur, 0.7, rng, battimento=0.012, piega=piega), 0.0, 0.5)
    # crepa: impulsi sempre più radi, ognuno un frammento di vetro acutissimo
    t = 0.0
    for i in range(26):
        t += 0.004 + 0.0009 * i ** 1.35 * rng.uniform(0.6, 1.4)
        if t > 0.6:
            break
        f = rng.uniform(3500, 9000)
        tic = s.modale(f, [(1.0, 1.0, 1.0), (1.47, 0.5, 0.7)], 0.03, 0.02, rng, attacco_ms=0.2)
        y = s.metti(y, tic, t, rng.uniform(0.25, 0.6) * (1 - t))
    y = s.metti(y, s.banda(s.rumore(0.02, rng), 3000, 12000) * s.decadimento(0.02, 0.015), 0.0, 0.5)
    return s.sfuma(s.riverbero(y, 0.6, 0.15, rng), 50)


def infranto(rng):
    """Infranto: lo scudo di Risonanza va in pezzi. Botto, scoppio di vetro, pioggia di schegge."""
    y = np.zeros(int(1.2 * s.SR))
    y = s.metti(y, s.glissato(150, 38, 0.45, forma=0.5) * s.decadimento(0.45, 0.4), 0.0, 1.0)
    scoppio = s.passa_alto(s.rumore(0.18, rng), 1800) * s.decadimento(0.18, 0.12)
    y = s.metti(y, scoppio, 0.0, 0.8)
    # l'accordo del cristallo che cede: Re–La–Re con i modi molto scordati
    for midi, g in ((74, 0.4), (81, 0.35), (86, 0.3)):
        y = s.metti(y, s.modale(s.hz(midi), s.VETRO, 1.0, 0.9, rng, battimento=0.02), 0.0, g)
    # schegge: tante all'inizio, poi sempre meno (tempi esponenziali), ognuna con la sua nota
    tempi = np.sort(rng.exponential(0.22, 70))
    for t in tempi[tempi < 1.05]:
        f = rng.uniform(2200, 10500)
        dur = rng.uniform(0.03, 0.12)
        pezzo = s.modale(f, [(1.0, 1.0, 1.0), (2.32, 0.4, 0.6), (4.25, 0.2, 0.4)], dur, dur * 0.8, rng, attacco_ms=0.2)
        y = s.metti(y, pezzo, 0.02 + t, rng.uniform(0.12, 0.4) * np.exp(-1.6 * t))
    return s.sfuma(s.riverbero(y, 1.1, 0.2, rng), 80)


def barriera(rng):
    """La barriera di Lyra: canticchia tessendo, e sono le tre note del motivo (un'ottava sopra)."""
    y = np.zeros(int(1.3 * s.SR))
    for i, (_, midi, _) in enumerate(MOTIVO):
        # armonica a bicchieri: attacco morbido, modi che battono piano
        nota = s.modale(s.hz(midi + 12), s.VETRO[:4], 1.1 - 0.12 * i, 0.9, rng, battimento=0.003, attacco_ms=35)
        y = s.metti(y, nota, 0.11 * i, 0.5)
        y = s.metti(y, s.modale(s.hz(midi + 24), s.CARILLON, 0.4, 0.3, rng), 0.11 * i, 0.12)
    # il velo che si chiude: un soffio acuto che sale
    velo = s.banda(s.rumore(0.5, rng), 5000, 11000) * np.sin(np.pi * s.tempo(0.5) / 0.5) ** 2
    y = s.metti(y, velo, 0.05, 0.06)
    return s.sfuma(s.riverbero(y, 1.0, 0.25, rng), 120)


def contrattacco(rng):
    """Contrattacco in Egida: la lama che para (acciaio) e subito risponde."""
    y = np.zeros(int(0.6 * s.SR))
    fruscio = s.banda(s.rumore(0.09, rng), 1500, 7000) * np.linspace(0, 1, int(0.09 * s.SR)) ** 2
    y = s.metti(y, fruscio, 0.0, 0.35)
    y = s.metti(y, s.modale(1180, s.BARRA, 0.5, 0.35, rng, battimento=0.002, attacco_ms=0.3), 0.09, 0.6)
    y = s.metti(y, s.banda(s.rumore(0.03, rng), 2500, 10000) * s.decadimento(0.03, 0.02), 0.09, 0.7)
    y = s.metti(y, s.modale(1180 * 1.335, s.BARRA[:3], 0.3, 0.2, rng, attacco_ms=0.3), 0.17, 0.3)
    return s.sfuma(s.riverbero(y, 0.4, 0.1, rng), 40)


SUONI = {
    "colpo": (colpo, 11), "colpo-critico": (colpo_critico, 12), "risonanza-incrinata": (risonanza_incrinata, 13),
    "infranto": (infranto, 14), "barriera": (barriera, 15), "contrattacco": (contrattacco, 16),
}
