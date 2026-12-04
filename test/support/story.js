// Aiuti per i test della catena della storia: fixture compilate, copie modificabili, conti di beats.py.

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileInk } from '../../tools/story/compile.mjs';

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const FIXTURES = join(REPO, 'test', 'fixtures', 'story');
export const GOOD = join(FIXTURES, 'buona');

const created = [];
process.on('exit', () => { for (const d of created) rmSync(d, { recursive: true, force: true }); });

/** Cartella temporanea, tolta alla fine del processo di test. */
export function tempDir(prefix = 'storia-') {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  created.push(dir);
  return dir;
}

let goodJson = null;
/** La fixture corretta, compilata una volta sola. */
export function compiledGood() {
  if (goodJson === null) {
    const res = compileInk(join(GOOD, 'prova.ink'));
    if (!res.ok) throw new Error(`La fixture corretta non compila: ${res.problems.join(' · ')}`);
    goodJson = res.json;
  }
  return goodJson;
}

export function goodBeats() {
  return JSON.parse(readFileSync(join(GOOD, 'beats.json'), 'utf8'));
}

/**
 * Copia la fixture corretta in una cartella temporanea e vi applica le modifiche:
 * `edits` = [{ file, find, replace }] (la stringa `find` deve esserci) oppure { file, append }.
 * Restituisce la cartella.
 */
export function variantOfGood(edits) {
  const dir = tempDir();
  cpSync(GOOD, dir, { recursive: true });
  for (const e of edits) {
    const path = join(dir, e.file);
    let text = readFileSync(path, 'utf8');
    if ('append' in e) text += e.append;
    else {
      if (!text.includes(e.find)) throw new Error(`Difetto non applicabile: «${e.find}» non è in ${e.file}`);
      text = text.replace(e.find, e.replace);
    }
    writeFileSync(path, text);
  }
  return dir;
}

export function compileDir(dir, root = 'prova.ink') {
  const res = compileInk(join(dir, root));
  if (!res.ok) throw new Error(`La variante non compila: ${res.problems.join(' · ')}`);
  return res.json;
}

const PY = `
import importlib.util, json, sys
spec = importlib.util.spec_from_file_location("beats", sys.argv[1])
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
if sys.argv[2] == "--costanti":
    print(json.dumps({"n3": m.N3_MAX, "battaglia": m.BATTAGLIA_MAX, "interfaccia": m.INTERFACCIA_MAX, "completo": m.COMPLETO_MAX_S,
                      "ripresa": m.COMPLETO_RIPRESA_MAX_S, "minimo": m.MINIMO_S, "atti": m.ATTI_S, "lettura": m.LETTURA_MAX}))
    sys.exit(0)
a = m.analizza(json.load(open(sys.argv[2], encoding="utf-8")))
def p(v):
    return {"finale": v["finale"], "totale": v["totale"], "lettura": v["lettura"], "atti": v["atti"], "beat": [r["beat"]["id"] for r in v["righe"]]}
print(json.dumps({
    "minimi": [p(v) for v in a["minimi"]], "completi": [p(v) for v in a["completi"]],
    "minimo": a["minimo"]["finale"], "completo": a["completo"]["finale"], "ripresa": a["ripresa"],
    "n3": {k: list(v) for k, v in a["n3"].items()}, "interfaccia": a["interfaccia"], "battaglia": a["battaglia"],
    "parole_varianti": a["parole_varianti"],
}))
`;

function python(args) {
  const run = spawnSync('python3', ['-I', '-c', PY, join(REPO, 'tools', 'gate0', 'beats.py'), ...args], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`beats.py non eseguito: ${run.stderr || run.error?.message}`);
  return JSON.parse(run.stdout);
}

/** I conti di tools/gate0/beats.py (funzione analizza) su un file beats.json. */
export const beatsPyAnalysis = (file) => python([file]);
/** I vincoli scritti in tools/gate0/beats.py. */
export const beatsPyConstants = () => python(['--costanti']);
