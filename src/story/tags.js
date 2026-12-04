// Tag del copione (docs/gate2/STORIA_CONVENZIONI.md §3–§4): lettura e regole di forma.
// Un tag è «chiave: valore» oppure una parola sola (bandiera). Modulo puro, usato dall'adattatore,
// dal checker e dalla finestra di dialogo.

/** Categorie della parola: le righe di N3 (BRIEF_REVISIONE §2) più le varianti. */
export const CATEGORIES = Object.freeze(['obbligatoria', 'opzionale', 'interfaccia', 'battaglia', 'variante']);
/** Campo di beats.json che corrisponde a ogni categoria. */
export const CATEGORY_FIELD = Object.freeze({
  obbligatoria: 'parole_obbligatorie',
  opzionale: 'parole_opzionali',
  interfaccia: 'parole_interfaccia_bloccante',
  battaglia: 'parole_battaglia',
});

export const LINE_TAGS = Object.freeze(['chi', 'beat', 'cat', 'frammento', 'titolo', 'etichetta']);
export const CHOICE_TAGS = Object.freeze(['beat', 'cat', 'ispezione', 'spenta']);
export const GLOBAL_TAGS = Object.freeze(['storia', 'gruppo', 'atti', 'finali', 'parlante']);
export const LABEL_KEYS = Object.freeze(['incastona', 'custodisci']);

/** «chi: kaelen» → ['chi', 'kaelen']; «spenta» → ['spenta', true]. */
export function splitTag(tag) {
  const s = String(tag).trim();
  const i = s.indexOf(':');
  if (i < 0) return [s, true];
  return [s.slice(0, i).trim(), s.slice(i + 1).trim()];
}

/** Elenco di tag → oggetto. Una chiave ripetuta finisce in `duplicates`. */
export function parseTags(tags) {
  const meta = {};
  const duplicates = [];
  for (const t of tags ?? []) {
    const [k, v] = splitTag(t);
    if (k in meta) duplicates.push(k);
    meta[k] = v;
  }
  if (duplicates.length) Object.defineProperty(meta, 'duplicates', { value: duplicates, enumerable: false });
  return meta;
}

/**
 * Tag globali, in testa al file radice:
 *   # storia: <nome>            nome del file, senza estensione
 *   # gruppo: <gruppo>          gruppo di caricamento nel manifesto
 *   # atti: 1, 2                atti di beats.json che il copione copre
 *   # finali: A, B, C           finali che il copione dichiara con ending("…")
 *   # parlante: <id> = <Nome>   uno per voce; nome vuoto per il narratore e per il sistema
 */
export function parseGlobalTags(tags) {
  const out = { storia: null, gruppo: null, atti: [], finali: [], parlanti: {}, problems: [] };
  const list = (v) => String(v).split(',').map((s) => s.trim()).filter(Boolean);
  for (const t of tags ?? []) {
    const [k, v] = splitTag(t);
    if (!GLOBAL_TAGS.includes(k)) { out.problems.push(`tag globale sconosciuto: «${t}»`); continue; }
    if (v === true || (v === '' && k !== 'parlante')) { out.problems.push(`tag globale senza valore: «${t}»`); continue; }
    if (k === 'storia' || k === 'gruppo') {
      if (out[k] !== null) out.problems.push(`tag globale ripetuto: «${k}»`);
      out[k] = v;
    } else if (k === 'atti') {
      for (const a of list(v)) {
        if (!/^[123]$/.test(a)) out.problems.push(`atto non valido in «atti»: ${a}`);
        else out.atti.push(Number(a));
      }
    } else if (k === 'finali') {
      out.finali.push(...list(v));
    } else {
      const i = v.indexOf('=');
      const id = (i < 0 ? v : v.slice(0, i)).trim();
      if (i < 0 || !/^[a-z][a-z0-9_]*$/.test(id)) { out.problems.push(`parlante non valido: «${t}» (atteso «parlante: id = Nome»)`); continue; }
      if (id in out.parlanti) out.problems.push(`parlante ripetuto: ${id}`);
      out.parlanti[id] = v.slice(i + 1).trim();
    }
  }
  for (const k of ['storia', 'gruppo']) if (out[k] === null) out.problems.push(`manca il tag globale «${k}»`);
  if (!out.atti.length) out.problems.push('manca il tag globale «atti»');
  if (!out.finali.length) out.problems.push('manca il tag globale «finali»');
  return out;
}
