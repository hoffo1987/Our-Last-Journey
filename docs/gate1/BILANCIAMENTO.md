# Solaris Fracta — Bilanciamento del combattimento (Gate 1)

> File generato da `npm run sim` (`sim/run.js`). Non modificare a mano: rilanciare lo script.

- **Seme di base:** 20261204 (la battaglia *i* di ogni scenario usa il seme 20261204 + *i*: gli scenari sono appaiati).
- **Battaglie:** 2000 per ogni scenario del boss; 1000 catene E1→E4 per ogni politica.
- **Intervalli al 95 %:** Wilson per le proporzioni; statistiche d'ordine per le mediane; Newcombe per le differenze; bootstrap seedato (1.000 ricampionamenti) per i rapporti di durata.
- **PASS/FAIL** si decide sul valore misurato; l'intervallo dice quanto è solido. Le righe con asterisco sono informative.
- **Onestà dei bot:** le politiche decidono solo da `observe(state)`; PRNG separato da quello di battaglia (vedi `sim/policies.js`, `test/bots.honesty.test.js`).

## 1. Target

| # | Metrica | Target | Misurato | IC 95 % | Esito | Nota |
|---|---|---|---|---|---|---|
| C1 | La Timeline non mente | 0 discrepanze su 10.000 battaglie | verificato da `npm test` (test/timeline.c1.test.js) | — | — | INV: non è una misura del simulatore |
| C2 | Determinismo dell'ordine | stesso seme + stessi input ⇒ stessa partita | verificato da `npm test` (test/determinism.c2.test.js) | — | — | INV: non è una misura del simulatore |
| C3 | Boss, esperta: vittorie (tipico, Controcanto, senza Vampata) | 85–95 % | 94.6 % | [93.5; 95.5] | **PASS** |  |
| C3 | Boss, esperta: margine HP mediano nelle vittorie (stesso scenario) | 20–40 % | 37.1 % | [36.4; 37.7] | **PASS** |  |
| C3+V | Boss, esperta con Vampata d'emergenza: vittorie (D-08) | 85–95 % | 94.5 % | [93.4; 95.4] | **PASS** | 1.10 Vampate per vittoria |
| C3+V | Boss, esperta con Vampata: margine HP mediano | 20–40 % | 59.5 % | [58.1; 60.7] | **FAIL** | la Vampata è un ripristino completo: gonfia il margine per costruzione |
| C4 | Boss, ignora Timeline e Break: sconfitte | ≥ 70 % | 100.0 % | [99.8; 100.0] | **PASS** |  |
| C5 | Boss, casuale: vittorie | ≤ 5 % | 0.0 % | [0.0; 0.2] | **PASS** |  |
| C5 | Boss, casuale con 7 Vampate possibili: vittorie | ≤ 5 % | 0.0 % | [0.0; 0.2] | **PASS** |  |
| C6 | Scontro normale E1, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** |  |
| C6 | Scontro normale E2, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** |  |
| C6 | Scontro normale E3, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** |  |
| C6* | Guardiano opzionale E4, greedy: vittorie (fuori target: non è uno scontro normale) | (informativo) | 70.5 % | [67.6; 73.2] | — |  |
| C7 | Valore del Break: durata media E2+E3, esperta vs esperta che non cerca l'Infranto | −25 % … −40 % | -23.3 % | [-24.1; -22.6] | **FAIL** | Infranti per scontro: 3.4 (esperta) contro 2.8 (chi non lo cerca li ottiene comunque colpendo) |
| C7* |   dettaglio E1 | (informativo) | -13.9 % | [-14.4; -13.4] | — |  |
| C7* |   dettaglio E2 | (informativo) | -19.0 % | [-20.0; -18.1] | — |  |
| C7* |   dettaglio E3 | (informativo) | -27.4 % | [-28.4; -26.2] | — |  |
| C7* |   dettaglio E4 | (informativo) | -10.0 % | [-10.9; -9.3] | — |  |
| C7* |   esperta vs greedy (E2+E3) | (informativo) | -19.7 % | [-20.5; -18.9] | — |  |
| C8 | Durata scontro normale (umano) | 60–120 s | mediana turni esperta: E2 27, E3 25 | — | — | TEL al Gate 5; qui solo i turni |
| C9 | Durata boss (umano) | 4–7 min | mediana turni esperta: 70 (di cui eroi 57) | — | — | TEL al Gate 5; qui solo i turni |
| C12 | Boss, esperta imperfetta ε=0,2 (tipico, Controcanto, Vampata d'emergenza) | 45–70 % | 64.1 % | [62.0; 66.2] | **PASS** |  |
| C12* |   senza Vampata | (informativo) | 40.6 % | [38.4; 42.7] | — |  |
| C12* |   senza Controcanto, con Vampata | (informativo) | 52.0 % | [49.8; 54.2] | — |  |
| C11 | Uso nelle vittorie dell'esperta: Postura (≥ 1 cambio) | ≥ 90 % | 100.0 % | [99.8; 100.0] | **PASS** |  |
| C11 | Uso nelle vittorie dell'esperta: Timeline (≥ 1 ritardo o anticipo) | ≥ 90 % | 100.0 % | [99.8; 100.0] | **PASS** |  |
| C11 | Uso nelle vittorie dell'esperta: Overclock (≥ 1 spinta oltre 80 %) | ≥ 90 % | 100.0 % | [99.8; 100.0] | **PASS** |  |
| C11* |   necessità (ablazione senza postura): vittorie 76.3 % | (informativo) | -18.3 punti | [-20.4; -16.2] | — |  |
| C11* |   necessità (ablazione senza Timeline): vittorie 72.8 % | (informativo) | -21.8 punti | [-24.0; -19.6] | — |  |
| C11* |   necessità (ablazione senza Overclock): vittorie 89.3 % | (informativo) | -5.3 punti | [-7.0; -3.6] | — |  |
| C11* |   necessità (ablazione senza cercare Infranto): vittorie 35.4 % | (informativo) | -59.1 punti | [-61.4; -56.8] | — |  |
| M1 | Custodire è sostenibile: esperta, 0 incastonati, Controcanto | ≥ 75 % | 81.2 % | [79.4; 82.9] | **PASS** |  |
| M1* |   senza Controcanto | (informativo) | 74.2 % | [72.2; 76.0] | — |  |
| M2 | Incastonare tenta (7 incastonati dal menu): vittorie vs M1 | +10 … +15 punti | 8.7 punti (89.9 %) | [6.5; 10.9] | **FAIL** | basta una delle due condizioni |
| M2 | Incastonare tenta (7 incastonati dal menu): durata del boss vs M1 | −15 % … −25 % | -16.9 % | [-19.0; -16.9] | **PASS** | basta una delle due condizioni |
| M2 |   ⇒ esito M2 (una delle due) |  | durata | — | **PASS** |  |
| M2+V | Incastonare tenta (7 incastonati in battaglia (Vampate)): vittorie vs M1 | +10 … +15 punti | -1.6 punti (79.7 %) | [-4.0; 0.9] | **FAIL** | basta una delle due condizioni |
| M2+V | Incastonare tenta (7 incastonati in battaglia (Vampate)): durata del boss vs M1 | −15 % … −25 % | -19.3 % | [-20.2; -19.3] | **PASS** | basta una delle due condizioni |
| M2+V |   ⇒ esito M2+V (una delle due) |  | durata | — | **PASS** |  |

**Target non soddisfatti: 2** — C3+V (Boss, esperta con Vampata: margine HP mediano); C7 (Valore del Break: durata media E2+E3, esperta vs esperta che non cerca l'Infranto).

## 2. Boss: tutti gli scenari

Insiemi di Frammenti: **zero** = 0 incastonati (7 custoditi); **typical** = 3 incastonati (tipico), 4 custoditi; **seven** = 7 incastonati dal menu. Party dopo la Brace d'Eco: vita piena, 2 Tonici + 1 Scintilla, veglia di Kaelen (Cadenza al 50 %).

| Scenario | Vittorie | IC 95 % | Margine HP mediano | Turni mediani (vittorie) | Arriva in Fase 2 | Vampate/vittoria |
|---|---|---|---|---|---|---|
| Esperta · tipico · Controcanto · senza Vampata | 94.6 % | [93.5; 95.5] | 37 % | 70 | 100 % | 0.00 |
| Esperta · tipico · Controcanto · Vampata d'emergenza | 94.5 % | [93.4; 95.4] | 60 % | 68 | 100 % | 1.10 |
| Esperta · tipico · senza Controcanto · senza Vampata | 78.9 % | [77.1; 80.6] | 46 % | 78 | 100 % | 0.00 |
| Esperta · tipico · senza Controcanto · Vampata d'emergenza | 86.5 % | [84.9; 87.9] | 62 % | 77 | 100 % | 1.33 |
| Esperta · 0 incastonati · Controcanto (M1) | 81.2 % | [79.4; 82.9] | 38 % | 83 | 100 % | 0.00 |
| Esperta · 0 incastonati · senza Controcanto | 74.2 % | [72.2; 76.0] | 45 % | 90 | 100 % | 0.00 |
| Esperta · 7 incastonati dal menu · Controcanto (M2) | 89.9 % | [88.5; 91.1] | 34 % | 69 | 100 % | 0.00 |
| Esperta · 7 incastonati dal menu · senza Controcanto | 47.8 % | [45.6; 49.9] | 36 % | 82 | 100 % | 0.00 |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · Controcanto (M2 con Vampata) | 79.7 % | [77.8; 81.4] | 53 % | 67 | 100 % | 6.94 |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · senza Controcanto | 29.3 % | [27.4; 31.4] | 44 % | 77 | 100 % | 7.00 |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · Vampata d'emergenza (C12) | 64.1 % | [62.0; 66.2] | 58 % | 81 | 94 % | 2.51 |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · senza Vampata | 40.6 % | [38.4; 42.7] | 31 % | 85 | 78 % | 0.00 |
| Esperta imperfetta ε=0,2 · tipico · senza Controcanto · Vampata d'emergenza | 52.0 % | [49.8; 54.2] | 55 % | 91 | 94 % | 2.65 |
| Ignora Timeline e Break · tipico (C4) | 0.0 % | [0.0; 0.2] | n/d | n/d | 0 % | 0.00 |
| Ignora Timeline e Break · 7 incastonati | 0.0 % | [0.0; 0.2] | n/d | n/d | 0 % | 0.00 |
| Casuale · tipico (C5) | 0.0 % | [0.0; 0.2] | n/d | n/d | 0 % | 0.00 |
| Casuale · 0 incastonati (7 Vampate possibili) | 0.0 % | [0.0; 0.2] | n/d | n/d | 0 % | 0.00 |
| Ablazione: esperta senza cambi di postura | 76.3 % | [74.4; 78.1] | 32 % | 91 | 100 % | 0.00 |
| Ablazione: esperta senza manipolazione della Timeline | 72.8 % | [70.8; 74.7] | 33 % | 85 | 97 % | 0.00 |
| Ablazione: esperta senza Overclock (mai oltre 80 %) | 89.3 % | [87.9; 90.6] | 33 % | 83 | 100 % | 0.00 |
| Ablazione: esperta che non cerca l'Infranto | 35.4 % | [33.4; 37.6] | 26 % | 84 | 100 % | 0.00 |

### Uso delle meccaniche nelle vittorie (quota di partite vinte in cui compare almeno una volta)

| Scenario | Postura | Timeline | Overclock >80 % | Calore sostenuto | Infranto | Cadenza | Controcanto | Vampata | Punito dal Registro |
|---|---|---|---|---|---|---|---|---|---|
| Esperta · tipico · Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Esperta · tipico · Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 70 % | 0 % |
| Esperta · tipico · senza Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · tipico · senza Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 76 % | 0 % |
| Esperta · 0 incastonati · Controcanto (M1) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 99 % | 0 % | 0 % |
| Esperta · 0 incastonati · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · 7 incastonati dal menu · Controcanto (M2) | 100 % | 100 % | 100 % | 99 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Esperta · 7 incastonati dal menu · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · Controcanto (M2 con Vampata) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 100 % | 0 % |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · Vampata d'emergenza (C12) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 98 % | 97 % | 57 % |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 99 % | 0 % | 46 % |
| Esperta imperfetta ε=0,2 · tipico · senza Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 98 % | 58 % |
| Ablazione: esperta senza cambi di postura | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 11 % |
| Ablazione: esperta senza manipolazione della Timeline | 100 % | 0 % | 100 % | 100 % | 100 % | 100 % | 99 % | 0 % | 0 % |
| Ablazione: esperta senza Overclock (mai oltre 80 %) | 100 % | 100 % | 100 % | 8 % | 100 % | 100 % | 100 % | 0 % | 1 % |
| Ablazione: esperta che non cerca l'Infranto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 8 % |

## 3. Scontri normali (catena E1 → E2 → E3 → E4)

HP e Cadenza si conservano tra gli scontri; dopo ogni vittoria ogni eroe recupera il 30 % della vita massima (chi è a terra si rialza al 30 %). Frammenti secondo il beat sheet, tutti custoditi. Il tasso di vittoria di uno scontro è condizionato all'averlo raggiunto.

| Politica | Scontro | Raggiunto | Vittorie | IC 95 % | Turni mediani | Margine HP mediano |
|---|---|---|---|---|---|---|
| Ignora Timeline e Break (greedy) | E1 | 1000 | 100.0 % | [99.6; 100.0] | 59 | 76 % |
| Ignora Timeline e Break (greedy) | E2 | 1000 | 100.0 % | [99.6; 100.0] | 28 | 68 % |
| Ignora Timeline e Break (greedy) | E3 | 1000 | 100.0 % | [99.6; 100.0] | 36 | 59 % |
| Ignora Timeline e Break (greedy) | E4 | 1000 | 70.5 % | [67.6; 73.2] | 60 | 28 % |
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
npm run sim -- --battles 2000 --chain 1000 --seed 20261204
```
