#!/usr/bin/env python3
"""Partitura del leitmotiv, cue «titolo»: scritta come codice, esce in MIDI (mido).

Re minore, 3/4, 72 bpm, 32 battute = 80 s esatti (3.528.000 campioni a 44,1 kHz).
Forma: A (celesta e arpa su un letto pianissimo di archi: la ninna nanna) · A' (flauto, entrano gli archi) ·
B (apertura in Si♭, il punto più alto) · A'' (ritorno alla celesta; si chiude sulla dominante,
così il loop ricade sul Re minore della prima battuta).
Le prime tre note del tema sono MOTIVO (tools/audio/motivo.py): Mi–Sol–La.

Nessuna melodia esistente è citata: tema, armonia e figure d'accompagnamento sono scritti qui.
Uso: python3 -I tools/audio/compose_titolo.py <cartella_uscita>
  → titolo_1x.mid (una ripetizione, da leggere) e titolo_3x.mid (tre, per la resa del loop).
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mido  # noqa: E402
import numpy as np  # noqa: E402
from motivo import BPM, METRO, MOTIVO  # noqa: E402

TPB = 480
BATTUTA = TPB * METRO[0]
N_BATTUTE = 32

NOMI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def n(nome):
    """'Bb4' → 70, 'C#5' → 73."""
    p = NOMI[nome[0]]
    resto = nome[1:]
    if resto[0] == "b":
        p, resto = p - 1, resto[1:]
    elif resto[0] == "#":
        p, resto = p + 1, resto[1:]
    return 12 * (int(resto) + 1) + p


M = [m for _, m, _ in MOTIVO]  # 64, 67, 69
assert M == [n("E4"), n("G4"), n("A4")]
OTT = 12

# --- Il tema (ottava 5). Ogni battuta: [(nota, semiminime)] ---------------------------------
TEMA_APERTO = [  # otto battute, chiusa sospesa sulla dominante
    [(M[0] + OTT, 1), (M[1] + OTT, 1), (M[2] + OTT, 1)],   # Mi Sol La: il motivo
    [(M[2] + OTT, 3)],
    [(n("F5"), 1), (n("A5"), 1), (n("Bb5"), 1)],           # il motivo un grado sopra
    [(n("A5"), 2), (n("G5"), 1)],
    [(n("Bb5"), 2), (n("A5"), 1)],
    [(n("G5"), 2), (n("E5"), 1)],
    [(n("F5"), 1), (n("E5"), 1), (n("D5"), 1)],
    [(n("E5"), 3)],                                        # si ferma sulla prima nota del motivo
]
TEMA_CHIUSO = TEMA_APERTO[:6] + [
    [(n("F5"), 1), (n("E5"), 1), (n("C#5"), 1)],
    [(n("D5"), 3)],
]
PONTE = [  # sezione B: note lunghe, sale fino al Mi6
    [(n("D6"), 2), (n("C6"), 1)],
    [(n("A5"), 3)],
    [(n("Bb5"), 2), (n("A5"), 1)],
    [(n("F5"), 3)],
    [(n("D6"), 2), (n("C6"), 1)],
    [(n("E6"), 2), (n("D6"), 1)],
    [(n("D6"), 2), (n("A5"), 1)],
    [(n("C#6"), 3)],
]

# --- Armonia: una sigla per battuta ----------------------------------------------------------
ARMONIA = (
    ["Dm", "Dm", "Bb", "Bb", "Gm", "C", "Dm/A", "A"]
    + ["Dm", "Dm", "Bb", "Bb", "Gm", "C", "A7", "Dm"]
    + ["Bb", "F", "Gm", "Dm", "Bb", "C", "Asus", "A"]
    + ["Dm", "Dm", "Bb", "Bb", "Gm", "C", "Dm/A", "A"]
)
assert len(ARMONIA) == N_BATTUTE

ARPA = {  # basso, quinta, decima (posizione lata), poi le note alte per le figure in crome
    "Dm": ["D3", "A3", "F4", "A4"], "Bb": ["Bb2", "F3", "D4", "F4"], "Gm": ["G2", "D3", "Bb3", "D4"],
    "C": ["C3", "G3", "E4", "G4"], "Dm/A": ["A2", "F3", "D4", "F4"], "A": ["A2", "E3", "C#4", "E4"],
    "A7": ["A2", "E3", "C#4", "G4"], "F": ["F2", "C3", "A3", "C4"], "Asus": ["A2", "E3", "D4", "E4"],
}
ARCHI = {  # tre voci con moto minimo fra un accordo e l'altro
    "Dm": ["A3", "D4", "F4"], "Bb": ["Bb3", "D4", "F4"], "Gm": ["Bb3", "D4", "G4"], "C": ["C4", "E4", "G4"],
    "Dm/A": ["A3", "D4", "F4"], "A": ["A3", "C#4", "E4"], "A7": ["A3", "C#4", "G4"], "F": ["A3", "C4", "F4"],
    "Asus": ["A3", "D4", "E4"],
}
BASSO = {"Dm": "D3", "Bb": "Bb2", "Gm": "G2", "C": "C3", "Dm/A": "A2", "A": "A2", "A7": "A2", "F": "F2", "Asus": "A2"}

CANALI = {  # canale: (programma GM, volume CC7, pan CC10, riverbero CC91)
    "celesta": (0, 8, 104, 78, 92),
    "arpa": (1, 46, 98, 44, 72),
    "flauto": (2, 73, 90, 58, 84),
    "archi": (3, 48, 82, 64, 74),
    "violoncello": (4, 42, 84, 70, 62),
}


class Partitura:
    def __init__(self, seme=9):
        self.eventi = {k: [] for k in CANALI}  # (tick assoluto, ordine, messaggio)
        self.rng = np.random.default_rng(seme)

    def nota(self, voce, battuta, tempo, durata, altezza, vel, umano=True):
        """battuta da 1; tempo e durata in semiminime."""
        ch = CANALI[voce][0]
        t0 = (battuta - 1) * BATTUTA + int(round(tempo * TPB))
        t1 = t0 + int(round(durata * TPB))  # la fine non si sposta: una nota ribattuta non viene troncata
        if umano:  # pochi millisecondi e poche unità di dinamica, sempre gli stessi (seme fisso)
            t0 += int(self.rng.integers(0, 9))
            vel += int(self.rng.integers(-3, 4))
        vel = int(min(127, max(1, vel)))
        self.eventi[voce].append((t0, 1, mido.Message("note_on", channel=ch, note=altezza, velocity=vel)))
        self.eventi[voce].append((t1, 0, mido.Message("note_off", channel=ch, note=altezza, velocity=0)))

    def cc(self, voce, tick, numero, valore):
        ch = CANALI[voce][0]
        self.eventi[voce].append((int(tick), 2, mido.Message("control_change", channel=ch, control=numero,
                                                              value=int(min(127, max(0, valore))))))

    def curva(self, voce, numero, punti, passo=60):
        """Curva di controller a tratti lineari; punti = [(battuta, valore)]."""
        for (b0, v0), (b1, v1) in zip(punti, punti[1:]):
            t0, t1 = (b0 - 1) * BATTUTA, (b1 - 1) * BATTUTA
            for t in range(t0, t1, passo):
                self.cc(voce, t, numero, v0 + (v1 - v0) * (t - t0) / (t1 - t0))
        self.cc(voce, (punti[-1][0] - 1) * BATTUTA, numero, punti[-1][1])


def melodia(p, voce, prima_battuta, tema, vel, legato=0.96, lega_ripetute=False, ottava=0, accento=6, entrata=0):
    """Scrive un tema. Con lega_ripetute una nota ribattuta a cavallo di battuta diventa una sola."""
    piatte = []
    for i, battuta in enumerate(tema):
        t = 0.0
        for alt, dur in battuta:
            piatte.append([prima_battuta + i, t, dur, alt + ottava])
            t += dur
    if lega_ripetute:
        unite = []
        for nota in piatte:
            if unite and unite[-1][3] == nota[3] and nota[1] == 0.0:
                unite[-1][2] += nota[2]
            else:
                unite.append(nota)
        piatte = unite
    for i, (b, t, dur, alt) in enumerate(piatte):
        v = vel + (accento if t == 0.0 else 0) + (entrata if i == 0 else 0)  # `entrata`: la prima nota
        p.nota(voce, b, t, dur * legato, alt, v)


def componi():
    p = Partitura()

    # --- Celesta: il tema in A e in A''; echi del motivo all'ottava sopra in A'; rintocchi in B.
    melodia(p, "celesta", 1, TEMA_APERTO, 64, legato=1.0, accento=0, entrata=-7)  # Mi piano, poi sale
    melodia(p, "celesta", 25, TEMA_APERTO, 63, legato=1.0, accento=3)
    for b, cellula in ((10, [M[0], M[1], M[2]]), (12, [n("F4"), n("A4"), n("Bb4")])):
        for i, alt in enumerate(cellula):  # eco in crome, dal secondo tempo, due ottave sopra
            p.nota("celesta", b, 1.0 + i * 0.5, 1.0, alt + 2 * OTT, 44 - 3 * i)
    for i, nome in enumerate(["A6", "E6", "C#6"]):  # battuta 24: tre gocce che riportano al tema
        p.nota("celesta", 24, i, 1.0, n(nome), 50 - 4 * i)

    # --- Flauto: il tema chiuso in A', il ponte in B, un'eco bassa del motivo in A''.
    melodia(p, "flauto", 9, TEMA_CHIUSO, 74, lega_ripetute=True)
    melodia(p, "flauto", 17, PONTE, 76, lega_ripetute=True)
    for i, alt in enumerate(M):
        p.nota("flauto", 26, 1.0 + i * 0.5, 0.5 if i < 2 else 1.0, alt + OTT, 58 - 2 * i)
    p.curva("flauto", 11, [(1, 96), (9, 96), (13, 108), (16, 92), (17, 102), (22, 114), (24, 98), (25, 90), (33, 96)])

    # --- Arpa: semiminime rade in A e A'', crome in A', arpeggi larghi in B.
    for b in range(1, N_BATTUTE + 1):
        acc = ARPA[ARMONIA[b - 1]]
        a = [n(x) for x in acc]
        if b <= 8 or b >= 25:
            if b in (8, 32):
                # semicadenza: l'arpa sale in crome verso la ripresa (e verso la giunzione del loop)
                for t, alt, vel in ((0, a[0], 54), (1, a[1], 50), (1.5, a[2], 52), (2, a[3], 56), (2.5, a[1] + OTT + 5, 60)):
                    p.nota("arpa", b, t, 1.6, alt, vel)
                continue
            for i, alt in enumerate(a[:3]):
                # la primissima battuta entra più piano: è anche il punto in cui il loop ricomincia
                p.nota("arpa", b, i, 2.6 - i * 0.6, alt, (47 if b == 1 else 54) - 4 * i * (b != 1))
        elif b <= 16:
            figura = [a[0], a[1], a[2], a[3], a[2], a[1]]  # su e giù, senza ripartire dal basso
            for i, alt in enumerate(figura):
                p.nota("arpa", b, i * 0.5, 1.4, alt, 56 - 2 * i + (6 if i == 0 else 0))
        else:
            figura = [a[0], a[1], a[0] + OTT, a[2], a[3], a[2] + OTT]  # solo a salire
            for i, alt in enumerate(figura):
                p.nota("arpa", b, i * 0.5, 1.8, alt, 54 + 2 * i + (4 if i == 0 else 0))

    # --- Archi: un letto pianissimo sotto A (copre anche la giunzione del loop), crescono in A',
    # si aprono in B (ottava sopra aggiunta) e tornano al pianissimo in A''.
    for b in range(1, N_BATTUTE + 1):
        voci = [n(x) for x in ARCHI[ARMONIA[b - 1]]]
        if 17 <= b <= 24:
            voci = voci + [voci[1] + OTT]
        for alt in voci:
            p.nota("archi", b, 0, 3.02, alt, 64, umano=False)  # leggero legato fra gli accordi
    p.curva("archi", 11, [(1, 46), (8, 44), (9, 48), (12, 60), (15, 66), (17, 72), (22, 100), (24, 86), (25, 62), (29, 48), (33, 46)])

    # --- Violoncello: fondamentali dalla seconda metà di A' alla fine di B.
    for b in range(13, 25):
        p.nota("violoncello", b, 0, 2.95, n(BASSO[ARMONIA[b - 1]]), 62, umano=False)
    p.curva("violoncello", 11, [(1, 60), (13, 60), (17, 78), (22, 100), (25, 66), (33, 60)])
    return p


def scrivi(p, ripetizioni, path):
    mid = mido.MidiFile(type=1, ticks_per_beat=TPB)
    guida = mido.MidiTrack()
    guida.append(mido.MetaMessage("track_name", name="Solaris Fracta - Titolo (leitmotiv)", time=0))
    guida.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM), time=0))
    guida.append(mido.MetaMessage("time_signature", numerator=METRO[0], denominator=METRO[1], time=0))
    guida.append(mido.MetaMessage("key_signature", key="Dm", time=0))
    lunghezza = N_BATTUTE * BATTUTA
    guida.append(mido.MetaMessage("end_of_track", time=lunghezza * ripetizioni + (BATTUTA * 4 if ripetizioni > 1 else 0)))
    mid.tracks.append(guida)
    for voce, (ch, prog, vol, pan, riv) in CANALI.items():
        tr = mido.MidiTrack()
        tr.append(mido.MetaMessage("track_name", name=voce, time=0))
        testa = [mido.Message("program_change", channel=ch, program=prog), mido.Message("control_change", channel=ch, control=7, value=vol),
                 mido.Message("control_change", channel=ch, control=10, value=pan),
                 mido.Message("control_change", channel=ch, control=91, value=riv),
                 mido.Message("control_change", channel=ch, control=93, value=0)]
        eventi = [(0, -1, m) for m in testa]
        for r in range(ripetizioni):
            eventi += [(t + r * lunghezza, o, m) for t, o, m in p.eventi[voce]]
        eventi.sort(key=lambda e: (e[0], e[1]))
        ora = 0
        for t, _, m in eventi:
            tr.append(m.copy(time=t - ora))
            ora = t
        mid.tracks.append(tr)
    mid.save(str(path))


def riepilogo(p):
    return {voce: sum(1 for _, _, m in ev if m.type == "note_on") for voce, ev in p.eventi.items()}


if __name__ == "__main__":
    fuori = Path(sys.argv[1])
    fuori.mkdir(parents=True, exist_ok=True)
    partitura = componi()
    scrivi(partitura, 1, fuori / "titolo_1x.mid")
    scrivi(partitura, 3, fuori / "titolo_3x.mid")
    print("note per voce:", riepilogo(partitura))
    print(f"durata di una ripetizione: {N_BATTUTE * METRO[0] * 60 / BPM:.3f} s")
