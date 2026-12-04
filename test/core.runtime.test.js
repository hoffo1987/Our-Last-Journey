// Bus, scene, input, ciclo e caricatore: i contratti su cui si appoggiano renderer, audio e UI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/bus.js';
import { createSceneManager } from '../src/core/scenes.js';
import { actionForKey, attachInput } from '../src/core/input.js';
import { createLoop, STEP_MS } from '../src/core/loop.js';
import { createLoader } from '../src/core/loader.js';

test('bus: un ascoltatore che lancia non ferma gli altri e produce bus:error', () => {
  const bus = createBus();
  const seen = [];
  const errors = [];
  const original = console.error;
  console.error = () => {};
  try {
    bus.on('bus:error', (e) => errors.push(e));
    bus.on('x', () => { throw new Error('rotto'); });
    bus.on('x', (p) => seen.push(p.n));
    bus.emit('x', { n: 1 });
  } finally {
    console.error = original;
  }
  assert.deepEqual(seen, [1]);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].type, 'x');
});

test('bus: once, off e onAny', () => {
  const bus = createBus();
  const log = [];
  bus.once('a', () => log.push('once'));
  const stop = bus.on('a', () => log.push('on'));
  bus.onAny((t) => log.push(`any:${t}`));
  bus.emit('a');
  stop();
  bus.emit('a');
  assert.deepEqual(log, ['once', 'on', 'any:a', 'any:a']);
  assert.equal(bus.listenerCount('a'), 0);
});

test('scene: le transizioni sono serializzate e exit precede enter', async () => {
  const bus = createBus();
  const log = [];
  const sm = createSceneManager({ bus });
  const mk = (id, delay) => () => ({
    async enter() { log.push(`enter:${id}`); await new Promise((r) => setTimeout(r, delay)); },
    exit() { log.push(`exit:${id}`); },
    onAction(a) { log.push(`${id}:${a}`); },
  });
  sm.register('titolo', mk('titolo', 15));
  sm.register('ponte', mk('ponte', 1));
  const a = sm.go('titolo');
  const b = sm.go('ponte'); // richiesta durante la transizione: attende
  assert.equal(sm.dispatch('conferma'), false, 'nessuna azione durante una transizione');
  await Promise.all([a, b]);
  assert.equal(sm.currentId, 'ponte');
  sm.dispatch('conferma');
  assert.deepEqual(log, ['enter:titolo', 'exit:titolo', 'enter:ponte', 'ponte:conferma']);
});

test('scene: una scena che fallisce in enter emette scene:error e non blocca le successive', async () => {
  const bus = createBus();
  const errors = [];
  bus.on('scene:error', (e) => errors.push(e.id));
  const sm = createSceneManager({ bus });
  sm.register('rotta', () => ({ enter() { throw new Error('asset mancante'); } }));
  sm.register('ok', () => ({}));
  await assert.rejects(sm.go('rotta'), /asset mancante/);
  await sm.go('ok');
  assert.equal(sm.currentId, 'ok');
  assert.deepEqual(errors, ['rotta']);
});

test('input: mappa dei tasti (frecce e WASD, Invio/Spazio/Z, Esc/X)', () => {
  assert.equal(actionForKey('ArrowUp'), 'su');
  assert.equal(actionForKey('KeyS'), 'giu');
  assert.equal(actionForKey('Space'), 'conferma');
  assert.equal(actionForKey('KeyZ'), 'conferma');
  assert.equal(actionForKey('Escape'), 'annulla');
  assert.equal(actionForKey('KeyQ'), null);
});

test('input: il primo tasto o clic sblocca una volta sola; Invio su un pulsante resta al browser', () => {
  const listeners = {};
  const target = { addEventListener: (t, fn) => { listeners[t] = fn; }, removeEventListener: () => {} };
  const actions = [];
  let firsts = 0;
  attachInput(target, { onAction: (a) => actions.push(a), onFirstInput: () => firsts++ });
  const key = (code, tagName = 'BODY') => {
    const ev = { code, repeat: false, target: { tagName }, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
    listeners.keydown(ev);
    return ev;
  };
  listeners.pointerdown({});
  const e1 = key('ArrowDown');
  key('Enter', 'BUTTON');
  key('KeyZ', 'BUTTON');
  key('KeyW', 'INPUT');
  assert.equal(firsts, 1);
  assert.deepEqual(actions, ['giu', 'conferma']);
  assert.equal(e1.defaultPrevented, true);
});

test('ciclo: passo fisso indipendente dal frame rate, misura del costo per frame', () => {
  let t = 0;
  let queued = null;
  const raf = (fn) => { queued = fn; return 1; };
  let updates = 0;
  let renders = 0;
  const loop = createLoop({ update: () => updates++, render: () => renders++, now: () => t, raf, caf: () => {} });
  loop.start();
  for (let i = 0; i < 30; i++) { t += 33.4; queued(t); } // ~30 fps per un secondo
  loop.stop();
  assert.equal(renders, 30);
  assert.ok(Math.abs(updates - Math.round((30 * 33.4) / STEP_MS)) <= 1, `update: ${updates}`);
  const s = loop.stats();
  assert.equal(s.count, 30);
});

test('ciclo: dopo una lunga pausa non recupera più di 250 ms di logica', () => {
  let t = 0;
  let queued = null;
  let updates = 0;
  const loop = createLoop({ update: () => updates++, render: () => {}, now: () => t, raf: (fn) => { queued = fn; return 1; }, caf: () => {} });
  loop.start();
  t += 60_000;
  queued(t);
  assert.ok(updates <= Math.ceil(250 / STEP_MS));
});

function fakeFetch(files) {
  return async (url) => {
    if (!(url in files)) return { ok: false, status: 404 };
    const body = files[url];
    return {
      ok: true,
      status: 200,
      text: async () => body,
      json: async () => JSON.parse(body),
      arrayBuffer: async () => new TextEncoder().encode(body).buffer,
      blob: async () => ({ size: body.length }),
    };
  };
}

test('caricatore: manifesto, gruppi, cache e richieste concorrenti condivise', async () => {
  let calls = 0;
  const files = {
    'assets/manifest.json': JSON.stringify({ assets: [
      { id: 'testo', type: 'text', url: 'a.txt', group: 'avvio' },
      { id: 'dati', type: 'json', url: 'b.json', group: 'avvio' },
      { id: 'tema', type: 'audio', url: 'c.ogg', group: 'atto1' },
    ] }),
    'a.txt': 'ciao', 'b.json': '{"x":1}', 'c.ogg': 'OggS',
  };
  const base = fakeFetch(files);
  const loader = createLoader({ fetchImpl: async (u) => { calls++; return base(u); }, decodeAudio: async (b) => ({ bytes: b.byteLength }) });
  const m = await loader.loadManifest();
  const progress = [];
  await loader.loadGroup(m, 'avvio', (d, n) => progress.push(`${d}/${n}`));
  assert.equal(loader.get('testo'), 'ciao');
  assert.deepEqual(loader.get('dati'), { x: 1 });
  assert.deepEqual(progress.sort(), ['1/2', '2/2']);
  assert.equal(loader.has('tema'), false);
  const [x, y] = await Promise.all([loader.load(m.assets[2]), loader.load(m.assets[2])]);
  assert.equal(x, y);
  assert.equal(calls, 4, 'manifesto + 2 file + un solo fetch per due richieste concorrenti');
});

test('caricatore: un 404 fa fallire il gruppo e riporta tutti i file mancanti', async () => {
  const files = { 'assets/manifest.json': JSON.stringify({ assets: [
    { id: 'a', type: 'text', url: 'manca1.txt', group: 'g' },
    { id: 'b', type: 'text', url: 'manca2.txt', group: 'g' },
    { id: 'c', type: 'text', url: 'c.txt', group: 'g' },
  ] }), 'c.txt': 'ok' };
  const loader = createLoader({ fetchImpl: fakeFetch(files) });
  const m = await loader.loadManifest();
  await assert.rejects(loader.loadGroup(m, 'g'), (e) => /2 file/.test(e.message) && /manca1/.test(e.message) && /manca2/.test(e.message));
  assert.equal(loader.get('c'), 'ok');
});

test('caricatore: manifesto con id duplicati o voci incomplete viene rifiutato', async () => {
  const dup = createLoader({ fetchImpl: fakeFetch({ 'assets/manifest.json': JSON.stringify({ assets: [
    { id: 'a', type: 'text', url: 'x', group: 'g' }, { id: 'a', type: 'text', url: 'y', group: 'g' }] }) }) });
  await assert.rejects(dup.loadManifest(), /duplicato/);
  const inc = createLoader({ fetchImpl: fakeFetch({ 'assets/manifest.json': JSON.stringify({ assets: [{ id: 'a', url: 'x' }] }) }) });
  await assert.rejects(inc.loadManifest(), /incompleta/);
});
