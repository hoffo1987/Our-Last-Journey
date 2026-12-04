"""Utilità comuni della pipeline audio: lettura e scrittura, misure con ffmpeg, livelli, codifica.

Tutto a 44.100 Hz: è la frequenza dei brani esterni (nessun ricampionamento) e il motore apre
l'AudioContext alla stessa frequenza, così i punti di loop restano interi.
"""
import hashlib
import json
import os
import re
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
SR = 44100

# Percorsi fuori dal repository, configurabili:
#   SF_AUDIO_SORGENTI  cartella degli archivi esterni, con la disposizione della ricognizione del Gate 0
#                      (musica-brani/zips/<pack>/pkg.zip, sfx/oga_fantozzi_stone/…). Si ricrea con
#                      python3 -I tools/audio/scarica_sorgenti.py <cartella nuova e vuota>.
#   SF_AUDIO_BUILD     cartella dei file intermedi (WAV, MIDI, json di passaggio).
# Senza variabili si usano le cartelle della sessione di ricognizione, se ci sono ancora.
_RICOGNIZIONE = Path("/tmp/claude-0/s/006553459578/scratchpad")
SORGENTI = Path(os.environ.get("SF_AUDIO_SORGENTI", _RICOGNIZIONE / "dl"))
BUILD = Path(os.environ.get("SF_AUDIO_BUILD", (_RICOGNIZIONE if _RICOGNIZIONE.is_dir() else Path(tempfile.gettempdir())) / "audio-build"))
ASSETS = ROOT / "assets" / "audio"


def sorgente(rel):
    """Percorso di un archivio esterno; se manca, dice come procurarselo invece di fallire a metà."""
    p = SORGENTI / rel
    if not p.is_file():
        raise SystemExit(f"Manca {p}. Scarica gli archivi con: python3 -I tools/audio/scarica_sorgenti.py <cartella nuova>, "
                         f"poi rilancia con SF_AUDIO_SORGENTI=<cartella>.")
    return p


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def db(x):
    return 20 * np.log10(np.maximum(np.abs(x), 1e-12))


def lin(d):
    return 10 ** (d / 20)


def scrivi_wav(path, x, sr=SR):
    """WAV PCM a 24 bit (mono o stereo), senza dither: il passo successivo è sempre Vorbis."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    q = np.clip(np.round(x * 8388607.0), -8388608, 8388607).astype("<i4")
    raw = q.astype("<i4").tobytes()
    b = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(str(path), "wb") as w:
        w.setnchannels(x.shape[1])
        w.setsampwidth(3)
        w.setframerate(sr)
        w.writeframes(b)


def decodifica(path, canali=None):
    """Decodifica qualunque file audio con ffmpeg in float64 [n, canali] alla sua frequenza."""
    info = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
                           "stream=sample_rate,channels", "-of", "json", str(path)],
                          check=True, capture_output=True, text=True)
    st = json.loads(info.stdout)["streams"][0]
    sr, ch = int(st["sample_rate"]), int(st["channels"])
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-acodec", "pcm_f32le", "-"],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(raw, dtype="<f4").astype(np.float64).reshape(-1, ch)
    if canali == 1 and ch > 1:
        x = x.mean(axis=1, keepdims=True)
    return x, sr


def codifica_ogg(wav, ogg, qualita=4):
    """Vorbis (libvorbis): conserva il numero esatto di campioni, quindi il loop sul file intero."""
    Path(ogg).parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-map_metadata", "-1", "-fflags", "+bitexact",
                    "-flags:a", "+bitexact", "-c:a", "libvorbis", "-q:a", str(qualita), str(ogg)], check=True)


def misura_ebur128(path):
    """Loudness integrata (LUFS), LRA e true peak (dBTP) con ffmpeg ebur128=peak=true."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true",
                        "-f", "null", "-"], capture_output=True, text=True)
    coda = r.stderr[r.stderr.rfind("Summary:"):]
    def num(chiave):
        m = re.search(chiave + r":\s*(-?[\d.]+|-?inf)", coda)
        return float(m.group(1)) if m else None
    return {"I_LUFS": num("I"), "LRA_LU": num("LRA"), "TP_dBTP": num("Peak")}


def true_peak_db(x, sovra=4):
    """True peak stimato con sovracampionamento 4× (come BS.1770)."""
    y = signal.resample_poly(x, sovra, 1, axis=0)
    return float(db(np.max(np.abs(y))))


def limitatore(x, soglia_db=-1.5, rilascio_ms=120, anticipo_ms=3, sr=SR, anello=False):
    """Limitatore con anticipo: riduce solo i picchi sopra la soglia, lascia intatto il resto.
    Con anello=True il segnale è un loop: l'inviluppo di guadagno è continuo fra fine e inizio."""
    from scipy.ndimage import minimum_filter1d, convolve1d
    soglia = lin(soglia_db)
    y = x if x.ndim == 2 else x[:, None]
    picco = np.max(np.abs(signal.resample_poly(y, 4, 1, axis=0)).reshape(len(y), 4, -1), axis=(1, 2))
    g = np.minimum(1.0, soglia / np.maximum(picco, 1e-12))
    if g.min() >= 1.0:
        return x, 0.0
    modo = "wrap" if anello else "nearest"
    n_ant = max(1, int(sr * anticipo_ms / 1000))
    g = minimum_filter1d(g, size=2 * n_ant + 1, mode=modo)  # anticipa la riduzione
    a_ril = np.exp(-1.0 / (sr * rilascio_ms / 1000))
    out = np.empty_like(g)
    stato = 1.0
    for giro in range(2 if anello else 1):  # nel loop il secondo giro parte dallo stato di fine brano
        for i, v in enumerate(g):
            stato = v if v < stato else a_ril * stato + (1 - a_ril) * v
            out[i] = stato
    k = np.hanning(2 * n_ant + 1)
    out = np.minimum(out, convolve1d(out, k / k.sum(), mode=modo))
    z = y * out[:, None]
    return (z if x.ndim == 2 else z[:, 0]), float(db(out.min()))


def normalizza_picco(x, picco_db):
    return x * (lin(picco_db) / max(np.max(np.abs(x)), 1e-12))
