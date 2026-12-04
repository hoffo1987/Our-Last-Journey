#!/usr/bin/env python3
"""Misure dell'audio consegnato (TARGET A1–A6) → docs/gate2/evidence/audio/misure.json, più le immagini.

Misura i file in assets/audio (non i WAV intermedi):
  A1  loudness integrata dei brani: ffmpeg -i <file> -af ebur128=peak=true -f null -
  A2  true peak di brani ed effetti: lo stesso comando (riga «Peak» del riepilogo)
  A3  giunzione di loop: tools/audio/giunzione.py (soglie dichiarate lì) sul file decodificato
  A6  peso totale dei file audio
  e scrive in ascolto/ gli estratti delle giunzioni (ultimi 6 s + primi 6 s) per l'ascolto umano di A3
  e, per lo sfiato, che le tre ventole siano intonate sulle note del motivo.
A3 (uscita del motore), A4 e A5 si misurano nel browser: node e2e/audio.mjs docs/gate2/evidence/audio
(scrive e2e-audio.json, che qui viene riassunto). Uso: python3 -I tools/audio/misura.py
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402
import comune as c  # noqa: E402
from giunzione import SOGLIE, misura_giunzione  # noqa: E402
from motivo import MOTIVO, hz  # noqa: E402

EV = c.ROOT / "docs/gate2/evidence/audio"
BRANI = ["titolo", "ponte", "battaglia"]
CMD_EBUR = "ffmpeg -hide_banner -nostats -i {file} -af ebur128=peak=true -f null -"


def spettrogramma(path, dest, larghezza=900, altezza=220):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-lavfi",
                    f"aformat=channel_layouts=mono,showspectrumpic=s={larghezza}x{altezza}:legend=0:scale=log:fscale=log:color=magma",
                    str(dest)], check=True)


def onda_giunzione(x, sr, ms=40, w=900, h=160):
    """Disegna gli ultimi e i primi `ms` del brano affiancati: la giunzione è la riga verticale."""
    k = int(sr * ms / 1000)
    seg = np.concatenate([x[-k:, 0], x[:k, 0]])
    img = Image.new("RGB", (w, h), (18, 16, 24))
    d = ImageDraw.Draw(img)
    scala = (h / 2 - 6) / max(np.max(np.abs(seg)), 1e-9)
    pts = [(i * (w - 1) / (len(seg) - 1), h / 2 - v * scala) for i, v in enumerate(seg)]
    d.line([(w / 2, 0), (w / 2, h)], fill=(200, 80, 80))
    d.line(pts, fill=(235, 220, 180))
    return img


def foglio(immagini, colonne, dest, sfondo=(18, 16, 24)):
    """Contact sheet: [(etichetta, immagine)] in griglia."""
    w = max(i.width for _, i in immagini)
    h = max(i.height for _, i in immagini) + 16
    righe = (len(immagini) + colonne - 1) // colonne
    out = Image.new("RGB", (w * colonne, h * righe), sfondo)
    d = ImageDraw.Draw(out)
    for n, (etichetta, img) in enumerate(immagini):
        x, y = (n % colonne) * w, (n // colonne) * h
        d.text((x + 4, y + 2), etichetta, fill=(235, 220, 180))
        out.paste(img, (x, y + 16))
    out.save(dest, optimize=True)


def note_sfiato(path):
    """Nelle tre finestre dello sfiato cerca il picco spettrale fra 250 e 550 Hz."""
    x, sr = c.decodifica(path, canali=1)
    x = x[:, 0]
    out = []
    for i, (nome, midi, _) in enumerate(MOTIVO):
        t0 = 0.16 + 0.34 * i + 0.06
        seg = x[int(t0 * sr): int((t0 + 0.26) * sr)]
        n = 1 << 16
        sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n))
        f = np.fft.rfftfreq(n, 1 / sr)
        banda = (f > 250) & (f < 550)
        fp = float(f[banda][np.argmax(sp[banda])])
        fondo = float(np.median(sp[banda]))
        out.append({"nota": nome, "attesa_hz": round(hz(midi), 2), "misurata_hz": round(fp, 2),
                    "scarto_cent": round(1200 * np.log2(fp / hz(midi)), 1),
                    "sopra_il_fondo_dB": round(float(c.db(sp[banda].max() / fondo)), 1)})
    return out


def estratto_giunzione(x, sr, dest, secondi=6.0):
    """Per l'ascolto umano di A3: gli ultimi `secondi` del brano seguiti dai primi. La giunzione è a metà."""
    k = int(sr * secondi)
    wav = c.BUILD / "ascolto" / (dest.stem + ".wav")
    c.scrivi_wav(wav, np.concatenate([x[-k:], x[:k]]), sr)
    c.codifica_ogg(wav, dest, qualita=4)


def alternativa_ponte():
    """«Exploration4 - Prairie Nights», la prima scelta per «ponte», scartata perché non passa G3.
    Si rimisura dall'archivio (se c'è) e se ne fa l'estratto, così la scelta d'ascolto resta possibile."""
    import hashlib
    import zipfile
    membro = "Exploration4 - Prairie Nights.ogg"
    atteso = "c206948bb882dd9e88d98045efce0fdcef1c5dfe59f3b45ac470b566e78a30fe"  # sha256-membri-zip.txt del Gate 0
    archivio = c.SORGENTI / "musica-brani/zips/jrpg-pack-1-exploration/pkg.zip"
    if not archivio.is_file():
        return None
    z = zipfile.ZipFile(archivio)
    info = [i for i in z.infolist() if Path(i.filename).name == membro and "__MACOSX" not in i.filename]
    assert len(info) == 1 and info[0].file_size < 20_000_000
    dati = z.read(info[0])
    assert hashlib.sha256(dati).hexdigest() == atteso
    f = c.BUILD / "ascolto" / "prairie-nights-originale.ogg"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_bytes(dati)
    x, sr = c.decodifica(f)
    m = c.misura_ebur128(f)
    estratto_giunzione(x * c.lin(-16.0 - m["I_LUFS"]), sr, EV / "ascolto" / "ponte-alternativa-prairie-nights-giunzione.ogg")
    return {"opera": "Exploration4 - Prairie Nights (stesso archivio, CC0)", "sha256_membro_zip": atteso, "stato": "non consegnato",
            "motivo": "la giunzione non passa G3; la soglia è dichiarata prima della misura e non si sposta",
            "originale_ebur128": m, "giunzione_originale": misura_giunzione(x, sr),
            "estratto_ascolto": "docs/gate2/evidence/audio/ascolto/ponte-alternativa-prairie-nights-giunzione.ogg"}


def main():
    EV.mkdir(parents=True, exist_ok=True)
    (EV / "ascolto").mkdir(exist_ok=True)
    tmp = c.BUILD / "immagini"
    tmp.mkdir(parents=True, exist_ok=True)
    manifesto = json.loads((c.ROOT / "assets/manifest.d/audio.json").read_text())["assets"]
    ris = {"generato_da": "tools/audio/misura.py", "comando_ebur128": CMD_EBUR,
           "soglie_giunzione_dichiarate": SOGLIE, "brani": {}, "sfx": {}}

    fogli_brani = []
    for b in BRANI:
        f = c.ASSETS / "musica" / f"{b}.ogg"
        x, sr = c.decodifica(f)
        m = c.misura_ebur128(f)
        g = misura_giunzione(x, sr)
        ris["brani"][b] = {
            "file": str(f.relative_to(c.ROOT)), "bytes": f.stat().st_size, "durata_s": round(len(x) / sr, 4), "campioni": len(x), "sr": sr,
            "kbps": round(f.stat().st_size * 8 / (len(x) / sr) / 1000, 1), "ebur128": m,
            "A1_loudness_ok": bool(abs(m["I_LUFS"] + 16) <= 1.0), "A2_true_peak_ok": bool(m["TP_dBTP"] <= -1.0),
            "giunzione": g,
        }
        estratto_giunzione(x, sr, EV / "ascolto" / f"{b}-giunzione.ogg")
        ris["brani"][b]["estratto_ascolto"] = f"docs/gate2/evidence/audio/ascolto/{b}-giunzione.ogg"
        sp = tmp / f"{b}.png"
        spettrogramma(f, sp)
        fogli_brani.append((f"{b}: spettrogramma (log), {len(x) / sr:.1f} s, I {m['I_LUFS']} LUFS, TP {m['TP_dBTP']} dBTP", Image.open(sp)))
        fogli_brani.append((f"{b}: ultimi 40 ms | primi 40 ms (giunzione del loop al centro)", onda_giunzione(x, sr)))
    foglio(fogli_brani, 1, EV / "brani_spettrogrammi_e_giunzioni.png")

    fogli_sfx = []
    for a in manifesto:
        if not a["id"].startswith("sfx-"):
            continue
        f = c.ROOT / a["url"]
        x, sr = c.decodifica(f)
        m = c.misura_ebur128(f)
        tp4 = c.true_peak_db(x)
        tp = max(tp4, m["TP_dBTP"] if m["TP_dBTP"] is not None else -99)
        ris["sfx"][a["id"][4:]] = {"file": a["url"], "bytes": f.stat().st_size, "durata_s": round(len(x) / sr, 3), "canali": x.shape[1],
                                   "TP_dBTP_ffmpeg": m["TP_dBTP"], "TP_dBTP_4x_numpy": round(tp4, 2), "A2_true_peak_ok": bool(tp <= -1.0),
                                   "licenza": a["license"]}
        sp = tmp / f"{a['id']}.png"
        spettrogramma(f, sp, 300, 150)
        fogli_sfx.append((f"{a['id'][4:]} ({len(x) / sr:.2f} s)", Image.open(sp)))
    foglio(fogli_sfx, 4, EV / "sfx_contact_sheet.png")

    ris["sfiato_note"] = note_sfiato(c.ASSETS / "sfx" / "sfiato.ogg")
    totale = sum((c.ROOT / a["url"]).stat().st_size for a in manifesto)
    ris["A6_peso"] = {"bytes": totale, "MB": round(totale / 1e6, 3), "limite_MB": 15, "ok": totale <= 15_000_000,
                      "musica_bytes": sum((c.ROOT / a["url"]).stat().st_size for a in manifesto if a["id"].startswith("musica-")),
                      "sfx_bytes": sum((c.ROOT / a["url"]).stat().st_size for a in manifesto if a["id"].startswith("sfx-")),
                      "file": len(manifesto)}
    info_titolo = json.loads((c.BUILD / "titolo_info.json").read_text()) if (c.BUILD / "titolo_info.json").exists() else None
    if info_titolo:
        ris["brani"]["titolo"]["resa"] = {k: info_titolo[k] for k in ("guadagno_dB", "riduzione_massima_limitatore_dB", "raccordo_8ms", "periodicita_residuo_dB")}
    if (c.BUILD / "esterni_info.json").exists():
        for e in json.loads((c.BUILD / "esterni_info.json").read_text()):
            ris["brani"][e["id"]]["lavorazione"] = {"guadagno_dB": e["guadagno_dB"], "raccordo_8ms": e["raccordo_8ms"],
                                                    "originale_ebur128": e["originale_ebur128"], "sha256_membro_zip": e["sha256_membro"],
                                                    "giunzione_originale": e["giunzione_originale"]}
    alt = alternativa_ponte()
    if alt:
        ris["ponte_alternativa_scartata"] = alt
    e2e = EV / "e2e-audio.json"
    if e2e.exists():
        d = json.loads(e2e.read_text())
        ris["browser_offline"] = {"comando": "node e2e/audio.mjs docs/gate2/evidence/audio", "nota": "OfflineAudioContext in Chromium headless: misura l'uscita del motore, non l'hardware audio",
                                  "controlli_passati": sum(1 for k in d["controlli"] if k["ok"]), "controlli_totali": len(d["controlli"]), **d["misure"]}
    ris["riepilogo"] = {
        "A1": all(b["A1_loudness_ok"] for b in ris["brani"].values()),
        "A2": all(b["A2_true_peak_ok"] for b in ris["brani"].values()) and all(s["A2_true_peak_ok"] for s in ris["sfx"].values()),
        "A3_file": {b: v["giunzione"]["passa"] for b, v in ris["brani"].items()},
        "A3_ascolto_umano": "da fare: nessuno ha ascoltato le giunzioni (estratti in docs/gate2/evidence/audio/ascolto/)",
        "A6": ris["A6_peso"]["ok"],
    }
    (EV / "misure.json").write_text(json.dumps(ris, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    for b, v in ris["brani"].items():
        print(f"{b:10s} I {v['ebur128']['I_LUFS']} LUFS  TP {v['ebur128']['TP_dBTP']} dBTP  LRA {v['ebur128']['LRA_LU']}  {v['kbps']} kbps  giunzione {v['giunzione']['esiti']}")
    print("sfx TP massimo:", max(max(s["TP_dBTP_4x_numpy"], s["TP_dBTP_ffmpeg"] or -99) for s in ris["sfx"].values()))
    print("sfiato:", ris["sfiato_note"])
    print("peso:", ris["A6_peso"])
    print("riepilogo:", ris["riepilogo"])


if __name__ == "__main__":
    main()
