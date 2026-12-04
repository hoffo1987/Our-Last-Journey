"""Objective measurements for candidate music tracks (Gate 0, musica-brani).
Usage: python3 -I analyze.py <out.jsonl> <audiofile> [<audiofile> ...]
Never executes downloaded content; only decodes audio via ffprobe/ffmpeg/librosa.
"""
import sys, json, re, subprocess
import numpy as np
import librosa

# Krumhansl-Kessler key profiles
KK_MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
KK_MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']


def ffprobe(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path],
                       capture_output=True, text=True)
    j = json.loads(r.stdout)
    st = [s for s in j.get('streams', []) if s.get('codec_type') == 'audio'][0]
    fmt = j['format']
    return {
        'codec': st.get('codec_name'),
        'sample_rate': int(st.get('sample_rate', 0)),
        'channels': st.get('channels'),
        'bits_per_sample': st.get('bits_per_raw_sample') or st.get('bits_per_sample'),
        'bit_rate_kbps': round(int(fmt.get('bit_rate') or st.get('bit_rate') or 0) / 1000),
        'duration_s': round(float(fmt.get('duration') or st.get('duration')), 2),
        'size_bytes': int(fmt.get('size', 0)),
    }


def ebur128(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    s = r.stderr[r.stderr.rfind('Summary:'):]
    g = lambda pat: float(re.search(pat, s).group(1))
    return {'I_LUFS': g(r'I:\s+(-?[\d.]+) LUFS'), 'LRA_LU': g(r'LRA:\s+(-?[\d.]+) LU'),
            'TP_dBTP': g(r'Peak:\s+(-?[\d.inf]+) dBFS')}


def key_estimate(y, sr):
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=4096)
    prof = chroma.mean(axis=1)
    scores = []
    for i in range(12):
        scores.append((np.corrcoef(prof, np.roll(KK_MAJ, i))[0, 1], NOTES[i] + ' maggiore'))
        scores.append((np.corrcoef(prof, np.roll(KK_MIN, i))[0, 1], NOTES[i] + ' minore'))
    scores.sort(reverse=True)
    best, second = scores[0], scores[1]
    # per-segment stability: key of each 30 s window
    seg = []
    fps = sr / 4096
    w = int(30 * fps)
    for a in range(0, chroma.shape[1] - w // 2, w):
        p = chroma[:, a:a + w].mean(axis=1)
        sc = []
        for i in range(12):
            sc.append((np.corrcoef(p, np.roll(KK_MAJ, i))[0, 1], NOTES[i] + ' maggiore'))
            sc.append((np.corrcoef(p, np.roll(KK_MIN, i))[0, 1], NOTES[i] + ' minore'))
        seg.append(max(sc)[1])
    stab = sum(1 for k in seg if k == best[1]) / max(1, len(seg))
    return {'key': best[1], 'key_r': round(float(best[0]), 3), 'key_2nd': second[1],
            'key_margin': round(float(best[0] - second[0]), 3), 'key_segment_agreement': round(stab, 2),
            'key_segments': seg}


def tempo_estimate(y, sr):
    oenv = librosa.onset.onset_strength(y=y, sr=sr, hop_length=512)
    tempo, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=sr, hop_length=512)
    tempo = float(np.atleast_1d(tempo)[0])
    # confidence: peak prominence of the global autocorrelation tempogram
    tg = librosa.feature.tempogram(onset_envelope=oenv, sr=sr, hop_length=512)
    ac = tg.mean(axis=1)
    bpms = librosa.tempo_frequencies(tg.shape[0], sr=sr, hop_length=512)
    m = (bpms > 40) & (bpms < 240)
    acm = ac[m]
    conf = float((acm.max() - np.median(acm)) / (acm.std() + 1e-9))
    # beat regularity: coefficient of variation of inter-beat intervals
    bt = librosa.frames_to_time(beats, sr=sr, hop_length=512)
    ibi = np.diff(bt)
    cv = float(np.std(ibi) / np.mean(ibi)) if len(ibi) > 4 else None
    return {'tempo_bpm': round(tempo, 1), 'tempo_peak_z': round(conf, 2),
            'beat_ibi_cv': round(cv, 3) if cv is not None else None, 'n_beats': int(len(beats))}


def rms_db(x):
    return float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12))


def loop_analysis(path, y, sr):
    """Head/tail analysis and best internal loop candidate."""
    n = len(y)
    dur = n / sr
    # leading / trailing near-silence (-50 dBFS, 50 ms frames)
    fr = int(0.05 * sr)
    frames = y[: n // fr * fr].reshape(-1, fr)
    db = 20 * np.log10(np.sqrt((frames ** 2).mean(axis=1)) + 1e-12)
    loud = np.where(db > -50)[0]
    lead = float(loud[0] * 0.05) if len(loud) else dur
    trail = float((len(db) - 1 - loud[-1]) * 0.05) if len(loud) else dur
    # fade-out: RMS of last 5 s of audible material vs median of the track
    med = float(np.median(db[loud])) if len(loud) else -99
    end_idx = loud[-1] if len(loud) else len(db) - 1
    last5 = db[max(0, end_idx - 100):end_idx + 1]
    first5 = db[loud[0]:loud[0] + 100] if len(loud) else db[:100]
    tail_drop = float(np.median(last5) - med)
    head_drop = float(np.median(first5) - med)
    # seam continuity if looped as-is (end -> start), audible region trimmed
    a0 = int(loud[0] * fr) if len(loud) else 0
    a1 = int((end_idx + 1) * fr)
    yt = y[a0:a1]
    w = int(1.0 * sr)
    seam_rms_jump = rms_db(yt[-w:]) - rms_db(yt[:w]) if len(yt) > 2 * w else None
    # spectral similarity of last 4 s vs first 4 s (chroma + mfcc)
    w4 = int(4 * sr)
    if len(yt) > 3 * w4:
        def feat(seg):
            c = librosa.feature.chroma_stft(y=seg, sr=sr).mean(axis=1)
            mf = librosa.feature.mfcc(y=seg, sr=sr, n_mfcc=13).mean(axis=1)
            return c, mf
        c1, m1 = feat(yt[-w4:]); c2, m2 = feat(yt[:w4])
        seam_chroma_cos = float(np.dot(c1, c2) / (np.linalg.norm(c1) * np.linalg.norm(c2) + 1e-9))
        seam_mfcc_dist = float(np.linalg.norm(m1[1:] - m2[1:]))
    else:
        seam_chroma_cos = seam_mfcc_dist = None
    # internal loop candidate: best match between a window in first half and a later window
    hop = 2048
    C = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop)
    M = librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=20)[1:]
    M = (M - M.mean(axis=1, keepdims=True)) / (M.std(axis=1, keepdims=True) + 1e-9)
    F = np.vstack([C / (np.linalg.norm(C, axis=0, keepdims=True) + 1e-9), 0.25 * M / np.sqrt(M.shape[0])])
    fps = sr / hop
    win = int(6 * fps)  # 6 s windows
    step = max(1, int(0.25 * fps))
    T = F.shape[1]
    best = (-1, None, None)
    pos = np.arange(0, max(1, T - win), step)
    if len(pos) > 2:
        W = np.stack([F[:, p:p + win].ravel() for p in pos])
        W = W / (np.linalg.norm(W, axis=1, keepdims=True) + 1e-9)
        S = W @ W.T
        lo = int(lead * fps)
        ii = (pos >= lo) & (pos <= T * 0.5)
        mask = np.zeros_like(S, dtype=bool)
        for a in np.where(ii)[0]:
            jj = (pos >= pos[a] + int(30 * fps)) & (pos <= T - win - int(0.5 * fps))
            mask[a, jj] = True
        if mask.any():
            Sm = np.where(mask, S, -2)
            a, b = np.unravel_index(np.argmax(Sm), Sm.shape)
            best = (float(Sm[a, b]), int(pos[a]), int(pos[b]))
    cand = None
    if best[1] is not None:
        cand = {'loop_start_s': round(best[1] / fps, 2), 'loop_end_s': round(best[2] / fps, 2),
                'loop_len_s': round((best[2] - best[1]) / fps, 2), 'similarity': round(best[0], 3)}
    return {'lead_silence_s': round(lead, 2), 'trail_silence_s': round(trail, 2),
            'head_vs_median_dB': round(head_drop, 1), 'tail_vs_median_dB': round(tail_drop, 1),
            'fade_out': bool(tail_drop < -8), 'seam_rms_jump_dB': round(seam_rms_jump, 1) if seam_rms_jump is not None else None,
            'seam_chroma_cos': round(seam_chroma_cos, 3) if seam_chroma_cos is not None else None,
            'seam_mfcc_dist': round(seam_mfcc_dist, 1) if seam_mfcc_dist is not None else None,
            'internal_loop_candidate': cand}


def spectral_profile(y, sr):
    S = np.abs(librosa.stft(y, n_fft=4096, hop_length=2048)) ** 2
    freqs = librosa.fft_frequencies(sr=sr, n_fft=4096)
    tot = S.sum() + 1e-12
    band = lambda lo, hi: float(10 * np.log10(S[(freqs >= lo) & (freqs < hi)].sum() / tot + 1e-12))
    cent = librosa.feature.spectral_centroid(S=S, sr=sr).mean()
    roll = librosa.feature.spectral_rolloff(S=S, sr=sr, roll_percent=0.99).mean()
    # highest frequency with energy above -90 dB relative (codec lowpass detection)
    spec = 10 * np.log10(S.mean(axis=1) / S.mean(axis=1).max() + 1e-20)
    above = np.where(spec > -80)[0]
    bw = float(freqs[above[-1]]) if len(above) else 0
    return {'centroid_hz': round(float(cent)), 'rolloff99_hz': round(float(roll)), 'bandwidth_-80dB_hz': round(bw),
            'band_sub_<60_dB': round(band(0, 60), 1), 'band_low_60-250_dB': round(band(60, 250), 1),
            'band_mid_250-2k_dB': round(band(250, 2000), 1), 'band_high_2k-8k_dB': round(band(2000, 8000), 1),
            'band_air_>8k_dB': round(band(8000, 24000), 1)}


def stereo(path):
    y, sr = librosa.load(path, sr=22050, mono=False, duration=240)
    if y.ndim == 1:
        return {'stereo_corr': 1.0, 'side_mid_dB': None}
    L, R = y[0], y[1]
    corr = float(np.corrcoef(L, R)[0, 1])
    mid = (L + R) / 2; side = (L - R) / 2
    return {'stereo_corr': round(corr, 3), 'side_mid_dB': round(rms_db(side) - rms_db(mid), 1)}


def main():
    out = sys.argv[1]
    with open(out, 'a') as fo:
        for p in sys.argv[2:]:
            rec = {'path': p}
            try:
                rec.update(ffprobe(p))
                rec.update(ebur128(p))
                y, sr = librosa.load(p, sr=22050, mono=True)
                rec.update(tempo_estimate(y, sr))
                rec.update(key_estimate(y, sr))
                rec.update(spectral_profile(librosa.load(p, sr=44100, mono=True, duration=180)[0], 44100))
                rec.update(stereo(p))
                rec.update(loop_analysis(p, y, sr))
            except Exception as e:  # record and continue
                rec['error'] = repr(e)
            fo.write(json.dumps(rec, ensure_ascii=False) + '\n')
            fo.flush()
            print(p.split('/')[-2], rec.get('error', 'ok'), flush=True)


if __name__ == '__main__':
    main()
