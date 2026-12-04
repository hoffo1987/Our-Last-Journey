# usage: python3 -I safezip.py list <zip>
#        python3 -I safezip.py extract <zip> <new_empty_dest> [substring_filter ...]
import sys, zipfile, os, posixpath
def bad(n):
    return n.startswith('/') or n.startswith('\\') or '..' in n.replace('\\','/').split('/') or (len(n)>1 and n[1]==':')
mode, zp = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(zp)
infos = z.infolist()
bads = [i.filename for i in infos if bad(i.filename)]
if mode == 'list':
    tot = sum(i.file_size for i in infos)
    print(f'entries={len(infos)} uncompressed={tot} bad_paths={len(bads)}')
    for i in infos: print(f'{i.file_size:>12} {i.filename}')
    sys.exit(0)
dest = sys.argv[3]; filt = sys.argv[4:]
if bads: print('REFUSING: bad paths', bads[:5]); sys.exit(3)
if os.path.exists(dest) and os.listdir(dest): print('REFUSING: dest not empty'); sys.exit(4)
os.makedirs(dest, exist_ok=True)
n=0
for i in infos:
    if i.is_dir(): continue
    if filt and not any(f in i.filename for f in filt): continue
    out = os.path.realpath(os.path.join(dest, i.filename))
    if not out.startswith(os.path.realpath(dest)+os.sep): print('skip', i.filename); continue
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with z.open(i) as src, open(out,'wb') as dst:
        while True:
            b = src.read(1<<20)
            if not b: break
            dst.write(b)
    n+=1
print('extracted', n, 'files to', dest)
