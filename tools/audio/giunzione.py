"""Misura della giunzione di loop (TARGET A3). Le soglie sono dichiarate qui, prima di misurare.

Il brano è trattato come un anello: l'ultimo campione è seguito dal primo.
  G1  salto di campione: |x[0] − x[N−1]| ≤ 1,0 × il 99° percentile di |x[n+1] − x[n]| nel brano
      (la giunzione non fa un gradino più grande di quelli che la musica fa da sola).
  G2  click: energia sopra 8 kHz in una finestra di 6 ms centrata sulla giunzione ≤ il 99,9° percentile
      della stessa misura su tutte le finestre del brano (un gradino è a banda larga: si vede qui).
  G3  RMS a 50 ms: |RMS(50 ms dopo) − RMS(50 ms prima)| ≤ il 99° percentile della stessa differenza
      misurata ogni 10 ms dentro il brano (la giunzione non è più brusca degli attacchi del brano).
  G4  RMS a 1 s: |RMS(1 s dopo) − RMS(1 s prima)| ≤ 3 dB (nessun salto di livello percepibile).
"""
import numpy as np
from scipy import signal

SOGLIE = {"G1_salto_su_p99": 1.0, "G2_click_su_p999": 1.0, "G3_drms50_su_p99": 1.0, "G4_drms1s_dB": 3.0}


def _rms_db(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-20)


def misura_giunzione(x, sr):
    """x: [n, canali] del brano intero. Restituisce misure ed esito per soglia."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    n = len(x)
    # G1: sul canale peggiore
    g1 = 0.0
    salto_abs = 0.0
    for c in range(x.shape[1]):
        d = np.abs(np.diff(x[:, c]))
        p99 = np.percentile(d, 99)
        s = abs(x[0, c] - x[-1, c])
        g1 = max(g1, s / max(p99, 1e-12))
        salto_abs = max(salto_abs, s)
    mono = x.mean(axis=1)
    # G2: passa-alto a 8 kHz sull'anello (un giro di preriscaldamento), finestre di 6 ms a passo 3 ms
    sos = signal.butter(4, 8000, "highpass", fs=sr, output="sos")
    anello = np.concatenate([mono[-sr:], mono, mono[:sr]])
    hp = signal.sosfilt(sos, anello)
    w = int(sr * 0.006)
    e = np.convolve(hp ** 2, np.ones(w) / w, mode="same")
    centro = sr + n  # il primo campione del secondo giro: la giunzione
    e_giunz = e[centro]
    dentro = e[sr + w: sr + n - w: w // 2]
    g2 = e_giunz / max(np.percentile(dentro, 99.9), 1e-20)
    # G3: differenza di RMS a 50 ms, ogni 10 ms
    k = int(sr * 0.05)
    p2 = np.concatenate([[0.0], np.cumsum(np.concatenate([mono, mono[: 2 * k]]) ** 2)])
    pos = np.arange(k, n, int(sr * 0.01))
    prima = 10 * np.log10((p2[pos] - p2[pos - k]) / k + 1e-20)
    dopo = 10 * np.log10((p2[pos + k] - p2[pos]) / k + 1e-20)
    interne = np.abs(dopo - prima)
    d50 = _rms_db(mono[:k]) - _rms_db(mono[-k:])
    p99_50 = float(np.percentile(interne, 99))
    g3 = abs(d50) / max(p99_50, 1e-9)
    # G4
    d1s = _rms_db(mono[:sr]) - _rms_db(mono[-sr:])
    mis = {
        "salto_abs": float(salto_abs), "G1_salto_su_p99": float(g1), "G2_click_su_p999": float(g2),
        "drms50_dB": float(d50), "drms50_p99_interno_dB": p99_50, "G3_drms50_su_p99": float(g3),
        "G4_drms1s_dB": float(abs(d1s)), "drms1s_dB": float(d1s),
    }
    esiti = {k_: bool(mis[k_] <= v) for k_, v in SOGLIE.items()}
    return {"misure": mis, "soglie": SOGLIE, "esiti": esiti, "passa": all(esiti.values())}


def raccordo(x, sr, ms=8.0):
    """Micro-raccordo: negli ultimi `ms` porta l'ultimo campione sul valore che precederebbe x[0]
    (estrapolazione lineare), con una rampa a coseno rialzato. Non tocca l'inizio né la lunghezza."""
    y = np.array(x, dtype=np.float64, copy=True)
    k = int(sr * ms / 1000)
    w = 0.5 - 0.5 * np.cos(np.pi * np.arange(1, k + 1) / k)
    for c in range(y.shape[1]):
        bersaglio = 2 * y[0, c] - y[1, c]
        y[-k:, c] += (bersaglio - y[-1, c]) * w
    return y
