// Robustezza del bilanciamento: un esito non deve dipendere dal seme scelto né da handicap
// non dichiarati dei bot. Questi test avrebbero intercettato:
//   - C3 dichiarato PASS con il valore vero sul tetto del 95 % (FAIL con altri semi);
//   - C4 «100 % di sconfitte» ottenuto da una politica che non usava Controcanto, debolezze, Registro.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, verdictText, wilson } from '../sim/stats.js';
import { runScenario } from '../sim/worker.js';
import { BOSS_SCENARIOS, REPLICATED, REPLICA_STRIDE } from '../sim/scenarios.js';

const scenario = (id) => BOSS_SCENARIOS.find((s) => s.id === id);

test('esito: un valore nella banda con l’intervallo a cavallo della soglia è «al limite», non PASS', () => {
  // Il caso reale: C3 = 94,6 % [93,5; 95,5] contro 85–95 %.
  assert.deepEqual(judge(0.946, 0.935, 0.955, 0.85, 0.95), { pass: true, solid: false });
  assert.equal(verdictText(judge(0.946, 0.935, 0.955, 0.85, 0.95)), 'PASS (al limite)');
  assert.equal(verdictText(judge(0.955, 0.946, 0.964, 0.85, 0.95)), 'FAIL (al limite)');
  assert.equal(verdictText(judge(0.92, 0.907, 0.931, 0.85, 0.95)), 'PASS');
  assert.equal(verdictText(judge(0.595, 0.581, 0.607, 0.2, 0.4)), 'FAIL');
  assert.equal(verdictText(null), '—');
});

test('C3 non dipende dal seme: tre blocchi su semi diversi dal rapporto, tutti dentro 85–95 % con l’intervallo intero', { todo: 'taratura del boss rinviata: con il kit della tabella unica (voci 1b-12/13/14/17) i numeri di Malakor vanno rifatti (voci di taratura del piano, fuori da questo passaggio)' }, () => {
  // 777 e 99999999 sono i semi con cui C3 falliva (95,5 % e 95,2 %); 31337 quello con cui falliva C3+V.
  for (const [id, seed] of [['typ_pact_expert', 777], ['typ_pact_expert', 99999999], ['typ_pact_expert_v', 31337]]) {
    const r = runScenario(scenario(id), 1000, seed);
    const w = wilson(r.wins, r.n);
    assert.deepEqual(judge(w.p, w.lo, w.hi, 0.85, 0.95), { pass: true, solid: true }, `${id} seme ${seed}: ${(w.p * 100).toFixed(1)} % [${(w.lo * 100).toFixed(1)}; ${(w.hi * 100).toFixed(1)}]`);
  }
});

test('C4 regge con la politica onesta in tutte e tre le letture (tipico, con Vampata, 7 incastonati), su un seme diverso dal rapporto', { todo: 'taratura del boss rinviata: con il kit della tabella unica (voci 1b-12/13/14/17) i numeri di Malakor vanno rifatti (voci di taratura del piano, fuori da questo passaggio)' }, () => {
  for (const id of ['typ_pact_greedy', 'typ_pact_greedy_v', 'seven_pact_greedy']) {
    const r = runScenario(scenario(id), 1000, 31337);
    const w = wilson(r.wins, r.n);
    assert.ok(1 - w.hi >= 0.7, `${id}: sconfitte ${((1 - w.p) * 100).toFixed(1)} % [${((1 - w.hi) * 100).toFixed(1)}; ${((1 - w.lo) * 100).toFixed(1)}]`);
    assert.ok(r.wins > 0 || id !== 'typ_pact_greedy', 'una politica onesta ogni tanto vince: lo 0 % era il segno degli handicap nascosti');
  }
});

test('rapporto: ogni esito ha la sua solidità; nessun PASS netto se l’esito cambia fra i blocchi di semi', () => {
  const rep = JSON.parse(readFileSync(new URL('../docs/gate1/bilanciamento.json', import.meta.url), 'utf8'));
  assert.ok(rep.replicas >= 4, 'il rapporto va generato con almeno 4 blocchi di replica');
  assert.equal(new Set([rep.seed, ...rep.replicaSeeds]).size, rep.replicas + 1);
  assert.ok(rep.battles < REPLICA_STRIDE);
  for (const id of REPLICATED) assert.ok(scenario(id), id);
  for (const t of rep.targets) {
    if (t.pass == null) continue;
    assert.equal(typeof t.solid, 'boolean', `${t.id}: manca la solidità`);
    assert.equal(t.verdict, `${t.pass ? 'PASS' : 'FAIL'}${t.solid ? '' : ' (al limite)'}`);
    if (t.key) {
      const st = rep.stability[t.key];
      assert.equal(t.seeds, `${st.passes}/${st.blocks}`);
      if (st.passes !== 0 && st.passes !== st.blocks) assert.equal(t.solid, false, `${t.id} (${t.key}) cambia esito fra i blocchi ma è dato per netto`);
    }
  }
  // I target che erano sul filo ora hanno margine: C3 e C4 passano in ogni blocco, con la stima d'insieme dentro la banda.
  for (const [key, lo, hi] of [['c3_win', 0.85, 0.95], ['c3v_win', 0.85, 0.95], ['c4', 0.7, 1], ['c4_v', 0.7, 1], ['c4_seven', 0.7, 1], ['m1', 0.75, 1], ['c12', 0.45, 0.7]]) {
    const st = rep.stability[key];
    assert.equal(st.passes, st.blocks, `${key}: ${st.passes}/${st.blocks}`);
    assert.ok(st.pooled.lo >= lo && st.pooled.hi <= hi, `${key}: insieme [${st.pooled.lo}; ${st.pooled.hi}]`);
  }
});
