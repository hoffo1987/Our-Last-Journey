// Il motore audio con un contesto finto: ciò che programma (non ciò che si sente; quello è in e2e/audio.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudioEngine } from '../src/audio/engine.js';
import { install } from '../src/audio/index.js';
import { createBus } from '../src/core/bus.js';
import { createFakeContext, createFakeFetch, tick } from './support/fake_audio.js';

const SR = 44100;
const manifest = (ids) => ({ assets: ids.map((id) => ({ id, type: 'audio', url: `a/${id}.ogg`, group: id === 'base' ? 'avvio' : 'atto1' })) });
const cues = {
  boss: { stems: [{ asset: 'base' }, { asset: 'fase2', layer: 'fase2', on: false }], loop: { startSample: 0, endSample: 4 * SR, sampleRate: SR } },
  altro: { stems: [{ asset: 'altro' }], loop: null },
  rotto: { stems: [{ asset: 'manca' }], loop: null },
};
const sfxTable = { colpo: { assets: ['colpo'] }, passi: { assets: ['p1', 'p2'], minGapMs: 0 } };

function setup({ files = ['base', 'fase2', 'altro', 'colpo', 'p1', 'p2'] } = {}) {
  const ac = createFakeContext({ sampleRate: SR });
  const data = { 'assets/manifest.json': manifest(files) };
  for (const id of files) data[`a/${id}.ogg`] = new ArrayBuffer(id === 'altro' ? 2 * SR : 4 * SR);
  const fetchImpl = createFakeFetch(data);
  const problems = [];
  const engine = createAudioEngine({ createContext: () => ac, fetchImpl, cues, sfxTable, onProblem: (p) => problems.push(p), random: () => 0 });
  return { ac, engine, problems, fetchImpl };
}

test('prima dello sblocco: nessun metodo lancia, niente parte, il cue chiesto resta in attesa', async () => {
  const { ac, engine, problems } = setup();
  engine.playCue('boss');
  engine.sfx('colpo');
  engine.duck(-6, 1000);
  engine.setLayer('fase2', true, 500);
  engine.setVolumes({ musicVolume: 0.2 });
  engine.stop();
  engine.playCue('boss');
  await tick();
  assert.equal(ac.sources.length, 0);
  assert.equal(engine.state().status, 'bloccato');
  assert.equal(engine.state().wanted, 'boss');
  assert.deepEqual(problems, []);
});

test('allo sblocco parte il cue in attesa; gli stem hanno lo stesso `when` e gli stessi punti di loop (A4)', async () => {
  const { ac, engine } = setup();
  engine.playCue('boss', { fadeMs: 0 });
  await engine.unlock();
  await engine.settled();
  await tick();
  const stems = ac.sources.filter((s) => s.loop);
  assert.equal(stems.length, 2);
  assert.equal(stems[0].started.when, stems[1].started.when);
  assert.equal(stems[0].started.offset, 0);
  for (const s of stems) {
    assert.equal(s.loopStart, 0);
    assert.equal(s.loopEnd, 4);
  }
  const st = engine.state();
  assert.equal(st.cue, 'boss');
  assert.deepEqual(st.stems.map((s) => s.gain), [1, 0], 'lo stem di Fase 2 parte muto ma parte');
});

test('setLayer accende lo stem con una rampa; ricordato anche se chiesto prima del cue', async () => {
  const { ac, engine } = setup();
  await engine.unlock();
  engine.setLayer('fase2', true, 0);
  engine.playCue('boss', { fadeMs: 0 });
  await engine.settled();
  await tick();
  assert.deepEqual(engine.state().stems.map((s) => s.gain), [1, 1]);
  ac.currentTime = 10;
  engine.setLayer('fase2', false, 2000);
  const g = ac.sources.filter((s) => s.loop)[1].to[0].gain;
  assert.deepEqual(g.events.at(-1), ['ramp', 0, 12]);
});

test('duck: rampa a −6 dB, tenuta, ritorno a 1 sul nodo di ducking', async () => {
  const { ac, engine } = setup();
  await engine.unlock();
  ac.currentTime = 5;
  engine.duck(-6, 2000);
  const duck = ac.gains.find((g) => g.gain.events.some((e) => e[0] === 'ramp'));
  const ramps = duck.gain.events.filter((e) => e[0] === 'ramp');
  assert.equal(ramps.length, 3);
  assert.ok(Math.abs(20 * Math.log10(ramps[0][1]) + 6) < 1e-9);
  assert.equal(ramps[1][2], 7);
  assert.equal(ramps[2][1], 1);
  assert.ok(Math.abs(ramps[2][2] - 7.3) < 1e-9);
});

test('cambio di brano: il vecchio sfuma e si ferma, il nuovo entra; lo stesso cue due volte non riparte', async () => {
  const { ac, engine } = setup();
  await engine.unlock();
  engine.playCue('boss', { fadeMs: 0 });
  await engine.settled();
  await tick();
  engine.playCue('boss', { fadeMs: 0 });
  await tick();
  assert.equal(ac.sources.filter((s) => s.loop).length, 2);
  engine.playCue('altro', { fadeMs: 1000 });
  await engine.settled();
  await tick();
  const [a, b, c] = ac.sources.filter((s) => s.loop);
  assert.ok(a.stopped > 1 && b.stopped > 1, 'i vecchi stem si fermano dopo la dissolvenza');
  assert.equal(c.stopped, null);
  assert.equal(c.loopEnd, 2, 'senza dati di loop: file intero');
  assert.equal(engine.state().cue, 'altro');
});

test('file mancante o cue sconosciuto: nessuna eccezione, un problema registrato una volta, il resto funziona', async () => {
  const { ac, engine, problems } = setup();
  await engine.unlock();
  engine.playCue('rotto');
  engine.playCue('rotto');
  await engine.settled();
  await tick();
  engine.playCue('non-esiste');
  engine.sfx('non-esiste');
  engine.sfx('non-esiste');
  assert.equal(ac.sources.filter((s) => s.loop).length, 0);
  assert.deepEqual(problems.map((p) => p.code).sort(), ['cue', 'file', 'sfx']);
  engine.playCue('altro', { fadeMs: 0 });
  await engine.settled();
  await tick();
  assert.equal(engine.state().cue, 'altro');
});

test('effetti: guadagno, panorama, ritardo; varianti alternate; ripetizione troppo ravvicinata scartata', async () => {
  const { ac, engine } = setup();
  await engine.unlock();
  await engine.preloadSfx();
  ac.currentTime = 1;
  engine.sfx('colpo', { gain: 0.5, pan: -1, delayMs: 100 });
  const s = ac.sources.at(-1);
  assert.ok(Math.abs(s.started.when - 1.1) < 1e-9);
  assert.equal(s.to[0].gain.value, 0.5);
  assert.equal(s.to[0].to[0].pan.value, -1);
  const n = ac.sources.length;
  engine.sfx('colpo');
  assert.equal(ac.sources.length, n, 'stesso effetto dopo 0 ms: scartato');
  ac.currentTime = 2;
  engine.sfx('colpo');
  assert.equal(ac.sources.length, n + 1);
  engine.sfx('passi');
  const p1 = ac.sources.at(-1).buffer;
  ac.currentTime = 3;
  engine.sfx('passi');
  assert.notEqual(ac.sources.at(-1).buffer, p1, 'il secondo passo usa un altro campione');
});

test('senza Web Audio il motore resta muto e non lancia', async () => {
  const problems = [];
  const engine = createAudioEngine({ createContext: () => { throw new Error('niente audio'); }, fetchImpl: createFakeFetch({}), onProblem: (p) => problems.push(p) });
  await engine.unlock();
  engine.playCue('titolo');
  engine.sfx('colpo');
  engine.duck(-6, 500);
  engine.stop();
  assert.equal(engine.state().status, 'assente');
  assert.ok(problems.some((p) => p.code === 'contesto'));
});

test('installer: ctx.audio rispetta il contratto e gli eventi del bus arrivano al motore', async () => {
  const bus = createBus();
  const ac = createFakeContext({ sampleRate: SR });
  const files = { 'assets/manifest.json': { assets: [] } };
  const ctx = { bus, settings: { musicVolume: 0.5, sfxVolume: 1 } };
  const info = console.info;
  console.info = () => {};
  try {
    install(ctx, { createContext: () => ac, engineOptions: { fetchImpl: createFakeFetch(files) } });
    for (const m of ['unlock', 'playCue', 'stop', 'setLayer', 'duck', 'sfx']) assert.equal(typeof ctx.audio[m], 'function', m);
    const problemi = [];
    bus.on('audio:problem', (p) => problemi.push(p));
    bus.emit('music:play', { cue: 'titolo' });
    assert.equal(ctx.audio.state().wanted, 'titolo');
    bus.emit('input:first', {});
    await tick();
    assert.equal(ctx.audio.state().status, 'attivo');
    assert.equal(ac.gains[0].gain.value, 0.25, 'bus musica al volume delle impostazioni (0,5² = 0,25)');
    bus.emit('settings:changed', { musicVolume: 1, sfxVolume: 0 });
    assert.deepEqual(ctx.audio.state().volumes, { music: 1, sfx: 0 });
    bus.emit('combat:damage', { crit: true });
    bus.emit('combat:cadenza', { unitId: 'kaelen' });
    bus.emit('music:duck', { db: -6, ms: 100 });
    bus.emit('music:layer', { layer: 'fase2', on: true });
    bus.emit('sfx', { id: 'ui-sposta' });
    bus.emit('music:stop', {});
    await tick();
    assert.ok(problemi.every((p) => p.code === 'file' || p.code === 'manifesto'), JSON.stringify(problemi));
    assert.equal(ctx.audio.state().layers.fase2, true);
  } finally {
    console.info = info;
  }
});

test('errore passeggero: il file che fallisce una volta viene riscaricato alla richiesta successiva', async () => {
  const { ac, engine, fetchImpl: base } = setup();
  let guasti = 1;
  const richieste = [];
  const fetchImpl = async (url) => {
    richieste.push(url);
    if (url === 'a/altro.ogg' && guasti-- > 0) return { ok: false, status: 503 };
    return base(url);
  };
  const problems = [];
  const e = createAudioEngine({ createContext: () => ac, fetchImpl, cues, sfxTable, onProblem: (p) => problems.push(p) });
  await e.unlock();
  e.playCue('altro', { fadeMs: 0 });
  await e.settled(); await tick();
  assert.equal(e.state().cue, null);
  assert.equal(problems.filter((p) => p.code === 'file').length, 1);
  e.playCue('altro', { fadeMs: 0 }); // il server ora risponde
  await e.settled(); await tick();
  assert.equal(e.state().cue, 'altro');
  assert.equal(richieste.filter((u) => u === 'a/altro.ogg').length, 2);
  void engine;
});

test('file che manca davvero: al più tre richieste, poi il motore smette di chiedere', async () => {
  const { engine, fetchImpl } = setup();
  await engine.unlock();
  for (let i = 0; i < 6; i++) {
    engine.playCue('rotto', { fadeMs: 0 });
    await engine.settled(); await tick();
  }
  assert.equal(engine.state().cue, null);
  assert.equal(fetchImpl.calls.filter((u) => u === 'a/manca.ogg').length, 0); // non è nel manifesto: nessuna richiesta
  const { engine: e2, fetchImpl: f2 } = setup({ files: ['base', 'fase2', 'altro', 'colpo', 'p1', 'p2', 'manca'] });
  f2.calls.length = 0;
  const senza = async (url) => (url === 'a/manca.ogg' ? (f2.calls.push(url), { ok: false, status: 404 }) : f2(url));
  const e3 = createAudioEngine({ createContext: () => createFakeContext({ sampleRate: SR }), fetchImpl: senza, cues, sfxTable });
  await e3.unlock();
  for (let i = 0; i < 6; i++) {
    e3.playCue('rotto', { fadeMs: 0 });
    await e3.settled(); await tick();
  }
  assert.equal(f2.calls.filter((u) => u === 'a/manca.ogg').length, 3);
  void e2;
});

test('variante che non esiste ancora (boss-A): suona il brano base e lo segnala; id del tutto sconosciuto: silenzio', async () => {
  const { engine, problems } = setup();
  await engine.unlock();
  engine.playCue('boss-A', { fadeMs: 0 });
  await engine.settled(); await tick();
  assert.equal(engine.state().cue, 'boss');
  assert.equal(problems.filter((p) => p.code === 'cue').length, 1);
  engine.playCue('boss-A', { fadeMs: 0 }); // già quello che suona: non riparte
  await engine.settled(); await tick();
  assert.equal(engine.state().cue, 'boss');
  engine.playCue('ignoto-A', { fadeMs: 0 });
  await tick();
  assert.equal(engine.state().cue, null);
});

test('sblocco: se il contesto resta sospeso, ogni richiesta successiva riprova resume()', async () => {
  const ac = createFakeContext({ sampleRate: SR });
  let chiamate = 0;
  ac.state = 'suspended';
  ac.resume = async () => { chiamate++; if (chiamate >= 3) ac.state = 'running'; };
  const data = { 'assets/manifest.json': manifest(['colpo']), 'a/colpo.ogg': new ArrayBuffer(SR) };
  const engine = createAudioEngine({ createContext: () => ac, fetchImpl: createFakeFetch(data), cues, sfxTable });
  await engine.unlock(); // primo input: il browser non lo conta come gesto
  assert.equal(chiamate, 1);
  assert.equal(engine.state().context, 'suspended');
  engine.sfx('colpo');
  assert.equal(chiamate, 2);
  engine.resume(); // un gesto vero (installer: pointerup, keydown…)
  assert.equal(chiamate, 3);
  assert.equal(engine.state().context, 'running');
  engine.resume();
  engine.sfx('colpo');
  engine.setVolumes({ musicVolume: 0.5 });
  assert.equal(chiamate, 3); // in esecuzione: nessuna chiamata in più
});
