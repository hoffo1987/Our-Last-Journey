# Catena della storia: limiti noti e regole di scrittura che li evitano

Stato al 2026-12-04, dopo quattro giri di verifica della catena (`tools/story/`, `src/story/`, `src/ui/dialogue.js`). Il cliente ha scelto di arrivare presto all'Atto I giocabile: il quinto giro di correzione non si fa. I casi qui sotto restano aperti nel checker. Il copione li evita con tre regole, che valgono in aggiunta a `STORIA_CONVENZIONI.md`.

## Esiti dell'ultima verifica

- `npm test`: 252 test passati. `e2e/dialogue.mjs`: 166 controlli su 166.
- Lente «contratto, determinismo, integrazione e accessibilità»: **pass** (due rilievi minori, sotto).
- Lente «onestà delle misure»: **due casi bloccanti**, tutti e due nel riconoscere le forme di una riga quando il testo passa da funzioni, tunnel o thread.

## Regole di scrittura del copione (vincolanti finché il checker non le controlla da sé)

1. **Una battuta si scrive sempre nel flusso del nodo, con i suoi tag sulla stessa riga.** Una funzione può restituire un valore o un pezzo di testo dentro una battuta scritta nel flusso; non stampa mai una battuta intera con i suoi tag. Un condizionale in linea non sceglie fra due chiamate di funzione che stampano testo: si scrive come blocco condizionale con righe distinte.
2. **Tunnel e thread non stampano testo.** Contengono logica, comandi esterni (`battle`, `fragment`, `camera`…) e scelte; le battute restano nei nodi che li chiamano.
3. **Una funzione che stampa testo si chiama da un solo punto,** oppure da più punti con gli stessi tag accessori.

Prima di ogni commit del copione: `grep` delle funzioni che contengono `#chi:` e dei tunnel o thread che contengono righe di testo deve dare zero risultati.

## Casi aperti nel checker

| Gravità | Caso | Effetto se il copione lo usa | Regola che lo evita |
|---|---|---|---|
| bloccante | Condizionale in linea che sceglie fra due chiamate di funzione che stampano la battuta intera | Le due forme diventano due righe: FAIL falso con `obbligatoria`, PASS falso con `opzionale`, N3 riga 1 sottostimata | 1 |
| bloccante | Due battute diverse che finiscono con lo stesso tunnel (o thread) che stampa testo | Le due battute diventano «forme» di una riga sola: PASS falso, N3 riga 1 sottostimata, FAIL falso di `TAG.forma` | 2 |
| minore | Lo stesso testo di funzione chiamato due volte con tag accessori diversi | N3 riga 3 (tutto lo scritto) minore di N3 riga 1 (letto sul minimo) | 3 |
| minore | Soglie inferiori dei tempi: il checker usa la forma più corta, `beats.py` la più lunga | Su un percorso al limite inferiore di T1 o T2 i due strumenti danno esiti opposti. Fa fede `beats.py` (D-32); il checker lo segnala come avviso | — |
| minore | Mutazioni non prese dai test: `lineOrigin` (riga che comincia dentro una funzione) e funzione annidata chiamata da due punti | Il codice di oggi è giusto; un cambio futuro potrebbe romperlo senza che un test se ne accorga | — |
| minore | `docs/gate2/evidence/storia/CHECK.md` e `check.json` non rigenerati con il checker corretto | Esiti e numeri identici; mancano i nomi e i campi nuovi | Si rigenerano col primo copione vero |

## Quando si chiudono

Prima del Gate 3 (tutti e tre gli atti): il checker deve rifiutare i costrutti delle regole 1–3 con un errore che nomina il nodo, così che le regole non dipendano più dalla disciplina di chi scrive.
