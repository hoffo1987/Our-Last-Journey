import sys, json
import numpy as np, librosa
KK_MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
KK_MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
N = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
for p in sys.argv[1:]:
    y, sr = librosa.load(p, sr=22050, mono=True)
    yh = librosa.effects.harmonic(y)
    for nm, ch in (('cqt', librosa.feature.chroma_cqt(y=yh, sr=sr, hop_length=4096)), ('cens', librosa.feature.chroma_cens(y=yh, sr=sr, hop_length=4096))):
        prof = ch.mean(axis=1)
        sc = sorted([(np.corrcoef(prof, np.roll(KK_MAJ, i))[0,1], N[i]+' maj') for i in range(12)] + [(np.corrcoef(prof, np.roll(KK_MIN, i))[0,1], N[i]+' min') for i in range(12)], reverse=True)
        # final-chord / bass hint: chroma of last 3 s of audible material
        print(p.split('/')[-2][:14], p.split('/')[-1][:40], nm, ' | '.join(f"{k} {r:.3f}" for r, k in sc[:4]))
