# Gate 1 — Esito della verifica avversariale
> Generato dai verdetti dei verificatori indipendenti (due lenti, due giri). Il codice verificato è quello del commit 414fd38 più la spec corretta nel commit che aggiunge questo file. Le prove dei verificatori (script di mutazione, varianti dei bot) stavano in una cartella temporanea fuori dal repository e non sono conservate: qui restano i fatti, i nomi dei mutanti e i numeri.
## 1. Giri
| Giro | Problemi seri | Minori | Esito |
|---|---|---|---|
| 1 | 2 | 12 | correzione: handicap non dichiarati del bot «ignora Timeline e Break» (C4); C3 dipendente dal seme |
| 2 | 0 | 14 | **pass** su entrambe le lenti |

Correzione del giro 1, in breve: il Controcanto è passato a colpi 0,8/0,7/0,7 e al più 2 usi per scontro (modifica di regola, COMBAT_SPEC §5.6 e §12.6, «da confermare»); il giudizio dei target è a tre stati (PASS / FAIL / «al limite») su 4 blocchi di semi disgiunti; nuovo `test/balance.robust.test.js`.

## 2. Stato rispetto a TARGET rev. 3 (seme 20261204, 2000 battaglie, 5 blocchi)

Il rapporto completo e rigenerabile è `docs/gate1/BILANCIAMENTO.md` (`npm run sim`). Due target restano **FAIL** e sono dichiarati tali, non nascosti:

- **C3+V, margine HP mediano 59,0 % [57,6; 60,3]** contro 20–40 %: la Vampata è un ripristino completo, quindi chi la usa d'emergenza finisce con più vita per costruzione. Le vittorie con Vampata restano in banda (90,0 %).
- **C7, valore del Break −23,3 % [−24,1; −22,6]** contro −25…−40 %: la politica di confronto «non cerca l'Infranto» ma lo ottiene lo stesso (2,8 Infranti per scontro contro 3,4), perché ogni colpo di Kaelen in Frattura incrina. Stabile su più semi e su sei varianti di numeri.

TARGET rev. 4 (revisione del Gate 0) ridefinisce C3, C4, C6, C7, C11 e C12; il Gate 1b rimisura tutto contro rev. 4. Questi esiti restano registrati contro rev. 3.

## 3. Problemi minori aperti dopo il giro 2 (in carico al Gate 1b)

### Lente: Riproducibilità e onestà dei bot (GATE 1, Solaris Fracta), round 2

**1. C4 regge solo se Kaelen non cambia postura, e il rapporto non misura questa lettura come fa per Vampata e Frammenti**

L'handicap «non cambia postura per scelta» è dichiarato (COMBAT_SPEC §13, BILANCIAMENTO §1.2) e rispetta alla lettera il «(solo attacco/cura)» di TARGET C4, quindi non viola la regola d'onestà. Però l'esito di C4 dipende da questo handicap più che da Vampata e insieme di Frammenti, per i quali il costruttore ha aggiunto le righe C4+V e C4/7.

La variante provata è la greedy del repo con una sola differenza: al primo turno Kaelen passa in Frattura e non torna più indietro. Nessuna Timeline, nessun supporto, nessun piano per l'Infranto. Risultati, tipico, senza Vampata:
- seme 20261204, 2000 battaglie: 44,9 % [42,7; 47,0] di vittorie, quindi 55,1 % di sconfitte, sotto la soglia del 70 %;
- con la Vampata d'emergenza: 39,4 % di vittorie;
- seme 31337, 1000 battaglie: 44,1 % e 42,8 %.

Perché pesa tanto: in Egida Kaelen ha un solo attacco, Colpo, e il Registro punisce la ripetizione (3,0 punizioni per battaglia). In 300 battaglie Kaelen usa Colpo in Egida 1500 volte. In Frattura alterna Spaccata e Colpo e non subisce punizioni. La greedy del repo finisce comunque in Frattura nel 60 % delle decisioni di Kaelen, perché il Controcanto ce lo porta. L'handicap quindi pesa soprattutto nella prima parte della Fase 1.

Le altre varianti «solo attacco/cura» oneste fanno passare C4:
- cura sotto il 50 %: 76,3 % di sconfitte;
- cura sotto il 25 %: 95,0 %;
- Controcanto appena pronto: 87,6 %; con la Vampata 75,9 %; con 7 incastonati 77,5 %;
- le mie varianti rigorose del round 1, rifatte con le regole nuove: 98,8 %, 94,5 % e 77,1 % con la Vampata.

Suggerimento: una riga informativa «C4 con cambio di postura», oppure una frase in §1.2 che quantifichi la dipendenza.

**2. Il contesto dei bot contiene un'anteprima (ctx.preview / observePreview) che rivela campi nascosti; nessuna politica la usa**

La spec la chiama «anteprima mascherata», ma l'anteprima di un'azione mostra se il bersaglio va in Infranto (lo spostamento sulla Timeline). Così rivela debolezze non ancora scoperte e la Risonanza nascosta in Ombra.

Esempio: E2 senza la Nozione di F1, Sordina e1 con Risonanza 1 e known.weak = []. L'anteprima di Brina (Ghiaccio) su e1 la spinge indietro, quella di Raggio no: la debolezza al Ghiaccio si legge prima di qualunque colpo di Ghiaccio. In Ombra (stadio 2) la vista ha shield = null ma il motore ha 2, e l'anteprima di Colpo mostra lo stesso l'esito.

Su stati gemelli che differiscono solo nei campi nascosti, 409 punti di decisione su 12.704 hanno almeno un'anteprima diversa. La vista e le decisioni delle politiche invece non cambiano mai (0/12.704 sia cambiando il PRNG sia cambiando i campi nascosti). sim/policies.js non chiama mai ctx.preview, quindi i numeri del rapporto non sono toccati.

Il test sugli stati gemelli in test/bots.honesty.test.js confronta vista e decisione ma non le anteprime. Una politica futura che usasse ctx.preview barerebbe senza che i test se ne accorgano. Per il giocatore umano è anche una fuga lato gioco: l'hover svaluta la Nozione di F1 e il nascondimento dell'Ombra.

### Lente: Forza dei test e correttezza della Timeline (round 2), più la riverifica dei due problemi «major» del round 1 sull'onestà dei bot e sulla dipendenza dal seme

**3. Mutanti sopravvissuti: il rango dello Sfiato non è vincolato da nessun test (vent_rank_rapid)**

La spec (§5, tabella: «Sfiato | standard») vuole lo Sfiato a rango standard. Ho portato n_vent a rango 'rapid' e tutta la suite resta verde. Il comportamento cambia in modo visibile: dopo lo Sfiato NOVE riprende a +222 invece che a +333 (2×111 contro 3×111), e lo Sfiato forzato è frequentissimo. Il test C1 confronta l'anteprima con il motore, che usano lo stesso codice, quindi un rango sbagliato applicato in modo coerente non viene visto. Il mutante 'Sfiato pesante' muore solo per effetto statistico sul test di robustezza di C3. Era già sopravvissuto al round 1.

**4. Mutanti sopravvissuti: il Registro che dimezza Indugio e Sprone non è testato (delay_no_punish, haste_no_punish, haste_mult_inverted)**

La spec §9.1 dice che una mossa ripetuta ha effetto ×0,5, «ritardi» compresi. Tre mutanti passano tutti i test. Il primo toglie il dimezzamento all'Indugio: il ritardo su Malakor diventa 110 invece di 55. Il secondo toglie il dimezzamento allo Sprone: Kaelen va in testa (at 154) invece di arrivare a metà strada (177). Il terzo calcola male lo Sprone dimezzato: at 182. Tutti e tre cambiano l'ordine dei turni. I primi due erano già sopravvissuti al round 1.

**5. Mutante sopravvissuto: il rimando della Cadenza «Adesso» non si accumula (rimando_overwrite)**

La spec dà +0,003 di potenza «per ogni punto di ritardo inflitto dall'ultima volta, fino a 400». Ho sostituito `state.rimando += amount` con `=`: dopo due Indugi il rimando è 220 invece di 440 e la suite non se ne accorge. Il test delle Cadenze controlla un solo ritardo.

**6. Mutanti sopravvissuti: «Adesso» a parità di istante e con un compagno cancellato (adesso_tie_no_seq, adesso_skips_erased)**

La spec vuole che i due compagni agiscano subito, «nello stesso ordine». Se l'ordinamento di Adesso ignora `seq`, due compagni con lo stesso `at` si scambiano: kaelen,nove diventa nove,kaelen. Se Adesso salta i cancellati, l'ordine dopo la Cadenza diventa kaelen,e1,nove invece di kaelen,nove,e1. Nessun test se ne accorge. Il caso dei cancellati era già sopravvissuto al round 1.

**7. Mutanti sopravvissuti: lo spareggio `seq` della Scintilla e della prima ondata non è vincolato (revive_stale_seq, init_hero_seq_zero, wave_heroes_not_reversed)**

Con questi tre mutanti la suite resta verde ma l'ordine reale cambia. Se il rialzato conserva la `seq` vecchia, a parità di istante col Corista l'ordine kaelen,lyra,e1,nove diventa kaelen,lyra,nove,e1. Con F2 incastonato in NOVE, Kaelen e NOVE partono entrambi a 200: l'originale fa agire prima NOVE, i due mutanti della prima ondata fanno agire prima Kaelen. La spec non fissa questi spareggi, ma l'ordine osservabile cambia senza che nulla lo rilevi.

**8. Mutante sopravvissuto: l'Infranto sopravvive al cambio di fase (phase_keeps_broken), perché gli invarianti a ogni passo non arrivano mai in Fase 2**

Il caso è proprio quello della lente: Infranto sul turno del cambio fase. Ho tolto `unit.broken = false` da changePhase. Malakor entra in Fase 2 con broken=true e shield=4, uno stato che `invariantErrors` del repo rifiuta. Il colpo seguente fa così un ×1,5 indebito. La suite resta verde: il test da 1.500 battaglie guarda gli invarianti solo sullo stato finale, e la proprietà fast-check, che li guarda a ogni passo, non raggiunge mai la Fase 2 (vedi il problema sulla copertura). Lo stesso helper, applicato a ogni passo su 300 battaglie col boss giocate dalle politiche del repo, trova la violazione in 61 battaglie.

**9. Mutanti sopravvissuti nel livello che nasconde (observe): Totalità, telegrafo in Penombra, chiarezza e «Chiama» nell'hover (erased_not_masked, telegraph_visible_masked, clarity_ignored_in_preview, haste_keeps_seq_on_erased)**

Quattro mutanti nel livello che nasconde passano tutti i test:
- erased_not_masked: il cancellato resta visibile nella Timeline (0 → 1 casella), contro la spec §9.2 («sparisce dalla Timeline visibile»).
- telegraph_visible_masked: in Penombra, con la casella di Malakor mascherata, `enemies[0].telegraph` espone «Aurora». È una fuga d'informazione che arriverebbe anche ai bot, e i test d'onestà non la vedono.
- clarity_ignored_in_preview: l'hover di chi ha la chiarezza della Vampata maschera 8 caselle invece di 0.
- haste_keeps_seq_on_erased: dopo «Chiama» sul cancellato, l'hover lo tiene nascosto (1 → 0 caselle visibili).
Il test C1 controlla gli id grezzi, non le maschere, e i test sull'Eclissi non coprono questi casi. Tre di questi mutanti erano già sopravvissuti al round 1.

**10. Mutanti sopravvissuti minori: ko_keeps_erased e sustain_on_self_ok**

ko_keeps_erased: con questo mutante un eroe cancellato che cade resta «cancellato» e senza nome nella vista (name null invece di 'NOVE'). La Scintilla lo richiama comunque, perché è un'azione di supporto, quindi la differenza è solo nella vista. sustain_on_self_ok: con questo mutante una cura su sé stessi dà +6 di Cadenza (Lyra 0 → 6). Nessun test se ne accorge.

**11. Generatori fast-check: zero cambi di fase, Eclissi, cancellazioni, chiamate e turni saltati; la ripresa da JSON del test C2 non tocca mai la Fase 2**

Ho riprodotto le due proprietà con gli stessi arbitrari, lo stesso seme 20261204 e lo stesso numRuns, contando gli eventi.
- invariants.test.js, 250 run: 581 ritardi, 418 anticipi, 464 Infranti, 1018 KO, 377 Sfiati, 424 Cadenze, 75 Controcanti, 133 Vampate.
- determinism.c2.test.js, 120 run: 370 ritardi, 278 anticipi, 338 Infranti, 494 KO, 195 Sfiati, 241 Cadenze, 63 Controcanti, 381 Vampate.
In entrambe le proprietà phase_change, eclipse_stage, eclipse_dissolved, hero_erased, hero_called e turn_skipped valgono 0. Le scelte casuali non battono mai la Fase 1.
Conseguenze:
- l'invariante di stato a ogni passo non è mai verificato in Fase 2 (da qui sopravvive phase_keeps_broken);
- la «ripresa da salvataggio a metà» di C2 non serializza mai uno stato con Eclissi, cancellati o chiarezza.
La proprietà in sé regge: con un mio test, 31.369 ricariche JSON a ogni passo (8.178 in Fase 2, 2.218 in Totalità, 568 con un cancellato) danno 0 registri diversi. La copertura dei test va però corretta. Il test C1 a semi fissi copre la Fase 2 (phase_change=3939, hero_erased=2828).

**12. Il test di terminazione si blocca invece di fallire se il limite di turni si rompe**

Con il mutante maxturns_unused (tolta la riga che chiude la battaglia per `turn_limit`), `npm test` non fallisce: resta appeso. Il motivo è il ciclo `while (!isOver(s))` del test «terminazione» in invariants.test.js, con unità rese immortali e nessuna guardia. Ho contato il mutante come ucciso solo grazie al mio timeout. Sull'originale lo stesso test finisce in 0,35 s.

**13. Otto mutanti di regola muoiono solo per caso statistico (test di robustezza di C3/C4)**

Otto mutanti sono uccisi soltanto da test/balance.robust.test.js («C3 non dipende dal seme», con l'intervallo al 95 % che deve stare tutto in 85–95 %): tick_floor, revive_now, revive_rapid, revive_keeps_at, controcanto_no_sustain, vent_rank_heavy, phase_keeps_cracked, phase_keeps_step. Muoiono perché spostano di qualche punto la vittoria dell'esperta, non perché un test controlli la regola. Senza quel test il tasso scende da 56/73 a 48/73 (65,8 %). Un errore con effetto statistico più piccolo passerebbe.

**14. Nel commit HEAD la spec contraddice il codice sul Controcanto** — *risolto dal commit che aggiunge questo file (COMBAT_SPEC §5.6 e §12.6 allineate a `rules.js`).*

Il commit 414fd38 contiene rules.js con colpi 0,8/0,7/0,7 e `perBattle: 2`. Lo stesso commit ha però COMBAT_SPEC.md §5.6 con «Kaelen Fisico 1,6 … Lyra Luce 1,4, NOVE Fulmine 1,4», senza tetto d'uso e senza la sezione sugli handicap dichiarati di «ignora Timeline e Break». Chi clona il repo (procedura di riproduzione del round 1) legge numeri sbagliati. BILANCIAMENTO.md, che è nel commit, rimanda già a «COMBAT_SPEC §5.6 e §12» per i nuovi valori.

## 4. Rischi residui dichiarati dal costruttore

Scritti prima della correzione del giro 1: i numeri di C3, C12 e del Controcanto sono quelli di allora (oggi C3 91,3 %, C12 57,6 %, Controcanto al più 2 usi). Restano validi come direzioni di rischio.

1. **Sensibilità ai numeri.** Il gioco è quasi deterministico, quindi piccoli ritocchi a velocità o vita spostano i tassi di vittoria di parecchi punti e non in modo monotono. Dopo qualunque ritocco va rilanciato `npm run sim`.
2. **C3 al bordo** (risolto nel giro 1): era 94,6 % con l'intervallo fino a 95,5 %; ora 91,3 % [90,0; 92,5], stabile su 5 blocchi di semi.
3. **C12 dipende dalla Vampata d'emergenza**: senza, l'esperta imperfetta vince il 40,6 % (sotto banda); senza Controcanto ma con Vampata, 52,0 %.
4. **Dipendenza dal Controcanto (patto del falò).**
   - 7 incastonati dal menu senza patto: 47,8 %.
   - 7 bruciati in battaglia senza patto: 29,3 %.
   - 0 incastonati senza patto: 74,2 %, appena sotto la soglia di M1.
   - Chi salta il falò e incastona tutto trova un boss molto più duro. Può essere voluto per la tesi, ma va deciso.
5. **Overclock poco necessario**: l'ablazione costa solo 5,3 punti (Postura −18,3, Timeline −21,8, Infranto −59,1). C11 passa perché misura l'uso, non la necessità.
6. **E1 è lungo**: 59 turni mediani nei quattro tempi, contro i ~3 minuti del beat sheet. Inoltre una politica passiva (solo «Saldo») può vincere E1 ed E2 con i soli contrattacchi dell'Egida.
7. **E4 è duro per chi ignora il Break**: greedy 70,5 %. L'ho dichiarato fuori da C6 perché è il guardiano opzionale.
8. **I bot non sono persone**: l'esperta in Ombra non conta i turni a memoria. C8–C10 restano da misurare al Gate 5.
9. **Eventi non mascherati**: sono la verità del motore. In Ombra e Totalità l'interfaccia del Gate 2 deve prendere nomi e numeri da `observe` (COMBAT_SPEC §11).
10. **Deviazione di metodo**: COMBAT_SPEC è stata scritta dopo il bilanciamento, non prima.
