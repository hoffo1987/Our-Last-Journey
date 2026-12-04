"""ogaparse.py HTML... -- parse saved OGA pages: license, author, description excerpt."""
import sys, re, html
for p in sys.argv[1:]:
    t = open(p, encoding="utf-8", errors="replace").read()
    lics = re.findall(r"<div class=.license-name.>([^<]*)</div>", t)
    au = re.search(r'field-name-author-submitter.*?<a href="/users/[^"]*">([^<]*)</a>', t, re.S)
    d = re.search(r'field-name-body.*?<div class="field-item even"[^>]*>(.*?)</div>', t, re.S)
    desc = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", d.group(1)))).strip()[:400] if d else ""
    print("##", p.split("oga_page_")[-1], "| LIC:", lics, "| AUTH:", au.group(1) if au else "?"); print("    ", desc)
