// Finestre modali dell'interfaccia: impostazioni, conferma, riconoscimenti.
// Ogni finestra intrappola il focus finché è aperta, si chiude con Esc (azione «annulla»)
// e restituisce il focus all'elemento che l'aveva aperta.

import { h } from './dom.js';
import { rovingFocus } from '../core/input.js';

export function modal(root, panel, { onClose } = {}) {
  const opener = document.activeElement;
  const layer = h('div', { class: 'strato-modale', role: 'presentation' }, panel);
  root.appendChild(layer);
  const focusables = () => [...panel.querySelectorAll('button, input, select, a[href]')].filter((e) => !e.disabled);
  const trap = (e) => {
    if (e.key !== 'Tab') return;
    const list = focusables();
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  };
  panel.addEventListener('keydown', trap);
  let closed = false;
  const close = (value) => {
    if (closed) return;
    closed = true;
    layer.remove();
    if (opener && document.contains(opener)) opener.focus();
    onClose?.(value);
  };
  requestAnimationFrame(() => (focusables()[0] ?? panel).focus());
  return { close, panel };
}

/**
 * Finestra di conferma. Risolve a true/false. Il pulsante sicuro («Annulla») ha il focus per primo
 * quando `pericolosa` è vero: un Invio distratto non cancella nulla.
 */
export function confirmDialog(root, { titolo, testo, conferma = 'Conferma', annulla = 'Annulla', pericolosa = false }) {
  return new Promise((resolve) => {
    const id = `t-${Math.random().toString(36).slice(2, 8)}`;
    const ok = h('button', { class: 'pulsante', type: 'button' }, conferma);
    const no = h('button', { class: 'pulsante', type: 'button' }, annulla);
    const panel = h('section', { class: 'pannello finestra', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': id, tabindex: '-1' },
      h('h2', { id }, titolo),
      ...[].concat(testo).map((t) => h('p', { class: pericolosa ? 'prosa avviso' : 'prosa' }, t)),
      h('div', { class: 'azioni' }, no, ok),
    );
    const m = modal(root, panel, { onClose: (v) => resolve(v === true) });
    ok.addEventListener('click', () => m.close(true));
    no.addEventListener('click', () => m.close(false));
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); m.close(false); } });
    requestAnimationFrame(() => (pericolosa ? no : ok).focus());
  });
}

/** Impostazioni: volume, lampi, movimento, velocità del testo. Salva a ogni modifica. */
export function settingsDialog(root, { settings, onChange }) {
  return new Promise((resolve) => {
    const s = { ...settings };
    const commit = () => { onChange?.({ ...s }); };
    const slider = (key, label, aiuto) => {
      const id = `imp-${key}`;
      const input = h('input', { id, type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(s[key] * 100)), 'aria-describedby': `${id}-a` });
      input.addEventListener('input', () => { s[key] = Number(input.value) / 100; commit(); });
      return h('div', { class: 'riga' }, h('label', { for: id }, label, h('span', { class: 'aiuto', id: `${id}-a` }, aiuto)), input);
    };
    const check = (key, label, aiuto) => {
      const id = `imp-${key}`;
      const input = h('input', { id, type: 'checkbox', checked: s[key], 'aria-describedby': `${id}-a` });
      input.addEventListener('change', () => { s[key] = input.checked; commit(); });
      return h('div', { class: 'riga' }, h('label', { for: id }, label, h('span', { class: 'aiuto', id: `${id}-a` }, aiuto)), input);
    };
    const speedId = 'imp-textSpeed';
    const speed = h('select', { id: speedId },
      ...[['lenta', 'Lenta'], ['normale', 'Normale'], ['istantanea', 'Istantanea']].map(([v, l]) => h('option', { value: v, selected: s.textSpeed === v }, l)));
    speed.addEventListener('change', () => { s.textSpeed = speed.value; commit(); });
    const close = h('button', { class: 'pulsante', type: 'button' }, 'Chiudi');
    const panel = h('section', { class: 'pannello finestra', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'imp-titolo', tabindex: '-1' },
      h('h2', { id: 'imp-titolo' }, 'Impostazioni'),
      slider('musicVolume', 'Musica', 'Volume dei brani.'),
      slider('sfxVolume', 'Effetti sonori', 'Volume di colpi, campane e interfaccia.'),
      check('reduceFlash', 'Meno lampi', 'Attenua i lampi e i bagliori di Infranto, Cadenze e Fase 2.'),
      check('reduceMotion', 'Meno movimento', 'Niente scuotimenti della camera né dissolvenze lunghe.'),
      h('div', { class: 'riga' }, h('label', { for: speedId }, 'Velocità del testo', h('span', { class: 'aiuto' }, 'Quanto in fretta compaiono le battute.')), speed),
      h('div', { class: 'azioni' }, close),
    );
    const m = modal(root, panel, { onClose: () => resolve({ ...s }) });
    close.addEventListener('click', () => m.close());
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); m.close(); } });
  });
}

/** Riconoscimenti: generati dai metadati di provenienza (L4), mai scritti a mano. */
export function creditsDialog(root, credits) {
  return new Promise((resolve) => {
    const close = h('button', { class: 'pulsante', type: 'button' }, 'Chiudi');
    const groups = credits?.voci ?? [];
    const panel = h('section', { class: 'pannello finestra crediti', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cr-titolo', tabindex: '-1' },
      h('h2', { id: 'cr-titolo' }, 'Riconoscimenti'),
      h('p', { class: 'prosa' }, credits?.intro ?? ''),
      h('dl', {}, ...groups.flatMap((g) => [
        h('dt', {}, g.opera),
        h('dd', {}, `${g.autori} — ${g.licenza}`),
        g.fonte ? h('dd', {}, h('a', { href: g.fonte, target: '_blank', rel: 'noopener' }, 'Fonte')) : null,
      ])),
      h('div', { class: 'azioni' }, close),
    );
    const m = modal(root, panel, { onClose: () => resolve() });
    close.addEventListener('click', () => m.close());
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); m.close(); } });
  });
}

export { rovingFocus };
