# Ricognizione Gate 0 — musica-brani

**Esito:** fattibile con riserve

> Rapporto generato da `tools/gate0/report_from_json.py` a partire dal risultato strutturato dell'agente di ricognizione. Le prove citate (HTML delle licenze, misure, render, contact sheet) sono in questa cartella; `SHA256SUMS`, dove presente, ne fissa l'integrità.

## Raccomandazione

FAMIGLIA RACCOMANDATA: A — Juhani Junkala (pubblicata come SubspaceAudio), serie "JRPG Music Pack", OpenGameArt, CC0 (maggio 2017).
- Battaglia standard: "Action1 - Encounter With The Witches" (pack #5). 113,55 s, Vorbis 283 kbps, -13,1 LUFS, 136 bpm, Re minore (r 0,773, margine 0,295). Loop progettato: salto/p99 3,82, quindi micro-crossfade 5–10 ms se si sente un click.
- Esplorazione Atti I–II: "Exploration4 - Prairie Nights" (pack #1). 92,9 s, -12,8 LUFS, 92 bpm, Re minore (r 0,811). Giunzione pulita (salto/p99 0,52). Da alternare con "Exploration1 - Grasslands" (71,5 s, Fa maggiore, relativa) o con altri brani del pack #1 per ridurre la ripetitività.
- Boss fase 1: "Evil4 - Witch's Lair" (pack #3). 80,0 s, -10,4 LUFS, 117,5 bpm, centro modale Re/La (margine 0,021). Alternative: "Evil1 - Ancient Evil Awakens"; "Epic Boss Battle [Seamlessly Looping]" (WAV, ma la pagina dice "inspired by God of War", quindi serve un controllo di originalità).

Perché A:
1. Licenza CC0 sia sulla pagina OGA sia nel file INFO.txt dentro gli zip (identico nei tre pack). Nessun conflitto nei metadati. L'autore dichiara di non avere Content ID.
2. È l'unica famiglia con loop progettati per tutti e tre i ruoli: coda muta 0, ΔRMS alla giunzione ≤1,6 dB, nessun montaggio necessario.
3. Coerenza di autore, serie e catena (Vorbis 44,1 kHz). Livelli vicini: ΔLUFS 2,7. Centro tonale comune su Re.
4. Il trio dura 286 s: circa 4,6 MB a 128 kbps (3,4 MB a 96), contro i 15 MB del budget A6.

Condizioni per adottarla:
- Accreditare "Juhani Junkala (SubspaceAudio)". Non serve per CC0, ma la stessa raccolta su itch.io oggi è dichiarata "License: CC BY 4.0" e il credito copre anche quel caso.
- Normalizzare a -16 LUFS / ≤ -1 dBTP: guadagno -2,9 / -3,2 / -5,6 dB, true peak risultante circa -3 dBTP. Rimisurare dopo la codifica Opus.
- Impostare loopStart/loopEnd sui campioni decodificati (AudioBuffer WebAudio), per via del pre-skip di Opus.
- Ascoltare le giunzioni.

RIPIEGO: D — Kevin MacLeod (incompetech, CC-BY 4.0).
- Brani: Darkling (battaglia); Ascending the Vale (esplorazione, loop interno forte 0,928) o Magic Forest; Final Battle of the Dark Wizards (boss, Re minore r 0,894).
- Pro: la famiglia più "sinfonica" sulla carta, secondo gli strumenti elencati in pieces.json.
- Contro:
  - solo MP3 256 kbps;
  - nessun loop pronto (il boss ha un loop debole, 0,176, da montare a mano);
  - ΔLUFS 10,3 e true peak fino a +2,6 dBTP;
  - Content ID: chiedere la whitelist come indicato nella FAQ;
  - libreria molto riconoscibile.
- Sconsiglio di mescolare A e D (stereo 0,57–0,84 contro 0,17–0,29).

ALTRE FAMIGLIE:
- B (SketchyLogic, "War of the Arcane"): sulla carta la più coerente (ΔLUFS 1,2, true peak uniforme a -1,0 dBTP, la pagina indica i brani di battaglia 4/8/12/16). È BLOCCATA: la pagina OGA dice CC-BY 3.0, ma i tag ID3 Jamendo 2011 di ogni MP3 dicono BY-NC-SA 3.0. Usabile solo con conferma scritta dell'autore; nella stessa richiesta si possono chiedere i FLAC, che lui stesso offre.
- C (Matthew Pablo): sconsigliata.
  - Il brano di battaglia è CC-BY-SA 3.0. In CC 3.0 la musica sincronizzata con un video è un adattamento, quindi trailer e cutscene con quel brano andrebbero rilasciati BY-SA.
  - La pagina servizi dell'autore oggi dice "Please contact me before using… Attribution alone does not grant permission".
  - Segnale di originalità: "influenced by popular J-RPG's"; lo zip contiene anche una versione "90s RPG" (Chrono Trigger/FFVII).
- E (Zhelanov): CC-BY 4.0 pulita ma incoerente: 44,1 e 48 kHz, ΔLUFS 5,2, tre tonalità senza relazione. "Light battle theme" non loopa (+11,7 dB alla giunzione).
- F (cynicmusic): CC0, ma per il boss ha solo cue di 40–45 s.
- Esclusi:
  - yd: solo ambient;
  - Trevor Lentz: soprattutto chiptune, con brani BY-SA;
  - Eric Matyas: licenza Soundimage non standard (CC-BY 4.0 più un divieto aggiuntivo);
  - HydroGene: stile SNES con tag "final fantasy"/"Chrono Trigger".

TONALITÀ DI LAVORO DEL LEITMOTIV: Re minore (eolio, con colore dorico per i momenti elegiaci).
- Combacia con A: battaglia ed esplorazione in Re minore, boss con centro Re/La, Grasslands in Fa maggiore (relativa).
- Combacia anche con il ripiego D: Final Battle in Re minore, Magic Forest in Sol minore (IV grado).
- Tonalità collegate:

  | Uso | Tonalità |
  |---|---|
  | Titolo, riposo | Fa maggiore |
  | Accampamento, cutscene | Si bemolle maggiore (VI) |
  | Catarsi, finale | Re maggiore |
  | Boss fase 2 (originale) | Mi bemolle minore, oppure il La (dominante) |

- Ritmo: 136 bpm (battaglia) e 92 bpm (esplorazione) sono circa in rapporto 3:2. Un tema a circa 68 bpm si può citare a tempo doppio in battaglia.
- Sono stime automatiche (A-boss è ambiguo): un musicista deve confermarle con uno strumento.

COSA DEVE ASCOLTARE IL COMMITTENTE (in /home/user/Our-Last-Journey/docs/gate0/evidence/musica-brani/):
1. estratti/A-bat.ogg, A-esp.ogg, A-boss.ogg (più A-esp-alt e A-boss-alt): è abbastanza orchestrale/JRPG? I tre brani suonano come una famiglia? La qualità dei campioni è accettabile?
2. loop/A-*-giunzione.ogg: giunzione a 6,0 s. C'è un click? Un battito o una frase saltati?
3. estratti/D-*.ogg e loop/D-*-giunzione.ogg: D è nettamente più sinfonica di A? Vale il costo del montaggio?
4. estratti/B-*.ogg: solo per decidere se contattare SketchyLogic.
5. Controllo di originalità su tutti i brani scelti, e in particolare su C-bat ed Epic Boss Battle.
6. Sovrapporre un Re minore ad A-bat, A-esp e A-boss per verificare la compatibilità col leitmotiv.

Prove disponibili:
- spettrogrammi/famiglia-A..F.png;
- dati/ (misure di 85 brani, loop, provenienza, sha256);
- licenze/ (35 pagine, più INFO.txt di Junkala e i tag ID3 di SketchyLogic);
- metodo/ (script).

Totale cartella: 10.873.630 byte, nessun file oltre 2 MB. Il REPORT.md richiesto non è stato scritto: l'harness lo ha rifiutato (vedi blocked_or_failed). Il suo contenuto è in questi campi strutturati.

## Candidati

| Candidato | Autore | Licenza | Esito |
|---|---|---|---|
| [A-bat] Action1 - Encounter With The Witches | Juhani Junkala (SubspaceAudio) | CC0 | SCELTO (battaglia) – famiglia raccomandata |
| [A-esp] Exploration4 - Prairie Nights | Juhani Junkala (SubspaceAudio) | CC0 | SCELTO (esplorazione Atti I-II) – famiglia raccomandata |
| [A-esp-alt] Exploration1 - Grasslands | Juhani Junkala (SubspaceAudio) | CC0 | ALTERNATIVA esplorazione |
| [A-boss] Evil4 - Witch's Lair | Juhani Junkala (SubspaceAudio) | CC0 | SCELTO (Boss fase 1) – da confermare all ascolto |
| [A-boss-alt] Evil1 - Ancient Evil Awakens | Juhani Junkala (SubspaceAudio) | CC0 | ALTERNATIVA boss |
| [A-boss-alt2] Epic Boss Battle [Seamlessly Looping] | Juhani Junkala (SubspaceAudio) | CC0 | ALTERNATIVA boss con riserva di originalita |
| [B-bat] 08 - Taste My Blade | SketchyLogic | CC-BY 3.0 (pagina) / CC BY-NC-SA 3.0 (tag ID3) | BLOCCATO per licenza (tecnicamente idoneo) |
| [B-esp] 03 - Golden-Green Hills | SketchyLogic | CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua | BLOCCATO per licenza (tecnicamente il migliore loop interno: 0.867) |
| [B-esp-alt] 14 - Heart of the Swamp | SketchyLogic | CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua | BLOCCATO per licenza |
| [B-boss] 16 - Destroy the Divine | SketchyLogic | CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua | BLOCCATO per licenza |
| [B-boss-alt] 12 - Duel with the Angel Slayer | SketchyLogic | CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua | BLOCCATO per licenza |
| [C-bat] RPG Battle Theme "The Last Encounter" (Long Loop) | Matthew Pablo | CC-BY-SA 3.0 | SCONSIGLIATO (share-alike + segnale di originalita) |
| [C-esp] Woodland Fantasy | Matthew Pablo | CC-BY 3.0 | SCONSIGLIATO (niente loop; licenza autore ambigua) |
| [C-boss] Colossal Boss Battle Theme (Blackmoor Colossus Loop) | Matthew Pablo | CC-BY 3.0 | SCONSIGLIATO (licenza autore ambigua) |
| [D-bat] Darkling | Kevin MacLeod | CC-BY 4.0 | RIPIEGO (battaglia) |
| [D-bat-alt] Clash Defiant | Kevin MacLeod | CC-BY 4.0 | ALTERNATIVA ripiego battaglia |
| [D-esp] Magic Forest | Kevin MacLeod | CC-BY 4.0 | RIPIEGO (esplorazione) |
| [D-esp-alt] Ascending the Vale | Kevin MacLeod | CC-BY 4.0 | RIPIEGO (esplorazione, loop interno forte 0.928) |
| [D-boss] Final Battle of the Dark Wizards | Kevin MacLeod | CC-BY 4.0 | RIPIEGO (boss) – loop da montare a mano |
| [E-bat] Light battle theme | Alexandr Zhelanov | CC-BY 4.0 | SCARTATO (non loopa) |
| [E-esp] Ancient Temple | Alexandr Zhelanov | CC-BY 4.0 | SCARTATO (famiglia incoerente) |
| [E-boss] Dark Quest | Alexandr Zhelanov | CC-BY 4.0 | SCARTATO (loop debole 0.286, finale in dissolvenza) |
| [F-bat] Battle Theme A | cynicmusic | CC0 | POSSIBILE come singolo brano; famiglia incompleta |
| [escluso] Catalogo Soundimage (Eric Matyas) | Eric Matyas | Soundimage International Public License (= CC-BY 4.0 + divieto d uso in media osceni/pornografici) | ESCLUSO: licenza non standard (regola: solo licenze elencate). Riapribile solo per decisione del produttore. |
| [escluso] 16-bit - Battle Theme I | HydroGene | CC0 | ESCLUSO: stile SNES, non orchestrale; tag "final fantasy", "Chrono Trigger", "dragon quest" -> rischio imitazione. |
| [escluso] A Darkness Opus | Alexandr Zhelanov | OGA-BY 3.0 | ESCLUSO: OGA-BY 3.0 non e tra le licenze accettate. |
| [escluso] Desert theme | yd | CC0 | ESCLUSO: ambient scuro, nessun brano di battaglia nel catalogo yd. |
| [escluso] Simple Orchestral Pack (12 songs) | Trevor Lentz | CC-BY 3.0 | ESCLUSO come famiglia: catalogo per lo piu chiptune (Hero Immortal CC-BY-SA 3.0), stile visual novel. |

### [A-bat] Action1 - Encounter With The Witches

- **Pagina:** https://opengameart.org/content/jrpg-pack-5-action
- **File:** https://opengameart.org/sites/default/files/JRPG%20Music%20Pack%20%235%20%5BAction%5D%20by%20Juhani%20Junkala.zip → Action1 - Encounter With The Witches.ogg
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-jrpg-pack-5-action.html sha256 a8c1b4df89b34f6d36d2b97dde2507b26244413f28c6cf1a9050fa8a6d43c0de (recuperato 2026-12-04T02:23:18Z, HTTP 200); Wayback 20261130183303; licenze/junkala-jrpg-pack-INFO.txt (dallo zip: "released under CC0")
- **Wayback:** http://web.archive.org/web/20261130183303/https://opengameart.org/content/jrpg-pack-5-action
- **Misure:** vorbis 283 kbps 44100 Hz, 113.55 s; I -13.1 LUFS, TP -0.1 dBTP, LRA 6.1; 136.0 bpm (z 2.53); D minore (r 0.773, margine 0.295); loop file intero: salto/p99 3.82, ΔRMS1s 0.5 dB, coda 0.0 s; sha256 membro zip f957434432f49f5cc0a4d81351304d7daa646af5bcbeaccc29d47224cd40fb8f; estratto: estratti/A-bat.ogg
- **Esito:** SCELTO (battaglia) – famiglia raccomandata
- **Note:** Loop progettato; salto di campione moderato alla giunzione: micro-crossfade 5-10 ms se si sente un click. Gain -2.9 dB per -16 LUFS. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [A-esp] Exploration4 - Prairie Nights

- **Pagina:** https://opengameart.org/content/jrpg-pack-1-exploration
- **File:** https://opengameart.org/sites/default/files/JRPG%20Music%20Pack%20%231%20%5BExploration%5D%20by%20Juhani%20Junkala.zip → Exploration4 - Prairie Nights.ogg
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-jrpg-pack-1-exploration.html sha256 49d59bd7f368cda71d856204dc17d8495393a1a3db524e0bd2250c4e3af48bbf (recuperato 2026-12-04T02:24:01Z, HTTP 200); Wayback 20260218015129; licenze/junkala-jrpg-pack-INFO.txt (dallo zip: "released under CC0")
- **Wayback:** http://web.archive.org/web/20260218015129/https://opengameart.org/content/jrpg-pack-1-exploration
- **Misure:** vorbis 280 kbps 44100 Hz, 92.9 s; I -12.8 LUFS, TP -0.0 dBTP, LRA 1.1; 92.3 bpm (z 3.8); D minore (r 0.811, margine 0.096); loop file intero: salto/p99 0.52, ΔRMS1s 1.6 dB, coda 0.0 s; sha256 membro zip c206948bb882dd9e88d98045efce0fdcef1c5dfe59f3b45ac470b566e78a30fe; estratto: estratti/A-esp.ogg
- **Esito:** SCELTO (esplorazione Atti I-II) – famiglia raccomandata
- **Note:** Giunzione pulita. Gain -3.2 dB. Loop 92.9 s: alternare con Grasslands per ridurre la ripetitivita. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [A-esp-alt] Exploration1 - Grasslands

- **Pagina:** https://opengameart.org/content/jrpg-pack-1-exploration
- **File:** https://opengameart.org/sites/default/files/JRPG%20Music%20Pack%20%231%20%5BExploration%5D%20by%20Juhani%20Junkala.zip → Exploration1 - Grasslands.ogg
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-jrpg-pack-1-exploration.html sha256 49d59bd7f368cda71d856204dc17d8495393a1a3db524e0bd2250c4e3af48bbf (recuperato 2026-12-04T02:24:01Z, HTTP 200); Wayback 20260218015129; licenze/junkala-jrpg-pack-INFO.txt (dallo zip: "released under CC0")
- **Wayback:** http://web.archive.org/web/20260218015129/https://opengameart.org/content/jrpg-pack-1-exploration
- **Misure:** vorbis 327 kbps 44100 Hz, 71.49 s; I -12.5 LUFS, TP 0.2 dBTP, LRA 2.8; 123.0 bpm (z 2.8); F maggiore (r 0.696, margine 0.056); loop file intero: salto/p99 0.71, ΔRMS1s 1.0 dB, coda 0.0 s; sha256 membro zip 34bda6381912109390c788d5f475f767d86941fbf8cfe29b1c2e4c0923b37961; estratto: estratti/A-esp-alt.ogg
- **Esito:** ALTERNATIVA esplorazione
- **Note:** Tonalita ambigua (Fa magg. / Re min. con chroma_cens): relativa di Re minore. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [A-boss] Evil4 - Witch's Lair

- **Pagina:** https://opengameart.org/content/jrpg-pack-3-evil
- **File:** https://opengameart.org/sites/default/files/JRPG%20Music%20Pack%20%233%20%5BEvil%5D%20by%20Juhani%20Junkala.zip → Evil4 - Witch's Lair.ogg
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-jrpg-pack-3-evil.html sha256 4d46bd8ae4e61153b90260c45ced57f06ad6dc1f45be6f97b08b11f886d71054 (recuperato 2026-12-04T02:24:05Z, HTTP 200); Wayback 20260815111209; licenze/junkala-jrpg-pack-INFO.txt (dallo zip: "released under CC0")
- **Wayback:** http://web.archive.org/web/20260815111209/https://opengameart.org/content/jrpg-pack-3-evil
- **Misure:** vorbis 306 kbps 44100 Hz, 80.0 s; I -10.4 LUFS, TP -0.0 dBTP, LRA 3.6; 117.5 bpm (z 3.64); D maggiore (r 0.699, margine 0.021); loop file intero: salto/p99 2.97, ΔRMS1s 0.2 dB, coda 0.0 s; sha256 membro zip 75ac19e1386370975dbc5e3901619a6508a5f10fe52d75028e8f87a41ff043e7; estratto: estratti/A-boss.ogg
- **Esito:** SCELTO (Boss fase 1) – da confermare all ascolto
- **Note:** Centro tonale Re/La modale (margine 0.021). Gain -5.6 dB. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [A-boss-alt] Evil1 - Ancient Evil Awakens

- **Pagina:** https://opengameart.org/content/jrpg-pack-3-evil
- **File:** https://opengameart.org/sites/default/files/JRPG%20Music%20Pack%20%233%20%5BEvil%5D%20by%20Juhani%20Junkala.zip → Evil1 - Ancient Evil Awakens.ogg
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-jrpg-pack-3-evil.html sha256 4d46bd8ae4e61153b90260c45ced57f06ad6dc1f45be6f97b08b11f886d71054 (recuperato 2026-12-04T02:24:05Z, HTTP 200); Wayback 20260815111209; licenze/junkala-jrpg-pack-INFO.txt (dallo zip: "released under CC0")
- **Wayback:** http://web.archive.org/web/20260815111209/https://opengameart.org/content/jrpg-pack-3-evil
- **Misure:** vorbis 249 kbps 44100 Hz, 92.9 s; I -11.1 LUFS, TP -0.0 dBTP, LRA 3.0; 123.0 bpm (z 2.51); Ab minore (r 0.479, margine 0.118); loop file intero: salto/p99 0.85, ΔRMS1s 3.5 dB, coda 0.0 s; sha256 membro zip 5e43125b1f10a6ee311c47dfb84f5e75d8e2202bfbe4d6fefd6806b19b5a1c05; estratto: estratti/A-boss-alt.ogg
- **Esito:** ALTERNATIVA boss
- **Note:** Tonalita a bassa confidenza (r 0.479); ΔRMS giunzione +3.5 dB. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [A-boss-alt2] Epic Boss Battle [Seamlessly Looping]

- **Pagina:** https://opengameart.org/content/boss-battle-music
- **File:** https://opengameart.org/sites/default/files/Juhani%20Junkala%20-%20Epic%20Boss%20Battle%20%5BSeamlessly%20Looping%5D.wav
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-boss-battle-music.html sha256 a2a3c5903c497556e414141972b8cf7f756c348390c96b7b9685714c42cd2ea0 (recuperato 2026-12-04T02:23:20Z, HTTP 200); Wayback 20261128032842
- **Wayback:** http://web.archive.org/web/20261128032842/https://opengameart.org/content/boss-battle-music
- **Misure:** pcm_s16le 1411 kbps 44100 Hz, 123.43 s; I -6.8 LUFS, TP 0.3 dBTP, LRA 4.4; 172.3 bpm (z 3.33); C minore (r 0.547, margine 0.146); loop file intero: salto/p99 0.42, ΔRMS1s 1.7 dB, coda 0.0 s; sha256 file 35f75b4381dfbb053992876f7dfc567d9fd959d61b73954d5b1cd519753e7df1; estratto: nessuno
- **Esito:** ALTERNATIVA boss con riserva di originalita
- **Note:** Pagina: "inspired by God of War game series" -> controllo di originalita all ascolto. WAV 2016, molto forte (-6.8 LUFS, TP +0.3). Nessun estratto nelle prove. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [B-bat] 08 - Taste My Blade

- **Pagina:** https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **File:** https://opengameart.org/sites/default/files/WaroftheArcane.zip → 08 - Sketchy Logic - Taste My Blade.mp3
- **Licenza:** CC-BY 3.0 (pagina) / CC BY-NC-SA 3.0 (tag ID3)
- **Prova di licenza:** licenze/oga-war-of-the-arcane-18-rpg-tracks.html sha256 8f5b5c42c1aa86358475796fc5ea732b939fe1487536d8bd69ba7d8907c20e88 (recuperato 2026-12-04T02:23:09Z, HTTP 200); Wayback 20260210105335; licenze/sketchylogic-08-tag-id3.txt (tag ID3: BY-NC-SA 3.0 – CONFLITTO)
- **Wayback:** http://web.archive.org/web/20260210105335/https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **Misure:** mp3 174 kbps 44100 Hz, 177.14 s; I -14.7 LUFS, TP -1.1 dBTP, LRA 4.9; 83.4 bpm (z 3.5); B minore (r 0.738, margine 0.104); loop interno 14.3-117.774 s, corr 0.603, salto/p99 6.92, ΔRMS1s -1.3 dB; sha256 membro zip 4a674da51f5e47f566859deacadcdb0e1132901ccf51f18fab3e83da33ed023d; estratto: estratti/B-bat.ogg
- **Esito:** BLOCCATO per licenza (tecnicamente idoneo)
- **Note:** Tag ID3 Jamendo 2011: BY-NC-SA 3.0, in conflitto con CC-BY 3.0 della pagina OGA. Serve conferma scritta dell autore (e FLAC offerti su richiesta). Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [B-esp] 03 - Golden-Green Hills

- **Pagina:** https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **File:** https://opengameart.org/sites/default/files/WaroftheArcane.zip → 03 - Sketchy Logic - Golden-Green Hills.mp3
- **Licenza:** CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua
- **Prova di licenza:** licenze/oga-war-of-the-arcane-18-rpg-tracks.html sha256 8f5b5c42c1aa86358475796fc5ea732b939fe1487536d8bd69ba7d8907c20e88 (recuperato 2026-12-04T02:23:09Z, HTTP 200); Wayback 20260210105335; licenze/sketchylogic-08-tag-id3.txt (tag ID3: BY-NC-SA 3.0 – CONFLITTO)
- **Wayback:** http://web.archive.org/web/20260210105335/https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **Misure:** mp3 171 kbps 44100 Hz, 85.63 s; I -15.3 LUFS, TP -1.0 dBTP, LRA 3.9; 143.6 bpm (z 2.32); D maggiore (r 0.818, margine 0.234); loop interno 31.95-72.23 s, corr 0.867, salto/p99 1.38, ΔRMS1s 2.1 dB; sha256 membro zip 2c31544f0d595cec5f5d45ebe77d86dd8608464516c64b5ea2f8085cb7a1f225; estratto: estratti/B-esp.ogg
- **Esito:** BLOCCATO per licenza (tecnicamente il migliore loop interno: 0.867)
- **Note:** Stesso conflitto di licenza di B-bat. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [B-esp-alt] 14 - Heart of the Swamp

- **Pagina:** https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **File:** https://opengameart.org/sites/default/files/WaroftheArcane.zip → 14 - Sketchy Logic - Heart of the Swamp.mp3
- **Licenza:** CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua
- **Prova di licenza:** licenze/oga-war-of-the-arcane-18-rpg-tracks.html sha256 8f5b5c42c1aa86358475796fc5ea732b939fe1487536d8bd69ba7d8907c20e88 (recuperato 2026-12-04T02:23:09Z, HTTP 200); Wayback 20260210105335; licenze/sketchylogic-08-tag-id3.txt (tag ID3: BY-NC-SA 3.0 – CONFLITTO)
- **Wayback:** http://web.archive.org/web/20260210105335/https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **Misure:** mp3 162 kbps 44100 Hz, 92.0 s; I -16.0 LUFS, TP -1.0 dBTP, LRA 5.5; 89.1 bpm (z 2.9); G minore (r 0.898, margine 0.218); loop interno 0.19-85.534 s, corr 0.751, salto/p99 0.49, ΔRMS1s -0.3 dB; sha256 membro zip e49c258f2005b7d3ed1a1d7d11784a2dd39a6dad96fa1bba805e00085f22c980; estratto: estratti/B-esp-alt.ogg
- **Esito:** BLOCCATO per licenza
- **Note:** Stesso conflitto di licenza. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [B-boss] 16 - Destroy the Divine

- **Pagina:** https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **File:** https://opengameart.org/sites/default/files/WaroftheArcane.zip → 16 - Sketchy Logic - Destroy the Divine.mp3
- **Licenza:** CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua
- **Prova di licenza:** licenze/oga-war-of-the-arcane-18-rpg-tracks.html sha256 8f5b5c42c1aa86358475796fc5ea732b939fe1487536d8bd69ba7d8907c20e88 (recuperato 2026-12-04T02:23:09Z, HTTP 200); Wayback 20260210105335; licenze/sketchylogic-08-tag-id3.txt (tag ID3: BY-NC-SA 3.0 – CONFLITTO)
- **Wayback:** http://web.archive.org/web/20260210105335/https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **Misure:** mp3 164 kbps 44100 Hz, 340.01 s; I -15.9 LUFS, TP -1.1 dBTP, LRA 8.9; 161.5 bpm (z 2.91); B minore (r 0.861, margine 0.225); loop interno 69.47-312.433 s, corr 0.6, salto/p99 3.77, ΔRMS1s 0.6 dB; sha256 membro zip 23226457b42570259989c31e9fd108b321938e609f95cf5446d606be946877a0; estratto: estratti/B-boss.ogg
- **Esito:** BLOCCATO per licenza
- **Note:** Brano lungo (340 s), loop interno 243 s corr 0.60; stesso conflitto di licenza. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [B-boss-alt] 12 - Duel with the Angel Slayer

- **Pagina:** https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **File:** https://opengameart.org/sites/default/files/WaroftheArcane.zip → 12 - Sketchy Logic - Duel with the Angel Slayer.mp3
- **Licenza:** CC-BY 3.0 (pagina OGA) / CC BY-NC-SA 3.0 (tag ID3) – ambigua
- **Prova di licenza:** licenze/oga-war-of-the-arcane-18-rpg-tracks.html sha256 8f5b5c42c1aa86358475796fc5ea732b939fe1487536d8bd69ba7d8907c20e88 (recuperato 2026-12-04T02:23:09Z, HTTP 200); Wayback 20260210105335; licenze/sketchylogic-08-tag-id3.txt (tag ID3: BY-NC-SA 3.0 – CONFLITTO)
- **Wayback:** http://web.archive.org/web/20260210105335/https://opengameart.org/content/war-of-the-arcane-18-rpg-tracks
- **Misure:** mp3 167 kbps 44100 Hz, 148.66 s; I -13.1 LUFS, TP -1.0 dBTP, LRA 3.3; 129.2 bpm (z 3.35); E maggiore (r 0.713, margine 0.042); loop interno 11.52-100.135 s, corr 0.447, salto/p99 1.77, ΔRMS1s -1.0 dB; sha256 membro zip a67974aaea7c9ec5eb4b8fe2d3fff9d8dcb661a0f4434a6ae77a15862dcbf3aa; estratto: estratti/B-boss-alt.ogg
- **Esito:** BLOCCATO per licenza
- **Note:** Loop interno debole (0.447). Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [C-bat] RPG Battle Theme "The Last Encounter" (Long Loop)

- **Pagina:** https://opengameart.org/content/rpg-battle-theme-the-last-encounter-0
- **File:** https://opengameart.org/sites/default/files/The%20Last%20Encounter%20Collection.zip → The Last Encounter Long Loop.wav
- **Licenza:** CC-BY-SA 3.0
- **Prova di licenza:** licenze/oga-rpg-battle-theme-the-last-encounter-0.html sha256 63f50da02218457d50a66dd55a6bc4735b6b88f626aad3aac3c171f4968a50a6 (recuperato 2026-12-04T02:10:27Z, HTTP 200); Wayback 20260106201225
- **Wayback:** http://web.archive.org/web/20260106201225/https://opengameart.org/content/rpg-battle-theme-the-last-encounter-0
- **Misure:** pcm_s16le 1411 kbps 44100 Hz, 168.83 s; I -13.2 LUFS, TP 0.1 dBTP, LRA 4.6; 143.6 bpm (z 2.97); G minore (r 0.774, margine 0.105); loop file intero: salto/p99 0.72, ΔRMS1s 1.0 dB, coda 0.0 s; sha256 membro zip e672cc2dad308644869c3af95a2aac9f0bc30320dc1b5f709a2c51e4d6f3de12; estratto: estratti/C-bat.ogg
- **Esito:** SCONSIGLIATO (share-alike + segnale di originalita)
- **Note:** CC-BY-SA 3.0: video/trailer sincronizzati = adattamento -> BY-SA. Pagina: "influenced by music from popular J-RPG's"; lo zip contiene una "90s RPG Version" (Chrono Trigger/FFVII): eventualmente solo la versione originale. Pagina servizi dell autore oggi chiede contatto preventivo. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [C-esp] Woodland Fantasy

- **Pagina:** https://opengameart.org/content/woodland-fantasy
- **File:** https://opengameart.org/sites/default/files/Woodland%20Fantasy_0.mp3
- **Licenza:** CC-BY 3.0
- **Prova di licenza:** licenze/oga-woodland-fantasy.html sha256 ceccda2423ef66d1997222cbfb78f0034082362db2fe6b72dc208e6c9e4e49e9 (recuperato 2026-12-04T02:10:29Z, HTTP 200); Wayback 20261011053902
- **Wayback:** http://web.archive.org/web/20261011053902/https://opengameart.org/content/woodland-fantasy
- **Misure:** mp3 321 kbps 48000 Hz, 150.05 s; I -15.1 LUFS, TP 0.4 dBTP, LRA 5.7; 161.5 bpm (z 2.97); C maggiore (r 0.878, margine 0.104); loop interno 24.71-76.758 s, corr 0.637, salto/p99 1.6, ΔRMS1s -2.9 dB; sha256 file 87f9a9d04fdd0b924db98b90e86c2906330f4931cb8734f7b431706e2869aacd; estratto: estratti/C-esp.ogg
- **Esito:** SCONSIGLIATO (niente loop; licenza autore ambigua)
- **Note:** Loop solo "upon request"; 7.85 s di coda muta. Pagina servizi dell autore: "Attribution alone does not grant permission". Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [C-boss] Colossal Boss Battle Theme (Blackmoor Colossus Loop)

- **Pagina:** https://opengameart.org/content/colossal-boss-battle-theme
- **File:** https://opengameart.org/sites/default/files/Colossal%20Boss%20Battle%20Theme_0.zip → Blackmoor Colossus Loop.wav
- **Licenza:** CC-BY 3.0
- **Prova di licenza:** licenze/oga-colossal-boss-battle-theme.html sha256 cf1228e532135c5c0b49679fe11d4855b0e7b4ad193a54aa945359adf8f29009 (recuperato 2026-12-04T02:10:33Z, HTTP 200); Wayback 20261025131010
- **Wayback:** http://web.archive.org/web/20261025131010/https://opengameart.org/content/colossal-boss-battle-theme
- **Misure:** pcm_s16le 1411 kbps 44100 Hz, 117.65 s; I -11.3 LUFS, TP 0.3 dBTP, LRA 5.1; 103.4 bpm (z 2.82); E minore (r 0.406, margine 0.071); loop file intero: salto/p99 3.54, ΔRMS1s 0.3 dB, coda 0.0 s; sha256 membro zip 9c1cc130b53fff98585682765ddd1ff95b7d18b2ea84468f6c1e6b7aa2ca74d7; estratto: estratti/C-boss.ogg
- **Esito:** SCONSIGLIATO (licenza autore ambigua)
- **Note:** CC-BY 3.0 su OGA, ma pagina servizi restrittiva; tonalita a bassa confidenza (r 0.406). Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [D-bat] Darkling

- **Pagina:** https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700050
- **File:** https://incompetech.com/music/royalty-free/mp3-royaltyfree/Darkling.mp3
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/incompetech-faq.html sha256 6c3a1116df59e5f20162690d1317fd6a3570dd056c144e656ba995542af5fb77 (recuperato 2026-12-04T02:13:40Z) + licenze/incompetech-pieces.json.gz sha256 2fbb7734d294cd863027a72847ae7fc711ae91d6df9a0a15bdd7daa57ce6842e (campo isrc); Wayback 20261127163246 / 20261130085646
- **Wayback:** http://web.archive.org/web/20261127163246/https://incompetech.com/music/royalty-free/faq.html
- **Misure:** mp3 256 kbps 44100 Hz, 169.77 s; I -9.8 LUFS, TP 0.5 dBTP, LRA 5.9; 143.6 bpm (z 3.65); G maggiore (r 0.721, margine 0.113); loop interno 27.12-109.406 s, corr 0.495, salto/p99 1.3, ΔRMS1s -0.0 dB; sha256 file 71fcef204297b7cdbfd85b287687ab32cba65f08dd4d2f66299a041f370ac945; estratto: estratti/D-bat.ogg
- **Esito:** RIPIEGO (battaglia)
- **Note:** pieces.json: Percussion, Violins, Violas, Cellos, Basses, Flutes, Clarinets; "Should loop really great!". TP +0.5: normalizzare. Content ID: chiedere whitelist (FAQ). Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [D-bat-alt] Clash Defiant

- **Pagina:** https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600003
- **File:** https://incompetech.com/music/royalty-free/mp3-royaltyfree/Clash%20Defiant.mp3
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/incompetech-faq.html sha256 6c3a1116df59e5f20162690d1317fd6a3570dd056c144e656ba995542af5fb77 (recuperato 2026-12-04T02:13:40Z) + licenze/incompetech-pieces.json.gz sha256 2fbb7734d294cd863027a72847ae7fc711ae91d6df9a0a15bdd7daa57ce6842e (campo isrc); Wayback 20261127163246 / 20261130085646
- **Wayback:** http://web.archive.org/web/20261127163246/https://incompetech.com/music/royalty-free/faq.html
- **Misure:** mp3 256 kbps 44100 Hz, 375.59 s; I -11.1 LUFS, TP 2.2 dBTP, LRA 3.5; 86.1 bpm (z 3.08); C# minore (r 0.465, margine 0.067); loop interno 69.47-193.705 s, corr 0.558, salto/p99 1.81, ΔRMS1s -1.8 dB; sha256 file e2c0dfd33481c032fc8626c86f279b41a542d9b359f72c8b90833c28a1211f76; estratto: estratti/D-bat-alt.ogg
- **Esito:** ALTERNATIVA ripiego battaglia
- **Note:** TP +2.2 dBTP; tonalita a bassa confidenza. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [D-esp] Magic Forest

- **Pagina:** https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600044
- **File:** https://incompetech.com/music/royalty-free/mp3-royaltyfree/Magic%20Forest.mp3
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/incompetech-faq.html sha256 6c3a1116df59e5f20162690d1317fd6a3570dd056c144e656ba995542af5fb77 (recuperato 2026-12-04T02:13:40Z) + licenze/incompetech-pieces.json.gz sha256 2fbb7734d294cd863027a72847ae7fc711ae91d6df9a0a15bdd7daa57ce6842e (campo isrc); Wayback 20261127163246 / 20261130085646
- **Wayback:** http://web.archive.org/web/20261127163246/https://incompetech.com/music/royalty-free/faq.html
- **Misure:** mp3 256 kbps 44100 Hz, 260.08 s; I -20.1 LUFS, TP -5.0 dBTP, LRA 7.5; 123.0 bpm (z 1.19); G minore (r 0.857, margine 0.096); loop interno 14.3-179.002 s, corr 0.556, salto/p99 4.02, ΔRMS1s 1.7 dB; sha256 file 0e8f92a3dfb5e71398502478d6d3be14b705b0dfc0afabccf5831bc741592f55; estratto: estratti/D-esp.ogg
- **Esito:** RIPIEGO (esplorazione)
- **Note:** -20.1 LUFS: serve +4.1 dB e limiter per restare <= -1 dBTP. pieces.json: Cello, Violin, Synths. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [D-esp-alt] Ascending the Vale

- **Pagina:** https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600064
- **File:** https://incompetech.com/music/royalty-free/mp3-royaltyfree/Ascending%20the%20Vale.mp3
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/incompetech-faq.html sha256 6c3a1116df59e5f20162690d1317fd6a3570dd056c144e656ba995542af5fb77 (recuperato 2026-12-04T02:13:40Z) + licenze/incompetech-pieces.json.gz sha256 2fbb7734d294cd863027a72847ae7fc711ae91d6df9a0a15bdd7daa57ce6842e (campo isrc); Wayback 20261127163246 / 20261130085646
- **Wayback:** http://web.archive.org/web/20261127163246/https://incompetech.com/music/royalty-free/faq.html
- **Misure:** mp3 256 kbps 44100 Hz, 247.64 s; I -18.9 LUFS, TP -4.3 dBTP, LRA 5.3; 95.7 bpm (z 3.04); G maggiore (r 0.856, margine 0.155); loop interno 40.68-232.68 s, corr 0.928, salto/p99 2.5, ΔRMS1s 0.3 dB; sha256 file a0ab3aae9a942d797c381df8d914dfef453e7e455c1c6333d1916d59ba005353; estratto: estratti/D-esp-alt.ogg
- **Esito:** RIPIEGO (esplorazione, loop interno forte 0.928)
- **Note:** pieces.json: Harp, Choir, Flute, Percussion, Anyafil Horn. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [D-boss] Final Battle of the Dark Wizards

- **Pagina:** https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500085
- **File:** https://incompetech.com/music/royalty-free/mp3-royaltyfree/Final%20Battle%20of%20the%20Dark%20Wizards.mp3
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/incompetech-faq.html sha256 6c3a1116df59e5f20162690d1317fd6a3570dd056c144e656ba995542af5fb77 (recuperato 2026-12-04T02:13:40Z) + licenze/incompetech-pieces.json.gz sha256 2fbb7734d294cd863027a72847ae7fc711ae91d6df9a0a15bdd7daa57ce6842e (campo isrc); Wayback 20261127163246 / 20261130085646
- **Wayback:** http://web.archive.org/web/20261127163246/https://incompetech.com/music/royalty-free/faq.html
- **Misure:** mp3 256 kbps 44100 Hz, 271.62 s; I -9.9 LUFS, TP 2.6 dBTP, LRA 10.1; 112.3 bpm (z 3.23); D minore (r 0.894, margine 0.319); loop interno 148.24-191.097 s, corr 0.176, salto/p99 2.11, ΔRMS1s 2.8 dB; sha256 file f4b4321aa1e4b7057c4e06e9c67f4f713d42555d9fec9950b07ec305af25f8dc; estratto: estratti/D-boss.ogg
- **Esito:** RIPIEGO (boss) – loop da montare a mano
- **Note:** Loop interno debole (0.176) dopo ricerca vincolata 60-170 s; TP +2.6; cambi di tonalita. pieces.json: Synths, Choir, Percussion, French Horns, Trumpets, Violas. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [E-bat] Light battle theme

- **Pagina:** https://opengameart.org/content/light-battle-theme
- **File:** https://opengameart.org/sites/default/files/Light%20battle_1.ogg
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/oga-light-battle-theme.html sha256 454b066ebaca4dcbc7732eb4f73e0eba50c5d8b1e64a324881315077457ff8df (recuperato 2026-12-04T02:10:10Z, HTTP 200); Wayback 20261025131008
- **Wayback:** http://web.archive.org/web/20261025131008/https://opengameart.org/content/light-battle-theme
- **Misure:** vorbis 493 kbps 48000 Hz, 104.76 s; I -14.1 LUFS, TP 0.2 dBTP, LRA 6.2; 112.3 bpm (z 2.7); F# minore (r 0.526, margine 0.125); loop file intero: salto/p99 1.42, ΔRMS1s 11.7 dB, coda 0.0 s; sha256 file 8652eecaab0a561eeb7c8a9640d013c3c1d9591aa89f737c515e926ca6db67c6; estratto: estratti/E-bat.ogg
- **Esito:** SCARTATO (non loopa)
- **Note:** Tag "loop" ma ΔRMS +11.7 dB alla giunzione. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [E-esp] Ancient Temple

- **Pagina:** https://opengameart.org/content/ancient-temple
- **File:** https://opengameart.org/sites/default/files/Ancient%20Temple.ogg
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/oga-ancient-temple.html sha256 9f999cac91e08c51897c1169489b1ec9d10b127d9d15dc740b841839a7947f6c (recuperato 2026-12-04T02:10:23Z, HTTP 200); Wayback 20260919043028
- **Wayback:** http://web.archive.org/web/20260919043028/https://opengameart.org/content/ancient-temple
- **Misure:** vorbis 483 kbps 48000 Hz, 96.75 s; I -8.9 LUFS, TP 0.4 dBTP, LRA 2.7; 161.5 bpm (z 3.29); Ab maggiore (r 0.807, margine 0.072); loop interno 5.39-41.357 s, corr 0.694, salto/p99 0.73, ΔRMS1s -1.3 dB; sha256 file d8ac921e4184ee98df0672078ab8f58844d4f0fc26d775869b105c9786dee20e; estratto: estratti/E-esp.ogg
- **Esito:** SCARTATO (famiglia incoerente)
- **Note:** Loop interno corto (36 s); 48 kHz contro 44.1 kHz di E-boss. Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [E-boss] Dark Quest

- **Pagina:** https://opengameart.org/content/dark-quest
- **File:** https://opengameart.org/sites/default/files/Dark%20Quest.ogg
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/oga-dark-quest.html sha256 737132f0c122db4ed8085e222faacae53aaab9c31d27f7704878c51c92c3ea42 (recuperato 2026-12-04T02:10:17Z, HTTP 200); Wayback 20260713124149
- **Wayback:** http://web.archive.org/web/20260713124149/https://opengameart.org/content/dark-quest
- **Misure:** vorbis 449 kbps 44100 Hz, 260.57 s; I -9.8 LUFS, TP 0.2 dBTP, LRA 6.1; 136.0 bpm (z 2.53); A minore (r 0.903, margine 0.234); loop interno 10.4-82.239 s, corr 0.286, salto/p99 6.52, ΔRMS1s -0.9 dB; sha256 file 4194b82e5fd2cf6cc5067f9a9e17043334e7e892bef9b48b186c4dc75f83775b; estratto: estratti/E-boss.ogg
- **Esito:** SCARTATO (loop debole 0.286, finale in dissolvenza)
- **Note:** Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [F-bat] Battle Theme A

- **Pagina:** https://opengameart.org/content/battle-theme-a
- **File:** https://opengameart.org/sites/default/files/battleThemeA.mp3
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-battle-theme-a.html sha256 a6f87b47617a790c04e6e9f3e7487aa5d8461d0f0254aab5ed36b850058b73cc (recuperato 2026-12-04T02:11:04Z, HTTP 200); Wayback 20261202163631
- **Wayback:** http://web.archive.org/web/20261202163631/https://opengameart.org/content/battle-theme-a
- **Misure:** mp3 274 kbps 44100 Hz, 95.9 s; I -10.3 LUFS, TP -0.6 dBTP, LRA 3.3; 143.6 bpm (z 3.05); C minore (r 0.753, margine 0.074); loop interno 27.31-79.913 s, corr 0.334, salto/p99 0.66, ΔRMS1s 0.0 dB; sha256 file 6042399782e581d753d616bc703e66483d5eccb5fb687a20c9a552d68c49e620; estratto: nessuno
- **Esito:** POSSIBILE come singolo brano; famiglia incompleta
- **Note:** cynicmusic non ha un boss in loop (solo cue di 40-45 s). Snapshot Wayback: URL restituito dall API (HTTP 200), non scaricato.

### [escluso] Catalogo Soundimage (Eric Matyas)

- **Pagina:** https://soundimage.org/faqs/
- **Licenza:** Soundimage International Public License (= CC-BY 4.0 + divieto d uso in media osceni/pornografici)
- **Prova di licenza:** licenze/soundimage-about-license.html.gz sha256 2bff2c2079dac1dbb0b72444139e9c4c98f32ce7d4699360ee2bf8bec18de1f8 (recuperato 2026-12-04T02:14:33Z, HTTP 200); Wayback 20260423162131
- **Wayback:** http://web.archive.org/web/20260423162131/https://soundimage.org/sample-page/
- **Misure:** non misurato (licenza verificata prima di scaricare audio)
- **Esito:** ESCLUSO: licenza non standard (regola: solo licenze elencate). Riapribile solo per decisione del produttore.
- **Note:** FAQ: "exactly the same as CC by Attribution 4.0 with one restriction"; il credito deve comparire nel gioco. Snapshot Wayback: URL restituito dall API, non scaricato.

### [escluso] 16-bit - Battle Theme I

- **Pagina:** https://opengameart.org/content/16-bit-battle-theme-i
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-16-bit-battle-theme-i.html sha256 4b8d434586db757e3960ca4faaa8e30c6ba7573f12aa21cf553d772140029324 (recuperato 2026-12-04T02:11:45Z, HTTP 200); Wayback 20260809232953
- **Wayback:** http://web.archive.org/web/20260809232953/https://opengameart.org/content/16-bit-battle-theme-i
- **Misure:** non misurato (zip 30 MB non scaricato)
- **Esito:** ESCLUSO: stile SNES, non orchestrale; tag "final fantasy", "Chrono Trigger", "dragon quest" -> rischio imitazione.
- **Note:** Snapshot Wayback: URL restituito dall API, non scaricato.

### [escluso] A Darkness Opus

- **Pagina:** https://opengameart.org/content/a-darkness-opus
- **Licenza:** OGA-BY 3.0
- **Prova di licenza:** licenze/oga-a-darkness-opus.html sha256 faec898401ef0d6ac19aa4a912e947269dffb2b08da190de3c292227ddbfedad (recuperato 2026-12-04T02:10:05Z, HTTP 200); Wayback 20260411234658
- **Wayback:** http://web.archive.org/web/20260411234658/https://opengameart.org/content/a-darkness-opus
- **Misure:** non misurato
- **Esito:** ESCLUSO: OGA-BY 3.0 non e tra le licenze accettate.
- **Note:** Snapshot Wayback: URL restituito dall API, non scaricato.

### [escluso] Desert theme

- **Pagina:** https://opengameart.org/content/desert-theme
- **File:** https://opengameart.org/sites/default/files/caravan.ogg.ogg
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga-desert-theme.html sha256 9f082f20a9ae58f17d1d5f68a77cf8e43dbb2b7fad22ad256c12ae91878de769 (recuperato 2026-12-04T02:12:45Z, HTTP 200); Wayback 20261013014132
- **Wayback:** http://web.archive.org/web/20261013014132/https://opengameart.org/content/desert-theme
- **Misure:** vorbis 162 kbps 44100 Hz, 98.4 s; I -30.9 LUFS, TP -15.9 dBTP; tonalita non affidabile (r 0.457)
- **Esito:** ESCLUSO: ambient scuro, nessun brano di battaglia nel catalogo yd.
- **Note:** Anche Dungeon Ambience: 47 kbps, -39.6 LUFS. Snapshot Wayback: URL restituito dall API, non scaricato.

### [escluso] Simple Orchestral Pack (12 songs)

- **Pagina:** https://opengameart.org/content/simple-orchestral-pack-12-songs
- **Licenza:** CC-BY 3.0
- **Prova di licenza:** licenze/oga-simple-orchestral-pack-12-songs.html sha256 e14c2b57d19db72a7b94f227e1c325ec96b20c510ca0cfb1e12139eb15e5d7a3 (recuperato 2026-12-04T02:12:00Z, HTTP 200); Wayback 20250811163627
- **Wayback:** http://web.archive.org/web/20250811163627/https://opengameart.org/content/simple-orchestral-pack-12-songs
- **Misure:** non misurato (pack); Of Stone (CC-BY 4.0) misurato: vorbis 194 kbps, 127.9 s, -20.0 LUFS, Mi minore
- **Esito:** ESCLUSO come famiglia: catalogo per lo piu chiptune (Hero Immortal CC-BY-SA 3.0), stile visual novel.
- **Note:** Snapshot Wayback: URL restituito dall API, non scaricato.

## Lacune di copertura

- Matrice di copertura: ruoli coperti senza riserve di licenza.
- Battaglia: famiglie A e D (F solo come brano singolo).
- Esplorazione: A e D.
- Boss fase 1: A; D solo con montaggio manuale del loop.
- B copre tutti e tre i ruoli ma è bloccata per licenza.
- C li copre con share-alike e con l'ambiguità della pagina dell'autore.
- E e F sono incoerenti o incomplete.
- Solo due famiglie (A e D) soddisfano il requisito di almeno 3 brani idonei con licenza accettabile.
- Il carattere orchestrale/sinfonico della famiglia A non è misurabile e va confermato all'ascolto. I tag OGA dei pack sono 'jrpg, RPG, Action', non 'orchestral'.
- Nessuna sorgente lossless pubblica: A è Vorbis 250–330 kbps, D è MP3 256 kbps. Passare a Opus 96–128 kbps comporta una perdita di generazione.
- I loop di A sono brevi (113,5 / 92,9 / 80 s): c'è rischio di ripetitività nelle esplorazioni lunghe. Si può mitigare alternando Grasslands e gli altri 4 brani del pack #1, già misurati.
- Boss fase 1: non c'è un candidato che abbia insieme licenza pulita, loop pronto e tonalità certa. A-boss è modale e ambiguo (margine 0,021); D-boss ha un loop debole (0,176).
- Target A1/A2: nessun brano è già a -16 LUFS e ≤ -1 dBTP.
- Famiglia A: servono -2,9 / -3,2 / -5,6 dB di guadagno.
- D-esp: serve +4,1 dB con limiter.
- D: true peak fino a +2,6 dBTP.
- Budget A6: il trio A vale circa 4,6 MB a 128 kbps (3,4 MB a 96 kbps) sui 15 MB di audio totali.
- Boss fase 2: non cercato tra i brani esterni. È previsto come brano originale, sulla tonalità del leitmotiv.

## Bloccato o fallito

- REPORT.md non scritto. L'harness ha rifiutato la scrittura di un file .md di rapporto da parte di un subagente ('Subagents should return findings as text, not write report files'). Non ho aggirato il blocco: il contenuto del rapporto è nei campi di questo output.

Gli script che generano le tabelle markdown sono pronti in /tmp/claude-0/s/006553459578/scratchpad/tools/musica-brani/:
- tables.py
- extra_tables.py
- build_report.py (verifica che ogni URL sia nel registro dei download con HTTP 200)

Le copie di tables.py ed extra_tables.py sono anche in /home/user/Our-Last-Journey/docs/gate0/evidence/musica-brani/metodo/. Un agente o un umano autorizzato può rigenerare REPORT.md da questi script.
- Freesound: serve un account per scaricare. Nessun tentativo di login (regola), quindi non usato.
- Host bloccati: non usati (github, raw.githubusercontent, kenney.nl, pixabay, file di freemusicarchive, musical-artifacts, gutenberg).
- web.archive.org non risponde. Gli snapshot sono stati ottenuti solo dall'API archive.org/wayback/available, che ha risposto con HTTP 200. Gli URL wayback_url riportati sono quelli restituiti dall'API e non sono stati scaricati. Si trovano anche in dati/provenienza-pagine.json e dati/wayback.jsonl.
- Incompetech: le 5 pagine per ISRC restituiscono tutte la stessa pagina-modello renderizzata in JavaScript (sha256 39b817215b8f…). Come prova per brano ho usato pieces.json (ISRC, strumenti, descrizione) insieme alla FAQ per la licenza. Non esistono sorgenti lossless.
- SketchyLogic: i FLAC sono disponibili solo su richiesta. Il conflitto di licenza (CC-BY 3.0 sulla pagina, BY-NC-SA 3.0 nei tag ID3) non si può risolvere online.
- Matthew Pablo: il loop di Woodland Fantasy è disponibile solo su richiesta. La pagina servizi dell'autore oggi è restrittiva.
- Loop interni affidabili non trovati per D-boss (0,176), E-boss (0,286) e F-bat (0,334). Serve un montaggio manuale.
- Il primo candidato di loop per D-boss cadeva nell'intro quasi muta (estratto a -22,8 LUFS). L'ho ricalcolato con una ricerca vincolata tra 60 e 170 s, ma resta debole.
- Eric Matyas / Soundimage: licenza non standard (CC-BY 4.0 più un divieto aggiuntivo), quindi escluso. Ho verificato solo la licenza, senza scaricare audio.
- File grandi tenuti nello scratchpad e non nelle prove: zip Pablo da 201,6 MB, WAV, brani interi. I pack Junkala #2 e #4 non sono stati scaricati perché fuori dai tre ruoli richiesti.

## Da verificare da un umano

- Ascolto della famiglia A: estratti/A-bat.ogg, A-esp.ogg, A-boss.ogg (più A-esp-alt e A-boss-alt).
- È abbastanza orchestrale/sinfonica e con sapore JRPG?
- I tre brani suonano come una famiglia?
- La qualità dei campioni e del mix è accettabile?
- Ogni brano è adatto al suo ruolo?
- Giunzioni dei loop in loop/*-giunzione.ogg (la giunzione è a 6,000 s, senza crossfade). Si sentono click, battiti saltati o frasi interrotte? In particolare A-bat (salto/p99 3,82) e A-boss (2,97).
- Confronto con il ripiego D: estratti/D-*.ogg e loop/D-*-giunzione.ogg. D è nettamente più sinfonica di A? Vale il montaggio dei loop interni?
- Originalità (somiglianze con musiche commerciali) di tutti i brani scelti, e in particolare:
- C-bat ("influenced by popular J-RPG's");
- Epic Boss Battle di Junkala ("inspired by God of War"): il WAV è solo nello scratchpad, nessun estratto.
- Licenza A: confermare la scelta di trattare i file OGA come CC0 e accreditare comunque Junkala, dato che su itch la stessa raccolta è dichiarata CC BY 4.0. Opzionale: chiedere conferma scritta all'autore.
- Licenza B: serve una conferma scritta di SketchyLogic, perché la pagina dice CC-BY 3.0 e i tag ID3 dicono BY-NC-SA 3.0. Senza conferma non si può usare.
- Licenza C: serve una conferma scritta di Matthew Pablo e una decisione esplicita sul vincolo BY-SA, che si estende a trailer e cutscene sincronizzate.
- Licenza D: chiedere la whitelist Content ID se il gioco verrà trasmesso in streaming, e usare il testo di credito esatto della FAQ.
- Tonalità: conferma a orecchio o con uno strumento di A-boss (Re/La modale, ambiguo) e di A-esp-alt (Fa maggiore o Re minore), prima di fissare il leitmotiv in Re minore.
- Qualità dopo la codifica Opus 96–128 kbps partendo da sorgenti lossy, e punti di loop sample-accurate in WebAudio.
- Riconoscibilità: Junkala e MacLeod sono librerie molto usate. Il committente deve accettare il rischio che i giocatori le riconoscano.
- Stato git: estratti/ e loop/ risultano già tracciati da un commit (edfe1f9) che non ho fatto io. dati/, licenze/, metodo/ e spettrogrammi/ sono non tracciati. Io non ho fatto commit.
