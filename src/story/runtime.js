// Runtime della storia: avvolge il runtime di inkjs e gli dà ciò che Ink da solo non ha.
// Modulo puro (niente DOM, niente bus, niente caso): l'adattatore (index.js) lo collega al bus,
// il checker (tools/story/check.mjs) lo usa per esplorare il grafo con le stesse regole del gioco.
//
// IL MECCANISMO DEI COMANDI IN ATTESA
// Le funzioni esterne di Ink sono sincrone, ma una battaglia dura. Qui ogni passo (un Continue di
// Ink) parte da uno stato salvato. Se durante il passo il copione chiama una funzione «wait» di
// cui non c'è ancora l'esito, il passo viene scartato: lo stato torna a quello salvato e la storia
// resta ferma sul comando (`pending()`). Quando la scena chiama `resolve(esito)`, il passo si
// riesegue dallo stesso stato e questa volta la funzione restituisce l'esito, come valore di ritorno
// in Ink (`~ temp esito = battle("E1")`). Ink è deterministico, quindi la riesecuzione ripercorre
// le stesse istruzioni. Le risposte già date nel passo in corso (esiti e risposte alle domande)
// stanno in un registro, che fa parte dello snapshot: un salvataggio preso con un comando in attesa
// riprende sullo stesso comando.
//
// LA CODA DI UNA BATTUTA
// Ink si ferma alla fine di una riga appena incontra una funzione esterna (qui nessuna è «sicura in
// anticipo»): ciò che il copione scrive DOPO l'ultima battuta e prima di un punto di scelta o di
// `-> END` (`~ ending("A")`, un comando di regia) resterebbe in un passo a sé, senza testo, e il
// giocatore dovrebbe confermare a vuoto per arrivarci. Per questo next(), prodotta una battuta,
// prova il passo successivo: se non ha testo, non aspetta un esito e non fa domande al gioco, lo
// conferma subito (i suoi comandi escono con la battuta, e con lei le scelte o `story:end`);
// altrimenti lo scarta, e quel passo si farà al prossimo next(), come sempre.
//
// Niente Math.random: il seme di Ink è fissato a ogni start() e viaggia nello stato serializzato.

import { COMMANDS, FRAGMENT_IDS, FRAGMENT_STATES, checkArgs } from './commands.js';
import { parseTags, parseGlobalTags, LABEL_KEYS } from './tags.js';

/** Seme delle sequenze casuali di Ink ({~a|b}, RANDOM): fisso, quindi ogni partita estrae lo stesso. */
export const STORY_SEED = 9;
export const SNAPSHOT_VERSION = 1;
const ASIDE_FLOW = 'a-parte';
// Comandi di controllo di Ink che aprono e chiudono un tag nel flusso d'uscita (ControlCommand.CommandType).
const BEGIN_TAG = 24;
const END_TAG = 25;

const FUNCTION_FRAME = 1; // PushPopType.Function

// Per gli strumenti: da quale punto di chiamata è stato stampato ogni pezzo scritto dentro una
// funzione. Ink non lo ricorda (nel flusso d'uscita resta solo il pezzo), quindi lo si annota nel
// momento in cui il pezzo esce. L'annotazione sta sullo stato di Ink in cui il pezzo è uscito e
// passa alle sue copie: quando Ink, arrivato alla fine di una riga, guarda avanti e poi torna
// indietro (StateSnapshot / RestoreStateSnapshot), ciò che ha stampato guardando avanti sparisce
// insieme allo stato scartato, e non finisce fra i pezzi della riga.
// Il gioco non passa di qui: l'aggancio agisce solo sulle storie create con `onStep`.
const TRACE_HOOK = Symbol('storia: traccia dei punti di chiamata');
const traced = new WeakSet(); // le Story da tracciare
const traces = new WeakMap(); // stato di Ink → Map(pezzo → Set(punto di chiamata))

function traceCallSites(story) {
  traced.add(story);
  const proto = Object.getPrototypeOf(story.state);
  if (!proto[TRACE_HOOK]) {
    const push = proto.PushToOutputStream;
    proto.PushToOutputStream = function pushTraced(obj) {
      if (traced.has(this.story)) {
        // La funzione più esterna in corso: chi l'ha chiamata è fermo sul punto di chiamata.
        const frames = this.callStack.elements;
        const k = frames.findIndex((f) => f.type === FUNCTION_FRAME);
        if (k > 0) {
          let site = '';
          try { site = frames[k - 1].currentPointer.path?.toString?.() ?? ''; } catch { site = ''; }
          if (site) {
            let seen = traces.get(this);
            if (!seen) traces.set(this, (seen = new Map()));
            if (!seen.has(obj)) seen.set(obj, new Set());
            seen.get(obj).add(site);
          }
        }
      }
      return push.call(this, obj);
    };
    const copy = proto.CopyAndStartPatching;
    proto.CopyAndStartPatching = function copyTraced(...args) {
      const next = copy.apply(this, args);
      const seen = traces.get(this);
      if (seen) traces.set(next, new Map([...seen].map(([obj, sites]) => [obj, new Set(sites)])));
      return next;
    };
    proto[TRACE_HOOK] = true;
  }
  return {
    /** Da dove è stato stampato il pezzo, nel passo in corso (undefined: scritto nel nodo). */
    of: (obj) => traces.get(story.state)?.get(obj),
    /** Comincia un passo: Ink azzera il flusso d'uscita, e con lui le annotazioni. */
    reset: () => { traces.delete(story.state); },
  };
}

export class StoryError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StoryError';
  }
}

/**
 * @param {object} o
 * @param {Function} o.Story   classe Story di inkjs (iniettata: ink.mjs nel gioco e nei test)
 * @param {object|string} o.json  storia compilata
 * @param {(type: string, payload: object) => void} [o.emit]  riceve story:line, story:choice, story:command, story:aside, story:end
 * @param {Record<string, (args: any[], api: object) => any>} [o.queries]  risposte alle funzioni «query»
 * @param {(step: object) => void} [o.onStep]  per gli strumenti: ogni passo confermato, con le righe e la loro posizione
 */
export function createStoryRuntime({ Story, json, emit = () => {}, queries = {}, onStep = null }) {
  const story = new Story(typeof json === 'string' ? json : JSON.stringify(json));
  const info = parseGlobalTags(story.globalTags ?? []);
  const globalTags = (story.globalTags ?? []).slice();
  const callSites = onStep ? traceCallSites(story) : null;

  let started = false;
  let log = []; // risposte del passo in corso: [{ name, value }], esiti e domande nell'ordine di chiamata
  let waiting = null; // { name, args, labels } | null
  let announced = false; // il comando in attesa è già stato emesso sul bus?
  let emittedInStep = 0; // comandi «fire» del passo in corso già emessi prima di fermarsi sul comando in attesa
  let labels = {}; // etichette raccolte per il prossimo comando in attesa
  let fragments = freshFragments();
  let ended = null; // id del finale dichiarato con ending("…")
  let endAnnounced = false;
  let emittingFrom = null; // snapshot «prima del passo», valido mentre si emettono i suoi eventi

  // Stato del passo in esecuzione.
  let cursor = 0;
  let missing = null;
  let peeking = false; // il passo in corso è una prova (la coda di una battuta): niente domande al gioco
  let stepCommands = [];
  let stepProblems = [];

  const providers = {
    fragment_state: ([id]) => fragments[id],
    nove_minutes: () => 0,
    ...queries,
  };

  story.onError = (message) => { stepProblems.push(String(message)); };
  for (const name of Object.keys(COMMANDS)) {
    // Mai «sicure in anticipo»: Ink non le chiama mentre guarda avanti oltre la fine di una riga,
    // quindi ogni chiamata avviene una volta sola, nel passo a cui appartiene.
    story.BindExternalFunctionGeneral(name, (args) => external(name, args), false);
  }

  function freshFragments() {
    return Object.fromEntries(FRAGMENT_IDS.map((id) => [id, 'missing']));
  }

  function placeholder(def) {
    if (def.kind === 'wait') return def.outcomes[0];
    if (def.kind === 'query') return def.domain[0];
    return undefined;
  }

  /** Una risposta entra nel modello: l'esito di un Frammento, o lo stato che il gioco dichiara. */
  function applyAnswer(name, args, value) {
    if (name === 'fragment') { fragments[args[0]] = value; labels = {}; }
    else if (COMMANDS[name].kind === 'wait') labels = {};
    else if (name === 'fragment_state') fragments[args[0]] = value;
  }

  function external(name, args) {
    const def = COMMANDS[name];
    if (missing) return placeholder(def); // il passo è già da scartare
    const bad = checkArgs(name, args);
    if (bad) { stepProblems.push(bad); return placeholder(def); }
    if (def.kind === 'fire') {
      if (name === 'ending') ended = args[0];
      stepCommands.push({ name, args: args.slice() });
      return undefined;
    }
    if (cursor < log.length) {
      const entry = log[cursor++];
      if (entry.name !== name) { stepProblems.push(`riesecuzione non deterministica: attesa ${entry.name}, chiamata ${name}`); return placeholder(def); }
      applyAnswer(name, args, entry.value);
      return entry.value;
    }
    if (def.kind === 'query') {
      // In una prova il gioco non si interroga: la domanda va fatta una volta sola, nel suo passo.
      if (peeking) { missing = { name, args: args.slice() }; return placeholder(def); }
      const value = providers[name](args.slice(), api);
      if (!def.domain.includes(value) && !(name === 'nove_minutes' && Number.isInteger(value) && value >= 0)) {
        stepProblems.push(`${name}: risposta non valida (${JSON.stringify(value)})`);
        return placeholder(def);
      }
      log.push({ name, value });
      cursor++;
      applyAnswer(name, args, value);
      return value;
    }
    missing = { name, args: args.slice() };
    return placeholder(def);
  }

  function capture() {
    return { ink: story.state.ToJson(), fragments: { ...fragments }, labels: { ...labels }, ended };
  }

  function rollback(c) {
    story.state.LoadJson(c.ink);
    fragments = { ...c.fragments };
    labels = { ...c.labels };
    ended = c.ended;
  }

  function pack(c, extra) {
    return JSON.stringify({ v: SNAPSHOT_VERSION, storia: info.storia, ...c, ...extra });
  }

  /**
   * Da dove viene la riga appena prodotta (per gli strumenti). `key` è la posizione nel grafo
   * compilato del suo primo testo: si saltano i tag e gli spazi, così la stessa riga del sorgente
   * ha la stessa chiave da qualunque strada ci si arrivi. `parts` sono i pezzi scritti nel
   * sorgente che la compongono: due forme della stessa riga (testo condizionale) ne hanno almeno
   * uno in comune, due righe diverse nessuno. Un pezzo è:
   *   - la posizione di un testo o di un tag scritti nel nodo;
   *   - per un testo o un tag scritti dentro una funzione, la posizione più il punto di chiamata
   *     (`pezzo@chiamata`): lo stesso testo stampato da due chiamate sta in due righe diverse;
   *   - il punto di chiamata stesso (`@chiamata`), quando la funzione comincia e finisce dentro
   *     questa riga: la chiamata è un pezzo della riga come un testo, e tutto ciò che stampa da lì,
   *     qualunque ramo prenda, è la stessa riga. Una funzione che stampa più righe non le unisce:
   *     lì valgono solo i suoi pezzi.
   */
  function lineOrigin(spansFunction) {
    let inTag = false;
    let first = null;
    const parts = [];
    const calls = new Set();
    const pathOf = (o) => { try { return o.path?.toString?.() ?? ''; } catch { return ''; } };
    const piece = (o) => {
      const p = pathOf(o);
      if (!p) return ''; // testo calcolato (una variabile, il ritorno di una funzione): non ha un posto nel grafo
      const sites = callSites?.of(o);
      if (!sites) parts.push(p);
      else for (const site of sites) { parts.push(`${p}@${site}`); calls.add(site); }
      return p;
    };
    for (const o of story.state.outputStream) {
      if (o.commandType === BEGIN_TAG) { inTag = true; piece(o); }
      else if (o.commandType === END_TAG) inTag = false;
      else if (!inTag && typeof o.value === 'string' && o.value.trim()) {
        const p = piece(o);
        if (p && first === null) {
          const c = p.split('.');
          first = { key: p, node: /^\d+$/.test(c[0]) ? '' : (c.length > 1 && !/^\d+$/.test(c[1]) ? `${c[0]}.${c[1]}` : c[0]) };
        }
      }
    }
    if (!spansFunction) for (const site of calls) parts.push(`@${site}`);
    return { ...(first ?? { key: '', node: '' }), parts };
  }

  /** Un Continue di Ink, con il registro delle risposte. Non conferma né scarta: lo fa chi chiama. */
  function continueOnce() {
    cursor = 0;
    missing = null;
    stepCommands = [];
    stepProblems = [];
    callSites?.reset();
    const inFunction = () => story.state.callStack.elements.some((f) => f.type === FUNCTION_FRAME);
    const startedInFunction = callSites !== null && inFunction();
    const raw = story.Continue();
    let tags = (story.currentTags ?? []).slice();
    // I tag globali stanno in testa al file: Ink li attacca anche alla prima riga. Qui si tolgono.
    if (globalTags.length && globalTags.every((t, i) => tags[i] === t)) tags = tags.slice(globalTags.length);
    const text = raw.trim();
    let line = null;
    if (text) {
      const meta = parseTags(tags);
      const speakerId = typeof meta.chi === 'string' ? meta.chi : null;
      line = { speaker: speakerId !== null ? (info.parlanti[speakerId] ?? speakerId) : '', text, tags, meta };
      if (onStep) Object.assign(line, lineOrigin(startedInFunction || inFunction()));
    }
    return { line, commands: stepCommands, missing, problems: stepProblems };
  }

  function requireStarted() {
    if (!started) throw new StoryError('La storia non è avviata: chiama start() o restore().');
  }

  function publicChoices() {
    return story.currentChoices.map((c) => {
      const tags = (c.tags ?? []).slice();
      const meta = parseTags(tags);
      return {
        index: c.index,
        text: c.text.trim(),
        tags,
        meta,
        disabled: meta.spenta === true,
        inspect: typeof meta.ispezione === 'string' ? meta.ispezione : null,
        ...(onStep ? { key: String(c.sourcePath) } : {}),
      };
    });
  }

  function emitCommands(commands, from) {
    for (const c of commands.slice(from)) emit('story:command', { name: c.name, args: c.args });
  }

  function start(knot) {
    story.ResetState();
    story.state.storySeed = STORY_SEED;
    if (knot) story.ChoosePathString(knot);
    started = true;
    log = [];
    waiting = null;
    announced = false;
    emittedInStep = 0;
    labels = {};
    fragments = freshFragments();
    ended = null;
    endAnnounced = false;
  }

  function next() {
    requireStarted();
    const out = { lines: [], choices: [], done: false, waiting: null, ending: null };
    if (waiting && announced) {
      out.waiting = { ...waiting };
      return out;
    }
    while (story.canContinue) {
      const pre = capture();
      const logBefore = log.slice();
      const r = continueOnce();
      if (r.problems.length) {
        rollback(pre);
        log = logBefore;
        throw new StoryError(`Errore nel copione: ${r.problems.join(' · ')}`);
      }
      if (r.missing) {
        // Il passo si scarta; restano il registro (con le domande già risposte) e il comando.
        const found = { ...labels };
        rollback(pre);
        waiting = { name: r.missing.name, args: r.missing.args, labels: found };
        emittingFrom = pack(pre, { log: logBefore, waiting: null });
        try {
          emitCommands(r.commands, emittedInStep);
          emittedInStep = r.commands.length;
          announced = true;
          emit('story:command', { name: waiting.name, args: waiting.args, labels: waiting.labels, waiting: true });
        } finally { emittingFrom = null; }
        out.waiting = { ...waiting };
        return out;
      }
      // Passo confermato.
      waiting = null;
      announced = false;
      log = [];
      const from = emittedInStep;
      emittedInStep = 0;
      const label = r.line && typeof r.line.meta.etichetta === 'string' ? r.line.meta.etichetta : null;
      if (label !== null) labels[label] = r.line.text;
      onStep?.({ line: r.line, label, commands: r.commands });
      emittingFrom = pack(pre, { log: logBefore, waiting: null });
      try {
        emitCommands(r.commands, from);
        if (r.line && label === null) {
          const { speaker, text, tags, meta } = r.line;
          emit('story:line', { speaker, text, tags, meta });
          out.lines.push({ speaker, text, tags, meta });
        }
      } finally { emittingFrom = null; }
      if (out.lines.length) break;
    }
    if (out.lines.length) drainTail();
    if (!story.canContinue) {
      const choices = publicChoices();
      if (choices.length) {
        out.choices = choices;
        emit('story:choice', { choices });
      } else {
        out.done = true;
        out.ending = ended;
        if (!endAnnounced) { endAnnounced = true; emit('story:end', { ending: ended }); }
      }
    }
    return out;
  }

  /**
   * La coda di una battuta (vedi in testa al file): conferma i passi che seguono finché sono senza
   * testo, senza attese e senza domande; al primo che non lo è, lo scarta e si ferma.
   */
  function drainTail() {
    while (story.canContinue) {
      const pre = capture();
      let r = null;
      peeking = true;
      try { r = continueOnce(); } catch { r = null; } finally { peeking = false; }
      if (!r || r.line || r.missing || r.problems.length) {
        // Non è una coda: il passo si rifarà per intero (errori compresi) al prossimo next().
        rollback(pre);
        log = [];
        return;
      }
      onStep?.({ line: null, label: null, commands: r.commands });
      emittingFrom = pack(pre, { log: [], waiting: null });
      try { emitCommands(r.commands, 0); } finally { emittingFrom = null; }
    }
  }

  function choose(index) {
    requireStarted();
    if (waiting) throw new StoryError(`La storia aspetta l'esito di ${waiting.name}: nessuna scelta è aperta.`);
    const c = publicChoices().find((x) => x.index === index);
    if (!c) throw new StoryError(`Scelta inesistente: ${index}`);
    if (c.disabled) throw new StoryError(`La scelta ${index} è spenta e non si può prendere.`);
    story.ChooseChoiceIndex(index);
  }

  /** Interazione nel mondo: prende la scelta aperta con «ispezione: id», se c'è. */
  function interact(id) {
    if (!started || waiting || story.canContinue) return false;
    const c = publicChoices().find((x) => x.inspect === id && !x.disabled);
    if (!c) return false;
    story.ChooseChoiceIndex(c.index);
    return true;
  }

  function resolve(outcome) {
    requireStarted();
    if (!waiting) throw new StoryError('Nessun comando in attesa di esito.');
    const def = COMMANDS[waiting.name];
    if (!def.outcomes.includes(outcome)) {
      throw new StoryError(`Esito «${outcome}» non previsto per ${waiting.name} (ammessi: ${def.outcomes.join(', ')}).`);
    }
    log.push({ name: waiting.name, value: outcome });
    waiting = null;
    announced = false;
  }

  /**
   * Esegue un nodo fuori dal flusso principale (le battute di battaglia) e restituisce le sue righe.
   * Lo stato della storia dopo la chiamata è identico a prima: un a-parte non può avere scelte,
   * comandi con attesa né effetti sulle variabili.
   */
  function aside(path) {
    requireStarted();
    const pre = capture();
    const logBefore = log.slice();
    const lines = [];
    const commands = [];
    let failure = null;
    try {
      story.SwitchFlow(ASIDE_FLOW);
      story.ChoosePathString(path);
      while (story.canContinue && !failure) {
        log = [];
        const r = continueOnce();
        if (r.problems.length) failure = `Errore nel copione: ${r.problems.join(' · ')}`;
        else if (r.missing) failure = `Un a-parte non può aspettare un esito (${r.missing.name} in ${path}).`;
        else {
          commands.push(...r.commands);
          if (r.line) lines.push(r.line);
          onStep?.({ line: r.line, label: null, commands: r.commands, aside: path });
        }
      }
      if (!failure && story.currentChoices.length) failure = `Un a-parte non può avere scelte (${path}).`;
    } catch (err) {
      failure = `A-parte «${path}» non eseguibile: ${err.message}`;
    }
    rollback(pre);
    log = logBefore;
    if (failure) throw new StoryError(failure);
    const result = lines.map(({ speaker, text, tags, meta }) => ({ speaker, text, tags, meta }));
    emitCommands(commands, 0);
    emit('story:aside', { path, lines: result });
    return { lines: result };
  }

  function snapshot() {
    requireStarted();
    if (emittingFrom !== null) return emittingFrom; // dentro un gestore: lo stato da cui il passo si ripete
    return pack(capture(), { log: log.slice(), waiting: waiting ? { ...waiting } : null });
  }

  function restore(text) {
    let s;
    try { s = JSON.parse(text); } catch { throw new StoryError('Snapshot della storia non leggibile.'); }
    if (!s || s.v !== SNAPSHOT_VERSION || typeof s.ink !== 'string') throw new StoryError('Snapshot della storia di una versione sconosciuta.');
    if (s.storia !== info.storia) throw new StoryError(`Lo snapshot è della storia «${s.storia}», questa è «${info.storia}».`);
    for (const id of FRAGMENT_IDS) {
      if (!FRAGMENT_STATES.includes(s.fragments?.[id])) throw new StoryError(`Snapshot: stato non valido per ${id}.`);
    }
    story.state.LoadJson(s.ink);
    fragments = { ...s.fragments };
    labels = { ...(s.labels ?? {}) };
    ended = s.ended ?? null;
    log = Array.isArray(s.log) ? s.log.map((e) => ({ name: e.name, value: e.value })) : [];
    waiting = s.waiting ? { name: s.waiting.name, args: s.waiting.args, labels: { ...(s.waiting.labels ?? {}) } } : null;
    // Dopo un ripristino il primo next() ripete il passo: riemette la regia e il comando in attesa.
    announced = false;
    emittedInStep = 0;
    endAnnounced = false;
    started = true;
  }

  function setFragment(id, state) {
    if (!FRAGMENT_IDS.includes(id) || !FRAGMENT_STATES.includes(state)) throw new StoryError(`Frammento o stato non valido: ${id}, ${state}`);
    fragments[id] = state;
  }

  function status() {
    if (!started) return 'idle';
    if (waiting) return 'waiting';
    if (story.canContinue) return 'ready';
    return story.currentChoices.length ? 'choice' : 'done';
  }

  const api = {
    start, next, choose, snapshot, restore,
    resolve, interact, aside, setFragment, status,
    pending: () => (waiting ? { ...waiting } : null),
    choices: () => (started && !waiting && !story.canContinue ? publicChoices() : []),
    fragmentState: (id) => fragments[id],
    fragments: () => ({ ...fragments }),
    provide(name, fn) {
      if (COMMANDS[name]?.kind !== 'query') throw new StoryError(`«${name}» non è una domanda della storia.`);
      providers[name] = fn;
    },
    get ending() { return ended; },
    info: Object.freeze({ storia: info.storia, gruppo: info.gruppo, atti: info.atti.slice(), finali: info.finali.slice(), parlanti: { ...info.parlanti }, problems: info.problems.slice() }),
    /** Il runtime di inkjs, per gli strumenti (checker): il gioco non lo tocca. */
    ink: story,
    labelKeys: LABEL_KEYS,
  };
  return api;
}
