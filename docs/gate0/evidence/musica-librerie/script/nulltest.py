"""Test di nullo per il layering verticale: full - (fase1 + fase2).
Uso: python3 -I nulltest.py <full> <phase1> <phase2>  (WAV o OGG; OGG decodificati con ffmpeg)"""
import sys, subprocess, numpy as np, io, soundfile as sf
def load(p):
    if p.endswith('.ogg'):
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'wav', '-acodec', 'pcm_f32le', '-'], capture_output=True)
        x, sr = sf.read(io.BytesIO(r.stdout), dtype='float32', always_2d=True)
    else:
        x, sr = sf.read(p, dtype='float32', always_2d=True)
    return x
f, a, b = (load(p) for p in sys.argv[1:4])
n = max(len(f), len(a), len(b))
pad = lambda x: np.pad(x, ((0, n - len(x)), (0, 0)))
f, a, b = pad(f), pad(a), pad(b)
res = f - (a + b)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-20)
print(f'rms_full={db(f):.1f} dBFS  rms_residuo={db(res):.1f} dBFS  residuo_relativo={db(res) - db(f):.1f} dB  picco_residuo={20*np.log10(np.abs(res).max()+1e-20):.1f} dBFS')
