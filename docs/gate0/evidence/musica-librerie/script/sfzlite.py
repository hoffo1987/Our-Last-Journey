"""Lettore SFZ minimale (solo opcode di mappatura: sample, lokey/hikey/key, lovel/hivel, pitch_keycenter,
tune, volume, trigger) per alimentare minisampler.Instrument. Gli opcode non gestiti sono ignorati
e contati. Nessuna esecuzione di contenuto: solo parsing testuale."""
import os, re, collections
def parse_sfz(path):
    base = os.path.dirname(path)
    txt = open(path, encoding='utf-8', errors='replace').read()
    txt = re.sub(r'//[^\n]*', '', txt)
    zones = []; group = {}; cur = None; ignored = collections.Counter(); mode = None
    for tok in re.finditer(r'<(\w+)>|(\w+)=([^\s<]+(?:\s+(?![\w]+=)[^\s<=]+)*)', txt):
        if tok.group(1):
            if cur is not None and mode == 'region': zones.append({**group, **cur})
            mode = tok.group(1); cur = {} if mode == 'region' else None
            if mode == 'group': group = {}
            continue
        k, v = tok.group(2), tok.group(3).strip()
        if mode == 'region': cur[k] = v
        elif mode == 'group': group[k] = v
    if cur is not None and mode == 'region': zones.append({**group, **cur})
    out = []
    for i, z in enumerate(zones):
        if z.get('trigger', 'attack') != 'attack': ignored['trigger=' + z['trigger']] += 1; continue
        if 'sample' not in z: continue
        key = z.get('key')
        lo = int(z.get('lokey', key if key else 0)); hi = int(z.get('hikey', key if key else 127))
        f = os.path.join(base, z['sample'].replace('\\', '/'))
        out.append(dict(idx=i, name=os.path.basename(f), file=f if os.path.exists(f) else None,
                        volume=10 ** (float(z.get('volume', 0)) / 20), transpose=0, finetune=int(round(float(z.get('tune', 0)) * 128 / 100)),
                        loopmode='Off', loopstart=0, loopend=0, layer='Note-On Layer',
                        base=int(z.get('pitch_keycenter', key if key else lo)), lo=lo, hi=hi,
                        vlo=int(z.get('lovel', 0)), vhi=int(z.get('hivel', 127)), keytopitch=True))
        for k in z:
            if k not in ('sample', 'lokey', 'hikey', 'key', 'lovel', 'hivel', 'pitch_keycenter', 'tune', 'volume', 'trigger'):
                ignored[k] += 1
    return out, ignored
