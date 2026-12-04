// Prova d'identità della voce 1b-01 (PIANO_1B): le rinomine degli identificativi non cambiano nessun
// comportamento. Riproducibile da zero, senza ritocchi a mano:
//   1. estrae dal repository la base, il commit prima delle rinomine (4b01e8d: src/combat, src/data/combat,
//      sim, package.json) in <cartella>/base;
//   2. la copia in <cartella>/rinominato e le applica la sola mappa dei nomi di PIANO_1B §1 (le regole qui
//      sotto, in JavaScript: niente sed) e lo spostamento src/combat/timeline.js → ordito.js. Nelle frasi
//      dei commenti e delle stringhe «la Timeline» diventa «l’Ordito» con l'apostrofo TIPOGRAFICO: un
//      apostrofo dritto finirebbe dentro stringhe tra apici e romperebbe la sintassi;
//   3. controlla che ogni file sia JavaScript valido (node --check);
//   4. gioca le stesse battaglie sulle due versioni e le confronta EVENTO PER EVENTO, con esito, metriche
//      e Frammenti; per una parte, a ogni passo, anche observe(), le azioni lecite e l'anteprima di ogni
//      azione lecita. Negli eventi della base i nomi vecchi si leggono con la stessa mappa (TOK).
//   Con --sensibilita rifà il confronto contro una copia del rinominato con una mutazione minima (il
//   moltiplicatore dei critici da 1,5 a 1,51): il confronto deve trovare differenze, altrimenti non prova
//   niente.
//
// Uso:   node tools/identita/prova.mjs <cartella di lavoro> [--base=4b01e8d] [--semi=7,99991] [--battaglie=30] [--sensibilita]
// Esce con 0 se le differenze sono zero (e, con --sensibilita, se la mutazione ne produce); stampa un JSON.
// La cartella di lavoro viene svuotata e riscritta: va data fuori dal repository.

import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (nome, def) => args.find((a) => a.startsWith(`--${nome}=`))?.slice(nome.length + 3) ?? def;
const LAVORO = args.find((a) => !a.startsWith('--'));
if (!LAVORO) { console.error('Uso: node tools/identita/prova.mjs <cartella di lavoro> [--base=4b01e8d] [--semi=7,99991] [--battaglie=30] [--sensibilita]'); process.exit(2); }
const W = resolve(LAVORO);
if (W === REPO || W.startsWith(REPO + '/')) { console.error('La cartella di lavoro deve stare fuori dal repository.'); process.exit(2); }
const BASE = opt('base', '4b01e8d');
const SEMI = opt('semi', '7,99991').split(',').map(Number);
const N = Number(opt('battaglie', '30'));
const SENSIBILITA = args.includes('--sensibilita');

// ─── La mappa dei nomi (PIANO_1B §1), in ordine: ogni regola si applica a tutto il file, come `sed -f`. ───
// `ap` è l'apostrofo tipografico: nelle frasi dei commenti e delle stringhe.
const ap = '’';
const COMUNI = [
  [/timeline\.c1\.test/g, '@@C1FILE@@'], // il nome del file di test resta (PIANO_1B §0)
  [/TIMELINE_DELAY/g, 'INDUGIO'],
  [/TIMELINE_HASTE/g, 'SPRONE'],
  [/timeline_delay/g, 'indugio'],
  [/timeline_haste/g, 'sprone'],
  [/previewTimeline/g, 'previewOrdito'],
  [/maskTimeline/g, 'maskOrdito'],
  [/noTimeline/g, 'noOrdito'],
  [/previewSlots/g, 'orditoSlots'],
  [/Timeline CTB deterministica/g, 'Ordito CTB deterministico'],
  [/\b([Dd]|[Nn]|[Ss]u|[Aa]|[Dd]a)ella Timeline/g, `$1ell${ap}Ordito`],
  [/\b([Aa])lla Timeline/g, `$1ll${ap}Ordito`],
  [/\b([Dd]a)lla Timeline/g, `$1ll${ap}Ordito`],
  [/\b([Ss]u)lla Timeline/g, `$1ll${ap}Ordito`],
  [/\bla Timeline/g, `l${ap}Ordito`],
  [/\bLa Timeline/g, `L${ap}Ordito`],
  [/Timeline/g, 'Ordito'],
  [/timeline/g, 'ordito'],
  [/frattura/g, 'affondo'],
  [/Frattura/g, 'Affondo'],
  [/noOverclock/g, 'noFuorigiri'],
  [/l'Overclock/g, 'il Fuorigiri'],
  [/Overclock/g, 'Fuorigiri'],
  [/overclock/g, 'fuorigiri'],
  [/forcedBreak/g, 'risonanza'],
  [/extraBreak/g, 'extraRisonanza'],
  [/breakPower/g, 'intaccaSuDebolezza'],
  [/onBreak/g, 'onInfranto'],
  [/brokenDamageMult/g, 'infrantoDamageMult'],
  [/brokenWin/g, 'infrantoWin'],
  [/wasBroken/g, 'eraInfranto'],
  [/BROKEN/g, 'INFRANTO'],
  [/\bbroken\b/g, 'infranto'],
  [/breakAmount/g, 'intaccoDi'],
  [/breakPlan/g, 'pianoInfranto'],
  [/Valore del Break/g, `Valore dell${ap}Infranto`],
  [/Timeline e Break/g, 'Ordito e Infranto'],
  [/Ordito e Break/g, 'Ordito e Infranto'],
  [/l_delay/g, 'l_indugio'],
  [/l_haste/g, 'l_sprone'],
  [/'call'/g, "'chiama'"],
  [/\bcall: \{/g, 'chiama: {'],
  [/sordineWeakness/g, 'tutteDebolezze'],
  [/extraSlot/g, 'bersagliAnnunciati'],
  [/bossHp/g, 'vitaBoss'],
  [/longBarrier/g, 'indugioPiuUno'],
  [/ventRepair/g, 'sfiatoRipara'],
  [/strongCounter/g, 'contrattaccoForte'],
  [/@@C1FILE@@/g, 'timeline.c1.test'],
];
// `noBreak` ha due nomi nuovi: nel motore è il colpo che non intacca, nel simulatore l'ablazione «senza Infranto».
const REGOLE = {
  motore: [...COMUNI, [/noBreak/g, 'nonIntacca']],
  sim: [...COMUNI, [/noBreak/g, 'noInfranto']],
};
// Gli stessi nomi, quando compaiono come valori negli eventi e nelle viste della base (stringhe JSON).
const TOK = {
  timeline_delay: 'indugio', timeline_haste: 'sprone', broken: 'infranto', frattura: 'affondo', l_delay: 'l_indugio', l_haste: 'l_sprone', call: 'chiama',
  timeline: 'ordito', sordineWeakness: 'tutteDebolezze', extraSlot: 'bersagliAnnunciati', bossHp: 'vitaBoss', longBarrier: 'indugioPiuUno',
  ventRepair: 'sfiatoRipara', strongCounter: 'contrattaccoForte', noTimeline: 'noOrdito', noOverclock: 'noFuorigiri', noBreak: 'noInfranto',
};

// ─── 1–3: costruzione delle due versioni ───
function sh(cmd, argv, extra = {}) {
  const r = spawnSync(cmd, argv, { maxBuffer: 1 << 28, ...extra });
  if (r.status !== 0) throw new Error(`${cmd} ${argv.join(' ')}: ${r.stderr?.toString() || r.error}`);
  return r.stdout;
}
const fileJs = (dir) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => join(dir, f));

rmSync(W, { recursive: true, force: true });
const base = join(W, 'base'), rin = join(W, 'rinominato');
mkdirSync(base, { recursive: true });
const tar = sh('git', ['-C', REPO, 'archive', '--format=tar', BASE, 'src/combat', 'src/data/combat', 'sim', 'package.json']);
sh('tar', ['-x', '-C', base], { input: tar });
cpSync(base, rin, { recursive: true });
let sostituzioni = 0;
for (const [parte, dirs] of [['motore', ['src/combat', 'src/data/combat']], ['sim', ['sim']]]) {
  for (const d of dirs) for (const f of fileJs(join(rin, d))) {
    const prima = readFileSync(f, 'utf8');
    let testo = prima;
    for (const [re, nuovo] of REGOLE[parte]) testo = testo.replace(re, nuovo);
    if (testo !== prima) { writeFileSync(f, testo); sostituzioni++; }
  }
}
renameSync(join(rin, 'src/combat/timeline.js'), join(rin, 'src/combat/ordito.js'));
for (const f of [...fileJs(join(base, 'src')), ...fileJs(join(base, 'sim')), ...fileJs(join(rin, 'src')), ...fileJs(join(rin, 'sim'))]) {
  const r = spawnSync(process.execPath, ['--check', f]);
  if (r.status !== 0) { console.error(`Sintassi rotta dopo la rinomina: ${f}\n${r.stderr}`); process.exit(1); }
}
for (const d of [base, rin]) if (existsSync(join(REPO, 'node_modules'))) symlinkSync(join(REPO, 'node_modules'), join(d, 'node_modules'));

// ─── 4: il confronto ───
const imp = (root, p) => import(pathToFileURL(join(root, p)).href);
const carica = async (root) => ({
  ...(await imp(root, 'sim/runner.js')), ...(await imp(root, 'sim/policies.js')), ...(await imp(root, 'sim/scenarios.js')),
  I: await imp(root, 'src/combat/index.js'),
});
const re = new RegExp(`"(${Object.keys(TOK).join('|')})"`, 'g');
const mapJson = (s) => s.replace(re, (_, k) => `"${TOK[k]}"`);
const mapOpts = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [TOK[k] ?? k, v]));

async function confronta(radiceA, radiceB) {
  const A = await carica(radiceA), B = await carica(radiceB);
  let battaglie = 0, eventi = 0, viste = 0, differenze = 0;
  const prime = [];
  const male = (x) => { differenze++; if (prime.length < 8) prime.push(x); };
  const esito = (r) => ({ win: r.win, reason: r.reason, turns: r.turns, hpMargin: r.hpMargin, metrics: r.metrics, party: r.party });
  function battaglia(etichetta, seme, ra, rb) {
    battaglie++;
    const ea = ra.events.map((e) => mapJson(JSON.stringify(e)));
    const eb = rb.events.map((e) => JSON.stringify(e));
    eventi += eb.length;
    for (let i = 0; i < Math.max(ea.length, eb.length); i++) if (ea[i] !== eb[i]) return male({ etichetta, seme, evento: i, base: ea[i], rinominato: eb[i] });
    const sa = mapJson(JSON.stringify(esito(ra))), sb = JSON.stringify(esito(rb));
    if (sa !== sb) male({ etichetta, seme, esito: true, base: sa, rinominato: sb });
  }
  if (A.BOSS_SCENARIOS.length !== B.BOSS_SCENARIOS.length) throw new Error('scenari del boss diversi');
  const boss = 'E5'; // nella base il boss è E5 (le rinomine non toccano gli incontri: E1–E5 sono quelli della base)
  for (const seme0 of SEMI) {
    // a) Gli scenari del boss, appaiati per posizione.
    A.BOSS_SCENARIOS.forEach((sa, i) => {
      const sb = B.BOSS_SCENARIOS[i];
      if (JSON.stringify(mapOpts(sa.opts)) !== JSON.stringify(sb.opts) || sa.set !== sb.set || sa.pact !== sb.pact || sa.policy !== sb.policy) throw new Error(`scenario ${sa.id}`);
      const pa = A.POLICIES[sa.policy](sa.opts), pb = B.POLICIES[sb.policy](sb.opts);
      for (let k = 0; k < N; k++) {
        const seme = seme0 + k * 13;
        battaglia(sb.id, seme,
          A.runBattle({ encounterId: boss, party: A.bossParty(sa.set, sa.pact), seed: seme, policy: pa, collectEvents: true }),
          B.runBattle({ encounterId: boss, party: B.bossParty(sb.set, sb.pact), seed: seme, policy: pb, collectEvents: true }));
      }
    });
    // b) Ogni incontro, ogni politica, Frammenti assenti / custoditi / misti.
    const insiemi = [{}, Object.fromEntries(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'].map((f) => [f, 'kept'])),
      { F1: 'kaelen', F2: 'lyra', F3: 'kept', F4: 'nove', F5: 'kept', F6: 'kaelen', F7: 'kept' }];
    for (const enc of ['E1', 'E2', 'E3', 'E4', 'E5']) for (const pol of Object.keys(A.POLICIES)) for (const [si, fr] of insiemi.entries()) {
      const pa = A.POLICIES[pol]({}), pb = B.POLICIES[pol]({});
      for (let k = 0; k < Math.max(2, Math.floor(N / 3)); k++) {
        const seme = seme0 + 7919 * k + si;
        const party = () => ({ fragments: { ...fr }, flags: { pact: si !== 0 } });
        battaglia(`${pol}/${enc}/${si}`, seme,
          A.runBattle({ encounterId: enc, party: party(), seed: seme, policy: pa, collectEvents: true }),
          B.runBattle({ encounterId: enc, party: party(), seed: seme, policy: pb, collectEvents: true }));
      }
    }
    // c) Passo per passo, azioni scelte da un generatore fisso: vista, azioni lecite, anteprima di ognuna, eventi.
    for (const enc of ['E1', 'E2', 'E3', 'E4', 'E5']) {
      for (let k = 0; k < 3; k++) {
        const seme = seme0 + 31 * k;
        const fr = Object.fromEntries(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'].map((f, j) => [f, (j + k) % 3 === 0 ? 'kept' : (j + k) % 3 === 1 ? 'missing' : ['kaelen', 'lyra', 'nove'][j % 3]]));
        let sa = A.I.createBattle(enc, { fragments: { ...fr }, flags: { pact: true } }, seme);
        let sb = B.I.createBattle(enc, { fragments: { ...fr }, flags: { pact: true } }, seme);
        let scelta = seme >>> 0;
        for (let t = 0; t < 400 && !sa.over; t++) {
          viste++;
          const oa = mapJson(JSON.stringify(A.I.observe(sa))), ob = JSON.stringify(B.I.observe(sb));
          if (oa !== ob) { male({ enc, seme, t, vista: true, base: oa.slice(0, 400), rinominato: ob.slice(0, 400) }); break; }
          const cur = sa.units.find((u) => u.id === sa.current);
          let ra, rb;
          if (cur.side === 'hero') {
            const la = A.I.getLegalActions(sa, sa.current), lb = B.I.getLegalActions(sb, sb.current);
            if (mapJson(JSON.stringify(la)) !== JSON.stringify(lb)) { male({ enc, seme, t, lecite: true }); break; }
            let rotto = false;
            for (let j = 0; j < la.length && !rotto; j++) {
              const pa = mapJson(JSON.stringify([A.I.previewTimeline(sa, la[j]), A.I.observePreview(sa, la[j])]));
              const pb = JSON.stringify([B.I.previewOrdito(sb, lb[j]), B.I.observePreview(sb, lb[j])]);
              if (pa !== pb) { male({ enc, seme, t, anteprima: j }); rotto = true; }
            }
            if (rotto) break;
            scelta = (Math.imul(scelta, 1103515245) + 12345) >>> 0;
            const j = scelta % la.length;
            ra = A.I.applyAction(sa, la[j]); rb = B.I.applyAction(sb, lb[j]);
          } else { ra = A.I.runEnemyTurn(sa); rb = B.I.runEnemyTurn(sb); }
          const ea = mapJson(JSON.stringify(ra.events)), eb = JSON.stringify(rb.events);
          eventi += rb.events.length;
          if (ea !== eb) { male({ enc, seme, t, passo: true, base: ea.slice(0, 300), rinominato: eb.slice(0, 300) }); break; }
          sa = ra.state; sb = rb.state;
        }
        battaglie++;
      }
    }
  }
  return { battaglie, eventi, visteConfrontate: viste, differenze, prime };
}

const t0 = Date.now();
const risultato = { base: BASE, semi: SEMI, battagliePerSeme: N, fileRinominati: sostituzioni, ...(await confronta(base, rin)) };
let ok = risultato.differenze === 0;
if (SENSIBILITA) {
  const mut = join(W, 'mutato');
  cpSync(rin, mut, { recursive: true, verbatimSymlinks: true });
  const regole = join(mut, 'src/data/combat/rules.js');
  const testo = readFileSync(regole, 'utf8');
  if (testo.split('critMult: 1.5,').length !== 2) throw new Error('mutazione di sensibilità: riga non trovata');
  writeFileSync(regole, testo.replace('critMult: 1.5,', 'critMult: 1.51,'));
  const m = await confronta(base, mut);
  risultato.sensibilita = { mutazione: 'RULES.critMult 1.5 → 1.51 nel rinominato', differenze: m.differenze, battaglie: m.battaglie };
  ok = ok && m.differenze > 0;
}
risultato.secondi = Math.round((Date.now() - t0) / 1000);
console.log(JSON.stringify(risultato, null, 1));
process.exit(ok ? 0 : 1);
