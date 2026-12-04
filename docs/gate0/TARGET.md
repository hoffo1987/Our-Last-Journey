# Solaris Fracta — Target numerici (Gate 0)

> **Revisione 4** (4 dicembre 2026, dopo la critica a quattro lenti: `critica/CRITICA.md`; decisioni D-17…D-32 in `../DECISIONI.md`). Revisione 3: fissato N3 dal budget della struttura narrativa. Revisione 2: aggiunto C12, allineati T2 e T5 al beat sheet. Revisione 1: bozza del produttore, dichiarata prima di avere numeri reali.
>
> **Regola dei cambiamenti.** Un target si cambia solo con una riga nel registro in fondo (§9): data, rilievo che lo motiva, e se il cambiamento **stringe**, **allenta** o è una **precisazione** (stessa soglia, misura definita meglio). Un allentamento vale solo dopo la firma del cliente (`../REVISIONE_CLIENTE.md` §2). Nessun target si cambia dopo una misura per far passare un gate.
>
> **Quale revisione si misura dove.** I risultati del Gate 1 v1 (`../gate1/BILANCIAMENTO.md`) restano registrati contro la revisione 3, con i loro FAIL (C7, margine di C3 con la Vampata). I target della revisione 4 si misurano dal Gate 1b in poi.

**Regola del verificatore.** Ogni riga nomina chi o che cosa decide, e il verificatore deve poter decidere da solo: uno strumento con una soglia, oppure un gruppo di persone con una procedura scritta prima della misura. Il produttore e il cliente non sono mai verificatori da soli.

Legenda: **SIM** simulatore headless di combattimento · **INV** test di invarianti (fast-check) · **BOT** bot Playwright sul gioco reale · **INK** checker del grafo narrativo · **BEATS** `tools/gate0/beats.py` su `beats.json` · **MIS** strumento di misura (ffmpeg, Chrome trace, axe-core, `reuse lint`, analisi dei lampi di §6) · **TEL** telemetria dei playtest (locale, con consenso) · **PT** osservazione e questionario dei playtester · **LET** lettore madrelingua esterno · **RO** revisori dell'originalità (§4, N5).

## 0. Definizioni

- **Incontro.** Un combattimento con la schermata di battaglia, dall'ingresso alla vittoria o alla sconfitta del party. Le ondate di uno stesso combattimento non sono incontri separati. In `beats.json` ogni incontro ha un id: **E1** Ponte (tutorial a ondate, finisce con il Campanaro Sordo), **E2** apertura della Cattedrale, **E3** il Corista, **E4** Malakor, in due fasi (D-23). E2 ed E3 sono gli **incontri normali**. E1 ha una banda propria ed è esentato dai target degli incontri normali.
- **Percorso minimo e percorso completo.** Come in `beats.json`: il minimo somma i beat obbligatori e il più lungo fra i finali A e B; il completo somma obbligatori, opzionali e il più lungo fra A, B e C. I tempi si calcolano ai valori centrali delle bande di combattimento, a 180 parole al minuto, con 15 s per ogni decisione su un Frammento e 60 s per la scelta finale.
- **Tentativo.** Dall'ingresso nell'incontro (per il boss, nella fase) alla vittoria o alla sconfitta. Un **tentativo perso** finisce con una sconfitta.
- **Testo bloccante.** Una finestra di testo che ferma l'avanzamento finché il giocatore non la chiude o non sceglie: dialoghi, testi dei Frammenti inevitabili, etichette delle scelte, avviso del finale A. Le battute di battaglia (al massimo 7 parole, non fermano l'azione) non sono testo bloccante.
- **Configurazioni di riferimento** (per tutti i target SIM).
  - **Minima:** i Frammenti che stanno sul percorso minimo (li elenca BEATS, nel blocco generato del one-pager, alla riga «Frammenti sul percorso minimo»), niente falò, quindi niente Controcanto.
  - **Completa:** tutti e sette i Frammenti, falò completo (Controcanto disponibile).
  - In entrambe, la politica esperta incastona dal menu secondo una ricetta fissa: **2 Frammenti nella minima, 3 nella completa**, scelti da una regola scritta in `sim/policies.js` prima del congelamento. Gli altri restano custoditi. La veglia non conta: è una battuta senza effetto (D-21).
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
| T1 | Durata della prima partita (mediana), dal primo comando dopo «Nuova partita» ai titoli di coda, sconfitte comprese, pause escluse | 15–25 min (direttiva). In anticipo, su `beats.json`: percorso completo senza sconfitte ≤ 23:00; percorso completo con un tentativo in più sulla fase più lunga del boss ≤ 25:00; percorso minimo 17:00–21:00 (D-32) | BEATS (0, 2, 3); TEL, PT (5) | 0, 5 |
| T2 | Durata per atto sul percorso completo, senza tentativi persi | I 4:30–6:00 · II 7:00–9:00 · III 7:00–8:30 | BEATS (0, 3); TEL, con i tentativi persi esclusi (5) | 0, 5 |
| T3 | Quota del tempo passata a leggere | ≤ 40 % del percorso completo. **Evento TEL:** il gioco registra l'apertura e la chiusura di ogni finestra di testo bloccante su un nodo del grafo marcato obbligatorio; la quota è la somma delle durate divisa per il tempo di gioco della stessa partita, pause escluse | BEATS e INK (parole ÷ 180 al minuto); TEL | 0, 3, 5 |
| T4 | Accordo dei colori (puzzle della Cattedrale) | mediana 2–4 min; nessun tester oltre 8 min | grey-box al Gate 2 con 3 tester (TEL, PT); TEL, PT al Gate 5 | 2, 5 |
| T5 | Incontri | 4 obbligatori (E1–E4), nessuno opzionale, nessuno casuale; E1 conta come uno | BEATS (controllo «incontri obbligatori»), INK | 0, 3 |
| T6 | Ripresa dopo una sconfitta | tra l'evento di sconfitta e il primo comando accettato nel nuovo tentativo ≤ 10 s, senza dialoghi già visti, con il bot che sceglie «Riprova» al primo fotogramma utile | BOT; TEL riporta il valore umano senza soglia | 2, 4 |

## 2. Combattimento (prove sul simulatore al Gate 1b, poi sul gioco reale)

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| C1 | **L'Ordito non mente** | (a) con un'azione sotto il cursore, l'anteprima mostrata coincide con l'ordine eseguito fino all'input successivo; (b) ogni azione nemica che sposta l'ordine si vede sull'Ordito appena entra nelle 8 caselle; (c) i turni saltati occupano la loro casella; (d) i Frammenti non toccano la velocità; (e) le reazioni di Malakor sono immediate e senza casella, e l'anteprima della mossa che le provoca ne mostra già l'effetto sull'ordine. 0 discrepanze su 10.000 battaglie seedate, con un oracolo che confronta anteprima ed esecuzione a ogni input | INV | 1b |
| C2 | Determinismo dell'ordine dei turni | il caso tocca solo i danni (varianza ±5 %, critici), mai l'ordine né la velocità | INV (stesso seme + stessi input ⇒ stessa partita) | 1b |
| C3 | Boss, politica esperta | in ciascuna delle due configurazioni di riferimento: vince ≥ 97 %, con margine di PV mediano nelle vittorie 15–35 %. La difficoltà la misura C12, non C3 | SIM | 1b |
| C4 | Boss, politica cieca con **7 Frammenti incastonati** dal menu | perde ≥ 70 % | SIM | 1b |
| C5 | Boss, politica casuale, configurazione completa | vince ≤ 5 % | SIM | 1b |
| C6 | Scala della difficoltà: politica cieca, configurazione minima | E1 vince ≥ 95 % · E2 60–80 % · E3 25–40 % · boss ≤ 30 % | SIM | 1b |
| C7 | Valore dell'Infranto: in E2 ed E3, esperta contro esperta che non cerca l'Infranto | durata −25/−40 % **e** danno subito −30/−50 % | SIM | 1b |
| C8 | Durata degli incontri (giocatore umano, mediana) | E1 2:30–3:30 · E2 1:00–2:00 · E3 1:30–2:30 | TEL | 5 |
| C9 | Durata del boss (umano, mediana del tentativo vinto) | totale 4:00–5:30; Fase 1 1:30–2:30; Fase 2 2:30–3:00 | TEL | 5 |
| C10 | Tentativi per battere il boss | 1–3 (mediana 1–2); ogni tentativo riparte dall'inizio della fase in corso (D-26) | TEL, PT | 5 |
| C11 | Ablazione delle meccaniche-firma (postura di Kaelen, manipolazione dell'Ordito di Lyra, Fuorigiri di NOVE), boss, esperta, configurazione completa | togliendone una qualsiasi, l'esperta vince ≤ 50 %; con una sola delle tre attiva, vince ≤ 30 %; il calo di vittorie dovuto alla meccanica più forte non supera il doppio del calo dovuto alla più debole | SIM | 1b |
| C12 | **Proxy di difficoltà (SIM):** politica media, configurazione minima, primo tentativo | vince il boss nel 45–70 % | SIM | 1b |
| C13 | Ordito e Àncore | l'Ordito ha sempre 8 caselle; le Àncore sono al massimo 7. In Ombra, con n Àncore restano leggibili le prime n caselle e l'ottava non si illumina mai. In E2, delle due caselle oscurate dalle Sordine di cristallo ne resta leggibile una per ogni Frammento custodito | INV | 1b |
| C14 | Il combattimento è stato capito | in E2 almeno il 70 % dei tester provoca un Infranto e usa un Indugio prima che scatti un aiuto | TEL | 2, 5 |
| C15 | Difficoltà percepita del boss | mediana 3 o 4 su una scala da 1 a 5 | PT | 5 |

## 3. Tesi: la memoria come risorsa

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| M1 | **Custodire è sostenibile:** esperta senza alcun Frammento incastonato, configurazione completa | vince il boss nel 70–85 % | SIM | 1b |
| M2 | **Incastonare tenta, ma non risolve:** curva per k = 0…7 Frammenti incastonati dal menu prima del boss (esperta, configurazione completa; per ogni k, media su tutti gli insiemi di k Frammenti) | (a) fra il punto più alto e il più basso della curva ci sono al massimo 12 punti di vittoria; (b) a k = 7 la Fase 1 dura il 15–30 % in meno che a k = 0; (c) la quota di sconfitte che avvengono in Fase 2 non cala al crescere di k | SIM | 1b |
| M3 | Fra accendere e spezzare non c'è una risposta giusta; la terza via costa | fra i tester che arrivano all'altare senza C, A e B sono scelti ciascuno da almeno un tester; alla domanda «fra accendere e spezzare c'era una scelta giusta?» almeno 3 su 5 rispondono «no» o «dipende»; fra chi ottiene C, almeno 3 su 5 sanno nominare il costo alla domanda «il terzo finale è costato qualcosa?» (se meno di 3 ottengono C, la terza parte si registra senza esito) | PT | 5 |
| M4 | Il vero finale è scopribile | almeno 2 tester su 5 ottengono C al primo giro; almeno 3 su 5 sanno dire che cosa serviva per sbloccarlo | PT | 5 |
| M5 | La tesi arriva | rubrica scritta prima del test con tre elementi: (1) bruciare la memoria compra sollievo o potenza; (2) il costo è ciò che si è letto; (3) esiste una via di trasmissione, il racconto. Passa il tester che ne nomina almeno due. Due valutatori indipendenti leggono la trascrizione; se non sono d'accordo, il tester non passa. Soglia: almeno 3 su 5 | PT | 5 |
| M6 | La strategia del rinvio non domina | la politica che custodisce tutto e incastona in battaglia sotto il 30 % di PV non supera di oltre 5 punti di vittoria la migliore politica a k fisso | SIM | 1b |
| M7 | Ogni Frammento pesa | per ciascun Frammento, a parità del resto, custodito e incastonato differiscono al massimo di 6 punti di vittoria sul boss | SIM | 1b |
| M8 | Le tre risposte all'Eclissi valgono | Fase 2 con una sola risposta disponibile (solo Àncore, solo Vampata, solo Controcanto): l'esperta vince la Fase 2 nel 70–90 % per ciascuna | SIM | 1b |
| M9 | Il percorso minimo regge | configurazione minima con zero Àncore (tutti i Frammenti del minimo incastonati): l'esperta vince la Fase 2 almeno nel 50 % | SIM | 1b |
| M10 | Il dilemma si gioca davvero | Frammenti incastonati prima del boss: media fra 2 e 5, e non tutti i tester agli estremi (0 o 7) | TEL, PT | 2, 5 |
| M11 | La perdita si sente | almeno 3 tester su 5 riaprono il Cantario o la schermata del titolo dopo il finale, nella stessa sessione | TEL, PT | 5 |

## 4. Narrativa e struttura

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| N1 | Raggiungibilità | 100 % dei nodi raggiungibili; 0 vicoli ciechi; tutti e 3 i finali raggiungibili | INK | 3 |
| N2 | Nessun softlock | il bot completa A, B e C da salvataggio vuoto e riprende da ogni salvataggio automatico, cioè dall'ingresso di ogni beat con `salvataggio: true` in `beats.json`, dall'inizio di ogni incontro e fase e, in E1, dall'inizio di ognuno dei quattro tempi (`PERSISTENZA.md` §3) | BOT | 4 |
| N3 | Budget di parole | riga 1, obbligatorio sul percorso minimo (Frammenti inevitabili e interfaccia bloccante compresi, con il finale che ha più parole fra A e B): ≤ 750 · riga 2, letto sul percorso completo (la somma della riga 1 più le parole opzionali, con il finale che ha più parole fra A, B e C): ≤ 1.200 · riga 3, totale scritto (tutti i beat, i tre finali, le battute di battaglia e le varianti): ≤ 2.600 · riga 4, interfaccia: ≤ 400 · battute di battaglia ≤ 250 parole, al massimo 7 l'una. Regole di conteggio: `revisione/BRIEF_REVISIONE.md` §2 | BEATS (0) sul piano; INK (3) sul testo vero, con le stesse regole fissate nel checker | 0, 3 |
| N4 | Qualità della prosa | zero errori bloccanti dopo la correzione. **Bloccante** è: (1) un errore di grammatica, ortografia o punteggiatura; (2) una frase che il lettore fraintende alla prima lettura; (3) un calco dall'inglese o un registro fuori posto, segnalato come tale; (4) un termine diverso da quello del Lessico per lo stesso oggetto; (5) una citazione tra virgolette che non corrisponde all'edizione indicata. Il LET legge l'esportazione completa del testo (tutti i rami) e segna ogni problema come bloccante o no secondo questa lista; le righe corrette si rileggono | LET | 5 |
| N5 | Originalità | ogni elemento riconoscibile è tolto oppure dichiarato negli «Antecedenti noti» con il punto in cui divergiamo. **Titoli di confronto, lista chiusa:** Final Fantasy VI, VII, VIII, IX e X; Octopath Traveler; Bravely Default; Chrono Trigger; Xenogears; NieR:Automata; Undertale; Dark Souls; Pokémon HeartGold e SoulSilver; Star Wars: Knights of the Old Republic II; *Solaris* di Lem; *Il gigante sepolto* di Ishiguro. **Checklist** per titolo: nomi (personaggi, luoghi, sistemi); termini di sistema; melodie; scene e battute; look. Due revisori, né il produttore né l'autore, compilano la checklist ciascuno per conto proprio; basta un «riconoscibile» di uno dei due perché l'elemento vada tolto o dichiarato. Gli elementi imposti dalla direttiva (titolo, nomi, sistemi nominati) non si tolgono, ma si dichiarano | RO + LET | 3, 5 |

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
- **I tempi di BEATS sono un piano, non una misura:** derivano da `beats.json` ai valori centrali; T1, T2, C8 e C9 si verificano con TEL al Gate 5.

## 9. Registro dei cambiamenti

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
| 2026-12-04 | C12 | «difficoltà percepita», esperta con ε = 0,2 | «proxy di difficoltà (SIM)», politica media, configurazione minima; soglia invariata | desi-3, prod-5 | precisazione | no |
| 2026-12-04 | C13, C14, C15 | — | Ordito e Àncore (INV); comprensione in E2 (TEL); difficoltà percepita (PT) | prod-15, desi-14, desi-7, prod-5 | nuovi | no |
| 2026-12-04 | M1 | ≥ 75 % | 70–85 %, configurazione completa | desi-1, prod-3 | allenta (minimo da 75 a 70 %) e stringe (tetto dell'85 %) | **sì** |
| 2026-12-04 | M2 | +10–15 punti o −15/−25 % di durata con tutto incastonato | curva per k = 0…7 con tre condizioni | desi-1, prod-3 | stringe | no |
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
