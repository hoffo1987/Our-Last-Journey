// Menu di pausa (tasto M), con le sue finestre: Cantario e Lessico. Le parole sono quelle di
// docs/gate0/interfaccia.json (schermate «pausa», «conferma_ricomincia», «cantario_e_archivio»);
// le righe del Lessico e delle Nozioni vengono da NARRATIVA (§12, §6.3).
// Le finestre sono modali (.strato-modale): finché sono aperte la scena non riceve i tasti.

import { h } from './dom.js';
import { modal, confirmDialog, settingsDialog } from './dialogs.js';
import { rovingFocus, actionForKey } from '../core/input.js';
import { FRAGMENTS } from '../data/combat/fragments.js';
import { HEROES } from '../data/combat/heroes.js';
import { LESSICO } from '../data/lessico.js';

export const VOCI_PAUSA = Object.freeze({
  riprendi: 'Riprendi',
  cantario: 'Cantario',
  lessico: 'Lessico',
  impostazioni: 'Impostazioni',
  ricomincia: 'Ricomincia',
  titolo: 'Torna al titolo',
});

const CANTARIO = Object.freeze({ custodito: 'Custodito', incastonato: 'Incastonato in', chiudi: 'Indietro' });
const RICOMINCIA = Object.freeze({
  testo: "Si ricomincia da capo: la partita in corso si cancella. L'archivio dei finali e le impostazioni restano.",
  conferma: 'Ricomincia',
  annulla: 'Annulla',
});

/** Frecce su e giù (e W, S) fra i pulsanti di una finestra. */
function frecce(panel, gruppo) {
  const nav = rovingFocus(gruppo, { selector: 'button' });
  panel.addEventListener('keydown', (e) => {
    const a = actionForKey(e.code);
    if (a === 'su' || a === 'giu') { nav.handle(a); e.preventDefault(); }
  });
  return nav;
}

/** Le righe di tacche della tavola dei rintocchi (F3): sei righe, ogni riga più corta, una settima a metà. */
export function tavolaDeiRintocchi() {
  const righe = [12, 10, 8, 6, 4, 3, 1.5];
  return h('div', { class: 'tavola', 'aria-hidden': 'true' }, righe.map((n) => {
    const r = h('span', { class: 'tavola-riga' });
    r.style.width = `${n * 1.1}rem`;
    return r;
  }));
}

function finestraCantario(root, partita) {
  return new Promise((resolve) => {
    const chiudi = h('button', { class: 'pulsante', type: 'button' }, CANTARIO.chiudi);
    const voci = partita.cantario.map((e) => {
      const f = FRAGMENTS[e.id];
      const stato = e.state === 'incastonato'
        ? `${CANTARIO.incastonato} ${HEROES[e.eroe]?.name ?? e.eroe}`
        : CANTARIO.custodito;
      return h('article', { class: 'voce-cantario', dataset: { id: e.id, stato: e.state } },
        h('h3', {}, e.title),
        h('p', { class: 'stato' }, stato),
        e.state === 'custodito' && f ? h('p', { class: 'nozione' }, f.notionText) : null,
        e.state === 'custodito' && e.illeggibile ? tavolaDeiRintocchi() : null,
        e.text ? h('p', { class: 'prosa' }, e.text) : null);
    });
    const panel = h('section', { class: 'pannello finestra cantario', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cantario-titolo', tabindex: '-1' },
      h('h2', { id: 'cantario-titolo' }, VOCI_PAUSA.cantario),
      ...voci,
      h('div', { class: 'azioni' }, chiudi));
    const m = modal(root, panel, { onClose: () => resolve() });
    chiudi.addEventListener('click', () => m.close());
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); m.close(); } });
  });
}

function finestraLessico(root, partita) {
  return new Promise((resolve) => {
    const chiudi = h('button', { class: 'pulsante', type: 'button' }, CANTARIO.chiudi);
    const viste = LESSICO.filter((v) => partita.lessico.has(v.id));
    const panel = h('section', { class: 'pannello finestra lessico', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lessico-titolo', tabindex: '-1' },
      h('h2', { id: 'lessico-titolo' }, VOCI_PAUSA.lessico),
      h('dl', {}, viste.flatMap((v) => [h('dt', {}, v.termine), h('dd', {}, v.riga)])),
      h('div', { class: 'azioni' }, chiudi));
    const m = modal(root, panel, { onClose: () => resolve() });
    chiudi.addEventListener('click', () => m.close());
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); m.close(); } });
  });
}

/**
 * Apre il menu di pausa. Risolve con 'riprendi', 'titolo' o 'ricomincia' (quest'ultima dopo la
 * conferma). Cantario, Lessico e Impostazioni si aprono sopra e tornano qui.
 */
export function apriPausa(root, { ctx, partita }) {
  return new Promise((resolve) => {
    const voci = ['riprendi', 'cantario', 'lessico', 'impostazioni', 'ricomincia', 'titolo'];
    const pulsanti = voci.map((id) => h('button', { class: 'pulsante', type: 'button', dataset: { voce: id } }, VOCI_PAUSA[id]));
    const gruppo = h('nav', { class: 'menu-pausa', 'aria-label': 'Pausa' }, pulsanti);
    const panel = h('section', { class: 'pannello finestra pausa', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pausa', tabindex: '-1' }, gruppo);
    let esito = 'riprendi';
    const m = modal(root, panel, { onClose: () => resolve(esito) });
    frecce(panel, gruppo);
    const fine = (v) => { esito = v; m.close(v); };
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.code === 'KeyM') { e.stopPropagation(); e.preventDefault(); fine('riprendi'); }
    });
    for (const b of pulsanti) {
      b.addEventListener('click', async () => {
        const v = b.dataset.voce;
        if (v === 'riprendi' || v === 'titolo') return fine(v);
        if (v === 'cantario') await finestraCantario(root, partita);
        else if (v === 'lessico') await finestraLessico(root, partita);
        else if (v === 'impostazioni') await settingsDialog(root, { settings: ctx.settings, onChange: (s) => ctx.applySettings(s) });
        else if (v === 'ricomincia') {
          const ok = await confirmDialog(root, { titolo: RICOMINCIA.conferma, testo: [RICOMINCIA.testo], conferma: RICOMINCIA.conferma, annulla: RICOMINCIA.annulla, pericolosa: true });
          if (ok) return fine('ricomincia');
        }
        b.focus();
      });
    }
  });
}
