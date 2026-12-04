#!/usr/bin/env python3
"""Genera docs/gate0/curva_intensita.svg dal beat sheet (NARRATIVA_STRUTTURA.md §6).

Dati: intensità 1–10 per beat, percorso completo. I beat opzionali sono disegnati
con marcatore vuoto. Uno scontro dell'Atto II (8:10) è un'aggiunta del produttore
(DECISIONI.md, D-03). Uso: python3 tools/gate0/curva_intensita.py
"""
from pathlib import Path

# (minuto "m:ss", intensità, opzionale, etichetta diretta o None)
BEATS = [
    ("0:00", 2, False, None),
    ("0:40", 2, False, None),
    ("1:10", 4, False, None),
    ("1:50", 5, False, None),
    ("2:40", 7, False, "NOVE cade dal campanile"),
    ("3:30", 6, False, None),
    ("4:15", 3, False, "F1: la prima scelta"),
    ("4:50", 3, False, None),
    ("5:50", 5, False, None),
    ("6:40", 4, False, None),
    ("7:10", 3, False, None),
    ("8:10", 5, False, None),
    ("9:00", 6, False, "Il puzzle della navata"),
    ("11:20", 4, False, None),
    ("11:50", 6, True, None),
    ("13:00", 2, True, "Il falò"),
    ("15:40", 5, False, None),
    ("16:30", 6, False, None),
    ("17:10", 7, False, None),
    ("18:40", 8, False, None),
    ("20:50", 9, False, None),
    ("21:20", 10, False, "Fase 2: l'Eclissi"),
    ("23:10", 3, False, "«Con chi stavo parlando?»"),
    ("23:30", 8, False, "La scelta"),
    ("24:00", 6, False, None),
    ("25:00", 1, False, None),
]
ACTS = [("Atto I", 0, 6 + 40 / 60), ("Atto II", 6 + 40 / 60, 16.5), ("Atto III", 16.5, 24), ("Finale", 24, 25)]

W, H = 960, 430
ML, MR, MT, MB = 56, 24, 78, 54
PW, PH = W - ML - MR, H - MT - MB


def minutes(s):
    m, sec = s.split(":")
    return int(m) + int(sec) / 60


def x(t):
    return ML + t / 25 * PW


def y(v):
    return MT + PH - v / 10 * PH


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def build():
    pts = [(minutes(t), v, opt, lab) for t, v, opt, lab in BEATS]
    o = []
    o.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" '
             'aria-labelledby="t d" font-family="system-ui, -apple-system, Segoe UI, sans-serif">')
    o.append('<title id="t">Curva d\'intensità di Solaris Fracta, percorso completo</title>')
    o.append('<desc id="d">Intensità da 1 a 10 per ciascun beat, dal minuto 0 al 25. Tre picchi crescenti '
             '(2:40 intensità 7, 9:00 intensità 6, 21:20 intensità 10) e tre valli sempre più profonde '
             '(4:15, 13:00, 23:10). La tabella completa è in ONE_PAGER.md.</desc>')
    o.append("""<style>
  .surface{fill:#ffffff} .band{fill:#f3f3f3} .grid{stroke:#e2e2e2;stroke-width:1}
  .axis{stroke:#bdbdbd;stroke-width:1} .t1{fill:#191919} .t2{fill:#666666}
  .series{stroke:#257de0;fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
  .wash{fill:#257de0;fill-opacity:.10} .dot{fill:#257de0;stroke:#ffffff;stroke-width:2}
  .hollow{fill:#ffffff;stroke:#257de0;stroke-width:2} .lead{stroke:#9a9a9a;stroke-width:1}
  @media (prefers-color-scheme: dark){
    .surface{fill:#191919} .band{fill:#232323} .grid{stroke:#333333} .axis{stroke:#555555}
    .t1{fill:#efefef} .t2{fill:#9c9c9c} .series{stroke:#338ced} .wash{fill:#338ced}
    .dot{fill:#338ced;stroke:#191919} .hollow{fill:#191919;stroke:#338ced} .lead{stroke:#6b6b6b}
  }
</style>""")
    o.append(f'<rect class="surface" x="0" y="0" width="{W}" height="{H}"/>')
    # titolo e chiave
    o.append(f'<text class="t1" x="{ML}" y="28" font-size="17" font-weight="600">Curva d\'intensità — percorso completo (~25 min)</text>')
    o.append(f'<text class="t2" x="{ML}" y="50" font-size="13">Intensità 1–10 per beat, dalla struttura narrativa (§6). Tre picchi crescenti, tre valli sempre più profonde.</text>')
    kx = W - MR - 250
    o.append(f'<circle class="dot" cx="{kx}" cy="24" r="5"/><text class="t2" x="{kx + 10}" y="28" font-size="12">beat obbligatorio</text>')
    o.append(f'<circle class="hollow" cx="{kx + 130}" cy="24" r="4.5"/><text class="t2" x="{kx + 140}" y="28" font-size="12">opzionale</text>')
    # bande degli atti
    for i, (name, a, b) in enumerate(ACTS):
        if i % 2 == 0:
            o.append(f'<rect class="band" x="{x(a):.1f}" y="{MT}" width="{x(b) - x(a):.1f}" height="{PH}"/>')
        o.append(f'<text class="t2" x="{(x(a) + x(b)) / 2:.1f}" y="{MT - 8}" font-size="12" text-anchor="middle">{name}</text>')
    # griglia orizzontale e asse y
    for v in (0, 2, 4, 6, 8, 10):
        o.append(f'<line class="{"axis" if v == 0 else "grid"}" x1="{ML}" x2="{ML + PW}" y1="{y(v):.1f}" y2="{y(v):.1f}"/>')
        o.append(f'<text class="t2" x="{ML - 10}" y="{y(v) + 4:.1f}" font-size="12" text-anchor="end">{v}</text>')
    for t in range(0, 26, 5):
        o.append(f'<text class="t2" x="{x(t):.1f}" y="{MT + PH + 20}" font-size="12" text-anchor="middle">{t}:00</text>')
    o.append(f'<text class="t2" x="{ML + PW / 2}" y="{H - 10}" font-size="12" text-anchor="middle">minuto di gioco</text>')
    # area e linea
    path = " ".join(f"{'M' if i == 0 else 'L'}{x(t):.1f},{y(v):.1f}" for i, (t, v, _, _) in enumerate(pts))
    o.append(f'<path class="wash" d="{path} L{x(pts[-1][0]):.1f},{y(0):.1f} L{x(0):.1f},{y(0):.1f} Z"/>')
    o.append(f'<path class="series" d="{path}"/>')
    for t, v, opt, lab in pts:
        o.append(f'<circle class="{"hollow" if opt else "dot"}" cx="{x(t):.1f}" cy="{y(v):.1f}" r="{4.5 if opt else 5}"/>')
    # etichette dirette selettive (posizioni scelte a mano per evitare collisioni)
    offsets = {
        "NOVE cade dal campanile": (0, -16, "middle"),
        "F1: la prima scelta": (0, 24, "middle"),
        "Il puzzle della navata": (0, -16, "middle"),
        "Il falò": (0, 24, "middle"),
        "Fase 2: l'Eclissi": (-14, 12, "end"),
        "«Con chi stavo parlando?»": (-10, 26, "end"),
        "La scelta": (10, -10, "start"),
    }
    for t, v, opt, lab in pts:
        if not lab:
            continue
        dx, dy, anchor = offsets[lab]
        o.append(f'<text class="t1" x="{x(t) + dx:.1f}" y="{y(v) + dy:.1f}" font-size="12.5" text-anchor="{anchor}">{esc(lab)}</text>')
    o.append("</svg>")
    return "\n".join(o)


if __name__ == "__main__":
    out = Path(__file__).resolve().parents[2] / "docs" / "gate0" / "curva_intensita.svg"
    out.write_text(build(), encoding="utf-8")
    print(out)
