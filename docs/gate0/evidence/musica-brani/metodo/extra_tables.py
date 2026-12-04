"""Extra markdown tables for REPORT.md: Junkala pack tracks, provenance index.
Usage: python3 -I extra_tables.py <evidence_dir>"""
import sys, json, os, hashlib
E = sys.argv[1]
T = '/tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani'
M = [json.loads(l) for l in open(f'{T}/metrics.jsonl')]
print('<!-- JJ -->')
print('| Pack | Brano | Durata s | I LUFS | TP dBTP | bpm (z) | Tonalità (r, margine) | Coda muta s | RMS ultimo 1 s − primo 1 s (dB) |')
print('|---|---|---|---|---|---|---|---|---|')
for m in M:
    p = m['path']
    if '/jj-pack' in p:
        pk = p.split('/jj-pack')[1][0]
        name = os.path.basename(p)[:-4]
        print(f"| #{pk} | {name} | {m['duration_s']} | {m['I_LUFS']} | {m['TP_dBTP']} | {m['tempo_bpm']} ({m['tempo_peak_z']}) | {m['key']} ({m['key_r']}, {m['key_margin']}) | {m['trail_silence_s']} | {m['seam_rms_jump_dB']} |")
print('<!-- PROV -->')
P = json.load(open(f'{E}/dati/provenienza-pagine.json'))
print('| File di prova | URL scaricato (HTTP) | sha256 del file di prova | Recuperato (UTC) | Snapshot Wayback (timestamp da API) |')
print('|---|---|---|---|---|')
for p in P:
    fp = os.path.join(E, p['evidence_file'])
    h = hashlib.sha256(open(fp, 'rb').read()).hexdigest()
    assert h == p['sha256'], fp
    gz = ' (gzip; sha256 contenuto originale in JSON)' if fp.endswith('.gz') else ''
    print(f"| `{p['evidence_file']}`{gz} | {p['url']} ({p['http']}) | `{h}` | {p['retrieved_utc']} | {p['wayback_timestamp'] or 'null'} |")
for extra in ('licenze/junkala-jrpg-pack-INFO.txt', 'licenze/sketchylogic-08-tag-id3.txt'):
    fp = os.path.join(E, extra)
    print(f"| `{extra}` | estratto da zip/tag (vedi nota) | `{hashlib.sha256(open(fp,'rb').read()).hexdigest()}` | 2026-12-04 | n/a |")
