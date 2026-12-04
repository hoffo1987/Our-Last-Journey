// Piccolo costruttore di DOM: niente framework, niente innerHTML con testo variabile
// (i testi della storia e dei salvataggi passano sempre da textContent).

/**
 * h('button', { class: 'pulsante', onclick: fn, 'aria-label': '…' }, 'testo', figlio, …)
 * Attributi: `class`, `dataset` (oggetto), `on<evento>` (funzione), booleani (true/false), stringhe.
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }
}

/** Svuota un contenitore e ci mette i figli dati. */
export function mount(container, ...children) {
  container.replaceChildren();
  append(container, children);
  return container;
}

/** Annuncio per i lettori di schermo (regione aria-live). */
export function announce(text) {
  const el = document.getElementById('announcer');
  if (!el) return;
  el.textContent = '';
  // Il cambio in due tempi fa ripetere l'annuncio anche se il testo è uguale al precedente.
  requestAnimationFrame(() => { el.textContent = text; });
}

/** Apre o chiude il velo nero delle dissolvenze; risolve a transizione finita. */
export function veil(open, { reduceMotion = false } = {}) {
  const el = document.getElementById('veil');
  if (!el) return Promise.resolve();
  const want = open ? 'aperto' : '';
  if (el.classList.contains('aperto') === open) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { el.removeEventListener('transitionend', done); resolve(); };
    if (reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.className = want;
      resolve();
      return;
    }
    el.addEventListener('transitionend', done);
    el.className = want;
    setTimeout(done, 700); // rete di sicurezza se transitionend non arriva
  });
}
