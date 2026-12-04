"""packstats.py DIR [glob] -- per-file quick stats for a pack: sr, ch, dur, peak dBFS, samples>=0.999, -60dB bandwidth."""
import sys, os, glob, subprocess, json, numpy as np
d = sys.argv[1]; pat = sys.argv[2] if len(sys.argv) > 2 else "*"
rows = []
for p in sorted(glob.glob(os.path.join(d, "**", pat), recursive=True)):
    if os.path.isdir(p) or "__MACOSX" in p or p.endswith((".txt", ".DS_Store")): continue
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=sample_rate,channels,codec_name:format=duration", "-of", "json", p], capture_output=True, text=True).stdout or "{}")
    if not pr.get("streams"): continue
    sr = int(pr["streams"][0]["sample_rate"]); ch = int(pr["streams"][0]["channels"])
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-acodec", "pcm_f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).reshape(-1, ch); m = x.mean(1)
    pk = 20 * np.log10(np.abs(x).max() + 1e-12); clip = int((np.abs(x) >= 0.999).sum())
    nfft = 4096; P = np.abs(np.fft.rfft(np.pad(m, (0, max(0, nfft - len(m))))[:max(nfft, len(m))], n=max(nfft, len(m)))) ** 2
    f = np.fft.rfftfreq(max(nfft, len(m)), 1 / sr); Pdb = 10 * np.log10(P + 1e-20); bw = f[np.where(Pdb > Pdb.max() - 60)[0].max()]
    rows.append((os.path.relpath(p, d), pr["streams"][0]["codec_name"], sr, ch, round(len(m) / sr, 3), round(pk, 2), clip, int(bw)))
for r in rows: print("\t".join(map(str, r)))
print("# files", len(rows), "| clipping files", sum(1 for r in rows if r[6] > 0), "| min/max dur", min(r[4] for r in rows), max(r[4] for r in rows))
