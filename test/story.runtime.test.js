// Adattatore della storia (src/story/): API di CONTRATTI §4, eventi sul bus, comandi in attesa,
// a-parte, determinismo.

import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { createBus } from '../src/core/bus.js';
import { install } from '../src/story/index.js';
import { createStoryRuntime, STORY_SEED, StoryError } from '../src/story/runtime.js';
import { COMMANDS, checkArgs } from '../src/story/commands.js';
import { parseTags, parseGlobalTags } from '../src/story/tags.js';
import { Story } from '../vendor/inkjs/dist/ink.mjs';
import { compileInk } from '../tools/story/compile.mjs';
import { FIXTURES, compiledGood, tempDir } from './support/story.js';

/** Contesto minimo: bus vero, caricatore finto che serve la fixture come farebbe il manifesto. */
function makeCtx({ assets = [{ id: 'storia-prova', type: 'json', url: 'assets/story/prova.json', group: 'prova' }] } = {}) {
  const bus = createBus();
  const events = [];
  bus.onAny((type, payload) => events.push({ type, ...payload }));
  const loads = [];
  const ctx = {
    bus,
    loader: {
      loadManifest: async () => ({ assets }),
      load: async (entry) => { loads.push(entry.id); return JSON.parse(compiledGood()); },
    },
  };
  install(ctx);
  return { ctx, events, loads };
}

const types = (events) => events.map((e) => (e.type === 'story:command' ? `command:${e.name}` : e.type));

test('install mette ctx.story con l\'API del contratto e non carica niente da solo', () => {
  const { ctx, loads } = makeCtx();
  for (const m of ['start', 'next', 'choose', 'snapshot', 'restore', 'load', 'resolve', 'pending', 'interact', 'aside', 'setFragment', 'fragmentState', 'provide', 'status', 'choices']) {
    assert.equal(typeof ctx.story[m], 'function', m);
  }
  assert.equal(ctx.story.status(), 'idle');
  assert.deepEqual(loads, []);
  assert.throws(() => ctx.story.start(), /Nessuna storia caricata/);
});

test('load prende la storia dal manifesto; se manca lo dice', async () => {
  const { ctx, loads } = makeCtx();
  const info = await ctx.story.load('prova');
  assert.deepEqual(loads, ['storia-prova']);
  assert.equal(info.storia, 'prova');
  assert.deepEqual(info.finali, ['A', 'B', 'C']);
  assert.equal(info.parlanti.nove, 'NOVE');
  const empty = makeCtx({ assets: [] });
  await assert.rejects(() => empty.ctx.story.load('prova'), /non contiene «storia-prova».*tools\/story\/build\.mjs/s);
});

test('next avanza di una riga: prima i comandi di regia, poi la riga, sul bus e come valore', async () => {
  const { ctx, events } = makeCtx();
  await ctx.story.load('prova');
  ctx.story.start();
  const r = ctx.story.next();
  assert.deepEqual(r.lines.map((l) => [l.speaker, l.text]), [['Lyra', 'Questa è la prima riga di prova.']]);
  assert.deepEqual(r.lines[0].tags, ['chi: lyra', 'beat: P1.01', 'cat: obbligatoria']);
  assert.deepEqual({ ...r.lines[0].meta }, { chi: 'lyra', beat: 'P1.01', cat: 'obbligatoria' });
  assert.deepEqual([r.choices, r.done, r.waiting], [[], false, null]);
  assert.deepEqual(types(events), ['command:checkpoint', 'command:music', 'music:play', 'command:camera', 'story:line']);
  assert.deepEqual(events[0].args, ['ponte:inizio']);
  assert.deepEqual(events[2], { type: 'music:play', cue: 'ponte' });
  assert.deepEqual(events.at(-1), { type: 'story:line', speaker: 'Lyra', text: r.lines[0].text, tags: r.lines[0].tags, meta: r.lines[0].meta });
});

test('un comando con esito ferma la storia finché la scena non lo risolve', async () => {
  const { ctx, events } = makeCtx();
  await ctx.story.load('prova');
  ctx.story.start();
  ctx.story.next();
  ctx.story.next();
  events.length = 0;
  const w = ctx.story.next();
  assert.deepEqual(w, { lines: [], choices: [], done: false, waiting: { name: 'battle', args: ['E1'], labels: {} }, ending: null });
  // La regia che precede la battaglia esce prima del comando in attesa, una volta sola.
  assert.deepEqual(types(events), ['command:walk', 'command:battle']);
  assert.deepEqual(events[0].args, ['kaelen', 2, -1]);
  assert.equal(events[1].waiting, true);
  assert.equal(ctx.story.status(), 'waiting');
  assert.deepEqual(ctx.story.pending(), { name: 'battle', args: ['E1'], labels: {} });
  // Chiamare ancora next() non fa avanzare e non riemette niente.
  events.length = 0;
  assert.deepEqual(ctx.story.next().waiting, { name: 'battle', args: ['E1'], labels: {} });
  assert.deepEqual(events, []);
  assert.throws(() => ctx.story.choose(0), /aspetta l'esito di battle/);
  assert.throws(() => ctx.story.resolve('fuga'), /non previsto per battle/);
  ctx.story.resolve('vittoria');
  assert.equal(ctx.story.pending(), null);
  const r = ctx.story.next();
  assert.equal(r.lines[0].text, 'Una scheggia di prova');
  assert.deepEqual(types(events), ['story:line']); // walk non si ripete
  assert.throws(() => ctx.story.resolve('vittoria'), /Nessun comando in attesa/);
});

/** Porta la fixture fino alla scelta sul primo Frammento. */
async function toFragment() {
  const made = makeCtx();
  const { ctx } = made;
  await ctx.story.load('prova');
  ctx.story.start();
  ctx.story.next(); ctx.story.next(); ctx.story.next();
  ctx.story.resolve('vittoria');
  ctx.story.next(); ctx.story.next();
  made.events.length = 0;
  made.wait = ctx.story.next();
  return made;
}

test('le righe «etichetta» non vanno nel dialogo: accompagnano il comando in attesa', async () => {
  const { ctx, events, wait } = await toFragment();
  const labels = { incastona: 'Incastona: il testo brucia.', custodisci: 'Custodisci: resta nel Cantario.' };
  assert.deepEqual(wait.waiting, { name: 'fragment', args: ['F1'], labels });
  assert.deepEqual(wait.lines, []);
  assert.deepEqual(types(events), ['command:fragment']);
  assert.deepEqual(events[0].labels, labels);
  assert.equal(ctx.story.fragmentState('F1'), 'missing');
});

test('l\'esito è il valore di ritorno della funzione in Ink, ed entra nel modello dei Frammenti', async () => {
  for (const [outcome, line] of [['kept', 'L\'ho tenuto nel Cantario.'], ['nove', 'Il testo è bruciato.']]) {
    const { ctx } = await toFragment();
    ctx.story.resolve(outcome);
    const r = ctx.story.next();
    assert.equal(r.lines[0].text, line);
    assert.equal(ctx.story.fragmentState('F1'), outcome);
    assert.equal(ctx.story.pending(), null);
  }
});

/** Dalla scelta su F1 fino alle ispezioni dello spiazzo. */
async function toHub(outcome = 'kept') {
  const made = await toFragment();
  made.ctx.story.resolve(outcome);
  made.ctx.story.next();
  made.hub = made.ctx.story.next();
  made.events.length = 0;
  return made;
}

test('le scelte arrivano con l\'ultima riga; le ispezioni si prendono con world:interact', async () => {
  const { ctx, events, hub } = await toHub();
  assert.equal(hub.lines[0].text, 'Qui si può guardare intorno.');
  assert.deepEqual(hub.choices.map((c) => [c.index, c.text, c.inspect, c.disabled]), [[0, 'campana', 'campana', false], [1, 'parapetto', 'parapetto', false], [2, 'uscita', 'uscita', false]]);
  assert.equal(ctx.story.status(), 'choice');
  ctx.bus.emit('world:interact', { id: 'niente' });
  assert.equal(ctx.story.status(), 'choice');
  ctx.bus.emit('world:interact', { id: 'campana' });
  // (il bus consegna prima agli ascoltatori dell'evento, poi a chi ascolta tutto: story:interact precede il suo world:interact)
  assert.deepEqual(types(events), ['world:interact', 'story:interact', 'world:interact']);
  const r = ctx.story.next();
  assert.equal(r.lines[0].text, 'La campana non ha batacchio.');
  assert.equal(r.choices.length, 3);
  // Con le scelte aperte, next() le ripropone senza avanzare.
  const again = ctx.story.next();
  assert.deepEqual(again.lines, []);
  assert.deepEqual(again.choices, r.choices);
  assert.throws(() => ctx.story.choose(7), /Scelta inesistente/);
});

/** Gioca la fixture fino all'altare, senza sosta e senza il secondo Frammento. */
async function toAltar() {
  const made = await toHub();
  const { ctx } = made;
  assert.equal(ctx.story.interact('uscita'), true);
  let r = ctx.story.next();
  assert.deepEqual(r.waiting, { name: 'sequence', args: ['accordo'], labels: {} });
  ctx.story.resolve('fatto');
  ctx.story.next();
  r = ctx.story.next();
  ctx.story.choose(r.choices.find((c) => c.text === 'Alzati').index);
  ctx.story.next(); // «Si sale.»
  ctx.story.next(); // battle E4_1
  ctx.story.resolve('vittoria');
  ctx.story.next();
  ctx.story.next(); // battle E4_2
  ctx.story.resolve('vittoria');
  made.altar = ctx.story.next();
  // Le condizioni delle scelte chiedono lo stato di un Frammento: Ink chiude la riga prima di
  // valutarle, e le scelte arrivano al next() successivo.
  assert.deepEqual(made.altar.choices, []);
  made.altar.choices = ctx.story.next().choices;
  made.events.length = 0;
  return made;
}

test('music("") ferma la musica; sfx va anche all\'audio', async () => {
  const { ctx, events } = await toHub();
  ctx.story.interact('uscita');
  ctx.story.next();
  assert.deepEqual(types(events), ['command:sfx', 'sfx', 'command:checkpoint', 'command:music', 'music:stop', 'command:sequence']);
  assert.deepEqual(events[1], { type: 'sfx', id: 'passi' });
});

test('una scelta spenta si vede ma non si prende; il finale si dichiara con ending()', async () => {
  const { ctx, events, altar } = await toAltar();
  assert.equal(altar.lines[0].text, 'Adesso bisogna scegliere.');
  assert.deepEqual(altar.choices.map((c) => [c.text, c.disabled]), [['Accendere', false], ['Spezzare', false], ['Raccontare: manca qualcosa', true]]);
  assert.throws(() => ctx.story.choose(altar.choices[2].index), /spenta/);
  ctx.story.choose(altar.choices[1].index);
  const end = ctx.story.next();
  assert.equal(end.lines[0].text, 'Resta il buio e resta la memoria.');
  assert.deepEqual([end.done, end.ending], [true, 'B']);
  assert.equal(ctx.story.ending, 'B');
  assert.equal(ctx.story.status(), 'done');
  // Il copione segue la convenzione (§9): ultima battuta, regia, ending("B"), -> END. La fine esce
  // con l'ultima battuta, non a un next() successivo e senza testo.
  assert.deepEqual(types(events), ['story:line', 'command:fx', 'command:ending', 'story:end']);
  assert.deepEqual(events.at(-1), { type: 'story:end', ending: 'B' });
  const again = ctx.story.next();
  assert.deepEqual([again.lines.length, again.done, again.ending], [0, true, 'B']);
  assert.equal(events.filter((e) => e.type === 'story:end').length, 1);
});

/** Runtime su un copione scritto nel test, con gli eventi e le domande contate. */
function tailRuntime(body) {
  const dir = tempDir();
  writeFileSync(join(dir, 'coda.ink'), `# storia: coda\n# gruppo: prova\n# atti: 1\n# finali: atto1\n# parlante: lyra = Lyra
EXTERNAL ending(id)\nEXTERNAL battle(id)\nEXTERNAL music(cue)\nEXTERNAL fragment_state(id)\n${body}`);
  const res = compileInk(join(dir, 'coda.ink'));
  assert.ok(res.ok, res.problems.join(' · '));
  const events = [];
  let asked = 0;
  const rt = createStoryRuntime({
    Story,
    json: res.json,
    emit: (type, p) => events.push(type === 'story:command' ? `command:${p.name}${p.waiting ? ':attesa' : ''}` : type === 'story:line' ? `line:${p.text}` : type),
    queries: { fragment_state: () => { asked++; return 'missing'; } },
  });
  rt.start();
  return { rt, events, asked: () => asked };
}
const TAG = '#chi: lyra #beat: P1.01 #cat: obbligatoria';

test('la coda di una battuta: ending() e la regia scritti dopo l\'ultima riga escono con lei', () => {
  const { rt, events } = tailRuntime(`Prima riga. ${TAG}\nUltima riga. ${TAG}\n~ music("fine")\n~ ending("atto1")\n-> END\n`);
  const first = rt.next();
  assert.deepEqual([first.lines[0].text, first.done], ['Prima riga.', false]);
  const last = rt.next();
  assert.deepEqual([last.lines[0].text, last.done, last.ending], ['Ultima riga.', true, 'atto1']);
  assert.equal(rt.status(), 'done');
  assert.deepEqual(events, ['line:Prima riga.', 'line:Ultima riga.', 'command:music', 'command:ending', 'story:end']);
  // Nessun passo a vuoto dopo: il next() in più non produce niente e non ripete la fine.
  assert.deepEqual(rt.next().lines, []);
  assert.equal(events.filter((e) => e === 'story:end').length, 1);
});

test('la coda di una battuta: la regia prima di una scelta porta le scelte insieme alla battuta', () => {
  const { rt, events } = tailRuntime(`Una riga. ${TAG}\n~ music("attesa")\n* [Vai #beat: P1.01 #cat: interfaccia]\n- Dopo. ${TAG}\n~ ending("atto1")\n-> END\n`);
  const r = rt.next();
  assert.deepEqual([r.lines[0].text, r.choices.map((c) => c.text)], ['Una riga.', ['Vai']]);
  assert.deepEqual(events, ['line:Una riga.', 'command:music', 'story:choice']);
});

test('la coda di una battuta non anticipa niente: un\'altra battuta, un\'attesa o una domanda restano al loro passo', () => {
  // Regia seguita da un'altra battuta: il comando resta con la battuta che lo segue.
  const a = tailRuntime(`Riga A. ${TAG}\n~ music("b")\nRiga B. ${TAG}\n~ ending("atto1")\n-> END\n`);
  a.rt.next();
  assert.deepEqual(a.events, ['line:Riga A.']);
  a.rt.next();
  assert.deepEqual(a.events, ['line:Riga A.', 'command:music', 'line:Riga B.', 'command:ending', 'story:end']);
  // Un comando con esito dopo la battuta: annunciato solo quando il giocatore va avanti, una volta sola.
  const b = tailRuntime(`Riga A. ${TAG}\n~ music("b")\n~ battle("E1")\nRiga B. ${TAG}\n~ ending("atto1")\n-> END\n`);
  const r1 = b.rt.next();
  assert.deepEqual([r1.waiting, b.rt.status(), b.events], [null, 'ready', ['line:Riga A.']]);
  assert.equal(b.rt.next().waiting.name, 'battle');
  assert.deepEqual(b.events, ['line:Riga A.', 'command:music', 'command:battle:attesa']);
  b.rt.resolve('vittoria');
  assert.equal(b.rt.next().lines[0].text, 'Riga B.');
  // Una domanda al gioco dopo la battuta: fatta una volta sola, nel suo passo.
  const c = tailRuntime(`Riga A. ${TAG}\n{ fragment_state("F1") == "missing":\n    ~ music("senza")\n}\n~ ending("atto1")\n-> END\n`);
  const q1 = c.rt.next();
  assert.deepEqual([q1.done, c.asked(), c.events], [false, 0, ['line:Riga A.']]);
  const snap = c.rt.snapshot();
  const q2 = c.rt.next();
  assert.deepEqual([q2.done, q2.ending, c.asked()], [true, 'atto1', 1]);
  assert.deepEqual(c.events, ['line:Riga A.', 'command:music', 'command:ending', 'story:end']);
  // Lo snapshot preso dopo la battuta riprende dal passo scartato, identico.
  c.rt.restore(snap);
  assert.deepEqual([c.rt.status(), c.rt.next().ending], ['ready', 'atto1']);
});

test('un a-parte restituisce le battute e lascia la storia com\'era', async () => {
  const { ctx, events } = makeCtx();
  await ctx.story.load('prova');
  ctx.story.start();
  ctx.story.next(); ctx.story.next(); ctx.story.next();
  const before = ctx.story.snapshot();
  events.length = 0;
  const a = ctx.story.aside('batt_E1.apertura');
  assert.deepEqual(a.lines.map((l) => [l.speaker, l.text, l.meta.cat]), [['Kaelen', 'Tre passi sono troppi.', 'battaglia']]);
  assert.deepEqual(types(events), ['story:aside']); // niente story:line: la finestra di dialogo non lo vede
  assert.equal(ctx.story.snapshot(), before);
  assert.deepEqual(ctx.story.pending(), { name: 'battle', args: ['E1'], labels: {} });
  assert.throws(() => ctx.story.aside('batt_E1.non_esiste'), StoryError);
  assert.throws(() => ctx.story.aside('ponte'), /non può aspettare un esito/);
  assert.equal(ctx.story.snapshot(), before);
});

test('le domande al gioco: lo stato dei Frammenti e i minuti di NOVE', async () => {
  const { ctx } = await toHub('kept');
  // Incastonato più tardi dal menu: la scena lo dice alla storia, e l'a-parte lo vede.
  assert.equal(ctx.story.aside('batt_E4_1').lines[0].text, 'Ricordo ancora la scheggia.');
  ctx.story.setFragment('F1', 'lyra');
  assert.equal(ctx.story.aside('batt_E4_1').lines[0].text, 'Fa male lo stesso.');
  assert.throws(() => ctx.story.setFragment('F9', 'kept'), /non valido/);
  assert.throws(() => ctx.story.provide('battle', () => 'vittoria'), /non è una domanda/);

  const rt = createStoryRuntime({ Story, json: compiledGood(), queries: { nove_minutes: () => 75 } });
  rt.start('finale_c');
  assert.equal(rt.next().lines[0].text, 'Più di un\'ora insieme.');
  rt.provide('nove_minutes', () => 'tanti');
  rt.start('finale_c');
  assert.throws(() => rt.next(), /nove_minutes: risposta non valida/);
});

test('snapshot() dentro il gestore di checkpoint riprende dall\'inizio del passo', async () => {
  const { ctx } = makeCtx();
  await ctx.story.load('prova');
  let saved = null;
  ctx.bus.on('story:command', (c) => { if (c.name === 'checkpoint') saved = ctx.story.snapshot(); });
  ctx.story.start();
  const first = ctx.story.next();
  const second = ctx.story.next();
  assert.equal(typeof saved, 'string');
  const other = makeCtx();
  await other.ctx.story.load('prova');
  other.ctx.story.restore(saved);
  assert.deepEqual(other.ctx.story.next().lines, first.lines);
  assert.deepEqual(other.ctx.story.next().lines, second.lines);
  // La regia del passo si ripete dopo il ripristino: la scena la ritrova all'ingresso.
  assert.deepEqual(types(other.events).slice(0, 5), ['command:checkpoint', 'command:music', 'music:play', 'command:camera', 'story:line']);
});

test('start(knot) parte da un nodo; start() ricomincia da capo', async () => {
  const { ctx } = makeCtx();
  await ctx.story.load('prova');
  ctx.story.start('montacarichi');
  assert.equal(ctx.story.next().lines[0].text, 'Si sale.');
  ctx.story.start();
  assert.equal(ctx.story.next().lines[0].text, 'Questa è la prima riga di prova.');
  assert.equal(ctx.story.fragmentState('F1'), 'missing');
});

test('il caso è deterministico: seme fisso, salvato nello snapshot', () => {
  const res = compileInk(join(FIXTURES, 'caso.ink'));
  assert.equal(res.ok, true, res.problems.join(' · '));
  const play = (rt) => {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const r = rt.next();
      out.push(r.lines[0].text);
      rt.choose(r.choices[i < 5 ? 0 : 1].index);
    }
    out.push(rt.next().lines[0].text);
    return out;
  };
  const a = createStoryRuntime({ Story, json: res.json });
  a.start();
  assert.equal(JSON.parse(JSON.parse(a.snapshot()).ink).storySeed, STORY_SEED);
  const first = play(a);
  const b = createStoryRuntime({ Story, json: res.json });
  b.start();
  assert.deepEqual(play(b), first);
  assert.ok(new Set(first.slice(0, 6)).size > 1, 'le estrazioni cambiano da un giro all\'altro');
  // Ripristinata a metà, la sequenza prosegue uguale.
  const c = createStoryRuntime({ Story, json: res.json });
  c.start();
  const head = [];
  for (let i = 0; i < 3; i++) { const r = c.next(); head.push(r.lines[0].text); c.choose(0); }
  const d = createStoryRuntime({ Story, json: res.json });
  d.restore(c.snapshot());
  const tail = [];
  for (let i = 3; i < 6; i++) { const r = d.next(); tail.push(r.lines[0].text); d.choose(r.choices[i < 5 ? 0 : 1].index); }
  tail.push(d.next().lines[0].text);
  assert.deepEqual([...head, ...tail], first);
});

test('il runtime non usa Math.random', () => {
  const original = Math.random;
  Math.random = () => { throw new Error('Math.random chiamato'); };
  try {
    const rt = createStoryRuntime({ Story, json: compileInk(join(FIXTURES, 'caso.ink')).json });
    rt.start();
    rt.next();
    rt.choose(1);
    assert.match(rt.next().lines[0].text, /^Dado tirato: \d+\.$/);
  } finally { Math.random = original; }
});

test('un errore del copione diventa un StoryError e non lascia la storia a metà', () => {
  const dir = join(FIXTURES, 'buona');
  const src = compileInk(join(dir, 'prova.ink')).json.replace('"^E4_1"', '"^E4 1"'); // id d'incontro non valido
  const rt = createStoryRuntime({ Story, json: src });
  rt.start('archivio');
  const before = rt.snapshot();
  assert.throws(() => rt.next(), (err) => err instanceof StoryError && /battle: argomento 1 non valido/.test(err.message));
  assert.equal(rt.snapshot(), before);
});

test('restore rifiuta uno snapshot illeggibile o di un\'altra storia', () => {
  const rt = createStoryRuntime({ Story, json: compiledGood() });
  assert.throws(() => rt.restore('{'), /non leggibile/);
  assert.throws(() => rt.restore('{"v":99}'), /versione sconosciuta/);
  const other = createStoryRuntime({ Story, json: compileInk(join(FIXTURES, 'caso.ink')).json });
  other.start();
  assert.throws(() => rt.restore(other.snapshot()), /storia «caso»/);
  assert.throws(() => rt.next(), /non è avviata/);
});

test('tabella delle funzioni esterne: ogni comando con esito ne dichiara almeno uno; gli argomenti si controllano', () => {
  for (const [name, def] of Object.entries(COMMANDS)) {
    assert.ok(['wait', 'fire', 'query'].includes(def.kind), name);
    if (def.kind === 'wait') assert.ok(def.outcomes.length >= 1, name);
    if (def.kind === 'query') assert.ok(def.domain.length >= 1, name);
  }
  // Quelle del contratto ci sono tutte.
  for (const name of ['battle', 'fragment', 'music', 'sfx', 'checkpoint', 'camera', 'walk']) assert.ok(name in COMMANDS, name);
  assert.equal(checkArgs('walk', ['kaelen', 1, 2]), null);
  assert.match(checkArgs('walk', ['kaelen', 1]), /3 argomenti attesi/);
  assert.match(checkArgs('fragment', ['F8']), /argomento 1 non valido/);
  assert.match(checkArgs('teleport', []), /sconosciuta/);
});

test('lettura dei tag', () => {
  const meta = parseTags(['chi: lyra', 'beat:P1.01', 'titolo', 'chi: nove']);
  assert.deepEqual({ ...meta }, { chi: 'nove', beat: 'P1.01', titolo: true });
  assert.deepEqual(meta.duplicates, ['chi']);
  const g = parseGlobalTags(['storia: x', 'gruppo: atto1', 'atti: 1, 2', 'finali: A, B', 'parlante: narratore =', 'parlante: lyra = Lyra']);
  assert.deepEqual(g.problems, []);
  assert.deepEqual([g.atti, g.finali, g.parlanti], [[1, 2], ['A', 'B'], { narratore: '', lyra: 'Lyra' }]);
  const bad = parseGlobalTags(['storia: x', 'atti: 4', 'parlante: Lyra', 'colore: blu']);
  assert.equal(bad.problems.length, 6); // atto non valido, parlante, tag sconosciuto, mancano gruppo, atti e finali
});
