"""Kaelen e Lyra: composizione degli strati LPC e ricolorazione a rampe per materiale (D-13).

Kaelen: base maschile (Redshrike) + armatura a piastre, sopravveste, capelli e spadone di wulax.
  Materiali: piastre -> acciaio; sopravveste -> cobalto; capelli -> castano; pelle; spadone
  segmentato per saturazione (lama -> acciaio, elsa -> ottone).
Lyra: base femminile (Redshrike) + veste (Luke Mehl) + capelli lunghi (MrBeast, JaidynReiman).
  Materiali: veste -> blu notte; capelli -> rame; pelle; occhi -> cobalto; piedi nudi della base
  ridipinti come stivaletti di cuoio.

Ogni funzione restituisce un dizionario {animazione: [fotogrammi]} con fotogrammi della stessa
dimensione, più la dimensione della cella e l'ancora (punto di contatto col suolo).
"""
from pathlib import Path

import numpy as np

import px
from palette import RAMPE

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / "assets/sprites/lpc/sorgenti"
DIREZIONI = ["n", "w", "s", "e"]  # ordine delle righe LPC: nord, ovest, sud, est


def _strati(cartella, nomi):
    return {n: px.carica(SRC / cartella / n) for n in nomi}


# ---------------------------------------------------------------- Kaelen

K_STRATI = ["CORPO", "FEET_plate_armor_shoes.png", "LEGS_plate_armor_pants.png", "TORSO_plate_armor_torso.png",
            "TORSO_chain_armor_jacket_purple.png", "TORSO_plate_armor_arms_shoulders.png",
            "HANDS_plate_armor_gloves.png", "HEAD_hair_blonde.png"]
K_MATERIALE = {
    "CORPO": "pelle", "FEET_plate_armor_shoes.png": "acciaio", "LEGS_plate_armor_pants.png": "acciaio",
    "TORSO_plate_armor_torso.png": "acciaio", "TORSO_chain_armor_jacket_purple.png": "cobalto",
    "TORSO_plate_armor_arms_shoulders.png": "acciaio", "HANDS_plate_armor_gloves.png": "acciaio",
    "HEAD_hair_blonde.png": "castano",
}
K_W, K_H = 160, 88          # la cella contiene lo spadone in tutta la sua corsa
K_OX, K_OY = 48, 4          # posizione della cella 64×64 del corpo dentro la cella grande
K_ANCORA = [K_OX + 32, K_OY + 63]   # suolo: ultima riga degli stivali nella posa ferma


def _fogli_kaelen():
    fogli = {}
    for anim in ("walkcycle", "slash", "hurt"):
        corpo = "BODY_human.png" if anim == "slash" else "BODY_male.png"
        nomi = [corpo if s == "CORPO" else s for s in K_STRATI]
        st = _strati(f"wulax/{anim}", nomi)
        st["CORPO"] = st.pop(corpo)
        fogli[anim] = st
    return fogli


def occhi_lpc(f):
    """Occhi delle basi LPC: iride e pupilla bluastre, sclera bianco-azzurra (b > r)."""
    c = f[..., :3].astype(int)
    return (c[..., 2] > c[..., 0] + 4) & px.opaco(f)


def rampa_occhi(fogli):
    return px.Rampa(RAMPE["occhi"], fogli, maschera=occhi_lpc, scuro=0.3)


# Regolazioni per materiale: (spinta in gradini, gamma) della mappa a gradiente.
K_TARATURA = {"acciaio": (0.0, 0.72), "cobalto": (-0.6, 1.0), "castano": (0.0, 1.0), "pelle": (0.0, 1.0)}


def _ricolora_strati(fogli, materiale):
    """Costruisce una Rampa per strato (su tutti i fogli di quello strato) e la applica.
    Lo strato del corpo ha due materiali: pelle e occhi."""
    nomi = list(next(iter(fogli.values())).keys())
    out = {anim: {} for anim in fogli}
    for nome in nomi:
        mat = materiale[nome]
        sp, ga = K_TARATURA.get(mat, (0.0, 1.0))
        tutti = [fogli[a][nome] for a in fogli]
        if nome == "CORPO":
            r = px.Rampa(RAMPE[mat], tutti, maschera=lambda f: ~occhi_lpc(f), spinta=sp, gamma=ga)
            ro = rampa_occhi(tutti)
            for anim in fogli:
                f = fogli[anim][nome]
                o = occhi_lpc(f)
                out[anim][nome] = ro.applica(r.applica(f, ~o), o)
            continue
        r = px.Rampa(RAMPE[mat], tutti, spinta=sp, gamma=ga)
        for anim in fogli:
            out[anim][nome] = r.applica(fogli[anim][nome])
    return out


def _spadone():
    s = px.carica(SRC / "wulax/slash192/WEAPON_longsword.png")
    tinta, sat = px.tinta_sat(s)
    elsa = (sat > 0.22) & (tinta > 15) & (tinta < 70)
    lama = px.opaco(s) & ~elsa
    r_lama = px.Rampa(RAMPE["acciaio"], [s], maschera=lambda f: lama)
    r_elsa = px.Rampa(RAMPE["ottone"], [s], maschera=lambda f: elsa)
    out = r_lama.applica(s, lama)
    out = r_elsa.applica(out, elsa)
    return out


def _componi(strati, ordine, col, row):
    f = px.vuoto(64, 64)
    for n in ordine:
        f = px.sopra(f, px.cella(strati[n], col, row))
    return f


def _in_cella(f64, W, H, ox, oy):
    return px.sopra(px.vuoto(W, H), f64, ox, oy)


def kaelen():
    fogli = _ricolora_strati(_fogli_kaelen(), K_MATERIALE)
    spada = _spadone()
    anims = {}
    # camminata: 8 fotogrammi di passo (il primo dei 9 LPC è la posa ferma, usata per l'idle)
    for r, d in enumerate(DIREZIONI):
        fr = [_componi(fogli["walkcycle"], K_STRATI, c, r) for c in range(9)]
        anims[f"walk_{d}"] = [_in_cella(f, K_W, K_H, K_OX, K_OY) for f in fr[1:]]
        ferma = fr[0]
        anims[f"idle_{d}"] = [_in_cella(f, K_W, K_H, K_OX, K_OY) for f in
                              (ferma, ferma, px.respiro(ferma, 40), px.respiro(ferma, 40))]
    # fendente: 6 fotogrammi LPC slash + spadone 192 (cella del corpo a 64,64 dentro i 192)
    for r, d in enumerate(DIREZIONI):
        fr = []
        for c in range(6):
            corpo = _componi(fogli["slash"], K_STRATI, c, r)
            big = px.sopra(px.vuoto(192, 192), corpo, 64, 64)
            big = px.sopra(big, px.cella(spada, c, r, 192, 192))
            fr.append(big[64 - K_OY:64 - K_OY + K_H, 64 - K_OX:64 - K_OX + K_W].copy())
        anims[f"attack_{d}"] = fr
    hurt = [_componi(fogli["hurt"], K_STRATI, c, 0) for c in range(6)]
    anims["hurt"] = [_in_cella(f, K_W, K_H, K_OX, K_OY) for f in (hurt[0], hurt[1], hurt[0])]
    anims["down"] = [_in_cella(f, K_W, K_H, K_OX, K_OY) for f in hurt[1:]]
    anims = {k: [px.contorno_uniforme(f) for f in v] for k, v in anims.items()}
    return anims, (K_W, K_H), K_ANCORA


# ---------------------------------------------------------------- Lyra

L_W, L_H = 64, 64
L_ANCORA = [32, 61]                 # suolo: ultima riga dei piedi nella posa ferma


def _lyra_fogli():
    base = {a: px.carica(SRC / f"lpc_base/female_{a}.png") for a in ("walkcycle", "spellcast", "hurt")}
    base["spellcast"] = base["spellcast"][:256]  # il foglio originale ha 2 righe in più, vuote
    veste = {a: px.carica(SRC / f"ulpc/robe_female_{b}_blue.png") for a, b in
             (("walkcycle", "walk"), ("spellcast", "spellcast"), ("hurt", "hurt"))}
    capelli = {a: px.carica(SRC / f"ulpc/hair_long_adult_{b}.png") for a, b in
               (("walkcycle", "walk"), ("spellcast", "spellcast"), ("hurt", "hurt"))}
    return base, veste, capelli


def _lyra_ricolora(base, veste, capelli):
    occhi = occhi_lpc
    r_pelle = px.Rampa(RAMPE["pelle"], base.values(), maschera=lambda f: ~occhi(f))
    r_occhi = rampa_occhi(base.values())
    r_veste = px.Rampa(RAMPE["notte"], veste.values(), scuro=0.04, rango=True)
    r_capelli = px.Rampa(RAMPE["rame"], capelli.values(), rango=True)
    r_cuoio = px.Rampa(RAMPE["cuoio"], base.values(), maschera=lambda f: ~occhi(f))
    out = {}
    for a in base:
        b = base[a]
        o = occhi(b)
        bb = r_pelle.applica(b, ~o)
        bb = r_occhi.applica(bb, o)
        # stivaletti: i pixel di pelle nelle ultime righe di ogni cella (i piedi nudi della base)
        piedi = np.zeros(b.shape[:2], bool)
        for y0 in range(0, b.shape[0], 64):
            piedi[y0 + 55:y0 + 64] = True
        piedi &= px.opaco(b) & ~o
        # le mani della posa a terra (ultima colonna del colpito) restano pelle
        bb = r_cuoio.applica(bb, piedi)
        out[a] = (bb, r_veste.applica(veste[a]), r_capelli.applica(capelli[a]))
    return out


# Incantesimo di Lyra: luce cobalto che si raccoglie nelle mani mentre le alza (fotogrammi 3-5
# del spellcast LPC), senza contorno perché è luce. Raggio per fotogramma: 0 = nessuna.
SCINTILLA_RAGGIO = [0, 0, 0, 2, 3, 3, 1]
SCINTILLA = ["f7f4ea", "7a9be0", "4169c4"]  # cuore, alone, bordo


def _scintille(f, col):
    r = SCINTILLA_RAGGIO[col]
    if r == 0:
        return f
    pelle = np.zeros(f.shape[:2], bool)
    for h in RAMPE["pelle"]:
        pelle |= (f[..., :3] == px.hexrgb(h)).all(-1)
    pelle[:20] = False          # la testa non conta: le mani alzate stanno sotto la riga 20
    ys, xs = np.nonzero(pelle)
    if len(xs) == 0:
        return f
    out = f.copy()
    for x in (xs.min(), xs.max()):
        y = int(ys[xs == x].min()) - 1 - r
        cx = x - 1 if x == xs.min() else x + 1
        for dy in range(-r - 1, r + 2):
            for dx in range(-r - 1, r + 2):
                d = abs(dx) + abs(dy)
                if d > r + 1:
                    continue
                yy, xx = y + dy, cx + dx
                if 0 <= yy < out.shape[0] and 0 <= xx < out.shape[1] and not (out[yy, xx, 3] and d > 0):
                    out[yy, xx, :3] = px.hexrgb(SCINTILLA[min(2, (d * 3) // (r + 2))])
                    out[yy, xx, 3] = 255
    return out


def lyra():
    fogli = _lyra_ricolora(*_lyra_fogli())

    def comp(a, c, r):
        f = px.vuoto(64, 64)
        for s in fogli[a]:
            f = px.sopra(f, px.cella(s, c, r))
        return f
    anims = {}
    for r, d in enumerate(DIREZIONI):
        fr = [comp("walkcycle", c, r) for c in range(9)]
        anims[f"walk_{d}"] = fr[1:]
        anims[f"idle_{d}"] = [fr[0], fr[0], px.respiro(fr[0], 41), px.respiro(fr[0], 41)]
        anims[f"attack_{d}"] = [comp("spellcast", c, r) for c in range(7)]
    hurt = [comp("hurt", c, 0) for c in range(6)]
    anims["hurt"] = [hurt[0], hurt[1], hurt[0]]
    anims["down"] = hurt[1:]
    anims = {k: [px.contorno_uniforme(f) for f in v] for k, v in anims.items()}
    for d in DIREZIONI:  # la luce si aggiunge dopo i contorni: non ha linea di contorno
        anims[f"attack_{d}"] = [_scintille(f, c) for c, f in enumerate(anims[f"attack_{d}"])]
    return anims, (L_W, L_H), L_ANCORA


ORDINE_EROI = ["walk_n", "walk_w", "walk_s", "walk_e", "idle_n", "idle_w", "idle_s", "idle_e",
               "attack_n", "attack_w", "attack_s", "attack_e", "hurt", "down"]
