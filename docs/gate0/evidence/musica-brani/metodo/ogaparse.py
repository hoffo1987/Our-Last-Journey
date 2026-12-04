import sys, re, json, html
def strip(s):
    s = re.sub(r'<[^>]+>', ' ', s)
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()
def parse(path):
    t = open(path, encoding='utf-8', errors='replace').read()
    out = {}
    m = re.search(r'<meta property="og:title" content="([^"]*)"', t)
    out['title'] = html.unescape(m.group(1)) if m else None
    m = re.search(r'field-name-author-submitter.*?<a href="(/users/[^"]+)">([^<]+)</a>', t, re.S)
    out['author'] = (m.group(2), m.group(1)) if m else None
    m = re.search(r'field-name-post-date[^>]*><div class="field-items"><div class="field-item even">([^<]+)<', t)
    out['date'] = m.group(1) if m else None
    lic = re.search(r'field-name-field-art-licenses(.*?)field-name-collect|field-name-field-art-licenses(.*?)</div></div></div>', t, re.S)
    seg = (lic.group(1) or lic.group(2)) if lic else ''
    out['licenses'] = re.findall(r"<div class='license-name'>([^<]+)</div>", seg)
    out['license_urls'] = re.findall(r"<a href='([^']+)' target='_blank'>", seg)
    out['files'] = [(html.unescape(a), int(b)) for a, b in re.findall(r'<span class="file">.*?<a href="(https://opengameart.org/sites/default/files/[^"]+)" type="[^;"]*; length=(\d+)"', t)]
    m = re.search(r'field-name-body.*?property="content:encoded">(.*?)</div></div></div>', t, re.S)
    out['body'] = strip(m.group(1))[:1500] if m else None
    m = re.search(r'field-name-field-copyright-notice.*?field-item even">(.*?)</div>', t, re.S)
    out['copyright_notice'] = strip(m.group(1)) if m else None
    m = re.search(r'field-name-field-art-tags(.*?)field-name-field-art-licenses', t, re.S)
    out['tags'] = re.findall(r'datatype="">([^<]+)</a>', m.group(1)) if m else []
    m = re.search(r'<div class="field-label">Favorites:&nbsp;</div><div class="field-items"><div class="field-item even">(\d+)', t)
    out['favorites'] = int(m.group(1)) if m else None
    return out
if __name__ == '__main__':
    for p in sys.argv[1:]:
        print(json.dumps({'path': p, **parse(p)}, ensure_ascii=False))
