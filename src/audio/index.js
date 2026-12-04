// Installer dell'audio (CONTRATTI §2): crea il motore, lo mette in ctx.audio e lo collega al bus.
// La battaglia, le scene e la storia non chiamano mai l'audio: emettono eventi, e qui si decide
// che suono fare. Se l'audio manca o fallisce, il gioco continua (un problema finisce su
// `audio:problem` e, una volta sola, in console come informazione).

import { EV } from '../combat/events.js';
import { createAudioEngine } from './engine.js';
import { soundsFor } from './combat_map.js';

/** Frequenza dei file consegnati: aprire il contesto alla stessa evita ricampionamenti e tiene interi i punti di loop. */
export const SAMPLE_RATE = 44100;

function browserContext() {
  const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctor) throw new Error('Web Audio non disponibile in questo browser');
  try {
    return new Ctor({ sampleRate: SAMPLE_RATE, latencyHint: 'interactive' });
  } catch {
    return new Ctor(); // browser che non accettano la frequenza richiesta
  }
}

export function install(ctx, { createContext = browserContext, engineOptions = {} } = {}) {
  const { bus } = ctx;
  const engine = createAudioEngine({
    createContext,
    settings: ctx.settings,
    onProblem(p) {
      globalThis.console?.info?.(`[audio] ${p.code}: ${p.detail}`);
      bus.emit('audio:problem', p);
    },
    ...engineOptions,
  });

  ctx.audio = {
    unlock: () => engine.unlock(),
    playCue: (id, opts) => engine.playCue(id, opts),
    stop: (opts) => engine.stop(opts),
    setLayer: (name, on, rampMs) => engine.setLayer(name, on, rampMs),
    duck: (db, ms) => engine.duck(db, ms),
    sfx: (id, opts) => engine.sfx(id, opts),
    state: () => engine.state(),
  };

  bus.on('input:first', () => { engine.unlock(); });
  // `input:first` arriva una volta sola, e quel primo input può non valere come gesto per il browser
  // (Esc; un tocco contato alla pressione e non al rilascio): il contesto nasce sospeso. Finché non
  // è in esecuzione, ogni gesto vero lo riprova; se è già in esecuzione engine.resume() non fa nulla.
  if (globalThis.addEventListener) {
    for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
      globalThis.addEventListener(type, () => engine.resume(), { capture: true, passive: true });
    }
  }
  bus.on('settings:changed', (s) => engine.setVolumes(s));
  bus.on('music:play', ({ cue, fadeMs = 1200 } = {}) => engine.playCue(cue, { fadeMs }));
  bus.on('music:stop', ({ fadeMs = 1200 } = {}) => engine.stop({ fadeMs }));
  bus.on('music:layer', ({ layer, on, rampMs = 2000 } = {}) => engine.setLayer(layer, on, rampMs));
  bus.on('music:duck', ({ db = -6, ms = 0 } = {}) => engine.duck(db, ms));
  bus.on('sfx', ({ id, pan = 0, gain = 1 } = {}) => engine.sfx(id, { pan, gain }));
  for (const type of Object.values(EV)) {
    bus.on(`combat:${type}`, (payload) => engine.perform(soundsFor(type, payload)));
  }

  // I file audio li carica e li decodifica questo modulo (serve l'AudioContext, che nasce al primo
  // input). Il caricatore del nucleo non ha un decodificatore audio e fallirebbe su un gruppo che
  // contiene brani: qui gli si fa saltare le voci di tipo «audio», senza toccare il resto.
  // È un ripiego dichiarato: la strada pulita è un'opzione del caricatore (src/core, CONTRATTI §loader),
  // che non è di questo modulo. Finché resta così, loader.get() di un asset audio dice «non caricato»
  // e loader.bytesLoaded non conta l'audio.
  if (ctx.loader?.loadGroup) {
    const loadGroup = ctx.loader.loadGroup;
    ctx.loader.loadGroup = (manifest, group, onProgress) => loadGroup(
      { ...manifest, assets: manifest.assets.filter((a) => a.type !== 'audio') }, group, onProgress);
  }

  // Il brano del titolo si scarica subito (senza decodificarlo): al primo input parte senza attese.
  // Non si aspetta: l'avvio del gioco non dipende dall'audio.
  engine.prefetch('avvio');

  // Solo per il bot (?bot=1), in sola lettura: lo stato del motore per e2e/audio.mjs.
  if (globalThis.location && new URLSearchParams(globalThis.location.search).has('bot')) {
    globalThis.__SF_AUDIO__ = Object.freeze({ state: () => engine.state() });
  }
  return engine;
}
