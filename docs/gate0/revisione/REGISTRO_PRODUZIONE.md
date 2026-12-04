# Gate 0 — Registro di revisione della produzione

> 4 dicembre 2026. Risposta della produzione ai 73 rilievi della critica (`../critica/CRITICA.md`), secondo il brief (`BRIEF_REVISIONE.md`). Stati: **risolto** (dove), **parziale** (che cosa resta e perché), **respinto** (con la motivazione), **non di competenza** (lo tratta il registro della narrativa, `REGISTRO_NARRATIVA.md`; dove la produzione ha comunque una parte, la nota dice quale). Per i rilievi che toccano più autori, lo stato riguarda la parte della produzione; lo stato complessivo dei rilievi condivisi è nella sezione apposita. **Seconda passata** (stesso giorno, dopo la verifica avversariale della revisione 4): le righe che cambia sono riscritte qui sotto, e i rilievi nuovi della verifica hanno una sezione propria.

## Rilievi

| Id | Gravità | Stato | Dove | Nota |
|---|---|---|---|---|
| prod-1 | blocker | parziale | `tools/gate0/beats.py`; TARGET §0, T1, T4, T7, §8; DECISIONI D-10, D-32; REVISIONE_CLIENTE §2; blocco generato del one-pager | Fonte di verità risolta alla prima passata. Seconda passata: lo strumento controlla che combattimento e puzzle stiano ai centri di C8, C9 e T4 (E1 a tempo di parete, decisione su F1 compresa) e che ogni cambio di luogo abbia un tempo di cammino; T7 mette il cammino fra i vincoli del Gate 2 (≤ 8 s fra ambienti contigui); il «tentativo in più» è una sola sconfitta, e una sconfitta in E3 è dichiarata fuori dal vincolo ma entra nello scenario prudente; tetto efficace tracciato nella curva. Resta parziale: il margine è di 15 s, non dei 60 chiesti. Un controllo bloccante a 60 s sarebbe un vincolo nuovo sopra D-32, che il brief rende vincolante, e i 60 s si ricavano solo togliendo una scena o con una leva del cliente: la scelta gli è chiesta ora, con il mio parere, e la regola di D-10 decide al Gate 2b se non firma |
| prod-2 | major | risolto | PERSISTENZA §2–3; TARGET T6, C10, N2; DECISIONI D-26 | Salvataggio all'ingresso di ogni scena, punto di ripresa all'inizio di ogni incontro e fase, «Riprova» che annulla gli incastoni del tentativo perso. T6 ≤ 10 s come nel brief, al posto dei 90 s della critica |
| prod-3 | major | risolto | TARGET M1, M6, M10; DECISIONI D-18 | M6 sul rinvio (≤ +5 punti); M10 in TEL e PT (media 2–5, non tutti agli estremi); M1 al 70–85 % |
| prod-4 | major | risolto | TARGET M3, M4, M5, §0; ONE_PAGER «Piano» | M3 e M4 riscritti come nel brief; M5 con rubrica scritta prima e due valutatori; tester fissati a 5; prima lettura della tesi al Gate 2b con 3 tester |
| prod-5 | major | risolto | TARGET §0, C3, C11, C12, C15 | C11 come ablazione nella forma del brief (≤ 50 %, ≤ 30 %, rapporto ≤ 2) invece dei «−25 punti» della critica; configurazioni di riferimento; congelamento delle politiche con sha256 e commit al Gate 1b; C12 rinominato, con la politica media; C15 in PT |
| prod-6 | major | risolto | `docs/gate0/interfaccia.json`; `tools/gate0/beats.py` (stima della riga 4); TARGET N3; REVISIONE_CLIENTE §2; ONE_PAGER «Perimetro», «Rischi» | Seconda passata: la riga 4 è definita (tutto il testo d'interfaccia della build di gioco, Lessico, kit e Nozioni compresi) e contata a ogni esecuzione da un inventario e dalle tabelle della narrativa; la telemetria della build di playtest sta fuori. Oggi la stima supera 400: il cliente sceglie entro il Gate 3 fra un tetto a 600 (mio parere) e gli effetti a sole icone con definizioni più corte |
| prod-7 | major | risolto | `tools/gate0/beats.py` (tabella insegna → verifica; tetto di voci per beat); ONE_PAGER «Pilastri», «Struttura»; PIANO_1B 1b-03 | Seconda passata: il pilastro dice ciò che i dati rispettano (un'idea per tempo nel tutorial, al più 4 voci; al più 2 in un beat che verifica; al più 3 altrove) e lo strumento lo controlla su ogni beat; la Cadenza è passata a E3 nel `beats.json` della narrativa; nel tempo 3 di E1 Kaelen non ha comandi nuovi |
| prod-8 | major | risolto | DECISIONI D-07, D-21; TARGET §0, A5 | Mossa scriptata in una casella; Cadenze su un framework, ≤ 4 s; veglia senza effetto; due sole configurazioni; budget del pacchetto 5,5 giorni |
| prod-9 | major | risolto | DECISIONI D-13, D-22; TARGET P5; ONE_PAGER «Lista degli asset», «Rischi» | Fase 2 sullo sprite della Fase 1, timebox di 3 giorni con ripiego, P5 sul prototipo al Gate 2b, terzo stato visivo in lista |
| prod-10 | major | risolto | PERSISTENZA; TARGET P8, M11; DECISIONI D-25 | Due livelli, effetto di ogni comando, avviso che nomina le cancellazioni del browser, `persist()`, BOT su tre motori e quattro stati, M11. Restiamo su `localStorage` e non su IndexedDB (motivo in PERSISTENZA §5). Trovato un difetto del codice attuale: dopo A la riserva conserverebbe i testi (PERSISTENZA §8) |
| prod-11 | major | risolto | ONE_PAGER «Lista degli asset per entità», «Rischi principali» | Lista sul roster di D-23, circa 20–30 giorni; rischio dei derivati sotto la qualità LPC con mitigazione, verificatori esterni e ripiego; ritratti non necessari (D-20) |
| prod-12 | major | risolto | DECISIONI (tutte le righe, D-13); REVISIONE_CLIENTE §2 | Seconda passata: D-13 dice lo stato reale (tre derivati nel commit 414fd38, spinto sul remoto il 2026-12-04, prima della firma), chiede la firma subito e tiene privato il remoto fino ad allora; non ho interrogato il remoto sulla sua visibilità, e lo chiedo al cliente. Le 33 righe hanno due colonne distinte, costo di realizzazione e costo d'inversione dopo il gate |
| prod-13 | major | risolto | ONE_PAGER «Piano», «Inventario dei contenuti», «Piattaforme», «Accessibilità», «Telemetria» | Gate, consegne, criteri d'uscita, persone esterne e date proposte (da confermare); vertical slice che attraversa la tesi; mobile e touch dichiarati fuori |
| prod-14 | minor | risolto | `tools/gate0/beats.py`; `curva_intensita.svg` | Due curve, picchi e valli calcolati nel `<desc>`, controllo della valle ≤ 3 sul minimo. SVG rigenerato dal `beats.json` del 4 dicembre: la frase «tre picchi crescenti» non c'è più. I valori d'intensità sono della narrativa |
| prod-15 | minor | risolto | TARGET C13; DECISIONI D-19; PIANO_1B 1b-05, 1b-06, 1b-11, S12; ONE_PAGER «La tesi, giocata» | Regola unica: dall'Ombra alla caduta di Malakor l'ottava casella è buia in ogni stato; la Vampata e la tregua del Controcanto rendono leggibili le caselle 1–7; i test di 1b-05 e 1b-06 lo verificano |
| prod-16 | minor | risolto | TARGET T3, P3, P5, N4, N5, §9; ONE_PAGER «Rischi» | Evento T3; dispositivo R1; algoritmo WCAG 2.3.1 con vettori di prova; «bloccante» in cinque casi; lista chiusa con checklist e due revisori; rischi senza il cliente come verificatore; «Break» → Infranto; «HD-2D» solo negli Antecedenti noti |
| prod-17 | minor | risolto | DECISIONI D-30; TARGET T4 | Grey-box al Gate 2b; il disegno del puzzle è della narrativa |
| desi-1 | blocker | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-18 con la precisazione (scelta solo al ritrovamento, poi solo Vampata), M1, M2, M6 in TARGET; seconda passata: riga MDA e pilastro del one-pager, PIANO_1B 1b-04 e §4 punto 15, conferma chiesta al cliente |
| desi-2 | blocker | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-19; C13 e M9 in TARGET. Seconda passata: oscuramento dal primo turno delle Sordine, regola delle prime n, icona dell'Àncora e «casella tenuta» nella vista (C13, PIANO_1B 1b-07, 1b-20) |
| desi-3 | major | risolto | TARGET §0, C3, C4, C12; PIANO_1B S1, §4 punto 12 | Seconda passata: cieca e casuale seguono la ricetta (tranne C4); un solo stato d'ingresso per tutti i target SIM del boss: boss isolato, vita piena perché il party è rimesso in forze prima del confronto, 2 Tonici, Cadenze e calore a zero. La catena E1→E3 proposta dalla verifica resta solo per C6 e, come informazione, accanto a C3: misurare il boss dalla catena farebbe dipendere C3 dalla taratura di E2 ed E3 |
| desi-4 | major | risolto | TARGET C11 | Ablazione con le tre soglie della critica |
| desi-5 | major | non di competenza | REGISTRO_NARRATIVA | Kit degli eroi |
| desi-6 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-24 in DECISIONI |
| desi-7 | major | risolto | TARGET C6, C7, C14; `tools/gate0/beats.py` (regole nuove nel boss ≤ 3) | Seconda passata: C14 nel primo tentativo di E2, che non ha aiuti, entro i primi 9 turni del party. La Cadenza di NOVE non fusa è una scelta della narrativa (registro della narrativa) |
| desi-8 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-20; M8 e la banda della Fase 2 in C9. Seconda passata: annunci e tacche sulle sagome in C1 (b) e C13, PIANO_1B 1b-08, 1b-09; tregua di due turni confermata in 1b-11 |
| desi-9 | major | risolto | TARGET C1 | Cinque condizioni, con l'oracolo che confronta anteprima ed esecuzione a ogni input |
| desi-10 | major | non di competenza | REGISTRO_NARRATIVA | Regola anti-ripetizione di Malakor |
| desi-11 | major | risolto | TARGET T1, C9, C10; DECISIONI D-26; `tools/gate0/beats.py` | C9 4:00–5:30; ripresa dall'inizio della fase; Frammenti allo stato d'inizio scontro; il tentativo in più è dentro il vincolo calcolato |
| desi-12 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: M7 in TARGET |
| desi-13 | minor | non di competenza | REGISTRO_NARRATIVA | Curva del minimo e `<desc>` calcolati da `beats.py` (vedi prod-14); i valori d'intensità sono della narrativa |
| desi-14 | minor | risolto | TARGET C13; DECISIONI D-08, D-19; PIANO_1B 1b-05; ONE_PAGER «Rischi» | Seconda passata: la Vampata rischiara fino alla settima, l'ottava resta buia (stessa regola di prod-15). Il gesto del finale B è della narrativa (D-17) |
| gioc-1 | blocker | risolto | TARGET M3, M4; ONE_PAGER «Pilastri»; REVISIONE_CLIENTE §5 | Seconda passata: M3 conta le scelte A/B di tutti e, per chi sceglie C, la risposta a «quale avresti scelto?»; la parte (c) ha la clausola senza esito; M4 dice «con C disponibile». Non adottato il tetto di 2 su 5 per «sì, il terzo» (direttiva), girato al cliente. La riga sulla città nella scelta è della narrativa, che l'ha scritta |
| gioc-2 | blocker | non di competenza | REGISTRO_NARRATIVA | Premessa e stato di conoscenza |
| gioc-3 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-24 |
| gioc-4 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-24 |
| gioc-5 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-19, C13. Seconda passata: in E2 ed E3 la stessa regola dell'Ombra («leggibili le prime n») e l'icona dell'Àncora sulle caselle tenute (C13, PIANO_1B 1b-07) |
| gioc-6 | major | risolto | PERSISTENZA §1, §2, §4, §4.1; DECISIONI D-25; `interfaccia.json` | Seconda passata: preavviso alla Brace in II.05 per tutti, con la battuta di Lyra; «La scelta chiude la partita.» sotto le opzioni; «Rivedi il finale» dall'archivio, che non scrive nessuna chiave; avviso di A con «e i finali già conclusi» |
| gioc-7 | major | risolto | PERSISTENZA §1–2 | Archivio dei finali conclusi separato dalla partita: «Nuova partita» non tocca il Cantario di B |
| gioc-8 | major | risolto | TARGET M4; DECISIONI D-23 | M4 ad almeno 2 su 5 e «sanno dire che cosa serviva»; Corista obbligatorio. I segnali d'accesso (icona a campana, avvisi di NOVE, ritorno indietro) sono della narrativa |
| gioc-9 | major | non di competenza | REGISTRO_NARRATIVA | Rivelazione NOVE/Neve |
| gioc-10 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-27; seconda passata: l'identificativo interno «Eco» diventa `canone` (PIANO_1B 1b-16, 1b-21), e «Canone» resta un nome dei soli documenti |
| gioc-11 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-30, grey-box per T4 |
| gioc-12 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-23; curva del minimo in `beats.py` |
| gioc-13 | minor | non di competenza | REGISTRO_NARRATIVA | Brace del falò |
| gioc-14 | minor | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: la promessa dell'Eclissi è scritta alla lettera nel one-pager (D-20) |
| gioc-15 | minor | non di competenza | REGISTRO_NARRATIVA | Battuta dei minuti |
| orig-1 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-28 |
| orig-2 | major | parziale | README; ONE_PAGER «Lista degli asset»; DECISIONI D-07, D-21, D-28 | «HD-2D» e «Materia» tolti come descrittori da README, one-pager e decisioni. **Correzione della prima passata:** non è vero che in `src/` «HD-2D» non compare: la riga 1 di `src/render/index.js` dice «Renderer del diorama HD-2D». La cartella è in lavorazione per la fase 2a e non la tocco: il commento si corregge alla chiusura della fase 2a. Seconda passata: la venatura del Frammento è nella lista degli asset anche sulla spola di Lyra e sulla piastra di NOVE, come in NARRATIVA §6.2 |
| orig-3 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: PERSISTENZA §4 (cancellazione nella scena, antecedenti dichiarati) |
| orig-4 | major | non di competenza | REGISTRO_NARRATIVA | Regola del Residuo |
| orig-5 | major | risolto | `tools/gate0/beats.py`; TARGET T1, T2, N3 | Tabella dei minuti generata; i vincoli di D-32 sostituiscono i ~20 / ~25 / ~30 della critica |
| orig-6 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-23, D-30 |
| orig-7 | major | non di competenza | REGISTRO_NARRATIVA | Nome di Neve |
| orig-8 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-20 |
| orig-9 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-19, C13. Seconda passata: la promessa «l'ottava non si illumina mai» è vera alla lettera in C13 e in PIANO_1B 1b-05, 1b-06, 1b-11 |
| orig-10 | major | risolto | TARGET §0, T5, C8; DECISIONI D-10 | «Incontro» definito; E1 esentato dai target degli incontri normali, con banda propria; D-10 non scende mai sotto i quattro incontri di T5 |
| orig-11 | major | non di competenza | REGISTRO_NARRATIVA | Curva del minimo in `beats.py` (vedi prod-14) |
| orig-12 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-31; Brenn mercante nel one-pager |
| orig-13 | major | non di competenza | REGISTRO_NARRATIVA | Cronologia di Malakor |
| orig-14 | major | non di competenza | REGISTRO_NARRATIVA | Battuta dei minuti |
| orig-15 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-17 |
| orig-16 | major | non di competenza | REGISTRO_NARRATIVA | Fonti |
| orig-17 | major | non di competenza | REGISTRO_NARRATIVA | Fonti |
| orig-18 | major | non di competenza | REGISTRO_NARRATIVA | Fonti |
| orig-19 | major | non di competenza | REGISTRO_NARRATIVA | Fonti |
| orig-20 | major | respinto | REVISIONE_CLIENTE §5; DECISIONI D-29; ONE_PAGER «Rischi» | Il titolo è un vincolo della direttiva e resta. Alternative e parere al cliente (*L'Elegia dell'Ottavo Cristallo* come titolo a schermo); verifica dei marchi prima del Gate 2b |
| orig-21 | major | respinto | REVISIONE_CLIENTE §5; DECISIONI D-29 | I nomi sono vincoli della direttiva e restano. Unica collisione forte Malakor/Malachor: cambiarlo costa 0,5 giorni prima del Gate 3. La regola onomastica per i nostri nomi è della narrativa |
| orig-22 | major | non di competenza | REGISTRO_NARRATIVA | Ishiguro |
| orig-23 | minor | risolto | TARGET (Infranto in C7, Frammenti in C3); DECISIONI D-08; ONE_PAGER «Rischi» | Parti di produzione allineate. Gli altri dettagli (Malakor nei finali, kit di Lyra, frequenza dei Frammenti, errore nel puzzle, F7, Neve) sono della narrativa |
| orig-24 | minor | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-27 |
| orig-25 | minor | non di competenza | REGISTRO_NARRATIVA | Fonti |
| orig-26 | minor | non di competenza | REGISTRO_NARRATIVA | Echi minori |
| orig-27 | minor | non di competenza | REGISTRO_NARRATIVA | Prosa. Parte di produzione, seconda passata: one-pager «In una frase» («decidi la stessa cosa per un'intera città»), titolo «La tesi, giocata», «vecchio senza ieri» nell'inventario |

Conteggio dopo la seconda passata: 73 rilievi, di cui 33 di competenza della produzione (risolti 29, parziali 2: prod-1 e orig-2; respinti 2) e 40 non di competenza.

## Seconda passata: rilievi nuovi della verifica

Rilievi senza numero della verifica avversariale della revisione 4, con la parte della produzione. Dove due lenti dicono la stessa cosa, la riga è una sola e nomina tutte e due.

| Rilievo | Stato | Dove | Nota |
|---|---|---|---|
| Il tetto dei 25 minuti regge per pochi secondi e su valori ottimisti (perimetro) | risolto | `tools/gate0/beats.py`; TARGET §0, T1, T4, T7; DECISIONI D-10; REVISIONE_CLIENTE §2 | Puzzle al centro di T4 e cammino per ogni passaggio nel `beats.json` della narrativa; lo strumento lega combattimento e puzzle ai centri di C8, C9 e T4 e vuole un tempo a ogni cambio di luogo; T7 mette il tetto del cammino fra i vincoli del Gate 2; la sconfitta in E3 è fuori dal vincolo per definizione (§0) e dentro lo scenario prudente. Il vincolo passa; la scelta della leva è chiesta comunque al cliente, perché lo scenario prudente sfora |
| Il vincolo decisivo dei tempi passa per 15 s grazie a ipotesi più ottimistiche dei target (numeri) | parziale | come sopra; curva con il tetto efficace | Fatto: ipotesi ai centri, cammino, leva (2) di D-10 riscritta su secondi che esistono, tetto efficace tracciato nella curva e riportato nel blocco generato. Non fatto: il controllo bloccante a 60 s e il recupero di 60 s ora. Il primo è un vincolo nuovo sopra D-32; il secondo vuol dire togliere una scena (45 s sono 135 parole, un quinto del letto) o usare una leva del cliente, che è chiesta ora con il mio parere |
| C3, M1, M2(a) e M7 sono quasi incompatibili (perimetro); le soglie stanno insieme solo in un corridoio stretto, e dicono che incastonare risolve (designer) | risolto | TARGET §0 (coerenza delle soglie), C3, M1; PIANO_1B S5, S13; REVISIONE_CLIENTE §2 | Conto scritto prima del congelamento: C3 − minimo di M1 ≤ 3 × tetto di M7. M1 sale a 79–85 % (stringe); C3 si riporta anche a k = 0; riserva di C3 a 95 % chiesta al cliente prima del congelamento. Il messaggio del dilemma è detto in §0: C3 misura la ricetta migliore, M2 la media |
| La Vampata illumina l'Ordito per intero, ma l'ottava casella «non si illumina mai» (perimetro); contraddizione con Vampata e Controcanto, C13 fallisce per costruzione (numeri) | risolto | TARGET C13; DECISIONI D-19; PIANO_1B 1b-05, 1b-06, 1b-11, S12 | Regola unica: l'ottava è buia in ogni stato dell'Eclissi; Vampata e tregua rendono leggibili le caselle 1–7 |
| Le date del Piano non vengono dalle stime | risolto | ONE_PAGER «Piano»; PIANO_1B §8 | Capacità dichiarata (tre filoni, circa 5 giorni-persona a settimana ciascuno), stima per gate, date ricavate; Gate 1b e 2a spostati al 2027-01-15, Gate 5 al 2027-03-12/19; griglia M2 completa solo nella misura finale; ricalibrazione sul consuntivo del 1b |
| Target PT che passano o falliscono per costruzione | risolto | TARGET M3, M10, M11 | M11 «Cantario o archivio dei finali»; M3 sulle scelte di tutti; M10 al Gate 2 solo la quota che incastona F1 |
| Misure TEL non allineate al design (T2, T3, C10, C14) | risolto | TARGET T2, T3, C10, C14 | T2 sui tester che completano gli opzionali dell'atto; T3 sul percorso giocato come BEATS; C10 come sconfitte 0–2; C14 nel primo tentativo di E2, entro 9 turni del party |
| Regola dei cambiamenti applicata in modo incompleto | risolto | TARGET (intestazione, §9.1, §9.2); REVISIONE_CLIENTE §2 | Categoria «misura cambiata»; M2 riclassificato «stringe e allenta» e C12 «misura cambiata», con firma; nota su T2 per il cliente, tentativi persi esclusi |
| PERSISTENZA non è allineata a NARRATIVA e PIANO_1B in due punti | risolto | PERSISTENZA §2, §3, §4; DECISIONI D-26 | Preavviso in II.05 per tutti; «stato all'inizio dello scontro o della fase in corso» ovunque |
| La telemetria non ha una specifica di salvataggio, esportazione e cancellazione | risolto | PERSISTENZA §9; `interfaccia.json` (`solo_playtest`); ONE_PAGER «Inventario», «Telemetria», «Piano» | Consenso, chiave, contenuto, tetto di 1 MB, esportazione come file, cancellazione, test BOT al Gate 2b |
| L'inventario non contiene le immagini che D-17 rende obbligatorie | risolto | ONE_PAGER «Inventario», «Lista degli asset», «Piano» | VFX a circa 32 (isole, tre stati dell'Ottavo, folla, catena, riflesso, icona dell'Àncora), effetti sonori a circa 50, tre righe nuove nella lista degli asset con stima; totale 24–36 giorni, collocato nel Gate 3 |
| La leva (2) di D-10 taglierebbe ciò che D-17 richiede | risolto | DECISIONI D-10; ONE_PAGER «Perimetro» | I.01 e II.08 protetti; leva (2) ristimata a −10/15 s |
| M8 e C7 non dicono la configurazione | risolto | TARGET M8, C7; PIANO_1B S9, S17 | M8 completa con la ricetta e stato d'ingresso di §0; C7 minima |
| La ripresa dalla Fase 2 può chiudere il giocatore in uno stato perso | risolto | DECISIONI D-26; PERSISTENZA §2, §3, §7, §8; PIANO_1B 1b-18, §4 punto 13; TARGET T6, C10 | Tutte e due le regole: rialzo con un quinto della vita in III.05 prima del punto di ripresa, e «Riprova» con «Dalla Fase 2» e «Dall'inizio dello scontro» (chiave `riprovaScontro`). Le Vampate non tornano: la Fase 2 resta una sola risorsa per eroe, come vuole D-08 |
| Alla scelta non si sa che cosa si perde custodendo né che cosa si guadagna incastonando; le Nozioni non si vedono quando si sceglie; su F1 «Ti rimette in forze» non dice quale eroe | risolto | PIANO_1B 1b-04, 1b-15, 1b-20; ONE_PAGER «MDA» | Etichetta con il nome dell'eroe; la vista espone eroe e codice della Nozione; anteprima della Nozione con il cursore su «Custodisci»; riga della Nozione nel Cantario e nella riga 4 di N3. I testi delle etichette sono della narrativa (I.07) |
| Le Sordine di cristallo cambiano regola fra E2 ed E3, e il Corista anticipa il Registro con un'altra chiave (designer, giocatore); il Corista non insegna «la stessa regola» di Malakor (originalità) | risolto | PIANO_1B §1, 1b-07, 1b-16, §4 punti 2 e 5, S8; ONE_PAGER «Struttura» | Le Sordine oscurano in E2 e in E3 con la stessa regola; il Canone del Corista usa la chiave del Registro (eroe, abilità, bersaglio), e il test verifica che una variazione di bersaglio non sia mai punita |
| E2 insegna tre cose e ne verifica nove (designer); il tutorial smentisce il pilastro «una cosa sola» (giocatore) | risolto | ONE_PAGER «Pilastri»; `tools/gate0/beats.py`; PIANO_1B 1b-03, 1b-07 | Pilastro riscritto come regola del tutorial; tetto di voci per beat controllato; Cadenza in E3; Sordine che oscurano dal loro primo turno, dopo che il giocatore ha visto gli elementi |
| Deviazioni dal kit descritto nella direttiva non girate al cliente | risolto | REVISIONE_CLIENTE §2 | Tabella con sei deviazioni (barriere di Lyra, vulnerabilità elementale di Kaelen, una sola mossa di squadra, Fase 2 nella stessa arena, niente ritratti, niente bestiario), motivo e costo d'inversione; fanfara e titoli di coda aggiunti all'inventario. La frase sulla «barriera d'Aether» l'ha tolta la narrativa |
| Gli annunci dell'Eclissi finiscono sotto le sagome | risolto | TARGET C1 (b), C13; PIANO_1B 1b-08, 1b-09, 1b-20; ONE_PAGER «La tesi, giocata» | Icone di stadio, segno della cancellazione con il nome dell'eroe e tacche si disegnano sulle sagome |
| M3 e M4 si escludono a vicenda | risolto | TARGET M3, M4 | Come gioc-1 |
| Il finale C cambia il salvataggio senza avviso | risolto | PERSISTENZA §4.1, §6, §7; DECISIONI D-25; ONE_PAGER «Inventario», «Vertical slice» | Avviso con il testo della narrativa, «Continua» e «Torna alla scelta», scrittura atomica |
| C14 cita aiuti che in E2 non esistono | risolto | TARGET C14 | Primo tentativo di E2, senza aiuti, entro 9 turni del party |
| La discesa del finale B si segue solo con l'udito | risolto | ONE_PAGER «Accessibilità» (voce 10), «Inventario» | Riflesso sui gradini a ogni rintocco, con VFX ed effetto sonoro in lista |
| Il modello dei tempi ignora ciò che il design chiede al giocatore | risolto | `tools/gate0/beats.py`; TARGET T1; DECISIONI D-10 | Scenario prudente senza esito nel blocco generato (150 parole al minuto, un ritorno indietro di 40 s, sosta nell'Archivio), e la sua variante con una sconfitta in E3; la leva è decisa ora in D-10 |
| Il brief nomina i modelli (giocatore); il brief citato da TARGET contiene nomi di modelli (numeri) | risolto | `BRIEF_REVISIONE.md` righe 3, 204, 205, 210 | Sostituiti con i ruoli (produttore, autore della narrativa) |
| Antecedenti: divergenze sbagliate e voci mancanti | risolto | ONE_PAGER «Antecedenti noti»; TARGET N5 | Dark Souls con le divergenze vere; Undertale con il segno permanente; OneShot aggiunto; N5 con OneShot, Pullman, Donne, Hemingway |
| La banda di E1 in C8 non contiene il valore modellato di E1 | risolto | TARGET C8; `tools/gate0/beats.py` | E1 si misura dall'ingresso alla vittoria, decisione su F1 compresa, e lo strumento lo controlla a tempo di parete al centro (3:00) |
| T3 ha due verificatori che misurano due quantità diverse | risolto | TARGET T3 | Una sola definizione: finestre bloccanti del percorso giocato, nodi facoltativi compresi |
| Rilievi condivisi con stati diversi nei due registri, senza uno stato complessivo | risolto | questo registro, «Stato complessivo dei rilievi condivisi» | Tabella con gli stati di tutti e due i registri dopo la seconda passata |

## Stato complessivo dei rilievi condivisi

I 21 rilievi che hanno una parte in tutti e due i registri (la stessa lista del registro della narrativa). Gli stati della narrativa sono quelli di `REGISTRO_NARRATIVA.md` al termine del suo secondo giro; quelli della produzione sono di questa seconda passata. Lo stato complessivo è «risolto» solo se lo è per entrambi; «respinto» se lo è per entrambi; altrimenti «parziale».

| Rilievo | Narrativa | Produzione | Complessivo | Che cosa lo tiene aperto |
|---|---|---|---|---|
| prod-1 | parziale | parziale | parziale | margine di 15 s; la leva è del cliente |
| prod-2 | risolto | risolto | risolto | — |
| prod-6 | parziale | risolto | parziale | tetto della riga 4: decide il cliente entro il Gate 3 |
| prod-7 | risolto | risolto | risolto | — |
| prod-8 | risolto | risolto | risolto | — |
| prod-14 | risolto | risolto | risolto | — |
| prod-15 | risolto | risolto | risolto | — |
| prod-17 | risolto | risolto | risolto | — |
| desi-7 | parziale | risolto | parziale | Cadenza di NOVE non fusa nel Controcanto (scelta dichiarata della narrativa) |
| desi-11 | risolto | risolto | risolto | — |
| desi-14 | risolto | risolto | risolto | — |
| gioc-1 | risolto | risolto | risolto | resta la misura di M3 al Gate 5, come per ogni target PT |
| gioc-6 | risolto | risolto | risolto | — |
| gioc-7 | risolto | risolto | risolto | — |
| gioc-8 | risolto | risolto | risolto | — |
| orig-2 | risolto | parziale | parziale | commento «HD-2D» in `src/render/index.js`, da correggere alla chiusura della fase 2a |
| orig-5 | risolto | risolto | risolto | — |
| orig-10 | risolto | risolto | risolto | — |
| orig-20 | respinto | respinto | respinto | titolo della direttiva: decide il cliente (REVISIONE_CLIENTE §5) |
| orig-21 | parziale | respinto | parziale | nomi della direttiva: decide il cliente (REVISIONE_CLIENTE §5) |
| orig-23 | parziale | risolto | parziale | parti della narrativa |

Rispetto alla tabella del registro della narrativa cambiano tre righe: prod-1 (la produzione passa a «parziale»), gioc-1 (la produzione passa a «risolto»: diventa risolto anche il complessivo) e orig-2 (la produzione passa a «parziale» per il commento nel codice).

## Obiezioni del produttore alle decisioni (applicate comunque)

1. **D-32, l'aritmetica dei vincoli.** Il brief stima il combattimento in «circa 10–11 minuti», ma i valori centrali che dà sommano 11:15 (E1 3:00, E2 1:30, E3 2:00, boss 4:45). Il vincolo che decide è il tetto con un tentativo in più: completo + fase più lunga (2:45) + ripresa di T6 ≤ 25:00 vuol dire completo ≤ 22:05, non 23:00, e la banda «≤ 23:00» non decide mai. Con tutte le ipotesi ai centri dei target (combattimento, puzzle a 3:00, cammino contato passaggio per passaggio), per la lettura restano circa 730 parole, **non 1.000–1.200**: la riga 2 di N3 (1.200) non può mai essere quella che decide. **Seconda passata, con i numeri di oggi** (blocco generato del one-pager): il caso centrale passa con 15 s di margine; lo scenario prudente (lettura a 150 parole al minuto, un ritorno indietro, una sosta) supera 25:00 di quasi un minuto e mezzo, e di oltre tre minuti e mezzo con una sconfitta in E3. D-32 misura quindi la partita di un giocatore che legge in fretta e non sbaglia mai fuori dal boss. La applico com'è: lo strumento controlla i vincoli di D-32 e pubblica lo scenario prudente senza esito. Non aggiungo un controllo bloccante più severo, perché sarebbe un vincolo nuovo sopra una decisione vincolante; chiedo invece al cliente di scegliere ora una leva (REVISIONE_CLIENTE §2, con il mio parere: tetto riferito al percorso senza sconfitte), e D-10 fissa che cosa succede al Gate 2b se non la sceglie.
2. **D-20 e la banda della Fase 2 in C9 (2:30–3:00).** Trenta secondi per una mediana umana misurata su 5 tester: il target rischia di fallire per puro rumore. L'ho scritto com'è.

## Scostamenti dalle indicazioni del brief §3 (non sono decisioni D-xx)

- **Configurazione minima di C3:** il brief elenca F1, F2, F4, F7; con D-23 F5 è sul minimo, e nel `beats.json` F2 è opzionale. TARGET la definisce come i Frammenti del percorso minimo, così come li elenca BEATS.
- **Ricetta d'incastono dell'esperta:** 2 Frammenti incastonati nella configurazione minima, 3 nella completa (la taratura «su 2–3» della prima stesura), scelti da una regola scritta prima del congelamento.
- **C6:** il brief non dice la configurazione; TARGET usa la minima, la più debole.
- **M2:** per ogni k la vittoria è la media su tutti gli insiemi di k Frammenti, così la curva non dipende da quali si scelgono.
- **T6:** lo decide il BOT, che sceglie «Riprova» al primo fotogramma utile; il tempo umano TEL si riporta senza soglia.

## Note per l'integratore

- `python3 -I tools/gate0/beats.py` alla fine della seconda passata: **25 controlli su 25 passati** (controlli nuovi: combattimento ai centri delle bande, puzzle al centro di T4, voci nuove per beat, cammino a ogni cambio di luogo). Curva e blocco del one-pager sono rigenerati; vanno rilanciati dopo ogni modifica di `beats.json`, di `interfaccia.json` o delle tabelle a schermo della narrativa (Lessico, kit, Nozioni), che lo strumento legge per la stima della riga 4.
- Le righe informative (tetto efficace, scenario prudente, stima della riga 4, schermate della sola build di playtest) non hanno esito e non cambiano il codice d'uscita.
- Il Controcanto è l'unica meccanica facoltativa per lo strumento (D-21): sui percorsi minimi che non lo insegnano la sua verifica non conta. Sul completo, se il falò non viene prima di E3, il controllo fallisce.
- Lo strumento è stato provato nello scratchpad anche sui casi che devono fallire: schema rotto, JSON illeggibile, file mancante, tempi lunghi, insegnamento dopo la verifica, quattro regole nuove nel boss, valle assente, incontro opzionale, N3 sforato, Frammento ripetuto o in un finale, boss con due beat della stessa fase, Controcanto mai insegnato o insegnato dopo, one-pager senza marcatori. In quest'ultimo caso non scrive niente.
- `tools/gate0/curva_intensita.py` è cancellato: lo sostituisce `beats.py`.
