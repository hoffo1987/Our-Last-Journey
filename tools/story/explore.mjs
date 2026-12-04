// Esplorazione esaustiva del grafo della storia con il runtime vero (src/story/runtime.js).
// Ogni stato è lo snapshot del runtime; due stati con la stessa chiave non si esplorano due volte.
// Da ogni stato si provano: tutte le scelte accese, tutti gli esiti dichiarati del comando in
// attesa (src/story/commands.js), tutte le risposte possibili delle domande al gioco.
//
// La chiave di uno stato è lo stato serializzato di Ink più il registro del passo, il comando in
// attesa, le etichette, il finale dichiarato e il modello dei Frammenti, con cinque normalizzazioni che
// non cambiano il comportamento futuro:
//   - il testo dell'ultima riga prodotta (outputStream) si toglie: il passo successivo lo azzera;
//   - l'indice dei turni si azzera, e con lui il turno dell'ultima visita di ogni contenitore
//     (turnIndices, che Ink tiene per i nodi usati come bersaglio di un divert a variabile): il
//     copione non può leggerli (TURNS e TURNS_SINCE sono vietati, e il checker lo verifica), e
//     senza questo un luogo in cui si torna non convergerebbe mai;
//   - di un Frammento di cui il copione non chiede mai lo stato resta solo «trovato o no»;
//   - gli indici dei thread di Ink si rinumerano (renumberThreads);
//   - un contatore di visite che il copione legge solo come soglia («ci sono stato?», `nodo > 2`)
//     si ferma alla soglia (scanCounts): oltre, nessuna lettura può distinguere due valori, e un
//     giro ripetibile converge. Un contatore che nessuno può leggere (Ink conta anche le visite dei
//     nodi usati come valore, `VAR ritorno = -> nodo`, senza che il copione le chieda) si toglie.
//     Un contatore letto in altro modo (stampato, sommato, copiato in una variabile, chiesto con
//     READ_COUNT a un bersaglio non scritto) resta esatto: se cresce in un giro l'esplorazione non
//     converge, e il rapporto lo nomina con il motivo (`growth`).
//
// Una riga con testo condizionale ha più forme. Ogni forma è una voce (`lines`, `choices`), e le
// forme della stessa riga hanno lo stesso `row`: l'evitabilità si chiede per la riga intera, e
// `showableToward` dice quali forme un percorso verso un finale può mostrare.
//
// La pila delle chiamate non entra fra le normalizzazioni: uno stato con più di `maxStack` chiamate
// aperte non si esplora (un tunnel che non torna in un giro ripetibile), l'esplorazione si dichiara
// troncata e `growth` nomina la pila, il nodo e la strada.

import { createHash } from 'node:crypto';
import { Story } from '../../vendor/inkjs/dist/ink.mjs';
import { createStoryRuntime } from '../../src/story/runtime.js';
import { COMMANDS, FRAGMENT_IDS, FRAGMENT_OUTCOMES } from '../../src/story/commands.js';

export const ASIDE_PREFIX = 'batt_';
const AUTO_NAME = /^(g|c)-\d+$/;

/**
 * Gli indici dei thread di Ink crescono a ogni scelta generata, anche quando si torna nello stesso
 * punto: contano solo come identità. Qui si rinumerano in ordine, così due passaggi dallo stesso
 * luogo danno la stessa chiave.
 */
function renumberThreads(flow) {
  const ids = new Set();
  for (const t of flow.callstack?.threads ?? []) ids.add(t.threadIndex);
  for (const [k, t] of Object.entries(flow.choiceThreads ?? {})) { ids.add(Number(k)); ids.add(t.threadIndex); }
  for (const c of flow.currentChoices ?? []) ids.add(c.originalThreadIndex);
  const map = new Map([...ids].sort((x, y) => x - y).map((id, i) => [id, i]));
  for (const t of flow.callstack?.threads ?? []) t.threadIndex = map.get(t.threadIndex);
  if (flow.choiceThreads) {
    flow.choiceThreads = Object.fromEntries(Object.entries(flow.choiceThreads).map(([k, t]) => [map.get(Number(k)), { ...t, threadIndex: map.get(t.threadIndex) }]));
  }
  for (const c of flow.currentChoices ?? []) c.originalThreadIndex = map.get(c.originalThreadIndex);
  if (flow.callstack) flow.callstack.threadCounter = map.size;
}

/** Cerca nel JSON compilato i comandi di controllo e gli argomenti letterali di fragment_state. */
export function scanCompiled(json) {
  const found = { turns: false, random: false, sequence: false, queried: new Set(), queriedAll: false };
  const walk = (node) => {
    if (Array.isArray(node)) {
      node.forEach((el, i) => {
        if (el === 'turn' || el === 'turns') found.turns = true;
        else if (el === 'rnd' || el === 'srnd' || el === 'seq' || el === 'lrnd') found.random = true;
        // «visit» è l'indice di una sequenza ({a|b}, {&…}, {!…}); con «seq» è il caso ({~…}), già visto sopra.
        else if (el === 'visit' && node[i + 2] !== 'seq') found.sequence = true;
        else if (el && typeof el === 'object' && !Array.isArray(el) && el['x()'] === 'fragment_state') {
          const lit = node[i - 1] === '/str' && node[i - 3] === 'str' && typeof node[i - 2] === 'string' && node[i - 2].startsWith('^');
          if (lit) found.queried.add(node[i - 2].slice(1));
          else found.queriedAll = true;
        }
        walk(el);
      });
    } else if (node && typeof node === 'object') {
      for (const v of Object.values(node)) walk(v);
    }
  };
  walk(JSON.parse(json).root);
  if (found.queriedAll) for (const id of FRAGMENT_IDS) found.queried.add(id);
  return found;
}

// Comandi di controllo di Ink (ControlCommand.CommandType) che servono a leggere il grafo compilato.
const EVAL_END = 2;
const READ_COUNT = 13;
const VISIT_INDEX = 16;
const COMPARISONS = new Set(['>', '>=', '<', '<=', '==', '!=']);

/** Knot o stitch a cui appartiene un percorso del grafo compilato («inizio.campana.0.s1» → «inizio.campana»). */
export function nodeOfPath(path) {
  const c = String(path).split('.');
  if (/^\d+$/.test(c[0])) return '';
  return c.length > 1 && !/^\d+$/.test(c[1]) && !AUTO_NAME.test(c[1]) ? `${c[0]}.${c[1]}` : c[0];
}

/**
 * Come il copione legge i contatori di visita, sugli oggetti del runtime (i percorsi sono già risolti).
 * Per ogni contenitore contato:
 *   - letto solo come verità (`{nodo: …}`, `{not nodo: …}`, `* {nodo} […]`) o confrontato con un
 *     numero scritto (`nodo > 2`): oltre la soglia i valori sono indistinguibili → { clamp: n };
 *   - indice di una sequenza che si ferma (`{a|b}`, `{!a|b}`) → { clamp }, o che gira (`{&a|b}`) → { mod };
 *   - bersaglio di una scelta che si prende una volta sola (`*`): Ink stesso chiede «già presa?» → { clamp: 1 };
 *   - letto in qualunque altro modo (stampato, in un conto, o con READ_COUNT su un bersaglio che
 *     non è scritto lì: allora ogni nodo usato come valore `-> nodo` può essere quello letto)
 *     → { exact: motivo }: il valore resta com'è;
 *   - mai letto da nessuno → nessuna regola: il valore non conta e si toglie dalla chiave.
 * `sequences` elenca le sequenze trovate (vietate da STORIA_CONVENZIONI §2), con il nodo che le ospita.
 */
export function scanCounts(ink) {
  const need = new Map(); // percorso → { clamp, mod, exact }
  const sequences = [];
  const asValue = new Set(); // contenitori usati come valore «-> nodo»
  let readsUnknown = false;
  const rule = (path) => {
    if (!need.has(path)) need.set(path, { clamp: 0, mod: 0, exact: null });
    return need.get(path);
  };
  const containerPath = (path) => {
    try { return ink.ContentAtPath(path)?.container?.path?.toString?.() ?? null; } catch { return null; }
  };
  const targetValue = (o) => (o != null && o.commandType === undefined && o.value != null && typeof o.value === 'object' && typeof o.value.componentsString === 'string' ? containerPath(o.value) : null);
  /** Come è usato il conteggio lasciato sulla pila dall'oggetto in posizione i. */
  const readAs = (r, items, i) => {
    const v = number(items[i + 1]);
    let j = i + 1;
    if (isNative(items[j]) === '!') j++;
    if (v !== null && COMPARISONS.has(isNative(items[i + 2]))) r.clamp = Math.max(r.clamp, Math.floor(v) + 1, 1);
    else if (isCommand(items[j], EVAL_END) && takesTruth(items[j + 1])) r.clamp = Math.max(r.clamp, 1);
    else r.exact = 'letto come numero';
  };
  const isCommand = (o, type) => o != null && o.commandType === type;
  const isNative = (o) => (o != null && typeof o.name === 'string' && typeof o.numberOfParameters === 'number' ? o.name : null);
  const number = (o) => (o != null && typeof o.value === 'number' && o.commandType === undefined ? o.value : null);
  const takesTruth = (o) => {
    if (o == null) return false;
    if (o.isConditional === true) return true; // deviazione condizionale
    if (o.hasCondition === true && o.pathOnChoice !== undefined) return true; // punto di scelta con condizione
    return Array.isArray(o.content) && o.content[0]?.isConditional === true; // { cond: … }
  };
  const walk = (container) => {
    const items = container.content ?? [];
    items.forEach((o, i) => {
      const value = targetValue(o);
      if (value !== null) asValue.add(value);
      if (o.pathOnChoice !== undefined && o.onceOnly === true) {
        const target = o.choiceTarget?.path?.toString?.();
        if (typeof target === 'string') { const r = rule(target); r.clamp = Math.max(r.clamp, 1); }
      }
      if (o.pathForCount != null) {
        const target = o.containerForCount?.path?.toString?.();
        if (typeof target === 'string') readAs(rule(target), items, i);
      } else if (isCommand(o, READ_COUNT)) {
        // READ_COUNT(-> nodo): il bersaglio è scritto subito prima. Altrimenti arriva da una variabile.
        const target = targetValue(items[i - 1]);
        if (target !== null) readAs(rule(target), items, i);
        else readsUnknown = true;
      } else if (isCommand(o, VISIT_INDEX)) {
        const path = container.path.toString();
        const r = rule(path);
        const n = number(items[i + 1]);
        const op = isNative(items[i + 2]);
        if (n !== null && op === 'MIN') { r.clamp = Math.max(r.clamp, n + 1); sequences.push({ path, node: nodeOfPath(path) }); }
        else if (n !== null && op === '%' && n > 0) { r.mod = n; sequences.push({ path, node: nodeOfPath(path) }); }
        else r.exact = 'indice di un\'estrazione {~…}'; // l'estrazione dipende dal numero del giro
      }
      if (Array.isArray(o?.content)) walk(o);
    });
    for (const sub of container.namedOnlyContent?.values?.() ?? []) walk(sub);
  };
  walk(ink.mainContentContainer);
  if (readsUnknown) for (const path of asValue) rule(path).exact ??= 'READ_COUNT lo può leggere da una variabile';
  const rules = new Map();
  for (const [path, r] of need) {
    if (r.exact || (r.clamp && r.mod)) rules.set(path, { exact: r.exact ?? 'letto in più modi' });
    else rules.set(path, r.mod ? { mod: r.mod } : { clamp: r.clamp });
  }
  return { rules, sequences };
}

/** Knot, stitch e funzioni del copione: i nodi che N1 vuole raggiunti. */
export function listNodes(ink) {
  const nodes = [];
  for (const [name, knot] of ink.mainContentContainer.namedContent) {
    if (name === 'global decl') continue;
    nodes.push(name);
    for (const sub of knot.namedContent?.keys?.() ?? []) if (!AUTO_NAME.test(sub)) nodes.push(`${name}.${sub}`);
  }
  return nodes;
}

/** Profondità della pila delle chiamate oltre la quale uno stato non si esplora (limiti.json, `max_pila`). */
export const DEFAULT_MAX_STACK = 32;

export function exploreStory({ json, maxStates, maxStack = DEFAULT_MAX_STACK }) {
  const scan = scanCompiled(json);
  // Una voce per ogni forma che va a schermo: stessa posizione nel sorgente, testo o tag diversi
  // (una scelta o una riga con testo condizionale) sono voci diverse, tutte contate e tutte lette dal Lessico.
  // Le forme della stessa riga del sorgente hanno lo stesso `row` (vedi `rowOf`).
  const lines = new Map(); // chiave → { id, row, source, text, tags, meta, node, aside, label }
  const choices = new Map(); // chiave → { id, row, source, text, tags, meta, node }
  const partRow = new Map(); // pezzo del sorgente → riga (insieme di forme) a cui appartiene
  const rowParent = []; // union-find sulle forme delle righe
  const rowFind = (i) => { while (rowParent[i] !== i) { rowParent[i] = rowParent[rowParent[i]]; i = rowParent[i]; } return i; };
  const choiceRow = new Map(); // punto di scelta nel sorgente → riga
  const problems = [];
  const visited = new Set();
  let pendingVisits = [];
  let stepLines = [];

  // Risposte alle domande: il vettore dice quale valore del dominio dare a ogni chiamata nuova.
  let vector = [];
  let used = [];
  let sizes = [];
  const answer = (domainOf) => (args, api) => {
    const domain = domainOf(args, api);
    const k = used.length < vector.length ? vector[used.length] : 0;
    used.push(k);
    sizes.push(domain.length);
    return domain[Math.min(k, domain.length - 1)];
  };
  const rt = createStoryRuntime({
    Story,
    json,
    queries: {
      // Un Frammento custodito può essere incastonato dal menu in qualunque momento (NARRATIVA §6.2):
      // alla domanda, chi lo custodiva può averlo ancora o averlo dato a uno dei tre.
      fragment_state: answer(([id], api) => {
        const cur = api.fragmentState(id);
        return cur === 'kept' ? FRAGMENT_OUTCOMES : [cur];
      }),
      nove_minutes: answer(() => COMMANDS.nove_minutes.domain),
    },
    onStep(step) {
      for (const v of pendingVisits) visited.add(v);
      pendingVisits = [];
      if (!step.line) return;
      const key = `${step.line.key}::${step.line.text}::${step.line.tags.join(' # ')}`;
      if (!lines.has(key)) {
        const id = lines.size;
        lines.set(key, { id, row: id, source: step.line.key, text: step.line.text, tags: step.line.tags, meta: step.line.meta, node: step.line.node, aside: step.aside ?? null, label: step.label });
        rowParent.push(id);
      }
      // Due forme sono la stessa riga se hanno in comune un pezzo scritto nel sorgente: un
      // testo, un tag o la chiamata di una funzione (src/story/runtime.js, lineOrigin). Il testo
      // di una funzione vale insieme al punto da cui è chiamata: da due chiamate, due righe.
      // Si guarda a ogni passaggio, non solo al primo: la stessa forma stampata da un'altra
      // chiamata porta pezzi nuovi.
      const id = lines.get(key).id;
      for (const part of step.line.parts ?? []) {
        if (partRow.has(part)) rowParent[rowFind(id)] = rowFind(partRow.get(part));
        else partRow.set(part, id);
      }
      stepLines.push(id);
    },
  });
  const nodes = listNodes(rt.ink);
  const nodeSet = new Set(nodes);
  const visit = rt.ink.VisitContainer.bind(rt.ink);
  const counts = scanCounts(rt.ink);
  // Per dire che cosa non converge: i valori distinti visti per ogni contatore e per ogni variabile.
  const GROWTH_CAP = 32;
  const seenValues = new Map();
  const noteValue = (name, value) => {
    let set = seenValues.get(name);
    if (!set) seenValues.set(name, (set = new Set()));
    if (set.size <= GROWTH_CAP) set.add(value);
  };

  /** Registra le forme delle scelte aperte e restituisce gli id di quelle che vanno a schermo. */
  function noteChoices(open) {
    const shown = [];
    for (const c of open) {
      const key = `${c.key}::${c.text}::${c.tags.join(' # ')}`;
      if (!choices.has(key)) {
        // Le forme di una scelta nascono dallo stesso punto di scelta del sorgente.
        if (!choiceRow.has(c.key)) choiceRow.set(c.key, choices.size);
        choices.set(key, { id: choices.size, row: choiceRow.get(c.key), source: c.key, text: c.text, tags: c.tags, meta: c.meta, node: nodeOfPath(c.key) });
      }
      if (c.inspect === null) shown.push(choices.get(key).id);
    }
    return shown;
  }

  rt.ink.VisitContainer = (container, atStart) => {
    const p = container.path.toString();
    if (nodeSet.has(p)) pendingVisits.push(p);
    return visit(container, atStart);
  };

  function keyOf(snap) {
    const s = JSON.parse(snap);
    const ink = JSON.parse(s.ink);
    for (const flow of Object.values(ink.flows ?? {})) {
      flow.outputStream = [];
      renumberThreads(flow);
    }
    ink.turnIdx = 0;
    ink.turnIndices = {};
    for (const [path, n] of Object.entries(ink.visitCounts ?? {})) {
      const r = counts.rules.get(path);
      if (!r) { delete ink.visitCounts[path]; continue; } // nessuno lo legge
      if (r.exact) { noteValue(`visite ${path} (${r.exact})`, n); continue; }
      ink.visitCounts[path] = r.mod ? (n > 0 ? ((n - 1) % r.mod) + 1 : 0) : Math.min(n, r.clamp);
    }
    for (const [name, value] of Object.entries(ink.variablesState ?? {})) noteValue(`variabile ${name}`, JSON.stringify(value));
    // La pila delle chiamate: un tunnel che non torna (`-> nodo ->` senza `->->`) dentro un giro
    // ripetibile la allunga di un livello a ogni passaggio. Ogni stato si porta dietro la pila
    // intera, quindi lasciarla crescere fino al limite degli stati costa il quadrato degli stati:
    // si ferma qui, alla profondità che nessun copione sano raggiunge.
    deepest = null;
    for (const flow of Object.values(ink.flows ?? {})) {
      for (const t of flow.callstack?.threads ?? []) {
        if ((t.callstack?.length ?? 0) > maxStack && (deepest === null || t.callstack.length > deepest.length)) deepest = t.callstack;
      }
    }
    const frag = FRAGMENT_IDS.map((id) => (scan.queried.has(id) ? s.fragments[id] : (s.fragments[id] === 'missing' ? 'missing' : 'found')));
    return createHash('sha1').update(JSON.stringify([ink, s.log, s.waiting, s.labels, frag, s.ended])).digest('base64');
  }

  /** Tutte le esecuzioni possibili di `run` a partire da `snap`, una per vettore di risposte. */
  function variants(snap, run) {
    const out = [];
    const todo = [[]];
    while (todo.length) {
      vector = todo.pop();
      used = [];
      sizes = [];
      stepLines = [];
      pendingVisits = [];
      rt.restore(snap);
      let value = null;
      let error = null;
      try { value = run(); } catch (err) { error = err.message; }
      for (let i = vector.length; i < used.length; i++) {
        for (let k = 1; k < sizes[i]; k++) todo.push([...used.slice(0, i), k]);
      }
      out.push({ value, error, lines: stepLines.slice(), snap: error ? null : rt.snapshot() });
    }
    return out;
  }

  // Stati.
  const index = new Map(); // chiave → indice
  const parent = [];
  const via = [];
  const succ = []; // per stato: [{ to, lines }]
  const terminals = []; // { state, ending, ok }
  const endings = new Map(); // finale → numero di stati terminali
  const stack = [];
  let truncated = false;
  let overflow = null; // la prima pila delle chiamate oltre `maxStack`: { depth, node, trace }
  let deepest = null; // la pila più profonda dell'ultimo stato letto da keyOf, se supera `maxStack`
  let edgeCount = 0;

  function trace(i, last) {
    const steps = last ? [last] : [];
    for (let s = i; s > 0; s = parent[s]) if (via[s]) steps.push(via[s]);
    return steps.reverse();
  }

  function addState(snap, from, how) {
    const key = keyOf(snap);
    let i = index.get(key);
    if (i === undefined) {
      if (deepest !== null) {
        // Lo stato non si esplora: il grafo oltre questo punto non è visto, e il rapporto dice perché.
        truncated = true;
        if (overflow === null) {
          // Dove restano aperte le chiamate: i nodi in cui i livelli della pila sono fermi.
          const open = new Map();
          for (const f of deepest.slice(0, -1)) { const node = nodeOfPath(f.cPath ?? '') || '(inizio)'; open.set(node, (open.get(node) ?? 0) + 1); }
          const worst = [...open].sort((x, y) => y[1] - x[1])[0];
          overflow = { depth: deepest.length, node: worst?.[0] ?? '(inizio)', trace: trace(from, how) };
        }
        return -1;
      }
      if (index.size >= maxStates) { truncated = true; return -1; }
      i = index.size;
      index.set(key, i);
      parent.push(from);
      via.push(how);
      succ.push([]);
      stack.push({ i, snap });
    }
    return i;
  }

  function follow(i, snap, how, action) {
    for (const r of variants(snap, () => { action(); return rt.next(); })) {
      if (r.error) {
        problems.push({ code: 'errore', message: r.error, trace: trace(i, how) });
        continue;
      }
      const to = addState(r.snap, i, how);
      if (to < 0) continue;
      succ[i].push({ to, lines: r.lines, choices: noteChoices(r.value.choices) });
      edgeCount++;
    }
  }

  function asides(i, snap, pending) {
    const knot = rt.ink.mainContentContainer.namedContent.get(`${ASIDE_PREFIX}${pending.args[0]}`);
    if (!knot) return;
    const name = `${ASIDE_PREFIX}${pending.args[0]}`;
    const subs = [...(knot.namedContent?.keys?.() ?? [])].filter((s) => !AUTO_NAME.test(s));
    for (const path of subs.length ? subs.map((s) => `${name}.${s}`) : [name]) {
      for (const r of variants(snap, () => rt.aside(path))) {
        if (r.error) problems.push({ code: 'errore', message: r.error, trace: trace(i, `a-parte ${path}`) });
      }
    }
  }

  rt.start();
  addState(rt.snapshot(), 0, null);
  while (stack.length) {
    const { i, snap } = stack.pop();
    rt.restore(snap);
    const status = rt.status();
    if (status === 'waiting') {
      const p = rt.pending();
      if (p.name === 'battle') asides(i, snap, p);
      for (const o of COMMANDS[p.name].outcomes) {
        follow(i, snap, `${p.name}(${p.args.join(', ')}) → ${o}`, () => rt.resolve(o));
      }
    } else if (status === 'choice') {
      const open = rt.choices();
      const inspect = open.filter((c) => c.inspect !== null).length;
      if (inspect && inspect !== open.length) {
        problems.push({ code: 'scelte_miste', message: `Scelte di dialogo e ispezioni nello stesso punto: ${open.map((c) => `«${c.text}»`).join(', ')}`, trace: trace(i) });
      }
      noteChoices(open);
      const enabled = open.filter((c) => !c.disabled);
      if (!enabled.length) {
        problems.push({ code: 'vicolo_cieco', message: 'Tutte le scelte aperte sono spente: non si può proseguire.', trace: trace(i) });
      }
      for (const c of enabled) {
        follow(i, snap, c.inspect !== null ? `ispezione «${c.inspect}»` : `scelta «${c.text}»`, () => rt.choose(c.index));
      }
    } else if (status === 'ready') {
      follow(i, snap, null, () => {});
    } else {
      const ending = rt.ending;
      const ok = ending !== null && rt.info.finali.includes(ending);
      terminals.push({ state: i, ending, ok });
      if (ok) endings.set(ending, (endings.get(ending) ?? 0) + 1);
      else {
        problems.push({
          code: 'vicolo_cieco',
          message: ending === null ? 'La storia finisce senza dichiarare un finale con ending("…").' : `La storia finisce sul finale «${ending}», che non è fra quelli dichiarati in «finali».`,
          trace: trace(i),
        });
      }
    }
  }

  // Da ogni stato si deve poter arrivare a un finale dichiarato (nessun ciclo senza uscita).
  const n = index.size;
  const pred = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) for (const e of succ[i]) pred[e.to].push(i);
  const reaches = new Uint8Array(n);
  const queue = terminals.filter((t) => t.ok).map((t) => t.state);
  for (const s of queue) reaches[s] = 1;
  while (queue.length) {
    const s = queue.pop();
    for (const p of pred[s]) if (!reaches[p]) { reaches[p] = 1; queue.push(p); }
  }
  const terminalStates = new Set(terminals.map((t) => t.state));
  const stuck = [];
  for (let i = 0; i < n; i++) if (!reaches[i] && !terminalStates.has(i)) stuck.push(i);

  /**
   * Esiste un cammino dall'inizio a uno stato di `targets` che non mostra nessuna delle forme
   * `ids` (un id, o tutti gli id delle forme di una riga)? Una riga con testo condizionale si
   * evita solo evitando ogni sua forma: chiederlo forma per forma direbbe «evitabile» di una riga
   * che tutti leggono, in una forma o nell'altra.
   * Con `kind = 'choices'` gli id sono quelli di una scelta di dialogo, mostrata all'arrivo nello stato.
   */
  function avoidable(ids, targets, kind = 'lines') {
    const list = Array.isArray(ids) ? ids : [ids];
    const hit = list.length === 1 ? (shown) => shown.includes(list[0]) : (shown) => shown.some((x) => list.includes(x));
    const seen = new Uint8Array(n);
    const todo = [0];
    seen[0] = 1;
    while (todo.length) {
      const s = todo.pop();
      if (targets.has(s)) return true;
      for (const e of succ[s]) {
        if (seen[e.to] || hit(e[kind])) continue;
        seen[e.to] = 1;
        todo.push(e.to);
      }
    }
    return false;
  }

  /**
   * Le forme (id di `lines` o di `choices`) che un cammino dall'inizio a uno stato di `targets`
   * può mostrare: quelle su una transizione da cui `targets` è ancora raggiungibile.
   */
  function showableToward(targets, kind = 'lines') {
    const back = new Uint8Array(n);
    const todo = [...targets];
    for (const s of todo) back[s] = 1;
    while (todo.length) {
      const s = todo.pop();
      for (const p of pred[s]) if (!back[p]) { back[p] = 1; todo.push(p); }
    }
    const shown = new Set();
    for (let i = 0; i < n; i++) for (const e of succ[i]) if (back[e.to]) for (const id of e[kind]) shown.add(id);
    return shown;
  }

  /** Una strada con i passi ripetuti di seguito detti una volta sola: «ispezione «campana» (×32)». */
  const runs = (steps) => {
    const out = [];
    for (const step of steps) {
      const last = out[out.length - 1];
      if (last && last.step === step) last.n += 1;
      else out.push({ step, n: 1 });
    }
    return out.map((r) => (r.n > 1 ? `${r.step} (×${r.n})` : r.step));
  };

  const endingStates = new Map();
  for (const t of terminals) {
    if (!t.ok) continue;
    if (!endingStates.has(t.ending)) endingStates.set(t.ending, new Set());
    endingStates.get(t.ending).add(t.state);
  }

  return {
    info: rt.info,
    scan,
    nodes,
    visited,
    lines: [...lines.values()].map((l) => ({ ...l, row: rowFind(l.id) })),
    choices: [...choices.values()],
    problems,
    truncated,
    sequences: counts.sequences,
    // Contatori e variabili con più di GROWTH_CAP valori distinti: ciò che impedisce agli stati di convergere.
    growth: [
      ...(overflow ? [`pila delle chiamate (oltre ${maxStack} livelli aperti, fermi in ${overflow.node}: un tunnel che non torna con «->->», o funzioni che non tornano; ci si arriva con: ${runs(overflow.trace).slice(-6).join(' › ') || 'l\'inizio'})`] : []),
      ...[...seenValues].filter(([, set]) => set.size > GROWTH_CAP).map(([name]) => name),
    ],
    stackOverflow: overflow,
    maxStack,
    stateCount: n,
    edgeCount,
    maxStates,
    endings,
    endingStates,
    stuck: stuck.map((i) => trace(i)),
    stuckCount: stuck.length,
    avoidable,
    showableToward,
  };
}
