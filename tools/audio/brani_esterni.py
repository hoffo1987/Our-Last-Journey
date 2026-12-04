#!/usr/bin/env python3
"""Brani esterni della slice (D-14): famiglia Junkala «JRPG Music Pack», CC0.

  ponte      = Exploration1 - Grasslands                (pack #1 [Exploration])
  battaglia  = Action1 - Encounter With The Witches      (pack #5 [Action])

Gli zip sono quelli della ricognizione del Gate 0: si elencano senza estrarli, si legge il solo membro
che serve e se ne confronta lo sha256 con docs/gate0/evidence/musica-brani/dati/sha256-membri-zip.txt.
Il loop è sul file intero (giunzione progettata dall'autore). Si porta il livello a −16 LUFS e il
true peak sotto −1 dBTP con un solo guadagno (nessuna compressione), poi Vorbis q4. Il micro-raccordo
di 8 ms si applica solo se, sul file codificato, G1 o G2 (tools/audio/giunzione.py) non passano.

«ponte» era Exploration4 - Prairie Nights: non passa la soglia G3 della giunzione (1,12 contro 1,0,
anche sull'originale dell'autore), e la soglia non si sposta dopo la misura. Grasslands è l'alternativa
già indicata dalla ricognizione (stesso pack, Fa maggiore, relativa di Re minore) e passa G1–G4.
Per tornare a Prairie Nights basta cambiare `membro` qui sotto: la scelta fra i due è d'ascolto.

Gli archivi si cercano in SF_AUDIO_SORGENTI (tools/audio/comune.py); per riscaricarli e verificarli:
python3 -I tools/audio/scarica_sorgenti.py <cartella nuova e vuota>.
Uso: python3 -I tools/audio/brani_esterni.py
"""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import comune as c  # noqa: E402
from giunzione import misura_giunzione, raccordo  # noqa: E402

ELENCO_SHA = c.ROOT / "docs/gate0/evidence/musica-brani/dati/sha256-membri-zip.txt"
BRANI = [
    {"id": "ponte", "zip": "musica-brani/zips/jrpg-pack-1-exploration/pkg.zip", "membro": "Exploration1 - Grasslands.ogg"},
    {"id": "battaglia", "zip": "musica-brani/zips/jrpg-pack-5-action/pkg.zip", "membro": "Action1 - Encounter With The Witches.ogg"},
]
BERSAGLIO_LUFS = -16.0
TETTO_TP = -1.0


def sha_attesi():
    out = {}
    for riga in ELENCO_SHA.read_text(encoding="utf-8").splitlines():
        if "  " in riga:
            h, path = riga.split("  ", 1)
            out[Path(path).name] = h
    return out


def estrai(brano, attesi):
    archivio = c.sorgente(brano["zip"])
    z = zipfile.ZipFile(archivio)
    nomi = [i for i in z.infolist() if Path(i.filename).name == brano["membro"] and "__MACOSX" not in i.filename]
    assert len(nomi) == 1, f"{brano['membro']}: {len(nomi)} membri con questo nome"
    info = nomi[0]
    assert info.file_size < 20_000_000, "membro troppo grande"
    dati = z.read(info)
    h = hashlib.sha256(dati).hexdigest()
    assert h == attesi[brano["membro"]], f"sha256 diverso dalla ricognizione per {brano['membro']}: {h}"
    dest = c.BUILD / "esterni" / brano["id"]
    dest.mkdir(parents=True, exist_ok=True)
    f = dest / "originale.ogg"
    f.write_bytes(dati)
    return f, h, hashlib.sha256(archivio.read_bytes()).hexdigest(), info.filename


def main():
    attesi = sha_attesi()
    esito = []
    for b in BRANI:
        orig, sha_membro, sha_zip, nome_membro = estrai(b, attesi)
        x, sr = c.decodifica(orig)
        assert sr == c.SR, sr
        m0 = c.misura_ebur128(orig)
        g_originale = misura_giunzione(x, sr)
        wav = c.BUILD / "esterni" / b["id"] / "livellato.wav"
        ogg = c.ASSETS / "musica" / f"{b['id']}.ogg"
        guadagno = BERSAGLIO_LUFS - m0["I_LUFS"]
        usa_raccordo = False
        for _ in range(8):
            y = x * c.lin(guadagno)
            if usa_raccordo:
                y = raccordo(y, sr)
            c.scrivi_wav(wav, y)
            c.codifica_ogg(wav, ogg, qualita=4)
            m = c.misura_ebur128(ogg)
            dec, _ = c.decodifica(ogg)
            assert len(dec) == len(x), (len(dec), len(x))
            e = misura_giunzione(dec, sr)["esiti"]
            if not usa_raccordo and not (e["G1_salto_su_p99"] and e["G2_click_su_p999"]):
                usa_raccordo = True
                continue
            # prima il true peak (vincolo rigido), poi la loudness dentro ±1 LU
            if m["TP_dBTP"] > TETTO_TP - 0.1:
                guadagno -= m["TP_dBTP"] - (TETTO_TP - 0.3)
                continue
            if abs(m["I_LUFS"] - BERSAGLIO_LUFS) > 0.15 and m["TP_dBTP"] + (BERSAGLIO_LUFS - m["I_LUFS"]) <= TETTO_TP - 0.1:
                guadagno += BERSAGLIO_LUFS - m["I_LUFS"]
                continue
            break
        dec, _ = c.decodifica(ogg)
        esito.append({
            "id": b["id"], "file": str(ogg.relative_to(c.ROOT)), "membro_zip": nome_membro, "sha256_membro": sha_membro,
            "sha256_zip": sha_zip, "campioni": len(dec), "sr": sr, "guadagno_dB": round(guadagno, 2),
            "raccordo_8ms": usa_raccordo, "originale_ebur128": m0, "ebur128": c.misura_ebur128(ogg),
            "giunzione_originale": g_originale, "giunzione": misura_giunzione(dec, sr),
        })
    (c.BUILD / "esterni_info.json").write_text(json.dumps(esito, indent=2, ensure_ascii=False))
    for e in esito:
        print(e["id"], e["campioni"], "guadagno", e["guadagno_dB"], "raccordo", e["raccordo_8ms"], e["ebur128"])
        print("   originale:", {k: round(v, 3) for k, v in e["giunzione_originale"]["misure"].items()}, e["giunzione_originale"]["esiti"])
        print("   consegnato:", {k: round(v, 3) for k, v in e["giunzione"]["misure"].items()}, e["giunzione"]["esiti"])


if __name__ == "__main__":
    main()
