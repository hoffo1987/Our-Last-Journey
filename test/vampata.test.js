// Voce 1b-05 (PIANO_1B): la Vampata (D-18, NARRATIVA §6.2 e §6.5).
//  - una volta per eroe per scontro, anche fra Fase 1 e Fase 2 del boss;
//  - rimette in forze il solo eroe che incastona; il calore di NOVE non cambia; non spende il turno;
//  - il potenziamento vale dallo scontro successivo;
//  - nessun prezzo di Registro o di Eclissi;
//  - nell'Eclissi: caselle 1–7 leggibili, l'ottava buia; chi è senza volto lo ritrova da solo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, applyAction, runEnemyTurn, observe, previewOrdito, isOver, getLegalActions, exportParty, heroStats } from '../src/combat/index.js';
import { RULES } from '../src/data/combat/rules.js';
import { EV } from '../src/combat/events.js';
import { HEROES, HERO_IDS } from '../src/data/combat/heroes.js';
import { FRAGMENT_IDS } from '../src/data/combat/fragments.js';
import { unit, boss, ids, ofType, advanceTo, act, legal, step, topUp, phase2, KEPT, invariantErrors } from './support/harness.js';
import { POLICIES } from '../sim/policies.js';
import { runBattle } from '../sim/runner.js';

const embeds = (s) => legal(s).filter((a) => a.type === 'embed');
const STAT = ['maxHp', 'atk', 'def', 'speed', 'crit', 'cadGain'];
const stat = (s, h) => Object.fromEntries(STAT.map((k) => [k, unit(s, h)[k]]));

test('1b-05: i numeri della Vampata stanno nei dati; via Note, avanzamento e accanimento', () => {
  assert.deepEqual(RULES.vampata, { cura: 1 });
  assert.equal(RULES.eclipse.clarityTurns, 1);
  for (const k of ['vampataAdvance', 'vampataRage']) assert.equal(k in RULES.eclipse, false, k);
  assert.equal('vampataNotes' in RULES.registro, false);
  assert.equal(EV.REGISTRO_BURN, undefined);
  assert.equal(EV.ECLIPSE_FED, undefined);
});

test('1b-05: non spende il turno, rimette in forze il solo eroe che incastona, non tocca il calore né l’Ordito', () => {
  let s = advanceTo(createBattle('E4', { fragments: KEPT }, 1), 'nove');
  unit(s, 'nove').hp = 9; unit(s, 'nove').heat = 60;
  unit(s, 'lyra').hp = 20; unit(s, 'kaelen').hp = 30;
  assert.equal(embeds(s).length, 7);
  const prima = ids(previewOrdito(s).before);
  const pv = previewOrdito(s, { type: 'embed', fragment: 'F4' });
  const r = act(s, { type: 'embed', fragment: 'F4' });
  const N = unit(r.state, 'nove');
  assert.equal(r.state.current, 'nove', 'non chiude il turno');
  assert.equal(r.state.turnCount, s.turnCount);
  assert.equal(N.hp, N.maxHp, 'vita piena (cura = 1)');
  assert.equal(N.heat, 60, 'il calore di NOVE non cambia (PIANO_1B §4.8)');
  assert.equal(unit(r.state, 'lyra').hp, 20);
  assert.equal(unit(r.state, 'kaelen').hp, 30);
  assert.equal(r.state.party.fragments.F4, 'nove', 'nel Cantario risulta incastonato da subito');
  assert.deepEqual(r.events, [
    { type: 'fragment_embedded', fragment: 'F4', heroId: 'nove', inBattle: true },
    { type: 'vampata', heroId: 'nove', fragment: 'F4', cura: N.maxHp - 9, clarityTurns: 1 },
  ]);
  assert.deepEqual(ids(previewOrdito(r.state).before), prima, 'l’Ordito non si muove');
  assert.deepEqual(ids(pv.after), prima, 'anteprima = eseguito');
  assert.deepEqual(r.state.rng, s.rng, 'non consuma il caso');
  const v = observe(r.state);
  assert.ok(!v.notions.includes('indugioPiuUno'), 'la Nozione si spegne');
  assert.equal(v.eclipse.anchors, 6, "un'Àncora in meno");
  assert.deepEqual(invariantErrors(r.state), []);
  // Surriscaldato: la Vampata non regge il calore (resta il solo Sfiato).
  const caldo = advanceTo(createBattle('E4', { fragments: KEPT }, 2), 'nove');
  unit(caldo, 'nove').heat = 95; unit(caldo, 'nove').overheated = true;
  const c2 = act(caldo, { type: 'embed', fragment: 'F1' }).state;
  assert.equal(unit(c2, 'nove').overheated, true);
  assert.deepEqual(legal(c2).map((a) => a.id), ['n_vent']);
});

test('1b-05: la leva `cura` rende una quota della vita massima, mai oltre il massimo', () => {
  const vecchia = RULES.vampata.cura;
  try {
    RULES.vampata.cura = 0.5;
    const s = advanceTo(createBattle('E4', { fragments: KEPT }, 1), 'kaelen');
    unit(s, 'kaelen').hp = 10;
    assert.equal(unit(act(s, { type: 'embed', fragment: 'F2' }).state, 'kaelen').hp, 10 + Math.round(340 * 0.5));
    unit(s, 'kaelen').hp = 300;
    assert.equal(unit(act(s, { type: 'embed', fragment: 'F2' }).state, 'kaelen').hp, 340);
  } finally { RULES.vampata.cura = vecchia; }
});

test('1b-05: una Vampata per eroe per scontro; la seconda dello stesso eroe è illegale, anche fra Fase 1 e Fase 2', () => {
  let s = advanceTo(createBattle('E4', { fragments: KEPT }, 3), 'kaelen');
  s = act(s, { type: 'embed', fragment: 'F1' }).state;
  assert.equal(unit(s, 'kaelen').vampataUsata, true);
  assert.deepEqual(embeds(s), [], 'nello stesso turno');
  assert.throws(() => applyAction(s, { type: 'embed', fragment: 'F2' }), /non legale/);
  // Gli altri due possono ancora, una volta ciascuno.
  s = advanceTo(topUp(step(s).state), 'lyra');
  assert.equal(embeds(s).length, 6);
  s = act(s, { type: 'embed', fragment: 'F2' }).state;
  assert.deepEqual(embeds(s), []);
  // Molti turni dopo, sempre in Fase 1: Kaelen e Lyra no, NOVE sì.
  for (let i = 0; i < 12; i++) s = topUp(step(s).state);
  for (const h of ['kaelen', 'lyra']) { s = advanceTo(topUp(s), h, (x) => getLegalActions(x, x.current).find((a) => a.type === 'ability' && a.id !== 'n_vent') ?? getLegalActions(x, x.current).find((a) => a.type !== 'embed')); assert.deepEqual(embeds(s), [], `${h} ha già avuto la sua Vampata`); s = topUp(s); }
  // Cambio di fase: il boss è uno scontro solo (D-08).
  boss(s).hp = 1;
  while (boss(s).phase === 0) { s = topUp(s); boss(s).hp = 1; s = step(s).state; }
  assert.equal(boss(s).phase, 1);
  let visti = new Set();
  for (let i = 0; i < 40 && visti.size < 3; i++) {
    s = topUp(s);
    for (const u of s.units) u.erased = false;
    if (unit(s, s.current).side === 'hero' && !unit(s, s.current).overheated) {
      visti.add(s.current);
      assert.equal(embeds(s).length, s.current === 'nove' ? 5 : 0, `Fase 2, ${s.current}`);
    }
    s = step(s).state;
  }
  assert.equal(visti.size, 3);
  // Uno scontro nuovo riparte da zero.
  const dopo = createBattle('E4', { fragments: { ...KEPT, F1: 'kaelen', F2: 'lyra' } }, 4);
  for (const h of HERO_IDS) assert.equal(unit(dopo, h).vampataUsata, false);
});

test('1b-05: il potenziamento vale dallo scontro successivo (statistiche ferme fino alla fine, più alte nel prossimo)', () => {
  for (const [h, f] of [['kaelen', 'F1'], ['lyra', 'F4'], ['nove', 'F5'], ['kaelen', 'F7'], ['nove', 'F3']]) {
    let s = advanceTo(createBattle('E4', { fragments: KEPT }, 11), h);
    const base = stat(s, h);
    assert.deepEqual(base, { maxHp: HEROES[h].maxHp, atk: HEROES[h].atk, def: HEROES[h].def, speed: HEROES[h].speed, crit: RULES.critChance, cadGain: 1 });
    s = act(s, { type: 'embed', fragment: f }).state;
    assert.deepEqual(stat(s, h), base, `${f} in ${h}: statistiche invariate nello scontro`);
    for (let i = 0; i < 25 && !isOver(s); i++) { s = step(topUp(s)).state; if (!isOver(s)) assert.deepEqual(stat(s, h), base); }
    const party = exportParty(s);
    assert.equal(party.fragments[f], h);
    const poi = createBattle('E4', party, 12);
    const atteso = heroStats(h, party.fragments);
    assert.deepEqual(stat(poi, h), { maxHp: atteso.maxHp, atk: atteso.atk, def: atteso.def, speed: atteso.speed, crit: atteso.crit, cadGain: atteso.cadGain });
    assert.ok(STAT.some((k) => k !== 'speed' && unit(poi, h)[k] > base[k]), `${f}: nel prossimo scontro ${h} è più forte`);
    assert.equal(unit(poi, h).speed, base.speed, 'la velocità mai (C1 d)');
  }
});

test('1b-05: nessun effetto su Note, stadi dell’Eclissi o accanimento', () => {
  // Fase 1: il Registro non si accorge di niente.
  let s = advanceTo(createBattle('E4', { fragments: KEPT }, 5), 'lyra');
  const r = act(s, { type: 'embed', fragment: 'F6' });
  assert.equal(boss(r.state).notes, boss(s).notes);
  assert.equal(boss(r.state).rage, boss(s).rage);
  assert.deepEqual(r.state.registro, s.registro, 'l’incastono non è una riga del Registro (PIANO_1B §4.3)');
  assert.deepEqual(r.events.map((e) => e.type), ['fragment_embedded', 'vampata']);
  // Fase 2: l'Eclissi non avanza e Malakor non si accanisce.
  let { state: p } = phase2({ fragments: KEPT, flags: { pact: false } });
  p.eclipse = { stage: 2, counter: 3, sinceErase: 0 }; p.ottavaBuia = true;
  const q = act(p, { type: 'embed', fragment: 'F7' });
  assert.deepEqual(q.state.eclipse, p.eclipse);
  assert.equal(boss(q.state).rage, boss(p).rage);
  assert.deepEqual(q.events.map((e) => e.type), ['fragment_embedded', 'vampata']);
  assert.equal(ofType(q.events, 'escalation').length, 0);
});

test('1b-05: nell’Eclissi chi incastona legge le caselle 1–7 fino alla fine del suo turno; l’ottava resta buia', () => {
  let { state: s } = phase2({ fragments: { F1: 'kept', F2: 'kept' }, flags: { pact: false } });
  s.eclipse = { stage: 2, counter: 3, sinceErase: 0 }; s.ottavaBuia = true; // l'Ombra è cominciata
  const me = s.current;
  const prima = observe(s);
  assert.equal(prima.eclipse.effectiveStage, 2);
  assert.deepEqual(prima.ordito.map((x) => x.masked), [false, false, true, true, true, true, true, true], 'due Àncore: due caselle');
  const r = act(s, { type: 'embed', fragment: 'F1' });
  const v = observe(r.state);
  assert.deepEqual([v.eclipse.stage, v.eclipse.effectiveStage, v.eclipse.clear], [2, 0, true]);
  assert.deepEqual(v.ordito.map((x) => x.masked), [false, false, false, false, false, false, false, true], 'la Vampata apre le prime sette, mai l’ottava');
  assert.equal(v.ordito[7].unitId, null);
  // Il rischiaramento dura un suo turno: al turno dopo (di chiunque) è di nuovo buio.
  let st = step(r.state).state;
  for (let i = 0; i < 12 && !isOver(st); i++) {
    st = topUp(st);
    for (const h of st.units) h.erased = false;
    if (unit(st, st.current).side === 'hero') assert.equal(observe(st).eclipse.clear, false, `turno di ${st.current}`);
    st = step(st).state;
  }
  assert.equal(unit(st, me).clarity, 0);
});

test('1b-05: anche l’eroe senza volto può incastonare, e così lo ritrova da solo', () => {
  let { state: s } = phase2({ fragments: KEPT, flags: { pact: false } });
  s.eclipse = { stage: 3, counter: 6, sinceErase: 0 }; s.ottavaBuia = true;
  const chi = s.current;
  unit(s, chi).erased = true; unit(s, chi).hp = 12;
  assert.deepEqual(legal(s).filter((a) => a.type !== 'embed'), [{ type: 'pass' }], 'senza volto: tace o incastona');
  assert.equal(embeds(s).length, 7);
  const r = act(s, { type: 'embed', fragment: 'F3' });
  assert.equal(unit(r.state, chi).erased, false);
  assert.deepEqual(ofType(r.events, 'hero_called'), [{ type: 'hero_called', heroId: chi, by: chi }]);
  assert.equal(unit(r.state, chi).hp, unit(r.state, chi).maxHp);
  assert.ok(legal(r.state).some((a) => a.type === 'ability'), 'torna ad avere i suoi comandi');
  assert.equal(observe(r.state).heroes.find((h) => h.id === chi).name, HEROES[chi].name);
});

test('1b-05: in 300 battaglie con politiche che incastonano, mai più di una Vampata per eroe per scontro', () => {
  let totale = 0;
  for (let i = 0; i < 300; i++) {
    const pol = i % 3 === 0 ? POLICIES.random() : POLICIES.expert({ vampata: i % 3 === 1 ? 'burn' : 'emergency' });
    const r = runBattle({ encounterId: ['E4', 'E3', 'E2'][i % 3 === 0 ? i % 2 : 0], party: { fragments: KEPT, items: { tonic: 2 } }, seed: 6000 + i, policy: pol, collectEvents: true });
    const per = {};
    for (const e of r.events) if (e.type === 'vampata') per[e.heroId] = (per[e.heroId] ?? 0) + 1;
    for (const h of Object.keys(per)) assert.equal(per[h], 1, `battaglia ${i}: ${h} ha avuto ${per[h]} Vampate`);
    totale += Object.keys(per).length;
    assert.equal(r.events.filter((e) => e.type === 'fragment_embedded').length, r.events.filter((e) => e.type === 'vampata').length);
    assert.ok(r.metrics.vampata <= 3);
  }
  assert.ok(totale > 100, `Vampate viste: ${totale}`);
  assert.equal(FRAGMENT_IDS.length, 7);
});
