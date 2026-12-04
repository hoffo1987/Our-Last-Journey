# Gate 1b — Modifiche al motore di combattimento e al simulatore

> Piano scritto il 4 dicembre 2026, dopo la revisione del Gate 0, e riallineato lo stesso giorno alla revisione 5 di TARGET (regola unica dell'ottava casella, Sordine di cristallo anche in E3, chiave unica della regola anti-ripetizione, annunci sulle sagome, ripresa dalla Fase 2, stato d'ingresso al boss, stime in §8). Ripreso ancora lo stesso giorno dopo la riverifica della revisione 5: Sordine di E3 anche in 1b-02, ristoro al montacarichi (D-33), misure con il testo precedente per C12 e M2 (b), conto di M2 (a) a k = 7, intervallo di M1, framework delle Cadenze (1b-22) e calendario in §8. Elenca il lavoro, non lo esegue: il codice di `src/combat/`, `src/data/combat/`, `sim/` e `test/` non è ancora toccato.
>
> **Fonti vincolanti:** decisioni D-17…D-33 in [`../DECISIONI.md`](../DECISIONI.md); target delle revisioni 4 e 5 in [`../gate0/TARGET.md`](../gate0/TARGET.md); regole di gioco in [`../gate0/NARRATIVA_STRUTTURA.md`](../gate0/NARRATIVA_STRUTTURA.md) (§4 Malakor, §5.8 kit, §6 sistema della memoria, §8.2 beat, §8.4 sconfitta); incontri, Frammenti e durate in [`../gate0/beats.json`](../gate0/beats.json). **Punto di partenza:** il motore consegnato al Gate 1 ([`COMBAT_SPEC.md`](COMBAT_SPEC.md)) e le misure della revisione 3 ([`BILANCIAMENTO.md`](BILANCIAMENTO.md)), che restano registrate con i loro FAIL.

## 0. Come leggere il piano

Ogni voce ha cinque campi:
- **Fonte:** la decisione (D-xx) o il target (Tx, Cx, Mx) da cui nasce.
- **Che cosa cambia:** il comportamento del motore, dopo la modifica.
- **File e funzioni:** dove si lavora. I numeri di bilanciamento restano in `src/data/combat/rules.js` e nei dati: il motore non ne contiene (regola del Gate 1).
- **Verifica:** il test (INV, in `test/`) o la misura SIM (in `sim/`) che decide se la voce è fatta.
- **Rischio:** che cosa può andare storto, e la prima contromisura.

I valori numerici indicati come «di partenza» sono il punto da cui parte la taratura; la taratura si fa solo dopo il congelamento delle politiche (voce S2) e solo sui dati, mai sul codice delle politiche.

Dove i documenti di progetto non fissano un dettaglio che il motore deve decidere, il piano lo fissa e lo elenca in §4, perché narrativa e produzione lo confermino.

I file di test citati che oggi non esistono in `test/` sono file nuovi; quelli che esistono (`timeline.c1`, `determinism.c2`, `invariants`, `mechanics`, `bots.honesty`, `balance.robust`, `audio.map`, `render.pure`) si estendono.

## 1. Mappa degli identificativi (D-23, D-27)

Gli identificativi interni si allineano ai nomi a schermo (D-27) e ai quattro incontri (D-23). La rinomina si fa in un solo passaggio (voce 1b-01), prima di ogni cambio di comportamento, così che i test esistenti dicano se qualcosa si è rotto.

**Incontri.**

| Gate 1 (v1) | Gate 1b | Note |
|---|---|---|
| `E1` «Il Ponte dei Rintocchi»: quattro ondate, Rintocco scriptato che lascia Kaelen al 15 % | `E1` sul Ponte delle Campane Sospese: tutorial in quattro tempi; F1 cade dentro lo scontro; Rintocco finale annunciato | voci 1b-03 e 1b-04 |
| `E2` «Il parapetto»: Sordine e Sordina Grave | **tolto** | il parapetto diventa un'ispezione (I.10, F2); escono dai dati la Sordina Grave e `g_toll` |
| `E3` «Le tre porte»: Sordine di cristallo | `E2` «Le Sordine di cristallo», sul sagrato della Cattedrale | oscura le caselle 1 e 2 dell'Ordito dal primo turno delle Sordine di cristallo (voce 1b-07) |
| `E4` «La cappella»: Corista, guardiano facoltativo | `E3` «Il Corista», obbligatorio, con le Sordine di cristallo come accoliti, che oscurano come in E2 | `kind: 'normal'`; regola anti-ripetizione con finestra di una azione e la chiave del Registro (voce 1b-16); la Cadenza s'insegna qui; F5 alla caduta |
| `E5` «L'altare dell'Ottavo»: Malakor | `E4` «Malakor», due fasi | `sim/worker.js` oggi lancia `'E5'` |

**Altri identificativi.**

| Oggi | Dopo | Dove |
|---|---|---|
| postura `'frattura'`, `RULES.frattura` | `'affondo'`, `RULES.affondo` | `state.js`, `actions.js`, `damage.js`, `enemyAI.js`, `abilities.js`, `rules.js`, politiche |
| `overclock: true` nelle abilità; commenti «Overclock» | `fuorigiri: true` (la grandezza resta `heat`, il calore) | `abilities.js`, `actions.js`, politiche |
| `src/combat/timeline.js`; `previewTimeline`; `maskTimeline`; `RULES.previewSlots`; `timeline: true` | `src/combat/ordito.js`; `previewOrdito`; `maskOrdito`; `RULES.orditoSlots`; `ordito: true` | motore, `index.js`, `sim/`, `test/` |
| `EV.TIMELINE_DELAY` `'timeline_delay'`, `EV.TIMELINE_HASTE` `'timeline_haste'` | `EV.INDUGIO` `'indugio'`, `EV.SPRONE` `'sprone'` | `events.js`; consumatori in `src/audio/combat_map.js` |
| `forcedBreak`, `extraBreak`, `noBreak`, `breakPower`, `onBreak`, `broken`, `brokenDamageMult`, `EV.BROKEN` | `risonanza` (quanto intacca), `extraRisonanza`, `nonIntacca`, `infranto`, `onInfranto`, `infrantoDamageMult`, `EV.INFRANTO` `'infranto'` | dati, motore, politiche, `src/audio/combat_map.js` |
| `l_delay`, `l_haste`, `call` | `l_indugio`, `l_sprone`, `chiama` | dati, politiche, test |
| `l_barrier`, `k_brace` («Saldo»), `ember` («Scintilla d'Eco»), `s_first_toll` | tolti; nuovo `c_rintocco_finale` | voci 1b-12, 1b-13, 1b-17, 1b-04 |
| stadi dell'Eclissi `1, 2, 3` (Penombra, Ombra, Totalità) | `'ombra'`, `'totalita'` | `flow.js`, `observe.js`; consumatore in `src/render/index.js` (`eclissi:0…3`) |
| Nozioni `sordineWeakness`, `extraSlot`, `bossHp`, `longBarrier`, `ventRepair`, `strongCounter`, F7 `null` | `tutteDebolezze`, `bersagliAnnunciati`, `vitaBoss`, `indugioPiuUno`, `sfiatoRipara`, `contrattaccoForte`, `prossimoColpo` | `fragments.js`, `observe.js`, `actions.js` (voce 1b-15) |
| `flags.vigil`, `RULES.vigilGauge` | tolti | `state.js`, `sim/scenarios.js` (voce 1b-11) |
| ablazioni `noTimeline`, `noOverclock`, `noBreak` | `noOrdito`, `noFuorigiri`, `noInfranto` | `sim/policies.js`, `sim/scenarios.js` |

**Consumatori fuori dal motore.** `src/audio/combat_map.js` e `src/audio/index.js` (eventi di barriera, ritardo, anticipo, Infranto), `src/render/index.js` e `src/render/fx.js` (stadi dell'Eclissi, effetti), `src/core/bus.js` (inoltra gli eventi col prefisso `combat:`), `test/` ed `e2e/` (`audio.mjs`, `render.mjs`). Su audio e renderer è in corso la fase 2a: la rinomina degli eventi si concorda con chi ci lavora e si fa nello stesso commit sui due lati.

## 2. Modifiche al motore

### 1b-01 · Rinomine degli identificativi

- **Fonte:** D-27 («gli identificativi interni si allineano al Gate 1b»); D-03.
- **Che cosa cambia:** solo i nomi, secondo la tabella di §1. Nessun comportamento cambia: la suite e le misure della revisione 3 devono dare gli stessi numeri sugli stessi semi.
- **File e funzioni:** tutti quelli di §1; `src/combat/timeline.js` diventa `ordito.js` (con `tick`, `nextUnit`, `announcedRank`, `schedule`, `bringToFront`, `project`).
- **Verifica:** `npm test` verde prima e dopo; `npm run sim` sugli scenari della revisione 3 con risultati identici battaglia per battaglia (C2); un test nuovo, `test/lessico.id.test.js`, che cerca in `src/combat/`, `src/data/combat/` e `sim/` gli identificativi vecchi elencati in §1 e fallisce se ne trova (la parola chiave `break` di JavaScript non è nella lista).
- **Prova d'identità, riproducibile (eseguita):** `node tools/identita/prova.mjs <cartella fuori dal repository> --sensibilita`. Lo script estrae la base (commit `4b01e8d`, l'ultimo prima delle rinomine), le applica la sola mappa dei nomi di §1 (regole in JavaScript nello script, con l'apostrofo tipografico nelle frasi: nessun `sed`, nessun ritocco a mano) e lo spostamento `timeline.js` → `ordito.js`, controlla la sintassi di ogni file e confronta le due versioni evento per evento (esito, metriche, Frammenti; a ogni passo di una parte delle battaglie anche vista, azioni lecite e anteprima di ogni azione lecita). Esito con i valori di partenza (semi 7 e 99991, 30 battaglie per seme): 2610 battaglie, 982.211 eventi, 2149 viste, **0 differenze**; la mutazione di sensibilità (`critMult` da 1,5 a 1,51 nel solo rinominato) ne dà 2223.
- **Rischio:** rompere audio e renderer della fase 2a. Contromisura: un solo commit concordato, con `test/audio.map.test.js` e `test/render.pure.test.js` aggiornati nello stesso commit.

### 1b-02 · Quattro incontri al posto di cinque

- **Fonte:** D-23 (rivede D-04), T5.
- **Che cosa cambia:** `ENCOUNTERS` ha `E1`–`E4` secondo §1. `fragmentsObtainable` (i Frammenti che si possono avere all'inizio dell'incontro) segue `beats.json`: E1 nessuno (F1 entra durante lo scontro, voce 1b-04); E2 `['F1', 'F2', 'F3']`; E3 `['F1', 'F2', 'F3', 'F4', 'F6']` (il falò viene prima del Corista); E4 tutti e sette. Il Corista diventa `kind: 'normal'`; le sue Sordine di cristallo sono accoliti e **oscurano l'Ordito come in E2**, con la stessa regola (voce 1b-07): stesso nemico, stessa regola, e dopo F4 è la seconda prova dell'Àncora (D-19, provvisoria; NARRATIVA §8.2, II.07). La regola nuova dello scontro è il Canone (1b-16).
- **File e funzioni:** `src/data/combat/encounters.js`, `enemies.js` (via la Sordina Grave), `abilities.js` (via `g_toll`); `sim/runner.js` (`runChain` con `['E1', 'E2', 'E3', 'E4']`, dove `E4` ora è il boss), `sim/worker.js` (`'E5'` → `'E4'`), `sim/scenarios.js` (`CHAIN_FRAGMENT_PLAN`, vedi S1).
- **Verifica:** `test/encounters.test.js` (nuovo): quattro incontri, un solo `kind: 'boss'`, `fragmentsObtainable` uguale ai Frammenti dei beat che precedono l'incontro in `beats.json`, facoltativi compresi (il test legge il file); la catena del simulatore attraversa E1→E4.
- **Rischio:** C6 e C7 cambiano base (un incontro normale in meno). Si rimisurano da zero (S8, S9).

### 1b-03 · E1 in quattro tempi

- **Fonte:** D-24; NARRATIVA §8.2 (I.03–I.07); C6 (E1 ≥ 95 %); D-26 (in E1 la ripresa parte dal tempo in corso).
- **Che cosa cambia:** le quattro ondate diventano quattro **tempi**, ciascuno con il suo `allowed` e i suoi eroi presenti:
  1. Kaelen solo contro una Sordina: Egida e contrattacco; il colpo pesante è annunciato. Niente cambio di postura.
  2. Entra Lyra; due Sordine, una che carica. Lyra ha solo l'Indugio (e l'attacco): si insegna il ritardo, con l'anteprima.
  3. Cade NOVE: un colpo d'ingresso scriptato spazza le Sordine; NOVE entra con il calore al La (surriscaldato); Kaelen lo copre con l'Egida, che conosce già (nessun comando nuovo per lui in questo tempo); NOVE sfiata. «Dietro di me» compare solo nel tempo 4, evidenziato, contro il Rintocco finale (NARRATIVA §8.2, I.07): un'idea per tempo.
  4. Il Campanaro Sordo: Affondo, Risonanza, Infranto, poi la catena Sprone → Scarica. Qui cade F1 (voce 1b-04).
  Ogni tempo insegna al più 4 voci nuove (tetto controllato da `beats.py` sui campi `insegna`). `heroHpFloor` resta nei tempi 1–3 (sono lezioni di una meccanica sola) e si toglie nel tempo 4. All'inizio di ogni tempo il motore scrive un punto di ripresa (voce 1b-18).
- **File e funzioni:** `encounters.js` (struttura di E1, campo `tempo` per ondata); `flow.js` (`spawnWave`, `checkOutcome`); `state.js` (`initialState`).
- **Verifica:** `test/e1.tempi.test.js`: in ogni tempo le azioni lecite sono solo quelle del tempo; un tempo non insegna una meccanica che `beats.json` assegna a un altro beat (confronto con i campi `insegna` di I.03–I.07); C6 su E1 (S8).
- **Rischio:** E1 troppo guidato per la politica cieca o troppo duro senza il pavimento nel tempo 4. Si tara con la vita del Campanaro e con il Rintocco finale, non rimettendo il pavimento.

### 1b-04 · F1 dentro E1, con il Rintocco finale annunciato

- **Fonte:** D-24, D-23; NARRATIVA §8.2 (I.07); C1 (b).
- **Che cosa cambia:**
  - Al primo Infranto del Campanaro il motore emette `FRAGMENT_FOUND` (F1) e mette lo scontro in **attesa di decisione**: le sole azioni lecite sono «Incastona» e «Custodisci», il tempo non avanza, l'anteprima non cambia.
  - La decisione spetta all'eroe la cui azione ha causato l'Infranto. «Incastona» è la Vampata di quell'eroe (voce 1b-05), F1 si fonde nella sua arma. **L'etichetta nomina l'eroe** («Incastona in Kaelen»): la vista espone il nome di chi riceve (1b-20). «Custodisci» lascia F1 nel Cantario: si potrà bruciare più avanti nello stesso scontro, come ogni Frammento custodito, ma solo in battaglia (D-18).
  - Fuori dalla battaglia, al ritrovamento di F2–F7, «Incastona» apre i tre nomi e il giocatore sceglie a chi va; è l'unico momento in cui un Frammento si incastona fuori dalla battaglia (D-18, NARRATIVA §6.2). Il Cantario non offre il comando.
  - Nello stesso momento l'azione successiva del Campanaro diventa il **Rintocco finale, su tutti** (`c_rintocco_finale`, pesante, annunciato): compare subito sulla sua prossima casella dell'Ordito. Se l'Infranto gli fa saltare un turno, il Rintocco arriva al primo turno in cui agisce. Si attutisce (Egida, Dietro di me), non si annulla.
  - Via il Rintocco scriptato che lascia Kaelen al 15 %: nessun valore di vita imposto.
- **File e funzioni:** `actions.js` (`getLegalActions`, nuova `resolveFragmentDecision`); `damage.js` (via `scriptedLeaveAt`; l'Infranto segnala il primo evento di E1); `enemyAI.js` (`chooseEnemyAction`: azione forzata dopo F1); `abilities.js` (via `s_first_toll`, nuovo `c_rintocco_finale`); `events.js` (`FRAGMENT_FOUND`, `FRAGMENT_DECISION`); `index.js` (`applyAction` accetta la decisione).
- **Verifica:** `test/e1.f1.test.js`: F1 cade una sola volta, all'Infranto; durante l'attesa `now` non cambia; il Rintocco è visibile sull'Ordito dall'istante della caduta (oracolo di C1, condizione b); con Egida il danno del Rintocco su Kaelen è minore che senza; nessun eroe finisce a una vita imposta.
- **Rischio:** il Rintocco su tutti dopo il tempo 4 può far scendere E1 sotto il 95 % della politica cieca (C6). Contromisura: potenza del Rintocco in `abilities.js`, non un pavimento.

### 1b-05 · Vampata

- **Fonte:** D-18 (rivede D-08), M6, M7, M8; NARRATIVA §6.2 e §6.5.
- **Che cosa cambia:**
  - Incastonare in battaglia non spende il turno e dà solo la **Vampata**: rimette in forze il solo eroe che incastona, subito. Valore di partenza: vita piena (`RULES.vampata.cura = 1`); il calore di NOVE non cambia (il Fuorigiri ha già le sue uscite, e C11 lo misura).
  - **Al massimo una volta per eroe per scontro**; il boss è uno scontro solo, quindi la regola copre entrambe le fasi (D-08). Oggi il limite è una volta per turno (`turnFlags.vampata`): diventa un campo per eroe.
  - Il **potenziamento vale dallo scontro successivo**: oggi `embed` ricalcola subito vita massima, attacco e difesa; non lo farà più. Nel Cantario il Frammento risulta incastonato da subito.
  - **Nessun prezzo di Registro o di Eclissi:** escono le Note, l'avanzamento dell'Eclissi (`vampataAdvance`) e l'accanimento (`vampataRage`). Il prezzo è il Frammento.
  - **Nell'Eclissi** chi incastona vede leggibili le caselle **dalla prima alla settima** fino al suo prossimo turno (`clarity` da 2 turni a 1) e, se era senza volto, lo ritrova da solo; **l'ottava resta buia** (regola unica, C13). Anche l'eroe senza volto può incastonare.
- **File e funzioni:** `actions.js` (`embed`, `getLegalActions`); `state.js` (`makeHero`: campo `vampataUsata`; `heroStats` non si chiama in battaglia); `rules.js` (`RULES.vampata`; via `registro.vampataNotes`, `eclipse.vampataAdvance`, `eclipse.vampataRage`, `eclipse.clarityTurns` → 1); `events.js` (via `REGISTRO_BURN`, `ECLIPSE_FED`).
- **Verifica:** `test/vampata.test.js`: seconda Vampata dello stesso eroe illegale nello stesso scontro, anche fra Fase 1 e Fase 2; statistiche invariate fino alla fine dello scontro e aumentate nel successivo; nessun effetto su Note, stadi o accanimento; durante il rischiaramento le caselle 1–7 sono leggibili e l'ottava no. SIM: M6 (S15), M7 (S16), M8 «solo Vampata» (S17), C3 (S5).
- **Rischio:** con la vita piena la Vampata può ancora dominare M8 o M6. La leva è `vampata.cura` (fino a 0,5); il recupero fra gli scontri non tocca il boss, che parte dallo stato d'ingresso di S1 (1b-19). Se l'eroe senza volto che incastona sbilancia la Fase 2, cade questa possibilità e non il resto (NARRATIVA §14, punto 7).

### 1b-06 · Ordito a otto caselle e Àncore al massimo sette

- **Fonte:** D-19, C13; NARRATIVA §6.5.
- **Che cosa cambia:** l'Ordito mostra sempre **8 caselle**: i prossimi otto turni dopo quello in corso (l'unità di turno si vede sempre, a parte). F2 non aggiunge più una casella. Le Àncore sono i Frammenti custoditi, al massimo 7. **Regola unica dell'ottava casella:** dall'inizio dell'Ombra alla caduta di Malakor è buia in ogni stato; né le Àncore, né la Vampata, né la tregua del Controcanto la rendono leggibile. Una casella oscurata resta occupata e dice se è di un alleato o di un nemico, non di chi né quale colpo porta.
- **File e funzioni:** `observe.js` (`previewSlots` → costante, `maskOrdito`, `visibility`); `state.js` (`anchorCount` con tetto 7); `rules.js` (`orditoSlots: 8`).
- **Verifica:** C13 (S12), test INV su 10.000 battaglie: lunghezza sempre 8; `anchorCount` ≤ 7; dall'Ombra alla caduta di Malakor l'ottava casella sempre oscurata, anche con la Vampata e nella tregua del Controcanto; ogni casella oscurata ha `side` valorizzato.
- **Rischio:** basso. Le politiche che contavano su 9 caselle con F2 vanno corrette prima del congelamento.

### 1b-07 · L'Ordito oscurato in E2 ed E3; via la Penombra

- **Fonte:** D-19, C13; NARRATIVA §6.5 («Prima del boss: le Sordine di cristallo»).
- **Che cosa cambia:** in E2, dal **primo turno** delle Sordine di cristallo e finché almeno una è in vita, le caselle **1 e 2** sono oscurate; con *n* Frammenti custoditi restano leggibili le prime *n* delle due, cioè la stessa regola dell'Ombra («leggibili le prime *n*»). Ogni casella tenuta da un'Àncora porta l'**icona dell'Àncora** per tutto lo scontro: chi custodisce vede la luce che la sua scelta compra anche quando non resta niente di buio. In **E3** le Sordine di cristallo che accompagnano il Corista oscurano allo stesso modo (stesso nemico, stessa regola: dopo F4 è una seconda prova dell'Àncora). Prima del loro primo turno l'Ordito è intero, così il giocatore vede gli elementi prima di perdere la vista. La **Penombra**, il primo dei tre stadi della v1, esce: la lezione prima del boss è questa.
- **File e funzioni:** `encounters.js` (E2 ed E3: `orditoOscurato: [1, 2]`, attivo dal primo turno di una Sordina di cristallo); `observe.js` (`maskOrdito`, `visibility`, caselle tenute con il codice dell'Àncora); `rules.js` (via `eclipse.stageAt`).
- **Verifica:** C13 (S12), con i casi *n* = 0, 1, ≥ 2, in E2 e in E3; prima del primo turno delle Sordine nessuna casella oscurata; le caselle tenute portano il codice dell'Àncora in `observe`. C14 si misura al Gate 2 con i tester, non qui.
- **Rischio:** in E3 l'oscuramento rende il Corista più difficile per la politica cieca (C6, banda 25–40 %). Leve: vita del Corista e degli accoliti, non la regola.

### 1b-08 · Eclissi in due stadi, a soglie annunciate

- **Fonte:** D-20; NARRATIVA §6.5; C1 (b), C2, C9.
- **Che cosa cambia:**
  - Due stadi, **Ombra** e **Totalità**, al posto dei tre stadi a contatore. Inneschi a soglie di vita della Fase 2: sotto **3/4** l'Ombra, sotto **2/5** la Totalità (`RULES.eclissi.soglie = [0.75, 0.40]`).
  - **Le soglie sono annunciate:** dall'inizio della Fase 2 la barra di Malakor porta due tacche (in `observe`). Superata una tacca, l'icona dello stadio compare sulla **prossima casella di Malakor** e lo stadio comincia all'inizio di quel turno, non prima. Se un colpo supera entrambe le tacche, comincia direttamente la Totalità.
  - **Ombra:** le caselle oltre le Àncore diventano sagome (con *n* Àncore restano leggibili le prime *n*; l'ottava è buia comunque); la vita di Malakor sparisce, salvo con F3 custodito, ma **le due tacche restano** come contorno; i nomi dei comandi restano; le debolezze non si nascondono.
  - **Gli annunci si disegnano sempre:** l'icona di stadio sulla prossima casella di Malakor e il segno della cancellazione con il nome dell'eroe (1b-09) si vedono anche quando la casella è una sagoma, come le Nozioni di F2, F3 e F7 (1b-15).
  - **Totalità:** in più, la cancellazione di un eroe (voce 1b-09).
  - Escono il contatore (`eclipse.counter`, `stageAt`) e l'avanzamento per Vampata.
- **File e funzioni:** `flow.js` (`eclipseTick` riscritto: controlla le soglie dopo ogni danno a Malakor e prenota lo stadio; `startTurn` lo applica al turno di Malakor; `changePhase` azzera); `damage.js` (`dealDamage` segnala l'attraversamento di una tacca); `observe.js` (tacche, icona di stadio sulla casella, vita del boss nascosta); `rules.js` (`RULES.eclissi`); `events.js` (`ECLIPSE_ANNOUNCED`, `ECLIPSE_STAGE` con nome).
- **Verifica:** `test/eclissi.test.js`: nessuno stadio comincia prima del turno di Malakor che porta l'icona; l'icona è visibile dal momento in cui la tacca è superata, anche su una sagoma e con zero Àncore (oracolo di C1 b); le tacche restano in `observe` quando la vita sparisce; lo stadio dipende solo dalla vita (stesso stato, stesso stadio: C2); doppia tacca in un colpo → Totalità. SIM: M8, M9 (S17, S18); durata della Fase 2 in turni accanto a C9.
- **Rischio:** un danno a raffica (Cadenza, Controcanto) salta l'Ombra. Si accetta: lo dice la regola. Se la Fase 2 dura troppo poco in turni, la leva è la vita della Fase 2, non le soglie.

### 1b-09 · L'eroe cancellato: deterministico, annunciato, agisce ancora

- **Fonte:** D-20, C2; NARRATIVA §6.5; promessa «toglie informazione, mai comandi».
- **Che cosa cambia:**
  - Chi viene cancellato è l'eroe in vita **con più Frammenti incastonati**; a parità, Lyra, poi Kaelen, poi NOVE. Oggi è l'ultimo eroe che ha agito (`lastHeroActor`): esce.
  - È **annunciato due caselle prima**: quando il turno di Malakor che cancella entra nella seconda casella dell'Ordito, quella casella porta il segno della cancellazione e il nome dell'eroe, **anche se è una sagoma**.
  - Nella Totalità la cancellazione si ripete **a ogni terzo turno di Malakor**, con lo stesso criterio ma escluso l'ultimo cancellato; due eroi possono restare senza volto insieme.
  - L'eroe cancellato **agisce ancora**: le azioni lecite sono le stesse; spariscono dall'Ordito nome e sagoma (la casella resta, «di un alleato»), e le etichette dei suoi comandi diventano «———» nella vista. L'azione `pass` e l'evento di turno saltato per cancellazione escono.
  - Le politiche dei bot scelgono i comandi senza nome per posizione nel menu, che non cambia: «chi li ha imparati li trova».
- **File e funzioni:** `flow.js` (`eclipseTick`, criterio di scelta); `actions.js` (`getLegalActions`: via il ramo `u.erased`; `resolveHeroAction`: via `pass`); `observe.js` (`observe`: etichette `HIDDEN_NAME` sui comandi dell'eroe cancellato, ordine invariato; casella senza nome); `events.js` (`ERASE_ANNOUNCED`; via `TURN_SKIPPED` con motivo `erased`); `sim/policies.js` (scelta per posizione).
- **Verifica:** INV: per ogni stato della Totalità le azioni lecite dell'eroe cancellato coincidono con quelle che avrebbe senza cancellazione; il cancellato è sempre quello del criterio; l'annuncio precede la cancellazione di due caselle; `test/bots.honesty.test.js` esteso: con un eroe cancellato le politiche non leggono i nomi dallo stato.
- **Rischio:** con sette Frammenti custoditi tocca sempre a Lyra (NARRATIVA §14, punto 6): chi non ha bruciato niente perde la cura. M1 e M8 «solo Àncore» lo dicono; se cadono, la leva è l'intervallo di ripetizione (`ogniTurniMalakor`, oggi 3), non il criterio.

### 1b-10 · Chiamare

- **Fonte:** D-20; NARRATIVA §5.8 e §6.5.
- **Che cosa cambia:** **qualsiasi azione che bersagli l'eroe cancellato** gli restituisce nome ed etichette: Chiama, Cura, Sprone, Dietro di me, un Tonico, il Controcanto (che chiama tutti). Oggi lo fanno solo le azioni marcate `support`; la regola passa sul bersaglio, non sul tipo d'azione. Chiama resta rapida, dà un poco di Cadenza al compagno e regge il calore di NOVE.
- **File e funzioni:** `actions.js` (`supportEffects` → `effettiSulCompagno`, chiamata per ogni azione con bersaglio alleato); `abilities.js` (`chiama`).
- **Verifica:** INV: dopo un'azione con bersaglio l'eroe cancellato, l'eroe non è più cancellato; per ogni eroe esiste in ogni stato almeno un'azione lecita che chiama ciascuno dei compagni (Chiama è sempre lecita, salvo surriscaldamento di NOVE, che ha comunque lo Sfiato e torna al turno dopo).
- **Rischio:** basso; dipende dalla voce 1b-09.

### 1b-11 · Controcanto in una casella; la veglia senza effetto

- **Fonte:** D-21 (rivede D-07); NARRATIVA §6.6; M8.
- **Che cosa cambia:**
  - **Tre turni fusi in una casella:** chi sceglie il Controcanto lo esegue nella sua casella; le prossime caselle dei due compagni si consumano e i tre vengono rimessi sull'Ordito dallo stesso istante, ciascuno con il proprio passo. Dentro la casella, in ordine fisso, Kaelen, Lyra, NOVE.
  - **Effetto fisso:** danno (Fisico, Luce, Fulmine), intacca la Risonanza (valore di partenza 2), scioglie lo stadio d'Eclissi in corso, vale come chiamata per chi è senza volto, regge il calore di NOVE. Non cambia più la postura di Kaelen.
  - **Uso:** una volta per scontro; contro Malakor una volta per fase (si azzera in `changePhase`). Oggi due volte per scontro.
  - **Requisiti:** il patto del falò e i tre eroi in vita. Il costo in Cadenza esce (oggi 50 a testa): i documenti non lo prevedono, e il Controcanto deve poter essere una risposta all'Eclissi (M8).
  - **Dopo lo scioglimento** lo stadio torna al secondo turno di Malakor successivo (`RULES.eclissi.tregua = 2`), annunciato sull'Ordito come all'innesco (punto fissato qui, §4, e confermato dalla narrativa in §6.6). Durante la tregua le caselle dalla prima alla settima sono leggibili e **l'ottava resta buia**.
  - **La veglia** è una battuta senza effetto: escono `flags.vigil`, `RULES.vigilGauge` e la Cadenza di partenza di Kaelen negli scenari del boss.
- **File e funzioni:** `actions.js` (`resolveControcanto`, `controcantoReady`); `flow.js` (`endTurn` per i tre, `dissolveEclipse`, `changePhase`); `ordito.js` (`schedule`); `rules.js` (`RULES.controcanto`, `eclissi.tregua`; via `vigilGauge`); `state.js` (`restAtBrace` senza veglia); `sim/scenarios.js` (`bossParty`).
- **Verifica:** `test/controcanto.test.js`: una sola casella sull'Ordito prima e dopo (anteprima = esecuzione, C1 a); ordine K → L → N negli eventi; secondo uso nello stesso scontro o nella stessa fase illegale; lo stadio sciolto torna dopo la tregua, annunciato. SIM: M8 «solo Controcanto» (S17), C4 (S6).
- **Rischio:** senza costo in Cadenza il Controcanto in Fase 1 può accorciare troppo il boss (nella v1 batteva il boss ignorando Ordito e Infranto: BILANCIAMENTO, C4). Leve: potenza dei tre colpi, poi un costo in Cadenza.

### 1b-12 · Kit di Kaelen

- **Fonte:** NARRATIVA §5.8 (tabella unica dei kit, desi-5); D-03.
- **Che cosa cambia:** Kaelen ha due posture (Egida, Affondo), Colpo, Spaccata (solo in Affondo, lenta), Dietro di me (solo in Egida, rapida), Chiama, la Cadenza Passo Avanti.
  - **Intaccare la Risonanza:** Colpo la intacca solo in Affondo (di 1); Spaccata di 2; Passo Avanti di 3, in qualunque postura. In Egida Kaelen non intacca.
  - Esce **Saldo** (`k_brace`, `braceMult`, `EV.BRACE`): non è nel kit. Escono `selfBrace` e lo stato **Incrinato** (`applyCracked`, `crackedMult`, `EV.CRACKED`), che non sono nel kit né nel Lessico.
  - L'Egida attira i colpi singoli e contrattacca (come oggi); con F6 custodito il contrattacco è più forte.
- **File e funzioni:** `heroes.js`, `abilities.js`, `rules.js` (`affondo`, via `braceMult`, `crackedMult`, `crackedTurns`); `damage.js` (`dealDamage`: regola d'intacco per postura; via Incrinato); `flow.js` (`endTurn`); `events.js`.
- **Verifica:** `test/kit.test.js`: per ogni azione del kit, intacco della Risonanza uguale alla tabella di NARRATIVA §5.8; nessun'altra azione disponibile a Kaelen. SIM: C7 e C11 (postura).
- **Rischio:** senza Incrinato il danno elementale dopo la Cadenza di Kaelen cala. Si compensa con i numeri della Cadenza, non con uno stato nuovo.

### 1b-13 · Kit di Lyra: niente barriere, Indugio non ripetibile

- **Fonte:** NARRATIVA §5.8 («Chi protegge», «Un nemico fermo non si ferma due volte»); D-24; C11 (manipolazione dell'Ordito).
- **Che cosa cambia:**
  - Lyra ha Raggio, Brina, Indugio, Sprone, Cura, Chiama, la Cadenza Adesso. **Esce la barriera** (`l_barrier`, `target.barrier`, `EV.BARRIER`, l'assorbimento in `dealDamage`, la durata in `startTurn`); la Nozione di F4 che la allungava cambia (voce 1b-15). Protegge solo Kaelen.
  - **Indugio in caselle:** sposta il nemico indietro di un numero di caselle dell'Ordito (valore di partenza 2; con F4 custodito, una in più; i nemici con resistenza ne perdono una, minimo 1), invece che di una quantità di tempo. Così l'anteprima e l'effetto si leggono nella stessa unità.
  - **Non ripetibile:** un nemico ritardato da un Indugio, o Infranto, porta un lucchetto finché non agisce; nel frattempo l'Indugio su di lui non è un'azione lecita. Il lucchetto si vede sull'Ordito.
  - **Adesso:** danno a tutti i nemici e i due compagni agiscono subito. Esce il bonus di danno per il ritardo accumulato (`rimando`), che premiava la ripetizione del ritardo.
- **File e funzioni:** `heroes.js`, `abilities.js` (`l_indugio`: `slots`; `l_now` senza `rimandoPower`); `actions.js` (`applyEffect` caso `delay` riscritto su `ordito.project`; `getLegalActions` esclude i bersagli col lucchetto); `flow.js` (`startTurn` toglie il lucchetto al nemico che agisce); `state.js` (via `rimando`; campo `lucchetto`); `damage.js` (via la barriera); `observe.js` (lucchetto).
- **Verifica:** INV: nessuno stato in cui un nemico col lucchetto riceve un Indugio; l'Indugio sposta il bersaglio esattamente delle caselle dichiarate nell'anteprima (oracolo di C1). SIM: C11 (manipolazione dell'Ordito), C7.
- **Rischio:** senza barriera il party regge meno; senza ripetizione dell'Indugio la manipolazione dell'Ordito vale meno. C11 chiede che nessuna meccanica-firma pesi più del doppio di un'altra: se l'Ordito diventa la più debole, la leva è il numero di caselle dell'Indugio.

### 1b-14 · Kit di NOVE ed elementi sulla Risonanza

- **Fonte:** NARRATIVA §5.8 («Chi apre la Risonanza», «Gli elementi», «Reggere il calore»).
- **Che cosa cambia:**
  - **Sulla debolezza il danno cresce per tutti; solo NOVE, con la debolezza, intacca anche la Risonanza** (di 1): Arco, Getto, Scarica e Cento per Cento intaccano di 1 chi è debole al loro elemento. Lyra non intacca mai, anche sulla debolezza. Oggi qualunque colpo su una debolezza intacca di 1.
  - **Reggere il calore:** se prima del turno di NOVE un compagno compie su di lui un'azione che lo bersaglia (Dietro di me, Sprone, Cura, Chiama, Tonico), NOVE surriscaldato non perde il turno. È la regola di oggi, estesa a ogni azione con bersaglio NOVE (voce 1b-10).
  - Lo Sfiato forzato resta l'unica azione di NOVE surriscaldato e non sostenuto.
- **File e funzioni:** `damage.js` (`dealDamage`, `relationOf`); `abilities.js` (campo `intaccaSuDebolezza` sulle abilità di NOVE); `actions.js` (`effettiSulCompagno`).
- **Verifica:** `test/kit.test.js` (tabella d'intacco per eroe ed elemento). SIM: C11 (Fuorigiri), C7.
- **Rischio:** E2 ed E3 più lenti se Kaelen deve restare in Egida a coprire NOVE. È la scelta di ogni turno che la narrativa vuole («Kaelen apre o copre»); la leva è la Risonanza dei nemici.

### 1b-15 · Nozioni e sfumature dei Frammenti

- **Fonte:** D-19 (F2 riceve un'altra Nozione), desi-12; NARRATIVA §6.3; C1 (d).
- **Che cosa cambia:**

  | Frammento | Nozione finché è custodito (NARRATIVA §6.3) | Oggi |
  |---|---|---|
  | F1 | le debolezze di **ogni** nemico si vedono dall'inizio dello scontro | solo Sordine e cristalli |
  | F2 | di ogni colpo annunciato si vede il bersaglio | +1 casella di anteprima |
  | F3 | la vita dei boss resta leggibile, **anche durante l'Eclissi** | vita dei boss |
  | F4 | l'Indugio sposta una casella in più | barriere più lunghe |
  | F5 | lo Sfiato ripara un poco NOVE | uguale |
  | F6 | il contrattacco in Egida è più forte | uguale |
  | F7 | dell'avversario si legge il prossimo colpo anche quando non è annunciato | nessuna |

  Nessuna Nozione è annullata dall'Eclissi: F2, F3 e F7 valgono anche sulle caselle oscurate (la casella resta una sagoma, ma porta il colpo o il bersaglio che la Nozione rivela).
  **La Nozione si vede quando si sceglie:** la vista della scelta espone, per ogni Frammento, il codice della Nozione e la riga a schermo di NARRATIVA §6.3; con il cursore su «Custodisci» l'anteprima mostra in battaglia che cosa la Nozione rende visibile, e la stessa riga sta nella pagina del Cantario.
  Le **sfumature** dell'incastono non toccano più la velocità: F2 perde `speed: 1` (C1 d). Titoli dei dati allineati alla narrativa: F3 «Tavola dei rintocchi», F7 «VII».
- **File e funzioni:** `fragments.js`; `state.js` (`heroStats` senza velocità); `observe.js` (`knownRelations`, vista dei colpi annunciati, vita del boss, prossimo colpo); `actions.js` (Indugio con F4).
- **Verifica:** INV: per ogni configurazione la velocità di ogni eroe è quella di base (C1 d); `test/nozioni.test.js`: per ogni Frammento, la vista cambia solo nel punto che la Nozione dichiara. SIM: M7 (S16).
- **Rischio:** M7 chiede che custodire e incastonare differiscano al massimo di 6 punti per ogni Frammento. F3 e F7 valgono solo sul boss, F1 e F2 soprattutto prima: se uno sfora, si tara la sfumatura dell'incastono, non la Nozione scritta.

### 1b-16 · Regola anti-ripetizione definita: Registro e Corista

- **Fonte:** NARRATIVA §4 (Fase 1, desi-10) e §8.2 (II.07); C1 (e); beats.json (il Segnalibro s'insegna in II.07, con il Corista, e si verifica in III.04; il Registro s'insegna in III.04, nella Fase 1 del boss).
- **Che cosa cambia:**
  - **Riga.** Ogni azione del party diventa una riga: eroe, abilità o oggetto, bersaglio. **Non sono righe:** il cambio di postura, lo Sfiato forzato, i Tonici, le Cadenze, il Controcanto, la decisione su un Frammento e l'incastono in battaglia (punto fissato qui per l'incastono, §4).
  - **Registro di Malakor (Fase 1).** Le ultime **tre righe** sono visibili accanto al suo nome. È ripetizione solo la copia **identica** di una delle tre (stesso eroe, stessa abilità, stesso bersaglio); cambiare abilità o bersaglio è un'azione nuova. Nel menu il comando che ripeterebbe porta un **segnalibro** prima della conferma.
  - **Confutazione:** reazione immediata, **senza casella** sull'Ordito: dimezza l'effetto dell'azione ripetuta (danno, cura, caselle d'Indugio e intacco arrotondati per difetto) e ferisce chi l'ha fatta. La copia non diventa una riga nuova. Escono le Note e l'accanimento legato alle Note (`notePower`, `maxNotes`).
  - **Rallentamento:** ogni **6 righe nuove** il prossimo turno di Malakor scivola indietro di una casella (scambia il posto con l'unità che lo segue sull'Ordito); non mette e non guarda il lucchetto dell'Indugio. L'anteprima della sesta riga mostra già lo scivolamento.
  - **Corista (E3), la stessa regola in piccolo.** Finestra di **una azione per eroe**, con **la stessa chiave del Registro** (eroe, abilità, bersaglio): se un eroe ripete la sua ultima azione identica, la seconda «gli torna indietro»; cambiare abilità o bersaglio basta, come contro Malakor. Il Corista risponde con il **Canone**, reazione immediata senza casella che dimezza l'effetto e ferisce chi ripete, con lo stesso segnalibro nel menu. Stesse esclusioni. Niente rallentamento (è la regola nuova del boss).
  - **Nomi.** «Confutazione» (Malakor) e «Canone» (Corista) sono nomi dei soli documenti: a schermo nessuna delle due ha un nome, solo un'icona e il segnalibro (D-27, NARRATIVA §12). L'identificativo interno «Eco» diventa `canone`, perché «eco» è un sinonimo che il Lessico vieta; `canone` non si confonde con il vecchio `rimando` di Lyra (1b-13), che esce.
  - Oggi la chiave è la sola abilità, confrontata con l'ultima mossa dello stesso eroe: cambia tutto.
- **File e funzioni:** `actions.js` (`registroKey` → `rigaDi(azione)`, `registroActive`, `resolveHeroAction`: punizione, reazione, conteggio delle righe nuove); `state.js` (`state.registro` diventa `{ righe: [], nuove: 0 }`; finestra per eroe in E3); `ordito.js` (scivolamento di una casella); `enemies.js` (Corista: `canone: true`; Malakor Fase 1: `registro: true`); `observe.js` (tre righe visibili, segnalibro sulle azioni lecite); `events.js` (`REGISTRO_RIGA`, `REGISTRO_SCIVOLA`, `CANONE`; via `REGISTRO_NOTE` e le Note).
- **Verifica:** `test/registro.test.js`: una copia di una delle tre righe è sempre punita e una variazione mai; le esclusioni non producono righe; la sesta riga nuova sposta Malakor di una casella, e l'anteprima lo mostra (oracolo di C1, condizione e); la Confutazione non occupa caselle. Lo stesso per il Canone del Corista con finestra 1 e la stessa chiave: una variazione di bersaglio non è mai punita. `test/bots.honesty.test.js`: il segnalibro viene da `observe`. SIM: C3, C12, C6 su E3.
- **Rischio:** la politica cieca, che non guarda i segnalibri, viene punita spesso in E3: la banda 25–40 % di C6 la tiene sotto controllo. Se la Fase 1 diventa troppo lunga per l'esperta, la leva è la vita della Fase 1, non la finestra di tre righe.

### 1b-17 · Oggetti: due Tonici in tutto

- **Fonte:** NARRATIVA §5.8 («Tonico, 2 in tutto, dati da Brenn») e §8.2 (I.08); D-11 (al massimo 2 consumabili).
- **Che cosa cambia:** le scorte di partenza sono **2 Tonici per tutta la partita**, dati da Brenn dopo E1. Esce la **Scintilla d'Eco** (`ember`, effetto `revive`, `EV.REVIVE`). La Brace d'Eco rimette in forze ma **non ricarica le scorte** (oggi `restAtBrace` le rimette piene); lo stesso vale per il ristoro al montacarichi prima del boss (D-33, voce 1b-19). In E1 nessun oggetto.
- **File e funzioni:** `abilities.js` (`ITEMS`, `DEFAULT_ITEMS = { tonic: 0 }` all'avvio della catena; i 2 Tonici entrano dopo E1); `state.js` (`normalizeParty`, `restAtBrace`, nuova `ristoro`); `sim/runner.js` (`runChain` li aggiunge dopo E1); `sim/scenarios.js` (party del boss: per le configurazioni di riferimento, 2 Tonici, che sono il caso migliore; vedi S1).
- **Verifica:** `test/encounters.test.js`: in una catena il numero totale di Tonici usati non supera 2. SIM: C6 e C3 con le scorte vere.
- **Rischio:** senza la rianimazione un eroe a terra resta a terra fino alla fine dello scontro. Lo dicono C3 e M8; la leva è la Cura di Lyra, e solo per E2 ed E3 anche il recupero fra gli scontri (1b-19).

### 1b-18 · Riprova dopo una sconfitta

- **Fonte:** D-26, T6, C10; NARRATIVA §8.4; PERSISTENZA §2–§3.
- **Che cosa cambia:** il motore scrive un **punto di ripresa** all'inizio di ogni incontro, di ogni fase del boss e di ogni tempo di E1: lo stato serializzato (è già JSON), con Frammenti, scorte e vita degli eroi. `retry(punto)` restituisce quello stato: **lo stato all'inizio dello scontro o della fase in corso** (gli incastoni del tentativo perso si annullano, così le scorte e gli usi della Vampata). Per la Fase 2: al cambio di fase (`changePhase`, III.05) gli eroi a terra si rialzano con poca vita (`RULES.cambioFase.rialzo`, valore di partenza 0,2 della vita massima, «un quinto» di NARRATIVA §8.4) e solo dopo si scrive il punto; in più resta il punto dell'inizio del boss, scritto dopo il ristoro di II.08 (1b-19), e dopo una sconfitta in Fase 2 «Riprova» offre «Dalla Fase 2» e «Dall'inizio dello scontro» (D-26, NARRATIVA §8.4, PERSISTENZA §3). Per E1, l'inizio del tempo in corso. Il motore emette `ATTEMPT_LOST` con la durata del tentativo, che il gioco (Gate 2b) toglie dai «minuti di NOVE».
- **File e funzioni:** `index.js` (nuove `retryPoint(state)` e `retry(point)`); `flow.js` (`changePhase`, inizio tempo in E1: scrittura del punto); `events.js` (`RETRY_POINT`, `ATTEMPT_LOST`).
- **Verifica:** `test/retry.test.js`: dopo `retry` lo stato è uguale al punto, campo per campo, Frammenti e scorte compresi; un incastono fatto nel tentativo perso non sopravvive; il punto della Fase 2 ha sempre tre eroi in piedi; `retry` sul punto del boss riporta anche gli incastoni della Fase 1; con lo stesso seme e gli stessi input il nuovo tentativo è identico al primo (C2). T6 si misura al Gate 2b con il bot.
- **Rischio:** il rialzo al cambio di fase aiuta l'esperta in M8 e M9. Leva: `cambioFase.rialzo`. Nel gioco, il punto di ripresa deve finire nelle chiavi `riprova` e `riprovaScontro` (PERSISTENZA §8).

### 1b-19 · Recupero fra gli scontri come leva; il ristoro prima del boss

- **Fonte:** BRIEF_REVISIONE, voce D-18 («il recupero fra uno scontro e l'altro resta una leva di bilanciamento del Gate 1b»; la frase è nel brief, non nel testo di D-18); D-33 (provvisoria: ristoro al montacarichi, II.08).
- **Che cosa cambia:**
  - **Fra E1, E2 ed E3** niente di strutturale: `RULES.betweenFights.recoverRatio` (oggi 0,3) e `reviveRatio` restano i parametri di `recoverAfterFight`, e il piano li dichiara leve della taratura di C6 (e, attraverso la catena, di C3 in catena), da usare dopo la vita dei nemici e prima di toccare le regole. L'unico ristoro pieno prima di E3 resta la Brace (II.05).
  - **Prima del boss** il recupero non è una leva: è il **ristoro** di D-33. Al montacarichi (II.08), dopo E3, i tre eroi tornano a vita piena, anche chi è a terra; i Tonici restano quelli che erano (1b-17); Cadenze e calore di NOVE si azzerano comunque a ogni scontro. Nuova `ristoro(party)` in `state.js`, che `runChain` chiama fra E3 ed E4 e che il gioco (Gate 2b) chiama nella scena di II.08. È ciò che rende vero lo stato d'ingresso al boss di TARGET §0 (S1). Il punto di ripresa dell'inizio del boss (1b-18) si scrive **dopo** il ristoro: chi sceglie «Dall'inizio dello scontro» riparte a vita piena (NARRATIVA §8.4).
- **File e funzioni:** `rules.js`, `state.js` (`recoverAfterFight`, nuova `ristoro`); `sim/runner.js` (`runChain`).
- **Verifica:** le misure che la leva sposta (S8 e C3 in catena, S5) riportano il valore usato; `test/encounters.test.js`: dopo `ristoro` i tre eroi hanno la vita massima e le scorte non cambiano; nella catena, ogni boss parte dallo stato di `ristoro`; `test/retry.test.js`: il punto dell'inizio del boss ha i tre eroi a vita piena, anche se E3 li aveva lasciati a terra.
- **Rischio:** alzare il recupero fra E1, E2 ed E3 rende innocua la Vampata fuori dal boss. Ogni modifica si annota in BILANCIAMENTO con il motivo. Se il cliente respinge D-33, il boss parte dalla vita lasciata da E3 e le misure del boss si rifanno su quello stato (costo in DECISIONI, D-33).

### 1b-20 · Che cosa vede il giocatore (`observe`)

- **Fonte:** D-19, D-20, D-27; C1, C13; NARRATIVA §6.5 e §12.
- **Che cosa cambia:** `observe` resta l'unica fonte di ciò che è nascosto, e deve esporre, oltre a quanto già fa: le 8 caselle con le sagome (lato visibile); le caselle oscurate di E2 ed E3 e, per ogni casella, se è **tenuta da un'Àncora** (codice dell'icona); le due tacche della Fase 2, anche quando la vita sparisce, e l'icona di stadio sulla prossima casella di Malakor; l'annuncio della cancellazione con il nome dell'eroe, anche sulle sagome; sulla scelta di un Frammento, il nome dell'eroe che riceverebbe l'incastono e il codice della Nozione; le etichette «———» dell'eroe senza volto, nell'ordine del menu; il lucchetto dell'Indugio; le tre righe del Registro e il segnalibro sulle azioni lecite; il Canone del Corista; il conto «n/7» delle Àncore; le Nozioni come icone. Stadi dell'Eclissi, Àncora, Nozione e Vampata non hanno nome a schermo (D-27): nella vista sono codici, non testo.
- **File e funzioni:** `observe.js` (`visibility`, `maskOrdito`, `knownRelations`, `telegraphView`, `observe`, `observePreview`).
- **Verifica:** `test/bots.honesty.test.js` (le politiche leggono solo `observe`); C1 e C13.
- **Rischio:** la vista cresce, e l'interfaccia del Gate 2b la deve leggere tutta. Il contratto `observe` → interfaccia si aggiorna in `docs/gate2/CONTRATTI.md` alla fine del 1b.

### 1b-21 · Eventi per audio, VFX e telemetria

- **Fonte:** D-27; ONE_PAGER (inventario di SFX e VFX); TARGET T3 e C14 (eventi TEL).
- **Che cosa cambia:** nuovi eventi `FRAGMENT_FOUND`, `FRAGMENT_DECISION`, `ECLIPSE_ANNOUNCED`, `ERASE_ANNOUNCED`, `INDUGIO_LUCCHETTO`, `REGISTRO_RIGA`, `REGISTRO_SCIVOLA`, `CANONE`, `RETRY_POINT`, `ATTEMPT_LOST`; `ECLIPSE_STAGE` con `stage: 'ombra' | 'totalita'`. Escono `BARRIER`, `BRACE`, `CRACKED`, `REVIVE`, `REGISTRO_NOTE`, `REGISTRO_BURN`, `ECLIPSE_FED` e il motivo `erased` di `TURN_SKIPPED`. `ESCALATION` resta solo per l'accanimento di Corale e Aurora, non più legato a Note o Vampata.
- **File e funzioni:** `events.js`; consumatori in `src/audio/combat_map.js` e `src/render/index.js` (concordato con la fase 2a, come in 1b-01).
- **Verifica:** `test/audio.map.test.js` e `test/render.pure.test.js`: ogni evento del motore ha una voce (anche «nessun suono») nella mappa; nessuna voce per eventi che non esistono più.
- **Rischio:** come 1b-01.

### 1b-22 · Le Cadenze su un unico framework

- **Fonte:** D-21 («le Cadenze stanno su un unico framework, ciascuna ≤ 4 s»; nel budget del pacchetto «mosse speciali» il framework vale 2 giorni); NARRATIVA §5.8 (una Cadenza per eroe; il Controcanto riusa l'animazione di quella di NOVE); TARGET A5 (ducking per la durata della mossa); `beats.json` (la Cadenza s'insegna in II.07).
- **Che cosa cambia:**
  - Le tre Cadenze (Passo Avanti, Adesso, Cento per Cento) diventano voci di una sola tabella nei dati, con gli stessi campi: eroe, barra (`RULES.cadenza`), effetto, durata a schermo in millisecondi (al massimo 4.000) e tappe della sequenza (avvio, colpo, chiusura), a cui audio e renderer si agganciano. Oggi ogni Cadenza è un'abilità con `cadenza: true` e campi suoi (`forcedBreak`, `applyCracked`, `selfBrace`, `rimandoPower`, `heatAs`, `setHeat`).
  - Il motore risolve le tre Cadenze con la stessa funzione: le differenze stanno nei dati. Escono i campi che le voci 1b-12 e 1b-13 tolgono dal kit (Incrinato, Saldo, `rimando`).
  - L'evento `CADENZA` porta durata e tappe: il ducking di A5 e i VFX le leggono dall'evento, non da costanti proprie.
  - Il Controcanto (1b-11) dichiara la sequenza che riusa, quella della Cadenza di NOVE.
- **File e funzioni:** `src/data/combat/abilities.js` (o un file nuovo `cadenze.js`), `heroes.js` (il campo `cadenza` punta alla tabella), `rules.js` (`RULES.cadenza`); `actions.js` (`getLegalActions`, risoluzione unica); `events.js` (`CADENZA` con `durataMs` e `tappe`); consumatori in `src/audio/combat_map.js` e `src/render/fx.js`, concordati con la fase 2a come in 1b-01.
- **Verifica:** `test/cadenze.test.js` (nuovo): tre Cadenze, una per eroe, tutte dalla stessa tabella; ogni `durataMs` ≤ 4.000; l'evento porta durata e tappe; una Cadenza non è una riga del Registro (1b-16). `test/audio.map.test.js`: il ducking usa la durata dell'evento. SIM: C7 e C11, dove le Cadenze entrano nel danno e nell'Infranto.
- **Rischio:** il resto del budget di D-21 sta fuori da questo gate: i VFX delle Cadenze (1,5 giorni) fra i VFX della fase 2a e del Gate 3, il ducking (A5) e la misura P5 (0,5) con l'audio e il prototipo del Gate 2 (one-pager, «Piano»). Se una sequenza a schermo supera 4 s, si accorcia la sequenza, non la regola.

## 3. Simulatore e misure

Le misure delle revisioni 4 e 5 sostituiscono quelle della revisione 3 in `sim/run.js` (`bossChecks` e righe del rapporto). Restano gli strumenti di oggi: intervalli di Wilson, mediane con intervallo, blocchi di semi disgiunti (`REPLICA_STRIDE`) e la regola di giudizio `judge` (PASS solido, PASS al limite, FAIL). Volume di partenza: 2.000 battaglie per scenario del boss, 1.000 catene per politica, 4 blocchi di replica sui target a soglia; la curva M2 ha un volume suo (S14).

### S1 · Configurazioni di riferimento e ricetta d'incastono

- **Fonte:** TARGET §0 (configurazioni), C3; brief §3 e registri (configurazione minima allineata a D-23).
- **Che cosa cambia:** `FRAGMENT_SETS` (zero, tipico, sette) lascia il posto alle due configurazioni di TARGET:
  - **minima:** i Frammenti del percorso minimo come li elenca BEATS (oggi F1, F4, F5, F7), niente falò, niente Controcanto;
  - **completa:** tutti e sette, falò completo, Controcanto.
  La politica esperta incastona dal menu secondo una **ricetta scritta in `sim/policies.js` prima del congelamento**: 2 Frammenti nella minima, 3 nella completa; gli altri restano custoditi. **Media, cieca e casuale seguono la stessa ricetta**, tranne la cieca in C4 (7 incastonati).
  - **Stato d'ingresso al boss** (TARGET §0, uno solo per C3, C4, C5, C11, C12, M1, M2, M6, M7, M8, M9): boss isolato; eroi a vita piena, per il ristoro al montacarichi dopo E3 (D-33, provvisoria; §4 punto 12; 1b-19); 2 Tonici; Cadenze e calore di NOVE a zero; nessuna Vampata usata; patto secondo la configurazione. I 2 Tonici sono il caso migliore: né la Brace né il ristoro li ricaricano (1b-17), e chi li spende in E2 o E3 arriva al boss con meno. Per questo C3 giocato in catena (S5) si riporta accanto, con i Tonici che la catena lascia. Si scrive una volta in `sim/scenarios.js` (`bossEntryState`) e tutti gli scenari del boss lo usano; la catena E1 → E4 serve solo a C6 e a C3 in catena, e chiama `ristoro` fra E3 ed E4. Regola di partenza: si incastonano i Frammenti con la sfumatura più utile all'eroe che li riceve, in un ordine fisso scritto nel codice. Le altre configurazioni (zero incastonati per M1, sette per C4, la griglia di M2) sono derivate e dichiarate negli scenari. `CHAIN_FRAGMENT_PLAN` segue `beats.json`: F1 da E1, F2 e F3 prima di E2, F4 e F6 prima di E3, F5 e F7 prima di E4.
- **File e funzioni:** `sim/scenarios.js` (`FRAGMENT_SETS`, `bossParty`, `BOSS_SCENARIOS`, `CHAIN_FRAGMENT_PLAN`); `sim/policies.js` (ricetta); `sim/runner.js` (`runChain`: `ristoro` fra E3 ed E4); la lista dei Frammenti del minimo si legge da `beats.json`, non si copia a mano.
- **Verifica:** un test che confronta la configurazione minima con i Frammenti dei beat obbligatori di `beats.json`; un test che fallisce se uno scenario del boss non parte da `bossEntryState`; un test che, nella catena, confronta lo stato d'ingresso al boss con `bossEntryState` e trova diversi al più i Tonici e i Frammenti bruciati in battaglia prima del boss.
- **Rischio:** se `beats.json` cambia, cambia la configurazione minima e le misure vanno ripetute: è voluto (D-32, una sola fonte).

### S2 · Politiche e congelamento

- **Fonte:** TARGET §0 (politiche, congelamento); C12; M6.
- **Che cosa cambia:**
  - **esperta** (`expertPolicy`): aggiornata a tutte le voci di §2 (Indugio a caselle e lucchetto, Registro a tre righe, Canone del Corista, Eclissi a soglie, comandi senza nome per posizione, Controcanto in una casella, decisione su F1 secondo la ricetta);
  - **media** (nuova, `averagePolicy`): orizzonte di una mossa, legge solo le prime 3 caselle dell'Ordito, non incastona mai a caso (segue la ricetta). È la politica di C12 dalla revisione 4;
  - **esperta imperfetta** (`imperfect`, già nel simulatore: l'esperta con una mossa casuale su cinque, ε = 0,2): era la politica di C12 prima della revisione 4. Resta, segue la stessa ricetta e si congela con le altre, perché la riga di C12 in TARGET §9.2 è una «misura cambiata» senza firma: finché la firma manca, C12 si misura con tutte e due le politiche sugli stessi semi (S11);
  - **cieca** (`greedyPolicy`): ignora Ordito, Infranto e segnalibri; attacca e cura;
  - **casuale** (`randomPolicy`): fra le azioni lecite;
  - **rinvio** (opzione dell'esperta): custodisce tutto e incastona in battaglia sotto il 30 % di vita (M6);
  - **risposte limitate** per M8 (opzioni dell'esperta e del simulatore): «solo Àncore» (nessuna Vampata, niente patto), «solo Vampata» (Àncore ignorate dalla vista per la durata della misura, niente patto), «solo Controcanto» (Àncore ignorate, nessuna Vampata). Chiama resta sempre.
  - **Congelamento:** finite le politiche, e **prima di toccare qualunque numero del boss**, si aggiunge al registro di TARGET (§9) la riga «congelamento politiche» con lo sha256 di `sim/policies.js` e l'hash del commit. Il simulatore stampa lo sha256 corrente in testa al rapporto e segnala se differisce dall'ultima riga del registro. Dopo, ogni modifica alle politiche vuole una riga nuova con la motivazione, e tutte le misure SIM si ripetono.
- **File e funzioni:** `sim/policies.js` (`POLICIES`, `expertPolicy` con l'opzione `eps`, nuova `averagePolicy`, `greedyPolicy`, `randomPolicy`); `sim/run.js` (sha256 nel rapporto, con `node:crypto`).
- **Verifica:** `test/bots.honesty.test.js` per ogni politica; un test che fallisce se lo sha256 di `sim/policies.js` non compare nel registro di TARGET dopo la data di congelamento.
- **Rischio:** il più serio del 1b: tarare le politiche invece del gioco. La riga nel registro rende visibile ogni ritocco.

### S3 · C1 riscritto: l'Ordito non mente

- **Fonte:** C1 (a)–(e), desi-9; D-12.
- **Che cosa cambia:** l'oracolo, a ogni input di ogni battaglia: (a) con un'azione sotto il cursore, l'anteprima coincide con l'ordine eseguito fino all'input successivo; (b) ogni azione nemica che sposta l'ordine (Rintocco finale, scivolamento del Registro, icone di stadio, annuncio della cancellazione) è visibile appena entra nelle 8 caselle; (c) i turni saltati (Infranto, attesa della decisione su F1 esclusa perché non è un turno) occupano la loro casella; (d) i Frammenti non toccano la velocità; (e) Confutazione e Canone sono immediati e senza casella, e l'anteprima della mossa che le provoca mostra già il loro effetto sull'ordine.
- **File e funzioni:** `test/timeline.c1.test.js` → `test/ordito.c1.test.js`; `index.js` (`previewOrdito`); `test/support/harness.js`.
- **Verifica:** 0 discrepanze su 10.000 battaglie seedate, su tutti e quattro gli incontri, con politiche casuale ed esperta.
- **Rischio:** l'anteprima sotto Eclissi deve confrontare ciò che si vede (sagome), non lo stato pieno: l'oracolo confronta le posizioni e i lati delle caselle, e l'identità solo dove la casella è leggibile.

### S4 · C2: determinismo

- **Fonte:** C2, D-12, D-20 (cancellazione senza caso).
- **Che cosa cambia:** il PRNG resta solo in `damage.js`; ordine dei turni, soglie, stadi, cancellazione, Registro e Canone non lo usano.
- **File e funzioni:** `test/determinism.c2.test.js` esteso alle voci nuove; controllo statico che `rng` sia importato solo da `damage.js`.
- **Verifica:** stesso seme e stessi input ⇒ stessa partita, su 1.000 battaglie per incontro; nessun import di `rng.js` fuori da `damage.js` e `state.js`.
- **Rischio:** basso.

### S5 · C3: boss, politica esperta, due configurazioni

- **Fonte:** C3 (rev. 4).
- **Che cosa cambia:** due scenari primari (minima, completa), esperta congelata con la ricetta, dallo **stato d'ingresso** di S1; vince ≥ 97 % con margine di vita mediano nelle vittorie 15–35 %, in ciascuna. Il margine è la vita residua del party sulla vita massima, nelle sole vittorie. Accanto, senza soglia: la configurazione minima a k = 0 (nessun incastono) e C3 giocato nella catena di C6, dallo stato che E3 lascia dopo il ristoro del montacarichi (D-33: vita piena, i Tonici rimasti). Il rapporto controlla anche la **coerenza delle soglie** di TARGET §0 sulle misure, con due righe: C3 completa − M1 ≤ 3 × 6 punti (M7), e il conto di M2 (a) a k = 7 (S14). Se un conto non torna, lo scrive in BILANCIAMENTO senza cambiare i target.
- **File e funzioni:** `sim/scenarios.js` (`bossEntryState`), `sim/run.js` (`bossChecks`, riga di coerenza).
- **Verifica:** SIM, con replica sui blocchi di semi. Se la soglia passa a 95 % (riserva chiesta al cliente, REVISIONE_CLIENTE §2), la riga del registro di TARGET si scrive prima del congelamento.
- **Rischio:** ≥ 97 % e margine ≤ 35 % insieme sono stretti: la leva è la vita dei due boss di fase, poi i danni di Malakor.

### S6 · C4: politica cieca con sette incastonati

- **Fonte:** C4 (rev. 4).
- **Che cosa cambia:** un solo scenario primario: cieca, sette Frammenti incastonati dal menu (assegnazione fissa scritta negli scenari), patto presente, stato d'ingresso di S1. Perde ≥ 70 %.
- **Verifica:** SIM con replica.
- **Rischio:** senza Àncore e senza Vampata la cieca dipende dal Controcanto senza costo (1b-11): se vince troppo, la prima leva è la potenza del Controcanto.

### S7 · C5: politica casuale

- **Fonte:** C5 (rev. 4).
- **Che cosa cambia:** configurazione completa con la ricetta, stato d'ingresso di S1; vince ≤ 5 %.
- **Verifica:** SIM con replica.
- **Rischio:** basso.

### S8 · C6: scala della difficoltà

- **Fonte:** C6 (rev. 4), desi-7.
- **Che cosa cambia:** politica cieca, configurazione minima, nella catena E1 → E4 (ogni incontro parte dallo stato lasciato dal precedente, con il recupero fra gli scontri, la Brace prima di E3 e il ristoro al montacarichi prima del boss, D-33). Vittorie per incontro, sui tentativi che lo raggiungono: E1 ≥ 95 %, E2 60–80 %, E3 25–40 %, boss ≤ 30 %. Si riporta anche la misura con ogni incontro a vita piena, per separare l'effetto della catena.
- **File e funzioni:** `sim/runner.js` (`runChain` con statistiche per incontro); `sim/run.js`.
- **Verifica:** SIM con replica.
- **Rischio:** la banda di E3 (25–40 %) è stretta e dipende dalla punizione del Canone sulla cieca e, ora, dall'oscuramento delle Sordine anche in E3 (1b-07). Leve: vita del Corista e degli accoliti.

### S9 · C7: valore dell'Infranto, su durata e danno

- **Fonte:** C7 (rev. 4); FAIL della rev. 3 (−23,3 %).
- **Che cosa cambia:** in E2 ed E3, **configurazione minima** (con la ricetta), esperta contro esperta che non cerca l'Infranto (`noInfranto`): durata −25/−40 % **e** danno subito −30/−50 %. Il runner somma il danno subito dagli eroi (eventi `DAMAGE` con bersaglio eroe).
- **File e funzioni:** `sim/runner.js` (danno subito per battaglia); `sim/run.js` (rapporto con `sumRatioCI`).
- **Verifica:** SIM con replica.
- **Rischio:** nella rev. 3 la durata mancava la banda. Leve: `infrantoDamageMult`, turni d'Infranto, Risonanza dei nemici di E2 ed E3.

### S10 · C11: ablazione delle meccaniche-firma

- **Fonte:** C11 (rev. 4), desi-4.
- **Che cosa cambia:** boss, esperta, configurazione completa. Sei scenari di ablazione: senza postura (`noPosture`), senza manipolazione dell'Ordito (`noOrdito`: niente Indugio né Sprone), senza Fuorigiri (`noFuorigiri`: mai oltre la soglia); e le tre combinazioni con una sola meccanica attiva. Target: senza una qualsiasi, vince ≤ 50 %; con una sola, ≤ 30 %; il calo dovuto alla più forte non supera il doppio del calo dovuto alla più debole. L'uso ≥ 90 % della rev. 3 esce.
- **File e funzioni:** `sim/policies.js` (opzioni di ablazione, rinominate); `sim/scenarios.js`; `sim/run.js` (rapporto dei cali con intervallo).
- **Verifica:** SIM con replica.
- **Rischio:** la terza condizione (rapporto fra i cali) ha intervalli larghi: si giudica con `judge` sull'intervallo del rapporto, e un PASS al limite va ripetuto con più battaglie.

### S11 · C12: proxy di difficoltà con la politica media

- **Fonte:** C12 (rev. 4).
- **Che cosa cambia:** politica media, configurazione minima con la ricetta, stato d'ingresso di S1, primo tentativo: vince il boss nel 45–70 %. **Misura con il testo precedente:** finché il cliente non firma la riga di C12 in TARGET §9.2 («misura cambiata»), accanto si misura l'esperta imperfetta (ε = 0,2, S2) sugli stessi semi, con la stessa configurazione e lo stesso stato d'ingresso. Il rapporto riporta le due vittorie con il loro intervallo e la loro differenza (`diffProportions`); l'esito di C12 è quello della politica media, ed è provvisorio finché la firma manca (D-00).
- **Verifica:** SIM con replica, per tutte e due le politiche.
- **Rischio:** la politica media è nuova: va scritta prima del congelamento, e non si ritocca per far rientrare C12. Se le due politiche danno esiti diversi rispetto alla banda, lo si scrive in BILANCIAMENTO e lo si porta al cliente con la firma di C12; non si sceglie la politica che passa.

### S12 · C13: Ordito e Àncore (INV)

- **Fonte:** C13, D-19.
- **Che cosa cambia:** invarianti, con il testo della revisione 5 di C13: l'Ordito ha sempre 8 caselle; Àncore ≤ 7; **dall'inizio dell'Ombra alla caduta di Malakor l'ottava casella è buia in ogni stato**, anche con la Vampata e nella tregua del Controcanto; in Ombra con *n* Àncore restano leggibili le prime *n* caselle; la Vampata e la tregua rendono leggibili le prime sette; in E2 ed E3, dal primo turno delle Sordine di cristallo, delle caselle 1 e 2 restano leggibili le prime *n*; ogni casella tenuta da un'Àncora porta il codice dell'icona; icone di stadio, segno della cancellazione e tacche sono in `observe` anche sulle sagome.
- **File e funzioni:** `test/invariants.test.js` (o nuovo `test/ordito.c13.test.js`), con fast-check sulle configurazioni.
- **Verifica:** 0 violazioni su 10.000 battaglie e su ogni configurazione di Frammenti.
- **Rischio:** basso.

### S13 · M1: custodire è sostenibile

- **Fonte:** M1 (rev. 4).
- **Che cosa cambia:** esperta, configurazione completa, nessun Frammento incastonato dal menu, stato d'ingresso di S1: vince il boss nel **79–85 %** (revisione 5: il minimo viene dalla coerenza delle soglie di TARGET §0).
- **Verifica:** SIM con replica; la riga di coerenza di S5 usa questo valore.
- **Rischio:** la banda è larga 6 punti. Con p ≈ 0,82 e 2.000 battaglie l'intervallo di Wilson al 95 % è di circa ±1,7 punti (80,3–83,6 %), cioè largo circa 3,4: la metà della banda, non quanto la banda. Il giudizio è `judge` sull'intervallo: un PASS solido vuole un valore misurato fra circa 80,8 e 83,4 %; più vicino a 79 o a 85 l'esito è «al limite» e si ripete con più battaglie (a 8.000 l'intervallo scende a circa ±0,8 punti). Il rischio statistico è quindi piccolo; quello vero è di bilanciamento, cioè tenere M1 dentro 6 punti mentre C3 chiede ≥ 97 % (coerenza delle soglie, TARGET §0). Leve: l'intervallo della cancellazione e la vita della Fase 2.

### S14 · M2: la curva per k = 0…7

- **Fonte:** M2 (rev. 4), desi-1.
- **Che cosa cambia:** esperta, configurazione completa; per ogni k, la vittoria è la media su **tutti** gli insiemi di k Frammenti incastonati dal menu (128 insiemi in tutto), con un'assegnazione fissa Frammento → eroe scritta negli scenari. Si riportano per ogni k vittorie, durata della Fase 1 e quota di sconfitte in Fase 2. Condizioni: (a) fra il punto più alto e il più basso della curva al massimo 12 punti; (b) a k = 7 la Fase 1 dura il 15–30 % in meno che a k = 0; (c) la quota di sconfitte in Fase 2 non cala al crescere di k (pendenza della regressione non negativa entro l'intervallo).
  - **Misura con il testo precedente.** Finché il cliente non firma la riga di M2 in TARGET §9.2 (la condizione (b) allenta), il rapporto riporta accanto a (b) anche la condizione come era scritta prima: la **durata totale del boss** (Fase 1 più Fase 2, nei tentativi vinti) a k = 7 contro k = 0, con la banda −15/−25 %, sugli stessi semi. L'esito di (b) è quello nuovo, provvisorio finché la firma manca (D-00).
  - **Controllo di coerenza a k = 7** (TARGET §0). A k = 0 e a k = 7 la curva ha un solo insieme: k = 0 è la misura di M1 (S13); l'insieme di k = 7 contiene la ricetta di C3 (S5) più gli altri quattro Frammenti incastonati. La condizione (a) vuole k = 7 ≤ M1 + 12; C3 vuole la ricetta ≥ 97 %. Il rapporto stampa quanto tolgono i quattro Frammenti fuori ricetta (C3 completa meno k = 7) accanto al minimo che i due target insieme chiedono, 97 − (M1 + 12): 6 punti con M1 = 79, zero con M1 = 85 (4 e −2 con la riserva di C3 a 95 %). In taratura il controllo si fa sulla griglia ridotta, che contiene sempre k = 0 e k = 7. Se non torna, lo si scrive in BILANCIAMENTO e le leve sono ciò che colpisce chi ha incastonato tutto in Fase 2 (il peso delle Àncore, il criterio e l'intervallo della cancellazione, 1b-09) e le sfumature dei Frammenti entro il tetto di M7 (1b-15); mai la ricetta né le politiche.
- **File e funzioni:** `sim/scenarios.js` (griglia generata); `sim/run.js` (curva, tre condizioni, durata totale del boss per la (b) precedente, riga di coerenza a k = 7); volume: 400 battaglie per insieme (51.200 in tutto), con i worker già presenti.
- **Verifica:** SIM; la curva si scrive anche come tabella in BILANCIAMENTO, con la durata della Fase 1 e la durata totale del boss per ogni k.
- **Rischio:** tempo di calcolo. **In taratura** si usa una griglia ridotta (gli 8 insiemi «primi k Frammenti» più 24 insiemi estratti con un seme fisso, 200 battaglie ciascuno); la griglia completa a 400 battaglie per insieme si lancia **solo per la misura finale** (§8).

### S15 · M6: la strategia del rinvio non domina

- **Fonte:** M6, D-18.
- **Che cosa cambia:** politica di rinvio (custodisce tutto, incastona in battaglia sotto il 30 % di vita, una Vampata per eroe) contro la migliore politica a k fisso della curva M2: non la supera di oltre 5 punti.
- **Verifica:** SIM; il confronto usa la differenza di proporzioni con intervallo (`diffProportions`).
- **Rischio:** se il rinvio domina, la leva è `vampata.cura` (1b-05).

### S16 · M7: ogni Frammento pesa

- **Fonte:** M7, D-18, desi-12.
- **Che cosa cambia:** per ciascun Frammento, l'effetto di incastonarlo invece di custodirlo, a parità del resto: media degli effetti marginali sulle 64 coppie della griglia di M2 (insiemi senza il Frammento contro gli stessi con il Frammento). Target: |differenza| ≤ 6 punti per ogni Frammento. Si riporta anche il confronto diretto sulla configurazione completa con la ricetta.
- **Verifica:** SIM, dai dati di S14.
- **Rischio:** come in 1b-15: si tara la sfumatura dell'incastono, non la Nozione.

### S17 · M8: le tre risposte all'Eclissi

- **Fonte:** M8, D-20.
- **Che cosa cambia:** configurazione completa con la ricetta (3 incastonati, quindi 4 Àncore e al più 3 Vampate, una per eroe), stato d'ingresso di S1. Tre scenari con una sola risposta disponibile in Fase 2 (S2: solo Àncore, solo Vampata, solo Controcanto). Vittorie della Fase 2 sui tentativi che la raggiungono, partendo dallo stato reale di fine Fase 1 della stessa partita, dopo il rialzo al cambio di fase (1b-18): 70–90 % per ciascuna.
- **Verifica:** SIM con replica; si riporta anche quanti tentativi arrivano alla Fase 2.
- **Rischio:** le tre risposte si tarano con leve diverse (numero di Àncore, `vampata.cura`, potenza del Controcanto); il rischio è inseguirle a vicenda. Ordine di taratura in §5.

### S18 · M9: il percorso minimo regge

- **Fonte:** M9, D-20.
- **Che cosa cambia:** configurazione minima con zero Àncore (tutti i Frammenti del minimo incastonati dal menu, quindi niente Vampata e niente patto): l'esperta vince la Fase 2 almeno nel 50 %, sui tentativi che la raggiungono. Restano Chiama e il kit. Chi arriva con i Frammenti custoditi e li brucia in battaglia ha anche la Vampata (NARRATIVA §6.5): è il caso di M8 «solo Vampata», non di M9.
- **Verifica:** SIM con replica.
- **Rischio:** è il caso peggiore della cancellazione (chi ha più incastoni perde il volto per primo). Leva: l'intervallo di ripetizione della cancellazione.

### S19 · Rapporto e documenti

- **Fonte:** TARGET («Quale revisione si misura dove», regola dei cambiamenti); D-32.
- **Che cosa cambia:** `BILANCIAMENTO.md` passa alla revisione 4, con una sezione per misura, lo sha256 delle politiche, i semi, le leve usate e il loro valore; i risultati della revisione 3 restano in un'appendice, con i loro FAIL. **Righe senza firma:** per ogni riga di TARGET §9 che allenta o cambia la misura e che il cliente non ha ancora firmato, il rapporto scrive l'esito come provvisorio (D-00) e, se cambia la quantità, riporta accanto la misura con il testo precedente sugli stessi semi. Al Gate 1b sono C12 (S11) e M2 (b) (S14); per la riserva di C3 a 95 %, se non è firmata prima del congelamento, vale ≥ 97 %. `COMBAT_SPEC.md` si aggiorna voce per voce (Ordito, kit, Registro, Eclissi, Controcanto, Vampata, eventi); la sua §12 «aggiunte da confermare» si svuota delle voci decise qui.
- **Verifica:** ogni target della colonna «1b» di TARGET ha una riga nel rapporto con esito; C12 e M2 (b) hanno anche la riga con il testo precedente finché la firma manca.
- **Rischio:** basso.

## 4. Punti che il piano fissa

I documenti di progetto non li decidono; il motore deve. Il piano adotta questi valori e li segnala alla narrativa e alla produzione.

1. **Chi decide su F1 alla caduta:** l'eroe la cui azione ha causato l'Infranto; «Incastona» è la sua Vampata (1b-04).
2. **Che cosa fa il Canone del Corista** («la seconda gli torna indietro»): reazione immediata senza casella, che dimezza l'effetto e ferisce chi ripete, come la Confutazione; **la chiave è la stessa del Registro** (eroe, abilità, bersaglio), così E3 insegna la regola che il boss applica (1b-16).
3. **L'incastono in battaglia non è una riga del Registro**, come le altre azioni che non spendono un turno (1b-16).
4. **Dopo il Controcanto** lo stadio sciolto torna al secondo turno di Malakor, annunciato sull'Ordito (1b-11).
5. **Le Sordine di cristallo oscurano in E2 e in E3,** con la stessa regola (caselle 1 e 2 dal loro primo turno, leggibili le prime *n*): stesso nemico, stessa regola (1b-02, 1b-07; D-19, provvisoria).
6. **Il Controcanto non costa Cadenza** e non cambia la postura di Kaelen (1b-11).
7. **L'Indugio si misura in caselle**, non in tempo (1b-13).
8. **La Vampata non cambia il calore di NOVE** (1b-05).
9. **Il tetto della Vampata** è per scontro, quindi per tutto il boss (1b-05, D-08).
10. **Nell'Eclissi le debolezze restano visibili:** la tabella di NARRATIVA §6.5 non le elenca fra ciò che si toglie (1b-08). Oggi il motore le nasconde dal secondo stadio.
11. **Il Controcanto richiede i tre eroi in vita**, perché la sua casella contiene un'azione di ciascuno (1b-11).
12. **Ristoro prima del boss, al montacarichi (D-33, provvisoria):** in II.08, dopo E3 e prima dell'Atto III, i tre eroi tornano a vita piena; i Tonici non si ricaricano (1b-17); Cadenze e calore di NOVE si azzerano comunque a ogni scontro. Rende vero lo stato d'ingresso di TARGET §0 e toglie dalle misure del boss la vita persa in E3; la catena lo applica fra E3 ed E4 (1b-19, S1). Nella storia è un'immagine senza parole nuove (NARRATIVA §8.2, II.08). Il piano l'aveva fissato come punto da segnalare alla narrativa; ora è una decisione registrata, provvisoria come le altre (D-00), e va alla firma del cliente.
13. **Rialzo al cambio di fase:** in III.05 gli eroi a terra si rialzano con un quinto della vita (valore di partenza 0,2, leva dichiarata), come la narrativa ha scritto in §8.4; il punto di ripresa della Fase 2 si scrive dopo il rialzo (1b-18).
14. **Regola unica dell'ottava casella:** buia dall'Ombra alla caduta di Malakor, in ogni stato, Vampata e tregua comprese (1b-06, C13).
15. **La scelta su un Frammento si fa solo al ritrovamento:** in battaglia per F1, fuori dalla battaglia per F2–F7 con i tre nomi; dopo, un Frammento custodito si brucia solo in battaglia (1b-04, D-18).

## 5. Ordine di lavoro

Ogni passo chiude con `npm test` verde; le misure SIM si lanciano solo dal passo 7.

1. **Rinomine e mappa degli incontri** (1b-01, 1b-02, la parte di 1b-21 sui nomi). Nessun cambio di comportamento; misure della rev. 3 identiche. Concordato con la fase 2a per audio e renderer.
2. **Kit e dati** (1b-12, 1b-13, 1b-14, 1b-15, 1b-17, 1b-22), con `test/kit.test.js`, `test/nozioni.test.js` e `test/cadenze.test.js`; il ristoro di 1b-19.
3. **Ordito e Àncore** (1b-06, 1b-07), con C13 (S12).
4. **Regola anti-ripetizione** (1b-16), con l'estensione dell'oracolo di C1 alla condizione (e).
5. **E1, F1 e ripresa** (1b-03, 1b-04, 1b-18).
6. **Vampata, Eclissi, chiamata, Controcanto** (1b-05, 1b-08, 1b-09, 1b-10, 1b-11), poi la vista completa (1b-20) e gli eventi (1b-21).
7. **Invarianti** C1, C2, C13 a 10.000 battaglie (S3, S4, S12). Da qui il motore non cambia regole senza rifare questo passo.
8. **Simulatore:** configurazioni e ricetta (S1), politiche (S2), poi **congelamento** con la riga nel registro di TARGET.

Il codice dei passi 7 e 8 (oracolo, invarianti, configurazioni, politiche, righe del rapporto) si scrive in parallelo ai passi 1–6, sul filone C; sul motore finito si lancia, si corregge e si congela (§8, «Calendario»). Dal passo 9 il lavoro è in fila.
9. **Taratura, in quest'ordine:** incontri normali (C6, C7: vita e Risonanza dei nemici di E1–E3, recupero fra gli scontri); boss Fase 1 (C3, C12: vita e danni, finestra del Registro mai); boss Fase 2 (M8 per le tre risposte, poi M9, M1); curva e Frammenti (M2, M6, M7: sfumature e `vampata.cura`), con i due controlli di coerenza di TARGET §0 (S5, S14); infine C4, C5, C11 come controllo. Ogni leva toccata si annota con il valore e la misura che l'ha mossa.
10. **Rapporto e documenti** (S19): BILANCIAMENTO rev. 4 e COMBAT_SPEC.

## 6. Rischi principali

| Rischio | Effetto | Contromisura |
|---|---|---|
| Tarare le politiche invece del gioco | Misure che passano per costruzione | Congelamento con sha256 e commit nel registro di TARGET prima di ogni numero del boss (S2) |
| Le tre risposte all'Eclissi si inseguono | M8 non converge | Una leva per risposta, ordine fisso di taratura (§5, passo 9) |
| Rinomina e nuovi eventi rompono audio e renderer della fase 2a | Regressioni fuori dal motore | Un commit concordato, test di audio e render nello stesso commit (1b-01, 1b-21) |
| Lyra senza barriere, niente Scintilla, due Tonici in tutto | Il party regge meno; C3 al 97 % difficile | Cura di Lyra come leva dichiarata; negli incontri normali anche il recupero fra gli scontri (1b-19) |
| Controcanto senza costo | Accorcia la Fase 1 e aiuta la cieca (C4) | Potenza dei colpi, poi un costo in Cadenza (1b-11) |
| Tempo di calcolo della griglia M2 | Misure lente durante la taratura | Volume ridotto in taratura, pieno nella misura finale (S14) |
| I margini di tempo del beat sheet: pochi secondi sul tetto di 25:00 con un tentativo in più, ai centri delle bande; lo scenario prudente di `beats.py` lo supera (blocco generato del one-pager) | Una Fase 2 più lunga in turni, o un rialzo che allunga il boss, fa sforare T1 | La durata del boss in turni si riporta accanto a C9; la Fase 2 resta al centro della banda di C9 (2:45); ogni leva che allunga il boss si annota e si rifà `beats.py`; la regola di D-10 decide al Gate 2b |
| Stato d'ingresso al boss diverso da quello giocato | C3 e M1 passano in laboratorio ma non in partita | Ristoro al montacarichi (D-33, §4 punto 12), che il gioco e la catena applicano davvero; restano diversi i Tonici, e C3 in catena li riporta (S5) |

## 7. Fuori dal Gate 1b

- Interfaccia di battaglia, etichette di una riga alla prima comparsa, aiuti senza testo del tutorial, opzione d'accessibilità con le icone al posto di «———»: Gate 2b, sulla vista definita in 1b-20.
- Salvataggio v2, punto `riprova` su disco, «minuti di NOVE» (`minutiNove`), T6: Gate 2b (PERSISTENZA §8).
- Durate umane (C8, C9, C10), comprensione (C14), difficoltà percepita (C15): Gate 2 e Gate 5.

## 8. Stime

Stime in giorni-persona di una persona che conosce il motore, per ogni voce, scritte prima di cominciare. Servono a dare una data al Gate 1b nel piano del one-pager (`../gate0/ONE_PAGER.md`, «Piano»); a fine Gate si confrontano con il consuntivo e si ricalibrano le stime dei gate successivi.

| Voce | Giorni | Voce | Giorni |
|---|---|---|---|
| 1b-01 rinomine | 1 | 1b-12 kit di Kaelen | 0,5 |
| 1b-02 quattro incontri | 0,5 | 1b-13 kit di Lyra | 1 |
| 1b-03 E1 in quattro tempi | 1 | 1b-14 kit di NOVE | 0,5 |
| 1b-04 F1 dentro E1 | 0,5 | 1b-15 Nozioni e sfumature | 1 |
| 1b-05 Vampata | 0,5 | 1b-16 Registro e Corista | 1,5 |
| 1b-06 Ordito a otto caselle | 0,5 | 1b-17 oggetti | 0,25 |
| 1b-07 Ordito oscurato in E2 ed E3 | 0,5 | 1b-18 riprova e rialzo | 0,75 |
| 1b-08 Eclissi a soglie | 1,5 | 1b-19 recupero (leva); il ristoro di D-33 è in S1 | 0 |
| 1b-09 eroe cancellato | 1 | 1b-20 vista `observe` | 1 |
| 1b-10 Chiamare | 0,5 | 1b-21 eventi | 0,5 |
| 1b-11 Controcanto | 1,5 | 1b-22 framework delle Cadenze (D-21) | 2 |
| | | **Motore, totale** | **18** |

| Simulatore | Giorni |
|---|---|
| S1 configurazioni, ricetta, stato d'ingresso, ristoro nella catena (D-33) | 0,75 |
| S2 politiche (media nuova, imperfetta tenuta per C12) e congelamento | 2 |
| S3 oracolo di C1 riscritto | 1 |
| S4 determinismo | 0,25 |
| S5–S18 misure e righe del rapporto, con le misure con il testo precedente (C12, M2 b) e i due controlli di coerenza | 2,25 |
| S12 invarianti di C13 | 0,5 |
| Invarianti a 10.000 battaglie sul motore finito, correzioni e congelamento (§5, passi 7 e 8) | 1 |
| Taratura (§5, passo 9), con la griglia ridotta di M2 | 4–6 |
| S19 rapporto e documenti | 1 |
| **Simulatore, totale** | **12,75–14,75 (centro 13,75)** |

**Totale del Gate 1b: circa 32 giorni-persona** (31,75 al centro; da 30,75 a 32,75 con la taratura a 4–6 giorni). La parte incerta è la taratura: se M8 non converge in sei giorni, la decisione passa al cliente con i numeri (quale risposta all'Eclissi indebolire), non si allunga la taratura in silenzio.

**Calendario** (giorni lavorativi dal 2026-12-07, esclusi i giorni dal 24 dicembre al 1º gennaio, come nel one-pager). Il filone A fa la verifica del Gate 1 (2 giorni) e poi il motore (18), dal 2026-12-09 al 2027-01-12. Intanto il filone C scrive il codice del simulatore che non aspetta il motore finito: S1–S4, S12 e il codice delle misure S5–S18, circa 7 giorni (§5, nota dopo il passo 8). Da lì la catena è in fila: invarianti a 10.000 battaglie, correzioni e congelamento sul motore finito (1 giorno, la riga apposita della tabella), taratura (4–6), rapporto (1). Il Gate 1b chiude quindi il **2027-01-21** al centro della stima (taratura di 5 giorni), con una forchetta dal 2027-01-20 (taratura di 4) al 2027-01-22 (taratura di 6). La data scritta prima, 2027-01-15, reggeva solo con la taratura al minimo, senza il giorno di invarianti e congelamento e senza il framework delle Cadenze. Oltre il 22 gennaio non si va in silenzio: se M8 non converge in sei giorni, decide il cliente.
