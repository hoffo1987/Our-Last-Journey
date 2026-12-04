// Timeline CTB deterministica. Nessuna probabilità tocca velocità, ritardi o ordine.
// Ogni unità ha `at` (istante del prossimo turno) e `seq` (spareggio stabile).
// Dopo un'azione: at = adesso + rango × tick(velocità).

import { RULES } from '../data/combat/rules.js';
import { ABILITIES } from '../data/combat/abilities.js';

export const tick = (speed) => Math.round(RULES.timeBase / speed);
export const rankValue = (rank) => RULES.rank[rank ?? 'standard'];

const before = (a, b) => a.at < b.at || (a.at === b.at && a.seq < b.seq);

/** L'unità che agisce per prima (o null). */
export function nextUnit(state) {
  let best = null;
  for (const u of state.units) if (u.alive && u.present && (!best || before(u, best))) best = u;
  return best;
}

/** Rango pubblico del prossimo turno di un'unità: standard, salvo un colpo annunciato. */
export function announcedRank(unit) {
  return unit.side === 'enemy' && unit.charging ? (ABILITIES[unit.charging].rank ?? 'standard') : 'standard';
}

/** Programma il prossimo turno dell'unità dopo un'azione di rango dato. */
export function schedule(state, unit, rank) {
  unit.at = state.now + rankValue(rank) * tick(unit.speed);
  unit.seq = ++state.seq;
}

/** Mette l'unità in testa alla Timeline (agisce subito dopo l'azione in corso). */
export function bringToFront(state, unit) {
  unit.at = state.now;
  unit.seq = -(++state.seq);
}

/**
 * Proiezione dei prossimi n turni a partire dallo stato: l'unità di turno è la prima voce.
 * Regola di onestà: ogni turno futuro è proiettato a rango standard (o al rango del colpo
 * annunciato). Togliere un'unità dalla lista non cambia mai l'ordine relativo delle altre.
 */
export function project(state, n) {
  const list = [];
  for (const u of state.units) {
    if (!u.alive || !u.present) continue;
    list.push({ id: u.id, side: u.side, at: u.at, seq: u.seq, t: tick(u.speed), rank: rankValue(announcedRank(u)), telegraph: u.side === 'enemy' ? u.charging : null });
  }
  const out = [];
  if (!list.length) return out;
  let seq = state.seq;
  for (let i = 0; i < n; i++) {
    let e = list[0];
    for (let j = 1; j < list.length; j++) if (before(list[j], e)) e = list[j];
    out.push({ unitId: e.id, side: e.side, at: e.at, telegraph: e.telegraph });
    e.at += e.rank * e.t;
    e.seq = ++seq;
    e.rank = RULES.rank.standard;
    e.telegraph = null;
  }
  return out;
}
