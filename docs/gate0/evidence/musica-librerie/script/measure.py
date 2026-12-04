"""Misure oggettive su un file audio: loudness integrata (EBU R128), true peak, LRA,
astats (peak/RMS/DC/flat factor), campioni a fondo scala, silenzi interni.
Uso come modulo: measure(path) -> dict ; CLI: python3 -I measure.py <file> [...]"""
import subprocess, re, json, sys
import numpy as np, soundfile as sf
def ffmpeg_stats(path):
    cmd = ['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-filter_complex',
           'ebur128=peak=true:framelog=quiet,astats=metadata=0:measure_overall=Peak_level+RMS_level+DC_offset+Flat_factor+Peak_count:measure_perchannel=none,silencedetect=noise=-60dB:d=1.0',
           '-f', 'null', '-']
    r = subprocess.run(cmd, capture_output=True, text=True)
    e = r.stderr
    out = {}
    m = re.search(r'Integrated loudness:\s+I:\s+(-?[\d.]+|-inf) LUFS', e); out['I_LUFS'] = float(m.group(1)) if m else None
    m = re.search(r'Loudness range:\s+LRA:\s+(-?[\d.]+) LU', e); out['LRA_LU'] = float(m.group(1)) if m else None
    m = re.search(r'True peak:\s+Peak:\s+(-?[\d.]+|-inf) dBFS', e); out['TP_dBTP'] = float(m.group(1)) if m else None
    for key, lab in [('Peak level dB', 'peak_dBFS'), ('RMS level dB', 'rms_dBFS'), ('DC offset', 'dc_offset'), ('Flat factor', 'flat_factor'), ('Peak count', 'peak_count')]:
        mm = re.findall(re.escape(key) + r':\s+(-?[\d.e+-]+|-?inf)', e)
        if mm:
            try: out[lab] = float(mm[-1])
            except ValueError: out[lab] = mm[-1]
    sil = re.findall(r'silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+) \| silence_duration: ([\d.]+)', e)
    out['silences'] = [(round(float(a), 2), round(float(b), 2), round(float(c), 2)) for a, b, c in sil]
    tail = re.search(r'silence_start: (-?[\d.]+)\s*$', e.strip().split('[out#')[0]) if False else None
    starts = re.findall(r'silence_start: (-?[\d.]+)', e)
    if len(starts) > len(sil): out['silence_to_end_from'] = round(float(starts[-1]), 2)
    return out
def sample_stats(path):
    x, sr = sf.read(path, dtype='float32', always_2d=True)
    a = np.abs(x)
    return dict(sr=sr, channels=x.shape[1], duration_s=round(x.shape[0] / sr, 2),
                max_abs=round(float(a.max()), 4),
                n_fullscale=int((a >= 0.999).sum()),
                n_over_1=int((a > 1.0).sum()))
def measure(path):
    d = ffmpeg_stats(path); d.update(sample_stats(path))
    dur = d['duration_s']
    # classifica i silenzi: iniziale (parte da 0), finale (arriva a fine file), interno (anomalo se non previsto)
    d['silences_internal'] = [s for s in d['silences'] if s[0] > 0.05 and s[1] < dur - 0.05]
    d['silence_leading_s'] = next((s[2] for s in d['silences'] if s[0] <= 0.05), 0.0)
    d['silence_trailing_s'] = next((s[2] for s in d['silences'] if s[1] >= dur - 0.05), 0.0)
    return d
if __name__ == '__main__':
    for p in sys.argv[1:]:
        print(p); print(json.dumps(measure(p), indent=1))
