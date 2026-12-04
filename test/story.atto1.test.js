// Il copione dell'Atto I (story/solaris.ink): compila, e la sua struttura è quella di NARRATIVA §8.2.
// Il test gioca la storia con il runtime vero (src/story/runtime.js) su ogni percorso: ogni esito
// della scelta sui Frammenti, ogni ordine delle ispezioni facoltative.
//
// Che cosa controlla:
//   - ogni beat da I.01 a I.12 è nel copione: con almeno una battuta se beats.json gli dà parole,
//     con la sua regia (checkpoint e sequenza senza testo) se è un beat di zero parole (I.01, I.12);
//   - E1 è chiamato una volta sola, su ogni percorso;
//   - F1 è offerto dentro E1: fra battle("E1") e la sequenza che chiude lo scontro;
//   - F2 e F3 sono raggiungibili, e si possono anche non prendere;
//   - l'uscita dal Ponte (I.12) è aperta in ogni punto del giro e porta al finale «atto1».

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Story } from '../vendor/inkjs/dist/ink.mjs';
import { createStoryRuntime } from '../src/story/runtime.js';
import { COMMANDS } from '../src/story/commands.js';
import { compileInk } from '../tools/story/compile.mjs';
import { countWords } from '../tools/story/words.mjs';
import { PONTE } from '../src/data/world/ponte.js';
import { REPO } from './support/story.js';

const compiled = compileInk(join(REPO, 'story', 'solaris.ink'));
const beats = JSON.parse(readFileSync(join(REPO, 'docs', 'gate0', 'beats.json'), 'utf8'));
const ACT1 = beats.beats.filter((b) => b.atto === 1);
const EXIT = 'uscita-cattedrale';
const REPEATABLE = 'campana-senza-batacchio';
const BATTLE_ASIDES = [
  't1_annuncio', 't1_contrattacco', 't2_ingresso', 't2_indugio',
  't3_caduta', 't3_ingresso', 't3_calore', 't3_copertura', 't3_sfiato',
  't4_ingresso', 't4_rimbalzo', 't4_crepa', 't4_sprone', 't4_scarica', 'f1_scelta',
];

function runtime() {
  return createStoryRuntime({ Story, json: compiled.json });
}

/**
 * Gioca la storia dall'inizio con le decisioni date, in ordine: l'esito di una scelta su un
 * Frammento, oppure l'id dell'ispezione presa nel giro. I comandi con un solo esito (battaglia,
 * sequenze) si risolvono da soli. Restituisce la traccia e, se le decisioni finiscono prima della
 * storia, le opzioni aperte nel punto in cui ci si è fermati.
 */
function play(decisions) {
  const rt = runtime();
  const trail = [];
  const todo = decisions.slice();
  rt.start();
  for (let guard = 0; guard < 500; guard++) {
    const r = rt.next();
    for (const line of r.lines) trail.push({ kind: 'line', ...line });
    if (r.waiting) {
      const { name, args, labels } = r.waiting;
      const outcomes = COMMANDS[name].outcomes;
      trail.push({ kind: 'wait', name, args, labels });
      if (outcomes.length === 1) { rt.resolve(outcomes[0]); continue; }
      if (!todo.length) return { trail, open: outcomes, done: false };
      rt.resolve(todo.shift());
      continue;
    }
    if (r.done) return { trail, open: [], done: true, ending: r.ending };
    if (r.choices.length) {
      assert.ok(r.choices.every((c) => c.inspect !== null), 'nel giro del Ponte ci sono solo ispezioni');
      const open = r.choices.filter((c) => !c.disabled).map((c) => c.inspect);
      trail.push({ kind: 'giro', open });
      if (!todo.length) return { trail, open, done: false };
      assert.equal(rt.interact(todo.shift()), true);
    }
  }
  throw new Error('La storia non finisce entro 500 passi.');
}

/** Tutti i percorsi fino al finale. La campana, che si può riguardare, si visita al più una volta. */
let cachedPaths = null;
function allPaths() {
  if (cachedPaths) return cachedPaths;
  const paths = [];
  const visit = (decisions) => {
    const r = play(decisions);
    if (r.done) { paths.push({ decisions, ...r }); return; }
    for (const option of r.open) {
      if (option === REPEATABLE && decisions.includes(REPEATABLE)) continue;
      visit([...decisions, option]);
    }
  };
  visit([]);
  cachedPaths = paths;
  return paths;
}

const waits = (trail, name) => trail.filter((e) => e.kind === 'wait' && (!name || e.name === name));
const indexOfWait = (trail, name, arg) => trail.findIndex((e) => e.kind === 'wait' && e.name === name && e.args[0] === arg);

/** I comandi di regia (senza attesa) nell'ordine in cui escono, su un percorso. */
function fireCommands(decisions) {
  const out = [];
  const rt = createStoryRuntime({ Story, json: compiled.json, emit: (type, p) => { if (type === 'story:command' && !p.waiting) out.push(p); } });
  const todo = decisions.slice();
  rt.start();
  for (let guard = 0; guard < 500; guard++) {
    const r = rt.next();
    if (r.waiting) { const o = COMMANDS[r.waiting.name].outcomes; rt.resolve(o.length === 1 ? o[0] : todo.shift()); continue; }
    if (r.done) return out;
    if (r.choices.length) rt.interact(todo.shift());
  }
  throw new Error('La storia non finisce entro 500 passi.');
}

/** Le battute di battaglia di E1, chieste dallo stato in cui la storia aspetta la battaglia. */
function battleLines() {
  const rt = runtime();
  rt.start();
  for (let guard = 0; guard < 50; guard++) {
    const r = rt.next();
    if (r.waiting?.name === 'battle') break;
    if (r.waiting) rt.resolve(COMMANDS[r.waiting.name].outcomes[0]);
  }
  assert.deepEqual(rt.pending()?.args, ['E1']);
  const before = rt.snapshot();
  const lines = BATTLE_ASIDES.flatMap((id) => rt.aside(`batt_E1.${id}`).lines.map((l) => ({ ...l, aside: id })));
  assert.equal(rt.snapshot(), before, 'un a-parte non cambia lo stato della storia');
  return lines;
}

test('il copione dell\'Atto I compila senza errori né avvisi, con l\'intestazione di un copione parziale', () => {
  assert.deepEqual(compiled.problems, []);
  assert.equal(compiled.ok, true);
  const { info } = runtime();
  assert.equal(info.storia, 'solaris');
  assert.equal(info.gruppo, 'atto1');
  assert.deepEqual(info.atti, [1]);
  assert.deepEqual(info.finali, ['atto1']);
  assert.deepEqual(Object.keys(info.parlanti).sort(), ['brenn', 'kaelen', 'lyra', 'narratore', 'nove']);
  assert.deepEqual(info.problems, []);
});

test('ogni beat da I.01 a I.12 è nel copione: con le sue battute, o con la sua regia se non ha parole', () => {
  assert.deepEqual(ACT1.map((b) => b.id), ['I.01', 'I.02', 'I.03', 'I.04', 'I.05', 'I.06', 'I.07', 'I.08', 'I.09', 'I.10', 'I.11', 'I.12']);
  const paths = allPaths();
  // Il percorso che prende tutto: le tre ispezioni facoltative, poi l'uscita.
  const full = paths.find((p) => ['brenn', 'parapetto-f2', REPEATABLE].every((id) => p.decisions.includes(id)));
  assert.ok(full, 'esiste un percorso con tutte le ispezioni');
  const lines = [...full.trail.filter((e) => e.kind === 'line'), ...battleLines()];
  const words = (b) => b.parole_obbligatorie + b.parole_opzionali + b.parole_interfaccia_bloccante + b.parole_battaglia;
  for (const b of ACT1) {
    const n = lines.filter((l) => l.meta.beat === b.id).length;
    if (words(b) > 0) assert.ok(n >= 1, `${b.id} («${b.titolo}») ha almeno una battuta`);
    else assert.equal(n, 0, `${b.id} è un beat senza testo`);
  }
  // I due beat senza parole sono regia: la sequenza del vespro prima di ogni battuta, la sequenza
  // dell'uscita dopo l'ultima; i beat che salvano (beats.json, «salvataggio») hanno il loro checkpoint.
  const firstLine = full.trail.findIndex((e) => e.kind === 'line');
  const vespro = indexOfWait(full.trail, 'sequence', 'vespro');
  assert.ok(vespro >= 0 && vespro < firstLine, 'I.01: la sequenza «vespro» precede la prima battuta');
  assert.equal(full.trail[firstLine].meta.beat, 'I.02');
  const last = full.trail.at(-1);
  assert.deepEqual([last.kind, last.name, last.args[0]], ['wait', 'sequence', 'uscita_ponte'], 'I.12: la sequenza «uscita_ponte» chiude il copione');
  const checkpoints = fireCommands(full.decisions).filter((c) => c.name === 'checkpoint').map((c) => c.args[0]);
  assert.deepEqual(checkpoints, ['ponte:inizio', 'ponte:e1', 'ponte:brenn', 'ponte:uscita']);
  assert.deepEqual(ACT1.filter((b) => b.salvataggio).map((b) => b.id), ['I.01', 'I.03', 'I.08', 'I.12']);
});

test('le parole di ogni beat dell\'Atto I sono quelle di beats.json, categoria per categoria', () => {
  const full = allPaths().find((p) => ['brenn', 'parapetto-f2', REPEATABLE].every((id) => p.decisions.includes(id)));
  const sum = {};
  const add = (beat, cat, text) => { const k = `${beat} ${cat}`; sum[k] = (sum[k] ?? 0) + countWords(text); };
  for (const l of [...full.trail.filter((e) => e.kind === 'line'), ...battleLines()]) add(l.meta.beat, l.meta.cat, l.text);
  // Le due etichette di F1 non sono battute: viaggiano con fragment("F1") e sono interfaccia di I.07.
  const f1 = full.trail.find((e) => e.kind === 'wait' && e.name === 'fragment' && e.args[0] === 'F1');
  for (const text of Object.values(f1.labels)) add('I.07', 'interfaccia', text);
  const expected = {};
  for (const b of ACT1) {
    for (const [cat, field] of [['obbligatoria', 'parole_obbligatorie'], ['opzionale', 'parole_opzionali'], ['interfaccia', 'parole_interfaccia_bloccante'], ['battaglia', 'parole_battaglia']]) {
      if (b[field] > 0) expected[`${b.id} ${cat}`] = b[field];
    }
  }
  assert.deepEqual(sum, expected);
});

test('E1 è chiamato una volta sola su ogni percorso, e le sue battute coprono i quattro tempi e la scelta', () => {
  const paths = allPaths();
  assert.ok(paths.length > 100, `percorsi esplorati: ${paths.length}`);
  for (const p of paths) {
    const battles = waits(p.trail, 'battle');
    assert.equal(battles.length, 1, `una sola battaglia (${p.decisions.join(' › ')})`);
    assert.deepEqual(battles[0].args, ['E1']);
  }
  const lines = battleLines();
  assert.deepEqual([...new Set(lines.map((l) => l.meta.beat))], ['I.03', 'I.04', 'I.05', 'I.06', 'I.07']);
  for (const l of lines) {
    assert.equal(l.meta.cat, 'battaglia');
    assert.ok(countWords(l.text) <= 7, `«${l.text}» non supera le 7 parole`);
  }
  assert.deepEqual(lines.filter((l) => l.aside === 'f1_scelta').map((l) => l.speaker), ['NOVE', 'Lyra', 'Kaelen']);
});

test('F1 è offerto dentro E1: fra battle("E1") e la sequenza che chiude lo scontro, con testo ed etichette', () => {
  for (const p of allPaths()) {
    const order = waits(p.trail).slice(0, 4).map((w) => `${w.name}:${w.args[0]}`);
    assert.deepEqual(order, ['sequence:vespro', 'battle:E1', 'fragment:F1', 'sequence:e1_rintocco']);
    const battle = indexOfWait(p.trail, 'battle', 'E1');
    const fragment = indexOfWait(p.trail, 'fragment', 'F1');
    const close = indexOfWait(p.trail, 'sequence', 'e1_rintocco');
    // Fra l'inizio dello scontro e la scelta c'è solo il testo del Frammento.
    const between = p.trail.slice(battle + 1, fragment);
    assert.equal(between.length, 1);
    assert.equal(between[0].kind, 'line');
    assert.equal(between[0].meta.frammento, 'F1');
    assert.equal(between[0].meta.beat, 'I.07');
    assert.equal(countWords(between[0].text), 20);
    // Le due etichette arrivano alla scena con il comando.
    const { labels } = p.trail[fragment];
    assert.deepEqual(Object.keys(labels).sort(), ['custodisci', 'incastona']);
    assert.match(labels.incastona, /^Incastona in Kaelen: /);
    assert.match(labels.custodisci, /^Custodisci: /);
    assert.equal(countWords(labels.incastona) + countWords(labels.custodisci), 35);
    // Fra la scelta e la chiusura dello scontro non c'è testo; Brenn parla solo a scontro chiuso.
    assert.equal(close, fragment + 1);
    assert.equal(p.trail[close + 1].meta.beat, 'I.08');
    assert.equal(p.trail[close + 1].speaker, 'Brenn');
  }
  // I quattro esiti della scelta sono tutti giocabili.
  for (const outcome of COMMANDS.fragment.outcomes) {
    assert.ok(allPaths().some((p) => p.decisions[0] === outcome), outcome);
  }
});

test('la regia non cambia scena dentro E1: nessun checkpoint e nessuna musica fra la battaglia e la sua chiusura', () => {
  const commands = [];
  const rt = createStoryRuntime({ Story, json: compiled.json, emit: (type, p) => { if (type === 'story:command') commands.push(p); } });
  rt.start();
  for (let guard = 0; guard < 50; guard++) {
    const r = rt.next();
    if (r.waiting?.args[0] === 'e1_rintocco') break;
    if (r.waiting) rt.resolve(COMMANDS[r.waiting.name].outcomes[0]);
  }
  const from = commands.findIndex((c) => c.name === 'battle');
  const inside = commands.slice(from + 1).map((c) => c.name);
  assert.deepEqual(inside, ['fragment', 'sequence']);
  const before = commands.slice(0, from).map((c) => `${c.name}:${c.args[0]}`);
  assert.ok(before.includes('checkpoint:ponte:e1') && before.includes('camera:battaglia') && before.includes('music:battaglia'));
});

test('un salvataggio preso mentre la storia aspetta E1 riprende sullo stesso comando (punto di ripresa)', () => {
  const rt = runtime();
  rt.start();
  for (let guard = 0; guard < 50; guard++) {
    const r = rt.next();
    if (r.waiting?.name === 'battle') break;
    if (r.waiting) rt.resolve(COMMANDS[r.waiting.name].outcomes[0]);
  }
  const saved = rt.snapshot();
  // La partita prosegue fino alla scelta su F1; poi una sconfitta riporta al punto di ripresa.
  rt.resolve('vittoria');
  rt.next();
  assert.equal(rt.next().waiting.name, 'fragment');
  rt.resolve('kaelen');
  assert.equal(rt.next().waiting.args[0], 'e1_rintocco');
  // La scelta e la chiusura dello scontro stanno nello stesso passo di Ink: il modello della
  // storia registra l'esito quando il passo si conferma, cioè a scontro chiuso.
  rt.resolve('fatto');
  assert.equal(rt.next().lines[0].speaker, 'Brenn');
  assert.equal(rt.fragmentState('F1'), 'kaelen');
  rt.restore(saved);
  assert.deepEqual(rt.pending().args, ['E1']);
  assert.equal(rt.fragmentState('F1'), 'missing', 'ciò che è stato incastonato in un tentativo perso torna com\'era');
  assert.equal(rt.next().waiting.name, 'battle');
});

test('F2 e F3 sono raggiungibili, facoltativi, e ognuno si prende una volta sola', () => {
  const paths = allPaths();
  const has = (p, id) => waits(p.trail, 'fragment').filter((w) => w.args[0] === id).length;
  assert.ok(paths.some((p) => has(p, 'F2') === 1 && has(p, 'F3') === 1), 'un percorso li prende tutti e due');
  assert.ok(paths.some((p) => has(p, 'F2') === 1 && has(p, 'F3') === 0), 'solo F2');
  assert.ok(paths.some((p) => has(p, 'F2') === 0 && has(p, 'F3') === 1), 'solo F3');
  assert.ok(paths.some((p) => has(p, 'F2') === 0 && has(p, 'F3') === 0), 'nessuno dei due: il percorso minimo');
  for (const p of paths) {
    assert.ok(has(p, 'F2') <= 1 && has(p, 'F3') <= 1);
    assert.equal(has(p, 'F1'), 1);
    // F2 si trova al parapetto, F3 alla seconda domanda a Brenn: il testo viene prima della scelta.
    for (const [id, inspect, beat] of [['F2', 'parapetto-f2', 'I.10'], ['F3', 'brenn', 'I.09']]) {
      assert.equal(has(p, id) === 1, p.decisions.includes(inspect));
      const at = indexOfWait(p.trail, 'fragment', id);
      if (at >= 0) assert.equal(p.trail[at - 1].meta.beat, beat);
    }
  }
  // Ogni esito della scelta è giocabile per tutti e due.
  for (const id of ['F2', 'F3']) {
    for (const outcome of COMMANDS.fragment.outcomes) {
      const rt = runtime();
      rt.start();
      let taken = false;
      for (let guard = 0; guard < 100 && !taken; guard++) {
        const r = rt.next();
        if (r.waiting?.name === 'fragment' && r.waiting.args[0] === id) { rt.resolve(outcome); rt.next(); taken = true; }
        else if (r.waiting) rt.resolve(COMMANDS[r.waiting.name].outcomes[0]);
        else if (r.choices.length) rt.interact(id === 'F2' ? 'parapetto-f2' : 'brenn');
      }
      assert.equal(rt.fragmentState(id), outcome);
    }
  }
});

test('le ispezioni del giro sono punti d\'interazione del Ponte', () => {
  const ids = new Set(PONTE.interazioni.map((p) => p.id));
  const seen = new Set();
  for (const p of allPaths()) for (const e of p.trail) if (e.kind === 'giro') for (const id of e.open) seen.add(id);
  assert.deepEqual([...seen].sort(), ['brenn', REPEATABLE, 'parapetto-f2', EXIT].sort());
  for (const id of seen) assert.ok(ids.has(id), `«${id}» è in PONTE.interazioni`);
});

test('l\'uscita dal Ponte (I.12) è raggiungibile da ogni percorso e porta al finale «atto1»', () => {
  const paths = allPaths();
  let stops = 0;
  for (const p of paths) {
    // In ogni sosta del giro l'uscita è aperta: nessuna ispezione la chiude.
    for (const e of p.trail) {
      if (e.kind !== 'giro') continue;
      stops++;
      assert.ok(e.open.includes(EXIT), `uscita aperta (${p.decisions.join(' › ')})`);
    }
    assert.equal(p.decisions.at(-1), EXIT);
    assert.equal(p.done, true);
    assert.equal(p.ending, 'atto1');
    const last = p.trail.at(-1);
    assert.deepEqual([last.name, last.args[0]], ['sequence', 'uscita_ponte']);
  }
  assert.ok(stops > paths.length, 'il giro è stato attraversato più volte');
  // Il percorso minimo: nessuna ispezione, dritti all'uscita. Mancano F2 e F3, quindi alla prima
  // uscita NOVE avvisa (V.01, una battuta per Frammento) e si torna al giro; alla seconda si esce.
  const minimal = paths.filter((p) => p.decisions.slice(1).every((d) => d === EXIT));
  assert.equal(minimal.length, COMMANDS.fragment.outcomes.length);
  for (const p of minimal) {
    assert.equal(p.decisions.length, 3, `uscita, avviso, uscita (${p.decisions.join(' › ')})`);
    const extra = p.trail.filter((e) => e.kind === 'line' && e.meta.cat !== 'obbligatoria');
    assert.deepEqual(extra.map((l) => [l.meta.cat, l.meta.beat]), [['variante', 'V.01'], ['variante', 'V.01']]);
  }
  // L'avviso esce al più una volta per partita, su ogni percorso.
  for (const p of paths) {
    const warnings = p.trail.filter((e) => e.kind === 'line' && e.meta.beat === 'V.01');
    assert.ok(warnings.length <= 2, `al più un avviso (${p.decisions.join(' › ')})`);
  }
  // Il finale esce sul bus insieme alla fine della storia, dopo la sequenza dell'uscita.
  const events = [];
  const rt = createStoryRuntime({ Story, json: compiled.json, emit: (type, payload) => events.push({ type, ...payload }) });
  rt.start();
  for (let guard = 0; guard < 100; guard++) {
    const r = rt.next();
    if (r.done) break;
    if (r.waiting) rt.resolve(COMMANDS[r.waiting.name].outcomes[0]);
    else if (r.choices.length) rt.interact(EXIT);
  }
  assert.deepEqual(events.at(-1), { type: 'story:end', ending: 'atto1' });
  assert.deepEqual(events.at(-2), { type: 'story:command', name: 'ending', args: ['atto1'] });
  assert.equal(rt.status(), 'done');
});
