"""List and safely extract a zip: refuses absolute paths, '..', symlinks. Usage: safezip.py list|extract <zip> [<newdir>] [pattern]"""
import sys, zipfile, os, stat, fnmatch
mode, zp = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(zp)
bad = []
for i in z.infolist():
    n = i.filename
    if n.startswith('/') or n.startswith('\\') or '..' in n.replace('\\', '/').split('/') or ':' in n:
        bad.append(n)
    if stat.S_ISLNK(i.external_attr >> 16):
        bad.append(n + ' (symlink)')
if mode == 'list':
    for i in z.infolist():
        print(f"{i.file_size:>12} {i.filename}")
    print('BAD:', bad)
elif mode == 'extract':
    out = sys.argv[3]
    pat = sys.argv[4] if len(sys.argv) > 4 else '*'
    if bad: sys.exit('refusing: ' + repr(bad))
    if os.path.exists(out) and os.listdir(out): sys.exit('target not empty')
    os.makedirs(out, exist_ok=True)
    for i in z.infolist():
        if i.is_dir() or not fnmatch.fnmatch(i.filename, pat): continue
        dest = os.path.join(out, i.filename)
        assert os.path.realpath(dest).startswith(os.path.realpath(out) + os.sep)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with z.open(i) as src, open(dest, 'wb') as dst:
            dst.write(src.read())
        print('x', i.filename)
