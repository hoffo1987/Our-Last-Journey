#!/usr/bin/env python3
"""NOVE: lo Sfiato (le ventole fanno le tre note del motivo) e il servo."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
import sintesi as s  # noqa: E402
from motivo import MOTIVO  # noqa: E402


def _ventola(f, durata, rng):
    """Una ventola che gira a `f` Hz di passaggio pale: armoniche di pala, più aria accordata."""
    t = s.tempo(durata)
    # la ventola prende i giri e li perde: breve salita all'intonazione, piccola deriva
    corsa = 1.0 - 0.06 * np.exp(-t / 0.035) + 0.004 * np.sin(s.DUE_PI * 5.5 * t)
    fase = s.DUE_PI * np.cumsum(f * corsa) / s.SR
    pale = sum(a * np.sin(k * fase + rng.uniform(0, s.DUE_PI)) for k, a in ((1, 1.0), (2, 0.45), (3, 0.28), (4, 0.12), (5, 0.08)))
    aria = s.banda(s.rumore(durata, rng), f * 0.97, f * 1.03, ordine=1) * 14 + s.banda(s.rumore(durata, rng), 2 * f * 0.97, 2 * f * 1.03, ordine=1) * 5
    inv = np.minimum(1.0, t / 0.03) * np.minimum(1.0, (durata - t) / 0.08)
    return (0.5 * pale + 0.5 * aria) * inv


def sfiato(rng):
    """Sfiato: la valvola si apre, il vapore esce, e le ventole fanno Mi–Sol–La (MOTIVO)."""
    y = np.zeros(int(1.7 * s.SR))
    n = len(y)
    t = s.tempo(1.7)
    # vapore: rumore largo che parte forte e si chiude, col filtro che scende
    vap = s.rumore(1.7, rng)
    alto = s.passa_alto(vap, 3500) * np.exp(-t / 0.25)
    medio = s.banda(vap, 700, 3500) * np.exp(-t / 0.6)
    y += 0.55 * (alto + 0.8 * medio)[:n] * np.minimum(1.0, t / 0.004)
    y = s.metti(y, s.banda(s.rumore(0.03, rng), 1500, 6000) * s.decadimento(0.03, 0.02), 0.0, 0.8)  # scatto della valvola
    # le tre note: una ogni 0,34 s, l'ultima tenuta
    for i, (_, midi, _) in enumerate(MOTIVO):
        dur = 0.36 if i < 2 else 0.7
        y = s.metti(y, _ventola(s.hz(midi), dur, rng), 0.16 + 0.34 * i, 0.55)
    y = s.riverbero(s.sfuma(y[:n], 150), 0.5, 0.1, rng)
    return s.sfuma(y, 120)


def servo(rng):
    """Servo di NOVE: motorino che parte, ingranaggi, arresto con un piccolo scatto."""
    dur = 0.42
    t = s.tempo(dur)
    giri = 180 + 240 * np.minimum(1.0, t / 0.1) - 120 * np.maximum(0.0, (t - 0.3) / 0.12)
    fase = s.DUE_PI * np.cumsum(giri) / s.SR
    motore = sum(a * np.sin(k * fase) for k, a in ((1, 0.6), (2, 1.0), (3, 0.5), (5, 0.35), (7, 0.2), (11, 0.1)))
    denti = np.sign(np.sin(11 * fase)) * 0.12  # il ronzio dei denti
    y = s.banda(motore + denti, 250, 5000) * np.minimum(1.0, t / 0.015) * np.minimum(1.0, (dur - t) / 0.03)
    y = s.metti(y, s.modale(2400, s.BARRA[:3], 0.04, 0.03, rng, attacco_ms=0.2), dur - 0.03, 0.5)
    return s.sfuma(s.riverbero(y, 0.2, 0.06, rng), 30)


SUONI = {"sfiato": (sfiato, 31), "servo": (servo, 32)}
