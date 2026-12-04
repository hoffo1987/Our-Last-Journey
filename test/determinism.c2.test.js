// C2 — Determinismo: stesso seme + stessi input ⇒ stessa partita (stesso registro eventi).
// Il caso tocca solo i danni (varianza ±5 %, critici): mai l'ordine né la velocità.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { readFileSync, readdirSync } from 'node:fs';
import { createBattle, applyAction, runEnemyTurn, isOver, getLegalActions, actionKey } from '../src/combat/index.js';
import { runBattle } from '../sim/runner.js';
import { POLICIES } from '../sim/policies.js';
import { bossParty } from '../sim/scenarios.js';
import { hashEvents, unit, KEPT } from './support/harness.js';

const SRC = new URL('../src/', import.meta.url);

test('C2: stesso seme e stessa politica ⇒ stesso hash del registro eventi (600 partite, due volte)', () => {
  const cases = [
    ['E1', {}, () => POLICIES.imperfect()], ['PROVA', {}, () => POLICIES.random()], ['E2', {}, () => POLICIES.expert()],
    ['E3', { fragments: KEPT }, () => POLICIES.imperfect()], ['E4', bossParty('typical', true), () => POLICIES.imperfect({ vampata: 'emergency' })],
    ['E4', bossParty('zero', true), () => POLICIES.expert({ vampata: 'burn' })],
  ];
  const seen = new Set();
  for (const [enc, party, mk] of cases) {
    for (let i = 0; i < 100; i++) {
      const a = runBattle({ encounterId: enc, party, seed: 4242 + i, policy: mk(), collectEvents: true });
      const b = runBattle({ encounterId: enc, party, seed: 4242 + i, policy: mk(), collectEvents: true });
      assert.equal(hashEvents(a.events), hashEvents(b.events), `${enc} seed ${4242 + i}`);
      assert.equal(JSON.stringify(a.state), JSON.stringify(b.state));
      seen.add(hashEvents(a.events));
    }
  }
  assert.ok(seen.size > 500, `partite distinte: ${seen.size}`); // i semi producono davvero partite diverse
});

/** Gioca con una sequenza di scelte (indici fra le mosse legali) e restituisce registro e azioni. */
function playScript(enc, party, seed, choices, maxSteps = 4000) {
  let state = createBattle(enc, party, seed);
  const log = [...state.openingEvents];
  const actions = [];
  let i = 0;
  while (!isOver(state) && actions.length < maxSteps) {
    let res;
    if (unit(state, state.current).side === 'hero') {
      const legal = getLegalActions(state, state.current);
      const a = legal[choices[i++ % choices.length] % legal.length];
      actions.push(a);
      res = applyAction(state, a);
    } else { actions.push(null); res = runEnemyTurn(state); }
    state = res.state;
    log.push(...res.events);
  }
  return { state, log, actions };
}

test('C2 (proprietà): seme e input arbitrari ⇒ registro identico; lo stato regge il viaggio in JSON', () => {
  fc.assert(fc.property(
    fc.constantFrom('E1', 'PROVA', 'E2', 'E3', 'E4'), fc.integer(), fc.array(fc.nat(40), { minLength: 1, maxLength: 60 }), fc.boolean(),
    (enc, seed, choices, pact) => {
      const party = { fragments: KEPT, flags: { pact }, heroes: { kaelen: { gauge: 60 }, lyra: { gauge: 60 }, nove: { gauge: 60 } } };
      const a = playScript(enc, party, seed, choices);
      const b = playScript(enc, JSON.parse(JSON.stringify(party)), seed, choices);
      assert.equal(hashEvents(a.log), hashEvents(b.log));
      // Ripresa da salvataggio a metà: stato serializzato e ricaricato ⇒ stessa prosecuzione.
      let s = createBattle(enc, party, seed);
      const half = Math.floor(a.actions.length / 2);
      const log = [...s.openingEvents];
      a.actions.forEach((act, k) => {
        if (k === half) s = JSON.parse(JSON.stringify(s));
        const r = act ? applyAction(s, act) : runEnemyTurn(s);
        s = r.state; log.push(...r.events);
      });
      assert.equal(hashEvents(log), hashEvents(a.log));
    },
  ), { numRuns: 120, seed: 20261204 });
});

test('C2: cambiando solo il seme, gli stessi input danno lo stesso ordine dei turni (finché nessuno cade)', () => {
  // Il caso altera i danni; l'ordine può divergere solo dove un danno diverso fa cadere
  // qualcuno o cambiare fase (uscite di scena), mai per velocità o ritardi.
  const STOP = new Set(['ko', 'phase_change', 'wave_start', 'battle_end', 'revive']);
  let compared = 0, damageDiffers = 0;
  for (let i = 0; i < 150; i++) {
    const enc = ['PROVA', 'E2', 'E3', 'E4'][i % 4];
    const party = enc === 'E4' ? bossParty('typical', true) : { fragments: KEPT };
    const ref = runScripted(enc, party, 1000 + i, null);
    const alt = runScripted(enc, party, 900000 + i, ref.actions);
    const n = Math.min(ref.trace.length, alt.trace.length);
    for (let k = 0; k < n; k++) {
      assert.deepEqual(alt.trace[k].order, ref.trace[k].order, `${enc} seed ${1000 + i}, passo ${k}`);
      compared++;
      if (alt.trace[k].dmg !== ref.trace[k].dmg) damageDiffers++;
    }
  }
  assert.ok(compared > 1500, `passi confrontati: ${compared}`);
  assert.ok(damageDiffers > 300, `il seme deve cambiare i danni: ${damageDiffers}`);

  function runScripted(enc, party, seed, script) {
    let state = createBattle(enc, party, seed);
    const trace = [], actions = [];
    for (let k = 0; k < 400 && !isOver(state); k++) {
      const order = state.units.filter((u) => u.alive && u.present).map((u) => [u.id, u.at, u.seq, u.speed]);
      let res, a = null;
      if (unit(state, state.current).side === 'hero') {
        if (script) {
          a = script[k];
          if (!a || !getLegalActions(state, state.current).some((x) => actionKey(x) === actionKey(a))) break;
        } else {
          const legal = getLegalActions(state, state.current).filter((x) => x.type !== 'embed' && x.type !== 'controcanto');
          a = legal[(seed + k * 7) % legal.length];
        }
        res = applyAction(state, a);
      } else {
        if (script && script[k] !== null) break;
        res = runEnemyTurn(state);
      }
      actions.push(a);
      const dmg = res.events.filter((e) => e.type === 'damage').reduce((t, e) => t + e.amount, 0);
      trace.push({ order, dmg });
      state = res.state;
      if (res.events.some((e) => STOP.has(e.type))) break;
    }
    return { trace, actions };
  }
});

test('C2 (statico): il PRNG di battaglia è consumato solo in damage.js; nessuna fonte di caso o di tempo nel motore', () => {
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(new URL(dir, SRC), { withFileTypes: true })) {
      if (e.isDirectory()) walk(`${dir}${e.name}/`); else if (e.name.endsWith('.js')) files.push(`${dir}${e.name}`);
    }
  };
  walk('combat/'); walk('data/combat/');
  assert.ok(files.length >= 14);
  for (const f of files) {
    const text = readFileSync(new URL(f, SRC), 'utf8');
    assert.ok(!/Math\.random|Date\.now|new Date|performance\.|process\.|require\(|from 'node:|document\.|window\./.test(text), `${f}: fonte esterna vietata`);
    if (f !== 'combat/rng.js' && f !== 'combat/damage.js') assert.ok(!/nextFloat\s*\(|state\.rng\b/.test(text), `${f}: usa il PRNG di battaglia`);
  }
  // In damage.js le estrazioni stanno DOPO l'uscita dell'anteprima e non toccano mai at/seq/speed.
  const dmg = readFileSync(new URL('combat/damage.js', SRC), 'utf8');
  assert.equal((dmg.match(/nextFloat\(state\.rng\)/g) ?? []).length, 2);
  assert.ok(dmg.indexOf('if (ctx.preview) return 0;') < dmg.indexOf('nextFloat(state.rng)'));
});
