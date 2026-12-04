// Finestra di dialogo: mostra le battute e le scelte che la storia emette sul bus
// (story:line, story:choice). Non conosce Ink né il copione: riceve testo già pronto e
// restituisce due sole intenzioni, «avanti» e «scelta n». Il testo di gioco arriva tutto
// dagli eventi; qui ci sono solo le etichette di sistema (LABELS).
//
// Regole d'uso (CONTRATTI §5, target P6/P7):
//  - il testo compare alla velocità scelta nelle impostazioni; il primo input lo completa,
//    il secondo va avanti;
//  - le scelte compaiono a testo completo e si usano con frecce + conferma oppure col mouse;
//  - la finestra è aperta solo se ha qualcosa da far leggere o scegliere: con sole interazioni
//    nel mondo e nessuna battuta nuova non si apre, e quando la storia finisce una sola conferma
//    chiude l'ultima battuta;
//  - una battuta è letta quando il giocatore la conferma con «Avanti» oppure prende una delle
//    scelte arrivate con lei: in tutti e due i casi, se dopo non c'è niente da leggere né da
//    scegliere la finestra si chiude da sola e il focus torna al mondo;
//  - una battuta a cui il giocatore ha già risposto non si mostra più: se dopo una scelta
//    arrivano altre scelte senza una battuta nuova (il copione torna a un punto di scelta), la
//    finestra mostra le scelte da sole, senza la battuta di prima sopra. Se quelle scelte hanno
//    bisogno della loro domanda, è il copione a ridirla (STORIA_CONVENZIONI §4). Le scelte che
//    arrivano dopo «Avanti» senza una battuta nuova sono invece di quella battuta, che resta;
//  - un tasto tenuto premuto non fa mai due cose: il tasto che ha completato, fatto avanzare o
//    scelto non attiva più niente finché non è rilasciato, né il pulsante che riceve il focus
//    dentro la finestra né quello del mondo a cui il focus torna quando la finestra si chiude;
//  - il testo visibile è nascosto ai lettori di schermo mentre si scrive: la battuta intera
//    va una volta sola in una regione aria-live. La regione sta accanto al pannello, non dentro,
//    e resta nell'albero di accessibilità anche a finestra chiusa: una regione che compare già
//    piena, insieme al pannello, molti lettori di schermo non la annunciano.
//
// IL CONGEDO (onDismiss): il contratto con la scena
// `onDismiss()` è chiamata una volta ogni volta che la finestra si chiude DOPO un gesto del
// giocatore al suo interno (la conferma di una battuta, oppure una scelta, anche arrivata senza
// battuta) quando quel gesto non porta altro da leggere né da scegliere: restano solo interazioni
// nel mondo, oppure la storia è finita. È il momento della regia che viene dopo la lettura.
// Non è chiamata quando la finestra si chiude perché la storia aspetta un comando del gioco (la
// scena riceve `story:command { waiting: true }`), né quando non si è mai aperta (un giro di sole
// interazioni raggiunto senza passare da una battuta o da una scelta), né per `hide()`.

import { h } from './dom.js';
import { rovingFocus } from '../core/input.js';

/** Caratteri al secondo per ogni valore dell'impostazione textSpeed. */
export const TEXT_SPEEDS = Object.freeze({ lenta: 24, normale: 48, istantanea: Infinity });

/** Etichette di sistema: le sole parole che l'interfaccia aggiunge di suo. */
export const LABELS = Object.freeze({
  region: 'Dialogo',
  next: 'Avanti',
  choices: 'Scelte',
  unavailable: 'non disponibile',
});

/** Quanti caratteri sono visibili dopo `elapsedMs` (pura, testabile). */
export function visibleChars(length, elapsedMs, speed) {
  const cps = TEXT_SPEEDS[speed] ?? TEXT_SPEEDS.normale;
  if (cps === Infinity) return length;
  return Math.max(0, Math.min(length, Math.floor((elapsedMs * cps) / 1000)));
}

/** Testo per i lettori di schermo: nome e battuta insieme. */
export function spokenLine({ speaker, text }) {
  return speaker ? `${speaker}: ${text}` : text;
}

/**
 * @param root      contenitore in cui montare la finestra (di solito ctx.ui)
 * @param bus       bus degli eventi; ascolta story:line, story:choice, story:command (in attesa), story:end
 * @param settings  () => { textSpeed, reduceMotion }
 * @param onAdvance () => void   il giocatore chiede la battuta successiva
 * @param onChoose  (index) => void   il giocatore prende una scelta (indice di story:choice)
 * @param onDismiss () => void   il congedo (vedi in testa al file): dopo un gesto del giocatore
 *                  nella finestra, conferma o scelta, il dialogo non ha altro da chiedere: restano
 *                  solo interazioni nel mondo, oppure la storia è finita
 */
export function createDialogue({ root, bus, settings = () => ({}), onAdvance, onChoose, onDismiss } = {}) {
  const doc = root.ownerDocument;
  const win = doc.defaultView;

  const nameEl = h('p', { class: 'dialogo-nome', 'aria-hidden': 'true' });
  const shownEl = h('span', { class: 'dialogo-visto' });
  const restEl = h('span', { class: 'dialogo-resto' });
  const textEl = h('p', { class: 'dialogo-testo', 'aria-hidden': 'true' }, shownEl, restEl);
  // Fuori dal pannello e mai nascosta: esiste, vuota, prima che arrivi la prima battuta.
  const liveEl = h('div', { class: 'sr-only dialogo-voce', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const choicesEl = h('div', { class: 'dialogo-scelte', role: 'group', 'aria-label': LABELS.choices, hidden: true });
  const nextEl = h('button', { class: 'pulsante dialogo-avanti', type: 'button' }, LABELS.next);
  const box = h('section', { class: 'pannello dialogo', 'aria-label': LABELS.region, hidden: true },
    nameEl, textEl, choicesEl, nextEl);
  root.append(liveEl, box);

  let line = null; // battuta sullo schermo
  let chars = 0; // caratteri visibili
  let startedAt = 0;
  let frame = 0;
  let speakFrame = 0; // annuncio rimandato di un fotogramma (stessa battuta due volte di fila)
  let pending = null; // scelte arrivate mentre il testo si scrive
  let open = null; // scelte sullo schermo: [{ index, text, disabled }]
  let worldOnly = false; // le scelte aperte sono tutte interazioni nel mondo
  let ended = false; // la storia è finita: la battuta sullo schermo è l'ultima
  // Il giocatore ha fatto il suo gesto e si aspetta ciò che segue: false, oppure quale gesto.
  // 'avanti': ha confermato la battuta sullo schermo; 'scelta': ha preso una scelta (la battuta, se c'era, è letta).
  let advancing = false;
  let focusOwed = false; // il focus era su una scelta appena tolta: alla chiusura va restituito
  let nav = null;
  let returnFocus = null;
  let choiceEpoch = 0; // cresce quando delle scelte compaiono o una viene presa
  const counts = { lines: 0, advances: 0, chosen: 0 };

  const instant = () => {
    const s = settings() ?? {};
    return s.reduceMotion === true || s.textSpeed === 'istantanea' || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  };
  const typing = () => line !== null && chars < line.text.length;

  function paint() {
    shownEl.textContent = line.text.slice(0, chars);
    restEl.textContent = line.text.slice(chars);
    box.classList.toggle('scrive', typing());
  }

  function tick(now) {
    frame = 0;
    if (!typing()) return;
    chars = visibleChars(line.text.length, now - startedAt, settings()?.textSpeed);
    paint();
    if (typing()) frame = win.requestAnimationFrame(tick);
    else settled();
  }

  /** Il testo è tutto visibile: è il momento delle scelte. */
  function settled() {
    if (frame) { win.cancelAnimationFrame(frame); frame = 0; }
    chars = line.text.length;
    paint();
    if (pending) { const p = pending; pending = null; renderChoices(p); }
  }

  function focusInside(el) {
    focusOwed = false;
    const active = doc.activeElement;
    if (!box.contains(active) && active && active !== doc.body) returnFocus = active;
    el.focus({ preventScroll: true });
  }

  function show(payload) {
    line = { speaker: payload.speaker ?? '', text: String(payload.text ?? ''), meta: payload.meta ?? {} };
    counts.lines += 1;
    ended = false;
    advancing = false;
    pending = null;
    clearChoices();
    box.hidden = false;
    box.dataset.cat = typeof line.meta.cat === 'string' ? line.meta.cat : '';
    box.classList.toggle('titolo-atto', line.meta.titolo === true);
    box.classList.toggle('senza-nome', line.speaker === '');
    nameEl.textContent = line.speaker;
    nameEl.hidden = line.speaker === '';
    speak(spokenLine(line));
    nextEl.hidden = false;
    if (frame) { win.cancelAnimationFrame(frame); frame = 0; }
    if (instant()) {
      chars = line.text.length;
      paint();
    } else {
      chars = 0;
      startedAt = win.performance.now();
      paint();
      frame = win.requestAnimationFrame(tick);
    }
    focusInside(nextEl);
  }

  /**
   * La battuta intera nella regione aria-live. La regione c'è già (non compare con il pannello),
   * quindi cambiare il testo è l'aggiornamento che il lettore di schermo annuncia. Se la battuta è
   * uguale a quella già nella regione, la si vuota e la si riscrive al fotogramma dopo: scritta
   * nello stesso turno non sarebbe un cambiamento.
   */
  function speak(text) {
    if (speakFrame) { win.cancelAnimationFrame(speakFrame); speakFrame = 0; }
    if (liveEl.textContent !== text) { liveEl.textContent = text; return; }
    liveEl.textContent = '';
    speakFrame = win.requestAnimationFrame(() => { speakFrame = 0; liveEl.textContent = text; });
  }

  function silence() {
    if (speakFrame) { win.cancelAnimationFrame(speakFrame); speakFrame = 0; }
    liveEl.textContent = '';
  }

  /** La battuta sullo schermo è stata letta e non ne arriva un'altra: il pannello la dimentica. */
  function forgetLine() {
    if (frame) { win.cancelAnimationFrame(frame); frame = 0; }
    line = null;
    chars = 0;
    ended = false;
    pending = null;
    nameEl.textContent = '';
    nameEl.hidden = true;
    shownEl.textContent = '';
    restEl.textContent = '';
    silence();
  }

  function clearChoices() {
    open = null;
    worldOnly = false;
    nav = null;
    choicesEl.replaceChildren();
    choicesEl.hidden = true;
  }

  function renderChoices(choices) {
    const visible = choices.filter((c) => !c.inspect);
    if (!visible.length) {
      // Solo ispezioni: il dialogo non offre niente da scegliere, il mondo sì.
      worldOnly = choices.length > 0;
      return;
    }
    open = visible.map((c) => ({ index: c.index, text: c.text, disabled: c.disabled === true }));
    choicesEl.replaceChildren(...open.map((c) => h('button', {
      class: 'pulsante dialogo-scelta',
      type: 'button',
      dataset: { index: String(c.index) },
      // Una scelta spenta resta raggiungibile (si deve poter leggere), ma non si attiva.
      'aria-disabled': c.disabled ? 'true' : null,
    }, c.text, c.disabled ? h('span', { class: 'sr-only' }, ` (${LABELS.unavailable})`) : null)));
    choicesEl.hidden = false;
    nextEl.hidden = true;
    choiceEpoch += 1;
    nav = rovingFocus(choicesEl, { selector: 'button' });
    const first = choicesEl.querySelector('button:not([aria-disabled="true"])') ?? choicesEl.querySelector('button');
    for (const b of choicesEl.querySelectorAll('button')) b.tabIndex = b === first ? 0 : -1;
    focusInside(first);
  }

  function showChoices(payload) {
    const choices = payload.choices ?? [];
    const visible = choices.some((c) => !c.inspect);
    if (!visible && (line === null || advancing)) {
      // Solo interazioni nel mondo e niente da leggere (nessuna battuta, oppure una già confermata):
      // la finestra non ha niente da mostrare e non deve aprirsi né restare aperta. Se il
      // giocatore ci è arrivato con un gesto nella finestra, è un congedo.
      const acted = advancing;
      hide();
      if (acted) onDismiss?.();
      return;
    }
    // Scelte arrivate senza una battuta nuova. Dopo una scelta (il copione è tornato a un punto di
    // scelta) la battuta sullo schermo era la domanda di quella scelta, già letta e già risposta:
    // non si mostra sopra scelte che non sono le sue. Dopo «Avanti» invece resta: sono le scelte
    // di quella battuta, arrivate un passo dopo (una condizione che interroga il gioco, §4).
    if (line !== null && advancing === 'scelta') forgetLine();
    advancing = false;
    if (line === null) {
      // Scelte senza una battuta: la finestra si apre con le sole scelte.
      box.hidden = false;
      box.dataset.cat = '';
      box.classList.remove('titolo-atto', 'scrive');
      box.classList.add('senza-nome');
      nextEl.hidden = true;
    }
    if (typing()) pending = choices;
    else renderChoices(choices);
  }

  /**
   * La storia è finita. Se la battuta sullo schermo è ancora da leggere resta; altrimenti la
   * finestra si chiude, e se a finire la storia è stato un gesto del giocatore (la conferma di
   * una battuta, o una scelta, anche senza battuta) è un congedo.
   */
  function end() {
    if (line !== null && !advancing) { ended = true; return; }
    const acted = advancing;
    hide();
    if (acted) onDismiss?.();
  }

  function hide() {
    if (frame) { win.cancelAnimationFrame(frame); frame = 0; }
    const active = doc.activeElement;
    // Il pulsante della scelta presa non c'è più e il focus è caduto sul documento: è ancora del dialogo.
    const hadFocus = box.contains(active) || (focusOwed && (active === null || active === doc.body));
    focusOwed = false;
    // Niente resta nel pannello chiuso: se si riapre per delle scelte non mostra una battuta vecchia.
    forgetLine();
    advancing = false;
    clearChoices();
    box.hidden = true;
    if (hadFocus && returnFocus && doc.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function choose(index) {
    const c = open?.find((o) => o.index === index);
    if (!c || c.disabled) return false;
    counts.chosen += 1;
    choiceEpoch += 1;
    focusOwed = box.contains(doc.activeElement);
    clearChoices();
    // Chi sceglie ha letto la battuta: se la scelta non porta a un'altra battuta né ad altre
    // scelte di dialogo (solo interazioni nel mondo, o la fine), la finestra si chiude da sola,
    // come dopo «Avanti».
    advancing = 'scelta';
    onChoose?.(index);
    return true;
  }

  /** Il gesto «conferma» sulla battuta: completa il testo, oppure va avanti. */
  function confirm() {
    if (box.hidden) return false;
    if (typing()) { settled(); return true; }
    if (open) return false; // con le scelte aperte si sceglie, non si va avanti
    if (worldOnly || ended) { hide(); onDismiss?.(); return true; }
    if (line === null) return false;
    counts.advances += 1;
    // Da qui la battuta è letta: se ciò che segue non è un'altra battuta né una scelta di dialogo
    // (la storia finisce, restano solo interazioni nel mondo), la finestra si chiude da sola.
    advancing = 'avanti';
    onAdvance?.();
    return true;
  }

  /**
   * Azioni astratte dell'input (core/input.js). Restituisce true se l'azione è stata usata.
   * `event` è il keydown che l'ha prodotta: serve a ricordare quale tasto è ancora premuto.
   */
  function handle(action, event) {
    if (box.hidden) return false;
    if (action === 'conferma') {
      let acted;
      const active = doc.activeElement;
      if (open && !typing()) {
        if (choicesEl.contains(active)) acted = choose(Number(active.dataset.index));
        else { nav.focusFirst(); acted = false; } // focus fuori dalle scelte: prima lo si riporta dentro
      } else acted = confirm();
      if (acted && event?.code) used.add(event.code);
      return true; // la conferma è sempre del dialogo finché è aperto
    }
    if (open && !typing() && nav) return nav.handle(action);
    return false;
  }

  // --- Un tasto, un gesto ---------------------------------------------------------------
  // `down`: tasti di attivazione premuti adesso. `used`: quelli che hanno già fatto il loro
  // gesto e non sono stati ancora rilasciati. Finché un tasto è in `used` non attiva più
  // niente: né per ripetizione, né sul pulsante che ha ricevuto il focus nel frattempo.
  const ACTIVATORS = new Set(['Enter', 'NumpadEnter', 'Space']);
  const down = new Set();
  const used = new Set();
  let guardSeries = false; // il primo clic di una serie ha toccato le scelte

  function onKeyDown(e) {
    if (!ACTIVATORS.has(e.code)) return;
    down.add(e.code);
    // Su un pulsante il browser trasforma Invio e Spazio in un clic. Un tasto che ha già fatto il
    // suo gesto non ne fa un altro finché è premuto, OVUNQUE sia il focus: se quel gesto ha chiuso
    // la finestra, il focus è tornato a un pulsante del mondo e le ripetizioni cadono lì.
    if (used.has(e.code)) { e.preventDefault(); return; }
    // Tenuto premuto dentro la finestra senza aver ancora agito (premuto altrove, focus arrivato dopo).
    if (e.repeat && box.contains(e.target) && e.target.tagName === 'BUTTON') e.preventDefault();
  }
  function onKeyUp(e) {
    // Lo Spazio fa clic al rilascio: se ha già agito alla pressione, quel clic non deve partire,
    // nemmeno sul pulsante del mondo che ha ricevuto il focus nel frattempo.
    if (used.has(e.code)) e.preventDefault();
    down.delete(e.code);
    used.delete(e.code);
  }
  function onBlur() { down.clear(); used.clear(); }

  function onClick(e) {
    const button = e.target.closest?.('button');
    const keyboard = e.detail === 0;
    if (keyboard) {
      if (!button || used.size > 0) return;
      // Il clic viene da un tasto ancora premuto (Invio): da qui al rilascio ha finito.
      for (const code of down) used.add(code);
    }
    // Doppio clic: se il primo ha preso una scelta o le ha fatte comparire, il secondo cade su
    // qualcosa che un attimo prima non c'era e non deve attivarlo.
    if (!keyboard) {
      if (e.detail <= 1) guardSeries = false;
      else if (guardSeries) return;
    }
    const before = choiceEpoch;
    if (button && choicesEl.contains(button)) choose(Number(button.dataset.index));
    else if (!open || typing()) confirm(); // «Avanti», o un punto qualsiasi della finestra
    if (!keyboard && choiceEpoch !== before) guardSeries = true;
  }

  doc.addEventListener('keydown', onKeyDown, true);
  doc.addEventListener('keyup', onKeyUp, true);
  win.addEventListener('blur', onBlur);
  box.addEventListener('click', onClick);

  const offs = bus ? [
    bus.on('story:line', show),
    bus.on('story:choice', showChoices),
    bus.on('story:command', (p) => { if (p.waiting) hide(); }),
    // La fine arriva insieme all'ultima battuta: la finestra resta finché non è stata letta.
    bus.on('story:end', end),
  ] : [];

  return {
    show,
    showChoices,
    hide,
    handle,
    /** Stato leggibile dalle prove e dalla scena. */
    state() {
      return {
        open: !box.hidden,
        typing: typing(),
        speaker: line?.speaker ?? null,
        text: line?.text ?? null,
        shown: line ? line.text.slice(0, chars) : null,
        choices: open ? open.map((c) => ({ ...c })) : null,
        worldOnly,
        ...counts,
      };
    },
    destroy() {
      if (frame) win.cancelAnimationFrame(frame);
      if (speakFrame) win.cancelAnimationFrame(speakFrame);
      liveEl.remove();
      for (const off of offs) off?.();
      doc.removeEventListener('keydown', onKeyDown, true);
      doc.removeEventListener('keyup', onKeyUp, true);
      win.removeEventListener('blur', onBlur);
      box.remove();
    },
    element: box,
  };
}
