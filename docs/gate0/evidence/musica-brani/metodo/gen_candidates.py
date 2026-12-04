"""Emit candidates JSON (for the structured answer) from measured data; asserts every URL was fetched with HTTP 200.
Usage: python3 -I gen_candidates.py <evidence_dir>"""
import sys, json, importlib.util, io, contextlib
E = sys.argv[1]
T = '/tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani'
spec = importlib.util.spec_from_file_location('tables', f'{T}/tables.py')
tb = importlib.util.module_from_spec(spec)
sys.argv = ['tables.py', E]
with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
    spec.loader.exec_module(tb)
V = {
 'A-bat': ('SCELTO (battaglia) – famiglia raccomandata', 'Loop progettato; salto di campione moderato alla giunzione: micro-crossfade 5-10 ms se si sente un click. Gain -2.9 dB per -16 LUFS.'),
 'A-esp': ('SCELTO (esplorazione Atti I-II) – famiglia raccomandata', 'Giunzione pulita. Gain -3.2 dB. Loop 92.9 s: alternare con Grasslands per ridurre la ripetitivita.'),
 'A-esp-alt': ('ALTERNATIVA esplorazione', 'Tonalita ambigua (Fa magg. / Re min. con chroma_cens): relativa di Re minore.'),
 'A-boss': ('SCELTO (Boss fase 1) – da confermare all ascolto', 'Centro tonale Re/La modale (margine 0.021). Gain -5.6 dB.'),
 'A-boss-alt': ('ALTERNATIVA boss', 'Tonalita a bassa confidenza (r 0.479); ΔRMS giunzione +3.5 dB.'),
 'A-boss-alt2': ('ALTERNATIVA boss con riserva di originalita', 'Pagina: "inspired by God of War game series" -> controllo di originalita all ascolto. WAV 2016, molto forte (-6.8 LUFS, TP +0.3). Nessun estratto nelle prove.'),
 'B-bat': ('BLOCCATO per licenza (tecnicamente idoneo)', 'Tag ID3 Jamendo 2011: BY-NC-SA 3.0, in conflitto con CC-BY 3.0 della pagina OGA. Serve conferma scritta dell autore (e FLAC offerti su richiesta).'),
 'B-esp': ('BLOCCATO per licenza (tecnicamente il migliore loop interno: 0.867)', 'Stesso conflitto di licenza di B-bat.'),
 'B-esp-alt': ('BLOCCATO per licenza', 'Stesso conflitto di licenza.'),
 'B-boss': ('BLOCCATO per licenza', 'Brano lungo (340 s), loop interno 243 s corr 0.60; stesso conflitto di licenza.'),
 'B-boss-alt': ('BLOCCATO per licenza', 'Loop interno debole (0.447).'),
 'C-bat': ('SCONSIGLIATO (share-alike + segnale di originalita)', 'CC-BY-SA 3.0: video/trailer sincronizzati = adattamento -> BY-SA. Pagina: "influenced by music from popular J-RPG\'s"; lo zip contiene una "90s RPG Version" (Chrono Trigger/FFVII): eventualmente solo la versione originale. Pagina servizi dell autore oggi chiede contatto preventivo.'),
 'C-esp': ('SCONSIGLIATO (niente loop; licenza autore ambigua)', 'Loop solo "upon request"; 7.85 s di coda muta. Pagina servizi dell autore: "Attribution alone does not grant permission".'),
 'C-boss': ('SCONSIGLIATO (licenza autore ambigua)', 'CC-BY 3.0 su OGA, ma pagina servizi restrittiva; tonalita a bassa confidenza (r 0.406).'),
 'D-bat': ('RIPIEGO (battaglia)', 'pieces.json: Percussion, Violins, Violas, Cellos, Basses, Flutes, Clarinets; "Should loop really great!". TP +0.5: normalizzare. Content ID: chiedere whitelist (FAQ).'),
 'D-bat-alt': ('ALTERNATIVA ripiego battaglia', 'TP +2.2 dBTP; tonalita a bassa confidenza.'),
 'D-esp': ('RIPIEGO (esplorazione)', '-20.1 LUFS: serve +4.1 dB e limiter per restare <= -1 dBTP. pieces.json: Cello, Violin, Synths.'),
 'D-esp-alt': ('RIPIEGO (esplorazione, loop interno forte 0.928)', 'pieces.json: Harp, Choir, Flute, Percussion, Anyafil Horn.'),
 'D-boss': ('RIPIEGO (boss) – loop da montare a mano', 'Loop interno debole (0.176) dopo ricerca vincolata 60-170 s; TP +2.6; cambi di tonalita. pieces.json: Synths, Choir, Percussion, French Horns, Trumpets, Violas.'),
 'E-bat': ('SCARTATO (non loopa)', 'Tag "loop" ma ΔRMS +11.7 dB alla giunzione.'),
 'E-esp': ('SCARTATO (famiglia incoerente)', 'Loop interno corto (36 s); 48 kHz contro 44.1 kHz di E-boss.'),
 'E-boss': ('SCARTATO (loop debole 0.286, finale in dissolvenza)', ''),
 'F-bat': ('POSSIBILE come singolo brano; famiglia incompleta', 'cynicmusic non ha un boss in loop (solo cue di 40-45 s).'),
}
def fullsha(furl, ap):
    rel = ap.split('/audio/', 1)[1]
    if rel in tb.ZM:
        return 'sha256 membro zip ' + tb.ZM[rel]
    for code, h, path in tb.FETCH.get(furl, []):
        if code == '200':
            return 'sha256 file ' + h
    return 'sha256 ?'


out = []
for c in tb.C:
    cid, title, author, page, furl, lic, ap = c
    m = tb.M[ap]
    base = furl.split(' → ')[0]
    tb.ok(page); tb.ok(base)
    if page.startswith(tb.INC):
        a = tb.PROV[tb.INC + 'faq.html']; b = tb.PROV[tb.INC + 'pieces.json']
        ev = (f"{a['evidence_file']} sha256 {a['sha256']} (recuperato {a['retrieved_utc']}) + {b['evidence_file']} sha256 {b['sha256']} "
              f"(campo isrc); Wayback {a['wayback_timestamp']} / {b['wayback_timestamp']}")
        wb = a['wayback_snapshot']
    else:
        p = tb.PROV[page]
        ev = f"{p['evidence_file']} sha256 {p['sha256']} (recuperato {p['retrieved_utc']}, HTTP {p['http']}); Wayback {p['wayback_timestamp']}"
        wb = p['wayback_snapshot']
    if cid.startswith('A'):
        ev += '; licenze/junkala-jrpg-pack-INFO.txt (dallo zip: "released under CC0")' if cid != 'A-boss-alt2' else ''
    if cid.startswith('B'):
        ev += '; licenze/sketchylogic-08-tag-id3.txt (tag ID3: BY-NC-SA 3.0 – CONFLITTO)'
    lp = tb.L.get(cid)
    if lp['mode'] == 'as-is':
        loop = f"loop file intero: salto/p99 {lp['jump_ratio']}, ΔRMS1s {lp['rms1s_after_minus_before_dB']} dB, coda {m['trail_silence_s']} s"
    else:
        loop = f"loop interno {lp['loop_start_s']}-{lp['loop_end_s']} s, corr {lp['waveform_corr_2s']}, salto/p99 {lp['jump_ratio']}, ΔRMS1s {lp['rms1s_after_minus_before_dB']} dB"
    meas = (f"{m['codec']} {m['bit_rate_kbps']} kbps {m['sample_rate']} Hz, {m['duration_s']} s; I {m['I_LUFS']} LUFS, TP {m['TP_dBTP']} dBTP, LRA {m['LRA_LU']}; "
            f"{m['tempo_bpm']} bpm (z {m['tempo_peak_z']}); {m['key']} (r {m['key_r']}, margine {m['key_margin']}); {loop}; "
            f"{fullsha(base, ap)}; estratto: " + (f"estratti/{cid}.ogg" if cid not in ('A-boss-alt2', 'F-bat') else 'nessuno'))
    v, n = V[cid]
    lic2 = lic if lic != 'come sopra' else 'CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua'
    out.append({'name': f"[{cid}] {title}", 'author': author, 'page_url': page, 'file_url': furl.replace('`', ''), 'license': lic2,
                'license_evidence': ev, 'measurements': meas.replace('`', ''), 'verdict': v, 'wayback_url': wb,
                'notes': (n + ' Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.').strip()})
def prov_ev(u):
    p = tb.PROV[u]
    return f"{p['evidence_file']} sha256 {p['sha256']} (recuperato {p['retrieved_utc']}, HTTP {p['http']}); Wayback {p['wayback_timestamp']}", p['wayback_snapshot']
REJ = [
 ('[escluso] Catalogo Soundimage (Eric Matyas)', 'Eric Matyas', 'https://soundimage.org/faqs/', None,
  'Soundimage International Public License (= CC-BY 4.0 + divieto d uso in media osceni/pornografici)', 'https://soundimage.org/sample-page/',
  'non misurato (licenza verificata prima di scaricare audio)', 'ESCLUSO: licenza non standard (regola: solo licenze elencate). Riapribile solo per decisione del produttore.',
  'FAQ: "exactly the same as CC by Attribution 4.0 with one restriction"; il credito deve comparire nel gioco.'),
 ('[escluso] 16-bit - Battle Theme I', 'HydroGene', 'https://opengameart.org/content/16-bit-battle-theme-i', None, 'CC0', 'https://opengameart.org/content/16-bit-battle-theme-i',
  'non misurato (zip 30 MB non scaricato)', 'ESCLUSO: stile SNES, non orchestrale; tag "final fantasy", "Chrono Trigger", "dragon quest" -> rischio imitazione.', ''),
 ('[escluso] A Darkness Opus', 'Alexandr Zhelanov', 'https://opengameart.org/content/a-darkness-opus', None, 'OGA-BY 3.0', 'https://opengameart.org/content/a-darkness-opus',
  'non misurato', 'ESCLUSO: OGA-BY 3.0 non e tra le licenze accettate.', ''),
 ('[escluso] Desert theme', 'yd', 'https://opengameart.org/content/desert-theme', 'https://opengameart.org/sites/default/files/caravan.ogg.ogg', 'CC0', 'https://opengameart.org/content/desert-theme',
  'vorbis 162 kbps 44100 Hz, 98.4 s; I -30.9 LUFS, TP -15.9 dBTP; tonalita non affidabile (r 0.457)', 'ESCLUSO: ambient scuro, nessun brano di battaglia nel catalogo yd.', 'Anche Dungeon Ambience: 47 kbps, -39.6 LUFS.'),
 ('[escluso] Simple Orchestral Pack (12 songs)', 'Trevor Lentz', 'https://opengameart.org/content/simple-orchestral-pack-12-songs', None, 'CC-BY 3.0', 'https://opengameart.org/content/simple-orchestral-pack-12-songs',
  'non misurato (pack); Of Stone (CC-BY 4.0) misurato: vorbis 194 kbps, 127.9 s, -20.0 LUFS, Mi minore', 'ESCLUSO come famiglia: catalogo per lo piu chiptune (Hero Immortal CC-BY-SA 3.0), stile visual novel.', ''),
]
for name, author, page, furl, lic, evurl, meas, verdict, notes in REJ:
    tb.ok(page); tb.ok(evurl)
    if furl: tb.ok(furl)
    ev, wb = prov_ev(evurl)
    d = {'name': name, 'author': author, 'page_url': page, 'license': lic, 'license_evidence': ev, 'measurements': meas, 'verdict': verdict,
         'wayback_url': wb, 'notes': (notes + ' Snapshot Wayback: URL restituito dall API, non scaricato.').strip()}
    if furl: d['file_url'] = furl
    out.append(d)
json.dump(out, open('/tmp/claude-0/s/006553459578/scratchpad/work/candidates.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), len(json.dumps(out, ensure_ascii=False)))
