#!/usr/bin/env node
// Checker del copione (TARGET N1, N3, T1–T3; Lessico D-27). Misura sulla storia compilata, con il
// runtime che il gioco usa, e non sulle dichiarazioni:
//   N1      esplorazione esaustiva (tools/story/explore.mjs): nodi raggiunti, vicoli ciechi, cicli
//           senza uscita, finali; se l'esplorazione supera il limite di stati, o la pila delle
//           chiamate cresce oltre il suo limite (un tunnel che non torna), lo dice, nomina ciò
//           che non converge e fa fallire OGNI controllo che dipende dal grafo (numeri parziali);
//   Tag     ogni forma di ogni riga e di ogni scelta con i tag di docs/gate2/STORIA_CONVENZIONI.md;
//           le categorie verificate sul grafo, riga per riga (una riga con testo condizionale è
//           una riga sola, con tutte le sue forme): una riga obbligatoria non si può evitare, una
//           opzionale sì, il testo di un beat opzionale o di un finale non è imposto a chi non
//           passa di lì;
//   N3      parole per categoria, beat, atto e percorso con le regole di BRIEF_REVISIONE §2
//           (tools/story/words.mjs, la stessa aritmetica di tools/gate0/beats.py), confrontate con
//           le parole dichiarate in beats.json e con i tetti di TARGET (tools/story/limiti.json).
//           Di una riga con testo condizionale un percorso legge una forma sola: righe 1 e 2 con
//           la più lunga che il percorso può mostrare, righe 3 e 4 con tutte; beats.json dichiara
//           la più lunga nel campo del beat e le altre nella voce «F.<beat>» di «varianti»;
//   T1–T3   tempi e quota di lettura ricalcolati con le parole misurate: i tetti con la forma più
//           lunga di ogni riga, le soglie inferiori delle bande con la più corta;
//   Lessico termini a schermo contro tools/story/lessico.json.
//
// Uso: node tools/story/check.mjs [--sorgenti DIR] [--beats FILE] [--rapporto DIR] [--max-stati N]
//   senza opzioni: compila story/*.ink, pretende che assets/story/*.json sia aggiornato, legge
//   docs/gate0/beats.json e scrive docs/gate2/evidence/storia/CHECK.md e check.json.
// Codice d'uscita: 0 se tutto passa, 1 a ogni FAIL, 2 se non c'è un copione da misurare.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileInk } from './compile.mjs';
import { listRoots } from './build.mjs';
import { exploreStory, ASIDE_PREFIX } from './explore.mjs';
import { countWords, analyzeBeats, withMeasuredWords, roundSeconds, mmss } from './words.mjs';
import { CATEGORIES, CATEGORY_FIELD, LINE_TAGS, CHOICE_TAGS, LABEL_KEYS } from '../../src/story/tags.js';
import { FRAGMENT_IDS } from '../../src/story/commands.js';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HERE = dirname(fileURLToPath(import.meta.url));
/** Intero con il punto delle migliaia, all'italiana (1.200), come `num` di beats.py. */
const num = (n) => String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const perc = (q) => `${(q * 100).toFixed(1).replace('.', ',')} %`;
const snippet = (t) => (t.length > 60 ? `${t.slice(0, 57)}…` : t);

// ------------------------------------------------------------------ tetti (limiti.json ↔ TARGET)

const mmssToSeconds = (t) => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };

/** Legge un tetto dal suo frammento di testo. Restituisce il valore, o lancia se il tipo non torna. */
export function parseLimit(def) {
  const t = def.testo;
  if (def.tipo === 'max') {
    const m = [...t.matchAll(/\d{1,3}(?:\.\d{3})+|\d+/g)].pop();
    if (m) return Number(m[0].replaceAll('.', ''));
  } else if (def.tipo === 'tempo_max') {
    const m = [...t.matchAll(/\d+:\d{2}/g)].pop();
    if (m) return mmssToSeconds(m[0]);
  } else if (def.tipo === 'banda') {
    const m = t.match(/(\d+:\d{2})\s*[–-]\s*(\d+:\d{2})/);
    if (m) return [mmssToSeconds(m[1]), mmssToSeconds(m[2])];
  } else if (def.tipo === 'quota_max') {
    const m = t.match(/(\d+(?:,\d+)?)\s*%/);
    if (m) return Number(m[1].replace(',', '.')) / 100;
  }
  throw new Error(`tetto non leggibile dal testo «${t}» (tipo ${def.tipo})`);
}

/** Carica limiti.json e controlla che ogni frammento compaia ancora nel documento che cita. */
export function loadLimits({ file = join(HERE, 'limiti.json'), root = REPO } = {}) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const values = {};
  const problems = [];
  const texts = new Map();
  for (const [id, def] of Object.entries(data.tetti)) {
    try {
      if (!texts.has(def.file)) texts.set(def.file, readFileSync(join(root, def.file), 'utf8').split('\n'));
      const found = texts.get(def.file).some((line) => line.includes(def.riga) && line.includes(def.testo));
      if (!found) problems.push(`${id}: «${def.testo}» non compare più in ${def.file} (riga «${def.riga}»)`);
      values[id] = parseLimit(def);
    } catch (err) {
      problems.push(`${id}: ${err.message}`);
    }
  }
  return { values, problems, tool: data.strumento, source: data.tetti };
}

// ------------------------------------------------------------------ Lessico

export function loadLexicon(file = join(HERE, 'lessico.json')) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const allowed = new Set();
  const formToTerm = new Map();
  for (const t of data.termini) for (const f of t.forme) { allowed.add(f); formToTerm.set(f, t.termine); }
  for (const [k, list] of Object.entries(data.nomi_ammessi)) if (Array.isArray(list)) for (const w of list) allowed.add(w);
  return { data, allowed, formToTerm };
}

const OPENERS = /^[«"“‘(\[—–-]+/u;
const ENDS_SENTENCE = /[.!?…][»"”’)\]]*$/u;

/**
 * Parole con l'iniziale maiuscola che non aprono una frase: i candidati a «termine di gioco».
 * Dopo un'elisione («L'Ottavo») la parola non apre la frase, quindi si controlla sempre.
 */
export function capitalizedTerms(text) {
  const out = [];
  let start = true;
  for (const token of text.split(/\s+/u).filter(Boolean)) {
    const opens = start || OPENERS.test(token);
    const parts = token.replace(OPENERS, '').split(/['’]/u);
    parts.forEach((part, i) => {
      const word = part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      if (!word || !/^\p{Lu}/u.test(word)) return;
      if (i === 0 && opens) return;
      out.push(word);
    });
    start = ENDS_SENTENCE.test(token) || /^[—–-]+$/u.test(token);
  }
  return out;
}

function lexiconProblems(text, lex) {
  const out = [];
  for (const v of lex.data.vietati) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${v.parola.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u');
    if (re.test(text)) out.push(`«${v.parola}» è vietato (${v.fonte}); al suo posto: ${v.al_posto_di}`);
  }
  for (const w of capitalizedTerms(text)) {
    if (!lex.allowed.has(w)) out.push(`«${w}» ha la maiuscola ma non è nel Lessico né fra i nomi ammessi`);
  }
  return out;
}

// ------------------------------------------------------------------ controllo di una storia

/** Prefisso delle voci di «varianti» che dichiarano le forme alternative delle righe di un beat. */
export const FORMS_PREFIX = 'F.';

/** Controlli che non dipendono dall'esplorazione: restano validi anche se è troncata. */
const GRAPH_FREE = new Set(['P.tetti', 'P.intestazione', 'N1.esplorazione', 'N1.turni', 'N1.sequenze']);

/**
 * @param {object} o
 * @param {string} o.json    storia compilata
 * @param {object} o.beats   contenuto di beats.json
 * @param {object} o.limits  risultato di loadLimits()
 * @param {object} o.lexicon risultato di loadLexicon()
 * @param {number} [o.maxStates]  limite di stati (limiti.json, max_stati)
 * @param {number} [o.maxStack]   limite di chiamate aperte in uno stato (limiti.json, max_pila)
 */
export function checkStory({ json, beats, limits, lexicon, maxStates = limits.tool.max_stati, maxStack = limits.tool.max_pila }) {
  const checks = [];
  const warnings = [];
  const add = (id, name, ok, value, bound, details = []) => checks.push({ id, name, ok: Boolean(ok), value: String(value), bound, details });
  const L = limits.values;

  add('P.tetti', 'I tetti di limiti.json compaiono nei documenti che citano', limits.problems.length === 0,
    limits.problems.length ? `${limits.problems.length} disallineati` : `${Object.keys(L).length} tetti`, 'tutti', limits.problems);

  const ex = exploreStory({ json, maxStates, ...(maxStack ? { maxStack } : {}) });
  const info = ex.info;
  add('P.intestazione', 'Tag globali del copione', info.problems.length === 0, info.problems.length ? `${info.problems.length} problemi` : `storia «${info.storia}», atti ${info.atti.join(', ')}, finali ${info.finali.join(', ')}`, 'validi', info.problems);
  const acts = new Set(info.atti);
  const allActs = [1, 2, 3].every((a) => acts.has(a));
  const beatById = new Map(beats.beats.map((b) => [b.id, b]));
  // Le voci «F.<beat>» di «varianti» dichiarano le forme alternative delle righe condizionali di
  // quel beat (STORIA_CONVENZIONI §2): non sono varianti che una riga possa portare nel tag «beat».
  const formsById = new Map((beats.varianti ?? []).filter((v) => String(v.id).startsWith(FORMS_PREFIX)).map((v) => [v.id, v]));
  const variantById = new Map((beats.varianti ?? []).filter((v) => !formsById.has(v.id)).map((v) => [v.id, v]));

  // ---------------- N1
  add('N1.esplorazione', 'Esplorazione esaustiva conclusa', !ex.truncated, `${num(ex.stateCount)} stati, ${num(ex.edgeCount)} transizioni`, `≤ ${num(ex.maxStates)} stati, pila delle chiamate ≤ ${ex.maxStack}`,
    ex.truncated ? [
      `${ex.stateCount >= ex.maxStates ? `L'esplorazione si è fermata al limite di ${num(ex.maxStates)} stati` : `L'esplorazione ha lasciato fuori gli stati con più di ${ex.maxStack} chiamate aperte (max_pila)`}: il grafo NON è stato visto tutto. Ogni controllo che dipende dal grafo è FAIL e i suoi numeri sono parziali.`,
      ...(ex.growth.length
        ? [`Non convergono: ${ex.growth.slice(0, 12).join(' · ')}. Un valore che cresce a ogni passaggio in un giro ripetibile rende ogni stato diverso dal precedente (STORIA_CONVENZIONI §11): un contatore di visite va letto solo come «ci sono stato?» o confrontato con un numero scritto (fra parentesi il modo in cui il copione lo legge adesso), una variabile non deve contare i giri, un tunnel deve tornare.`]
        : ['Fra i valori che il checker sorveglia (contatori di visite che il copione legge, variabili, pila delle chiamate) nessuno cresce senza limite: con ogni probabilità gli stati sono davvero troppi per il limite (troppe variabili indipendenti, STORIA_CONVENZIONI §11).']),
    ] : []);
  const unreached = ex.nodes.filter((n) => !ex.visited.has(n));
  add('N1.nodi', 'Knot, stitch e funzioni raggiunti', !ex.truncated && unreached.length === 0, `${ex.nodes.length - unreached.length} su ${ex.nodes.length}`, '100 %', unreached.map((n) => `mai raggiunto: ${n}`));
  const byCode = (code) => ex.problems.filter((p) => p.code === code);
  const fmt = (p) => `${p.message}${p.trace.length ? ` — percorso: ${p.trace.join(' › ')}` : ''}`;
  add('N1.vicoli', 'Vicoli ciechi', !ex.truncated && byCode('vicolo_cieco').length === 0, byCode('vicolo_cieco').length, '0', byCode('vicolo_cieco').slice(0, 20).map(fmt));
  add('N1.uscita', 'Stati da cui nessun finale è raggiungibile (cicli senza uscita)', !ex.truncated && ex.stuckCount === 0, ex.stuckCount, '0',
    ex.stuck.slice(0, 5).map((t) => `percorso: ${t.join(' › ') || '(inizio)'}`));
  const missingEndings = info.finali.filter((f) => !ex.endings.has(f));
  add('N1.finali', 'Finali dichiarati raggiunti', !ex.truncated && missingEndings.length === 0 && info.finali.length > 0,
    `${info.finali.length - missingEndings.length} su ${info.finali.length}`, 'tutti', missingEndings.map((f) => `finale mai raggiunto: ${f}`));
  add('N1.errori', 'Errori di esecuzione del copione', byCode('errore').length === 0, byCode('errore').length, '0', byCode('errore').slice(0, 20).map(fmt));
  add('N1.turni', 'Il copione non legge l\'indice dei turni (TURNS, TURNS_SINCE)', !ex.scan.turns, ex.scan.turns ? 'usati' : 'non usati', 'vietati',
    ex.scan.turns ? ['Con TURNS o TURNS_SINCE gli stati non convergono e l\'esplorazione non è più esaustiva.'] : []);
  const seqNodes = [...new Set(ex.sequences.map((q) => q.node || '(inizio)'))];
  add('N1.sequenze', 'Nessun testo che cambia da solo a ogni visita ({a|b}, {&…}, {!…})', !ex.scan.sequence && ex.sequences.length === 0,
    ex.scan.sequence || ex.sequences.length ? `${Math.max(ex.sequences.length, 1)} sequenze` : 'nessuna', 'vietate',
    ex.scan.sequence || ex.sequences.length ? [
      ...seqNodes.map((n) => `sequenza in ${n}`),
      'Le forme che nessun percorso arriva a mostrare non sono né contate né lette dal Lessico: se una battuta ha due forme, sono due righe con i loro tag dentro un condizionale (STORIA_CONVENZIONI §2).',
    ] : []);
  if (ex.scan.random) {
    warnings.push('Il copione usa il caso ({~…}, RANDOM). Il seme è fisso: il checker esplora la sola estrazione che il gioco mostrerà; il testo delle alternative mai estratte non è contato.');
  }

  // ---------------- Tag
  const tagProblems = [];
  const where = (l) => `${l.node || '(inizio)'}: «${snippet(l.text)}»`;
  // Le parole si contano riga per riga, dopo aver raccolto le forme di ogni riga (più sotto).
  /** Controlli comuni a righe e scelte sui tag beat e cat. Restituisce true se il testo si può contare. */
  const checkBeatCat = (meta, at) => {
    let ok = true;
    if (typeof meta.beat !== 'string') { tagProblems.push(`${at}: manca il tag «beat»`); ok = false; }
    if (typeof meta.cat !== 'string') { tagProblems.push(`${at}: manca il tag «cat»`); ok = false; }
    else if (!CATEGORIES.includes(meta.cat)) { tagProblems.push(`${at}: categoria sconosciuta «${meta.cat}»`); ok = false; }
    if (!ok) return false;
    if (meta.cat === 'variante') {
      if (!variantById.has(meta.beat)) { tagProblems.push(`${at}: «${meta.beat}» non è una variante di beats.json`); return false; }
      return true;
    }
    const b = beatById.get(meta.beat);
    if (!b) {
      tagProblems.push(`${at}: ${variantById.has(meta.beat) ? `«${meta.beat}» è una variante: la categoria deve essere «variante»` : `il beat «${meta.beat}» non esiste in beats.json`}`);
      return false;
    }
    if (!acts.has(b.atto)) { tagProblems.push(`${at}: il beat ${b.id} è dell'atto ${b.atto}, che il copione non dichiara in «atti»`); return false; }
    if (b.percorso === 'opzionale' && meta.cat === 'obbligatoria') tagProblems.push(`${at}: testo «obbligatoria» in un beat opzionale (${b.id})`);
    return true;
  };

  // Le parole di una forma si contano una volta sola, anche se la stessa forma compare con tag
  // accessori diversi (per esempio una scelta ora accesa, ora «spenta»).
  const counted = new Set();
  const once = (x) => {
    const k = `${x.source}::${x.text}::${x.meta.beat}::${x.meta.cat}`;
    if (counted.has(`${x.kind}::${k}`)) return false;
    counted.add(`${x.kind}::${k}`);
    return true;
  };
  const lengthProblems = [];
  let battleLines = 0;
  for (const l of ex.lines) {
    const at = where(l);
    const m = l.meta;
    for (const k of Object.keys(m)) if (!LINE_TAGS.includes(k)) tagProblems.push(`${at}: tag sconosciuto «${k}»`);
    for (const k of m.duplicates ?? []) tagProblems.push(`${at}: tag ripetuto «${k}»`);
    if (l.label !== null) {
      if (!LABEL_KEYS.includes(l.label)) tagProblems.push(`${at}: etichetta sconosciuta «${l.label}» (ammesse: ${LABEL_KEYS.join(', ')})`);
      if (typeof m.cat === 'string' && m.cat !== 'interfaccia') tagProblems.push(`${at}: un'etichetta è testo d'interfaccia (cat: interfaccia)`);
    } else if (typeof m.chi !== 'string') tagProblems.push(`${at}: manca il tag «chi»`);
    if (typeof m.chi === 'string' && !(m.chi in info.parlanti)) tagProblems.push(`${at}: parlante non dichiarato «${m.chi}»`);
    if ('frammento' in m && !FRAGMENT_IDS.includes(m.frammento)) tagProblems.push(`${at}: Frammento sconosciuto «${m.frammento}»`);
    if ('titolo' in m && !('frammento' in m)) tagProblems.push(`${at}: «titolo» vuole anche «frammento»`);
    if (l.aside && m.cat !== 'battaglia' && typeof m.cat === 'string') tagProblems.push(`${at}: una riga in ${l.aside} è una battuta di battaglia (cat: battaglia)`);
    if (!l.aside && m.cat === 'battaglia') tagProblems.push(`${at}: «battaglia» vale solo nei nodi ${ASIDE_PREFIX}<incontro>, fuori dal flusso principale`);
    const words = countWords(l.text);
    l.words = words;
    l.kind = 'riga';
    l.fresh = once(l);
    l.countable = checkBeatCat(m, at);
    if (!l.fresh) continue;
    if (m.cat === 'battaglia') {
      battleLines++;
      if (words > L['N3.battuta_battaglia']) lengthProblems.push(`${at}: ${words} parole in una battuta di battaglia`);
    } else if (m.cat !== 'interfaccia' && words > L['N3.battuta']) lengthProblems.push(`${at}: ${words} parole in una battuta`);
  }
  for (const c of ex.choices) {
    const at = `${c.node || '(inizio)'}: scelta «${snippet(c.text)}»`;
    for (const k of Object.keys(c.meta)) if (!CHOICE_TAGS.includes(k)) tagProblems.push(`${at}: tag sconosciuto «${k}»`);
    for (const k of c.meta.duplicates ?? []) tagProblems.push(`${at}: tag ripetuto «${k}»`);
    if ('ispezione' in c.meta) {
      if (typeof c.meta.ispezione !== 'string' || !c.meta.ispezione) tagProblems.push(`${at}: «ispezione» vuole l'id dell'oggetto`);
      continue; // il testo di un'ispezione non va a schermo e non si conta
    }
    if (!c.text) tagProblems.push(`${at}: scelta di dialogo senza testo`);
    if (typeof c.meta.cat === 'string' && c.meta.cat !== 'interfaccia' && c.meta.cat !== 'variante') tagProblems.push(`${at}: l'etichetta di una scelta è testo d'interfaccia (cat: interfaccia, oppure variante)`);
    c.words = countWords(c.text);
    c.kind = 'scelta';
    c.fresh = once(c);
    c.countable = checkBeatCat(c.meta, at);
  }
  // Una riga con testo condizionale ha più forme e un solo posto nei conti: stessi beat e cat (§2).
  const groupRows = (items) => {
    const rows = new Map();
    for (const x of items) { if (!rows.has(x.row)) rows.set(x.row, []); rows.get(x.row).push(x); }
    return [...rows.values()];
  };
  const lineRows = groupRows(ex.lines);
  const choiceRows = groupRows(ex.choices.filter((c) => !('ispezione' in c.meta)));
  const atChoice = (c) => `${c.node || '(inizio)'}: scelta «${snippet(c.text)}»`;
  for (const [rows, at] of [[lineRows, where], [choiceRows, atChoice]]) {
    for (const forms of rows) {
      const kinds = new Set(forms.map((f) => `${f.meta.beat} / ${f.meta.cat}`));
      if (kinds.size > 1) tagProblems.push(`${at(forms[0])}: le forme della stessa riga hanno «beat» o «cat» diversi (${[...kinds].join(' · ')}): una riga sta in un solo beat e in una sola categoria`);
    }
  }
  // Se le forme hanno tag diversi (già un FAIL, qui sopra), ogni gruppo di tag fa riga a sé.
  const byTags = (forms) => {
    const groups = new Map();
    for (const f of forms) { const k = `${f.meta.beat}::${f.meta.cat}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); }
    return [...groups.values()];
  };

  // ---------------- parole misurate (STORIA_CONVENZIONI §2, «Quante parole vale una riga»)
  // Di una riga con testo condizionale un percorso legge una forma sola. Quindi:
  //   - `top`   la forma più lunga di ogni riga: è ciò che beats.json dichiara nel campo del beat;
  //   - `extra` le parole delle altre forme, per beat: beats.json le dichiara nella voce «F.<beat>»;
  //   - `all`   tutte le forme: il testo scritto (N3 righe 3 e 4, battute di battaglia);
  //   - `hi[X]` e `lo[X]`: per ogni finale X, la forma più lunga e la più corta fra quelle che un
  //     percorso verso X può mostrare: i tetti si giudicano con `hi`, le soglie inferiori con `lo`.
  // Battute di battaglia e varianti non stanno su un percorso di lettura: valgono per intero.
  const ENDINGS = ['A', 'B', 'C'];
  const blank = () => ({ beats: {}, variants: {} });
  const measured = { top: blank(), all: blank(), extra: {}, hi: Object.fromEntries(ENDINGS.map((e) => [e, blank()])), lo: Object.fromEntries(ENDINGS.map((e) => [e, blank()])) };
  const addWords = (m, beatId, cat, n) => {
    if (cat === 'variante') m.variants[beatId] = (m.variants[beatId] ?? 0) + n;
    else { m.beats[beatId] ??= {}; m.beats[beatId][cat] = (m.beats[beatId][cat] ?? 0) + n; }
  };
  for (const [rows, kind] of [[lineRows, 'lines'], [choiceRows, 'choices']]) {
    // Un finale che il copione non raggiunge (copione parziale) non restringe le forme.
    const toward = Object.fromEntries(ENDINGS.map((e) => [e, ex.endingStates.has(e) ? ex.showableToward(ex.endingStates.get(e), kind) : null]));
    for (const forms of rows.flatMap(byTags)) {
      const usable = forms.filter((f) => f.countable);
      if (!usable.length) continue;
      const { beat, cat } = usable[0].meta;
      const sum = usable.filter((f) => f.fresh).reduce((t, f) => t + f.words, 0);
      const whole = cat === 'variante' || cat === 'battaglia';
      const longest = Math.max(...usable.map((f) => f.words));
      addWords(measured.all, beat, cat, sum);
      addWords(measured.top, beat, cat, whole ? sum : longest);
      if (!whole && sum > longest) measured.extra[beat] = (measured.extra[beat] ?? 0) + sum - longest;
      for (const e of ENDINGS) {
        const seen = toward[e] ? usable.filter((f) => toward[e].has(f.id)) : [];
        const words = (seen.length ? seen : usable).map((f) => f.words);
        addWords(measured.hi[e], beat, cat, whole ? sum : Math.max(...words));
        addWords(measured.lo[e], beat, cat, whole ? sum : Math.min(...words));
      }
    }
  }
  for (const p of byCode('scelte_miste')) tagProblems.push(fmt(p));
  add('TAG.forma', 'Righe e scelte con i tag obbligatori e validi', tagProblems.length === 0, tagProblems.length ? `${tagProblems.length} problemi` : `${ex.lines.length} righe, ${ex.choices.length} scelte`, '0 problemi', tagProblems.slice(0, 60));

  // Categorie verificate sul grafo.
  const catProblems = [];
  if (!ex.truncated && ex.endingStates.size) {
    const reached = [...ex.endingStates.keys()];
    const minimal = reached.filter((e) => e === 'A' || e === 'B');
    const minimalEndings = minimal.length ? minimal : reached;
    /**
     * Il beat decide su quali percorsi le parole si contano (tools/story/words.mjs, `sequence`):
     * un beat opzionale non è nel minimo, un beat «finale:X» è solo nei percorsi verso X. Il testo
     * deve stare dove il beat dice: se è imposto a chi non passa di lì, quelle parole si leggono
     * ma non si contano. Vale per le righe e per il testo delle scelte di dialogo.
     */
    const beatScope = (b, ids, kind, at) => {
      const forcedOn = (list) => list.filter((e) => !ex.avoidable(ids, ex.endingStates.get(e), kind));
      if (b.percorso === 'opzionale') {
        const forced = forcedOn(minimalEndings);
        if (forced.length) catProblems.push(`${at}: sta nel beat opzionale ${b.id}, ma non c'è modo di arrivare al finale ${forced.join(', ')} senza leggerla: sul percorso minimo si legge e non si conta`);
      } else if (b.percorso.startsWith('finale:')) {
        const own = b.percorso.slice(7);
        // Un finale dichiarato e non raggiunto è già un FAIL di N1.finali; qui il caso che N1 non vede.
        if (!info.finali.includes(own)) catProblems.push(`${at}: sta nel beat ${b.id} (${b.percorso}), ma il copione non dichiara il finale ${own}`);
        const forced = forcedOn(reached.filter((e) => e !== own));
        if (forced.length) catProblems.push(`${at}: sta nel beat ${b.id} (${b.percorso}), ma la legge per forza anche chi arriva al finale ${forced.join(', ')}: lì si legge e non si conta`);
      }
    };
    // Si giudica la riga, non la forma: una riga con testo condizionale si evita solo se si
    // evitano tutte le sue forme. Se le forme hanno tag diversi (già un FAIL di TAG.forma), ogni
    // gruppo di tag si giudica con le sue forme.
    const named = (forms, at) => `${at(forms[0])}${forms.length > 1 ? ` (riga con ${forms.length} forme)` : ''}`;
    for (const forms of lineRows.flatMap(byTags)) {
      const l = forms[0];
      if (l.aside) continue;
      const b = beatById.get(l.meta.beat);
      if (!b) continue;
      const ids = forms.map((f) => f.id);
      const at = named(forms, where);
      if (l.meta.cat === 'obbligatoria' || l.meta.cat === 'interfaccia') {
        const targets = b.percorso === 'obbligatorio' ? reached : b.percorso.startsWith('finale:') ? reached.filter((e) => e === b.percorso.slice(7)) : [];
        const escapes = targets.filter((e) => ex.avoidable(ids, ex.endingStates.get(e)));
        if (escapes.length) catProblems.push(`${at}: marcata «${l.meta.cat}» nel beat ${b.id}, ma il finale ${escapes.join(', ')} si raggiunge senza leggerla`);
      } else if (l.meta.cat === 'opzionale' && b.percorso !== 'opzionale') {
        const forced = minimalEndings.filter((e) => !ex.avoidable(ids, ex.endingStates.get(e)));
        if (forced.length) catProblems.push(`${at}: marcata «opzionale», ma non c'è modo di arrivare al finale ${forced.join(', ')} senza leggerla`);
      }
      beatScope(b, ids, 'lines', at);
    }
    for (const forms of choiceRows.flatMap(byTags)) {
      const b = beatById.get(forms[0].meta.beat);
      if (b) beatScope(b, forms.map((f) => f.id), 'choices', named(forms, atChoice));
    }
  }
  add('TAG.categorie', 'Categorie verificate sul grafo (obbligatoria = inevitabile, opzionale = evitabile, testo di un beat opzionale o di un finale solo sui suoi percorsi)', !ex.truncated && catProblems.length === 0,
    ex.truncated ? 'non verificabile' : `${catProblems.length} righe fuori categoria`, '0', catProblems.slice(0, 40));

  // ---------------- N3: beat per beat
  const tol = limits.tool.tolleranza_beat_parole;
  const beatRows = [];
  const beatProblems = [];
  for (const b of beats.beats) {
    if (!acts.has(b.atto)) continue;
    for (const cat of Object.keys(CATEGORY_FIELD)) {
      const declared = b[CATEGORY_FIELD[cat]];
      const got = measured.top.beats[b.id]?.[cat] ?? 0;
      if (!declared && !got) continue;
      beatRows.push({ beat: b.id, atto: b.atto, cat, measured: got, declared, delta: got - declared });
      if (declared > 0 && got === 0) beatProblems.push(`${b.id}: beats.json dichiara ${declared} parole «${cat}», il copione non ne ha`);
      else if (declared === 0 && got > 0) beatProblems.push(`${b.id}: il copione ha ${got} parole «${cat}», beats.json non ne dichiara`);
      else if (Math.abs(got - declared) > tol) beatProblems.push(`${b.id}: ${got} parole «${cat}» nel copione, ${declared} in beats.json (scostamento ${got - declared > 0 ? '+' : ''}${got - declared})`);
    }
  }
  const variantRows = [];
  // Forme alternative delle righe condizionali: la voce «F.<beat>» di «varianti», a tolleranza zero.
  const formRows = [];
  for (const b of beats.beats) {
    const id = `${FORMS_PREFIX}${b.id}`;
    const entry = formsById.get(id);
    if (!acts.has(b.atto)) { if (entry) formRows.push({ id, measured: null, declared: entry.parole, delta: null }); continue; }
    const got = measured.extra[b.id] ?? 0;
    if (!entry && !got) continue;
    const declared = entry?.parole ?? 0;
    formRows.push({ id, measured: got, declared, delta: got - declared });
    if (!entry) beatProblems.push(`${b.id}: le righe con testo condizionale hanno ${got} parole nelle forme alternative (oltre la più lunga di ogni riga, che sta nel campo del beat) e beats.json non le dichiara: aggiungi a «varianti» la voce «${id}» con ${got} parole (STORIA_CONVENZIONI §2)`);
    else if (got !== declared && Math.abs(got - declared) > tol) beatProblems.push(`${id}: ${got} parole nelle forme alternative delle righe di ${b.id}, ${declared} in beats.json (scostamento ${got - declared > 0 ? '+' : ''}${got - declared})`);
    else if (declared > 0 && got === 0) beatProblems.push(`${id}: beats.json dichiara ${declared} parole di forme alternative, le righe di ${b.id} non ne hanno`);
  }
  for (const id of formsById.keys()) {
    if (!beatById.has(id.slice(FORMS_PREFIX.length))) beatProblems.push(`${id}: la voce dichiara le forme alternative di un beat che non esiste in beats.json`);
  }
  for (const v of variantById.values()) {
    const got = measured.top.variants[v.id];
    if (got === undefined && !allActs) { variantRows.push({ id: v.id, measured: null, declared: v.parole, delta: null }); continue; }
    const g = got ?? 0;
    variantRows.push({ id: v.id, measured: g, declared: v.parole, delta: g - v.parole });
    if (v.parole > 0 && g === 0) beatProblems.push(`${v.id}: beats.json dichiara ${v.parole} parole di variante, il copione non ne ha`);
    else if (Math.abs(g - v.parole) > tol) beatProblems.push(`${v.id}: ${g} parole di variante nel copione, ${v.parole} in beats.json (scostamento ${g - v.parole > 0 ? '+' : ''}${g - v.parole})`);
  }
  add('N3.beat', 'Parole misurate uguali a quelle dichiarate in beats.json, beat per beat', beatProblems.length === 0,
    beatProblems.length ? `${beatProblems.length} scostamenti` : `${beatRows.length + formRows.length} voci`, tol ? `scostamento ≤ ${tol}` : 'scostamento 0', beatProblems);

  // ---------------- N3 e tempi: stessi conti di beats.py, con le parole misurate
  // Dove i beat portano tutte le forme, le voci «F.<beat>» valgono zero: sono già nel conto.
  const noForms = Object.fromEntries(beats.beats.filter((x) => acts.has(x.atto)).map((x) => [`${FORMS_PREFIX}${x.id}`, 0]));
  const withWords = (m) => withMeasuredWords(beats, { beats: m.beats, variants: { ...m.variants, ...noForms } }, info.atti);
  const hybrid = withMeasuredWords(beats, { beats: measured.top.beats, variants: { ...measured.top.variants, ...Object.fromEntries(Object.keys(noForms).map((id) => [id, measured.extra[id.slice(FORMS_PREFIX.length)] ?? 0])) } }, info.atti);
  const written = withWords(measured.all);
  const beatsOfEnding = (side) => { const per = Object.fromEntries(ENDINGS.map((e) => [e, withWords(measured[side][e]).beats])); return (e) => per[e]; };
  // `a`: stima prudente per i tetti (la forma più lunga); `low`: per le soglie inferiori (la più corta).
  const a = analyzeBeats(written, { beatsFor: beatsOfEnding('hi') });
  const low = analyzeBeats(written, { beatsFor: beatsOfEnding('lo') });
  const declaredA = analyzeBeats(beats);
  const scope = allActs ? 'tutto misurato sul copione' : `atti ${info.atti.join(', ')} misurati sul copione, il resto dichiarato in beats.json`;
  add('N3.riga1', `N3 riga 1: obbligatorio sul minimo (finale ${a.n3[1].ending})`, a.n3[1].words <= L['N3.riga1'], `${num(a.n3[1].words)} parole`, `≤ ${num(L['N3.riga1'])}`, [scope]);
  add('N3.riga2', `N3 riga 2: letto sul completo (finale ${a.n3[2].ending})`, a.n3[2].words <= L['N3.riga2'], `${num(a.n3[2].words)} parole`, `≤ ${num(L['N3.riga2'])}`, [scope]);
  add('N3.riga3', 'N3 riga 3: totale scritto con tutte le varianti e tutte le forme', a.n3[3].words <= L['N3.riga3'], `${num(a.n3[3].words)} parole`, `≤ ${num(L['N3.riga3'])}`, [scope, `di cui varianti ${num(a.variantWords)}, battute di battaglia ${num(a.battle)}`]);
  add('N3.riga4', 'N3 riga 4: interfaccia bloccante nel copione', a.interface <= L['N3.riga4'], `${num(a.interface)} parole`, `≤ ${num(L['N3.riga4'])}`,
    [scope, 'Il tetto vale per tutta l\'interfaccia: menu e battaglia non stanno nel copione e si misurano al Gate 3.']);
  add('N3.battaglia', 'Battute di battaglia, totale', a.battle <= L['N3.battaglia'], `${num(a.battle)} parole in ${battleLines} battute misurate`, `≤ ${num(L['N3.battaglia'])}`, [scope]);
  add('N3.lunghezza', 'Lunghezza delle battute', lengthProblems.length === 0, lengthProblems.length ? `${lengthProblems.length} troppo lunghe` : 'tutte nei limiti',
    `≤ ${L['N3.battuta']} parole, in battaglia ≤ ${L['N3.battuta_battaglia']}`, lengthProblems.slice(0, 40));

  /** Un tempo che dipende dalla forma letta: «17:02», oppure «17:02–17:05» dalla più corta alla più lunga. */
  const span = (lo, hi) => (mmss(lo) === mmss(hi) ? mmss(hi) : `${mmss(lo)}–${mmss(hi)}`);
  /** Dentro la banda: la soglia inferiore con le forme più corte, il tetto con le più lunghe. */
  const within = (lo, hi, [min, max]) => min <= roundSeconds(lo) && roundSeconds(hi) <= max;
  add('T1.completo', `Percorso completo senza sconfitte (finale ${a.complete.ending})`, roundSeconds(a.complete.total) <= L['T1.completo'], mmss(a.complete.total), `≤ ${mmss(L['T1.completo'])}`, [scope]);
  add('T1.ripresa', 'Percorso completo con un tentativo in più sulla fase più lunga del boss', a.longPhase !== null && roundSeconds(a.retry) <= L['T1.ripresa'], mmss(a.retry), `≤ ${mmss(L['T1.ripresa'])}`, [scope]);
  add('T1.minimo', 'Percorso minimo (finali A e B)', a.minimums.every((v, i) => within(low.minimums[i].total, v.total, L['T1.minimo'])),
    a.minimums.map((v, i) => `${v.ending} ${span(low.minimums[i].total, v.total)}`).join(' · '), `${mmss(L['T1.minimo'][0])}–${mmss(L['T1.minimo'][1])}`, [scope]);
  for (const act of [1, 2, 3]) {
    add(`T2.atto${act}`, `Atto ${['I', 'II', 'III'][act - 1]} sul percorso completo${acts.has(act) ? '' : ' (non coperto dal copione: valori dichiarati)'}`,
      a.completes.every((v, i) => within(low.completes[i].acts[act], v.acts[act], L[`T2.atto${act}`])),
      [...new Set(a.completes.map((v, i) => span(low.completes[i].acts[act], v.acts[act])))].join(' · '), `${mmss(L[`T2.atto${act}`][0])}–${mmss(L[`T2.atto${act}`][1])}`);
  }
  add('T3.lettura', `Lettura sul percorso completo (caso peggiore: finale ${a.readingWorst.ending})`, a.readingWorst.total > 0 && a.readingShare(a.readingWorst) <= L['T3.lettura'],
    `${perc(a.readingShare(a.readingWorst))} (${mmss(a.readingWorst.reading)} su ${mmss(a.readingWorst.total)})`, `≤ ${perc(L['T3.lettura'])}`, [scope]);

  // ---------------- Lessico
  const lexProblems = [];
  const firstSeen = new Map(); // termine → indice del primo beat in cui compare
  const beatOrder = new Map(beats.beats.map((b, i) => [b.id, i]));
  const texts = [...ex.lines.map((l) => ({ text: l.text, at: where(l), beat: l.meta.beat })),
    ...ex.choices.filter((c) => !('ispezione' in c.meta)).map((c) => ({ text: c.text, at: `${c.node}: scelta «${snippet(c.text)}»`, beat: c.meta.beat }))];
  for (const t of texts) {
    for (const p of lexiconProblems(t.text, lexicon)) lexProblems.push(`${t.at}: ${p}`);
    for (const w of t.text.split(/[^\p{L}]+/u)) {
      const term = lexicon.formToTerm.get(w);
      if (!term || !beatOrder.has(t.beat)) continue;
      const i = beatOrder.get(t.beat);
      if (!firstSeen.has(term) || i < firstSeen.get(term)) firstSeen.set(term, i);
    }
  }
  const lexRows = lexicon.data.termini.map((t) => {
    const i = firstSeen.get(t.termine);
    // Se beats.json non ha nessuno dei beat in cui il termine si impara, l'ordine non si può giudicare.
    const learn = t.si_impara.filter((id) => beatOrder.has(id)).map((id) => beatOrder.get(id));
    const early = i !== undefined && learn.length > 0 && i < Math.min(...learn);
    if (early) warnings.push(`Lessico: «${t.termine}» compare in ${beats.beats[i].id}, prima del beat in cui si impara (${t.si_impara.join(', ')}).`);
    return { termine: t.termine, si_impara: t.si_impara, prima_comparsa: i === undefined ? null : beats.beats[i].id, early };
  });
  add('LES.termini', 'Termini a schermo nel Lessico (D-27) e nessun nome vietato', lexProblems.length === 0,
    lexProblems.length ? `${lexProblems.length} problemi` : `${lexRows.filter((r) => r.prima_comparsa).length} dei ${lexRows.length} termini usati`, '0 problemi', lexProblems.slice(0, 60));

  // ---------------- esplorazione troncata: nessun numero misurato sul grafo è un PASS
  if (ex.truncated) {
    for (const c of checks) {
      if (GRAPH_FREE.has(c.id)) continue;
      c.ok = false;
      c.value = `${c.value} — PARZIALE: esplorazione troncata`;
      c.details = [`Misurato su un grafo visto a metà (${num(ex.stateCount)} stati${ex.stateCount >= ex.maxStates ? ` su un limite di ${num(ex.maxStates)}` : `, senza quelli oltre le ${ex.maxStack} chiamate aperte`}): il numero è un minimo, non una misura. Vedi N1.esplorazione.`, ...c.details.filter((d) => d !== scope)];
    }
  }

  // ---------------- riepiloghi per il rapporto
  const perAct = [1, 2, 3].map((act) => {
    const sum = (field) => hybrid.beats.filter((b) => b.atto === act).reduce((s, b) => s + b[field], 0);
    return { atto: act, misurato: acts.has(act), obbligatoria: sum('parole_obbligatorie'), opzionale: sum('parole_opzionali'), interfaccia: sum('parole_interfaccia_bloccante'), battaglia: sum('parole_battaglia') };
  });
  // `parole` e `tempo` con la forma più lunga di ogni riga condizionale, `parole_minime` con la più corta.
  const paths = [...a.minimums.map((v, i) => ({ percorso: 'minimo', finale: v.ending, parole: a.perEnding.minimum[v.ending], parole_minime: low.perEnding.minimum[v.ending], dichiarate: declaredA.perEnding.minimum[v.ending], tempo: span(low.minimums[i].total, v.total), lettura: perc(a.readingShare(v)) })),
    ...a.completes.map((v, i) => ({ percorso: 'completo', finale: v.ending, parole: a.perEnding.complete[v.ending], parole_minime: low.perEnding.complete[v.ending], dichiarate: declaredA.perEnding.complete[v.ending], tempo: span(low.completes[i].total, v.total), lettura: perc(a.readingShare(v)) }))];

  return {
    ok: checks.every((c) => c.ok),
    storia: info.storia,
    atti: info.atti,
    finali: info.finali,
    copertura: ex.truncated ? `PARZIALE (esplorazione troncata) — ${scope}` : scope,
    esplorazione: { stati: ex.stateCount, transizioni: ex.edgeCount, limite: ex.maxStates, troncata: ex.truncated, finali: Object.fromEntries(ex.endings), nodi: ex.nodes.length, nodi_raggiunti: ex.nodes.length - unreached.length, righe: ex.lines.length, scelte: ex.choices.length },
    checks,
    warnings,
    beat: beatRows,
    varianti: [...variantRows, ...formRows],
    atti_parole: perAct,
    percorsi: paths,
    lessico: lexRows,
    tetti: Object.fromEntries(Object.entries(limits.source).map(([id, d]) => [id, { valore: L[id], fonte: `${d.file} · ${d.riga}`, testo: d.testo }])),
  };
}

// ------------------------------------------------------------------ rapporto

export function renderReport(results, { sources, beatsFile }) {
  const out = [];
  const ok = results.length > 0 && results.every((r) => r.ok);
  out.push('# Checker del copione — rapporto', '');
  out.push(`> Generato da \`tools/story/check.mjs\`. Sorgenti: \`${sources}\` · beat sheet: \`${beatsFile}\`.`);
  out.push('> Le parole si contano sul testo che il runtime produce esplorando la storia compilata; i tetti vengono da `tools/story/limiti.json`, che li legge da TARGET.md.', '');
  out.push(`**Esito: ${ok ? 'PASS' : 'FAIL'}**`, '');
  for (const r of results) {
    out.push(`## Storia «${r.storia}»`, '');
    out.push(`- Copertura: ${r.copertura}.`);
    const e = r.esplorazione;
    out.push(`- Esplorazione: ${num(e.stati)} stati e ${num(e.transizioni)} transizioni (limite ${num(e.limite)})${e.troncata ? ' — **TRONCATA**' : ', conclusa'}; ${e.nodi_raggiunti} nodi su ${e.nodi}; ${e.righe} righe e ${e.scelte} scelte distinte.`);
    out.push(`- Stati finali per finale: ${Object.entries(e.finali).map(([k, v]) => `${k} ${num(v)}`).join(' · ') || 'nessuno'}.`, '');
    out.push('### Controlli', '', '| Esito | Controllo | Valore | Vincolo |', '|---|---|---|---|');
    for (const c of r.checks) out.push(`| ${c.ok ? 'PASS' : '**FAIL**'} | ${c.id} · ${c.name} | ${c.value} | ${c.bound} |`);
    out.push('');
    const failed = r.checks.filter((c) => !c.ok && c.details.length);
    if (failed.length) {
      out.push('### Dettaglio dei FAIL', '');
      for (const c of failed) {
        out.push(`**${c.id}**`, '');
        for (const d of c.details) out.push(`- ${d}`);
        out.push('');
      }
    }
    if (r.warnings.length) {
      out.push('### Avvisi (non bloccanti)', '');
      for (const w of r.warnings) out.push(`- ${w}`);
      out.push('');
    }
    out.push('### Parole per beat: misurate e dichiarate', '', '| Beat | Categoria | Misurate | Dichiarate | Scostamento |', '|---|---|---:|---:|---:|');
    for (const b of r.beat) out.push(`| ${b.beat} | ${b.cat} | ${b.measured} | ${b.declared} | ${b.delta === 0 ? '0' : (b.delta > 0 ? `+${b.delta}` : b.delta)} |`);
    for (const v of r.varianti) out.push(`| ${v.id} | ${v.id.startsWith(FORMS_PREFIX) ? 'forme alternative' : 'variante'} | ${v.measured ?? '—'} | ${v.declared} | ${v.delta === null ? 'non coperta' : (v.delta > 0 ? `+${v.delta}` : v.delta)} |`);
    out.push('', '### Parole per atto', '', '| Atto | Fonte | Obbligatorie | Opzionali | Interfaccia bloccante | Battaglia |', '|---|---|---:|---:|---:|---:|');
    for (const p of r.atti_parole) out.push(`| ${['I', 'II', 'III'][p.atto - 1]} | ${p.misurato ? 'copione' : 'beats.json'} | ${p.obbligatoria} | ${p.opzionale} | ${p.interfaccia} | ${p.battaglia} |`);
    out.push('', '### Parole lette e tempi per percorso e finale', '', '| Percorso | Finale | Parole lette | Dichiarate in beats.json | Tempo | Quota di lettura |', '|---|---|---:|---:|---:|---:|');
    for (const p of r.percorsi) out.push(`| ${p.percorso} | ${p.finale} | ${p.parole_minime === p.parole ? num(p.parole) : `${num(p.parole_minime)}–${num(p.parole)}`} | ${num(p.dichiarate)} | ${p.tempo} | ${p.lettura} |`);
    out.push('', '### Lessico: prima comparsa dei termini', '', '| Termine | Si impara in | Prima comparsa nel copione |', '|---|---|---|');
    for (const t of r.lessico) out.push(`| ${t.termine} | ${t.si_impara.join(', ')} | ${t.prima_comparsa ?? '—'}${t.early ? ' (prima del previsto)' : ''} |`);
    out.push('');
  }
  return `${out.join('\n')}\n`;
}

// ------------------------------------------------------------------ riga di comando

function parseArgs(argv) {
  const o = { sources: null, beats: null, report: null, maxStates: null };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i + 1];
    if (argv[i] === '--sorgenti') { o.sources = v; i++; }
    else if (argv[i] === '--beats') { o.beats = v; i++; }
    else if (argv[i] === '--rapporto') { o.report = v; i++; }
    else if (argv[i] === '--max-stati') { o.maxStates = Number(v); i++; }
    else throw new Error(`opzione sconosciuta: ${argv[i]}`);
  }
  return o;
}

export function main(argv, log = console.log) {
  let o;
  try { o = parseArgs(argv); } catch (err) { log(err.message); return 1; }
  const own = o.sources === null; // il copione del gioco: si pretende anche il compilato aggiornato
  const sourceDir = resolve(own ? join(REPO, 'story') : o.sources);
  const beatsFile = resolve(o.beats ?? join(REPO, 'docs', 'gate0', 'beats.json'));
  const reportDir = resolve(o.report ?? join(REPO, 'docs', 'gate2', 'evidence', 'storia'));
  const roots = listRoots(sourceDir);
  if (!roots.length) {
    log(`Nessun file .ink in ${relative(REPO, sourceDir) || sourceDir}: non c'è un copione da misurare. Nessun rapporto scritto.`);
    return 2;
  }
  const beats = JSON.parse(readFileSync(beatsFile, 'utf8'));
  const limits = loadLimits();
  const lexicon = loadLexicon();
  const results = [];
  let failed = false;
  for (const file of roots) {
    const res = compileInk(join(sourceDir, file));
    if (!res.ok) {
      for (const p of res.problems) log(`${file}: ${p}`);
      failed = true;
      continue;
    }
    if (own) {
      const built = join(REPO, 'assets', 'story', `${file.slice(0, -4)}.json`);
      if (!existsSync(built) || readFileSync(built, 'utf8') !== `${res.json}\n`) {
        log(`${file}: assets/story/${file.slice(0, -4)}.json manca o non è aggiornato. Esegui node tools/story/build.mjs.`);
        failed = true;
        continue;
      }
    }
    results.push(checkStory({ json: res.json, beats, limits, lexicon, ...(o.maxStates ? { maxStates: o.maxStates } : {}) }));
  }
  if (results.length) {
    mkdirSync(reportDir, { recursive: true });
    const rel = (p) => relative(REPO, p).split('\\').join('/') || '.';
    writeFileSync(join(reportDir, 'CHECK.md'), renderReport(results, { sources: rel(sourceDir), beatsFile: rel(beatsFile) }));
    writeFileSync(join(reportDir, 'check.json'), `${JSON.stringify({ sorgenti: rel(sourceDir), beats: rel(beatsFile), ok: !failed && results.every((r) => r.ok), storie: results }, null, 2)}\n`);
    for (const r of results) {
      for (const c of r.checks) log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.id}  ${c.name}: ${c.value} (${c.bound})`);
      for (const c of r.checks.filter((x) => !x.ok)) for (const d of c.details.slice(0, 8)) log(`      ${c.id}: ${d}`);
      for (const w of r.warnings) log(`AVVISO  ${w}`);
    }
    log(`\nRapporto: ${rel(join(reportDir, 'CHECK.md'))} · ${rel(join(reportDir, 'check.json'))}`);
  }
  const ok = !failed && results.every((r) => r.ok);
  log(`Esito: ${ok ? 'PASS' : 'FAIL'}`);
  return ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
