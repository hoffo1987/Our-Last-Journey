// snapshot()/restore(): una partita in cui a ogni passo lo stato viene serializzato e ripristinato
// in un runtime nuovo dà lo stesso racconto della partita continua, anche con un comando in attesa
// e con una scelta aperta.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createStoryRuntime } from '../src/story/runtime.js';
import { COMMANDS } from '../src/story/commands.js';
import { Story } from '../vendor/inkjs/dist/ink.mjs';
import { compiledGood } from './support/story.js';

/** Generatore deterministico (LCG), per scegliere a caso ma sempre allo stesso modo. */
function lcg(seed) {
  let s = seed >>> 0;
  return (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 2 ** 32) * n);
  };
}

const fresh = (minutes) => createStoryRuntime({ Story, json: compiledGood(), queries: { nove_minutes: () => minutes } });

/**
 * Gioca fino alla fine scegliendo con `pick`. Con `roundTrip`, prima di ogni chiamata lo stato
 * passa per snapshot() e restore() in un runtime appena creato. Restituisce il racconto: tutto ciò
 * che next() ha restituito, più le decisioni prese.
 */
function play(seed, { roundTrip }) {
  const pick = lcg(seed);
  const minutes = [0, 61, 121][seed % 3];
  let rt = fresh(minutes);
  rt.start();
  const hop = () => {
    if (!roundTrip) return;
    const snap = rt.snapshot();
    const next = fresh(minutes);
    next.restore(snap);
    assert.equal(next.snapshot(), snap, 'restore seguito da snapshot rende lo stesso testo');
    rt = next;
  };
  const story = [];
  for (let guard = 0; guard < 400; guard++) {
    hop();
    const r = rt.next();
    story.push({ lines: r.lines.map((l) => `${l.speaker}|${l.text}|${l.tags.join(',')}`), choices: r.choices.map((c) => `${c.index}|${c.text}|${c.disabled}|${c.inspect}`), waiting: r.waiting, done: r.done, ending: r.ending });
    if (r.done) return { story, ending: r.ending, fragments: rt.fragments(), final: rt.snapshot() };
    if (r.waiting) {
      hop(); // snapshot con il comando in attesa
      assert.deepEqual(rt.pending(), r.waiting);
      const outcomes = COMMANDS[r.waiting.name].outcomes;
      const o = outcomes[pick(outcomes.length)];
      story.push({ resolve: o });
      rt.resolve(o);
      hop(); // snapshot con l'esito dato ma non ancora consumato
    } else if (r.choices.length) {
      hop(); // snapshot con la scelta aperta
      assert.deepEqual(rt.choices().map((c) => c.index), r.choices.map((c) => c.index));
      const enabled = r.choices.filter((c) => !c.disabled);
      const c = enabled[pick(enabled.length)];
      story.push({ choose: c.text });
      rt.choose(c.index);
    }
  }
  throw new Error('la partita di prova non finisce');
}

test('partita continua e partita ripristinata a ogni passo: stesso racconto, 60 semi', () => {
  const endings = new Set();
  let waits = 0;
  let choices = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const a = play(seed, { roundTrip: false });
    const b = play(seed, { roundTrip: true });
    assert.deepEqual(b.story, a.story, `seme ${seed}`);
    assert.equal(b.final, a.final, `seme ${seed}: stato finale`);
    assert.deepEqual(b.fragments, a.fragments);
    endings.add(a.ending);
    waits += a.story.filter((s) => 'resolve' in s).length;
    choices += a.story.filter((s) => 'choose' in s).length;
  }
  // Le partite di prova hanno davvero toccato i tre finali, i comandi in attesa e le scelte.
  assert.deepEqual([...endings].sort(), ['A', 'B', 'C']);
  assert.ok(waits >= 240, `comandi in attesa risolti: ${waits}`);
  assert.ok(choices >= 180, `scelte prese: ${choices}`);
});

test('un comando in attesa sopravvive a snapshot e restore, e si risolve senza altri passi', () => {
  const a = fresh(0);
  a.start();
  a.next(); a.next();
  assert.equal(a.next().waiting.name, 'battle');
  const b = fresh(0);
  b.restore(a.snapshot());
  assert.equal(b.status(), 'waiting');
  assert.deepEqual(b.pending(), { name: 'battle', args: ['E1'], labels: {} });
  b.resolve('vittoria');
  assert.equal(b.next().lines[0].text, 'Una scheggia di prova');
});

test('dopo un ripristino il primo next() riannuncia il comando in attesa, una volta sola', () => {
  const a = fresh(0);
  a.start();
  a.next(); a.next(); a.next();
  const seen = [];
  const b = createStoryRuntime({ Story, json: compiledGood(), emit: (type, p) => seen.push(type === 'story:command' ? p.name : type) });
  b.restore(a.snapshot());
  assert.deepEqual(seen, []); // restore è silenzioso
  assert.equal(b.next().waiting.name, 'battle');
  assert.deepEqual(seen, ['walk', 'battle']);
  b.next();
  assert.deepEqual(seen, ['walk', 'battle']);
});

test('le etichette e l\'esito di un Frammento sopravvivono al ripristino', () => {
  const a = fresh(0);
  a.start();
  a.next(); a.next(); a.next();
  a.resolve('vittoria');
  a.next(); a.next();
  const w = a.next().waiting;
  assert.equal(Object.keys(w.labels).length, 2);
  const b = fresh(0);
  b.restore(a.snapshot());
  assert.deepEqual(b.pending(), w);
  b.resolve('lyra');
  const c = fresh(0);
  c.restore(b.snapshot()); // esito dato, passo non ancora ripetuto
  assert.equal(c.next().lines[0].text, 'Il testo è bruciato.');
  assert.equal(c.fragmentState('F1'), 'lyra');
});

test('una scelta aperta sopravvive al ripristino', () => {
  const a = fresh(0);
  a.start();
  a.next(); a.next(); a.next();
  a.resolve('vittoria');
  a.next(); a.next(); a.next();
  a.resolve('kept');
  a.next();
  const hub = a.next();
  assert.equal(hub.choices.length, 3);
  const b = fresh(0);
  b.restore(a.snapshot());
  assert.equal(b.status(), 'choice');
  assert.deepEqual(b.choices(), hub.choices);
  assert.deepEqual(b.next(), { lines: [], choices: hub.choices, done: false, waiting: null, ending: null });
  assert.equal(b.interact('parapetto'), true);
  assert.equal(b.next().lines[0].text, 'Sul parapetto c\'è un secondo Frammento.');
});
