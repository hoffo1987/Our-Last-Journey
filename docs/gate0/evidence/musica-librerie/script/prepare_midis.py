"""Da gate0_test_16bars.mid ricava: full (con coda di 3 s), stem Fase 1, stem Fase 2; rollcall con coda.
Uso: python3 -I prepare_midis.py <midi_dir> <out_dir>"""
import sys, os, mido
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
PHASE1 = {'Harp', 'String Ensemble', 'Cello', 'Flute'}
PHASE2 = {'Choir Aahs', 'French Horns', 'Trumpet', 'Trombone', 'Timpani'}
def with_tail(mid, keep=None, tail_s=3.0):
    m = mido.MidiFile(type=1, ticks_per_beat=mid.ticks_per_beat)
    for i, tr in enumerate(mid.tracks):
        if i == 0 or keep is None or tr.name in keep:
            m.tracks.append(tr.copy() if hasattr(tr, 'copy') else mido.MidiTrack(list(tr)))
    # coda: evento fittizio dopo la fine nella traccia conduttore
    total = max(sum(msg.time for msg in tr) for tr in mid.tracks)  # lunghezza della sorgente: stem allineati
    cond = m.tracks[0]
    eot = cond.pop()  # end_of_track
    cur = sum(msg.time for msg in cond)
    tempo = 500000
    for msg in mid.tracks[0]:
        if msg.type == 'set_tempo': tempo = msg.tempo
    tail_ticks = int(mido.second2tick(tail_s, m.ticks_per_beat, tempo))
    cond.append(mido.MetaMessage('marker', text='coda', time=total - cur + tail_ticks))
    cond.append(mido.MetaMessage('end_of_track', time=0))
    return m
full = mido.MidiFile(os.path.join(src, 'gate0_test_16bars.mid'))
with_tail(full).save(os.path.join(out, 'full.mid'))
with_tail(full, PHASE1).save(os.path.join(out, 'phase1.mid'))
with_tail(full, PHASE2).save(os.path.join(out, 'phase2.mid'))
rc = mido.MidiFile(os.path.join(src, 'gate0_rollcall.mid'))
with_tail(rc).save(os.path.join(out, 'rollcall.mid'))
for f in ['full', 'phase1', 'phase2', 'rollcall']:
    print(f, round(mido.MidiFile(os.path.join(out, f + '.mid')).length, 2))
