# Solaris Fracta — Bilanciamento del combattimento (Gate 1)

> File generato da `npm run sim` (`sim/run.js`). Non modificare a mano: rilanciare lo script.

- **Seme di base:** 20261204 (la battaglia *i* di ogni scenario usa il seme 20261204 + *i*: gli scenari sono appaiati).
- **Battaglie:** 2000 per ogni scenario del boss; 1000 catene E1→E4 per ogni politica.
- **Intervalli al 95 %:** Wilson per le proporzioni; statistiche d'ordine per le mediane; Newcombe per le differenze; bootstrap seedato (1.000 ricampionamenti) per i rapporti di durata.
- **Esito:** PASS/FAIL si decide sul valore misurato del blocco primario, ma è **netto** solo se l'intervallo al 95 % sta tutto dalla stessa parte delle soglie *e* l'esito è lo stesso in tutti i blocchi di semi (§1.1). Altrimenti è scritto **«(al limite)»**: l'esito dipende dal seme e non va letto come acquisito. Le righe con asterisco sono informative.
- **Blocchi di semi:** i target a soglia del boss sono ricalcolati su 4 blocchi in più, disgiunti dal primario (basi 21261207, 22261210, 23261213, 24261216; 2000 battaglie ciascuno). La colonna «Semi» dice in quanti blocchi su 5 il valore puntuale soddisfa il target.
- **Onestà dei bot:** le politiche decidono solo da `observe(state)`; PRNG separato da quello di battaglia (vedi `sim/policies.js`, `test/bots.honesty.test.js`). Gli handicap di ogni politica sono solo quelli dichiarati (§1.2).

## 1. Target

| # | Metrica | Target | Misurato | IC 95 % | Esito | Semi | Nota |
|---|---|---|---|---|---|---|---|
| C1 | La Timeline non mente | 0 discrepanze su 10.000 battaglie | verificato da `npm test` (test/timeline.c1.test.js) | — | — | — | INV: non è una misura del simulatore |
| C2 | Determinismo dell'ordine | stesso seme + stessi input ⇒ stessa partita | verificato da `npm test` (test/determinism.c2.test.js) | — | — | — | INV: non è una misura del simulatore |
| C3 | Boss, esperta: vittorie (tipico, Controcanto, senza Vampata) | 85–95 % | 91.3 % | [90.0; 92.5] | **PASS** | 5/5 |  |
| C3 | Boss, esperta: margine HP mediano nelle vittorie (stesso scenario) | 20–40 % | 35.7 % | [35.0; 36.3] | **PASS** | 5/5 |  |
| C3+V | Boss, esperta con Vampata d'emergenza: vittorie (D-08) | 85–95 % | 90.0 % | [88.6; 91.2] | **PASS** | 5/5 | 1.23 Vampate per vittoria |
| C3+V | Boss, esperta con Vampata: margine HP mediano | 20–40 % | 59.0 % | [57.6; 60.3] | **FAIL** | 0/5 | la Vampata è un ripristino completo: gonfia il margine per costruzione |
| C4 | Boss, ignora Timeline e Break: sconfitte (tipico, Controcanto, senza Vampata) | ≥ 70 % | 87.6 % | [86.1; 89.0] | **PASS** | 5/5 | scenario primario; la politica usa Controcanto, debolezze note e Registro (§1.2) |
| C4+V | Boss, ignora Timeline e Break con Vampata d'emergenza: sconfitte | ≥ 70 % | 75.9 % | [74.0; 77.7] | **PASS** | 5/5 | robustezza: TARGET.md non dice se la Vampata è esclusa |
| C4/7 | Boss, ignora Timeline e Break con 7 incastonati dal menu: sconfitte | ≥ 70 % | 86.2 % | [84.6; 87.6] | **PASS** | 5/5 | robustezza: TARGET.md non fissa l'insieme di Frammenti |
| C4* |   senza Controcanto (falò saltato) | (informativo) | 100.0 % | [99.8; 100.0] | — | — |  |
| C5 | Boss, casuale: vittorie | ≤ 5 % | 0.0 % | [0.0; 0.2] | **PASS** | 5/5 |  |
| C5 | Boss, casuale con 7 Vampate possibili: vittorie | ≤ 5 % | 0.0 % | [0.0; 0.2] | **PASS** | 5/5 |  |
| C6 | Scontro normale E1, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** | — |  |
| C6 | Scontro normale E2, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** | — |  |
| C6 | Scontro normale E3, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** | — |  |
| C6* | Guardiano opzionale E4, greedy: vittorie (fuori target: non è uno scontro normale) | (informativo) | 68.0 % | [65.0; 70.8] | — | — |  |
| C7 | Valore del Break: durata media E2+E3, esperta vs esperta che non cerca l'Infranto | −25 % … −40 % | -23.3 % | [-24.1; -22.6] | **FAIL** | — | Infranti per scontro: 3.4 (esperta) contro 2.8 (chi non lo cerca li ottiene comunque colpendo) |
| C7* |   dettaglio E1 | (informativo) | -13.9 % | [-14.4; -13.4] | — | — |  |
| C7* |   dettaglio E2 | (informativo) | -19.0 % | [-20.0; -18.1] | — | — |  |
| C7* |   dettaglio E3 | (informativo) | -27.4 % | [-28.5; -26.3] | — | — |  |
| C7* |   dettaglio E4 | (informativo) | -10.0 % | [-10.9; -9.2] | — | — |  |
| C7* |   esperta vs greedy (E2+E3) | (informativo) | -13.4 % | [-14.5; -12.4] | — | — |  |
| C8 | Durata scontro normale (umano) | 60–120 s | mediana turni esperta: E2 27, E3 25 | — | — | — | TEL al Gate 5; qui solo i turni |
| C9 | Durata boss (umano) | 4–7 min | mediana turni esperta: 73 (di cui eroi 60) | — | — | — | TEL al Gate 5; qui solo i turni |
| C12 | Boss, esperta imperfetta ε=0,2 (tipico, Controcanto, Vampata d'emergenza) | 45–70 % | 57.6 % | [55.4; 59.7] | **PASS** | 5/5 |  |
| C12* |   senza Vampata | (informativo) | 36.4 % | [34.3; 38.5] | — | — |  |
| C12* |   senza Controcanto, con Vampata | (informativo) | 52.0 % | [49.8; 54.2] | — | — |  |
| C11 | Uso nelle vittorie dell'esperta: Postura (≥ 1 cambio) | ≥ 90 % | 100.0 % | [99.8; 100.0] | **PASS** | — |  |
| C11 | Uso nelle vittorie dell'esperta: Timeline (≥ 1 ritardo o anticipo) | ≥ 90 % | 100.0 % | [99.8; 100.0] | **PASS** | — |  |
| C11 | Uso nelle vittorie dell'esperta: Overclock (≥ 1 spinta oltre 80 %) | ≥ 90 % | 100.0 % | [99.8; 100.0] | **PASS** | — |  |
| C11* |   necessità (ablazione senza postura): vittorie 72.5 % | (informativo) | -18.9 punti | [-21.2; -16.6] | — | — |  |
| C11* |   necessità (ablazione senza Timeline): vittorie 68.5 % | (informativo) | -22.8 punti | [-25.2; -20.4] | — | — |  |
| C11* |   necessità (ablazione senza Overclock): vittorie 87.3 % | (informativo) | -4.0 punti | [-6.0; -2.1] | — | — |  |
| C11* |   necessità (ablazione senza cercare Infranto): vittorie 26.4 % | (informativo) | -65.0 punti | [-67.2; -62.6] | — | — |  |
| M1 | Custodire è sostenibile: esperta, 0 incastonati, Controcanto | ≥ 75 % | 78.9 % | [77.1; 80.6] | **PASS** | 5/5 |  |
| M1* |   senza Controcanto | (informativo) | 74.2 % | [72.2; 76.0] | — | — |  |
| M2 | Incastonare tenta (7 incastonati dal menu): vittorie vs M1 | +10 … +15 punti | 4.2 punti (83.1 %) | [1.8; 6.6] | **FAIL** | 0/5 | basta una delle due condizioni |
| M2 | Incastonare tenta (7 incastonati dal menu): durata del boss vs M1 | −15 % … −25 % | -17.2 % | [-17.2; -17.2] | **PASS** | 5/5 | basta una delle due condizioni |
| M2 |   ⇒ esito M2 (una delle due) |  | durata | — | **PASS** | 5/5 |  |
| M2+V | Incastonare tenta (7 incastonati in battaglia (Vampate)): vittorie vs M1 | +10 … +15 punti | -9.0 punti (69.9 %) | [-11.7; -6.3] | **FAIL** | 0/5 | basta una delle due condizioni |
| M2+V | Incastonare tenta (7 incastonati in battaglia (Vampate)): durata del boss vs M1 | −15 % … −25 % | -19.5 % | [-19.5; -18.4] | **PASS** | 5/5 | basta una delle due condizioni |
| M2+V |   ⇒ esito M2+V (una delle due) |  | durata | — | **PASS** | 5/5 |  |

**Target non soddisfatti: 2** — C3+V (Boss, esperta con Vampata: margine HP mediano); C7 (Valore del Break: durata media E2+E3, esperta vs esperta che non cerca l'Infranto).

**Nessun esito al limite:** ogni PASS e ogni FAIL qui sopra ha l'intervallo tutto dalla stessa parte delle soglie e non cambia da un blocco di semi all'altro.

### 1.1 Stabilità rispetto al seme

Stesso calcolo, 5 blocchi di 2000 battaglie su semi disgiunti (il primo è il blocco primario). «Insieme» è la stima su tutte le battaglie dei blocchi (solo per le proporzioni).

| Target | Soglia | Blocco 0 | Blocco 1 | Blocco 2 | Blocco 3 | Blocco 4 | Soddisfatto in | Insieme (IC 95 %) |
|---|---|---|---|---|---|---|---|---|
| C3 vittorie | 85–95 % | 91.3 % | 93.0 % | 92.3 % | 92.6 % | 93.0 % | 5/5 | 92.45 % [91.92; 92.95] |
| C3 margine HP | 20–40 % | 35.7 % | 35.3 % | 35.4 % | 35.3 % | 35.8 % | 5/5 | — |
| C3+V vittorie | 85–95 % | 90.0 % | 91.1 % | 91.3 % | 91.1 % | 91.8 % | 5/5 | 91.05 % [90.47; 91.59] |
| C3+V margine HP | 20–40 % | 59.0 % | 60.9 % | 60.0 % | 59.8 % | 60.4 % | 0/5 | — |
| C4 sconfitte | ≥ 70 % | 87.6 % | 87.5 % | 87.7 % | 88.6 % | 87.5 % | 5/5 | 87.78 % [87.12; 88.41] |
| C4+V sconfitte | ≥ 70 % | 75.9 % | 74.2 % | 75.0 % | 76.0 % | 73.1 % | 5/5 | 74.82 % [73.96; 75.66] |
| C4/7 sconfitte | ≥ 70 % | 86.2 % | 86.9 % | 85.4 % | 87.9 % | 86.3 % | 5/5 | 86.55 % [85.87; 87.20] |
| C5 vittorie | ≤ 5 % | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 5/5 | 0.00 % [0.00; 0.04] |
| C5 (7 Vampate) vittorie | ≤ 5 % | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 5/5 | 0.00 % [0.00; 0.04] |
| C12 vittorie | 45–70 % | 57.6 % | 58.1 % | 57.6 % | 56.5 % | 57.2 % | 5/5 | 57.41 % [56.44; 58.38] |
| M1 vittorie | ≥ 75 % | 78.9 % | 78.3 % | 77.8 % | 76.8 % | 79.4 % | 5/5 | 78.25 % [77.43; 79.05] |
| M2 vittorie vs M1 | +10…+15 punti | 4.2 punti | 4.0 punti | 5.3 punti | 7.1 punti | 4.1 punti | 0/5 | — |
| M2 durata vs M1 | −15…−25 % | -17.2 % | -17.2 % | -17.2 % | -17.2 % | -17.2 % | 5/5 | — |
| M2 (una delle due) |  | durata | durata | durata | durata | durata | 5/5 | — |
| M2+V vittorie vs M1 | +10…+15 punti | -9.0 punti | -6.9 punti | -7.8 punti | -7.6 punti | -10.5 punti | 0/5 | — |
| M2+V durata vs M1 | −15…−25 % | -19.5 % | -18.4 % | -19.5 % | -19.5 % | -19.5 % | 5/5 | — |
| M2+V (una delle due) |  | durata | durata | durata | durata | durata | 5/5 | — |

### 1.2 Che cosa fa (e non fa) la politica «ignora Timeline e Break»

TARGET C4 la definisce «solo attacco/cura». Gli handicap sono **soltanto** questi: non cambia postura per scelta, non usa Indugio né Sprone, non usa supporto né difese (Barriera, Saldo, Dietro di me, Chiama), non pianifica l'Infranto. Per il resto gioca in buona fede con ciò che la vista mostra: sceglie il colpo col danno atteso più alto **contando le debolezze e le resistenze già scoperte**, usa il **Controcanto** quando è il colpo migliore, cura sotto il 35 % di vita, e **legge il Registro**: non ripete la mossa segnata se ha un altro attacco o un'altra cura (Kaelen in Egida ha un solo attacco, «Colpo»: lì la ripetizione è forzata dall'handicap di postura).

TARGET.md non dice né con quale insieme di Frammenti né se la Vampata è ammessa. Lo scenario primario (dichiarato prima delle misure) è «tipico, senza Vampata»; le righe **C4+V** e **C4/7** misurano le due letture alternative e hanno un esito proprio. Senza il patto del falò (riga C4*) la politica non ha il Controcanto.

**Storia della misura.** La prima versione di questa politica aveva tre handicap non dichiarati (mai il Controcanto, debolezze note ignorate, Registro ignorato) e perdeva il 100 %. Tolti quelli, con il Controcanto di allora (colpi 1,6/1,4/1,4, senza tetto d'uso) vinceva il 53,5 % nello scenario primario (2.000 battaglie, seme 20261204; sconfitte 46,5 %): C4 era mancato. La correzione è nelle regole, non nel bot: il Controcanto ora vale per ciò che *tiene* (colpi 0,8/0,7/0,7, al più 2 volte per scontro; COMBAT_SPEC §5.6 e §12).

## 2. Boss: tutti gli scenari

Insiemi di Frammenti: **zero** = 0 incastonati (7 custoditi); **typical** = 3 incastonati (tipico), 4 custoditi; **seven** = 7 incastonati dal menu. Party dopo la Brace d'Eco: vita piena, 2 Tonici + 1 Scintilla, veglia di Kaelen (Cadenza al 50 %).

| Scenario | Vittorie | IC 95 % | Margine HP mediano | Turni mediani (vittorie) | Arriva in Fase 2 | Vampate/vittoria |
|---|---|---|---|---|---|---|
| Esperta · tipico · Controcanto · senza Vampata | 91.3 % | [90.0; 92.5] | 36 % | 73 | 100 % | 0.00 |
| Esperta · tipico · Controcanto · Vampata d'emergenza | 90.0 % | [88.6; 91.2] | 59 % | 71 | 100 % | 1.23 |
| Esperta · tipico · senza Controcanto · senza Vampata | 78.9 % | [77.1; 80.6] | 46 % | 78 | 100 % | 0.00 |
| Esperta · tipico · senza Controcanto · Vampata d'emergenza | 86.5 % | [84.9; 87.9] | 62 % | 77 | 100 % | 1.33 |
| Esperta · 0 incastonati · Controcanto (M1) | 78.9 % | [77.1; 80.6] | 38 % | 87 | 100 % | 0.00 |
| Esperta · 0 incastonati · senza Controcanto | 74.2 % | [72.2; 76.0] | 45 % | 90 | 100 % | 0.00 |
| Esperta · 7 incastonati dal menu · Controcanto (M2) | 83.1 % | [81.4; 84.7] | 38 % | 72 | 100 % | 0.00 |
| Esperta · 7 incastonati dal menu · senza Controcanto | 47.8 % | [45.6; 49.9] | 36 % | 82 | 100 % | 0.00 |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · Controcanto (M2 con Vampata) | 69.9 % | [67.9; 71.9] | 49 % | 70 | 100 % | 6.97 |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · senza Controcanto | 29.3 % | [27.4; 31.4] | 44 % | 77 | 100 % | 7.00 |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · Vampata d'emergenza (C12) | 57.6 % | [55.4; 59.7] | 56 % | 86 | 94 % | 2.70 |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · senza Vampata | 36.4 % | [34.3; 38.5] | 31 % | 90 | 77 % | 0.00 |
| Esperta imperfetta ε=0,2 · tipico · senza Controcanto · Vampata d'emergenza | 52.0 % | [49.8; 54.2] | 55 % | 91 | 94 % | 2.65 |
| Ignora Timeline e Break · tipico · Controcanto · senza Vampata (C4) | 12.4 % | [11.0; 13.9] | 23 % | 84 | 82 % | 0.00 |
| Ignora Timeline e Break · tipico · Vampata d'emergenza (C4+V) | 24.1 % | [22.3; 26.0] | 53 % | 81 | 73 % | 3.37 |
| Ignora Timeline e Break · 7 incastonati dal menu (C4/7) | 13.8 % | [12.4; 15.4] | 27 % | 81 | 58 % | 0.00 |
| Ignora Timeline e Break · tipico · senza Controcanto | 0.0 % | [0.0; 0.2] | n/d | n/d | 0 % | 0.00 |
| Casuale · tipico (C5) | 0.0 % | [0.0; 0.2] | n/d | n/d | 0 % | 0.00 |
| Casuale · 0 incastonati (7 Vampate possibili) | 0.0 % | [0.0; 0.2] | n/d | n/d | 0 % | 0.00 |
| Ablazione: esperta senza cambi di postura | 72.5 % | [70.5; 74.4] | 32 % | 94 | 100 % | 0.00 |
| Ablazione: esperta senza manipolazione della Timeline | 68.5 % | [66.5; 70.5] | 34 % | 88 | 97 % | 0.00 |
| Ablazione: esperta senza Overclock (mai oltre 80 %) | 87.3 % | [85.8; 88.7] | 33 % | 87 | 100 % | 0.00 |
| Ablazione: esperta che non cerca l'Infranto | 26.4 % | [24.5; 28.4] | 24 % | 88 | 100 % | 0.00 |

### Uso delle meccaniche nelle vittorie (quota di partite vinte in cui compare almeno una volta)

| Scenario | Postura | Timeline | Overclock >80 % | Calore sostenuto | Infranto | Cadenza | Controcanto | Vampata | Punito dal Registro |
|---|---|---|---|---|---|---|---|---|---|
| Esperta · tipico · Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Esperta · tipico · Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 76 % | 0 % |
| Esperta · tipico · senza Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · tipico · senza Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 76 % | 0 % |
| Esperta · 0 incastonati · Controcanto (M1) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 99 % | 0 % | 0 % |
| Esperta · 0 incastonati · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · 7 incastonati dal menu · Controcanto (M2) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Esperta · 7 incastonati dal menu · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · Controcanto (M2 con Vampata) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 100 % | 0 % |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · Vampata d'emergenza (C12) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 97 % | 98 % | 57 % |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 99 % | 0 % | 47 % |
| Esperta imperfetta ε=0,2 · tipico · senza Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 98 % | 58 % |
| Ignora Timeline e Break · tipico · Controcanto · senza Vampata (C4) | 100 % | 97 % | 100 % | 43 % | 100 % | 100 % | 100 % | 0 % | 100 % |
| Ignora Timeline e Break · tipico · Vampata d'emergenza (C4+V) | 100 % | 97 % | 100 % | 18 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| Ignora Timeline e Break · 7 incastonati dal menu (C4/7) | 100 % | 99 % | 100 % | 89 % | 100 % | 100 % | 100 % | 0 % | 100 % |
| Ablazione: esperta senza cambi di postura | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 10 % |
| Ablazione: esperta senza manipolazione della Timeline | 100 % | 0 % | 100 % | 100 % | 100 % | 100 % | 99 % | 0 % | 0 % |
| Ablazione: esperta senza Overclock (mai oltre 80 %) | 100 % | 100 % | 100 % | 16 % | 100 % | 100 % | 100 % | 0 % | 1 % |
| Ablazione: esperta che non cerca l'Infranto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 7 % |

## 3. Scontri normali (catena E1 → E2 → E3 → E4)

HP e Cadenza si conservano tra gli scontri; dopo ogni vittoria ogni eroe recupera il 30 % della vita massima (chi è a terra si rialza al 30 %). Frammenti secondo il beat sheet, tutti custoditi. Il tasso di vittoria di uno scontro è condizionato all'averlo raggiunto.

| Politica | Scontro | Raggiunto | Vittorie | IC 95 % | Turni mediani | Margine HP mediano |
|---|---|---|---|---|---|---|
| Ignora Timeline e Break (greedy) | E1 | 1000 | 100.0 % | [99.6; 100.0] | 61 | 78 % |
| Ignora Timeline e Break (greedy) | E2 | 1000 | 100.0 % | [99.6; 100.0] | 24 | 70 % |
| Ignora Timeline e Break (greedy) | E3 | 1000 | 100.0 % | [99.6; 100.0] | 34 | 67 % |
| Ignora Timeline e Break (greedy) | E4 | 1000 | 68.0 % | [65.0; 70.8] | 60 | 23 % |
| Esperta | E1 | 1000 | 100.0 % | [99.6; 100.0] | 59 | 79 % |
| Esperta | E2 | 1000 | 100.0 % | [99.6; 100.0] | 27 | 79 % |
| Esperta | E3 | 1000 | 100.0 % | [99.6; 100.0] | 25 | 75 % |
| Esperta | E4 | 1000 | 100.0 % | [99.6; 100.0] | 45 | 63 % |
| Esperta che non cerca l'Infranto | E1 | 1000 | 100.0 % | [99.6; 100.0] | 69 | 79 % |
| Esperta che non cerca l'Infranto | E2 | 1000 | 100.0 % | [99.6; 100.0] | 32 | 78 % |
| Esperta che non cerca l'Infranto | E3 | 1000 | 100.0 % | [99.6; 100.0] | 34 | 72 % |
| Esperta che non cerca l'Infranto | E4 | 1000 | 100.0 % | [99.6; 100.0] | 50 | 45 % |
| Esperta imperfetta ε=0,2 | E1 | 1000 | 100.0 % | [99.6; 100.0] | 66 | 77 % |
| Esperta imperfetta ε=0,2 | E2 | 1000 | 100.0 % | [99.6; 100.0] | 28 | 74 % |
| Esperta imperfetta ε=0,2 | E3 | 1000 | 100.0 % | [99.6; 100.0] | 33 | 70 % |
| Esperta imperfetta ε=0,2 | E4 | 1000 | 98.3 % | [97.3; 98.9] | 54 | 50 % |
| Casuale | E1 | 1000 | 37.6 % | [34.7; 40.6] | 127 | 47 % |
| Casuale | E2 | 376 | 88.6 % | [84.9; 91.4] | 53 | 69 % |
| Casuale | E3 | 333 | 55.3 % | [49.9; 60.5] | 68.5 | 40 % |
| Casuale | E4 | 184 | 3.8 % | [1.9; 7.6] | 88 | 11 % |

## 4. Numeri in vigore (dai file di dati)

| Eroe | Vita | Attacco | Difesa | Velocità |
|---|---|---|---|---|
| Kaelen | 340 | 30 | 30 | 10 |
| Lyra | 225 | 30 | 15 | 12 |
| NOVE | 265 | 32 | 20 | 9 |

| Nemico | Vita | Attacco | Difesa | Velocità | Risonanza | Guscio | Debolezze | Assorbe / resiste |
|---|---|---|---|---|---|---|---|---|
| Sordina | 60 | 20 | 10 | 9 | 3 | — | ice, fire | — |
| Sordina | 150 | 34 | 10 | 9 | 3 | 0.4 | ice, fire | — |
| Sordina Grave | 260 | 38 | 20 | 8 | 4 | 0.4 | lightning, light | — |
| Campanaro Sordo | 400 | 40 | 60 | 8 | 4 | 0.5 | lightning, ice | — |
| Sordina di cristallo rosso | 190 | 36 | 15 | 10 | 3 | 0.4 | ice | assorbe fire |
| Sordina di cristallo giallo | 190 | 36 | 15 | 9 | 3 | 0.4 | fire | assorbe lightning |
| Sordina di cristallo azzurro | 190 | 36 | 15 | 8 | 3 | 0.4 | lightning | assorbe ice |
| Il Corista | 1300 | 48 | 25 | 13 | 5 | 0.7 | lightning, fire | — |
| Malakor — fase 1 (L'Archivista) | 1850 | 79 | 30 | 11 | 5 | — | fire, ice | — |
| Malakor — fase 2 (Colui che non ha ieri) | 1500 | 84 | 20 | 11 | 4 | — | lightning, physical | resiste light |

## 5. Come riprodurre

```
npm install
npm test
npm run sim -- --battles 2000 --chain 1000 --seed 20261204 --replicas 4
```
