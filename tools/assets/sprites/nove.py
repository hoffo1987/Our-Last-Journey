"""NOVE (Unità IX-Elegy), costrutto cantomeccanico: derivato ridipinto da Armor2 di Skorpio (D-13).

Il corpo di Armor2 dà le pose (camminata in 4 direzioni, braccio teso, caduta). Sopra si ridipinge
pixel per pixel, in codice:
  - piastre bianche -> ottone (tabella colore per colore, non un filtro);
  - visore verde -> lenti di vetro turchese; la spia rossa del petto si cancella e al centro del
    petto si apre un oblò tondo con il nucleo turchese che pulsa (di lato: un oblò più stretto);
  - una fascia scura sulla calotta, come il cordone di una campana, e una tesa d'ottone dove la
    testa incontra le spalle (il labbro): la testa diventa una campana;
  - cinque canne d'organo dietro la testa, a facciata (la più alta al centro), con la bocca
    della canna ben visibile: dietro il corpo di fronte e di lato, davanti al corpo di spalle;
  - il fucile del foglio «Shoot» è cancellato e sostituito da un padiglione d'ottone (la bocca
    di una campana tubolare) da cui parte l'onda sonora dell'attacco;
  - «sfiato»: le canne soffiano vapore, il nucleo si quieta, la testa si abbassa di un pixel.
"""
from pathlib import Path

import numpy as np

import px
from palette import RAMPE

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / "assets/sprites/lpc/sorgenti/skorpio"
DIREZIONI = ["n", "w", "s", "e"]
W, H = 64, 80
OY = 16                # la cella 64×64 di Armor2 sta in basso: sopra c'è posto per canne e vapore
ANCORA = [32, OY + 61]

O = RAMPE["ottone"]  # 2e1f0a 5a3c12 8a611c b98e2e dcb94e f3e08e
# Ottone brunito: il bianco dominante va al gradino medio, solo i riflessi salgono al chiaro.
TAB = {
    (40, 24, 32): O[0], (41, 32, 30): O[0], (76, 68, 83): O[1], (152, 168, 179): O[2],
    (215, 232, 234): O[2], (238, 244, 245): O[3], (245, 245, 238): O[3], (250, 250, 243): O[4],
    (255, 255, 249): O[5], (251, 236, 230): O[5],
    (162, 245, 117): "3dbfb0", (229, 253, 197): "8ae8d8",
}
VERDE = {(162, 245, 117), (229, 253, 197)}
ROSSO = (214, 33, 33)
SCURISCI = {O[i]: O[i - 1] for i in range(1, len(O))}

# Colori dei timbri disegnati a mano: carattere -> esadecimale.
A = RAMPE["acciaio"]  # canne d'organo in metallo da canne (stagno-piombo): grigi acciaio
C = {"o": O[0], "1": O[1], "2": O[2], "3": O[3], "4": O[4], "5": O[5], "k": "0a0a10",
     "p": A[0], "q": A[2], "r": A[3], "s": A[4], "t": A[5], "u": A[6],
     "a": "145a5c", "b": "1f8a85", "c": "3dbfb0", "d": "8ae8d8", "e": "f7f4ea", "v": "c4c8d6", "g": "8c90a3"}

# Padiglione d'ottone rivolto a ovest (la bocca a sinistra), innestato sulla mano a destra.
PADIGLIONE = [
    "oo.......",
    "o5o......",
    "o4ko.....",
    "o4kko....",
    "o3kk3oooo",
    "o3kk34432",
    "o3kk2332o",
    "o2kk1oooo",
    "o2kko....",
    "o1ko.....",
    "o1o......",
    "oo.......",
]
# Onde sonore che escono dal padiglione (a sinistra della bocca), due ampiezze.
ONDA1 = [
    "..d",
    ".d.",
    "d..",
    "d..",
    "d..",
    ".d.",
    "..d",
]
ONDA2 = [
    "...e....",
    "..d...c.",
    ".d...c..",
    "d...c...",
    "d...c...",
    "d...c...",
    ".d...c..",
    "..d...c.",
    "...e....",
]


def _timbro(f, righe, x, y, mappa=C, specchio=False):
    out = f.copy()
    for j, r in enumerate(righe):
        if specchio:
            r = r[::-1]
        for i, ch in enumerate(r):
            if ch == ".":
                continue
            xx, yy = x + i, y + j
            if 0 <= xx < out.shape[1] and 0 <= yy < out.shape[0]:
                out[yy, xx, :3] = px.hexrgb(mappa[ch])
                out[yy, xx, 3] = 255
    return out


def _ricolora(src):
    out = src.copy()
    m = px.opaco(src)
    cols = {tuple(c) for c in src[m, :3].reshape(-1, 3)}
    for c in cols:
        if c == ROSSO:
            continue
        h = TAB.get(c)
        if h is None:
            raise ValueError(f"colore Armor2 non previsto: {c}")
        sel = m & (src[..., 0] == c[0]) & (src[..., 1] == c[1]) & (src[..., 2] == c[2])
        out[sel, :3] = px.hexrgb(h)
    return out


def _misure(src):
    """Punti di riferimento di un fotogramma sorgente: calotta, centro testa, visore, spia."""
    b = px.bbox(src)
    top = b[1]
    xs = np.nonzero(src[top:top + 4, :, 3].any(0))[0]
    cx = (xs.min() + xs.max()) / 2
    verde = np.zeros(src.shape[:2], bool)
    for c in VERDE:
        verde |= (src[..., 0] == c[0]) & (src[..., 1] == c[1]) & (src[..., 2] == c[2])
    vy = int(np.nonzero(verde.any(1))[0].min()) if verde.any() else None
    rosso = (src[..., 0] == ROSSO[0]) & (src[..., 1] == ROSSO[1]) & (src[..., 2] == ROSSO[2]) & px.opaco(src)
    ry, rx = (np.nonzero(rosso)) if rosso.any() else (None, None)
    spia = (int(round(rx.mean())), int(round(ry.mean()))) if rosso.any() else None
    return {"top": top, "cx": cx, "vy": vy, "spia": spia, "rosso": rosso}


def _fascia(f, mis, dy_visore=-3):
    """Cordone della campana: una riga della calotta scurita di un gradino sopra il visore."""
    if mis["vy"] is None:
        return f
    y = mis["vy"] + dy_visore
    out = f.copy()
    riga = out[y]
    xs = np.nonzero(riga[:, 3])[0]
    if len(xs) < 4:
        return out
    for x in range(xs.min() + 1, xs.max()):
        h = "%02x%02x%02x" % tuple(riga[x, :3])
        if h in SCURISCI and riga[x, 3]:
            riga[x, :3] = px.hexrgb(SCURISCI[h])
    return out


# Oblò del nucleo: anello d'ottone scuro, vetro a tre toni che pulsano (bordo, vetro, cuore).
NUCLEO3 = [("145a5c", "1f8a85", "3dbfb0"), ("1f8a85", "3dbfb0", "8ae8d8"),
           ("3dbfb0", "8ae8d8", "f7f4ea"), ("1f8a85", "3dbfb0", "8ae8d8")]


def _oblo(f, mis, fase, laterale):
    """Il nucleo turchese. Di fronte: un oblò tondo 5×5 al centro del petto, all'altezza della
    spia rossa di Armor2 (che si cancella). Di lato: un oblò 3×4 dove stava la spia."""
    if mis["spia"] is None:
        return f
    out = f.copy()
    out[mis["rosso"], :3] = px.hexrgb(O[2])
    x, y = mis["spia"]
    X, Y, Z = NUCLEO3[fase % 4]
    if laterale:
        rig = [".o.", "oYo", "oZo", ".o."]
        x0, y0 = x - 1, y - 1
    else:
        rig = [".ooo.", "oXYXo", "oYZYo", "oXYXo", ".ooo."]
        x0, y0 = int(round(mis["cx"])) - 2, y - 2
    return _timbro(out, rig, x0, y0, dict(C, X=X, Y=Y, Z=Z))


def _labbro(f, src, mis):
    """Il labbro della campana: dove la testa finisce e cominciano le spalle, una tesa d'ottone
    che sporge di un pixel per lato (riflesso sopra, ombra sotto). Così la testa a cupola di
    Armor2 diventa una campana capovolta sulle spalle del costrutto."""
    if mis["vy"] is None:
        return f
    a = px.opaco(src)
    top = mis["top"]
    larg = a.sum(1)
    testa = int(larg[top:mis["vy"] + 1].max())
    spalle = next((y for y in range(mis["vy"] + 1, mis["vy"] + 9) if larg[y] > testa + 3), None)
    if spalle is None:
        return f
    y = spalle - 1
    xs = np.nonzero(a[mis["vy"]])[0]
    x0, x1 = int(xs.min()) - 1, int(xs.max()) + 1
    out = f.copy()
    for x in range(x0, x1 + 1):
        c = "k" if x in (x0, x1) else ("5" if x < (x0 + x1) / 2 - 2 else "4")
        out = _timbro(out, [c], x, y)
        out = _timbro(out, ["1" if x not in (x0, x1) else "k"], x, y + 1)
    return out


def _canna(alt, bocca):
    """Una canna d'organo larga 4 (contorno, luce, ombra, contorno), alta `alt`, con la bocca
    (labbro chiaro sopra una fessura scura) a `bocca` righe dalla cima e un anello d'ottone."""
    righe = ["pppp", "putp"] + ["ptsp"] * (alt - 2)
    if 2 <= bocca < alt - 2:
        righe[bocca] = "pupp"
        righe[bocca + 1] = "pkkp"
        if bocca + 3 < alt:
            righe[bocca + 3] = "o43o"
    return righe


def _canne(dir_, top, cx):
    """Elenco (righe, x, y) delle canne per direzione, rispetto alla calotta."""
    cx = int(round(cx))
    if dir_ in ("s", "n"):
        # facciata simmetrica come un prospetto d'organo: la più alta al centro, passo 4
        sopra = [6, 9, 12, 9, 6]
        xs = [cx - 10, cx - 6, cx - 2, cx + 2, cx + 6]
    else:
        # di profilo: tre canne sul dorso, la più alta più vicina alla testa
        sopra = [12, 9, 6]
        xs = [cx + 1, cx + 5, cx + 9] if dir_ == "w" else [cx - 5, cx - 9, cx - 13]
    out = []
    for s, x in zip(sopra, xs):
        lung = s + (8 if dir_ == "n" else 6)
        out.append((_canna(lung, 4), x, top - s))
    return out


SOMIERE = ["oooooooooooooooooooooo", "o3444444444444444443o", "o2222222222222222222o", "oooooooooooooooooooooo"]


def _con_canne(f, dir_, mis, davanti=None):
    davanti = (dir_ == "n") if davanti is None else davanti
    strato = px.vuoto(W, H)
    canne = _canne(dir_, mis["top"], mis["cx"])
    for righe, x, y in canne:
        strato = _timbro(strato, righe, x, y)
    if dir_ == "n":
        # di spalle si vede il somiere: la cassa d'ottone su cui poggiano le canne
        x0 = canne[0][1] - 1
        y0 = max(y + len(r) for r, _, y in canne) - 1
        strato = _timbro(strato, [r[:22] for r in SOMIERE], x0, y0)
    return px.sopra(f, strato) if davanti else px.sopra(strato, f)


def _vapore(fase, dir_, top, cx):
    """Sbuffi di vapore dalle cime delle canne: crescono, salgono, si disfano."""
    strato = px.vuoto(W, H)
    puff = [
        [".v.", "vev", ".v."],
        [".vv.", "veev", "vvev", ".vv."],
        [".vvv.", "veeev", "vveev", "gvvvg", ".ggg."],
        ["..g..", ".v.v.", "g.v.g", ".v.g.", "..g.."],
    ]
    if fase >= len(puff) + 1:
        return strato
    for righe, x, y in _canne(dir_, top, cx):
        if fase == 0:
            continue
        p = puff[min(fase - 1, len(puff) - 1)]
        sx = x + 2 - len(p[0]) // 2 + (fase - 1) * (-1 if dir_ == "e" else 1 if dir_ == "w" else 0)
        sy = y - len(p) - (fase - 1) * 2
        strato = _timbro(strato, p, sx, sy)
    return strato


def _alza(src):
    """Cella sorgente 64×64 -> cella 64×80 con lo spazio in alto."""
    return px.sopra(px.vuoto(W, H), src, 0, OY)


def _decora(src, dir_, fase=0, canne=True, abbassa=0):
    src = _alza(src)
    mis = _misure(src)
    f = _ricolora(src)
    f = _fascia(f, mis)
    f = _labbro(f, src, mis)
    f = _oblo(f, mis, fase, laterale=dir_ in ("w", "e"))
    if abbassa:
        f = px.respiro(f, mis["top"] + 20, abbassa)
        mis = dict(mis, top=mis["top"] + abbassa)
    if canne:
        f = _con_canne(f, dir_, mis)
    return px.contorno_uniforme(f), mis


def _braccio_padiglione(shoot, walk, dir_):
    """Cancella il fucile dal fotogramma di tiro e innesta il padiglione d'ottone."""
    b = px.bbox(walk)
    out = shoot.copy()
    y0 = OY + 35  # il padiglione centrato sulla mano (riga 41 della cella sorgente)
    if dir_ == "w":
        cut = b[0] + 1
        out[OY + 34:OY + 48, :cut] = 0
        return _timbro(out, PADIGLIONE, cut - len(PADIGLIONE[0]), y0), (cut - len(PADIGLIONE[0]), OY + 41)
    cut = b[2] - 1
    out[OY + 34:OY + 48, cut + 1:] = 0
    return _timbro(out, PADIGLIONE, cut + 1, y0, specchio=True), (cut + len(PADIGLIONE[0]), OY + 41)


def nove():
    walk = px.carica(SRC / "Armor2Walk.png")
    shoot = px.carica(SRC / "Armor2Shoot.png")
    hurt = px.carica(SRC / "Armor2Hurt.png")
    anims = {}
    for r, d in enumerate(DIREZIONI):
        fr = [px.cella(walk, c, r) for c in range(9)]
        anims[f"walk_{d}"] = [_decora(f, d, fase=i // 2)[0] for i, f in enumerate(fr[1:])]
        anims[f"idle_{d}"] = [_decora(fr[0], d, fase=i)[0] for i in range(4)]
    # attacco: posa, braccio teso col padiglione, due onde, rinculo, ritorno (solo ovest ed est:
    # il costrutto attacca di fianco; di fronte e di spalle il braccio teso non si legge)
    for r, d in ((1, "w"), (3, "e")):
        ferma = px.cella(walk, 0, r)
        tiro_src = _alza(px.cella(shoot, 0, r))
        mis = _misure(tiro_src)
        tiro = _ricolora(tiro_src)
        tiro, (bx, by) = _braccio_padiglione(tiro, _alza(ferma), d)
        tiro = _labbro(_fascia(tiro, mis), tiro_src, mis)
        tiro = _oblo(tiro, mis, 2, laterale=True)
        tiro = px.contorno_uniforme(_con_canne(tiro, d, mis))
        sp = d == "e"
        o1 = _timbro(tiro, ONDA1, bx - 4 if d == "w" else bx + 1, by - 3, specchio=sp)
        o2 = _timbro(tiro, ONDA2, bx - 9 if d == "w" else bx + 1, by - 4, specchio=sp)
        rinculo = px.sposta(tiro, 1 if d == "w" else -1, 0)
        base = _decora(ferma, d, fase=1)[0]
        anims[f"attack_{d}"] = [base, tiro, o1, o2, rinculo, base]
    hs = [px.cella(hurt, c, 0) for c in range(6)]
    hf = [_decora(f, "s", fase=1, canne=(i < 5))[0] for i, f in enumerate(hs)]
    anims["hurt"] = [hf[0], hf[1], hf[0]]
    anims["down"] = hf[1:]
    # sfiato: le canne soffiano, il nucleo si quieta, la testa cala di un pixel e risale
    for r, d in enumerate(DIREZIONI):
        ferma = px.cella(walk, 0, r)
        fr = []
        for i in range(6):
            abb = 1 if 1 <= i <= 4 else 0
            f, mis = _decora(ferma, d, fase=0 if i in (2, 3, 4) else 2, abbassa=abb)
            fr.append(px.sopra(f, _vapore(i, d, mis["top"], mis["cx"])))
        anims[f"sfiato_{d}"] = fr
    return anims, (W, H), ANCORA


ORDINE = ["walk_n", "walk_w", "walk_s", "walk_e", "idle_n", "idle_w", "idle_s", "idle_e",
          "attack_w", "attack_e", "hurt", "down", "sfiato_n", "sfiato_w", "sfiato_s", "sfiato_e"]
