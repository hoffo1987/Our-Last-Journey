# Gate 0 — Revisione dopo la critica: brief del produttore

> Scritto dal produttore il 4 dicembre 2026, dopo la critica a quattro lenti (`docs/gate0/critica/critiche.json`, leggibile in `docs/gate0/critica/CRITICA.md`): produttore, designer JRPG, giocatore nuovo, originalità e coerenza. Tre lenti su quattro hanno dato «non pronto».
>
> Questo brief contiene le **decisioni trasversali** che tutti i revisori devono condividere, così che narrativa, target e one-pager non divergano. Le decisioni sono **provvisorie** (D-00): entrano in `docs/DECISIONI.md` come D-17…D-32 e, dove serve un giudizio del cliente, in `docs/REVISIONE_CLIENTE.md`.
>
> Regola di lavoro: ogni rilievo della critica (prod-1…17, desi-1…14, gioc-1…15, orig-1…27) deve comparire in un registro di revisione con uno stato: **risolto** (dove, in quale file e sezione), **parziale** (che cosa resta e perché) o **respinto** (con la motivazione). Nessun rilievo può restare senza risposta.

## 0. Vincoli della direttiva del cliente che la revisione non può toccare

La direttiva originale (PROGETTO SOLARIS FRACTA) fissa alcune cose che una critica interna non può cambiare. Le obiezioni della critica su questi punti vanno registrate e passate al cliente, non applicate.

- **Durata:** «una storia autoconclusiva (15–25 minuti, alta rigiocabilità)».
- **Titolo e nomi:** *Solaris Fracta*, il mondo Aethel-Veyr, gli eroi Kaelen, Lyra e NOVE (in maiuscolo), il boss Malakor in due fasi. Le obiezioni di orig-20 (titolo: Lem, Xenogears, latino) e di orig-21 (Lyra, Malakor/Malachor, registri misti) vanno in REVISIONE_CLIENTE con le alternative proposte. I nomi *inventati da noi* (cognomi, luoghi minori, PNG) seguono invece la regola onomastica che la narrativa fisserà.
- **Finali:** «2 finali principali (accendere il Cristallo e dimenticare / spezzarlo e affrontare l'oscurità) + 1 vero finale segreto, sbloccabile solo trovando tutti i Frammenti di Lore e completando il dialogo al falò». C **è** il vero finale per contratto. Quello che la revisione deve garantire (gioc-1) è che C non sia gratis e che fra A e B non ci sia una risposta giusta (vedi D-17).
- **Atto I:** «tutorial organico nel primo scontro, reliquie ispezionabili (Frammenti di Lore) e un PNG mercante/archivista».
- **Sistemi nominati dalla direttiva:** Timeline predittiva di 8 turni con anteprima degli spostamenti al passaggio del cursore, Break/Stagger (da noi: Risonanza/Infranto), posture di Kaelen, manipolazione del tempo di Lyra, Overclock di NOVE, tecniche combinate (da noi: Controcanto), Cadenza Finale per eroe, Codex della lore e bestiario (da noi: Cantario). Si possono **rinominare a schermo** (vedi D-27) e ridisegnare nei dettagli, non togliere.

## 1. Decisioni trasversali (provvisorie)

**D-17 · Finali.** C resta il vero finale segreto (condizione D-05: sette Frammenti *trovati*, in qualunque stato, più il dialogo del falò completo). Ma C costa qualcosa **sullo schermo e su un volto noto** (gioc-1: per esempio Brenn che non avrà mai la sua risposta, o NOVE che perde il Fuorigiri e le sue tre note). A ha un bene visibile **prima** della scelta, sul percorso obbligatorio: gente della capitale che soffre adesso. Il costo di B si sente: 30–40 secondi giocabili di discesa al buio, con interfaccia spenta e incastoni disattivati. La regola materiale che distingue B da C (orig-15): il Canto regge le isole; spezzato, cadono a scatti sempre più rapidi sul quarzo; il Canto basso di C le posa. Il pilastro «Nessun finale è quello giusto» si riscrive: **fra accendere e spezzare non c'è una risposta giusta; la terza via esiste, ma costa**. M3 si riformula di conseguenza (vedi §3).

**D-18 · Il dilemma custodire/incastonare (desi-1, prod-3).** Incastonare **dal menu** dà il potenziamento permanente. Incastonare **in battaglia** dà solo la Vampata: rimette in forze il solo eroe che incastona, al massimo una volta per eroe per scontro, e il potenziamento vale **dallo scontro successivo**. Il recupero fra uno scontro e l'altro resta una leva di bilanciamento del Gate 1b. Nuovi controlli SIM: la strategia del rinvio (custodisce tutto, incastona in battaglia sotto il 30 % di PV) non supera di oltre 5 punti di vittoria la migliore politica a k fisso (M6); per ogni Frammento, a parità del resto, custodito e incastonato differiscono al massimo di 6 punti (desi-12). M1 al 70–85 %. M2 diventa una curva per k = 0…7 incastonati prima del boss.

**D-19 · L'Àncora si prova prima del boss (desi-2, gioc-5, prod-7).** Le Sordine di cristallo dello scontro d'apertura dell'Atto II oscurano due caselle dell'Ordito: ogni Frammento custodito ne tiene leggibile una. È l'Eclissi in piccolo, con la stessa regola. Alla scelta su F1, una riga dice in concreto che cosa fa l'Àncora («quando la vista si oscura, terrai leggibile una casella»), senza la parola «Àncora». Il Cantario mostra «n/7». **L'Ordito ha 8 caselle; le Àncore sono al massimo 7; l'ottava non si illumina mai**, e lo si dichiara (rima con l'Ottavo Cristallo; orig-9, desi-14, prod-15). F2 riceve un'altra Nozione, di valore pari alle altre.

**D-20 · L'Eclissi (desi-8, gioc-14, orig-8).**
- Due stadi: **Ombra** (oltre le caselle coperte dalle Àncore si vedono solo sagome; la vita del boss sparisce; i nomi dei comandi restano) e **Totalità**.
- Inneschi a soglie di PV del boss, annunciate sull'Ordito.
- Nella Totalità l'eroe cancellato è quello con più Frammenti incastonati (a parità, un ordine fisso), mostrato due caselle prima. Così il caso non entra (C2).
- L'eroe cancellato **agisce ancora, ma senza volto**: nome e sagoma spariscono, le etichette dei comandi diventano «———». La promessa «toglie informazione, mai comandi» resta vera alla lettera.
- **Chiamare** un eroe vuol dire fare qualsiasi azione che lo bersagli, oggetti ed Egida compresi; restituisce le etichette.
- Fase 2: 2:30–3:00. Niente ritratti: l'Eclissi agisce su nome, sagoma sull'Ordito ed etichette (D-13 resta: nessun ritratto in stile anime).
- Target SIM: con una sola delle tre risposte disponibile (Àncore, Vampata, Controcanto), l'esperto vince la Fase 2 nel 70–90 % dei casi per ciascuna. Con il percorso minimo e zero Àncore, la vince almeno nel 50 %.

**D-21 · Controcanto e Cadenze (prod-8, orig-2; rivede D-07).** Il Controcanto è una mossa di squadra scriptata: tre turni fusi in **una sola casella** dell'Ordito, risolti internamente in ordine fisso Kaelen → Lyra → NOVE. L'effetto è fisso: danno, più lo scioglimento dello stadio d'Eclissi in corso, e vale come chiamata. Si usa una volta per scontro (contro il boss, una volta per fase), non richiede regole di simultaneità nel motore e si sblocca con il patto del falò. La veglia è solo una battuta, senza effetto sulla carica. Le Cadenze stanno su un unico framework con parametri per eroe, ciascuna ≤ 4 s; la narrativa decide se la Cadenza di NOVE si fonde nel Controcanto (desi-7).

**D-22 · Malakor Fase 2 (prod-9; rivede D-13).** Si costruisce sullo sprite della Fase 1, con uno shader di dissoluzione (pagine che si staccano), un alone e particelle, nella stessa arena dell'altare, con cambio di LUT e cielo che si apre. La persona resta riconoscibile, e il giocatore vede il finale A su di lei. Timebox di 3 giorni, con un ripiego scritto (sprite della Fase 1 più spostamento di palette e particelle); prototipo e misura P5 al Gate 2. Il «vecchio leggero» dopo la caduta è il terzo stato visivo: lo sprite della Fase 1 desaturato.

**D-23 · Incontri (orig-10, gioc-12, prod-1, desi-7; rivede D-04 e D-10).** Quattro incontri obbligatori, nessuno opzionale:
- **E1** Ponte: tutorial in quattro tempi, che finisce con il Campanaro Sordo; F1 cade *dentro* lo scontro.
- **E2** apertura della Cattedrale: verifica dell'Atto I, elementi, Ordito oscurato dalle Sordine di cristallo (D-19).
- **E3** il Corista, obbligatorio, con le Sordine di cristallo come accoliti: picco dell'Atto II, anticipo in piccolo della regola anti-ripetizione, F5; il Controcanto si prova qui per chi ha il patto.
- **E4** Malakor, in due fasi.

TARGET definisce «incontro»: E1 a ondate è esentato da C8 e ha una banda propria. D-10 si riscrive come ordine di taglio sulle nuove durate.

**D-24 · Tutorial e primi cinque minuti (desi-6, gioc-3, prod-7, gioc-4).**
- Tempo 1: Egida e contrattacco.
- Tempo 2: Lyra, l'Ordito e solo il ritardo.
- Tempo 3: NOVE, Fuorigiri, Sfiato, Egida per coprirlo.
- Tempo 4: Affondo, Risonanza, Infranto, poi la catena, sul Campanaro.
- Gli elementi si insegnano in E2.

Prima del primo scontro una frase dice la meta e la posta; all'arrivo di NOVE una battuta dice perché resta. Aiuti senza testo: comando consigliato evidenziato, barra della Risonanza che si crepa con un suono, icona Infranto che pulsa sull'Ordito. Alla prima comparsa di ogni termine nei menu, un'etichetta di una riga (non è un riquadro di tutorial). L'anteprima è condizionale: con il cursore su un'azione, l'Ordito mostra lo spostamento prima della conferma.

F1 cade dentro lo scontro del Campanaro, con etichette esplicite: «Incastona: il testo brucia» / «Custodisci: resta nel Cantario». NOVE dichiara il costo. La pressione viene da un colpo **annunciato sull'Ordito** (un Rintocco finale su tutti), solo in parte evitabile, non da un valore di PV imposto.

**D-25 · Persistenza (prod-10, gioc-6, gioc-7, orig-3; rivede D-01).** I livelli sono due.
- **Partita**: un solo slot, con checkpoint, party, Cantario della partita in corso e stato della storia.
- **Meta**: l'archivio dei finali conclusi (un Cantario in sola lettura per finale, l'ultimo per ciascuno), le impostazioni, il Lessico e i finali visti.

«Nuova partita» cancella solo la partita.

Il finale A svuota i testi del Cantario di quella partita (restano i titoli) **nel momento della conferma, tutto insieme**. La voce A dell'archivio resta per sempre senza testi. In una nuova partita i Frammenti si ritrovano leggibili, e lo si dice.

Come accade, nell'ordine:
- un preavviso al falò;
- un unico avviso fuori dalla storia, con il carattere dell'interfaccia, che dice in modo fattuale che cosa viene cancellato, che cosa resta e che il browser può cancellare i dati per conto suo;
- poi la cancellazione dentro la scena, riga per riga, mentre la donna dà il nome al bambino, con la conferma pronunciata da Lyra.

Niente doppia conferma; NOVE non ha battute in più nella nuova partita. Il gioco chiede `navigator.storage.persist()`. Gli antecedenti dichiarati sono NieR:Automata (finale E) e Undertale. La specifica di una pagina è `docs/gate0/PERSISTENZA.md`.

**D-26 · Sconfitta e ripresa (prod-2, desi-11).** Salvataggio automatico all'ingresso di ogni scena. Dopo una sconfitta, «Riprova» riparte subito dall'inizio dello scontro (per il boss, dall'inizio della fase in corso) e salta i dialoghi già visti. I Frammenti tornano allo stato d'inizio scontro: gli incastoni di un tentativo perso si annullano. Nuovo target T6: tra la sconfitta e il primo comando del nuovo tentativo passano ≤ 10 s, senza dialoghi già visti.

**D-27 · Lessico (gioc-10, orig-24, prod-7).** Al massimo 20 termini a schermo, un solo nome per ogni oggetto, e per ciascuno il punto in cui si impara.
- Rinomine a schermo: Timeline → **Ordito**; Overclock → **Fuorigiri**; postura offensiva di Kaelen Frattura → **Affondo** (rivede D-03; rompe la catena Frattura/Infranto/Frammento); il puzzle → **Accordo dei colori**.
- In interfaccia sempre «Frammento», mai «eco» o «Residuo», e sempre «Cantario».
- Gli stadi dell'Eclissi senza nome proprio a schermo (un'icona); la Nozione resa come icona.
- Una voce di menu «Lessico» che sopravvive al finale A.
- I nomi a schermo stanno nei dati; gli identificativi interni si allineano al Gate 1b.

**D-28 · Originalità (orig-1…3, orig-16…19, orig-22, orig-25…27).**
- Rompere almeno tre coincidenze con FFX:
  - Neve è la **maestra** di Lyra, non la sorella;
  - Kaelen non fece da scorta: **chiuse da fuori la porta del Cristallo** («Ho chiuso», non «Ho aspettato»);
  - una terza rottura strutturale a scelta della narrativa.
- Via «Materia» e «HD-2D» come descrittori del nostro gioco (README, one-pager, codice). Il nostro look è «diorama di sprite in pixel con luce volumetrica e profondità di campo». «HD-2D» può comparire solo negli Antecedenti noti, come riferimento della direttiva.
- Il Frammento si fonde nella lama e la cambia a vista; non entra in uno slot.
- Ninna nanna senza «neve»; NOVE ha un tic proprio (il calore detto in note), non «Domanda:»; la Brace salva quando i tre si siedono.
- Una sezione **«Antecedenti noti»**: per ciascuno, che cosa prendiamo e dove divergiamo. Vi rientrano FFX, Octopath Traveler, Materia e Junction, Chrono Trigger, NieR:Automata, Undertale, *Il gigante sepolto* di Ishiguro, Lem e Xenogears per il titolo, il falò di Dark Souls, e le omonimie dei nomi della direttiva.
- Fonti letterarie: una tabella «idea → elemento del gioco»; ciò che resta senza elemento si toglie. Citazioni corrette (Leopardi: «subito scordi») o, se non verificabili su un'edizione, parafrasi senza virgolette segnate «da verificare (LET)».

**D-29 · Nomi e titolo della direttiva restano** (vedi §0). La critica va in REVISIONE_CLIENTE con le alternative.

**D-30 · Il puzzle (gioc-11, prod-17, orig-6).**
- Un'unica anticamera con tre piedistalli. Il piedistallo 3 ha due cristalli (uno giallo e uno torbido) e una vetrata gialla: la soluzione è Luce sul torbido, poi lasciarlo vuoto.
- Il torbido intorbida le vetrate vicine; il cristallo limpido si chiama «quieto».
- Le vetrate mostrano sempre la somma corrente (colore, simbolo e nota).
- Aiuti a 90, 180 e 300 secondi; «al massimo due gesti».
- Riusa l'interazione delle ispezioni; grey-box al Gate 2 per T4.
- Lo scontro E2 non cade dentro la sequenza del puzzle.

**D-31 · Brenn (orig-12, gioc-2).** Brenn è il PNG **mercante** dell'Atto I (la direttiva chiede un «mercante/archivista»): custodisce e vende le vecchie tavole dei rintocchi, ma non sa leggerne la notazione. F3 è una di quelle tavole e si decifra nell'Archivio. L'unico archivista è Malakor, con il suo Registro. «Nessuno lo sa, tranne l'Archivista» resta vero.

**D-32 · Modello dei tempi e fonte di verità (prod-1, orig-5, desi-11).**
- Il beat sheet vive in **`docs/gate0/beats.json`** (schema al §2). `tools/gate0/beats.py` calcola tempi, tabelle, quote di lettura e le **due curve** (percorso completo e percorso minimo), e controlla i vincoli. One-pager, SVG e T1/T2 ne derivano: niente numeri scritti a mano altrove.
- Vincoli, calcolati ai valori centrali delle bande di combattimento:
  - percorso completo senza sconfitte ≤ **23:00**;
  - percorso completo con un tentativo in più sulla fase più lunga del boss ≤ **25:00**: è il tetto della direttiva;
  - percorso minimo fra **17:00 e 21:00**.
- Bande per atto, percorso completo senza sconfitte: I 4:30–6:00 · II 7:00–9:00 · III 7:00–8:30.
- Lettura: ≤ 40 % del percorso completo.
- **Conseguenza per la scrittura** (la narrativa deve farci i conti, non aggirarli). Il combattimento ai valori centrali vale circa 10–11 minuti: E1 3:00, E2 1:30, E3 2:00, boss 4:45. Il puzzle circa 2:30–3:00; attraversamenti e regia senza testo circa 1:15; decisioni circa 3:00 (sette Frammenti × 15 s, più 60 s per la scelta finale). Lo spazio per la lettura del percorso completo è quindi di circa **1.000–1.200 parole lette** (a 180 parole al minuto), contro le 1.920 della prima stesura. La brevità densa è un pilastro: la prosa va riscritta più corta, non spostata in «opzionale».

## 2. Schema di `docs/gate0/beats.json`

```json
{
  "versione": 2,
  "parametri": { "parole_al_minuto": 180, "s_decisione_frammento": 15, "s_scelta_finale": 60 },
  "beats": [
    {
      "id": "I.01",
      "atto": 1,
      "titolo": "Apertura sul Ponte",
      "luogo": "Ponte delle Campane Sospese",
      "percorso": "obbligatorio",
      "parole_obbligatorie": 0,
      "parole_opzionali": 0,
      "parole_interfaccia_bloccante": 0,
      "parole_battaglia": 0,
      "incontro": null,
      "combattimento_s": 0,
      "fase_boss": null,
      "puzzle_s": 0,
      "attraversamento_s": 25,
      "decisioni_frammento": 0,
      "scelta_finale": false,
      "intensita": 2,
      "insegna": [],
      "verifica": [],
      "frammenti": [],
      "salvataggio": true,
      "note": "una riga"
    }
  ]
}
```

- `percorso`: `"obbligatorio"`, `"opzionale"`, oppure `"finale:A"`, `"finale:B"`, `"finale:C"` per i beat che appartengono a un solo finale.
  - Il **percorso minimo** è la somma dei beat obbligatori più il finale A o B più lungo (C non è disponibile sul minimo).
  - Il **percorso completo** somma obbligatori, opzionali e il più lungo fra A, B e C.
- `parole_obbligatorie`: testo che blocca l'avanzamento in quel beat, compresi i testi dei Frammenti inevitabili.
- `parole_opzionali`: testo che si legge solo se lo si cerca (ispezioni, seconda domanda). Per un beat con `percorso: "opzionale"`, tutte le sue parole vanno qui.
- `parole_interfaccia_bloccante`: testo d'interfaccia che si deve leggere per proseguire (etichette delle scelte, avviso del finale A).
- `parole_battaglia`: battute in battaglia (≤ 7 parole l'una). Non contano nel tempo di lettura, perché stanno già dentro `combattimento_s`.
- `combattimento_s` è il valore centrale della banda dell'incontro. Per il boss si usa un beat per fase, con `fase_boss: 1` o `2`.
- `insegna` / `verifica` usano i nomi del Lessico (D-27). Una meccanica può comparire in `verifica` solo dopo essere comparsa in `insegna`; nel boss compaiono al massimo 3 regole nuove (desi-7).
- Campo opzionale di primo livello `"varianti": [{ "id", "parole", "nota" }]`: testo scritto che non sta su un percorso lineare (varianti del falò, battute della veglia, risposte alternative nel confronto).
- **Regole di conteggio (valgono per lo strumento, per TARGET N3 e per la narrativa):**
  - N3 riga 1 = `parole_obbligatorie` + `parole_interfaccia_bloccante` sul percorso minimo, con il finale più lungo fra A e B.
  - N3 riga 2 = la stessa somma più `parole_opzionali` sul percorso completo, con il finale più lungo fra A, B e C.
  - N3 riga 3 (totale scritto) = `parole_obbligatorie` + `parole_opzionali` + `parole_battaglia` di **tutti** i beat, tutti i finali compresi, più le varianti. L'interfaccia ha un tetto proprio (riga 4), che si misura al Gate 3 sul testo vero; lo strumento riporta solo la somma dell'interfaccia bloccante.
- Tempo di un beat = (`parole_obbligatorie` + `parole_interfaccia_bloccante` [+ `parole_opzionali` sul percorso completo]) ÷ parole al minuto + `combattimento_s` + `puzzle_s` + `attraversamento_s` + decisioni × 15 s + (60 s se c'è la scelta finale).

## 3. Target da riscrivere (indicazioni per TARGET.md, rev. 4)

- **Regola dei cambiamenti.** Ogni target cambiato porta una riga di registro con la data, il rilievo che lo motiva e l'indicazione se il cambiamento **stringe** o **allenta** il target. Un allentamento richiede la firma del cliente (REVISIONE_CLIENTE). I risultati del Gate 1 v1 restano registrati contro i target della rev. 3 (con i loro FAIL); i target della rev. 4 si misurano al Gate 1b.
- **T1** mediana 15–25 min (direttiva), più i vincoli di D-32. **T2** con le bande di D-32. **T5**: 4 incontri obbligatori, con la definizione di «incontro». **T6** nuovo (D-26). **T3**: definire l'evento («finestra di testo bloccante aperta su un nodo obbligatorio»).
- **C1** riscritto (desi-9): con un'azione sotto il cursore, l'anteprima coincide con l'ordine eseguito fino all'input successivo. Ogni azione nemica che sposta l'ordine si vede appena entra nelle 8 caselle. I turni saltati occupano la loro casella. I Frammenti non toccano la velocità. Le reazioni di Malakor sono immediate e senza casella.
- **C3**: due configurazioni di riferimento (minima: F1, F2, F4, F7, niente falò; completa) e politiche congelate per iscritto, con l'hash del codice in TARGET.md prima di toccare i numeri del boss. Esperto ≥ 97 % con margine di PV 15–35 %; la difficoltà la misura C12.
- **C4**: la politica cieca gioca con 7 incastonati.
- **C6**: scala per scontro della politica greedy (E2 60–80 %, E3 25–40 %, boss ≤ 30 %); E1 ha una banda propria.
- **C7**: misurato anche sul danno subito (−30/−50 %), con la nomenclatura di D-03 e D-27.
- **C9**: 4:00–5:30. **C10**: ripresa dall'inizio della fase.
- **C11** come ablazione (desi-4):
  - senza una meccanica-firma l'esperto vince ≤ 50 %;
  - con una sola meccanica attiva vince ≤ 30 %;
  - il calo dovuto alla meccanica più forte non supera il doppio di quello della più debole.
- **C12**: si rinomina «proxy di difficoltà (SIM)», con la politica «media» (orizzonte di una mossa, legge le prime 3 caselle, mai incastoni casuali), più un target PT di difficoltà percepita 3–4 su 5.
- **M1** 70–85 %; **M2** curva per k = 0…7; **M6** e il controllo per Frammento (D-18); i target SIM di D-20.
- **M3**:
  - fra i tester che arrivano all'altare senza C, A e B sono scelti ciascuno da almeno un tester;
  - alla domanda «fra accendere e spezzare c'era una scelta giusta?» almeno 3 su 5 rispondono «no» o «dipende»;
  - per chi ottiene C, «il terzo finale è costato qualcosa?» con almeno 3 su 5 che sanno nominare il costo.
- **M4**: almeno 2 su 5 ottengono C al primo giro; almeno 3 su 5 sanno dire che cosa serviva.
- **M5**: rubrica scritta prima del test, con due valutatori indipendenti (prod-4). Tester fissati a 5.
- Nuovi target PT/TEL:
  - Frammenti incastonati prima del boss: media fra 2 e 5, e non tutti i tester agli estremi (prod-3);
  - almeno 3 su 5 riaprono il Cantario o il titolo dopo il finale (prod-10);
  - in E2 almeno il 70 % provoca un Infranto e usa un ritardo senza aiuti (desi-7).
- **N3** su quattro righe:
  1. obbligatorio sul percorso minimo, compresi i Frammenti inevitabili e l'interfaccia bloccante: ≤ 750 parole;
  2. letto sul percorso completo: ≤ 1.200;
  3. totale scritto con tutte le varianti: ≤ 2.600;
  4. interfaccia: ≤ 400.

  Battute di battaglia ≤ 250 parole, al massimo 7 l'una. Le regole di conteggio si fissano nel checker INK prima del Gate 3.
- **P5** secondo WCAG 2.3.1 (soglie per i lampi generali e per i lampi rossi), con un'implementazione nostra dell'algoritmo verificata su vettori di prova. **P3**: un dispositivo di riferimento nominato. **N4**: definire «bloccante». **N5**: lista chiusa di titoli di confronto con checklist (prod-16).

## 4. Chi scrive che cosa (per non pestarsi i piedi)

- **Narrativa** (autore della narrativa): `docs/gate0/NARRATIVA_STRUTTURA.md` (riscritta: v2), `docs/gate0/beats.json`, `docs/gate0/revisione/REGISTRO_NARRATIVA.md`.
- **Produzione** (produttore):
  - `docs/gate0/TARGET.md` (rev. 4), `docs/DECISIONI.md` (colonne nuove e D-17…D-32), `docs/gate0/PERSISTENZA.md` (nuovo);
  - `docs/gate0/ONE_PAGER.md`: tutto, tranne la tabella dei beat e la curva, che genera lo strumento fra i marcatori `<!-- beats:inizio -->` e `<!-- beats:fine -->`;
  - `tools/gate0/beats.py`, che sostituisce `curva_intensita.py`;
  - `docs/REVISIONE_CLIENTE.md` (firme e obiezioni da girare al cliente), `README.md` (via «HD-2D» come descrittore), `docs/gate0/revisione/REGISTRO_PRODUZIONE.md`.
- **Integrazione** (produttore, dopo i due precedenti): esegue lo strumento, riallinea i numeri fra i documenti, scrive `docs/gate1/PIANO_1B.md` (le modifiche al motore di combattimento che la revisione implica).
- **Non toccare**: `src/`, `sim/`, `test/`, `docs/gate1/` (salvo il nuovo PIANO_1B.md), `docs/gate2/`, `assets/`, `tools/assets/`, `tools/audio/`, `e2e/`. Due altri lavori sono in corso su quei file: la correzione del Gate 1 e la fase 2a del Gate 2.
- Nessuno fa commit: li fa il produttore.
