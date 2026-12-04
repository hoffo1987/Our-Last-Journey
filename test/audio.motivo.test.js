// Il motivo di tre note è uno solo: partitura, sfiato sintetizzato e regole del motore coincidono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOTIVO, NOTE_MOTIVO, BPM, METRO, TONALITA } from '../src/data/music/motivo.js';
import { RULES } from '../src/data/combat/rules.js';

test('le tre note dello Sfiato (motore) sono le prime tre del leitmotiv', () => {
  assert.deepEqual([...NOTE_MOTIVO], [...RULES.heat.ventNotes]);
  assert.equal(MOTIVO.length, 3);
});

test('altezze coerenti: nome, numero MIDI e frequenza dicono la stessa nota', () => {
  const semitoni = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  for (const n of MOTIVO) {
    const midi = 12 * (Number(n.nome.at(-1)) + 1) + semitoni[n.nome[0]];
    assert.equal(n.midi, midi, n.nome);
    assert.ok(Math.abs(n.hz - 440 * 2 ** ((n.midi - 69) / 12)) < 0.001, n.nome);
    assert.ok(n.durata > 0);
  }
});

test('tonalità e metro di lavoro: Re minore, 3/4, 72 bpm; il motivo sta nella scala', () => {
  assert.equal(TONALITA, 'Re minore');
  assert.deepEqual([...METRO], [3, 4]);
  assert.equal(BPM, 72);
  const scalaReMinore = new Set([2, 4, 5, 7, 9, 10, 0]); // Re Mi Fa Sol La Si♭ Do
  for (const n of MOTIVO) assert.ok(scalaReMinore.has(n.midi % 12), n.nome);
});

test('il file generato e la sua sorgente Python non si sono separati', () => {
  const py = readFileSync(new URL('../tools/audio/motivo.py', import.meta.url), 'utf8');
  for (const n of MOTIVO) assert.ok(py.includes(`("${n.nome}", ${n.midi},`), `${n.nome} in motivo.py`);
});
