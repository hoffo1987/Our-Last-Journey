"""Seam check for 'loop as-is' (end -> start) and for an explicit loop region.
Usage: python3 -I loopcheck.py <out.jsonl> <label> <audio> [start_s end_s]
Metrics (native sample rate, stereo):
  jump_ratio   : |x[end] - x[start]| / p99(|diff(x)|)   (>1 means a sample jump larger than 99% of the track)
  rms50_dB     : RMS(50 ms after seam) - RMS(50 ms before seam)
  flux_pctl    : percentile of the spectral flux at the seam within the track's flux distribution
"""
import sys, json
import numpy as np
import librosa


def main():
    out, label, path = sys.argv[1:4]
    y, sr = librosa.load(path, sr=None, mono=False)
    if y.ndim == 1:
        y = y[None, :]
    n = y.shape[1]
    if len(sys.argv) > 5:
        a, b = int(float(sys.argv[4]) * sr), int(float(sys.argv[5]) * sr)
    else:
        a, b = 0, n
    seg = y[:, a:b]
    d = np.abs(np.diff(seg, axis=1))
    p99 = float(np.percentile(d, 99)) + 1e-12
    jump = float(np.max(np.abs(seg[:, -1] - seg[:, 0])))
    w = int(0.05 * sr)
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    rms_jump = float(rms(seg[:, :w]) - rms(seg[:, -w:]))
    # spectral flux over the concatenation tail+head
    mono = seg.mean(axis=0)
    hop, nfft = 512, 2048
    S = np.abs(librosa.stft(mono, n_fft=nfft, hop_length=hop))
    flux = np.sqrt((np.maximum(0, np.diff(S, axis=1)) ** 2).sum(axis=0))
    joined = np.concatenate([mono[-sr:], mono[:sr]])
    Sj = np.abs(librosa.stft(joined, n_fft=nfft, hop_length=hop, center=False))
    fj = np.sqrt((np.maximum(0, np.diff(Sj, axis=1)) ** 2).sum(axis=0))
    k = (sr - nfft) // hop  # frames whose window straddles the seam
    seam_flux = float(fj[max(0, k - 2):k + 4].max())
    pct = float((flux < seam_flux).mean() * 100)
    rec = {'label': label, 'path': path, 'sr': sr, 'region_s': [round(a / sr, 3), round(b / sr, 3)],
           'jump_ratio': round(jump / p99, 2), 'rms50_dB': round(rms_jump, 1), 'flux_pctl': round(pct, 1)}
    with open(out, 'a') as f:
        f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    print(json.dumps(rec, ensure_ascii=False))


if __name__ == '__main__':
    main()
