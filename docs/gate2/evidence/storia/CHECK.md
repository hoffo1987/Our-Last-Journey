# Checker del copione — rapporto

> Generato da `tools/story/check.mjs`. Sorgenti: `story` · beat sheet: `docs/gate0/beats.json`.
> Le parole si contano sul testo che il runtime produce esplorando la storia compilata; i tetti vengono da `tools/story/limiti.json`, che li legge da TARGET.md.

**Esito: PASS**

## Storia «solaris»

- Copertura: atti 1 misurati sul copione, il resto dichiarato in beats.json.
- Esplorazione: 395 stati e 565 transizioni (limite 400.000), conclusa; 27 nodi su 27; 38 righe e 4 scelte distinte.
- Stati finali per finale: atto1 73.

### Controlli

| Esito | Controllo | Valore | Vincolo |
|---|---|---|---|
| PASS | P.tetti · I tetti di limiti.json compaiono nei documenti che citano | 14 tetti | tutti |
| PASS | P.intestazione · Tag globali del copione | storia «solaris», atti 1, finali atto1 | validi |
| PASS | N1.esplorazione · Esplorazione esaustiva conclusa | 395 stati, 565 transizioni | ≤ 400.000 stati, pila delle chiamate ≤ 32 |
| PASS | N1.nodi · Knot, stitch e funzioni raggiunti | 27 su 27 | 100 % |
| PASS | N1.vicoli · Vicoli ciechi | 0 | 0 |
| PASS | N1.uscita · Stati da cui nessun finale è raggiungibile (cicli senza uscita) | 0 | 0 |
| PASS | N1.finali · Finali dichiarati raggiunti | 1 su 1 | tutti |
| PASS | N1.errori · Errori di esecuzione del copione | 0 | 0 |
| PASS | N1.turni · Il copione non legge l'indice dei turni (TURNS, TURNS_SINCE) | non usati | vietati |
| PASS | N1.sequenze · Nessun testo che cambia da solo a ogni visita ({a|b}, {&…}, {!…}) | nessuna | vietate |
| PASS | TAG.forma · Righe e scelte con i tag obbligatori e validi | 38 righe, 4 scelte | 0 problemi |
| PASS | TAG.categorie · Categorie verificate sul grafo (obbligatoria = inevitabile, opzionale = evitabile, testo di un beat opzionale o di un finale solo sui suoi percorsi) | 0 righe fuori categoria | 0 |
| PASS | N3.beat · Parole misurate uguali a quelle dichiarate in beats.json, beat per beat | 12 voci | scostamento 0 |
| PASS | N3.riga1 · N3 riga 1: obbligatorio sul minimo (finale A) | 534 parole | ≤ 750 |
| PASS | N3.riga2 · N3 riga 2: letto sul completo (finale C) | 733 parole | ≤ 1.200 |
| PASS | N3.riga3 · N3 riga 3: totale scritto con tutte le varianti e tutte le forme | 1.423 parole | ≤ 2.600 |
| PASS | N3.riga4 · N3 riga 4: interfaccia bloccante nel copione | 118 parole | ≤ 400 |
| PASS | N3.battaglia · Battute di battaglia, totale | 226 parole in 18 battute misurate | ≤ 250 |
| PASS | N3.lunghezza · Lunghezza delle battute | tutte nei limiti | ≤ 25 parole, in battaglia ≤ 7 |
| PASS | T1.completo · Percorso completo senza sconfitte (finale C) | 21:50 | ≤ 23:00 |
| PASS | T1.ripresa · Percorso completo con un tentativo in più sulla fase più lunga del boss | 24:35 | ≤ 25:00 |
| PASS | T1.minimo · Percorso minimo (finali A e B) | A 19:56 · B 19:57 | 17:00–21:00 |
| PASS | T2.atto1 · Atto I sul percorso completo | 4:40 | 4:30–6:00 |
| PASS | T2.atto2 · Atto II sul percorso completo (non coperto dal copione: valori dichiarati) | 8:53 | 7:00–9:00 |
| PASS | T2.atto3 · Atto III sul percorso completo (non coperto dal copione: valori dichiarati) | 8:13 · 8:14 · 8:17 | 7:00–8:30 |
| PASS | T3.lettura · Lettura sul percorso completo (caso peggiore: finale C) | 18,6 % (4:04 su 21:50) | ≤ 40,0 % |
| PASS | LES.termini · Termini a schermo nel Lessico (D-27) e nessun nome vietato | 3 dei 20 termini usati | 0 problemi |

### Parole per beat: misurate e dichiarate

| Beat | Categoria | Misurate | Dichiarate | Scostamento |
|---|---|---:|---:|---:|
| I.02 | obbligatoria | 42 | 42 | 0 |
| I.03 | battaglia | 6 | 6 | 0 |
| I.04 | battaglia | 10 | 10 | 0 |
| I.05 | battaglia | 22 | 22 | 0 |
| I.06 | battaglia | 18 | 18 | 0 |
| I.07 | obbligatoria | 20 | 20 | 0 |
| I.07 | interfaccia | 35 | 35 | 0 |
| I.07 | battaglia | 14 | 14 | 0 |
| I.08 | obbligatoria | 34 | 34 | 0 |
| I.09 | opzionale | 23 | 23 | 0 |
| I.10 | opzionale | 32 | 32 | 0 |
| I.11 | opzionale | 9 | 9 | 0 |
| V.01 | variante | 12 | 12 | 0 |
| V.02 | variante | — | 18 | non coperta |
| V.03 | variante | — | 96 | non coperta |
| V.04 | variante | — | 24 | non coperta |
| V.05 | variante | — | 12 | non coperta |
| V.06 | variante | — | 35 | non coperta |
| V.07 | variante | — | 20 | non coperta |
| V.08 | variante | — | 10 | non coperta |
| V.09 | variante | — | 98 | non coperta |
| V.10 | variante | — | 8 | non coperta |
| V.11 | variante | — | 24 | non coperta |
| V.12 | variante | — | 72 | non coperta |
| V.13 | variante | — | 8 | non coperta |
| V.14 | variante | — | 24 | non coperta |

### Parole per atto

| Atto | Fonte | Obbligatorie | Opzionali | Interfaccia bloccante | Battaglia |
|---|---|---:|---:|---:|---:|
| I | copione | 96 | 64 | 35 | 70 |
| II | beats.json | 101 | 104 | 0 | 82 |
| III | beats.json | 352 | 19 | 83 | 74 |

### Parole lette e tempi per percorso e finale

| Percorso | Finale | Parole lette | Dichiarate in beats.json | Tempo | Quota di lettura |
|---|---|---:|---:|---:|---:|
| minimo | A | 534 | 534 | 19:56 | 14,9 % |
| minimo | B | 477 | 477 | 19:57 | 13,3 % |
| completo | A | 721 | 721 | 21:46 | 18,4 % |
| completo | B | 664 | 664 | 21:47 | 16,9 % |
| completo | C | 733 | 733 | 21:50 | 18,6 % |

### Lessico: prima comparsa dei termini

| Termine | Si impara in | Prima comparsa nel copione |
|---|---|---|
| Canto | I.02 | I.02 |
| Accensione | I.02, III.03 | — |
| Cantario | I.02, I.07 | I.02 |
| Egida | I.03 | — |
| Ordito | I.04 | — |
| Indugio | I.04 | — |
| Fuorigiri | I.05 | — |
| Sfiato | I.05 | — |
| Affondo | I.06 | — |
| Risonanza | I.06 | — |
| Infranto | I.06 | — |
| Sprone | I.06 | — |
| Frammento | I.07 | — |
| Incastona o custodisci | I.07 | I.07 |
| Elementi e debolezze | II.01 | — |
| Accordo dei colori | II.02 | — |
| Controcanto | II.06 | — |
| Cadenza | II.07 | — |
| Registro | III.04 | — |
| Eclissi | III.06 | — |

