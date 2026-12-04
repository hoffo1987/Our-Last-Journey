"""Make ~20 s excerpts (static gain to -16 LUFS from full-track loudness, limiter -1 dBTP) as OGG Vorbis q2.
Usage: python3 -I excerpts.py <metrics.jsonl> <loops.jsonl> <outdir>
"""
import sys, json, subprocess, os
metrics = {json.loads(l)['path']: json.loads(l) for l in open(sys.argv[1])}
loops = [json.loads(l) for l in open(sys.argv[2])]
out = sys.argv[3]
for L in loops:
    lab = L['label']
    if lab.startswith('F-') or lab.endswith('alt2'):
        continue
    m = metrics[L['path']]
    gain = -16.0 - m['I_LUFS']
    if L['mode'] == 'as-is':
        start = round(m['duration_s'] * 0.2, 2)
    else:
        start = L['loop_start_s']
    start = min(start, max(0, m['duration_s'] - 21))
    dst = os.path.join(out, f"{lab}.ogg")
    af = f"volume={gain:.2f}dB,alimiter=limit=0.84:level=disabled,afade=t=in:d=0.5,afade=t=out:st=19.5:d=0.5"
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', str(start), '-t', '20', '-i', L['path'],
                    '-af', af, '-ar', '44100', '-ac', '2', '-c:a', 'libvorbis', '-q:a', '2', '-map_metadata', '-1', dst], check=True)
    print(lab, start, f"{gain:+.1f} dB", os.path.getsize(dst))
