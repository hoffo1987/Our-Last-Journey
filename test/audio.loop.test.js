// Scelta dei punti di loop (A3) e delle varianti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evictions, loopIsSampleExact, loopPoints, pickVariant } from '../src/audio/loop.js';
import { LOOPS } from '../src/data/music/loops.js';
import { CUES } from '../src/data/music/cues.js';

const buffer = (length, sampleRate = 44100) => ({ length, sampleRate, duration: length / sampleRate });

test('loop sul file intero: da 0 alla durata del buffer, al campione', () => {
  const loop = { startSample: 0, endSample: 3528000, sampleRate: 44100 };
  const b = buffer(3528000);
  assert.deepEqual(loopPoints(loop, b), { loopStart: 0, loopEnd: 80 });
  assert.equal(loopIsSampleExact(loop, b), true);
  assert.equal(loopIsSampleExact(loop, buffer(3528001)), false);
  assert.equal(loopIsSampleExact(loop, buffer(3840000, 48000)), false);
});

test('loop interno: i campioni del file diventano secondi anche se il browser ha ricampionato', () => {
  const loop = { startSample: 44100, endSample: 132300, sampleRate: 44100 };
  assert.deepEqual(loopPoints(loop, buffer(480000, 48000)), { loopStart: 1, loopEnd: 3 });
});

test('dati di loop mancanti o incoerenti: si usa il file intero, mai un loop vuoto', () => {
  const b = buffer(88200);
  const intero = { loopStart: 0, loopEnd: 2 };
  assert.deepEqual(loopPoints(undefined, b), intero);
  assert.deepEqual(loopPoints({ startSample: 0, endSample: 10, sampleRate: 0 }, b), intero);
  assert.deepEqual(loopPoints({ startSample: 500, endSample: 400, sampleRate: 44100 }, b), intero);
  assert.deepEqual(loopPoints({ startSample: 0, endSample: null, sampleRate: 44100 }, b), intero);
  // una fine oltre il file si ferma alla fine del file
  assert.deepEqual(loopPoints({ startSample: 0, endSample: 999999, sampleRate: 44100 }, b), intero);
});

test('ogni cue della slice ha i suoi punti di loop generati, coerenti e sul file intero', () => {
  for (const id of ['titolo', 'ponte', 'battaglia']) {
    const cue = CUES[id];
    assert.ok(cue, id);
    assert.ok(cue.loop && cue.loop.endSample > cue.loop.startSample, id);
    assert.equal(cue.loop.sampleRate, 44100);
    for (const s of cue.stems) assert.ok(LOOPS[s.asset], `${s.asset} in loops.js`);
  }
  // il titolo: 32 battute in 3/4 a 72 bpm = 80 s
  assert.equal(CUES.titolo.loop.endSample, 80 * 44100);
});

test('varianti: mai la stessa due volte di fila, tutte raggiungibili, indice sempre valido', () => {
  const visti = new Set();
  let last = -1;
  let seme = 1;
  const random = () => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme / 2147483648; };
  for (let i = 0; i < 500; i++) {
    const v = pickVariant(4, last, random);
    assert.ok(v >= 0 && v < 4);
    assert.notEqual(v, last);
    visti.add(v);
    last = v;
  }
  assert.equal(visti.size, 4);
  assert.equal(pickVariant(1, 0), 0);
  assert.equal(pickVariant(0, -1), 0);
  assert.equal(pickVariant(3, 2, () => 1), 1, 'un generatore che restituisce 1 non esce dai limiti');
  assert.equal(pickVariant(3, -1, () => 0.999), 2);
});

test('memoria: si liberano i brani meno recenti, mai quelli in uso', () => {
  assert.deepEqual(evictions(['a', 'b'], ['b'], 2), []);
  assert.deepEqual(evictions(['a', 'b', 'c'], ['c'], 2), ['a']);
  assert.deepEqual(evictions(['a', 'b', 'c', 'd'], ['a', 'd'], 2), ['b', 'c']);
  assert.deepEqual(evictions(['a', 'b', 'c'], ['a', 'b', 'c'], 2), []);
});

test('cue da suonare: l\'id che esiste resta, la variante mancante ricade sul brano base, il resto è null', async () => {
  const { resolveCue } = await import('../src/audio/loop.js');
  const { CUES } = await import('../src/data/music/cues.js');
  assert.equal(resolveCue('titolo', CUES), 'titolo');
  for (const finale of ['A', 'B', 'C']) assert.equal(resolveCue(`titolo-${finale}`, CUES), 'titolo');
  assert.equal(resolveCue('ponte', CUES), 'ponte');
  assert.equal(resolveCue('boss-fase2-x', { boss: {} }), 'boss');
  assert.equal(resolveCue('boss-fase2', { boss: {}, 'boss-fase2': {} }), 'boss-fase2');
  assert.equal(resolveCue('ignoto', CUES), null);
  assert.equal(resolveCue('-titolo', CUES), null);
  assert.equal(resolveCue('toString', CUES), null);
  assert.equal(resolveCue(undefined, CUES), null);
});
