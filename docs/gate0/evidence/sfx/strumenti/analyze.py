"""analyze.py SLUG AUDIOFILE [label] -- objective measures -> work_sfx/measure/SLUG.json + spectrogram PNG.
ffprobe (format), ffmpeg astats + ebur128, numpy (clipping, noise floor, bandwidth, digital silence)."""
import sys, os, json, re, subprocess, numpy as np
W = "/tmp/claude-0/s/006553459578/scratchpad/work_sfx"
slug, path = sys.argv[1], sys.argv[2]; label = sys.argv[3] if len(sys.argv) > 3 else slug
def run(cmd): return subprocess.run(cmd, capture_output=True, text=True)
pr = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_name,sample_rate,channels,bits_per_raw_sample,bits_per_sample,sample_fmt,duration,bit_rate:format=format_name,duration,bit_rate,size", "-of", "json", path]).stdout)
st = pr["streams"][0]; fm = pr["format"]
sr = int(st["sample_rate"]); ch = int(st["channels"])
# astats overall
a = run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "astats=measure_overall=all:measure_perchannel=none", "-f", "null", "-"]).stderr
def g(k):
    m = re.search(r"\] " + re.escape(k) + r": ([-\w.]+)", a[a.find("Overall"):]);
    return m.group(1) if m else None
astats = {k: g(k) for k in ["Peak level dB", "RMS level dB", "RMS trough dB", "Flat factor", "Peak count", "Noise floor dB", "Bit depth", "DC offset", "Crest factor"]}
# ebur128 (true peak)
e = run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
s = e[e.rfind("Summary:"):]
def eg(k):
    m = re.search(k + r":\s+([-\d.]+|-inf)", s); return float(m.group(1)) if m and m.group(1) != "-inf" else None
ebu = {"I_LUFS": eg("I"), "LRA_LU": eg("LRA"), "TP_dBTP": eg("Peak")}
# numpy decode (float32, native channels)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-acodec", "pcm_f32le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, dtype=np.float32).reshape(-1, ch)
mono = x.mean(axis=1)
absx = np.abs(x)
clip = int((absx >= 0.999).sum())
# longest run of near-full-scale samples in any channel
runmax = 0
for c in range(ch):
    m = (absx[:, c] >= 0.999).astype(np.int8)
    if m.any():
        dm = np.diff(np.concatenate([[0], m, [0]])); starts = np.where(dm == 1)[0]; ends = np.where(dm == -1)[0]
        runmax = max(runmax, int((ends - starts).max()))
win = int(0.05 * sr); n = len(mono) // win
frames = mono[: n * win].reshape(n, win) if n else mono.reshape(1, -1)
rms = np.sqrt((frames.astype(np.float64) ** 2).mean(axis=1))
digital_silence = float((rms == 0).mean())
nz = rms[rms > 0]
nf10 = float(20 * np.log10(np.percentile(nz, 10))) if nz.size else None
rmsmax = float(20 * np.log10(nz.max())) if nz.size else None
# spectrum / bandwidth (Welch-like average)
nfft = 8192
if len(mono) >= nfft:
    hop = nfft // 2; segs = [mono[i:i + nfft] * np.hanning(nfft) for i in range(0, len(mono) - nfft, hop)][:2000]
    P = np.mean([np.abs(np.fft.rfft(sg)) ** 2 for sg in segs], axis=0)
else:
    P = np.abs(np.fft.rfft(mono * np.hanning(len(mono)), nfft)) ** 2
f = np.fft.rfftfreq(nfft, 1 / sr); Pdb = 10 * np.log10(P + 1e-20); ref = Pdb.max()
above = np.where(Pdb > ref - 60)[0]; bw60 = float(f[above.max()]) if above.size else None
cum = np.cumsum(P) / P.sum(); roll99 = float(f[np.searchsorted(cum, 0.99)]); roll995 = float(f[np.searchsorted(cum, 0.995)])
cent = float((f * P).sum() / P.sum())
peakf = float(f[np.argmax(P[f > 30]) + np.argmax(f > 30)])
hf16 = float(10 * np.log10(P[f >= 16000].sum() / P.sum() + 1e-20)) if sr > 32000 else None
res = {"slug": slug, "label": label, "file": path, "format": fm.get("format_name"), "codec": st.get("codec_name"), "sample_rate": sr, "channels": ch,
       "bits": st.get("bits_per_raw_sample") or st.get("bits_per_sample"), "sample_fmt": st.get("sample_fmt"), "duration_s": round(float(fm.get("duration") or st.get("duration")), 3),
       "bit_rate": fm.get("bit_rate"), "size": fm.get("size"), "astats": astats, "ebur128": ebu,
       "samples_ge_0999": clip, "longest_fullscale_run": runmax, "noise_floor_p10_dBFS_50ms": None if nf10 is None else round(nf10, 1),
       "loudest_50ms_dBFS": None if rmsmax is None else round(rmsmax, 1), "snr_proxy_dB": None if (nf10 is None) else round(rmsmax - nf10, 1),
       "digital_silence_frac": round(digital_silence, 3), "bw_minus60dB_Hz": bw60, "rolloff99_Hz": round(roll99), "rolloff995_Hz": round(roll995),
       "centroid_Hz": round(cent), "spectral_peak_Hz": round(peakf, 1), "energy_above_16k_dB": None if hf16 is None else round(hf16, 1)}
json.dump(res, open(os.path.join(W, "measure", slug + ".json"), "w"), indent=1)
# spectrogram
png = os.path.join(W, "spec", slug + ".png")
run(["ffmpeg", "-y", "-v", "error", "-i", path, "-t", "30", "-lavfi", "showspectrumpic=s=640x240:mode=combined:scale=log:fscale=lin:legend=1:color=intensity", png])
print(json.dumps({k: res[k] for k in ("slug", "codec", "sample_rate", "channels", "bits", "duration_s", "samples_ge_0999", "noise_floor_p10_dBFS_50ms", "bw_minus60dB_Hz", "rolloff99_Hz")}), "| peak", astats["Peak level dB"], "| I", ebu["I_LUFS"], "| TP", ebu["TP_dBTP"])
