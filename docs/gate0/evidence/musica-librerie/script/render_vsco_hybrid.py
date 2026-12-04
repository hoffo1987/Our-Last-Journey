"""Render IBRIDO: VSCO 2 CE (CC0) via mini-campionatore numpy per arpa, archi, violoncelli, flauto,
corni, tromba, tromboni, timpani + CORO da MuseScore General HQ (MIT) via fluidsynth (VSCO 2 CE non ha coro).
Bilanciamento: ogni traccia VSCO viene portata alla stessa loudness integrata della stessa traccia resa
a secco da MuseScore General (riferimento di mix oggettivo, non a orecchio).
Uso: python3 -I render_vsco_hybrid.py <vsco_xrni_dir> <musescore_sf2> <prepared_midi_dir> <out_dir>"""
import sys, os, subprocess, json, tempfile
import numpy as np, soundfile as sf, mido
from scipy.signal import fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from minisampler import Instrument, midi_tracks, render_track, synth_ir, SR
from measure import measure
VS, MSG, MDIR, OUT = sys.argv[1:5]
os.makedirs(OUT, exist_ok=True)
TMP = os.path.join(OUT, 'tmp'); os.makedirs(TMP, exist_ok=True)
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0: raise RuntimeError(' '.join(cmd) + '\n' + r.stderr[-1500:])
I = lambda name, **kw: Instrument(os.path.join(VS, name), **kw)
harp = I('Harp', attack=0.002, release=1.2)
vln = I('ViolinEnsSusVib', attack=0.03, release=0.45)
vla = I('ViolaEnsSusVib', attack=0.03, release=0.45)
vlc = I('CelloEnsSusVib', attack=0.03, release=0.5)
vlc_bass = I('CelloEnsSusVib', attack=0.04, release=0.6)
flute = I('FluteSusVib', attack=0.02, release=0.25)
horn = I('FHornSus', attack=0.03, release=0.4)
tpt = I('TrumpetSus', attack=0.01, release=0.3)
tbn = I('TromboneSus', attack=0.02, release=0.35)
timp = I('Timpani', attack=0.001, release=2.5)
MAP = {
    'Harp': lambda p: harp,
    'String Ensemble': lambda p: vln if p >= 62 else (vla if p >= 50 else vlc),
    'Cello': lambda p: vlc_bass,
    'Flute': lambda p: flute,
    'French Horns': lambda p: horn,
    'Trumpet': lambda p: tpt,
    'Trombone': lambda p: tbn,
    'Timpani': lambda p: timp,
}
SEND = {'Harp': .35, 'String Ensemble': .45, 'Cello': .35, 'Flute': .30, 'Choir Aahs': .45,
        'French Horns': .40, 'Trumpet': .30, 'Trombone': .35, 'Timpani': .35}
PAN = {'Harp': -0.35, 'String Ensemble': 0.0, 'Cello': 0.3, 'Flute': -0.15, 'Choir Aahs': 0.0,
       'French Horns': -0.25, 'Trumpet': 0.15, 'Trombone': 0.3, 'Timpani': 0.0}
PHASE1 = ['Harp', 'String Ensemble', 'Cello', 'Flute']
PHASE2 = ['Choir Aahs', 'French Horns', 'Trumpet', 'Trombone', 'Timpani']
full_mid = os.path.join(MDIR, 'full.mid')
TOTAL = mido.MidiFile(full_mid).length + 3.0
N = int(TOTAL * SR)
tracks = midi_tracks(full_mid)
def solo_midi(name, path):
    src = mido.MidiFile(full_mid); m = mido.MidiFile(type=1, ticks_per_beat=src.ticks_per_beat)
    m.tracks.append(src.tracks[0])
    for tr in src.tracks[1:]:
        if tr.name == name: m.tracks.append(tr)
    m.save(path)
def fs_render_dry(midpath, wav):
    run(['fluidsynth', '-n', '-i', '-q', '-a', 'file', '-F', wav, '-T', 'wav', '-O', 'float', '-r', str(SR),
         '-g', '0.5', '-R', '0', '-C', '0', '-o', 'synth.polyphony=256', MSG, midpath])
    x, sr = sf.read(wav, dtype='float32', always_2d=True); assert sr == SR
    y = np.zeros((N, 2), np.float32); k = min(N, x.shape[0]); y[:k] = x[:k]; return y
def lufs(x):
    p = os.path.join(TMP, 'm.wav'); sf.write(p, x, SR, subtype='FLOAT'); return measure(p)['I_LUFS']
dry = {}; calib = {}
for name in PHASE1 + PHASE2:
    mp = os.path.join(TMP, f'solo_{name.replace(" ", "_")}.mid'); solo_midi(name, mp)
    ref = fs_render_dry(mp, os.path.join(TMP, f'ref_{name.replace(" ", "_")}.wav'))
    ref_l = lufs(ref)
    if name == 'Choir Aahs':
        x = ref  # coro: integrazione MuseScore General (MIT)
        g = 0.0
    else:
        x = render_track(tracks[name], MAP[name], TOTAL)
        g = ref_l - lufs(x)
        x = x * (10 ** (g / 20))
    calib[name] = dict(ref_lufs_musescore_dry=ref_l, gain_db=round(g, 2))
    pan = PAN[name]; gl, gr = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2), np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
    dry[name] = x * np.array([gl, gr], np.float32)
ir = synth_ir()
def wet(x, s):
    w = np.stack([fftconvolve(x[:, c], ir[:, c])[:N] for c in range(2)], axis=1).astype(np.float32)
    return x + s * w
stems = {name: wet(dry[name], SEND[name]) for name in dry}
p1 = sum(stems[n] for n in PHASE1); p2 = sum(stems[n] for n in PHASE2); full = p1 + p2
# normalizzazione: guadagno calcolato sul mix completo, identico per gli stem
raw = os.path.join(OUT, 'vsco2hybrid_full.wav'); sf.write(raw, full, SR, subtype='FLOAT')
m_raw = measure(raw)
gain = -18.0 - m_raw['I_LUFS']
if m_raw['TP_dBTP'] + gain > -1.0: gain = -1.0 - m_raw['TP_dBTP']
res = {'calibration': calib, 'gain_db': round(gain, 2), 'renders': {}, 'sampler_stats': {}}
for nm, x in [('full', full), ('phase1', p1), ('phase2', p2)]:
    wav = os.path.join(OUT, f'vsco2hybrid_{nm}.wav'); sf.write(wav, x, SR, subtype='FLOAT')
    ogg = os.path.join(OUT, f'vsco2hybrid_{nm}.ogg')
    run(['ffmpeg', '-hide_banner', '-y', '-i', wav, '-af', f'volume={gain:.2f}dB,apad', '-t', '60', '-c:a', 'libvorbis', '-q:a', '5', ogg])
    res['renders'][nm] = {'raw': measure(wav), 'ogg': measure(ogg), 'ogg_bytes': os.path.getsize(ogg)}
run(['ffmpeg', '-hide_banner', '-y', '-i', os.path.join(OUT, 'vsco2hybrid_full.ogg'), '-lavfi',
     'showspectrumpic=s=1000x360:mode=combined:color=intensity:scale=log:fscale=log:legend=1', '-frames:v', '1',
     os.path.join(OUT, 'vsco2hybrid_full_spettrogramma.png')])
run(['convert', os.path.join(OUT, 'vsco2hybrid_full_spettrogramma.png'), '-colors', '128', '-strip', os.path.join(OUT, 'vsco2hybrid_full_spettrogramma.png')])
for inst in [harp, vln, vla, vlc, vlc_bass, flute, horn, tpt, tbn, timp]:
    res['sampler_stats'][inst.name + ('' if inst is not vlc_bass else ' (basso)')] = inst.stats
json.dump(res, open(os.path.join(OUT, 'vsco2hybrid_measures.json'), 'w'), indent=1)
print(json.dumps({'calib': calib, 'gain': res['gain_db'], 'stats': res['sampler_stats'],
                  'r': {k: (v['raw']['I_LUFS'], v['raw']['TP_dBTP'], v['ogg']['I_LUFS'], v['ogg']['TP_dBTP'], v['ogg_bytes'] // 1024, v['raw']['silences_internal'], v['raw']['n_fullscale']) for k, v in res['renders'].items()}}, indent=1))
