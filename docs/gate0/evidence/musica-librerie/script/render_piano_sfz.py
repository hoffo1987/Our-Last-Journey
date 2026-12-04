"""Variazione pianoforte (batt. 5-12 del test: melodia del flauto a destra + arpeggio dell'arpa a sinistra)
resa con Salamander Grand Piano V3 (CC-BY 3.0, A. Holm) letto da SFZ dal mini-campionatore.
Uso: python3 -I render_piano_sfz.py <salamander_dir_con_sfz_e_ogg> <midi_full> <out_dir>"""
import sys, os, json, subprocess
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import minisampler as ms
from sfzlite import parse_sfz
from measure import measure
SAL, MID, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
class SfzInstrument(ms.Instrument):
    def __init__(self, sfz, **kw):
        self.name = os.path.basename(sfz)
        self.zones, self.ignored = parse_sfz(sfz)
        self.zones = [z for z in self.zones if z['file']]
        self.attack, self.release, self.release_mode = kw.get('attack', 0.002), kw.get('release', 1.0), 'env'
        self.cache = {}; self.rr = {}; self.onset_trim = False
        self.stats = dict(notes=0, out_of_range=0, max_shift=0.0, truncated=0)
    def load(self, z):
        if z['file'] not in self.cache:
            x, sr = sf.read(z['file'], dtype='float32', always_2d=True)
            if sr != ms.SR:  # Salamander OGG: 48 kHz -> 44,1 kHz
                from scipy.signal import resample_poly
                x = resample_poly(x, 147, 160, axis=0).astype(np.float32)
            if x.shape[1] == 1: x = np.repeat(x, 2, axis=1)
            self.cache[z['file']] = x * z['volume']
        return self.cache[z['file']]
piano = SfzInstrument(os.path.join(SAL, 'SalamanderGrandPianoV3.sfz'), release=1.0)
tr = ms.midi_tracks(MID)
BAR = 4 * 60 / 72
t0, t1 = 4 * BAR, 12 * BAR
notes = []
for (a, b, p, v) in tr['Flute']['notes']:
    notes.append((a - t0, b - a, p + 12, min(127, v + 6)))  # destra un'ottava sopra
for (a, b, p, v) in tr['Harp']['notes']:
    if t0 <= a < t1: notes.append((a - t0, b - a, p, max(30, v - 18)))  # sinistra piu' piano
total = t1 - t0 + 3.0; n = int(total * ms.SR); buf = np.zeros((n, 2), np.float32)
for (a, d, p, v) in notes:
    y = piano.note(p, v, d); i = int(a * ms.SR); j = min(n, i + len(y)); buf[i:j] += y[:j - i]
ir = ms.synth_ir(rt60=1.8)
from scipy.signal import fftconvolve
wet = np.stack([fftconvolve(buf[:, c], ir[:, c])[:n] for c in range(2)], axis=1)
mix = buf + 0.25 * wet
wav = os.path.join(OUT, 'salamander_piano_variazione.wav'); sf.write(wav, mix, ms.SR, subtype='FLOAT')
m = measure(wav); g = -18 - m['I_LUFS']
if m['TP_dBTP'] + g > -1: g = -1 - m['TP_dBTP']
ogg = os.path.join(OUT, 'salamander_piano_variazione.ogg')
subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-y', '-i', wav, '-af', f'volume={g:.2f}dB', '-c:a', 'libvorbis', '-q:a', '5', ogg], check=True)
res = dict(raw=m, gain_db=round(g, 2), ogg=measure(ogg), ogg_bytes=os.path.getsize(ogg), stats=piano.stats,
           zones=len(piano.zones), ignored_opcodes=dict(piano.ignored))
json.dump(res, open(os.path.join(OUT, 'salamander_piano_measures.json'), 'w'), indent=1)
print(json.dumps({k: res[k] for k in ['gain_db', 'ogg_bytes', 'stats', 'zones', 'ignored_opcodes']}, indent=1), res['ogg']['I_LUFS'], res['ogg']['TP_dBTP'], res['raw']['silences_internal'])
