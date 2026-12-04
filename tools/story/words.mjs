// Conteggio delle parole e modello dei tempi, con le regole di BRIEF_REVISIONE §2.
// Le funzioni sui beat sono la traduzione di tools/gate0/beats.py (sequenza, parole_lette,
// durata_beat, percorso, scegli, analizza): stesse definizioni, stessi nomi dei campi di beats.json.
// test/story.words.test.js confronta i due conti sugli stessi dati.

/**
 * Parole di un testo: le sequenze separate da spazi che contengono almeno una lettera o una cifra.
 * Una parola con l'apostrofo vale uno («L'Ottavo»), un trattino o una virgoletta da soli zero.
 * È il conto che dà i numeri dichiarati in NARRATIVA §8.2 e §3 (42 parole per I.02, 39 per l'avviso
 * del finale A, 30 per le etichette di F1): lo verifica test/story.words.test.js.
 */
export function countWords(text) {
  let n = 0;
  for (const token of String(text).split(/\s+/u)) if (/[\p{L}\p{N}]/u.test(token)) n++;
  return n;
}

/** Arrotonda al secondo, metà per eccesso (come `secondi` di beats.py). */
export const roundSeconds = (x) => Math.floor(x + 0.5);

export function mmss(x) {
  const s = roundSeconds(x);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function sequence(beats, complete, ending) {
  const allowed = new Set(['obbligatorio', `finale:${ending}`]);
  if (complete) allowed.add('opzionale');
  return beats.filter((b) => allowed.has(b.percorso));
}

export function wordsRead(b, complete) {
  return b.parole_obbligatorie + b.parole_interfaccia_bloccante + (complete ? b.parole_opzionali : 0);
}

export function beatDuration(b, complete, par) {
  const reading = (wordsRead(b, complete) / par.parole_al_minuto) * 60;
  const rest = b.combattimento_s + b.puzzle_s + b.attraversamento_s
    + b.decisioni_frammento * par.s_decisione_frammento
    + (b.scelta_finale ? par.s_scelta_finale : 0);
  return { total: reading + rest, reading };
}

export function path(beats, complete, ending, par) {
  let t = 0;
  let reading = 0;
  const rows = [];
  const acts = { 1: 0, 2: 0, 3: 0 };
  for (const b of sequence(beats, complete, ending)) {
    const d = beatDuration(b, complete, par);
    rows.push({ beat: b, start: t, duration: d.total });
    acts[b.atto] += d.total;
    t += d.total;
    reading += d.reading;
  }
  return { complete, ending, rows, total: t, reading, acts };
}

/** Il caso peggiore: la variante col valore più alto; a parità, l'ordine A, B, C. */
export function pick(variants, key) {
  let best = variants[0];
  for (const v of variants.slice(1)) if (key(v) > key(best)) best = v;
  return best;
}

/**
 * @param data  beats.json (o lo stesso con le parole misurate)
 * @param [o.beatsFor]  (finale) => beats: i beat con le parole lette sui percorsi verso quel finale,
 *        quando dipendono dal finale (le forme di una riga condizionale, tools/story/check.mjs).
 *        Il testo scritto (riga 3, interfaccia, battaglia) si conta sempre su `data.beats`.
 */
export function analyzeBeats(data, { beatsFor = null } = {}) {
  const par = data.parametri;
  const beats = data.beats;
  const variants = data.varianti ?? [];
  const read = beatsFor ?? (() => beats);
  const minimums = ['A', 'B'].map((f) => path(read(f), false, f, par));
  const completes = ['A', 'B', 'C'].map((f) => path(read(f), true, f, par));
  const minimum = pick(minimums, (v) => v.total);
  const complete = pick(completes, (v) => v.total);
  const phases = complete.rows.filter((r) => r.beat.fase_boss !== null);
  const longPhase = phases.length ? pick(phases, (r) => r.beat.combattimento_s) : null;
  const retry = complete.total + (longPhase ? longPhase.beat.combattimento_s : 0);

  const n3row1 = (v) => v.rows.reduce((s, r) => s + r.beat.parole_obbligatorie + r.beat.parole_interfaccia_bloccante, 0);
  const n3row2 = (v) => v.rows.reduce((s, r) => s + wordsRead(r.beat, true), 0);
  const r1 = pick(minimums, n3row1);
  const r2 = pick(completes, n3row2);
  const variantWords = variants.reduce((s, v) => s + v.parole, 0);
  const row3 = beats.reduce((s, b) => s + b.parole_obbligatorie + b.parole_opzionali + b.parole_battaglia, 0) + variantWords;
  const readingShare = (v) => (v.total > 0 ? v.reading / v.total : 0);

  return {
    par, beats, minimums, completes, minimum, complete, longPhase, retry,
    n3: { 1: { words: n3row1(r1), ending: r1.ending }, 2: { words: n3row2(r2), ending: r2.ending }, 3: { words: row3, ending: null } },
    interface: beats.reduce((s, b) => s + b.parole_interfaccia_bloccante, 0),
    battle: beats.reduce((s, b) => s + b.parole_battaglia, 0),
    variantWords,
    readingWorst: pick(completes, readingShare),
    readingShare,
    // parole lette per finale, sui due percorsi (per il rapporto «tutti i finali»)
    perEnding: {
      minimum: Object.fromEntries(minimums.map((v) => [v.ending, n3row1(v)])),
      complete: Object.fromEntries(completes.map((v) => [v.ending, n3row2(v)])),
    },
  };
}

/**
 * beats.json con le parole misurate al posto di quelle dichiarate, per i beat degli atti coperti dal
 * copione e per le varianti che il copione scrive. `measured.beats[id]` e `measured.variants[id]`
 * vengono dal checker; ciò che il copione non copre resta com'è dichiarato.
 */
export function withMeasuredWords(data, measured, coveredActs) {
  const acts = new Set(coveredActs);
  const allActs = [1, 2, 3].every((a) => acts.has(a));
  return {
    ...data,
    beats: data.beats.map((b) => {
      if (!acts.has(b.atto)) return b;
      const m = measured.beats[b.id] ?? {};
      return {
        ...b,
        parole_obbligatorie: m.obbligatoria ?? 0,
        parole_opzionali: m.opzionale ?? 0,
        parole_interfaccia_bloccante: m.interfaccia ?? 0,
        parole_battaglia: m.battaglia ?? 0,
      };
    }),
    varianti: (data.varianti ?? []).map((v) => (v.id in measured.variants || allActs ? { ...v, parole: measured.variants[v.id] ?? 0 } : v)),
  };
}
