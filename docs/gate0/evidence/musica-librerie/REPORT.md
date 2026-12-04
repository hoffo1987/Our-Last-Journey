# Ricognizione Gate 0 — musica-librerie

**Esito:** fattibile con riserve

> Rapporto generato da `tools/gate0/report_from_json.py` a partire dal risultato strutturato dell'agente di ricognizione. Le prove citate (HTML delle licenze, misure, render, contact sheet) sono in questa cartella; `SHA256SUMS`, dove presente, ne fissa l'integrità.

## Raccomandazione

LIBRERIA PRINCIPALE: MuseScore General HQ v0.2.1 (S. Christian Collins su Fluid R3 Mono/Fluid R3; MIT, parti PD/CC0), installata con apt (musescore-general-soundfont-lossless 0.2.1-1 → /usr/share/sounds/sf2/MuseScore_General_Full.sf2, sha256 59287cbb…710a8f) e resa con fluidsynth 2.3.4. Motivi: (1) licenza in whitelist e documentata da tre fonti (copyright Ubuntu, License.md ufficiale su ftp.osuosl.org, chunk INFO dell'SF2); (2) è l'unica opzione con licenza accettata che copre TUTTI gli strumenti, coro aah/ooh e chitarra compresi; (3) i suoi archi d'insieme sono già VSCO 2.1.1 CE (CC0); (4) renderer standard, audio deterministico (due render bit-identici a parte l'header WAV), stem Fase1+Fase2 = mix con residuo WAV −102 dB; misure pulite: −18,0 LUFS, TP −2,9 dBTP, 0 campioni a fondo scala, flat factor 0, nessun silenzio anomalo, swell sez. C − sez. A = +13,3 LU. INTEGRAZIONI: Salamander Grand Piano V3 (A. Holm, CC-BY 3.0, attribuzione obbligatoria) per le variazioni al pianoforte, via mini-campionatore SFZ (dimostrato); VSCO 2 CE (Versilian, CC0) opzionale per arpa/ottoni/timpani/legni SOLO se l'A/B musescoregeneralhq_full.ogg vs vsco2hybrid_full.ogg lo preferisce (pipeline ibrida dimostrata). PIPELINE: MIDI (una traccia per strumento, programmi GM, CC11/CC7/CC91) → fluidsynth -n -i -q -a file -F out.wav -T wav -O float -r 44100 -g 0.5 -R 1 -C 0 -o synth.polyphony=256 (un MIDI per gruppo di stem) → stem Fase 1 (arpa+archi+violoncello+legni) e Fase 2 (coro+ottoni+timpani) con stessa durata e stesso guadagno calcolato sul mix → −18 LUFS / TP ≤ −1 dBTP → OGG Vorbis q5 (~1 MB/min per stem) → nel browser due AudioBufferSourceNode avviati con lo stesso 'when' + GainNode sulla Fase 2. sfizz NON installabile (né apt noble, né pip, né npm; GitHub bloccato): sostituito da un mini-campionatore numpy (XRNI+SFZ, Catmull-Rom, inviluppi, CC7/11, IR di riverbero sintetica), dimostrato su arpa, archi, flauto, corni, tromba, tromboni, timpani VSCO e sul pianoforte Salamander. Crediti: notice MIT (MuseScore General/Fluid R3), CC-BY 3.0 (Salamander), cortesia CC0 (VSCO). ESCLUSE: Sonatina (CC Sampling Plus 1.0: ritirata da CC, non in whitelist, copia letterale solo non commerciale, esclusi gli usi pubblicitari e promozionali tranne la promozione del derivato stesso, quindi trailer a rischio; il mirror SF2 su archive.org la etichetta CC-BY 3.0 in modo incoerente e lo zip non contiene licenza); Virtual Playing Orchestra (licenze miste Sampling+/CC-BY-SA/Philharmonia, conflitto tra sito ed etichetta archive.org); GeneralUser GS (licenza custom, l'autore non è certo dell'origine di tutti i campioni); TimGM6mb (GPL-2 su arte, segnalata, non resa). RISCHIO PRINCIPALE: il coro della Fase 2 di Malakor è disponibile in whitelist solo a livello GM (Fluid R3 Mono), e con le SoundFont il crescendo cambia il volume, non il timbro. NOTA PROCESSO: la policy dei subagenti ha bloccato la scrittura di REPORT.md (vedi blocked_or_failed). Tutte le prove (11 MB, nessun file > 2 MB) sono in /home/user/Our-Last-Journey/docs/gate0/evidence/musica-librerie/: licenze/ (16 file), render/ (12 OGG), spettrogrammi/ (13 PNG incluso contact_sheet_mix_completi_4_librerie.png), midi/ (gate0_test_16bars.mid originale: re minore, Dm–B♭–F–C ×4, 72 BPM, arpa in figura 'giù-su' non tipo Prelude, flauto batt. 5–12, swell coro+ottoni+timpani batt. 13–16; gate0_rollcall.mid), script/ (15 script), misure/ (JSON, fetchlog.tsv, wayback.json), SHA256SUMS.

## Candidati

| Candidato | Autore | Licenza | Esito |
|---|---|---|---|
| MuseScore General HQ v0.2.1 (SF2, MuseScore_General_Full.sf2) | S. Christian Collins su Fluid R3 Mono (M. Cowgill) / Fluid R3 (F. Wen); archi d'insieme VSCO 2.1.1 CE; piano Splendid Grand (AKAI, PD) | MIT (parti PD e CC0) | RACCOMANDATA come libreria principale |
| VSCO 2 Community Edition 2.1 (XRNI/FLAC, mirror ufficiale Versilian) | Versilian Studios (Sam Gossner e altri) | CC0 | INTEGRAZIONE opzionale (decisione dopo l'A/B) |
| Salamander Grand Piano V3 (OGG Vorbis + SFZ) | Alexander Holm | CC-BY 3.0 | INTEGRAZIONE per il pianoforte |
| FluidR3_GM (SF2) | Frank Wen e collaboratori | MIT | Alternativa MIT / solo confronto |
| GeneralUser GS 2.0.2 (SF2) | S. Christian Collins | Custom 'GeneralUser GS License v2.0' (non in whitelist) | ESCLUSA (licenza ambigua), resa solo per confronto |
| Sonatina Symphonic Orchestra (conversione SF2 su archive.org) | Mattias Westlund (originale); conversione di terzi | CC Sampling Plus 1.0 (originale); etichetta incoerente CC-BY 3.0 sul mirror | ESCLUSA (licenza non in whitelist) |
| Virtual Playing Orchestra 3.3 (SFZ + WAV) | Paul Battersby (da Sonatina, No Budget Orchestra, VSCO 2 CE, Univ. Iowa, Philharmonia, M. Westlund) | Mista: CC Sampling Plus 1.0, CC-BY-SA 3.0, CC-BY-SA 4.0, CC0, 'senza restrizioni' (Iowa); condizioni aggiuntive dell'autore; item archive.org etichettato CC-BY-SA 4.0 | ESCLUSA (licenza ambigua/mista) |
| TimGM6mb (SF2) | Tim Brechbill (2004), David Bolton (2010) | GPL-2 (arte solo-GPL) | ESCLUSA / SEGNALATA (GPL su arte, qualità attesa bassa) |

### MuseScore General HQ v0.2.1 (SF2, MuseScore_General_Full.sf2)

- **Pagina:** https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/
- **File:** apt: musescore-general-soundfont-lossless 0.2.1-1 (Ubuntu noble universe), /usr/share/sounds/sf2/MuseScore_General_Full.sf2 sha256 59287cbb0f424ec76d1bc269eee40dfe0b02252588d72eb016b5d2382e710a8f; licenza ufficiale https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General_License.md
- **Licenza:** MIT (parti PD e CC0)
- **Prova di licenza:** evidence/musica-librerie/licenze/changelogs.ubuntu.com_musescore-general-soundfont_0.2.1-1_copyright.txt sha256 603b91acf25258605fefcef0132f3c5057edb445f4eabd3440bb8195efe807d4 (da https://changelogs.ubuntu.com/changelogs/pool/universe/m/musescore-general-soundfont/musescore-general-soundfont_0.2.1-1/copyright, HTTP 200, 2026-12-04T02:02:16Z); licenze/ftp.osuosl.org_MuseScore_General_License.md sha256 5ad8d737e13c7f01f5b9674872a82a92b4ba253603e8ed14b9db12293550b4b9; licenze/ftp.osuosl.org_MuseScore_General_Sample_Sources.csv sha256 cbec757614fa47d2ba71a2f1276bf010918261d94987cfb678352e9755e9bdd4; licenze/ftp.osuosl.org_MuseScore_General_index.html sha256 7e8b9d866f7830ebb350552e03955cc59405fa1f6e18da07de9fea149f20b4f2; anche il chunk INFO/ICMT dell'SF2 dichiara 'MIT, parts PD or CC0'
- **Wayback:** http://web.archive.org/web/20261122142014/https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General_License.md (restituito dall'API; indice: http://web.archive.org/web/20261202083451/https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/ ; changelog Ubuntu: null)
- **Misure:** Render full: grezzo −18,9 LUFS / TP −3,6 dBTP; OGG −18,0 LUFS / TP −2,9 dBTP, LRA 13,8 LU, 0 campioni ≥0,999, flat factor 0, nessun silenzio interno; sezioni A/B/C −26,7/−22,8/−13,4 LUFS (swell +13,3 LU); null test fase1+fase2 vs full: WAV −102,1 dB, OGG −23,7 dB (pari all'SNR di una singola codifica Vorbis, 25,4 dB, lag 0); audio deterministico tra render; .deb 362 MB, SF2 489,5 MB. OGG: full 856 kB, phase1 833 kB, phase2 247 kB, rollcall 653 kB.
- **Esito:** RACCOMANDATA come libreria principale
- **Note:** Copre tutti gli strumenti richiesti (coro GM 52/53, chitarra GM 24/25, violoncello GM 42). In gran parte mono (derivata da Fluid R3 Mono). Il banco 'Expr.' 17 (dinamica via controller) non è testato. Obbligo MIT: includere le notice nei crediti.

### VSCO 2 Community Edition 2.1 (XRNI/FLAC, mirror ufficiale Versilian)

- **Pagina:** https://versilian-studios.com/vsco-community/
- **File:** https://s3.amazonaws.com/VersilianStudios/VSCO-2.1-XRNI-20170216.zip (sha256 d02d87b0804194fcb43c8f56cf01a4ef938d4487ffc5e545500bbfe3d20b828f, 776.751.985 B)
- **Licenza:** CC0
- **Prova di licenza:** evidence/musica-librerie/licenze/versilian-studios.com_vsco-community.html sha256 65ae978e5f15f89d1b68e96bf0423c12f2305265cd06bacf190ab912fc28a5ed (HTTP 200, 2026-12-04T01:58:18Z): 'Licensed under CC0 (Creative Commons Zero) you can do whatever you want with these samples'
- **Wayback:** http://web.archive.org/web/20261202223734/https://versilian-studios.com/vsco-community/ (zip: http://web.archive.org/web/20250602140344/https://s3.amazonaws.com/VersilianStudios/VSCO-2.1-XRNI-20170216.zip)
- **Misure:** Ibrido (VSCO tramite mini-campionatore + coro MuseScore General): grezzo −17,8 LUFS / TP 0,0 dBTP (max 0,9978 in float, nessun campione ≥0,999); OGG −18,8 LUFS / TP −1,1 dBTP (guadagno limitato dal TP), LRA 16,4 LU; sezioni −29,7/−23,1/−14,4 (swell +15,3 LU); null test WAV esatto, OGG −25,1 dB; campionatore: 0 note fuori estensione, 0 troncate, trasposizione max ±2 st (timpani ±6 st: solo 5 altezze Fa#2–Fa#3). Calibrazione rispetto a MSG a secco (dB): arpa −1,5, archi −9,1, violoncelli −9,3, flauto +0,1, corni −4,4, tromba −10,4, tromboni +5,9, timpani +3,2. Zip 777 MB (67 strumenti, 790 MB estratti; 11 usati = 166 MB).
- **Esito:** INTEGRAZIONE opzionale (decisione dopo l'A/B)
- **Note:** Manca: coro, chitarra, violoncello solo (solo sezione), pianoforte a coda (solo verticale). Il 'Direct download' SFZ punta a GitHub (bloccato): usato il mirror XRNI ufficiale su S3. Richiede il mini-campionatore (niente legato né campioni di rilascio).

### Salamander Grand Piano V3 (OGG Vorbis + SFZ)

- **Pagina:** https://archive.org/details/SalamanderGrandPianoV3
- **File:** https://archive.org/download/SalamanderGrandPianoV3/SalamanderGrandPianoV3_OggVorbis.tar.bz2 (sha256 a55d06f027f52cc45585c402c0318dfe1dbae8e93faa05523aba09d7629364fd, 78.010.482 B)
- **Licenza:** CC-BY 3.0
- **Prova di licenza:** evidence/musica-librerie/licenze/archive.org_details_SalamanderGrandPianoV3.html sha256 dd1e165910511293a306304f11b804b02684fe6d258ee53c4e9a23556baad7e4 (HTTP 200, 2026-12-04T02:04:05Z); licenze/SalamanderGrandPianoV3_README_dal_tar.txt sha256 04ddba91bcafcb4c53dee7b004479f79af47bb92574f06bbe741b00c3ca64e0e ('Licence: CC-by http://creativecommons.org/licenses/by/3.0/')
- **Wayback:** null (API)
- **Misure:** Variazione al pianoforte (batt. 5–12, 29,7 s) via mini-campionatore SFZ: grezzo −22,8 LUFS / TP −7,0; OGG −18,0 LUFS / TP −2,3 dBTP, LRA 3,7, 0 clipping, nessun silenzio interno; 484 zone attack lette, 157 regioni di rilascio + amp_veltrack/pedale ignorati; 83 note, trasposizione max 1 st; 641 OGG, 16 livelli di velocity, Yamaha C5.
- **Esito:** INTEGRAZIONE per il pianoforte
- **Note:** Attribuzione obbligatoria. Campioni a 48 kHz ricampionati a 44,1 kHz nel render.

### FluidR3_GM (SF2)

- **Pagina:** https://changelogs.ubuntu.com/changelogs/pool/universe/f/fluid-soundfont/fluid-soundfont_3.1-5.3/copyright
- **File:** apt: fluid-soundfont-gm 3.1-5.3, /usr/share/sounds/sf2/FluidR3_GM.sf2 sha256 74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0
- **Licenza:** MIT
- **Prova di licenza:** evidence/musica-librerie/licenze/changelogs.ubuntu.com_fluid-soundfont_3.1-5.3_copyright.txt sha256 f2f5e6358fc7c1fe62aafc6c8229c4c5898e5afb0d4ce1322b15362a8cbd600e (HTTP 200, 2026-12-04T02:02:15Z); chunk INFO/ICMT dell'SF2: 'Licensed under the MIT License.'
- **Wayback:** null (API)
- **Misure:** OGG full −18,0 LUFS / TP −2,8 dBTP (grezzo −19,1 / −3,7), LRA 15,0, 0 clipping, nessun silenzio interno; sezioni −28,0/−22,3/−13,8 (+14,2 LU); null test WAV −85,2 dB, OGG −23,2 dB; .deb 129,5 MB, SF2 148,4 MB.
- **Esito:** Alternativa MIT / solo confronto
- **Note:** Copertura GM completa, stereo originale; MuseScore General ne condivide gran parte dei campioni (versione mono).

### GeneralUser GS 2.0.2 (SF2)

- **Pagina:** https://archive.org/details/general-user-gs-v-2.0.2-doc-r-4
- **File:** https://archive.org/download/general-user-gs-v-2.0.2-doc-r-4/GeneralUser_GS_v2.0.2--doc_r4.zip (sha256 a1b17a4362558e91777bea878a1945419ae680b9e59a5ac0d1fd300bce4bdc2a)
- **Licenza:** Custom 'GeneralUser GS License v2.0' (non in whitelist)
- **Prova di licenza:** evidence/musica-librerie/licenze/GeneralUser-GS_2.0.2_LICENSE.txt_dallo_zip.txt sha256 3527d841173c7a9efe8e148c928e11ca952ecbde43067f163f43ccccf715da2b; licenze/archive.org_details_general-user-gs-v-2.0.2-doc-r-4.html sha256 3b9780baf391e3d4714e525717a5c5f540816bb17414e337abcab9ab5f9eb19e (HTTP 200, 2026-12-04T02:04:08Z). Testo: 'I cannot be 100% sure where all of the samples originated'.
- **Wayback:** pagina autore: http://web.archive.org/web/20261203154413/https://schristiancollins.com/generaluser.php ; mirror archive.org: null
- **Misure:** OGG full −18,0 LUFS / TP −1,7 (grezzo −22,2 / −6,1), LRA 10,5, 0 clipping; sezioni −23,8/−19,6/−15,1 (swell solo +8,7 LU); null test WAV −82,6 dB, OGG −25,4 dB; zip 62,6 MB, SF2 32,3 MB.
- **Esito:** ESCLUSA (licenza ambigua), resa solo per confronto
- **Note:** La pagina dell'autore (https://www.schristiancollins.com/generaluser.php, HTTP 200) è un'app JS senza testo. Evitato l'altro item archive.org 'general-user-gs' perché contiene una modifica di terzi e 'no license'.

### Sonatina Symphonic Orchestra (conversione SF2 su archive.org)

- **Pagina:** https://archive.org/details/SonatinaSymphonicOrchestraSF2
- **File:** https://archive.org/download/SonatinaSymphonicOrchestraSF2/Sonatina%20Symphonic%20Orchestra%20SF2.zip (sha256 34b9cb60bebe1007cea45ee79182e5c3b424182c8928a5905452b92762a48c1f, 512 MB, 57 SF2)
- **Licenza:** CC Sampling Plus 1.0 (originale); etichetta incoerente CC-BY 3.0 sul mirror
- **Prova di licenza:** licenze/creativecommons.org_sampling-plus-1.0_legalcode.html sha256 33d5ed187b694b78799261f859c110d66411e8bb887d7f92b2a1de34487de99a; licenze/creativecommons.org_sampling-plus-1.0_deed.html sha256 bf02e397821b2dfebd89906bef2d1eed89312d42b8c624810a94dfb6ec782894 (licenza ritirata nel 2011); licenze/archive.org_details_SonatinaSymphonicOrchestraSF2.html sha256 b9163ec3f7e1e87c51d52c8c69d9af1b57062165d0df40316566e12cf9a54056; licenze/virtualplaying.com_virtual-playing-orchestra.html sha256 b7e8ff43c130dcfb751f4c325961e75f4202a12d1e91c27978ea8ec58ebc4ee5 (dichiara Sampling Plus 1.0 per Sonatina). Lo zip non contiene file di licenza; gli SF2 non hanno INAM/ICOP/ICMT.
- **Wayback:** legalcode: http://web.archive.org/web/20260927050554/https://creativecommons.org/licenses/sampling+/1.0/legalcode ; deed: http://web.archive.org/web/20261128201620/https://creativecommons.org/licenses/sampling+/1.0/ ; item: null
- **Misure:** Non resa (esclusa per licenza). Contenuto verificato: 57 SF2, inclusi Chorus Female/Male/Mixed, Cello Solo, Concert Harp, Timpani.
- **Esito:** ESCLUSA (licenza non in whitelist)
- **Note:** Unica fonte libera trovata con coro e violoncello solo veri. Clausola che esclude gli usi pubblicitari/promozionali; copia letterale solo non commerciale. Il sito originale risponde HTTP 204.

### Virtual Playing Orchestra 3.3 (SFZ + WAV)

- **Pagina:** https://virtualplaying.com/virtual-playing-orchestra/
- **Licenza:** Mista: CC Sampling Plus 1.0, CC-BY-SA 3.0, CC-BY-SA 4.0, CC0, 'senza restrizioni' (Iowa); condizioni aggiuntive dell'autore; item archive.org etichettato CC-BY-SA 4.0
- **Prova di licenza:** licenze/virtualplaying.com_virtual-playing-orchestra.html sha256 b7e8ff43c130dcfb751f4c325961e75f4202a12d1e91c27978ea8ec58ebc4ee5 (HTTP 200, 2026-12-04T01:58:56Z); licenze/archive.org_details_virtual-playing-orchestra-3-2-wave-files.html sha256 555f970ecea55bd9e88459a369bf066e8065a9cb3266b922b68f447b3a2b362d
- **Wayback:** http://web.archive.org/web/20261010141414/https://virtualplaying.com/virtual-playing-orchestra/
- **Misure:** Non scaricata né resa (WAV 603 MB su OneDrive, 616 MB su archive.org).
- **Esito:** ESCLUSA (licenza ambigua/mista)
- **Note:** Servirebbe una verifica della provenienza strumento per strumento. Richiede un lettore SFZ (sfizz non disponibile).

### TimGM6mb (SF2)

- **Pagina:** (nessuna pagina web scaricata; file copyright locale del pacchetto apt timgm6mb-soundfont 1.3-5)
- **Licenza:** GPL-2 (arte solo-GPL)
- **Prova di licenza:** licenze/debian-locale_timgm6mb-soundfont_copyright.txt sha256 6ef01652619cf29b289a9403cd2ab59550fa3e2c30844c67292eea5421f993e9 (copia di /usr/share/doc/timgm6mb-soundfont/copyright)
- **Misure:** Non resa. 5,97 MB per l'intero set GM.
- **Esito:** ESCLUSA / SEGNALATA (GPL su arte, qualità attesa bassa)
- **Note:** Effetti della GPL sui render non chiari.

## Lacune di copertura

- Coro aah/ooh: in whitelist solo il preset GM di MuseScore General/FluidR3 (campioni Fluid R3). VSCO 2 CE non ha coro. L'unico coro campionato vero trovato (Sonatina) è escluso per licenza. È il punto debole per la Fase 2 di Malakor.
- Violoncello solo: solo preset GM 42 (Fluid R3 Mono). VSCO 2 CE ha solo la sezione; Sonatina (esclusa) ha Cello Solo.
- Chitarra acustica (variazione del falò): solo preset GM 24/25 di MuseScore General/FluidR3. Assente in VSCO, Salamander e Sonatina.
- Timpani VSCO: solo 5 altezze (Fa#2–Fa#3). Re2 e Do2 richiedono trasposizioni di −4/−6 semitoni.
- Pianoforte a coda VSCO: solo verticale. Coperto da Salamander (CC-BY 3.0) o dallo Splendid Grand (PD) di MuseScore General.
- Crescendo espressivo: con le SoundFont GM il CC11 cambia il volume, non il timbro. Il banco Expr. 17 di MuseScore General non è testato.
- Non testati: loop senza cuciture, riproduzione degli stem nel browser (Web Audio), compatibilità Ogg Vorbis su Safari/iOS.
- Mini-campionatore senza legato, campioni di rilascio, pedale, amp_veltrack e modulazioni XRNI: è una prova di fattibilità, non uno strumento di produzione.

## Bloccato o fallito

- REPORT.md NON scritto: lo strumento Write ha rifiutato /home/user/Our-Last-Journey/docs/gate0/evidence/musica-librerie/REPORT.md con 'Subagents should return findings as text, not write report files'. Non ho aggirato il blocco. Il contenuto del rapporto è in questo output strutturato; le prove sono già nella cartella evidence (11 MB, 68 file, SHA256SUMS). Il rapporto va salvato dall'orchestratore o dal produttore.
- github.com bloccato: release SFZ ufficiali di VSCO 2 CE, VCSL (CC0), repository GeneralUser GS, No Budget Orchestra, sorgenti sfizz. Ripiego: mirror XRNI ufficiale Versilian su s3.amazonaws.com e mirror archive.org.
- sfizz non installabile: nessun pacchetto apt su Ubuntu noble, pip 'No matching distribution found for sfizz', ricerca nel registro npm senza risultati (https://registry.npmjs.org/-/v1/search?text=sfizz&size=10). Sostituito da un mini-campionatore numpy.
- Sito originale di Sonatina (host sso.mattiaswestlund.net): HTTP 204 senza contenuto. Licenza Sampling+ ricavata dalla pagina VPO e dalla legal code CC.
- Pagina GeneralUser GS dell'autore: HTTP 200 ma app JavaScript senza testo. Licenza letta dal LICENSE.txt nello zip e dal chunk INFO dell'SF2.
- WAV di VPO: il link ufficiale reindirizza a OneDrive (1drv.ms), non tentato. Mirror archive.org (616 MB) non scaricato perché la licenza era già esclusa.
- API Wayback: null per tutti gli item archive.org/details e per le pagine changelogs.ubuntu.com. web.archive.org non raggiungibile, quindi nessuno snapshot aperto.
- Mirror RAR di terzi 'vsco-2-ce-sfz' (1,5 GB, senza licenza nei metadati) non scaricato: usato il mirror ufficiale.
- Freesound non usato (account/chiave API richiesti; nessun tentativo di login).
- Artefatto di misura: showspectrumpic con start/stop disegna una riga spuria a ~1,6–1,8 kHz (verificato con rumore rosa). Gli spettrogrammi consegnati sono rigenerati senza quelle opzioni.
- Pacchetti .deb installati con apt: nessun URL file scaricato con curl; identificati da nome/versione e sha256 dell'SF2.

## Da verificare da un umano

- render/musescoregeneralhq_full.ogg (libreria raccomandata): arpa credibile o 'carillon'? Loop udibili nel pad d'archi? Flauto 13,3–40 s. Swell 40–53 s: coro+ottoni+timpani orchestrali o 'a fader'? Timpano a 40,0 s e rullo/colpo 50–52,5 s. Accordo finale di Do come punto di loop.
- render/vsco2hybrid_full.ogg in A/B con il precedente (stesso MIDI): realismo di arpa, archi e ottoni VSCO; timpani a 40,0 s (−4 st) e 50–52,5 s (−6 st): suono 'rallentato'? Il coro MSG si fonde? Riverbero sintetico accettabile? Click a fine nota? Decidere quali strumenti passare a VSCO.
- render/*_phase1.ogg + *_phase2.ogg (MSG e VSCO): riprodurli in sincronia e confrontarli col rispettivo _full (devono suonare identici: in OGG il residuo di forma d'onda è −24 dB, dovuto al codec). Fase 1 da sola regge? Ingresso della Fase 2 a 40 s d'impatto?
- render/musescoregeneralhq_rollcall.ogg, timbri isolati ogni 3,33 s: 0 arpa, 3,3 pianoforte, 6,7 archi, 10,0 violoncello, 13,3 violino, 16,7 flauto, 20,0 oboe, 23,3 clarinetto, 26,7 coro aah, 30,0 voci ooh, 33,3 corni, 36,7 tromba, 40,0 tromboni, 43,3 timpani, 46,7 chitarra nylon. Decisivi: coro, violoncello solo, chitarra.
- render/salamander_piano_variazione.ogg: realismo, risposta alla velocity (amp_veltrack ignorato), assenza di rumori di martelletto/pedale.
- render/fluidr3gm_full.ogg e fluidr3gm_rollcall.ogg: l'alternativa MIT è migliore in qualche strumento?
- render/generalusergs_full.ogg e generalusergs_rollcall.ogg: solo confronto. Se nettamente superiore, serve una revisione legale.
- Giudizio complessivo: la qualità GM è 'accettabile per un gioco web' HD-2D? E il coro GM è accettabile per la Fase 2 di Malakor?
- Revisione legale (facoltativa): conferma che le notice MIT nei crediti bastano per i render; conferma dell'esclusione di Sonatina e VPO.
