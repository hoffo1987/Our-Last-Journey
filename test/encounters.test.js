// Voce 1b-02 (PIANO_1B): quattro incontri al posto di cinque (D-23), con i Frammenti ottenibili
// letti da docs/gate0/beats.json. Voce 1b-17: due Tonici in tutta la partita.
// Questo file NON importa test/support/harness.js: vede solo i dati del gioco.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ENCOUNTERS } from '../src/data/combat/encounters.js';
import { ENEMIES } from '../src/data/combat/enemies.js';
import { ABILITIES } from '../src/data/combat/abilities.js';
import { HERO_IDS } from '../src/data/combat/heroes.js';
import { FRAGMENT_IDS } from '../src/data/combat/fragments.js';
import { createBattle } from '../src/combat/index.js';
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
