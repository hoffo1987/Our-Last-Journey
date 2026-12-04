# Solaris Fracta — Bilanciamento del combattimento (Gate 1)

> File generato da `npm run sim` (`sim/run.js`). Non modificare a mano: rilanciare lo script.

- **Seme di base:** 777 (la battaglia *i* di ogni scenario usa il seme 777 + *i*: gli scenari sono appaiati).
- **Battaglie:** 400 per ogni scenario del boss; 1000 catene E1→E4 per ogni politica.
- **Intervalli al 95 %:** Wilson per le proporzioni; statistiche d'ordine per le mediane; Newcombe per le differenze; bootstrap seedato (1.000 ricampionamenti) per i rapporti di durata.
- **PASS/FAIL** si decide sul valore misurato; l'intervallo dice quanto è solido. Le righe con asterisco sono informative.
- **Onestà dei bot:** le politiche decidono solo da `observe(state)`; PRNG separato da quello di battaglia (vedi `sim/policies.js`, `test/bots.honesty.test.js`).

## 1. Target

| # | Metrica | Target | Misurato | IC 95 % | Esito | Nota |
|---|---|---|---|---|---|---|
| C1 | La Timeline non mente | 0 discrepanze su 10.000 battaglie | verificato da `npm test` (test/timeline.c1.test.js) | — | — | INV: non è una misura del simulatore |
| C2 | Determinismo dell'ordine | stesso seme + stessi input ⇒ stessa partita | verificato da `npm test` (test/determinism.c2.test.js) | — | — | INV: non è una misura del simulatore |
| C3 | Boss, esperta: vittorie (tipico, Controcanto, senza Vampata) | 85–95 % | 95.3 % | [92.7; 96.9] | **FAIL** |  |
| C3 | Boss, esperta: margine HP mediano nelle vittorie (stesso scenario) | 20–40 % | 37.7 % | [36.1; 39.1] | **PASS** |  |
| C3+V | Boss, esperta con Vampata d'emergenza: vittorie (D-08) | 85–95 % | 93.3 % | [90.4; 95.3] | **PASS** | 1.10 Vampate per vittoria |
| C3+V | Boss, esperta con Vampata: margine HP mediano | 20–40 % | 59.2 % | [56.1; 62.3] | **FAIL** | la Vampata è un ripristino completo: gonfia il margine per costruzione |
| C4 | Boss, ignora Timeline e Break: sconfitte | ≥ 70 % | 100.0 % | [99.0; 100.0] | **PASS** |  |
| C5 | Boss, casuale: vittorie | ≤ 5 % | 0.0 % | [0.0; 1.0] | **PASS** |  |
| C5 | Boss, casuale con 7 Vampate possibili: vittorie | ≤ 5 % | 0.0 % | [0.0; 1.0] | **PASS** |  |
| C6 | Scontro normale E1, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** |  |
| C6 | Scontro normale E2, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** |  |
| C6 | Scontro normale E3, greedy: vittorie | ≥ 80 % | 100.0 % | [99.6; 100.0] | **PASS** |  |
| C6* | Guardiano opzionale E4, greedy: vittorie (fuori target: non è uno scontro normale) | (informativo) | 70.2 % | [67.3; 73.0] | — |  |
| C7 | Valore del Break: durata media E2+E3, esperta vs esperta che non cerca l'Infranto | −25 % … −40 % | -23.6 % | [-24.4; -22.8] | **FAIL** |  |
| C7* |   dettaglio E1 | (informativo) | -12.1 % | [-12.6; -11.6] | — |  |
| C7* |   dettaglio E2 | (informativo) | -21.2 % | [-22.1; -20.4] | — |  |
| C7* |   dettaglio E3 | (informativo) | -25.8 % | [-27.0; -24.7] | — |  |
| C7* |   dettaglio E4 | (informativo) | -10.2 % | [-11.0; -9.3] | — |  |
| C7* |   esperta vs greedy (E2+E3) | (informativo) | -18.4 % | [-19.2; -17.6] | — |  |
| C8 | Durata scontro normale (umano) | 60–120 s | mediana turni esperta: E2 26, E3 25 | — | — | TEL al Gate 5; qui solo i turni |
| C9 | Durata boss (umano) | 4–7 min | mediana turni esperta: 70 (di cui eroi 57) | — | — | TEL al Gate 5; qui solo i turni |
| C12 | Boss, esperta imperfetta ε=0,2 (tipico, Controcanto, Vampata d'emergenza) | 45–70 % | 62.3 % | [57.4; 66.9] | **PASS** |  |
| C12* |   senza Vampata | (informativo) | 42.8 % | [38.0; 47.6] | — |  |
| C12* |   senza Controcanto, con Vampata | (informativo) | 53.3 % | [48.4; 58.1] | — |  |
| C11 | Uso nelle vittorie dell'esperta: Postura (≥ 1 cambio) | ≥ 90 % | 100.0 % | [99.0; 100.0] | **PASS** |  |
| C11 | Uso nelle vittorie dell'esperta: Timeline (≥ 1 ritardo o anticipo) | ≥ 90 % | 100.0 % | [99.0; 100.0] | **PASS** |  |
| C11 | Uso nelle vittorie dell'esperta: Overclock (≥ 1 spinta oltre 80 %) | ≥ 90 % | 100.0 % | [99.0; 100.0] | **PASS** |  |
| C11* |   necessità (ablazione senza postura): vittorie 75.8 % | (informativo) | -19.5 punti | [-24.2; -14.8] | — |  |
| C11* |   necessità (ablazione senza Timeline): vittorie 76.0 % | (informativo) | -19.3 punti | [-24.0; -14.6] | — |  |
| C11* |   necessità (ablazione senza Overclock): vittorie 90.8 % | (informativo) | -4.5 punti | [-8.2; -1.0] | — |  |
| C11* |   necessità (ablazione senza cercare Infranto): vittorie 32.5 % | (informativo) | -62.7 punti | [-67.5; -57.4] | — |  |
| M1 | Custodire è sostenibile: esperta, 0 incastonati, Controcanto | ≥ 75 % | 74.8 % | [70.3; 78.8] | **FAIL** |  |
| M1* |   senza Controcanto | (informativo) | 74.3 % | [69.7; 78.3] | — |  |
| M2 | Incastonare tenta (7 incastonati dal menu): vittorie vs M1 | +10 … +15 punti | 14.7 punti (89.5 %) | [9.5; 19.9] | **PASS** | basta una delle due condizioni |
| M2 | Incastonare tenta (7 incastonati dal menu): durata del boss vs M1 | −15 % … −25 % | -16.9 % | [-19.0; -16.9] | **PASS** | basta una delle due condizioni |
| M2 |   ⇒ esito M2 (una delle due) |  | vittorie | — | **PASS** |  |
| M2+V | Incastonare tenta (7 incastonati in battaglia (Vampate)): vittorie vs M1 | +10 … +15 punti | 5.2 punti (80.0 %) | [-0.6; 11.0] | **FAIL** | basta una delle due condizioni |
| M2+V | Incastonare tenta (7 incastonati in battaglia (Vampate)): durata del boss vs M1 | −15 % … −25 % | -19.3 % | [-20.2; -18.3] | **PASS** | basta una delle due condizioni |
| M2+V |   ⇒ esito M2+V (una delle due) |  | durata | — | **PASS** |  |

**Target non soddisfatti: 5** — C3 (Boss, esperta: vittorie (tipico, Controcanto, senza Vampata)); C3+V (Boss, esperta con Vampata: margine HP mediano); C7 (Valore del Break: durata media E2+E3, esperta vs esperta che non cerca l'Infranto); M1 (Custodire è sostenibile: esperta, 0 incastonati, Controcanto); M2+V (Incastonare tenta (7 incastonati in battaglia (Vampate)): vittorie vs M1).

## 2. Boss: tutti gli scenari

Insiemi di Frammenti: **zero** = 0 incastonati (7 custoditi); **typical** = 3 incastonati (tipico), 4 custoditi; **seven** = 7 incastonati dal menu. Party dopo la Brace d'Eco: vita piena, 2 Tonici + 1 Scintilla, veglia di Kaelen (Cadenza al 50 %).

| Scenario | Vittorie | IC 95 % | Margine HP mediano | Turni mediani (vittorie) | Arriva in Fase 2 | Vampate/vittoria |
|---|---|---|---|---|---|---|
| Esperta · tipico · Controcanto · senza Vampata | 95.3 % | [92.7; 96.9] | 38 % | 70 | 100 % | 0.00 |
| Esperta · tipico · Controcanto · Vampata d'emergenza | 93.3 % | [90.4; 95.3] | 59 % | 68 | 100 % | 1.10 |
| Esperta · tipico · senza Controcanto · senza Vampata | 79.0 % | [74.7; 82.7] | 44 % | 77 | 100 % | 0.00 |
| Esperta · tipico · senza Controcanto · Vampata d'emergenza | 86.3 % | [82.5; 89.3] | 64 % | 76 | 100 % | 1.42 |
| Esperta · 0 incastonati · Controcanto (M1) | 74.8 % | [70.3; 78.8] | 38 % | 83 | 100 % | 0.00 |
| Esperta · 0 incastonati · senza Controcanto | 74.3 % | [69.7; 78.3] | 45 % | 89 | 100 % | 0.00 |
| Esperta · 7 incastonati dal menu · Controcanto (M2) | 89.5 % | [86.1; 92.1] | 33 % | 69 | 100 % | 0.00 |
| Esperta · 7 incastonati dal menu · senza Controcanto | 44.8 % | [40.0; 49.6] | 36 % | 82 | 100 % | 0.00 |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · Controcanto (M2 con Vampata) | 80.0 % | [75.8; 83.6] | 53 % | 67 | 100 % | 6.96 |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · senza Controcanto | 26.5 % | [22.4; 31.0] | 44 % | 77 | 100 % | 7.00 |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · Vampata d'emergenza (C12) | 62.3 % | [57.4; 66.9] | 59 % | 80 | 95 % | 2.55 |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · senza Vampata | 42.8 % | [38.0; 47.6] | 30 % | 86 | 78 % | 0.00 |
| Esperta imperfetta ε=0,2 · tipico · senza Controcanto · Vampata d'emergenza | 53.3 % | [48.4; 58.1] | 55 % | 90 | 94 % | 2.63 |
| Ignora Timeline e Break · tipico (C4) | 0.0 % | [0.0; 1.0] | n/d | n/d | 0 % | 0.00 |
| Ignora Timeline e Break · 7 incastonati | 0.0 % | [0.0; 1.0] | n/d | n/d | 0 % | 0.00 |
| Casuale · tipico (C5) | 0.0 % | [0.0; 1.0] | n/d | n/d | 0 % | 0.00 |
| Casuale · 0 incastonati (7 Vampate possibili) | 0.0 % | [0.0; 1.0] | n/d | n/d | 0 % | 0.00 |
| Ablazione: esperta senza cambi di postura | 75.8 % | [71.3; 79.7] | 32 % | 90 | 100 % | 0.00 |
| Ablazione: esperta senza manipolazione della Timeline | 76.0 % | [71.6; 79.9] | 32 % | 84 | 98 % | 0.00 |
| Ablazione: esperta senza Overclock (mai oltre 80 %) | 90.8 % | [87.5; 93.2] | 33 % | 83 | 100 % | 0.00 |
| Ablazione: esperta che non cerca l'Infranto | 32.5 % | [28.1; 37.2] | 27 % | 84.5 | 100 % | 0.00 |

### Uso delle meccaniche nelle vittorie (quota di partite vinte in cui compare almeno una volta)

| Scenario | Postura | Timeline | Overclock >80 % | Calore sostenuto | Infranto | Cadenza | Controcanto | Vampata | Punito dal Registro |
|---|---|---|---|---|---|---|---|---|---|
| Esperta · tipico · Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Esperta · tipico · Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 68 % | 0 % |
| Esperta · tipico · senza Controcanto · senza Vampata | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · tipico · senza Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 80 % | 0 % |
| Esperta · 0 incastonati · Controcanto (M1) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Esperta · 0 incastonati · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · 7 incastonati dal menu · Controcanto (M2) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Esperta · 7 incastonati dal menu · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % | 0 % |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · Controcanto (M2 con Vampata) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % |
| Esperta · 7 incastonati IN BATTAGLIA (Vampate) · senza Controcanto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 100 % | 1 % |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · Vampata d'emergenza (C12) | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 98 % | 98 % | 56 % |
| Esperta imperfetta ε=0,2 · tipico · Controcanto · senza Vampata | 100 % | 100 % | 100 % | 99 % | 100 % | 100 % | 96 % | 0 % | 51 % |
| Esperta imperfetta ε=0,2 · tipico · senza Controcanto · Vampata d'emergenza | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 97 % | 60 % |
| Ablazione: esperta senza cambi di postura | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 10 % |
| Ablazione: esperta senza manipolazione della Timeline | 100 % | 0 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 0 % |
| Ablazione: esperta senza Overclock (mai oltre 80 %) | 100 % | 100 % | 100 % | 7 % | 100 % | 100 % | 99 % | 0 % | 2 % |
| Ablazione: esperta che non cerca l'Infranto | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 5 % |

## 3. Scontri normali (catena E1 → E2 → E3 → E4)

HP e Cadenza si conservano tra gli scontri; dopo ogni vittoria ogni eroe recupera il 30 % della vita massima (chi è a terra si rialza al 30 %). Frammenti secondo il beat sheet, tutti custoditi. Il tasso di vittoria di uno scontro è condizionato all'averlo raggiunto.

| Politica | Scontro | Raggiunto | Vittorie | IC 95 % | Turni mediani | Margine HP mediano |
|---|---|---|---|---|---|---|
| Ignora Timeline e Break (greedy) | E1 | 1000 | 100.0 % | [99.6; 100.0] | 59 | 75 % |
| Ignora Timeline e Break (greedy) | E2 | 1000 | 100.0 % | [99.6; 100.0] | 28 | 68 % |
| Ignora Timeline e Break (greedy) | E3 | 1000 | 100.0 % | [99.6; 100.0] | 36 | 59 % |
| Ignora Timeline e Break (greedy) | E4 | 1000 | 70.2 % | [67.3; 73.0] | 60 | 28 % |
| Esperta | E1 | 1000 | 100.0 % | [99.6; 100.0] | 60 | 79 % |
| Esperta | E2 | 1000 | 100.0 % | [99.6; 100.0] | 26 | 78 % |
| Esperta | E3 | 1000 | 100.0 % | [99.6; 100.0] | 25 | 76 % |
| Esperta | E4 | 1000 | 100.0 % | [99.6; 100.0] | 45 | 63 % |
| Esperta che non cerca l'Infranto | E1 | 1000 | 100.0 % | [99.6; 100.0] | 69 | 78 % |
| Esperta che non cerca l'Infranto | E2 | 1000 | 100.0 % | [99.6; 100.0] | 33 | 77 % |
| Esperta che non cerca l'Infranto | E3 | 1000 | 100.0 % | [99.6; 100.0] | 34 | 71 % |
| Esperta che non cerca l'Infranto | E4 | 1000 | 100.0 % | [99.6; 100.0] | 51 | 45 % |
| Esperta imperfetta ε=0,2 | E1 | 1000 | 100.0 % | [99.6; 100.0] | 67 | 77 % |
| Esperta imperfetta ε=0,2 | E2 | 1000 | 100.0 % | [99.6; 100.0] | 29 | 75 % |
| Esperta imperfetta ε=0,2 | E3 | 1000 | 100.0 % | [99.6; 100.0] | 33 | 70 % |
| Esperta imperfetta ε=0,2 | E4 | 1000 | 98.3 % | [97.3; 98.9] | 54 | 49 % |
| Casuale | E1 | 1000 | 35.5 % | [32.6; 38.5] | 131 | 45 % |
| Casuale | E2 | 355 | 88.2 % | [84.4; 91.1] | 55 | 67 % |
| Casuale | E3 | 313 | 55.6 % | [50.1; 61.0] | 69 | 42 % |
| Casuale | E4 | 174 | 8.0 % | [4.9; 13.1] | 76.5 | 17 % |

## 4. Numeri in vigore (dai file di dati)

| Eroe | Vita | Attacco | Difesa | Velocità |
|---|---|---|---|---|
| Kaelen | 340 | 30 | 30 | 10 |
| Lyra | 225 | 30 | 15 | 12 |
| NOVE | 265 | 32 | 20 | 9 |

| Nemico | Vita | Attacco | Difesa | Velocità | Risonanza | Guscio | Debolezze | Assorbe / resiste |
|---|---|---|---|---|---|---|---|---|
| Sordina | 60 | 20 | 10 | 9 | 3 | — | ice, fire | — |
| Sordina | 150 | 34 | 10 | 9 | 3 | 0.4 | ice | — |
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
npm run sim -- --battles 400 --chain 1000 --seed 777
```
