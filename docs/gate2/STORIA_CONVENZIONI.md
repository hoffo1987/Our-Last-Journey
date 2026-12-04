# Gate 2b — Convenzioni del copione

> Contratto per chi scrive `story/*.ink`. Chi lo rispetta ottiene un copione che compila
> (`tools/story/build.mjs`), si misura (`tools/story/check.mjs`) e si gioca (`ctx.story`,
> `src/ui/dialogue.js`). Le regole qui sotto non sono consigli: ognuna è controllata dal
> compilatore o dal checker, e accanto a ogni regola c'è l'identificativo del controllo che la
> verifica. Un esempio completo e funzionante è `test/fixtures/story/buona/` (frasi neutre, non
> testo del gioco): passa tutti i controlli ed è quello che usano i test e la prova nel browser.

## 0. Il giro di lavoro

```
node tools/story/build.mjs     # story/*.ink → assets/story/<nome>.json, manifesto aggiornato
node tools/story/check.mjs     # misura; scrive docs/gate2/evidence/storia/CHECK.md e check.json
```

- `build` si ferma al primo errore del compilatore e tratta gli avvisi come errori (comprese le
  note `TODO:` di Ink). Le sole eccezioni sono quelle elencate, con il motivo, in
  `tools/story/avvisi_ammessi.json`: oggi l'elenco è vuoto.
- `check` esce con 0 se tutti i controlli passano, 1 se anche uno solo fallisce o il copione non
  compila, 2 se in `story/` non c'è nessun file `.ink`. Opzioni: `--sorgenti DIR`, `--beats FILE`,
  `--rapporto DIR`, `--max-stati N`.
- Il checker confronta le parole del copione con `docs/gate0/beats.json`, beat per beat, con
  tolleranza zero: quando il testo di un beat cambia numero di parole, **si aggiorna beats.json
  nella stessa consegna** (è la fonte dei tempi, D-32) e si rigenera `BEAT_SHEET.md` con
  `tools/gate0/beats.py`.

## 1. Struttura dei file

- **Una radice per storia**: ogni file `.ink` direttamente in `story/` è una storia a sé e diventa
  `assets/story/<nome>.json` (asset `storia-<nome>` nel manifesto). I file inclusi stanno in
  sottocartelle (`story/parti/…`) e si includono dalla radice con `INCLUDE parti/atto1.ink`; un
  `INCLUDE` che esce dalla cartella della storia è rifiutato.
- **Intestazione** (tag globali, in testa alla radice, prima di ogni altra cosa). Controllo
  `P.intestazione`.

  ```ink
  # storia: solaris            // uguale al nome del file senza estensione
  # gruppo: atto1              // gruppo di caricamento nel manifesto
  # atti: 1                    // atti di beats.json che questo copione copre: 1, 2, 3
  # finali: atto1              // ogni valore che il copione passa a ending("…")
  # parlante: kaelen = Kaelen  // uno per voce: id minuscolo = nome a schermo
  # parlante: narratore =      // nome vuoto: la riga compare senza nome (narratore, sistema)
  ```

- **Dichiarazioni**: tutte le `EXTERNAL` di §5 e le `VAR` stanno in un file comune incluso per
  primo (vedi `test/fixtures/story/buona/parti/comune.ink`). Una funzione esterna non dichiarata
  nella tabella di §5 non esiste: il runtime la rifiuta al primo passo.
- **Nodi**: i knot sono le scene, gli stitch le loro parti. Ogni knot, ogni stitch e ogni funzione
  devono essere raggiunti da almeno un percorso (`N1.nodi`): una funzione scritta e mai chiamata
  conta come nodo morto.
- **Un copione parziale è ammesso.** Il copione dell'Atto I dichiara `# atti: 1`, finisce con
  `~ ending("atto1")` seguito da `-> END` e dichiara `# finali: atto1`. Il checker misura sul
  copione gli atti dichiarati e prende da beats.json le parole degli altri, dicendolo in ogni riga
  del rapporto («atti 1 misurati sul copione, il resto dichiarato»). Una riga che porta il beat di
  un atto non dichiarato è un errore (`TAG.forma`).

## 2. Che cosa è una riga

Ogni riga di testo che Ink produce è una battuta: arriva al gioco da sola, con i suoi tag, e il
giocatore la conferma prima della successiva. Ne segue:

- **Una riga, un testo, i suoi tag sulla stessa riga.** Niente colla (`<>`), niente testo dopo la
  parentesi di una scelta (`* [Resta] testo` produce una riga senza tag: tutto il testo della
  scelta sta dentro `[…]`).
- **Niente testo che cambia da solo a ogni visita** (`{uno|due}`, `{&…}`, `{!…}`): è un FAIL
  (`N1.sequenze`, che nomina il nodo). Le forme che nessun percorso arriva a mostrare non sarebbero
  né contate né lette dal Lessico. Se una battuta ha due forme, sono due righe, ognuna con i suoi
  tag, dentro un condizionale.
- **Testo condizionale dentro una riga o una scelta** (`{patto: così|cosà}`): ammesso. Ogni forma
  che va a schermo è una voce a sé: tutte sono contate (nella categoria e nel beat dei tag, che
  sono gli stessi), tutte passano dal Lessico, e beats.json dichiara la somma. Per la categoria
  (§3) resta **una riga sola**: è inevitabile se ogni percorso ne mostra una forma, evitabile se
  un percorso le evita tutte. Le forme devono avere gli stessi `beat` e `cat` (`TAG.forma`); se
  una forma deve stare in un'altra categoria, sono due righe dentro un condizionale. Il checker
  riconosce le forme della stessa riga dai pezzi scritti che hanno in comune (un testo o un tag);
  il testo stampato da una funzione non le unisce.
- **Il caso** (`{~a|b}`, `RANDOM`, `SEED_RANDOM`) non è un errore ma produce un avviso nel
  rapporto: il seme di Ink è fisso (9), ogni partita estrae lo stesso, e il testo delle alternative
  mai estratte non è né mostrato né contato. Non usarlo per il testo.
- **`TURNS()` e `TURNS_SINCE()` sono vietati** (`N1.turni`): contano i passi del giocatore, quindi
  renderebbero ogni stato diverso da ogni altro e l'esplorazione senza fine.
- **Conteggio delle parole**: una parola è una sequenza senza spazi che contiene almeno una
  lettera o una cifra. «L'Ottavo» vale uno; un trattino o una virgoletta da soli valgono zero.
- **Lunghezza** (`N3.lunghezza`): nessuna battuta oltre le 25 parole (NARRATIVA §11); una battuta
  di battaglia al massimo 7 (TARGET N3). Il testo d'interfaccia (`cat: interfaccia`) non ha il
  tetto delle 25: un avviso di sistema è un blocco solo.

## 3. Tag di riga

Sintassi: `#chiave: valore`, oppure `#parola` per le bandiere. Chiavi sconosciute o ripetute sono
errori (`TAG.forma`).

| Tag | Obbligo | Valori | Significato |
|---|---|---|---|
| `#chi: id` | sempre (tranne le righe `#etichetta`) | un id dichiarato con `# parlante:` | chi parla; il nome a schermo viene dall'intestazione |
| `#beat: ID` | sempre | un id di `beats.json` (`I.02`), oppure di una sua variante (`V.03`) | a quale beat appartengono le parole |
| `#cat: …` | sempre | `obbligatoria` · `opzionale` · `interfaccia` · `battaglia` · `variante` | la riga di N3 in cui le parole si contano |
| `#frammento: F1` | facoltativo | `F1`…`F7` | la riga è il testo di un Frammento (stile e Cantario) |
| `#titolo` | facoltativo, solo con `#frammento` | bandiera | la riga è il titolo del Frammento |
| `#etichetta: chiave` | facoltativo | `incastona` · `custodisci` | testo di un pulsante della scelta sul Frammento (§6) |

Le categorie, e come il checker le verifica **sul grafo** e non sulla parola di chi scrive
(`TAG.categorie`):

| `cat` | Campo di beats.json | Regola verificata |
|---|---|---|
| `obbligatoria` | `parole_obbligatorie` | la riga è inevitabile: ogni percorso verso un finale che comprende il suo beat la mostra. Vietata in un beat con `percorso: opzionale`. |
| *(tutte)* | — | **il testo sta dove il suo beat dice.** Il beat decide su quali percorsi le parole si contano: un beat `opzionale` non è nel percorso minimo, un beat `finale:X` è solo nei percorsi verso X. Perciò una riga, o il testo di una scelta, di un beat opzionale deve potersi evitare verso i finali del minimo, e quella di un beat `finale:X` deve potersi evitare verso ogni altro finale (e X dev'essere fra i `# finali:`). Altrimenti quelle parole si leggono e non si contano. |
| `opzionale` | `parole_opzionali` | la riga è evitabile: esiste un percorso verso i finali del minimo (A e B, o quelli dichiarati se il copione è parziale) che non la mostra. |
| `interfaccia` | `parole_interfaccia_bloccante` | testo che ferma il gioco senza essere dialogo: avvisi, etichette, testo delle scelte. Inevitabile come le obbligatorie, tranne le etichette delle scelte. |
| `battaglia` | `parole_battaglia` | battuta detta durante un incontro: vale **solo** nei nodi `batt_<incontro>` (§8), e lì è l'unica ammessa. |
| `variante` | `varianti[].parole` | testo che sostituisce o segue un'altra riga secondo lo stato (Frammenti, minuti di NOVE). Il `beat` è l'id della variante (`V.01`…), non quello del beat che la ospita. |

Esempio: l'avviso del finale A sta nel beat `finale:A` anche se chi lo legge può tornare indietro
e scegliere B, perché a B si arriva anche senza leggerlo. Una riga del beat `finale:C` scritta
prima della scelta finale, che tutti leggono, è un FAIL.

`N3.beat` confronta, per ogni beat e categoria, le parole misurate con quelle dichiarate: uno
scostamento diverso da zero, un beat che dichiara parole senza testo o testo in un beat che non ne
dichiara sono tutti FAIL. Per una variante si sommano tutte le forme scritte (è testo scritto in più,
N3 riga 3); in un copione parziale, una variante che il copione non tocca è riportata come «non
coperta» e non fallisce.

```ink
«Lo senti?» #chi: lyra #beat: I.02 #cat: obbligatoria
La campana non ha batacchio. #chi: narratore #beat: I.03 #cat: opzionale
Una scheggia di prova #chi: narratore #beat: I.07 #cat: obbligatoria #frammento: F1 #titolo
```

## 4. Scelte

Tutto il testo di una scelta sta fra parentesi quadre, tag compresi: `* [Resta #beat: II.03 #cat: interfaccia]`.

| Tag di scelta | Obbligo | Significato |
|---|---|---|
| `#beat: ID` e `#cat: interfaccia` | sempre, per una scelta di dialogo | il testo della scelta è interfaccia bloccante del beat. `#cat: variante` (con `#beat: V.xx`) se l'etichetta è la forma alternativa di un'altra. |
| `#spenta` | facoltativo | la scelta compare grigia e non si può prendere (annunciata come «non disponibile»). Il checker non la percorre; `choose()` la rifiuta. |
| `#ispezione: id` | per le interazioni nel mondo | la scelta non compare nel dialogo: si prende quando il giocatore interagisce con l'oggetto `id` (`world:interact { id }`). Il testo fra parentesi è un promemoria per chi scrive: non è mostrato né contato, e non vuole `beat` né `cat`. |

Regole:

- **Dialogo e mondo non si mescolano**: nello stesso punto le scelte sono tutte di dialogo oppure
  tutte ispezioni (`TAG.forma`).
- **Un punto di scelta ha sempre un'uscita**: se tutte le scelte aperte sono spente è un vicolo
  cieco (`N1.vicoli`). Un giro di ispezioni (`+` che torna al giro) deve avere un'uscita da cui si
  arriva a un finale, altrimenti è un ciclo senza uscita (`N1.uscita`).
- `*` (una volta sola) e `+` (ripetibile) valgono come in Ink. Un'ispezione che dà testo una volta
  sola è `*`; l'uscita da una zona è `+`.
- **Condizioni che interrogano il gioco.** Se la condizione di una scelta chiama una domanda di §5
  (`{fragment_state("F2") != "missing"}`), Ink deve fermarsi prima di valutarla e le scelte
  arrivano al passo *dopo* la battuta: il giocatore conferma la battuta e solo allora le vede. Per
  averle insieme alla battuta, leggi la risposta in una `VAR` prima della battuta
  (`~ narra = patto and trovato("F2")`) e usa la variabile nella condizione.

```ink
= giro
+ [campana #ispezione: campana] -> campana
* [parapetto #ispezione: parapetto] -> parapetto
+ [uscita #ispezione: uscita] -> uscita
```

## 5. Funzioni esterne

Una sola tabella, `src/story/commands.js`, letta dal runtime, dal checker e dai test. Numero e tipo
degli argomenti sono controllati a ogni chiamata; un argomento sbagliato è un errore del copione
(`N1.errori`). Tre generi.

**Con esito** — il gioco fa qualcosa che dura; la storia si ferma e riprende con il valore che la
funzione restituisce in Ink.

| Funzione | Esiti (valore di ritorno) | Effetto |
|---|---|---|
| `battle("E1")` | `"vittoria"` | la scena «gioco» avvia l'incontro. La sconfitta non torna alla storia: la gestisce la scena di battaglia, che riprende l'incontro (D-24). |
| `fragment("F1")` | `"kept"`, `"kaelen"`, `"lyra"`, `"nove"` | scelta sul Frammento: custodito, oppure incastonato nell'arma di uno dei tre. Lo stato del Frammento è aggiornato prima che la storia riprenda. |
| `sequence("id")` | `"fatto"` | una sequenza giocata senza testo (l'accordo della Cattedrale, uno spostamento obbligato): la storia aspetta che finisca. |

**Senza attesa** — regia e servizi: escono come `story:command { name, args }` e la storia prosegue.

| Funzione | Effetto |
|---|---|
| `music("cue")`, `music("")` | avvia il cue; con la stringa vuota ferma la musica. Inoltrata anche come `music:play` / `music:stop`. |
| `sfx("id")` | effetto sonoro; inoltrata anche come `sfx`. |
| `checkpoint("nome")` | salvataggio automatico. |
| `camera("preset")`, `walk("attore", x, z)` | regia nel diorama. |
| `play("attore", "animazione")` | un attore esegue un'animazione. |
| `fx("id")` | un effetto visivo del renderer. |
| `ending("A")` | dichiara il finale raggiunto. **Ogni percorso deve chiamarla prima di `-> END`** con un valore elencato in `# finali:`; altrimenti è un vicolo cieco (`N1.vicoli`). |

**La coda di una battuta.** I comandi senza attesa scritti dopo una battuta e prima di un punto di
scelta o di `-> END`, senza altro testo in mezzo, escono **insieme a quella battuta**: così
`story:end` e le scelte arrivano con l'ultima riga e il giocatore non deve confermare a vuoto.
Se dopo la battuta c'è un comando con esito o una domanda al gioco, niente è anticipato: quel
passo si fa quando il giocatore conferma. Un comando di regia che deve partire *dopo* la lettura
dell'ultima battuta (il buio prima dei titoli) è della scena, che lo fa quando la finestra si
congeda (`onDismiss`), non del copione.

**Domande** — risposta immediata dallo stato del gioco; il checker le prova con tutti i valori del
dominio.

| Funzione | Dominio | Significato |
|---|---|---|
| `fragment_state("F1")` | `"missing"`, `"kept"`, `"kaelen"`, `"lyra"`, `"nove"` | stato del Frammento adesso (un Frammento custodito può essere stato incastonato dal menu: il checker prova anche questo). |
| `nove_minutes()` | un intero ≥ 0; il checker prova 0, 61, 121 | minuti di gioco dall'ingresso di NOVE (PERSISTENZA §1), per la battuta che cambia a un'ora e a due. |

Funzioni aggiunte a quelle di CONTRATTI §4, e perché:

- `sequence` — l'Atto II ha tratti giocati senza testo che la storia deve aspettare; senza un
  comando con esito andrebbero finti con una battaglia.
- `play`, `fx` — la regia dei campioni di NARRATIVA §8.2 chiede gesti ed effetti che `camera` e
  `walk` non coprono.
- `ending` — senza una dichiarazione esplicita il checker non può distinguere un finale da un
  ramo dimenticato, e la scena non sa quale finale salvare.
- `fragment_state`, `nove_minutes` — le varianti di beats.json dipendono dallo stato dei Frammenti
  e dai minuti di NOVE, che vivono nel salvataggio e non nelle variabili di Ink.

### Come il gioco restituisce un esito

```ink
~ temp esito = fragment("F1")
{ esito == "kept":
    … #chi: lyra #beat: V.01 #cat: variante
- else:
    … #chi: nove #beat: V.01 #cat: variante
}
```

1. `ctx.story.next()` arriva al comando: emette `story:command { name, args, labels, waiting: true }`
   e restituisce `{ waiting: { name, args, labels } }`. La storia è ferma: `status()` vale
   `'waiting'`, `pending()` restituisce il comando, `next()` non produce altro.
2. La scena fa ciò che il comando chiede e poi chiama `ctx.story.resolve("kept")`. Un esito che
   non è fra quelli della tabella è rifiutato con un errore.
3. Il `next()` successivo riprende: la funzione restituisce l'esito al copione.

Il comando in attesa fa parte di `snapshot()`: un salvataggio preso mentre la storia aspetta
riprende sullo stesso comando. Dopo `restore()` il primo `next()` riemette i comandi di regia del
passo interrotto e di nuovo il comando in attesa (la scena ricostruisce la situazione), poi la
storia aspetta come prima. I test (`test/story.snapshot.test.js`) salvano e ripristinano a ogni
passo, con comandi in attesa e scelte aperte, e confrontano con la partita continua.

## 6. Frammenti

```ink
= scheggia
Una scheggia di vetro #chi: narratore #beat: I.07 #cat: obbligatoria #frammento: F1 #titolo
… il testo del Frammento … #chi: narratore #beat: I.07 #cat: obbligatoria #frammento: F1
Incastona: … #beat: I.07 #cat: interfaccia #etichetta: incastona
Custodisci: … #beat: I.07 #cat: interfaccia #etichetta: custodisci
~ temp esito = fragment("F1")
```

- Le righe `#etichetta` non sono battute: non arrivano al dialogo, non hanno `#chi`, e vengono
  consegnate alla scena insieme al comando che segue (`labels: { incastona, custodisci }`), che
  le mostra sui due pulsanti. Sono contate come interfaccia bloccante.
- Le etichette valgono per il primo comando con esito che le segue e poi si azzerano.

## 7. Ispezioni

Un oggetto ispezionabile è una scelta `#ispezione: id` in un giro (§4). Il testo che l'ispezione
produce è una riga come le altre: `cat: opzionale` se l'oggetto si può non guardare, con il `beat`
opzionale che lo ospita. Gli `id` sono quelli dei punti d'interesse dei dati del mondo
(`src/data/world/`): un id che il mondo non emette mai è una scelta che nessuno prenderà.

## 8. Battute di battaglia

Le battute dette durante un incontro non stanno nel flusso della storia: stanno in knot chiamati
`batt_<incontro>` (`batt_E1`), con uno stitch per occasione oppure il knot da solo.

```ink
=== batt_E1 ===
= apertura
Tre passi sono troppi. #chi: kaelen #beat: I.03 #cat: battaglia
-> DONE
```

- La scena di battaglia le chiede con `ctx.story.aside("batt_E1.apertura")`, che restituisce le
  righe ed emette `story:aside`. Lo stato della storia dopo la chiamata è identico a prima.
- Un a-parte finisce con `-> DONE`; non può avere scelte, comandi con esito né assegnazioni che
  debbano restare. Può leggere variabili e fare domande (`fragment_state`).
- Il checker esegue gli a-parte di un incontro dallo stato in cui la storia aspetta quel
  `battle("…")`: un knot `batt_X` senza un `battle("X")` che lo raggiunga è un nodo morto.

## 9. Finali

- Ogni percorso termina con `~ ending("…")` e poi `-> END`. Il valore deve essere in `# finali:`,
  e ogni finale dichiarato deve essere raggiunto (`N1.finali`).
- L'evento `story:end { ending }` esce insieme all'ultima battuta (§5, «La coda di una battuta»):
  `next()` la restituisce con `done: true`. La finestra di dialogo resta aperta finché il giocatore
  non l'ha letta, e una sola conferma la chiude.
- Il testo di un finale ha `cat: obbligatoria` nel beat con `percorso: finale:A` (o B, C): è
  inevitabile per chi arriva a quel finale, e solo per lui.

## 10. Lessico

`tools/story/lessico.json` riporta i venti termini di NARRATIVA §12 (D-27), i nomi ammessi e le
parole vietate. Controllo `LES.termini`, su ogni riga e su ogni scelta di dialogo:

- una parola con l'iniziale maiuscola che non apre una frase deve essere una forma di un termine
  del Lessico oppure un nome ammesso (personaggi, luoghi, nemici, ruoli, abilità…). Aggiungere un
  nome è un atto esplicito: si aggiunge a `nomi_ammessi`, con la sua fonte;
- le parole vietate (`Timeline`, `Overclock`, `Residuo`, «Nove» non in maiuscolo…) falliscono
  ovunque, con il termine da usare al loro posto;
- un termine che compare prima del beat in cui si impara produce un avviso, non un FAIL.

Dopo i puntini di sospensione, il punto, il punto esclamativo e quello interrogativo la frase
ricomincia e la maiuscola non è giudicata: lì un termine inventato non viene visto.

## 11. Variabili e dimensione dello stato

Il checker esplora **tutti** gli stati (ogni scelta, ogni esito, ogni risposta) e li riconosce
uguali quando variabili, posizione, contatori di visita e Frammenti interrogati coincidono. Il
limite dichiarato è `max_stati` in `tools/story/limiti.json` (400.000): oltre, l'esplorazione si
dichiara troncata e **ogni controllo che dipende dal grafo è FAIL** (N1, TAG, N3, T, LES: il loro
valore porta scritto «PARZIALE»), mai un PASS su un grafo visto a metà. `N1.esplorazione` nomina
ciò che non converge (il contatore, con il modo in cui il copione lo legge, la variabile o la pila
delle chiamate che cresce). Per restare sotto:

- **contatori di visita in un giro ripetibile**: leggi il conteggio di un nodo solo come «ci sono
  stato?» (`{campana: …}`, `{not campana: …}`, `* {campana} […]`) o confrontato con un numero
  scritto (`{campana >= 3: …}`): oltre la soglia il checker tratta i valori come uguali, e il giro
  converge. Un conteggio stampato (`{campana}`), sommato o copiato in una variabile resta esatto:
  se il nodo sta in un giro `+`, ogni passaggio è uno stato nuovo e l'esplorazione non finisce;
- un divert a variabile (`VAR ritorno = -> luogo.giro`, poi `-> ritorno`) è ammesso anche in un
  giro: Ink conta da sé le visite e i turni del nodo usato come valore, ma se il copione non li
  legge il checker non li guarda. `READ_COUNT(-> nodo)` con il nodo scritto vale come il nome del
  nodo (soglia). `READ_COUNT(variabile)` no: il checker non sa quale nodo è, tiene esatti i
  conteggi di tutti i nodi usati come valore, e in un giro non converge (`N1.esplorazione` lo dice);
- una `VAR` non deve contare i giri (`~ n = n + 1` dentro un giro `+`) per la stessa ragione;
- poche `VAR`, e solo per ciò che decide davvero del testo più avanti;
- chiedi lo stato di un Frammento solo dove una riga ne dipende: i Frammenti mai interrogati con
  un id scritto nel copione non moltiplicano gli stati;
- un `temp` dichiarato nel flusso (fuori da una funzione) resta nello stato della storia e lo
  distingue: usalo per l'esito di un comando che serve subito, non come memoria.

## 12. Che cosa controlla il checker, in breve

| Controllo | Che cosa misura |
|---|---|
| `P.tetti`, `P.intestazione` | i tetti di `limiti.json` compaiono ancora in TARGET.md e NARRATIVA; tag globali validi |
| `N1.esplorazione` | esplorazione conclusa entro il limite di stati; se è troncata, che cosa non converge, e tutti i controlli sul grafo diventano FAIL |
| `N1.nodi` · `N1.vicoli` · `N1.uscita` · `N1.finali` | nodi raggiunti; vicoli ciechi; stati da cui nessun finale è raggiungibile; finali dichiarati raggiunti |
| `N1.errori` · `N1.turni` · `N1.sequenze` | errori di esecuzione (argomenti, esiti, a-parte); uso dell'indice dei turni; testo che cambia da solo a ogni visita |
| `TAG.forma` · `TAG.categorie` | tag presenti e validi su ogni forma di ogni riga e scelta, uguali fra le forme della stessa riga; categorie confermate dal grafo riga per riga, e testo dei beat opzionali e dei finali solo sui loro percorsi |
| `N3.beat` | parole per beat e categoria uguali a beats.json |
| `N3.riga1`…`riga4` · `N3.battaglia` · `N3.lunghezza` | le quattro righe di N3, il totale e la lunghezza delle battute |
| `T1.*` · `T2.*` · `T3.lettura` | tempi per percorso e per atto e quota di lettura, con il modello di `tools/gate0/beats.py` e le parole misurate |
| `LES.termini` | Lessico |

I tetti non sono scritti nel checker: `tools/story/limiti.json` contiene, per ognuno, il frammento
di testo del documento che lo fissa, e il numero si legge da lì. Se TARGET.md cambia, il checker
e `test/story.limits.test.js` si fermano finché `limiti.json` non è riallineato.
