// API pubblica del combattimento (headless, deterministica, senza DOM né API di Node).
// Il browser la importa così com'è al Gate 2.

import { EV } from './events.js';
import { cloneState, initialState, currentUnit, exportParty, recoverAfterFight, restAtBrace, riceviTonici, embedFromMenu, normalizeParty, heroStats } from './state.js';
import { project } from './ordito.js';
import { spawnWave, advance } from './flow.js';
import { getLegalActions, resolveHeroAction, actionKey } from './actions.js';
import { resolveEnemyTurn, chooseEnemyAction } from './enemyAI.js';
import { observe, observePreview, HIDDEN_NAME } from './observe.js';
import { RULES } from '../data/combat/rules.js';

/** Crea una battaglia. Gli eventi d'apertura (ondata, primo turno) sono in state.openingEvents. */
export function createBattle(encounterId, partyState, seed) {
  const state = initialState(encounterId, partyState, seed);
  const ctx = { events: [] };
  spawnWave(state, 0, ctx);
  advance(state, ctx);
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
  return { state: next, events: ctx.events };
}

/**
 * Anteprima GREZZA dell’Ordito (verità del motore, senza maschere d'Eclissi).
 * - before: i prossimi n turni dallo stato attuale (la prima voce è l'unità di turno).
 * - after: i prossimi n turni dopo l'azione candidata (null senza candidata).
 * - shifts: per ogni unità, di quante caselle si sposta il suo prossimo turno.
 * Regola di onestà: i turni futuri sono proiettati a rango standard; l'azione candidata è
 * risolta con le stesse funzioni del motore (Risonanza, Infranto, ritardi, anticipi) senza
 * danni: una morte può solo togliere voci, mai riordinare chi resta.
 */
export function previewOrdito(state, candidateAction = null, opts = {}) {
  const n = opts.slots ?? RULES.orditoSlots;
  const before = project(state, n);
  if (!candidateAction) return { before, after: null, shifts: [] };
  const s = cloneState(state);
  resolveHeroAction(s, candidateAction, { events: null, preview: true });
  const after = project(s, n);
  const free = candidateAction.type === 'stance' || candidateAction.type === 'embed';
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
  EV, getLegalActions, observe, observePreview, actionKey, cloneState, chooseEnemyAction,
  exportParty, recoverAfterFight, restAtBrace, riceviTonici, embedFromMenu, normalizeParty, heroStats, HIDDEN_NAME,
};
