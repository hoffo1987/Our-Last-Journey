"""Copy license-evidence pages into the evidence folder, compute sha256, join fetch log + wayback data.
Usage: python3 -I provenance.py <evidence_licenze_dir> <out_json>
"""
import sys, json, hashlib, shutil, os, gzip, csv
DL = '/tmp/claude-0/s/006553459578/scratchpad/dl/musica-brani'
T = '/tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani'
out_dir, out_json = sys.argv[1], sys.argv[2]
oga = ['jrpg-pack-1-exploration', 'jrpg-pack-3-evil', 'jrpg-pack-5-action', 'boss-battle-music', 'war-of-the-arcane-18-rpg-tracks',
       'rpg-battle-theme-the-last-encounter-0', 'colossal-boss-battle-theme', 'woodland-fantasy', 'dark-descent',
       'light-battle-theme', 'ancient-temple', 'dark-quest', 'darkness-march', 'battle-music', 'path-to-lake-land', 'a-darkness-opus',
       'battle-theme-a', 'icy-realm-seven-and-eight', 'dramatic-boss-encounter', 'sinister-boss-appears', 'mysterious-ambience-song21',
       'dungeon-ambience', 'desert-theme', 'simple-orchestral-pack-12-songs', 'of-stone-strings-loop', 'hero-immortal', '16-bit-battle-theme-i']
items = [(f'https://opengameart.org/content/{s}', f'{DL}/pages/oga-{s}/page.html', f'oga-{s}.html') for s in oga]
items += [
    ('https://incompetech.com/music/royalty-free/faq.html', f'{DL}/incompetech/faq/faq.html', 'incompetech-faq.html'),
    ('https://incompetech.com/music/royalty-free/music.html', f'{DL}/incompetech/music/music.html', 'incompetech-music.html'),
    ('https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700050', f'{DL}/incompetech/isrc-USUAN1700050/page.html', 'incompetech-index-isrc.html'),
    ('https://incompetech.com/music/royalty-free/pieces.json', f'{DL}/incompetech/pieces/pieces.json', 'incompetech-pieces.json.gz'),
    ('https://soundimage.org/sample-page/', f'{DL}/soundimage/about/about.html', 'soundimage-about-license.html.gz'),
    ('https://soundimage.org/faqs/', f'{DL}/soundimage/faqs/faqs.html', 'soundimage-faqs.html.gz'),
    ('https://subspaceaudio.itch.io/indie-game-music-loops', f'{DL}/pages/itch-subspace-loops/page.html', 'itch-subspaceaudio-indie-game-music-loops.html.gz'),
    ('http://www.matthewpablo.com/services', f'{DL}/pages/matthewpablo-services/page.html', 'matthewpablo-services.html.gz'),
]
fetchlog = {}
for row in csv.reader(open(f'{T}/fetchlog.tsv'), delimiter='\t'):
    fetchlog[row[6]] = {'date': row[0], 'http': row[1], 'sha256_dl': row[4], 'url': row[5]}
wb = {}
for l in open(f'{T}/wayback.jsonl'):
    d = json.loads(l); wb[d['url']] = d
res = []
os.makedirs(out_dir, exist_ok=True)
for url, src, name in items:
    dst = os.path.join(out_dir, name)
    if name.endswith('.gz'):
        with open(src, 'rb') as fi, open(dst, 'wb') as raw_fo, gzip.GzipFile(fileobj=raw_fo, mode='wb', mtime=0, filename='') as fo:
            fo.write(fi.read())
    else:
        shutil.copyfile(src, dst)
    raw = open(src, 'rb').read()
    sha_src = hashlib.sha256(raw).hexdigest()
    sha_file = hashlib.sha256(open(dst, 'rb').read()).hexdigest()
    fl = fetchlog.get(src, {})
    w = wb.get(url, {})
    res.append({'url': url, 'evidence_file': 'licenze/' + name, 'sha256': sha_file, 'sha256_original_content': sha_src,
                'retrieved_utc': fl.get('date'), 'http': fl.get('http'), 'bytes': len(raw),
                'wayback_snapshot': w.get('snapshot'), 'wayback_timestamp': w.get('timestamp')})
json.dump(res, open(out_json, 'w'), indent=1, ensure_ascii=False)
for r in res:
    print(r['http'], r['retrieved_utc'], r['evidence_file'], r['sha256'][:12], r['wayback_timestamp'])
