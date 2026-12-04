# Checker del copione — rapporto

> Generato da `tools/story/check.mjs`. Sorgenti: `test/fixtures/story/buona` · beat sheet: `test/fixtures/story/buona/beats.json`.
> Le parole si contano sul testo che il runtime produce esplorando la storia compilata; i tetti vengono da `tools/story/limiti.json`, che li legge da TARGET.md.

**Esito: PASS**

## Storia «prova»

- Copertura: tutto misurato sul copione.
- Esplorazione: 749 stati e 1.053 transizioni (limite 400.000), conclusa; 22 nodi su 22; 30 righe e 11 scelte distinte.
- Stati finali per finale: B 40 · A 40 · C 16.

### Controlli

| Esito | Controllo | Valore | Vincolo |
|---|---|---|---|
| PASS | P.tetti · I tetti di limiti.json compaiono nei documenti che citano | 14 tetti | tutti |
| PASS | P.intestazione · Tag globali del copione | storia «prova», atti 1, 2, 3, finali A, B, C | validi |
| PASS | N1.esplorazione · Esplorazione esaustiva conclusa | 749 stati, 1.053 transizioni | ≤ 400.000 stati |
| PASS | N1.nodi · Knot, stitch e funzioni raggiunti | 22 su 22 | 100 % |
| PASS | N1.vicoli · Vicoli ciechi | 0 | 0 |
| PASS | N1.uscita · Stati da cui nessun finale è raggiungibile (cicli senza uscita) | 0 | 0 |
| PASS | N1.finali · Finali dichiarati raggiunti | 3 su 3 | tutti |
| PASS | N1.errori · Errori di esecuzione del copione | 0 | 0 |
| PASS | N1.turni · Il copione non legge l'indice dei turni (TURNS, TURNS_SINCE) | non usati | vietati |
| PASS | N1.sequenze · Nessun testo che cambia da solo a ogni visita ({a|b}, {&…}, {!…}) | nessuna | vietate |
| PASS | TAG.forma · Righe e scelte con i tag obbligatori e validi | 30 righe, 11 scelte | 0 problemi |
| PASS | TAG.categorie · Categorie verificate sul grafo (obbligatoria = inevitabile, opzionale = evitabile, testo di un beat opzionale o di un finale solo sui suoi percorsi) | 0 righe fuori categoria | 0 |
| PASS | N3.beat · Parole misurate uguali a quelle dichiarate in beats.json, beat per beat | 15 voci | scostamento 0 |
| PASS | N3.riga1 · N3 riga 1: obbligatorio sul minimo (finale A) | 80 parole | ≤ 750 |
| PASS | N3.riga2 · N3 riga 2: letto sul completo (finale A) | 103 parole | ≤ 1.200 |
| PASS | N3.riga3 · N3 riga 3: totale scritto con tutte le varianti | 132 parole | ≤ 2.600 |
| PASS | N3.riga4 · N3 riga 4: interfaccia bloccante nel copione | 24 parole | ≤ 400 |
| PASS | N3.battaglia · Battute di battaglia, totale | 14 parole in 4 battute misurate | ≤ 250 |
| PASS | N3.lunghezza · Lunghezza delle battute | tutte nei limiti | ≤ 25 parole, in battaglia ≤ 7 |
| PASS | T1.completo · Percorso completo senza sconfitte (finale A) | 19:39 | ≤ 23:00 |
| PASS | T1.ripresa · Percorso completo con un tentativo in più sulla fase più lunga del boss | 22:24 | ≤ 25:00 |
| PASS | T1.minimo · Percorso minimo (finali A e B) | A 19:17 · B 19:13 | 17:00–21:00 |
| PASS | T2.atto1 · Atto I sul percorso completo | 4:46 | 4:30–6:00 |
| PASS | T2.atto2 · Atto II sul percorso completo | 7:29 | 7:00–9:00 |
| PASS | T2.atto3 · Atto III sul percorso completo | 7:24 · 7:21 · 7:19 | 7:00–8:30 |
| PASS | T3.lettura · Lettura sul percorso completo (caso peggiore: finale A) | 2,9 % (0:34 su 19:39) | ≤ 40,0 % |
| PASS | LES.termini · Termini a schermo nel Lessico (D-27) e nessun nome vietato | 3 dei 20 termini usati | 0 problemi |

### Parole per beat: misurate e dichiarate

| Beat | Categoria | Misurate | Dichiarate | Scostamento |
|---|---|---:|---:|---:|
| P1.01 | obbligatoria | 30 | 30 | 0 |
| P1.01 | interfaccia | 8 | 8 | 0 |
| P1.01 | battaglia | 6 | 6 | 0 |
| P1.02 | opzionale | 11 | 11 | 0 |
| P2.01 | obbligatoria | 13 | 13 | 0 |
| P2.01 | interfaccia | 2 | 2 | 0 |
| P2.02 | opzionale | 12 | 12 | 0 |
| P3.01 | battaglia | 8 | 8 | 0 |
| P3.02 | obbligatoria | 4 | 4 | 0 |
| P3.04 | obbligatoria | 3 | 3 | 0 |
| P3.04 | interfaccia | 3 | 3 | 0 |
| P3.05A | obbligatoria | 6 | 6 | 0 |
| P3.05A | interfaccia | 11 | 11 | 0 |
| P3.05B | obbligatoria | 7 | 7 | 0 |
| P3.05C | obbligatoria | 3 | 3 | 0 |
| V.01 | variante | 8 | 8 | 0 |
| V.02 | variante | 6 | 6 | 0 |
| V.03 | variante | 3 | 3 | 0 |
| V.04 | variante | 12 | 12 | 0 |

### Parole per atto

| Atto | Fonte | Obbligatorie | Opzionali | Interfaccia bloccante | Battaglia |
|---|---|---:|---:|---:|---:|
| I | copione | 30 | 11 | 8 | 6 |
| II | copione | 13 | 12 | 2 | 0 |
| III | copione | 23 | 0 | 14 | 8 |

### Parole lette e tempi per percorso e finale

| Percorso | Finale | Parole lette | Dichiarate in beats.json | Tempo | Quota di lettura |
|---|---|---:|---:|---:|---:|
| minimo | A | 80 | 80 | 19:17 | 2,3 % |
| minimo | B | 70 | 70 | 19:13 | 2,0 % |
| completo | A | 103 | 103 | 19:39 | 2,9 % |
| completo | B | 93 | 93 | 19:36 | 2,6 % |
| completo | C | 89 | 89 | 19:35 | 2,5 % |

### Lessico: prima comparsa dei termini

| Termine | Si impara in | Prima comparsa nel copione |
|---|---|---|
| Canto | I.02 | — |
| Accensione | I.02, III.03 | — |
| Cantario | I.02, I.07 | P1.01 |
| Egida | I.03 | — |
| Ordito | I.04 | — |
| Indugio | I.04 | — |
| Fuorigiri | I.05 | — |
| Sfiato | I.05 | — |
| Affondo | I.06 | — |
| Risonanza | I.06 | — |
| Infranto | I.06 | — |
| Sprone | I.06 | — |
| Frammento | I.07 | P1.01 |
| Incastona o custodisci | I.07 | P1.01 |
| Elementi e debolezze | II.01 | — |
| Accordo dei colori | II.02 | — |
| Controcanto | II.06 | — |
| Cadenza | II.07 | — |
| Registro | III.04 | — |
| Eclissi | III.06 | — |

