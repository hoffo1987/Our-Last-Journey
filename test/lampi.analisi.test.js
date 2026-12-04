// Analisi dei lampi (tools/lampi/analisi.mjs, TARGET P5): i sette vettori di prova di TARGET §6
// e qualche caso di confine dell'algoritmo.

import test from 'node:test';
import assert from 'node:assert/strict';
import { VETTORI, creaAnalisi, provaVettori } from '../tools/lampi/analisi.mjs';

test('i sette vettori di prova di TARGET danno l’esito atteso', () => {
  assert.equal(VETTORI.length, 7);
  const { ok, righe } = provaVettori({ larghezza: 192, altezza: 144, secondi: 3 });
  for (const r of righe) assert.deepEqual(r.ottenuto, r.atteso, r.nome);
  assert.equal(ok, true);
});

const W = 48; const H = 36;
function serie(colori) {
  const a = creaAnalisi(W, H);
  const buf = new Uint8ClampedArray(W * H * 4);
  for (const c of colori) {
    for (let q = 0; q < buf.length; q += 4) { buf[q] = c[0]; buf[q + 1] = c[1]; buf[q + 2] = c[2]; buf[q + 3] = 255; }
    a.fotogramma(buf);
  }
  return a.esito();
}
const alterna = (a, b, periodo, n) => Array.from({ length: n }, (_, k) => (Math.floor(k / periodo) % 2 ? a : b));

test('otto transizioni in 60 fotogrammi marcano il pixel, sette no', () => {
  // Periodo di 9 fotogrammi: otto transizioni coprono 64 fotogrammi, in 60 ce ne stanno 7.
  assert.equal(serie(alterna([255, 255, 255], [0, 0, 0], 9, 180)).generale.violazione, false);
  // Periodo di 8: otto transizioni in 57 fotogrammi.
  const e = serie(alterna([255, 255, 255], [0, 0, 0], 8, 180));
  assert.equal(e.generale.violazione, true);
  assert.equal(e.generale.coperturaMax, 1);
});

test('una variazione sotto 0,10 di luminanza non è una transizione', () => {
  // sRGB 0 ↔ 85: L = 0 ↔ 0,091.
  assert.equal(serie(alterna([85, 85, 85], [0, 0, 0], 3, 180)).transizioniMaxInUnSecondo, 0);
  // sRGB 0 ↔ 95: L ≈ 0,114.
  assert.equal(serie(alterna([95, 95, 95], [0, 0, 0], 3, 180)).generale.violazione, true);
});

test('la soglia si misura dall’ultimo estremo: una scala a gradini piccoli conta come una transizione sola', () => {
  const su = Array.from({ length: 30 }, (_, k) => { const v = Math.min(255, k * 9); return [v, v, v]; });
  const e = serie([...su, ...su.slice().reverse(), ...su]);
  assert.equal(e.generale.violazione, false);
  assert.ok(e.transizioniMaxInUnSecondo >= 1 && e.transizioniMaxInUnSecondo <= 3);
});

test('lampi rossi: rosso saturo e blu lontano contano, due rossi vicini no', () => {
  const e = serie(alterna([255, 0, 0], [0, 0, 255], 5, 180));
  assert.equal(e.rosso.violazione, true);
  const vicini = serie(alterna([255, 0, 0], [200, 0, 0], 5, 180));
  assert.equal(vicini.rosso.violazione, false);
  // Grigi che lampeggiano: violazione generale ma non rossa.
  const grigi = serie(alterna([255, 255, 255], [0, 0, 0], 5, 180));
  assert.equal(grigi.generale.violazione, true);
  assert.equal(grigi.rosso.violazione, false);
});

test('il fotogramma deve avere la misura dichiarata', () => {
  const a = creaAnalisi(W, H);
  assert.throws(() => a.fotogramma(new Uint8ClampedArray(16)), /attesi/);
});
