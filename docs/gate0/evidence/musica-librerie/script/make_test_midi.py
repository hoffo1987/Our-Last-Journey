"""Genera il MIDI di prova ORIGINALE (16 battute, re minore, i-VI-III-VII) per il Gate 0.
Materiale scritto ex novo per questo test: nessuna citazione di melodie esistenti.
Arpa: figura 'giu-su' entro ~1,5 ottave (NON lo sweep ascendente di 4 ottave tipico di altri brani).
Uso: python3 -I make_test_midi.py <out_dir>
Produce: gate0_test_16bars.mid (mix completo, 1 traccia per strumento, canali GM)
         gate0_rollcall.mid    (appello strumenti: ogni timbro da solo, ~2,7 s ciascuno)
"""
import sys, os, mido
TPB = 480
BPM = 72
BAR = 4 * TPB
OUT = sys.argv[1]
# canale, programma GM (0-based), nome
INSTR = {
    'harp':     (0, 46, 'Harp'),
    'strings':  (1, 48, 'String Ensemble'),
    'cello':    (2, 42, 'Cello'),
    'flute':    (3, 73, 'Flute'),
    'choir':    (4, 52, 'Choir Aahs'),
    'horns':    (5, 60, 'French Horns'),
    'trumpet':  (6, 56, 'Trumpet'),
    'trombone': (7, 57, 'Trombone'),
    'timpani':  (8, 47, 'Timpani'),
}
def n(name):
    names = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
    p = names[name[0]]; i = 1
    while i < len(name) and name[i] in '#b':
        p += 1 if name[i] == '#' else -1; i += 1
    octv = int(name[i:])
    return 12 * (octv + 1) + p
# progressione: Dm - Bb - F - C (i - VI - III - VII), 4 cicli = 16 battute
CHORDS = [
    dict(root='D2', pad=['D3','F3','A3','D4'], arp=['D3','A3','F4','A3','E4','A3','D4','C4'], cello='D3', choir=['A3','D4','F4'], horns=['F3','A3','D4']),
    dict(root='Bb1', pad=['Bb2','F3','D4','F4'], arp=['Bb2','F3','D4','F3','C4','F3','Bb3','A3'], cello='Bb2', choir=['F3','Bb3','D4'], horns=['F3','Bb3','D4']),
    dict(root='F2', pad=['C3','F3','A3','C4'], arp=['F2','C3','A3','C3','G3','C3','F3','E3'], cello='F2', choir=['F3','A3','C4'], horns=['F3','A3','C4']),
    dict(root='C2', pad=['C3','G3','C4','E4'], arp=['C3','G3','E4','G3','D4','G3','C4','B3'], cello='C3', choir=['E3','G3','C4'], horns=['E3','G3','C4']),
]
# melodia originale del flauto, battute 5-12: (nota, durata in crome) ; 8 crome per battuta
FLUTE = [
    [('F4',2),('E4',1),('F4',1),('A4',4)],
    [('D5',3),('C5',1),('Bb4',4)],
    [('A4',2),('G4',2),('F4',2),('C5',2)],
    [('G4',6),('E4',2)],
    [('F4',2),('G4',1),('A4',1),('D5',4)],
    [('F5',3),('E5',1),('D5',2),('Bb4',2)],
    [('C5',4),('A4',2),('F4',2)],
    [('E4',2),('G4',2),('C5',4)],
]
# tromba, battute 13-16 (apice del rigonfiamento), originale
TRUMPET = [
    [('A4',4),('D5',4)],
    [('F5',6),('D5',2)],
    [('C5',4),('A4',2),('F5',2)],
    [('E5',8)],
]
def new_track(key):
    ch, prog, name = INSTR[key]
    t = mido.MidiTrack()
    t.append(mido.MetaMessage('track_name', name=name, time=0))
    t.append(mido.Message('program_change', channel=ch, program=prog, time=0))
    t.append(mido.Message('control_change', channel=ch, control=7, value=100, time=0))
    t.append(mido.Message('control_change', channel=ch, control=11, value=127, time=0))
    t.append(mido.Message('control_change', channel=ch, control=91, value=40, time=0))
    return t, ch
def to_track(track, events):
    # events: (abs_tick, order, msg) ; order: 0=note_off/cc prima di note_on
    events.sort(key=lambda e: (e[0], e[1]))
    last = 0
    for tick, _, msg in events:
        track.append(msg.copy(time=tick - last)); last = tick
    track.append(mido.MetaMessage('end_of_track', time=0))
def note(ev, ch, pitch, start, dur, vel):
    ev.append((start, 1, mido.Message('note_on', channel=ch, note=pitch, velocity=vel)))
    ev.append((start + dur, 0, mido.Message('note_off', channel=ch, note=pitch, velocity=0)))
def cc_ramp(ev, ch, cc, t0, t1, v0, v1, steps=32):
    for k in range(steps + 1):
        t = t0 + (t1 - t0) * k // steps
        ev.append((t, 0, mido.Message('control_change', channel=ch, control=cc, value=int(round(v0 + (v1 - v0) * k / steps)))))
def build_full():
    mid = mido.MidiFile(type=1, ticks_per_beat=TPB)
    conductor = mido.MidiTrack()
    conductor.append(mido.MetaMessage('track_name', name='Gate0 test - Solaris Fracta (originale)', time=0))
    conductor.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM), time=0))
    conductor.append(mido.MetaMessage('time_signature', numerator=4, denominator=4, time=0))
    conductor.append(mido.MetaMessage('key_signature', key='Dm', time=0))
    prev = 0
    for b, lab in [(0,'A: arpa + pad'),(4,'B: entra il flauto'),(12,'C: rigonfiamento coro+ottoni+timpani')]:
        conductor.append(mido.MetaMessage('marker', text=lab, time=(b - prev) * BAR)); prev = b
    conductor.append(mido.MetaMessage('end_of_track', time=0))
    mid.tracks.append(conductor)
    E = 8  # crome per battuta
    eighth = TPB // 2
    # arpa: 16 battute, crome
    t, ch = new_track('harp'); ev = []
    for bar in range(16):
        c = CHORDS[bar % 4]
        for k, nm in enumerate(c['arp']):
            vel = 62 + (8 if k == 0 else 0) + (14 if bar >= 12 else 0)
            note(ev, ch, n(nm), bar*BAR + k*eighth, eighth*3, min(vel, 110))
    to_track(t, ev); mid.tracks.append(t)
    # archi pad: dalla battuta 1 (piano), crescendo CC11 battute 13-16
    t, ch = new_track('strings'); ev = []
    cc_ramp(ev, ch, 11, 0, 0, 80, 80, 1)
    for bar in range(16):
        c = CHORDS[bar % 4]
        for nm in c['pad']:
            note(ev, ch, n(nm), bar*BAR, BAR - 10, 70 if bar < 12 else 96)
    cc_ramp(ev, ch, 11, 0, 2*BAR, 60, 90)
    cc_ramp(ev, ch, 11, 12*BAR, 16*BAR, 90, 127)
    to_track(t, ev); mid.tracks.append(t)
    # violoncello: basso a semibrevi dalla battuta 3
    t, ch = new_track('cello'); ev = []
    for bar in range(2, 16):
        c = CHORDS[bar % 4]
        note(ev, ch, n(c['cello']), bar*BAR, BAR - 10, 72 if bar < 12 else 100)
    to_track(t, ev); mid.tracks.append(t)
    # flauto: melodia battute 5-12
    t, ch = new_track('flute'); ev = []
    for i, phrase in enumerate(FLUTE):
        bar = 4 + i; pos = 0
        for nm, d in phrase:
            note(ev, ch, n(nm), bar*BAR + pos*eighth, d*eighth - 20, 84)
            pos += d
    to_track(t, ev); mid.tracks.append(t)
    # coro: battute 13-16, crescendo
    t, ch = new_track('choir'); ev = []
    cc_ramp(ev, ch, 11, 12*BAR, 12*BAR, 50, 50, 1)
    for bar in range(12, 16):
        c = CHORDS[bar % 4]
        for nm in c['choir']:
            note(ev, ch, n(nm), bar*BAR, BAR - 10, 90)
    cc_ramp(ev, ch, 11, 12*BAR, 16*BAR, 50, 127)
    to_track(t, ev); mid.tracks.append(t)
    # corni: battute 13-16
    t, ch = new_track('horns'); ev = []
    cc_ramp(ev, ch, 11, 12*BAR, 12*BAR, 60, 60, 1)
    for bar in range(12, 16):
        c = CHORDS[bar % 4]
        for nm in c['horns']:
            note(ev, ch, n(nm), bar*BAR, BAR - 10, 88)
    cc_ramp(ev, ch, 11, 12*BAR, 16*BAR, 60, 127)
    to_track(t, ev); mid.tracks.append(t)
    # tromba: melodia d'apice battute 13-16
    t, ch = new_track('trumpet'); ev = []
    for i, phrase in enumerate(TRUMPET):
        bar = 12 + i; pos = 0
        for nm, d in phrase:
            note(ev, ch, n(nm), bar*BAR + pos*eighth, d*eighth - 20, 96 + 6*i)
            pos += d
    to_track(t, ev); mid.tracks.append(t)
    # tromboni: radici battute 13-16
    t, ch = new_track('trombone'); ev = []
    for bar in range(12, 16):
        c = CHORDS[bar % 4]
        r = n(c['root']) + 12
        for p in (r, r + 7):
            note(ev, ch, p, bar*BAR, BAR - 10, 92 + 4*(bar-12))
    to_track(t, ev); mid.tracks.append(t)
    # timpani: colpo forte a batt. 13 (Re), rullo crescendo batt. 16 (Do) + colpo finale sul tempo 4
    t, ch = new_track('timpani'); ev = []
    note(ev, ch, n('D2'), 12*BAR, TPB*2, 120)
    note(ev, ch, n('A2'), 14*BAR, TPB, 90)
    sixteenth = TPB // 4
    for k in range(12):  # rullo simulato a semicrome, battuta 16 tempi 1-3
        note(ev, ch, n('C2'), 15*BAR + k*sixteenth, sixteenth, 50 + k*5)
    note(ev, ch, n('D2'), 15*BAR + 3*TPB, TPB, 127)
    to_track(t, ev); mid.tracks.append(t)
    return mid
def build_rollcall():
    """Appello: ogni timbro da solo per confronti A/B tra librerie."""
    mid = mido.MidiFile(type=1, ticks_per_beat=TPB)
    cond = mido.MidiTrack()
    cond.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(90), time=0))
    cond.append(mido.MetaMessage('end_of_track', time=0)); mid.tracks.append(cond)
    roll = [  # (nome, canale, programma, note, tipo)
        ('Harp', 0, 46, ['D3','A3','F4','A4','D5'], 'arp'),
        ('Acoustic Grand Piano', 1, 0, ['D3','A3','D4','F4','A4'], 'arp'),
        ('String Ensemble', 2, 48, ['D3','A3','D4','F4'], 'chord'),
        ('Cello', 3, 42, ['D3','A3'], 'line'),
        ('Violin', 4, 40, ['A4','D5'], 'line'),
        ('Flute', 5, 73, ['A4','D5'], 'line'),
        ('Oboe', 6, 68, ['A4','D5'], 'line'),
        ('Clarinet', 7, 71, ['A3','D4'], 'line'),
        ('Choir Aahs', 8, 52, ['A3','D4','F4'], 'chord'),
        ('Voice Oohs', 10, 53, ['A3','D4','F4'], 'chord'),
        ('French Horn', 11, 60, ['F3','A3','D4'], 'chord'),
        ('Trumpet', 12, 56, ['A4','D5'], 'line'),
        ('Trombone', 13, 57, ['D3','A3'], 'chord'),
        ('Timpani', 14, 47, ['D2','A2'], 'hits'),
        ('Nylon Guitar', 15, 24, ['D3','A3','D4','F4','A4'], 'arp'),
    ]
    seg = 4 * TPB  # una battuta a 90 bpm = 2,67 s
    gap = TPB      # pausa
    for i, (name, ch, prog, notes, kind) in enumerate(roll):
        t = mido.MidiTrack(); ev = []
        t.append(mido.MetaMessage('track_name', name=name, time=0))
        t.append(mido.Message('program_change', channel=ch, program=prog, time=0))
        t.append(mido.Message('control_change', channel=ch, control=91, value=40, time=0))
        t0 = i * (seg + gap)
        if kind == 'arp':
            for k, nm in enumerate(notes):
                note(ev, ch, n(nm), t0 + k * (TPB // 2), seg - k * (TPB // 2), 80)
        elif kind == 'chord':
            for nm in notes: note(ev, ch, n(nm), t0, seg, 85)
        elif kind == 'line':
            note(ev, ch, n(notes[0]), t0, seg // 2 - 20, 85); note(ev, ch, n(notes[1]), t0 + seg // 2, seg // 2, 85)
        elif kind == 'hits':
            for k, nm in enumerate(notes): note(ev, ch, n(nm), t0 + k * TPB * 2, TPB * 2, 100)
        to_track(t, ev); mid.tracks.append(t)
    return mid
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    full = build_full(); full.save(os.path.join(OUT, 'gate0_test_16bars.mid'))
    rc = build_rollcall(); rc.save(os.path.join(OUT, 'gate0_rollcall.mid'))
    print('full length s =', round(full.length, 2), ' tracks', len(full.tracks))
    print('rollcall length s =', round(rc.length, 2), ' tracks', len(rc.tracks))
