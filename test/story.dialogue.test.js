// Le parti pure della finestra di dialogo (src/ui/dialogue.js). Il comportamento nel browser
// (tastiera, mouse, aria-live, meno movimento) è provato da e2e/dialogue.mjs.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXT_SPEEDS, LABELS, visibleChars, spokenLine } from '../src/ui/dialogue.js';

test('le velocità sono quelle dell\'impostazione textSpeed', () => {
  assert.deepEqual(Object.keys(TEXT_SPEEDS), ['lenta', 'normale', 'istantanea']);
  // Gli stessi tre valori che il salvataggio accetta e che la finestra delle impostazioni offre.
  const save = readFileSync(new URL('../src/core/save.js', import.meta.url), 'utf8');
  const dialogs = readFileSync(new URL('../src/ui/dialogs.js', import.meta.url), 'utf8');
  for (const k of Object.keys(TEXT_SPEEDS)) {
    assert.ok(save.includes(`'${k}'`), `save.js: ${k}`);
    assert.ok(dialogs.includes(`'${k}'`), `dialogs.js: ${k}`);
  }
  assert.ok(TEXT_SPEEDS.lenta < TEXT_SPEEDS.normale && TEXT_SPEEDS.istantanea === Infinity);
});

test('caratteri visibili nel tempo', () => {
  assert.equal(visibleChars(40, 0, 'normale'), 0);
  assert.equal(visibleChars(40, 500, 'normale'), 24);
  assert.equal(visibleChars(40, 500, 'lenta'), 12);
  assert.equal(visibleChars(40, 5000, 'lenta'), 40); // mai oltre la battuta
  assert.equal(visibleChars(40, 0, 'istantanea'), 40);
  assert.equal(visibleChars(40, -10, 'normale'), 0);
  assert.equal(visibleChars(40, 500, 'sconosciuta'), 24); // valore ignoto: come «normale»
});

test('testo per i lettori di schermo', () => {
  assert.equal(spokenLine({ speaker: 'Lyra', text: 'Si sale.' }), 'Lyra: Si sale.');
  assert.equal(spokenLine({ speaker: '', text: 'Si sale.' }), 'Si sale.');
});

test('l\'interfaccia non contiene testo di gioco: solo le etichette di sistema', () => {
  assert.deepEqual(LABELS, { region: 'Dialogo', next: 'Avanti', choices: 'Scelte', unavailable: 'non disponibile' });
  // Ogni stringa con l'iniziale maiuscola nel sorgente è un'etichetta di LABELS o il codice di un tasto.
  const src = readFileSync(new URL('../src/ui/dialogue.js', import.meta.url), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
  const literals = [...code.matchAll(/'([A-ZÀ-Ú][a-zà-ú][^'\n]*)'/g)].map((m) => m[1]);
  const keyCodes = ['Enter', 'NumpadEnter', 'Space'];
  assert.deepEqual(literals.filter((l) => !Object.values(LABELS).includes(l) && !keyCodes.includes(l)), []);
  assert.ok(literals.includes('Avanti'));
});
