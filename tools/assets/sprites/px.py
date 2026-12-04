"""Strumenti di pixel art in numpy: caricamento, mappe a gradiente, contorni, griglie.

Convenzioni: un fotogramma è un array uint8 H×W×4 (RGBA) con alfa binaria (0 o 255).
Nessun ricampionamento: si sposta, si ritaglia, si specchia e si ridipinge pixel per pixel.
"""
from pathlib import Path

import numpy as np
from PIL import Image

from palette import PALETTE, CONTORNO, rgb


def carica(path):
    """RGBA uint8 con alfa binarizzata (soglia 128: gli strati wulax hanno 4 livelli di alfa)."""
    a = np.array(Image.open(path).convert("RGBA"), dtype=np.uint8)
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    a[a[..., 3] == 0] = 0
    return a


def salva(a, path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(a, "RGBA").save(path, optimize=True)


def vuoto(w, h):
    return np.zeros((h, w, 4), dtype=np.uint8)


def lum(a):
    """Luminanza percettiva 0..1 (Rec. 709 su sRGB, sufficiente per ordinare i livelli)."""
    f = a[..., :3].astype(np.float32) / 255.0
    return 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]


def opaco(a):
    return a[..., 3] > 0


def sopra(base, top, dx=0, dy=0):
    """Compone `top` su `base` (alfa binaria), con spostamento. Restituisce una copia."""
    out = base.copy()
    h, w = top.shape[:2]
    H, W = base.shape[:2]
    x0, y0 = max(0, dx), max(0, dy)
    x1, y1 = min(W, dx + w), min(H, dy + h)
    if x1 <= x0 or y1 <= y0:
        return out
    t = top[y0 - dy:y1 - dy, x0 - dx:x1 - dx]
    m = t[..., 3] > 0
    reg = out[y0:y1, x0:x1]
    reg[m] = t[m]
    return out


def cella(sheet, col, row, w=64, h=64):
    return sheet[row * h:(row + 1) * h, col * w:(col + 1) * w].copy()


def sposta(a, dx, dy):
    out = np.zeros_like(a)
    return sopra(out, a, dx, dy)


def specchia(a):
    return a[:, ::-1].copy()


def bbox(a):
    ys, xs = np.nonzero(a[..., 3])
    if len(xs) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def hexrgb(h):
    return np.array(rgb(h), dtype=np.uint8)


class Rampa:
    """Mappa a gradiente: ogni colore sorgente (per luminanza) -> un gradino della rampa.

    I colori sorgente si raccolgono da tutti i fogli dello stesso strato, così la stessa tinta
    va sempre sullo stesso gradino in camminata, attacco e colpito. `scuro` è la soglia sotto cui
    un colore è contorno (gradino 0); il resto si distribuisce linearmente sui gradini 1..n-1
    fra la luminanza minima e massima dello strato. `spinta` sposta tutto di ±gradini.
    """

    def __init__(self, rampa, fogli, maschera=None, scuro=0.11, spinta=0.0, gamma=1.0, rango=False):
        self.rampa = [hexrgb(h) for h in rampa]
        self.scuro, self.spinta, self.gamma = scuro, spinta, gamma
        vals = []
        for f in fogli:
            m = opaco(f) if maschera is None else (opaco(f) & maschera(f))
            L = lum(f)[m]
            vals.append(L[L >= scuro])
        v = np.concatenate(vals) if vals else np.array([0.5])
        self.lo, self.hi = (float(v.min()), float(v.max())) if len(v) else (0.0, 1.0)
        # rango=True: per sorgenti indicizzate con pochi livelli, ogni livello distinto prende il suo
        # gradino in ordine di luminanza (distribuzione uniforme per rango invece che lineare).
        self.livelli = np.unique(np.round(v, 3)) if rango and len(v) else None

    def indici(self, a):
        L = lum(a)
        n = len(self.rampa)
        if self.livelli is not None and len(self.livelli) > 1:
            r = np.searchsorted(self.livelli, np.round(L, 3) - 1e-4)
            t = np.clip(r / (len(self.livelli) - 1), 0, 1) ** self.gamma
        else:
            t = np.clip((L - self.lo) / max(1e-6, self.hi - self.lo), 0, 1) ** self.gamma
        idx = 1 + np.rint(t * (n - 2) + self.spinta).astype(int)
        idx = np.clip(idx, 1, n - 1)
        idx[L < self.scuro] = 0
        return idx

    def applica(self, a, maschera=None):
        out = a.copy()
        m = opaco(a) if maschera is None else (opaco(a) & maschera)
        idx = self.indici(a)
        tab = np.stack(self.rampa)
        out[m, :3] = tab[idx[m]]
        return out


def tinta_sat(a):
    """Tinta (0..360) e saturazione (0..1) HSV per pixel."""
    f = a[..., :3].astype(np.float32) / 255.0
    mx, mn = f.max(-1), f.min(-1)
    d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    h = np.zeros_like(mx)
    dd = np.maximum(d, 1e-6)
    h = np.where(mx == r, (g - b) / dd % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    return (h * 60) % 360, s


def bordo(a):
    """Pixel opachi adiacenti (4-vicinato) a trasparenza o al bordo della cella."""
    m = opaco(a)
    p = np.pad(m, 1, constant_values=False)
    vic = p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return m & ~vic


def contorno_uniforme(a, colore=CONTORNO):
    """Contorni uniformati: ogni pixel della sagoma esterna prende il colore di contorno unico."""
    out = a.copy()
    out[bordo(a), :3] = hexrgb(colore)
    return out


def contorna(a, colore=CONTORNO):
    """Aggiunge un contorno di 1 px all'esterno della sagoma (per forme disegnate in codice)."""
    m = opaco(a)
    p = np.pad(m, 1, constant_values=False)
    vic = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    est = vic & ~m
    out = a.copy()
    out[est, :3] = hexrgb(colore)
    out[est, 3] = 255
    return out


_PAL = np.stack([hexrgb(h) for h in PALETTE]).astype(np.int32)


def fuori_palette(a):
    """Numero di pixel opachi il cui colore non è nella palette estesa."""
    m = opaco(a)
    c = a[m, :3].astype(np.int32)
    if len(c) == 0:
        return 0
    eq = (c[:, None, :] == _PAL[None, :, :]).all(-1).any(-1)
    return int((~eq).sum())


def respiro(f, taglio_y, dy=1):
    """Idle procedurale: abbassa di `dy` pixel tutto ciò che sta sopra `taglio_y` (spalle e testa),
    come nell'animazione di respiro classica a 2 fotogrammi. Il busto si sovrappone di un pixel."""
    out = f.copy()
    sup = f.copy()
    sup[taglio_y:] = 0
    inf = f.copy()
    inf[:taglio_y] = 0
    out = sopra(inf, sup, 0, dy)
    return out


def griglia(righe, fw, fh):
    """righe: lista di liste di fotogrammi -> foglio unico (colonne = max fotogrammi)."""
    cols = max(len(r) for r in righe)
    sheet = vuoto(cols * fw, len(righe) * fh)
    for ri, r in enumerate(righe):
        for ci, f in enumerate(r):
            h, w = f.shape[:2]
            assert (w, h) == (fw, fh), (w, h, fw, fh)
            sheet[ri * fh:(ri + 1) * fh, ci * fw:(ci + 1) * fw] = f
    return sheet
