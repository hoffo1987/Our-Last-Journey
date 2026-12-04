// Compilazione di un file .ink con il compilatore di inkjs (vendor/inkjs/dist/ink-full.mjs).
// Usata da build.mjs, da check.mjs e dai test: una sola strada dal sorgente al JSON.
//
// Regole:
// - gli INCLUDE si risolvono rispetto alla cartella del file radice e non possono uscirne;
// - errori, avvisi e note d'autore (TODO) del compilatore fermano la compilazione; un avviso passa
//   solo se corrisponde a una voce di tools/story/avvisi_ammessi.json, che ne dà il motivo;
// - il conteggio delle visite resta quello predefinito di inkjs (solo i nodi di cui il copione legge
//   il conteggio): lo stato serializzato resta piccolo. Un contatore letto dentro un giro ripetibile
//   cresce comunque a ogni passaggio: l'esplorazione converge perché explore.mjs lo ferma alla soglia
//   che il copione può distinguere (scanCounts), e solo quando la lettura è una soglia.

import { readFileSync } from 'node:fs';
import { basename, dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Compiler, CompilerOptions } from '../../vendor/inkjs/dist/ink-full.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ALLOWED_WARNINGS_FILE = resolve(HERE, 'avvisi_ammessi.json');

export function loadAllowedWarnings(file = ALLOWED_WARNINGS_FILE) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const list = data.ammessi ?? [];
  for (const a of list) {
    if (typeof a.contiene !== 'string' || !a.contiene || typeof a.motivo !== 'string' || a.motivo.trim().length < 10) {
      throw new Error(`${file}: ogni avviso ammesso vuole «contiene» e un «motivo» scritto per esteso`);
    }
  }
  return list;
}

/**
 * Compila il file radice. Restituisce { ok, json, problems, allowed, files }:
 * `json` è la stringa compilata (null se ci sono problemi), `problems` l'elenco di ciò che ferma la
 * compilazione, `allowed` gli avvisi lasciati passare, `files` i sorgenti letti (radice e INCLUDE).
 */
export function compileInk(rootFile, { allowedWarnings = loadAllowedWarnings() } = {}) {
  const root = resolve(rootFile);
  const base = dirname(root);
  const files = [root];
  const messages = [];
  const fileHandler = {
    ResolveInkFilename: (name) => resolve(base, name),
    LoadInkFileContents: (full) => {
      if (full !== base && !full.startsWith(base + sep)) throw new Error(`INCLUDE fuori dalla cartella della storia: ${full}`);
      if (!files.includes(full)) files.push(full);
      return readFileSync(full, 'utf8');
    },
  };
  let json = null;
  try {
    const source = readFileSync(root, 'utf8');
    const options = new CompilerOptions(basename(root), [], false, (message, type) => messages.push({ type, message: String(message) }), fileHandler);
    const story = new Compiler(source, options).Compile();
    if (story) json = story.ToJson();
  } catch (err) {
    // Il compilatore lancia dopo aver già segnalato gli errori; se non ne ha segnalati, l'eccezione è l'errore.
    if (!messages.some((m) => m.type === 2)) messages.push({ type: 2, message: `ERROR: ${String(err?.message ?? err).split('\n')[0]}` });
  }
  const problems = [];
  const allowed = [];
  for (const m of messages) {
    if (m.type === 1) {
      const hit = allowedWarnings.find((a) => m.message.includes(a.contiene));
      if (hit) { allowed.push({ message: m.message, motivo: hit.motivo }); continue; }
    }
    problems.push(m.message);
  }
  if (!problems.length && json === null) problems.push('ERROR: il compilatore non ha prodotto una storia');
  return {
    ok: problems.length === 0,
    json: problems.length ? null : json,
    problems,
    allowed,
    files: files.map((f) => relative(base, f).split(sep).join('/')).sort(),
  };
}
