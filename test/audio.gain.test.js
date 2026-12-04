// Calcoli di guadagno del motore audio (TARGET A5 e volumi delle impostazioni).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampPan, dbToGain, duckPlan, gainToDb, sfxGain, volumeToGain, DUCK_ATTACK_MS, DUCK_RELEASE_MS } from '../src/audio/gain.js';

const quasi = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);

test('dB ↔ guadagno: −6 dB è circa metà ampiezza, e le due funzioni sono inverse', () => {
  quasi(dbToGain(0), 1);
  quasi(dbToGain(-6), 0.5011872336, 1e-9);
  for (const db of [-40, -12, -6, -1, 0, 3]) quasi(gainToDb(dbToGain(db)), db, 1e-9);
  assert.equal(gainToDb(0), -Infinity);
});

test('volume: 0 è silenzio, 1 è il livello misurato, la curva è monotona e resta in [0, 1]', () => {
  assert.equal(volumeToGain(0), 0);
  assert.equal(volumeToGain(1), 1);
  let prev = -1;
  for (let v = 0; v <= 1.0001; v += 0.05) {
    const g = volumeToGain(v);
    assert.ok(g > prev && g <= 1);
    prev = g;
  }
  quasi(gainToDb(volumeToGain(0.5)), -12.0412, 1e-3);
  assert.equal(volumeToGain(7), 1);
  assert.equal(volumeToGain(-1), 0);
  assert.equal(volumeToGain(NaN), 0);
  assert.equal(volumeToGain(undefined), 0);
});

test('ducking: scende a −6 dB, ci resta per la durata della mossa, poi risale a 1', () => {
  const p = duckPlan(-6, 2800);
  assert.deepEqual(p.map((x) => x.t), [0, DUCK_ATTACK_MS / 1000, 2.8, (2800 + DUCK_RELEASE_MS) / 1000]);
  quasi(gainToDb(p[1].gain), -6);
  assert.equal(p[1].gain, p[2].gain);
  assert.equal(p[0].gain, 1);
  assert.equal(p.at(-1).gain, 1);
});

test('ducking: non alza mai la musica e regge valori strani', () => {
  assert.equal(duckPlan(+9, 1000)[1].gain, 1);
  quasi(gainToDb(duckPlan(NaN, 1000)[1].gain), -6);
  const corto = duckPlan(-6, 0);
  assert.ok(corto[2].t >= corto[1].t, 'i punti restano in ordine anche con durata zero');
  assert.ok(duckPlan(-6, undefined).every((x) => Number.isFinite(x.t) && Number.isFinite(x.gain)));
});

test('effetti: guadagno della tabella per quello richiesto, limitato; panorama in [-1, 1]', () => {
  assert.equal(sfxGain(0.5, 0.5), 0.25);
  assert.equal(sfxGain(undefined, undefined), 1);
  assert.equal(sfxGain(1, 99), 2);
  assert.equal(sfxGain(1, -3), 0);
  assert.equal(sfxGain(1, NaN), 1);
  assert.equal(clampPan(-4), -1);
  assert.equal(clampPan(0.3), 0.3);
  assert.equal(clampPan('x'), 0);
});

test('limitatore: ai volumi di default non tocca né la musica né gli effetti; il recupero tolto è quello della specifica', async () => {
  const { LIMITER, limiterMakeupDb, volumeToGain, gainToDb } = await import('../src/audio/gain.js');
  // un brano a −1 dBTP (A2) al volume di default resta sotto la soglia: il limitatore non lo tocca
  assert.ok(-1 + gainToDb(volumeToGain(0.8)) < LIMITER.thresholdDb);
  // l'effetto più forte consegnato (true peak −2,8 dBTP, misure.json) al volume di default, pure
  assert.ok(-2.8 + gainToDb(volumeToGain(0.9)) < LIMITER.thresholdDb);
  assert.ok(Math.abs(limiterMakeupDb() - 1.71) < 1e-9); // −0,6 · (−3) · (1 − 1/20)
  assert.equal(Math.abs(limiterMakeupDb({ thresholdDb: 0, ratio: 20 })), 0);
  assert.ok(LIMITER.thresholdDb < 0 && LIMITER.ratio >= 12);
});
