# Solaris Fracta — Specifica del combattimento (Gate 1)

> Specifica leggibile del nucleo headless in `src/combat/` (regole) e `src/data/combat/` (numeri).
> I numeri qui sotto sono quelli in vigore nei file di dati alla data del rapporto
> `docs/gate1/BILANCIAMENTO.md`; se i due documenti divergono, fanno fede i file di dati e il
> rapporto generato da `npm run sim`. Nomi dei sistemi secondo `docs/DECISIONI.md` (D-02, D-03, D-07).

## 0. In una pagina

- Combattimento a turni **CTB** con Timeline **deterministica**: il caso tocca solo i danni
  (varianza ±5 %, critici). Mai velocità, ritardi, ordine (D-12, target C1 e C2).
- Tre eroi, tre meccaniche-firma: **Posture** di Kaelen (Egida/Frattura), **manipolazione della
  Timeline** di Lyra (Indugio/Sprone), **Overclock** di NOVE (calore 0–100, Sfiato).
- I nemici hanno una **Risonanza** (scudo a punti). A zero sono **Infranti**: perdono il prossimo
  turno, il colpo annunciato è annullato, subiscono +50 % danni, poi la Risonanza si ricarica.
- **Cadenza Finale** per ogni eroe (barra 0–100, guadagni deterministici) e **Controcanto** a tre
  (sbloccato dal patto del falò).
- **Sette Frammenti**: custodito = Nozione (informazione) + Àncora (contro l'Eclissi); incastonato =
  potenza permanente; incastonato *in battaglia* = **Vampata** (ripristino completo), che ha un prezzo.
- **Malakor**: Fase 1 «L'Archivista» punisce la ripetizione (Registro) e annuncia i colpi pesanti;
  Fase 2 «Colui che non ha ieri» toglie **informazione** in tre stadi (Penombra, Ombra, Totalità).
- Tutto ciò che il giocatore vede passa da **una sola funzione**, `observe(state)`. La usano
  l'interfaccia e i bot del simulatore.

## 1. Architettura e API

```
src/combat/        regole (ES modules puri: niente DOM, niente API di Node, niente Math.random)
  index.js         API pubblica
  state.js         stato, party, statistiche degli eroi, persistenza tra scontri
  timeline.js      CTB: tick, programmazione dei turni, proiezione
  flow.js          ondate, inizio/fine turno, cambio fase, Eclissi, esito
  actions.js       mosse legali e risoluzione delle azioni degli eroi (Registro, Vampata, Controcanto)
  damage.js        danni, cure, Risonanza/Infranto, contrattacco — unico consumatore del PRNG
  enemyAI.js       IA nemica (deterministica)
  observe.js       ciò che si vede (unica fonte del nascondimento)
  events.js        nomi degli eventi
  rng.js           PRNG seedato (sfc32), stato dentro lo stato di battaglia
src/data/combat/   numeri: rules.js, heroes.js, abilities.js, enemies.js, encounters.js, fragments.js
sim/               politiche dei bot, runner Monte Carlo, statistica, rapporto
test/              node:test + fast-check
```

Lo **stato** è un oggetto semplice (numeri, stringhe, array, oggetti): si serializza in JSON e si
ricarica senza perdita (testato). Le funzioni dell'API **non mutano** lo stato in ingresso.

| Funzione | Cosa fa |
|---|---|
| `createBattle(encounterId, partyState, seed)` | Crea la battaglia. Eventi d'apertura in `state.openingEvents`. |
| `getLegalActions(state, actorId)` | Mosse legali dell'eroe di turno (lista vuota se non è il suo turno o la battaglia è finita). |
| `previewTimeline(state, candidateAction?, {slots}?)` | `{before, after, shifts}`: ordine attuale, ordine dopo l'azione candidata, spostamenti. Verità del motore, senza maschere. |
| `applyAction(state, action)` | `{state, events}`. Rifiuta le azioni non legali. |
| `runEnemyTurn(state)` | `{state, events}` per il nemico di turno. |
| `observe(state)` | La **vista**: ciò che lo schermo può mostrare. |
| `observePreview(state, action)` | Anteprima «dopo» con la stessa maschera della vista (hover dell'interfaccia). |
| `isOver(state)` | `true` a battaglia conclusa (`state.over` = `'victory'` o `'defeat'`). |
| `exportParty`, `recoverAfterFight`, `restAtBrace`, `embedFromMenu`, `heroStats` | Stato del party fuori battaglia (§10). |
| `chooseEnemyAction(state, unit)` | L'azione che il nemico eseguirà (funzione pura dello stato). |

**Azione**: `{ type, id?, target?, fragment? }` con `type` fra `ability`, `item`, `controcanto`,
`stance` (cambio postura), `embed` (incastonare: Vampata), `pass` (eroe cancellato dalla Totalità).
`stance` ed `embed` sono **gratuite**: non chiudono il turno; al massimo una per tipo a turno.

`partyState`: `{ heroes: {id: {hp, gauge}}, fragments: {F1..F7: 'missing'|'kept'|'kaelen'|'lyra'|'nove'}, flags: {pact, vigil}, items: {tonic, ember} }`.
I campi mancanti hanno un valore predefinito. I Frammenti non ancora ottenibili a quel punto del
beat sheet sono ignorati (`fragmentsObtainable` in `encounters.js`).

## 2. Timeline (CTB)

- `tick(velocità) = round(1000 / velocità)`.
- Ogni unità ha `at` (istante del prossimo turno) e `seq` (spareggio stabile). Agisce chi ha `at`
  minore; a parità, `seq` minore.
- Dopo un'azione: `at = adesso + rango × tick`. Ranghi: **rapido 2**, **standard 3**, **pesante 4**.
  Primo turno: `2 × tick`.
- **Tutte le azioni nemiche sono a rango standard.** I colpi pesanti dei nemici non pesano sul
  rango: si pagano con un turno d'annuncio (§8).
- Limite duro: 600 turni, poi sconfitta (`turn_limit`). Serve solo a garantire la terminazione.

| Unità | Velocità | tick |
|---|---|---|
| Lyra | 12 (13 con F2 incastonato) | 83 (77) |
| Malakor | 11 | 91 |
| Kaelen | 10 | 100 |
| NOVE | 9 | 111 |
| Il Corista | 13 | 77 |
| Sordine | 8–10 | 125–100 |

### 2.1 Regole d'onestà dell'anteprima (C1)

1. L'anteprima mostra i prossimi **8** turni (9 con la Nozione di F2). La prima casella è l'unità di turno.
2. I turni **futuri** sono proiettati a **rango standard**. Vale per tutti, eroi e nemici.
3. L'anteprima di un'azione candidata è calcolata **eseguendo la stessa funzione del motore** su una
   copia dello stato in modalità anteprima: applica Risonanza, Infranto, ritardi, anticipi, rango
   dell'azione, cambi di velocità; **non** tira danni e non tocca il PRNG.
4. Una **morte** può solo **togliere** voci: chi resta non cambia ordine relativo. Lo stesso per il
   cambio di fase di Malakor (conserva il suo posto).
5. **Contrattacchi e reazioni** (Egida, Confutazione) non consumano turni e non incrinano la Risonanza.
6. Una **nuova ondata** aggiunge voci (evento `wave_start`); gli eroi che entrano agiscono subito.
7. Nessuna probabilità tocca velocità, ritardi, ordine. Il PRNG è consumato solo in `damage.js`,
   dopo l'uscita della modalità anteprima (verificato da un test statico).

Verifica: `test/timeline.c1.test.js` controlla a ogni passo di 10.100 battaglie che (a) l'anteprima
dell'azione scelta coincida con l'ordine reale dopo l'azione, (b) l'ordine dopo un turno nemico sia
quello mostrato, (c) l'unità che agisce sia la prima casella, (d) una previsione resti vera casella
per casella finché nessuno manipola la Timeline.

## 3. Danni

```
danno = attacco × potenza × moltiplicatori × 100 / (100 + difesa)
      × (0,95 … 1,05)            varianza
      × 1,5 se critico           10 % (Malakor 22 %; +10 % con F7 incastonato)
minimo 1, arrotondato all'intero
```

| Moltiplicatore | Valore |
|---|---|
| Debolezza | ×1,3 (e incrina la Risonanza di 1) |
| Resistenza | ×0,5 |
| Elemento assorbito | nessun danno: cura il nemico del 50 % del danno calcolato; non incrina |
| Bersaglio Infranto | ×1,5 |
| **Guscio** (nemici normali, finché la Risonanza è intatta) | ×0,4 Sordine e cristalli · ×0,5 Campanaro · ×0,7 Corista · nessuno per Malakor |
| Incrinato (2 turni del bersaglio) | ×1,25 ai danni non fisici |
| Kaelen in Egida / Frattura (subiti) | ×0,6 / ×1,3 |
| Kaelen in Frattura (inflitti) | ×1,4 |
| «Saldo» / «Dietro di me» | ×0,5 / ×0,5 |
| NOVE surriscaldato (subiti) | ×1,3 |
| Overclock (Fulmine/Fuoco di NOVE) | × (1 + calore × 0,009) |
| Accanimento del nemico (`rage`) | × rage (Note di Malakor, Corale, Aurora, Vampate in Fase 2) |

Elementi: Fisico, Fuoco, Ghiaccio, Fulmine, Luce. Per ogni colpo si estraggono sempre due numeri
(varianza, critico).

## 4. Risonanza e Infranto

- Ogni nemico ha una Risonanza di 3–5 punti.
- La incrinano: un colpo sulla **debolezza** (1), ogni colpo di Kaelen in **Frattura** (+1),
  «Spaccata» (+1 forzato), «Passo Avanti» (3 forzati), il primo colpo del Controcanto (2 forzati).
- Non la incrinano: contrattacchi, reazioni, colpi assorbiti, mosse punite dal Registro.
- A zero il nemico è **Infranto**: il colpo che stava caricando è annullato, il suo prossimo turno
  slitta di un turno intero (`at += 3 × tick`), subisce ×1,5. All'inizio del suo turno successivo la
  Risonanza torna piena.

## 5. Eroi

| Eroe | Vita | Attacco | Difesa | Velocità |
|---|---|---|---|---|
| Kaelen | 340 | 30 | 30 | 10 |
| Lyra | 225 | 30 | 15 | 12 |
| NOVE | 265 | 32 | 20 | 9 |

Nessuna progressione a livelli (D-11).

### 5.1 Kaelen — Posture

- **Egida**: subisce ×0,6; i colpi a bersaglio singolo vanno su di lui (provoca); contrattacca ogni
  colpo ricevuto (potenza 0,8, doppia con la Nozione di F6; reazione: non consuma turni, non incrina).
- **Frattura**: infligge ×1,4, subisce ×1,3, ogni suo colpo incrina di 1 e lascia il bersaglio
  Incrinato. Senza provocazione i nemici colpiscono chi ha meno vita in proporzione.
- Cambiare postura è gratuito, una volta per turno.

| Abilità | Postura | Rango | Effetto |
|---|---|---|---|
| Colpo | — | standard | Fisico 1,0 |
| Saldo | Egida | rapido | ×0,5 ai danni subiti fino al suo prossimo turno |
| Dietro di me | Egida | rapido | un compagno subisce ×0,5 fino al prossimo turno di Kaelen (supporto) |
| Spaccata | Frattura | pesante | Fisico 1,5, incrina di 1 in più |
| **Passo Avanti** (Cadenza) | — | standard | Fisico 2,8, incrina di 3, Incrinato, Kaelen «saldo» |

### 5.2 Lyra — Timeline, barriere, cure

| Abilità | Rango | Effetto |
|---|---|---|
| Raggio | standard | Luce 1,0 |
| Brina | standard | Ghiaccio 1,1 |
| Indugio | standard | ritarda un nemico di 220 (Corista ×0,75, Malakor ×0,5) |
| Sprone | standard | un compagno agisce subito (supporto) |
| Barriera d'Aether | standard | assorbe 70 danni; copre due turni del portatore (quattro con la Nozione di F4) (supporto) |
| Cura | standard | 60 vita (supporto) |
| **Adesso** (Cadenza) | standard | Luce 1,2 su tutti (+0,003 per ogni punto di ritardo inflitto dall'ultima volta, fino a 400); i due compagni agiscono subito, nello stesso ordine |

### 5.3 NOVE — Overclock

- **Calore** 0–100. Arco e Getto +30, Scarica +45. Il calore moltiplica i suoi danni.
- **Oltre 80 %** NOVE è **surriscaldato**: subisce ×1,3 e al suo prossimo turno l'unica mossa è lo
  **Sfiato** (calore a zero; evento `sfiato` con le tre note `E4 G4 A4`).
- Se prima del suo turno un compagno compie su di lui un'**azione di supporto** (Cura, Barriera,
  Sprone, Dietro di me, Chiama, Tonico, o il Controcanto), il calore è **retto**: scende a 70 e NOVE
  agisce normalmente (`heat_sustained`, poi `heat_held`).
- Con la Nozione di F5, lo Sfiato ripara il 25 % della vita.

| Abilità | Rango | Effetto |
|---|---|---|
| Arco | standard | Fulmine 1,1, +30 calore |
| Getto | standard | Fuoco 1,1, +30 calore |
| Scarica | pesante | Fulmine 0,75 su tutti, +45 calore |
| Sfiato | standard | calore a zero |
| **Cento per Cento** (Cadenza) | standard | Fulmine 1,5 su tutti, calcolato a calore 100; porta il calore a 100 |

### 5.4 Comuni

- **Chiama** (rapido, supporto): +10 Cadenza a un compagno; richiama un eroe cancellato; regge il calore.
- **Tonico di quarzo** ×2 (rapido): 80 vita. **Scintilla d'Eco** ×1 (standard): rialza un caduto al 50 %.

### 5.5 Cadenza Finale

Barra 0–100, guadagni deterministici: attacco +10 (+5 sulla debolezza), Infranto provocato +10,
colpo subito +12, azione di supporto +6. A 100 la Cadenza compare fra le mosse.

### 5.6 Controcanto (D-07)

Richiede il **patto del falò** (`flags.pact`), i tre eroi in piedi e **50 di Cadenza ciascuno**.
**Al più due volte per scontro** (`RULES.controcanto.perBattle`; la vista espone
`controcanto.usesLeft`). Rango pesante. Tre colpi **leggeri** sullo stesso bersaglio: Kaelen Fisico
0,8 (incrina di 2, passa in Frattura), Lyra Luce 0,7, NOVE Fulmine 0,7 a calore 100. Regge il calore di NOVE.
In Fase 2 **dissolve lo stadio d'Eclissi in corso**, richiama i cancellati e concede due turni di
Malakor a cielo limpido prima che la Penombra ritorni.

Il Controcanto vale per ciò che *tiene* («quello che uno perde, lo tengono gli altri due»), non per
il danno: la somma delle tre potenze (2,2) è sotto la Cadenza di Kaelen (2,8). Vedi §12.6.

## 6. Frammenti

| # | Custodito: Nozione | Incastonato: sfumatura (oltre a +3 % vita, attacco, difesa) |
|---|---|---|
| F1 | Debolezze delle Sordine visibili | +10 % vita |
| F2 | +1 casella di anteprima | +1 velocità |
| F3 | Vita dei boss leggibile | +25 % guadagno di Cadenza |
| F4 | Barriere di Lyra: due turni in più | +10 % difesa |
| F5 | Lo Sfiato ripara il 25 % | +6 % attacco |
| F6 | Contrattacco in Egida doppio | +6 % vita, +6 % difesa |
| F7 | nessuna (solo Àncora) | +10 % critico |

- Ogni Frammento **custodito** è anche un'**Àncora**: in Fase 2 tiene leggibile una casella in più
  della Timeline (§9.2).
- **Incastonare dal menu**: effetto permanente, Nozione e Àncora perdute. Nessun altro costo.
- **Incastonare in battaglia (Vampata)**: azione gratuita, al massimo una per turno. In più
  dell'effetto permanente: vita piena, calore a zero, e l'eroe **vede chiaro** per due suoi turni
  (ignora l'Eclissi). Un eroe cancellato non può farlo.
- **Prezzo della Vampata** (aggiunta di progetto, vedi §12): ciò che brucia davanti a Malakor lo nutre.
  - Fase 1: +1 **Nota** nel Registro (ogni Nota: +12 % ai suoi danni, permanente nella fase).
  - Fase 2: l'Eclissi avanza di **4 passi** e i colpi di Malakor crescono di **+0,45** (permanente).

## 7. Incontri

| # | Dove | Nemici | Note |
|---|---|---|---|
| E1 | Atto I, tutorial in quattro tempi | Sordina · 2 Sordine · 3 Sordine · Campanaro Sordo | un'unica battaglia a ondate |
| E2 | Atto I | Sordina, Sordina Grave, Sordina | |
| E3 | Atto II (D-04) | tre Sordine di cristallo | ciascuna assorbe un elemento |
| E4 | Atto II, opzionale | Il Corista | guardiano: non è uno «scontro normale» ai fini di C6 |
| E5 | Atto III | Malakor, due fasi | |

**E1, i quattro tempi.**
1. *Kaelen solo*, due comandi (Colpo, Saldo). La Sordina annuncia un Rintocco e non può cadere
   prima di averlo suonato; il Rintocco è **scritto**: lascia Kaelen al **15 %** (51 di vita),
   qualunque cosa abbia fatto il giocatore. Kaelen non può morire in questo tempo. Il contrattacco
   abbatte la Sordina esausta.
2. *Entra Lyra* e agisce subito. Due Sordine, una sta già caricando: compare la Timeline.
3. *NOVE cade dal campanile*: colpo scritto (60 % della vita a ogni Sordina), poi è a calore 100.
   La sua prima mossa è per forza lo Sfiato: le tre note.
4. *Il Campanaro Sordo*, corazzato (difesa 60, guscio ×0,5): va Infranto.

| Nemico | Vita | Att. | Dif. | Vel. | Risonanza | Guscio | Debole a | Assorbe | Ciclo |
|---|---|---|---|---|---|---|---|---|---|
| Sordina (tutorial) | 60 | 20 | 10 | 9 | 3 | — | Ghiaccio, Fuoco | — | annuncia Rintocco scritto → Stridio |
| Sordina | 150 | 34 | 10 | 9 | 3 | 0,4 | Ghiaccio, Fuoco | — | Stridio, Stridio, annuncia Rintocco Sordo (2,0) |
| Sordina Grave | 260 | 38 | 20 | 8 | 4 | 0,4 | Fulmine, Luce | — | Stridio, annuncia Rintocco Grave (1,2 su tutti) |
| Campanaro Sordo | 400 | 40 | 60 | 8 | 4 | 0,5 | Fulmine, Ghiaccio | — | Batacchio (1,2), annuncia Scampanata (1,3 su tutti) |
| Cristallo rosso | 190 | 36 | 15 | 10 | 3 | 0,4 | Ghiaccio | Fuoco | Scheggia ×2, annuncia Rifrazione (1,1 su tutti) |
| Cristallo giallo | 190 | 36 | 15 | 9 | 3 | 0,4 | Fuoco | Fulmine | Scheggia, annuncia Rifrazione, Scheggia |
| Cristallo azzurro | 190 | 36 | 15 | 8 | 3 | 0,4 | Fulmine | Ghiaccio | Scheggia ×2, annuncia Rifrazione |
| Il Corista | 1300 | 48 | 25 | 13 | 5 | 0,7 | Fulmine, Fuoco | — | Nota tenuta (1,1), annuncia Corale (1,4 su tutti; ogni Corale a segno +15 % ai suoi danni, fino a ×2) |

## 8. IA dei nemici

- **Nessuna estrazione**: ogni nemico segue un ciclo fisso e pubblico.
- Un passo `annuncia` occupa un turno: il nemico entra in carica (evento `telegraph`) e il colpo
  arriva al suo turno successivo. Il colpo annunciato è visibile nella vista (sul nemico e sulla sua
  casella della Timeline). Infrangere il nemico lo annulla.
- Bersaglio singolo: Kaelen se è in Egida (e non cancellato); altrimenti l'eroe con meno vita in proporzione.

## 9. Malakor

Velocità 11, critico 22 %, resiste ai ritardi (×0,5). Nessun guscio.

| Fase | Vita | Att. | Dif. | Risonanza | Debole a | Resiste |
|---|---|---|---|---|---|---|
| 1 — L'Archivista | 1850 | 79 | 30 | 5 | Fuoco, Ghiaccio | — |
| 2 — Colui che non ha ieri | 1500 | 84 | 20 | 4 | Fulmine, Fisico | Luce |

### 9.1 Fase 1 — il Registro (anti-ripetizione leggibile)

- Ciclo: Postilla (1,15) → Chiosa (0,57 su tutti) → *annuncia* **Sentenza** (2,95 su uno) → Sentenza →
  Postilla → Chiosa → *annuncia* **Cancellatura** (1,85 su tutti) → Cancellatura → da capo.
- Malakor **scheda l'ultima mossa principale di ogni eroe** (il bersaglio non conta). La vista la
  mostra (`heroes[].lastAction`) e segna la mossa corrispondente come `flagged` *prima* della scelta.
- Chi **ripete** la propria ultima mossa: effetto ×0,5 (danni, cure, ritardi, barriere), non incrina,
  subisce una **Confutazione** (Luce 1,0; reazione: non consuma turni, non avanza il ciclo) e Malakor
  guadagna **una Nota**: +12 % ai suoi danni, fino a 12 Note.
- Al cambio di fase Note e accanimento svaniscono («senza memoria non resta nemmeno il rancore»).

### 9.2 Fase 2 — l'Eclissi di Memoria (toglie informazione, non vita)

Quando la vita della Fase 1 finisce, Malakor brucia la propria memoria: vita, statistiche e debolezze
della Fase 2, colpo in carica annullato, **stesso posto nella Timeline**. Il Registro si spegne.
Ciclo: Bagliore (0,68 su tutti) → Raggio vuoto (1,37) → *annuncia* **Aurora** (2,3 su tutti; ogni
Aurora a segno +32 % ai suoi danni, fino a ×2,6) → Aurora → da capo.

Un contatore sale di 1 a ogni turno di Malakor (parte da 1 al cambio di fase). Stadi a 1, 3, 5:

| Stadio | Cosa toglie |
|---|---|
| **Penombra** (1) | Le caselle della Timeline oltre la prima + una per ogni Àncora sono mascherate (anche nell'anteprima dell'hover: lì restano leggibili tante caselle quante sono le Àncore). |
| **Ombra** (2) | In più: nomi dei comandi (le posizioni restano), vita e Risonanza di Malakor, debolezze scoperte, nome del colpo annunciato (si vede solo «arriva un colpo» e se è su tutti). |
| **Totalità** (3) | In più: Malakor **cancella** l'eroe che ha agito per ultimo (subito, poi ogni 3 suoi turni se nessuno è cancellato). L'eroe cancellato perde il nome, può solo tacere (`pass`) e sparisce dalla Timeline visibile, finché un compagno non compie su di lui un'azione di supporto («Chiama» è fatta per questo). Un eroe rimasto solo non viene mai cancellato. |

Risposte del giocatore, tutte funzionanti e testate:
- **Àncore** (Frammenti custoditi): caselle leggibili in Penombra.
- **Vampata**: chi brucia vede chiaro per due turni — ma l'Eclissi avanza di 4 passi e Malakor colpisce più forte.
- **Controcanto**: dissolve lo stadio in corso (contatore a −2: due turni limpidi, poi di nuovo Penombra).
- **Infranto**: annulla l'Aurora annunciata.

## 10. Vita tra gli scontri (decisione)

**La vita e la Cadenza si conservano tra gli scontri.** Dopo ogni vittoria ogni eroe recupera il
**30 %** della vita massima; chi è a terra si rialza al 30 %. I consumabili non tornano.
Alla **Brace d'Eco** (prima del boss): vita piena, 2 Tonici + 1 Scintilla, Cadenze a zero tranne chi
veglia, che entra con **50**.

Perché: in venti minuti un ripristino totale dopo ogni scontro toglie peso alle scelte di postura e
di cura; nessun recupero renderebbe la catena E1→E3 punitiva per chi sta imparando. Il 30 % lascia
una coda leggera (margine mediano 75–79 % all'uscita di ogni scontro per la politica esperta) senza
che uno scontro andato male comprometta il successivo. La Brace azzera tutto prima del boss, così il
boss si misura a condizioni note (è anche ciò che rende confrontabili gli scenari del simulatore).

## 11. Eventi

Oggetti semplici `{ type, ... }`, serializzabili. Audio e VFX del Gate 2 si agganciano ai nomi.

| Evento | Campi | Quando |
|---|---|---|
| `wave_start` | wave, heroes[], enemies[] | entra un'ondata |
| `entrance` | heroId | ingresso scritto di NOVE |
| `turn_start` | unitId, side, forcedVent, erased | inizio turno |
| `turn_skipped` | unitId, reason | eroe cancellato che tace |
| `action` / `item_used` | unitId, abilityId/itemId, name, targets[] | mossa di un eroe |
| `enemy_action` | unitId, abilityId, name, targets[], provoked | mossa di un nemico (anche la Confutazione) |
| `telegraph` | unitId, abilityId, name | colpo pesante annunciato |
| `damage` | sourceId, targetId, amount, element, crit, relation, absorbedByBarrier, reaction, scripted | danno |
| `absorb` / `heal` / `revive` | targetId, amount/hp | elemento assorbito, cura, rialzo |
| `ko` | unitId, side | caduta |
| `counter` | unitId, targetId | contrattacco in Egida |
| `resonance_reduced` / `broken` / `resonance_restored` / `cracked` | targetId, … | Risonanza e Infranto (`broken.cancelled` = colpo annullato) |
| `posture_change`, `brace`, `cover`, `barrier` | … | difese |
| `heat_change`, `overheat`, `heat_sustained`, `heat_held`, `sfiato` | … (`sfiato.notes` = tre note, `forced`, `repaired`) | Overclock |
| `timeline_delay`, `timeline_haste` | targetId, amount | manipolazioni |
| `cadenza_gain`, `cadenza`, `controcanto` | … | Cadenze |
| `registro_note`, `registro_punish`, `registro_burn`, `escalation` | … | Registro e accanimento |
| `phase_change`, `eclipse_stage`, `eclipse_fed`, `eclipse_dissolved`, `hero_erased`, `hero_called` | … | Fase 2 |
| `fragment_embedded`, `vampata` | fragment, heroId, inBattle / clarityTurns | Frammenti |
| `battle_end` | result, reason | fine |

**Nota per l'interfaccia.** Gli eventi sono la verità del motore, non una vista: in Ombra e Totalità
l'interfaccia deve mostrare i *nomi* e i *numeri* presi da `observe`, non dagli eventi (per esempio
il nome del colpo in `telegraph`). Il nascondimento resta in un solo posto: `observe`.

## 12. Aggiunte di progetto da confermare (non erano nella direttiva)

1. **Prezzo della Vampata** (§6). Senza prezzo, sette ripristini completi rendevano banale il boss
   (violava D-08). Il prezzo è tematico (D-09: ciò che brucia nutre l'oblio) e non tocca chi incastona dal menu.
2. **Guscio** dei nemici normali (§3): i danni sono attutiti finché la Risonanza regge. Dà valore
   all'Infranto negli scontri normali (target C7).
3. **Accanimento** (Corale, Aurora): i colpi pesanti andati a segno crescono; l'Infranto li annulla.
4. **«Chiama»**: azione di supporto comune a tutti, perché ogni eroe possa richiamare un cancellato e reggere il calore.
5. **Sordine deboli a Ghiaccio e Fuoco** (non solo a un elemento): entrambi i maghi hanno un modo di incrinarle.
6. **Controcanto leggero e contato** (§5.6): colpi 0,8/0,7/0,7 (erano 1,6/1,4/1,4) e al più due
   usi per scontro (prima senza tetto). Motivo, misurato: con la politica «ignora Timeline e Break»
   resa onesta (usa Controcanto, debolezze note e Registro), ripetere il Controcanto in Fase 1
   batteva il boss nel 53,5 % dei casi (target C4: deve perdere ≥ 70 %). Con la sola riduzione dei
   colpi C4 passava ma non con la Vampata d'emergenza (62,9 % di sconfitte); il tetto a due usi chiude
   anche quella lettura. La politica esperta non usa mai più di due Controcanti, quindi il tetto non
   la tocca; i colpi leggeri la portano dal 94,7 % (sul tetto del 95 % di C3) a circa il 92 %.

## 13. Simulatore e bot

- Politiche (`sim/policies.js`): **casuale**; **«ignora Timeline e Break»** (TARGET C4, «solo
  attacco/cura»); **esperta** (punteggio euristico); **esperta imperfetta** (ε = 0,2 di mosse
  casuali, mai un'incastonatura per errore).
- **Handicap di «ignora Timeline e Break», tutti e soli:** non cambia postura per scelta, non usa
  Indugio né Sprone, non usa supporto né difese (Barriera, Saldo, Dietro di me, Chiama), non
  pianifica l'Infranto; nello scenario primario non usa la Vampata (la riga C4+V la ammette, con la
  regola d'emergenza dell'esperta). Tutto il resto lo fa in buona fede: colpo col danno atteso più
  alto contando debolezze e resistenze **già scoperte**, **Controcanto** quando è il colpo migliore,
  cura sotto il 35 %, e **legge il Registro** (non ripete la mossa segnata se ha un altro attacco o
  un'altra cura). `test/bots.honesty.test.js` verifica sia gli handicap dichiarati sia l'assenza di
  handicap in più.
- **Regola d'onestà**: una politica riceve solo `observe(state)` e un contesto con PRNG proprio,
  taccuino e anteprima mascherata. Il file importa soltanto abilità degli eroi, oggetti e costanti
  pubbliche; non importa né legge stato, dati dei nemici, PRNG di battaglia. I danni futuri sono
  stime in valore atteso. Controllo meccanico in `test/bots.honesty.test.js` (import ammessi,
  identificatori vietati, vista senza campi nascosti, stati gemelli con PRNG e campi nascosti
  diversi ⇒ stessa vista e stessa decisione).
- Scenari dichiarati in `sim/scenarios.js`; rapporto in `docs/gate1/BILANCIAMENTO.md` e
  `bilanciamento.json`, generati da `npm run sim` (seme 20261204, 2.000 battaglie per scenario del
  boss, 1.000 catene E1→E4 per politica, 4 blocchi di replica).
- **Esito di un target** (`judge` in `sim/stats.js`): PASS/FAIL sul valore misurato, ma **netto**
  solo se l'intervallo al 95 % sta tutto dalla stessa parte delle soglie e l'esito è lo stesso in
  tutti i blocchi di semi; altrimenti «(al limite)». I target a soglia del boss sono ricalcolati su
  blocchi di semi disgiunti (`REPLICATED`, `--replicas`), e il rapporto mostra blocco per blocco i
  valori e la stima d'insieme. `--out cartella` scrive il rapporto altrove (per provare altri semi
  senza toccare quello versionato). `test/balance.robust.test.js` rilancia C3 e C4 su semi diversi
  da quello del rapporto.

## 14. Riprodurre

```
npm install
npm test
npm run sim -- --battles 2000 --chain 1000 --seed 20261204 --replicas 4
```
