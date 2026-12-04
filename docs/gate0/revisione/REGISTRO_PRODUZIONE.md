# Gate 0 — Registro di revisione della produzione

> 4 dicembre 2026. Risposta della produzione ai 73 rilievi della critica (`../critica/CRITICA.md`), secondo il brief (`BRIEF_REVISIONE.md`). Stati: **risolto** (dove), **parziale** (che cosa resta e perché), **respinto** (con la motivazione), **non di competenza** (lo tratta il registro della narrativa, `REGISTRO_NARRATIVA.md`; dove la produzione ha comunque una parte, la nota dice quale). Per i rilievi che toccano più autori, lo stato riguarda la parte della produzione.

## Rilievi

| Id | Gravità | Stato | Dove | Nota |
|---|---|---|---|---|
| prod-1 | blocker | risolto | `tools/gate0/beats.py`; TARGET T1, T2, T5; DECISIONI D-10, D-32; blocco generato del one-pager | Il beat sheet vive in `beats.json` e lo strumento ne ricava tempi, tabelle e curve: niente numeri a mano. Sul `beats.json` del 4 dicembre: completo 22:00, con un tentativo in più 24:45, minimo 20:00, atti 5:10 / 8:30 / 8:20, tutti nei vincoli. D-10 riscritto come ordine di taglio, mai sotto quattro incontri. Il «≤ 22 min» proposto dalla critica lo impone di fatto il tetto con il tentativo in più (obiezione 1) |
| prod-2 | major | risolto | PERSISTENZA §2–3; TARGET T6, C10, N2; DECISIONI D-26 | Salvataggio all'ingresso di ogni scena, punto di ripresa all'inizio di ogni incontro e fase, «Riprova» che annulla gli incastoni del tentativo perso. T6 ≤ 10 s come nel brief, al posto dei 90 s della critica |
| prod-3 | major | risolto | TARGET M1, M6, M10; DECISIONI D-18 | M6 sul rinvio (≤ +5 punti); M10 in TEL e PT (media 2–5, non tutti agli estremi); M1 al 70–85 % |
| prod-4 | major | risolto | TARGET M3, M4, M5, §0; ONE_PAGER «Piano» | M3 e M4 riscritti come nel brief; M5 con rubrica scritta prima e due valutatori; tester fissati a 5; prima lettura della tesi al Gate 2b con 3 tester |
| prod-5 | major | risolto | TARGET §0, C3, C11, C12, C15 | C11 come ablazione nella forma del brief (≤ 50 %, ≤ 30 %, rapporto ≤ 2) invece dei «−25 punti» della critica; configurazioni di riferimento; congelamento delle politiche con sha256 e commit al Gate 1b; C12 rinominato, con la politica media; C15 in PT |
| prod-6 | major | risolto | TARGET N3, T3; `tools/gate0/beats.py` | Quattro righe più le battute di battaglia, con le regole di conteggio del brief §2 implementate nello strumento; lettura ≤ 40 % del completo. Il totale scritto ha tetto 2.600, più stretto dei 3.000 proposti. Oggi: 561 / 788 / 1.467 parole, interfaccia 76, battaglia 204 |
| prod-7 | major | risolto | `tools/gate0/beats.py` (controllo e tabella insegna → verifica); ONE_PAGER «Pilastri»; DECISIONI D-24, D-27 | La tabella insegna → verifica la genera lo strumento; il controllo fallisce se una meccanica si verifica prima d'essere insegnata sullo stesso percorso (solo il Controcanto è facoltativo, per D-21). Lessico ≤ 20 per D-27, non 15. La sequenza del tutorial è della narrativa |
| prod-8 | major | risolto | DECISIONI D-07, D-21; TARGET §0, A5 | Mossa scriptata in una casella; Cadenze su un framework, ≤ 4 s; veglia senza effetto; due sole configurazioni; budget del pacchetto 5,5 giorni |
| prod-9 | major | risolto | DECISIONI D-13, D-22; TARGET P5; ONE_PAGER «Lista degli asset», «Rischi» | Fase 2 sullo sprite della Fase 1, timebox di 3 giorni con ripiego, P5 sul prototipo al Gate 2b, terzo stato visivo in lista |
| prod-10 | major | risolto | PERSISTENZA; TARGET P8, M11; DECISIONI D-25 | Due livelli, effetto di ogni comando, avviso che nomina le cancellazioni del browser, `persist()`, BOT su tre motori e quattro stati, M11. Restiamo su `localStorage` e non su IndexedDB (motivo in PERSISTENZA §5). Trovato un difetto del codice attuale: dopo A la riserva conserverebbe i testi (PERSISTENZA §8) |
| prod-11 | major | risolto | ONE_PAGER «Lista degli asset per entità», «Rischi principali» | Lista sul roster di D-23, circa 20–30 giorni; rischio dei derivati sotto la qualità LPC con mitigazione, verificatori esterni e ripiego; ritratti non necessari (D-20) |
| prod-12 | major | risolto | DECISIONI (tutte le righe); REVISIONE_CLIENTE §2 | Colonne «Si blocca al gate» e «Costo d'inversione»; D-00 «proseguimento provvisorio»; firme richieste su D-01/D-25, D-07/D-21, D-11, D-12, D-13/D-22, D-17, D-29; piano B di D-14 stimato in 4–6 giorni |
| prod-13 | major | risolto | ONE_PAGER «Piano», «Inventario dei contenuti», «Piattaforme», «Accessibilità», «Telemetria» | Gate, consegne, criteri d'uscita, persone esterne e date proposte (da confermare); vertical slice che attraversa la tesi; mobile e touch dichiarati fuori |
| prod-14 | minor | risolto | `tools/gate0/beats.py`; `curva_intensita.svg` | Due curve, picchi e valli calcolati nel `<desc>`, controllo della valle ≤ 3 sul minimo. SVG rigenerato dal `beats.json` del 4 dicembre: la frase «tre picchi crescenti» non c'è più. I valori d'intensità sono della narrativa |
| prod-15 | minor | risolto | TARGET C13; DECISIONI D-19 | 8 caselle, al massimo 7 Àncore, leggibili le prime n, l'ottava mai; F2 non aggiunge caselle |
| prod-16 | minor | risolto | TARGET T3, P3, P5, N4, N5, §9; ONE_PAGER «Rischi» | Evento T3; dispositivo R1; algoritmo WCAG 2.3.1 con vettori di prova; «bloccante» in cinque casi; lista chiusa con checklist e due revisori; rischi senza il cliente come verificatore; «Break» → Infranto; «HD-2D» solo negli Antecedenti noti |
| prod-17 | minor | risolto | DECISIONI D-30; TARGET T4 | Grey-box al Gate 2b; il disegno del puzzle è della narrativa |
| desi-1 | blocker | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-18 in DECISIONI; M1, M2 (curva per k), M6 in TARGET |
| desi-2 | blocker | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-19; C13 e M9 in TARGET |
| desi-3 | major | risolto | TARGET §0, C3, C4, C12 | Configurazioni di riferimento: la minima la ricava BEATS (oggi F1, F4, F5, F7; la lista F1, F2, F4, F7 del brief precede D-23, che porta F5 sul minimo). Politiche definite e congelate; C3 ≥ 97 %; la veglia non entra nelle configurazioni perché D-21 la rende senza effetto |
| desi-4 | major | risolto | TARGET C11 | Ablazione con le tre soglie della critica |
| desi-5 | major | non di competenza | REGISTRO_NARRATIVA | Kit degli eroi |
| desi-6 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-24 in DECISIONI |
| desi-7 | major | risolto | TARGET C6, C7, C14; `tools/gate0/beats.py` (regole nuove nel boss ≤ 3) | Scala della politica cieca sui quattro incontri di D-23 (E1 ≥ 95 %, E2 60–80 %, E3 25–40 %, boss ≤ 30 %); C7 anche sul danno subito; C14 in TEL. I tagli di regole sono della narrativa |
| desi-8 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-20; M8 e la banda della Fase 2 in C9 |
| desi-9 | major | risolto | TARGET C1 | Cinque condizioni, con l'oracolo che confronta anteprima ed esecuzione a ogni input |
| desi-10 | major | non di competenza | REGISTRO_NARRATIVA | Regola anti-ripetizione di Malakor |
| desi-11 | major | risolto | TARGET T1, C9, C10; DECISIONI D-26; `tools/gate0/beats.py` | C9 4:00–5:30; ripresa dall'inizio della fase; Frammenti allo stato d'inizio scontro; il tentativo in più è dentro il vincolo calcolato |
| desi-12 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: M7 in TARGET |
| desi-13 | minor | non di competenza | REGISTRO_NARRATIVA | Curva del minimo e `<desc>` calcolati da `beats.py` (vedi prod-14); i valori d'intensità sono della narrativa |
| desi-14 | minor | risolto | TARGET C13; DECISIONI D-08; ONE_PAGER «Rischi» | Ottava casella sempre buia; D-08, rivista da D-18, copre le due fasi. Il gesto del finale B è della narrativa (D-17) |
| gioc-1 | blocker | parziale | TARGET M3; ONE_PAGER «Pilastri»; REVISIONE_CLIENTE §5 | Punto 4: M3 riscritto nella forma del brief. Non adottato il tetto di 2 su 5 per «sì, il terzo»: contraddice la direttiva, che fa di C il vero finale; l'obiezione è girata al cliente con il mio parere. I punti 1–3 (costi dei finali) sono della narrativa, per D-17 |
| gioc-2 | blocker | non di competenza | REGISTRO_NARRATIVA | Premessa e stato di conoscenza |
| gioc-3 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-24 |
| gioc-4 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-24 |
| gioc-5 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-19, C13 |
| gioc-6 | major | risolto | PERSISTENZA §1, §4; DECISIONI D-25 | Cantario dalla schermata del titolo; avviso fuori dalla storia, fattuale, di 43 parole; cancellazione tutta insieme alla conferma; preavviso al falò al posto della doppia conferma |
| gioc-7 | major | risolto | PERSISTENZA §1–2 | Archivio dei finali conclusi separato dalla partita: «Nuova partita» non tocca il Cantario di B |
| gioc-8 | major | risolto | TARGET M4; DECISIONI D-23 | M4 ad almeno 2 su 5 e «sanno dire che cosa serviva»; Corista obbligatorio. I segnali d'accesso (icona a campana, avvisi di NOVE, ritorno indietro) sono della narrativa |
| gioc-9 | major | non di competenza | REGISTRO_NARRATIVA | Rivelazione NOVE/Neve |
| gioc-10 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-27; nomi a schermo allineati in TARGET, one-pager, decisioni e coda del cliente |
| gioc-11 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-30, grey-box per T4 |
| gioc-12 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-23; curva del minimo in `beats.py` |
| gioc-13 | minor | non di competenza | REGISTRO_NARRATIVA | Brace del falò |
| gioc-14 | minor | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: la promessa dell'Eclissi è scritta alla lettera nel one-pager (D-20) |
| gioc-15 | minor | non di competenza | REGISTRO_NARRATIVA | Battuta dei minuti |
| orig-1 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-28 |
| orig-2 | major | risolto | README; ONE_PAGER; DECISIONI D-07, D-21, D-28 | «HD-2D» e «Materia» tolti come descrittori da README, one-pager e decisioni; in `src/` non compaiono (c'è solo il `Material` di three.js); «HD-2D» resta solo negli Antecedenti noti. Controcanto in una casella (D-21). La lama che cambia a vista è della narrativa |
| orig-3 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: PERSISTENZA §4 (cancellazione nella scena, antecedenti dichiarati) |
| orig-4 | major | non di competenza | REGISTRO_NARRATIVA | Regola del Residuo |
| orig-5 | major | risolto | `tools/gate0/beats.py`; TARGET T1, T2, N3 | Tabella dei minuti generata; i vincoli di D-32 sostituiscono i ~20 / ~25 / ~30 della critica |
| orig-6 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-23, D-30 |
| orig-7 | major | non di competenza | REGISTRO_NARRATIVA | Nome di Neve |
| orig-8 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-20 |
| orig-9 | major | non di competenza | REGISTRO_NARRATIVA | Parte di produzione: D-19, C13 |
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
| orig-27 | minor | non di competenza | REGISTRO_NARRATIVA | Prosa |

Conteggio: 73 rilievi, di cui 33 di competenza della produzione (risolti 30, parziale 1, respinti 2) e 40 non di competenza.

## Obiezioni del produttore alle decisioni (applicate comunque)

1. **D-32, l'aritmetica dei vincoli.** Il brief stima il combattimento in «circa 10–11 minuti», ma i valori centrali che dà sommano 11:15 (E1 3:00, E2 1:30, E3 2:00, boss 4:45). Il vincolo che decide è il tetto con un tentativo in più: completo + 2:45 ≤ 25:00 vuol dire completo ≤ 22:15, non 23:00. Tolti combattimento (11:15), puzzle (2:30–3:00), attraversamenti (1:15) e decisioni (2:45), per la lettura restano circa 4:00–4:30, cioè **700–800 parole lette, non 1.000–1.200**: la riga 2 di N3 (1.200) non può mai essere quella che decide. Anche la banda dell'Atto III (7:00–8:30) è stretta: boss e scelta ne prendono circa 6:00. Il `beats.json` del 4 dicembre lo conferma: 788 parole lette, 15 secondi di margine sul tetto con il tentativo in più, 10 secondi sul massimo dell'Atto III. Lo strumento applica D-32 alla lettera; chiedo all'integratore di trattare quei due margini come il primo rischio dei tempi.
2. **D-20 e la banda della Fase 2 in C9 (2:30–3:00).** Trenta secondi per una mediana umana misurata su 5 tester: il target rischia di fallire per puro rumore. L'ho scritto com'è.

## Scostamenti dalle indicazioni del brief §3 (non sono decisioni D-xx)

- **Configurazione minima di C3:** il brief elenca F1, F2, F4, F7; con D-23 F5 è sul minimo, e nel `beats.json` F2 è opzionale. TARGET la definisce come i Frammenti del percorso minimo, così come li elenca BEATS.
- **Ricetta d'incastono dell'esperta:** 2 Frammenti incastonati nella configurazione minima, 3 nella completa (la taratura «su 2–3» della prima stesura), scelti da una regola scritta prima del congelamento.
- **C6:** il brief non dice la configurazione; TARGET usa la minima, la più debole.
- **M2:** per ogni k la vittoria è la media su tutti gli insiemi di k Frammenti, così la curva non dipende da quali si scelgono.
- **T6:** lo decide il BOT, che sceglie «Riprova» al primo fotogramma utile; il tempo umano TEL si riporta senza soglia.

## Note per l'integratore

- `python3 -I tools/gate0/beats.py` sul `beats.json` delle 05:08 del 4 dicembre: **21 controlli su 21 passati**. Curva e blocco del one-pager sono già rigenerati; vanno rilanciati dopo ogni modifica di `beats.json`.
- Il Controcanto è l'unica meccanica facoltativa per lo strumento (D-21): sui percorsi minimi che non lo insegnano la sua verifica non conta. Sul completo, se il falò non viene prima di E3, il controllo fallisce.
- Lo strumento è stato provato nello scratchpad anche sui casi che devono fallire: schema rotto, JSON illeggibile, file mancante, tempi lunghi, insegnamento dopo la verifica, quattro regole nuove nel boss, valle assente, incontro opzionale, N3 sforato, Frammento ripetuto o in un finale, boss con due beat della stessa fase, Controcanto mai insegnato o insegnato dopo, one-pager senza marcatori. In quest'ultimo caso non scrive niente.
- `tools/gate0/curva_intensita.py` è cancellato: lo sostituisce `beats.py`.
