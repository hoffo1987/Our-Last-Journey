// Worker del Monte Carlo: esegue uno scenario intero e restituisce i dati grezzi.

import { parentPort, workerData, isMainThread } from 'node:worker_threads';
import { runBattle, runChain } from './runner.js';
import { POLICIES } from './policies.js';
import { bossParty, CHAIN_FRAGMENT_PLAN } from './scenarios.js';

export function runScenario(sc, battles, baseSeed) {
  const policy = POLICIES[sc.policy](sc.opts);
  if (sc.kind === 'boss') {
    const out = { id: sc.id, wins: 0, n: battles, margins: [], turnsWin: [], turnsAll: [], heroTurnsWin: [], usage: {}, reasons: {}, phase2: 0, vampate: 0, p1Turns: [] };
    const keys = ['posture', 'ordito', 'overheat', 'sustained', 'infranto', 'cadenza', 'controcanto', 'vampata', 'punished'];
    for (const k of keys) out.usage[k] = 0;
    for (let i = 0; i < battles; i++) {
      const r = runBattle({ encounterId: 'E4', party: bossParty(sc.set, sc.pact), seed: baseSeed + i, policy });
      out.turnsAll.push(r.turns);
      if (r.metrics.phase2Turn != null) out.phase2++;
      if (r.win) {
        out.wins++;
        out.margins.push(r.hpMargin);
        out.turnsWin.push(r.turns);
        out.heroTurnsWin.push(r.metrics.heroTurns);
        out.p1Turns.push(r.metrics.phase2Turn);
        out.vampate += r.metrics.vampata;
        for (const k of keys) if (r.metrics[k] > 0) out.usage[k]++;
      } else out.reasons[r.reason] = (out.reasons[r.reason] ?? 0) + 1;
    }
    return out;
  }
  const out = { id: sc.id, n: battles, enc: {} };
  for (let i = 0; i < battles; i++) {
    const res = runChain({ seed: baseSeed + i, policy, fragmentPlan: CHAIN_FRAGMENT_PLAN });
    for (const r of res) {
      const e = (out.enc[r.id] ??= { n: 0, wins: 0, turnsWin: [], margins: [], infrantoWin: 0 });
      e.n++;
      if (r.win) { e.wins++; e.turnsWin.push(r.turns); e.margins.push(r.hpMargin); e.infrantoWin += r.metrics.infranto; }
    }
  }
  return out;
}

if (!isMainThread) {
  parentPort.on('message', (msg) => {
    const r = runScenario(msg.scenario, workerData.battlesFor[msg.scenario.kind], msg.baseSeed ?? workerData.baseSeed);
    parentPort.postMessage({ ...r, key: msg.key ?? r.id });
  });
}
