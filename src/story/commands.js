// Funzioni esterne di Ink (CONTRATTI §4, docs/gate2/STORIA_CONVENZIONI.md §5): una sola tabella,
// letta dall'adattatore (che le collega al runtime), dal checker (che esplora ogni esito) e dai test.
//
// Tre generi:
//   fire  — regia e servizi: l'adattatore emette `story:command` e la storia prosegue subito;
//   wait  — durano (una battaglia, la scelta su un Frammento, una sequenza senza testo): la storia si
//           ferma finché la scena non chiama ctx.story.resolve(esito); l'esito è il valore di ritorno
//           della funzione in Ink, ed è uno di `outcomes`;
//   query — domande sincrone allo stato del gioco; `domain` elenca i valori che il checker prova.

export const FRAGMENT_IDS = Object.freeze(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7']);
/** Stati di un Frammento, gli stessi di src/core/save.js. */
export const FRAGMENT_STATES = Object.freeze(['missing', 'kept', 'kaelen', 'lyra', 'nove']);
/** Esiti della scelta su un Frammento: custodito, oppure incastonato nell'arma di uno dei tre. */
export const FRAGMENT_OUTCOMES = Object.freeze(['kept', 'kaelen', 'lyra', 'nove']);

const text = (v) => typeof v === 'string' && v.length > 0;
const anyText = (v) => typeof v === 'string';
const number = (v) => typeof v === 'number' && Number.isFinite(v);
const fragmentId = (v) => FRAGMENT_IDS.includes(v);
const identifier = (v) => typeof v === 'string' && /^[A-Za-z0-9_]+$/.test(v);

export const COMMANDS = Object.freeze({
  // — con esito —
  battle: { kind: 'wait', params: [identifier], outcomes: ['vittoria'] },
  fragment: { kind: 'wait', params: [fragmentId], outcomes: FRAGMENT_OUTCOMES },
  sequence: { kind: 'wait', params: [text], outcomes: ['fatto'] },
  // — senza attesa —
  music: { kind: 'fire', params: [anyText] },
  sfx: { kind: 'fire', params: [text] },
  checkpoint: { kind: 'fire', params: [text] },
  camera: { kind: 'fire', params: [text] },
  walk: { kind: 'fire', params: [text, number, number] },
  play: { kind: 'fire', params: [text, text] },
  fx: { kind: 'fire', params: [text] },
  ending: { kind: 'fire', params: [text] },
  // — domande —
  fragment_state: { kind: 'query', params: [fragmentId], domain: FRAGMENT_STATES },
  // Minuti di gioco dall'ingresso di NOVE (PERSISTENZA §1, `minutiNove`). I tre valori del dominio
  // rappresentano le tre varianti della battuta (fino a un'ora, oltre un'ora, oltre due).
  nove_minutes: { kind: 'query', params: [], domain: [0, 61, 121] },
});

/** Controlla numero e tipo degli argomenti. Restituisce un messaggio d'errore, o null. */
export function checkArgs(name, args) {
  const def = COMMANDS[name];
  if (!def) return `funzione esterna sconosciuta: ${name}`;
  if (args.length !== def.params.length) return `${name}: ${def.params.length} argomenti attesi, ${args.length} ricevuti`;
  for (let i = 0; i < args.length; i++) {
    if (!def.params[i](args[i])) return `${name}: argomento ${i + 1} non valido (${JSON.stringify(args[i])})`;
  }
  return null;
}
