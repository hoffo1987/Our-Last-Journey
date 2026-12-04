// OSSERVAZIONE: l'unica funzione che produce ciò che il giocatore VEDE.
// La usano l'interfaccia e le politiche dei bot. È la fonte unica del nascondimento:
// Nozioni custodite, debolezze scoperte, Eclissi (Penombra, Ombra, Totalità), Àncore, Vampata.
// La vista non contiene mai lo stato del PRNG né i campi nascosti.

import { ABILITIES, ITEMS } from '../data/combat/abilities.js';
import { FRAGMENT_IDS, FRAGMENTS } from '../data/combat/fragments.js';
import { RULES } from '../data/combat/rules.js';
import { cloneState, unitById, anchorCount, notionActive, phaseDef, aliveHeroes } from './state.js';
import { chooseEnemyAction, pickTarget } from './enemyAI.js';
import { project } from './ordito.js';
import { getLegalActions, registroActive, controcantoReady, resolveHeroAction } from './actions.js';

export const HIDDEN_NAME = '———';

/** Bersagli che un colpo annunciato avrebbe ORA (funzione pura dello stato; cambia se cambia chi provoca). */
function bersagliDi(state, abilityId) {
  if (!abilityId) return null;
  return ABILITIES[abilityId].target === 'all' ? aliveHeroes(state).map((h) => h.id) : [pickTarget(state).target.id];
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
 * Maschera una proiezione. `firstReadable`: quante caselle iniziali sono sempre leggibili
 * (1 per la lista corrente: l'unità di turno si vede sempre; 0 per una lista «dopo»).
 */
function maskOrdito(state, entries, vis, firstReadable) {
  const bersagli = !!notionActive(state, 'bersagliAnnunciati');
  const conLucchetto = new Set(); // il lucchetto sta sulla PROSSIMA casella del nemico, anche se è una sagoma
  return entries.map((e, i) => {
    const unit = unitById(state, e.unitId);
    const masked = (vis.stage >= 1 && i >= firstReadable + vis.anchors) || (!vis.clear && !!unit.erased && i >= firstReadable);
    const lucchetto = !!unit.lucchetto && !conLucchetto.has(unit.id);
    if (lucchetto) conLucchetto.add(unit.id);
    // Nozione di F2: di ogni colpo annunciato si vede il bersaglio, anche su una casella oscurata.
    const targets = bersagli && e.telegraph ? bersagliDi(state, e.telegraph) : null;
    return masked
      ? { slot: i, masked: true, unitId: null, side: null, telegraph: null, targets, lucchetto }
      : { slot: i, masked: false, unitId: e.unitId, side: e.side, telegraph: telegraphView(e.telegraph, vis), targets, lucchetto };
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
function prossimoColpoDi(state, enemy) {
  const c = chooseEnemyAction(state, enemy);
  const ab = ABILITIES[c.abilityId];
  // `annuncia`: in quel turno il nemico carica (il colpo cade al turno dopo); altrimenti colpisce subito.
  return { abilityId: ab.id, name: ab.name, area: ab.target === 'all' ? 'all' : 'single', heavy: !!ab.heavy, annuncia: !!c.charge };
}

export function observe(state) {
  const vis = visibility(state);
  const raw = project(state, RULES.orditoSlots);
  const ordito = maskOrdito(state, raw, vis, 1);
  const vediBersagli = !!notionActive(state, 'bersagliAnnunciati');
  const vediProssimo = !!notionActive(state, 'prossimoColpo');
  const actor = unitById(state, state.current);
  const regActive = registroActive(state);

  const heroes = state.units.filter((u) => u.side === 'hero' && u.present).map((u) => ({
    id: u.id, name: u.erased && !vis.clear ? null : u.name, alive: u.alive, erased: !!u.erased,
    hp: u.hp, maxHp: u.maxHp, atk: u.atk, def: u.def, speed: u.speed,
    posture: u.posture, heat: u.heat, overheated: u.overheated, sustained: u.sustained,
    gauge: u.gauge, covered: u.covered, clarity: u.clarity,
    lastAction: regActive ? (state.registro[u.id] ?? null) : null,
  }));

  const enemies = state.units.filter((u) => u.side === 'enemy' && u.alive).map((u) => {
    const hideBoss = u.boss && vis.stage >= 2;
    const hpVisible = !u.boss || !!notionActive(state, 'vitaBoss'); // F3: la vita dei boss resta leggibile, anche nell'Eclissi
    const slot = raw.findIndex((e) => e.unitId === u.id);
    const telegraphVisible = slot < 0 ? vis.stage === 0 : !ordito[slot].masked;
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

  const legalActions = actor && actor.side === 'hero' ? getLegalActions(state, actor.id).map((a) => {
    const def = a.type === 'ability' ? ABILITIES[a.id] : a.type === 'item' ? ITEMS[a.id] : null;
    const key = a.type === 'controcanto' ? 'controcanto' : a.id;
    const name = a.type === 'controcanto' ? 'Controcanto' : a.type === 'stance' ? 'Cambia postura'
      : a.type === 'embed' ? `Incastona: ${FRAGMENTS[a.fragment].title}` : a.type === 'pass' ? '…' : def.name;
    return {
      ...a,
      name: vis.stage >= 2 && a.type !== 'pass' ? HIDDEN_NAME : name, // Ombra: le posizioni non cambiano
      free: a.type === 'stance' || a.type === 'embed',
      support: !!def?.support,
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
    encounterId: state.encounterId, wave: state.wave, over: state.over, turnCount: state.turnCount,
    actorId: state.current, actorSide: actor ? actor.side : null,
    eclipse: { stage: state.eclipse.stage, effectiveStage: vis.stage, clear: vis.clear, anchors: vis.anchors },
    registro: { active: regActive },
    heroes, enemies, ordito, legalActions,
    items: { ...state.party.items }, fragments, notions,
    controcanto: { unlocked: state.party.flags.pact, ready: controcantoReady(state), cost: RULES.controcanto.gaugeCost,
      usesLeft: state.party.flags.pact ? Math.max(0, RULES.controcanto.perBattle - state.controcantoUses) : 0 },
  };
}

/**
 * Anteprima dell’Ordito con la stessa maschera dell'osservazione (per l'hover dell'interfaccia
 * e per i bot). `before`/`after` grezzi stanno in previewOrdito (index.js): qui si vede solo
 * ciò che lo schermo mostra.
 */
export function observePreview(state, action) {
  const vis = visibility(state);
  const s = cloneState(state);
  resolveHeroAction(s, action, { events: null, preview: true });
  const free = action.type === 'stance' || action.type === 'embed';
  const after = maskOrdito(s, project(s, RULES.orditoSlots), vis, free ? 1 : 0);
  return { after };
}
