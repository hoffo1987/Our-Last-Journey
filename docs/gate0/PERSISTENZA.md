# Solaris Fracta — Persistenza (D-25, D-26)

> Specifica scritta il 4 dicembre 2026 per i rilievi prod-10, gioc-6, gioc-7, orig-3 e prod-2, rivista lo stesso giorno dopo la verifica della revisione 4 (avviso del finale C, ripresa dalla Fase 2, «Rivedi il finale», telemetria). Si implementa al Gate 2b in `src/core/save.js`; si verifica con P8, N2 e T6 (`TARGET.md`).

## 1. Due livelli

| Livello | Chiave in `localStorage` | Contenuto |
|---|---|---|
| **Partita** (un solo slot) | `solaris-fracta/save`, con la riserva `solaris-fracta/save.bak` | checkpoint (ingresso dell'ultima scena), atto, party, stato dei sette Frammenti, Cantario della partita, stato della storia, tempo di gioco, tempo di gioco dall'ingresso di I.05 senza i tentativi persi (`minutiNove`: è il numero che NOVE dice nel finale C, NARRATIVA §3), punto di ripresa dello scontro o della fase in corso (`riprova`) e, durante la Fase 2, anche quello dell'inizio del boss (`riprovaScontro`), finale concluso (`concluso`: nessuno, A, B o C) |
| **Meta** | `solaris-fracta/meta`, con la riserva `solaris-fracta/meta.bak` | archivio dei finali conclusi (per A, B e C l'ultimo Cantario di quel finale, in sola lettura, con data e tempo di gioco), finali visti, voci del Lessico sbloccate, esito della richiesta di persistenza |
| Meta | `solaris-fracta/settings` (già oggi separata) | volumi, «Riduci lampi», «Riduci movimento», velocità del testo, consenso alla telemetria |
| Prova (solo build di playtest) | `solaris-fracta/telemetria` | eventi della telemetria, con il consenso (§9) |

Il Cantario si apre dalla schermata del titolo fin dalla prima sessione: mostra la partita in corso e, sotto, l'archivio dei finali conclusi. Così il giocatore vede che il Cantario vive fuori dalla partita (gioc-6).

## 2. Che cosa cancella ogni comando, che cosa sopravvive

| Comando o evento | Partita | Archivio, finali visti, Lessico | Impostazioni |
|---|---|---|---|
| **Nuova partita** (titolo; se c'è una partita in corso o conclusa, una conferma semplice) | cancellata con la riserva, poi ne nasce una nuova | restano | restano |
| **Ricomincia** (menu di pausa; stessa conferma) | come «Nuova partita» | restano | restano |
| **Riprova** (dopo una sconfitta) | non cancella: ricarica il punto `riprova`, cioè l'inizio dello scontro, della fase del boss o, in E1, del tempo in corso; Frammenti, vita e scorte tornano allo **stato all'inizio dello scontro o della fase in corso**, quindi gli incastoni del tentativo perso si annullano; il tempo del tentativo perso non entra in `minutiNove` | restano | restano |
| **Riprova → «Dall'inizio dello scontro»** (offerta solo dopo una sconfitta in Fase 2, accanto a «Dalla Fase 2», che è già selezionata e ricarica `riprova`) | ricarica `riprovaScontro`: inizio della Fase 1 con lo stato d'inizio del boss; si annullano anche gli incastoni fatti in Fase 1 | restano | restano |
| **Finale A**, alla conferma | `concluso: A`; i testi del Cantario della partita diventano vuoti, restano i titoli; la riserva si riscrive uguale; la chiave di quarantena si toglie | la voce A si scrive o si sostituisce: titoli senza testi, per sempre. Le voci B e C già presenti restano intatte | restano |
| **Finale B**, alla conferma | `concluso: B`; il Cantario resta com'è | la voce B si scrive o si sostituisce con il Cantario completo, in sola lettura | restano |
| **Finale C**, alla conferma | `concluso: C`; il Cantario passa allo stato «testimonianza» | la voce C si scrive o si sostituisce | restano |
| **Cancella tutti i dati** (Impostazioni, conferma semplice) | cancellata | cancellati | tornano ai valori di partenza; si cancella anche la chiave della telemetria |
| **Rivedi il finale** (archivio dei finali) | non la tocca | non li tocca: la scena si rigioca in sola lettura, senza scelta e senza scritture | restano |

Dopo un finale la partita resta conclusa: il titolo offre «Nuova partita» e «Cantario», non «Continua». Il giocatore lo sa prima di scegliere: sotto le tre opzioni dell'altare c'è la riga «La scelta chiude la partita.» (interfaccia bloccante di III.08, contata in `beats.json`). In una nuova partita i Frammenti si ritrovano leggibili, e gli avvisi dei finali A e C lo dicono. NOVE non ha battute in più nella nuova partita. **Rivedi il finale:** ogni voce dell'archivio ha questo comando, che rigioca la scena del finale concluso; serve anche a chi ha chiuso la scheda durante una scena (la discesa di B, per esempio), perché lo stato si scrive alla conferma, prima della scena (§4).

## 3. Salvataggi automatici

- All'**ingresso di ogni scena** (i beat con `salvataggio: true` in `beats.json`) il gioco scrive la partita con il checkpoint di quella scena.
- All'**inizio di ogni incontro, di ogni fase del boss e di ognuno dei quattro tempi di E1** scrive il punto `riprova` (in E1 la ripresa riparte dal tempo in corso, NARRATIVA §8.4). Se la scheda si chiude durante uno scontro, alla riapertura si riparte dall'ultimo punto `riprova`.
- **Al montacarichi (II.08)** il party torna a vita piena durante la salita (D-33, provvisoria); i Tonici restano quelli che erano. I salvataggi da III.01 in poi e il punto `riprovaScontro` dell'inizio del boss hanno quindi il party già rimesso in forze; chi ricarica il salvataggio di II.08, scritto all'ingresso, rivede la salita e il ristoro.
- **Al cambio di fase del boss (III.05)** gli eroi a terra si rialzano con poca vita (il valore si fissa al Gate 1b, PIANO_1B 1b-18); solo dopo si scrive il punto `riprova` della Fase 2. All'inizio della Fase 1 il gioco conserva in `riprovaScontro` lo stato d'inizio del boss, che resta finché il boss non cade.
- «Riprova» salta i dialoghi già visti: tra la sconfitta e il primo comando passano al massimo 10 s (T6).

## 4. Il finale A, nell'ordine

1. **Preavviso alla Brace**, dentro la storia, per tutti: in II.05, quando i tre si siedono (beat obbligatorio). LYRA: «Quello che decideremo lassù varrà anche per il Cantario.» (NARRATIVA §8.2).
2. **Avviso fuori dalla storia**, per tutti, con il carattere dell'interfaccia e senza voce di personaggio. Il testo è della narrativa (NARRATIVA §3, finale A) e si conta in `beats.json` (III.09A, interfaccia bloccante: il conteggio aggiornato lo dà `beats.py`). Testo esatto:

   > Questa scelta cancella dal salvataggio i testi del Cantario di questa partita. Restano i titoli, le impostazioni, il Lessico e i finali già conclusi. In una nuova partita i Frammenti si ritrovano leggibili. Il browser può cancellare i dati anche per conto suo.

   Pulsanti: **«Continua»** e **«Torna alla scelta»**. È l'unica conferma: niente doppia conferma.
3. **Scrittura atomica**, subito dopo «Continua», prima della scena: una sola scrittura della chiave della partita, con `concluso: A`, il Cantario svuotato e il checkpoint `finale:A`. In `localStorage` la scrittura di una chiave è tutta o niente. Poi si riscrive la riserva, si toglie la quarantena e si aggiorna l'archivio. Se la scheda si chiude fra un passo e l'altro, al caricamento successivo la **riconciliazione** (§6) completa i passi mancanti.
4. **La scena:** la cancellazione si vede riga per riga mentre la donna dà il nome al bambino, con la conferma pronunciata da Lyra. La scena mostra ciò che è già accaduto: chiudere la scheda a metà non lascia lo stato a metà (gioc-6).

Antecedenti dichiarati: NieR:Automata (finale E), Undertale e OneShot (qualcosa che resta sul dispositivo dopo la fine); le divergenze sono nel one-pager, «Antecedenti noti».

### 4.1 Il finale C

Anche C cambia il salvataggio senza ritorno: i testi del Cantario della partita diventano le sette testimonianze dei tre, e così la voce C dell'archivio. Per questo ha lo stesso schema di A, più breve.
1. **Avviso fuori dalla storia**, dopo «Raccontare», con il carattere dell'interfaccia. Il testo è della narrativa (NARRATIVA §3, finale C) e si conta in `beats.json` (III.09C, interfaccia bloccante). Testo esatto:

   > Questa scelta sostituisce i testi del Cantario di questa partita con le parole dei tre. In una nuova partita i Frammenti si ritrovano leggibili.

   Pulsanti: **«Continua»** e **«Torna alla scelta»**.
2. **Scrittura atomica** dopo «Continua»: `concluso: C`, Cantario in stato «testimonianza», checkpoint `finale:C`; poi riserva e archivio. La riconciliazione (§6) completa i passi mancanti.
3. **La scena:** prima brucia il Registro, poi i tre raccontano, e le pagine del Cantario diventano le loro testimonianze mentre parlano. Come in A, la scena mostra ciò che è già scritto.

## 5. Permanenza nel browser

- Alla prima «Nuova partita», che è un gesto dell'utente, il gioco chiama `navigator.storage.persist()` una volta sola e scrive l'esito nel livello meta (concessa, negata, non disponibile). Firefox mostra una richiesta; Chromium decide da sé. Le Impostazioni mostrano l'esito in una riga; il gioco non insiste.
- Restano due casi che il gioco non può impedire, e per questo l'avviso li nomina: WebKit (Safari) cancella i dati scritti dagli script dopo 7 giorni di uso del browser senza visite al sito; la navigazione privata li perde alla chiusura.
- Si resta su `localStorage`, non su IndexedDB: i dati sono piccoli (decine di kB), la scrittura di una chiave è atomica e sincrona, e persistenza e cancellazioni del browser valgono allo stesso modo per entrambi.

## 6. Riconciliazione

A ogni caricamento e prima di ogni «Nuova partita» il gioco esegue una funzione idempotente:
- se la partita ha `concluso` e l'archivio non ha ancora quella partita, la copia nella voce del finale;
- se `concluso` è A o C, riscrive la riserva uguale alla partita e, per A, toglie la quarantena: nessuna chiave deve conservare i testi originali.

## 7. Test (P8, N2, T6)

BOT su **Chromium, Firefox e WebKit** (Playwright), su quattro stati dopo un finale:
1. **dopo A:** nessuna chiave (partita, riserva, quarantena, meta) contiene il testo di un Frammento; i titoli restano; la voce A dell'archivio è senza testi;
2. **dopo B:** la voce B dell'archivio è uguale al Cantario della partita;
3. **dopo C:** la voce C dell'archivio è in stato «testimonianza»;
4. **dopo A e poi «Nuova partita»:** la partita è nuova, i Frammenti sono di nuovo leggibili, la voce A resta senza testi, impostazioni e Lessico sono intatti.

In più: chiusura della scheda subito dopo «Continua», per A e per C (lo stato al caricamento è quello del punto 1 o 3); «Riprova» annulla gli incastoni del tentativo perso; dopo una sconfitta in Fase 2, «Dalla Fase 2» riparte con tre eroi in piedi e «Dall'inizio dello scontro» riparte dallo stato d'inizio del boss; «Rivedi il finale» non scrive nessuna chiave; un salvataggio v1 si carica come v2 senza perdere campi (INV); nella build di playtest, la telemetria si scrive solo con il consenso, si esporta come file e sparisce con «Cancella tutti i dati» (§9).

## 8. Differenze dal codice attuale e lavoro del Gate 2b

`src/core/save.js` oggi (versione 1) ha la partita, la riserva, la quarantena e le impostazioni. Al Gate 2b:
- **chiave nuova** `solaris-fracta/meta` (con la sua riserva e la sua versione, che parte da 1);
- **`SAVE_VERSION` da 1 a 2**, con `MIGRATIONS[1]`: aggiunge `concluso` (uguale a `cantario.ending` se c'era già un finale, altrimenti nessuno), `riprova` e `riprovaScontro` (vuoti) e `minutiNove` (zero); se un salvataggio v1 ha già un finale, la riconciliazione lo copia nell'archivio;
- **difetto da correggere:** oggi `write()` copia il salvataggio precedente nella riserva prima di scrivere, quindi dopo il finale A la riserva conserverebbe i testi, e `load()` potrebbe ripristinarli se la partita risultasse illeggibile. Il nuovo `concludeEnding(save, finale)` scrive lo stato concluso nella partita e nella riserva e toglie la quarantena;
- `eraseCantario()`, oggi pensata «dopo la doppia conferma», diventa una parte di `concludeEnding()` e segue l'unica conferma;
- `wipe()` resta per «Nuova partita» e «Ricomincia»; si aggiunge `wipeAll()` per «Cancella tutti i dati»;
- si aggiungono `reconcile()` (§6), la richiesta di persistenza (§5), `concludeEnding()` anche per C (§4.1), la ripresa dello scontro in Fase 2 (§3) e, nella sola build di playtest, la telemetria (§9).

## 9. Telemetria (solo build di playtest)

La telemetria è il verificatore di T1–T3, C8–C10, C14, M10 e M11. Esiste solo nella build di playtest: la build pubblica non ha né la chiave né le schermate.
- **Consenso.** Alla prima «Nuova partita» della build di playtest una schermata chiede il consenso, con l'informativa del one-pager («Telemetria») e due pulsanti: «Acconsento» e «Gioca senza registrare». Il consenso si scrive in `solaris-fracta/settings`; senza consenso non si scrive nessun evento.
- **Chiave e contenuto.** `solaris-fracta/telemetria`: un oggetto versionato con un identificativo casuale della sessione (nessun dato personale) e la lista degli eventi, ciascuno con il tempo di gioco e il tempo di parete: ingresso e uscita da ogni beat e incontro, apertura e chiusura di ogni finestra di testo bloccante (T3), decisioni sui Frammenti (FRAGMENT_DECISION), sconfitte e riprese, pause, apertura del Cantario e dell'archivio (M11), scelta finale. I testi letti non si registrano.
- **Dimensione.** Tetto di 1 MB. Una partita ne usa qualche decina di kB; se il tetto si raggiunge, il gioco smette di registrare e lo scrive nell'oggetto, senza togliere eventi vecchi.
- **Esportazione.** Dalla schermata finale e dalle Impostazioni, «Esporta i dati della prova» scarica un file JSON (`solaris-fracta-prova-<data>.json`); il file si consegna a mano a chi conduce il test. Il gioco non invia niente in rete.
- **Cancellazione.** «Cancella i dati della prova» toglie la chiave; «Cancella tutti i dati» la toglie insieme al resto (§2).
- **Test** (BOT al Gate 2b): senza consenso la chiave non esiste; con il consenso gli eventi di una partita del bot si esportano in un file valido; dopo «Cancella tutti i dati» la chiave non c'è più; la build pubblica non contiene le schermate della telemetria.
- I testi delle schermate stanno in `interfaccia.json` (sezione `solo_playtest`) e restano fuori dalla riga 4 di N3.
