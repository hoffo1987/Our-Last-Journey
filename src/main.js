// Avvio del gioco: crea i servizi del nucleo, li mette in un contesto condiviso dalle scene,
// collega l'input e il ciclo, e apre il titolo.
//
// Contesto delle scene (ctx):
//   bus, scenes, loader, saves, settings, saveStatus, ui (contenitore DOM), stage (canvas),
//   version, applySettings(s), startGame({ resume }), credits()
// I moduli del Gate 2 fase 2 (renderer del diorama, audio, storia) si collegano qui sotto
// tramite `installers`: ognuno riceve il contesto e ascolta il bus.

import { createBus } from './core/bus.js';
import { createSceneManager } from './core/scenes.js';
import { attachInput } from './core/input.js';
import { createLoop } from './core/loop.js';
import { createLoader } from './core/loader.js';
import { createSaveStore, memoryStorage } from './core/save.js';
import { veil } from './ui/dom.js';
import { SCENES, INSTALLERS } from './scenes/index.js';

const VERSION = '0.2.0-gate2';

function pickStorage() {
  try {
    const k = 'solaris-fracta/prova';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return { storage: localStorage, persistent: true };
  } catch {
    // Navigazione privata o storage disabilitato: si gioca, ma senza salvataggi tra le sessioni.
    return { storage: memoryStorage(), persistent: false };
  }
}

async function boot() {
  const bus = createBus();
  const { storage, persistent } = pickStorage();
  const saves = createSaveStore(storage);
  const loader = createLoader({ bus });
  const ui = document.getElementById('ui');
  const stage = document.getElementById('stage');

  const ctx = {
    bus,
    scenes: null,
    loader,
    saves,
    ui,
    stage,
    version: VERSION,
    persistent,
    settings: saves.loadSettings(),
    saveStatus: saves.load(),
    applySettings(s) {
      ctx.settings = saves.saveSettings(s);
      document.body.classList.toggle('meno-lampi', ctx.settings.reduceFlash);
      document.body.classList.toggle('meno-movimento', ctx.settings.reduceMotion);
      bus.emit('settings:changed', { ...ctx.settings });
    },
    async startGame({ resume }) {
      await veil(false, { reduceMotion: ctx.settings.reduceMotion });
      await scenes.go('gioco', { resume });
      await veil(true, { reduceMotion: ctx.settings.reduceMotion });
    },
    async credits() {
      const res = await fetch('assets/credits.json');
      if (!res.ok) throw new Error(`Riconoscimenti non disponibili (HTTP ${res.status})`);
      return res.json();
    },
  };
  const scenes = createSceneManager({ bus, ctx });
  ctx.scenes = scenes;
  ctx.applySettings(ctx.settings);

  for (const install of INSTALLERS) await install(ctx);
  for (const [id, factory] of Object.entries(SCENES)) scenes.register(id, factory);

  attachInput(window, {
    bus,
    onAction(action) {
      // Con una finestra modale aperta i tasti restano alla finestra (focus intrappolato).
      if (document.querySelector('.strato-modale')) return false;
      return scenes.dispatch(action);
    },
  });

  const loop = createLoop({ update: (dt) => scenes.update(dt), render: (alpha) => { scenes.render(alpha); bus.emit('frame', { alpha }); } });
  loop.start();

  // Superficie per il bot di Playwright (Gate 2–4): solo con ?bot=1, in sola lettura.
  if (new URLSearchParams(location.search).has('bot')) {
    const log = [];
    bus.onAny((type, payload) => { if (!type.startsWith('frame')) log.push({ type, payload }); });
    window.__SF__ = Object.freeze({
      version: VERSION,
      scene: () => scenes.currentId,
      busy: () => scenes.busy,
      events: () => log.slice(),
      perf: () => loop.stats(),
      resetPerf: () => loop.resetStats(),
    });
  }

  bus.on('scene:error', ({ id, message }) => console.error(`[scena ${id}] ${message}`));
  await scenes.go('titolo');
  await veil(true, { reduceMotion: ctx.settings.reduceMotion });
}

boot().catch((err) => {
  console.error(err);
  const ui = document.getElementById('ui');
  ui.textContent = '';
  const p = document.createElement('p');
  p.className = 'pannello finestra prosa';
  p.setAttribute('role', 'alert');
  p.textContent = `Il gioco non è riuscito ad avviarsi: ${err.message}`;
  ui.appendChild(p);
  document.getElementById('veil')?.classList.add('aperto');
});
