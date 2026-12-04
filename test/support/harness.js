// Strumenti comuni ai test: esecuzione passo-passo con verifica di C1, hash degli eventi,
// costruzione di stati mirati. I test possono leggere lo stato (sono il verificatore);
// le politiche dei bot no (vedi test/bots.honesty.test.js).

import {
  createBattle, applyAction, runEnemyTurn, observe, observePreview, previewOrdito, isOver, getLegalActions,
} from '../../src/combat/index.js';
import { makeRng } from '../../src/combat/rng.js';
import { ABILITIES, ITEMS } from '../../src/data/combat/abilities.js';
import { RULES } from '../../src/data/combat/rules.js';
import { FRAGMENT_IDS } from '../../src/data/combat/fragments.js';
import { ENCOUNTERS } from '../../src/data/combat/encounters.js';
import { ENEMIES } from '../../src/data/combat/enemies.js';

// Incontro di PROVA, solo per i test (non è nei dati del gioco): i tre eroi contro tre Sordine,
// senza regole d'incontro. Serve ai test di meccanica che vogliono un nemico semplice e il party
// intero dal primo turno; i quattro incontri veri sono E1–E4 (test/encounters.test.js non lo vede:
// ogni file di test gira in un processo suo).
ENEMIES.sordina_prova = {
  id: 'sordina_prova', name: 'Sordina', family: 'sordina', maxHp: 150, atk: 34, def: 10, speed: 9,
  shield: 3, guard: 0.4, weak: ['ice', 'fire'],
  pattern: [{ use: 's_hit' }, { use: 's_hit' }, { charge: 's_toll' }],
};
ENCOUNTERS.PROVA = {
  id: 'PROVA', name: 'Tre Sordine (fixture dei test)', kind: 'normal', fragmentsObtainable: ['F1', 'F2', 'F3'],
  waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['sordina_prova', 'sordina_prova', 'sordina_prova'] }],
};

export const KEPT = Object.fromEntries(FRAGMENT_IDS.map((f) => [f, 'kept']));
export const unit = (state, id) => state.units.find((u) => u.id === id);
export const boss = (state) => state.units.find((u) => u.side === 'enemy' && u.boss);
export const ids = (list) => list.map((e) => e.unitId);
export const ofType = (events, type) => events.filter((e) => e.type === type);

/** FNV-1a a 32 bit sul JSON degli eventi: impronta del registro di una partita. */
export function hashEvents(events) {
  const s = JSON.stringify(events);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const isFree = (a) => a.type === 'stance' || a.type === 'embed';
const rankOf = (a) => (a.type === 'controcanto' ? RULES.controcanto.rank
  : a.type === 'item' ? ITEMS[a.id].rank : a.type === 'ability' ? ABILITIES[a.id].rank : 'standard') ?? 'standard';
// Eventi dopo i quali una previsione fatta PRIMA non è più tenuta a valere: sono proprio
// le manipolazioni che l'anteprima dell'azione mostra, oppure uscite ed entrate di scena.
const DISTURB = new Set(['indugio', 'sprone', 'infranto', 'ko', 'wave_start', 'fragment_embedded']);

/** true se `a` è un prefisso di `b` o viceversa (liste di id). */
function agree(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false;
  return true;
}

/**
 * Gioca una battaglia verificando a OGNI passo che l’Ordito non menta (C1):
 *  (a) azione di un eroe: l'anteprima «dopo» mostrata per quell'azione coincide con l'ordine
 *      reale dopo averla eseguita; le unità cadute spariscono, chi resta non cambia ordine;
 *  (b) turno nemico: l'ordine che seguiva il nemico resta quello mostrato (meno i caduti);
 *  (c) l'unità che agisce davvero al turno seguente è la prima casella mostrata;
 *  (d) finché non interviene una manipolazione, l'ordine eseguito ricalca casella per casella
 *      la previsione fatta in precedenza (a rango standard).
 * Le unità entrate con una nuova ondata sono voci nuove e non contano come discrepanza.
 */
export function playChecked({ encounterId, party, seed, policy, slots = 12, collect = false }) {
  let state = createBattle(encounterId, party, seed);
  const ctx = { rng: makeRng((seed ^ 0x5bd1e995) + 17), memory: {}, preview: null };
  const out = { mismatches: [], steps: 0, slotsChecked: 0, counts: {}, log: collect ? [...state.openingEvents] : null, state: null, actors: [] };
  const count = (events) => { for (const e of events) out.counts[e.type] = (out.counts[e.type] ?? 0) + 1; };
  count(state.openingEvents);
  let pending = null; // previsione in corso di verifica: { list, idx }
  let sospesa = null; // anteprima dell'azione che ha aperto una decisione su un Frammento
  let guard = 0;
  while (!isOver(state)) {
    if (++guard > 6000) throw new Error('battaglia non terminata');
    const actor = unit(state, state.current);
    const before = previewOrdito(state, null, { slots }).before;
    if (before[0].unitId !== state.current) out.mismatches.push({ kind: 'current', seed, turn: state.turnCount });
    if (!pending) pending = { list: ids(before), idx: 0 };
    let res, expected, free = false, rank = 'standard';
    if (actor.side === 'hero') {
      const s = state;
      ctx.preview = (a) => observePreview(s, a);
      const action = policy.decide(observe(state), ctx);
      free = isFree(action);
      // La decisione su un Frammento chiude il turno sospeso, col rango dell'azione che l'aveva aperto.
      rank = action.type === 'decisione' ? (state.decisione.rank ?? 'standard') : rankOf(action);
      expected = ids(previewOrdito(state, action, { slots }).after);
      res = applyAction(state, action);
    } else {
      expected = ids(before).slice(1);
      res = runEnemyTurn(state);
    }
    const prev = state;
    state = res.state;
    count(res.events);
    if (out.log) out.log.push(...res.events);
    out.steps++;
    if (!free) out.actors.push(actor.id);
    if (isOver(state)) break;
    // Un Frammento è caduto: lo scontro aspetta la decisione e il turno non è chiuso. L'anteprima
    // dell'azione mostrava già l'Ordito di DOPO: lo si confronta quando la decisione chiude il turno.
    if (state.decisione) { sospesa = expected; out.actors.pop(); pending = null; continue; }
    if (sospesa) {
      // «il tempo non avanza, l'anteprima non cambia»: l'ordine dopo la decisione è quello annunciato
      // dall'azione che ha fatto cadere il Frammento.
      if (!agree(sospesa, expected)) out.mismatches.push({ kind: 'decisione', seed, turn: prev.turnCount, exp: sospesa, actual: expected });
      sospesa = null;
    }

    const existed = new Set(prev.units.filter((u) => u.present).map((u) => u.id));
    const alive = new Set(state.units.filter((u) => u.alive && u.present).map((u) => u.id));
    const actual = ids(previewOrdito(state, null, { slots }).before).filter((id) => existed.has(id));
    const exp = expected.filter((id) => alive.has(id));
    if (!agree(exp, actual)) out.mismatches.push({ kind: actor.side === 'hero' ? 'preview' : 'enemy', seed, turn: prev.turnCount, exp, actual });
    out.slotsChecked += Math.min(exp.length, actual.length);
    const spawned = res.events.some((e) => e.type === 'wave_start');
    if (!free && !spawned && exp.length && state.current !== exp[0]) out.mismatches.push({ kind: 'next', seed, turn: prev.turnCount });

    // (d) previsione lunga: vale finché nessuno manipola l’Ordito.
    if (!free) {
      const disturbed = rank !== 'standard' || res.events.some((e) => DISTURB.has(e.type));
      if (disturbed) pending = null;
      else {
        pending.idx++;
        if (pending.idx >= pending.list.length) pending = null;
        else {
          if (pending.list[pending.idx] !== state.current) out.mismatches.push({ kind: 'long', seed, turn: prev.turnCount, idx: pending.idx });
          out.slotsChecked++;
        }
      }
    } else if (res.events.some((e) => DISTURB.has(e.type))) pending = null;
  }
  out.state = state;
  return out;
}

/** Controlli di integrità su uno stato (HP, calore, Risonanza, Cadenza, PRNG). */
export function invariantErrors(state) {
  const errs = [];
  for (const u of state.units) {
    const fin = (k) => { if (!Number.isFinite(u[k])) errs.push(`${u.id}.${k} non finito: ${u[k]}`); };
    ['hp', 'maxHp', 'at', 'seq', 'speed', 'atk', 'def'].forEach(fin);
    if (!Number.isInteger(u.hp) || u.hp < 0 || u.hp > u.maxHp) errs.push(`${u.id}.hp fuori intervallo: ${u.hp}/${u.maxHp}`);
    if (u.alive !== (u.hp > 0)) errs.push(`${u.id}: alive=${u.alive} con hp=${u.hp}`);
    if (u.side === 'hero') {
      if (!(u.heat >= 0 && u.heat <= RULES.heat.max)) errs.push(`${u.id}.heat fuori intervallo: ${u.heat}`);
      if (!(u.gauge >= 0 && u.gauge <= RULES.cadenza.max)) errs.push(`${u.id}.gauge fuori intervallo: ${u.gauge}`);
      for (const k of ['barrier', 'braced', 'cracked']) if (k in u) errs.push(`${u.id}.${k}: stato tolto dalle voci 1b-12/13`);
    } else {
      if (!Number.isInteger(u.shield) || u.shield < 0 || u.shield > u.maxShield) errs.push(`${u.id}.shield fuori intervallo: ${u.shield}/${u.maxShield}`);
      if (u.infranto !== (u.maxShield > 0 && u.shield === 0)) errs.push(`${u.id}: infranto=${u.infranto} con shield=${u.shield}`);
      if (!Array.isArray(u.dopo) || typeof u.lucchetto !== 'boolean') errs.push(`${u.id}: stato dell'Indugio malformato`);
      if (u.dopo.includes(u.id)) errs.push(`${u.id} aspetta sé stesso`);
      if (!(u.rage >= 1) || !Number.isFinite(u.rage)) errs.push(`${u.id}.rage non valida: ${u.rage}`);
    }
  }
  for (const k of Object.keys(state.party.items)) if (state.party.items[k] < 0) errs.push(`oggetto ${k} negativo`);
  if (state.turnCount > RULES.maxTurns) errs.push(`turni oltre il limite: ${state.turnCount}`);
  return errs;
}

/** Porta la battaglia al turno dell'eroe indicato facendo agire gli altri con `filler`. */
export function advanceTo(state, heroId, filler = (s) => getLegalActions(s, s.current).find((a) => a.type === 'ability' && ABILITIES[a.id].element)) {
  let s = state, guard = 0;
  while (!isOver(s) && s.current !== heroId) {
    if (++guard > 200) throw new Error(`turno di ${heroId} mai arrivato`);
    s = unit(s, s.current).side === 'hero' ? applyAction(s, filler(s)).state : runEnemyTurn(s).state;
  }
  return s;
}

/** Applica un'azione scelta per tipo/id/bersaglio fra le legali (errore se non c'è). */
export function act(state, match) {
  const a = getLegalActions(state, state.current).find((x) => Object.keys(match).every((k) => x[k] === match[k]));
  if (!a) throw new Error(`azione non legale: ${JSON.stringify(match)} per ${state.current}`);
  return applyAction(state, a);
}

export const legal = (state) => getLegalActions(state, state.current);

/** Somma dei danni (non di reazione) inflitti a un bersaglio negli eventi dati. */
export const damageTo = (events, targetId, { reaction = false } = {}) => events
  .filter((e) => e.type === 'damage' && e.targetId === targetId && !!e.reaction === reaction).reduce((t, e) => t + e.amount, 0);

/** Avanza con una politica finché `until(eventi, stato)` è vero. Restituisce stato ed eventi accumulati. */
export function drive(state, policy, seed, until, maxSteps = 3000) {
  const ctx = { rng: makeRng(seed + 99), memory: {}, preview: null };
  let s = state;
  const events = [];
  for (let i = 0; i < maxSteps && !isOver(s); i++) {
    let res;
    if (unit(s, s.current).side === 'hero') {
      const cur = s;
      ctx.preview = (a) => observePreview(cur, a);
      res = applyAction(s, policy.decide(observe(s), ctx));
    } else res = runEnemyTurn(s);
    s = res.state;
    events.push(...res.events);
    if (until(res.events, s)) return { state: s, events, reached: true };
  }
  return { state: s, events, reached: false };
}

/** Un passo (eroe: azione data o prima mossa d'attacco; nemico: il suo turno). */
export function step(state, match = null) {
  if (unit(state, state.current).side !== 'hero') return runEnemyTurn(state);
  if (match) return act(state, match);
  return applyAction(state, getLegalActions(state, state.current).find((a) => a.type === 'ability' && ABILITIES[a.id].element) ?? getLegalActions(state, state.current).find((a) => a.type !== 'embed' && a.type !== 'stance'));
}

/** Rimette tutti in piena salute (per i test che osservano molti turni senza cadute). */
export function topUp(state) {
  for (const u of state.units) if (u.alive) u.hp = u.maxHp;
  return state;
}

/** Stato in Fase 2 di Malakor, al turno di un eroe, a partire da un party dato. */
export function phase2(party, seed = 7) {
  let s = advanceTo(createBattle('E4', party, seed), 'kaelen');
  boss(s).hp = 1;
  const res = act(s, { type: 'ability', id: 'k_strike' });
  s = res.state;
  while (unit(s, s.current).side !== 'hero') s = runEnemyTurn(topUp(s)).state;
  return { state: topUp(s), events: res.events };
}
