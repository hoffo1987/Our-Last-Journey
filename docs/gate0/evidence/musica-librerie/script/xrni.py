# Parse an extracted Renoise .xrni (Instrument.xml + SampleData/*.flac) into a sample map.
import os, re, glob
import xml.etree.ElementTree as ET
def parse_xrni(d):
    root = ET.parse(os.path.join(d, 'Instrument.xml')).getroot()
    samples = root.find('SampleGenerator/Samples')
    if samples is None:
        samples = root.find('.//Samples')
    files = sorted(glob.glob(os.path.join(d, 'SampleData', '*.flac')))
    byidx = {}
    for f in files:
        m = re.match(r'Sample(\d+)', os.path.basename(f))
        if m: byidx[int(m.group(1))] = f
    out = []
    for i, s in enumerate(samples.findall('Sample')):
        g = lambda p, dflt=None: (s.find(p).text if s.find(p) is not None else dflt)
        mp = s.find('Mapping')
        out.append(dict(
            idx=i, name=g('Name'), file=byidx.get(i),
            volume=float(g('Volume', '1')), transpose=int(g('Transpose', '0')), finetune=int(g('Finetune', '0')),
            loopmode=g('LoopMode', 'Off'), loopstart=int(g('LoopStart', '0')), loopend=int(g('LoopEnd', '0')),
            layer=mp.find('Layer').text, base=int(mp.find('BaseNote').text),
            lo=int(mp.find('NoteStart').text), hi=int(mp.find('NoteEnd').text),
            vlo=int(mp.find('VelocityStart').text), vhi=int(mp.find('VelocityEnd').text),
            keytopitch=(mp.find('MapKeyToPitch').text == 'true'),
        ))
    return out
if __name__ == '__main__':
    import sys
    for d in sys.argv[1:]:
        S = parse_xrni(d)
        on = [s for s in S if s['layer'] == 'Note-On Layer']
        modes = sorted(set(s['loopmode'] for s in on))
        vel = sorted(set((s['vlo'], s['vhi']) for s in on))
        print(f"{os.path.basename(d):18s} n={len(S)} on={len(on)} noff={len(S)-len(on)} missingfile={sum(1 for s in S if not s['file'])} range={min(s['lo'] for s in on)}-{max(s['hi'] for s in on)} loops={modes} vel={vel[:6]} vol={sorted(set(round(s['volume'],2) for s in on))[:4]}")
