import json, sys
rows = [json.loads(l) for l in open(sys.argv[1])]
def name(p):
    parts = p.split('/')
    i = parts.index('audio')
    return '/'.join(parts[i+1:])[:46]
print(f"{'track':46} {'cod':4} {'kbps':>4} {'sr':>5} {'dur':>6} {'LUFS':>6} {'LRA':>4} {'TP':>5} {'bpm':>6} {'tz':>5} {'key':14} {'r':>5} {'mrg':>5} {'agr':>4} {'cent':>5} {'bw':>6} {'corr':>5} {'lead':>4} {'trl':>4} {'tail':>5} {'fade':>4} {'seamJ':>5} {'chrC':>5} {'loopcand':>22}")
for d in rows:
    if 'error' in d: print(name(d['path']), d['error']); continue
    lc = d['internal_loop_candidate'] or {}
    print(f"{name(d['path']):46} {d['codec'][:4]:4} {d['bit_rate_kbps']:>4} {d['sample_rate']:>5} {d['duration_s']:>6} {d['I_LUFS']:>6} {d['LRA_LU']:>4} {d['TP_dBTP']:>5} {d['tempo_bpm']:>6} {d['tempo_peak_z']:>5} {d['key']:14} {d['key_r']:>5} {d['key_margin']:>5} {d['key_segment_agreement']:>4} {d['centroid_hz']:>5} {d['bandwidth_-80dB_hz']:>6} {d['stereo_corr']:>5} {d['lead_silence_s']:>4} {d['trail_silence_s']:>4} {d['tail_vs_median_dB']:>5} {str(d['fade_out'])[0]:>4} {str(d['seam_rms_jump_dB']):>5} {str(d['seam_chroma_cos']):>5} {lc.get('loop_start_s','')}-{lc.get('loop_end_s','')}@{lc.get('similarity','')}")
