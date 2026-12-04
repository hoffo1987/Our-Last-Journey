#!/usr/bin/env python3
"""Beat sheet del Gate 0: validazione, tempi, controlli, curva d'intensità e tabella del one-pager.

Fonte di verità: docs/gate0/beats.json (schema in docs/gate0/revisione/BRIEF_REVISIONE.md §2,
decisione D-32). Lo strumento:

1. valida lo schema (campi, tipi, id unici, percorso ammesso, intensità 0–10);
2. calcola inizio e durata di ogni beat sul percorso completo e sul percorso minimo, la durata per
   atto, i totali, il completo con un tentativo in più sulla fase più lunga del boss, la quota di
   lettura, le righe 1–3 di N3 e le battute di battaglia;
3. controlla con PASS/FAIL i vincoli di D-32 e di N3, i quattro incontri obbligatori, l'ordine
   «insegna prima di verifica», al massimo 3 regole nuove nel boss, il tetto di voci nuove per beat
   (pilastro «Brevità densa»), che combattimento e puzzle stiano ai centri delle bande di TARGET
   (C8, C9, T4), che ogni cambio di luogo abbia un tempo di cammino, e la valle ≤ 3 fra il primo e
   l'ultimo picco ≥ 7 sul percorso minimo, più alcuni controlli di coerenza del file;
4. riporta, senza esito, tre righe informative: lo scenario prudente dei tempi (TARGET T1), il tetto
   efficace del percorso completo e la stima della riga 4 di N3 (interfaccia), che somma l'interfaccia
   bloccante di beats.json, le tabelle a schermo di NARRATIVA_STRUTTURA.md e docs/gate0/interfaccia.json;
5. scrive docs/gate0/curva_intensita.svg (due curve: completo e minimo) e la tabella dei beat con il
   riepilogo dei numeri in docs/gate0/ONE_PAGER.md, fra <!-- beats:inizio --> e <!-- beats:fine -->.

Uso:
    python3 -I tools/gate0/beats.py [percorso_beats.json] [--svg FILE] [--one-pager FILE] [--solo-controlli]

Codice d'uscita: 0 se tutti i controlli passano; 1 se il file manca o non è valido, se un controllo
fallisce o se il one-pager non ha i marcatori.

Regole di conteggio (BRIEF §2), applicate alla lettera:
- percorso minimo = beat obbligatori + i beat di un finale fra A e B; percorso completo = obbligatori +
  opzionali + i beat di un finale fra A, B e C. «Il finale più lungo» si legge come caso peggiore per
  ciascuna misura: per i tempi vince il finale che dà la durata maggiore, per N3 quello che dà più
  parole. Lo strumento dice quale ha scelto.
- tempo di un beat = (parole_obbligatorie + parole_interfaccia_bloccante [+ parole_opzionali sul
  completo]) ÷ parole al minuto + combattimento_s + puzzle_s + attraversamento_s
  + decisioni × s_decisione_frammento + s_scelta_finale se c'è la scelta finale.
- le parole_battaglia non entrano nel tempo (stanno già nel combattimento).
- decisioni e Frammenti di un beat valgono su ogni percorso che contiene il beat: un Frammento
  raggiungibile solo con un'azione opzionale va messo in un beat «opzionale».
- un tentativo in più = la fase del boss più lunga (combattimento_s), come scrive D-32. La ripresa fra
  la sconfitta e il primo comando (T6, al massimo 10 secondi) non entra nel vincolo: lo strumento la
  riporta a parte, come margine da tenere.
- «insegna prima di verifica»: una meccanica in `verifica` deve comparire in `insegna` di un beat
  precedente sullo stesso percorso; il controllo gira sulle cinque varianti (minimo con A o B,
  completo con A, B o C), perché ciò che s'insegna in un beat opzionale non vale sul minimo.
  Unica eccezione, il Controcanto (MECCANICHE_FACOLTATIVE): si sblocca con il patto del falò (D-21),
  quindi su un percorso minimo che non lo insegna non esiste e non si verifica. Sul completo, che
  contiene tutti gli opzionali, e su ogni percorso che lo insegna, vale la regola di tutte le altre.
- regole nuove nel boss = voci di `insegna` dei beat con fase_boss che nessun beat precedente ha
  insegnato, sul percorso minimo e sul completo.
- i tempi si confrontano con i vincoli dopo l'arrotondamento al secondo, cioè come si leggono.
- centri delle bande (BRIEF §2: «combattimento_s è il valore centrale della banda»): per E2, E3 e le due
  fasi del boss conta combattimento_s; per E1 conta la durata intera dei suoi beat, perché F1 cade
  dentro lo scontro e TEL misura E1 dall'ingresso alla vittoria, lettura e decisione comprese (TARGET
  C8). Il puzzle è la somma di puzzle_s sul percorso minimo, confrontata con il centro di T4.
  Tolleranza: TOLLERANZA_CENTRO_S, perché le parole dentro E1 spostano la sua durata di qualche secondo.
- voci nuove per beat = voci di `insegna` che nessun beat precedente sullo stesso percorso ha insegnato.
  Tetti (TETTO_VOCI): un tempo del tutorial (beat dell'incontro E1) 4; un beat che verifica qualcosa 2;
  ogni altro beat 3. Il boss ha in più il tetto di 3 regole nuove in tutto.
- cammino: su ogni variante di percorso, dove due beat consecutivi hanno `luogo` diverso, almeno uno dei
  due deve avere attraversamento_s > 0. Il tetto per singolo passaggio è TARGET T7 e lo misura il bot.
- scenario prudente (informativo): completo nel caso peggiore, più la fase più lunga del boss e la
  ripresa di T6, più la lettura a PRUDENTE_PAROLE_AL_MINUTO, un ritorno indietro, la sosta nell'Archivio;
  poi la stessa cosa con una sconfitta anche in E3. Non cambia il codice d'uscita: D-32 fissa i vincoli.
"""
from __future__ import annotations

import argparse
import os
import json
import math
import re
import sys
from pathlib import Path

RADICE = Path(__file__).resolve().parents[2]
BEATS_PREDEFINITO = RADICE / "docs" / "gate0" / "beats.json"
SVG_PREDEFINITO = RADICE / "docs" / "gate0" / "curva_intensita.svg"
ONE_PAGER_PREDEFINITO = RADICE / "docs" / "gate0" / "ONE_PAGER.md"
INTERFACCIA_PREDEFINITA = RADICE / "docs" / "gate0" / "interfaccia.json"
NARRATIVA_PREDEFINITA = RADICE / "docs" / "gate0" / "NARRATIVA_STRUTTURA.md"
MARCA_INIZIO = "<!-- beats:inizio -->"
MARCA_FINE = "<!-- beats:fine -->"

# ------------------------------------------------------------------ vincoli (D-32, TARGET rev. 4)
COMPLETO_MAX_S = 23 * 60          # percorso completo senza sconfitte
COMPLETO_RIPRESA_MAX_S = 25 * 60  # con un tentativo in più sulla fase più lunga del boss
MINIMO_S = (17 * 60, 21 * 60)     # percorso minimo
ATTI_S = {1: (4 * 60 + 30, 6 * 60), 2: (7 * 60, 9 * 60), 3: (7 * 60, 8 * 60 + 30)}  # sul completo
LETTURA_MAX = 0.40                # quota di lettura sul percorso completo
N3_MAX = {1: 750, 2: 1200, 3: 2600}
BATTAGLIA_MAX = 250
INTERFACCIA_MAX = 400             # N3 riga 4: si misura al Gate 3 sul testo vero (qui informativo)
INCONTRI_OBBLIGATORI = 4
BOSS_REGOLE_NUOVE_MAX = 3
PICCO_MIN = 7
VALLE_MAX = 3
RIPRESA_S = 10                    # T6
# bande di TARGET: il modello usa i loro centri (BRIEF §2). Chiave: (incontro, fase del boss)
BANDE_INCONTRO = {
    ("E1", None): (150, 210, "C8"),   # a tempo di parete: F1 cade dentro lo scontro
    ("E2", None): (60, 120, "C8"),
    ("E3", None): (90, 150, "C8"),
    ("E4", 1): (90, 150, "C9 Fase 1"),
    ("E4", 2): (150, 180, "C9 Fase 2"),
}
INCONTRI_A_PARETE = {"E1"}        # lettura e decisione cadono dentro lo scontro (TARGET C8)
PUZZLE_S = (120, 240)             # T4: mediana 2–4 min
TOLLERANZA_CENTRO_S = 5
TETTO_VOCI = {"tutorial": 4, "prova": 2, "altro": 3}   # pilastro «Brevità densa» (ONE_PAGER)
# scenario prudente, solo informativo (TARGET T1)
PRUDENTE_PAROLE_AL_MINUTO = 150
PRUDENTE_RITORNO_S = 40           # un ritorno indietro dopo un avviso di NOVE (NARRATIVA §8.5)
PRUDENTE_SOSTE_S = {"III.01": 20}  # l'Archivio guardato per 20 s invece del solo cammino
INTERFACCIA_PROPOSTA = 600        # riga 4 proposta al cliente (REVISIONE_CLIENTE §2), non in vigore
# meccaniche che si sbloccano solo con un contenuto opzionale: su un percorso che non le insegna non si verificano
MECCANICHE_FACOLTATIVE = {"Controcanto": "si sblocca con il patto del falò, D-21"}

PERCORSI = ("obbligatorio", "opzionale", "finale:A", "finale:B", "finale:C")
FRAMMENTI = tuple(f"F{i}" for i in range(1, 8))
ATTO_ROMANO = {1: "I", 2: "II", 3: "III"}

INT, NUM, STR, BOOL, LISTA_STR = "intero ≥ 0", "numero ≥ 0", "testo", "vero/falso", "lista di testi"
CAMPI_BEAT = {
    "id": STR, "atto": "atto", "titolo": STR, "luogo": STR, "percorso": "percorso",
    "parole_obbligatorie": INT, "parole_opzionali": INT, "parole_interfaccia_bloccante": INT,
    "parole_battaglia": INT, "incontro": "incontro", "combattimento_s": NUM, "fase_boss": "fase",
    "puzzle_s": NUM, "attraversamento_s": NUM, "decisioni_frammento": INT, "scelta_finale": BOOL,
    "intensita": "intensita", "insegna": LISTA_STR, "verifica": LISTA_STR, "frammenti": "frammenti",
    "salvataggio": BOOL, "note": STR,
}
CAMPI_PARAMETRI = ("parole_al_minuto", "s_decisione_frammento", "s_scelta_finale")


class ErroreIngresso(Exception):
    """File mancante, JSON illeggibile o schema non valido: niente calcoli."""


# ------------------------------------------------------------------ utilità
def e_intero(v):
    return isinstance(v, int) and not isinstance(v, bool)


def e_numero(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def secondi(x):
    """Arrotonda al secondo (metà per eccesso)."""
    return int(math.floor(x + 0.5))


def mmss(x):
    s = secondi(x)
    return f"{s // 60}:{s % 60:02d}"


def num(n):
    """Intero con il punto delle migliaia, all'italiana (1.467)."""
    return f"{int(n):,}".replace(",", ".")


def perc(q):
    """Quota in percento con la virgola decimale (18,5 %)."""
    return f"{q * 100:.1f}".replace(".", ",") + " %"


def quota_lettura(v):
    return v["lettura"] / v["totale"] if v["totale"] > 0 else 0.0


def intervallo(valori):
    """«8:11–8:20» se i valori differiscono al secondo, altrimenti un solo tempo."""
    lo, hi = min(valori), max(valori)
    return mmss(hi) if secondi(lo) == secondi(hi) else f"{mmss(lo)}–{mmss(hi)}"


def xml(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def md(s):
    return str(s).replace("|", "\\|").replace("\n", " ")


# ------------------------------------------------------------------ validazione
def valida(dati):
    """Restituisce (errori, avvisi). Gli errori bloccano i calcoli."""
    errori, avvisi = [], []
    if not isinstance(dati, dict):
        return ["il file non contiene un oggetto JSON"], avvisi
    for k in dati:
        if k not in ("versione", "parametri", "beats", "varianti"):
            avvisi.append(f"campo di primo livello sconosciuto: «{k}»")
    if dati.get("versione") != 2 or not e_intero(dati.get("versione")):
        errori.append(f"«versione» deve essere 2 (trovato {dati.get('versione')!r})")

    par = dati.get("parametri")
    if not isinstance(par, dict):
        errori.append("«parametri» manca o non è un oggetto")
    else:
        for k in CAMPI_PARAMETRI:
            if k not in par:
                errori.append(f"parametri: manca «{k}»")
            elif not e_numero(par[k]) or par[k] < 0:
                errori.append(f"parametri.{k}: deve essere un numero ≥ 0 (trovato {par[k]!r})")
        if e_numero(par.get("parole_al_minuto")) and par["parole_al_minuto"] <= 0:
            errori.append("parametri.parole_al_minuto: deve essere maggiore di zero")
        for k in par:
            if k not in CAMPI_PARAMETRI:
                avvisi.append(f"parametri: campo sconosciuto «{k}»")

    beats = dati.get("beats")
    if not isinstance(beats, list) or not beats:
        errori.append("«beats» manca o è una lista vuota")
        beats = []
    visti = {}
    for i, b in enumerate(beats):
        dove = f"beats[{i}]"
        if not isinstance(b, dict):
            errori.append(f"{dove}: non è un oggetto")
            continue
        if isinstance(b.get("id"), str) and b["id"].strip():
            dove = f"beat {b['id']}"
        for campo, tipo in CAMPI_BEAT.items():
            if campo not in b:
                errori.append(f"{dove}: manca «{campo}»")
                continue
            v = b[campo]
            male = None
            if tipo == STR:
                if not isinstance(v, str):
                    male = "deve essere un testo"
                elif campo in ("id", "titolo") and not v.strip():
                    male = "non può essere vuoto"
            elif tipo == INT:
                if not e_intero(v) or v < 0:
                    male = "deve essere un intero ≥ 0"
            elif tipo == NUM:
                if not e_numero(v) or v < 0:
                    male = "deve essere un numero ≥ 0"
            elif tipo == BOOL:
                if not isinstance(v, bool):
                    male = "deve essere true o false"
            elif tipo == LISTA_STR:
                if not isinstance(v, list) or not all(isinstance(x, str) and x.strip() for x in v):
                    male = "deve essere una lista di testi non vuoti"
                elif len(set(v)) != len(v):
                    avvisi.append(f"{dove}: «{campo}» contiene voci ripetute")
            elif tipo == "atto":
                if not e_intero(v) or v not in (1, 2, 3):
                    male = "deve essere 1, 2 o 3"
            elif tipo == "percorso":
                if v not in PERCORSI:
                    male = "deve essere uno di " + ", ".join(f"«{p}»" for p in PERCORSI)
            elif tipo == "incontro":
                if v is not None and (not isinstance(v, str) or not v.strip()):
                    male = "deve essere null o un testo non vuoto"
            elif tipo == "fase":
                if v is not None and (not e_intero(v) or v not in (1, 2)):
                    male = "deve essere null, 1 o 2"
            elif tipo == "intensita":
                if not e_numero(v) or not 0 <= v <= 10:
                    male = "deve essere un numero fra 0 e 10"
            elif tipo == "frammenti":
                if not isinstance(v, list) or not all(isinstance(x, str) and re.fullmatch(r"F[1-7]", x) for x in v):
                    male = "deve essere una lista di id da F1 a F7"
            if male:
                errori.append(f"{dove}: «{campo}» {male} (trovato {v!r})")
        for campo in b:
            if campo not in CAMPI_BEAT:
                avvisi.append(f"{dove}: campo sconosciuto «{campo}»")
        bid = b.get("id")
        if isinstance(bid, str) and bid.strip():
            if bid in visti:
                errori.append(f"id ripetuto: «{bid}» (beats[{visti[bid]}] e beats[{i}])")
            else:
                visti[bid] = i
        # coerenza interna del beat (solo se i tipi sono già giusti)
        if all(k in b for k in ("incontro", "combattimento_s", "fase_boss", "percorso")):
            inc, comb, fase = b["incontro"], b["combattimento_s"], b["fase_boss"]
            if e_numero(comb):
                if comb > 0 and inc is None:
                    errori.append(f"{dove}: combattimento_s > 0 richiede un «incontro»")
                if inc is not None and comb <= 0:
                    errori.append(f"{dove}: un «incontro» richiede combattimento_s > 0")
            if fase is not None and inc is None:
                errori.append(f"{dove}: «fase_boss» richiede un «incontro»")
            if b["percorso"] == "opzionale":
                for k in ("parole_obbligatorie", "parole_interfaccia_bloccante"):
                    if e_intero(b.get(k)) and b[k] > 0:
                        errori.append(f"{dove}: un beat opzionale mette tutte le parole in «parole_opzionali» ({k} = {b[k]})")
        if e_intero(b.get("decisioni_frammento")) and isinstance(b.get("frammenti"), list):
            if b["decisioni_frammento"] != len(b["frammenti"]):
                avvisi.append(f"{dove}: decisioni_frammento ({b['decisioni_frammento']}) diverso dal numero di frammenti ({len(b['frammenti'])})")

    varianti = dati.get("varianti", [])
    if not isinstance(varianti, list):
        errori.append("«varianti» deve essere una lista")
        varianti = []
    vid = set()
    for j, v in enumerate(varianti):
        dove = f"varianti[{j}]"
        if not isinstance(v, dict):
            errori.append(f"{dove}: non è un oggetto")
            continue
        if not isinstance(v.get("id"), str) or not v.get("id", "").strip():
            errori.append(f"{dove}: «id» deve essere un testo non vuoto")
        elif v["id"] in vid:
            errori.append(f"{dove}: id ripetuto «{v['id']}»")
        else:
            vid.add(v["id"])
        if not e_intero(v.get("parole")) or v.get("parole", -1) < 0:
            errori.append(f"{dove}: «parole» deve essere un intero ≥ 0 (trovato {v.get('parole')!r})")
        if not isinstance(v.get("nota"), str):
            errori.append(f"{dove}: «nota» deve essere un testo")
        for k in v:
            if k not in ("id", "parole", "nota"):
                avvisi.append(f"{dove}: campo sconosciuto «{k}»")
    return errori, avvisi


# ------------------------------------------------------------------ calcolo
def sequenza(beats, completo, finale):
    ammessi = {"obbligatorio", f"finale:{finale}"} | ({"opzionale"} if completo else set())
    return [b for b in beats if b["percorso"] in ammessi]


def parole_lette(b, completo):
    return b["parole_obbligatorie"] + b["parole_interfaccia_bloccante"] + (b["parole_opzionali"] if completo else 0)


def durata_beat(b, completo, par):
    lettura = parole_lette(b, completo) / par["parole_al_minuto"] * 60
    resto = (b["combattimento_s"] + b["puzzle_s"] + b["attraversamento_s"]
             + b["decisioni_frammento"] * par["s_decisione_frammento"]
             + (par["s_scelta_finale"] if b["scelta_finale"] else 0))
    return lettura + resto, lettura


def percorso(beats, completo, finale, par):
    """Sequenza con inizio e durata di ogni beat, totali e durate per atto."""
    t, lettura_tot, righe, atti = 0.0, 0.0, [], {1: 0.0, 2: 0.0, 3: 0.0}
    for b in sequenza(beats, completo, finale):
        d, lett = durata_beat(b, completo, par)
        righe.append({"beat": b, "inizio": t, "durata": d})
        atti[b["atto"]] += d
        t += d
        lettura_tot += lett
    return {"completo": completo, "finale": finale, "righe": righe, "totale": t,
            "lettura": lettura_tot, "atti": atti}


def scegli(varianti, chiave):
    """Il caso peggiore: la variante col valore più alto (a parità, l'ordine A, B, C)."""
    return max(varianti, key=lambda v: (chiave(v), -"ABC".index(v["finale"])))


def estremi(righe):
    """Picchi e valli interni: corse di beat consecutivi con la stessa intensità, confrontate con le vicine."""
    corse = []
    for r in righe:
        v = r["beat"]["intensita"]
        if corse and corse[-1]["valore"] == v:
            corse[-1]["righe"].append(r)
        else:
            corse.append({"valore": v, "righe": [r]})
    picchi, valli = [], []
    for k in range(1, len(corse) - 1):
        a, c, d = corse[k - 1]["valore"], corse[k]["valore"], corse[k + 1]["valore"]
        if c > a and c > d:
            picchi.append(corse[k]["righe"][0])
        elif c < a and c < d:
            valli.append(corse[k]["righe"][0])
    return picchi, valli


def valle_fra_picchi(righe):
    """Cerca una valle ≤ VALLE_MAX fra il primo e l'ultimo picco ≥ PICCO_MIN. Restituisce (ok, dettaglio, riga_valle)."""
    idx = [i for i, r in enumerate(righe) if r["beat"]["intensita"] >= PICCO_MIN]
    if len(idx) < 2:
        return False, f"meno di due beat con intensità ≥ {PICCO_MIN}", None
    primo, ultimo = idx[0], idx[-1]
    dentro = [r for r in righe[primo + 1:ultimo] if r["beat"]["intensita"] <= VALLE_MAX]
    p, u = righe[primo], righe[ultimo]
    tra = f"fra {p['beat']['id']} ({mmss(p['inizio'])}, {p['beat']['intensita']:g}) e {u['beat']['id']} ({mmss(u['inizio'])}, {u['beat']['intensita']:g})"
    if not dentro:
        return False, f"nessun beat ≤ {VALLE_MAX} {tra}", None
    v = min(dentro, key=lambda r: r["beat"]["intensita"])
    return True, f"{v['beat']['id']} «{v['beat']['titolo']}» ({mmss(v['inizio'])}, {v['beat']['intensita']:g}) {tra}", v


def analizza(dati):
    par, beats = dati["parametri"], dati["beats"]
    varianti = dati.get("varianti", [])
    minimi = [percorso(beats, False, f, par) for f in "AB"]
    completi = [percorso(beats, True, f, par) for f in "ABC"]
    minimo = scegli(minimi, lambda v: v["totale"])
    completo = scegli(completi, lambda v: v["totale"])

    fasi = [r for r in completo["righe"] if r["beat"]["fase_boss"] is not None]
    fase_lunga = max(fasi, key=lambda r: r["beat"]["combattimento_s"]) if fasi else None
    extra = fase_lunga["beat"]["combattimento_s"] if fase_lunga else 0
    ripresa = completo["totale"] + extra

    def n3_1(v):
        return sum(r["beat"]["parole_obbligatorie"] + r["beat"]["parole_interfaccia_bloccante"] for r in v["righe"])

    def n3_2(v):
        return sum(parole_lette(r["beat"], True) for r in v["righe"])

    r1v = scegli(minimi, n3_1)
    r2v = scegli(completi, n3_2)
    riga3 = (sum(b["parole_obbligatorie"] + b["parole_opzionali"] + b["parole_battaglia"] for b in beats)
             + sum(v["parole"] for v in varianti))
    interfaccia = sum(b["parole_interfaccia_bloccante"] for b in beats)
    battaglia = sum(b["parole_battaglia"] for b in beats)

    # tempo di ogni incontro nel modello (per fase, per il boss)
    incontri = {}
    for b in beats:
        if b["incontro"] is None or b["percorso"] != "obbligatorio":
            continue
        chiave = (b["incontro"], b["fase_boss"])
        t = durata_beat(b, False, par)[0] if b["incontro"] in INCONTRI_A_PARETE else b["combattimento_s"]
        incontri[chiave] = incontri.get(chiave, 0.0) + t
    puzzle = sum(r["beat"]["puzzle_s"] for r in minimo["righe"])

    # scenario prudente (informativo): sul completo nel caso peggiore
    lettura_lenta = completo["lettura"] * (par["parole_al_minuto"] / PRUDENTE_PAROLE_AL_MINUTO - 1)
    soste = sum(max(0.0, s_ - r["beat"]["attraversamento_s"]) for r in completo["righe"]
                for bid, s_ in PRUDENTE_SOSTE_S.items() if r["beat"]["id"] == bid)
    prudente = ripresa + RIPRESA_S + lettura_lenta + PRUDENTE_RITORNO_S + soste
    e3 = incontri.get(("E3", None), 0.0)
    prudente_e3 = prudente + e3 + RIPRESA_S

    return {
        "par": par, "beats": beats, "minimi": minimi, "completi": completi,
        "minimo": minimo, "completo": completo, "fase_lunga": fase_lunga, "ripresa": ripresa,
        "n3": {1: (n3_1(r1v), r1v["finale"]), 2: (n3_2(r2v), r2v["finale"]), 3: (riga3, None)},
        "interfaccia": interfaccia, "battaglia": battaglia,
        "parole_varianti": sum(v["parole"] for v in varianti),
        "incontri": incontri, "puzzle": puzzle,
        "tetto_efficace": COMPLETO_RIPRESA_MAX_S - extra - RIPRESA_S,
        "prudente": {"totale": prudente, "con_e3": prudente_e3, "lettura_lenta": lettura_lenta,
                     "soste": soste, "e3": e3},
    }


# ------------------------------------------------------------------ riga 4 di N3 (stima informativa)
_PAROLA = re.compile(r"[0-9A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][0-9A-Za-zÀ-ÖØ-öø-ÿ]+)*")


def conta_parole(testo):
    """Parole a schermo: le elisioni («dell'Ordito») valgono una parola, la punteggiatura nessuna."""
    return len(_PAROLA.findall(testo))


def pulisci_cella(testo, senza_parentesi=False):
    """Toglie dalla cella di una tabella ciò che non va a schermo: rimandi «§x.y», note «(era «…»)»,
    marcatori Markdown e, se richiesto, le parentesi di documentazione."""
    t = re.sub(r"\(era «[^»]*»\)", "", testo)
    t = re.sub(r"\(?§\s*[0-9][0-9.]*\)?", "", t)
    if senza_parentesi:
        t = re.sub(r"\([^)]*\)", "", t)
    return re.sub(r"[*`_]", "", t).strip()


def tabelle_markdown(testo):
    """Restituisce le tabelle del file come liste di righe; la prima riga è l'intestazione."""
    tabelle, corrente = [], None
    for riga in testo.splitlines():
        r = riga.strip()
        if r.startswith("|") and r.endswith("|"):
            celle = [c.strip() for c in r[1:-1].split("|")]
            if corrente is None:
                corrente = [celle]
            elif all(re.fullmatch(r":?-{3,}:?", c) for c in celle if c):
                continue
            else:
                corrente.append(celle)
        else:
            if corrente and len(corrente) > 1:
                tabelle.append(corrente)
            corrente = None
    if corrente and len(corrente) > 1:
        tabelle.append(corrente)
    return tabelle


def stima_interfaccia(a, percorso_interfaccia, percorso_narrativa):
    """Riga 4 di N3, stimata oggi con le voci già note. Restituisce (parti, avvisi): parti è una lista
    di (nome, parole). Non è un controllo: il tetto si misura al Gate 3 sul testo vero (BRIEF §2)."""
    parti, avvisi = [("interfaccia bloccante (beats.json)", a["interfaccia"])], []
    try:
        inv = json.loads(Path(percorso_interfaccia).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        return parti, [f"inventario dell'interfaccia non leggibile ({percorso_interfaccia}): {e}"], None
    try:
        narr = Path(percorso_narrativa).read_text(encoding="utf-8")
    except OSError as e:
        narr = ""
        avvisi.append(f"struttura narrativa non leggibile ({percorso_narrativa}): {e}")
    tabelle = tabelle_markdown(narr)
    for fonte in inv.get("fonti_narrativa", []):
        colonne = fonte.get("colonne", [])
        trovate, parole = 0, 0
        for t in tabelle:
            intest = t[0]
            idx = []
            for c in colonne:
                pos = [i for i, h in enumerate(intest) if pulisci_cella(h).startswith(c)]
                idx.append(pos[0] if pos else None)
            if None in idx:
                continue
            trovate += 1
            for riga in t[1:]:
                for c, i in zip(colonne, idx):
                    if i < len(riga):
                        parole += conta_parole(pulisci_cella(riga[i], c in fonte.get("senza_parentesi", [])))
        if trovate == 0:
            avvisi.append(f"nessuna tabella con le colonne {', '.join(colonne)} per «{fonte.get('nome', '?')}»")
        parti.append((fonte.get("nome", "?"), parole))
    menu = sum(conta_parole(t) for sch in inv.get("schermate", []) for t in sch.get("testi", []))
    parti.append(("menu, impostazioni e conferme (interfaccia.json)", menu))
    playtest = sum(conta_parole(t) for sch in inv.get("solo_playtest", []) for t in sch.get("testi", []))
    return parti, avvisi, playtest


# ------------------------------------------------------------------ controlli
def controlla(a):
    """Elenco di controlli: dict(nome, valore, vincolo, ok, dettaglio)."""
    c = []
    beats = a["beats"]
    mi, co = a["minimo"], a["completo"]

    def aggiungi(nome, valore, vincolo, ok, dettaglio=""):
        c.append({"nome": nome, "valore": valore, "vincolo": vincolo, "ok": bool(ok), "dettaglio": dettaglio})

    # D-32: tempi
    aggiungi(f"Percorso completo senza sconfitte (finale {co['finale']})", mmss(co["totale"]), "≤ 23:00",
             secondi(co["totale"]) <= COMPLETO_MAX_S)
    if a["fase_lunga"]:
        fl = a["fase_lunga"]["beat"]
        det = (f"+ fase {fl['fase_boss']} del boss ({fl['id']}, {mmss(fl['combattimento_s'])}); "
               f"con la ripresa di T6 (≤ {RIPRESA_S} s) sarebbe {mmss(a['ripresa'] + RIPRESA_S)}")
    else:
        det = "nessun beat del boss con fase_boss: il tentativo in più vale zero"
    aggiungi("Percorso completo con un tentativo in più sulla fase più lunga del boss", mmss(a["ripresa"]), "≤ 25:00",
             a["fase_lunga"] is not None and secondi(a["ripresa"]) <= COMPLETO_RIPRESA_MAX_S, det)
    # la banda vale per ogni finale: si controllano tutte le varianti, non solo la più lunga
    tot_mi = [v["totale"] for v in a["minimi"]]
    det = " · ".join(f"finale {v['finale']} {mmss(v['totale'])}" for v in a["minimi"])
    aggiungi("Percorso minimo (finali A e B)", intervallo(tot_mi), "17:00–21:00",
             all(MINIMO_S[0] <= secondi(t) <= MINIMO_S[1] for t in tot_mi), det)
    for atto, (lo, hi) in ATTI_S.items():
        durate = [v["atti"][atto] for v in a["completi"]]
        det = "" if len({secondi(d) for d in durate}) == 1 else \
            "secondo il finale: " + " · ".join(f"{v['finale']} {mmss(v['atti'][atto])}" for v in a["completi"])
        aggiungi(f"Atto {ATTO_ROMANO[atto]} sul percorso completo (finali A, B, C)", intervallo(durate),
                 f"{mmss(lo)}–{mmss(hi)}", all(lo <= secondi(d) <= hi for d in durate), det)
    lv = scegli(a["completi"], quota_lettura)
    det = " · ".join(f"{v['finale']} {perc(quota_lettura(v))}" for v in a["completi"])
    aggiungi(f"Lettura sul percorso completo (caso peggiore: finale {lv['finale']})",
             f"{perc(quota_lettura(lv))} ({mmss(lv['lettura'])} su {mmss(lv['totale'])})", "≤ 40 %",
             lv["totale"] > 0 and quota_lettura(lv) <= LETTURA_MAX, "per finale: " + det)

    # N3
    (r1, f1), (r2, f2), (r3, _) = a["n3"][1], a["n3"][2], a["n3"][3]
    aggiungi(f"N3 riga 1: obbligatorio sul minimo (finale {f1})", f"{num(r1)} parole", "≤ 750", r1 <= N3_MAX[1])
    aggiungi(f"N3 riga 2: letto sul completo (finale {f2})", f"{num(r2)} parole", "≤ 1.200", r2 <= N3_MAX[2])
    aggiungi("N3 riga 3: totale scritto con tutte le varianti", f"{num(r3)} parole", "≤ 2.600", r3 <= N3_MAX[3],
             f"di cui varianti {num(a['parole_varianti'])}, battute di battaglia {num(a['battaglia'])}")
    aggiungi("Battute di battaglia (tutti i beat)", f"{num(a['battaglia'])} parole", "≤ 250", a["battaglia"] <= BATTAGLIA_MAX,
             "il tetto di 7 parole per battuta lo controlla il checker INK al Gate 3")

    # incontri
    obbl = []
    for b in beats:
        if b["percorso"] == "obbligatorio" and b["incontro"] is not None and b["incontro"] not in obbl:
            obbl.append(b["incontro"])
    fuori = sorted({f"{b['incontro']} ({b['id']}, {b['percorso']})" for b in beats
                    if b["incontro"] is not None and b["percorso"] != "obbligatorio"})
    det = "nessuno fuori dal percorso obbligatorio" if not fuori else "fuori dal percorso obbligatorio: " + ", ".join(fuori)
    aggiungi("Incontri obbligatori", f"{len(obbl)} ({', '.join(obbl) or 'nessuno'})",
             f"{INCONTRI_OBBLIGATORI}, nessuno opzionale", len(obbl) == INCONTRI_OBBLIGATORI and not fuori, det)
    boss = {}
    for b in beats:
        if b["fase_boss"] is not None:
            boss.setdefault(b["incontro"], []).append(b)
    if len(boss) == 1:
        inc, bb = next(iter(boss.items()))
        fasi = sorted(b["fase_boss"] for b in bb)
        senza_fase = [b["id"] for b in beats if b["incontro"] == inc and b["fase_boss"] is None]
        ok = fasi == [1, 2] and not senza_fase and all(b["percorso"] == "obbligatorio" for b in bb)
        det = f"incontro {inc}: fasi {fasi}" + (f"; beat senza fase: {', '.join(senza_fase)}" if senza_fase else "")
        aggiungi("Boss in due fasi, un beat per fase", inc, "fasi 1 e 2, obbligatorie", ok, det)
    else:
        aggiungi("Boss in due fasi, un beat per fase", f"{len(boss)} incontri con fase_boss", "uno solo", False,
                 ", ".join(sorted(boss)) or "nessun beat con fase_boss")

    # combattimento e puzzle ai centri delle bande di TARGET (C8, C9, T4)
    fuori, valori = [], []
    for chiave, t in sorted(a["incontri"].items(), key=lambda kv: (kv[0][0], kv[0][1] or 0)):
        inc, fase = chiave
        nome = inc if fase is None else f"{inc} fase {fase}"
        valori.append(f"{nome} {mmss(t)}")
        if chiave not in BANDE_INCONTRO:
            fuori.append(f"{nome}: nessuna banda in TARGET")
            continue
        lo, hi, target = BANDE_INCONTRO[chiave]
        centro = (lo + hi) / 2
        if abs(secondi(t) - centro) > TOLLERANZA_CENTRO_S:
            fuori.append(f"{nome} {mmss(t)} contro il centro {mmss(centro)} di {target} ({mmss(lo)}–{mmss(hi)})")
    mancanti = [f"{k[0]}" + (f" fase {k[1]}" if k[1] else "") for k in BANDE_INCONTRO if k not in a["incontri"]]
    fuori += [f"{m}: manca in beats.json" for m in mancanti]
    aggiungi("Combattimento ai centri delle bande (C8, C9; E1 a tempo di parete)", " · ".join(valori),
             f"centro ± {TOLLERANZA_CENTRO_S} s", not fuori, "; ".join(fuori))
    centro_p = sum(PUZZLE_S) / 2
    aggiungi("Accordo dei colori al centro di T4 (somma di puzzle_s)", mmss(a["puzzle"]),
             f"{mmss(centro_p)} ± {TOLLERANZA_CENTRO_S} s", abs(secondi(a["puzzle"]) - centro_p) <= TOLLERANZA_CENTRO_S,
             f"T4: mediana {mmss(PUZZLE_S[0])}–{mmss(PUZZLE_S[1])}")

    # voci nuove per beat (pilastro «Brevità densa»), su tutte le varianti
    eccessi, massimi = {}, {"tutorial": 0, "prova": 0, "altro": 0}
    for v in a["minimi"] + a["completi"]:
        insegnate = set()
        for r in v["righe"]:
            b = r["beat"]
            nuove = [m for m in b["insegna"] if m not in insegnate]
            tipo = "tutorial" if b["incontro"] == "E1" else ("prova" if b["verifica"] else "altro")
            massimi[tipo] = max(massimi[tipo], len(nuove))
            if len(nuove) > TETTO_VOCI[tipo]:
                eccessi[b["id"]] = f"{b['id']} ({tipo}) {len(nuove)}: {', '.join(nuove)}"
            insegnate |= set(b["insegna"])
    aggiungi("Voci nuove per beat (pilastro «Brevità densa»)",
             f"massimo {massimi['tutorial']} nel tutorial, {massimi['prova']} nei beat che verificano, {massimi['altro']} negli altri",
             f"≤ {TETTO_VOCI['tutorial']} · ≤ {TETTO_VOCI['prova']} · ≤ {TETTO_VOCI['altro']}", not eccessi,
             "; ".join(eccessi.values()))

    # cammino a ogni cambio di luogo, su tutte le varianti
    senza = {}
    for v in a["minimi"] + a["completi"]:
        rr = v["righe"]
        for x_, y_ in zip(rr, rr[1:]):
            b1, b2 = x_["beat"], y_["beat"]
            if b1["luogo"] != b2["luogo"] and b1["attraversamento_s"] <= 0 and b2["attraversamento_s"] <= 0:
                senza[(b1["id"], b2["id"])] = f"{b1['id']} → {b2['id']} ({b1['luogo']} → {b2['luogo']})"
    cammino_min = sum(r["beat"]["attraversamento_s"] for r in mi["righe"])
    n_cammino = sum(1 for r in mi["righe"] if r["beat"]["attraversamento_s"] > 0)
    aggiungi("Cammino a ogni cambio di luogo (5 varianti di percorso)",
             f"{mmss(cammino_min)} di cammino sul minimo, in {n_cammino} beat", "nessun cambio di luogo a 0 s",
             not senza, "; ".join(senza.values()))

    # insegna prima di verifica, su tutte le varianti
    mancanze, assenti = {}, {}
    for v in a["minimi"] + a["completi"]:
        nome = f"{'completo' if v['completo'] else 'minimo'}+{v['finale']}"
        sul_percorso = {m for r in v["righe"] for m in r["beat"]["insegna"]}
        insegnate = set()
        for r in v["righe"]:
            b = r["beat"]
            for m in b["verifica"]:
                if m in MECCANICHE_FACOLTATIVE and m not in sul_percorso and not v["completo"]:
                    assenti.setdefault(m, [])
                    if nome not in assenti[m]:
                        assenti[m].append(nome)
                elif m not in insegnate:
                    mancanze.setdefault((b["id"], m), []).append(nome)
            insegnate |= set(b["insegna"])
    det = "; ".join(f"{bid} verifica «{m}» senza insegnamento precedente su {', '.join(p)}"
                    for (bid, m), p in mancanze.items())
    if assenti:
        det = "; ".join(x for x in [det] + [
            f"«{m}» ({MECCANICHE_FACOLTATIVE[m]}) non è insegnato su {', '.join(p)}: lì non si verifica"
            for m, p in assenti.items()] if x)
    aggiungi("Insegna prima di verifica (5 varianti di percorso)", "rispettato" if not mancanze else f"{len(mancanze)} violazioni",
             "nessuna violazione", not mancanze, det)

    # regole nuove nel boss
    for v in (mi, co):
        insegnate, nuove = set(), []
        for r in v["righe"]:
            b = r["beat"]
            if b["fase_boss"] is not None:
                for m in b["insegna"]:
                    if m not in insegnate and m not in nuove:
                        nuove.append(m)
            else:
                insegnate |= set(b["insegna"])
        etichetta = "minimo" if not v["completo"] else "completo"
        aggiungi(f"Regole nuove nel boss (percorso {etichetta})", f"{len(nuove)}" + (f": {', '.join(nuove)}" if nuove else ""),
                 f"≤ {BOSS_REGOLE_NUOVE_MAX}", len(nuove) <= BOSS_REGOLE_NUOVE_MAX)

    # valle sul minimo (entrambe le varianti)
    for v in a["minimi"]:
        ok, det, _ = valle_fra_picchi(v["righe"])
        aggiungi(f"Valle ≤ {VALLE_MAX} fra il primo e l'ultimo picco ≥ {PICCO_MIN} (minimo+{v['finale']})",
                 "presente" if ok else "assente", "presente", ok, det)

    # coerenza del file
    dove = {}
    for b in beats:
        for f in b["frammenti"]:
            dove.setdefault(f, []).append(b)
    problemi = [f"{f} manca" for f in FRAMMENTI if f not in dove]
    problemi += [f"{f} in più beat ({', '.join(b['id'] for b in bb)})" for f, bb in dove.items() if len(bb) > 1]
    problemi += [f"{f} in un beat di finale ({b['id']})" for f, bb in dove.items() for b in bb if b["percorso"].startswith("finale:")]
    aggiungi("Sette Frammenti, ciascuno in un solo beat prima della scelta", f"{len(dove)} trovati", "F1–F7, una volta",
             not problemi, "; ".join(problemi))
    scelte = [b for b in beats if b["scelta_finale"]]
    aggiungi("Una sola scelta finale, sul percorso obbligatorio", str(len(scelte)), "1, obbligatoria",
             len(scelte) == 1 and scelte[0]["percorso"] == "obbligatorio",
             ", ".join(f"{b['id']} ({b['percorso']})" for b in scelte))
    mancanti = [f for f in "ABC" if not any(b["percorso"] == f"finale:{f}" for b in beats)]
    aggiungi("Tre finali con almeno un beat ciascuno", "A, B, C" if not mancanti else "mancano " + ", ".join(mancanti),
             "A, B, C", not mancanti)
    return c


# ------------------------------------------------------------------ SVG
# Due pannelli con la stessa scala dei tempi: sopra il percorso completo, sotto il minimo.
# Ogni beat è un gradino: l'intensità vale per tutta la sua durata. Le fasce degli atti
# sono quelle del percorso del pannello.
W = 960
ML, MR = 64, 40
PW = W - ML - MR
PH = 150                       # altezza di un pannello
P_TOP = (144, 372)             # bordo superiore dei due pannelli
H = P_TOP[1] + PH + 62
SERIE = {
    "completo": {"classe": "s1", "nome": "Percorso completo"},
    "minimo": {"classe": "s2", "nome": "Percorso minimo"},
}


def descrizione(a):
    parti = ["Due pannelli con la stessa scala dei tempi (0–25 minuti): sopra il percorso completo, sotto il "
             "percorso minimo. Ogni beat è un gradino che tiene la sua intensità (0–10) per tutta la durata; "
             "le fasce chiare sono gli atti di quel percorso. Sul completo, oltre al tetto di 23:00, una linea "
             f"punteggiata segna il tetto efficace di {mmss(a['tetto_efficace'])}: 25:00 meno la fase più lunga "
             "del boss e la ripresa di T6."]
    for chiave, v in (("completo", a["completo"]), ("minimo", a["minimo"])):
        picchi, valli = estremi(v["righe"])
        fmt = lambda rr: ", ".join(f"{mmss(r['inizio'])} {r['beat']['id']} ({r['beat']['intensita']:g})" for r in rr) or "nessuno"
        massimo = max(v["righe"], key=lambda r: r["beat"]["intensita"]) if v["righe"] else None
        atti = " · ".join(f"{ATTO_ROMANO[k]} {mmss(v['atti'][k])}" for k in (1, 2, 3))
        parti.append(
            f"{SERIE[chiave]['nome']} (finale {v['finale']}, {mmss(v['totale'])}; atti {atti}): picchi a {fmt(picchi)}; "
            f"valli a {fmt(valli) if valli else 'nessuna'}"
            + (f"; intensità massima {massimo['beat']['intensita']:g} a {mmss(massimo['inizio'])} ({massimo['beat']['id']})." if massimo else ".")
        )
    for v in a["minimi"]:
        ok, det, _ = valle_fra_picchi(v["righe"])
        parti.append(f"Valle ≤ {VALLE_MAX} fra il primo e l'ultimo picco ≥ {PICCO_MIN} sul minimo con il finale {v['finale']}: "
                     + ("presente, " + det if ok else "assente (" + det + ")") + ".")
    parti.append("Picchi e valli sono calcolati da beats.json: un picco o una valle è un beat (o una serie di beat con la "
                 "stessa intensità) più alto o più basso dei due vicini; il primo e l'ultimo beat non contano. "
                 "La tabella completa è in ONE_PAGER.md.")
    return " ".join(parti)


def svg(a):
    co, mi = a["completo"], a["minimo"]
    t_max = max(co["totale"], mi["totale"], COMPLETO_MAX_S, 60)
    asse = 5 * 60 * math.ceil(t_max / 300)

    def x(t):
        return ML + t / asse * PW

    finali = (f"finale {co['finale']} su entrambi i percorsi" if co["finale"] == mi["finale"]
              else f"completo con il finale {co['finale']}, minimo con il finale {mi['finale']}")
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" '
         'aria-labelledby="t d" font-family="system-ui, -apple-system, Segoe UI, sans-serif">',
         "<title id=\"t\">Curva d'intensità di Solaris Fracta: percorso completo e percorso minimo</title>",
         f'<desc id="d">{xml(descrizione(a))}</desc>',
         """<style>
  .surface{fill:#ffffff} .band{fill:#f2f2f2} .grid{stroke:#e7e7e7;stroke-width:1}
  .axis{stroke:#b5b5b5;stroke-width:1} .cap{stroke:#8a8a8a;stroke-width:1;stroke-dasharray:4 3}
  .cap2{stroke:#5e5e5e;stroke-width:1.5;stroke-dasharray:1 3}
  .t1{fill:#191919} .t2{fill:#5e5e5e}
  .s1 .line{stroke:#257de0} .s2 .line{stroke:#f47230}
  .line{fill:none;stroke-width:2.25;stroke-linejoin:round;stroke-linecap:butt}
  .s1 .mk{fill:#257de0} .s2 .mk{fill:#f47230} .mk{stroke:#ffffff;stroke-width:1.5}
  .s1 .hollow{fill:#ffffff;stroke:#257de0;stroke-width:2}
  @media (prefers-color-scheme: dark){
    .surface{fill:#191919} .band{fill:#222222} .grid{stroke:#303030} .axis{stroke:#4d4d4d} .cap{stroke:#7a7a7a}
    .cap2{stroke:#a3a3a3}
    .t1{fill:#efefef} .t2{fill:#a3a3a3}
    .s1 .line{stroke:#338ced} .s2 .line{stroke:#e76624} .s1 .mk{fill:#338ced} .s2 .mk{fill:#e76624}
    .mk{stroke:#191919} .s1 .hollow{fill:#191919;stroke:#338ced}
  }
</style>""",
         f'<rect class="surface" x="0" y="0" width="{W}" height="{H}"/>',
         f"<text class=\"t1\" x=\"{ML}\" y=\"28\" font-size=\"17\" font-weight=\"600\">Curva d'intensità — percorso completo e percorso minimo</text>",
         f'<text class="t2" x="{ML}" y="50" font-size="13">Intensità 0–10 di ogni beat per tutta la sua durata, tempi ai valori '
         f'centrali; caso peggiore sui tempi: {finali}.</text>']
    # legenda
    lx = ML
    o.append(f'<g class="s1"><path class="line" d="M{lx},82 H{lx + 12} V72 H{lx + 26}"/></g>'
             f'<text class="t2" x="{lx + 34}" y="82" font-size="12">un gradino per beat</text>')
    lx += 170
    o.append(f'<g class="s1"><circle class="hollow" cx="{lx + 6}" cy="77" r="4"/></g>'
             f'<text class="t2" x="{lx + 16}" y="82" font-size="12">beat opzionale (solo sul completo)</text>')
    lx += 240
    o.append(f'<line class="cap" x1="{lx + 6}" y1="68" x2="{lx + 6}" y2="86"/>'
             f'<text class="t2" x="{lx + 14}" y="82" font-size="12">tetto di durata del percorso (D-32)</text>')
    lx += 250
    o.append(f'<rect class="band" x="{lx}" y="70" width="18" height="14"/>'
             f'<text class="t2" x="{lx + 24}" y="82" font-size="12">atti I e III</text>')

    pannelli = (
        ("completo", co, f"{SERIE['completo']['nome']} · finale {co['finale']} · {mmss(co['totale'])} "
                         f"(tetto 23:00; tetto efficace {mmss(a['tetto_efficace'])})", COMPLETO_MAX_S),
        ("minimo", mi, f"{SERIE['minimo']['nome']} · finale {mi['finale']} · {mmss(mi['totale'])} (banda 17:00–21:00)", MINIMO_S[1]),
    )
    for (chiave, v, titolo, tetto), top in zip(pannelli, P_TOP):
        cls = SERIE[chiave]["classe"]

        def y(val, top=top):
            return top + PH - val / 10 * PH

        # titolo del pannello, con il campione del colore della serie
        o.append(f'<g class="{cls}"><line class="line" x1="{ML}" y1="{top - 32}" x2="{ML + 18}" y2="{top - 32}"/></g>'
                 f'<text class="t1" x="{ML + 26}" y="{top - 28}" font-size="13" font-weight="600">{xml(titolo)}</text>')
        # fasce degli atti di questo percorso
        t0 = 0.0
        for atto in (1, 2, 3):
            d = v["atti"][atto]
            if d <= 0:
                continue
            if atto % 2 == 1:
                o.append(f'<rect class="band" x="{x(t0):.1f}" y="{top}" width="{x(t0 + d) - x(t0):.1f}" height="{PH}"/>')
            o.append(f'<text class="t2" x="{(x(t0) + x(t0 + d)) / 2:.1f}" y="{top - 8}" font-size="12" '
                     f'text-anchor="middle">Atto {ATTO_ROMANO[atto]} · {mmss(d)}</text>')
            t0 += d
        # griglia, assi, tetto
        for t in range(0, asse + 1, 300):
            o.append(f'<line class="grid" x1="{x(t):.1f}" x2="{x(t):.1f}" y1="{top}" y2="{top + PH}"/>')
            o.append(f'<text class="t2" x="{x(t):.1f}" y="{top + PH + 18}" font-size="12" text-anchor="middle">{mmss(t)}</text>')
        for val in (0, 2, 4, 6, 8, 10):
            o.append(f'<line class="{"axis" if val == 0 else "grid"}" x1="{ML}" x2="{ML + PW}" y1="{y(val):.1f}" y2="{y(val):.1f}"/>')
            o.append(f'<text class="t2" x="{ML - 10}" y="{y(val) + 4:.1f}" font-size="12" text-anchor="end">{val}</text>')
        o.append(f'<line class="cap" x1="{x(tetto):.1f}" x2="{x(tetto):.1f}" y1="{top}" y2="{top + PH}"/>')
        if chiave == "completo":
            te = a["tetto_efficace"]
            o.append(f'<line class="cap2" x1="{x(te):.1f}" x2="{x(te):.1f}" y1="{top}" y2="{top + PH}"/>')
            o.append(f'<text class="t2" x="{x(te) - 4:.1f}" y="{top + 14}" font-size="11" text-anchor="end">'
                     f'tetto efficace {mmss(te)}</text>')
        # la curva a gradini
        righe = v["righe"]
        if not righe:
            continue
        d = [f"M{x(righe[0]['inizio']):.1f},{y(righe[0]['beat']['intensita']):.1f}"]
        for i, r in enumerate(righe):
            if i:
                d.append(f"V{y(r['beat']['intensita']):.1f}")
            d.append(f"H{x(r['inizio'] + r['durata']):.1f}")
        o.append(f'<g class="{cls}"><path class="line" d="{" ".join(d)}"/>')
        for r in righe:
            b = r["beat"]
            if chiave == "completo" and b["percorso"] == "opzionale":
                tip = f"{b['id']} «{b['titolo']}» (opzionale), inizio {mmss(r['inizio'])}, durata {mmss(r['durata'])}, intensità {b['intensita']:g}"
                o.append(f'<circle class="hollow" cx="{x(r["inizio"] + r["durata"] / 2):.1f}" cy="{y(b["intensita"]):.1f}" r="4">'
                         f'<title>{xml(tip)}</title></circle>')
        o.append("</g>")
        # la valle del controllo, sul minimo scelto
        if chiave == "minimo":
            ok, _, rv = valle_fra_picchi(righe)
            if ok:
                vx, vy = x(rv["inizio"] + rv["durata"] / 2), y(rv["beat"]["intensita"])
                o.append(f'<g class="{cls}"><circle class="mk" cx="{vx:.1f}" cy="{vy:.1f}" r="4"/></g>')
                o.append(f'<text class="t2" x="{vx:.1f}" y="{vy + 18:.1f}" font-size="12" text-anchor="middle">'
                         f'valle: {xml(rv["beat"]["id"])} {xml(rv["beat"]["titolo"])} ({rv["beat"]["intensita"]:g})</text>')
    o.append(f'<text class="t2" x="{ML - 10}" y="{P_TOP[0] - 8}" font-size="12" text-anchor="end">int.</text>')
    o.append(f'<text class="t2" x="{ML + PW / 2:.1f}" y="{H - 12}" font-size="12" text-anchor="middle">minuto di gioco</text>')
    o.append("</svg>")
    return "\n".join(o) + "\n"


# ------------------------------------------------------------------ righe informative
def margine(t, tetto):
    d = secondi(tetto) - secondi(t)
    return f"margine {mmss(d)}" if d >= 0 else f"oltre di {mmss(-d)}"


def informative(a, interf=None):
    """Righe senza esito: (misura, valore, riferimento, nota)."""
    co, mi, pr = a["completo"], a["minimo"], a["prudente"]
    out = []
    fl = a["fase_lunga"]["beat"]["combattimento_s"] if a["fase_lunga"] else 0
    out.append(("Tetto efficace del completo senza sconfitte (25:00 − fase più lunga del boss − ripresa di T6)",
                mmss(a["tetto_efficace"]), f"completo {mmss(co['totale'])}", margine(co["totale"], a["tetto_efficace"])))
    out.append((f"Scenario prudente (T1): completo + una sconfitta sulla fase più lunga e ripresa, lettura a "
                f"{PRUDENTE_PAROLE_AL_MINUTO} parole al minuto (+{mmss(pr['lettura_lenta'])}), un ritorno indietro "
                f"(+{mmss(PRUDENTE_RITORNO_S)}), sosta nell'Archivio (+{mmss(pr['soste'])})",
                mmss(pr["totale"]), "25:00 (direttiva)", margine(pr["totale"], COMPLETO_RIPRESA_MAX_S)))
    out.append((f"Scenario prudente con una sconfitta anche in E3 (+{mmss(pr['e3'])} e la ripresa)",
                mmss(pr["con_e3"]), "25:00 (direttiva)", margine(pr["con_e3"], COMPLETO_RIPRESA_MAX_S)))
    if interf is not None:
        parti, _, playtest = interf
        tot = sum(n for _, n in parti)
        dett = " · ".join(f"{nome} {num(n)}" for nome, n in parti)
        esito = ("entro il tetto" if tot <= INTERFACCIA_MAX else
                 f"oltre il tetto: da decidere entro il Gate 3 (proposta al cliente: {num(INTERFACCIA_PROPOSTA)})")
        out.append((f"N3 riga 4: interfaccia, stima con le voci note ({dett})", f"{num(tot)} parole",
                    f"≤ {INTERFACCIA_MAX}, misurato al Gate 3 sul testo vero", esito))
        if playtest is not None:
            out.append(("Schermate della sola build di playtest (consenso ed esportazione della telemetria), fuori dalla riga 4",
                        f"{num(playtest)} parole", "—", "informativo"))
    else:
        out.append(("N3 riga 4: interfaccia bloccante (somma di tutti i beat)", f"{num(a['interfaccia'])} parole",
                    f"≤ {INTERFACCIA_MAX} al Gate 3 sul testo vero", "informativo"))
    out.append(("Atti sul minimo", f"I {mmss(mi['atti'][1])} · II {mmss(mi['atti'][2])} · III {mmss(mi['atti'][3])}",
                "—", "informativo"))
    return out


# ------------------------------------------------------------------ one-pager
def blocco_one_pager(a, controlli, immagine="curva_intensita.svg", interf=None):
    co, mi = a["completo"], a["minimo"]
    righe = ["*Generato da `tools/gate0/beats.py` a partire da `docs/gate0/beats.json`: non modificare a mano, "
             "rilanciare lo strumento.*", ""]
    alt = (f"Curva d'intensità: percorso completo ({mmss(co['totale'])}, finale {co['finale']}) e percorso minimo "
           f"({mmss(mi['totale'])}, finale {mi['finale']}); picchi e valli calcolati sono descritti nel file")
    righe += [f"![{alt}]({immagine})", ""]
    righe += ["**Numeri e controlli** (valori centrali delle bande di combattimento, "
              f"{a['par']['parole_al_minuto']:g} parole al minuto):", "",
              "| Misura | Valore | Vincolo | Esito |", "|---|---|---|---|"]
    for c in controlli:
        nota = f" — {c['dettaglio']}" if c["dettaglio"] and not c["ok"] else ""
        righe.append(f"| {md(c['nome'])} | {md(c['valore'])}{md(nota)} | {md(c['vincolo'])} | {'PASS' if c['ok'] else '**FAIL**'} |")
    for nome, valore, rif, nota in informative(a, interf):
        righe.append(f"| {md(nome)} | {md(valore)} | {md(rif)} | {md(nota)} |")
    righe.append("")
    tot = " · ".join(f"{'completo' if v['completo'] else 'minimo'} + {v['finale']} {mmss(v['totale'])}"
                     for v in a["minimi"] + a["completi"])
    righe += [f"Varianti di percorso: {tot}.", ""]

    def mappa(v):
        return {r["beat"]["id"]: r for r in v["righe"]}

    mc, mm = mappa(co), mappa(mi)
    righe += ["**Beat** (inizio e durata in m:ss; «—» = il beat non sta su quel percorso):", "",
              "| Id | Atto | Beat | Percorso | Int. | Completo: inizio | Completo: durata | Minimo: inizio | Minimo: durata |",
              "|---|---|---|---|---|---|---|---|---|"]
    for b in a["beats"]:
        c, m = mc.get(b["id"]), mm.get(b["id"])
        righe.append(f"| {md(b['id'])} | {ATTO_ROMANO[b['atto']]} | {md(b['titolo'])} | {md(b['percorso'])} | {b['intensita']:g} | "
                     f"{mmss(c['inizio']) if c else '—'} | {mmss(c['durata']) if c else '—'} | "
                     f"{mmss(m['inizio']) if m else '—'} | {mmss(m['durata']) if m else '—'} |")
    righe.append("")

    # insegna → verifica
    def prime(v, campo):
        out = {}
        for r in v["righe"]:
            for m in r["beat"][campo]:
                out.setdefault(m, r["beat"]["id"])
        return out

    ic, vc, im, vm = prime(co, "insegna"), prime(co, "verifica"), prime(mi, "insegna"), prime(mi, "verifica")
    # una meccanica facoltativa non insegnata sul minimo lì non si verifica (stessa regola del controllo)
    for m in MECCANICHE_FACOLTATIVE:
        if m not in im:
            vm.pop(m, None)
    voci = list(dict.fromkeys(list(ic) + list(vc)))
    if voci:
        righe += ["**Insegna → verifica** (primo beat sul percorso completo; fra parentesi il primo sul minimo, se diverso):", "",
                  "| Meccanica | Insegnata in | Verificata in |", "|---|---|---|"]
        for m in voci:
            def cella(c_, m_):
                a_, b_ = c_.get(m), m_.get(m)
                if a_ is None and b_ is None:
                    return "—"
                if a_ == b_:
                    return a_
                return f"{a_ or '—'} ({b_ or 'non sul minimo'})"
            righe.append(f"| {md(m)} | {cella(ic, im)} | {cella(vc, vm)} |")
        righe.append("")

    def frammenti(v):
        fs = sorted({f for r in v["righe"] for f in r["beat"]["frammenti"]}, key=lambda f: int(f[1:]))
        return ", ".join(fs) or "nessuno"

    righe += [f"**Frammenti** sul percorso minimo: {frammenti(mi)} · sul percorso completo: {frammenti(co)}. "
              "Il primo elenco è la configurazione minima di TARGET C3.", ""]
    return "\n".join(righe)


def leggi_one_pager(percorso_md):
    """Legge il one-pager e verifica i marcatori prima che si scriva qualunque file."""
    try:
        testo = percorso_md.read_text(encoding="utf-8")
    except FileNotFoundError:
        raise ErroreIngresso(f"one-pager non trovato: {percorso_md}")
    i, j = testo.find(MARCA_INIZIO), testo.find(MARCA_FINE)
    if i < 0 or j < 0 or j < i:
        raise ErroreIngresso(f"{percorso_md}: mancano i marcatori {MARCA_INIZIO} e {MARCA_FINE} (nell'ordine)")
    return testo, i, j


def scrivi_one_pager(percorso_md, letto, blocco):
    testo, i, j = letto
    nuovo = testo[: i + len(MARCA_INIZIO)] + "\n" + blocco + "\n" + testo[j:]
    if nuovo != testo:
        percorso_md.write_text(nuovo, encoding="utf-8")


# ------------------------------------------------------------------ rapporto
def rapporto(a, controlli, avvisi, interf=None):
    co, mi = a["completo"], a["minimo"]
    out = []
    if interf is not None:
        avvisi = list(avvisi) + list(interf[1])
    for av in avvisi:
        out.append(f"AVVISO  {av}")
    if avvisi:
        out.append("")
    out.append("Varianti di percorso:")
    for v in a["minimi"] + a["completi"]:
        out.append(f"  {'completo' if v['completo'] else 'minimo  '} + finale {v['finale']}: {mmss(v['totale'])}"
                   f"  (atti I {mmss(v['atti'][1])} · II {mmss(v['atti'][2])} · III {mmss(v['atti'][3])}; lettura {mmss(v['lettura'])})")
    out.append(f"Tabella e curva: completo con il finale {co['finale']}, minimo con il finale {mi['finale']} (caso peggiore sui tempi). "
               "Le bande di durata e la quota di lettura si controllano su tutte le varianti.")
    out.append("")
    out.append(f"{'beat':<10} {'percorso':<13} {'int':>4}  {'completo':>15}  {'minimo':>15}")
    mc = {r["beat"]["id"]: r for r in co["righe"]}
    mm = {r["beat"]["id"]: r for r in mi["righe"]}
    for b in a["beats"]:
        c, m = mc.get(b["id"]), mm.get(b["id"])
        cc = f"{mmss(c['inizio'])} +{mmss(c['durata'])}" if c else "—"
        mmm = f"{mmss(m['inizio'])} +{mmss(m['durata'])}" if m else "—"
        out.append(f"{b['id']:<10} {b['percorso']:<13} {b['intensita']:>4g}  {cc:>15}  {mmm:>15}")
    out.append("")
    out.append("Righe informative (senza esito):")
    for nome, valore, rif, nota in informative(a, interf):
        out.append(f"  {nome}: {valore} (riferimento {rif}) — {nota}")
    out.append("")
    for c in controlli:
        riga = f"{'PASS' if c['ok'] else 'FAIL'}  {c['nome']}: {c['valore']} (vincolo {c['vincolo']})"
        if c["dettaglio"]:
            riga += f" — {c['dettaglio']}"
        out.append(riga)
    falliti = sum(not c["ok"] for c in controlli)
    out.append("")
    out.append(f"Esito: {'PASS' if not falliti else 'FAIL'} ({len(controlli) - falliti} controlli su {len(controlli)} passati)")
    return "\n".join(out)


def carica(percorso_json):
    try:
        testo = Path(percorso_json).read_text(encoding="utf-8")
    except FileNotFoundError:
        raise ErroreIngresso(f"file non trovato: {percorso_json}")
    except OSError as e:
        raise ErroreIngresso(f"impossibile leggere {percorso_json}: {e}")
    try:
        return json.loads(testo)
    except json.JSONDecodeError as e:
        raise ErroreIngresso(f"{percorso_json}: JSON non valido (riga {e.lineno}, colonna {e.colno}): {e.msg}")


def main(argv=None):
    p = argparse.ArgumentParser(description="Valida docs/gate0/beats.json, calcola i tempi, controlla i vincoli e genera curva e tabella.")
    p.add_argument("beats", nargs="?", default=str(BEATS_PREDEFINITO), help="percorso di beats.json (predefinito: docs/gate0/beats.json)")
    p.add_argument("--svg", default=str(SVG_PREDEFINITO), help="dove scrivere la curva (predefinito: docs/gate0/curva_intensita.svg)")
    p.add_argument("--one-pager", default=str(ONE_PAGER_PREDEFINITO), help="one-pager con i marcatori (predefinito: docs/gate0/ONE_PAGER.md)")
    p.add_argument("--interfaccia", default=str(INTERFACCIA_PREDEFINITA), help="inventario dell'interfaccia (predefinito: docs/gate0/interfaccia.json)")
    p.add_argument("--narrativa", default=str(NARRATIVA_PREDEFINITA), help="struttura narrativa con le tabelle a schermo (predefinito: docs/gate0/NARRATIVA_STRUTTURA.md)")
    p.add_argument("--solo-controlli", action="store_true", help="non scrive né la curva né il one-pager")
    args = p.parse_args(argv)
    try:
        dati = carica(args.beats)
        errori, avvisi = valida(dati)
        if errori:
            for av in avvisi:
                print(f"AVVISO  {av}")
            for e in errori:
                print(f"ERRORE  {e}")
            print(f"\nEsito: FAIL (schema non valido: {len(errori)} errori; nessun calcolo eseguito)")
            return 1
        a = analizza(dati)
        controlli = controlla(a)
        interf = stima_interfaccia(a, args.interfaccia, args.narrativa)
        print(rapporto(a, controlli, avvisi, interf))
        if not args.solo_controlli:
            md, figura = Path(args.one_pager), Path(args.svg)
            letto = leggi_one_pager(md)  # se mancano i marcatori non si scrive niente
            immagine = Path(os.path.relpath(figura.resolve(), md.resolve().parent)).as_posix()
            figura.write_text(svg(a), encoding="utf-8")
            scrivi_one_pager(md, letto, blocco_one_pager(a, controlli, immagine, interf))
            print(f"\nScritti: {args.svg} · {args.one_pager} (fra i marcatori)")
        return 0 if all(c["ok"] for c in controlli) else 1
    except ErroreIngresso as e:
        print(f"ERRORE  {e}")
        print("\nEsito: FAIL")
        return 1


if __name__ == "__main__":
    sys.exit(main())
