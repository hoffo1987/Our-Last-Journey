#!/usr/bin/env python3
"""Pipeline audio completa: motivo → titolo → brani esterni → effetti → dati generati.

Uso:
  python3 -I tools/audio/build.py            rigenera tutto (circa due minuti)
  python3 -I tools/audio/build.py --metadati riscrive solo loops.js, provenienza e frammento di manifesto
Scrive: assets/audio/**, src/data/music/{motivo,loops}.js, assets/provenance/audio.json,
assets/manifest.d/audio.json. Poi vanno lanciati tools/assets/manifest.py e tools/assets/credits.py.
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import comune as c  # noqa: E402
import motivo  # noqa: E402

QUI = Path(__file__).resolve().parent
SF2 = "/usr/share/sounds/sf2/MuseScore_General_Full.sf2"
SF2_SHA256 = "59287cbb0f424ec76d1bc269eee40dfe0b02252588d72eb016b5d2382e710a8f"  # dalla ricognizione musica-librerie
EV_BRANI = "docs/gate0/evidence/musica-brani"
EV_LIB = "docs/gate0/evidence/musica-librerie"
EV_SFX = "docs/gate0/evidence/sfx"


def passo(script):
    print(f"== {script}", flush=True)
    subprocess.run([sys.executable, "-I", str(QUI / script)], check=True)


def voce_file(rel, derivato_da):
    return {"path": rel, "sha256": c.sha256(c.ROOT / rel), "derivato_da": derivato_da}


def metadati():
    titolo = json.loads((c.BUILD / "titolo_info.json").read_text())
    esterni = {e["id"]: e for e in json.loads((c.BUILD / "esterni_info.json").read_text())}
    sfx = json.loads((c.BUILD / "sfx_info.json").read_text())

    # --- loops.js: i campioni dei file consegnati -------------------------------------------
    loops = {"musica-titolo": titolo["campioni"], "musica-ponte": esterni["ponte"]["campioni"],
             "musica-battaglia": esterni["battaglia"]["campioni"]}
    righe = "".join(f"  '{k}': Object.freeze({{ startSample: 0, endSample: {v}, sampleRate: {c.SR} }}),\n" for k, v in loops.items())
    (c.ROOT / "src/data/music/loops.js").write_text(
        "// GENERATO da tools/audio/build.py: non modificare a mano.\n"
        "// Punti di loop dei brani, in campioni del file consegnato. Il loop è sul file intero: il Vorbis\n"
        "// conserva il numero esatto di campioni, e e2e/audio.mjs verifica che il browser li decodifichi tutti.\n\n"
        "export const LOOPS = Object.freeze({\n" + righe + "});\n", encoding="utf-8")

    # --- provenienza -------------------------------------------------------------------------
    sint = [e for e in sfx if e["origine"].startswith("sintesi")]
    passi = [e for e in sfx if e["origine"].startswith("registrazione")]
    voci = [
        {
            "id": "leitmotiv-titolo",
            "opera": "Solaris Fracta — «Ninna nanna di vetro» (leitmotiv, cue del titolo)",
            "autori": "Solaris Fracta (partitura originale scritta come codice)",
            "licenza": "PROPRIO",
            "fonte": "tools/audio/compose_titolo.py",
            "note": ("Partitura originale in Re minore, 3/4, 72 bpm, 32 battute (80 s); le prime tre note sono il motivo "
                     "Mi–Sol–La (tools/audio/motivo.py). Resa con FluidSynth 2.3.4 e la SoundFont MuseScore General "
                     "(voce «soundfont-musescore-general»), tre ripetizioni con taglio di quella centrale, −16 LUFS, Vorbis q4. "
                     "Comando: python3 -I tools/audio/render_titolo.py"),
            "files": [voce_file(titolo["file"], ["tools/audio/compose_titolo.py", "tools/audio/render_titolo.py",
                                                 "soundfont-musescore-general"])],
        },
        {
            "id": "soundfont-musescore-general",
            "opera": "MuseScore General HQ 0.2.1 (SoundFont usata per la resa del leitmotiv)",
            "autori": "S. Christian Collins, da Fluid R3 Mono (Michael Cowgill) e Fluid R3 (Frank Wen); archi d'insieme da VSCO 2 CE (Versilian Studios)",
            "licenza": "MIT",
            "fonte": "https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General_License.md",
            "note": (f"Pacchetto Ubuntu musescore-general-soundfont-lossless 0.2.1-1, file {SF2}, sha256 {SF2_SHA256}. "
                     f"Il file non è distribuito col gioco: è distribuita solo la resa. Prova di licenza: "
                     f"{EV_LIB}/licenze/ftp.osuosl.org_MuseScore_General_License.md "
                     f"(sha256 {c.sha256(c.ROOT / EV_LIB / 'licenze/ftp.osuosl.org_MuseScore_General_License.md')}, scaricata il 2026-12-04)."),
            "files": [],
        },
    ]
    for ident, titolo_opera, pack, pagina, prova, url_zip, wb in (
        ("ponte", "Exploration1 - Grasslands", "JRPG Music Pack #1 [Exploration]",
         "https://opengameart.org/content/jrpg-pack-1-exploration", "oga-jrpg-pack-1-exploration.html",
         "https://opengameart.org/sites/default/files/JRPG%20Music%20Pack%20%231%20%5BExploration%5D%20by%20Juhani%20Junkala.zip", "20260218015129"),
        ("battaglia", "Action1 - Encounter With The Witches", "JRPG Music Pack #5 [Action]",
         "https://opengameart.org/content/jrpg-pack-5-action", "oga-jrpg-pack-5-action.html",
         "https://opengameart.org/sites/default/files/JRPG%20Music%20Pack%20%235%20%5BAction%5D%20by%20Juhani%20Junkala.zip", "20261130183303"),
    ):
        e = esterni[ident]
        modifiche = f"guadagno {e['guadagno_dB']:+.1f} dB (da {e['originale_ebur128']['I_LUFS']} a {e['ebur128']['I_LUFS']} LUFS)"
        if e["raccordo_8ms"]:
            modifiche += ", micro-raccordo di 8 ms sull'ultimo tratto per togliere il gradino alla giunzione del loop"
        voci.append({
            "id": f"junkala-{ident}",
            "opera": f"{titolo_opera} ({pack})",
            "autori": "Juhani Junkala (SubspaceAudio)",
            "licenza": "CC0-1.0",
            "fonte": pagina,
            "note": (f"Cue «{ident}». Archivio: {url_zip} (sha256 {e['sha256_zip']}), membro «{e['membro_zip']}» "
                     f"(sha256 {e['sha256_membro']}, uguale a {EV_BRANI}/dati/sha256-membri-zip.txt). Prova di licenza: "
                     f"{EV_BRANI}/licenze/{prova} (sha256 {c.sha256(c.ROOT / EV_BRANI / 'licenze' / prova)}, scaricata il 2026-12-04) e "
                     f"{EV_BRANI}/licenze/junkala-jrpg-pack-INFO.txt (dallo zip: «released under CC0»). "
                     f"L'API di Wayback segnala uno snapshot della pagina del {wb[:4]}-{wb[4:6]}-{wb[6:8]} (non scaricato). "
                     f"Modifiche: {modifiche}, ricodifica Vorbis q4. Comando: python3 -I tools/audio/brani_esterni.py"),
            "files": [voce_file(e["file"], [f"{e['membro_zip']} sha256:{e['sha256_membro']}"])],
        })
    voci.append({
        "id": "sfx-sintesi",
        "opera": "Solaris Fracta — effetti sonori per sintesi modale (cristallo, campane, carillon, NOVE)",
        "autori": "Solaris Fracta (sintesi con codice proprio)",
        "licenza": "PROPRIO",
        "fonte": "tools/audio/build_sfx.py",
        "note": ("Somme di modi smorzati, rumore filtrato e riverbero sintetico (numpy/scipy), semi fissi: nessun campione "
                 "esterno. Lo sfiato usa le tre note del motivo (tools/audio/motivo.py). Comando: python3 -I tools/audio/build_sfx.py"),
        "files": [voce_file(e["file"], [e["origine"]]) for e in sint],
    })
    voci.append({
        "id": "sfx-passi-pietra",
        "opera": "Fantozzi's Footsteps (Grass/Sand & Stone) — passi su pietra",
        "autori": "Fantozzi (registrazioni), qubodup (tagli)",
        "licenza": "CC0-1.0",
        "fonte": "https://opengameart.org/content/fantozzis-footsteps-grasssand-stone",
        "note": ("Archivio: https://opengameart.org/sites/default/files/Fantozzi-footsteps.7z (sha256 "
                 "415d360e0911c1c1c5355ee94023b772e6f4044f59b9b580610e7dbffd1840fd). Prova di licenza: "
                 f"{EV_SFX}/licenze/oga_fantozzi_stone.html (sha256 {c.sha256(c.ROOT / EV_SFX / 'licenze/oga_fantozzi_stone.html')}, "
                 "scaricata il 2026-12-04). Modifiche: mono, passa-alto a 60 Hz, sfumatura ai bordi, livello, Vorbis q5."),
        "files": [voce_file(e["file"], [f"{e['origine'].split(': ', 1)[1]} sha256:{e['sha256_sorgente']}"]) for e in passi],
    })
    (c.ROOT / "assets/provenance/audio.json").write_text(json.dumps({"voci": voci}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # --- frammento di manifesto --------------------------------------------------------------
    prov = "assets/provenance/audio.json#"
    assets = [
        {"id": "musica-titolo", "type": "audio", "url": titolo["file"], "group": "avvio", "license": "PROPRIO", "provenance": prov + "leitmotiv-titolo"},
        {"id": "musica-ponte", "type": "audio", "url": esterni["ponte"]["file"], "group": "atto1", "license": "CC0-1.0", "provenance": prov + "junkala-ponte"},
        {"id": "musica-battaglia", "type": "audio", "url": esterni["battaglia"]["file"], "group": "atto1", "license": "CC0-1.0", "provenance": prov + "junkala-battaglia"},
    ]
    for e in sfx:
        registrato = e["origine"].startswith("registrazione")
        assets.append({"id": f"sfx-{e['id']}", "type": "audio", "url": e["file"],
                       "group": "avvio" if e["id"].startswith("ui-") else "atto1",
                       "license": "CC0-1.0" if registrato else "PROPRIO",
                       "provenance": prov + ("sfx-passi-pietra" if registrato else "sfx-sintesi")})
    out = c.ROOT / "assets/manifest.d/audio.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"assets": assets}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"loops.js, provenienza ({len(voci)} voci), frammento di manifesto ({len(assets)} file)")


if __name__ == "__main__":
    if "--metadati" not in sys.argv:
        assert c.sha256(SF2) == SF2_SHA256, "SoundFont diversa da quella della ricognizione"
        print(motivo.scrivi_js().relative_to(c.ROOT))
        for script in ("render_titolo.py", "brani_esterni.py", "build_sfx.py"):
            passo(script)
    metadati()
