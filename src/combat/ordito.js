// Ordito CTB deterministico. Nessuna probabilità tocca velocità, ritardi o ordine.
// Ogni unità ha `at` (istante del prossimo turno) e `seq` (spareggio stabile).
// Dopo un'azione: at = adesso + rango × tick(velocità).
// L'Indugio si misura in caselle (voce 1b-13): l'unità ritardata porta `attesa` = quanti turni
// altrui lascia passare quando toccherebbe a lei. È un conto, non un tempo: così l'anteprima e
// l'effetto si leggono nella stessa unità, e i pareggi di istante non lo falsano.

import { RULES } from '../data/combat/rules.js';
import { ABILITIES } from '../data/combat/abilities.js';

export const tick = (speed) => Math.round(RULES.timeBase / speed);
export const rankValue = (rank) => RULES.rank[rank ?? 'standard'];

const before = (a, b) => a.at < b.at || (a.at === b.at && a.seq < b.seq);

/**
 * Chi agisce fra le voci date (oggetti con at, seq, attesa): la prima per istante che non sta
 * aspettando. Restituisce anche chi viene scavalcato (le voci in attesa che la precedono).
 * Se tutte aspettano, agisce la prima e la sua attesa finisce. È la regola unica di nextUnit e project.
 */
function scegli(voci) {
  const ordinate = [...voci].sort((a, b) => (before(a, b) ? -1 : 1));
  const scavalcate = [];
  for (const v of ordinate) {
    if ((v.attesa ?? 0) > 0) scavalcate.push(v); else return { chi: v, scavalcate };
  }
  return { chi: ordinate[0] ?? null, scavalcate: [], tutteInAttesa: ordinate.length > 0 };
}

/** L'unità che agisce per prima (o null). Non muta lo stato: l'attesa la consuma `consumaAttesa`. */
export function nextUnit(state) {
  return scegli(state.units.filter((u) => u.alive && u.present)).chi;
}

/** Da chiamare quando `next` prende il turno: chi è stato scavalcato ha lasciato passare una casella. */
export function consumaAttesa(state, next) {
  const r = scegli(state.units.filter((u) => u.alive && u.present));
  if (r.tutteInAttesa) { next.attesa = 0; return; }
  for (const u of r.scavalcate) u.attesa -= 1;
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

/** Mette l'unità in testa all’Ordito (agisce subito dopo l'azione in corso). */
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
    list.push({ id: u.id, side: u.side, at: u.at, seq: u.seq, attesa: u.attesa ?? 0, t: tick(u.speed), rank: rankValue(announcedRank(u)), telegraph: u.side === 'enemy' ? u.charging : null });
  }
  const out = [];
  if (!list.length) return out;
  let seq = state.seq;
  let now = state.now;
  // L'unità di turno è la prima voce per definizione: la sua attesa è già stata consumata in advance().
  const corrente = state.current != null ? list.find((x) => x.id === state.current) : null;
  for (let i = 0; i < n; i++) {
    let e;
    if (i === 0 && corrente) e = corrente;
    else {
      const r = scegli(list);
      e = r.chi;
      if (r.tutteInAttesa) e.attesa = 0; else for (const w of r.scavalcate) w.attesa -= 1;
    }
    now = Math.max(now, e.at); // chi ha aspettato agisce all'istante di chi l'ha scavalcato
    out.push({ unitId: e.id, side: e.side, at: now, telegraph: e.telegraph });
    e.at = now + e.rank * e.t;
    e.seq = ++seq;
    e.rank = RULES.rank.standard;
    e.telegraph = null;
  }
  return out;
}
