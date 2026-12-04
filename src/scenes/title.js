// Schermata del titolo. Muta dopo ogni finale (beat 25:00): il finale raggiunto è sul <body>
// come data-finale, e lo stile e il diorama ne tengono conto.

import { h, mount, announce } from '../ui/dom.js';
import { confirmDialog, settingsDialog, creditsDialog } from '../ui/dialogs.js';
import { rovingFocus } from '../core/input.js';

const EPIGRAFE = [
  'Da questa parte con virtù discende',
  'che toglie altrui memoria del peccato;',
  'da l’altra d’ogne ben fatto la rende.',
];

const SOTTOTITOLO = {
  null: 'L’Elegia dell’Ottavo Cristallo',
  A: 'Il Mattino',
  B: 'La Veglia',
  C: 'Il Controcanto',
};

export function createTitleScene() {
  let nav = null;
  let root = null;

  return {
    async enter(_params, ctx) {
      root = ctx.ui;
      const status = ctx.saveStatus; // dall'avvio: { status, save?, reason? }
      const save = status.status === 'ok' || status.status === 'ripristinato' ? status.save : null;
      const ending = save?.cantario?.ending ?? null;
      document.body.dataset.finale = ending ?? '';

      const continua = h('button', { class: 'pulsante', type: 'button', disabled: !save || ending !== null },
        'Continua',
        save && ending === null ? h('span', { class: 'nota' }, `Atto ${['I', 'II', 'III'][save.act - 1]} · ${formatTime(save.playtimeMs)}`) : null);
      const nuova = h('button', { class: 'pulsante', type: 'button' }, ending ? 'Ricomincia' : 'Nuova partita');
      const imp = h('button', { class: 'pulsante', type: 'button' }, 'Impostazioni');
      const cred = h('button', { class: 'pulsante', type: 'button' }, 'Riconoscimenti');

      continua.addEventListener('click', () => ctx.startGame({ resume: save }));
      nuova.addEventListener('click', async () => {
        if (save && ending === null) {
          const ok = await confirmDialog(root, {
            titolo: 'Una nuova partita',
            testo: ['C’è già una partita in corso. Cominciarne una nuova la cancella.'],
            conferma: 'Cancella e comincia',
            annulla: 'Torna indietro',
            pericolosa: true,
          });
          if (!ok) return;
        }
        ctx.saves.wipe();
        ctx.startGame({ resume: null });
      });
      imp.addEventListener('click', async () => {
        await settingsDialog(root, { settings: ctx.settings, onChange: (s) => ctx.applySettings(s) });
      });
      cred.addEventListener('click', async () => {
        await creditsDialog(root, await ctx.credits());
      });

      const menu = h('nav', { class: 'pannello menu', 'aria-label': 'Menu principale' }, continua, nuova, imp, cred);
      const avviso = status.status === 'ripristinato'
        ? h('p', { class: 'epigrafe', role: 'status' }, 'L’ultimo salvataggio era danneggiato: ho ripreso quello precedente.')
        : status.status === 'illeggibile'
          ? h('p', { class: 'epigrafe', role: 'status' }, 'Il salvataggio non era leggibile. Una copia è conservata a parte; puoi cominciare una nuova partita.')
          : null;

      mount(root, h('section', { class: 'titolo', 'aria-labelledby': 'titolo-gioco' },
        h('header', {},
          h('h1', { id: 'titolo-gioco' }, 'Solaris Fracta'),
          h('p', { class: 'sottotitolo' }, SOTTOTITOLO[ending] ?? SOTTOTITOLO.null)),
        h('blockquote', { class: 'epigrafe' }, EPIGRAFE.map((v) => [v, h('br')]), h('cite', {}, '— Purgatorio, XXVIII')),
        menu,
        avviso,
        h('p', { class: 'versione' }, `Versione ${ctx.version}`),
      ));
      ctx.bus.emit('music:play', { cue: ending ? `titolo-${ending}` : 'titolo' });
      nav = rovingFocus(menu);
      nav.focusFirst();
      if (!save || ending !== null) nuova.focus();
      announce('Solaris Fracta. Menu principale.');
    },

    onAction(action) {
      return nav?.handle(action) ?? false;
    },

    exit() {
      nav = null;
      root?.replaceChildren();
    },
  };
}

function formatTime(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${String(s).padStart(2, '0')}`;
}
