// C1 — «La Timeline non mente»: 0 discrepanze su ≥ 10.000 battaglie seedate.
// Le battaglie coprono manipolazioni della Timeline, Infranto, morti, Sfiati, Cadenze,
// Controcanto, cambio fase, Eclissi, Vampate e ondate (vedi l'asserzione di copertura).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playChecked, KEPT } from './support/harness.js';
import { POLICIES } from '../sim/policies.js';
import { bossParty } from '../sim/scenarios.js';
import { recoverAfterFight, exportParty } from '../src/combat/index.js';

const BASE = 20261204;
const PLAN = [
  // [etichetta, battaglie, incontro, party, politica]
  ['casuale E1', 600, 'E1', () => ({}), () => POLICIES.random()],
  ['casuale E2', 900, 'E2', () => ({ fragments: { F1: 'kept', F2: 'kept', F3: 'kept' } }), () => POLICIES.random()],
  ['casuale E3', 900, 'E3', () => ({ fragments: { F1: 'kept', F2: 'lyra', F3: 'kept' } }), () => POLICIES.random()],
  ['casuale E4', 800, 'E4', () => ({ fragments: KEPT }), () => POLICIES.random()],
  ['casuale E5 (7 custoditi)', 1200, 'E5', () => bossParty('zero', true), () => POLICIES.random()],
  ['imperfetta E2', 500, 'E2', () => ({}), () => POLICIES.imperfect()],
  ['imperfetta E3', 500, 'E3', () => ({}), () => POLICIES.imperfect()],
  ['esperta E1', 300, 'E1', () => ({}), () => POLICIES.expert()],
  ['esperta E4', 300, 'E4', () => ({ fragments: KEPT }), () => POLICIES.expert()],
  ['greedy E5', 500, 'E5', () => bossParty('typical', true), () => POLICIES.greedy()],
  ['esperta E5 tipico', 800, 'E5', () => bossParty('typical', true), () => POLICIES.expert()],
  ['esperta E5 senza patto', 400, 'E5', () => bossParty('typical', false), () => POLICIES.expert()],
  ['imperfetta E5 + Vampata', 1200, 'E5', () => bossParty('typical', true), () => POLICIES.imperfect({ vampata: 'emergency' })],
  ['esperta E5 brucia tutto', 700, 'E5', () => bossParty('zero', true), () => POLICIES.expert({ vampata: 'burn' })],
  ['esperta E5 7 incastonati', 500, 'E5', () => bossParty('seven', true), () => POLICIES.expert()],
];

test('C1: anteprima = ordine eseguito su 10.100 battaglie seedate, 0 discrepanze', () => {
  let battles = 0, steps = 0, slots = 0;
  const counts = {};
  const mismatches = [];
  PLAN.forEach(([label, n, enc, party, mk], row) => {
    const policy = mk();
    for (let i = 0; i < n; i++) {
      const r = playChecked({ encounterId: enc, party: party(), seed: BASE + row * 100003 + i, policy });
      battles++; steps += r.steps; slots += r.slotsChecked;
      for (const k of Object.keys(r.counts)) counts[k] = (counts[k] ?? 0) + r.counts[k];
      for (const m of r.mismatches) if (mismatches.length < 5) mismatches.push({ label, ...m });
    }
  });
  assert.ok(battles >= 10000, `battaglie: ${battles}`);
  assert.deepEqual(mismatches, [], 'discrepanze fra anteprima ed esecuzione');
  // Copertura: ogni fenomeno che potrebbe far mentire la Timeline è davvero accaduto.
  const need = ['timeline_delay', 'timeline_haste', 'broken', 'ko', 'revive', 'sfiato', 'heat_held', 'cadenza', 'controcanto',
    'phase_change', 'eclipse_stage', 'eclipse_dissolved', 'hero_erased', 'hero_called', 'turn_skipped', 'vampata', 'wave_start',
    'counter', 'registro_punish', 'posture_change', 'telegraph', 'item_used'];
  for (const k of need) assert.ok((counts[k] ?? 0) > 0, `fenomeno mai osservato: ${k}`);
  console.log(`C1: ${battles} battaglie, ${steps} passi, ${slots} caselle verificate, 0 discrepanze`);
  console.log(`C1 copertura: ${need.map((k) => `${k}=${counts[k]}`).join(' ')}`);
});

test('C1: vale anche lungo la catena E1→E4 con vita e Cadenza conservate', () => {
  const policy = POLICIES.imperfect();
  let fights = 0;
  for (let i = 0; i < 60; i++) {
    let party = {};
    for (const enc of ['E1', 'E2', 'E3', 'E4']) {
      const r = playChecked({ encounterId: enc, party, seed: 777 + i * 31 + fights, policy });
      assert.deepEqual(r.mismatches, []);
      fights++;
      if (r.state.over !== 'victory') break;
      party = recoverAfterFight(exportParty(r.state));
    }
  }
  assert.ok(fights >= 120);
});
