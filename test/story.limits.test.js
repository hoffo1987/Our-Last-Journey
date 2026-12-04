// Un solo posto per i tetti (tools/story/limiti.json) e per il Lessico (tools/story/lessico.json):
// questi test falliscono se i documenti che li fissano cambiano e i due file non seguono.

import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadLimits, loadLexicon, parseLimit, capitalizedTerms } from '../tools/story/check.mjs';
import { REPO, tempDir, beatsPyConstants } from './support/story.js';

test('ogni tetto di limiti.json compare ancora, alla lettera, nella riga del documento che cita', () => {
  const limits = loadLimits();
  assert.deepEqual(limits.problems, []);
  assert.equal(Object.keys(limits.values).length, Object.keys(limits.source).length);
});

test('limiti.json non contiene numeri propri per i tetti: solo il testo da cui leggerli', () => {
  const data = JSON.parse(readFileSync(join(REPO, 'tools', 'story', 'limiti.json'), 'utf8'));
  for (const [id, def] of Object.entries(data.tetti)) {
    assert.deepEqual(Object.keys(def).sort(), ['file', 'riga', 'testo', 'tipo'], id);
  }
});

test('lettura dei tetti dal testo', () => {
  assert.equal(parseLimit({ testo: 'fra A, B e C): ≤ 1.200', tipo: 'max' }), 1200);
  assert.equal(parseLimit({ testo: 'al massimo 7 l\'una', tipo: 'max' }), 7);
  assert.equal(parseLimit({ testo: 'senza sconfitte ≤ 23:00', tipo: 'tempo_max' }), 1380);
  assert.deepEqual(parseLimit({ testo: '| I 4:30–6:00 ·', tipo: 'banda' }), [270, 360]);
  assert.equal(parseLimit({ testo: '≤ 40 % del percorso', tipo: 'quota_max' }), 0.4);
  assert.throws(() => parseLimit({ testo: 'nessun numero', tipo: 'max' }), /non leggibile/);
});

test('se TARGET cambia un tetto, il disallineamento viene segnalato', () => {
  const root = tempDir();
  mkdirSync(join(root, 'docs', 'gate0'), { recursive: true });
  const target = readFileSync(join(REPO, 'docs', 'gate0', 'TARGET.md'), 'utf8');
  assert.ok(target.includes('fra A e B): ≤ 750'));
  writeFileSync(join(root, 'docs', 'gate0', 'TARGET.md'), target.replace('fra A e B): ≤ 750', 'fra A e B): ≤ 700'));
  cpSync(join(REPO, 'docs', 'gate0', 'NARRATIVA_STRUTTURA.md'), join(root, 'docs', 'gate0', 'NARRATIVA_STRUTTURA.md'));
  const limits = loadLimits({ root });
  assert.equal(limits.problems.length, 1);
  assert.match(limits.problems[0], /N3\.riga1.*non compare più in docs\/gate0\/TARGET\.md/);
});

test('il checker e beats.py applicano gli stessi tetti', () => {
  const L = loadLimits().values;
  const py = beatsPyConstants();
  assert.deepEqual([L['N3.riga1'], L['N3.riga2'], L['N3.riga3']], [py.n3['1'], py.n3['2'], py.n3['3']]);
  assert.equal(L['N3.riga4'], py.interfaccia);
  assert.equal(L['N3.battaglia'], py.battaglia);
  assert.equal(L['T1.completo'], py.completo);
  assert.equal(L['T1.ripresa'], py.ripresa);
  assert.deepEqual(L['T1.minimo'], py.minimo);
  for (const act of [1, 2, 3]) assert.deepEqual(L[`T2.atto${act}`], py.atti[String(act)], `atto ${act}`);
  assert.equal(L['T3.lettura'], py.lettura);
});

test('i venti termini di lessico.json sono quelli della tabella di NARRATIVA §12', () => {
  const lex = loadLexicon();
  const text = readFileSync(join(REPO, lex.data.fonte.file), 'utf8');
  const section = text.slice(text.indexOf(lex.data.fonte.sezione));
  const rows = [...section.slice(0, section.indexOf('\n## ', 10)).matchAll(/^\| (\d+) \| \*\*(.+?)\*\* \|.*\| (.+?) \|$/gm)];
  assert.equal(rows.length, 20);
  assert.deepEqual(lex.data.termini.map((t) => t.termine), rows.map((r) => r[2]));
  // «Dove si impara»: gli stessi beat della tabella.
  for (const [i, r] of rows.entries()) {
    assert.deepEqual(lex.data.termini[i].si_impara, r[3].match(/\b[IV]+\.\d+\b/g), r[2]);
  }
  // I nomi a schermo fissati da D-27 ci sono; i vecchi nomi sono vietati.
  for (const t of ['Frammento', 'Cantario', 'Ordito', 'Fuorigiri', 'Affondo']) assert.ok(lex.formToTerm.has(t), t);
  const banned = lex.data.vietati.map((v) => v.parola);
  for (const w of ['Timeline', 'Overclock', 'Frattura']) assert.ok(banned.includes(w), w);
  for (const v of lex.data.vietati) assert.ok(!lex.allowed.has(v.parola), `${v.parola} è sia vietato sia ammesso`);
});

test('parole con la maiuscola dentro la frase', () => {
  assert.deepEqual(capitalizedTerms('Il Ponte è pieno di Sordine. Tre passi dietro di me.'), ['Ponte', 'Sordine']);
  assert.deepEqual(capitalizedTerms('L\'Ottavo canta appena, e senza Canto la capitale non regge.'), ['Ottavo', 'Canto']);
  assert.deepEqual(capitalizedTerms('«Lo chiamavano NOVE, e basta. Scusa. Non so perché.»'), ['NOVE']);
  // Dopo i puntini la frase può ricominciare: lì la maiuscola non si giudica.
  assert.deepEqual(capitalizedTerms('Aspetta… Non so.'), []);
  assert.deepEqual(capitalizedTerms('Memoria. Per questo porto il Cantario: brucerà lui.'), ['Cantario']);
  assert.deepEqual(capitalizedTerms('Che ore sono? Le nove! Andiamo — Subito.'), []);
});
