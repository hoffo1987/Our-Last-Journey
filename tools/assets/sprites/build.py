#!/usr/bin/env python3
"""Costruisce sprite, atlanti e texture della vertical slice, con provenienza e frammento di manifesto.

Uso (dalla radice del repository):
    python3 -I tools/assets/sprites/fonti.py            # verifica che le sorgenti siano nel repo
    python3 -I tools/assets/sprites/build.py            # scrive gli asset qui sotto
    python3 -I tools/assets/manifest.py && python3 -I tools/assets/credits.py

Uscite:
  assets/sprites/lpc/{kaelen,lyra,nove}.png            CC-BY-SA 3.0 (derivati LPC, con LICENSE e CREDITS.txt)
  assets/sprites/campanaro.png                         CC-BY 3.0 (Golem di Redshrike ridipinto)
  assets/sprites/{sordina,sordina_prima,sordina_grave}.png   PROPRIO (disegnati in codice)
  assets/sprites/<nome>.json                           atlanti {image, frameW, frameH, anchor, anims}
  assets/textures/ponte/*.png, assets/textures/ponte.json    texture del diorama
  assets/provenance/sprites.json                       provenienza (L2) di ogni file scritto qui
  assets/manifest.d/sprites.json                       frammento di manifesto (gruppo atto1)
  tools/assets/sprites/solaris_49.hex                  palette estesa (master 42 + acciaio 7)

Controlli che fanno fallire la costruzione: un pixel opaco fuori palette, alfa non binaria,
fotogrammi di misura diversa, un'animazione senza fotogrammi.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import px  # noqa: E402
import eroi  # noqa: E402
import nove  # noqa: E402
import nemici  # noqa: E402
import ponte  # noqa: E402
import fonti  # noqa: E402
from palette import PALETTE  # noqa: E402

ROOT = HERE.parents[2]
PX_PER_METRO = ponte.PX_PER_METRO
GRUPPO = "atto1"
PROV = "assets/provenance/sprites.json"

# Tempi delle animazioni: (fps, loop). Gli eroi seguono i tempi LPC (passo a 10 fps).
TEMPI = {
    "walk": (10, True), "idle": (3, True), "attack": (12, False), "hurt": (10, False), "down": (8, False),
    "sfiato": (8, False),
    "carica": (8, False), "caricata": (4, True), "attacco": (12, False), "colpito": (10, False),
    "infranto": (3, True), "sconfitta": (8, False),
}
NOTE_ANIM = {
    "idle": "fermo che respira",
    "carica": "preparazione del colpo (D-15: il nemico annuncia l'attacco forte)",
    "caricata": "posa tenuta finché il colpo caricato non parte",
    "attacco": "colpo",
    "colpito": "primo fotogramma schiarito: un solo lampo (P5 ≤ 3 lampi/s)",
    "infranto": "stato Infranto (guscio incrinato, a terra); in ciclo",
    "sconfitta": "si spezza e cade; il renderer tiene l'ultimo fotogramma e lo dissolve in trasparenza",
    "sfiato": "Sfiato di NOVE: le canne d'organo scaricano vapore e calore",
    "down": "a terra (KO); il renderer tiene l'ultimo fotogramma",
    "hurt": "colpito",
    "attack": "attacco",
}


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def controlla(nome, a):
    assert a.dtype == np.uint8 and a.shape[2] == 4, nome
    al = np.unique(a[..., 3])
    if not set(al.tolist()) <= {0, 255}:
        raise SystemExit(f"{nome}: alfa non binaria {al}")
    n = px.fuori_palette(a)
    if n:
        raise SystemExit(f"{nome}: {n} pixel fuori palette")


def scrivi_png(a, dest, nome):
    controlla(nome, a)
    px.salva(a, ROOT / dest)
    return dest


def atlante(nome, anims, ordine, fw, fh, ancora, immagine_id, extra=None):
    righe, meta = [], {}
    for r, k in enumerate(ordine):
        fr = anims[k]
        if not fr:
            raise SystemExit(f"{nome}: animazione vuota {k}")
        righe.append(fr)
        base = k.split("_")[0]
        fps, loop = TEMPI[base]
        meta[k] = {"row": r, "frames": len(fr), "fps": fps, "loop": loop}
    sheet = px.griglia(righe, fw, fh)
    js = {"image": immagine_id, "frameW": fw, "frameH": fh, "anchor": list(map(int, ancora)),
          "pxPerMetro": PX_PER_METRO, "anims": meta}
    if extra:
        js.update(extra)
    return sheet, js


def altezza(f):
    b = px.bbox(f)
    return b[3] - b[1] + 1


def main():
    fonti.verifica()
    files = {}       # id voce -> lista di file {path, sha256, derivato_da}
    manifest = []
    misure = {}

    def registra(voce, path, derivato_da):
        files.setdefault(voce, []).append({"path": path, "sha256": sha(ROOT / path), "derivato_da": derivato_da})

    src = {s["path"]: s for s in fonti.tutte()}

    def sorgenti_di(*opere):
        return [p for p, s in src.items() if s["opera"] in opere and p.endswith(".png")]

    # ---------------------------------------------------------------- personaggi
    personaggi = [
        ("kaelen", eroi.kaelen, eroi.ORDINE_EROI, "assets/sprites/lpc/kaelen.png", "CC-BY-SA-3.0", "sprite-kaelen",
         sorgenti_di("wulax"), {"facing": "4 direzioni (righe n, w, s, e)"}),
        ("lyra", eroi.lyra, eroi.ORDINE_EROI, "assets/sprites/lpc/lyra.png", "CC-BY-SA-3.0", "sprite-lyra",
         sorgenti_di("lpc_base", "ulpc_robe", "ulpc_hair"), {"facing": "4 direzioni (righe n, w, s, e)"}),
        ("nove", nove.nove, nove.ORDINE, "assets/sprites/lpc/nove.png", "CC-BY-SA-3.0", "sprite-nove",
         sorgenti_di("skorpio"), {"facing": "4 direzioni; l'attacco solo w ed e (di fianco)"}),
        ("campanaro", nemici.campanaro, nemici.ORDINE_CAMPANARO, "assets/sprites/campanaro.png", "CC-BY-3.0",
         "sprite-campanaro", sorgenti_di("golem"), {"facing": "e (il renderer specchia per guardare a ovest)"}),
    ]
    for var in ("sordina", "sordina_prima", "sordina_grave"):
        personaggi.append((var, (lambda v=var: nemici.sordina(v)), nemici.ORDINE_SORDINA, f"assets/sprites/{var}.png",
                           "PROPRIO", "sprite-sordine", [],
                           {"facing": "e (il renderer specchia per guardare a ovest)",
                            "nota": "fluttua: l'ancora è il punto a terra sotto la campana"}))
    for nome, fn, ordine, dest, lic, voce, derivato, extra in personaggi:
        anims, (fw, fh), ancora = fn()
        img_id = f"sprite-{nome.replace('_', '-')}"
        extra = dict(extra)
        extra["note"] = {k: NOTE_ANIM[k.split("_")[0]] for k in ordine if k.split("_")[0] in NOTE_ANIM}
        sheet, js = atlante(nome, anims, ordine, fw, fh, ancora, img_id, extra)
        scrivi_png(sheet, dest, nome)
        jdest = f"assets/sprites/{nome}.json"
        (ROOT / jdest).write_text(json.dumps(js, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        registra(voce, dest, derivato + [f"tools/assets/sprites/{'eroi' if nome in ('kaelen', 'lyra') else ('nove' if nome == 'nove' else 'nemici')}.py"])
        registra("atlanti-sprite", jdest, ["tools/assets/sprites/build.py"])
        manifest.append({"id": img_id, "type": "image", "url": dest, "group": GRUPPO, "license": lic,
                         "provenance": f"{PROV}#{voce}"})
        manifest.append({"id": f"atlante-{nome.replace('_', '-')}", "type": "json", "url": jdest, "group": GRUPPO,
                         "license": "PROPRIO", "provenance": f"{PROV}#atlanti-sprite"})
        prima = ordine[0] if not ordine[0].startswith("walk") else "idle_s"
        misure[nome] = {"cella": [fw, fh], "foglio": [int(sheet.shape[1]), int(sheet.shape[0])],
                        "altezza_px": altezza(anims[prima][0]), "posa": prima,
                        "colori": int(len(np.unique(sheet[sheet[..., 3] > 0][:, :3], axis=0)))}

    # ---------------------------------------------------------------- texture del ponte
    tex = ponte.tutte()
    tex_meta = {
        "assi": {"wrap": "repeat", "metri": [4, 4], "uso": "tavolato del ponte"},
        "pietra": {"wrap": "repeat", "metri": [4, 4], "uso": "lastricato delle rampe e delle teste del ponte"},
        "parapetto": {"wrap": "repeat-x", "metri": [4, 1.25], "alfa": True,
                      "uso": "parapetto: piano verticale ai bordi del tavolato, piede a y = 40"},
        "campana": {"wrap": "clamp", "alfa": True, "uso": "campana appesa agli archi (billboard), ancora all'anello"},
        "campanella": {"wrap": "clamp", "alfa": True, "uso": "campanella inclinata (billboard), ancora all'anello"},
        "lanterna": {"wrap": "clamp", "alfa": True, "uso": "lampione (billboard), ancora al piede",
                     "emissiva": "tex-ponte-lanterna-luce"},
        "lanterna_luce": {"wrap": "clamp", "alfa": True,
                          "uso": "maschera emissiva del lampione: vetri accesi, il resto trasparente (= nero)"},
    }
    voce_tex = {"campana": "texture-campane", "campanella": "texture-campane"}
    for k, a in tex.items():
        dest = f"assets/textures/ponte/{k}.png"
        scrivi_png(a, dest, k)
        tid = f"tex-ponte-{k.replace('_', '-')}"
        h, w = a.shape[:2]
        m = tex_meta[k]
        m.update({"image": tid, "px": [w, h]})
        if "metri" not in m:
            m["metri"] = [round(w / PX_PER_METRO, 3), round(h / PX_PER_METRO, 3)]
        if k in ("campana", "campanella"):
            b = px.bbox(a)
            m["ancora"] = [int((b[0] + b[2]) // 2), 0]
        elif k == "lanterna":
            m["ancora"] = [9, h - 1]
        voce = voce_tex.get(k, "texture-ponte")
        derivato = (["assets/textures/sorgenti/bell-3.png", "tools/assets/sprites/ponte.py"]
                    if voce == "texture-campane" else ["tools/assets/sprites/ponte.py"])
        registra(voce, dest, derivato)
        manifest.append({"id": tid, "type": "image", "url": dest, "group": GRUPPO, "license": "PROPRIO",
                         "provenance": f"{PROV}#{voce}"})
        misure[f"tex_{k}"] = {"px": [w, h], "colori": int(len(np.unique(a[a[..., 3] > 0][:, :3], axis=0)))}
    pj = {"pxPerMetro": PX_PER_METRO, "filtro": "nearest",
          "nota": "Scala comune a sprite e texture: 32 px = 1 m. Niente cielo né mare: li disegna il renderer.",
          "texture": tex_meta}
    (ROOT / "assets/textures/ponte.json").write_text(json.dumps(pj, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    registra("atlanti-sprite", "assets/textures/ponte.json", ["tools/assets/sprites/build.py"])
    manifest.append({"id": "ponte-texture", "type": "json", "url": "assets/textures/ponte.json", "group": GRUPPO,
                     "license": "PROPRIO", "provenance": f"{PROV}#atlanti-sprite"})

    # ---------------------------------------------------------------- crediti LPC, palette
    crediti_lpc()
    registra("atlanti-sprite", "assets/sprites/lpc/CREDITS.txt", ["tools/assets/sprites/build.py", "tools/assets/sprites/fonti.py"])
    registra("lpc-licenza", "assets/sprites/lpc/LICENSE", [fonti.LICENZA_TESTO[1]])
    (HERE / "solaris_49.hex").write_text("\n".join(PALETTE) + "\n", encoding="utf-8")

    # ---------------------------------------------------------------- sorgenti
    for s in fonti.tutte():
        registra(fonti_voce(s["opera"]), s["path"], [f"{s['url']} ({s['origine']})"])

    scrivi_provenienza(files)
    (ROOT / "assets/manifest.d").mkdir(parents=True, exist_ok=True)
    (ROOT / "assets/manifest.d/sprites.json").write_text(
        json.dumps({"assets": manifest}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"file": sum(len(v) for v in files.values()), "manifesto": len(manifest), "misure": misure},
                     ensure_ascii=False, indent=1))


def fonti_voce(opera):
    return {"lpc_base": "lpc-base", "wulax": "lpc-wulax", "ulpc_robe": "ulpc-veste", "ulpc_hair": "ulpc-capelli",
            "skorpio": "skorpio-armor2", "golem": "lpc-golem", "campana": "oga-bell"}[opera]


def crediti_lpc():
    O = fonti.OPERE
    righe = [
        "Solaris Fracta: sprite derivati da Liberated Pixel Cup (LPC) e dintorni",
        "=" * 72,
        "",
        "Tutti i PNG di questa cartella (e delle sue sottocartelle) sono rilasciati con licenza",
        "Creative Commons Attribuzione - Condividi allo stesso modo 3.0 Unported (CC BY-SA 3.0),",
        "il cui testo integrale è nel file LICENSE accanto a questo. Le opere originali sono state",
        "offerte dagli autori anche con altre licenze (GPL 3.0, OGA-BY 3.0): qui si usa CC BY-SA 3.0.",
        "",
        "Modifiche di Solaris Fracta: composizione degli strati, ricolorazione con mappe a gradiente",
        "sulla palette del gioco (D-13), contorni uniformati, aggiunte disegnate a mano o in codice",
        "(canne d'organo, padiglione, nucleo e vapore di NOVE; luce dell'incantesimo di Lyra),",
        "respiro dell'idle. Programmi: tools/assets/sprites/ (eroi.py, nove.py, build.py).",
        "",
        "Crediti per file",
        "-" * 72,
        "",
        "kaelen.png",
        f"  - {O['wulax']['autori']}",
        f"    {O['wulax']['opera']} - {O['wulax']['fonte']}",
        "    File usati: BODY_male, BODY_human (basi di Redshrike, come da README dell'archivio),",
        "    FEET/LEGS/TORSO/HANDS plate_armor, TORSO_chain_armor_jacket_purple, HEAD_hair_blonde",
        "    (walkcycle, slash, hurt) e WEAPON_longsword 192x192 dell'expansion pack 0.04.",
        "",
        "lyra.png",
        f"  - {O['lpc_base']['autori']}: female_walkcycle, female_spellcast, female_hurt",
        f"    {O['lpc_base']['opera']} - {O['lpc_base']['fonte']}",
        "    (CREDITS.TXT dell'archivio, sezione «Stephen Challener (AKA Redshrike)», copiato in",
        "    sorgenti/lpc_base/CREDITS.TXT)",
        f"  - {O['ulpc_robe']['autori']}: veste (torso/clothes/robe/female, walk, spellcast, hurt)",
        f"    {O['ulpc_robe']['opera']} - {O['ulpc_robe']['fonte']}",
        f"  - {O['ulpc_hair']['autori']}: capelli lunghi (hair/long/adult, walk, spellcast, hurt)",
        f"    {O['ulpc_hair']['opera']} - {O['ulpc_hair']['fonte']}",
        "",
        "nove.png",
        f"  - {O['skorpio']['autori']}: Armor2Walk, Armor2Shoot, Armor2Hurt",
        f"    {O['skorpio']['opera']} - {O['skorpio']['fonte']}",
        "    (License.txt dell'archivio: «Skorpio's Sprite Pack (C) 2012, Released under CC-BY-SA 3.0",
        "    and GNU GPL 3», copiato in sorgenti/skorpio/License.txt)",
        "",
        "Le sorgenti non modificate sono in sorgenti/, con gli URL e gli sha256 registrati in",
        "assets/provenance/sprites.json.",
        "",
    ]
    (ROOT / "assets/sprites/lpc/CREDITS.txt").write_text("\n".join(righe), encoding="utf-8")


def scrivi_provenienza(files):
    O = fonti.OPERE
    SF = "Solaris Fracta"

    def da_opera(k, vid):
        o = O[k]
        note = o["note"] + " Prove di licenza: " + ", ".join(o["prove"]) + "."
        return {"id": vid, "opera": o["opera"], "autori": o["autori"], "licenza": o["licenza"], "fonte": o["fonte"],
                "note": note, "files": files.get(vid, [])}

    voci = [
        da_opera("lpc_base", "lpc-base"),
        da_opera("wulax", "lpc-wulax"),
        da_opera("ulpc_robe", "ulpc-veste"),
        da_opera("ulpc_hair", "ulpc-capelli"),
        da_opera("skorpio", "skorpio-armor2"),
        da_opera("golem", "lpc-golem"),
        da_opera("campana", "oga-bell"),
        {"id": "lpc-licenza", "opera": "Testo legale CC BY-SA 3.0 Unported (LICENSE della cartella LPC)",
         "autori": "Creative Commons", "licenza": "Testo di licenza riprodotto come richiesto dalla CC BY-SA 3.0 §4(a)",
         "fonte": fonti.LICENZA_TESTO[1],
         "note": f"Scaricato da {fonti.LICENZA_TESTO[1]} (sha256 {fonti.LICENZA_TESTO[2]}); accompagna i derivati "
                 "CC BY-SA di assets/sprites/lpc/ (D-13).",
         "files": files.get("lpc-licenza", [])},
        {"id": "sprite-kaelen", "opera": "Kaelen, cavaliere (sprite del gioco)",
         "autori": f"{O['wulax']['autori']}; composizione e ricolorazione: {SF}",
         "licenza": "CC-BY-SA-3.0", "fonte": "tools/assets/sprites/eroi.py",
         "note": "Derivato LPC: strati di wulax ricolorati per materiale (acciaio D-13, cobalto, castano, pelle), "
                 "spadone segmentato in lama d'acciaio ed elsa d'ottone, idle a respiro, contorni uniformati. "
                 "Voci delle sorgenti: lpc-wulax, lpc-base.",
         "files": files.get("sprite-kaelen", [])},
        {"id": "sprite-lyra", "opera": "Lyra, maga (sprite del gioco)",
         "autori": f"{O['lpc_base']['autori']}; {O['ulpc_robe']['autori']}; {O['ulpc_hair']['autori']}; "
                   f"composizione, ricolorazione e luce dell'incantesimo: {SF}",
         "licenza": "CC-BY-SA-3.0", "fonte": "tools/assets/sprites/eroi.py",
         "note": "Derivato LPC: base femminile, veste ricolorata blu notte, capelli rame (mappa per rango sulla "
                 "palette), piedi ridipinti a stivaletti di cuoio, luce cobalto dell'incantesimo disegnata in codice. "
                 "Voci delle sorgenti: lpc-base, ulpc-veste, ulpc-capelli.",
         "files": files.get("sprite-lyra", [])},
        {"id": "sprite-nove", "opera": "NOVE, cantomeccanico della Serie Elegy (sprite del gioco)",
         "autori": f"{O['skorpio']['autori']}; ridipintura, canne d'organo, padiglione, nucleo e vapore: {SF}",
         "licenza": "CC-BY-SA-3.0", "fonte": "tools/assets/sprites/nove.py",
         "note": "Derivato da Armor2 di Skorpio, ridipinto in ottone; il visore diventa vetro turchese, la luce "
                 "rossa diventa l'oblò del nucleo Aether che pulsa; arma sostituita da un padiglione d'ottone; "
                 "canne d'organo di stagno e somiere sulla schiena; animazione «sfiato». Voce della sorgente: "
                 "skorpio-armor2.",
         "files": files.get("sprite-nove", [])},
        {"id": "sprite-campanaro", "opera": "Campanaro Sordo (sprite del gioco)",
         "autori": f"{O['golem']['autori']}; ridipintura in ferro e campana-elmo: {SF}",
         "licenza": "CC-BY-3.0", "fonte": "tools/assets/sprites/nemici.py",
         "note": "Derivato dal Golem LPC: la pietra diventa ferro brunito (tabella di colori), la testa a cuspide "
                 "è sostituita da una campana-elmo disegnata in codice con feritoia viola. Voce della sorgente: "
                 "lpc-golem.",
         "files": files.get("sprite-campanaro", [])},
        {"id": "sprite-sordine", "opera": "Sordine: sordina, sordina_prima, sordina_grave (sprite del gioco)",
         "autori": SF, "licenza": "PROPRIO", "fonte": "tools/assets/sprites/nemici.py",
         "note": "Disegnate interamente in codice (rasterizzatore di campane e velo), senza sorgenti esterne.",
         "files": files.get("sprite-sordine", [])},
        {"id": "texture-ponte", "opera": "Texture del Ponte dei Rintocchi (tavolato, lastricato, parapetto, lampione)",
         "autori": SF, "licenza": "PROPRIO", "fonte": "tools/assets/sprites/ponte.py",
         "note": "Generate in codice con seme fisso sulle rampe della palette (32 px per metro).",
         "files": files.get("texture-ponte", [])},
        {"id": "texture-campane", "opera": "Campane del ponte (campana, campanella)",
         "autori": f"{O['campana']['autori']} (Bell, CC0); ridipintura a rampa ottone: {SF}",
         "licenza": "PROPRIO", "fonte": "tools/assets/sprites/ponte.py",
         "note": "Derivate dalla «Bell» di SomebodyLarr (CC0 1.0, voce oga-bell): mappa a gradiente sulla rampa "
                 "ottone, collare in ferro, contorno uniforme; le due figure del file sono separate.",
         "files": files.get("texture-campane", [])},
        {"id": "atlanti-sprite", "opera": "Atlanti degli sprite, metadati delle texture e crediti LPC",
         "autori": SF, "licenza": "PROPRIO", "fonte": "tools/assets/sprites/build.py",
         "note": "File di dati generati: griglia, ancora, animazioni (riga, fotogrammi, fps, ciclo), scala.",
         "files": files.get("atlanti-sprite", [])},
    ]
    (ROOT / PROV).write_text(json.dumps({"voci": voci}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
