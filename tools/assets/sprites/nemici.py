"""Nemici di E1 ed E2: le Sordine (disegnate in codice, licenza PROPRIO) e il Campanaro Sordo
(derivato ridipinto dal Golem LPC di Redshrike, CC-BY 3.0).

Sordine: «gusci di Canto senza più ricordo»: campane cave, velate, che fluttuano. La campana si
rasterizza in coordinate locali (profilo a campana, labbro svasato, bocca cava vista da sotto),
con ombreggiatura a gradini della rampa del materiale e luce da sinistra in alto come negli
sprite LPC; il velo è un cappuccio di stoffa sulla corona, con l'orlo strappato a metà altezza,
e due lembi che si allungano all'indietro e ondeggiano (la stoffa dice che la campana vola).
Nessun batacchio: sono mute. Dalla bocca esce un bagliore viola, il loro «sguardo».
Tre varianti: sordina (bronzo), sordina_prima (verderame), sordina_grave (ferro, velo viola,
bagliore cremisi, campana più grande: «grave» come una nota bassa).

Campanaro Sordo: il Golem dà le pose (passo, braccia levate, schianto, crollo); la pietra
diventa ferro brunito e la testa a cuspide è coperta da una campana-elmo, disegnata con lo
stesso rasterizzatore delle Sordine, con una feritoia da cui trapela il viola.

Tutti guardano a est (verso gli eroi): il renderer specchia se serve.
"""
import math
from pathlib import Path

import numpy as np

import px
from palette import RAMPE

ROOT = Path(__file__).resolve().parents[3]
SRC_GOLEM = ROOT / "assets/sprites/sorgenti"

# ------------------------------------------------------------------ rasterizzatore di campane

PROFILO_T = [0.0, 0.06, 0.14, 0.26, 0.45, 0.68, 0.82, 0.91, 0.97, 1.0]
PROFILO_F = [1.0, 0.93, 0.78, 0.66, 0.60, 0.57, 0.54, 0.47, 0.34, 0.18]


def _mezza(t, hw):
    return hw * np.interp(t, PROFILO_T, PROFILO_F)


class Campana:
    """Parametri di una campana; render() la disegna in una cella data la posizione della cima."""

    def __init__(self, hw, h, rampa, interno=("0a0a10", "2a1838", "4d2d66", "8a5fb0"), bocca=True):
        self.hw, self.h = hw, h
        self.rampa = [px.hexrgb(c) for c in rampa]
        self.interno = [px.hexrgb(c) for c in interno]
        self.e = max(2.0, hw * 0.22)  # semiasse verticale della bocca
        self.bocca = bocca

    def _ind(self, b):
        n = len(self.rampa)
        return int(np.clip(1 + math.floor(b * (n - 1)), 1, n - 1))

    def render(self, cella, cima, theta=0.0, bagliore=0.3, crepa=0.0, meta=0, crepa_luce=False,
               velo=None, fase=0.0, maschera_out=None):
        """Disegna su `cella` (H×W×4). `cima`=(x, y) della cima della campana; `theta` in gradi
        (positivo: la bocca va verso est). `meta` -1/+1 disegna solo la parte a sinistra/destra
        della crepa (per la sconfitta). Restituisce la cella e il centro della bocca."""
        H, W = cella.shape[:2]
        out = cella.copy()
        th = math.radians(theta)
        c, s = math.cos(th), math.sin(th)
        cx, cy = cima
        hw, h, e = self.hw, self.h, self.e
        # coordinate locali: u orizzontale, v verticale con 0 al labbro e -h alla cima
        ys, xs = np.mgrid[0:H, 0:W]
        dx, dy = xs + 0.5 - cx, ys + 0.5 - cy
        u = c * dx + s * dy
        v = -s * dx + c * dy - h
        t = np.clip(-v / h, 0, 1)
        w = _mezza(t, hw)
        corpo = (v <= 0) & (v >= -h) & (np.abs(u) <= w)
        # calotta arrotondata e anello della corona
        anello = (np.abs(u) <= max(1.5, hw * 0.16)) & (v < -h) & (v >= -h - 2.5)
        orlo_e = (u / hw) ** 2 + (v / (e + 1.0)) ** 2 <= 1.0
        orlo_i = (u / (hw * 0.84)) ** 2 + ((v - 0.4) / e) ** 2 <= 1.0
        sil = corpo | anello | (orlo_e & (v >= 0)) | (orlo_e & orlo_i)
        # crepa: polilinea in coordinate (u/hw, t)
        crepa_u = hw * (0.18 * np.sin(t * 9.0) + 0.12 - 0.25 * t)
        if meta:
            lato = (u < crepa_u) if meta < 0 else (u >= crepa_u)
            sil &= lato
        n = np.clip(u / np.maximum(w, 1e-3), -1, 1)
        b = 0.52 - 0.40 * n
        b = b + np.where((n > -0.62) & (n < -0.36), 0.32, 0.0)
        b = b - 0.30 * np.clip((np.abs(n) - 0.72) / 0.28, 0, 1)
        b = b + 0.12 * (t > 0.86)
        img = np.zeros((H, W), int)
        img[:] = 0
        bi = np.clip(1 + np.floor(np.clip(b, 0, 0.999) * (len(self.rampa) - 1)), 1, len(self.rampa) - 1).astype(int)
        # cordoni: la nervatura del labbro e la spalla
        vr = np.rint(v).astype(int)
        cord1 = corpo & (vr == -int(round(h * 0.16)))
        cord2 = corpo & (vr == -int(round(h * 0.86)))
        luce1 = corpo & (vr == -int(round(h * 0.16)) - 1)
        bi = np.where(cord1 | cord2, np.maximum(bi - 2, 1), bi)
        bi = np.where(luce1, np.minimum(bi + 1, len(self.rampa) - 1), bi)
        # labbro (davanti, sotto la linea del corpo)
        labbro = orlo_e & ~orlo_i & (v >= -0.5)
        nl = np.clip(u / hw, -1, 1)
        bl = 0.62 - 0.45 * nl - 0.25 * (v > e * 0.6)
        bli = np.clip(1 + np.floor(np.clip(bl, 0, 0.999) * (len(self.rampa) - 1)), 1, len(self.rampa) - 1).astype(int)
        rgb = np.zeros((H, W, 3), np.uint8)
        tab = np.stack(self.rampa)
        rgb[:] = tab[bi]
        rgb[labbro] = tab[bli[labbro]]
        rgb[anello] = tab[np.minimum(bi[anello], len(self.rampa) - 2)]
        # bocca cava: buio, con il bagliore al centro in fondo
        if self.bocca:
            dentro = orlo_i & (v >= -e * 0.9)
            r = np.sqrt((u / (hw * 0.84)) ** 2 + ((v - 0.4 - e * 0.35) / e) ** 2)
            li = np.where(r > 0.85, 0, np.where(r > 0.55, 1, 2))
            if bagliore > 0.6:
                li = np.where(r < 0.35, 3, np.minimum(li + 1, 3))
            elif bagliore < 0.15:
                li = np.minimum(li, 1)
            itab = np.stack(self.interno)
            rgb[dentro] = itab[li[dentro]]
        else:
            dentro = np.zeros_like(sil)
        # crepa disegnata
        if crepa > 0:
            linea = corpo & (np.abs(u - crepa_u) < 0.85) & (t < crepa + 0.05) & (t > 0.04)
            bordo_luce = corpo & (np.abs(u - (crepa_u - 1.3)) < 0.5) & (t < crepa + 0.05) & (t > 0.04)
            rgb[bordo_luce] = tab[-1]
            rgb[linea] = px.hexrgb("f7f4ea") if crepa_luce else px.hexrgb("0a0a10")
            # scheggia mancante sul labbro
            sil &= ~((np.abs(u - hw * 0.45) < 1.6) & (v > -1.5) & (v < e + 1.5) & (crepa >= 0.5))
        if velo is not None:
            vsil, vrgb = velo.render(u, v, t, w, hw, h, fase)
            rgb[vsil] = vrgb[vsil]
            sil = sil | vsil
        m = sil
        out[m, :3] = rgb[m]
        out[m, 3] = 255
        if maschera_out is not None:
            maschera_out |= m
        bocca = (cx + s * h + 0.0 * c, cy + c * h)
        return out, bocca


class Velo:
    """Il drappo che ammutolisce la campana (una «sordina» vera e propria): un cappuccio sulla
    corona, con l'orlo strappato a metà altezza, e due lembi che si allungano all'indietro (a
    ovest, dietro la direzione di volo) e ondeggiano: è la stoffa che dice che la campana fluttua."""

    LEMBI = ((0.60, 1.0, 2.8, 0.0), (0.82, 0.72, 2.1, 1.9))  # (attacco t, lunghezza, larghezza, sfasamento)

    def __init__(self, rampa, coda=10.0, orlo=0.5):
        self.rampa = [px.hexrgb(c) for c in rampa]
        self.coda, self.orlo = coda, orlo

    def render(self, u, v, t, w, hw, h, fase):
        tab = np.stack(self.rampa)
        n = len(tab)
        dente = np.abs(((u * 0.42 + fase * 0.3) % 2.0) - 1.0)
        t_orlo = self.orlo + 0.09 * dente + 0.03 * np.sin(u * 1.3 + fase)
        cappa = (t >= t_orlo) & (np.abs(u) <= w + 1.0) & (v >= -h - 1.0)
        cappa |= (v < -h) & (v >= -h - 2.0) & (np.abs(u) <= hw * 0.3)
        lembi = np.zeros_like(cappa)
        punta = np.zeros_like(cappa)
        for t0, lung, larg, sf in self.LEMBI:
            ua, va = -float(_mezza(t0, hw)) + 0.5, -h * t0
            L = self.coda * lung
            for k in np.linspace(0.0, 1.0, 48):
                uc = ua - L * k
                vc = va + L * 0.45 * k + 1.8 * k * math.sin(fase + sf + k * 4.5)
                r = larg * (1.0 - 0.72 * k)
                disco = (u - uc) ** 2 + (v - vc) ** 2 <= r * r
                lembi |= disco
                if k > 0.8:
                    punta |= disco
        sil = cappa | lembi
        nu = np.clip(u / (hw + 1), -1, 1)
        b = 0.58 - 0.40 * nu
        pieghe = (np.abs(((u + 1.5) % 4.5) - 2.25) < 0.5) & cappa & (t < 0.93)
        b = b - 0.22 * pieghe + 0.18 * (t > 0.92)
        sotto = lembi & ~cappa
        b = np.where(sotto, 0.34 + 0.14 * (punta == 0), b)
        idx = np.clip(np.floor(np.clip(b, 0, 0.999) * n), 0, n - 1).astype(int)
        return sil, tab[idx]


# ------------------------------------------------------------------ Sordine

VARIANTI = {
    "sordina": dict(rampa=["2e1f0a", "5a3c12", "8a611c", "b98e2e", "dcb94e", "f3e08e"], velo=RAMPE["velo"],
                    interno=("0a0a10", "2a1838", "4d2d66", "8a5fb0"), scala=1.15),
    "sordina_prima": dict(rampa=["0b2e33", "145a5c", "1f8a85", "3dbfb0", "8ae8d8"], velo=RAMPE["velo"],
                          interno=("0a0a10", "2a1838", "4d2d66", "8a5fb0"), scala=1.15),
    "sordina_grave": dict(rampa=RAMPE["ferro"], velo=["2a1838", "4d2d66", "8a5fb0", "c4c8d6"],
                          interno=("0a0a10", "2a070d", "8c1a2a", "e8606a"), scala=1.35),
}
S_W, S_H = 64, 64
S_ANCORA = [32, 60]   # suolo: la Sordina fluttua, il suo pixel più basso resta sopra l'ancora


def _anello_sonoro(cella, centro, raggio, colore="8ae8d8", verso=1):
    """Arco di un'onda sonora che esce dalla bocca (verso est se verso=1)."""
    out = cella.copy()
    cx, cy = centro
    for a in np.linspace(-1.0, 1.0, 40):
        x = int(round(cx + verso * raggio * math.cos(a)))
        y = int(round(cy + raggio * math.sin(a) * 0.9))
        if 0 <= x < out.shape[1] and 0 <= y < out.shape[0]:
            out[y, x, :3] = px.hexrgb(colore)
            out[y, x, 3] = 255
    return out


def _sordina_frame(var, dy=0, theta=0.0, bagliore=0.3, fase=0.0, crepa=0.0, crepa_luce=False, meta=0,
                   dx=0, velo=True, coda=None, lampo=False):
    p = VARIANTI[var]
    k = p["scala"]
    hw, h = 13 * k, 19 * k
    camp = Campana(hw, h, p["rampa"], interno=p["interno"])
    v = Velo(p["velo"], coda=(coda if coda is not None else 11 * k)) if velo else None
    cella = px.vuoto(S_W, S_H)
    cima = (34 + dx, 16 + (19 - h) * 0.7 + dy)
    f, bocca = camp.render(cella, cima, theta=theta, bagliore=bagliore, crepa=crepa, crepa_luce=crepa_luce,
                           meta=meta, velo=v, fase=fase)
    f = px.contorna(f)
    if lampo:
        f = _lampo(f, p["rampa"])
    return f, bocca


def _lampo(f, rampa):
    """Fotogramma di colpo: ogni colore sale di due gradini verso il chiaro (un solo fotogramma,
    sotto i 3 lampi al secondo di P5)."""
    out = f.copy()
    chiari = ["f7f4ea", "c4c8d6", "8c90a3"]
    m = px.opaco(f) & ~px.bordo(f)
    L = px.lum(f)
    out[m & (L > 0.35), :3] = px.hexrgb(chiari[0])
    out[m & (L <= 0.35) & (L > 0.15), :3] = px.hexrgb(chiari[1])
    out[m & (L <= 0.15), :3] = px.hexrgb(chiari[2])
    return out


def sordina(var):
    an = {}
    bob = [0, -1, -2, -1]
    an["idle"] = [_sordina_frame(var, dy=bob[i], fase=i * math.pi / 2)[0] for i in range(4)]
    # carica: la campana si ritira (bocca lontana dagli eroi), sale, il bagliore cresce
    an["carica"] = [_sordina_frame(var, dy=-1 - i, theta=-6 * (i + 1), bagliore=0.3 + 0.2 * i, fase=i)[0]
                    for i in range(4)]
    an["caricata"] = [_sordina_frame(var, dy=-4 - (i % 2), theta=-24, bagliore=0.9 if i % 2 else 0.7, fase=4 + i)[0]
                      for i in range(2)]
    # attacco: oscilla verso gli eroi, la bocca punta a est e suona
    att = []
    for i, (th, dx) in enumerate(((-24, 0), (10, 2), (22, 4), (22, 4), (8, 2), (0, 0))):
        f, bocca = _sordina_frame(var, dy=-2, theta=th, dx=dx, bagliore=0.9 if i in (2, 3) else 0.4, fase=i)
        if i == 2:
            f = _anello_sonoro(f, (bocca[0] + 3, bocca[1] - 2), 4)
        if i == 3:
            f = _anello_sonoro(f, (bocca[0] + 3, bocca[1] - 2), 5, "8ae8d8")
            f = _anello_sonoro(f, (bocca[0] + 3, bocca[1] - 2), 9, "c4c8d6")
        att.append(f)
    an["attacco"] = att
    an["colpito"] = [_sordina_frame(var, dx=-2, theta=-10, fase=1, lampo=True)[0],
                     _sordina_frame(var, dx=-3, theta=-12, fase=2)[0],
                     _sordina_frame(var, dx=-1, theta=-4, fase=3)[0]]
    # Infranto: guscio incrinato, inclinato e calato, bagliore spento, velo afflosciato
    an["infranto"] = [_sordina_frame(var, dy=6 + i, theta=14 - 2 * i, bagliore=0.05, crepa=0.95, fase=0.3 * i, coda=5)[0]
                      for i in range(2)]
    # sconfitta: la crepa si accende, la campana si spacca in due e cade; l'ultimo fotogramma
    # resta fermo e il renderer lo dissolve in trasparenza (niente retini nei pixel)
    sc = [_sordina_frame(var, dy=6, theta=12, bagliore=0.0, crepa=0.95, crepa_luce=True, coda=6)[0]]
    for i, (sep, cad, rot) in enumerate(((2, 2, 8), (4, 6, 16), (7, 11, 26))):
        a, _ = _sordina_frame(var, dy=6 + cad, dx=-sep, theta=12 - rot, bagliore=0.0, crepa=0.95, meta=-1, velo=False)
        b, _ = _sordina_frame(var, dy=6 + cad + 1, dx=sep, theta=12 + rot, bagliore=0.0, crepa=0.95, meta=1, velo=False)
        f = px.sopra(a, b)
        if i < 2:
            # il velo scivola via a ovest, davanti ai cocci: se ne tiene la sola stoffa
            vl, _ = _sordina_frame(var, dy=8 + cad * 2, dx=-4 - 3 * i, theta=-20 - 25 * i, bagliore=0.0, coda=6)
            f = px.sopra(f, _solo_velo(vl, var))
        sc.append(f)
    # i cocci si posano al suolo: nessun pixel sotto la riga dell'ancora
    an["sconfitta"] = [px.sposta(f, 0, min(0, S_ANCORA[1] - px.bbox(f)[3])) for f in sc]
    return an, (S_W, S_H), S_ANCORA


def _solo_velo(f, var):
    cols = {tuple(px.hexrgb(c)) for c in VARIANTI[var]["velo"]}
    out = f.copy()
    m = px.opaco(f)
    keep = np.zeros(m.shape, bool)
    for c in cols:
        keep |= (f[..., 0] == c[0]) & (f[..., 1] == c[1]) & (f[..., 2] == c[2])
    out[m & ~keep] = 0
    return px.contorna(out)


ORDINE_SORDINA = ["idle", "carica", "caricata", "attacco", "colpito", "infranto", "sconfitta"]

# ------------------------------------------------------------------ Campanaro Sordo

G_TAB = {  # pietra del Golem -> ferro brunito (gradini scelti a mano)
    (0, 0, 0): "0a0a10", (6, 16, 21): "151a26", (21, 26, 30): "262f40", (37, 57, 71): "3b475c",
    (112, 149, 156): "7a8aa3", (177, 195, 195): "a5b3c7", (234, 255, 255): "d5dee9", (255, 255, 255): "d5dee9",
}
C_W, C_H = 96, 104
C_OX, C_OY = 16, 8          # la cella 64×96 dell'attacco sta qui dentro; le celle 64×64 in basso
C_ANCORA = [C_OX + 32, C_OY + 94]   # suolo: ultima riga dei piedi nella posa ferma
ELMO = Campana(10.5, 14, ["2e1f0a", "5a3c12", "8a611c", "b98e2e", "dcb94e", "f3e08e"],
               interno=("0a0a10", "2a1838", "4d2d66", "8a5fb0"))


def _golem_ricolora(a):
    out = a.copy()
    m = px.opaco(a)
    for c in {tuple(x) for x in a[m, :3].reshape(-1, 3)}:
        h = G_TAB.get(c)
        if h is None:
            raise ValueError(f"colore Golem non previsto {c}")
        sel = m & (a[..., 0] == c[0]) & (a[..., 1] == c[1]) & (a[..., 2] == c[2])
        out[sel, :3] = px.hexrgb(h)
    return out


def _testa_golem(walk):
    """Maschera della cuspide (testa) nel fotogramma fermo verso est: le prime 15 righe."""
    b = px.bbox(walk)
    m = np.zeros(walk.shape[:2], bool)
    m[b[1]:b[1] + 15] = px.opaco(walk)[b[1]:b[1] + 15]
    ys, xs = np.nonzero(m)
    return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1], (xs.min(), ys.min())


def _trova(frame, tmpl):
    """Posizione (x, y) che massimizza la sovrapposizione della sagoma della testa."""
    m = px.opaco(frame)
    th, tw = tmpl.shape
    best, pos = -1, (0, 0)
    H, W = m.shape
    for y in range(0, H - th):
        for x in range(0, W - tw):
            sc = int((m[y:y + th, x:x + tw] & tmpl).sum()) - int((~m[y:y + th, x:x + tw] & tmpl).sum())
            if sc > best:
                best, pos = sc, (x, y)
    return pos


def _con_elmo(f, pos, tmpl, theta=0.0, crepa=0.0, bagliore=0.35, cancella=True):
    """Cancella la cuspide e mette la campana-elmo: la bocca della campana poggia sulle spalle."""
    out = f.copy()
    x, y = pos
    th, tw = tmpl.shape
    if cancella:
        reg = out[y:y + th, x:x + tw]
        reg[tmpl] = 0
    cima = (x + tw / 2 + 0.5, y - 1)
    out, _ = ELMO.render(out, cima, theta=theta, bagliore=bagliore, crepa=crepa)
    out = _feritoia(out, cima, theta, bagliore)
    return px.contorno_uniforme(px.contorna(out))


def _feritoia(f, cima, theta, bagliore):
    """Feritoia dell'elmo: una fessura scura a metà altezza della campana, spostata verso est (il
    Campanaro guarda a est), con due punti di luce viola che si accendono con il bagliore."""
    out = f.copy()
    th = math.radians(theta)
    c, s = math.cos(th), math.sin(th)
    h, hw = ELMO.h, ELMO.hw
    v = -h * 0.42
    w = float(_mezza(0.42, hw))
    occhio = px.hexrgb("f7f4ea" if bagliore > 0.6 else ("8a5fb0" if bagliore > 0.15 else "4d2d66"))
    for u in np.arange(-w * 0.15, w * 0.85, 0.5):
        X = cima[0] + c * u - s * (v + h)
        Y = cima[1] + s * u + c * (v + h)
        xi, yi = int(math.floor(X)), int(math.floor(Y))
        if 0 <= yi < out.shape[0] and 0 <= xi < out.shape[1] and out[yi, xi, 3]:
            near = min(abs(u - w * 0.30), abs(u - w * 0.62))
            out[yi, xi, :3] = occhio if near < 0.6 else px.hexrgb("0a0a10")
    return out


def campanaro():
    walk = px.carica(SRC_GOLEM / "golem-walk.png")
    atk = px.carica(SRC_GOLEM / "golem-atk.png")
    die = px.carica(SRC_GOLEM / "golem-die.png")

    def in_cella(f, oy_extra=0):
        h = f.shape[0]
        return px.sopra(px.vuoto(C_W, C_H), f, C_OX, C_OY + 96 - h + oy_extra)

    ferma = in_cella(_golem_ricolora(px.cella(walk, 0, 3)))
    tmpl, pos0 = _testa_golem(ferma)
    an = {}

    def elmo(f, **kw):
        return _con_elmo(f, _trova(f, tmpl), tmpl, **kw)

    base = elmo(ferma)
    an["idle"] = [base, base, px.respiro(base, C_OY + 70), px.respiro(base, C_OY + 70)]
    att = [in_cella(_golem_ricolora(px.cella(atk, c, 3, 64, 96))) for c in range(7)]
    # carica: le braccia salgono sopra l'elmo (annuncio della Scampanata), poi tiene la posa
    an["carica"] = [elmo(att[0]), elmo(att[1], theta=-4), elmo(att[2], theta=-10), elmo(att[3], theta=-12)]
    tieni = elmo(att[3], theta=-12, bagliore=0.9)
    an["caricata"] = [tieni, elmo(att[3], theta=-12, bagliore=0.5)]
    an["attacco"] = [elmo(att[3], theta=-12, bagliore=0.9), elmo(att[4], theta=14, bagliore=0.9),
                     elmo(att[5], theta=10), elmo(att[6], theta=4), base]
    an["colpito"] = [_lampo(px.sposta(base, -2, 0), ["0a0a10"]), px.sposta(base, -3, 0), px.sposta(base, -1, 0)]
    an["infranto"] = [elmo(att[6], theta=18, crepa=0.95, bagliore=0.05),
                      px.sposta(elmo(att[6], theta=20, crepa=0.95, bagliore=0.05), 0, 1)]
    # sconfitta: il ferro si sbriciola (foglio del Golem che crolla, di fronte) e l'elmo rotola a terra
    dd = [in_cella(_golem_ricolora(px.cella(die, c, 0))) for c in range(7)]
    sc = []
    for i, f in enumerate(dd):
        if i < 2:
            sc.append(elmo(f, crepa=0.95, bagliore=0.0))
        else:
            g = f.copy()
            cad = min(1.0, (i - 1) / 4)
            cima = (C_OX + 32 + 10 * cad, C_OY + 40 + 38 * cad)
            g, _ = ELMO.render(g, cima, theta=-15 - 75 * cad, bagliore=0.0, crepa=0.95)
            sc.append(px.contorno_uniforme(px.contorna(g)))
    an["sconfitta"] = sc
    return an, (C_W, C_H), C_ANCORA


ORDINE_CAMPANARO = ORDINE_SORDINA
