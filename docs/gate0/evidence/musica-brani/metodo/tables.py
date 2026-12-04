"""Generate markdown tables for REPORT.md from measured data (no hand transcription).
Usage: python3 -I tables.py <evidence_dir>  -> prints markdown
"""
import sys, json, os
E = sys.argv[1]
T = '/tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani'
AUD = '/tmp/claude-0/s/006553459578/scratchpad/dl/musica-brani/audio/'
M = {json.loads(l)['path']: json.loads(l) for l in open(f'{T}/metrics.jsonl')}
L = {json.loads(l)['label']: json.loads(l) for l in open(f'{T}/loops.jsonl')}
PROV = {p['url']: p for p in json.load(open(f'{E}/dati/provenienza-pagine.json'))}
OGA = 'https://opengameart.org/content/'
F = 'https://opengameart.org/sites/default/files/'
INC = 'https://incompetech.com/music/royalty-free/'
JJ1 = F + 'JRPG%20Music%20Pack%20%231%20%5BExploration%5D%20by%20Juhani%20Junkala.zip'
JJ3 = F + 'JRPG%20Music%20Pack%20%233%20%5BEvil%5D%20by%20Juhani%20Junkala.zip'
JJ5 = F + 'JRPG%20Music%20Pack%20%235%20%5BAction%5D%20by%20Juhani%20Junkala.zip'
WOTA = F + 'WaroftheArcane.zip'
TLE = F + 'The%20Last%20Encounter%20Collection.zip'
COL = F + 'Colossal%20Boss%20Battle%20Theme_0.zip'
C = [
 # id, title, author, page, file, license, audio path (for metrics)
 ('A-bat', 'Action1 - Encounter With The Witches', 'Juhani Junkala (SubspaceAudio)', OGA + 'jrpg-pack-5-action', JJ5 + ' → `Action1 - Encounter With The Witches.ogg`', 'CC0', AUD + 'jj-pack5-x/Action1 - Encounter With The Witches.ogg'),
 ('A-esp', 'Exploration4 - Prairie Nights', 'Juhani Junkala (SubspaceAudio)', OGA + 'jrpg-pack-1-exploration', JJ1 + ' → `Exploration4 - Prairie Nights.ogg`', 'CC0', AUD + 'jj-pack1-x/Exploration4 - Prairie Nights.ogg'),
 ('A-esp-alt', 'Exploration1 - Grasslands', 'Juhani Junkala (SubspaceAudio)', OGA + 'jrpg-pack-1-exploration', JJ1 + ' → `Exploration1 - Grasslands.ogg`', 'CC0', AUD + 'jj-pack1-x/Exploration1 - Grasslands.ogg'),
 ('A-boss', "Evil4 - Witch's Lair", 'Juhani Junkala (SubspaceAudio)', OGA + 'jrpg-pack-3-evil', JJ3 + " → `Evil4 - Witch's Lair.ogg`", 'CC0', AUD + "jj-pack3-x/Evil4 - Witch's Lair.ogg"),
 ('A-boss-alt', 'Evil1 - Ancient Evil Awakens', 'Juhani Junkala (SubspaceAudio)', OGA + 'jrpg-pack-3-evil', JJ3 + ' → `Evil1 - Ancient Evil Awakens.ogg`', 'CC0', AUD + 'jj-pack3-x/Evil1 - Ancient Evil Awakens.ogg'),
 ('A-boss-alt2', 'Epic Boss Battle [Seamlessly Looping]', 'Juhani Junkala (SubspaceAudio)', OGA + 'boss-battle-music', F + 'Juhani%20Junkala%20-%20Epic%20Boss%20Battle%20%5BSeamlessly%20Looping%5D.wav', 'CC0', AUD + 'boss-battle-music/track.wav'),
 ('B-bat', '08 - Taste My Blade', 'SketchyLogic', OGA + 'war-of-the-arcane-18-rpg-tracks', WOTA + ' → `08 - Sketchy Logic - Taste My Blade.mp3`', 'CC-BY 3.0 (pagina) / CC BY-NC-SA 3.0 (tag ID3)', AUD + 'sketchy-wota-x/08 - Sketchy Logic - Taste My Blade.mp3'),
 ('B-esp', '03 - Golden-Green Hills', 'SketchyLogic', OGA + 'war-of-the-arcane-18-rpg-tracks', WOTA + ' → `03 - Sketchy Logic - Golden-Green Hills.mp3`', 'come sopra', AUD + 'sketchy-wota-x/03 - Sketchy Logic - Golden-Green Hills.mp3'),
 ('B-esp-alt', '14 - Heart of the Swamp', 'SketchyLogic', OGA + 'war-of-the-arcane-18-rpg-tracks', WOTA + ' → `14 - Sketchy Logic - Heart of the Swamp.mp3`', 'come sopra', AUD + 'sketchy-wota-x/14 - Sketchy Logic - Heart of the Swamp.mp3'),
 ('B-boss', '16 - Destroy the Divine', 'SketchyLogic', OGA + 'war-of-the-arcane-18-rpg-tracks', WOTA + ' → `16 - Sketchy Logic - Destroy the Divine.mp3`', 'come sopra', AUD + 'sketchy-wota-x/16 - Sketchy Logic - Destroy the Divine.mp3'),
 ('B-boss-alt', '12 - Duel with the Angel Slayer', 'SketchyLogic', OGA + 'war-of-the-arcane-18-rpg-tracks', WOTA + ' → `12 - Sketchy Logic - Duel with the Angel Slayer.mp3`', 'come sopra', AUD + 'sketchy-wota-x/12 - Sketchy Logic - Duel with the Angel Slayer.mp3'),
 ('C-bat', 'RPG Battle Theme "The Last Encounter" (Long Loop)', 'Matthew Pablo', OGA + 'rpg-battle-theme-the-last-encounter-0', TLE + ' → `The Last Encounter Long Loop.wav`', 'CC-BY-SA 3.0', AUD + 'pablo-last-encounter-x/The Last Encounter Collection/The Last Encounter Long Loop.wav'),
 ('C-esp', 'Woodland Fantasy', 'Matthew Pablo', OGA + 'woodland-fantasy', F + 'Woodland%20Fantasy_0.mp3', 'CC-BY 3.0', AUD + 'woodland-fantasy/track.mp3'),
 ('C-boss', 'Colossal Boss Battle Theme (Blackmoor Colossus Loop)', 'Matthew Pablo', OGA + 'colossal-boss-battle-theme', COL + ' → `Blackmoor Colossus Loop.wav`', 'CC-BY 3.0', AUD + 'pablo-colossal-x/Colossal Boss Battle Theme/Blackmoor Colossus Loop.wav'),
 ('D-bat', 'Darkling', 'Kevin MacLeod', INC + 'index.html?isrc=USUAN1700050', INC + 'mp3-royaltyfree/Darkling.mp3', 'CC-BY 4.0', AUD + 'kml-darkling/track.mp3'),
 ('D-bat-alt', 'Clash Defiant', 'Kevin MacLeod', INC + 'index.html?isrc=USUAN1600003', INC + 'mp3-royaltyfree/Clash%20Defiant.mp3', 'CC-BY 4.0', AUD + 'kml-clash-defiant/track.mp3'),
 ('D-esp', 'Magic Forest', 'Kevin MacLeod', INC + 'index.html?isrc=USUAN1600044', INC + 'mp3-royaltyfree/Magic%20Forest.mp3', 'CC-BY 4.0', AUD + 'kml-magic-forest/track.mp3'),
 ('D-esp-alt', 'Ascending the Vale', 'Kevin MacLeod', INC + 'index.html?isrc=USUAN1600064', INC + 'mp3-royaltyfree/Ascending%20the%20Vale.mp3', 'CC-BY 4.0', AUD + 'kml-ascending-the-vale/track.mp3'),
 ('D-boss', 'Final Battle of the Dark Wizards', 'Kevin MacLeod', INC + 'index.html?isrc=USUAN1500085', INC + 'mp3-royaltyfree/Final%20Battle%20of%20the%20Dark%20Wizards.mp3', 'CC-BY 4.0', AUD + 'kml-final-battle-of-the-dark-wizards/track.mp3'),
 ('E-bat', 'Light battle theme', 'Alexandr Zhelanov', OGA + 'light-battle-theme', F + 'Light%20battle_1.ogg', 'CC-BY 4.0', AUD + 'light-battle-theme/track.ogg'),
 ('E-esp', 'Ancient Temple', 'Alexandr Zhelanov', OGA + 'ancient-temple', F + 'Ancient%20Temple.ogg', 'CC-BY 4.0', AUD + 'ancient-temple/track.ogg'),
 ('E-boss', 'Dark Quest', 'Alexandr Zhelanov', OGA + 'dark-quest', F + 'Dark%20Quest.ogg', 'CC-BY 4.0', AUD + 'dark-quest/track.ogg'),
 ('F-bat', 'Battle Theme A', 'cynicmusic', OGA + 'battle-theme-a', F + 'battleThemeA.mp3', 'CC0', AUD + 'battle-theme-a/track.mp3'),
]
EXTRA = [  # measured, not in a trio
 ('F-x1', 'Icy Realm (Seven and Eight)', 'cynicmusic', OGA + 'icy-realm-seven-and-eight', F + '019_seven_and_eight_7-8_combined_0.mp3', 'CC0', AUD + 'icy-realm-seven-and-eight/track.mp3'),
 ('F-x2', 'Dramatic Boss Encounter', 'cynicmusic', OGA + 'dramatic-boss-encounter', F + 'Heavy%20Concept%20A%20Bass%20Master.wav', 'CC0', AUD + 'dramatic-boss-encounter/track.wav'),
 ('F-x3', 'Sinister Boss Appears!', 'cynicmusic', OGA + 'sinister-boss-appears', F + 'Sinister%20Boss%20Appears.wav', 'CC0', AUD + 'sinister-boss-appears/track.wav'),
 ('E-x1', 'Battle Music', 'Alexandr Zhelanov', OGA + 'battle-music', F + 'battle-mus.mp3', 'CC-BY 3.0', AUD + 'battle-music/track.mp3'),
 ('E-x2', 'Path to Lake Land', 'Alexandr Zhelanov', OGA + 'path-to-lake-land', F + 'Path%20to%20Lake%20Land.ogg', 'CC-BY 3.0', AUD + 'path-to-lake-land/track.ogg'),
 ('E-x3', 'Darkness March', 'Alexandr Zhelanov', OGA + 'darkness-march', F + 'Darkness%20March.ogg', 'CC-BY 4.0', AUD + 'darkness-march/track.ogg'),
 ('C-x1', 'Dark Descent', 'Matthew Pablo', OGA + 'dark-descent', F + 'Dark%20Descent_0.mp3', 'CC-BY 3.0', AUD + 'dark-descent/track.mp3'),
 ('Y-1', 'Dungeon Ambience', 'yd', OGA + 'dungeon-ambience', F + 'dungeon002_0.ogg', 'CC0', AUD + 'dungeon-ambience/track.ogg'),
 ('Y-2', 'Desert theme', 'yd', OGA + 'desert-theme', F + 'caravan.ogg.ogg', 'CC0', AUD + 'desert-theme/track.ogg'),
 ('L-1', 'Of Stone (Strings Loop)', 'Trevor Lentz', OGA + 'of-stone-strings-loop', F + 'ofstonefix.ogg', 'CC-BY 4.0', AUD + 'of-stone-strings-loop/track.ogg'),
]
LIC_PAGE = {
 'D': INC + 'faq.html',
}


FETCH = {}
for line in open(f'{T}/fetchlog.tsv'):
    f = line.rstrip('\n').split('\t')
    if len(f) >= 7:
        FETCH.setdefault(f[5], []).append((f[1], f[4], f[6]))
ZM = {}
for line in open(f'{T}/zipmembers.sha256'):
    h, rel = line.rstrip('\n').split('  ', 1)
    ZM[rel] = h
USED = set()


def ok(u):
    USED.add(u)
    assert any(c == '200' for c, _, _ in FETCH.get(u, [])), ('NOT FETCHED 200', u)
    return u


def filesha(furl, ap):
    rel = ap.split('/audio/', 1)[1]
    if rel in ZM:
        return 'membro zip sha256 `' + ZM[rel][:16] + '…`'
    for c, h, path in FETCH.get(furl, []):
        if c == '200':
            return 'file sha256 `' + h[:16] + '…`'
    return '?'


def evid(page):
    if page.startswith(INC):
        a = PROV[INC + 'faq.html']; b = PROV[INC + 'pieces.json']
        return (f"`{a['evidence_file']}` sha256 `{a['sha256'][:16]}…` + `{b['evidence_file']}` sha256 `{b['sha256'][:16]}…` (campo isrc)<br>"
                f"rec. {a['retrieved_utc']}<br>WB {a['wayback_timestamp']} / {b['wayback_timestamp']}")
    p = PROV.get(page)
    if not p:
        return 'n/d'
    return f"`{p['evidence_file']}`<br>sha256 `{p['sha256'][:16]}…`<br>rec. {p['retrieved_utc']}<br>WB {p['wayback_timestamp'] or 'null'}"


def row_main(c):
    cid, title, author, page, furl, lic, ap = c
    m = M[ap]
    base = furl.split(' → ')[0]
    ok(page); ok(base)
    ev = evid(page)
    meas = (f"{m['codec']} {m['bit_rate_kbps']} kbps, {m['sample_rate']} Hz, {m['duration_s']} s; {filesha(base, ap)}<br>"
            f"I {m['I_LUFS']} LUFS, TP {m['TP_dBTP']} dBTP, LRA {m['LRA_LU']} LU<br>"
            f"{m['tempo_bpm']} bpm (z {m['tempo_peak_z']}); {m['key']} (r {m['key_r']}, margine {m['key_margin']}, accordo segmenti {m['key_segment_agreement']})")
    lp = L.get(cid)
    if lp:
        if lp['mode'] == 'as-is':
            loop = f"file intero come loop: salto/p99 {lp['jump_ratio']}, ΔRMS 1 s {lp['rms1s_after_minus_before_dB']} dB, coda muta {m['trail_silence_s']} s"
        else:
            loop = (f"loop interno {lp['loop_start_s']}–{lp['loop_end_s']} s ({lp['loop_len_s']} s), corr {lp['waveform_corr_2s']}, "
                    f"salto/p99 {lp['jump_ratio']}, ΔRMS 1 s {lp['rms1s_after_minus_before_dB']} dB; coda {m['trail_silence_s']} s, fade {'sì' if m['fade_out'] else 'no'}")
    else:
        ic = m['internal_loop_candidate'] or {}
        loop = f"coda {m['trail_silence_s']} s, fade {'sì' if m['fade_out'] else 'no'}; candidato {ic.get('loop_start_s')}–{ic.get('loop_end_s')} s (sim. {ic.get('similarity')})"
    return f"| {cid} | {title} | {author} | {page} | {furl} | {lic} | {ev} | {meas} | {loop} |"


print('| ID | Brano | Autore | URL pagina | URL file | Licenza | Prova di licenza | Misure | Loop |')
print('|---|---|---|---|---|---|---|---|---|')
for c in C:
    print(row_main(c))
print()
print('| ID | Brano | Autore | URL pagina | URL file | Licenza | Prova di licenza | Misure | Loop |')
print('|---|---|---|---|---|---|---|---|---|')
for c in EXTRA:
    print(row_main(c))

import sys as _s
print('USED', len(USED), file=_s.stderr)

# family trio stats
TRIO = {'A': ['A-bat','A-esp','A-boss'], 'B': ['B-bat','B-esp','B-boss'], 'C': ['C-bat','C-esp','C-boss'], 'D': ['D-bat','D-esp','D-boss'], 'E': ['E-bat','E-esp','E-boss']}
byid = {c[0]: M[c[6]] for c in C}
print()
print('| Famiglia | Codec / SR | I LUFS (min…max, Δ) | TP max dBTP | Centroide Hz | Banda -80 dB kHz | Corr. stereo | Side/Mid dB | Durata trio s |')
print('|---|---|---|---|---|---|---|---|---|')
for f, ids in TRIO.items():
    ms = [byid[i] for i in ids]
    I = [m['I_LUFS'] for m in ms]
    print(f"| {f} | {', '.join(sorted(set(m['codec']+' '+str(m['sample_rate']//1000 if m['sample_rate']%1000==0 else m['sample_rate']/1000) for m in ms)))} | {min(I)}…{max(I)} (Δ {round(max(I)-min(I),1)}) | {max(m['TP_dBTP'] for m in ms)} | "
          f"{min(m['centroid_hz'] for m in ms)}–{max(m['centroid_hz'] for m in ms)} | {round(min(m['bandwidth_-80dB_hz'] for m in ms)/1000,1)}–{round(max(m['bandwidth_-80dB_hz'] for m in ms)/1000,1)} | "
          f"{min(m['stereo_corr'] for m in ms)}–{max(m['stereo_corr'] for m in ms)} | {min(m['side_mid_dB'] for m in ms)}…{max(m['side_mid_dB'] for m in ms)} | {round(sum(m['duration_s'] for m in ms),1)} |")
