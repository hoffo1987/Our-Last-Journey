"""Mini-campionatore Python/numpy per Gate 0 (prova di fattibilita').
Legge strumenti VSCO 2 CE in formato Renoise .xrni (estratti: Instrument.xml + SampleData/*.flac),
sceglie il campione per nota/velocity (round-robin se piu' candidati), traspone con interpolazione
cubica (Catmull-Rom), applica inviluppo attacco/rilascio, CC7/CC11, e restituisce audio stereo float.
Nessun codice o dato scaricato viene eseguito: si leggono solo XML (ElementTree) e FLAC (libsndfile)."""
import os, numpy as np, soundfile as sf, mido
from xrni import parse_xrni
SR = 44100
class Instrument:
    def __init__(self, d, attack=0.005, release=0.3, release_mode='env', onset_trim=True):
        self.name = os.path.basename(d)
        self.zones = [z for z in parse_xrni(d) if z['layer'] == 'Note-On Layer' and z['file']]
        self.attack, self.release, self.release_mode = attack, release, release_mode
        self.cache = {}; self.rr = {}; self.onset_trim = onset_trim
        self.stats = dict(notes=0, out_of_range=0, max_shift=0.0, truncated=0)
    def load(self, z):
        if z['file'] not in self.cache:
            x, sr = sf.read(z['file'], dtype='float32', always_2d=True)
            assert sr == SR, (z['file'], sr)
            if x.shape[1] == 1: x = np.repeat(x, 2, axis=1)
            off = 0
            if self.onset_trim:  # salta l'eventuale silenzio iniziale (soglia -50 dB rispetto al picco), 3 ms di margine
                a = np.abs(x).max(axis=1); thr = a.max() * 10 ** (-50 / 20)
                idx = np.argmax(a > thr); off = max(0, idx - int(0.003 * SR))
            self.cache[z['file']] = x[off:] * z['volume']
        return self.cache[z['file']]
    def pick(self, pitch, vel):
        c = [z for z in self.zones if z['lo'] <= pitch <= z['hi'] and z['vlo'] <= vel <= z['vhi']]
        if not c:
            self.stats['out_of_range'] += 1
            c = [z for z in self.zones if z['vlo'] <= vel <= z['vhi']] or self.zones
            best = min(abs(z['base'] - pitch) for z in c)
            c = [z for z in c if abs(z['base'] - pitch) == best]
        key = (pitch, vel); k = self.rr.get(key, 0); self.rr[key] = k + 1
        return c[k % len(c)]
    def note(self, pitch, vel, dur):
        """Restituisce audio stereo (N,2) di una nota lunga dur secondi (+ coda di rilascio)."""
        z = self.pick(pitch, vel); x = self.load(z)
        semis = pitch - z['base'] + z['transpose'] + z['finetune'] / 128.0 if z['keytopitch'] else 0.0
        self.stats['notes'] += 1; self.stats['max_shift'] = max(self.stats['max_shift'], abs(semis))
        ratio = 2.0 ** (semis / 12.0)
        rel = self.release
        n_out = int((dur + rel) * SR)
        pos = np.arange(n_out) * ratio
        n_avail = int((x.shape[0] - 3) / ratio)
        if n_avail < n_out: self.stats['truncated'] += 1  # campione piu' corto di nota+rilascio: chiusura con fade 5 ms
        n_out = min(n_out, n_avail); pos = pos[:n_out]
        i = np.floor(pos).astype(np.int64); f = (pos - i)[:, None]
        xp = np.pad(x, ((1, 3), (0, 0)))
        p0, p1, p2, p3 = xp[i], xp[i + 1], xp[i + 2], xp[i + 3]
        y = p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))  # Catmull-Rom
        t = np.arange(n_out) / SR
        env = np.ones(n_out, dtype=np.float32)
        na = max(1, int(self.attack * SR)); env[:na] = np.linspace(0, 1, na)[:min(na, n_out)][:n_out] if n_out >= na else np.linspace(0, 1, n_out)
        if self.release_mode == 'env':  # rilascio esponenziale (-60 dB in 'rel' secondi) dal note-off
            off = t >= dur
            env[off] *= np.exp(-6.91 * (t[off] - dur) / max(rel, 1e-3))
        # dissolvenza finale di 5 ms contro click a fine buffer
        nf = min(n_out, int(0.005 * SR)); env[n_out - nf:] *= np.linspace(1, 0, nf)
        g = vel / 127.0
        return (y * (env * g)[:, None]).astype(np.float32)
def cc_curve(events, n, default=127):
    """events: lista (t_sec, val) -> curva di guadagno per campione (legge GM ~ (v/127)^2)."""
    v = np.full(n, default / 127.0, dtype=np.float32)
    ev = sorted(events)
    for k, (t, val) in enumerate(ev):
        a = int(t * SR); b = int(ev[k + 1][0] * SR) if k + 1 < len(ev) else n
        if a < n: v[a:min(b, n)] = val / 127.0
    return v ** 2
def midi_tracks(path):
    """Restituisce {nome_traccia: dict(notes=[(t_on, t_off, pitch, vel)], cc7=[...], cc11=[...])} in secondi."""
    mid = mido.MidiFile(path)
    tempo_map = []  # (tick, tempo)
    for msg in mido.merge_tracks([mid.tracks[0]]):
        pass
    tpb = mid.ticks_per_beat
    # mappa tempi dal conduttore
    abs_t = 0; tempos = [(0, 500000)]
    for msg in mid.tracks[0]:
        abs_t += msg.time
        if msg.type == 'set_tempo': tempos.append((abs_t, msg.tempo))
    tempos.sort()
    def t2s(tick):
        s = 0.0; last_tick, last_tempo = 0, tempos[0][1]
        for tk, tp in tempos[1:]:
            if tk >= tick: break
            s += mido.tick2second(tk - last_tick, tpb, last_tempo); last_tick, last_tempo = tk, tp
        return s + mido.tick2second(tick - last_tick, tpb, last_tempo)
    out = {}
    for tr in mid.tracks[1:]:
        abs_t = 0; on = {}; d = dict(notes=[], cc7=[], cc11=[])
        for msg in tr:
            abs_t += msg.time
            if msg.type == 'note_on' and msg.velocity > 0: on[msg.note] = (abs_t, msg.velocity)
            elif msg.type in ('note_off', 'note_on') and msg.note in on:
                t0, v = on.pop(msg.note); d['notes'].append((t2s(t0), t2s(abs_t), msg.note, v))
            elif msg.type == 'control_change' and msg.control in (7, 11):
                d['cc%d' % msg.control].append((t2s(abs_t), msg.value))
        out[tr.name] = d
    return out
def render_track(trk, inst_for_note, total_s):
    n = int(total_s * SR); buf = np.zeros((n, 2), dtype=np.float32)
    for (t0, t1, p, v) in trk['notes']:
        inst = inst_for_note(p)
        y = inst.note(p, v, t1 - t0)
        a = int(t0 * SR); b = min(n, a + y.shape[0])
        buf[a:b] += y[:b - a]
    g = cc_curve(trk['cc7'], n, 100) * cc_curve(trk['cc11'], n, 127)
    return buf * g[:, None]
def synth_ir(rt60=2.4, predelay=0.025, seed=7, length=3.5):
    """IR di riverbero sintetica (rumore decorrelato L/R con decadimento esponenziale e
    attenuazione progressiva delle alte frequenze). Generata qui: nessun asset esterno."""
    rng = np.random.default_rng(seed); n = int(length * SR); t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)).astype(np.float32) * np.exp(-6.91 * t / rt60)[:, None]
    # passa-basso variabile nel tempo, approssimato con medie mobili crescenti su 4 blocchi
    out = np.zeros_like(ir); blocks = 8
    for k in range(blocks):
        a, b = k * n // blocks, (k + 1) * n // blocks
        w = 1 + 2 * k
        ker = np.ones(w, dtype=np.float32) / w
        for c in range(2): out[a:b, c] = np.convolve(ir[:, c], ker, mode='same')[a:b]
    pd = int(predelay * SR)
    out = np.concatenate([np.zeros((pd, 2), np.float32), out])
    return out / np.sqrt((out ** 2).sum(axis=0, keepdims=True))
