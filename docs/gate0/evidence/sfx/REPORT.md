# Ricognizione Gate 0 — sfx

**Esito:** fattibile con riserve

> Rapporto generato da `tools/gate0/report_from_json.py` a partire dal risultato strutturato dell'agente di ricognizione. Le prove citate (HTML delle licenze, misure, render, contact sheet) sono in questa cartella; `SHA256SUMS`, dove presente, ne fissa l'integrità.

## Raccomandazione

Fattibile, con riserve. La pipeline funziona dall'inizio alla fine: download sicuro, misure oggettive (ffprobe/astats/ebur128/numpy), prova di licenza (HTML locale + sha256 + data + API Wayback) e sound design con ffmpeg. Il prototipo evidence/sfx/proto_frattura.ogg è 1,2 s Vorbis 48 kHz stereo, −16,6 LUFS, TP −1,3 dBTP, 0 campioni a fondo scala. Le sorgenti sono CC0 + CC BY 4.0 (Gravity Sound) + CC0, quindi è distribuibile con quell'unica attribuzione. Deve essere ascoltato da una persona. Per whoosh, fuoco, gocce/subacqueo, passi su pietra, tic, impatti metallici e rottura del vetro esiste già materiale CC0/CC BY sufficiente come strato. I suoni che definiscono l'identità del gioco non sono coperti con licenza pulita: cristallo che risuona, campane tubolari, carillon, servo di NOVE, passi su legno, campane di chiesa di qualità. Le opzioni migliori sono la SSE Library (CC0 dichiarato ma con catena dei diritti non documentata: effetti hollywoodiani 1930–87, 'copie di copie') oppure file CC BY-SA, che obbligano a rilasciare come CC BY-SA anche l'SFX derivato. Azioni consigliate: (1) registrare in proprio a 48–96 kHz/24 bit vetro/cristallo (priorità assoluta per la 'Frattura'), campane e carillon, servo e meccanismi, passi su pietra in chiesa e su legno, vento su funi; (2) usare i CC0/CC BY catalogati come strati, con file crediti e JSON di provenienza per ogni SFX; (3) scaricare la lista Commons prioritaria del §7 (Campane Dardine CC0, Koshi CC0, Howling wind CC0, campana tibetana CC BY 4.0, scintillatore Massie CC BY 4.0, WWS incudine e orologio CC BY 4.0, pendolo klankbeeld, cricchetto CC0, Flick a glass) appena upload.wikimedia.org smette di rispondere 429; (4) ottenere una chiave API Freesound e cercare solo CC0/CC BY; (5) non distribuire nulla della SSE senza parere legale; (6) decidere a livello di progetto se gli SFX derivati in CC BY-SA sono accettabili.

## Candidati

| Candidato | Autore | Licenza | Esito |
|---|---|---|---|
| C01 Glass breaking (Gravity Sound).wav [N1] | Gravity Sound (gravitysound.studio) | CC BY 4.0 | USABILE come strato (attacco/schegge) |
| C02 SSE Library: GLASS - 'Small & medium glass breaking; many takes' [N1] | Sunset Editorial / USC Cinema; trasferimento e restauro Craig Smith | CC0 (dichiarato, catena dei diritti da verificare) | MIGLIORE MATERIALE GREZZO, ma SOLO dopo verifica legale |
| C03 Glass Break (glass_breaking.wav) [N1] | TinyWorlds / Till Behrend | CC0 | USABILE come strato (attacco) |
| C04 SSE Library: BELLS - 'HANDBELL: Glass bell; medium size' [N2,N4,N6] | Sunset Editorial / USC Cinema (Craig Smith) | CC0 (dichiarato, catena dei diritti da verificare) | BUON timbro cristallino, stesso caveat SSE |
| C05 Church Bell (churchbell.flac) [N3] | Ulrich Metzner (DKB Dreierin), taglio di qubodup | CC BY-SA 3.0 | USABILE con share-alike |
| C06 Bell dings/chimes (bell_ding1.wav) [N4] | PWL | CC0 | USABILE (strato breve) |
| C07 radio aporee: 'Fayette County, TX - Solis Ranch Chimes' [N5,N6] | Sylvia Shale | CC BY 3.0 | USABILE (con pulizia) |
| C08 radio aporee: 'Moana, Nelson, NZ - Wind Chimes' [N5,N6] | Dawson | CC BY 3.0 | DEBOLE (livello molto basso) |
| C09 SSE Library: METAL - 'Misc metal hitting metal; good tone; bad' [N7] | Sunset Editorial / USC Cinema (Craig Smith) | CC0 (dichiarato, catena dei diritti da verificare) | BUONO, stesso caveat SSE |
| C10 Metal Impact Sounds (bong1.wav) [N7] | BMacZero | CC0 | USABILE (usato nel prototipo) |
| C11 20 Sword Sound Effects - clash (sword_clash.1-10.ogg) [N7] | StarNinjas | CC0 | SCARTO TECNICO (clipping) |
| C12 Swish - bamboo stick weapon swhoshes (43 FLAC) [N8] | qubodup (Iwan Gabovitch) | CC0 | USABILE (grezzo vero) |
| C13 Swishes Sound Pack (13 WAV) [N8] | artisticdude | CC0 | RISERVA |
| C14 SSE Library: FIRE - 'Heavy fire crackle' [N9] | Sunset Editorial / USC Cinema (Craig Smith) | CC0 (dichiarato, catena dei diritti da verificare) | RISERVA (timbro scuro) |
| C15 Fireplace Sound loop (fire.wav) [N9] | PagDev | CC0 | USABILE |
| C16 SSE Library: ELECTRICITY - 'Electrical arcing and sparking' [N10] | Sunset Editorial / USC Cinema (Craig Smith) | CC0 (dichiarato, catena dei diritti da verificare) | UNICO arco vero scaricato, caveat SSE |
| C17 EM Fields Pack 1 (7 WAV) [N10,N14] | dklon | CC BY 3.0 | USABILE (ronzii/motori, non archi) |
| C18 radio aporee: 'Maebe, Saare County, Estonia, sea hydrophone' [N11] | alas23/sala | Public Domain Mark 1.0 (ambiguo: non è una rinuncia dell'autore) | USABILE dopo verifica (PDM) |
| C19 radio aporee: 'stolzembourg, old copper mine, water dripping' [N11] | Frank Schulte | CC BY-SA 3.0 | RISERVA (lossy, SA) |
| C20 Underwater sounds - Solleftea (camp_underwater_stones_insects_high_pitch.flac) [N11] | THENOISER (Julien Ottavi) | CC BY 3.0 | USABILE |
| C21 Ambient Water Drips (amb_waterdrip_1.flac) [N11] | Lamoot (Yo Frankie!) | CC BY 3.0 | USABILE |
| C22 radio aporee: 'Bridge End, Shetland - wind bass sounding the eaves' [N12] | Felicity Ford | CC BY-SA 3.0 | USABILE come strato basso (SA, lossy) |
| C23 SSE Library: WIND - 'Whistling wind; good rumble' [N12] | Sunset Editorial / USC Cinema (Craig Smith) | CC0 (dichiarato, catena dei diritti da verificare) | BUONO, caveat SSE |
| C24 Fantozzi's Footsteps (Grass/Sand & Stone) [N13] | Fantozzi, tagli di qubodup | CC0 | USABILE (pietra) |
| C25 Footsteps on different surfaces - wood (9 OGG) [N13] | congusbongus; legno derivato da 'footstep-wood.wav' di swuing (Freesound) | CC BY 3.0 | SCARSO (legno) |
| C26 radio aporee: 'Dubrovnik, July 1992, city tower clock - rotating a big wheel' [N14] | ranka mesaric | CC BY-SA 3.0 | RISERVA (rumorosa, SA, lossy) |
| C27 SSE Library: CLOCKS - 'Bomb timing device; mechanical timer' [N14] | Sunset Editorial / USC Cinema (Craig Smith) | CC0 (dichiarato, catena dei diritti da verificare) | SCARTO TECNICO (rumore) |
| C28 Ticking clock (ticking_clock.wav) [N14] | bart | CC0 | USABILE |

### C01 Glass breaking (Gravity Sound).wav [N1]

- **Pagina:** https://commons.wikimedia.org/wiki/File:Glass_breaking_(Gravity_Sound).wav
- **File:** https://upload.wikimedia.org/wikipedia/commons/a/af/Glass_breaking_%28Gravity_Sound%29.wav?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=original
- **Licenza:** CC BY 4.0
- **Prova di licenza:** evidence/sfx/licenze/gs_glass_breaking.html (sha256 523944072a30c6cbb1d21128f4e266ff94f70a77e80029fd5cde9e7af7fa7a60, recuperata 2026-12-04T03:05:54Z)
- **Wayback:** null
- **Misure:** pcm_s24le 44,1 kHz/24 bit stereo, 1,49 s; picco -0,14 dBFS; TP 0,1 dBTP; -27,6 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -42,0 dBFS; rolloff99 10,9 kHz; energia >16 kHz -71,0 dB
- **Esito:** USABILE come strato (attacco/schegge)
- **Note:** Profondità effettiva 16 bit; taglio netto a ~15 kHz: quasi certamente transcodificato da un formato lossy. Permesso CC BY dichiarato tramite un post Reddit e il sito dell'autore, citati sulla pagina Commons con snapshot del 2019: da verificare a monte.

### C02 SSE Library: GLASS - 'Small & medium glass breaking; many takes' [N1]

- **Pagina:** https://archive.org/details/SSE_Library_GLASS
- **File:** https://archive.org/download/SSE_Library_GLASS/BREAK/GLASBrk_Small%20%26%20medium%20glass%20breaking%3B%20many%20takes_CS_USC.flac
- **Licenza:** CC0 (dichiarato, catena dei diritti da verificare)
- **Prova di licenza:** evidence/sfx/licenze/ia_sse_glass_break.html (sha256 a740bf83589e544ad1d722ec1cb98c86b013bdbe05a774184abc3c35d6e26f21, recuperata 2026-12-04T03:11:48Z); evidence/sfx/licenze/ia_sse_glass_break.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/24 bit mono, 97,33 s; picco -0,12 dBFS; TP 0,0 dBTP; -18,7 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -89,8 dBFS; rolloff99 7,5 kHz; energia >16 kHz -50,9 dB
- **Esito:** MIGLIORE MATERIALE GREZZO, ma SOLO dopo verifica legale
- **Note:** Decine di prese, rumore −90 dBFS, ma energia quasi tutta sotto 8 kHz (sorgente d'epoca). Provenienza: effetti Hollywood 'copie di copie', in parte da collezioni di montatori freelance; il CC0 è concesso da USC/Craig Smith.

### C03 Glass Break (glass_breaking.wav) [N1]

- **Pagina:** https://opengameart.org/content/glass-break
- **File:** https://opengameart.org/sites/default/files/glass_breaking.wav
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_glass_break_tinyworlds.html (sha256 d281be31c6067d2c17b0a038cc088fe108e01b30d573a8f7f7681cd9a7ee15d6, recuperata 2026-12-04T03:10:11Z)
- **Wayback:** http://web.archive.org/web/20261002132812/https://opengameart.org/content/glass-break
- **Misure:** pcm_s16le 44,1 kHz/16 bit stereo, 1,31 s; picco 0,00 dBFS; TP 1,0 dBTP; -17,1 LUFS; campioni >=0,999: 23; rumore p10(50 ms) -60,1 dBFS; rolloff99 11,8 kHz; energia >16 kHz -29,2 dB
- **Esito:** USABILE come strato (attacco)
- **Note:** Già lavorato per il gioco indie 'Duckstruction' e caricato 'with permission by the author'; lieve clipping; taglio netto a ~0,95 s. È lo strato L1 del prototipo.

### C04 SSE Library: BELLS - 'HANDBELL: Glass bell; medium size' [N2,N4,N6]

- **Pagina:** https://archive.org/details/SSE_Library_BELLS
- **File:** https://archive.org/download/SSE_Library_BELLS/HANDBELL/BELLHand_Glass%20bell%3B%20medium%20size_CS_USC.flac
- **Licenza:** CC0 (dichiarato, catena dei diritti da verificare)
- **Prova di licenza:** evidence/sfx/licenze/ia_sse_glass_bell.html (sha256 d8c661f86053341a912b0114a58a5b2fee7aa03a6daa1e5020335b50c11965d6, recuperata 2026-12-04T03:11:57Z); evidence/sfx/licenze/ia_sse_glass_bell.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/24 bit mono, 24,18 s; picco -15,05 dBFS; TP -15,0 dBTP; -30,8 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -78,6 dBFS; rolloff99 2,1 kHz; energia >16 kHz -69,6 dB
- **Esito:** BUON timbro cristallino, stesso caveat SSE
- **Note:** 3 colpi con lunga coda; parziali a ~803, 1966, 2120 e 2556 Hz.

### C05 Church Bell (churchbell.flac) [N3]

- **Pagina:** https://opengameart.org/content/church-bell
- **File:** https://opengameart.org/sites/default/files/churchbell.flac
- **Licenza:** CC BY-SA 3.0
- **Prova di licenza:** evidence/sfx/licenze/oga_church_bell_qubodup.html (sha256 0eca87bfad05025763851da43cf6d945a8217f3929d708ae9dd55ec9ddd52ae9, recuperata 2026-12-04T03:19:41Z)
- **Wayback:** http://web.archive.org/web/20260512203116/https://opengameart.org/content/church-bell
- **Misure:** flac 44,1 kHz/24 bit stereo, 4,58 s; picco -5,73 dBFS; TP -5,7 dBTP; -20,5 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -49,5 dBFS; rolloff99 2,9 kHz; energia >16 kHz -61,2 dB
- **Esito:** USABILE con share-alike
- **Note:** Un rintocco; banda tagliata a ~15 kHz. Share-alike: l'SFX derivato va rilasciato CC BY-SA.

### C06 Bell dings/chimes (bell_ding1.wav) [N4]

- **Pagina:** https://opengameart.org/content/bell-dingschimes
- **File:** https://opengameart.org/sites/default/files/bell_ding1.wav
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_bell_ding_pwl.html (sha256 f82b3febc438073ca7f4dc004ea558e6880951a7d21dcc3849332883bcb47afa, recuperata 2026-12-04T03:24:54Z)
- **Wayback:** http://web.archive.org/web/20261128193614/https://opengameart.org/content/bell-dingschimes
- **Misure:** pcm_s16le 44,1 kHz/16 bit stereo, 2,08 s; picco -0,26 dBFS; TP -0,2 dBTP; -27,1 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -95,0 dBFS; rolloff99 6,2 kHz; energia >16 kHz -60,7 dB
- **Esito:** USABILE (strato breve)
- **Note:** Descritto come 'somewhat thin and short'; non dichiara se è registrato o sintetico.

### C07 radio aporee: 'Fayette County, TX - Solis Ranch Chimes' [N5,N6]

- **Pagina:** https://archive.org/details/aporee_29034_33429
- **File:** https://archive.org/download/aporee_29034_33429/SolisRanchChimes.flac
- **Licenza:** CC BY 3.0
- **Prova di licenza:** evidence/sfx/licenze/ia_aporee_chimes_solis.html (sha256 d91a1d8df14ff7e0f8e5ea0a6ca02836c35f31ea886d4b71e58236d11d027362, recuperata 2026-12-04T03:24:29Z); evidence/sfx/licenze/ia_aporee_chimes_solis.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/16 bit stereo, 75,72 s; picco -3,02 dBFS; TP -3,0 dBTP; -18,7 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -43,5 dBFS; rolloff99 1,1 kHz; energia >16 kHz -45,0 dB
- **Esito:** USABILE (con pulizia)
- **Note:** Campanelle a vento; riga continua a ~10 kHz (forse insetti) da filtrare.

### C08 radio aporee: 'Moana, Nelson, NZ - Wind Chimes' [N5,N6]

- **Pagina:** https://archive.org/details/aporee_49442_56376
- **File:** https://archive.org/download/aporee_49442_56376/STE01620200601174125.flac
- **Licenza:** CC BY 3.0
- **Prova di licenza:** evidence/sfx/licenze/ia_aporee_windchimes_moana.html (sha256 c4a617beeda12e680df72383e5700247dd809da92527b17150496a63983db1cf, recuperata 2026-12-04T03:24:22Z); evidence/sfx/licenze/ia_aporee_windchimes_moana.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 44,1 kHz/16 bit stereo, 227,10 s; picco -25,02 dBFS; TP -25,0 dBTP; -45,9 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -71,3 dBFS; rolloff99 2,6 kHz; energia >16 kHz -44,3 dB
- **Esito:** DEBOLE (livello molto basso)
- **Note:** Livello molto basso; tipo di campanelle non dichiarato.

### C09 SSE Library: METAL - 'Misc metal hitting metal; good tone; bad' [N7]

- **Pagina:** https://archive.org/details/SSE_Library_METAL
- **File:** https://archive.org/download/SSE_Library_METAL/IMPACT/METLImpt_Misc%20metal%20hitting%20metal%3B%20good%20tone%3B%20bad_CS_USC.flac
- **Licenza:** CC0 (dichiarato, catena dei diritti da verificare)
- **Prova di licenza:** evidence/sfx/licenze/ia_sse_metal_hits.html (sha256 751fb625a076df897130473da80f3940e4a10c9f34fe8453b9f7eb059f782d7e, recuperata 2026-12-04T03:12:23Z); evidence/sfx/licenze/ia_sse_metal_hits.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/24 bit mono, 36,50 s; picco -8,54 dBFS; TP -8,5 dBTP; -24,4 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -67,3 dBFS; rolloff99 7,3 kHz; energia >16 kHz -50,3 dB
- **Esito:** BUONO, stesso caveat SSE
- **Note:** Decine di colpi risonanti; energia concentrata tra 2 e 8 kHz.

### C10 Metal Impact Sounds (bong1.wav) [N7]

- **Pagina:** https://opengameart.org/content/metal-impact-sounds
- **File:** https://opengameart.org/sites/default/files/bong1.wav
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_metal_impact_bmaczero.html (sha256 8071476c7151843f5b44fbd3ee9e9323628f9d010a4375a523704375d6407c12, recuperata 2026-12-04T03:19:44Z)
- **Wayback:** http://web.archive.org/web/20261128225717/https://opengameart.org/content/metal-impact-sounds
- **Misure:** pcm_s16le 44,1 kHz/16 bit mono, 2,11 s; picco -0,84 dBFS; TP -0,8 dBTP; -19,0 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -45,7 dBFS; rolloff99 3,8 kHz; energia >16 kHz -54,8 dB
- **Esito:** USABILE (usato nel prototipo)
- **Note:** Parziali a 213, 410 e 1236 Hz; usato due volte nel prototipo (L3 a +19 semitoni, L4 a −12 semitoni).

### C11 20 Sword Sound Effects - clash (sword_clash.1-10.ogg) [N7]

- **Pagina:** https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes
- **File:** https://opengameart.org/sites/default/files/sword_clash_-_starninjas_0.zip
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_sword_starninjas.html (sha256 2384b59d4cd99120d8671550b838b043427c5b158f07f0ae64c94d82fa07df4a, recuperata 2026-12-04T03:09:55Z)
- **Wayback:** http://web.archive.org/web/20261128203950/https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes
- **Misure:** vorbis 44,1 kHz/lossy stereo, 1,03 s; picco 6,03 dBFS; TP 6,8 dBTP; -6,1 LUFS; campioni >=0,999: 825; [pacchetto: 10 file, 10 in clipping]
- **Esito:** SCARTO TECNICO (clipping)
- **Note:** Tutti e 10 i file sono in clipping.

### C12 Swish - bamboo stick weapon swhoshes (43 FLAC) [N8]

- **Pagina:** https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes
- **File:** https://opengameart.org/sites/default/files/swoshes.7z
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_bamboo_swoosh.html (sha256 b63056237b9d41c484187602181d33fb02d28ac80896ad28fe6faec5d90bc02b, recuperata 2026-12-04T03:10:01Z); evidence/sfx/licenze/oga_bamboo_swoosh.readme_dal_7z.txt
- **Wayback:** http://web.archive.org/web/20261120051226/https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes
- **Misure:** flac 44,1 kHz/24 bit stereo; file misurato swosh-01: 0,28 s, picco -0,13 dBFS, 0 campioni >=0,999; [pacchetto: 43 file, 14 in clipping, durate 0,19-4,5 s]
- **Esito:** USABILE (grezzo vero)
- **Note:** Registrazione reale; scegliere le 29 prese senza clipping.

### C13 Swishes Sound Pack (13 WAV) [N8]

- **Pagina:** https://opengameart.org/content/swishes-sound-pack
- **File:** https://opengameart.org/sites/default/files/swishes.zip
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_swishes_artisticdude.html (sha256 84ae0c8ee89ca43e58c250ab00744bc949d21d80a1308ebc6d3bd7e477267bf4, recuperata 2026-12-04T03:09:58Z)
- **Wayback:** http://web.archive.org/web/20261128194532/https://opengameart.org/content/swishes-sound-pack
- **Misure:** pcm_s24le 44,1 kHz/24 bit stereo; 13 file da 0,07-0,2 s; picco -0,10 dBFS; 0 file in clipping
- **Esito:** RISERVA
- **Note:** Spettro da rumore sintetico; origine non dichiarata.

### C14 SSE Library: FIRE - 'Heavy fire crackle' [N9]

- **Pagina:** https://archive.org/details/SSE_Library_FIRE
- **File:** https://archive.org/download/SSE_Library_FIRE/BURNING/FIREBurn_Heavy%20fire%20crackle_CS_USC.flac
- **Licenza:** CC0 (dichiarato, catena dei diritti da verificare)
- **Prova di licenza:** evidence/sfx/licenze/ia_sse_fire_crackle.html (sha256 26c581240a02c261f1d168fef29d1337d3aa1d28ec2bd3ec4df42eb08ddfa6e8, recuperata 2026-12-04T03:12:10Z); evidence/sfx/licenze/ia_sse_fire_crackle.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/24 bit mono, 11,41 s; picco -8,85 dBFS; TP -8,8 dBTP; -23,7 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -28,0 dBFS; rolloff99 4,6 kHz; energia >16 kHz -62,3 dB
- **Esito:** RISERVA (timbro scuro)
- **Note:** Energia quasi tutta sotto 5 kHz.

### C15 Fireplace Sound loop (fire.wav) [N9]

- **Pagina:** https://opengameart.org/content/fireplace-sound-loop
- **File:** https://opengameart.org/sites/default/files/fire.wav
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_fireplace_pagdev.html (sha256 80007cd080d235328b1766f2132c17911db91132bff5356dfaa79207b1b18b15, recuperata 2026-12-04T03:19:35Z)
- **Wayback:** http://web.archive.org/web/20261128225528/https://opengameart.org/content/fireplace-sound-loop
- **Misure:** pcm_s32le 44,1 kHz/32 bit stereo, 29,26 s; picco -15,99 dBFS; TP -14,9 dBTP; -40,6 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -45,8 dBFS; rolloff99 6,7 kHz; energia >16 kHz -28,9 dB
- **Esito:** USABILE
- **Note:** Loop con scoppiettii a banda piena; livello basso.

### C16 SSE Library: ELECTRICITY - 'Electrical arcing and sparking' [N10]

- **Pagina:** https://archive.org/details/SSE_Library_ELECTRICITY
- **File:** https://archive.org/download/SSE_Library_ELECTRICITY/ARC/ELECArc_Electrical%20arcing%20and%20sparking_CS_USC.flac
- **Licenza:** CC0 (dichiarato, catena dei diritti da verificare)
- **Prova di licenza:** evidence/sfx/licenze/ia_sse_elec_arc.html (sha256 78a431e6f7782a740de846765060389a595af2506607095f5981d2acc0707f6d, recuperata 2026-12-04T03:12:04Z); evidence/sfx/licenze/ia_sse_elec_arc.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/24 bit mono, 31,62 s; picco -12,98 dBFS; TP -13,0 dBTP; -22,8 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -51,4 dBFS; rolloff99 6,4 kHz; energia >16 kHz -53,2 dB
- **Esito:** UNICO arco vero scaricato, caveat SSE
- **Note:** Energia tra 3 e 6 kHz; tagli di montaggio visibili nello spettrogramma.

### C17 EM Fields Pack 1 (7 WAV) [N10,N14]

- **Pagina:** https://opengameart.org/content/em-fields-pack-1
- **File:** https://opengameart.org/sites/default/files/em_fields_pack_1.zip
- **Licenza:** CC BY 3.0
- **Prova di licenza:** evidence/sfx/licenze/oga_em_fields.html (sha256 799238cd6668a0338c90c93e353b1aab651ba8640c411002190690164ad00c87, recuperata 2026-12-04T03:10:08Z)
- **Wayback:** http://web.archive.org/web/20260906020715/https://opengameart.org/content/em-fields-pack-1
- **Misure:** pcm_s16le 44,1 kHz/16 bit mono; file misurato EM Fields 03: 20,48 s, picco -12,00 dBFS, rumore -70,6 dBFS; [pacchetto: 7 file da 12,8-34,8 s, 0 in clipping]
- **Esito:** USABILE (ronzii/motori, non archi)
- **Note:** Sonda EM su controller del piatto di una stampante 3D, ventola, motore passo-passo NEMA 17 e portatile: adatto come 'respiro' elettrico per NOVE.

### C18 radio aporee: 'Maebe, Saare County, Estonia, sea hydrophone' [N11]

- **Pagina:** https://archive.org/details/aporee_61134_70282
- **File:** https://archive.org/download/aporee_61134_70282/veskikivibeachunder.flac
- **Licenza:** Public Domain Mark 1.0 (ambiguo: non è una rinuncia dell'autore)
- **Prova di licenza:** evidence/sfx/licenze/ia_aporee_hydro_maebe.html (sha256 aae195da5b4b31f7f856354e63aae9835efdc53f7a1281ce429b0924cb92f982, recuperata 2026-12-04T03:19:10Z); evidence/sfx/licenze/ia_aporee_hydro_maebe.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 44,1 kHz/24 bit stereo, 220,72 s; picco 0,00 dBFS; TP 0,1 dBTP; -34,5 LUFS; campioni >=0,999: 9; rumore p10(50 ms) -47,3 dBFS; rolloff99 4,0 kHz; energia >16 kHz -34,8 dB
- **Esito:** USABILE dopo verifica (PDM)
- **Note:** Idrofono in mare; chiedere conferma della licenza all'autore.

### C19 radio aporee: 'stolzembourg, old copper mine, water dripping' [N11]

- **Pagina:** https://archive.org/details/aporee_11526_13578
- **File:** https://archive.org/download/aporee_11526_13578/StolzembourgKupfermineTunnelwasser01.mp3
- **Licenza:** CC BY-SA 3.0
- **Prova di licenza:** evidence/sfx/licenze/ia_aporee_mine_drips.html (sha256 92d18f31d67e5b8db0e8dc99d049f4137ff3b42035df81a32fd688a5d60682ae, recuperata 2026-12-04T03:19:27Z); evidence/sfx/licenze/ia_aporee_mine_drips.ia_metadata.json
- **Wayback:** null
- **Misure:** mp3 44,1 kHz/lossy stereo, 83,75 s; picco -7,75 dBFS; TP -6,1 dBTP; -34,5 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -49,1 dBFS; rolloff99 18,0 kHz
- **Esito:** RISERVA (lossy, SA)
- **Note:** Più acqua che scorre che gocce isolate.

### C20 Underwater sounds - Solleftea (camp_underwater_stones_insects_high_pitch.flac) [N11]

- **Pagina:** https://archive.org/details/UnderwaterSounds-SollefteaSwedenExpedition-July2010
- **File:** https://archive.org/download/UnderwaterSounds-SollefteaSwedenExpedition-July2010/camp_underwater_stones_insects_high_pitch.flac
- **Licenza:** CC BY 3.0
- **Prova di licenza:** evidence/sfx/licenze/ia_thenoiser_underwater.html (sha256 52842e85c99624fb1d739c0f2f05d7800de6067ea056c95f218b80d63f00b9d6, recuperata 2026-12-04T03:19:21Z); evidence/sfx/licenze/ia_thenoiser_underwater.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 44,1 kHz/16 bit stereo, 488,10 s; picco 0,00 dBFS; TP 0,3 dBTP; -33,0 LUFS; campioni >=0,999: 156; rumore p10(50 ms) -43,9 dBFS; rolloff99 3,9 kHz
- **Esito:** USABILE
- **Note:** Clipping sporadico da evitare in editing.

### C21 Ambient Water Drips (amb_waterdrip_1.flac) [N11]

- **Pagina:** https://opengameart.org/content/ambient-water-drips
- **File:** https://opengameart.org/sites/default/files/amb_waterdrip_1.flac
- **Licenza:** CC BY 3.0
- **Prova di licenza:** evidence/sfx/licenze/oga_water_drips_lamoot.html (sha256 a9220bc2934dac1f893abd9c7511143b3e25f6e2912dff4e8ce92e0db6c90f3d, recuperata 2026-12-04T03:19:31Z)
- **Wayback:** http://web.archive.org/web/20261024104809/https://opengameart.org/content/ambient-water-drips
- **Misure:** flac 44,1 kHz/16 bit mono, 1,66 s; picco -9,55 dBFS; TP -9,5 dBTP; -29,1 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -70,2 dBFS; rolloff99 2,3 kHz
- **Esito:** USABILE
- **Note:** Gocce pulite; altre 3 varianti sulla stessa pagina.

### C22 radio aporee: 'Bridge End, Shetland - wind bass sounding the eaves' [N12]

- **Pagina:** https://archive.org/details/aporee_58995_67702
- **File:** https://archive.org/download/aporee_58995_67702/R090010CarolinesHouseinthestorm.mp3
- **Licenza:** CC BY-SA 3.0
- **Prova di licenza:** evidence/sfx/licenze/ia_aporee_wind_shetland.html (sha256 5f5c47751c0c21ff2ce6e87ab9ae5b839bd16178939ecc8cb32411617be8a614, recuperata 2026-12-04T03:24:41Z); evidence/sfx/licenze/ia_aporee_wind_shetland.ia_metadata.json
- **Wayback:** null
- **Misure:** mp3 44,1 kHz/lossy stereo, 1195,43 s; picco -0,09 dBFS; TP -0,1 dBTP; -26,3 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -27,2 dBFS; rolloff99 0,1 kHz
- **Esito:** USABILE come strato basso (SA, lossy)
- **Note:** Energia quasi tutta sotto 150 Hz.

### C23 SSE Library: WIND - 'Whistling wind; good rumble' [N12]

- **Pagina:** https://archive.org/details/SSE_Library_WIND
- **File:** https://archive.org/download/SSE_Library_WIND/GENERAL/WIND_Whistling%20wind%3B%20good%20rumble_CS_USC.flac
- **Licenza:** CC0 (dichiarato, catena dei diritti da verificare)
- **Prova di licenza:** evidence/sfx/licenze/ia_sse_wind_whistling.html (sha256 30662781b6268c0c28d51080b9db49c20555c2ac2f6bf80e3e83f3a4e638c7c9, recuperata 2026-12-04T03:12:30Z); evidence/sfx/licenze/ia_sse_wind_whistling.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/24 bit mono, 57,02 s; picco -2,34 dBFS; TP -2,3 dBTP; -23,1 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -31,4 dBFS; rolloff99 2,1 kHz
- **Esito:** BUONO, caveat SSE
- **Note:** Fischio + rombo; banda fino a ~8 kHz.

### C24 Fantozzi's Footsteps (Grass/Sand & Stone) [N13]

- **Pagina:** https://opengameart.org/content/fantozzis-footsteps-grasssand-stone
- **File:** https://opengameart.org/sites/default/files/Fantozzi-footsteps.7z
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_fantozzi_stone.html (sha256 6f79edad74d90799219dfd2933e9f1a3de26ca330fc72351ca8356ccbba3aac3, recuperata 2026-12-04T03:10:05Z)
- **Wayback:** http://web.archive.org/web/20261128203537/https://opengameart.org/content/fantozzis-footsteps-grasssand-stone
- **Misure:** flac 44,1 kHz/16 bit stereo; file misurato StoneL1: 0,37 s, picco -0,01 dBFS, 0 campioni >=0,999, rolloff99 9,2 kHz; [pacchetto: 12 file da 0,3-0,44 s, 0 in clipping]
- **Esito:** USABILE (pietra)
- **Note:** 6 passi su pietra, banda piena.

### C25 Footsteps on different surfaces - wood (9 OGG) [N13]

- **Pagina:** https://opengameart.org/content/footsteps-on-different-surfaces
- **File:** https://opengameart.org/sites/default/files/footsteps_0.zip
- **Licenza:** CC BY 3.0
- **Prova di licenza:** evidence/sfx/licenze/oga_footsteps_surfaces.html (sha256 dbb3665db54df2e585f25c6af4d46dbea030a4ba567882fa0b2eba906f17446a, recuperata 2026-12-04T03:24:51Z); evidence/sfx/licenze/oga_footsteps_surfaces.wood_license_dallo_zip.txt
- **Wayback:** http://web.archive.org/web/20261020192211/https://opengameart.org/content/footsteps-on-different-surfaces
- **Misure:** vorbis 44,1 kHz/lossy mono; 9 file tutti da 0,284 s; picco -0,76 dBFS; banda a −60 dB ~1,7 kHz
- **Esito:** SCARSO (legno)
- **Note:** Poco dettaglio; attribuzione a catena (swuing + congusbongus).

### C26 radio aporee: 'Dubrovnik, July 1992, city tower clock - rotating a big wheel' [N14]

- **Pagina:** https://archive.org/details/aporee_8134_9907
- **File:** https://archive.org/download/aporee_8134_9907/DUBROVNIK199202.mp3
- **Licenza:** CC BY-SA 3.0
- **Prova di licenza:** evidence/sfx/licenze/ia_aporee_towerclock_dubrovnik.html (sha256 cdb6e148055e175b34266170e60efb4de6436183b3d70dd6765a252b5059dc61, recuperata 2026-12-04T03:24:35Z); evidence/sfx/licenze/ia_aporee_towerclock_dubrovnik.ia_metadata.json
- **Wayback:** null
- **Misure:** mp3 44,1 kHz/lossy stereo, 85,03 s; picco -5,46 dBFS; TP -5,3 dBTP; -21,5 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -41,8 dBFS
- **Esito:** RISERVA (rumorosa, SA, lossy)
- **Note:** Caricamento di un meccanismo d'orologio da torre (1992).

### C27 SSE Library: CLOCKS - 'Bomb timing device; mechanical timer' [N14]

- **Pagina:** https://archive.org/details/SSE_Library_CLOCKS
- **File:** https://archive.org/download/SSE_Library_CLOCKS/TICK/CLOCKTick_Bomb%20timing%20device%3B%20mechanical%20timer_CS_USC.flac
- **Licenza:** CC0 (dichiarato, catena dei diritti da verificare)
- **Prova di licenza:** evidence/sfx/licenze/ia_sse_clock_timer.html (sha256 900f478a9dfb5144c89b18cf5b2228d3b5d8d83dbe414bc344f616912893052f, recuperata 2026-12-04T03:12:17Z); evidence/sfx/licenze/ia_sse_clock_timer.ia_metadata.json
- **Wayback:** null
- **Misure:** flac 48,0 kHz/24 bit mono, 30,32 s; picco -8,14 dBFS; TP -8,0 dBTP; -24,1 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -28,0 dBFS
- **Esito:** SCARTO TECNICO (rumore)
- **Note:** Il rumore di nastro domina.

### C28 Ticking clock (ticking_clock.wav) [N14]

- **Pagina:** https://opengameart.org/content/ticking-clock
- **File:** https://opengameart.org/sites/default/files/ticking_clock.wav
- **Licenza:** CC0
- **Prova di licenza:** evidence/sfx/licenze/oga_ticking_clock_bart.html (sha256 a99529c6a9f007226c6d8a89810d4e768b89af975f13d6699ed58f17874f19b6, recuperata 2026-12-04T03:19:39Z)
- **Wayback:** http://web.archive.org/web/20261120065102/https://opengameart.org/content/ticking-clock
- **Misure:** pcm_f32le 44,1 kHz/32 bit stereo, 8,00 s; picco -5,38 dBFS; TP -5,3 dBTP; -28,7 LUFS; campioni >=0,999: 0; rumore p10(50 ms) -56,3 dBFS; rolloff99 9,4 kHz
- **Esito:** USABILE
- **Note:** Loop di 8 tic puliti.

## Lacune di copertura

- N2 cristallo/bicchiere che risuona: nessun file con licenza pulita scaricato; l'unica opzione è la SSE (C04). Candidati Commons (ciotole di quarzo, rin, campana tibetana F4, Flick a glass) bloccati dal 429.
- N5 campane tubolari: assenti. C07 e C08 sono campanelle a vento di tipo non dichiarato; Röhrenglocken (BY-SA 3.0) e Koshi (CC0) sono solo identificati.
- N6 carillon: nessun carillon reale scaricato; Music box notes (BY-SA 4.0) e Winding a music box (PD via pdsounds) sono solo identificati.
- N10 arco elettrico: l'unico arco vero è della SSE (C16); C17 contiene solo ronzii EM; lo scintillatore Massie (CC BY 4.0) è bloccato.
- N14 servo per NOVE: nessun servo reale. Ci sono un motore passo-passo e una ventola registrati con sonda EM (C17) e tic di orologio (C28).
- N13 passi su legno: un solo pacchetto, di bassa qualità (C25: banda sotto ~1,7 kHz).
- N3 campane di chiesa: un solo rintocco BY-SA a banda limitata (C05); Campane Dardine (CC0, WAV) e St. Georgen sono bloccate dal 429.
- N7 spada: nessuna lama pulita, perché C11 clippa in 10 file su 10.
- N12 vento in quota con fischio: con licenza pulita c'è solo il basso MP3 BY-SA (C22); il fischio è solo nella SSE (C23); Howling wind (CC0) è bloccato.
- 29 candidati Commons con licenza accettata, verificata sul wikitext, non sono stati scaricati né misurati.

## Bloccato o fallito

- upload.wikimedia.org ha risposto HTTP 429 per tutta la sessione: 7 tentativi tra le 03:05 e le 03:29 UTC, con Retry-After 600 sempre rispettato. È arrivato 1 file Commons su 15 pianificati; il lotto di 13 file è stato fermato alle 03:30 UTC. Pagine e wikitext su commons.wikimedia.org funzionano (89 × 200).
- workwithsounds.eu: connessione resettata (errore 104) al primo tentativo.
- Freesound non tentato: richiede account e chiave API (istruzione: nessun login).
- Host esclusi per istruzione e non contattati: github, raw.githubusercontent, kenney.nl, pixabay, file di freemusicarchive, musical-artifacts, gutenberg.
- web.archive.org diretto e /save non sono stati usati perché non rispondono; è stata usata solo l'API wayback/available. Per le pagine archive.org e Commons l'API restituisce null.
- archive.org advancedsearch con filtri jolly sulla licenza ha dato BACKEND_ERROR (Elasticsearch); ho aggirato il problema con query semplici e filtro locale da /metadata.
- Scarti tecnici: C11 (spade, clipping in 10 file su 10), C27 (timer SSE, rumore di nastro), C25 (legno, banda stretta).
- Scarti per licenza: Electric_Shock.ogg (autore 'NA', 'Taken from FreeSounds.org'), Clockwork.ogg (solo GFDL), 415061 gsb1039 (fatto in MuseScore, non è una registrazione).

## Da verificare da un umano

- Ascoltare il prototipo evidence/sfx/proto_frattura.ogg, in cuffia e su altoparlanti piccoli. Attacco: il primo campione oltre il 50% del picco è a 6 ms, ma il picco assoluto è a 0,157 s; l'attacco è abbastanza secco? Corpo (50–450 ms): suona come vetro o come ceramica/metallo? Ci sono artefatti dal pitch-shift con asetrate? Coda: dopo 0,45 s oltre il 99% dell'energia sta sotto 1 kHz, quindi rischia di suonare come 'campana sorda'; eventualmente ridurre lo strato sub di 6 dB e allungare anello e riverbero sopra 2 kHz. Cristallinità: lo strato a +19 st suona metallico o artificiale? La dissolvenza a 0,85 s è troppo presto? Controllare anche click, eco a pettine e riverbero granuloso.
- Parere legale sulla catena dei diritti della SSE Library (C02, C04, C09, C14, C16, C23, C27): CC0 dichiarato su effetti Hollywood 1930–87 'copie di copie'.
- Licenza di C18: il Public Domain Mark non è una rinuncia dell'autore; chiedere conferma.
- Gravity Sound (C01): verificare a monte la dichiarazione CC BY 4.0 (post Reddit e sito dell'autore) e, se possibile, ottenere il master non lossy.
- C03: verificare l'origine 'Duckstruction' e il caricamento 'with permission by the author'. È uno strato del prototipo: se si vuole zero ambiguità, sostituirlo.
- Decisione di progetto: accettare o no SFX derivati in CC BY-SA (share-alike obbligatorio sul file derivato).
- Ascoltare i candidati scelti come strati: artefatti di restauro iZotope nella SSE; riga a ~10 kHz in C07; scelta delle 29 prese pulite di C12; loop di C15; ronzii EM di C17 per NOVE; clipping sporadico di C20; realismo della pietra in C24; tic di C28.
- Riconoscibilità: nessuno strato deve essere un effetto famoso, per esempio dalla TV americana degli anni '60–'80 nella SSE.
- Tipo di strumento non dichiarato (C07, C08) e origine registrata o sintetica (C06, C10, C13, C15).
