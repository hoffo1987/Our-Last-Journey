"""Refine an internal loop candidate by waveform cross-correlation and write an audition clip.
Usage: python3 -I refine_loop.py <out.jsonl> <label> <audio> <loop_start_s> <loop_end_s> <clip.wav>
If loop_start_s == loop_end_s == -1 the file is treated as a loop as-is (end -> start).
Clip = 6 s before the loop end + 6 s from the loop start (seam at 6.000 s), no crossfade.
"""
import sys, json
import numpy as np
import librosa, soundfile as sf


def main():
    out, label, path, ls, le, clip = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
    y, sr = librosa.load(path, sr=None, mono=False)
    if y.ndim == 1:
        y = np.vstack([y, y])
    n = y.shape[1]
    mono = y.mean(axis=0)
    rec = {'label': label, 'path': path, 'sr': sr}
    if ls < 0:
        a, b = 0, n
        rec['mode'] = 'as-is'
        corr = None
    else:
        a = int(ls * sr)
        b0 = int(le * sr)
        L = int(2.0 * sr)
        ref = mono[a:a + L]
        best = (-2, b0)
        for d in range(-int(0.3 * sr), int(0.3 * sr), 16):
            seg = mono[b0 + d:b0 + d + L]
            if len(seg) < L:
                continue
            c = float(np.corrcoef(ref, seg)[0, 1])
            if c > best[0]:
                best = (c, b0 + d)
        # fine search +-16 samples
        c0, bb = best
        for d in range(-16, 17):
            seg = mono[bb + d:bb + d + L]
            if len(seg) < L:
                continue
            c = float(np.corrcoef(ref, seg)[0, 1])
            if c > best[0]:
                best = (c, bb + d)
        corr, b = best
        rec['mode'] = 'internal'
    region = y[:, a:b]
    d = np.abs(np.diff(region, axis=1))
    p99 = float(np.percentile(d, 99)) + 1e-12
    jump = float(np.max(np.abs(region[:, -1] - region[:, 0])))
    w = int(0.05 * sr)
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    rec.update({'loop_start_s': round(a / sr, 3), 'loop_end_s': round(b / sr, 3), 'loop_len_s': round((b - a) / sr, 2),
                'waveform_corr_2s': round(corr, 3) if corr is not None else None,
                'jump_ratio': round(jump / p99, 2),
                'rms50_after_minus_before_dB': round(float(rms(region[:, :w]) - rms(region[:, -w:])), 1),
                'rms1s_after_minus_before_dB': round(float(rms(region[:, :sr]) - rms(region[:, -sr:])), 1)})
    six = int(6 * sr)
    c = np.concatenate([region[:, -six:], region[:, :six]], axis=1)
    sf.write(clip, c.T, sr, subtype='PCM_16')
    with open(out, 'a') as f:
        f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    print(json.dumps(rec, ensure_ascii=False))


if __name__ == '__main__':
    main()
