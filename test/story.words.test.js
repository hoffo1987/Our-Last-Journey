// Conteggio delle parole e modello dei tempi (tools/story/words.mjs): calibrazione sui campioni di
// NARRATIVA e confronto con tools/gate0/beats.py sugli stessi dati.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { countWords, analyzeBeats, withMeasuredWords, roundSeconds, mmss } from '../tools/story/words.mjs';
import { checkStory, loadLimits, loadLexicon } from '../tools/story/check.mjs';
import { REPO, GOOD, compiledGood, goodBeats, tempDir, beatsPyAnalysis } from './support/story.js';

test('una parola è una sequenza fra spazi con almeno una lettera o una cifra', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('L\'Ottavo canta appena.'), 3);
  assert.equal(countWords('«Ne… NOVE. Scusa.»'), 3);
  assert.equal(countWords('— Va bene —'), 2);
  assert.equal(countWords('Diciannove passi, 19 in tutto: è così.'), 7);
});

test('il conto dà i numeri che NARRATIVA dichiara per i suoi campioni', () => {
  // I.02, 42 parole (NARRATIVA §8.2).
  const premessa = [
    'Devo essere alla Guglia entro stanotte. L\'Ottavo canta appena, e senza Canto la capitale non regge.',
    'Il rito che cosa vuole?',
    'Memoria. Per questo porto il Cantario: brucerà lui, non noi.',
    'Il Ponte è pieno di Sordine. Tre passi dietro di me.',
  ];
  assert.equal(premessa.reduce((s, l) => s + countWords(l), 0), 42);
  // Avviso del finale A: 39 parole di testo più i pulsanti, 43 (PERSISTENZA §4).
  const avviso = 'Questa scelta cancella dal salvataggio i testi del Cantario di questa partita. Restano i titoli, le impostazioni e il Lessico. In una nuova partita i Frammenti si ritrovano leggibili. Il browser può cancellare i dati anche per conto suo.';
  assert.equal(countWords(avviso), 39);
  assert.equal(countWords(avviso) + countWords('Continua') + countWords('Torna alla scelta'), 43);
  // Etichette di F1: 30 parole d'interfaccia (NARRATIVA §8.2, I.07).
  const etichette = ['Incastona: il testo brucia. Ti rimette in forze ora. La forza in più vale dal prossimo scontro.',
    'Custodisci: resta nel Cantario. Quando la vista si oscura, terrai leggibile una casella.'];
  assert.equal(etichette.reduce((s, l) => s + countWords(l), 0), 30);
});

test('arrotondamento e formato dei tempi come in beats.py', () => {
  assert.equal(roundSeconds(59.5), 60);
  assert.equal(roundSeconds(59.49), 59);
  assert.equal(mmss(1379.6), '23:00');
  assert.equal(mmss(65), '1:05');
});

/** Confronta analyzeBeats con analizza() di beats.py sullo stesso file. */
function sameAsPython(file, data) {
  const py = beatsPyAnalysis(file);
  const js = analyzeBeats(data);
  const close = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} (JS) contro ${b} (beats.py)`);
  const samePath = (j, p, what) => {
    assert.equal(j.ending, p.finale, what);
    assert.deepEqual(j.rows.map((r) => r.beat.id), p.beat, `${what}: sequenza dei beat`);
    close(j.total, p.totale, `${what}: totale`);
    close(j.reading, p.lettura, `${what}: lettura`);
    for (const act of [1, 2, 3]) close(j.acts[act], p.atti[act], `${what}: atto ${act}`);
  };
  js.minimums.forEach((v, i) => samePath(v, py.minimi[i], `minimo ${v.ending}`));
  js.completes.forEach((v, i) => samePath(v, py.completi[i], `completo ${v.ending}`));
  assert.equal(js.minimum.ending, py.minimo);
  assert.equal(js.complete.ending, py.completo);
  close(js.retry, py.ripresa, 'tentativo in più');
  for (const row of [1, 2, 3]) assert.deepEqual([js.n3[row].words, js.n3[row].ending], py.n3[row], `N3 riga ${row}`);
  assert.equal(js.interface, py.interfaccia);
  assert.equal(js.battle, py.battaglia);
  assert.equal(js.variantWords, py.parole_varianti);
  return { js, py };
}

test('stessi conti di beats.py sul beat sheet vero (docs/gate0/beats.json)', () => {
  const file = join(REPO, 'docs', 'gate0', 'beats.json');
  const { js } = sameAsPython(file, JSON.parse(readFileSync(file, 'utf8')));
  assert.ok(js.n3[3].words > js.n3[2].words && js.n3[2].words > js.n3[1].words);
});

test('stessi conti di beats.py sul beat sheet di prova e su una sua variante con parità fra i finali', () => {
  sameAsPython(join(GOOD, 'beats.json'), goodBeats());
  // Parità: A e B con le stesse parole e gli stessi tempi; vince il primo nell'ordine A, B, C.
  const tied = goodBeats();
  for (const b of tied.beats) {
    if (b.percorso.startsWith('finale:')) Object.assign(b, { parole_obbligatorie: 7, parole_interfaccia_bloccante: 0 });
  }
  const file = join(tempDir(), 'beats.json');
  writeFileSync(file, JSON.stringify(tied));
  const { js } = sameAsPython(file, tied);
  assert.equal(js.n3[1].ending, 'A');
  assert.equal(js.n3[2].ending, 'A');
});

test('le parole che il checker misura sul copione, date a beats.py, danno le stesse righe di N3', () => {
  // Il beat sheet dichiara numeri sbagliati apposta: conta solo ciò che il checker misura.
  const wrong = goodBeats();
  for (const b of wrong.beats) { b.parole_obbligatorie += 5; b.parole_opzionali += 3; b.parole_battaglia += 2; }
  for (const v of wrong.varianti) v.parole += 4;
  const report = checkStory({ json: compiledGood(), beats: wrong, limits: loadLimits(), lexicon: loadLexicon() });
  assert.equal(report.checks.find((c) => c.id === 'N3.beat').ok, false);
  // Si ricostruisce il beat sheet con le parole misurate, come fa il checker, e lo si dà a beats.py.
  const measured = { beats: {}, variants: {} };
  for (const row of report.beat) { measured.beats[row.beat] ??= {}; measured.beats[row.beat][row.cat] = row.measured; }
  for (const v of report.varianti) measured.variants[v.id] = v.measured;
  const rebuilt = withMeasuredWords(wrong, measured, [1, 2, 3]);
  const file = join(tempDir(), 'beats.json');
  writeFileSync(file, JSON.stringify(rebuilt));
  const { py } = sameAsPython(file, rebuilt);
  const value = (id) => Number(report.checks.find((c) => c.id === id).value.match(/^[\d.]+/)[0].replaceAll('.', ''));
  assert.equal(value('N3.riga1'), py.n3[1][0]);
  assert.equal(value('N3.riga2'), py.n3[2][0]);
  assert.equal(value('N3.riga3'), py.n3[3][0]);
  assert.equal(value('N3.battaglia'), py.battaglia);
  // E sono i numeri del beat sheet corretto, non di quello sbagliato.
  const right = analyzeBeats(goodBeats());
  assert.deepEqual([py.n3[1][0], py.n3[2][0], py.n3[3][0]], [right.n3[1].words, right.n3[2].words, right.n3[3].words]);
});
