"""Render MIDI -> WAV float con fluidsynth per una SoundFont, poi normalizzazione -> OGG q5,
misure e spettrogramma.  Uso: python3 -I render_sf2.py <label> <sf2> <prepared_midi_dir> <out_dir>
Parametri fluidsynth fissi per tutte le librerie (confronto equo): 44,1 kHz, gain 0.5, riverbero
interno ON (CC91=40 nel MIDI), chorus OFF, polifonia 256, uscita float (nessun clipping in render)."""
import sys, os, subprocess, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from measure import measure
TARGET_LUFS = -18.0
TP_CEIL = -1.0
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0: raise RuntimeError(' '.join(cmd) + '\n' + r.stderr[-2000:])
    return r
def render(sf2, mid, wav):
    run(['fluidsynth', '-n', '-i', '-q', '-a', 'file', '-F', wav, '-T', 'wav', '-O', 'float', '-r', '44100',
         '-g', '0.5', '-R', '1', '-C', '0', '-o', 'synth.polyphony=256', sf2, mid])
def normalize_to_ogg(wav, m, ogg, gain_db=None):
    if gain_db is None:
        gain_db = TARGET_LUFS - m['I_LUFS']
        if m['TP_dBTP'] + gain_db > TP_CEIL: gain_db = TP_CEIL - m['TP_dBTP']
    # taglio a lunghezza fissa (MIDI 57,2 s con coda di 3 s; rollcall 52,3 s) -> stem tutti della stessa durata
    dur = '60' if 'rollcall' not in ogg else '55'
    run(['ffmpeg', '-hide_banner', '-y', '-i', wav, '-af', f'volume={gain_db:.2f}dB,apad', '-t', dur, '-c:a', 'libvorbis', '-q:a', '5', ogg])
    return gain_db
def spectrogram(audio, png, title):
    run(['ffmpeg', '-hide_banner', '-y', '-i', audio, '-lavfi',
         f"showspectrumpic=s=1000x360:mode=combined:color=intensity:scale=log:fscale=log:legend=1", '-frames:v', '1', png])
    # riduce peso PNG
    run(['convert', png, '-colors', '128', '-strip', png])
if __name__ == '__main__':
    label, sf2, mdir, out = sys.argv[1:5]
    os.makedirs(out, exist_ok=True)
    res = {'label': label, 'sf2': sf2, 'renders': {}}
    gains = {}
    for name in ['full', 'phase1', 'phase2', 'rollcall']:
        wav = os.path.join(out, f'{label}_{name}.wav')
        render(sf2, os.path.join(mdir, name + '.mid'), wav)
        m_raw = measure(wav)
        res['renders'][name] = {'raw': m_raw}
    # guadagno: calcolato sul mix completo e APPLICATO IDENTICO agli stem (preserva il bilanciamento Fase1/Fase2)
    g_full = None
    for name in ['full', 'phase1', 'phase2', 'rollcall']:
        wav = os.path.join(out, f'{label}_{name}.wav'); ogg = os.path.join(out, f'{label}_{name}.ogg')
        m_raw = res['renders'][name]['raw']
        if name == 'full': g = normalize_to_ogg(wav, m_raw, ogg); g_full = g
        elif name in ('phase1', 'phase2'): g = normalize_to_ogg(wav, m_raw, ogg, g_full)
        else: g = normalize_to_ogg(wav, m_raw, ogg)
        res['renders'][name]['gain_db'] = round(g, 2)
        res['renders'][name]['ogg'] = measure(ogg)
        res['renders'][name]['ogg_bytes'] = os.path.getsize(ogg)
    for name in ['full', 'rollcall']:
        spectrogram(os.path.join(out, f'{label}_{name}.ogg'), os.path.join(out, f'{label}_{name}_spettrogramma.png'), label)
    json.dump(res, open(os.path.join(out, f'{label}_measures.json'), 'w'), indent=1)
    print(json.dumps({k: {'raw_I': v['raw']['I_LUFS'], 'raw_TP': v['raw']['TP_dBTP'], 'gain': v['gain_db'], 'ogg_I': v['ogg']['I_LUFS'], 'ogg_TP': v['ogg']['TP_dBTP'], 'kB': v['ogg_bytes'] // 1024, 'sil_int': v['raw']['silences_internal'], 'lead': v['raw']['silence_leading_s'], 'nfs': v['raw']['n_fullscale']} for k, v in res['renders'].items()}, indent=1))
