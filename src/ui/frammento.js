// La scelta su un Frammento trovato fuori dalla battaglia (NARRATIVA §6.2: F2 sul parapetto, F3 da
// Brenn). Due righe per lato; «Incastona» apre i tre nomi e il giocatore sceglie a chi va. F3 si sceglie
// senza poterlo leggere: al posto del testo ci sono le righe di tacche della tavola (I.09).
//
// Le parole: il titolo e la riga della Nozione dai dati (src/data/combat/fragments.js), le etichette di
// §6.2 («Incastona …: il testo brucia. Più forte dal prossimo scontro.», «Custodisci: resta nel
// Cantario. … Quando la vista si oscura, terrai leggibile una casella.»), «Indietro» di interfaccia.json.
//
// Tastiera: frecce su e giù fra le scelte, Invio o Spazio per prendere, Esc per tornare ai due lati.

import { h } from './dom.js';
import { rovingFocus } from '../core/input.js';
import { LESSICO_PER_ID } from '../data/lessico.js';
import { tavolaDeiRintocchi } from './pausa.js';

export const ETICHETTE_FRAMMENTO = Object.freeze({
  incastona: 'Incastona: il testo brucia. Più forte dal prossimo scontro.',
  incastonaIn: (nome) => `Incastona in ${nome}: il testo brucia. Più forte dal prossimo scontro.`,
  custodisci: (nozione) => `Custodisci: resta nel Cantario. ${nozione} Quando la vista si oscura, terrai leggibile una casella.`,
  indietro: 'Indietro',
});

/**
 * Il testo incastonato brucia: le parole spariscono dalla fine, un paio ogni 60 ms (§6.2); con
 * «Riduci movimento» sparisce subito. La durata si misura sull'orologio e non si conta in giri di
 * timer: se il browser rallenta i timer (una pagina pesante, una macchina lenta), a ogni giro sparisce
 * qualche parola in più e la durata resta la stessa. Usata anche dalla scelta su F1 in battaglia.
 */
export function bruciaTesto(el, { subito = false, attesa = 0 } = {}) {
  if (subito) { el.textContent = ''; return Promise.resolve(); }
  const parole = el.textContent.split(' ');
  const durata = 60 * Math.ceil(parole.length / 2);
  const t0 = performance.now() + attesa;
  el.classList.add('brucia');
  return new Promise((resolve) => {
    const passo = () => {
      const fatto = Math.min(1, Math.max(0, (performance.now() - t0) / durata));
      const n = Math.min(parole.length - 1, Math.ceil(parole.length * (1 - fatto)));
      el.textContent = n > 0 ? parole.slice(0, n).join(' ') : '';
      if (n > 0) setTimeout(passo, 60);
      else setTimeout(resolve, 200);
    };
    setTimeout(passo, attesa + 60);
  });
}

/** «Testa: resto.» → la testa (fino al primo punto dopo i due punti) in grassetto. */
function etichetta(testo) {
  const i = testo.indexOf(':');
  const fine = testo.indexOf('.', i);
  if (i < 0 || fine < 0) return [testo];
  return [h('strong', {}, testo.slice(0, fine + 1)), testo.slice(fine + 1)];
}

/**
 * Apre la scelta dentro `root`. Risolve con { esito: 'kept' | idEroe }.
 * @param o.frammento  { id, title, notionText }
 * @param o.testo      il testo letto (null per F3, illeggibile)
 * @param o.eroi       [{ id, name }] gli eroi presenti, nell'ordine del party
 * @param o.lessico    (idVoce) => true se la riga del Lessico va mostrata (prima comparsa)
 * @param o.suono      (id) => void
 * @param o.riduci     vero con «Riduci movimento»: il testo incastonato sparisce subito
 */
export function apriSceltaFrammento(root, { frammento, testo, eroi, lessico = () => false, suono = () => {}, riduci = false }) {
  const idTitolo = `frammento-${frammento.id}-titolo`;
  const righe = ['frammento', 'incastona'].filter((v) => lessico(v)).map((v) => h('span', { class: 'lessico-riga' }, LESSICO_PER_ID[v].riga));
  const corpo = testo
    ? h('p', { class: 'prosa frammento-testo' }, testo)
    : tavolaDeiRintocchi();
  const scelte = h('div', { class: 'frammento-scelte', role: 'group', 'aria-labelledby': idTitolo });
  const pannello = h('section', {
    class: 'pannello frammento frammento-fuori', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idTitolo,
    dataset: { frammento: frammento.id, livello: '1' },
  },
  h('h2', { id: idTitolo }, frammento.title),
  righe.length ? h('p', { class: 'frammento-lessico' }, righe) : null,
  corpo,
  scelte);
  root.append(pannello);

  let nav = null;
  let livello = 1;
  let fatto = false;
  let risolvi;
  const promessa = new Promise((r) => { risolvi = r; });

  function bottone(testoB, dati, onClick) {
    const b = h('button', { class: 'pulsante scelta-frammento', type: 'button', dataset: dati }, ...etichetta(testoB));
    b.addEventListener('click', () => { if (!fatto) onClick(); });
    return b;
  }

  async function chiudi(esito) {
    fatto = true;
    suono('ui-conferma');
    if (esito !== 'kept' && testo) await bruciaTesto(corpo, { subito: riduci });
    pannello.remove();
    risolvi({ esito });
  }

  function mostra(voci) {
    scelte.replaceChildren(...voci);
    pannello.dataset.livello = String(livello);
    nav = rovingFocus(scelte, { selector: 'button' });
    scelte.querySelector('button')?.focus({ preventScroll: true });
  }

  function primoLivello() {
    livello = 1;
    mostra([
      bottone(ETICHETTE_FRAMMENTO.incastona, { scelta: 'incastona' }, () => { suono('ui-conferma'); secondoLivello(); }),
      bottone(ETICHETTE_FRAMMENTO.custodisci(frammento.notionText), { scelta: 'custodisci' }, () => chiudi('kept')),
    ]);
  }

  function secondoLivello() {
    livello = 2;
    mostra([
      ...eroi.map((e) => bottone(ETICHETTE_FRAMMENTO.incastonaIn(e.name), { scelta: 'incastona', eroe: e.id }, () => chiudi(e.id))),
      bottone(ETICHETTE_FRAMMENTO.indietro, { indietro: '1' }, () => { suono('ui-annulla'); primoLivello(); }),
    ]);
  }

  primoLivello();

  return {
    promessa,
    element: pannello,
    /** Azioni astratte dell'input: frecce fra le scelte, «annulla» torna ai due lati. */
    handle(action) {
      if (fatto) return true;
      if (action === 'annulla') {
        if (livello === 2) { suono('ui-annulla'); primoLivello(); }
        return true;
      }
      if (action === 'conferma' && !scelte.contains(root.ownerDocument.activeElement)) {
        // Il focus è caduto fuori dalle scelte: lo si riporta dentro.
        scelte.querySelector('button')?.focus({ preventScroll: true });
        return true;
      }
      const ok = nav?.handle(action) ?? false;
      if (ok && (action === 'su' || action === 'giu')) suono('ui-sposta');
      return true;
    },
  };
}
