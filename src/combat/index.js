// API pubblica del combattimento (headless, deterministica, senza DOM né API di Node).
// Il browser la importa così com'è al Gate 2.

import { EV, emit } from './events.js';
import { cloneState, initialState, currentUnit, currentWave, exportParty, recoverAfterFight, restAtBrace, riceviTonici, embedFromMenu, normalizeParty, heroStats } from './state.js';
import { project } from './ordito.js';
import { spawnWave, advance } from './flow.js';
import { getLegalActions, resolveHeroAction, actionKey } from './actions.js';
import { resolveEnemyTurn, chooseEnemyAction } from './enemyAI.js';
import { observe, observePreview, HIDDEN_NAME } from './observe.js';
import { RULES } from '../data/combat/rules.js';

/**
 * Scrive il punto di ripresa chiesto dal flusso (ctx.ripresa: inizio dello scontro, inizio di un tempo
 * di E1). Il punto è lo stato così com'è ORA, a turno chiuso, serializzato: Frammenti, scorte, vita,
 * usi della Vampata e stato del PRNG compresi. Dentro lo stato serializzato il campo `ripresa` è vuoto
 * (lo rimette `retry`): un punto non ne contiene altri.
 */
function scriviRipresa(state, ctx) {
  if (!ctx.ripresa || state.over) return;
  const meta = {
    kind: ctx.ripresa.kind, encounterId: state.encounterId, wave: state.wave, tempo: currentWave(state)?.tempo ?? null,
    turnCount: state.turnCount, now: state.now,
  };
  const scontro = state.ripresa?.scontro ?? null;
  state.ripresa = null;
  const eventi = state.openingEvents;
  state.openingEvents = [];
  const punto = { ...meta, json: JSON.stringify(state) };
  state.openingEvents = eventi;
  // `base`: il punto d'inizio scontro, per chi dal punto di un tempo vuole ripartire dal primo.
  if (meta.kind !== 'scontro' && scontro) punto.base = scontro;
  state.ripresa = { scontro: meta.kind === 'scontro' ? punto : scontro, corrente: punto };
  emit(ctx, EV.RETRY_POINT, meta);
}

/**
 * Il punto di ripresa di uno stato (voce 1b-18, D-26). `quale`: 'corrente' (il default: l'inizio dello
 * scontro; in E1, l'inizio del tempo in corso) oppure 'scontro' (sempre l'inizio dello scontro).
 * È un oggetto semplice e serializzabile: { kind, encounterId, wave, tempo, turnCount, now, json, base? }.
 * Il gioco lo salva nelle chiavi `riprova` e `riprovaScontro` (PERSISTENZA §8).
 */
export function retryPoint(state, quale = 'corrente') {
  const r = state.ripresa;
  if (!r) return null;
  if (quale === 'scontro') return r.scontro;
  if (quale === 'corrente') return r.corrente;
  throw new Error(`Punto di ripresa sconosciuto: ${quale}`);
}

/**
 * «Riprova»: restituisce lo stato scritto nel punto, identico campo per campo a com'era. Tutto torna
 * com'era allora: Frammenti (un incastono del tentativo perso è di nuovo custodito, o non ancora
 * caduto), Tonici, vita, usi della Vampata; e lo stato del PRNG, quindi con gli stessi input il nuovo
 * tentativo è identico al primo (C2). Non muta il punto. I dialoghi già visti li salta il gioco:
 * il motore non ne ha.
 */
export function retry(point) {
  if (!point || typeof point.json !== 'string') throw new Error('Punto di ripresa non valido.');
  const state = JSON.parse(point.json);
  state.ripresa = { scontro: point.kind === 'scontro' ? point : (point.base ?? null), corrente: point };
  state.openingEvents = [];
  return state;
}

/** Crea una battaglia. Gli eventi d'apertura (ondata, primo turno) sono in state.openingEvents. */
export function createBattle(encounterId, partyState, seed) {
  const state = initialState(encounterId, partyState, seed);
  const ctx = { events: [] };
  spawnWave(state, 0, ctx);
  advance(state, ctx);
  scriviRipresa(state, ctx);
  state.openingEvents = ctx.events;
  return state;
}

export function isOver(state) {
  return state.over !== null;
}

/** Applica un'azione dell'eroe di turno. Non muta lo stato in ingresso. */
export function applyAction(state, action) {
  if (state.over) throw new Error('La battaglia è finita.');
  const actor = currentUnit(state);
  if (!actor || actor.side !== 'hero') throw new Error('Non è il turno di un eroe.');
  const key = actionKey(action);
  if (!getLegalActions(state, actor.id).some((a) => actionKey(a) === key)) throw new Error(`Azione non legale: ${key}`);
  const next = cloneState(state);
  next.openingEvents = [];
  const ctx = { events: [], preview: false };
  resolveHeroAction(next, action, ctx);
  scriviRipresa(next, ctx);
  return { state: next, events: ctx.events };
}

/** Esegue il turno del nemico di turno. Non muta lo stato in ingresso. */
export function runEnemyTurn(state) {
  if (state.over) throw new Error('La battaglia è finita.');
  const actor = currentUnit(state);
  if (!actor || actor.side !== 'enemy') throw new Error('Non è il turno di un nemico.');
  const next = cloneState(state);
  next.openingEvents = [];
  const ctx = { events: [], preview: false };
  resolveEnemyTurn(next, ctx);
  scriviRipresa(next, ctx);
  return { state: next, events: ctx.events };
}

/**
 * Anteprima GREZZA dell’Ordito (verità del motore, senza maschere d'Eclissi).
 * `slots` (default RULES.orditoSlots) sono le caselle DOPO il turno in corso.
 * - before: l'unità di turno, poi le sue `slots` caselle.
 * - after: le `slots` caselle dopo l'azione candidata (null senza candidata); se l'azione è
 *   gratuita l'unità di turno resta la prima voce, come in before.
 * - shifts: per ogni unità, di quante caselle si sposta il suo prossimo turno.
 * Regola di onestà: i turni futuri sono proiettati a rango standard; l'azione candidata è
 * risolta con le stesse funzioni del motore (Risonanza, Infranto, ritardi, anticipi) senza
 * danni: una morte può solo togliere voci, mai riordinare chi resta.
 */
export function previewOrdito(state, candidateAction = null, opts = {}) {
  const n = opts.slots ?? RULES.orditoSlots;
  const before = project(state, n + 1);
  if (!candidateAction) return { before, after: null, shifts: [] };
  const s = cloneState(state);
  resolveHeroAction(s, candidateAction, { events: null, preview: true });
  const free = candidateAction.type === 'stance' || candidateAction.type === 'embed';
  const after = project(s, free ? n + 1 : n);
  const base = free ? before : before.slice(1);
  const ids = new Set([...base, ...after].map((e) => e.unitId));
  const shifts = [];
  for (const id of ids) {
    const from = base.findIndex((e) => e.unitId === id);
    const to = after.findIndex((e) => e.unitId === id);
    if (from !== to) shifts.push({ unitId: id, from, to, delta: from < 0 || to < 0 ? null : to - from });
  }
  return { before, after, shifts };
}

export {
  EV, getLegalActions, observe, observePreview, actionKey, cloneState, chooseEnemyAction, // retryPoint e retry sono esportate dove sono definite
  exportParty, recoverAfterFight, restAtBrace, riceviTonici, embedFromMenu, normalizeParty, heroStats, HIDDEN_NAME,
};
