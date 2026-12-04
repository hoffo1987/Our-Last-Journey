// npm run sim — Monte Carlo del bilanciamento. Rigenera:
//   docs/gate1/BILANCIAMENTO.md  e  docs/gate1/bilanciamento.json
// Uso: node sim/run.js [--battles 2000] [--chain 1000] [--seed 20261204] [--workers 4]
// Stessi argomenti ⇒ stesso rapporto, byte per byte (nessuna data nel file).

import { Worker } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { BOSS_SCENARIOS, CHAIN_SCENARIOS, FRAGMENT_SETS } from './scenarios.js';
import { wilson, medianCI, diffProportions, medianRatioCI, sumRatioCI } from './stats.js';
import { makeRng } from '../src/combat/rng.js';
import { HEROES, HERO_IDS } from '../src/data/combat/heroes.js';
import { ENEMIES } from '../src/data/combat/enemies.js';
import { ENCOUNTERS } from '../src/data/combat/encounters.js';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? Number(args[i + 1]) : def; };
const BATTLES = arg('battles', 2000);
const CHAIN = arg('chain', 1000);
const SEED = arg('seed', 20261204);
const WORKERS = arg('workers', 4);

function runAll(scenarios) {
  return new Promise((resolve, reject) => {
    const results = {};
    const queue = [...scenarios];
    let active = 0;
    const startWorker = () => {
      const w = new Worker(join(here, 'worker.js'), { workerData: { battlesFor: { boss: BATTLES, chain: CHAIN }, baseSeed: SEED } });
      const next = () => {
        const sc = queue.shift();
        if (!sc) { w.terminate(); if (--active === 0) resolve(results); return; }
        w.postMessage({ scenario: sc });
      };
      w.on('message', (r) => { results[r.id] = r; process.stderr.write(`  fatto: ${r.id}\n`); next(); });
      w.on('error', reject);
      active++;
      next();
    };
    for (let i = 0; i < Math.min(WORKERS, scenarios.length); i++) startWorker();
  });
}

const pct = (x, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)} %` : 'n/d');
const ci = (c, d = 1) => `[${(c.lo * 100).toFixed(d)}; ${(c.hi * 100).toFixed(d)}]`;
const verdict = (ok) => (ok ? 'PASS' : 'FAIL');
const inBand = (x, lo, hi) => x >= lo && x <= hi;

const t0 = Date.now();
process.stderr.write(`Monte Carlo: ${BOSS_SCENARIOS.length} scenari boss × ${BATTLES} battaglie, ${CHAIN_SCENARIOS.length} catene × ${CHAIN}; seme ${SEED}\n`);
const raw = await runAll([...BOSS_SCENARIOS, ...CHAIN_SCENARIOS]);
const elapsed = ((Date.now() - t0) / 1000).toFixed(0);

// ------------------------------------------------------------------ sintesi per scenario
const boss = {};
for (const sc of BOSS_SCENARIOS) {
  const r = raw[sc.id];
  const usage = {};
  for (const k of Object.keys(r.usage)) usage[k] = wilson(r.usage[k], r.wins);
  boss[sc.id] = {
    id: sc.id, label: sc.label, set: sc.set, pact: sc.pact, policy: sc.policy, opts: sc.opts, n: r.n,
    win: wilson(r.wins, r.n), margin: medianCI(r.margins), turnsWin: medianCI(r.turnsWin), turnsAll: medianCI(r.turnsAll),
    heroTurnsWin: medianCI(r.heroTurnsWin), phase1Turns: medianCI(r.p1Turns),
    reachedPhase2: wilson(r.phase2, r.n), vampatePerWin: r.wins ? r.vampate / r.wins : 0, usage, lossReasons: r.reasons,
  };
}
const chain = {};
for (const sc of CHAIN_SCENARIOS) {
  const r = raw[sc.id];
  chain[sc.id] = { id: sc.id, label: sc.label, enc: {} };
  for (const id of Object.keys(ENCOUNTERS)) {
    const e = r.enc[id];
    if (!e) continue;
    chain[sc.id].enc[id] = { n: e.n, win: wilson(e.wins, e.n), turnsWin: medianCI(e.turnsWin), margin: medianCI(e.margins) };
  }
}

// ------------------------------------------------------------------ target
const rng = makeRng(SEED ^ 0x1234567);
const T = [];
const add = (id, metric, target, measured, interval, pass, note = '') => T.push({ id, metric, target, measured, interval, pass, note });

add('C1', 'La Timeline non mente', '0 discrepanze su 10.000 battaglie', 'verificato da `npm test` (test/timeline.c1.test.js)', '—', null, 'INV: non è una misura del simulatore');
add('C2', "Determinismo dell'ordine", 'stesso seme + stessi input ⇒ stessa partita', 'verificato da `npm test` (test/determinism.c2.test.js)', '—', null, 'INV: non è una misura del simulatore');

const c3 = boss.typ_pact_expert, c3v = boss.typ_pact_expert_v;
add('C3', 'Boss, esperta: vittorie (tipico, Controcanto, senza Vampata)', '85–95 %', pct(c3.win.p), ci(c3.win), inBand(c3.win.p, 0.85, 0.95));
add('C3', 'Boss, esperta: margine HP mediano nelle vittorie (stesso scenario)', '20–40 %', pct(c3.margin.median), ci(c3.margin), inBand(c3.margin.median, 0.2, 0.4));
add('C3+V', "Boss, esperta con Vampata d'emergenza: vittorie (D-08)", '85–95 %', pct(c3v.win.p), ci(c3v.win), inBand(c3v.win.p, 0.85, 0.95), `${c3v.vampatePerWin.toFixed(2)} Vampate per vittoria`);
add('C3+V', 'Boss, esperta con Vampata: margine HP mediano', '20–40 %', pct(c3v.margin.median), ci(c3v.margin), inBand(c3v.margin.median, 0.2, 0.4), 'la Vampata è un ripristino completo: gonfia il margine per costruzione');

const c4 = boss.typ_pact_greedy;
add('C4', 'Boss, ignora Timeline e Break: sconfitte', '≥ 70 %', pct(1 - c4.win.p), `[${((1 - c4.win.hi) * 100).toFixed(1)}; ${((1 - c4.win.lo) * 100).toFixed(1)}]`, 1 - c4.win.p >= 0.7);
const c5 = boss.typ_pact_random;
add('C5', 'Boss, casuale: vittorie', '≤ 5 %', pct(c5.win.p), ci(c5.win), c5.win.p <= 0.05);
const c5b = boss.zero_pact_random;
add('C5', 'Boss, casuale con 7 Vampate possibili: vittorie', '≤ 5 %', pct(c5b.win.p), ci(c5b.win), c5b.win.p <= 0.05);

for (const id of ['E1', 'E2', 'E3']) {
  const e = chain.chain_greedy.enc[id];
  add('C6', `Scontro normale ${id}, greedy: vittorie`, '≥ 80 %', pct(e.win.p), ci(e.win), e.win.p >= 0.8);
}
{
  const e = chain.chain_greedy.enc.E4;
  add('C6*', 'Guardiano opzionale E4, greedy: vittorie (fuori target: non è uno scontro normale)', '(informativo)', pct(e.win.p), ci(e.win), null);
}
{
  // C7: scontri normali a mani libere (E2 + E3), esperta contro esperta che non cerca l'Infranto.
  const a = raw.chain_expert.enc, b = raw.chain_expert_noBreak.enc;
  const pool = (x) => [...x.E2.turnsWin, ...x.E3.turnsWin];
  const r = sumRatioCI(pool(a), pool(b), rng);
  const perFight = (x) => ((x.E2.brokenWin + x.E3.brokenWin) / (x.E2.wins + x.E3.wins)).toFixed(1);
  add('C7', "Valore del Break: durata media E2+E3, esperta vs esperta che non cerca l'Infranto", '−25 % … −40 %', pct(r.ratio), ci(r), inBand(-r.ratio, 0.25, 0.4),
    `Infranti per scontro: ${perFight(a)} (esperta) contro ${perFight(b)} (chi non lo cerca li ottiene comunque colpendo)`);
  for (const id of ['E1', 'E2', 'E3', 'E4']) {
    const rr = sumRatioCI(a[id].turnsWin, b[id].turnsWin, rng);
    add('C7*', `  dettaglio ${id}`, '(informativo)', pct(rr.ratio), ci(rr), null);
  }
  const g = raw.chain_greedy.enc;
  const rg = sumRatioCI(pool(a), pool(g), rng);
  add('C7*', '  esperta vs greedy (E2+E3)', '(informativo)', pct(rg.ratio), ci(rg), null);
}
add('C8', 'Durata scontro normale (umano)', '60–120 s', `mediana turni esperta: E2 ${chain.chain_expert.enc.E2.turnsWin.median}, E3 ${chain.chain_expert.enc.E3.turnsWin.median}`, '—', null, 'TEL al Gate 5; qui solo i turni');
add('C9', 'Durata boss (umano)', '4–7 min', `mediana turni esperta: ${c3.turnsWin.median} (di cui eroi ${c3.heroTurnsWin.median})`, '—', null, 'TEL al Gate 5; qui solo i turni');

const c12 = boss.typ_pact_imperfect_v;
add('C12', "Boss, esperta imperfetta ε=0,2 (tipico, Controcanto, Vampata d'emergenza)", '45–70 %', pct(c12.win.p), ci(c12.win), inBand(c12.win.p, 0.45, 0.7));
add('C12*', '  senza Vampata', '(informativo)', pct(boss.typ_pact_imperfect.win.p), ci(boss.typ_pact_imperfect.win), null);
add('C12*', '  senza Controcanto, con Vampata', '(informativo)', pct(boss.typ_nopact_imperfect_v.win.p), ci(boss.typ_nopact_imperfect_v.win), null);

for (const [k, name] of [['posture', 'Postura (≥ 1 cambio)'], ['timeline', 'Timeline (≥ 1 ritardo o anticipo)'], ['overheat', 'Overclock (≥ 1 spinta oltre 80 %)']]) {
  const u = c3.usage[k];
  add('C11', `Uso nelle vittorie dell'esperta: ${name}`, '≥ 90 %', pct(u.p), ci(u), u.p >= 0.9);
}
for (const [id, name] of [['abl_noPosture', 'senza postura'], ['abl_noTimeline', 'senza Timeline'], ['abl_noOverclock', 'senza Overclock'], ['abl_noBreak', 'senza cercare Infranto']]) {
  const d = diffProportions(boss[id].win, c3.win);
  add('C11*', `  necessità (ablazione ${name}): vittorie ${pct(boss[id].win.p)}`, '(informativo)', `${(d.d * 100).toFixed(1)} punti`, `[${(d.lo * 100).toFixed(1)}; ${(d.hi * 100).toFixed(1)}]`, null);
}

const m1 = boss.zero_pact_expert;
add('M1', 'Custodire è sostenibile: esperta, 0 incastonati, Controcanto', '≥ 75 %', pct(m1.win.p), ci(m1.win), m1.win.p >= 0.75);
add('M1*', '  senza Controcanto', '(informativo)', pct(boss.zero_nopact_expert.win.p), ci(boss.zero_nopact_expert.win), null);
for (const [id, tag] of [['seven_pact_expert', 'M2'], ['burn_pact_expert', 'M2+V']]) {
  const m2 = boss[id];
  const d = diffProportions(m2.win, m1.win);
  const dur = medianRatioCI(raw[id].turnsWin, raw.zero_pact_expert.turnsWin, rng);
  const okWin = inBand(d.d, 0.10, 0.15), okDur = inBand(-dur.ratio, 0.15, 0.25);
  const what = tag === 'M2' ? '7 incastonati dal menu' : '7 incastonati in battaglia (Vampate)';
  add(tag, `Incastonare tenta (${what}): vittorie vs M1`, '+10 … +15 punti', `${(d.d * 100).toFixed(1)} punti (${pct(m2.win.p)})`, `[${(d.lo * 100).toFixed(1)}; ${(d.hi * 100).toFixed(1)}]`, okWin, 'basta una delle due condizioni');
  add(tag, `Incastonare tenta (${what}): durata del boss vs M1`, '−15 % … −25 %', pct(dur.ratio), ci(dur), okDur, 'basta una delle due condizioni');
  add(tag, `  ⇒ esito ${tag} (una delle due)`, '', okWin ? 'vittorie' : okDur ? 'durata' : 'nessuna', '—', okWin || okDur);
}

// ------------------------------------------------------------------ rapporto
const L = [];
L.push('# Solaris Fracta — Bilanciamento del combattimento (Gate 1)');
L.push('');
L.push('> File generato da `npm run sim` (`sim/run.js`). Non modificare a mano: rilanciare lo script.');
L.push('');
L.push(`- **Seme di base:** ${SEED} (la battaglia *i* di ogni scenario usa il seme ${SEED} + *i*: gli scenari sono appaiati).`);
L.push(`- **Battaglie:** ${BATTLES} per ogni scenario del boss; ${CHAIN} catene E1→E4 per ogni politica.`);
L.push('- **Intervalli al 95 %:** Wilson per le proporzioni; statistiche d\'ordine per le mediane; Newcombe per le differenze; bootstrap seedato (1.000 ricampionamenti) per i rapporti di durata.');
L.push('- **PASS/FAIL** si decide sul valore misurato; l\'intervallo dice quanto è solido. Le righe con asterisco sono informative.');
L.push('- **Onestà dei bot:** le politiche decidono solo da `observe(state)`; PRNG separato da quello di battaglia (vedi `sim/policies.js`, `test/bots.honesty.test.js`).');
L.push('');
L.push('## 1. Target');
L.push('');
L.push('| # | Metrica | Target | Misurato | IC 95 % | Esito | Nota |');
L.push('|---|---|---|---|---|---|---|');
for (const t of T) L.push(`| ${t.id} | ${t.metric} | ${t.target} | ${t.measured} | ${t.interval} | ${t.pass == null ? '—' : `**${verdict(t.pass)}**`} | ${t.note} |`);
L.push('');
// Un target «una delle due» (M2) è mancato solo se è mancato il suo esito complessivo.
const eitherOk = (t) => T.some((x) => x.id === t.id && x.metric.includes('⇒ esito') && x.pass === true);
const failed = T.filter((t) => t.pass === false && !eitherOk(t));
L.push(failed.length ? `**Target non soddisfatti: ${failed.length}** — ${failed.map((t) => `${t.id} (${t.metric.trim()})`).join('; ')}.` : '**Tutti i target misurati dal simulatore sono soddisfatti.**');
L.push('');
L.push('## 2. Boss: tutti gli scenari');
L.push('');
L.push('Insiemi di Frammenti: ' + Object.entries(FRAGMENT_SETS).map(([k, v]) => `**${k}** = ${v.label}`).join('; ') + '. Party dopo la Brace d\'Eco: vita piena, 2 Tonici + 1 Scintilla, veglia di Kaelen (Cadenza al 50 %).');
L.push('');
L.push('| Scenario | Vittorie | IC 95 % | Margine HP mediano | Turni mediani (vittorie) | Arriva in Fase 2 | Vampate/vittoria |');
L.push('|---|---|---|---|---|---|---|');
for (const sc of BOSS_SCENARIOS) {
  const b = boss[sc.id];
  L.push(`| ${b.label} | ${pct(b.win.p)} | ${ci(b.win)} | ${pct(b.margin.median, 0)} | ${Number.isFinite(b.turnsWin.median) ? b.turnsWin.median : 'n/d'} | ${pct(b.reachedPhase2.p, 0)} | ${b.vampatePerWin.toFixed(2)} |`);
}
L.push('');
L.push('### Uso delle meccaniche nelle vittorie (quota di partite vinte in cui compare almeno una volta)');
L.push('');
L.push('| Scenario | Postura | Timeline | Overclock >80 % | Calore sostenuto | Infranto | Cadenza | Controcanto | Vampata | Punito dal Registro |');
L.push('|---|---|---|---|---|---|---|---|---|---|');
for (const sc of BOSS_SCENARIOS) {
  const u = boss[sc.id].usage;
  if (!boss[sc.id].win.k) continue;
  L.push(`| ${boss[sc.id].label} | ${['posture', 'timeline', 'overheat', 'sustained', 'broken', 'cadenza', 'controcanto', 'vampata', 'punished'].map((k) => pct(u[k].p, 0)).join(' | ')} |`);
}
L.push('');
L.push('## 3. Scontri normali (catena E1 → E2 → E3 → E4)');
L.push('');
L.push('HP e Cadenza si conservano tra gli scontri; dopo ogni vittoria ogni eroe recupera il 30 % della vita massima (chi è a terra si rialza al 30 %). Frammenti secondo il beat sheet, tutti custoditi. Il tasso di vittoria di uno scontro è condizionato all\'averlo raggiunto.');
L.push('');
L.push('| Politica | Scontro | Raggiunto | Vittorie | IC 95 % | Turni mediani | Margine HP mediano |');
L.push('|---|---|---|---|---|---|---|');
for (const sc of CHAIN_SCENARIOS) for (const id of Object.keys(chain[sc.id].enc)) {
  const e = chain[sc.id].enc[id];
  L.push(`| ${chain[sc.id].label} | ${id} | ${e.n} | ${pct(e.win.p)} | ${ci(e.win)} | ${Number.isFinite(e.turnsWin.median) ? e.turnsWin.median : 'n/d'} | ${pct(e.margin.median, 0)} |`);
}
L.push('');
L.push('## 4. Numeri in vigore (dai file di dati)');
L.push('');
L.push('| Eroe | Vita | Attacco | Difesa | Velocità |');
L.push('|---|---|---|---|---|');
for (const h of HERO_IDS) L.push(`| ${HEROES[h].name} | ${HEROES[h].maxHp} | ${HEROES[h].atk} | ${HEROES[h].def} | ${HEROES[h].speed} |`);
L.push('');
L.push('| Nemico | Vita | Attacco | Difesa | Velocità | Risonanza | Guscio | Debolezze | Assorbe / resiste |');
L.push('|---|---|---|---|---|---|---|---|---|');
for (const e of Object.values(ENEMIES)) {
  const phases = e.phases ?? [e];
  phases.forEach((p, i) => L.push(`| ${e.name}${e.phases ? ` — fase ${i + 1} (${p.name})` : ''} | ${p.maxHp} | ${p.atk} | ${p.def} | ${e.speed} | ${p.shield} | ${e.guard ?? '—'} | ${(p.weak ?? []).join(', ') || '—'} | ${[...(p.absorb ?? []).map((x) => `assorbe ${x}`), ...(p.resist ?? []).map((x) => `resiste ${x}`)].join(', ') || '—'} |`));
}
L.push('');
L.push('## 5. Come riprodurre');
L.push('');
L.push('```');
L.push('npm install');
L.push('npm test');
L.push(`npm run sim -- --battles ${BATTLES} --chain ${CHAIN} --seed ${SEED}`);
L.push('```');
L.push('');

const outDir = join(here, '..', 'docs', 'gate1');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'BILANCIAMENTO.md'), L.join('\n'));
writeFileSync(join(outDir, 'bilanciamento.json'), JSON.stringify({ seed: SEED, battles: BATTLES, chains: CHAIN, targets: T, boss, chain }, null, 2));
process.stderr.write(`Rapporto scritto in docs/gate1/ (${elapsed} s)\n`);
for (const t of T) if (t.pass != null) process.stdout.write(`${verdict(t.pass)}  ${t.id.padEnd(5)} ${t.metric.trim()} → ${t.measured} ${t.interval}\n`);
process.exitCode = 0;
