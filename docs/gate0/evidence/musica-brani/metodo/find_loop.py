"""Constrained loop-candidate search (chroma+MFCC 6 s windows, cosine). Usage: find_loop.py <audio> <min_start_s> <max_start_s> <min_len_s>"""
import sys, numpy as np, librosa
p, a0, a1, ml = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
y, sr = librosa.load(p, sr=22050, mono=True)
hop = 2048; fps = sr / hop
C = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop)
M = librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=20)[1:]
M = (M - M.mean(1, keepdims=True)) / (M.std(1, keepdims=True) + 1e-9)
F = np.vstack([C / (np.linalg.norm(C, axis=0, keepdims=True) + 1e-9), 0.25 * M / np.sqrt(M.shape[0])])
win = int(6 * fps); step = 2; T = F.shape[1]
pos = np.arange(0, T - win, step)
W = np.stack([F[:, q:q + win].ravel() for q in pos]); W /= np.linalg.norm(W, axis=1, keepdims=True) + 1e-9
S = W @ W.T
best = (-2, 0, 0)
for i, pi in enumerate(pos):
    if not (a0 * fps <= pi <= a1 * fps): continue
    for j, pj in enumerate(pos):
        if pj - pi >= ml * fps and pj <= T - win - fps and S[i, j] > best[0]:
            best = (float(S[i, j]), pi, pj)
print(round(best[1] / fps, 2), round(best[2] / fps, 2), round(best[0], 3))
