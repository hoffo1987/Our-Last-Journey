#!/usr/bin/env node
// Compila story/*.ink in assets/story/<nome>.json e aggiorna il manifesto degli asset.
// Uso: node tools/story/build.mjs
//
// - Ogni file .ink direttamente in story/ è una radice; i file inclusi stanno in sottocartelle.
// - Errori, avvisi non ammessi e note TODO del compilatore fermano tutto: non si scrive niente.
// - Scrive il frammento assets/manifest.d/story.json e la provenienza assets/provenance/story.json,
//   poi esegue python3 -I tools/assets/manifest.py (che calcola peso e sha256 dai file veri).
// - Deterministico: niente date né percorsi assoluti nei file scritti; due build sono identiche.
// - Senza file .ink in story/ esce con un messaggio, senza toccare né il manifesto né gli asset.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Story } from '../../vendor/inkjs/dist/ink.mjs';
import { compileInk } from './compile.mjs';
import { parseGlobalTags } from '../../src/story/tags.js';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

export function listRoots(storyDir) {
  if (!existsSync(storyDir)) return [];
  return readdirSync(storyDir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ink'))
    .map((e) => e.name)
    .sort();
}

/** Compila tutte le radici senza scrivere. Restituisce { stories, problems }. */
export function compileAll(root) {
  const storyDir = join(root, 'story');
  const stories = [];
  const problems = [];
  for (const file of listRoots(storyDir)) {
    const name = file.slice(0, -'.ink'.length);
    const res = compileInk(join(storyDir, file));
    for (const p of res.problems) problems.push(`story/${file}: ${p}`);
    if (!res.ok) continue;
    const info = parseGlobalTags(new Story(res.json).globalTags ?? []);
    for (const p of info.problems) problems.push(`story/${file}: ${p}`);
    if (info.storia !== null && info.storia !== name) problems.push(`story/${file}: il tag «storia: ${info.storia}» non corrisponde al nome del file`);
    if (!/^[a-z][a-z0-9_-]*$/.test(name)) problems.push(`story/${file}: il nome del file deve essere minuscolo, senza spazi`);
    // `root` è la radice del copione; `files` tutti i sorgenti letti (radice e INCLUDE), in ordine alfabetico.
    stories.push({ name, json: res.json, group: info.gruppo, root: `story/${file}`, files: res.files.map((f) => `story/${f}`), allowed: res.allowed });
  }
  return { stories, problems };
}

/**
 * Compila e scrive. `log` riceve le righe del rapporto. Restituisce il codice d'uscita.
 * `runManifest` falso salta manifest.py (serve ai test che lavorano su un albero di prova senza Python).
 */
export function buildStories({ root = REPO, runManifest = true, log = console.log } = {}) {
  const roots = listRoots(join(root, 'story'));
  if (!roots.length) {
    log('Nessun file .ink in story/: niente da compilare. Manifesto e asset non sono stati toccati.');
    return 0;
  }
  const { stories, problems } = compileAll(root);
  if (problems.length) {
    for (const p of problems) log(p);
    log(`\nCompilazione fallita: ${problems.length} problemi. Niente è stato scritto.`);
    return 1;
  }
  const outDir = join(root, 'assets', 'story');
  mkdirSync(outDir, { recursive: true });
  mkdirSync(join(root, 'assets', 'manifest.d'), { recursive: true });
  mkdirSync(join(root, 'assets', 'provenance'), { recursive: true });
  // I JSON di radici che non esistono più si tolgono: la cartella è tutta di questo strumento.
  const wanted = new Set(stories.map((s) => `${s.name}.json`));
  for (const f of readdirSync(outDir)) if (f.endsWith('.json') && !wanted.has(f)) rmSync(join(outDir, f));

  const assets = [];
  const voci = [];
  for (const s of stories) {
    const url = `assets/story/${s.name}.json`;
    const data = `${s.json}\n`;
    writeFileSync(join(root, url), data);
    const id = `storia-${s.name}`;
    assets.push({ id, type: 'json', url, group: s.group, license: 'PROPRIO', provenance: `assets/provenance/story.json#${id}` });
    voci.push({
      id,
      opera: `Copione «${s.name}» (testo e struttura della storia)`,
      autori: 'Solaris Fracta',
      licenza: 'PROPRIO',
      fonte: s.root,
      note: 'Compilato da tools/story/build.mjs con il compilatore di inkjs (vendor/inkjs). Nessun materiale esterno.',
      files: [{ path: url, sha256: sha256(data), derivato_da: s.files }],
    });
    for (const a of s.allowed) log(`${s.root}: avviso ammesso (${a.motivo}): ${a.message}`);
    // I byte del file scritto (UTF-8), non le unità UTF-16 della stringa: con le lettere accentate non coincidono.
    log(`${s.root} → ${url} (${Buffer.byteLength(data)} byte, gruppo ${s.group}, ${s.files.length} sorgenti)`);
  }
  writeFileSync(join(root, 'assets', 'manifest.d', 'story.json'), `${JSON.stringify({ assets }, null, 2)}\n`);
  writeFileSync(join(root, 'assets', 'provenance', 'story.json'), `${JSON.stringify({ voci }, null, 1)}\n`);

  if (!runManifest) return 0;
  const run = spawnSync('python3', ['-I', join(root, 'tools', 'assets', 'manifest.py')], { cwd: root, encoding: 'utf8' });
  if (run.stdout) log(run.stdout.trimEnd());
  if (run.status !== 0) {
    log(run.stderr?.trimEnd() || `manifest.py non è partito: ${run.error?.message ?? 'errore sconosciuto'}`);
    log('\nIl manifesto non è stato aggiornato.');
    return 1;
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(buildStories());
}
