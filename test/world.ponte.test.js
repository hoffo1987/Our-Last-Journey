// Dati del Ponte dei Rintocchi (src/data/world/ponte.js): coerenza con il beat sheet e con gli
// incontri, id stabili dei punti d'interazione, posizioni di battaglia dentro la zona camminabile.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREE, area, interazioneVicina, limita, zonaDiBattaglia } from '../src/data/world/index.js';
import { PONTE, altezzaFune } from '../src/data/world/ponte.js';
import { ENCOUNTERS } from '../src/data/combat/encounters.js';

test('il registro dei luoghi conosce il ponte e rifiuta gli altri', () => {
  assert.equal(area('ponte'), PONTE);
  assert.deepEqual(Object.keys(AREE), ['ponte']);
  assert.throws(() => area('luna'), /Luogo sconosciuto/);
});

test('sette campane, e una sola senza batacchio', () => {
  assert.equal(PONTE.campane.length, 7);
  assert.equal(PONTE.campane.filter((c) => c.senzaBatacchio).length, 1);
  assert.equal(new Set(PONTE.campane.map((c) => c.id)).size, 7);
  // La bocca della campana (1,84 m sotto l'anello) passa sopra le teste (il Campanaro è alto 2,1 m).
  for (const c of PONTE.campane) assert.ok(c.y - 1.85 > 2.4);
});

test('i punti d’interazione hanno gli id stabili che la storia usa', () => {
  const ids = PONTE.interazioni.map((p) => p.id);
  assert.deepEqual(ids, ['campana-senza-batacchio', 'brenn', 'parapetto-f2', 'uscita-cattedrale']);
  const muta = PONTE.campane.find((c) => c.senzaBatacchio);
  const punto = PONTE.interazioni[0];
  assert.equal(punto.x, muta.x, 'il punto sta sotto la campana muta');
  // Ordine lungo il cammino, da ovest a est, come nel beat sheet (0:40, 4:50, 4:50, 6:40).
  const xs = PONTE.interazioni.map((p) => p.x);
  assert.deepEqual(xs, [...xs].sort((a, b) => a - b));
  for (const p of PONTE.interazioni) {
    const [x, z] = limita(PONTE, p.x, p.z);
    assert.ok(Math.hypot(x - p.x, z - p.z) < p.raggio, `${p.id} non è raggiungibile camminando`);
  }
});

test('interazioneVicina: sceglie il punto più vicino entro il raggio', () => {
  assert.equal(interazioneVicina(PONTE, -12, -0.6).id, 'campana-senza-batacchio');
  assert.equal(interazioneVicina(PONTE, 0, 0), null);
  assert.equal(interazioneVicina(PONTE, 13.2, -1.5).id, 'parapetto-f2');
});

test('limita: riporta dentro la zona camminabile senza allocare', () => {
  const out = [0, 0];
  assert.equal(limita(PONTE, -99, 9, out), out);
  assert.deepEqual(out, [PONTE.camminabile.x[0], PONTE.camminabile.z[1]]);
  assert.deepEqual(limita(PONTE, 1, 0.5), [1, 0.5]);
});

test('zone di battaglia: eroi a ovest, nemici a est, tutti sul tavolato e senza sovrapporsi', () => {
  for (const id of Object.keys(PONTE.battaglie)) {
    const z = zonaDiBattaglia(PONTE, id);
    assert.equal(z.eroi.length, 3);
    assert.ok(z.nemici.length >= 3);
    for (const [x] of z.eroi) assert.ok(x < z.centro[0]);
    for (const [x] of [...z.nemici, z.grande]) assert.ok(x > z.centro[0]);
    const tutte = [...z.eroi, ...z.nemici];
    for (const [x, zz] of tutte) assert.deepEqual(limita(PONTE, x, zz), [x, zz], `${id}: casella fuori dal tavolato`);
    for (let i = 0; i < tutte.length; i++) for (let j = i + 1; j < tutte.length; j++) {
      assert.ok(Math.hypot(tutte[i][0] - tutte[j][0], tutte[i][1] - tutte[j][1]) >= 1.1, `${id}: caselle ${i} e ${j} troppo vicine`);
    }
  }
  assert.throws(() => zonaDiBattaglia(PONTE, 'E9'), /Zona di battaglia sconosciuta/);
  assert.equal(zonaDiBattaglia(PONTE), PONTE.battaglie.E1);
});

test('gli incontri dell’Atto I trovano posto: caselle bastanti per ogni ondata', () => {
  // Dal Gate 1b (D-23) sul Ponte si combatte solo E1: il parapetto è un'ispezione (I.10).
  for (const id of ['E1']) {
    const z = zonaDiBattaglia(PONTE, id);
    const eroi = new Set(ENCOUNTERS[id].waves.flatMap((w) => w.heroes));
    assert.ok(eroi.size <= z.eroi.length);
    for (const w of ENCOUNTERS[id].waves) assert.ok(w.enemies.length <= z.nemici.length, `${id}: ondata con ${w.enemies.length} nemici`);
  }
});

test('ogni sprite degli incontri dell’Atto I è fra quelli che il luogo carica', () => {
  const servono = new Set(['E1'].flatMap((id) => ENCOUNTERS[id].waves.flatMap((w) => [...w.heroes, ...w.enemies])));
  for (const s of servono) assert.ok(PONTE.sprite.includes(s), `manca lo sprite ${s}`);
  for (const s of PONTE.sprite) JSON.parse(readFileSync(new URL(`../assets/sprites/${s}.json`, import.meta.url), 'utf8'));
});

test('NOVE cade dalla cella del campanile e atterra sul tavolato, nella zona di E1', () => {
  const { caduta, cella } = PONTE.campanile;
  assert.ok(caduta.da[1] >= cella.y, 'parte dalla cella campanaria');
  assert.deepEqual(limita(PONTE, caduta.a[0], caduta.a[1]), caduta.a);
  const z = PONTE.battaglie.E1;
  assert.ok(Math.abs(caduta.a[0] - z.centro[0]) < 5);
});

test('geometria: scatole con misure positive, materiali noti, fune che scende fra le torri', () => {
  for (const s of PONTE.scatole) {
    assert.ok(s.mat in PONTE.materiali, `materiale sconosciuto ${s.mat}`);
    for (const d of s.d) assert.ok(d > 0, `scatola con misura non positiva: ${JSON.stringify(s)}`);
  }
  for (const f of [...PONTE.funi, ...PONTE.guglie]) assert.ok(f.mat in PONTE.materiali);
  assert.ok(altezzaFune(0) > altezzaFune(11) && altezzaFune(22) > altezzaFune(11));
  assert.ok(altezzaFune(11) > 1.25, 'la fune resta sopra il parapetto');
  assert.equal(PONTE.lanterne.length, 8);
});

test('le inquadrature nominate dal contratto ci sono tutte', () => {
  for (const nome of ['titolo', 'esplorazione', 'battaglia', 'primo-piano']) assert.ok(PONTE.camere[nome], nome);
  assert.ok(PONTE.camere.titolo.deriva, 'il titolo ha una deriva lenta');
});
