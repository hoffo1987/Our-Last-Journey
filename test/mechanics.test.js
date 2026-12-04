// Test mirati, uno per meccanica. Dove serve confrontare due danni si usano «stati gemelli»:
// identici (stesso PRNG) salvo il campo in esame, così il rapporto dei danni è il moltiplicatore.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBattle, applyAction, runEnemyTurn, observe, observePreview, previewTimeline, getLegalActions, isOver, cloneState,
  chooseEnemyAction, heroStats, embedFromMenu, recoverAfterFight, restAtBrace, exportParty, HIDDEN_NAME,
} from '../src/combat/index.js';
import { RULES } from '../src/data/combat/rules.js';
import { ABILITIES } from '../src/data/combat/abilities.js';
import { tick } from '../src/combat/timeline.js';
import { POLICIES } from '../sim/policies.js';
import { bossParty } from '../sim/scenarios.js';
import { unit, boss, ids, ofType, advanceTo, act, legal, damageTo, drive, step, topUp, phase2, KEPT } from './support/harness.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} atteso ≈ ${b}, ottenuto ${a}`);
const twin = (state, mutate) => { const s = cloneState(state); mutate(s); return s; };
const mains = (state) => legal(state).filter((a) => a.type !== 'embed' && a.type !== 'stance');
const toEnemyTurn = (state) => { let s = state; while (unit(s, s.current).side === 'hero') s = step(s).state; return s; };

// ------------------------------------------------------------------ Risonanza / Infranto
test('Infranto: Risonanza a zero ⇒ colpo annunciato annullato, turno perso, +50 % danni, ricarica', () => {
  const s = createBattle('E2', {}, 3);
  assert.equal(s.current, 'lyra');
  const e1 = unit(s, 'e1');
  assert.equal(e1.shield, 3);
  e1.shield = 1; e1.charging = 's_toll';
  const atBefore = e1.at;
  const frost = { type: 'ability', id: 'l_frost', target: 'e1' };
  const pv = previewTimeline(s, frost);
  const shift = pv.shifts.find((x) => x.unitId === 'e1');
  assert.ok(shift && (shift.delta === null || shift.delta > 0), "l'anteprima mostra il nemico che scivola indietro");
  const r = applyAction(s, frost);
  const b = ofType(r.events, 'broken')[0];
  assert.deepEqual({ targetId: b.targetId, cancelled: b.cancelled }, { targetId: 'e1', cancelled: 's_toll' });
  const e = unit(r.state, 'e1');
  assert.equal(e.broken, true); assert.equal(e.shield, 0); assert.equal(e.charging, null);
  assert.equal(e.at, atBefore + RULES.rank.standard * tick(e.speed), 'spinto indietro di un turno intero');
  assert.deepEqual(ids(previewTimeline(r.state).before).slice(0, 7), ids(pv.after).slice(0, 7));
  // Colpire un Infranto non «incrina» oltre: nessun nuovo evento di Risonanza.
  let st = r.state, restored = null, enemyActedWhileBroken = false;
  while (!restored) {
    if (st.current === 'e1') enemyActedWhileBroken = unit(st, 'e1').broken;
    const res = step(st);
    assert.equal(ofType(res.events, 'resonance_reduced').filter((x) => x.targetId === 'e1').length, 0);
    restored = ofType(res.events, 'resonance_restored').find((x) => x.targetId === 'e1');
    st = topUp(res.state);
    unit(st, 'e1').hp = unit(st, 'e1').maxHp;
  }
  assert.equal(enemyActedWhileBroken, false);
  assert.equal(restored.shield, 3);
  assert.equal(st.current, 'e1');
  assert.equal(unit(st, 'e1').broken, false);
});

test('Infranto e guscio: danni ×1,5 su un Infranto; ×guard finché la Risonanza è intatta', () => {
  const s = createBattle('E2', {}, 11);
  const ray = { type: 'ability', id: 'l_ray', target: 'e1' };
  const open = damageTo(applyAction(twin(s, (x) => { unit(x, 'e1').shield = 0; }), ray).events, 'e1');
  const broken = damageTo(applyAction(twin(s, (x) => { unit(x, 'e1').shield = 0; unit(x, 'e1').broken = true; }), ray).events, 'e1');
  const shelled = damageTo(applyAction(s, ray).events, 'e1');
  near(broken / open, RULES.brokenDamageMult, 0.06, 'Infranto');
  near(shelled / open, unit(s, 'e1').guard, 0.06, 'guscio');
  assert.equal(unit(s, 'e1').guard, 0.4);
});

test('Debolezze: solo i colpi sulla debolezza (o in Frattura) incrinano; gli elementi assorbiti curano', () => {
  const s = createBattle('E3', {}, 5); // e1 rosso: debole ghiaccio, assorbe fuoco
  const frost = applyAction(s, { type: 'ability', id: 'l_frost', target: 'e1' });
  assert.equal(unit(frost.state, 'e1').shield, 2);
  assert.equal(ofType(frost.events, 'damage')[0].relation, 'weak');
  const ray = applyAction(s, { type: 'ability', id: 'l_ray', target: 'e1' });
  assert.equal(unit(ray.state, 'e1').shield, 3);
  const n = advanceTo(s, 'nove');
  unit(n, 'e1').hp = 100;
  const jet = act(n, { type: 'ability', id: 'n_jet', target: 'e1' });
  assert.equal(ofType(jet.events, 'absorb').length, 1);
  assert.ok(unit(jet.state, 'e1').hp > 100, 'il fuoco cura il cristallo rosso');
  assert.equal(damageTo(jet.events, 'e1'), 0);
  assert.equal(unit(jet.state, 'e1').shield, unit(n, 'e1').shield, 'un colpo assorbito non incrina');
  // La vista ricorda ciò che è stato scoperto, non di più.
  const known = observe(frost.state).enemies.find((x) => x.id === 'e1').known;
  assert.deepEqual(known.weak, ['ice']);
  assert.deepEqual(known.absorb, []);
});

// ------------------------------------------------------------------ Posture di Kaelen
test('Posture: Egida provoca, riduce e contrattacca (senza consumare turni né incrinare); Frattura espone', () => {
  const base = topUp(toEnemyTurn(createBattle('E2', {}, 21)));
  const foe = base.current;
  unit(base, foe).shield = 1; unit(base, foe).weak.push('physical');
  const eg = runEnemyTurn(twin(base, (x) => { unit(x, 'kaelen').posture = 'egida'; }));
  const act0 = ofType(eg.events, 'enemy_action')[0];
  assert.equal(act0.provoked, true); assert.deepEqual(act0.targets, ['kaelen']);
  const counter = ofType(eg.events, 'counter');
  assert.equal(counter.length, 1);
  assert.equal(unit(eg.state, foe).shield, 1, 'il contrattacco non incrina nemmeno su una debolezza');
  assert.equal(unit(eg.state, 'kaelen').at, unit(base, 'kaelen').at, 'il contrattacco non sposta Kaelen nella Timeline');
  assert.ok(damageTo(eg.events, foe, { reaction: true }) > 0);
  const fr = runEnemyTurn(twin(base, (x) => { unit(x, 'kaelen').posture = 'frattura'; unit(x, 'kaelen').hp = 100; }));
  assert.equal(ofType(fr.events, 'enemy_action')[0].provoked, false);
  assert.deepEqual(ofType(fr.events, 'enemy_action')[0].targets, ['kaelen'], 'senza provocazione: chi ha meno vita in proporzione');
  assert.equal(ofType(fr.events, 'counter').length, 0);
  near(damageTo(fr.events, 'kaelen') / damageTo(eg.events, 'kaelen'), RULES.frattura.takenMult / RULES.egida.takenMult, 0.12, 'Frattura/Egida');
  const braced = runEnemyTurn(twin(base, (x) => { unit(x, 'kaelen').braced = true; }));
  near(damageTo(braced.events, 'kaelen') / damageTo(eg.events, 'kaelen'), RULES.braceMult, 0.12, 'Saldo');
  const low = (x) => { unit(x, 'kaelen').posture = 'frattura'; unit(x, 'lyra').hp = 60; };
  const plain = runEnemyTurn(twin(base, low));
  const covered = runEnemyTurn(twin(base, (x) => { low(x); unit(x, 'lyra').covered = true; }));
  assert.deepEqual(ofType(plain.events, 'enemy_action')[0].targets, ['lyra']);
  near(damageTo(covered.events, 'lyra') / damageTo(plain.events, 'lyra'), RULES.coverMult, 0.12, 'Dietro di me');
});

test('Posture: il cambio è gratuito, una volta per turno; le abilità seguono la postura; Frattura incrina e fa più male', () => {
  const s = advanceTo(createBattle('E2', {}, 8), 'kaelen');
  const names = (st) => mains(st).map((a) => a.id);
  assert.ok(names(s).includes('k_brace') && names(s).includes('k_cover') && !names(s).includes('k_cleave'));
  const r = act(s, { type: 'stance' });
  assert.equal(r.state.current, 'kaelen');
  assert.equal(r.state.turnCount, s.turnCount);
  assert.equal(unit(r.state, 'kaelen').posture, 'frattura');
  assert.ok(!legal(r.state).some((a) => a.type === 'stance'), 'un solo cambio per turno');
  assert.ok(names(r.state).includes('k_cleave') && !names(r.state).includes('k_brace'));
  assert.deepEqual(ids(previewTimeline(s, { type: 'stance' }).after), ids(previewTimeline(s).before), 'cambiare postura non muove la Timeline');
  const strike = { type: 'ability', id: 'k_strike', target: 'e2' };
  const inEgida = applyAction(s, strike), inFrattura = applyAction(r.state, strike);
  assert.equal(unit(inEgida.state, 'e2').shield, 4);
  assert.equal(unit(inFrattura.state, 'e2').shield, 3, 'in Frattura ogni colpo incrina di 1');
  assert.equal(ofType(inFrattura.events, 'cracked').length, 1);
  const cleave = act(r.state, { type: 'ability', id: 'k_cleave', target: 'e2' });
  assert.equal(unit(cleave.state, 'e2').shield, 2, 'Spaccata: 1 forzato + 1 di Frattura');
  assert.equal(unit(cleave.state, 'kaelen').at, r.state.now + RULES.rank.heavy * tick(10), 'rango pesante');
  const next = advanceTo(inFrattura.state, 'kaelen');
  assert.ok(legal(next).some((a) => a.type === 'stance'), 'al turno dopo si può cambiare di nuovo');
});

// ------------------------------------------------------------------ Overclock di NOVE
test('Overclock: oltre 80 % ⇒ Sfiato forzato con le tre note; il calore moltiplica i danni', () => {
  const s = advanceTo(createBattle('E5', bossParty('zero', false), 4), 'nove');
  const arc = { type: 'ability', id: 'n_arc', target: 'e1' };
  const cold = damageTo(applyAction(twin(s, (x) => { unit(x, 'nove').heat = 0; unit(x, 'e1').shield = 0; unit(x, 'e1').weak = []; }), arc).events, 'e1');
  const hot = damageTo(applyAction(twin(s, (x) => { unit(x, 'nove').heat = 60; unit(x, 'e1').shield = 0; unit(x, 'e1').weak = []; }), arc).events, 'e1');
  near(hot / cold, 1 + 60 * RULES.heat.multPerPoint, 0.05, 'moltiplicatore di calore');
  unit(s, 'nove').heat = 60;
  const r = applyAction(s, arc);
  assert.equal(unit(r.state, 'nove').heat, 90);
  assert.equal(ofType(r.events, 'overheat').length, 1);
  assert.equal(observe(advanceTo(r.state, 'kaelen')).heroes.find((h) => h.id === 'nove').overheated, true);
  let st = r.state, startEv = null;
  while (st.current !== 'nove') { const res = step(st); startEv = ofType(res.events, 'turn_start').find((e) => e.unitId === 'nove') ?? startEv; st = topUp(res.state); }
  assert.equal(startEv.forcedVent, true);
  assert.deepEqual(mains(st), [{ type: 'ability', id: 'n_vent', target: null }], "surriscaldato e non sostenuto: l'unica mossa è lo Sfiato");
  const vent = applyAction(st, mains(st)[0]);
  const sf = ofType(vent.events, 'sfiato')[0];
  assert.equal(sf.forced, true);
  assert.deepEqual(sf.notes, ['E4', 'G4', 'A4']);
  assert.equal(sf.repaired, true, 'Nozione di F5 custodita: lo Sfiato ripara');
  assert.equal(unit(vent.state, 'nove').heat, 0);
  assert.equal(unit(vent.state, 'nove').overheated, false);
  // Senza la Nozione: nessuna riparazione.
  const bare = createBattle('E4', {}, 4);
  const b2 = advanceTo(bare, 'nove'); unit(b2, 'nove').heat = 40;
  const v2 = act(b2, { type: 'ability', id: 'n_vent' });
  assert.equal(ofType(v2.events, 'sfiato')[0].forced, false);
  assert.equal(ofType(v2.events, 'sfiato')[0].repaired, false);
  assert.ok(!mains(advanceTo(bare, 'nove')).some((a) => a.id === 'n_vent'), 'a calore zero lo Sfiato non è offerto');
});

test("Overclock: un'azione di supporto di un compagno regge il calore (niente Sfiato forzato, calore a 70)", () => {
  for (const [hero, match] of [['lyra', { type: 'ability', id: 'l_heal', target: 'nove' }], ['kaelen', { type: 'ability', id: 'call', target: 'nove' }], ['kaelen', { type: 'ability', id: 'k_cover', target: 'nove' }], ['lyra', { type: 'item', id: 'tonic', target: 'nove' }]]) {
    let s = advanceTo(createBattle('E4', {}, 4), 'nove');
    unit(s, 'nove').heat = 70;
    s = topUp(act(s, { type: 'ability', id: 'n_arc', target: 'e1' }).state);
    assert.equal(unit(s, 'nove').overheated, true);
    s = topUp(advanceTo(s, hero));
    const sup = act(s, match);
    assert.deepEqual(ofType(sup.events, 'heat_sustained').map((e) => [e.unitId, e.by]), [['nove', hero]]);
    let st = sup.state, held = ofType(sup.events, 'heat_held')[0] ?? null;
    while (st.current !== 'nove') { const res = step(topUp(st)); held = ofType(res.events, 'heat_held')[0] ?? held; st = res.state; }
    assert.equal(held.heat, RULES.heat.sustainedClamp);
    assert.equal(unit(st, 'nove').overheated, false);
    assert.ok(mains(st).some((a) => a.id === 'n_arc'), 'NOVE agisce normalmente');
  }
});

test('Overclock: chi è surriscaldato subisce di più; il tutorial fa entrare NOVE già a 100 %', () => {
  const base = topUp(toEnemyTurn(createBattle('E4', {}, 2)));
  const setup = (x) => { unit(x, 'kaelen').posture = 'frattura'; unit(x, 'nove').hp = 200; };
  const a = runEnemyTurn(twin(base, setup));
  const b = runEnemyTurn(twin(base, (x) => { setup(x); unit(x, 'nove').overheated = true; unit(x, 'nove').heat = 90; }));
  near(damageTo(b.events, 'nove') / damageTo(a.events, 'nove'), RULES.heat.overheatedTakenMult, 0.12);
});

// ------------------------------------------------------------------ Cadenze Finali
test('Cadenza: la barra si riempie in modo deterministico e le tre Cadenze fanno ciò che dicono', () => {
  const s0 = createBattle('E5', bossParty('seven', false), 6);
  // Guadagni: attacco +10, sulla debolezza +5, supporto +6, colpo subito +12.
  const g = (st, id) => unit(st, id).gauge;
  assert.equal(g(applyAction(s0, { type: 'ability', id: 'l_ray', target: 'e1' }).state, 'lyra'), 10);
  assert.equal(g(applyAction(s0, { type: 'ability', id: 'l_frost', target: 'e1' }).state, 'lyra'), 15);
  assert.equal(g(applyAction(s0, { type: 'ability', id: 'l_heal', target: 'nove' }).state, 'lyra'), 6);
  assert.ok(!mains(s0).some((a) => a.id === 'l_now'), 'Cadenza non offerta sotto 100');
  unit(s0, 'lyra').gauge = 99;
  assert.ok(!mains(s0).some((a) => a.id === 'l_now'));

  // «Passo Avanti» (Kaelen): tre punti di Risonanza, Incrinato, Kaelen saldo.
  const k = advanceTo(createBattle('E5', bossParty('typical', false), 6), 'kaelen');
  unit(k, 'kaelen').gauge = 100; boss(k).shield = 5;
  const step1 = act(k, { type: 'ability', id: 'k_step', target: 'e1' });
  assert.equal(ofType(step1.events, 'cadenza')[0].abilityId, 'k_step');
  assert.equal(boss(step1.state).shield, 2);
  assert.equal(boss(step1.state).cracked, RULES.crackedTurns);
  assert.equal(unit(step1.state, 'kaelen').braced, true);
  assert.equal(unit(step1.state, 'kaelen').gauge, 10, 'azzerata, poi +10 per il colpo');

  // «Adesso» (Lyra): i compagni agiscono subito, nello stesso ordine relativo.
  const l = createBattle('E5', bossParty('typical', false), 6);
  unit(l, 'lyra').gauge = 100;
  const order = ids(previewTimeline(l).before).filter((id) => id === 'kaelen' || id === 'nove');
  const now = { type: 'ability', id: 'l_now', target: null };
  const pv = previewTimeline(l, now);
  const rn = applyAction(l, now);
  assert.deepEqual(ids(pv.after).slice(0, 2), [order[0], order[1]]);
  assert.equal(rn.state.current, order[0]);
  assert.equal(advanceTo(step(rn.state).state, order[1]).turnCount, rn.state.turnCount + 1, 'il secondo compagno agisce subito dopo il primo');
  assert.equal(ofType(rn.events, 'timeline_haste').length, 2);
  // …e più si è «rimandato», più colpisce.
  const lazy = twin(l, (x) => { x.rimando = 400; });
  near(damageTo(applyAction(lazy, now).events, 'e1') / damageTo(rn.events, 'e1'), (1.2 + 0.003 * 400) / 1.2, 0.06, 'rimando');

  // «Cento per Cento» (NOVE): colpisce come a calore pieno e porta il calore a 100.
  const n = advanceTo(createBattle('E5', bossParty('typical', false), 6), 'nove');
  unit(n, 'nove').gauge = 100; unit(n, 'nove').heat = 0;
  const full = act(n, { type: 'ability', id: 'n_full' });
  assert.equal(unit(full.state, 'nove').heat, 100);
  assert.equal(unit(full.state, 'nove').overheated, true);
  assert.ok(damageTo(full.events, 'e1') > 0);
  const weak = twin(n, (x) => { unit(x, 'nove').gauge = 0; });
  const surge = damageTo(act(weak, { type: 'ability', id: 'n_surge' }).events, 'e1');
  near(damageTo(full.events, 'e1') / surge, (1.5 * (1 + 100 * RULES.heat.multPerPoint)) / 0.75, 0.25, 'Cento per Cento vs Scarica a freddo');
});

// ------------------------------------------------------------------ Controcanto
test('Controcanto: serve il patto del falò, i tre in piedi e mezza Cadenza ciascuno', () => {
  const party = (pact, gauge = 60) => ({ ...bossParty('typical', pact), heroes: { kaelen: { gauge }, lyra: { gauge }, nove: { gauge } } });
  const has = (st) => legal(st).some((a) => a.type === 'controcanto');
  assert.equal(has(createBattle('E5', party(false), 1)), false, 'senza patto: mai');
  assert.equal(has(createBattle('E5', party(true, 49)), 1), false, 'Cadenza insufficiente');
  const s = createBattle('E5', party(true), 1);
  assert.equal(has(s), true);
  assert.equal(observe(s).controcanto.ready, true);
  assert.equal(has(twin(s, (x) => { const n = unit(x, 'nove'); n.alive = false; n.hp = 0; })), false, 'uno dei tre a terra');
  boss(s).shield = 5;
  const r = act(s, { type: 'controcanto', target: 'e1' });
  assert.equal(ofType(r.events, 'controcanto').length, 1);
  assert.deepEqual(ofType(r.events, 'damage').filter((e) => !e.reaction).map((e) => e.sourceId), ['kaelen', 'lyra', 'nove']);
  for (const h of ['kaelen', 'lyra', 'nove']) assert.equal(unit(r.state, h).gauge, 60 - RULES.controcanto.gaugeCost + RULES.cadenza.onAttack);
  assert.equal(unit(r.state, 'kaelen').posture, 'frattura');
  assert.equal(boss(r.state).shield, 2, '2 forzati + 1 di Frattura, solo il primo colpo incrina');
  assert.equal(unit(r.state, 'lyra').at, s.now + RULES.rank.heavy * tick(unit(s, 'lyra').speed), 'rango pesante');
  assert.equal(has(r.state), false);
});

test('Controcanto: al più due volte per scontro, e la vista dice quante ne restano', () => {
  const full = (st) => twin(st, (x) => { for (const h of ['kaelen', 'lyra', 'nove']) unit(x, h).gauge = 100; });
  const has = (st) => legal(st).some((a) => a.type === 'controcanto');
  let s = full(createBattle('E5', bossParty('typical', true), 3));
  assert.equal(RULES.controcanto.perBattle, 2);
  assert.equal(observe(s).controcanto.usesLeft, 2);
  for (let n = 1; n <= RULES.controcanto.perBattle; n++) {
    assert.equal(has(s), true, `Controcanto n. ${n} disponibile`);
    s = act(s, { type: 'controcanto', target: 'e1' }).state;
    assert.equal(s.controcantoUses, n);
    s = full(s);
    while (unit(s, s.current).side !== 'hero') s = step(s).state;
    s = full(s);
    assert.equal(observe(s).controcanto.usesLeft, RULES.controcanto.perBattle - n);
  }
  assert.equal(has(s), false, 'il terzo non è una mossa legale, anche a Cadenza piena');
  assert.equal(observe(s).controcanto.ready, false);
  assert.throws(() => applyAction(s, { type: 'controcanto', target: 'e1' }));
  // Senza patto non ce n'è nessuno da contare.
  assert.equal(observe(createBattle('E5', bossParty('typical', false), 3)).controcanto.usesLeft, 0);
});

test('Controcanto: tre colpi leggeri — fa meno danno della Cadenza di Kaelen, il suo valore è ciò che tiene', () => {
  const sum = RULES.controcanto.hits.reduce((a, h) => a + h.power, 0);
  assert.ok(sum <= ABILITIES.k_step.power, `somma delle potenze ${sum} ≤ Passo Avanti ${ABILITIES.k_step.power}`);
  assert.deepEqual(RULES.controcanto.hits.map((h) => h.hero), ['kaelen', 'lyra', 'nove']);
  assert.equal(RULES.controcanto.forcedBreak, 2);
});

test("Controcanto in Fase 2: dissolve lo stadio d'Eclissi, richiama i cancellati, concede due turni limpidi", () => {
  const p = { ...bossParty('typical', true), heroes: { kaelen: { gauge: 0 }, lyra: { gauge: 0 }, nove: { gauge: 0 } } };
  let { state: s } = phase2(p);
  for (const h of ['kaelen', 'lyra', 'nove']) unit(s, h).gauge = 50;
  s.eclipse = { stage: 3, counter: 6, sinceErase: 0 };
  const other = ['kaelen', 'lyra', 'nove'].find((h) => h !== s.current);
  unit(s, other).erased = true;
  assert.equal(legal(s).some((a) => a.type === 'controcanto'), true, 'un eroe cancellato è ancora in piedi: il Controcanto lo richiama');
  const r = act(s, { type: 'controcanto', target: 'e1' });
  assert.deepEqual(ofType(r.events, 'eclipse_dissolved'), [{ type: 'eclipse_dissolved', from: 3 }]);
  assert.deepEqual(ofType(r.events, 'hero_called').map((e) => [e.heroId, e.by]), [[other, 'controcanto']]);
  assert.equal(r.state.eclipse.stage, 0);
  assert.equal(observe(r.state).timeline.some((x) => x.masked), false);
  // La Penombra ritorna al terzo turno di Malakor dopo il Controcanto, non prima.
  let st = r.state, bossTurns = 0, returnedAt = null;
  while (returnedAt === null && bossTurns < 6) {
    const res = step(topUp(st));
    for (const e of res.events) {
      if (e.type === 'turn_start' && e.unitId === 'e1') bossTurns++;
      if (e.type === 'eclipse_stage') returnedAt = bossTurns + 1; // l'evento precede il turn_start dello stesso turno
    }
    st = res.state;
    boss(st).shield = boss(st).maxShield; boss(st).broken = false;
  }
  assert.equal(returnedAt, RULES.eclipse.dissolveRespite + 1);
});

// ------------------------------------------------------------------ Frammenti
test('Frammenti custoditi: Nozioni attive (vista, anteprima, barriere, contrattacco) e Àncore', () => {
  const v0 = observe(createBattle('E5', bossParty('zero', false), 1));
  assert.equal(v0.notions.length, 6);
  assert.equal(v0.timeline.length, 9, 'F2 custodito: nona casella');
  assert.equal(v0.enemies[0].hp, 1850, 'F3 custodito: vita del boss leggibile');
  assert.equal(v0.eclipse.anchors, 7);
  const v7 = observe(createBattle('E5', bossParty('seven', false), 1));
  assert.deepEqual(v7.notions, []);
  assert.equal(v7.timeline.length, 8);
  assert.equal(v7.enemies[0].hp, null);
  assert.equal(v7.enemies[0].maxHp, null);
  assert.equal(v7.eclipse.anchors, 0);
  // F1: debolezze delle Sordine.
  assert.deepEqual(observe(createBattle('E2', { fragments: { F1: 'kept' } }, 1)).enemies[0].known.weak, ['ice', 'fire']);
  assert.deepEqual(observe(createBattle('E2', {}, 1)).enemies[0].known.weak, []);
  // Un Frammento non ancora ottenibile a quel punto della storia è ignorato.
  assert.equal(observe(createBattle('E2', { fragments: KEPT }, 1)).fragments.F5, 'missing');
  // F4: barriere più lunghe.
  const bar = (p) => ofType(applyAction(createBattle('E5', p, 1), { type: 'ability', id: 'l_barrier', target: 'kaelen' }).events, 'barrier')[0];
  assert.equal(bar(bossParty('zero', false)).turns, 4);
  assert.equal(bar(bossParty('seven', false)).turns, 2);
  assert.equal(bar(bossParty('seven', false)).amount, 70);
  // F6: contrattacco doppio.
  const base = topUp(toEnemyTurn(createBattle('E4', { fragments: { F1: 'kept' } }, 2)));
  const plain = runEnemyTurn(base);
  const strong = runEnemyTurn(twin(base, (x) => { x.party.fragments.F6 = 'kept'; }));
  near(damageTo(strong.events, 'e1', { reaction: true }) / damageTo(plain.events, 'e1', { reaction: true }), 2, 0.2, 'contrattacco');
});

test('Barriera: assorbe i danni fino alla sua quantità e scade dopo i turni del portatore', () => {
  let s = advanceTo(createBattle('E4', {}, 2), 'lyra');
  const cast = act(topUp(s), { type: 'ability', id: 'l_barrier', target: 'kaelen' });
  assert.deepEqual(ofType(cast.events, 'barrier'), [{ type: 'barrier', targetId: 'kaelen', amount: 70, turns: 2 }]);
  s = toEnemyTurn(cast.state);
  while (chooseEnemyAction(s, unit(s, s.current)).charge) s = toEnemyTurn(runEnemyTurn(s).state); // salta il turno d'annuncio
  unit(s, 'kaelen').barrier = { amount: 30, turns: 1 };
  const hpBefore = unit(s, 'kaelen').hp;
  const hit = runEnemyTurn(s);
  const d = ofType(hit.events, 'damage').find((e) => e.targetId === 'kaelen');
  assert.ok(d.absorbedByBarrier > 0);
  assert.equal(unit(hit.state, 'kaelen').hp, hpBefore - d.amount);
  const ghost = twin(s, (x) => { unit(x, 'kaelen').barrier = null; });
  assert.equal(ofType(runEnemyTurn(ghost).events, 'damage').find((e) => e.targetId === 'kaelen').amount, d.amount + d.absorbedByBarrier);
  let st = act(advanceTo(createBattle('E4', {}, 2), 'lyra'), { type: 'ability', id: 'l_barrier', target: 'lyra' }).state, lyraTurns = 0;
  while (unit(st, 'lyra').barrier) {
    const res = step(topUp(st), st.current === 'lyra' ? { type: 'ability', id: 'l_ray' } : null);
    if (ofType(res.events, 'turn_start').some((e) => e.unitId === 'lyra')) lyraTurns++;
    st = res.state;
    if (unit(st, 'lyra').barrier) unit(st, 'lyra').barrier.amount = 70;
    assert.ok(lyraTurns < 6);
  }
  assert.equal(lyraTurns, 3, 'copre due turni interi del portatore, scade all’inizio del terzo');
});

test('Incastonare dal menu: circa un livello + sfumatura, Nozione spenta, nessuna Vampata né costo', () => {
  const st = heroStats('kaelen', { F1: 'kaelen' });
  assert.equal(st.maxHp, Math.round(340 * 1.13));
  assert.equal(st.atk, Math.round(30 * 1.03 * 10) / 10);
  assert.equal(heroStats('lyra', { F2: 'lyra' }).speed, 13);
  near(heroStats('kaelen', { F7: 'kaelen' }).crit, 0.2, 1e-9);
  assert.equal(heroStats('nove', { F3: 'nove' }).cadGain, 1.25);
  const p = embedFromMenu({ fragments: KEPT }, 'F2', 'lyra');
  assert.equal(p.fragments.F2, 'lyra');
  assert.throws(() => embedFromMenu(p, 'F2', 'nove'), /non custodito/);
  const s = createBattle('E5', p, 1);
  assert.equal(unit(s, 'lyra').speed, 13);
  assert.ok(!observe(s).notions.includes('extraSlot'));
  assert.equal(boss(s).notes, 0);
  assert.equal(boss(s).rage, 1);
  assert.equal(legal(s).filter((a) => a.type === 'embed').length, 6);
});

test('Vampata (Fase 1): azione gratuita, una per turno, ripristino completo; il Frammento entra nel Registro', () => {
  const s = createBattle('E5', bossParty('zero', false), 1);
  assert.equal(legal(s).filter((a) => a.type === 'embed').length, 7);
  unit(s, 'lyra').hp = 9;
  const pvBefore = ids(previewTimeline(s).before);
  const r = act(s, { type: 'embed', fragment: 'F4' });
  const L = unit(r.state, 'lyra');
  assert.equal(r.state.current, 'lyra', 'non chiude il turno');
  assert.equal(r.state.turnCount, s.turnCount);
  assert.equal(L.hp, L.maxHp);
  assert.equal(L.maxHp, Math.round(225 * 1.03));
  assert.equal(L.def, Math.round(15 * 1.13 * 10) / 10);
  assert.equal(L.clarity, RULES.eclipse.clarityTurns);
  assert.equal(r.state.party.fragments.F4, 'lyra');
  assert.deepEqual(ofType(r.events, 'fragment_embedded'), [{ type: 'fragment_embedded', fragment: 'F4', heroId: 'lyra', inBattle: true }]);
  assert.equal(ofType(r.events, 'vampata').length, 1);
  assert.deepEqual(ofType(r.events, 'registro_burn'), [{ type: 'registro_burn', fragment: 'F4', notes: 1 }]);
  assert.equal(boss(r.state).rage, 1 + RULES.registro.notePower);
  assert.equal(legal(r.state).some((a) => a.type === 'embed'), false, 'al massimo una Vampata per turno');
  assert.deepEqual(ids(previewTimeline(r.state).before), pvBefore, 'F4 non tocca la velocità: Timeline invariata');
  const v = observe(r.state);
  assert.ok(!v.notions.includes('longBarrier'), 'la Nozione si spegne');
  assert.equal(v.eclipse.anchors, 6, "un'Àncora in meno");
  const next = advanceTo(act(r.state, { type: 'ability', id: 'l_ray', target: 'e1' }).state, 'kaelen');
  assert.equal(legal(next).filter((a) => a.type === 'embed').length, 6, 'al turno seguente si può bruciare ancora');
  // F2 dà velocità: l'anteprima dell'incastonatura lo mostra prima di confermare.
  const pv = previewTimeline(s, { type: 'embed', fragment: 'F2' });
  const real = act(s, { type: 'embed', fragment: 'F2' });
  assert.deepEqual(ids(pv.after), ids(previewTimeline(real.state, null, { slots: pv.after.length }).before));
  assert.equal(observe(real.state).timeline.length, 8, 'F2 bruciato: la nona casella sparisce');
});

test("Vampata (Fase 2): nutre l'Eclissi e rende Malakor più forte; chi brucia vede chiaro per due turni", () => {
  let { state: s } = phase2(bossParty('zero', false));
  s.eclipse = { stage: 2, counter: 3, sinceErase: 0 };
  const me = s.current;
  assert.equal(observe(s).eclipse.effectiveStage, 2);
  const r = act(s, { type: 'embed', fragment: 'F7' });
  assert.deepEqual(ofType(r.events, 'eclipse_fed'), [{ type: 'eclipse_fed', fragment: 'F7', counter: 3 + RULES.eclipse.vampataAdvance, rage: 1 + RULES.eclipse.vampataRage }]);
  assert.equal(ofType(r.events, 'registro_burn').length, 0);
  const v = observe(r.state);
  assert.deepEqual([v.eclipse.stage, v.eclipse.effectiveStage, v.eclipse.clear], [2, 0, true]);
  assert.equal(v.timeline.some((x) => x.masked), false);
  assert.notEqual(v.enemies[0].shield, null);
  assert.ok(v.legalActions.every((a) => a.name !== HIDDEN_NAME));
  // Secondo turno: ancora chiaro. Terzo: di nuovo buio.
  let st = step(r.state).state, seen = [];
  while (seen.length < 2) {
    st = topUp(st);
    if (st.current === me) seen.push(observe(st).eclipse.clear);
    st = step(st).state;
    for (const h of st.units) h.erased = false;
  }
  assert.deepEqual(seen, [true, false]);
  assert.ok(st.eclipse.stage === 3, 'il contatore avanzato porta alla Totalità');
});

// ------------------------------------------------------------------ Malakor, Fase 1: il Registro
test('Registro: ripetere la propria ultima mossa ⇒ segnalata, dimezzata, non incrina, Confutazione, +1 Nota', () => {
  let s = createBattle('E5', bossParty('typical', false), 3);
  assert.equal(observe(s).registro.active, true);
  const frost = { type: 'ability', id: 'l_frost', target: 'e1' };
  const first = applyAction(s, frost);
  assert.deepEqual(ofType(first.events, 'registro_note'), [{ type: 'registro_note', heroId: 'lyra', key: 'l_frost' }]);
  assert.equal(boss(first.state).shield, 4);
  s = first.state;
  while (s.current !== 'lyra') s = step(topUp(s), s.current === 'kaelen' ? { type: 'ability', id: 'k_brace' } : s.current === 'nove' ? { type: 'ability', id: 'call', target: 'lyra' } : null).state;
  s = topUp(s);
  const v = observe(s);
  assert.equal(v.heroes.find((h) => h.id === 'lyra').lastAction, 'l_frost');
  assert.deepEqual(v.legalActions.filter((a) => a.flagged).map((a) => a.id), ['l_frost'], 'la mossa schedata è segnalata prima di sceglierla');
  const notes = boss(s).notes, shield = boss(s).shield, at = boss(s).at;
  const again = applyAction(s, frost);
  assert.equal(ofType(again.events, 'registro_punish')[0].notes, notes + 1);
  assert.equal(boss(again.state).notes, notes + 1);
  near(boss(again.state).rage, 1 + (notes + 1) * RULES.registro.notePower, 1e-9);
  assert.equal(boss(again.state).shield, shield, 'una mossa ripetuta non incrina');
  const conf = ofType(again.events, 'enemy_action').find((e) => e.abilityId === 'm_confutazione');
  assert.deepEqual(conf.targets, ['lyra']);
  assert.ok(damageTo(again.events, 'lyra', { reaction: true }) > 0);
  assert.equal(boss(again.state).at, at, 'la Confutazione è una reazione: non consuma turni');
  assert.equal(boss(again.state).step, boss(s).step, 'né avanza il suo ciclo');
  const fresh = applyAction(twin(s, (x) => { x.registro.lyra = 'l_ray'; }), frost);
  near(damageTo(again.events, 'e1') / damageTo(fresh.events, 'e1'), RULES.registro.effectMult, 0.06, 'effetto dimezzato');
  assert.equal(ofType(fresh.events, 'enemy_action').length, 0);
  // Anche le cure ripetute sono dimezzate.
  const heal = { type: 'ability', id: 'l_heal', target: 'kaelen' };
  const hurt = twin(s, (x) => { unit(x, 'kaelen').hp = 100; x.registro.lyra = 'l_heal'; });
  assert.equal(ofType(applyAction(hurt, heal).events, 'heal')[0].amount, 30);
  assert.equal(ofType(applyAction(twin(hurt, (x) => { x.registro.lyra = 'l_ray'; }), heal).events, 'heal')[0].amount, 60);
});

test('Malakor: ciclo leggibile, colpi pesanti annunciati un turno prima e visibili nella Timeline', () => {
  let s = createBattle('E5', bossParty('typical', false), 12);
  const seq = [];
  let sawTelegraphInView = 0;
  while (seq.length < 16) {
    s = topUp(s);
    boss(s).notes = 0; boss(s).rage = 1;
    if (s.current === 'e1') {
      const choice = chooseEnemyAction(s, boss(s));
      const res = runEnemyTurn(s);
      const ev = res.events.find((e) => e.type === 'telegraph' || e.type === 'enemy_action');
      assert.equal(ev.abilityId, choice.abilityId, "chooseEnemyAction è l'azione eseguita");
      seq.push(`${ev.type === 'telegraph' ? 'annuncia:' : ''}${ev.abilityId}`);
      s = res.state;
    } else {
      const v = observe(s);
      if (boss(s).charging) {
        const slot = v.timeline.find((x) => x.unitId === 'e1');
        assert.equal(slot.telegraph.abilityId, boss(s).charging);
        assert.equal(v.enemies[0].telegraph.name.length > 0, true);
        sawTelegraphInView++;
      } else assert.equal(v.enemies[0].telegraph, null);
      // Mosse che non incrinano e non si ripetono.
      const l = mains(s).filter((a) => !a.flagged);
      const pick = s.current === 'kaelen' ? (v.heroes[0].lastAction === 'k_brace' ? { id: 'k_cover' } : { id: 'k_brace' })
        : s.current === 'lyra' ? (v.heroes[1].lastAction === 'l_heal' ? { id: 'l_barrier' } : { id: 'l_heal' })
          : (v.heroes[2].lastAction === 'call' ? { id: 'tonic' } : { id: 'call' });
      s.party.items.tonic = 2;
      s = applyAction(s, l.find((a) => a.id === pick.id)).state;
    }
  }
  const cycle = ['m_postilla', 'm_chiosa', 'annuncia:m_sentenza', 'm_sentenza', 'm_postilla', 'm_chiosa', 'annuncia:m_cancellatura', 'm_cancellatura'];
  assert.deepEqual(seq, [...cycle, ...cycle]);
  assert.ok(sawTelegraphInView >= 4);
});

test('Cambio fase: Malakor conserva il posto nella Timeline; Note, rancore e colpo in carica svaniscono; scende la Penombra', () => {
  const s = advanceTo(createBattle('E5', bossParty('typical', true), 7), 'kaelen');
  const b = boss(s);
  b.hp = 1; b.notes = 3; b.rage = 1.36; b.charging = 'm_sentenza';
  const at = b.at;
  const strike = { type: 'ability', id: 'k_strike', target: 'e1' };
  const pv = previewTimeline(s, strike);
  const r = applyAction(s, strike);
  assert.deepEqual(ofType(r.events, 'phase_change').map((e) => [e.phase, e.name]), [[1, 'Colui che non ha ieri']]);
  const nb = boss(r.state);
  assert.deepEqual([nb.at, nb.hp, nb.maxHp, nb.notes, nb.rage, nb.charging, nb.shield, nb.phase], [at, 1500, 1500, 0, 1, null, 4, 1]);
  assert.deepEqual(nb.weak, ['lightning', 'physical']);
  assert.equal(r.state.over, null);
  assert.deepEqual(ids(previewTimeline(r.state).before), ids(pv.after), "l'anteprima vista prima del colpo resta vera");
  assert.deepEqual(ofType(r.events, 'eclipse_stage'), [{ type: 'eclipse_stage', stage: 1 }]);
  assert.equal(observe(r.state).registro.active, false);
  assert.ok(observe(r.state).legalActions.every((a) => !a.flagged));
  // Battere la Fase 2 chiude la battaglia.
  const end = advanceTo(topUp(r.state), 'kaelen');
  boss(end).hp = 1;
  const fin = applyAction(end, strike);
  assert.equal(fin.state.over, 'victory');
  assert.equal(ofType(fin.events, 'battle_end')[0].result, 'victory');
  assert.equal(isOver(fin.state), true);
});

// ------------------------------------------------------------------ Malakor, Fase 2: l'Eclissi
test('Eclissi — Penombra: le caselle oltre le Àncore sono mascherate (anche nell’anteprima), la prima mai', () => {
  for (const [set, anchors, slots] of [['seven', 0, 8], ['typical', 4, 8], ['zero', 7, 9]]) {
    const { state: s } = phase2(bossParty(set, false));
    assert.equal(s.eclipse.stage, 1);
    const v = observe(s);
    const raw = previewTimeline(s).before;
    assert.equal(v.timeline.length, slots);
    v.timeline.forEach((slot, i) => {
      const visible = i < 1 + anchors;
      assert.equal(slot.masked, !visible, `${set}: casella ${i}`);
      if (visible) assert.equal(slot.unitId, raw[i].unitId);
      else assert.deepEqual(slot, { slot: i, masked: true, unitId: null, side: null, telegraph: null });
    });
    const a = mains(s)[0];
    const after = observePreview(s, a).after;
    const rawAfter = previewTimeline(s, a).after;
    after.forEach((slot, i) => {
      assert.equal(slot.masked, i >= anchors, `${set}: anteprima, casella ${i}`);
      if (!slot.masked) assert.equal(slot.unitId, rawAfter[i].unitId);
    });
  }
});

test("Eclissi — Ombra: nomi, vita, Risonanza, debolezze e nome del colpo annunciato spariscono; l'ordine dei comandi no", () => {
  const { state: s0 } = phase2(bossParty('zero', false));
  const clear = observe(twin(s0, (x) => { x.eclipse.stage = 0; }));
  const s = twin(s0, (x) => { x.eclipse.stage = 2; boss(x).charging = 'm_aurora'; boss(x).revealed = { lightning: 'weak' }; });
  const v = observe(s);
  const e = v.enemies[0];
  assert.deepEqual([e.hp, e.maxHp, e.shield, e.maxShield, e.known], [null, null, null, null, null]);
  assert.deepEqual(e.telegraph, { abilityId: null, name: HIDDEN_NAME, area: 'all' }, 'si vede che arriva un colpo su tutti, non quale');
  assert.ok(v.legalActions.length > 5);
  assert.ok(v.legalActions.every((a) => a.name === HIDDEN_NAME));
  assert.deepEqual(v.legalActions.map((a) => [a.type, a.id ?? a.fragment ?? null, a.target ?? null]), clear.legalActions.map((a) => [a.type, a.id ?? a.fragment ?? null, a.target ?? null]));
  assert.ok(clear.legalActions.every((a) => a.name !== HIDDEN_NAME));
  assert.equal(clear.enemies[0].hp, 1500);
  // I comandi funzionano anche al buio.
  assert.doesNotThrow(() => applyAction(s, mains(s)[0]));
  // Nulla di nascosto trapela in nessun campo della vista.
  const text = JSON.stringify(v);
  assert.ok(!text.includes('m_aurora') && !text.includes('Aurora') && !text.includes('"rng"') && !text.includes('"seed"'));
});

test('Eclissi — Totalità: cancella chi ha agito per ultimo finché un compagno non lo chiama; mai un eroe rimasto solo', () => {
  const { state: s0 } = phase2(bossParty('typical', false));
  let s = twin(s0, (x) => { x.eclipse = { stage: 2, counter: 4, sinceErase: 0 }; });
  let erased = null, lastActor = null;
  while (!erased) {
    s = topUp(s);
    if (unit(s, s.current).side === 'hero') lastActor = s.current;
    const res = step(s);
    erased = ofType(res.events, 'hero_erased')[0]?.heroId ?? null;
    if (erased) assert.deepEqual(ofType(res.events, 'eclipse_stage'), [{ type: 'eclipse_stage', stage: 3 }]);
    s = res.state;
  }
  assert.equal(erased, lastActor);
  s = topUp(s);
  // Un compagno che agisce senza chiamarlo non lo libera; il cancellato può solo tacere.
  while (s.current !== erased) s = step(topUp(s)).state;
  assert.deepEqual(legal(s), [{ type: 'pass' }]);
  const v = observe(s);
  assert.equal(v.heroes.find((h) => h.id === erased).name, null);
  assert.equal(v.heroes.find((h) => h.id === erased).erased, true);
  const passed = act(s, { type: 'pass' });
  assert.deepEqual(ofType(passed.events, 'turn_skipped'), [{ type: 'turn_skipped', unitId: erased, reason: 'erased' }]);
  s = passed.state;
  while (unit(s, s.current).side !== 'hero' || s.current === erased) s = step(topUp(s)).state;
  const caller = s.current;
  const called = act(topUp(s), { type: 'ability', id: 'call', target: erased });
  assert.deepEqual(ofType(called.events, 'hero_called'), [{ type: 'hero_called', heroId: erased, by: caller }]);
  assert.equal(unit(called.state, erased).gauge >= 10, true, '«Chiama» dà anche un po’ di Cadenza');
  s = called.state;
  while (s.current !== erased) { s = topUp(s); for (const h of s.units) if (h.id !== erased) h.erased = false; s = step(s).state; }
  if (!unit(s, erased).erased) assert.ok(mains(s).length > 1, 'richiamato: torna ad agire');

  // Un eroe rimasto solo non viene mai cancellato.
  let solo = twin(s0, (x) => {
    x.eclipse = { stage: 2, counter: 4, sinceErase: 0 };
    for (const id of ['lyra', 'nove']) { const u = unit(x, id); u.alive = false; u.hp = 0; }
    x.heroHpFloor = 1; x.party.items.ember = 0;
  });
  let events = [];
  for (let i = 0; i < 40 && !isOver(solo); i++) { const res = step(solo); events.push(...res.events); solo = res.state; solo.heroHpFloor = 1; boss(solo).hp = boss(solo).maxHp; }
  assert.equal(solo.eclipse.stage, 3);
  assert.equal(ofType(events, 'hero_erased').length, 0);
  assert.equal(ofType(events, 'turn_skipped').length, 0);
});

// ------------------------------------------------------------------ Incontri
test('E1, primo tempo: Kaelen solo con due comandi; finisce al 15 % per costruzione e non può cadere', () => {
  for (let seed = 0; seed < 150; seed++) {
    let s = createBattle('E1', {}, seed);
    assert.deepEqual([...new Set(legal(s).map((a) => a.id))].sort(), ['k_brace', 'k_strike']);
    assert.equal(observe(s).heroes.length, 1);
    assert.equal(observe(s).enemies[0].telegraph, null);
    const pol = seed % 3 === 0 ? POLICIES.random() : seed % 3 === 1 ? { decide: (v) => v.legalActions.find((a) => a.id === 'k_strike') } : { decide: (v) => v.legalActions.find((a) => a.id === 'k_brace') };
    let minHp = Infinity;
    const r = drive(s, { decide: (v, c) => { minHp = Math.min(minHp, v.heroes[0].hp); return pol.decide(v, c); } }, seed, (ev) => ev.some((e) => e.type === 'wave_start' && e.wave === 1));
    assert.equal(r.reached, true, `seed ${seed}: il primo tempo deve concludersi`);
    assert.equal(unit(r.state, 'kaelen').hp, Math.round(340 * 0.15), `seed ${seed}`);
    assert.equal(unit(r.state, 'kaelen').alive, true);
    assert.ok(r.events.some((e) => e.type === 'telegraph' && e.abilityId === 's_first_toll'), 'il colpo è annunciato');
    assert.ok(r.events.some((e) => e.type === 'damage' && e.scripted && e.targetId === 'kaelen'));
    assert.equal(r.events.filter((e) => e.type === 'ko' && e.side === 'hero').length, 0);
    // Secondo tempo: entra Lyra e agisce subito; una Sordina sta già caricando (visibile).
    assert.equal(r.state.current, 'lyra');
    const v = observe(r.state);
    assert.equal(v.heroes.length, 2);
    assert.equal(v.enemies.filter((e) => e.telegraph).length, 1);
    assert.ok(v.timeline.some((x) => x.telegraph));
  }
});

test('E1, terzo e quarto tempo: NOVE entra con un colpo enorme e surriscaldato; poi il Campanaro', () => {
  const s = createBattle('E1', {}, 42);
  const r = drive(s, POLICIES.expert(), 42, (ev) => ev.some((e) => e.type === 'wave_start' && e.wave === 2));
  assert.equal(r.reached, true);
  const tail = r.events.slice(r.events.findIndex((e) => e.type === 'wave_start' && e.wave === 2));
  assert.deepEqual(ofType(tail, 'entrance'), [{ type: 'entrance', heroId: 'nove' }]);
  const scripted = tail.filter((e) => e.type === 'damage' && e.scripted);
  assert.equal(scripted.length, 3);
  for (const d of scripted) assert.equal(d.amount, Math.floor(150 * 0.6));
  assert.equal(r.state.current, 'nove');
  assert.equal(unit(r.state, 'nove').heat, 100);
  assert.deepEqual(mains(r.state).map((a) => a.id), ['n_vent'], 'la prima mossa di NOVE è lo Sfiato: tre note');
  const r2 = drive(r.state, POLICIES.expert(), 43, (ev) => ev.some((e) => e.type === 'wave_start' && e.wave === 3));
  assert.equal(r2.reached, true);
  assert.deepEqual(observe(r2.state).enemies.map((e) => e.name), ['Campanaro Sordo']);
  const r3 = drive(r2.state, POLICIES.expert(), 44, () => false);
  assert.equal(r3.state.over, 'victory');
});

test('E3: ogni Sordina di cristallo assorbe un elemento ed è debole a un altro', () => {
  const s = createBattle('E3', {}, 1);
  const rel = Object.fromEntries(s.units.filter((u) => u.side === 'enemy').map((u) => [u.defId, [u.absorb[0], u.weak[0]]]));
  assert.deepEqual(rel, { cristallo_rosso: ['fire', 'ice'], cristallo_giallo: ['lightning', 'fire'], cristallo_azzurro: ['ice', 'lightning'] });
  assert.deepEqual(observe(s).enemies.map((e) => e.known.absorb.length), [0, 0, 0], 'da scoprire giocando');
});

test('Vita tra gli scontri: si conserva con recupero del 30 %; la Brace ripristina tutto; chi veglia entra con mezza Cadenza', () => {
  const s = createBattle('E2', {}, 1);
  unit(s, 'kaelen').hp = 100; unit(s, 'kaelen').gauge = 40;
  const l = unit(s, 'lyra'); l.hp = 0; l.alive = false;
  s.party.items.tonic = 0;
  const out = exportParty(s);
  assert.deepEqual(out.heroes.kaelen, { hp: 100, gauge: 40 });
  const rec = recoverAfterFight(out);
  assert.equal(rec.heroes.kaelen.hp, 100 + Math.round(340 * 0.3));
  assert.equal(rec.heroes.lyra.hp, Math.round(225 * 0.3), 'chi è a terra si rialza al 30 %');
  assert.equal(rec.heroes.nove.hp, 265, 'mai oltre il massimo');
  assert.equal(rec.heroes.kaelen.gauge, 40);
  assert.equal(rec.items.tonic, 0, 'i consumabili non tornano tra uno scontro e l’altro');
  const next = createBattle('E3', rec, 2);
  assert.equal(unit(next, 'kaelen').hp, rec.heroes.kaelen.hp);
  assert.equal(unit(next, 'kaelen').gauge, 40);
  const rest = restAtBrace(rec, { pact: true, vigil: 'nove' });
  assert.deepEqual(rest.items, { tonic: 2, ember: 1 });
  const b = createBattle('E5', rest, 3);
  assert.deepEqual(['kaelen', 'lyra', 'nove'].map((h) => [unit(b, h).hp === unit(b, h).maxHp, unit(b, h).gauge]), [[true, 0], [true, 0], [true, 50]]);
  assert.equal(observe(b).controcanto.unlocked, true);
});

test('Oggetti: Tonico cura (rapido), Scintilla rialza un caduto e lo rimette in Timeline', () => {
  const s = topUp(advanceTo(createBattle('E4', {}, 3), 'lyra'));
  unit(s, 'kaelen').hp = 50;
  const t = act(s, { type: 'item', id: 'tonic', target: 'kaelen' });
  assert.equal(unit(t.state, 'kaelen').hp, 130);
  assert.equal(t.state.party.items.tonic, 1);
  assert.equal(unit(t.state, 'lyra').at, s.now + RULES.rank.rapid * tick(12));
  const n = unit(s, 'nove'); n.hp = 0; n.alive = false;
  assert.ok(!ids(previewTimeline(s).before).includes('nove'));
  const ember = { type: 'item', id: 'ember', target: 'nove' };
  const pv = previewTimeline(s, ember);
  const e = applyAction(s, ember);
  assert.equal(unit(e.state, 'nove').hp, Math.round(265 * 0.5));
  assert.equal(unit(e.state, 'nove').alive, true);
  assert.ok(ids(pv.after).includes('nove'), "l'anteprima mostra il ritorno");
  assert.deepEqual(ids(previewTimeline(e.state).before), ids(pv.after));
  assert.equal(legal(e.state).some((a) => a.id === 'ember'), false);
});

test('Lyra: Indugio ritarda (meno sui nemici resistenti), Sprone porta un compagno in testa; l’anteprima lo mostra', () => {
  const s = createBattle('E2', {}, 9);
  const at = unit(s, 'e2').at;
  const delay = { type: 'ability', id: 'l_delay', target: 'e2' };
  const pv = previewTimeline(s, delay);
  const d = applyAction(s, delay);
  assert.equal(unit(d.state, 'e2').at, at + 220);
  assert.deepEqual(ofType(d.events, 'timeline_delay'), [{ type: 'timeline_delay', targetId: 'e2', amount: 220 }]);
  assert.ok(pv.shifts.find((x) => x.unitId === 'e2').delta > 0);
  assert.deepEqual(ids(previewTimeline(d.state).before), ids(pv.after));
  const m = createBattle('E5', bossParty('typical', false), 9);
  assert.equal(ofType(applyAction(m, { type: 'ability', id: 'l_delay', target: 'e1' }).events, 'timeline_delay')[0].amount, 110, 'Malakor resiste: metà');
  const haste = { type: 'ability', id: 'l_haste', target: 'nove' };
  const h = applyAction(s, haste);
  assert.equal(h.state.current, 'nove');
  assert.deepEqual(ids(previewTimeline(h.state).before), ids(previewTimeline(s, haste).after));
});
