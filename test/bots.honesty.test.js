// Onestà dei bot e dell'osservazione: le politiche decidono SOLO dalla vista (observe) e
// dalle regole pubbliche, con un PRNG proprio. Niente stato, niente dati dei nemici,
// niente PRNG di battaglia. Questi test sono il controllo meccanico di quella regola.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBattle, applyAction, runEnemyTurn, observe, observePreview, isOver, actionKey, previewTimeline } from '../src/combat/index.js';
import { makeRng } from '../src/combat/rng.js';
import { POLICIES } from '../sim/policies.js';
import { runBattle } from '../sim/runner.js';
import { bossParty } from '../sim/scenarios.js';
import { unit, hashEvents, KEPT } from './support/harness.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('politiche (statico): importano solo regole pubbliche; nessun accesso a stato, nemici o PRNG di battaglia', () => {
  const text = read('../sim/policies.js');
  const imports = [...text.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ['../src/data/combat/abilities.js', '../src/data/combat/heroes.js', '../src/data/combat/rules.js']);
  assert.ok(!/\bimport\s*\(/.test(text), 'nessun import dinamico');
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const banned of ['ENEMIES', 'ENCOUNTERS', 'nextFloat', 'seedRng', 'cloneState', 'createBattle', 'applyAction', 'runEnemyTurn', 'previewTimeline',
    'Math.random', 'Date.now', 'globalThis', 'process.', '.units', '.rng.s', 'state.', 'revealed', '.pattern', '.charging', '.step']) {
    assert.ok(!code.includes(banned), `policies.js non deve contenere «${banned}»`);
  }
  // Le abilità nemiche stanno nello stesso file dati di quelle degli eroi: le politiche non le leggono mai.
  assert.ok(!/ABILITIES\[\s*['"](s_|g_|c_|x_|co_|m_)/.test(code));
  assert.ok(!/telegraph\.abilityId/.test(code), 'il colpo annunciato è usato solo come «arriva un colpo», non per leggerne i numeri');
  // Il runner passa alle politiche soltanto la vista e il contesto.
  const runner = read('../sim/runner.js');
  assert.match(runner, /policy\.decide\(view, ctx\)/);
  assert.match(runner, /const ctx = \{ rng: makeRng\(\(seed \^ BOT_SEED_SALT\) \+ 17\), memory: \{\}, preview: null \};/);
  assert.match(runner, /ctx\.preview = \(a\) => observePreview\(s, a\);/);
});

const SECRET_KEYS = new Set(['rng', 'seed', 'step', 'charging', 'revealed', 'pattern', 'at', 'seq', 'crit', 'hpFloor', 'weak', 'resist', 'absorb', 'delayResist', 'lastHeroActor', 'sinceErase', 'counter']);
function keysDeep(v, out = new Set(), path = '') {
  if (Array.isArray(v)) for (const item of v) keysDeep(item, out, `${path}[]`);
  else if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) { const p = path ? `${path}.${k}` : k; out.add(p); keysDeep(v[k], out, p); }
  }
  return out;
}

test('vista: nessun campo nascosto (PRNG, ciclo del nemico, istanti della Timeline, contatore dell’Eclissi)', () => {
  const policy = POLICIES.imperfect({ vampata: 'emergency' });
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    let s = createBattle(i % 2 ? 'E5' : 'E3', i % 2 ? bossParty('typical', true) : { fragments: KEPT }, 600 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    while (!isOver(s)) {
      const v = observe(s);
      for (const k of keysDeep(v)) seen.add(k);
      if (v.actorSide === 'hero') {
        const cur = s;
        ctx.preview = (a) => observePreview(cur, a);
        const a = policy.decide(v, ctx);
        for (const k of keysDeep(observePreview(s, a))) seen.add(`preview.${k}`);
        s = applyAction(s, a).state;
      } else s = runEnemyTurn(s).state;
    }
  }
  for (const k of seen) {
    const leaf = k.split('.').pop();
    const allowed = k.startsWith('enemies[].known.') || k === 'registro' || k === 'registro.active';
    assert.ok(allowed || !SECRET_KEYS.has(leaf), `campo sospetto nella vista: ${k}`);
  }
  assert.ok(seen.has('timeline[].masked') && seen.has('enemies[].known.weak') && seen.has('preview.after[].unitId'));
});

test('vista: non dipende dal PRNG di battaglia né dai campi nascosti (stati gemelli ⇒ stessa vista, stessa decisione)', () => {
  const policy = POLICIES.expert({ vampata: 'emergency' });
  for (let i = 0; i < 30; i++) {
    const enc = ['E2', 'E3', 'E4', 'E5'][i % 4];
    const party = enc === 'E5' ? bossParty('typical', true) : { fragments: KEPT };
    let s = createBattle(enc, party, 50 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 25 && !isOver(s); k++) {
      if (unit(s, s.current).side !== 'hero') { s = runEnemyTurn(s).state; continue; }
      // Gemello: altro PRNG, debolezze nascoste diverse, ciclo del nemico spostato.
      const t = JSON.parse(JSON.stringify(s));
      t.rng = [1, 2, 3, 4]; t.seed = 999;
      for (const u of t.units) if (u.side === 'enemy') {
        u.step += 1;
        const hidden = ['physical', 'fire', 'ice', 'lightning', 'light'].filter((el) => !(el in u.revealed));
        if (!(t.party.fragments.F1 === 'kept' && (u.family === 'sordina' || u.family === 'cristallo'))) { u.weak = u.weak.filter((el) => !hidden.includes(el)); u.absorb = u.absorb.filter((el) => !hidden.includes(el)); }
      }
      const v1 = observe(s), v2 = observe(t);
      assert.deepEqual(v2, v1);
      const c1 = { rng: makeRng(k), memory: JSON.parse(JSON.stringify(ctx.memory)), preview: (a) => observePreview(s, a) };
      const c2 = { rng: makeRng(k), memory: JSON.parse(JSON.stringify(ctx.memory)), preview: (a) => observePreview(t, a) };
      const a1 = policy.decide(v1, c1), a2 = policy.decide(v2, c2);
      assert.equal(actionKey(a2), actionKey(a1));
      ctx.preview = c1.preview;
      s = applyAction(s, policy.decide(v1, ctx)).state;
    }
  }
});

test('politiche: funzionano su una vista congelata (non la modificano) e non toccano il PRNG di battaglia', () => {
  const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  for (const [name, mk] of [['random', () => POLICIES.random()], ['greedy', () => POLICIES.greedy()], ['expert', () => POLICIES.expert({ vampata: 'burn' })], ['imperfect', () => POLICIES.imperfect({ vampata: 'emergency' })]]) {
    for (let i = 0; i < 12; i++) {
      const p = mk();
      const frozen = { decide: (view, ctx) => p.decide(freeze(view), ctx) };
      const party = bossParty('zero', true);
      const a = runBattle({ encounterId: 'E5', party, seed: 70 + i, policy: mk(), collectEvents: true });
      const b = runBattle({ encounterId: 'E5', party, seed: 70 + i, policy: frozen, collectEvents: true });
      assert.equal(hashEvents(b.events), hashEvents(a.events), `${name} seed ${70 + i}`);
    }
  }
  // Decidere non consuma il PRNG di battaglia: lo stato resta identico dopo observe + decide + anteprime.
  let s = createBattle('E5', bossParty('typical', true), 5);
  const policy = POLICIES.expert();
  const ctx = { rng: makeRng(1), memory: {}, preview: null };
  for (let k = 0; k < 60 && !isOver(s); k++) {
    if (unit(s, s.current).side !== 'hero') { s = runEnemyTurn(s).state; continue; }
    const before = JSON.stringify(s);
    const cur = s;
    ctx.preview = (a) => observePreview(cur, a);
    const a = policy.decide(observe(s), ctx);
    previewTimeline(s, a);
    assert.equal(JSON.stringify(s), before);
    s = applyAction(s, a).state;
  }
});

test('politica «ignora Timeline e Break»: mai postura, mai Indugio/Sprone, mai supporto ai compagni, mai Vampata', () => {
  const used = new Set();
  let events = [];
  for (let i = 0; i < 40; i++) {
    const r = runBattle({ encounterId: i % 2 ? 'E5' : 'E2', party: i % 2 ? bossParty('zero', true) : {}, seed: 300 + i, policy: POLICIES.greedy(), collectEvents: true });
    events = events.concat(r.events);
  }
  for (const e of events) if (e.type === 'action') used.add(e.abilityId);
  for (const id of ['l_delay', 'l_haste', 'k_cover', 'call', 'l_barrier', 'k_brace']) assert.ok(!used.has(id), `greedy ha usato ${id}`);
  for (const type of ['posture_change', 'vampata', 'controcanto', 'timeline_delay']) assert.equal(events.filter((e) => e.type === type).length, 0, type);
  assert.ok(used.has('l_heal') && used.has('k_strike'));
});

test('politica casuale: sceglie fra le sole mosse legali della vista, col proprio PRNG', () => {
  const view = observe(createBattle('E2', {}, 1));
  const picks = new Set();
  const rng = makeRng(123);
  for (let i = 0; i < 200; i++) picks.add(actionKey(POLICIES.random().decide(view, { rng })));
  assert.ok(picks.size > 5);
  const legal = new Set(view.legalActions.map(actionKey));
  for (const k of picks) assert.ok(legal.has(k));
});
