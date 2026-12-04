"""Sintesi modale e mattoni di sound design (D-15): tutto numpy, deterministico (semi fissi).

Un corpo che risuona (vetro, bronzo, lamella d'acciaio) è una somma di modi: ogni modo è una
sinusoide smorzata con la sua frequenza (in genere inarmonica), la sua ampiezza e il suo tempo di
decadimento. Qui ci sono le tabelle dei modi usate dal gioco e le funzioni che le suonano.
"""
import numpy as np
from scipy import signal

from comune import SR

DUE_PI = 2 * np.pi

# Rapporti dei modi rispetto alla fondamentale, con ampiezza e moltiplicatore del decadimento.
# Cristallo: modi di flessione di un guscio di vetro (crescono circa col quadrato dell'ordine).
VETRO = [(1.0, 1.0, 1.0), (2.32, 0.55, 0.7), (4.25, 0.38, 0.5), (6.63, 0.22, 0.36), (9.38, 0.12, 0.26), (12.6, 0.06, 0.2)]
# Campana di bronzo con terza minore (il «tierce»): hum, prima, terza, quinta, nominale e superiori.
CAMPANA = [(0.5, 0.55, 1.6), (1.0, 1.0, 1.0), (1.183, 0.7, 0.8), (1.506, 0.35, 0.6), (2.0, 0.75, 0.55),
           (2.514, 0.3, 0.4), (2.662, 0.25, 0.36), (3.011, 0.3, 0.3), (4.166, 0.2, 0.22), (5.433, 0.12, 0.16),
           (6.796, 0.08, 0.12), (8.215, 0.05, 0.1)]
# Lamella di carillon (barra incastrata a un estremo): 1 : 6,27 : 17,55.
CARILLON = [(1.0, 1.0, 1.0), (2.0, 0.08, 0.6), (6.267, 0.3, 0.25), (17.55, 0.08, 0.08)]
# Barra d'acciaio libera (parata, metallo): 1 : 2,756 : 5,404 : 8,933.
BARRA = [(1.0, 1.0, 1.0), (2.756, 0.7, 0.6), (5.404, 0.45, 0.4), (8.933, 0.25, 0.25), (13.34, 0.12, 0.18)]


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def tempo(durata):
    return np.arange(int(round(durata * SR))) / SR


def modale(f0, modi, durata, t60, rng, battimento=0.0, attacco_ms=1.0, piega=None):
    """Somma di modi smorzati. t60: decadimento (s) del modo fondamentale.
    battimento: scarto relativo fra le due metà di ogni modo (i gusci reali hanno modi doppi che battono).
    piega: funzione t → moltiplicatore di frequenza (per incrinature e glissati)."""
    t = tempo(durata)
    y = np.zeros_like(t)
    curva = piega(t) if piega else None
    for rapporto, amp, k_dec in modi:
        f = f0 * rapporto
        if f > 0.42 * SR:
            continue
        inv = np.exp(-6.908 * t / (t60 * k_dec))
        for meta, peso in ((0, 1.0), (1, 0.6)) if battimento else ((0, 1.0),):
            ff = f * (1 + battimento * rng.uniform(0.5, 1.5) * meta)
            fase = DUE_PI * (np.cumsum(ff * curva) / SR if curva is not None else ff * t) + rng.uniform(0, DUE_PI)
            y += amp * peso * inv * np.sin(fase)
    y *= np.minimum(1.0, t / (attacco_ms / 1000))
    # se la durata tronca un modo che suona ancora, gli ultimi 12 ms lo chiudono senza click
    k = min(len(y), int(0.012 * SR))
    y[-k:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(k) / k)
    return y


def rumore(durata, rng):
    return rng.standard_normal(int(round(durata * SR)))


def banda(x, basso, alto, ordine=2):
    sos = signal.butter(ordine, [basso, min(alto, 0.45 * SR)], "bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def passa_basso(x, f, ordine=2):
    return signal.sosfilt(signal.butter(ordine, f, "lowpass", fs=SR, output="sos"), x)


def passa_alto(x, f, ordine=2):
    return signal.sosfilt(signal.butter(ordine, f, "highpass", fs=SR, output="sos"), x)


def decadimento(durata, t60, attacco_ms=0.5):
    t = tempo(durata)
    return np.exp(-6.908 * t / t60) * np.minimum(1.0, t / (attacco_ms / 1000))


def glissato(f_inizio, f_fine, durata, forma=1.0):
    """Sinusoide con frequenza che scivola (esponenziale) da f_inizio a f_fine."""
    t = tempo(durata)
    u = (t / durata) ** forma
    f = f_inizio * (f_fine / f_inizio) ** u
    return np.sin(DUE_PI * np.cumsum(f) / SR)


def metti(base, pezzo, t0, guadagno=1.0):
    """Somma `pezzo` in `base` a partire da t0 secondi (allunga base se serve)."""
    i = int(round(t0 * SR))
    fine = i + len(pezzo)
    if fine > len(base):
        base = np.concatenate([base, np.zeros(fine - len(base))])
    base[i:fine] += guadagno * pezzo
    return base


def riverbero(x, t60, miscela, rng, ritardo_ms=12, taglio=5500, coda=None):
    """Riverbero per convoluzione con una risposta sintetica (rumore smorzato e filtrato)."""
    n = int((coda if coda is not None else t60) * SR)
    ir = rng.standard_normal(n) * np.exp(-6.908 * np.arange(n) / (t60 * SR))
    ir = passa_basso(ir, taglio)
    ir /= np.sqrt(np.sum(ir ** 2))
    bagnato = signal.fftconvolve(x, ir)
    rit = int(ritardo_ms * SR / 1000)
    out = np.zeros(len(x) + n + rit)
    out[: len(x)] += x
    out[rit: rit + len(bagnato)] += miscela * bagnato
    return out


def sfuma(x, ms_fine=30, ms_inizio=0.0):
    """Chiude il suono a zero (e, se serve, lo apre) con un mezzo coseno: nessun click ai bordi."""
    y = np.array(x, copy=True)
    k = min(len(y), int(SR * ms_fine / 1000))
    if k > 0:
        y[-k:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(k) / k)
    k = min(len(y), int(SR * ms_inizio / 1000))
    if k > 0:
        y[:k] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k)
    return y


def taglia_silenzio(x, soglia_db=-66):
    """Toglie la coda sotto soglia (rispetto al picco), lasciando 20 ms."""
    s = np.max(np.abs(x)) * 10 ** (soglia_db / 20)
    idx = np.nonzero(np.abs(x) > s)[0]
    if len(idx) == 0:
        return x
    return x[: min(len(x), idx[-1] + int(0.02 * SR))]
