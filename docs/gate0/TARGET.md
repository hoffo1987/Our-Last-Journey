# Solaris Fracta — Target numerici (Gate 0)

> **Revisione 5** (4 dicembre 2026, dopo la verifica avversariale della revisione 4: tempi legati ai centri delle bande, scenario prudente, riga 4 di N3 contata, regola unica dell'ottava casella, stato d'ingresso al boss, coerenza delle soglie SIM, misure TEL e PT riallineate; registro in §9.2). Ripresa lo stesso giorno dopo la riverifica: lo stato d'ingresso al boss poggia sul ristoro di D-33 e la coerenza delle soglie comprende M2 (a) a k = 7 (ultime due righe di §9.2); C10 è registrato come allentamento, con firma (riga di C10 in §9.2, corretta sul posto). **Revisione 4** (stesso giorno, dopo la critica a quattro lenti: `critica/CRITICA.md`; decisioni D-17…D-32 in `../DECISIONI.md`). Revisione 3: fissato N3 dal budget della struttura narrativa. Revisione 2: aggiunto C12, allineati T2 e T5 al beat sheet. Revisione 1: bozza del produttore, dichiarata prima di avere numeri reali.
>
> **Regola dei cambiamenti.** Un target si cambia solo con una riga nel registro in fondo (§9): data, rilievo che lo motiva, e se il cambiamento **stringe**, **allenta**, è una **precisazione** (stessa soglia, stessa quantità, misura definita meglio) o una **misura cambiata** (cambia la quantità misurata o la politica che la misura: si scrive la motivazione e, quando si può, si misurano la vecchia e la nuova sugli stessi semi). Un allentamento e una misura cambiata valgono solo dopo la firma del cliente (`../REVISIONE_CLIENTE.md` §2); una riga che stringe e allenta insieme è un allentamento. Finché la firma manca, al Gate 1b si misura il testo nuovo e il risultato si registra come provvisorio (D-00), accanto alla misura con il testo precedente quando cambia la quantità. Nessun target si cambia dopo una misura per far passare un gate.
>
> **Quale revisione si misura dove.** I risultati del Gate 1 v1 (`../gate1/BILANCIAMENTO.md`) restano registrati contro la revisione 3, con i loro FAIL (C7, margine di C3 con la Vampata). I target delle revisioni 4 e 5 si misurano dal Gate 1b in poi.

**Regola del verificatore.** Ogni riga nomina chi o che cosa decide, e il verificatore deve poter decidere da solo: uno strumento con una soglia, oppure un gruppo di persone con una procedura scritta prima della misura. Il produttore e il cliente non sono mai verificatori da soli.

Legenda: **SIM** simulatore headless di combattimento · **INV** test di invarianti (fast-check) · **BOT** bot Playwright sul gioco reale · **INK** checker del grafo narrativo · **BEATS** `tools/gate0/beats.py` su `beats.json` · **MIS** strumento di misura (ffmpeg, Chrome trace, axe-core, `reuse lint`, analisi dei lampi di §6) · **TEL** telemetria dei playtest (locale, con consenso) · **PT** osservazione e questionario dei playtester · **LET** lettore madrelingua esterno · **RO** revisori dell'originalità (§4, N5).

## 0. Definizioni

- **Incontro.** Un combattimento con la schermata di battaglia, dall'ingresso alla vittoria o alla sconfitta del party. Le ondate di uno stesso combattimento non sono incontri separati. In `beats.json` ogni incontro ha un id: **E1** Ponte (tutorial a ondate, finisce con il Campanaro Sordo), **E2** apertura della Cattedrale, **E3** il Corista, **E4** Malakor, in due fasi (D-23). E2 ed E3 sono gli **incontri normali**. E1 ha una banda propria ed è esentato dai target degli incontri normali.
- **Percorso minimo e percorso completo.** Come in `beats.json`: il minimo somma i beat obbligatori e il più lungo fra i finali A e B; il completo somma obbligatori, opzionali e il più lungo fra A, B e C. I tempi si calcolano ai valori centrali delle bande di combattimento (C8, C9) e del puzzle (T4), a 180 parole al minuto, con 15 s per ogni decisione su un Frammento e 60 s per la scelta finale. BEATS controlla che i valori di `beats.json` stiano a quei centri (±5 s): per E2, E3 e le fasi del boss il `combattimento_s`; per E1 la durata intera dei suoi beat, perché F1 cade dentro lo scontro (C8). Ogni cambio di luogo deve avere un tempo di cammino (T7).
- **Tentativo.** Dall'ingresso nell'incontro (per il boss, nella fase) alla vittoria o alla sconfitta. Un **tentativo perso** finisce con una sconfitta. Nei vincoli di D-32, **«un tentativo in più»** vuol dire una sola sconfitta in tutta la partita, sulla fase più lunga del boss: è il caso peggiore di una sconfitta sola, perché nessun altro incontro dura di più. Due o più sconfitte non stanno nel vincolo di BEATS: le misura T1 con TEL, e BEATS pubblica lo **scenario prudente** (riga informativa del one-pager: una sconfitta sul boss con la ripresa, lettura a 150 parole al minuto, un ritorno indietro, la sosta nell'Archivio; poi lo stesso con una sconfitta anche in E3).
- **Testo bloccante.** Una finestra di testo che ferma l'avanzamento finché il giocatore non la chiude o non sceglie: dialoghi, testi dei Frammenti inevitabili, etichette delle scelte, avviso del finale A. Le battute di battaglia (al massimo 7 parole, non fermano l'azione) non sono testo bloccante. L'**interfaccia di consultazione** (Lessico, descrizioni delle azioni, righe delle Nozioni, menu, Impostazioni, conferme) non blocca, ma conta nella riga 4 di N3.
- **Configurazioni di riferimento** (per tutti i target SIM).
  - **Minima:** i Frammenti che stanno sul percorso minimo (li elenca BEATS, nel blocco generato del one-pager, alla riga «Frammenti sul percorso minimo»), niente falò, quindi niente Controcanto.
  - **Completa:** tutti e sette i Frammenti, falò completo (Controcanto disponibile).
  - In entrambe, la politica esperta incastona dal menu secondo una ricetta fissa: **2 Frammenti nella minima, 3 nella completa**, scelti da una regola scritta in `sim/policies.js` prima del congelamento. Gli altri restano custoditi. **Le politiche media, cieca e casuale seguono la stessa ricetta**, tranne la cieca in C4 (7 incastonati). La veglia non conta: è una battuta senza effetto (D-21).
- **Stato d'ingresso al boss** (uno solo, per tutti i target SIM sul boss: C3, C4, C5, C11, C12, M1, M2, M6, M7, M8, M9). Boss isolato; eroi a vita piena, perché al montacarichi (II.08), dopo E3 e prima dell'Atto III, il gioco li rimette in forze (`../DECISIONI.md` D-33, provvisoria; `../gate1/PIANO_1B.md` §4 punto 12); 2 Tonici; Cadenze e calore di NOVE a zero, come all'inizio di ogni scontro; nessuna Vampata usata; patto del falò secondo la configurazione. I 2 Tonici sono il caso migliore: né la Brace né il ristoro li ricaricano, e chi li spende in E2 o E3 arriva con meno. La catena E1→E4 si usa solo per C6; C3 giocato in catena, con i Tonici che la catena lascia, si riporta accanto, come informazione.
- **Coerenza delle soglie SIM.** Tre Frammenti della ricetta, ciascuno al più di 6 punti (M7), non possono portare l'esperta da M1 a C3 se la distanza supera 18 punti. Per questo vale, e si verifica sui target prima del congelamento e sulle misure al Gate 1b: **C3 (completa) − minimo di M1 ≤ 3 × tetto di M7**. Oggi: 97 − 79 = 18 ≤ 18; con la riserva di C3 a 95 % (`../REVISIONE_CLIENTE.md` §2) il margine sale a 2 punti. **M2 (a) a k = 7.** A k = 0 e a k = 7 la curva di M2 ha un solo insieme: k = 0 è la misura di M1, e l'insieme di k = 7 contiene la ricetta di C3 più gli altri quattro Frammenti incastonati. M2 (a) vuole k = 7 entro 12 punti da k = 0, quindi k = 7 ≤ M1 + 12; C3 vuole la ricetta ≥ 97. Ne segue che incastonare anche i quattro Frammenti fuori ricetta deve togliere almeno 97 − (M1 + 12) punti: **almeno 6 con M1 = 79**, almeno zero (effetto nullo o negativo) con M1 = 85; con la riserva di C3 a 95 %, almeno 4 con M1 = 79. Per il design è plausibile (con sette incastonati la Fase 2 non ha Àncore, e la cancellazione colpisce chi ha più incastoni: C4, M9), ma è un vincolo vero, e la taratura lo controlla sulle misure come quello di M7 (`../gate1/PIANO_1B.md` S5, S14). Se una misura viola uno dei due conti, si scrive in BILANCIAMENTO quale effetto non si somma; non si cambia un target dopo la misura. **Che cosa dice il conto sul dilemma.** Per l'esperta, tre incastoni scelti bene valgono fino a 18 punti: è voluto, perché C3 misura che il boss si vince usando il sistema, non che incastonare sia inutile. «Incastonare tenta, ma non risolve» lo misura M2 sulla media di tutti gli insiemi, non sulla ricetta migliore; il prezzo dell'incastono sta fuori da C3: il testo che brucia, la Totalità che toglie il volto a chi ha più incastoni, la quota di sconfitte in Fase 2 che non cala (M2 c), e C12, che misura la difficoltà con una politica che non conosce la ricetta.
- **Politiche** (in `sim/policies.js`; decidono solo da ciò che il giocatore vede).
  - **Esperta:** usa tutto il sistema.
  - **Media:** orizzonte di una mossa, legge solo le prime 3 caselle dell'Ordito, non incastona mai a caso: segue la ricetta della configurazione.
  - **Cieca** (in BILANCIAMENTO detta anche greedy): ignora l'Ordito e l'Infranto; attacca e cura.
  - **Casuale:** sceglie a caso fra le azioni lecite.
- **Congelamento delle politiche.** Al Gate 1b, prima di toccare qualunque numero del boss, si aggiunge al registro (§9) una riga «congelamento politiche» con lo sha256 di `sim/policies.js` e l'hash del commit. Dopo, ogni modifica al codice delle politiche richiede una riga nuova con la motivazione, e tutte le misure SIM fatte prima si ripetono.
- **Playtester.** Sempre 5 per i target PT del Gate 5. Al Gate 2 sono 3, e i loro risultati sono una prima lettura, non un esito.

## 1. Tempo e ritmo

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| T1 | Durata della prima partita (mediana), dal primo comando dopo «Nuova partita» ai titoli di coda, sconfitte comprese, pause escluse | 15–25 min (direttiva). In anticipo, su `beats.json`: percorso completo senza sconfitte ≤ 23:00; percorso completo con un tentativo in più (una sola sconfitta, sulla fase più lunga del boss, §0) ≤ 25:00; percorso minimo 17:00–21:00 (D-32). Lo scenario prudente di BEATS si pubblica senza esito; se supera 25:00, si applica la regola di `../DECISIONI.md` D-10 | BEATS (0, 2, 3); TEL, PT (5) | 0, 5 |
| T2 | Durata per atto sul percorso completo, senza tentativi persi | I 4:30–6:00 · II 7:00–9:00 · III 7:00–8:30 | BEATS (0, 3); TEL (5): per ciascun atto, solo sui tester che in quell'atto completano tutti i contenuti opzionali, con i tentativi persi esclusi | 0, 5 |
| T3 | Quota del tempo passata a leggere | ≤ 40 % del percorso completo. **Evento TEL:** il gioco registra l'apertura e la chiusura di ogni finestra di testo bloccante del percorso giocato, nodi facoltativi compresi (falò, ispezioni); la quota è la somma delle durate divisa per il tempo di gioco della stessa partita, pause escluse. È la stessa quantità che BEATS e INK calcolano sul percorso completo | BEATS e INK (parole ÷ 180 al minuto); TEL | 0, 3, 5 |
| T4 | Accordo dei colori (puzzle della Cattedrale) | mediana 2–4 min; nessun tester oltre 8 min. Il modello usa il centro, 3:00 | BEATS (somma di `puzzle_s` al centro, 0); grey-box al Gate 2 con 3 tester (TEL, PT); TEL, PT al Gate 5 | 0, 2, 5 |
| T5 | Incontri | 4 obbligatori (E1–E4), nessuno opzionale, nessuno casuale; E1 conta come uno | BEATS (controllo «incontri obbligatori»), INK | 0, 3 |
| T6 | Ripresa dopo una sconfitta | tra l'evento di sconfitta e il primo comando accettato nel nuovo tentativo ≤ 10 s, senza dialoghi già visti, con il bot che sceglie «Riprova» (o, dopo una sconfitta in Fase 2, le sue due voci «Dalla Fase 2» e «Dall'inizio dello scontro», misurate entrambe) al primo fotogramma utile | BOT; TEL riporta il valore umano senza soglia | 2, 4 |
| T7 | Cammino fra ambienti | ogni cambio di luogo in `beats.json` ha un tempo di cammino; sul gioco, per ogni beat, il cammino misurato dal bot sul tragitto più breve (senza ispezioni né soste) non supera `attraversamento_s` del beat di oltre 2 s, e ogni passaggio fra due ambienti contigui senza testo dura ≤ 8 s | BEATS (0); BOT sul grey-box (2) e sul gioco (3) | 0, 2, 3 |

## 2. Combattimento (prove sul simulatore al Gate 1b, poi sul gioco reale)

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| C1 | **L'Ordito non mente** | (a) con un'azione sotto il cursore, l'anteprima mostrata coincide con l'ordine eseguito fino all'input successivo; (b) ogni azione nemica che sposta l'ordine si vede sull'Ordito appena entra nelle 8 caselle; le icone di stadio dell'Eclissi e il segno della cancellazione con il nome dell'eroe si vedono anche su una casella a sagoma, e le due tacche delle soglie restano quando la vita di Malakor sparisce (l'oracolo lo controlla anche con zero Àncore); (c) i turni saltati occupano la loro casella; (d) i Frammenti non toccano la velocità; (e) le reazioni di Malakor sono immediate e senza casella, e l'anteprima della mossa che le provoca ne mostra già l'effetto sull'ordine. 0 discrepanze su 10.000 battaglie seedate, con un oracolo che confronta anteprima ed esecuzione a ogni input | INV | 1b |
| C2 | Determinismo dell'ordine dei turni | il caso tocca solo i danni (varianza ±5 %, critici), mai l'ordine né la velocità | INV (stesso seme + stessi input ⇒ stessa partita) | 1b |
| C3 | Boss, politica esperta | in ciascuna delle due configurazioni di riferimento, dallo stato d'ingresso di §0: vince ≥ 97 %, con margine di PV mediano nelle vittorie 15–35 %. Si riporta accanto, senza soglia, la configurazione minima a k = 0 (niente incastoni), che misura la distanza vera fra chi custodisce tutto e la ricetta. La difficoltà la misura C12, non C3. Riserva chiesta al cliente prima del congelamento: ≥ 95 % (§9.2) | SIM | 1b |
| C4 | Boss, politica cieca con **7 Frammenti incastonati** dal menu | perde ≥ 70 % | SIM | 1b |
| C5 | Boss, politica casuale, configurazione completa | vince ≤ 5 % | SIM | 1b |
| C6 | Scala della difficoltà: politica cieca, configurazione minima | E1 vince ≥ 95 % · E2 60–80 % · E3 25–40 % · boss ≤ 30 % | SIM | 1b |
| C7 | Valore dell'Infranto: in E2 ed E3, configurazione minima, esperta contro esperta che non cerca l'Infranto | durata −25/−40 % **e** danno subito −30/−50 % | SIM | 1b |
| C8 | Durata degli incontri (giocatore umano, mediana) | E1 2:30–3:30 · E2 1:00–2:00 · E3 1:30–2:30. E1 si misura dall'ingresso alla vittoria, lettura e decisione su F1 comprese, perché F1 cade dentro lo scontro; in E2 ed E3 le decisioni sui Frammenti cadono dopo la vittoria | BEATS (centri, 0); TEL | 0, 5 |
| C9 | Durata del boss (umano, mediana del tentativo vinto) | totale 4:00–5:30; Fase 1 1:30–2:30; Fase 2 2:30–3:00 | BEATS (centri, 0); TEL | 0, 5 |
| C10 | Sconfitte prima della vittoria sul boss | 0–2 (mediana 0–1). Dopo una sconfitta si riparte dall'inizio della fase in corso o, in Fase 2, a scelta dall'inizio dello scontro (D-26) | TEL, PT | 5 |
| C11 | Ablazione delle meccaniche-firma (postura di Kaelen, manipolazione dell'Ordito di Lyra, Fuorigiri di NOVE), boss, esperta, configurazione completa | togliendone una qualsiasi, l'esperta vince ≤ 50 %; con una sola delle tre attiva, vince ≤ 30 %; il calo di vittorie dovuto alla meccanica più forte non supera il doppio del calo dovuto alla più debole | SIM | 1b |
| C12 | **Proxy di difficoltà (SIM):** politica media, configurazione minima, primo tentativo | vince il boss nel 45–70 % | SIM | 1b |
| C13 | Ordito e Àncore | l'Ordito ha sempre 8 caselle; le Àncore sono al massimo 7. **Dall'inizio dell'Ombra alla caduta di Malakor l'ottava casella è buia in ogni stato**, anche durante la Vampata e la tregua del Controcanto. In Ombra, con n Àncore restano leggibili le prime n caselle; la Vampata (fino al prossimo turno di chi incastona) e la tregua del Controcanto rendono leggibili le prime sette. In E2 ed E3 le Sordine di cristallo oscurano le caselle 1 e 2 dal loro primo turno; con n Frammenti custoditi restano leggibili le prime n delle due, con la stessa regola dell'Ombra. Ogni casella tenuta da un'Àncora porta l'icona dell'Àncora per tutto lo scontro. Icone di stadio, segno della cancellazione con il nome dell'eroe e tacche delle soglie si disegnano anche sulle sagome | INV | 1b |
| C14 | Il combattimento è stato capito | nel primo tentativo di E2, che non ha aiuti (il comando consigliato si evidenzia solo nei tempi di E1), almeno il 70 % dei tester provoca almeno un Infranto e usa almeno un Indugio **entro i primi 9 turni del party** (tre giri; il numero è fissato qui, prima del test) | TEL | 2, 5 |
| C15 | Difficoltà percepita del boss | mediana 3 o 4 su una scala da 1 a 5 | PT | 5 |

## 3. Tesi: la memoria come risorsa

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| M1 | **Custodire è sostenibile:** esperta senza alcun Frammento incastonato, configurazione completa | vince il boss nel 79–85 % (il minimo viene dalla coerenza delle soglie, §0) | SIM | 1b |
| M2 | **Incastonare tenta, ma non risolve:** curva per k = 0…7 Frammenti incastonati dal menu prima del boss (esperta, configurazione completa; per ogni k, media su tutti gli insiemi di k Frammenti) | (a) fra il punto più alto e il più basso della curva ci sono al massimo 12 punti di vittoria; (b) a k = 7 la Fase 1 dura il 15–30 % in meno che a k = 0; (c) la quota di sconfitte che avvengono in Fase 2 non cala al crescere di k | SIM | 1b |
| M3 | Fra accendere e spezzare non c'è una risposta giusta; la terza via costa | (a) A e B sono scelti ciascuno da almeno un tester, contando la scelta di chi sceglie A o B e, per chi sceglie C, la risposta alla domanda «fra accendere e spezzare, quale avresti scelto?», fatta dopo il finale; (b) alla domanda «fra accendere e spezzare c'era una scelta giusta?» almeno 3 su 5 rispondono «no» o «dipende»; (c) fra i tester che scelgono C, almeno 3 sanno nominare il costo alla domanda «il terzo finale è costato qualcosa?»; se meno di 3 scelgono C, la parte (c) si registra senza esito | PT | 5 |
| M4 | Il vero finale è scopribile | almeno 2 tester su 5 arrivano all'altare al primo giro con C disponibile (condizioni di D-05 soddisfatte), che lo scelgano o no; almeno 3 su 5 sanno dire che cosa serviva per sbloccarlo | PT, TEL | 5 |
| M5 | La tesi arriva | rubrica scritta prima del test con tre elementi: (1) bruciare la memoria compra sollievo o potenza; (2) il costo è ciò che si è letto; (3) esiste una via di trasmissione, il racconto. Passa il tester che ne nomina almeno due. Due valutatori indipendenti leggono la trascrizione; se non sono d'accordo, il tester non passa. Soglia: almeno 3 su 5 | PT | 5 |
| M6 | La strategia del rinvio non domina | la politica che custodisce tutto e incastona in battaglia sotto il 30 % di PV non supera di oltre 5 punti di vittoria la migliore politica a k fisso | SIM | 1b |
| M7 | Ogni Frammento pesa | per ciascun Frammento, a parità del resto, custodito e incastonato differiscono al massimo di 6 punti di vittoria sul boss | SIM | 1b |
| M8 | Le tre risposte all'Eclissi valgono | configurazione completa con la ricetta (3 incastonati, quindi 4 Àncore e al più 3 Vampate, una per eroe), stato d'ingresso di §0, Fase 2 dallo stato reale di fine Fase 1 della stessa partita; con una sola risposta disponibile (solo Àncore, solo Vampata, solo Controcanto) l'esperta vince la Fase 2 nel 70–90 % per ciascuna | SIM | 1b |
| M9 | Il percorso minimo regge | configurazione minima con zero Àncore (tutti i Frammenti del minimo incastonati): l'esperta vince la Fase 2 almeno nel 50 % | SIM | 1b |
| M10 | Il dilemma si gioca davvero | al Gate 5: Frammenti incastonati prima del boss, media fra 2 e 5, e non tutti i tester agli estremi (0 o 7). Al Gate 2, dove la vertical slice ha solo F1, si registra soltanto la quota di tester che incastona F1, senza soglia | TEL, PT | 2, 5 |
| M11 | La perdita si sente | almeno 3 tester su 5 aprono il Cantario o l'archivio dei finali dopo il finale, nella stessa sessione (il titolo mutato che il gioco mostra da sé non conta) | TEL, PT | 5 |

## 4. Narrativa e struttura

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| N1 | Raggiungibilità | 100 % dei nodi raggiungibili; 0 vicoli ciechi; tutti e 3 i finali raggiungibili | INK | 3 |
| N2 | Nessun softlock | il bot completa A, B e C da salvataggio vuoto e riprende da ogni salvataggio automatico, cioè dall'ingresso di ogni beat con `salvataggio: true` in `beats.json`, dall'inizio di ogni incontro e fase e, in E1, dall'inizio di ognuno dei quattro tempi (`PERSISTENZA.md` §3) | BOT | 4 |
| N3 | Budget di parole | riga 1, obbligatorio sul percorso minimo (Frammenti inevitabili e interfaccia bloccante compresi, con il finale che ha più parole fra A e B): ≤ 750 · riga 2, letto sul percorso completo (la somma della riga 1 più le parole opzionali, con il finale che ha più parole fra A, B e C): ≤ 1.200 · riga 3, totale scritto (tutti i beat, i tre finali, le battute di battaglia e le varianti): ≤ 2.600 · riga 4, interfaccia a schermo della build di gioco: ≤ 400. **La riga 4 comprende** l'interfaccia bloccante (`beats.json`), l'interfaccia di consultazione scritta dalla narrativa (Lessico, azioni ed effetti del kit, righe delle Nozioni: tabelle di `NARRATIVA_STRUTTURA.md`) e quella scritta dalla produzione (menu, Impostazioni, conferme, sconfitta, Cantario e archivio: `interfaccia.json`); ne restano fuori le schermate della sola build di playtest (consenso ed esportazione della telemetria). Oggi BEATS ne pubblica una stima senza esito: sta sopra 400, e la decisione (accorciare o alzare il tetto a 600 con la firma) va presa entro il Gate 3 (`../REVISIONE_CLIENTE.md` §2) · battute di battaglia ≤ 250 parole, al massimo 7 l'una. Regole di conteggio: `revisione/BRIEF_REVISIONE.md` §2 | BEATS (0) sul piano, righe 1–3 con esito e riga 4 come stima; INK (3) sul testo vero, con le stesse regole fissate nel checker | 0, 3 |
| N4 | Qualità della prosa | zero errori bloccanti dopo la correzione. **Bloccante** è: (1) un errore di grammatica, ortografia o punteggiatura; (2) una frase che il lettore fraintende alla prima lettura; (3) un calco dall'inglese o un registro fuori posto, segnalato come tale; (4) un termine diverso da quello del Lessico per lo stesso oggetto; (5) una citazione tra virgolette che non corrisponde all'edizione indicata. Il LET legge l'esportazione completa del testo (tutti i rami) e segna ogni problema come bloccante o no secondo questa lista; le righe corrette si rileggono | LET | 5 |
| N5 | Originalità | ogni elemento riconoscibile è tolto oppure dichiarato negli «Antecedenti noti» con il punto in cui divergiamo. **Titoli di confronto, lista chiusa:** Final Fantasy VI, VII, VIII, IX e X; Octopath Traveler; Bravely Default; Chrono Trigger; Xenogears; NieR:Automata; Undertale; Dark Souls; Pokémon HeartGold e SoulSilver; Star Wars: Knights of the Old Republic II; OneShot (2016); *Solaris* di Lem; *Il gigante sepolto* di Ishiguro; *Queste oscure materie* di Pullman; la *Meditazione XVII* di John Donne e *Per chi suona la campana* di Hemingway. **Checklist** per titolo: nomi (personaggi, luoghi, sistemi); termini di sistema; melodie; scene e battute; look. Due revisori, né il produttore né l'autore, compilano la checklist ciascuno per conto proprio; basta un «riconoscibile» di uno dei due perché l'elemento vada tolto o dichiarato. Gli elementi imposti dalla direttiva (titolo, nomi, sistemi nominati) non si tolgono, ma si dichiarano | RO + LET | 3, 5 |

## 5. Audio

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| A1 | Loudness integrata della musica | −16 LUFS ±1 LU per brano | MIS (ffmpeg ebur128) | 2, 4 |
| A2 | True peak (musica e SFX) | ≤ −1 dBTP | MIS | 2, 4 |
| A3 | Loop senza cuciture | nessun salto di campione o di RMS udibile al punto di loop (soglia automatica + ascolto) | MIS + ascolto umano | 2 |
| A4 | Passaggio Fase 1 → Fase 2 | stem allineati sullo stesso orologio entro 10 ms; nessun silenzio | MIS (analisi del render del passaggio) | 2 |
| A5 | Ducking durante le Cadenze | musica −6 dB (±1) per la durata della mossa (al massimo 4 s, D-21) | MIS | 2 |
| A6 | Peso audio totale | ≤ 15 MB (Ogg Vorbis 96–128 kbps) | MIS | 4 |

## 6. Tecnica, prestazioni, accessibilità

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| P1 | Errori in console / richieste 404 | 0 in tutte le partite del bot | BOT | 4 |
| P2 | Tempo JS del main thread per frame | p95 ≤ 6 ms con CPU throttling 4× | MIS (Chrome trace nel container) | 4 |
| P3 | Frame rate sul **dispositivo di riferimento R1** | p95 ≥ 55 fps per tutta una partita del bot (finali A, B e C) | MIS (Chrome trace su R1, eseguito da chi ha R1); TEL dai portatili dei tester, solo come informazione | 4 |
| P4 | Download iniziale fino al titolo | ≤ 8 MB; totale gioco ≤ 25 MB | MIS | 4 |
| P5 | Fotosensibilità (WCAG 2.3.1) | nessuna violazione delle soglie dei lampi generali e dei lampi rossi, con l'algoritmo qui sotto, in ogni VFX e transizione elencata, sia con «Riduci lampi» spento sia acceso | MIS (nostra implementazione, verificata sui vettori di prova) | 2 (prototipo della Fase 2), 4 |
| P6 | Contrasto del testo nei menu | ≥ 4,5:1 | MIS (axe-core) | 4 |
| P7 | Controlli | tastiera completa + mouse; audio sbloccato al primo input | BOT | 4 |
| P8 | Salvataggi | schema versionato; un salvataggio v1 si carica come v2 senza perdere campi; i quattro stati dopo un finale di `PERSISTENZA.md` si verificano su Chromium, Firefox e WebKit | INV (migrazione); BOT (tre motori) | 2, 4 |

**Dispositivo di riferimento R1 (P3).** Portatile con processore Intel Core i5 di 12ª generazione della serie U e grafica integrata Iris Xe, 8 GB di RAM, schermo 1920×1080 a 60 Hz, alimentato a rete, Chromium stabile corrente, finestra del gioco 1280×720 (zoom 100 %), nessun'altra scheda aperta. Se R1 non è disponibile al Gate 4, si usa un portatile equivalente e lo si scrive nel registro (§9) prima della misura.

**Algoritmo di P5.** L'implementazione è nostra (in `tools/`, al Gate 2) e segue le definizioni di WCAG 2.2, criterio 2.3.1.
1. Il bot riproduce ogni VFX in modo deterministico e cattura i fotogrammi a 60 fps alla risoluzione del gioco. Elenco: Infranto, le tre Cadenze, Controcanto, Vampata, ingresso in Ombra e in Totalità, dissoluzione della Fase 2 e cambio di LUT, cancellazione del Cantario nel finale A, titolo mutato.
2. Per ogni pixel si calcola la luminanza relativa L = 0,2126 R + 0,7152 G + 0,0722 B, con R, G, B linearizzati da sRGB.
3. **Transizione generale:** in un pixel, una variazione di L di almeno 0,10 rispetto all'ultimo estremo opposto, con il più scuro dei due stati sotto 0,80. **Transizione rossa:** una variazione in cui uno dei due stati ha R/(R+G+B) ≥ 0,8 e la distanza fra i due stati nel diagramma CIE 1976 UCS (u′, v′) supera 0,2. Un **lampo** è una coppia di transizioni opposte dello stesso tipo.
4. Per ogni intervallo di un secondo (60 fotogrammi, finestra scorrevole di un fotogramma) si marcano i pixel che hanno più di 3 lampi generali, e a parte quelli con più di 3 lampi rossi.
5. Il campo visivo di 10° è un rettangolo largo un terzo del fotogramma e alto un terzo (341×256 px a 1024×768), fatto scorrere su tutto il fotogramma a passi di 1/12 della sua larghezza e della sua altezza. **Violazione:** in una qualsiasi posizione, i pixel marcati coprono più del 25 % del rettangolo.
6. **Vettori di prova** (devono dare l'esito indicato prima di ogni uso dello strumento): fotogramma intero che alterna nero e bianco a 5 lampi al secondo → violazione; lo stesso a 3 lampi al secondo → nessuna violazione; 5 lampi al secondo in un quadrato pari al 20 % del campo → nessuna violazione, al 30 % → violazione; alternanza fra rosso (255, 0, 0) e nero a 4 lampi al secondo → violazione rossa; alternanza fra L = 0,85 e L = 1,0 a 10 lampi al secondo → nessuna violazione; rampa lenta dal nero al bianco e ritorno in 2 secondi → nessuna violazione.

## 7. Licenze e provenienza

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| L1 | Ogni file del repo ha licenza e copyright dichiarati | `reuse lint` pulito | MIS | 4 |
| L2 | Ogni asset esterno ha prova di provenienza | HTML della pagina sorgente salvato + sha256 + data + snapshot Wayback se esiste | MIS (script di audit) | 2, 4 |
| L3 | Licenze ammesse | solo CC0, PD, CC-BY, CC-BY-SA (share-alike isolato e dichiarato), OFL, MIT | MIS | 2, 4 |
| L4 | CREDITS generati dai metadati, non scritti a mano | CREDITS.md = output dello script | MIS | 4 |

## 8. Limiti noti della misura

- **Le prestazioni grafiche non si misurano nel container:** Chromium headless qui rende WebGL via software. Nel container si misura il costo JS per frame (P2); il frame rate (P3) si misura su R1, fuori dal container.
- **L'audio non lo giudica uno strumento:** loudness, picchi e loop si misurano; la qualità passa da un ascolto umano esplicito.
- **Cinque tester sono un segnale, non una statistica:** M3–M5, M10, M11, C14 e C15 servono a scoprire problemi grossi, non a dimostrare medie. Le soglie in «x su 5» valgono solo con 5 tester.
- **I tempi di BEATS sono un piano, non una misura:** derivano da `beats.json` ai valori centrali; T1, T2, C8 e C9 si verificano con TEL al Gate 5. Il caso centrale passa il tetto di 25:00 con un margine di pochi secondi (riga «Tetto efficace» del blocco generato del one-pager); lo scenario prudente lo supera (righe «Scenario prudente»). È il primo rischio dei tempi, e la regola per affrontarlo è in D-10.

## 9. Registro dei cambiamenti

### 9.1 Revisione 4

Le righe di M2 e C12 sono riclassificate dalla revisione 5 (§9.2); la classificazione originale resta indicata fra parentesi.

| Data | Target | Rev. 3 | Rev. 4 | Rilievo | Effetto | Firma del cliente |
|---|---|---|---|---|---|---|
| 2026-12-04 | T1 | 15–25 min, bersaglio ~20 | 15–25 min, più i vincoli calcolati di D-32 | prod-1, orig-5, desi-11 | stringe | no |
| 2026-12-04 | T2 | I 5–7 · II 5–9 · III 7–9 | I 4:30–6:00 · II 7:00–9:00 · III 7:00–8:30, sul percorso completo | prod-1, orig-5 | allenta (minimo dell'Atto I da 5:00 a 4:30) e stringe (massimi) | **sì** |
| 2026-12-04 | T3 | ≤ 40 % del testo obbligatorio; verificatore TEL senza evento | ≤ 40 % del percorso completo; evento TEL definito | prod-6, prod-16 | stringe | no |
| 2026-12-04 | T4 | mediana 2–4 min | uguale, più grey-box al Gate 2 | prod-17 | precisazione | no |
| 2026-12-04 | T5 | 5 incontri (4 obbligatori + 1 opzionale) | 4 obbligatori, nessuno opzionale; «incontro» definito | orig-10, prod-13 | allenta (un incontro in meno nel totale) | **sì** |
| 2026-12-04 | T6 | — | ripresa ≤ 10 s | prod-2, desi-11 | nuovo | no |
| 2026-12-04 | C1 | anteprima di 8 turni = ordine eseguito | cinque condizioni (a)–(e) con oracolo per input | desi-9 | stringe | no |
| 2026-12-04 | C3 | vince 85–95 %, margine 20–40 %, configurazione non detta | due configurazioni; vince ≥ 97 %, margine 15–35 % | desi-3, prod-5 | stringe (vittorie) e allenta (minimo del margine da 20 a 15 %; via il tetto del 95 %) | **sì** |
| 2026-12-04 | C4 | politica cieca, Frammenti non detti | politica cieca con 7 incastonati | desi-3 | stringe | no |
| 2026-12-04 | C5 | configurazione non detta | configurazione completa | desi-3 | precisazione | no |
| 2026-12-04 | C6 | greedy ≥ 80 % in tutti gli scontri normali | scala per incontro: E1 ≥ 95 %, E2 60–80 %, E3 25–40 %, boss ≤ 30 % | desi-7 | allenta (garanzia di vittoria più bassa in E2 ed E3) e stringe (tetti nuovi) | **sì** |
| 2026-12-04 | C7 | durata −25/−40 % | durata −25/−40 % e danno subito −30/−50 %; «Break» → Infranto | desi-7, prod-16 | stringe | no |
| 2026-12-04 | C8 | 60–120 s per scontro normale | E1 2:30–3:30, E2 1:00–2:00, E3 1:30–2:30 | orig-10, prod-1 | allenta (E1 ed E3 oltre i 120 s) | **sì** |
| 2026-12-04 | C9 | 4–7 min | 4:00–5:30, con le bande per fase | desi-11, prod-1 | stringe | no |
| 2026-12-04 | C10 | 1–3 tentativi | uguale; ripresa dall'inizio della fase | desi-11, prod-2 | precisazione | no |
| 2026-12-04 | C11 | uso ≥ 90 % | ablazione | desi-4, prod-5 | stringe | no |
| 2026-12-04 | C12 | «difficoltà percepita», esperta con ε = 0,2 | «proxy di difficoltà (SIM)», politica media, configurazione minima; soglia invariata | desi-3, prod-5 | misura cambiata (scritto prima «precisazione»; vedi §9.2) | **sì** |
| 2026-12-04 | C13, C14, C15 | — | Ordito e Àncore (INV); comprensione in E2 (TEL); difficoltà percepita (PT) | prod-15, desi-14, desi-7, prod-5 | nuovi | no |
| 2026-12-04 | M1 | ≥ 75 % | 70–85 %, configurazione completa | desi-1, prod-3 | allenta (minimo da 75 a 70 %) e stringe (tetto dell'85 %) | **sì** |
| 2026-12-04 | M2 | +10–15 punti o −15/−25 % di durata con tutto incastonato | curva per k = 0…7 con tre condizioni | desi-1, prod-3 | stringe e allenta (scritto prima «stringe»; vedi §9.2) | **sì** |
| 2026-12-04 | M3 | nessuno dei due scelto da tutti e 5 | tre condizioni (D-17) | prod-4, gioc-1 | stringe | no |
| 2026-12-04 | M4 | ≥ 1 su 5 ottiene C; ≥ 3 su 5 capiscono che esiste | ≥ 2 su 5 ottengono C; ≥ 3 su 5 sanno che cosa serviva | prod-4, gioc-8 | stringe | no |
| 2026-12-04 | M5 | «sanno spiegare con parole proprie» | rubrica scritta prima, due valutatori | prod-4 | precisazione | no |
| 2026-12-04 | M6–M11 | — | rinvio, peso per Frammento, tre risposte, percorso minimo, dilemma giocato, perdita sentita | desi-1, prod-3, desi-12, desi-8, desi-2, prod-10 | nuovi | no |
| 2026-12-04 | N2 | «ogni salvataggio automatico», senza elenco | elenco = beat con `salvataggio: true`, più inizio di incontri, fasi e tempi di E1 | prod-2 | precisazione | no |
| 2026-12-04 | N3 | obbligatorio ≤ 1.150; opzionale ≤ 1.100; battaglia ≤ 300 | quattro righe (750 / 1.200 / 2.600 / 400); battaglia ≤ 250 | prod-6 | stringe | no |
| 2026-12-04 | N4 | «senza errori bloccanti», non definiti | «bloccante» definito in cinque casi | prod-16 | precisazione | no |
| 2026-12-04 | N5 | «nessun elemento riconoscibile», con revisione | lista chiusa, checklist, due revisori | prod-16 | precisazione | no |
| 2026-12-04 | A5 | «Cadenza Finale» | le Cadenze, al massimo 4 s | prod-8 | precisazione | no |
| 2026-12-04 | A6 | OGG a 96–128 kbps, codec non fissato | Ogg Vorbis 96–128 kbps (il formato consegnato in fase 2a) | — | precisazione | no |
| 2026-12-04 | P3 | portatile dei tester, TEL | dispositivo di riferimento R1, Chrome trace | prod-16 | stringe | no |
| 2026-12-04 | P5 | ≤ 3 flash al secondo, «analisi dei frame» | WCAG 2.3.1 con algoritmo, area e vettori di prova; prima misura al Gate 2 | prod-16, prod-9 | stringe | no |
| 2026-12-04 | P8 | schema versionato, migrazione | più quattro stati dopo i finali su tre motori | prod-10 | stringe | no |

Nota per il cliente su T2: le bande per atto si misurano senza i tentativi persi (TEL li toglie), e dalla revisione 5 solo sui tester che completano gli opzionali di quell'atto; la firma chiesta in `../REVISIONE_CLIENTE.md` §2 vale per tutte e due le cose.

### 9.2 Revisione 5

| Data | Target | Rev. 4 | Rev. 5 | Rilievo | Effetto | Firma del cliente |
|---|---|---|---|---|---|---|
| 2026-12-04 | §0 «tentativo in più» | non definito | una sola sconfitta nella partita, sulla fase più lunga; scenario prudente pubblicato senza esito | prod-1, verifica della rev. 4 (tetto dei 25 minuti) | precisazione | no |
| 2026-12-04 | §0 configurazioni | ricetta solo per esperta e media | ricetta anche per cieca e casuale (tranne C4); stato d'ingresso al boss unico; coerenza C3/M1/M7 scritta | desi-3, verifica della rev. 4 (C3, M1, M2, M7) | precisazione | no |
| 2026-12-04 | T1 | tentativo in più non definito | definizione di §0; scenario prudente e regola di D-10 | prod-1 | precisazione | no |
| 2026-12-04 | T2 (TEL) | tutti i tester | per atto, i tester che completano gli opzionali di quell'atto | verifica della rev. 4 (misure TEL) | precisazione: la banda è del percorso completo, e ora si misura su chi lo gioca | no |
| 2026-12-04 | T3 (TEL) | finestre bloccanti dei nodi obbligatori | finestre bloccanti del percorso giocato, nodi facoltativi compresi, come BEATS | verifica della rev. 4 (T3 con due verificatori) | precisazione | no |
| 2026-12-04 | T4 | mediana 2–4 min | uguale; il modello usa il centro (3:00) e BEATS lo controlla | prod-1 | precisazione | no |
| 2026-12-04 | T6 | «Riprova» | anche le due voci di «Riprova» dopo una sconfitta in Fase 2 («Dalla Fase 2», «Dall'inizio dello scontro») | verifica della rev. 4 (ripresa dalla Fase 2) | precisazione | no |
| 2026-12-04 | T7 | — | cammino fra ambienti: ogni cambio di luogo ha un tempo; misura del bot ≤ `attraversamento_s` + 2 s; passaggio fra ambienti contigui ≤ 8 s | prod-1 | nuovo | no |
| 2026-12-04 | C1 (b) | annunci sull'Ordito | annunci visibili anche sulle sagome, tacche visibili | verifica della rev. 4 (annunci dell'Eclissi) | stringe | no |
| 2026-12-04 | C3 | ≥ 97 % | uguale, più la misura a k = 0 nella minima come informazione; riserva a ≥ 95 % chiesta al cliente prima del congelamento | verifica della rev. 4 (C3, M1, M2, M7) | precisazione; la riserva, se firmata, allenta | **sì**, solo per la riserva |
| 2026-12-04 | C7 | configurazione non detta | configurazione minima | verifica della rev. 4 (M8 e C7) | precisazione | no |
| 2026-12-04 | C8 | E1 2:30–3:30, misura non detta per la decisione su F1 | uguale; E1 comprende lettura e decisione su F1 | verifica della rev. 4 (banda di E1) | precisazione | no |
| 2026-12-04 | C10 | tentativi 1–3 (mediana 1–2) | sconfitte prima della vittoria 0–2 (mediana 0–1) | verifica della rev. 4 (misure TEL); riverifica della rev. 5 | allenta (scritto prima «precisazione»). Letta con §0, che conta un tentativo per fase, la riga della rev. 4 ammetteva al più una sconfitta (tre tentativi su due fasi) con mediana zero; quella nuova ne ammette due, con mediana 0–1. Torna al significato della rev. 3, che contava i tentativi per incontro: la definizione di tentativo della rev. 4 l'aveva stretta senza dirlo. Se al Gate 5 la firma manca, TEL riporta accanto anche il conteggio della rev. 4 | **sì** |
| 2026-12-04 | C12 | riga della rev. 4 scritta come precisazione | misura cambiata: dalla politica esperta con ε = 0,2 alla politica media. Motivo: l'esperta con errori casuali sbaglia in modo uniforme, mentre il giocatore che il proxy deve imitare sbaglia per orizzonte corto e lettura parziale dell'Ordito. Al Gate 1b si misurano le due politiche sugli stessi semi e si riportano entrambe | verifica della rev. 4 (regola dei cambiamenti) | misura cambiata | **sì** |
| 2026-12-04 | C13 | ottava «non si illumina mai» in Ombra; E2 con «una casella per Frammento» | regola unica dell'ottava in tutta l'Eclissi; E2 ed E3 con la regola delle prime n; icona dell'Àncora; annunci sulle sagome | prod-15, desi-14, orig-9, desi-2, gioc-5 | stringe | no |
| 2026-12-04 | C14 | «prima che scatti un aiuto» | primo tentativo di E2, che non ha aiuti, entro i primi 9 turni del party | desi-7, verifica della rev. 4 (C14) | precisazione e stringe (finestra di 9 turni) | no |
| 2026-12-04 | M1 | 70–85 % | 79–85 % | verifica della rev. 4 (C3, M1, M2, M7) | stringe | no |
| 2026-12-04 | M2 | riga della rev. 4 scritta come «stringe» | stringe e allenta: la condizione (b) passa da «−15/−25 % di durata del boss» a «la Fase 1 dura il 15–30 % in meno», cioè banda più larga e misurata sulla sola fase in cui gli incastoni aiutano | verifica della rev. 4 (regola dei cambiamenti) | allenta | **sì** |
| 2026-12-04 | M3 | parte (a) solo fra chi arriva senza C | parte (a) con le scelte A/B e la risposta di chi sceglie C; parte (c) fra chi sceglie C | gioc-1, verifica della rev. 4 (M3 e M4) | precisazione | no |
| 2026-12-04 | M4 | «ottengono C» | «arrivano all'altare con C disponibile» | verifica della rev. 4 (M3 e M4) | precisazione | no |
| 2026-12-04 | M8 | configurazione non detta | completa con la ricetta, stato d'ingresso di §0 | verifica della rev. 4 (M8 e C7) | precisazione | no |
| 2026-12-04 | M10 | media 2–5 anche al Gate 2 | al Gate 2 solo la quota che incastona F1 | verifica della rev. 4 (target PT) | precisazione | no |
| 2026-12-04 | M11 | «Cantario o schermata del titolo» | «Cantario o archivio dei finali» | verifica della rev. 4 (target PT) | stringe | no |
| 2026-12-04 | N3 | riga 4 senza regola di conteggio | riga 4 definita; stima di BEATS; decisione entro il Gate 3 | prod-6 | precisazione; l'eventuale tetto a 600 allenta | **sì**, se il tetto sale |
| 2026-12-04 | N5 | lista chiusa di 15 titoli | più OneShot, Pullman, Donne, Hemingway | verifica della rev. 4 (antecedenti) | stringe | no |
| 2026-12-04 | §0 stato d'ingresso al boss | vita piena «perché il party è rimesso in forze prima del confronto», senza un punto del gioco che lo facesse | vita piena per il ristoro al montacarichi (II.08) di D-33; i 2 Tonici dichiarati come caso migliore | riverifica della rev. 5 (stato d'ingresso al boss) | precisazione: stesso stato, ora prodotto dal gioco | no (D-33 ha la sua firma) |
| 2026-12-04 | §0 coerenza delle soglie | C3, M1 e M7 | più M2 (a) a k = 7: i quattro Frammenti fuori ricetta tolgono almeno 97 − (M1 + 12) punti | riverifica della rev. 5 (C3, M1, M2 a, M7) | precisazione: nessuna soglia cambia, il conto dice che cosa le soglie insieme richiedono | no |
