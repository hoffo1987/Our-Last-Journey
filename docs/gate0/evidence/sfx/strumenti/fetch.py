"""fetch.py URL OUTFILE  -- polite downloader with fetch log.
Logs: tools/sfx/fetchlog.tsv (utc, status, bytes, sha256, url, outfile)."""
import sys, os, time, json, hashlib, urllib.request, urllib.error, urllib.parse, datetime
UA = "SolarisFracta-research/0.1 (game design research; generic client)"
HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(HERE, "fetchlog.tsv")
STATE = os.path.join(HERE, "hoststate.json")
SLOW = ("wikimedia.org", "wikipedia.org", "wikisource.org")
def delay_for(host):
    if any(host.endswith(s) for s in SLOW): return 4.0
    if host == "upload.wikimedia.org": return 8.0
    if host.endswith("archive.org"): return 2.0
    return 1.5
def wait_host(host):
    st = {}
    if os.path.exists(STATE):
        try: st = json.load(open(STATE))
        except Exception: st = {}
    last = st.get(host, 0); d = delay_for(host)
    now = time.time()
    if now - last < d: time.sleep(d - (now - last))
    st[host] = time.time(); json.dump(st, open(STATE, "w"))
def fetch(url, out, tries=4):
    host = urllib.parse.urlparse(url).hostname or ""
    for attempt in range(tries):
        wait_host(host)
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        h = hashlib.sha256(); n = 0
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                status = r.status
                tmp = out + ".part"
                with open(tmp, "wb") as f:
                    while True:
                        b = r.read(1 << 16)
                        if not b: break
                        f.write(b); h.update(b); n += len(b)
                os.replace(tmp, out)
                final = r.geturl()
        except urllib.error.HTTPError as e:
            status = e.code; final = url
            if e.code in (429, 503) and attempt < tries - 1:
                ra = e.headers.get("Retry-After"); w = int(ra) if (ra and ra.isdigit()) else 30 * (attempt + 1)
                w = min(max(w, 20), 620 if host == 'upload.wikimedia.org' else 240)
                log(url, status, 0, "", out + " (Retry-After=%s; retry in %ss)" % (ra, w)); time.sleep(w); continue
            log(url, status, 0, "", out); print("HTTP", status, url, file=sys.stderr); return status
        except Exception as e:
            log(url, "ERR:" + type(e).__name__ + ":" + str(e)[:80], 0, "", out); print("ERR", e, url, file=sys.stderr); return -1
        log(url, status, n, h.hexdigest(), out, final)
        print(status, n, h.hexdigest(), out)
        return status
def log(url, status, n, sha, out, final=""):
    t = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with open(LOG, "a") as f:
        f.write("\t".join(map(str, [t, status, n, sha, url, out, final if final != url else ""])) + "\n")
if __name__ == "__main__":
    url, out = sys.argv[1], sys.argv[2]
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    st = fetch(url, out)
    sys.exit(0 if st == 200 else 1)
