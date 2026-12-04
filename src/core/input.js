// Input astratto (target P7): tastiera completa e mouse. Le scene non leggono mai i tasti:
// ricevono azioni con un nome. I menu sono pulsanti DOM veri (focus, ruoli ARIA, clic),
// quindi il mouse li usa direttamente; questo modulo copre la navigazione da tastiera
// e il primo input che sblocca l'audio.

export const ACTIONS = Object.freeze(['su', 'giu', 'sinistra', 'destra', 'conferma', 'annulla', 'menu', 'info']);

export const DEFAULT_BINDINGS = Object.freeze({
  ArrowUp: 'su', KeyW: 'su',
  ArrowDown: 'giu', KeyS: 'giu',
  ArrowLeft: 'sinistra', KeyA: 'sinistra',
  ArrowRight: 'destra', KeyD: 'destra',
  Enter: 'conferma', Space: 'conferma', KeyZ: 'conferma', NumpadEnter: 'conferma',
  Escape: 'annulla', Backspace: 'annulla', KeyX: 'annulla',
  KeyM: 'menu', Tab: 'info', KeyI: 'info',
});

/** Traduce un codice tasto in azione (pura, testabile). */
export function actionForKey(code, bindings = DEFAULT_BINDINGS) {
  return bindings[code] ?? null;
}

/**
 * Collega l'input a un target DOM. `onAction(name, event)` riceve le azioni;
 * `onFirstInput()` è chiamata una volta sola al primo tasto o clic (sblocco dell'AudioContext).
 * Restituisce una funzione che stacca tutto.
 */
export function attachInput(target, { onAction, onFirstInput, bindings = DEFAULT_BINDINGS, bus } = {}) {
  let first = true;
  const fireFirst = () => {
    if (!first) return;
    first = false;
    onFirstInput?.();
    bus?.emit('input:first', {});
  };

  const onKey = (e) => {
    fireFirst();
    if (e.repeat && !['su', 'giu', 'sinistra', 'destra'].includes(actionForKey(e.code, bindings))) return;
    const action = actionForKey(e.code, bindings);
    if (!action) return;
    // Dentro un campo di testo i tasti restano al campo.
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    // Su un pulsante, Invio e Spazio li gestisce il browser come clic: non duplicare.
    if (tag === 'BUTTON' && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space')) return;
    // Tab è "info" solo se nessun elemento interattivo ha il focus: altrimenti resta navigazione.
    if (e.code === 'Tab' && tag && tag !== 'BODY') return;
    const handled = onAction?.(action, e);
    if (handled !== false) e.preventDefault();
  };
  const onPointer = () => fireFirst();

  target.addEventListener('keydown', onKey);
  target.addEventListener('pointerdown', onPointer, { capture: true });
  return () => {
    target.removeEventListener('keydown', onKey);
    target.removeEventListener('pointerdown', onPointer, { capture: true });
  };
}

/**
 * Navigazione da tastiera in un gruppo di pulsanti (menu di battaglia, titolo, scelte).
 * Focus "roving": un solo elemento del gruppo è tabbabile; frecce e WASD spostano il focus.
 */
export function rovingFocus(container, { selector = 'button:not([disabled])', orientation = 'vertical', wrap = true } = {}) {
  const items = () => [...container.querySelectorAll(selector)];
  const setTabbable = (el) => {
    for (const it of items()) it.tabIndex = it === el ? 0 : -1;
  };
  const move = (delta) => {
    const list = items();
    if (!list.length) return false;
    const i = Math.max(0, list.indexOf(container.ownerDocument.activeElement));
    let j = i + delta;
    if (wrap) j = (j + list.length) % list.length;
    else j = Math.min(list.length - 1, Math.max(0, j));
    list[j].focus();
    setTabbable(list[j]);
    return true;
  };
  const prevKey = orientation === 'horizontal' ? 'sinistra' : 'su';
  const nextKey = orientation === 'horizontal' ? 'destra' : 'giu';
  const first = items()[0];
  if (first) setTabbable(first);
  return {
    focusFirst() {
      const f = items()[0];
      if (f) { f.focus(); setTabbable(f); }
    },
    /** Da chiamare con le azioni astratte; restituisce true se l'azione è stata usata. */
    handle(action) {
      if (action === prevKey) return move(-1);
      if (action === nextKey) return move(+1);
      if (action === 'conferma') {
        const el = container.ownerDocument.activeElement;
        if (el && container.contains(el) && el.matches(selector)) { el.click(); return true; }
      }
      return false;
    },
  };
}
