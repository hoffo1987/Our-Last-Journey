#!/usr/bin/env python3
"""Il motivo di tre note: «ninna nanna di vetro» e Sfiato di NOVE (NARRATIVA §4, §5.2).

Unica fonte di verità per la musica e per la sintesi dello sfiato. Le altezze coincidono con
RULES.heat.ventNotes del motore (src/data/combat/rules.js): lo verifica test/audio.motivo.test.js.
Uso: python3 -I tools/audio/motivo.py   → riscrive src/data/music/motivo.js
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# (nome, numero MIDI, durata in semiminime nel tema). Mi–Sol–La: in Re minore la nona, l'undicesima
# e la quinta. Il motivo sale e si ferma sulla nota stabile: una domanda che resta aperta.
MOTIVO = [("E4", 64, 1.0), ("G4", 67, 1.0), ("A4", 69, 1.0)]
TONALITA = "Re minore"
BPM = 72
METRO = (3, 4)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def scrivi_js():
    note = [{"nome": n, "midi": m, "hz": round(hz(m), 3), "durata": d} for n, m, d in MOTIVO]
    testo = (
        "// GENERATO da tools/audio/motivo.py: non modificare a mano.\n"
        "// Le prime tre note del leitmotiv: la «ninna nanna di vetro» di Lyra e le tre note delle\n"
        "// ventole di NOVE durante lo Sfiato. `durata` è in semiminime.\n\n"
        f"export const TONALITA = {json.dumps(TONALITA, ensure_ascii=False)};\n"
        f"export const BPM = {BPM};\n"
        f"export const METRO = {json.dumps(list(METRO))};\n\n"
        "export const MOTIVO = Object.freeze([\n"
        + "".join(f"  Object.freeze({json.dumps(n, ensure_ascii=False)}),\n" for n in note)
        + "]);\n\n"
        "/** I nomi delle note, nell'ordine in cui il motore li mette nell'evento `sfiato`. */\n"
        "export const NOTE_MOTIVO = Object.freeze(MOTIVO.map((n) => n.nome));\n"
    )
    out = ROOT / "src" / "data" / "music" / "motivo.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(testo, encoding="utf-8")
    return out


if __name__ == "__main__":
    print(scrivi_js().relative_to(ROOT))
