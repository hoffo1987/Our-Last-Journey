// OSSERVAZIONE: l'unica funzione che produce ciò che il giocatore VEDE.
// La usano l'interfaccia di battaglia e le politiche dei bot. È la fonte unica del nascondimento
// (Nozioni custodite, debolezze scoperte, Eclissi, Àncore, Vampata): chi disegna o decide legge
// `observe(state)` e `observePreview(state, azione)`, mai lo stato.
//
// ─── CONTRATTO DELLA VISTA (voce 1b-20; test/observe.vista.test.js lo tiene fermo) ───────────────
// Stato del contratto: completo per ciò che il motore fa oggi (Atto I). Le voci del piano non ancora
// eseguite (1b-07 caselle oscurate in E2/E3, 1b-08 tacche e icone di stadio, 1b-09 annuncio della
// cancellazione, 1b-11 Controcanto in una casella, 1b-16 tre righe del Registro e Canone) aggiungeranno
// campi; non ne toglieranno. Stadi dell'Eclissi, Àncora, Nozione e Vampata non hanno nome a schermo
// (D-27): nella vista sono codici, non testo.
//
// CHE COSA IL GIOCATORE VEDE
//   encounterId, wave, tempo     lo scontro, l'ondata e (in E1) il tempo del tutorial, 1…4
//   over, overReason, turnCount  esito, motivo, turni giocati
//   actorId, actorSide           di chi è il turno;  diTurno { unitId, side }  la stessa cosa, come casella a parte
//   ordito[8]                    le otto caselle DOPO il turno in corso, sempre otto. Per casella:
//       slot, side               posizione 0…7 e schieramento: si vedono sempre, anche su una sagoma
//       masked                   true = sagoma (Eclissi oltre le Àncore, eroe senza volto, ottava casella buia)
//       unitId                   chi agisce (null se sagoma)
//       telegraph                il colpo annunciato che cade in quella casella { abilityId, name, area } (null se sagoma)
//       targets                  i bersagli di quel colpo, solo con la Nozione di F2 (anche su una sagoma)
//       lucchetto                il nemico non si può ritardare finché non agisce (sulla sua PROSSIMA casella,
//                                anche se è una sagoma: NARRATIVA §6.5)
//       ancora                   la casella è tenuta leggibile da un'Àncora (codice dell'icona)
//   heroes[]                     solo i presenti: id, name (null se senza volto), alive, erased, hp, maxHp, atk, def,
//                                speed, posture, heat, overheated, sustained, gauge, covered, clarity,
//                                vampataUsata (ha già avuto la sua Vampata in questo scontro),
//                                incastonati (quanti Frammenti porta: lo mostra il Cantario),
//                                lastAction (la sua ultima mossa schedata, solo col Registro attivo)
//   enemies[]                    solo i vivi: id, defId, name, family, boss, phase, hp/maxHp (null per un boss senza la
//                                Nozione di F3), shield/maxShield (la Risonanza; null per il boss nell'Ombra), infranto,
//                                lucchetto, notes, rage, guard,
//                                known { weak, resist, absorb, neutral }  le relazioni SCOPERTE colpendo (tutte, con F1),
//                                telegraph / telegraphHidden  il colpo annunciato, o il fatto che la sua casella è buia,
//                                telegraphTargets (F2), prossimoColpo (F7)
//   legalActions[]               le azioni lecite, nell'ordine del menu: type, id, target, fragment, più
//       name                     l'etichetta («———» nell'Ombra; «Incastona in Kaelen»: l'incastono nomina chi riceve)
//       free                     non chiude il turno (postura, incastono)
//       support                  ha per bersaglio un compagno
//       riceve                   l'eroe che riceverebbe l'incastono (embed, decisione «incastona»)
//       notion                   il codice della Nozione che l'incastono spegnerebbe (embed, decisione)
//       evidenziata              comparsa ora e messa in risalto («Dietro di me» dopo la caduta di F1)
//       flagged                  il segnalibro del Registro: ripeterla costa
//   decisione                    un Frammento è caduto e lo scontro aspetta: { fragment, title, heroId, heroName,
//                                notion, notionText }; altrimenti null
//   caduta                       il Frammento già caduto in questo scontro { fragment, heroId }, o null
//   fragments, notions           lo stato dei sette Frammenti ('missing' | 'kept' | eroe) e i codici delle Nozioni attive
//   ancore { tenute, max }       il conto «n/7» delle Àncore
//   items                        le scorte (i Tonici)
//   eclipse { stage, effectiveStage, clear, anchors }, registro { active }, controcanto { unlocked, ready, cost, usesLeft }
//   ripresa { kind, tempo }      da dove ripartirebbe «Riprova» (l'inizio dello scontro; in E1, del tempo in corso)
// L'ANTEPRIMA (`observePreview(state, azione)`) porta { after, rivela }: le otto caselle dopo l'azione e, per
// «Custodisci», ciò che la Nozione del Frammento renderebbe visibile (vedi in fondo al file).
//
// CHE COSA NON VEDE (non è nella vista, in nessuna forma)
//   - il caso: stato e seme del PRNG; varianza e critici dei colpi futuri;
//   - gli istanti dell'Ordito (`at`, `seq`, `dopo`, `now`): vede l'ordine, non i tempi;
//   - dei nemici: attacco, difesa, velocità, probabilità di critico, il ciclo (`pattern`, `step`); debolezze,
//     resistenze e assorbimenti non ancora scoperti (senza F1); il colpo in carica se la sua casella è buia;
//     il prossimo colpo non annunciato (senza F7); i bersagli degli annunci (senza F2); la vita dei boss (senza F3);
//   - i pavimenti di vita del tutorial (`heroHpFloor`) e i contatori interni
//     (Eclissi: `counter`, `sinceErase`; `lastHeroActor`; `controcantoUses`; il rango sospeso della decisione);
//   - chi occupa una casella a sagoma e che colpo porta; il nome di un eroe senza volto;
//   - i punti di ripresa (lo stato serializzato): della ripresa vede solo da dove ripartirebbe.
// La vista è un oggetto nuovo a ogni chiamata: modificarlo non tocca lo stato.

import { ABILITIES, ITEMS } from '../data/combat/abilities.js';
import { FRAGMENT_IDS, FRAGMENTS } from '../data/combat/fragments.js';
import { RULES } from '../data/combat/rules.js';
import { cloneState, unitById, anchorCount, notionActive, phaseDef, aliveHeroes, currentWave } from './state.js';
import { chooseEnemyAction, pickTarget } from './enemyAI.js';
import { project } from './ordito.js';
import { getLegalActions, registroActive, controcantoReady, resolveHeroAction } from './actions.js';

export const HIDDEN_NAME = '———';

/** Bersagli che un colpo annunciato avrebbe ORA (funzione pura dello stato; cambia se cambia chi provoca). */
function bersagliDi(state, abilityId) {
  if (!abilityId) return null;
  const vivi = aliveHeroes(state);
  if (!vivi.length) return []; // battaglia persa: la vista si può ancora chiedere
  return ABILITIES[abilityId].target === 'all' ? vivi.map((h) => h.id) : [pickTarget(state).target.id];
}

/** Contesto di visibilità: stadio di Eclissi effettivo per chi sta guardando ora. */
function visibility(state) {
  const actor = unitById(state, state.current);
  const clear = !!actor && actor.side === 'hero' && actor.clarity > 0; // Vampata: vede chiaro
  const stage = clear ? 0 : state.eclipse.stage;
  return { stage, clear, anchors: anchorCount(state) };
}

function telegraphView(abilityId, vis) {
  if (!abilityId) return null;
  const ab = ABILITIES[abilityId];
  return { abilityId: vis.stage >= 2 ? null : abilityId, name: vis.stage >= 2 ? HIDDEN_NAME : ab.name, area: ab.target === 'all' ? 'all' : 'single' };
}

/**
 * Maschera le caselle dell'Ordito: `entries` sono i turni DOPO quello in corso (l'unità di turno
 * sta a parte e si vede sempre). Con l'Eclissi restano leggibili le prime `anchors` caselle.
 * Regola unica dell'ottava casella (PIANO_1B §4.14): dall'inizio dell'Ombra alla caduta di Malakor
 * è buia in ogni stato: non la aprono le Àncore, né la Vampata, né la tregua del Controcanto.
 * Una casella oscurata resta occupata e dice di che schieramento è: non di chi, né che colpo porta.
 */
function maskOrdito(state, entries, vis) {
  const bersagli = !!notionActive(state, 'bersagliAnnunciati');
  const conLucchetto = new Set(); // il lucchetto sta sulla PROSSIMA casella del nemico, anche se è una sagoma
  return entries.map((e, i) => {
    const unit = unitById(state, e.unitId);
    const masked = (vis.stage >= 1 && i >= vis.anchors) || (!vis.clear && !!unit.erased) || (state.ottavaBuia && i === RULES.orditoSlots - 1);
    const lucchetto = !!unit.lucchetto && !conLucchetto.has(unit.id);
    if (lucchetto) conLucchetto.add(unit.id);
    // Nozione di F2: di ogni colpo annunciato si vede il bersaglio, anche su una casella oscurata
    // (la casella resta una sagoma, ma porta ciò che la Nozione rivela: voce 1b-15).
    const targets = bersagli && e.telegraph ? bersagliDi(state, e.telegraph) : null;
    // La casella è tenuta da un'Àncora quando senza i Frammenti custoditi sarebbe una sagoma.
    const ancora = !masked && vis.stage >= 1 && i < vis.anchors;
    // Anche il lucchetto dell'Indugio si disegna sopra la sagoma (NARRATIVA §6.5): è un annuncio, non un nome.
    return masked
      ? { slot: i, masked: true, unitId: null, side: e.side, telegraph: null, targets, lucchetto, ancora: false }
      : { slot: i, masked: false, unitId: e.unitId, side: e.side, telegraph: telegraphView(e.telegraph, vis), targets, lucchetto, ancora };
  });
}

function knownRelations(state, enemy, vis) {
  if (enemy.boss && vis.stage >= 2) return null; // Ombra: debolezze del boss nascoste
  const all = !!notionActive(state, 'tutteDebolezze'); // F1 custodito: le debolezze di OGNI nemico, dall'inizio
  const out = { weak: [], resist: [], absorb: [], neutral: [] };
  if (all) {
    out.weak = [...enemy.weak]; out.resist = [...enemy.resist]; out.absorb = [...enemy.absorb];
  }
  for (const el of Object.keys(enemy.revealed)) {
    const rel = enemy.revealed[el];
    if (!out[rel].includes(el)) out[rel].push(el);
  }
  return out;
}

/** Il prossimo colpo di un nemico, dal suo ciclo pubblico (enemyAI.chooseEnemyAction): F7. */
// Nessuna Nozione è annullata dall'Eclissi (voce 1b-15): F7 dice il colpo anche al buio.
function prossimoColpoDi(state, enemy) {
  const c = chooseEnemyAction(state, enemy);
  const ab = ABILITIES[c.abilityId];
  // `annuncia`: in quel turno il nemico carica (il colpo cade al turno dopo); altrimenti colpisce subito.
  return { abilityId: ab.id, name: ab.name, area: ab.target === 'all' ? 'all' : 'single', heavy: !!ab.heavy, annuncia: !!c.charge };
}

/**
 * La decisione aperta su un Frammento caduto dentro lo scontro (null se non c'è): il Frammento, il
 * nome dell'eroe che riceverebbe l'incastono (l'etichetta lo nomina) e il codice della Nozione, con
 * la sua riga a schermo. La parola «Nozione» non compare a schermo: `notion` è un codice d'icona.
 */
function decisioneView(state) {
  const d = state.decisione;
  if (!d) return null;
  const f = FRAGMENTS[d.fragment];
  const h = unitById(state, d.heroId);
  return { fragment: d.fragment, title: f.title, heroId: h.id, heroName: h.name, notion: f.notion, notionText: f.notionText };
}

/** I nemici in vita come li vede il giocatore (una voce per nemico: vedi il contratto in testa al file). */
function nemiciVisti(state, vis, raw, ordito) {
  const vediBersagli = !!notionActive(state, 'bersagliAnnunciati');
  const vediProssimo = !!notionActive(state, 'prossimoColpo');
  return state.units.filter((u) => u.side === 'enemy' && u.alive).map((u) => {
    const hideBoss = u.boss && vis.stage >= 2;
    const hpVisible = !u.boss || !!notionActive(state, 'vitaBoss'); // F3: la vita dei boss resta leggibile, anche nell'Eclissi
    const slot = raw.findIndex((e) => e.unitId === u.id);
    const telegraphVisible = slot < 0 ? vis.stage === 0 : slot === 0 ? true : !ordito[slot - 1].masked; // 0 = è il suo turno
    return {
      id: u.id, defId: u.defId, name: u.boss ? phaseDef(u).name : u.name, family: u.family, boss: u.boss, phase: u.phase,
      hp: hpVisible ? u.hp : null, maxHp: hpVisible ? u.maxHp : null,
      shield: hideBoss ? null : u.shield, maxShield: hideBoss ? null : u.maxShield,
      infranto: u.infranto, lucchetto: !!u.lucchetto, notes: u.notes, rage: u.rage, guard: u.guard,
      known: knownRelations(state, u, vis),
      telegraph: telegraphVisible ? telegraphView(u.charging, vis) : null,
      telegraphHidden: !telegraphVisible,
      // Nozione di F2: i bersagli del colpo annunciato (null senza la Nozione o senza annuncio).
      telegraphTargets: vediBersagli ? bersagliDi(state, u.charging) : null,
      // Nozione di F7: il prossimo colpo, anche quando non è annunciato (null senza la Nozione).
      prossimoColpo: vediProssimo ? prossimoColpoDi(state, u) : null,
    };
  });
}

export function observe(state) {
  const vis = visibility(state);
  const raw = project(state, RULES.orditoSlots + 1); // la prima voce è l'unità di turno: sta a parte
  const ordito = maskOrdito(state, raw.slice(1), vis);
  const actor = unitById(state, state.current);
  const regActive = registroActive(state);

  const heroes = state.units.filter((u) => u.side === 'hero' && u.present).map((u) => ({
    id: u.id, name: u.erased && !vis.clear ? null : u.name, alive: u.alive, erased: !!u.erased,
    hp: u.hp, maxHp: u.maxHp, atk: u.atk, def: u.def, speed: u.speed,
    posture: u.posture, heat: u.heat, overheated: u.overheated, sustained: u.sustained,
    gauge: u.gauge, covered: u.covered, clarity: u.clarity,
    vampataUsata: !!u.vampataUsata,
    incastonati: FRAGMENT_IDS.filter((f) => state.party.fragments[f] === u.id).length,
    lastAction: regActive ? (state.registro[u.id] ?? null) : null,
  }));

  const enemies = nemiciVisti(state, vis, raw, ordito);
  const legalActions = actor && actor.side === 'hero' ? getLegalActions(state, actor.id).map((a) => {
    const def = a.type === 'ability' ? ABILITIES[a.id] : a.type === 'item' ? ITEMS[a.id] : null;
    const key = a.type === 'controcanto' ? 'controcanto' : a.id;
    // L'incastono nomina sempre l'eroe che riceve (I.07: «Incastona in Kaelen»): nella decisione è chi ha
    // causato l'Infranto, nell'incastono in battaglia è l'eroe di turno.
    const riceve = a.type === 'embed' || (a.type === 'decisione' && a.id === 'incastona') ? actor.id : null;
    const name = a.type === 'controcanto' ? 'Controcanto' : a.type === 'stance' ? 'Cambia postura'
      : riceve ? `Incastona in ${actor.name}` : a.type === 'decisione' ? 'Custodisci' : a.type === 'pass' ? '…' : def.name;
    return {
      ...a,
      name: vis.stage >= 2 && a.type !== 'pass' ? HIDDEN_NAME : name, // Ombra: le posizioni non cambiano
      free: a.type === 'stance' || a.type === 'embed',
      support: !!def?.support,
      riceve,
      notion: a.type === 'embed' || a.type === 'decisione' ? FRAGMENTS[a.fragment].notion : null,
      // Azione sbloccata dalla caduta del Frammento (I.07: «Dietro di me» compare evidenziato).
      evidenziata: a.type === 'ability' && !!state.caduta && !!currentWave(state).caduta?.sblocca?.[actor.id]?.includes(a.id),
      flagged: regActive && key != null && (a.type === 'ability' || a.type === 'item' || a.type === 'controcanto') && state.registro[actor.id] === key,
    };
  }) : [];

  const fragments = {};
  const notions = [];
  for (const f of FRAGMENT_IDS) {
    fragments[f] = state.party.fragments[f];
    if (fragments[f] === 'kept' && FRAGMENTS[f].notion) notions.push(FRAGMENTS[f].notion);
  }

  return {
    encounterId: state.encounterId, wave: state.wave, tempo: currentWave(state)?.tempo ?? null,
    over: state.over, overReason: state.overReason, turnCount: state.turnCount,
    actorId: state.current, actorSide: actor ? actor.side : null,
    eclipse: { stage: state.eclipse.stage, effectiveStage: vis.stage, clear: vis.clear, anchors: vis.anchors },
    registro: { active: regActive },
    decisione: decisioneView(state),
    caduta: state.caduta ? { fragment: state.caduta.fragment, heroId: state.caduta.heroId } : null,
    ancore: { tenute: vis.anchors, max: RULES.ancoreMax },
    ripresa: state.ripresa?.corrente ? { kind: state.ripresa.corrente.kind, tempo: state.ripresa.corrente.tempo } : null,
    diTurno: raw.length ? { unitId: raw[0].unitId, side: raw[0].side } : null, // si vede sempre, fuori dalle otto caselle
    heroes, enemies, ordito, legalActions,
    items: { ...state.party.items }, fragments, notions,
    controcanto: { unlocked: state.party.flags.pact, ready: controcantoReady(state), cost: RULES.controcanto.gaugeCost,
      usesLeft: state.party.flags.pact ? Math.max(0, RULES.controcanto.perBattle - state.controcantoUses) : 0 },
  };
}

/**
 * Che cosa la Nozione di un Frammento renderebbe visibile ORA, se lo si custodisse (voce 1b-15: «con il
 * cursore su Custodisci l'anteprima mostra in battaglia che cosa la Nozione rende visibile»). È la vista
 * dei nemici ricalcolata con il Frammento custodito, e ne restano solo i campi che cambiano: per F1 le
 * debolezze non ancora scoperte (`known`); per F2 i bersagli degli annunci (`telegraphTargets`); per F3 la
 * vita dei boss (`hp`, `maxHp`); per F7 il prossimo colpo (`prossimoColpo`). Un nemico di cui non cambia
 * niente non compare; le Nozioni che non mostrano nulla (F4, F5, F6) danno un elenco vuoto.
 */
const CAMPI_DELLE_NOZIONI = ['known', 'telegraphTargets', 'hp', 'maxHp', 'prossimoColpo'];
function rivelaCustodendo(state, fragment, vis) {
  const f = FRAGMENTS[fragment];
  const con = cloneState(state);
  con.party.fragments[fragment] = 'kept';
  const vista = (s) => {
    const raw = project(s, RULES.orditoSlots + 1);
    return nemiciVisti(s, vis, raw, maskOrdito(s, raw.slice(1), vis));
  };
  const ora = vista(state);
  const enemies = [];
  vista(con).forEach((e, i) => {
    const nuovo = { id: e.id };
    for (const k of CAMPI_DELLE_NOZIONI) if (JSON.stringify(e[k]) !== JSON.stringify(ora[i][k])) nuovo[k] = e[k];
    if (Object.keys(nuovo).length > 1) enemies.push(nuovo);
  });
  return { fragment, notion: f.notion, notionText: f.notionText, enemies };
}

/**
 * Anteprima dell’Ordito con la stessa maschera dell'osservazione (per l'hover dell'interfaccia
 * e per i bot). `before`/`after` grezzi stanno in previewOrdito (index.js): qui si vede solo
 * ciò che lo schermo mostra.
 *   after    le otto caselle dopo l'azione candidata;
 *   rivela   solo per «Custodisci» (la decisione su un Frammento caduto): ciò che la sua Nozione
 *            renderebbe visibile { fragment, notion, notionText, enemies: [{ id, …campi che cambiano }] };
 *            per ogni altra azione è null.
 */
export function observePreview(state, action) {
  const vis = visibility(state);
  const s = cloneState(state);
  resolveHeroAction(s, action, { events: null, preview: true });
  const free = action.type === 'stance' || action.type === 'embed';
  // Dopo un'azione gratuita l'unità di turno è ancora la stessa: le otto caselle sono quelle che la seguono.
  const after = maskOrdito(s, free ? project(s, RULES.orditoSlots + 1).slice(1) : project(s, RULES.orditoSlots), vis);
  const rivela = action.type === 'decisione' && action.id === 'custodisci' && state.decisione ? rivelaCustodendo(state, state.decisione.fragment, vis) : null;
  return { after, rivela };
}
