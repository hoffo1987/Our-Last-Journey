// Ordito CTB deterministico. Nessuna probabilità tocca velocità, ritardi o ordine.
// Ogni unità ha `at` (istante del prossimo turno) e `seq` (spareggio stabile).
// Dopo un'azione: at = adesso + rango × tick(velocità).
// L'Indugio si misura in caselle (voce 1b-13) ma si scrive, come tutto il resto, nell'istante del
// turno: il bersaglio prende l'istante dell'ultimo turno che deve lasciar passare, e in testa a
// quell'istante. Così una caduta toglie soltanto voci e non riordina chi resta, come vuole C1.
// Resta un solo caso che l'istante non decide: chi lo scavalca ed è alla pari d'istante con lui.
// Per quelli l'unità ritardata porta `dopo`, l'elenco di chi deve agire prima di lei (se è in campo).

import { RULES } from '../data/combat/rules.js';
import { ABILITIES } from '../data/combat/abilities.js';

export const tick = (speed) => Math.round(RULES.timeBase / speed);
export const rankValue = (rank) => RULES.rank[rank ?? 'standard'];

const before = (a, b) => a.at < b.at || (a.at === b.at && a.seq < b.seq);

/**
 * Chi agisce fra le voci date (oggetti con id, at, seq, dopo): la prima per istante che non sta
 * aspettando nessuno. Un'attesa vale soltanto alla pari d'istante: se chi doveva scavalcare è caduto
 * o ha cambiato istante, decide l'istante e basta. È la regola unica di nextUnit, advance e project.
 */
function scegli(voci) {
  const ordinate = [...voci].sort((a, b) => (before(a, b) ? -1 : 1));
  const scavalcate = [];
  for (const v of ordinate) {
    if (v.dopo && v.dopo.length && voci.some((x) => x !== v && x.at === v.at && v.dopo.includes(x.id))) scavalcate.push(v);
    else return { chi: v, scavalcate };
  }
  return { chi: ordinate[0] ?? null, scavalcate: [] };
}

/** Dopo il turno di `chi`: ogni voce scavalcata ha lasciato passare un suo turno. */
function lasciaPassare(chi, scavalcate) {
  for (const w of scavalcate) {
    const i = w.dopo.indexOf(chi.id);
    if (i >= 0) w.dopo.splice(i, 1);
  }
  if (chi.dopo && chi.dopo.length) chi.dopo = []; // chi agisce non aspetta più nessuno
}

const inCampo = (state) => state.units.filter((u) => u.alive && u.present);

/** L'unità che agisce per prima (o null). Non muta lo stato. */
export function nextUnit(state) {
  return scegli(inCampo(state)).chi;
}

/** Sceglie chi agisce E consuma le attese di chi viene scavalcato (lo chiama solo flow.advance). */
export function prendiTurno(state) {
  const r = scegli(inCampo(state));
  if (r.chi) lasciaPassare(r.chi, r.scavalcate);
  return r.chi;
}

/** Rango pubblico del prossimo turno di un'unità: standard, salvo un colpo annunciato. */
export function announcedRank(unit) {
  return unit.side === 'enemy' && unit.charging ? (ABILITIES[unit.charging].rank ?? 'standard') : 'standard';
}

/** Programma il prossimo turno dell'unità dopo un'azione di rango dato. */
export function schedule(state, unit, rank) {
  unit.at = state.now + rankValue(rank) * tick(unit.speed);
  unit.seq = ++state.seq;
  if (unit.dopo && unit.dopo.length) unit.dopo = [];
}

/** Mette l'unità in testa all’Ordito (agisce subito dopo l'azione in corso). */
export function bringToFront(state, unit) {
  unit.at = state.now;
  unit.seq = -(++state.seq);
  if (unit.dopo && unit.dopo.length) unit.dopo = [];
}

/**
 * Proiezione dei prossimi n turni a partire dallo stato: l'unità di turno è la prima voce.
 * Regola di onestà: ogni turno futuro è proiettato a rango standard (o al rango del colpo
 * annunciato). Togliere un'unità dalla lista non cambia mai l'ordine relativo delle altre.
 * `rankCorrente`: il rango dell'azione che l'unità di turno sta compiendo (per chi deve sapere
 * com'è l'Ordito DOPO quell'azione, cioè l'Indugio); senza, vale il rango pubblico.
 */
export function project(state, n, { rankCorrente = null } = {}) {
  const list = [];
  for (const u of state.units) {
    if (!u.alive || !u.present) continue;
    list.push({ id: u.id, side: u.side, at: u.at, seq: u.seq, dopo: u.dopo && u.dopo.length ? [...u.dopo] : null, t: tick(u.speed), rank: rankValue(announcedRank(u)), telegraph: u.side === 'enemy' ? u.charging : null });
  }
  const out = [];
  if (!list.length) return out;
  let seq = state.seq;
  let now = state.now;
  // L'unità di turno è la prima voce per definizione: le attese di chi ha scavalcato sono già consumate.
  const corrente = state.current != null ? list.find((x) => x.id === state.current) : null;
  if (corrente && rankCorrente) corrente.rank = rankValue(rankCorrente);
  for (let i = 0; i < n; i++) {
    let e;
    if (i === 0 && corrente) e = corrente;
    else {
      const r = scegli(list);
      e = r.chi;
      lasciaPassare(e, r.scavalcate);
    }
    now = Math.max(now, e.at);
    out.push({ unitId: e.id, side: e.side, at: now, telegraph: e.telegraph });
    e.at = now + e.rank * e.t;
    e.seq = ++seq;
    e.dopo = null;
    e.rank = RULES.rank.standard;
    e.telegraph = null;
  }
  return out;
}

/**
 * Indugio: l'unità `target` scivola indietro di `slots` caselle rispetto all'Ordito che ci sarebbe
 * dopo l'azione in corso (di rango `rankCorrente`): il suo prossimo turno cade subito dopo i
 * prossimi `slots` turni altrui che oggi lo seguono. Restituisce quante caselle ha spostato.
 * Chi viene ritardato non è più atteso da nessun altro (le attese non si chiudono mai in cerchio).
 */
export function ritarda(state, target, slots, rankCorrente) {
  if (slots <= 0) return 0;
  let seguenti = [];
  for (let n = 16; seguenti.length < slots && n <= 256; n *= 2) {
    const p = project(state, n, { rankCorrente });
    const i = p.findIndex((e, j) => j > 0 && e.unitId === target.id);
    if (i < 0) continue;
    seguenti = p.slice(i + 1).filter((e) => e.unitId !== target.id).slice(0, slots);
  }
  if (!seguenti.length) return 0;
  // Le caselle si contano sull'Ordito com'è ora; solo dopo, chi aspettava il bersaglio smette di aspettarlo.
  for (const u of state.units) if (u !== target && u.dopo && u.dopo.includes(target.id)) u.dopo = u.dopo.filter((id) => id !== target.id);
  const ultimo = seguenti[seguenti.length - 1];
  if (ultimo.at > target.at) { target.at = ultimo.at; target.seq = -(++state.seq); } // in testa a quell'istante…
  target.dopo = seguenti.filter((e) => e.at === ultimo.at).map((e) => e.unitId); // …ma dopo chi deve scavalcarlo ed è alla pari
  return seguenti.length;
}
