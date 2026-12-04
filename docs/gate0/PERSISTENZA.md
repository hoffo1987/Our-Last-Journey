# Solaris Fracta — Persistenza (D-25, D-26)

> Specifica di una pagina, scritta il 4 dicembre 2026 per i rilievi prod-10, gioc-6, gioc-7, orig-3 e prod-2. Si implementa al Gate 2b in `src/core/save.js`; si verifica con P8 e N2 (`TARGET.md`).

## 1. Due livelli

| Livello | Chiave in `localStorage` | Contenuto |
|---|---|---|
| **Partita** (un solo slot) | `solaris-fracta/save`, con la riserva `solaris-fracta/save.bak` | checkpoint (ingresso dell'ultima scena), atto, party, stato dei sette Frammenti, Cantario della partita, stato della storia, tempo di gioco, tempo di gioco dall'ingresso di I.05 senza i tentativi persi (`minutiNove`: è il numero che NOVE dice nel finale C, NARRATIVA §3), punto di ripresa dello scontro in corso (`riprova`), finale concluso (`concluso`: nessuno, A, B o C) |
| **Meta** | `solaris-fracta/meta`, con la riserva `solaris-fracta/meta.bak` | archivio dei finali conclusi (per A, B e C l'ultimo Cantario di quel finale, in sola lettura, con data e tempo di gioco), finali visti, voci del Lessico sbloccate, esito della richiesta di persistenza |
| Meta | `solaris-fracta/settings` (già oggi separata) | volumi, «Riduci lampi», «Riduci movimento», velocità del testo, consenso alla telemetria |

Il Cantario si apre dalla schermata del titolo fin dalla prima sessione: mostra la partita in corso e, sotto, l'archivio dei finali conclusi. Così il giocatore vede che il Cantario vive fuori dalla partita (gioc-6).

## 2. Che cosa cancella ogni comando, che cosa sopravvive

| Comando o evento | Partita | Archivio, finali visti, Lessico | Impostazioni |
|---|---|---|---|
| **Nuova partita** (titolo; se c'è una partita in corso o conclusa, una conferma semplice) | cancellata con la riserva, poi ne nasce una nuova | restano | restano |
| **Ricomincia** (menu di pausa; stessa conferma) | come «Nuova partita» | restano | restano |
| **Riprova** (dopo una sconfitta) | non cancella: ricarica il punto `riprova`, cioè l'inizio dello scontro, della fase del boss o, in E1, del tempo in corso; i Frammenti tornano allo stato d'inizio scontro, quindi gli incastoni del tentativo perso si annullano; il tempo del tentativo perso non entra in `minutiNove` | restano | restano |
| **Finale A**, alla conferma | `concluso: A`; i testi del Cantario della partita diventano vuoti, restano i titoli; la riserva si riscrive uguale; la chiave di quarantena si toglie | la voce A si scrive o si sostituisce: titoli senza testi, per sempre. Le voci B e C già presenti restano intatte | restano |
| **Finale B**, alla conferma | `concluso: B`; il Cantario resta com'è | la voce B si scrive o si sostituisce con il Cantario completo, in sola lettura | restano |
| **Finale C**, alla conferma | `concluso: C`; il Cantario passa allo stato «testimonianza» | la voce C si scrive o si sostituisce | restano |
| **Cancella tutti i dati** (Impostazioni, conferma semplice) | cancellata | cancellati | tornano ai valori di partenza |

Dopo un finale la partita resta conclusa: il titolo offre «Nuova partita» e «Cantario», non «Continua». In una nuova partita i Frammenti si ritrovano leggibili, e l'avviso del finale A lo dice. NOVE non ha battute in più nella nuova partita.

## 3. Salvataggi automatici

- All'**ingresso di ogni scena** (i beat con `salvataggio: true` in `beats.json`) il gioco scrive la partita con il checkpoint di quella scena.
- All'**inizio di ogni incontro, di ogni fase del boss e di ognuno dei quattro tempi di E1** scrive il punto `riprova` (in E1 la ripresa riparte dal tempo in corso, NARRATIVA §8.4). Se la scheda si chiude durante uno scontro, alla riapertura si riparte dall'ultimo punto `riprova`.
- «Riprova» salta i dialoghi già visti: tra la sconfitta e il primo comando passano al massimo 10 s (T6).

## 4. Il finale A, nell'ordine

1. **Preavviso al falò**, dentro la storia (per chi fa il falò).
2. **Avviso fuori dalla storia**, per tutti, con il carattere dell'interfaccia e senza voce di personaggio. Il testo è della narrativa (NARRATIVA §3, finale A) e si conta in `beats.json` (III.09A: 43 parole d'interfaccia bloccante, 39 di testo più i pulsanti). Testo esatto:

   > Questa scelta cancella dal salvataggio i testi del Cantario di questa partita. Restano i titoli, le impostazioni e il Lessico. In una nuova partita i Frammenti si ritrovano leggibili. Il browser può cancellare i dati anche per conto suo.

   Pulsanti: **«Continua»** e **«Torna alla scelta»**. È l'unica conferma: niente doppia conferma.
3. **Scrittura atomica**, subito dopo «Continua», prima della scena: una sola scrittura della chiave della partita, con `concluso: A`, il Cantario svuotato e il checkpoint `finale:A`. In `localStorage` la scrittura di una chiave è tutta o niente. Poi si riscrive la riserva, si toglie la quarantena e si aggiorna l'archivio. Se la scheda si chiude fra un passo e l'altro, al caricamento successivo la **riconciliazione** (§6) completa i passi mancanti.
4. **La scena:** la cancellazione si vede riga per riga mentre la donna dà il nome al bambino, con la conferma pronunciata da Lyra. La scena mostra ciò che è già accaduto: chiudere la scheda a metà non lascia lo stato a metà (gioc-6).

Antecedenti dichiarati: NieR:Automata (finale E) e Undertale.

## 5. Permanenza nel browser

- Alla prima «Nuova partita», che è un gesto dell'utente, il gioco chiama `navigator.storage.persist()` una volta sola e scrive l'esito nel livello meta (concessa, negata, non disponibile). Firefox mostra una richiesta; Chromium decide da sé. Le Impostazioni mostrano l'esito in una riga; il gioco non insiste.
- Restano due casi che il gioco non può impedire, e per questo l'avviso li nomina: WebKit (Safari) cancella i dati scritti dagli script dopo 7 giorni di uso del browser senza visite al sito; la navigazione privata li perde alla chiusura.
- Si resta su `localStorage`, non su IndexedDB: i dati sono piccoli (decine di kB), la scrittura di una chiave è atomica e sincrona, e persistenza e cancellazioni del browser valgono allo stesso modo per entrambi.

## 6. Riconciliazione

A ogni caricamento e prima di ogni «Nuova partita» il gioco esegue una funzione idempotente:
- se la partita ha `concluso` e l'archivio non ha ancora quella partita, la copia nella voce del finale;
- se `concluso` è A, riscrive la riserva uguale alla partita e toglie la quarantena: nessuna chiave deve conservare i testi.

## 7. Test (P8, N2)

BOT su **Chromium, Firefox e WebKit** (Playwright), su quattro stati dopo un finale:
1. **dopo A:** nessuna chiave (partita, riserva, quarantena, meta) contiene il testo di un Frammento; i titoli restano; la voce A dell'archivio è senza testi;
2. **dopo B:** la voce B dell'archivio è uguale al Cantario della partita;
3. **dopo C:** la voce C dell'archivio è in stato «testimonianza»;
4. **dopo A e poi «Nuova partita»:** la partita è nuova, i Frammenti sono di nuovo leggibili, la voce A resta senza testi, impostazioni e Lessico sono intatti.

In più: chiusura della scheda subito dopo «Continua» (lo stato al caricamento è quello del punto 1); «Riprova» annulla gli incastoni del tentativo perso; un salvataggio v1 si carica come v2 senza perdere campi (INV).

## 8. Differenze dal codice attuale e lavoro del Gate 2b

`src/core/save.js` oggi (versione 1) ha la partita, la riserva, la quarantena e le impostazioni. Al Gate 2b:
- **chiave nuova** `solaris-fracta/meta` (con la sua riserva e la sua versione, che parte da 1);
- **`SAVE_VERSION` da 1 a 2**, con `MIGRATIONS[1]`: aggiunge `concluso` (uguale a `cantario.ending` se c'era già un finale, altrimenti nessuno), `riprova` (vuoto) e `minutiNove` (zero); se un salvataggio v1 ha già un finale, la riconciliazione lo copia nell'archivio;
- **difetto da correggere:** oggi `write()` copia il salvataggio precedente nella riserva prima di scrivere, quindi dopo il finale A la riserva conserverebbe i testi, e `load()` potrebbe ripristinarli se la partita risultasse illeggibile. Il nuovo `concludeEnding(save, finale)` scrive lo stato concluso nella partita e nella riserva e toglie la quarantena;
- `eraseCantario()`, oggi pensata «dopo la doppia conferma», diventa una parte di `concludeEnding()` e segue l'unica conferma;
- `wipe()` resta per «Nuova partita» e «Ricomincia»; si aggiunge `wipeAll()` per «Cancella tutti i dati»;
- si aggiungono `reconcile()` (§6) e la richiesta di persistenza (§5).
