#!/usr/bin/env python3
"""Prove visive e misure degli sprite e delle texture (docs/gate2/evidence/sprites/).

  contact_sheet.png   ×3 nearest: per ogni personaggio i fotogrammi della sorgente originale
                      (strati LPC composti senza ritocchi, Armor2, Golem, Bell) accanto agli stessi
                      fotogrammi derivati, poi un fotogramma di ogni animazione; texture del ponte.
  coerenza_ponte.png  ×3 nearest: eroi e nemici in piedi sul tavolato e sul lastricato, col
                      parapetto e i lampioni: una famiglia visiva, una scala di pixel.
  palette_49.png      la palette estesa (49×1, usata da -remap) e il campionario ×16.
  misure.json         controlli ripetibili: -remap -dither None di ImageMagick (pixel cambiati),
                      colori per foglio, altezze in pixel, alfa binaria, provenienza di ogni file.

Uso: python3 -I tools/assets/sprites/contact.py   (dopo build.py)
"""
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import px  # noqa: E402
import eroi  # noqa: E402
import nove  # noqa: E402
import nemici  # noqa: E402
from palette import PALETTE, ACCIAIO, rgb  # noqa: E402

ROOT = HERE.parents[2]
EV = ROOT / "docs/gate2/evidence/sprites"
K = 3
SFONDO = (52, 56, 72, 255)
SFONDO_SORG = (70, 62, 62, 255)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def carica_foglio(nome):
    js = json.loads((ROOT / f"assets/sprites/{nome}.json").read_text(encoding="utf-8"))
    url = {"kaelen": "lpc/kaelen", "lyra": "lpc/lyra", "nove": "lpc/nove"}.get(nome, nome)
    sheet = px.carica(ROOT / f"assets/sprites/{url}.png")
    fw, fh = js["frameW"], js["frameH"]

    def fr(anim, i):
        a = js["anims"][anim]
        return px.cella(sheet, i, a["row"], fw, fh)
    return js, fr


# ------------------------------------------------------------------ sorgenti grezze, stessi fotogrammi

def grezzi_kaelen():
    S = eroi.SRC
    def strati(anim):
        corpo = "BODY_human.png" if anim == "slash" else "BODY_male.png"
        return {n: px.carica(S / f"wulax/{anim}" / (corpo if n == "CORPO" else n)) for n in eroi.K_STRATI}
    w, sl, hu = strati("walkcycle"), strati("slash"), strati("hurt")
    spada = px.carica(S / "wulax/slash192/WEAPON_longsword.png")
    cel = lambda f: eroi._in_cella(f, eroi.K_W, eroi.K_H, eroi.K_OX, eroi.K_OY)
    big = px.sopra(px.vuoto(192, 192), eroi._componi(sl, eroi.K_STRATI, 3, 3), 64, 64)
    big = px.sopra(big, px.cella(spada, 3, 3, 192, 192))
    att = big[64 - eroi.K_OY:64 - eroi.K_OY + eroi.K_H, 64 - eroi.K_OX:64 - eroi.K_OX + eroi.K_W]
    return [cel(eroi._componi(w, eroi.K_STRATI, 0, 2)), cel(eroi._componi(w, eroi.K_STRATI, 3, 3)), att,
            cel(eroi._componi(hu, eroi.K_STRATI, 5, 0))]


def grezzi_lyra():
    base, veste, capelli = eroi._lyra_fogli()
    def comp(a, c, r):
        f = px.vuoto(64, 64)
        for s in (base[a], veste[a], capelli[a]):
            f = px.sopra(f, px.cella(s, c, r))
        return f
    return [comp("walkcycle", 0, 2), comp("walkcycle", 3, 3), comp("spellcast", 5, 2), comp("hurt", 5, 0)]


def grezzi_nove():
    S = nove.SRC
    w, sh, hu = (px.carica(S / f"Armor2{n}.png") for n in ("Walk", "Shoot", "Hurt"))
    return [nove._alza(px.cella(w, 0, 2)), nove._alza(px.cella(w, 3, 3)), nove._alza(px.cella(sh, 0, 3)),
            nove._alza(px.cella(hu, 5, 0))]


def grezzi_campanaro():
    S = nemici.SRC_GOLEM
    w, a, d = (px.carica(S / f"golem-{n}.png") for n in ("walk", "atk", "die"))
    def cel(f):
        return px.sopra(px.vuoto(nemici.C_W, nemici.C_H), f, nemici.C_OX, nemici.C_OY + 96 - f.shape[0])
    return [cel(px.cella(w, 0, 3)), cel(px.cella(a, 4, 3, 64, 96)), cel(px.cella(d, 0, 0)), cel(px.cella(d, 4, 0))]


CONFRONTI = {
    "kaelen": (grezzi_kaelen, [("idle_s", 0), ("walk_e", 2), ("attack_e", 3), ("down", 4)],
               "Kaelen: strati wulax + base Redshrike (CC BY-SA 3.0)"),
    "lyra": (grezzi_lyra, [("idle_s", 0), ("walk_e", 2), ("attack_s", 5), ("down", 4)],
             "Lyra: base Redshrike + veste Luke Mehl + capelli MrBeast/JaidynReiman (CC BY-SA 3.0)"),
    "nove": (grezzi_nove, [("idle_s", 0), ("walk_e", 2), ("attack_e", 1), ("down", 4)],
             "NOVE: Armor2 di Skorpio (CC BY-SA 3.0), ridipinto"),
    "campanaro": (grezzi_campanaro, [("idle", 0), ("attacco", 1), ("sconfitta", 0), ("sconfitta", 4)],
                  "Campanaro Sordo: Golem di Redshrike (CC BY 3.0), ridipinto"),
}


# ------------------------------------------------------------------ impaginazione

class Foglio:
    """Impagina a 1× (tile, etichette), poi scala ×K e scrive le etichette alla scala finale."""

    def __init__(self):
        self.larg = 0
        self.righe = []   # (altezza, [(x, img, sfondo)], [(x, testo)])

    def riga(self, tiles, etichette=(), alt=None, gap=4, sfondo=None):
        x, pos = 4, []
        h = alt or max(t.shape[0] for t, _ in tiles) if tiles else (alt or 10)
        for t, sf in tiles:
            pos.append((x, t, sf))
            x += t.shape[1] + gap
        self.larg = max(self.larg, x + 4)
        self.righe.append((h, pos, list(etichette)))
        return x

    def disegna(self):
        lab = 12
        H = sum(h + lab + 6 for h, _, _ in self.righe) + 4
        can = np.zeros((H, self.larg, 4), np.uint8)
        can[...] = SFONDO
        testi = []
        y = 4
        for h, pos, et in self.righe:
            for (x, t, testo) in et:
                testi.append((x, y, testo))
            y += lab
            for x, t, sf in pos:
                if sf is not None:
                    can[y:y + t.shape[0], x:x + t.shape[1]] = sf
                can = px.sopra(can, t, x, y + h - t.shape[0])
            y += h + 6
        im = Image.fromarray(can).resize((self.larg * K, H * K), Image.NEAREST)
        d = ImageDraw.Draw(im)
        f = ImageFont.truetype(FONT, 22)
        for x, y, testo in testi:
            d.text((x * K, y * K - 2), testo, font=f, fill=(235, 232, 220))
        return im


def stringi(f, pad=2):
    """Ritaglia in orizzontale al contenuto (l'altezza resta quella della cella: piedi allineati)."""
    b = px.bbox(f)
    if b is None:
        return f
    x0, x1 = max(0, b[0] - pad), min(f.shape[1], b[2] + 1 + pad)
    return f[:, x0:x1]


def contact_sheet():
    fs = Foglio()
    for nome, (grezzi, scelti, titolo) in CONFRONTI.items():
        js, fr = carica_foglio(nome)
        src = [stringi(g) for g in grezzi()]
        der = [stringi(fr(a, i)) for a, i in scelti]
        tiles = [(s, SFONDO_SORG) for s in src] + [(d, None) for d in der]
        fs.riga(tiles, [(4, None, f"{titolo}. Fondo bruno: sorgente originale; poi gli stessi fotogrammi derivati")])
        tutte = [(stringi(fr(a, m["frames"] // 2)), None) for a, m in js["anims"].items()]
        fs.riga(tutte, [(4, None, f"{nome}: un fotogramma per animazione ({', '.join(js['anims'])})")])
    for var in ("sordina", "sordina_prima", "sordina_grave"):
        js, fr = carica_foglio(var)
        tiles = []
        for a, m in js["anims"].items():
            for i in range(m["frames"]):
                tiles.append((stringi(fr(a, i), 1), None))
        fs.riga(tiles, [(4, None, f"{var} (disegnata in codice, PROPRIO): tutti i fotogrammi "
                                  f"{' | '.join(f'{a} {m['frames']}' for a, m in js['anims'].items())}")], gap=2)
    # texture
    T = {k: px.carica(ROOT / f"assets/textures/ponte/{k}.png") for k in
         ("assi", "pietra", "parapetto", "campana", "campanella", "lanterna", "lanterna_luce")}
    bell = px.carica(ROOT / "assets/textures/sorgenti/bell-3.png")
    fs.riga([(T["assi"], None), (T["pietra"], None), (np.tile(T["parapetto"], (1, 2, 1)), None)],
            [(4, None, "assi.png e pietra.png 128×128 (ripetibili in x e y); parapetto.png 128×40 ripetuto due volte "
                       "(ripetibile in x, alfa)")])
    fs.riga([(bell, SFONDO_SORG), (T["campana"], None), (T["campanella"], None), (T["lanterna"], None),
             (T["lanterna_luce"], (10, 10, 16, 255))],
            [(4, None, "Fondo bruno: «Bell» di SomebodyLarr (CC0); poi campana e campanella ridipinte, "
                       "lanterna e la sua maschera emissiva")])
    im = fs.disegna()
    im.save(EV / "contact_sheet.png", optimize=True)
    return im.size


def coerenza():
    W, H = 480, 200
    can = np.zeros((H, W, 4), np.uint8)
    can[...] = (*rgb("0b1026"), 255)          # fondo piatto: niente cielo né mare
    assi = px.carica(ROOT / "assets/textures/ponte/assi.png")
    pietra = px.carica(ROOT / "assets/textures/ponte/pietra.png")
    par = px.carica(ROOT / "assets/textures/ponte/parapetto.png")
    lan = px.carica(ROOT / "assets/textures/ponte/lanterna.png")
    suolo_y = 112
    pav = np.tile(assi, (2, 4, 1))[: H - suolo_y, :W]
    pst = np.tile(pietra, (2, 1, 1))[: H - suolo_y, :128]
    can[suolo_y:, :] = pav
    can[suolo_y:, :128] = pst
    for x in range(0, W, 128):
        can = px.sopra(can, par, x, suolo_y - 40)
    can = px.sopra(can, lan, 132, suolo_y + 6 - 96)
    can = px.sopra(can, lan, 344, suolo_y + 6 - 96)
    piede = 176
    attori = [("kaelen", "idle_e", 0, False, 40), ("lyra", "idle_e", 0, False, 96), ("nove", "idle_e", 1, False, 146),
              ("sordina", "idle", 0, True, 262), ("sordina_prima", "idle", 2, True, 310),
              ("sordina_grave", "idle", 1, True, 362), ("campanaro", "idle", 0, True, 430)]
    for nome, anim, i, spec, x in attori:
        js, fr = carica_foglio(nome)
        f = fr(anim, i)
        ax, ay = js["anchor"]
        if spec:
            f = px.specchia(f)
            ax = js["frameW"] - 1 - ax
        can = px.sopra(can, f, x - ax, piede - ay)
    im = Image.fromarray(can).resize((W * K, H * K), Image.NEAREST)
    im.save(EV / "coerenza_ponte.png", optimize=True)
    return im.size


# ------------------------------------------------------------------ misure

def palette_png():
    a = np.zeros((1, len(PALETTE), 3), np.uint8)
    for i, h in enumerate(PALETTE):
        a[0, i] = rgb(h)
    p = EV / "palette_49.png"
    Image.fromarray(a, "RGB").save(p)
    sw = np.zeros((7 * 16, 7 * 16, 3), np.uint8)
    for i, h in enumerate(PALETTE):
        r, c = divmod(i, 7)
        sw[r * 16:(r + 1) * 16, c * 16:(c + 1) * 16] = rgb(h)
    Image.fromarray(sw, "RGB").save(EV / "palette_49_campionario.png")
    return p


def remap(path, pal):
    """ImageMagick: -remap sulla palette senza retino; conta i pixel opachi il cui colore cambia."""
    with tempfile.TemporaryDirectory() as d:
        out = Path(d) / "r.png"
        subprocess.run(["convert", str(path), "-dither", "None", "-remap", str(pal), f"PNG32:{out}"], check=True)
        a = np.array(Image.open(path).convert("RGBA"))
        b = np.array(Image.open(out).convert("RGBA"))
    m = a[..., 3] > 0
    return int((a[m, :3] != b[m, :3]).any(-1).sum()), int(m.sum())


def misure():
    pal = palette_png()
    prov = json.loads((ROOT / "assets/provenance/sprites.json").read_text(encoding="utf-8"))
    reg = {f["path"]: (v["id"], f["sha256"]) for v in prov["voci"] for f in v["files"]}
    out = {"palette": {"colori": len(PALETTE), "master": 42, "acciaio": ACCIAIO}, "file": {}, "altezze_px": {},
           "provenienza": {}}
    pngs = sorted([p for p in (ROOT / "assets/sprites").rglob("*.png") if "sorgenti" not in p.parts] +
                  list((ROOT / "assets/textures/ponte").glob("*.png")))
    for p in pngs:
        cambiati, opachi = remap(p, pal)
        a = np.array(Image.open(p).convert("RGBA"))
        out["file"][str(p.relative_to(ROOT))] = {
            "px": [a.shape[1], a.shape[0]], "pixel_opachi": opachi, "remap_pixel_cambiati": cambiati,
            "colori": int(len(np.unique(a[a[..., 3] > 0][:, :3], axis=0))),
            "alfa_valori": sorted(int(x) for x in np.unique(a[..., 3])),
        }
    for nome, anim in (("kaelen", "idle_s"), ("lyra", "idle_s"), ("nove", "idle_s"), ("campanaro", "idle"),
                       ("sordina", "idle"), ("sordina_prima", "idle"), ("sordina_grave", "idle")):
        js, fr = carica_foglio(nome)
        f = fr(anim, 0)
        b = px.bbox(f)
        out["altezze_px"][nome] = {"posa": f"{anim}[0]", "altezza": b[3] - b[1] + 1, "larghezza": b[2] - b[0] + 1,
                                   "metri_a_32px": round((b[3] - b[1] + 1) / 32, 2),
                                   "dal_suolo": js["anchor"][1] - b[3]}
    disco = [p for d in ("assets/sprites", "assets/textures") for p in (ROOT / d).rglob("*") if p.is_file()]
    senza = [str(p.relative_to(ROOT)) for p in disco if str(p.relative_to(ROOT)) not in reg]
    diversi = [str(p.relative_to(ROOT)) for p in disco if str(p.relative_to(ROOT)) in reg and
               hashlib.sha256(p.read_bytes()).hexdigest() != reg[str(p.relative_to(ROOT))][1]]
    out["provenienza"] = {"file_su_disco": len(disco), "senza_voce": senza, "sha256_diversi": diversi}
    (EV / "misure.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return out


if __name__ == "__main__":
    EV.mkdir(parents=True, exist_ok=True)
    print("contact_sheet", contact_sheet())
    print("coerenza_ponte", coerenza())
    m = misure()
    tot = sum(v["remap_pixel_cambiati"] for v in m["file"].values())
    print(json.dumps({"remap_pixel_cambiati_totali": tot, "file": len(m["file"]), "altezze": m["altezze_px"],
                      "provenienza": m["provenienza"]}, ensure_ascii=False, indent=1))
    if tot or m["provenienza"]["senza_voce"] or m["provenienza"]["sha256_diversi"]:
        sys.exit(1)
