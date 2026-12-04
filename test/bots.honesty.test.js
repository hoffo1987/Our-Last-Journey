// Onestà dei bot e dell'osservazione: le politiche decidono SOLO dalla vista (observe) e
// dalle regole pubbliche, con un PRNG proprio. Niente stato, niente dati dei nemici,
// niente PRNG di battaglia. Questi test sono il controllo meccanico di quella regola.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBattle, applyAction, runEnemyTurn, observe, observePreview, isOver, actionKey, previewOrdito, getLegalActions } from '../src/combat/index.js';
import { ABILITIES } from '../src/data/combat/abilities.js';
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
  for (const banned of ['ENEMIES', 'ENCOUNTERS', 'nextFloat', 'seedRng', 'cloneState', 'createBattle', 'applyAction', 'runEnemyTurn', 'previewOrdito',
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

test('vista: nessun campo nascosto (PRNG, ciclo del nemico, istanti dell’Ordito, contatore dell’Eclissi)', () => {
  const policy = POLICIES.imperfect({ vampata: 'emergency' });
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    let s = createBattle(i % 2 ? 'E4' : 'E2', i % 2 ? bossParty('typical', true) : { fragments: KEPT }, 600 + i);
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
  assert.ok(seen.has('ordito[].masked') && seen.has('enemies[].known.weak') && seen.has('preview.after[].unitId'));
});

test('vista: non dipende dal PRNG di battaglia né dai campi nascosti (stati gemelli ⇒ stessa vista, stessa decisione)', () => {
  const policy = POLICIES.expert({ vampata: 'emergency' });
  for (let i = 0; i < 30; i++) {
    const enc = ['PROVA', 'E2', 'E3', 'E4'][i % 4];
    const party = enc === 'E4' ? bossParty('typical', true) : { fragments: KEPT };
    let s = createBattle(enc, party, 50 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 25 && !isOver(s); k++) {
      if (unit(s, s.current).side !== 'hero') { s = runEnemyTurn(s).state; continue; }
      // Gemello: altro PRNG, debolezze nascoste diverse, ciclo del nemico spostato.
      const t = JSON.parse(JSON.stringify(s));
      const vedeProssimo = observe(s).notions.includes('prossimoColpo');
      t.rng = [1, 2, 3, 4]; t.seed = 999;
      for (const u of t.units) if (u.side === 'enemy') {
        if (!vedeProssimo) u.step += 1; // con F7 custodito il prossimo colpo è nella vista per Nozione
        const hidden = ['physical', 'fire', 'ice', 'lightning', 'light'].filter((el) => !(el in u.revealed));
        if (t.party.fragments.F1 !== 'kept') { /* F1 custodito: le debolezze di ogni nemico sono nella vista */ u.weak = u.weak.filter((el) => !hidden.includes(el)); u.absorb = u.absorb.filter((el) => !hidden.includes(el)); }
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
      const a = runBattle({ encounterId: 'E4', party, seed: 70 + i, policy: mk(), collectEvents: true });
      const b = runBattle({ encounterId: 'E4', party, seed: 70 + i, policy: frozen, collectEvents: true });
      assert.equal(hashEvents(b.events), hashEvents(a.events), `${name} seed ${70 + i}`);
    }
  }
  // Decidere non consuma il PRNG di battaglia: lo stato resta identico dopo observe + decide + anteprime.
  let s = createBattle('E4', bossParty('typical', true), 5);
  const policy = POLICIES.expert();
  const ctx = { rng: makeRng(1), memory: {}, preview: null };
  for (let k = 0; k < 60 && !isOver(s); k++) {
    if (unit(s, s.current).side !== 'hero') { s = runEnemyTurn(s).state; continue; }
    const before = JSON.stringify(s);
    const cur = s;
    ctx.preview = (a) => observePreview(cur, a);
    const a = policy.decide(observe(s), ctx);
    previewOrdito(s, a);
    assert.equal(JSON.stringify(s), before);
    s = applyAction(s, a).state;
  }
});

// ---- «ignora Ordito e Infranto»: gli handicap sono SOLO quelli dichiarati (TARGET C4, COMBAT_SPEC §13) ----
const ELEMENT_ATTACK = (a) => a.type === 'controcanto' || (a.type === 'ability' && !!ABILITIES[a.id].element);
/** Avvolge una politica e annota ogni decisione insieme alla vista da cui è stata presa. */
function recording(policy, log) {
  return { decide(view, ctx) { const a = policy.decide(view, ctx); log.push({ view, action: a }); return a; } };
}

test('politica «ignora Ordito e Infranto»: handicap dichiarati — mai postura per scelta, mai Indugio/Sprone, mai supporto o difese, mai Vampata', () => {
  const log = [];
  for (let i = 0; i < 40; i++) {
    runBattle({ encounterId: i % 2 ? 'E4' : 'PROVA', party: i % 2 ? bossParty(i % 4 === 1 ? 'zero' : 'typical', true) : {}, seed: 300 + i, policy: recording(POLICIES.greedy(), log) });
  }
  const used = new Set(log.map((d) => d.action.id ?? d.action.type));
  for (const id of ['l_indugio', 'l_sprone', 'k_cover', 'chiama', 'stance', 'embed']) assert.ok(!used.has(id), `greedy ha usato ${id}`);
  assert.ok(used.has('l_heal') && used.has('k_strike'));
});

test('politica «ignora Ordito e Infranto»: nessun handicap in più — usa il Controcanto quando è disponibile', () => {
  // Decisione per decisione (non dipende dalla taratura del boss): se il Controcanto è legale e non
  // segnato dal Registro, e nessuno è sotto la soglia di cura, la politica lo sceglie.
  let controcanti = 0, ready = 0;
  for (let i = 0; i < 40; i++) {
    const log = [];
    const r = runBattle({ encounterId: 'E4', party: bossParty('typical', true), seed: 900 + i, policy: recording(POLICIES.greedy(), log) });
    controcanti += r.metrics.controcanto;
    for (const d of log) {
      if (!d.view.legalActions.some((a) => a.type === 'controcanto' && !a.flagged)) continue;
      ready++;
      const daCurare = d.view.heroes.some((h) => h.alive && h.hp / h.maxHp < 0.35);
      if (!daCurare) assert.equal(d.action.type, 'controcanto', `Controcanto disponibile e non usato da ${d.view.actorId}`);
    }
  }
  assert.ok(ready > 0, 'il Controcanto è stato disponibile');
  assert.ok(controcanti > 0, 'il Controcanto è un attacco: va usato');
  // Senza il patto del falò non esiste: nessun Controcanto.
  assert.equal(runBattle({ encounterId: 'E4', party: bossParty('typical', false), seed: 900, policy: POLICIES.greedy() }).metrics.controcanto, 0);
});
test('politica «ignora Ordito e Infranto»: nessun handicap in più — le debolezze note contano nel danno', () => {
  let s = createBattle('E4', bossParty('typical', true), 11);
  while (s.current !== 'lyra') s = unit(s, s.current).side === 'hero' ? applyAction(s, getLegalActions(s, s.current).find((a) => a.type === 'ability' && ABILITIES[a.id].element)).state : runEnemyTurn(s).state;
  const base = observe(s);
  const pick = (known) => {
    const view = JSON.parse(JSON.stringify(base));
    for (const a of view.legalActions) a.flagged = false;
    view.enemies[0].known = { weak: [], resist: [], absorb: [], neutral: [], ...known };
    return POLICIES.greedy().decide(view, { rng: makeRng(1), memory: {}, preview: null }).id;
  };
  assert.equal(pick({}), 'l_frost', 'niente di noto: il colpo nominale più alto (Brina 1,1)');
  assert.equal(pick({ weak: ['light'] }), 'l_ray', 'Luce debole nota: Raggio 1,0 × 1,3 batte Brina 1,1');
  assert.equal(pick({ resist: ['ice'] }), 'l_ray', 'Ghiaccio resistito noto: Raggio batte Brina dimezzata');
  assert.equal(pick({ weak: ['ice'] }), 'l_frost');
});

test('politica «ignora Ordito e Infranto»: nessun handicap in più — legge il Registro e non ripete la mossa segnata se ha alternative', () => {
  // Decisione singola: Brina segnata ⇒ Raggio; cura segnata ⇒ niente cura dimezzata.
  let s = createBattle('E4', bossParty('typical', true), 11);
  while (s.current !== 'lyra') s = unit(s, s.current).side === 'hero' ? applyAction(s, getLegalActions(s, s.current).find((a) => a.type === 'ability' && ABILITIES[a.id].element)).state : runEnemyTurn(s).state;
  const view = JSON.parse(JSON.stringify(observe(s)));
  for (const a of view.legalActions) a.flagged = a.id === 'l_frost';
  assert.equal(POLICIES.greedy().decide(view, { rng: makeRng(1), memory: {}, preview: null }).id, 'l_ray');
  view.heroes.find((h) => h.id === 'kaelen').hp = 10;
  view.items.tonic = 0;
  view.legalActions = view.legalActions.filter((a) => a.id !== 'tonic');
  for (const a of view.legalActions) a.flagged = a.id === 'l_heal';
  assert.ok(ELEMENT_ATTACK(POLICIES.greedy().decide(view, { rng: makeRng(1), memory: {}, preview: null })), 'cura segnata e nessun Tonico: attacca');
  // In partita: ogni mossa segnata scelta è forzata (nessun altro attacco o Controcanto non segnato).
  let flaggedChosen = 0, decisions = 0, punished = 0;
  for (let i = 0; i < 30; i++) {
    const log = [];
    const r = runBattle({ encounterId: 'E4', party: bossParty(i % 2 ? 'seven' : 'typical', true), seed: 1200 + i, policy: recording(POLICIES.greedy(), log) });
    punished += r.metrics.punished;
    for (const d of log) {
      decisions++;
      if (!d.action.flagged) continue;
      flaggedChosen++;
      const alternatives = d.view.legalActions.filter((a) => !a.flagged && ELEMENT_ATTACK(a));
      assert.deepEqual(alternatives.map((a) => a.id ?? a.type), [], `mossa segnata ${d.action.id ?? d.action.type} scelta da ${d.view.actorId} con alternative`);
    }
  }
  assert.equal(punished, flaggedChosen);
  assert.ok(decisions > 500 && punished / 30 <= 4, `punizioni per battaglia: ${(punished / 30).toFixed(1)} (prima della correzione: 7,6)`);
});

test('politica casuale: sceglie fra le sole mosse legali della vista, col proprio PRNG', () => {
  const view = observe(createBattle('PROVA', {}, 1));
  const picks = new Set();
  const rng = makeRng(123);
  for (let i = 0; i < 200; i++) picks.add(actionKey(POLICIES.random().decide(view, { rng })));
  assert.ok(picks.size > 5);
  const legal = new Set(view.legalActions.map(actionKey));
  for (const k of picks) assert.ok(legal.has(k));
});
