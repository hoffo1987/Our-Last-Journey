// Invarianti: terminazione garantita, HP mai negativi né NaN, calore in [0,100],
// Risonanza in [0,max], Cadenza in [0,100], API pura (non muta lo stato in ingresso).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { createBattle, applyAction, runEnemyTurn, isOver, getLegalActions, observe, EV } from '../src/combat/index.js';
import { ABILITIES } from '../src/data/combat/abilities.js';
import { RULES } from '../src/data/combat/rules.js';
import { FRAGMENT_IDS } from '../src/data/combat/fragments.js';
import { POLICIES } from '../sim/policies.js';
import { runBattle } from '../sim/runner.js';
import { bossParty } from '../sim/scenarios.js';
import { invariantErrors, unit, KEPT } from './support/harness.js';

const EVENT_TYPES = new Set(Object.values(EV));
const partyArb = fc.record({
  fragments: fc.record(Object.fromEntries(FRAGMENT_IDS.map((f) => [f, fc.constantFrom('missing', 'kept', 'kaelen', 'lyra', 'nove')]))),
  flags: fc.record({ pact: fc.boolean() }),
  heroes: fc.record({
    kaelen: fc.record({ hp: fc.option(fc.integer({ min: -50, max: 900 }), { nil: null }), gauge: fc.integer({ min: -20, max: 150 }) }),
    lyra: fc.record({ hp: fc.option(fc.integer({ min: -50, max: 900 }), { nil: null }), gauge: fc.integer({ min: -20, max: 150 }) }),
    nove: fc.record({ hp: fc.option(fc.integer({ min: -50, max: 900 }), { nil: null }), gauge: fc.integer({ min: -20, max: 150 }) }),
  }),
  items: fc.record({ tonic: fc.nat(3), ember: fc.nat(2) }),
});

test('invarianti (proprietà): incontro, party, seme e mosse arbitrari ⇒ stato sempre valido e battaglia finita', () => {
  fc.assert(fc.property(
    fc.constantFrom('E1', 'PROVA', 'E2', 'E3', 'E4'), partyArb, fc.integer(), fc.array(fc.nat(60), { minLength: 1, maxLength: 80 }),
    (enc, party, seed, choices) => {
      let state = createBattle(enc, party, seed);
      assert.deepEqual(invariantErrors(state), []);
      let i = 0, steps = 0;
      while (!isOver(state)) {
        assert.ok(++steps <= 3 * RULES.maxTurns + 10, 'troppi passi: la battaglia non termina');
        const frozen = JSON.stringify(state);
        let res;
        if (unit(state, state.current).side === 'hero') {
          const legal = getLegalActions(state, state.current);
          assert.ok(legal.some((a) => a.type !== 'stance' && a.type !== 'embed'), 'nessuna mossa che chiuda il turno');
          res = applyAction(state, legal[choices[i++ % choices.length] % legal.length]);
        } else res = runEnemyTurn(state);
        assert.equal(JSON.stringify(state), frozen, 'lo stato in ingresso è stato mutato');
        state = res.state;
        assert.deepEqual(invariantErrors(state), []);
        for (const e of res.events) {
          assert.ok(EVENT_TYPES.has(e.type), `evento sconosciuto: ${e.type}`);
          if (e.type === 'damage' || e.type === 'heal' || e.type === 'absorb') assert.ok(Number.isInteger(e.amount) && e.amount >= 0, `quantità non valida: ${e.amount}`);
        }
        assert.deepEqual(JSON.parse(JSON.stringify(res.events)), res.events); // eventi serializzabili
      }
      assert.ok(state.turnCount <= RULES.maxTurns);
      assert.ok(state.over === 'victory' || state.over === 'defeat');
      assert.equal(state.current, null);
      assert.deepEqual(getLegalActions(state, 'kaelen'), []);
    },
  ), { numRuns: 250, seed: 20261204 });
});

test('invarianti: 1.500 battaglie con tutte le politiche, controllo su ogni evento e sullo stato finale', () => {
  const rows = [
    ['E1', {}, POLICIES.random()], ['E2', {}, POLICIES.greedy()], ['E3', { fragments: KEPT }, POLICIES.imperfect()],
    ['E4', bossParty('zero', true), POLICIES.random()], ['E4', bossParty('typical', true), POLICIES.imperfect({ vampata: 'emergency' })],
    ['E4', bossParty('zero', false), POLICIES.expert({ vampata: 'burn' })],
  ];
  let n = 0;
  for (const [enc, party, policy] of rows) {
    for (let i = 0; i < 250; i++) {
      const r = runBattle({ encounterId: enc, party, seed: 31337 + i, policy, collectEvents: true });
      // ricostruzione dai soli eventi: nessun danno negativo, calore sempre nei limiti
      for (const e of r.events) {
        if (e.type === 'heat_change') assert.ok(e.heat >= 0 && e.heat <= 100);
        if (e.type === 'resonance_reduced' || e.type === 'resonance_restored') assert.ok(e.shield >= 0);
        if (e.type === 'cadenza_gain') assert.ok(e.gauge > 0 && e.gauge <= 100);
      }
      assert.deepEqual(invariantErrors(r.state), []);
      assert.ok(r.turns <= RULES.maxTurns);
      n++;
    }
  }
  assert.equal(n, 1500);
});

test('terminazione: una politica che non attacca mai finisce comunque (limite duro di turni)', () => {
  const passive = {
    decide(view) {
      const l = view.legalActions.filter((a) => a.type !== 'embed' && a.type !== 'stance');
      return l.find((a) => a.id === 'k_cover') ?? l.find((a) => a.id === 'l_heal' && a.target === 'kaelen') ?? l.find((a) => a.id === 'n_vent')
        ?? l.find((a) => a.type === 'ability' && !ABILITIES[a.id].element) ?? l[0];
    },
  };
  for (const enc of ['E1', 'PROVA', 'E4']) {
    const r = runBattle({ encounterId: enc, party: bossParty('zero', false), seed: 5, policy: passive });
    // (i contrattacchi dell'Egida possono perfino vincere: conta solo che la battaglia finisca)
    assert.ok(r.turns <= RULES.maxTurns);
    assert.ok(['party', 'turn_limit', 'enemies'].includes(r.reason));
  }
  // Il limite scatta davvero: nessuno può cadere (pavimento di vita per gli eroi, vita rimessa ai nemici a ogni passo).
  const immortal = (st) => { st.heroHpFloor = 1; for (const u of st.units) if (u.side === 'enemy' && u.alive) u.hp = u.maxHp; };
  let s = createBattle('PROVA', {}, 1);
  immortal(s);
  while (!isOver(s)) {
    if (unit(s, s.current).side === 'hero') {
      const l = getLegalActions(s, s.current);
      s = applyAction(s, l.find((a) => a.id === 'l_heal') ?? l.find((a) => a.id === 'chiama') ?? l[0]).state;
    } else s = runEnemyTurn(s).state;
    immortal(s);
  }
  assert.equal(s.over, 'defeat');
  assert.equal(s.overReason, 'turn_limit');
  assert.equal(s.turnCount, RULES.maxTurns);
});

test('API: azioni illegali rifiutate, turni rispettati, vista coerente con le mosse legali', () => {
  const s = createBattle('E4', bossParty('typical', true), 9);
  assert.equal(s.current, 'lyra');
  assert.throws(() => applyAction(s, { type: 'ability', id: 'k_strike', target: 'e1' }), /non legale/);
  assert.throws(() => applyAction(s, { type: 'ability', id: 'l_now', target: null }), /non legale/); // Cadenza non carica
  assert.throws(() => runEnemyTurn(s), /nemico/);
  assert.deepEqual(getLegalActions(s, 'kaelen'), []);
  const view = observe(s);
  assert.equal(view.legalActions.length, getLegalActions(s, 'lyra').length);
  const s2 = applyAction(s, { type: 'ability', id: 'l_ray', target: 'e1' }).state;
  assert.equal(s2.current, 'e1');
  assert.throws(() => applyAction(s2, { type: 'ability', id: 'l_ray', target: 'e1' }), /eroe/);
  assert.throws(() => createBattle('E9', {}, 1), /sconosciuto/);
});
