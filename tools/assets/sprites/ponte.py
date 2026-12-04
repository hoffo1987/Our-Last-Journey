"""Texture del Ponte dei Rintocchi per il diorama three.js (niente cielo, niente mare).

Scala: 32 px per metro, la stessa degli sprite (il passo della griglia LPC), così che un pixel
di texture e un pixel di personaggio abbiano la stessa misura a schermo. Filtro «nearest».

  assi.png        128×128, ripetibile in x e y: tavolato di legno, assi di larghezza variabile
                  con giunti sfalsati, chiodi di ferro, venature e nodi.
  pietra.png      128×128, ripetibile in x e y: lastricato a corsi di conci, fughe scure,
                  smussi illuminati da sinistra in alto, crepe e muschio nelle fughe.
  parapetto.png   128×40 con alfa, ripetibile in x: corrimano in pietra, colonnine a forma di
                  campana (il ponte è «dei Rintocchi»), zoccolo.
  campana.png     campana grande del ponte: derivata dalla «Bell» CC0 di SomebodyLarr, ridipinta
  campanella.png  a rampa ottone (gradient map); la campanella è la seconda figura dello stesso file.
  lanterna.png    lampione di ferro con lanterna d'ottone e vetri accesi;
  lanterna_luce.png  maschera emissiva (solo i vetri, il resto trasparente = nero).

Tutto è disegnato in codice con un generatore pseudo-casuale a seme fisso: rieseguire lo script
dà gli stessi byte. Nessun retino: le variazioni sono grappoli di pixel interi della rampa.
"""
from pathlib import Path

import numpy as np

import px
from palette import RAMPE, CONTORNO

ROOT = Path(__file__).resolve().parents[3]
SRC_CAMPANA = ROOT / "assets/textures/sorgenti/bell-3.png"
PX_PER_METRO = 32


def _tab(nome):
    return np.stack([px.hexrgb(c) for c in RAMPE[nome]])


def _rgba(idx, tab, alfa=None):
    h, w = idx.shape
    out = np.zeros((h, w, 4), np.uint8)
    out[..., :3] = tab[np.clip(idx, 0, len(tab) - 1)]
    out[..., 3] = 255 if alfa is None else np.where(alfa, 255, 0)
    if alfa is not None:
        out[~alfa] = 0
    return out


# ------------------------------------------------------------------ tavolato

def assi(seme=11):
    rng = np.random.default_rng(seme)
    W = H = 128
    tab = _tab("legno")       # 0 fessura, 1 ombra, 2 base scura, 3 base chiara, 4 riflesso
    idx = np.zeros((H, W), int)
    altezze = [16, 14, 18, 14, 16, 12, 18, 20]
    assert sum(altezze) == H
    chiodi = []
    y0 = 0
    for ai, ah in enumerate(altezze):
        # giunti sfalsati, modulo W (ripetibile in x)
        # tre tavole per fila, lunghe 36-52, 36-52 e il resto (24-56): nessun ritaglio corto
        x = int(rng.integers(0, W))
        l1, l2 = int(rng.integers(36, 53)), int(rng.integers(36, 53))
        giunti = sorted({x % W, (x + l1) % W, (x + l1 + l2) % W})
        segm = [(giunti[i], giunti[(i + 1) % len(giunti)]) for i in range(len(giunti))]
        for (a, b) in segm:
            lung = (b - a) % W or W
            base = int(rng.choice([2, 2, 3, 3, 3]))
            xs = [(a + k) % W for k in range(lung)]
            for y in range(y0, y0 + ah):
                for x_ in xs:
                    idx[y, x_] = base
            # venature: corse orizzontali lunghe di un gradino più scure (o più chiare)
            for _ in range(int(lung / 7)):
                vy = int(rng.integers(y0 + 2, y0 + ah - 2))
                vx = int(rng.integers(0, lung))
                vl = int(rng.integers(6, 22))
                d = -1 if rng.random() < 0.7 else 1
                for k in range(vl):
                    xx = xs[(vx + k) % lung]
                    yy = vy + (1 if (k // 9) % 2 and rng.random() < 0.3 else 0)
                    idx[min(yy, y0 + ah - 2), xx] = base + d
            # nodo
            if rng.random() < 0.3 and lung > 20:
                nx = int(rng.integers(6, lung - 6))
                ny = int(rng.integers(y0 + 4, y0 + ah - 4))
                for dy in range(-2, 3):
                    for dx in range(-3, 4):
                        r = (dx / 3.2) ** 2 + (dy / 2.2) ** 2
                        if r <= 1.0:
                            idx[ny + dy, xs[(nx + dx) % lung]] = 1 if r > 0.35 else base - 1
            # giunto e chiodi
            for y in range(y0, y0 + ah):
                idx[y, a] = 0
            chiodi += [((a + 2) % W, y0 + 3), ((a + 2) % W, y0 + ah - 4),
                       ((b - 3) % W, y0 + 3), ((b - 3) % W, y0 + ah - 4)]
        # bordi dell'asse: riflesso sopra, fessura sotto, ombra sulla riga prima della fessura
        idx[y0, :] = np.where(idx[y0, :] == 0, 0, np.minimum(idx[y0, :] + 1, 4))
        idx[y0 + ah - 2, :] = np.where(idx[y0 + ah - 2, :] == 0, 0, 1)
        idx[y0 + ah - 1, :] = 0
        y0 += ah
    out = _rgba(idx, tab)
    ferro = _tab("ferro")
    for (x, y) in chiodi:
        out[y, x, :3] = ferro[2]
        out[y, (x + 1) % W, :3] = ferro[1]
        out[y - 1, x, :3] = ferro[4]
    return out


# ------------------------------------------------------------------ lastricato

def pietra(seme=23):
    rng = np.random.default_rng(seme)
    W = H = 128
    tab = _tab("pietra")      # 0 fuga, 1 ombra, 2 base scura, 3 base, 4 riflesso
    idx = np.zeros((H, W), int)
    id_concio = -np.ones((H, W), int)
    corsi = [18, 22, 20, 24, 20, 24]
    assert sum(corsi) == H
    y0, nid = 0, 0
    basi = {}
    for ch in corsi:
        x = int(rng.integers(0, W))
        tagli = []
        tot = 0
        while tot < W:
            l = int(rng.integers(20, 40))
            if W - tot - l < 20:
                l = W - tot
            tagli.append((x + tot) % W)
            tot += l
        tagli = sorted(tagli)
        for i, a in enumerate(tagli):
            b = tagli[(i + 1) % len(tagli)]
            lung = (b - a) % W or W
            base = int(rng.choice([2, 3, 3, 3, 3, 3]))
            basi[nid] = base
            for k in range(lung):
                xx = (a + k) % W
                id_concio[y0:y0 + ch, xx] = nid
            nid += 1
        y0 += ch
    # fughe: dove il vicino (a destra o sotto, con giro) è un altro concio
    destra = np.roll(id_concio, -1, axis=1)
    sotto = np.roll(id_concio, -1, axis=0)
    sinistra = np.roll(id_concio, 1, axis=1)
    sopra = np.roll(id_concio, 1, axis=0)
    fuga = (id_concio != destra) | (id_concio != sotto)
    for k, b in basi.items():
        idx[id_concio == k] = b
    # smussi: riflesso sul lato alto e sinistro, ombra sul lato basso e destro
    alto = (id_concio != sopra) & ~fuga
    sx = (id_concio != sinistra) & ~fuga
    basso = (np.roll(fuga, 1, axis=0) == False) & (np.roll(id_concio, -2, axis=0) != id_concio) & ~fuga
    dx = (np.roll(id_concio, -2, axis=1) != id_concio) & ~fuga
    idx = np.where(alto | sx, np.minimum(idx + 1, 4), idx)
    idx = np.where(basso | dx, np.maximum(idx - 1, 1), idx)
    # angoli smussati: il pixel d'angolo diventa fuga
    angolo = ((id_concio != sopra) | (id_concio != np.roll(id_concio, 1, axis=0))) & (id_concio != sinistra)
    idx[fuga | angolo] = 0
    # grana: grappoli di 2-3 pixel un gradino più scuri, mai a scacchiera
    for _ in range(170):
        x, y = int(rng.integers(0, W)), int(rng.integers(0, H))
        for (ddx, ddy) in [(0, 0), (1, 0), (0, 1)][: int(rng.integers(2, 4))]:
            xx, yy = (x + ddx) % W, (y + ddy) % H
            if idx[yy, xx] >= 2:
                idx[yy, xx] -= 1
    # crepe: passeggiate brevi dentro un concio
    for _ in range(9):
        x, y = int(rng.integers(0, W)), int(rng.integers(0, H))
        k = id_concio[y, x]
        for _ in range(int(rng.integers(5, 11))):
            if id_concio[y, x] != k or idx[y, x] == 0:
                break
            idx[y, x] = 1
            x = (x + int(rng.choice([1, 1, 0, -1]))) % W
            y = (y + int(rng.choice([1, 0]))) % H
    out = _rgba(idx, tab)
    # muschio nelle fughe e appena oltre, a chiazze
    mu = _tab("muschio")
    fughe = np.argwhere(idx == 0)
    for _ in range(14):
        cy, cx = fughe[int(rng.integers(0, len(fughe)))]
        for _ in range(int(rng.integers(8, 18))):
            yy = (cy + int(rng.integers(-2, 3))) % H
            xx = (cx + int(rng.integers(-3, 4))) % W
            if idx[yy, xx] == 0:
                out[yy, xx, :3] = mu[1]
            elif rng.random() < 0.5:
                out[yy, xx, :3] = mu[0] if rng.random() < 0.6 else mu[2]
    return out


# ------------------------------------------------------------------ parapetto

def _profilo_colonnina(t):
    """Semilarghezza (px) della colonnina a campana alla quota relativa t (0 cima, 1 piede)."""
    T = [0.0, 0.10, 0.18, 0.30, 0.55, 0.78, 0.88, 0.94, 1.0]
    F = [4.0, 4.0, 2.2, 2.2, 3.0, 4.2, 5.5, 5.5, 4.4]
    return np.interp(t, T, F)


def parapetto():
    W, H = 128, 40
    tab = _tab("pietra")
    idx = np.zeros((H, W), int)
    alfa = np.zeros((H, W), bool)
    # corrimano (righe 0-7): faccia superiore chiara, spigolo, faccia frontale, ombra sotto
    alfa[0:8] = True
    idx[0] = 0
    idx[1:3] = 4
    idx[3] = 3
    idx[4:7] = 2
    idx[7] = 0
    for x in range(0, W, 32):  # giunti dei blocchi del corrimano
        idx[1:7, x] = 0
        idx[1:7, (x + 1) % W] = np.minimum(idx[1:7, (x + 1) % W] + 1, 4)
    # zoccolo (righe 33-39)
    alfa[33:40] = True
    idx[33] = 0
    idx[34] = 4
    idx[35:38] = 3
    idx[38] = 2
    idx[39] = 0
    for x in range(16, W + 16, 32):
        idx[34:39, x % W] = 0
    # colonnine (righe 8-32), una ogni 16 px, centrate a 8 + 16k
    for cx in range(8, W, 16):
        for y in range(8, 33):
            t = (y - 8) / 24.0
            hw = float(_profilo_colonnina(t))
            for x in range(cx - 6, cx + 7):
                d = (x + 0.5 - (cx + 0.5)) / hw if hw > 0 else 9
                if abs(d) <= 1.0:
                    alfa[y, x % W] = True
                    if abs(d) > 0.82:
                        g = 0
                    elif d < -0.35:
                        g = 4
                    elif d < 0.25:
                        g = 3
                    else:
                        g = 2 if d < 0.6 else 1
                    idx[y, x % W] = g
        # anello del labbro della campana e cordone del collo
        for y, g in ((26, 1), (12, 1)):
            row = alfa[y] & (np.abs(np.arange(W) - cx) <= 6)
            idx[y, row] = np.where(idx[y, row] == 0, 0, g)
    out = _rgba(idx, tab, alfa)
    return out


# ------------------------------------------------------------------ campane (CC0 ridipinta)

def campane():
    src = px.carica(SRC_CAMPANA)
    tinta, sat = px.tinta_sat(src)
    L = px.lum(src)
    op = px.opaco(src)
    nero = op & (L < 0.06)
    rosso = op & ~nero & ((tinta < 15) | (tinta > 340)) & (sat > 0.35)
    metallo = op & ~nero & ~rosso
    r_ott = px.Rampa(RAMPE["ottone"], [src], maschera=lambda f: metallo, scuro=0.0, gamma=0.9)
    r_fer = px.Rampa(RAMPE["ferro"], [src], maschera=lambda f: rosso, scuro=0.0)
    out = r_ott.applica(src, metallo)
    out = r_fer.applica(out, rosso)
    out[nero, :3] = px.hexrgb(CONTORNO)
    out = px.contorno_uniforme(out)
    # separa le due figure del foglio sorgente
    m = px.opaco(out)
    col = m.any(0)
    xs = np.nonzero(col)[0]
    salti = np.nonzero(np.diff(xs) > 1)[0]
    taglio = int(xs[salti[0]] + 1)
    grande = out[:, :taglio]
    piccola = out[:, taglio:]

    def ritaglia(a):
        b = px.bbox(a)
        return a[b[1]:b[3] + 1, b[0]:b[2] + 1].copy()
    return ritaglia(grande), ritaglia(piccola)


# ------------------------------------------------------------------ lanterna

LANTERNA = [
    # 20 colonne; legenda: . vuoto, k contorno, f/F/g ferro (scuro, medio, luce), o/O/P ottone
    # (scuro, medio, luce), v/V/W vetro acceso (bordo, medio, cuore)
    "........kk..........",
    ".......kPOk.........",
    "........kk..........",
    ".......kOOk.........",
    "......kOPOOk........",
    ".....kOPOOOOk.......",
    "....kOPOOOOOok......",
    "...kkkkkkkkkkkk.....",
    "...koOOOOOOOOok.....",
    "...kkkkkkkkkkkk.....",
    "....kokvvvvkok......",
    "....kokvVVvkok......",
    "....kokvVWVvkok.....",
    "....kokvWWVvkok.....",
    "....kokvWWVvkok.....",
    "....kokvVWVvkok.....",
    "....kokvVVVvkok.....",
    "....kokvvvvvkok.....",
    "...kkkkkkkkkkkkk....",
    "...kOPOOOOOOOook....",
    "....kkkooooookk.....",
    "......kkfFfkk.......",
    "........kFk.........",
]


def lanterna():
    """Lampione: lanterna d'ottone su un palo di ferro con mensola. Alto 3 m (96 px)."""
    pal = {"k": CONTORNO, "f": RAMPE["ferro"][2], "F": RAMPE["ferro"][3], "g": RAMPE["ferro"][5],
           "o": RAMPE["ottone"][2], "O": RAMPE["ottone"][3], "P": RAMPE["ottone"][4],
           "v": RAMPE["brace"][1], "V": RAMPE["brace"][2], "W": RAMPE["brace"][3]}
    W, H = 20, 96
    out = px.vuoto(W, H)
    luce = px.vuoto(W, H)
    righe = [r.ljust(W, ".")[:W] for r in LANTERNA]
    for y, r in enumerate(righe):
        for x, ch in enumerate(r):
            if ch != ".":
                out[y, x, :3] = px.hexrgb(pal[ch])
                out[y, x, 3] = 255
                if ch in "vVW":
                    luce[y, x] = out[y, x]
    # palo: da sotto la lanterna fino al suolo, 3 px con luce a sinistra, piede svasato
    cx = 9
    for y in range(len(righe), H):
        out[y, cx - 2] = (*px.hexrgb(CONTORNO), 255)
        out[y, cx - 1] = (*px.hexrgb(pal["g"]), 255)
        out[y, cx] = (*px.hexrgb(pal["F"]), 255)
        out[y, cx + 1] = (*px.hexrgb(pal["f"]), 255)
        out[y, cx + 2] = (*px.hexrgb(CONTORNO), 255)
    # anelli d'ottone sul palo
    for y in (34, 60):
        out[y, cx - 2:cx + 3, :3] = [px.hexrgb(pal["o"]), px.hexrgb(pal["P"]), px.hexrgb(pal["O"]),
                                     px.hexrgb(pal["o"]), px.hexrgb(pal["o"])]
        out[y, cx - 3] = (*px.hexrgb(CONTORNO), 255)
        out[y, cx + 3] = (*px.hexrgb(CONTORNO), 255)
    # piede
    for i, y in enumerate(range(H - 6, H)):
        larg = 3 + i // 2
        for x in range(cx - larg, cx + larg + 1):
            if 0 <= x < W:
                bordo = x in (cx - larg, cx + larg) or y == H - 1
                c = CONTORNO if bordo else (pal["g"] if x < cx else pal["f"])
                out[y, x] = (*px.hexrgb(c), 255)
    return out, luce


def tutte():
    camp, campanella = campane()
    lan, luce = lanterna()
    return {
        "assi": assi(),
        "pietra": pietra(),
        "parapetto": parapetto(),
        "campana": camp,
        "campanella": campanella,
        "lanterna": lan,
        "lanterna_luce": luce,
    }
