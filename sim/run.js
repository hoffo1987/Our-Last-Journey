// npm run sim — Monte Carlo del bilanciamento. Rigenera:
//   docs/gate1/BILANCIAMENTO.md  e  docs/gate1/bilanciamento.json
// Uso: node sim/run.js [--battles 2000] [--chain 1000] [--seed 20261204] [--workers 4] [--replicas 4] [--out cartella]
// Stessi argomenti ⇒ stesso rapporto, byte per byte (nessuna data nel file).

import { Worker } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { BOSS_SCENARIOS, CHAIN_SCENARIOS, FRAGMENT_SETS, REPLICATED, REPLICA_STRIDE } from './scenarios.js';
import { wilson, medianCI, diffProportions, medianRatioCI, sumRatioCI, judge, verdictText } from './stats.js';
import { makeRng } from '../src/combat/rng.js';
import { RULES } from '../src/data/combat/rules.js';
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
const REPLICAS = arg('replicas', 4); // blocchi di semi in più per i target a soglia (0 = nessuno)
if (BATTLES >= REPLICA_STRIDE) throw new Error('Troppe battaglie: i blocchi di semi si sovrapporrebbero.');

/** jobs: [{ key, scenario, baseSeed }] → { key: dati grezzi } */
function runAll(jobs) {
  return new Promise((resolve, reject) => {
    const results = {};
    const queue = [...jobs];
    let active = 0;
    const startWorker = () => {
      const w = new Worker(join(here, 'worker.js'), { workerData: { battlesFor: { boss: BATTLES, chain: CHAIN }, baseSeed: SEED } });
      const next = () => {
        const job = queue.shift();
        if (!job) { w.terminate(); if (--active === 0) resolve(results); return; }
        w.postMessage(job);
      };
      w.on('message', (r) => { results[r.key] = r; process.stderr.write(`  fatto: ${r.key}\n`); next(); });
      w.on('error', reject);
      active++;
      next();
    };
    for (let i = 0; i < Math.min(WORKERS, jobs.length); i++) startWorker();
  });
}

const pct = (x, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)} %` : 'n/d');
const ci = (c, d = 1) => `[${(c.lo * 100).toFixed(d)}; ${(c.hi * 100).toFixed(d)}]`;

const t0 = Date.now();
process.stderr.write(`Monte Carlo: ${BOSS_SCENARIOS.length} scenari boss × ${BATTLES} battaglie, ${CHAIN_SCENARIOS.length} catene × ${CHAIN}; seme ${SEED}; ${REPLICAS} blocchi di replica\n`);
const blockSeed = (k) => SEED + k * REPLICA_STRIDE;
const jobs = [...BOSS_SCENARIOS, ...CHAIN_SCENARIOS].map((sc) => ({ key: sc.id, scenario: sc, baseSeed: SEED }));
for (let k = 1; k <= REPLICAS; k++) for (const id of REPLICATED) jobs.push({ key: `${id}@${k}`, scenario: BOSS_SCENARIOS.find((s) => s.id === id), baseSeed: blockSeed(k) });
const all = await runAll(jobs);
const raw = Object.fromEntries([...BOSS_SCENARIOS, ...CHAIN_SCENARIOS].map((sc) => [sc.id, all[sc.id]]));
const replica = (k) => Object.fromEntries(REPLICATED.map((id) => [id, all[`${id}@${k}`]]));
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

// ------------------------------------------------------------------ target a soglia del boss
// Calcolati da una funzione sola, applicata al blocco primario e a ogni blocco di replica:
// l'esito di una riga è lo stesso calcolo, su semi diversi.
const rng = makeRng(SEED ^ 0x1234567);
const loss = (w) => ({ p: 1 - w.p, lo: 1 - w.hi, hi: 1 - w.lo, k: w.n - w.k, n: w.n });
function bossChecks(R) {
  const win = (id) => wilson(R[id].wins, R[id].n);
  const prop = (w, lo, hi) => ({ kind: 'prop', x: w.p, lo: w.lo, hi: w.hi, k: w.k, n: w.n, ...judge(w.p, w.lo, w.hi, lo, hi) });
  const med = (m, lo, hi) => ({ kind: 'median', x: m.median, lo: m.lo, hi: m.hi, ...judge(m.median, m.lo, m.hi, lo, hi) });
  const out = {
    c3_win: prop(win('typ_pact_expert'), 0.85, 0.95),
    c3_margin: med(medianCI(R.typ_pact_expert.margins), 0.2, 0.4),
    c3v_win: prop(win('typ_pact_expert_v'), 0.85, 0.95),
    c3v_margin: med(medianCI(R.typ_pact_expert_v.margins), 0.2, 0.4),
    c4: prop(loss(win('typ_pact_greedy')), 0.7, 1),
    c4_v: prop(loss(win('typ_pact_greedy_v')), 0.7, 1),
    c4_seven: prop(loss(win('seven_pact_greedy')), 0.7, 1),
    c5: prop(win('typ_pact_random'), 0, 0.05),
    c5_zero: prop(win('zero_pact_random'), 0, 0.05),
    c12: prop(win('typ_pact_imperfect_v'), 0.45, 0.7),
    m1: prop(win('zero_pact_expert'), 0.75, 1),
  };
  for (const [id, tag] of [['seven_pact_expert', 'm2'], ['burn_pact_expert', 'm2v']]) {
    const d = diffProportions(win(id), win('zero_pact_expert'));
    const dur = medianRatioCI(R[id].turnsWin, R.zero_pact_expert.turnsWin, rng);
    const w = { kind: 'diff', x: d.d, lo: d.lo, hi: d.hi, p: win(id).p, ...judge(d.d, d.lo, d.hi, 0.10, 0.15) };
    const t = { kind: 'ratio', x: dur.ratio, lo: dur.lo, hi: dur.hi, ...judge(-dur.ratio, -dur.hi, -dur.lo, 0.15, 0.25) };
    out[`${tag}_win`] = w;
    out[`${tag}_dur`] = t;
    // «Una delle due»: passa se ne passa una; è solido se una delle due passa in modo solido
    // (o, se mancano entrambe, se mancano entrambe in modo solido).
    const pass = w.pass || t.pass;
    out[tag] = { kind: 'either', by: w.pass ? 'vittorie' : t.pass ? 'durata' : 'nessuna', pass, solid: pass ? (w.pass && w.solid) || (t.pass && t.solid) : w.solid && t.solid };
  }
  return out;
}
const CK = bossChecks(raw);
const REP = [];
for (let k = 1; k <= REPLICAS; k++) REP.push(bossChecks(replica(k)));
/** Stabilità: in quanti blocchi (primario + repliche) il valore puntuale soddisfa il target. */
const stab = (key) => {
  const blocks = [CK[key], ...REP.map((r) => r[key])];
  const passes = blocks.filter((b) => b.pass).length;
  let pooled = null;
  if (CK[key].kind === 'prop') pooled = wilson(blocks.reduce((a, b) => a + b.k, 0), blocks.reduce((a, b) => a + b.n, 0));
  return { key, passes, blocks: blocks.length, stable: passes === blocks.length || passes === 0, values: blocks.map((b) => b.x ?? null), by: blocks.map((b) => b.by ?? null), pooled };
};

const T = [];
const add = (id, metric, target, measured, interval, j, note = '', key = null) => {
  const st = key && REPLICAS > 0 ? stab(key) : null;
  // Un esito che cambia da un blocco di semi all'altro non è mai «solido», qualunque sia l'intervallo.
  const jj = j && st && !st.stable ? { ...j, solid: false } : j;
  T.push({ id, metric, target, measured, interval, pass: jj ? jj.pass : null, solid: jj ? jj.solid : null, verdict: verdictText(jj), seeds: st ? `${st.passes}/${st.blocks}` : '—', note, key });
};

add('C1', 'L’Ordito non mente', '0 discrepanze su 10.000 battaglie', 'verificato da `npm test` (test/timeline.c1.test.js)', '—', null, 'INV: non è una misura del simulatore');
add('C2', "Determinismo dell'ordine", 'stesso seme + stessi input ⇒ stessa partita', 'verificato da `npm test` (test/determinism.c2.test.js)', '—', null, 'INV: non è una misura del simulatore');

const c3 = boss.typ_pact_expert, c3v = boss.typ_pact_expert_v;
add('C3', 'Boss, esperta: vittorie (tipico, Controcanto, senza Vampata)', '85–95 %', pct(c3.win.p), ci(c3.win), CK.c3_win, '', 'c3_win');
add('C3', 'Boss, esperta: margine HP mediano nelle vittorie (stesso scenario)', '20–40 %', pct(c3.margin.median), ci(c3.margin), CK.c3_margin, '', 'c3_margin');
add('C3+V', "Boss, esperta con Vampata d'emergenza: vittorie (D-08)", '85–95 %', pct(c3v.win.p), ci(c3v.win), CK.c3v_win, `${c3v.vampatePerWin.toFixed(2)} Vampate per vittoria`, 'c3v_win');
add('C3+V', 'Boss, esperta con Vampata: margine HP mediano', '20–40 %', pct(c3v.margin.median), ci(c3v.margin), CK.c3v_margin, 'la Vampata è un ripristino completo: gonfia il margine per costruzione', 'c3v_margin');

const lossRow = (id, label, scId, key, note) => { const l = loss(boss[scId].win); add(id, label, '≥ 70 %', pct(l.p), ci(l), CK[key], note, key); };
lossRow('C4', 'Boss, ignora Ordito e Infranto: sconfitte (tipico, Controcanto, senza Vampata)', 'typ_pact_greedy', 'c4', 'scenario primario; la politica usa Controcanto, debolezze note e Registro (§1.2)');
lossRow('C4+V', "Boss, ignora Ordito e Infranto con Vampata d'emergenza: sconfitte", 'typ_pact_greedy_v', 'c4_v', 'robustezza: TARGET.md non dice se la Vampata è esclusa');
lossRow('C4/7', 'Boss, ignora Ordito e Infranto con 7 incastonati dal menu: sconfitte', 'seven_pact_greedy', 'c4_seven', "robustezza: TARGET.md non fissa l'insieme di Frammenti");
{ const l = loss(boss.typ_nopact_greedy.win); add('C4*', '  senza Controcanto (falò saltato)', '(informativo)', pct(l.p), ci(l), null); }
const c5 = boss.typ_pact_random;
add('C5', 'Boss, casuale: vittorie', '≤ 5 %', pct(c5.win.p), ci(c5.win), CK.c5, '', 'c5');
const c5b = boss.zero_pact_random;
add('C5', 'Boss, casuale con 7 Vampate possibili: vittorie', '≤ 5 %', pct(c5b.win.p), ci(c5b.win), CK.c5_zero, '', 'c5_zero');

for (const id of ['E1', 'E2', 'E3']) {
  const e = chain.chain_greedy.enc[id];
  add('C6', `Scontro normale ${id}, greedy: vittorie`, '≥ 80 %', pct(e.win.p), ci(e.win), judge(e.win.p, e.win.lo, e.win.hi, 0.8, 1));
}
{
  // Dal Gate 1b E4 è il boss (D-23): nella catena è informativo, le misure del boss stanno negli scenari isolati.
  const e = chain.chain_greedy.enc.E4;
  if (e) add('C6*', 'Boss in catena (E4), greedy: vittorie (informativo: stato lasciato da E3)', '(informativo)', pct(e.win.p), ci(e.win), null);
}
{
  // C7: scontri normali a mani libere (E2 + E3), esperta contro esperta che non cerca l'Infranto.
  const a = raw.chain_expert.enc, b = raw.chain_expert_noInfranto.enc;
  const pool = (x) => [...x.E2.turnsWin, ...x.E3.turnsWin];
  const r = sumRatioCI(pool(a), pool(b), rng);
  const perFight = (x) => ((x.E2.infrantoWin + x.E3.infrantoWin) / (x.E2.wins + x.E3.wins)).toFixed(1);
  add('C7', "Valore dell'Infranto: durata media E2+E3, esperta vs esperta che non cerca l'Infranto", '−25 % … −40 %', pct(r.ratio), ci(r), judge(-r.ratio, -r.hi, -r.lo, 0.25, 0.4),
    `Infranti per scontro: ${perFight(a)} (esperta) contro ${perFight(b)} (chi non lo cerca li ottiene comunque colpendo)`);
  for (const id of ['E1', 'E2', 'E3']) {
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
add('C12', "Boss, esperta imperfetta ε=0,2 (tipico, Controcanto, Vampata d'emergenza)", '45–70 %', pct(c12.win.p), ci(c12.win), CK.c12, '', 'c12');
add('C12*', '  senza Vampata', '(informativo)', pct(boss.typ_pact_imperfect.win.p), ci(boss.typ_pact_imperfect.win), null);
add('C12*', '  senza Controcanto, con Vampata', '(informativo)', pct(boss.typ_nopact_imperfect_v.win.p), ci(boss.typ_nopact_imperfect_v.win), null);

for (const [k, name] of [['posture', 'Postura (≥ 1 cambio)'], ['ordito', 'Ordito (≥ 1 ritardo o anticipo)'], ['overheat', 'Fuorigiri (≥ 1 spinta oltre 80 %)']]) {
  const u = c3.usage[k];
  add('C11', `Uso nelle vittorie dell'esperta: ${name}`, '≥ 90 %', pct(u.p), ci(u), judge(u.p, u.lo, u.hi, 0.9, 1));
}
for (const [id, name] of [['abl_noPosture', 'senza postura'], ['abl_noOrdito', 'senza Ordito'], ['abl_noFuorigiri', 'senza Fuorigiri'], ['abl_noInfranto', 'senza cercare Infranto']]) {
  const d = diffProportions(boss[id].win, c3.win);
  add('C11*', `  necessità (ablazione ${name}): vittorie ${pct(boss[id].win.p)}`, '(informativo)', `${(d.d * 100).toFixed(1)} punti`, `[${(d.lo * 100).toFixed(1)}; ${(d.hi * 100).toFixed(1)}]`, null);
}

const m1 = boss.zero_pact_expert;
add('M1', 'Custodire è sostenibile: esperta, 0 incastonati, Controcanto', '≥ 75 %', pct(m1.win.p), ci(m1.win), CK.m1, '', 'm1');
add('M1*', '  senza Controcanto', '(informativo)', pct(boss.zero_nopact_expert.win.p), ci(boss.zero_nopact_expert.win), null);
for (const [tag, k] of [['M2', 'm2'], ['M2+V', 'm2v']]) {
  const w = CK[`${k}_win`], t = CK[`${k}_dur`];
  const what = tag === 'M2' ? '7 incastonati dal menu' : '7 incastonati in battaglia (Vampate)';
  add(tag, `Incastonare tenta (${what}): vittorie vs M1`, '+10 … +15 punti', `${(w.x * 100).toFixed(1)} punti (${pct(w.p)})`, `[${(w.lo * 100).toFixed(1)}; ${(w.hi * 100).toFixed(1)}]`, w, 'basta una delle due condizioni', `${k}_win`);
  add(tag, `Incastonare tenta (${what}): durata del boss vs M1`, '−15 % … −25 %', pct(t.x), ci(t), t, 'basta una delle due condizioni', `${k}_dur`);
  add(tag, `  ⇒ esito ${tag} (una delle due)`, '', CK[k].by, '—', CK[k], '', k);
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
L.push('- **Esito:** PASS/FAIL si decide sul valore misurato del blocco primario, ma è **netto** solo se l\'intervallo al 95 % sta tutto dalla stessa parte delle soglie *e* l\'esito è lo stesso in tutti i blocchi di semi (§1.1). Altrimenti è scritto **«(al limite)»**: l\'esito dipende dal seme e non va letto come acquisito. Le righe con asterisco sono informative.');
L.push(`- **Blocchi di semi:** i target a soglia del boss sono ricalcolati su ${REPLICAS} blocchi in più, disgiunti dal primario (basi ${Array.from({ length: REPLICAS }, (_, i) => blockSeed(i + 1)).join(', ') || '—'}; ${BATTLES} battaglie ciascuno). La colonna «Semi» dice in quanti blocchi su ${REPLICAS + 1} il valore puntuale soddisfa il target.`);
L.push('- **Onestà dei bot:** le politiche decidono solo da `observe(state)`; PRNG separato da quello di battaglia (vedi `sim/policies.js`, `test/bots.honesty.test.js`). Gli handicap di ogni politica sono solo quelli dichiarati (§1.2).');
L.push('');
L.push('## 1. Target');
L.push('');
L.push('| # | Metrica | Target | Misurato | IC 95 % | Esito | Semi | Nota |');
L.push('|---|---|---|---|---|---|---|---|');
for (const t of T) L.push(`| ${t.id} | ${t.metric} | ${t.target} | ${t.measured} | ${t.interval} | ${t.pass == null ? '—' : `**${t.verdict}**`} | ${t.seeds} | ${t.note} |`);
L.push('');
// Un target «una delle due» (M2) è mancato solo se è mancato il suo esito complessivo.
const eitherOk = (t) => T.some((x) => x.id === t.id && x.metric.includes('⇒ esito') && x.pass === true);
const failed = T.filter((t) => t.pass === false && !eitherOk(t));
const shaky = T.filter((t) => t.pass != null && t.solid === false && !(t.pass === false && eitherOk(t)));
const names = (list) => list.map((t) => `${t.id} (${t.metric.trim()})`).join('; ');
L.push(failed.length ? `**Target non soddisfatti: ${failed.length}** — ${names(failed)}.` : '**Tutti i target misurati dal simulatore sono soddisfatti.**');
L.push('');
L.push(shaky.length ? `**Esiti al limite (dipendono dal seme): ${shaky.length}** — ${names(shaky)}.` : '**Nessun esito al limite:** ogni PASS e ogni FAIL qui sopra ha l\'intervallo tutto dalla stessa parte delle soglie e non cambia da un blocco di semi all\'altro.');
L.push('');
L.push('### 1.1 Stabilità rispetto al seme');
L.push('');
if (REPLICAS > 0) {
  L.push(`Stesso calcolo, ${REPLICAS + 1} blocchi di ${BATTLES} battaglie su semi disgiunti (il primo è il blocco primario). «Insieme» è la stima su tutte le battaglie dei blocchi (solo per le proporzioni).`);
  L.push('');
  L.push(`| Target | Soglia | ${Array.from({ length: REPLICAS + 1 }, (_, i) => `Blocco ${i}`).join(' | ')} | Soddisfatto in | Insieme (IC 95 %) |`);
  L.push(`|---|---|${'---|'.repeat(REPLICAS + 1)}---|---|`);
  const rows = [
    ['c3_win', 'C3 vittorie', '85–95 %'], ['c3_margin', 'C3 margine HP', '20–40 %'], ['c3v_win', 'C3+V vittorie', '85–95 %'], ['c3v_margin', 'C3+V margine HP', '20–40 %'],
    ['c4', 'C4 sconfitte', '≥ 70 %'], ['c4_v', 'C4+V sconfitte', '≥ 70 %'], ['c4_seven', 'C4/7 sconfitte', '≥ 70 %'],
    ['c5', 'C5 vittorie', '≤ 5 %'], ['c5_zero', 'C5 (7 Vampate) vittorie', '≤ 5 %'], ['c12', 'C12 vittorie', '45–70 %'], ['m1', 'M1 vittorie', '≥ 75 %'],
    ['m2_win', 'M2 vittorie vs M1', '+10…+15 punti'], ['m2_dur', 'M2 durata vs M1', '−15…−25 %'], ['m2', 'M2 (una delle due)', ''],
    ['m2v_win', 'M2+V vittorie vs M1', '+10…+15 punti'], ['m2v_dur', 'M2+V durata vs M1', '−15…−25 %'], ['m2v', 'M2+V (una delle due)', ''],
  ];
  for (const [key, name, thr] of rows) {
    const st = stab(key);
    const cells = st.values.map((v, i) => (v == null ? st.by[i] : CK[key].kind === 'diff' ? `${(v * 100).toFixed(1)} punti` : pct(v)));
    L.push(`| ${name} | ${thr} | ${cells.join(' | ')} | ${st.passes}/${st.blocks} | ${st.pooled ? `${pct(st.pooled.p, 2)} ${ci(st.pooled, 2)}` : '—'} |`);
  }
} else L.push('Non calcolata (`--replicas 0`).');
L.push('');
L.push('### 1.2 Che cosa fa (e non fa) la politica «ignora Ordito e Infranto»');
L.push('');
L.push('TARGET C4 la definisce «solo attacco/cura». Gli handicap sono **soltanto** questi: non cambia postura per scelta, non usa Indugio né Sprone, non usa supporto né difese (Barriera, Saldo, Dietro di me, Chiama), non pianifica l\'Infranto. Per il resto gioca in buona fede con ciò che la vista mostra: sceglie il colpo col danno atteso più alto **contando le debolezze e le resistenze già scoperte**, usa il **Controcanto** quando è il colpo migliore, cura sotto il 35 % di vita, e **legge il Registro**: non ripete la mossa segnata se ha un altro attacco o un\'altra cura (Kaelen in Egida ha un solo attacco, «Colpo»: lì la ripetizione è forzata dall\'handicap di postura).');
L.push('');
L.push(`TARGET.md non dice né con quale insieme di Frammenti né se la Vampata è ammessa. Lo scenario primario (dichiarato prima delle misure) è «tipico, senza Vampata»; le righe **C4+V** e **C4/7** misurano le due letture alternative e hanno un esito proprio. Senza il patto del falò (riga C4*) la politica non ha il Controcanto.`);
L.push('');
L.push(`**Storia della misura.** La prima versione di questa politica aveva tre handicap non dichiarati (mai il Controcanto, debolezze note ignorate, Registro ignorato) e perdeva il 100 %. Tolti quelli, con il Controcanto di allora (colpi 1,6/1,4/1,4, senza tetto d'uso) vinceva il 53,5 % nello scenario primario (2.000 battaglie, seme 20261204; sconfitte 46,5 %): C4 era mancato. La correzione è nelle regole, non nel bot: il Controcanto ora vale per ciò che *tiene* (colpi ${RULES.controcanto.hits.map((h) => String(h.power).replace('.', ',')).join('/')}, al più ${RULES.controcanto.perBattle} volte per scontro; COMBAT_SPEC §5.6 e §12).`);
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
L.push('| Scenario | Postura | Ordito | Fuorigiri >80 % | Calore sostenuto | Infranto | Cadenza | Controcanto | Vampata | Punito dal Registro |');
L.push('|---|---|---|---|---|---|---|---|---|---|');
for (const sc of BOSS_SCENARIOS) {
  const u = boss[sc.id].usage;
  if (!boss[sc.id].win.k) continue;
  L.push(`| ${boss[sc.id].label} | ${['posture', 'ordito', 'overheat', 'sustained', 'infranto', 'cadenza', 'controcanto', 'vampata', 'punished'].map((k) => pct(u[k].p, 0)).join(' | ')} |`);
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
L.push(`npm run sim -- --battles ${BATTLES} --chain ${CHAIN} --seed ${SEED} --replicas ${REPLICAS}`);
L.push('```');
L.push('');

const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args[outIdx + 1] : join(here, '..', 'docs', 'gate1'); // --out: per provare altri semi senza toccare il rapporto
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'BILANCIAMENTO.md'), L.join('\n'));
writeFileSync(join(outDir, 'bilanciamento.json'), JSON.stringify({ seed: SEED, battles: BATTLES, chains: CHAIN, replicas: REPLICAS, replicaSeeds: Array.from({ length: REPLICAS }, (_, i) => blockSeed(i + 1)), targets: T, stability: REPLICAS > 0 ? Object.fromEntries(Object.keys(CK).map((k) => [k, stab(k)])) : null, boss, chain }, null, 2));
process.stderr.write(`Rapporto scritto in ${outDir} (${elapsed} s)\n`);
for (const t of T) if (t.pass != null) process.stdout.write(`${t.verdict.padEnd(17)} ${t.id.padEnd(5)} ${t.metric.trim()} → ${t.measured} ${t.interval}  semi ${t.seeds}\n`);
process.exitCode = 0;
