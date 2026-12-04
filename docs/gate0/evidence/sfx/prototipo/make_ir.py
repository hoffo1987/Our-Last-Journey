"""make_ir.py OUT.wav [seconds] [rt60] -- synthetic stereo IR (decorrelated exp-decaying noise, HF damping); no third-party material."""
import sys, numpy as np, soundfile as sf
out = sys.argv[1]; dur = float(sys.argv[2]) if len(sys.argv) > 2 else 1.6; rt60 = float(sys.argv[3]) if len(sys.argv) > 3 else 1.4
sr = 48000; n = int(dur * sr); t = np.arange(n) / sr
rng = np.random.default_rng(8)  # fixed seed: deterministic IR
ir = np.zeros((n, 2))
for c in range(2):
    noise = rng.standard_normal(n)
    # HF damping: blend progressively low-passed noise as time passes (one-pole LP with time-varying mix)
    lp = np.copy(noise); a = 0.6
    for i in range(1, n): lp[i] = a * lp[i - 1] + (1 - a) * noise[i]
    mix = np.clip(t / dur, 0, 1)
    sig = (1 - mix) * noise + mix * lp * 2.0
    env = 10 ** (-3 * t / rt60)  # -60 dB at rt60
    pre = int(0.012 * sr); sig[:pre] = 0  # 12 ms pre-delay
    ir[:, c] = sig * env
ir /= np.abs(ir).max() * 1.0
sf.write(out, ir.astype(np.float32), sr, subtype="FLOAT")
print("IR", out, n, "samples", rt60)
