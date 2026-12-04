"""Loudness short-term (EBU R128, finestra 3 s) media per sezione del brano di prova:
A = batt. 1-4 (0-13,3 s), B = batt. 5-12 (13,3-40 s), C = batt. 13-16 (40-53,3 s, rigonfiamento).
Uso: python3 -I sections.py <file> [...]"""
import sys, subprocess, re, numpy as np
SECS = {'A_batt1-4': (3.0, 13.33), 'B_batt5-12': (13.33, 40.0), 'C_batt13-16': (40.0, 53.33)}
for p in sys.argv[1:]:
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-v', 'verbose', '-i', p, '-af', 'ebur128=framelog=verbose', '-f', 'null', '-'], capture_output=True, text=True)
    rows = re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)\s*S:\s*(-?[\d.]+|-inf)', r.stderr)
    t = np.array([float(a) for a, _, _ in rows]); s = np.array([float(c) if c != '-inf' else -120 for _, _, c in rows])
    out = []
    for k, (a, b) in SECS.items():
        m = (t >= a + 3.0 if k != 'A_batt1-4' else t >= a) & (t <= b)  # S usa finestra 3 s: escludo i primi 3 s di ogni sezione
        out.append(f'{k}={np.median(s[m]):.1f}')
    print(p.split('/')[-1], ' '.join(out), f'C-A={np.median(s[(t>=43)&(t<=53.33)])-np.median(s[(t>=3)&(t<=13.33)]):.1f} LU')
