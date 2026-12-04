// Voce 1b-02 (PIANO_1B): quattro incontri al posto di cinque (D-23), con i Frammenti ottenibili
// letti da docs/gate0/beats.json. Voce 1b-17: due Tonici in tutta la partita.
// Questo file NON importa test/support/harness.js: vede solo i dati del gioco.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ENCOUNTERS } from '../src/data/combat/encounters.js';
import { ENEMIES } from '../src/data/combat/enemies.js';
import { ABILITIES, ITEMS, DEFAULT_ITEMS, TONICI_DI_BRENN } from '../src/data/combat/abilities.js';
import { HERO_IDS } from '../src/data/combat/heroes.js';
import { FRAGMENT_IDS } from '../src/data/combat/fragments.js';
import {
  createBattle, applyAction, runEnemyTurn, observe, getLegalActions, isOver, exportParty, recoverAfterFight, restAtBrace, riceviTonici, normalizeParty,
} from '../src/combat/index.js';
import { makeRng } from '../src/combat/rng.js';
import { runChain } from '../sim/runner.js';
import { CHAIN_FRAGMENT_PLAN } from '../sim/scenarios.js';
import { POLICIES } from '../sim/policies.js';

const BEATS = JSON.parse(readFileSync(new URL('../docs/gate0/beats.json', import.meta.url), 'utf8')).beats;

/** Frammenti dei beat che PRECEDONO il primo beat dell'incontro (facoltativi compresi). */
function frammentiPrimaDi(encId) {
  const primo = BEATS.findIndex((b) => b.incontro === encId);
  assert.ok(primo >= 0, `beats.json non ha l'incontro ${encId}`);
  return BEATS.slice(0, primo).flatMap((b) => b.frammenti).sort();
}

test('1b-02: quattro incontri, E1–E4, un solo boss, nessun guardiano facoltativo', () => {
  assert.deepEqual(Object.keys(ENCOUNTERS), ['E1', 'E2', 'E3', 'E4']);
  for (const id of Object.keys(ENCOUNTERS)) assert.equal(ENCOUNTERS[id].id, id);
  assert.deepEqual(Object.values(ENCOUNTERS).filter((e) => e.kind === 'boss').map((e) => e.id), ['E4']);
  for (const id of ['E1', 'E2', 'E3']) assert.equal(ENCOUNTERS[id].kind, 'normal', `${id} è uno scontro normale`);
  // Gli incontri dei dati sono gli stessi dei beat, nello stesso ordine.
  assert.deepEqual([...new Set(BEATS.map((b) => b.incontro).filter(Boolean))], ['E1', 'E2', 'E3', 'E4']);
});

test('1b-02: fragmentsObtainable = Frammenti dei beat che precedono l’incontro in beats.json', () => {
  for (const id of Object.keys(ENCOUNTERS)) {
    assert.deepEqual([...ENCOUNTERS[id].fragmentsObtainable].sort(), frammentiPrimaDi(id), id);
  }
  // I casi che il piano scrive per esteso.
  assert.deepEqual(ENCOUNTERS.E1.fragmentsObtainable, []);
  assert.deepEqual(ENCOUNTERS.E2.fragmentsObtainable, ['F1', 'F2', 'F3']);
  assert.deepEqual(ENCOUNTERS.E3.fragmentsObtainable, ['F1', 'F2', 'F3', 'F4', 'F6']);
  assert.deepEqual(ENCOUNTERS.E4.fragmentsObtainable, FRAGMENT_IDS);
});

test('1b-02: chi c’è in ogni incontro; via la Sordina Grave e il suo Rintocco', () => {
  assert.equal(ENEMIES.sordina_grave, undefined);
  assert.equal(ABILITIES.g_toll, undefined);
  const nemici = (id) => ENCOUNTERS[id].waves.flatMap((w) => w.enemies);
  for (const id of Object.keys(ENCOUNTERS)) for (const n of nemici(id)) assert.ok(ENEMIES[n], `${id}: nemico sconosciuto ${n}`);
  assert.equal(ENCOUNTERS.E1.waves.length, 4, 'E1 resta in quattro tempi');
  assert.equal(nemici('E1').at(-1), 'campanaro', 'E1 finisce con il Campanaro Sordo');
  assert.deepEqual(nemici('E2').map((n) => ENEMIES[n].family), ['cristallo', 'cristallo', 'cristallo']);
  // E3: il Corista con due Sordine di cristallo come accoliti (beats.json, II.07).
  assert.equal(nemici('E3').filter((n) => n === 'corista').length, 1);
  assert.equal(nemici('E3').filter((n) => ENEMIES[n].family === 'cristallo').length, 2);
  assert.deepEqual(nemici('E4'), ['malakor']);
  assert.ok(ENEMIES.malakor.boss && !ENEMIES.corista.boss);
  // Ogni colpo dei cicli nemici esiste fra le abilità.
  for (const e of Object.values(ENEMIES)) {
    for (const ph of e.phases ?? [e]) for (const st of ph.pattern) assert.ok(ABILITIES[st.use ?? st.charge], `${e.id}: ${st.use ?? st.charge}`);
  }
});

test('1b-02: un Frammento non ancora ottenibile è ignorato all’inizio dell’incontro', () => {
  const tutti = Object.fromEntries(FRAGMENT_IDS.map((f) => [f, 'kept']));
  for (const id of Object.keys(ENCOUNTERS)) {
    const s = createBattle(id, { fragments: tutti }, 1);
    for (const f of FRAGMENT_IDS) {
      assert.equal(s.party.fragments[f], ENCOUNTERS[id].fragmentsObtainable.includes(f) ? 'kept' : 'missing', `${id} ${f}`);
    }
  }
});

test('1b-02: il piano dei Frammenti della catena segue beats.json (F1 da E1; F2, F3 prima di E2; F4, F6 prima di E3; F5, F7 prima di E4)', () => {
  let avuti = [];
  for (const id of ['E1', 'E2', 'E3', 'E4']) {
    avuti = [...avuti, ...Object.keys(CHAIN_FRAGMENT_PLAN[id] ?? {})];
    assert.deepEqual([...avuti].sort(), frammentiPrimaDi(id), id);
  }
});

test('1b-02: la catena del simulatore attraversa E1 → E2 → E3 → E4, e E4 è il boss', () => {
  const policy = POLICIES.expert();
  let arrivate = 0;
  const visti = new Set();
  for (let i = 0; i < 40; i++) {
    const res = runChain({ seed: 5000 + i, policy, fragmentPlan: CHAIN_FRAGMENT_PLAN });
    assert.deepEqual(res.map((r) => r.id), ['E1', 'E2', 'E3', 'E4'].slice(0, res.length), 'ordine della catena');
    for (let j = 0; j < res.length - 1; j++) assert.ok(res[j].win, 'si prosegue solo dopo una vittoria');
    for (const r of res) visti.add(r.id);
    if (res.length === 4) { arrivate++; assert.ok(res[3].metrics.enemyTurns > 0); }
  }
  assert.deepEqual([...visti].sort(), ['E1', 'E2', 'E3', 'E4'], 'ogni incontro è stato giocato');
  assert.ok(arrivate > 0, 'almeno una catena arriva al boss');
});

test('1b-02: ogni incontro mette in campo i tre eroi entro la fine', () => {
  for (const id of Object.keys(ENCOUNTERS)) {
    assert.deepEqual([...new Set(ENCOUNTERS[id].waves.flatMap((w) => w.heroes))].sort(), [...HERO_IDS].sort(), id);
  }
});

// ---------------------------------------------------------------- Voce 1b-17: due Tonici in tutto
test('1b-17: il solo oggetto è il Tonico; la partita parte senza oggetti e Brenn ne dà due dopo E1', () => {
  assert.deepEqual(Object.keys(ITEMS), ['tonic']);
  assert.deepEqual(DEFAULT_ITEMS, { tonic: 0 });
  assert.equal(TONICI_DI_BRENN, 2);
  assert.deepEqual(normalizeParty({}).items, { tonic: 0 });
  assert.deepEqual(riceviTonici({}).items, { tonic: 2 });
  // In E1 nessun oggetto: nessuna azione di tipo oggetto è mai lecita, in nessuno dei due tempi.
  const policy = POLICIES.random();
  for (let i = 0; i < 40; i++) {
    let s = createBattle('E1', {}, 100 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 300 && !isOver(s); k++) {
      if (s.units.find((u) => u.id === s.current).side !== 'hero') { s = runEnemyTurn(s).state; continue; }
      assert.ok(!getLegalActions(s, s.current).some((a) => a.type === 'item'), 'oggetto lecito in E1');
      s = applyAction(s, policy.decide(observe(s), ctx)).state;
    }
  }
});

test('1b-17: né il recupero fra gli scontri né la Brace ricaricano i Tonici', () => {
  for (const n of [0, 1, 2]) {
    const p = { items: { tonic: n }, heroes: { kaelen: { hp: 10, gauge: 0 } } };
    assert.equal(recoverAfterFight(p).items.tonic, n);
    assert.equal(restAtBrace(p, { pact: true, vigil: 'nove' }).items.tonic, n);
    assert.equal(restAtBrace(recoverAfterFight(p), { pact: false }).items.tonic, n);
  }
  // Un Tonico usato in battaglia esce dalle scorte che la battaglia restituisce.
  let s = createBattle('E2', { items: { tonic: 2 } }, 3);
  s = applyAction(s, getLegalActions(s, s.current).find((a) => a.type === 'item')).state;
  assert.equal(exportParty(s).items.tonic, 1);
  assert.equal(restAtBrace(recoverAfterFight(exportParty(s))).items.tonic, 1);
});

test('1b-17: in una catena E1→E4 i Tonici usati non superano mai 2 (300 catene, tre politiche)', () => {
  let usati = 0, catene = 0, conDue = 0;
  for (const [nome, mk] of [['esperta', () => POLICIES.expert()], ['imperfetta', () => POLICIES.imperfect()], ['ignora Ordito e Infranto', () => POLICIES.greedy()], ['casuale', () => POLICIES.random()]]) {
    for (let i = 0; i < 75; i++) {
      const res = runChain({ seed: 9000 + i, policy: mk(), fragmentPlan: CHAIN_FRAGMENT_PLAN });
      const tot = res.reduce((t, r) => t + r.metrics.tonici, 0);
      assert.ok(tot <= TONICI_DI_BRENN, `${nome}, seme ${9000 + i}: ${tot} Tonici usati in una catena`);
      assert.equal(res[0].metrics.tonici, 0, 'in E1 nessun oggetto');
      usati += tot; catene++;
      if (tot === TONICI_DI_BRENN) conDue++;
    }
  }
  assert.equal(catene, 300);
  assert.ok(usati > 0 && conDue > 0, `Tonici usati: ${usati}; catene che li finiscono: ${conDue}`);
});
