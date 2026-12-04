// Compilazione del copione (tools/story/compile.mjs, build.mjs): errori, avvisi, determinismo, manifesto.

import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { compileInk, loadAllowedWarnings } from '../tools/story/compile.mjs';
import { buildStories, compileAll, listRoots } from '../tools/story/build.mjs';
import { REPO, FIXTURES, GOOD, tempDir } from './support/story.js';

const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

test('la fixture corretta compila, con i suoi INCLUDE, senza avvisi', () => {
  const res = compileInk(join(GOOD, 'prova.ink'));
  assert.equal(res.ok, true, res.problems.join(' · '));
  assert.deepEqual(res.files, ['parti/atto1.ink', 'parti/atto2.ink', 'parti/atto3.ink', 'parti/comune.ink', 'prova.ink']);
  assert.equal(JSON.parse(res.json).inkVersion, 21);
  assert.deepEqual(res.allowed, []);
});

test('due compilazioni danno lo stesso JSON, byte per byte', () => {
  assert.equal(compileInk(join(GOOD, 'prova.ink')).json, compileInk(join(GOOD, 'prova.ink')).json);
});

test('un errore di compilazione ferma tutto e dice la riga', () => {
  const res = compileInk(join(FIXTURES, 'errore.ink'));
  assert.equal(res.ok, false);
  assert.equal(res.json, null);
  assert.match(res.problems.join('\n'), /nodo_che_non_esiste/);
});

test('un avviso del compilatore è un errore, salvo eccezione scritta e motivata', () => {
  const strict = compileInk(join(FIXTURES, 'avviso.ink'));
  assert.equal(strict.ok, false);
  assert.match(strict.problems.join('\n'), /WARNING.*loose end/);
  const lenient = compileInk(join(FIXTURES, 'avviso.ink'), {
    allowedWarnings: [{ contiene: 'Apparent loose end', motivo: 'Eccezione usata solo da questo test.' }],
  });
  assert.equal(lenient.ok, true);
  assert.equal(lenient.allowed.length, 1);
  assert.equal(lenient.allowed[0].motivo, 'Eccezione usata solo da questo test.');
});

test('una nota TODO nel copione ferma la compilazione', () => {
  const res = compileInk(join(FIXTURES, 'nota.ink'));
  assert.equal(res.ok, false);
  assert.match(res.problems.join('\n'), /TODO/);
});

test('l\'elenco degli avvisi ammessi vuole un motivo per ogni voce', () => {
  assert.ok(Array.isArray(loadAllowedWarnings()));
  const dir = tempDir();
  const file = join(dir, 'avvisi.json');
  writeFileSync(file, JSON.stringify({ ammessi: [{ contiene: 'loose end', motivo: '' }] }));
  assert.throws(() => loadAllowedWarnings(file), /motivo/);
});

test('un INCLUDE non può uscire dalla cartella della storia', () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'story'));
  writeFileSync(join(dir, 'fuori.ink'), 'Testo fuori.\n');
  writeFileSync(join(dir, 'story', 'radice.ink'), 'INCLUDE ../fuori.ink\n-> END\n');
  const res = compileInk(join(dir, 'story', 'radice.ink'));
  assert.equal(res.ok, false);
  assert.match(res.problems.join('\n'), /fuori dalla cartella/);
});

/** Un albero di prova con la fixture come copione e una copia di manifest.py. */
function projectWithStory() {
  const root = tempDir('storia-build-');
  cpSync(GOOD, join(root, 'story'), { recursive: true, filter: (src) => !src.endsWith('beats.json') });
  mkdirSync(join(root, 'tools', 'assets'), { recursive: true });
  cpSync(join(REPO, 'tools', 'assets', 'manifest.py'), join(root, 'tools', 'assets', 'manifest.py'));
  return root;
}

test('build: scrive il compilato, il frammento di manifesto e la provenienza, poi manifest.py', () => {
  const root = projectWithStory();
  const lines = [];
  assert.equal(buildStories({ root, log: (l) => lines.push(l) }), 0, lines.join('\n'));
  const built = readFileSync(join(root, 'assets', 'story', 'prova.json'), 'utf8');
  assert.equal(built, `${compileInk(join(GOOD, 'prova.ink')).json}\n`);
  const frag = JSON.parse(readFileSync(join(root, 'assets', 'manifest.d', 'story.json'), 'utf8'));
  assert.deepEqual(frag.assets, [{ id: 'storia-prova', type: 'json', url: 'assets/story/prova.json', group: 'prova', license: 'PROPRIO', provenance: 'assets/provenance/story.json#storia-prova' }]);
  const prov = JSON.parse(readFileSync(join(root, 'assets', 'provenance', 'story.json'), 'utf8'));
  assert.equal(prov.voci[0].id, 'storia-prova');
  assert.equal(prov.voci[0].licenza, 'PROPRIO');
  assert.equal(prov.voci[0].files[0].sha256, sha(join(root, 'assets', 'story', 'prova.json')));
  assert.deepEqual(prov.voci[0].files[0].derivato_da, ['story/parti/atto1.ink', 'story/parti/atto2.ink', 'story/parti/atto3.ink', 'story/parti/comune.ink', 'story/prova.ink']);
  // manifest.py ha letto il frammento e calcolato peso e impronta dal file vero.
  const manifest = JSON.parse(readFileSync(join(root, 'assets', 'manifest.json'), 'utf8'));
  const entry = manifest.assets.find((a) => a.id === 'storia-prova');
  assert.equal(entry.sha256, sha(join(root, 'assets', 'story', 'prova.json')));
  assert.equal(entry.bytes, Buffer.byteLength(built));
  // La fonte della provenienza è la radice del copione, non il primo sorgente in ordine alfabetico.
  assert.equal(prov.voci[0].fonte, 'story/prova.ink');
  // Il registro nomina la radice e dice i byte veri del file: il compilato ha lettere accentate,
  // quindi i byte (UTF-8) sono più delle unità della stringa.
  assert.ok(Buffer.byteLength(built) > built.length, 'la fixture deve avere caratteri non ASCII, altrimenti la prova non distingue');
  const row = lines.find((l) => l.includes('→ assets/story/prova.json'));
  assert.equal(row, `story/prova.ink → assets/story/prova.json (${statSync(join(root, 'assets', 'story', 'prova.json')).size} byte, gruppo prova, 5 sorgenti)`);
});

test('build: due esecuzioni danno file identici byte per byte', () => {
  const a = projectWithStory();
  const b = projectWithStory();
  assert.equal(buildStories({ root: a, log: () => {} }), 0);
  assert.equal(buildStories({ root: b, log: () => {} }), 0);
  assert.equal(buildStories({ root: b, log: () => {} }), 0); // anche ripetuta sullo stesso albero
  for (const f of ['assets/story/prova.json', 'assets/manifest.d/story.json', 'assets/provenance/story.json', 'assets/manifest.json']) {
    assert.equal(sha(join(a, f)), sha(join(b, f)), f);
  }
});

test('build: con un errore nel copione non scrive niente', () => {
  const root = projectWithStory();
  cpSync(join(FIXTURES, 'errore.ink'), join(root, 'story', 'errore.ink'));
  const lines = [];
  assert.equal(buildStories({ root, log: (l) => lines.push(l) }), 1);
  assert.match(lines.join('\n'), /errore\.ink/);
  assert.equal(existsSync(join(root, 'assets')), false);
});

test('build: il tag «storia» deve corrispondere al nome del file', () => {
  const root = tempDir('storia-build-');
  mkdirSync(join(root, 'story'));
  cpSync(join(FIXTURES, 'caso.ink'), join(root, 'story', 'altro.ink'));
  const { problems } = compileAll(root);
  assert.match(problems.join('\n'), /non corrisponde al nome del file/);
});

test('build: senza file .ink esce con un messaggio e non tocca niente', () => {
  const root = tempDir('storia-build-');
  mkdirSync(join(root, 'story', 'parti'), { recursive: true });
  writeFileSync(join(root, 'story', 'parti', 'solo_incluso.ink'), 'Testo.\n');
  const lines = [];
  assert.equal(buildStories({ root, log: (l) => lines.push(l) }), 0);
  assert.match(lines.join('\n'), /Nessun file \.ink/);
  assert.deepEqual(readdirSync(root), ['story']);
});

test('nel repository: senza copione la build non tocca il manifesto; con il copione, il compilato è aggiornato', () => {
  const roots = listRoots(join(REPO, 'story'));
  if (!roots.length) {
    const before = sha(join(REPO, 'assets', 'manifest.json'));
    const run = spawnSync(process.execPath, [join(REPO, 'tools', 'story', 'build.mjs')], { cwd: REPO, encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /Nessun file \.ink/);
    assert.equal(sha(join(REPO, 'assets', 'manifest.json')), before);
    assert.equal(existsSync(join(REPO, 'assets', 'manifest.d', 'story.json')), false);
    return;
  }
  const { stories, problems } = compileAll(REPO);
  assert.deepEqual(problems, []);
  for (const s of stories) {
    assert.equal(readFileSync(join(REPO, 'assets', 'story', `${s.name}.json`), 'utf8'), `${s.json}\n`, `assets/story/${s.name}.json non è aggiornato: node tools/story/build.mjs`);
  }
});
