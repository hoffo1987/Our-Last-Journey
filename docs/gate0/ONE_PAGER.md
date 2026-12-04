# Solaris Fracta — One-pager di design (Gate 0)

> Documento di sintesi, revisione del 4 dicembre 2026 dopo la critica a quattro lenti ([`critica/CRITICA.md`](critica/CRITICA.md)) e dopo la verifica della revisione 4 (registri in [`revisione/`](revisione/)). Il dettaglio sta in: [`NARRATIVA_STRUTTURA.md`](NARRATIVA_STRUTTURA.md) (storia, finali, sistema della memoria), [`beats.json`](beats.json) (beat sheet, unica fonte dei tempi), [`TARGET.md`](TARGET.md) (numeri e verificatori), [`PERSISTENZA.md`](PERSISTENZA.md) (salvataggi), [`../DECISIONI.md`](../DECISIONI.md) (decisioni provvisorie) e [`evidence/`](evidence/) (ricognizione degli asset). Stato: **in revisione dopo la critica**; si prosegue in via provvisoria (D-00) e le voci che richiedono un giudizio umano sono in [`../REVISIONE_CLIENTE.md`](../REVISIONE_CLIENTE.md).

## In una frase

Un JRPG da browser di venti minuti in cui **la memoria è la risorsa**. Per vincere puoi bruciare ciò che hai trovato, e alla fine decidi la stessa cosa per un'intera città.

## Che cosa deve restare al giocatore

Dopo la partita il giocatore sa dire con parole proprie perché ha scelto quel finale, e sa che gli è costato qualcosa che aveva visto e letto. L'obiettivo non è «ho battuto il boss» ma «ho deciso che cosa valeva la pena ricordare». Lo misurano M3–M5 e M11.

## Pilastri

| Pilastro | Che cosa significa in pratica | Che cosa esclude |
|---|---|---|
| **La memoria è la posta** | Sette Frammenti: custoditi danno informazione e un'Àncora contro l'Eclissi; incastonati al ritrovamento danno potenza permanente, e il loro testo brucia. La scelta si fa quando si trova il Frammento; dopo, un Frammento custodito si brucia solo in battaglia, e dà la Vampata (D-18). Il finale A cancella davvero i testi del Cantario, il finale C li sostituisce con le parole dei tre: tutti e due lo dicono prima, con un avviso fuori dalla storia (D-25). | Esperienza e livelli (D-11); qualunque crescita che renda la memoria irrilevante |
| **Il tempo si vede** | L'Ordito mostra le prossime 8 caselle e non mente (C1, D-12). Con il cursore su un'azione, mostra lo spostamento prima della conferma. | L'ordine dei turni affidato al caso; gli incontri casuali |
| **Brevità densa** | 15–25 minuti (direttiva), quattro incontri obbligatori, testo dentro i tetti di N3. Il tutorial insegna un'idea per tempo: al più 4 voci nuove in un tempo di E1. Un beat che verifica ne introduce al più 2, ogni altro beat al più 3; il boss porta al massimo tre regole nuove. `beats.py` controlla questi tetti su ogni beat. | Sistemi da gioco lungo: equipaggiamento, slot di potenziamento, bestiario separato, più slot di salvataggio |
| **Un'unica voce** | Una famiglia di sprite su una palette, un leitmotiv in Re minore, un Lessico di **al massimo 20 termini** a schermo, un solo nome per ogni cosa (D-27). | Asset da famiglie che non si parlano; sinonimi in interfaccia |
| **Fra accendere e spezzare non c'è una risposta giusta; la terza via esiste, ma costa** | A mostra il suo bene prima della scelta; B fa sentire il suo costo; C costa qualcosa sullo schermo e su un volto noto (D-17). | Un finale gratis; un finale che punisce |

## La tesi, giocata

Il dilemma finale è accendere l'Ottavo Cristallo bruciando i ricordi della capitale (A), spezzarlo e restare al buio (B), oppure raccontare (C). Il giocatore lo ha già vissuto in piccolo **sette volte**: ogni Frammento incastonato è una piccola Accensione. C, il vero finale, si apre con i sette Frammenti *trovati*, in qualunque stato, e il patto stretto al falò (D-05); all'altare la terza opzione si vede sempre e, in grigio, dice che cosa manca.

Nella Fase 2 Malakor scatena l'Eclissi di Memoria, che fa una promessa e la mantiene alla lettera: **l'Eclissi toglie informazione, mai comandi** (D-20).
1. **Ombra:** oltre le caselle tenute dalle Àncore, l'Ordito mostra solo sagome, e l'ottava casella resta buia qualunque cosa si faccia; la vita del boss sparisce, ma le due tacche delle soglie restano; le icone di stadio e l'annuncio della cancellazione, con il nome dell'eroe, si vedono anche sulle sagome; i nomi dei comandi restano.
2. **Totalità:** l'eroe con più Frammenti incastonati, annunciato due caselle prima, perde nome, sagoma ed etichette. Agisce ancora, ma senza volto: i suoi comandi diventano «———» finché un compagno non lo **chiama**, cioè compie un'azione qualsiasi che lo bersagli.

Le tre risposte anticipano i tre finali; il target M8 chiede che ciascuna, da sola, faccia vincere la Fase 2 nel 70–90 % dei casi:
- le Àncore dei Frammenti custoditi (B), provate prima in E2 ed E3 (D-19);
- la Vampata, cioè incastonare in emergenza (A): rimette in forze chi incastona e gli rende leggibili le caselle fino alla settima;
- il Controcanto sbloccato al falò (C): tre turni fusi in una casella (D-21).

## MDA

| Estetica cercata | Dinamica che la produce | Meccanica |
|---|---|---|
| **Sfida** lucida, «ho capito il sistema» | Pianificare sull'anteprima; incrinare la Risonanza e colpire durante l'Infranto | Ordito deterministico; Risonanza e Infranto; posture di Kaelen (Egida e Affondo); Indugio e Sprone di Lyra; Fuorigiri di NOVE |
| **Dilemma**, il peso di una scelta | Custodire o incastonare, a ogni Frammento, nel momento in cui lo si trova, sapendo che cosa dà ciascun lato e a quale eroe; la Vampata sotto pressione | 7 Frammenti; Nozione e Àncora contro potenza permanente; Vampata una volta per eroe per scontro |
| **Narrazione** che si scopre giocando | Il sospetto su NOVE cresce dagli indizi; il Cantario cambia | Note di NOVE, Cantario come salvataggio leggibile, Archivio dei titoli bruciati |
| **Compagnia** | Proteggere il più forte, che è anche il più fragile | Sfiato forzato di NOVE; Egida per coprirlo; Controcanto a tre |

## Struttura

Tre atti, **quattro incontri obbligatori** e nessuno opzionale (D-23):
- **E1, il Ponte:** tutorial in quattro tempi (D-24) che finisce con il Campanaro Sordo; F1 cade dentro lo scontro, e la prima scelta è anche la prima Vampata possibile; l'etichetta nomina l'eroe che riceve il Frammento.
- **E2, l'apertura della Cattedrale:** verifica dell'Atto I e prima lezione sugli elementi; dal loro primo turno le Sordine di cristallo oscurano le prime due caselle dell'Ordito, e con *n* Frammenti custoditi restano leggibili le prime *n*, con la stessa regola dell'Eclissi; ogni casella tenuta porta l'icona dell'Àncora.
- **E3, il Corista:** picco dell'Atto II, con le Sordine di cristallo come accoliti, che oscurano come in E2; anticipa in piccolo la regola di Malakor contro le ripetizioni, con la stessa chiave (lo stesso eroe che ripete la stessa abilità sullo stesso bersaglio); qui s'insegna la Cadenza; F5; il Controcanto si prova qui per chi ha il patto.
- **E4, Malakor**, in due fasi: la Fase 2 sullo stesso sprite, che si sfoglia (D-22).

Fra gli incontri: **Brenn**, il mercante dell'Atto I, che vende le vecchie tavole dei rintocchi senza saperle leggere (D-31); l'**Accordo dei colori** nella Cattedrale, con un'anticamera a tre piedistalli che insegna e la navata che chiude (D-30); il **falò** opzionale; il **montacarichi**, dopo E3, dove il party torna a vita piena prima del boss, senza ricaricare i Tonici (D-33, provvisoria); l'**Archivio** di Malakor, l'unico archivista.

La tabella dei beat, i tempi dei due percorsi, i controlli dei vincoli di D-32 e la curva d'intensità li genera `tools/gate0/beats.py` da `beats.json`: non si scrivono a mano.

<!-- beats:inizio -->
*Generato da `tools/gate0/beats.py` a partire da `docs/gate0/beats.json`: non modificare a mano, rilanciare lo strumento.*

![Curva d'intensità: percorso completo (21:50, finale C) e percorso minimo (19:57, finale B); picchi e valli calcolati sono descritti nel file](curva_intensita.svg)

**Numeri e controlli** (valori centrali delle bande di combattimento, 180 parole al minuto):

| Misura | Valore | Vincolo | Esito |
|---|---|---|---|
| Percorso completo senza sconfitte (finale C) | 21:50 | ≤ 23:00 | PASS |
| Percorso completo con un tentativo in più sulla fase più lunga del boss | 24:35 | ≤ 25:00 | PASS |
| Percorso minimo (finali A e B) | 19:56–19:57 | 17:00–21:00 | PASS |
| Atto I sul percorso completo (finali A, B, C) | 4:40 | 4:30–6:00 | PASS |
| Atto II sul percorso completo (finali A, B, C) | 8:53 | 7:00–9:00 | PASS |
| Atto III sul percorso completo (finali A, B, C) | 8:13–8:17 | 7:00–8:30 | PASS |
| Lettura sul percorso completo (caso peggiore: finale C) | 18,6 % (4:04 su 21:50) | ≤ 40 % | PASS |
| N3 riga 1: obbligatorio sul minimo (finale A) | 534 parole | ≤ 750 | PASS |
| N3 riga 2: letto sul completo (finale C) | 733 parole | ≤ 1.200 | PASS |
| N3 riga 3: totale scritto con tutte le varianti | 1.423 parole | ≤ 2.600 | PASS |
| Battute di battaglia (tutti i beat) | 226 parole | ≤ 250 | PASS |
| Incontri obbligatori | 4 (E1, E2, E3, E4) | 4, nessuno opzionale | PASS |
| Boss in due fasi, un beat per fase | E4 | fasi 1 e 2, obbligatorie | PASS |
| Combattimento ai centri delle bande (C8, C9; E1 a tempo di parete) | E1 3:00 · E2 1:30 · E3 2:00 · E4 fase 1 2:00 · E4 fase 2 2:45 | centro ± 5 s | PASS |
| Accordo dei colori al centro di T4 (somma di puzzle_s) | 3:00 | 3:00 ± 5 s | PASS |
| Voci nuove per beat (pilastro «Brevità densa») | massimo 4 nel tutorial, 2 nei beat che verificano, 3 negli altri | ≤ 4 · ≤ 2 · ≤ 3 | PASS |
| Cammino a ogni cambio di luogo (5 varianti di percorso) | 1:36 di cammino sul minimo, in 9 beat | nessun cambio di luogo a 0 s | PASS |
| Insegna prima di verifica (5 varianti di percorso) | rispettato | nessuna violazione | PASS |
| Regole nuove nel boss (percorso minimo) | 3: Registro, Eclissi, Chiama | ≤ 3 | PASS |
| Regole nuove nel boss (percorso completo) | 3: Registro, Eclissi, Chiama | ≤ 3 | PASS |
| Valle ≤ 3 fra il primo e l'ultimo picco ≥ 7 (minimo+A) | presente | presente | PASS |
| Valle ≤ 3 fra il primo e l'ultimo picco ≥ 7 (minimo+B) | presente | presente | PASS |
| Sette Frammenti, ciascuno in un solo beat prima della scelta | 7 trovati | F1–F7, una volta | PASS |
| Una sola scelta finale, sul percorso obbligatorio | 1 | 1, obbligatoria | PASS |
| Tre finali con almeno un beat ciascuno | A, B, C | A, B, C | PASS |
| Tetto efficace del completo senza sconfitte (25:00 − fase più lunga del boss − ripresa di T6) | 22:05 | completo 21:50 | margine 0:15 |
| Scenario prudente (T1): completo + una sconfitta sulla fase più lunga e ripresa, lettura a 150 parole al minuto (+0:49), un ritorno indietro (+0:40), sosta nell'Archivio (+0:12) | 26:26 | 25:00 (direttiva) | oltre di 1:26 |
| Scenario prudente con una sconfitta anche in E3 (+2:00 e la ripresa) | 28:36 | 25:00 (direttiva) | oltre di 3:36 |
| N3 riga 4: interfaccia, stima con le voci note (interfaccia bloccante (beats.json) 118 · Lessico (§12) 153 · kit, azioni ed effetti (§5.8) 125 · righe delle Nozioni (§6.3) 46 · menu, impostazioni e conferme (interfaccia.json) 127) | 569 parole | ≤ 400, misurato al Gate 3 sul testo vero | oltre il tetto: da decidere entro il Gate 3 (proposta al cliente: 600) |
| Schermate della sola build di playtest (consenso ed esportazione della telemetria), fuori dalla riga 4 | 56 parole | — | informativo |
| Atti sul minimo | I 3:46 · II 8:04 · III 8:08 | — | informativo |

Varianti di percorso: minimo + A 19:56 · minimo + B 19:57 · completo + A 21:46 · completo + B 21:47 · completo + C 21:50.

**Beat** (inizio e durata in m:ss; «—» = il beat non sta su quel percorso):

| Id | Atto | Beat | Percorso | Int. | Completo: inizio | Completo: durata | Minimo: inizio | Minimo: durata |
|---|---|---|---|---|---|---|---|---|
| I.01 | I | Vespro sul Ponte | obbligatorio | 2 | 0:00 | 0:15 | 0:00 | 0:15 |
| I.02 | I | Premessa al varco | obbligatorio | 2 | 0:15 | 0:14 | 0:15 | 0:14 |
| I.03 | I | E1, tempo 1: Kaelen solo | obbligatorio | 4 | 0:29 | 0:30 | 0:29 | 0:30 |
| I.04 | I | E1, tempo 2: entra Lyra | obbligatorio | 5 | 0:59 | 0:35 | 0:59 | 0:35 |
| I.05 | I | E1, tempo 3: cade NOVE | obbligatorio | 6 | 1:34 | 0:35 | 1:34 | 0:35 |
| I.06 | I | E1, tempo 4: il Campanaro Sordo | obbligatorio | 7 | 2:09 | 0:42 | 2:09 | 0:42 |
| I.07 | I | E1, dentro lo scontro: F1 e la prima scelta | obbligatorio | 5 | 2:51 | 0:38 | 2:51 | 0:38 |
| I.08 | I | Brenn, mercante di tavole | obbligatorio | 3 | 3:29 | 0:11 | 3:29 | 0:11 |
| I.09 | I | Brenn, seconda domanda: la tavola | opzionale | 3 | 3:41 | 0:23 | — | — |
| I.10 | I | Il parapetto: F2 | opzionale | 3 | 4:03 | 0:29 | — | — |
| I.11 | I | La campana senza batacchio | opzionale | 2 | 4:32 | 0:03 | — | — |
| I.12 | I | Uscita dal Ponte | obbligatorio | 4 | 4:35 | 0:05 | 3:41 | 0:05 |
| II.01 | II | E2: le Sordine di cristallo | obbligatorio | 6 | 4:40 | 1:30 | 3:46 | 1:30 |
| II.02 | II | Anticamera: tre piedistalli | obbligatorio | 3 | 6:10 | 1:09 | 5:16 | 1:09 |
| II.03 | II | Navata: l'Accordo dei colori | obbligatorio | 7 | 7:19 | 2:03 | 6:24 | 2:03 |
| II.04 | II | F4: la ninna nanna di vetro | obbligatorio | 4 | 9:22 | 0:27 | 8:28 | 0:27 |
| II.05 | II | Brace d'Eco: i tre si siedono | obbligatorio | 2 | 9:49 | 0:12 | 8:55 | 0:12 |
| II.06 | II | Falò: tre confidenze, F6, il patto | opzionale | 2 | 10:01 | 0:50 | — | — |
| II.07 | II | E3: il Corista | obbligatorio | 8 | 10:50 | 2:28 | 9:06 | 2:28 |
| II.08 | II | Il montacarichi | obbligatorio | 3 | 13:18 | 0:15 | 11:34 | 0:15 |
| III.01 | III | L'Archivio | obbligatorio | 5 | 13:33 | 0:14 | 11:49 | 0:08 |
| III.02 | III | F7 sul leggio | obbligatorio | 5 | 13:48 | 0:25 | 11:57 | 0:25 |
| III.03 | III | Confronto con Malakor | obbligatorio | 7 | 14:12 | 0:30 | 12:22 | 0:30 |
| III.04 | III | Malakor, fase 1: il Registro | obbligatorio | 8 | 14:42 | 2:00 | 12:52 | 2:00 |
| III.05 | III | Malakor brucia la propria memoria | obbligatorio | 9 | 16:42 | 0:11 | 14:52 | 0:11 |
| III.06 | III | Malakor, fase 2: l'Eclissi | obbligatorio | 10 | 16:53 | 2:45 | 15:03 | 2:45 |
| III.07 | III | Il boss cade | obbligatorio | 2 | 19:38 | 0:02 | 17:48 | 0:02 |
| III.08 | III | La scelta | obbligatorio | 8 | 19:40 | 1:26 | 17:50 | 1:26 |
| III.09A | III | Finale A «Mattino» | finale:A | 5 | — | — | — | — |
| III.09B | III | Finale B «Veglia» | finale:B | 5 | — | — | 19:16 | 0:41 |
| III.09C | III | Finale C «Controcanto» | finale:C | 5 | 21:07 | 0:44 | — | — |
| III.10 | III | Il titolo, mutato | obbligatorio | 1 | 21:50 | 0:00 | 19:57 | 0:00 |

**Insegna → verifica** (primo beat sul percorso completo; fra parentesi il primo sul minimo, se diverso):

| Meccanica | Insegnata in | Verificata in |
|---|---|---|
| Canto | I.02 | — |
| Accensione | I.02 | — |
| Cantario | I.02 | — |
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
| Incastona o custodisci | I.07 | II.04 |
| Vampata | I.07 | II.07 |
| Elementi e debolezze | II.01 | II.07 |
| Àncora | II.01 | II.07 |
| Accordo dei colori | II.02 | II.03 |
| Controcanto | II.06 (non sul minimo) | II.07 (non sul minimo) |
| Segnalibro | II.07 | III.04 |
| Cadenza | II.07 | III.04 |
| Registro | III.04 | — |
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

**Se il tempo sfora** (D-10), si taglia in quest'ordine: parole obbligatorie dei dialoghi; attraversamenti e regia senza testo (−10/15 s: restano pochi secondi dopo le protezioni); PV dei nemici di E2 ed E3 verso il limite basso di C8; aiuti del puzzle anticipati; testo opzionale delle ispezioni. Mai sotto i quattro incontri; non si tagliano la scelta, la discesa di B, la Fase 2 sotto 2:30, I.01 e II.08 (le immagini di D-17). Lo scenario prudente del blocco generato oggi supera 25:00: al Gate 2b la telemetria misura lettura, E1, puzzle e sconfitte, BEATS ricalcola, e se resta sopra la narrativa taglia fino a 90 parole obbligatorie; oltre, decide il cliente (`../REVISIONE_CLIENTE.md` §2).

**Budget di parole (N3):** riga 1, obbligatorio sul percorso minimo ≤ 750; riga 2, letto sul percorso completo ≤ 1.200; riga 3, totale scritto (tutti i beat, i tre finali, le battute di battaglia e le varianti) ≤ 2.600; riga 4, interfaccia ≤ 400 (tutto il testo d'interfaccia della build di gioco: schermate, Lessico, kit, righe delle Nozioni, interfaccia bloccante; l'inventario è [`interfaccia.json`](interfaccia.json)); battute di battaglia ≤ 250, al massimo 7 parole l'una. I valori attuali sono nel blocco generato qui sopra. La stima della riga 4 oggi supera il tetto: il cliente sceglie entro il Gate 3 fra un tetto a 600 e definizioni più corte (`../REVISIONE_CLIENTE.md` §2).

## I target che decidono se abbiamo fatto bene

Elenco completo, con soglie e verificatori, in `TARGET.md`. Questi sono quelli senza cui il gioco non ha senso:

| # | Domanda | Chi risponde |
|---|---|---|
| C1 | L'Ordito non mente mai? | Test di invarianti su 10.000 battaglie |
| C3/C4/C11 | Il boss premia chi usa il sistema e punisce chi lo ignora? Ogni meccanica-firma serve? | Simulatore: esperta ≥ 97 %; cieca con 7 incastonati perde ≥ 70 %; ablazione |
| M1/M2/M6 | Custodire è sostenibile, incastonare tenta, rinviare non domina? | Simulatore |
| T1 | La partita dura 15–25 minuti? | `beats.py` sul piano (caso centrale con esito; scenario prudente senza esito); telemetria dei playtest al Gate 2b e al Gate 5 |
| M3 | Fra accendere e spezzare nessuna risposta è giusta, e la terza via costa? | 5 playtester |
| M5 | La tesi arriva? | 5 playtester, rubrica scritta prima, due valutatori |

## Piano

Le date sono proposte dal produttore, vanno confermate dal cliente e **vengono dalle stime**: lavoro di ogni gate in giorni-persona, diviso fra i filoni che ci lavorano, a partire dal 2026-12-07, con i giorni dal 24 dicembre al 1º gennaio esclusi.

**Capacità.** Il produttore lavora su tre filoni in parallelo, ciascuno di circa 5 giorni-persona a settimana: **A** motore e simulatore; **B** asset e audio; **C** storia, interfaccia, esplorazione e documenti. L'autore della narrativa scrive testi e `beats.json` a parte, e non è contato qui. Le stime vengono da `../gate1/PIANO_1B.md` §8 (Gate 1b), dalla lista degli asset qui sotto, dai costi di realizzazione di `../DECISIONI.md` e, per audio e VFX, da una stima per voce: circa 1–1,5 giorni per brano, 0,5 per variante, 0,2 per effetto sonoro, 0,25–0,5 per VFX.

| Gate | Consegna | Criterio d'uscita | Persone esterne necessarie | Lavoro stimato (giorni-persona) | Filoni | Data proposta |
|---|---|---|---|---|---|---|
| 0 | One-pager, target rev. 5, decisioni, persistenza, `beats.json` con lo strumento, inventario dell'interfaccia | `beats.py` passa tutti i controlli; firme del cliente sulle decisioni marcate in `DECISIONI.md` (D-13 subito) | cliente (firme, ascolti) | 1–2 | C | 2026-12-11 |
| 1 | Motore di combattimento headless, simulatore, invarianti (consegnato; verifica e correzione in corso) | target della rev. 3, con i FAIL registrati | — | 2 | A | 2026-12-11 |
| 1b | Modifiche al motore della revisione (`../gate1/PIANO_1B.md`): Vampata, Àncore, Eclissi a due stadi, Controcanto, Cadenze su un framework, quattro incontri, ristoro prima del boss; politiche congelate | C1–C7, C11–C13, M1, M2 e M6–M9 delle rev. 4 e 5, su simulatore e invarianti, con la misura del testo precedente per C12 e M2 (b) finché la firma manca; riga «congelamento politiche» nel registro di TARGET | — | circa 32 (motore 18, framework delle Cadenze compreso; simulatore circa 14, di cui taratura 4–6 e 1 giorno di invarianti e congelamento sul motore finito) | A; C per il simulatore | 2027-01-21 (forchetta 01-20 – 01-22, con la taratura a 4–6 giorni) |
| 2a | Sprite, renderer, audio (in corso) | A1–A5, L2–L3; contact sheet di NOVE accanto a Kaelen e Lyra; nessun «HD-2D» come descrittore nel codice (riga 1 di `src/render/index.js`, orig-2); nuovi derivati LPC solo per la vertical slice ed elencati in REVISIONE_CLIENTE §2 finché D-13 non è firmata | 3 persone esterne per il contact sheet, una con esperienza di pixel art | circa 20 da qui (sprite di eroi e nemici 8–13, renderer 4–5, VFX di battaglia 4, contact sheet e ascolti 1) | B | 2027-01-15 |
| 2b | Storia, interfaccia di battaglia, esplorazione, persistenza v2 e telemetria, vertical slice | P8 su tre motori, T6, T7 sul grey-box, P5 sul prototipo della Fase 2, grey-box del puzzle (T4); consenso, esportazione e cancellazione della telemetria (BOT) | 3 playtester esterni (prima lettura di C14, M10, T4 e della tesi; prima misura TEL dei tempi per D-10) | circa 27 (interfaccia di battaglia 6, vertical slice e bot 4, esplorazione e grey-box 7, persistenza v2 e telemetria 3, strumenti e integrazione della storia 4, Malakor Fase 2 con timebox 3); circa 9 di C si anticipano a dicembre, fra i passi del simulatore | A, B, C | 2027-02-05, con una settimana per i 3 playtester |
| 3 | Atti II e III, puzzle, falò, boss, finali | N1, N3, T3 sul testo vero; T1, T2 e T5 ricalcolati da BEATS; checklist N5; citazioni di NARRATIVA §13.2 verificate dal LET sull'edizione indicata, con la pagina (orig-19) | lettore madrelingua (prima lettura e citazioni), 2 revisori dell'originalità | circa 54 (asset 18, brani 10, VFX 7, effetti sonori 5, contenuti degli Atti II e III 14) | A, B, C; B comincia dal 2027-01-18 | 2027-02-26 |
| 4 | Integrazione e audit automatici | P1–P8, L1–L4, A1, A2, A6, N2, T6 | chi ha il dispositivo R1 (P3) | circa 5 | A, C | 2027-03-05 |
| 5 | Playtest cieco | T1–T4, C8–C10, C14–C15, M3–M5, M10–M11, N4 | 5 playtester nuovi (non quelli del Gate 2), 2 valutatori per M5, lettore madrelingua | circa 5, più l'organizzazione delle sessioni | C | 2027-03-12 / 2027-03-19 |

In tutto circa 146 giorni-persona su circa 189 disponibili fra il 2026-12-07 e il 2027-03-12: il resto è il margine per le attese fra un filone e l'altro (per esempio la taratura del 1b, che aspetta il motore). **La data del Gate 1b** viene dal calendario di PIANO_1B §8: motore del filone A fino al 2027-01-12, poi in fila invarianti e congelamento, taratura e rapporto; il 2027-01-21 è il centro della stima, la forchetta va dal 20 al 22 gennaio. **Il Gate 2b resta al 2027-02-05:** comincia sulla vista del motore (PIANO_1B 1b-20), che è pronta prima della taratura, e il suo lavoro dopo i 9 giorni anticipati a dicembre (circa 18) sta nei giorni di B e C da metà gennaio e nei 6 che restano al filone A dopo il 1b, invece dei 10 di prima. Il margine c'è ma è più stretto. Se la taratura supera i 6 giorni decide il cliente (PIANO_1B §8), e la data del Gate 2b si ricalcola. **Due riduzioni di perimetro già prese** per stare nelle date: la griglia completa di M2 (128 insiemi a 400 battaglie) si lancia solo per la misura finale, e in taratura si usa una griglia ridotta (PIANO_1B S14); la taratura di M8 ha un tetto di sei giorni, oltre il quale decide il cliente con i numeri. **Ricalibrazione:** a fine Gate 1b si confronta il consuntivo con le stime di PIANO_1B §8; se lo scarto supera il 20 %, si correggono le stime e le date dei gate successivi e si avvisa il cliente.

**Ruoli.** Il produttore compone (MIDI e resa con gli strumenti di `tools/audio/`), deriva gli sprite in codice, scrive gli shader e il codice; l'autore della narrativa scrive testi e `beats.json`; il cliente firma le decisioni e ascolta. Le persone esterne della tabella non possono essere sostituite né dal produttore né dal cliente (regola del verificatore in `TARGET.md`).

**Vertical slice del Gate 2b**, ridefinita perché attraversi la tesi (prod-13): titolo → E1 con F1 dentro lo scontro (incastona o custodisci, con le etichette vere) → E2 con l'Ordito oscurato (l'Àncora si prova) → Malakor ridotto: Fase 1 breve, poi Fase 2 con Ombra e Totalità sul prototipo di D-22 → scelta all'altare con la persistenza vera (avvisi dei finali A e C, cancellazione del finale A, archivio con «Rivedi il finale»). A parte, il grey-box dell'Accordo dei colori. La build di playtest chiede il consenso alla telemetria prima della partita ed esporta il file alla fine (`PERSISTENZA.md` §9). I 3 playtester rispondono a una domanda aperta registrata sulla scelta.

## Inventario dei contenuti

| Voce | Quantità | Note |
|---|---|---|
| Eroi | 3 | Kaelen, Lyra, NOVE |
| Nemici | 4 tipi + il boss | Sordina, Sordina di cristallo, Campanaro Sordo, Corista; Malakor con tre stati visivi (Fase 1, Fase 2, il «vecchio senza ieri») |
| PNG | Brenn, la donna con il bambino (finale A), la folla della capitale | roster della narrativa (registro della narrativa, «Da girare alla produzione»); basi LPC |
| Ambienti | 10 | Ponte, con la bancarella di Brenn; sagrato della Cattedrale (E2); anticamera e navata dell'Accordo (due stanze, stesso tileset); abside con la Brace d'Eco (F4, falò); retro dell'abside con il montacarichi (E3); salita del montacarichi, con la capitale sullo sfondo; Archivio; altare (Fase 1 e Fase 2 nella stessa arena, con il cielo che si apre); la capitale nella scena del finale A; discesa al buio del finale B (NARRATIVA §3, §8.2) |
| Brani | 11 più 2 varianti | titolo, Ponte, Cattedrale, battaglia, boss Fase 1, boss Fase 2 (stem allineati), falò, finale A, finale C, fanfara della vittoria (breve, sul leitmotiv), tema dei titoli di coda (arrangiamento del leitmotiv); varianti: titolo mutato, discesa del finale B. Consegnati in fase 2a: titolo, Ponte, battaglia. Fanfara e titoli di coda li chiede la direttiva e mancavano: stima 1,5 giorni in tutto |
| Effetti sonori | circa 50 | 20 consegnati in fase 2a (colpi, Infranto, Risonanza incrinata, Indugio, Sprone, Sfiato, Cadenza, interfaccia, passi, campana del Ponte); restano Egida, Affondo, Fuorigiri, elementi, Vampata, incastono, Controcanto, stadi dell'Eclissi, chiamata, reazione di Malakor, dissoluzione, vetrate, Brace, montacarichi, cancellazione del Cantario, caduta delle isole, rintocchi della discesa di B, l'Ottavo che canta basso (C) |
| VFX | circa 34 | Infranto, Risonanza, elementi (3), Vampata, incastono nell'arma, Controcanto, Cadenze (3), Ombra, Totalità, chiamata, reazione di Malakor, dissoluzione della Fase 2, alone e particelle, cambio di LUT, cielo che si apre, vetrate e cristalli, Brace, cancellazione riga per riga, titolo mutato, buio del finale B; e le immagini che D-17 rende obbligatorie (NARRATIVA §3): isole che cedono a strappi (II.08, B) e che si posano (C), tre stati dell'Ottavo (la luce che sale in A, la venatura che si apre in B, il canto basso in C), la folla della capitale (I.01, A), la catena di lucerne sui ponti (B), il riflesso sui gradini a ogni rintocco (B), l'icona dell'Àncora sulle caselle tenute; il ristoro della salita (II.08, D-33): i tre alla ringhiera e le barre della vita che si riempiono, con le pose che gli sprite hanno già, nel costo di D-33 (0,25 giorni al Gate 2b, nella regia di II.08). Le stime in giorni del Piano non cambiano |
| Schermate d'interfaccia | 13 | titolo, battaglia con l'Ordito, scelta sul Frammento, Cantario con l'archivio e «Rivedi il finale», Lessico, Impostazioni, pausa, sconfitta e «Riprova» (con le due voci dopo la Fase 2), avviso del finale A, avviso del finale C, riconoscimenti; nella sola build di playtest, consenso alla telemetria ed esportazione dei dati |
| Testo | vedi N3 | conteggi nel blocco generato; il testo d'interfaccia è inventariato in [`interfaccia.json`](interfaccia.json) e `beats.py` ne stima la riga 4 |

## Lista degli asset per entità

Stime in giorni di lavoro del produttore, ±50 %. Sostituiscono la stima del REPORT visivo (17–27 giorni-persona), fatta su un roster che non era quello della narrativa (prod-11).

| Entità | Base | Lavoro di derivazione | Animazioni necessarie | Stima |
|---|---|---|---|---|
| Kaelen | LPC (generatore ULPC filtrato per licenza) | rampe per materiale; lama in grigi acciaio; il Frammento fuso nella lama come strato a vista | camminata, attacco, Egida, Affondo, colpito, KO, Cadenza | 1–2 |
| Lyra | LPC | rampe per materiale; il Frammento fuso nella spola come venatura a vista (NARRATIVA §6.2) | camminata, gesto sull'Ordito, colpito, KO, Cadenza | 1–1,5 |
| NOVE | Armor2 di Skorpio o Golem | ridipintura in codice; il Frammento fuso nella piastra come venatura a vista | camminata, colpo, Fuorigiri e Sfiato, colpito, KO, Cadenza | 2–3 |
| Sordina | LPC Monsters, sprite in battaglia di Redshrike | rampe, animazione procedurale | inattivo, attacco, colpito, Infranto, KO | 0,5–1 |
| Sordina di cristallo | come la Sordina, rampa di cristallo dal Golem | rampe e alone, in tre colori (rossa, gialla, azzurra: NARRATIVA §8.2, II.01) | come la Sordina | 0,5–1 |
| Campanaro Sordo | LPC | derivato in scala da mini-boss | inattivo, colpo, Rintocco finale, Infranto, KO | 1–2 |
| Corista | LPC Monsters (spettro) | rampe e scala | inattivo, canto, colpito, Infranto, KO | 1–2 |
| Malakor Fase 1 | composizione LPC | battler di 96–128 px ridipinto in codice | inattivo, colpo, reazione, colpito | 3–4 |
| Malakor Fase 2 | sprite della Fase 1 | shader di dissoluzione, alone, particelle (D-22) | dissoluzione continua, colpo | 3 (timebox; ripiego 1) |
| Malakor dopo la caduta | sprite della Fase 1 | desaturazione | inattivo | 0,25 |
| Brenn, la donna con il bambino (finale A) e figure della capitale | LPC | rampe e abiti | camminata, inattivo, un gesto | 1–2 |
| Folla della capitale (I.01, la fila con fagotti e lampade spente che attraversa il Ponte; finale A) | figure della riga sopra | file di sagome in profondità, varianti di colore e di passo; lampade spente come oggetto in mano | camminata in fila, inattivo | 1–2 |
| Isole sospese e Ottavo Cristallo | diorama e shader | isole che cedono a strappi e che si posano sul quarzo; tre stati dell'Ottavo (luce che sale, venatura che si apre, canto basso) | caduta, posa, tre stati | 2–3 |
| Catena di lucerne sui ponti (finale B) | particelle e luci | — | accensione in sequenza | 0,5 |
| Vetrate e cristalli dell'Accordo | shader e derivati | colore, simbolo e nota per stato | cambio di stato | 2–3 |
| Icone | game-icons.net (CC BY 3.0) | rampe a 24–32 px; Infranto, stadi dell'Eclissi, Nozione, elementi | — | 1 |
| Ritratti | nessuno | con D-20 l'Eclissi agisce su nome, sagoma ed etichette: i 3–5 giorni del REPORT non servono | — | 0 |
| Diorami degli ambienti | tile LPC (Sharm, Cavern&Ruin) e texture nostre | montaggio dei 10 ambienti (anticamera e navata con lo stesso tileset); il Ponte è in lavorazione | — | 3–5 |
| **Totale** | | | | **circa 24–36** |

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
9. nella Totalità, le etichette «———» dell'eroe senza volto si possono sostituire con le sole icone dei comandi (D-20, NARRATIVA §6.5);
10. nella discesa al buio del finale B, a ogni rintocco un riflesso tenue corre sui gradini verso la campana: chi non sente o gioca senza audio ha la stessa indicazione, e la scena resta buia e senza interfaccia (NARRATIVA §3).

Fuori, per scelta: rimappatura dei tasti, un'opzione propria per la dimensione del testo.

## Telemetria dei playtest: informativa

La telemetria è **spenta per impostazione** e si accende solo con il consenso esplicito del tester, in una schermata prima della partita. Testo dell'informativa:

> Durante questa prova il gioco registra, solo su questo computer, che cosa succede nella partita: inizio e fine delle scene e degli scontri, comandi usati, Frammenti custoditi e incastonati, scelta finale, tempi di lettura e frame al secondo. Non registra nome, indirizzo, posizione né che cosa fai fuori dal gioco, e non invia niente in rete. Alla fine ti chiederemo di esportare il file e consegnarcelo; puoi rifiutare o cancellarlo con «Cancella tutti i dati».

I dati servono solo ai target TEL (`TARGET.md`) e si cancellano a fine progetto. Dove si salvano, quanto pesano al massimo, come si esportano come file e come si cancellano è scritto in `PERSISTENZA.md` §9; i testi delle due schermate (consenso ed esportazione) sono in `interfaccia.json`, e il tester riceve questa informativa per iscritto prima della sessione. Un test BOT al Gate 2b verifica che senza consenso non si scriva niente e che «Cancella tutti i dati» tolga anche la telemetria.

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
| Octopath Traveler | la direttiva chiede quel tipo di look (lo chiama «HD-2D», termine commerciale di Square Enix: come descrittore compare solo qui, come riferimento; il criterio d'uscita della fase 2a lo nomina solo per toglierlo dal codice); lo scudo che cede alle debolezze | diorama nostro su famiglia LPC; la Risonanza si incrina con l'Affondo di Kaelen, e l'Infranto si legge sull'Ordito |
| Final Fantasy X | ordine dei turni visibile, con ritardo e anticipo | Ordito deterministico con anteprima condizionale; l'Eclissi ne toglie la lettura, non i comandi |
| Final Fantasy VII e VIII | potenza che viene da cristalli o da ricordi | il Frammento si fonde nella lama e il suo testo brucia nel Cantario: si perde ciò che si è letto |
| Chrono Trigger | tecniche combinate a più personaggi | il Controcanto è tre turni fusi in una casella dell'Ordito, non un attacco combinato |
| NieR:Automata (finale E) | la cancellazione dei dati come scelta | si cancella solo il testo letto della partita, dopo un avviso fattuale; l'archivio degli altri finali resta |
| Undertale | il salvataggio come parte della storia; il segno permanente fuori dalla partita: il gioco ricorda che cosa hai fatto anche dopo la fine | la voce A dell'archivio resta «senza testi» per sempre e il titolo cambia secondo il finale concluso, ma una nuova partita ritrova i Frammenti, nessun personaggio ricorda le partite precedenti e il gioco non giudica il giocatore (NARRATIVA §13.1) |
| Dark Souls | il falò come luogo di sosta: ci si siede per riposare e salvare | al falò i tre si fanno confidenze, la Brace risponde al canto, e lì si stringe il patto che apre la terza via; il falò è uno solo e non riporta in vita nessun nemico. La parentela della scelta finale («riaccendere» o «lasciar spegnere») è dichiarata in NARRATIVA §13.1 |
| OneShot (2016) | si porta una luce in cima a una torre e si sceglie fra rimetterla al suo posto e spezzarla; un vero finale che dipende da ciò che si è fatto; in più, una fine che non si rifà alla leggera e qualcosa che resta sul dispositivo | la somiglianza della luce in cima alla torre viene dalla direttiva (accendere o spezzare l'Ottavo Cristallo); da noi la luce si paga con la memoria della città, e la terza via si apre nella stessa partita con i Frammenti trovati e il patto. Nessuno si rivolge al giocatore e nessuno sa di essere in un gioco: ciò che resta dopo A è un fatto dell'archivio (titoli senza testo), non un personaggio che ricorda. Stesse somiglianze di NARRATIVA §13.1; dichiarata in N5 per i revisori dell'originalità |

## Rischi principali

| Rischio | Effetto se accade | Mitigazione | Chi verifica | Si chiude al |
|---|---|---|---|---|
| Il boss è risolvibile senza le meccaniche-firma | La tesi tattica crolla | C4 con 7 incastonati; ablazione C11 | SIM | Gate 1b |
| Rinviare gli incastoni domina | Il dilemma si riduce a un clic | Vampata limitata (D-18); M6, M7 | SIM | Gate 1b |
| I derivati ridipinti in codice (NOVE, Malakor Fase 1) restano sotto la qualità degli eroi LPC | Due personaggi molto visibili stonano | NOVE pronto prima della vertical slice; contact sheet accanto a Kaelen e Lyra; ripiego scritto: NOVE dall'Armor2 ricolorato con ritocchi minimi, Malakor Fase 1 dalla composizione LPC in scala | 3 persone esterne sul contact sheet, una con esperienza di pixel art | Gate 2a |
| La Fase 2 di Malakor costa più del previsto | Slitta il Gate 2b | Timebox di 3 giorni e ripiego scritto (D-22); P5 sul prototipo | MIS (P5) | Gate 2b |
| Il tempo sfora | La partita esce dai 25 minuti della direttiva | Vincoli di D-32 controllati da `beats.py` a ogni modifica di `beats.json`, con combattimento e puzzle ai centri delle bande di TARGET e un tempo di cammino per ogni cambio di luogo; il tetto efficace (25:00 meno la fase più lunga) è tracciato nella curva; lo scenario prudente si pubblica senza esito e oggi supera 25:00. Regola di D-10 decisa ora: misura TEL al Gate 2b, poi la leva (1) fino a 90 parole, poi il cliente; la leva che raccomando al cliente è in `../REVISIONE_CLIENTE.md` §2 | BEATS, TEL, cliente | Gate 2b, poi Gate 5 |
| La lettura supera i tetti | Il gioco diventa una visual novel | N3 a quattro righe, controllata ora sul piano e al Gate 3 sul testo | BEATS, INK | Gate 3 |
| Il testo d'interfaccia (riga 4 di N3) supera 400 parole | Definizioni tagliate in fretta al Gate 3, o un'interfaccia che non spiega | Inventario in `interfaccia.json`, stima di BEATS a ogni esecuzione; il cliente sceglie entro il Gate 3 fra un tetto a 600 e definizioni più corte | BEATS, INK, cliente | Gate 3 |
| Le date del Piano non reggono | Gate in ritardo a catena | Date ricavate dalle stime e dalla capacità dei tre filoni; consuntivo del Gate 1b confrontato con PIANO_1B §8 e ricalibrazione se lo scarto supera il 20 % | produttore, cliente | Gate 1b |
| C sembra «il finale giusto» e A una punizione | La scelta non è una scelta | D-17; M3 riscritto; prima lettura al Gate 2b | PT | Gate 5 |
| Il finale C resta oscuro | Il vero finale non lo vede nessuno | Corista obbligatorio (D-23); M4 ad almeno 2 su 5 | PT | Gate 5 |
| La cancellazione del finale A si legge come una metafora, o il browser cancella da sé | Rabbia del giocatore, o perdita non voluta | Avviso fattuale fuori dalla storia, archivio dei finali, `persist()`, P8 su tre motori (PERSISTENZA) | BOT, PT (M11) | Gate 2b, Gate 5 |
| Il coro della Fase 2 suona finto | Il climax perde forza | Ottoni e campane in primo piano; confronto A/B alla cieca con la versione senza coro | 3 ascoltatori esterni con una domanda scritta | Gate 2a |
| Titolo o nomi della direttiva collidono con marchi o opere note | Problemi legali o di originalità | Verifica dei marchi prima del Gate 2b; alternative al cliente (REVISIONE_CLIENTE §5) | ricerca nei registri dei marchi; decisione del cliente | Gate 2b |
