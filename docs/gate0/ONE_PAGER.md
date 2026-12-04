# Solaris Fracta — One-pager di design (Gate 0)

> Documento di sintesi, revisione del 4 dicembre 2026 dopo la critica a quattro lenti ([`critica/CRITICA.md`](critica/CRITICA.md)). Il dettaglio sta in: [`NARRATIVA_STRUTTURA.md`](NARRATIVA_STRUTTURA.md) (storia, finali, sistema della memoria), [`beats.json`](beats.json) (beat sheet, unica fonte dei tempi), [`TARGET.md`](TARGET.md) (numeri e verificatori), [`PERSISTENZA.md`](PERSISTENZA.md) (salvataggi), [`../DECISIONI.md`](../DECISIONI.md) (decisioni provvisorie) e [`evidence/`](evidence/) (ricognizione degli asset). Stato: **in revisione dopo la critica**; si prosegue in via provvisoria (D-00) e le voci che richiedono un giudizio umano sono in [`../REVISIONE_CLIENTE.md`](../REVISIONE_CLIENTE.md).

## In una frase

Un JRPG da browser di venti minuti in cui **la memoria è la risorsa**. Per vincere puoi bruciare ciò che hai trovato, e alla fine scegli se farlo a un'intera città dopo averlo già fatto con le tue mani.

## Che cosa deve restare al giocatore

Dopo la partita il giocatore sa dire con parole proprie perché ha scelto quel finale, e sa che gli è costato qualcosa che aveva visto e letto. L'obiettivo non è «ho battuto il boss» ma «ho deciso che cosa valeva la pena ricordare». Lo misurano M3–M5 e M11.

## Pilastri

| Pilastro | Che cosa significa in pratica | Che cosa esclude |
|---|---|---|
| **La memoria è la posta** | Sette Frammenti: custoditi danno informazione e un'Àncora contro l'Eclissi; incastonati dal menu danno potenza permanente, e il loro testo brucia. In battaglia incastonare dà solo la Vampata (D-18). Il finale A cancella davvero i testi del Cantario (D-25). | Esperienza e livelli (D-11); qualunque crescita che renda la memoria irrilevante |
| **Il tempo si vede** | L'Ordito mostra le prossime 8 caselle e non mente (C1, D-12). Con il cursore su un'azione, mostra lo spostamento prima della conferma. | L'ordine dei turni affidato al caso; gli incontri casuali |
| **Brevità densa** | 15–25 minuti (direttiva), quattro incontri obbligatori, testo dentro i tetti di N3. Ogni scena insegna o mette alla prova una cosa sola; il boss porta al massimo tre regole nuove. | Sistemi da gioco lungo: equipaggiamento, slot di potenziamento, bestiario separato, più slot di salvataggio |
| **Un'unica voce** | Una famiglia di sprite su una palette, un leitmotiv in Re minore, un Lessico di **al massimo 20 termini** a schermo, un solo nome per ogni cosa (D-27). | Asset da famiglie che non si parlano; sinonimi in interfaccia |
| **Fra accendere e spezzare non c'è una risposta giusta; la terza via esiste, ma costa** | A mostra il suo bene prima della scelta; B fa sentire il suo costo; C costa qualcosa sullo schermo e su un volto noto (D-17). | Un finale gratis; un finale che punisce |

## La tesi, vissuta con le mani

Il dilemma finale è accendere l'Ottavo Cristallo bruciando i ricordi della capitale (A), spezzarlo e restare al buio (B), oppure raccontare (C). Il giocatore lo ha già vissuto in piccolo **sette volte**: ogni Frammento incastonato è una piccola Accensione. C, il vero finale, si apre con i sette Frammenti *trovati*, in qualunque stato, e il patto stretto al falò (D-05); all'altare la terza opzione si vede sempre e, in grigio, dice che cosa manca.

Nella Fase 2 Malakor scatena l'Eclissi di Memoria, che fa una promessa e la mantiene alla lettera: **l'Eclissi toglie informazione, mai comandi** (D-20).
1. **Ombra:** oltre le caselle tenute dalle Àncore, l'Ordito mostra solo sagome; la vita del boss sparisce; i nomi dei comandi restano.
2. **Totalità:** l'eroe con più Frammenti incastonati, annunciato due caselle prima, perde nome, sagoma ed etichette. Agisce ancora, ma senza volto: i suoi comandi diventano «———» finché un compagno non lo **chiama**, cioè compie un'azione qualsiasi che lo bersagli.

Le tre risposte anticipano i tre finali; il target M8 chiede che ciascuna, da sola, faccia vincere la Fase 2 nel 70–90 % dei casi:
- le Àncore dei Frammenti custoditi (B), provate prima in E2 (D-19);
- la Vampata, cioè incastonare in emergenza (A);
- il Controcanto sbloccato al falò (C): tre turni fusi in una casella (D-21).

## MDA

| Estetica cercata | Dinamica che la produce | Meccanica |
|---|---|---|
| **Sfida** lucida, «ho capito il sistema» | Pianificare sull'anteprima; incrinare la Risonanza e colpire durante l'Infranto | Ordito deterministico; Risonanza e Infranto; posture di Kaelen (Egida e Affondo); Indugio e Sprone di Lyra; Fuorigiri di NOVE |
| **Dilemma**, il peso di una scelta | Custodire o incastonare, a ogni Frammento; la Vampata sotto pressione | 7 Frammenti; Nozione e Àncora contro potenza permanente; Vampata una volta per eroe per scontro |
| **Narrazione** che si scopre giocando | Il sospetto su NOVE cresce dagli indizi; il Cantario cambia | Note di NOVE, Cantario come salvataggio leggibile, Archivio dei titoli bruciati |
| **Compagnia** | Proteggere il più forte, che è anche il più fragile | Sfiato forzato di NOVE; Egida per coprirlo; Controcanto a tre |

## Struttura

Tre atti, **quattro incontri obbligatori** e nessuno opzionale (D-23):
- **E1, il Ponte:** tutorial in quattro tempi (D-24) che finisce con il Campanaro Sordo; F1 cade dentro lo scontro, e la prima scelta è anche la prima Vampata possibile.
- **E2, l'apertura della Cattedrale:** verifica dell'Atto I e prima lezione sugli elementi; le Sordine di cristallo oscurano due caselle dell'Ordito, e ogni Frammento custodito ne tiene leggibile una.
- **E3, il Corista:** picco dell'Atto II, con le Sordine di cristallo come accoliti; anticipa in piccolo la regola di Malakor contro le ripetizioni; F5; il Controcanto si prova qui per chi ha il patto.
- **E4, Malakor**, in due fasi: la Fase 2 sullo stesso sprite, che si sfoglia (D-22).

Fra gli incontri: **Brenn**, il mercante dell'Atto I, che vende le vecchie tavole dei rintocchi senza saperle leggere (D-31); l'**Accordo dei colori** nella Cattedrale, con un'anticamera a tre piedistalli che insegna e la navata che chiude (D-30); il **falò** opzionale; l'**Archivio** di Malakor, l'unico archivista.

La tabella dei beat, i tempi dei due percorsi, i controlli dei vincoli di D-32 e la curva d'intensità li genera `tools/gate0/beats.py` da `beats.json`: non si scrivono a mano.

<!-- beats:inizio -->
*Generato da `tools/gate0/beats.py` a partire da `docs/gate0/beats.json`: non modificare a mano, rilanciare lo strumento.*

![Curva d'intensità: percorso completo (22:00, finale B) e percorso minimo (20:00, finale B); picchi e valli calcolati sono descritti nel file](curva_intensita.svg)

**Numeri e controlli** (valori centrali delle bande di combattimento, 180 parole al minuto):

| Misura | Valore | Vincolo | Esito |
|---|---|---|---|
| Percorso completo senza sconfitte (finale B) | 22:00 | ≤ 23:00 | PASS |
| Percorso completo con un tentativo in più sulla fase più lunga del boss | 24:45 | ≤ 25:00 | PASS |
| Percorso minimo (finali A e B) | 19:56–20:00 | 17:00–21:00 | PASS |
| Atto I sul percorso completo (finali A, B, C) | 5:10 | 4:30–6:00 | PASS |
| Atto II sul percorso completo (finali A, B, C) | 8:30 | 7:00–9:00 | PASS |
| Atto III sul percorso completo (finali A, B, C) | 8:11–8:20 | 7:00–8:30 | PASS |
| Lettura sul percorso completo (caso peggiore: finale A) | 19,9 % (4:23 su 21:57) | ≤ 40 % | PASS |
| N3 riga 1: obbligatorio sul minimo (finale A) | 561 parole | ≤ 750 | PASS |
| N3 riga 2: letto sul completo (finale A) | 788 parole | ≤ 1.200 | PASS |
| N3 riga 3: totale scritto con tutte le varianti | 1.467 parole | ≤ 2.600 | PASS |
| Battute di battaglia (tutti i beat) | 204 parole | ≤ 250 | PASS |
| Incontri obbligatori | 4 (E1, E2, E3, E4) | 4, nessuno opzionale | PASS |
| Boss in due fasi, un beat per fase | E4 | fasi 1 e 2, obbligatorie | PASS |
| Insegna prima di verifica (5 varianti di percorso) | rispettato | nessuna violazione | PASS |
| Regole nuove nel boss (percorso minimo) | 3: Rallentamento del Registro, Eclissi, Chiama | ≤ 3 | PASS |
| Regole nuove nel boss (percorso completo) | 3: Rallentamento del Registro, Eclissi, Chiama | ≤ 3 | PASS |
| Valle ≤ 3 fra il primo e l'ultimo picco ≥ 7 (minimo+A) | presente | presente | PASS |
| Valle ≤ 3 fra il primo e l'ultimo picco ≥ 7 (minimo+B) | presente | presente | PASS |
| Sette Frammenti, ciascuno in un solo beat prima della scelta | 7 trovati | F1–F7, una volta | PASS |
| Una sola scelta finale, sul percorso obbligatorio | 1 | 1, obbligatoria | PASS |
| Tre finali con almeno un beat ciascuno | A, B, C | A, B, C | PASS |
| N3 riga 4: interfaccia bloccante (somma di tutti i beat) | 76 parole | ≤ 400 al Gate 3 sul testo vero | informativo |
| Atti sul minimo | I 4:20 · II 7:27 · III 8:13 | — | informativo |

Varianti di percorso: minimo + A 19:56 · minimo + B 20:00 · completo + A 21:57 · completo + B 22:00 · completo + C 21:51.

**Beat** (inizio e durata in m:ss; «—» = il beat non sta su quel percorso):

| Id | Atto | Beat | Percorso | Int. | Completo: inizio | Completo: durata | Minimo: inizio | Minimo: durata |
|---|---|---|---|---|---|---|---|---|
| I.01 | I | Vespro sul Ponte | obbligatorio | 2 | 0:00 | 0:15 | 0:00 | 0:15 |
| I.02 | I | Premessa al varco | obbligatorio | 2 | 0:15 | 0:14 | 0:15 | 0:14 |
| I.03 | I | E1, tempo 1: Kaelen solo | obbligatorio | 4 | 0:29 | 0:35 | 0:29 | 0:35 |
| I.04 | I | E1, tempo 2: entra Lyra | obbligatorio | 5 | 1:04 | 0:40 | 1:04 | 0:40 |
| I.05 | I | E1, tempo 3: cade NOVE | obbligatorio | 6 | 1:44 | 0:40 | 1:44 | 0:40 |
| I.06 | I | E1, tempo 4: il Campanaro Sordo | obbligatorio | 7 | 2:24 | 0:50 | 2:24 | 0:50 |
| I.07 | I | E1, dentro lo scontro: F1 e la prima scelta | obbligatorio | 5 | 3:14 | 0:47 | 3:14 | 0:47 |
| I.08 | I | Brenn, mercante di tavole | obbligatorio | 3 | 4:01 | 0:11 | 4:01 | 0:11 |
| I.09 | I | Brenn, seconda domanda: la tavola | opzionale | 3 | 4:12 | 0:21 | — | — |
| I.10 | I | Il parapetto: F2 | opzionale | 3 | 4:33 | 0:26 | — | — |
| I.11 | I | La campana senza batacchio | opzionale | 2 | 4:59 | 0:03 | — | — |
| I.12 | I | Uscita dal Ponte | obbligatorio | 4 | 5:02 | 0:08 | 4:12 | 0:08 |
| II.01 | II | E2: le Sordine di cristallo | obbligatorio | 6 | 5:10 | 1:34 | 4:20 | 1:34 |
| II.02 | II | Anticamera: tre piedistalli | obbligatorio | 3 | 6:44 | 0:54 | 5:54 | 0:54 |
| II.03 | II | Navata: l'Accordo dei colori | obbligatorio | 7 | 7:37 | 1:43 | 6:47 | 1:43 |
| II.04 | II | F4: la ninna nanna di vetro | obbligatorio | 4 | 9:21 | 0:27 | 8:31 | 0:27 |
| II.05 | II | Brace d'Eco: i tre si siedono | obbligatorio | 2 | 9:48 | 0:09 | 8:58 | 0:09 |
| II.06 | II | Falò: tre confidenze, F6, il patto | opzionale | 2 | 9:56 | 1:03 | — | — |
| II.07 | II | E3: il Corista | obbligatorio | 8 | 11:00 | 2:26 | 9:06 | 2:26 |
| II.08 | II | Il montacarichi | obbligatorio | 3 | 13:25 | 0:15 | 11:32 | 0:15 |
| III.01 | III | L'Archivio | obbligatorio | 5 | 13:40 | 0:15 | 11:47 | 0:08 |
| III.02 | III | F7 sul leggio | obbligatorio | 5 | 13:56 | 0:24 | 11:55 | 0:24 |
| III.03 | III | Confronto con Malakor | obbligatorio | 7 | 14:20 | 0:30 | 12:19 | 0:30 |
| III.04 | III | Malakor, fase 1: il Registro | obbligatorio | 8 | 14:50 | 2:00 | 12:49 | 2:00 |
| III.05 | III | Malakor brucia la propria memoria | obbligatorio | 9 | 16:50 | 0:11 | 14:49 | 0:11 |
| III.06 | III | Malakor, fase 2: l'Eclissi | obbligatorio | 10 | 17:01 | 2:45 | 15:00 | 2:45 |
| III.07 | III | Il boss cade | obbligatorio | 2 | 19:46 | 0:02 | 17:45 | 0:02 |
| III.08 | III | La scelta | obbligatorio | 8 | 19:48 | 1:29 | 17:47 | 1:29 |
| III.09A | III | Finale A «Mattino» | finale:A | 5 | — | — | — | — |
| III.09B | III | Finale B «Veglia» | finale:B | 5 | 21:17 | 0:43 | 19:16 | 0:43 |
| III.09C | III | Finale C «Controcanto» | finale:C | 5 | — | — | — | — |
| III.10 | III | Il titolo, mutato | obbligatorio | 1 | 22:00 | 0:00 | 20:00 | 0:00 |

**Insegna → verifica** (primo beat sul percorso completo; fra parentesi il primo sul minimo, se diverso):

| Meccanica | Insegnata in | Verificata in |
|---|---|---|
| Egida | I.03 | I.05 |
| Ordito | I.04 | I.06 |
| Indugio | I.04 | I.06 |
| Fuorigiri | I.05 | I.06 |
| Sfiato | I.05 | I.06 |
| Affondo | I.06 | II.01 |
| Risonanza | I.06 | II.01 |
| Infranto | I.06 | II.01 |
| Sprone | I.06 | II.01 |
| Frammento | I.07 | — |
| Cantario | I.07 | — |
| Incastona | I.07 | II.04 |
| Custodisci | I.07 | II.04 |
| Vampata | I.07 | II.07 |
| Elementi | II.01 | II.07 |
| Àncora | II.01 | III.06 |
| Cadenza | II.01 | II.07 |
| Accordo dei colori | II.02 | II.03 |
| Controcanto | II.06 (non sul minimo) | II.07 (non sul minimo) |
| Registro | II.07 | III.04 |
| Rallentamento del Registro | III.04 | — |
| Eclissi | III.06 | — |
| Chiama | III.06 | — |

**Frammenti** sul percorso minimo: F1, F4, F5, F7 · sul percorso completo: F1, F2, F3, F4, F5, F6, F7. Il primo elenco è la configurazione minima di TARGET C3.

<!-- beats:fine -->

## Perimetro

**Dentro:**
- tre eroi, ciascuno con una meccanica-firma;
- quattro incontri, un boss in due fasi;
- sette Frammenti, un puzzle, un falò, un mercante;
- tre finali e un salvataggio che è anche un oggetto narrativo (il Cantario), con l'archivio dei finali conclusi;
- al massimo 2 consumabili.

**Fuori, per scelta:**
- incontri casuali, esperienza e livelli;
- equipaggiamento, slot di potenziamento, bestiario separato;
- una seconda mossa di squadra;
- più slot di salvataggio;
- mobile e touch (vedi «Piattaforme»).

**Se il tempo sfora** (D-10), si taglia in quest'ordine: parole obbligatorie dei dialoghi; attraversamenti e regia senza testo; PV dei nemici di E2 ed E3 verso il limite basso di C8; aiuti del puzzle anticipati; testo opzionale delle ispezioni. Mai sotto i quattro incontri.

**Budget di parole (N3):** riga 1, obbligatorio sul percorso minimo ≤ 750; riga 2, letto sul percorso completo ≤ 1.200; riga 3, totale scritto (tutti i beat, i tre finali, le battute di battaglia e le varianti) ≤ 2.600; riga 4, interfaccia ≤ 400; battute di battaglia ≤ 250, al massimo 7 parole l'una. I valori attuali sono nel blocco generato qui sopra.

## I target che decidono se abbiamo fatto bene

Elenco completo, con soglie e verificatori, in `TARGET.md`. Questi sono quelli senza cui il gioco non ha senso:

| # | Domanda | Chi risponde |
|---|---|---|
| C1 | L'Ordito non mente mai? | Test di invarianti su 10.000 battaglie |
| C3/C4/C11 | Il boss premia chi usa il sistema e punisce chi lo ignora? Ogni meccanica-firma serve? | Simulatore: esperta ≥ 97 %; cieca con 7 incastonati perde ≥ 70 %; ablazione |
| M1/M2/M6 | Custodire è sostenibile, incastonare tenta, rinviare non domina? | Simulatore |
| T1 | La partita dura 15–25 minuti? | `beats.py` sul piano; telemetria dei playtest al Gate 5 |
| M3 | Fra accendere e spezzare nessuna risposta è giusta, e la terza via costa? | 5 playtester |
| M5 | La tesi arriva? | 5 playtester, rubrica scritta prima, due valutatori |

## Piano

Le date sono proposte dal produttore e vanno confermate dal cliente.

| Gate | Consegna | Criterio d'uscita | Persone esterne necessarie | Data proposta |
|---|---|---|---|---|
| 0 | One-pager, target rev. 4, decisioni, persistenza, `beats.json` con lo strumento | `beats.py` passa tutti i controlli; firme del cliente sulle decisioni marcate in `DECISIONI.md` | cliente (firme, ascolti) | 2026-12-11 |
| 1 | Motore di combattimento headless, simulatore, invarianti (consegnato; verifica e correzione in corso) | target della rev. 3, con i FAIL registrati | — | 2026-12-11 |
| 1b | Modifiche al motore della revisione (`../gate1/PIANO_1B.md`): Vampata, Àncore, Eclissi a due stadi, Controcanto, quattro incontri; politiche congelate | C1–C7, C11–C13, M1, M2 e M6–M9 della rev. 4, su simulatore e invarianti; riga «congelamento politiche» nel registro di TARGET | — | 2026-12-18 |
| 2a | Sprite, renderer, audio (in corso) | A1–A5, L2–L3; contact sheet di NOVE accanto a Kaelen e Lyra | 3 persone esterne per il contact sheet, una con esperienza di pixel art | 2026-12-18 |
| 2b | Storia, interfaccia di battaglia, esplorazione, persistenza v2, vertical slice | P8 su tre motori, T6, P5 sul prototipo della Fase 2, grey-box del puzzle (T4) | 3 playtester esterni (prima lettura di C14, M10, T4 e della tesi) | 2027-01-08 |
| 3 | Atti II e III, puzzle, falò, boss, finali | N1, N3, T3 sul testo vero; T1, T2 e T5 ricalcolati da BEATS; checklist N5 | lettore madrelingua (prima lettura), 2 revisori dell'originalità | 2027-01-22 |
| 4 | Integrazione e audit automatici | P1–P8, L1–L4, A1, A2, A6, N2, T6 | chi ha il dispositivo R1 (P3) | 2027-01-29 |
| 5 | Playtest cieco | T1–T4, C8–C10, C14–C15, M3–M5, M10–M11, N4 | 5 playtester nuovi (non quelli del Gate 2), 2 valutatori per M5, lettore madrelingua | 2027-02-05 / 2027-02-12 |

**Ruoli.** Il produttore compone (MIDI e resa con gli strumenti di `tools/audio/`), deriva gli sprite in codice, scrive gli shader e il codice; l'autore della narrativa scrive testi e `beats.json`; il cliente firma le decisioni e ascolta. Le persone esterne della tabella non possono essere sostituite né dal produttore né dal cliente (regola del verificatore in `TARGET.md`).

**Vertical slice del Gate 2b**, ridefinita perché attraversi la tesi (prod-13): titolo → E1 con F1 dentro lo scontro (incastona o custodisci, con le etichette vere) → E2 con l'Ordito oscurato (l'Àncora si prova) → Malakor ridotto: Fase 1 breve, poi Fase 2 con Ombra e Totalità sul prototipo di D-22 → scelta all'altare con la persistenza vera (avviso, cancellazione del finale A, archivio). A parte, il grey-box dell'Accordo dei colori. I 3 playtester rispondono a una domanda aperta registrata sulla scelta.

## Inventario dei contenuti

| Voce | Quantità | Note |
|---|---|---|
| Eroi | 3 | Kaelen, Lyra, NOVE |
| Nemici | 4 tipi + il boss | Sordina, Sordina di cristallo, Campanaro Sordo, Corista; Malakor con tre stati visivi (Fase 1, Fase 2, «vecchio leggero») |
| PNG | Brenn più le figure richieste da D-17 e D-25 | numero e forma dalla narrativa; basi LPC |
| Ambienti | 10 | Ponte, con la bancarella di Brenn; sagrato della Cattedrale (E2); anticamera e navata dell'Accordo (due stanze, stesso tileset); abside con la Brace d'Eco (F4, falò); retro dell'abside con il montacarichi (E3); salita del montacarichi, con la capitale sullo sfondo; Archivio; altare (Fase 1 e Fase 2 nella stessa arena, con il cielo che si apre); la capitale nella scena del finale A; discesa al buio del finale B (NARRATIVA §3, §8.2) |
| Brani | 9 più 2 varianti | titolo, Ponte, Cattedrale, battaglia, boss Fase 1, boss Fase 2 (stem allineati), falò, finale A, finale C; varianti: titolo mutato, discesa del finale B. Consegnati in fase 2a: titolo, Ponte, battaglia |
| Effetti sonori | circa 48 | 20 consegnati in fase 2a (colpi, Infranto, Risonanza incrinata, Indugio, Sprone, Sfiato, Cadenza, interfaccia, passi, campana del Ponte); restano Egida, Affondo, Fuorigiri, elementi, Vampata, incastono, Controcanto, stadi dell'Eclissi, chiamata, reazione di Malakor, dissoluzione, vetrate, Brace, montacarichi, cancellazione del Cantario, caduta delle isole |
| VFX | circa 25 | Infranto, Risonanza, elementi (3), Vampata, incastono nella lama, Controcanto, Cadenze (3), Ombra, Totalità, chiamata, reazione di Malakor, dissoluzione della Fase 2, alone e particelle, cambio di LUT, cielo che si apre, vetrate e cristalli, Brace, cancellazione riga per riga, titolo mutato, buio del finale B |
| Schermate d'interfaccia | 10 | titolo, battaglia con l'Ordito, scelta sul Frammento, Cantario con l'archivio, Lessico, Impostazioni, pausa, sconfitta e «Riprova», avviso del finale A, riconoscimenti |
| Testo | vedi N3 | conteggi nel blocco generato |

## Lista degli asset per entità

Stime in giorni di lavoro del produttore, ±50 %. Sostituiscono la stima del REPORT visivo (17–27 giorni-persona), fatta su un roster che non era quello della narrativa (prod-11).

| Entità | Base | Lavoro di derivazione | Animazioni necessarie | Stima |
|---|---|---|---|---|
| Kaelen | LPC (generatore ULPC filtrato per licenza) | rampe per materiale; lama in grigi acciaio; il Frammento fuso nella lama come strato a vista | camminata, attacco, Egida, Affondo, colpito, KO, Cadenza | 1–2 |
| Lyra | LPC | rampe per materiale | camminata, gesto sull'Ordito, colpito, KO, Cadenza | 1 |
| NOVE | Armor2 di Skorpio o Golem | ridipintura in codice | camminata, colpo, Fuorigiri e Sfiato, colpito, KO, Cadenza | 2–3 |
| Sordina | LPC Monsters, sprite in battaglia di Redshrike | rampe, animazione procedurale | inattivo, attacco, colpito, Infranto, KO | 0,5–1 |
| Sordina di cristallo | come la Sordina, rampa di cristallo dal Golem | rampe e alone | come la Sordina | 0,5–1 |
| Campanaro Sordo | LPC | derivato in scala da mini-boss | inattivo, colpo, Rintocco finale, Infranto, KO | 1–2 |
| Corista | LPC Monsters (spettro) | rampe e scala | inattivo, canto, colpito, Infranto, KO | 1–2 |
| Malakor Fase 1 | composizione LPC | battler di 96–128 px ridipinto in codice | inattivo, colpo, reazione, colpito | 3–4 |
| Malakor Fase 2 | sprite della Fase 1 | shader di dissoluzione, alone, particelle (D-22) | dissoluzione continua, colpo | 3 (timebox; ripiego 1) |
| Malakor dopo la caduta | sprite della Fase 1 | desaturazione | inattivo | 0,25 |
| Brenn e figure della capitale | LPC | rampe e abiti | camminata, inattivo, un gesto | 1–2 |
| Vetrate e cristalli dell'Accordo | shader e derivati | colore, simbolo e nota per stato | cambio di stato | 2–3 |
| Icone | game-icons.net (CC BY 3.0) | rampe a 24–32 px; Infranto, stadi dell'Eclissi, Nozione, elementi | — | 1 |
| Ritratti | nessuno | con D-20 l'Eclissi agisce su nome, sagoma ed etichette: i 3–5 giorni del REPORT non servono | — | 0 |
| Diorami degli ambienti | tile LPC (Sharm, Cavern&Ruin) e texture nostre | montaggio dei 10 ambienti (anticamera e navata con lo stesso tileset); il Ponte è in lavorazione | — | 3–5 |
| **Totale** | | | | **circa 20–30** |

## Piattaforme

| Piattaforma | Stato | Verifica |
|---|---|---|
| Chrome ed Edge desktop (Chromium), ultime due versioni stabili | supportata | BOT su Chromium; P3 sul dispositivo R1 |
| Firefox desktop, ultime due versioni | supportata | BOT su Firefox |
| Safari desktop, ultime due versioni | supportata | BOT su WebKit (che approssima Safari) e una partita a mano su un Mac prima del Gate 5 |
| Mobile e tablet, input touch | **fuori, dichiarato**: nessuna interfaccia touch e nessuna verifica | — |
| Gamepad | fuori | — |

Requisiti: finestra di almeno 1280×720, WebGL, tastiera e mouse (P7).

## Accessibilità

Lista chiusa delle opzioni e garanzie:
1. volume della musica e degli effetti, separati;
2. «Riduci lampi»: tutti i VFX rispettano P5 anche con l'opzione spenta; accesa, attenua bloom e lampi;
3. «Riduci movimento»: niente scuotimento della camera, parallasse ridotta;
4. velocità del testo (lenta, normale, istantanea); il testo bloccante avanza solo con un input;
5. tutti i comandi da tastiera (P7);
6. nessuna scelta a tempo: la battaglia è a turni senza timer, e la scelta finale non ha timer;
7. stati e debolezze leggibili senza il colore: ogni stato ha un'icona e una forma (Infranto, elementi, stadi dell'Eclissi);
8. contrasto del testo nei menu ≥ 4,5:1 (P6);
9. nella Totalità, le etichette «———» dell'eroe senza volto si possono sostituire con le sole icone dei comandi (D-20, NARRATIVA §6.5).

Fuori, per scelta: rimappatura dei tasti, un'opzione propria per la dimensione del testo.

## Telemetria dei playtest: informativa

La telemetria è **spenta per impostazione** e si accende solo con il consenso esplicito del tester, in una schermata prima della partita. Testo dell'informativa:

> Durante questa prova il gioco registra, solo su questo computer, che cosa succede nella partita: inizio e fine delle scene e degli scontri, comandi usati, Frammenti custoditi e incastonati, scelta finale, tempi di lettura e frame al secondo. Non registra nome, indirizzo, posizione né che cosa fai fuori dal gioco, e non invia niente in rete. Alla fine ti chiederemo di esportare il file e consegnarcelo; puoi rifiutare o cancellarlo con «Cancella tutti i dati».

I dati servono solo ai target TEL (`TARGET.md`) e si cancellano a fine progetto.

## Direzione degli asset

Dalla ricognizione con prove misurate; i dettagli sono nei REPORT.md di `evidence/`.

- **Visivo (D-13, D-22):** il nostro look è un **diorama di sprite in pixel con luce volumetrica e profondità di campo**:
  - famiglia LPC, ricolorata a rampe per materiale su una palette master di 42 colori più grigi acciaio;
  - diorama three.js con profondità di campo, bloom e LUT per atto;
  - Malakor Fase 2 sullo sprite della Fase 1 che si sfoglia, nella stessa arena;
  - icone da game-icons.net.
- **Musica (D-14):** leitmotiv originale in Re minore, reso con MuseScore General HQ, più il pianoforte Salamander per il falò; battaglia ed esplorazione dal «JRPG Music Pack» di Junkala (CC0), se l'ascolto lo conferma (piano B: 2–3 brani originali, 4–6 giorni); loudness −16 LUFS, true peak ≤ −1 dBTP; file Ogg Vorbis.
- **Effetti sonori (D-15):** sintesi modale nostra per cristallo, campane, carillon e servo, con strati registrati CC0/CC-BY.
- **Licenze (D-16):** CC0, PD, CC-BY, CC-BY-SA isolata, OFL, MIT. Crediti generati dai metadati.
- **Caratteri:** Cinzel per i titoli, Cormorant Garamond per la prosa, Barlow Semi Condensed per l'interfaccia. Licenza OFL da verificare al Gate 2.

## Antecedenti noti (sistemi e look)

Gli antecedenti della storia, dei nomi e del titolo sono nella sezione «Antecedenti noti» della struttura narrativa. Qui quelli dei sistemi e del look (D-28).

| Antecedente | Che cosa prendiamo | Dove divergiamo |
|---|---|---|
| Octopath Traveler | la direttiva chiede quel tipo di look (lo chiama «HD-2D», termine commerciale di Square Enix: compare solo qui, come riferimento); lo scudo che cede alle debolezze | diorama nostro su famiglia LPC; la Risonanza si incrina con l'Affondo di Kaelen, e l'Infranto si legge sull'Ordito |
| Final Fantasy X | ordine dei turni visibile, con ritardo e anticipo | Ordito deterministico con anteprima condizionale; l'Eclissi ne toglie la lettura, non i comandi |
| Final Fantasy VII e VIII | potenza che viene da cristalli o da ricordi | il Frammento si fonde nella lama e il suo testo brucia nel Cantario: si perde ciò che si è letto |
| Chrono Trigger | tecniche combinate a più personaggi | il Controcanto è tre turni fusi in una casella dell'Ordito, non un attacco combinato |
| NieR:Automata (finale E), Undertale | la cancellazione dei dati come scelta | si cancella solo il testo letto della partita, dopo un avviso fattuale; l'archivio degli altri finali resta |
| Dark Souls | il falò come luogo di sosta | la Brace salva quando i tre si siedono; al falò si stringe il patto che apre la terza via |

## Rischi principali

| Rischio | Effetto se accade | Mitigazione | Chi verifica | Si chiude al |
|---|---|---|---|---|
| Il boss è risolvibile senza le meccaniche-firma | La tesi tattica crolla | C4 con 7 incastonati; ablazione C11 | SIM | Gate 1b |
| Rinviare gli incastoni domina | Il dilemma si riduce a un clic | Vampata limitata (D-18); M6, M7 | SIM | Gate 1b |
| I derivati ridipinti in codice (NOVE, Malakor Fase 1) restano sotto la qualità degli eroi LPC | Due personaggi molto visibili stonano | NOVE pronto prima della vertical slice; contact sheet accanto a Kaelen e Lyra; ripiego scritto: NOVE dall'Armor2 ricolorato con ritocchi minimi, Malakor Fase 1 dalla composizione LPC in scala | 3 persone esterne sul contact sheet, una con esperienza di pixel art | Gate 2a |
| La Fase 2 di Malakor costa più del previsto | Slitta il Gate 2b | Timebox di 3 giorni e ripiego scritto (D-22); P5 sul prototipo | MIS (P5) | Gate 2b |
| Il tempo sfora | La partita esce dai 25 minuti della direttiva | Vincoli di D-32 controllati da `beats.py` a ogni modifica di `beats.json`; i due margini più stretti (tetto con un tentativo in più sul boss, massimo dell'Atto III) si leggono nel blocco generato e sono il primo rischio dei tempi; ordine di taglio D-10; telemetria al Gate 2 | BEATS, TEL | Gate 2b, poi Gate 5 |
| La lettura supera i tetti | Il gioco diventa una visual novel | N3 a quattro righe, controllata ora sul piano e al Gate 3 sul testo | BEATS, INK | Gate 3 |
| C sembra «il finale giusto» e A una punizione | La scelta non è una scelta | D-17; M3 riscritto; prima lettura al Gate 2b | PT | Gate 5 |
| Il finale C resta oscuro | Il vero finale non lo vede nessuno | Corista obbligatorio (D-23); M4 ad almeno 2 su 5 | PT | Gate 5 |
| La cancellazione del finale A si legge come una metafora, o il browser cancella da sé | Rabbia del giocatore, o perdita non voluta | Avviso fattuale fuori dalla storia, archivio dei finali, `persist()`, P8 su tre motori (PERSISTENZA) | BOT, PT (M11) | Gate 2b, Gate 5 |
| Il coro della Fase 2 suona finto | Il climax perde forza | Ottoni e campane in primo piano; confronto A/B alla cieca con la versione senza coro | 3 ascoltatori esterni con una domanda scritta | Gate 2a |
| Titolo o nomi della direttiva collidono con marchi o opere note | Problemi legali o di originalità | Verifica dei marchi prima del Gate 2b; alternative al cliente (REVISIONE_CLIENTE §5) | ricerca nei registri dei marchi; decisione del cliente | Gate 2b |
