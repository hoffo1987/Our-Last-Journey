// Installer della storia (CONTRATTI §4): mette ctx.story e collega il runtime al bus.
// Nessun DOM. La storia compilata arriva dal manifesto degli asset tramite il caricatore del nucleo;
// le convenzioni del copione sono in docs/gate2/STORIA_CONVENZIONI.md.

import { Story } from '../../vendor/inkjs/dist/ink.mjs';
import { createStoryRuntime, StoryError } from './runtime.js';

export const STORY_ASSET_PREFIX = 'storia-';

export function install(ctx, { StoryClass = Story } = {}) {
  const { bus } = ctx;
  let runtime = null;
  let loaded = null;
  const providers = {};

  function emit(type, payload) {
    bus.emit(type, payload);
    // music() e sfx() sono anche inoltrate all'audio, che ascolta solo i propri eventi (CONTRATTI §1).
    if (type !== 'story:command') return;
    if (payload.name === 'music') {
      if (payload.args[0]) bus.emit('music:play', { cue: payload.args[0] });
      else bus.emit('music:stop', {});
    } else if (payload.name === 'sfx') {
      bus.emit('sfx', { id: payload.args[0] });
    }
  }

  function need() {
    if (!runtime) throw new StoryError('Nessuna storia caricata: chiama ctx.story.load(nome) prima.');
    return runtime;
  }

  /** Costruisce il runtime da una storia già compilata (usata da load() e dai banchi di prova). */
  function use(json) {
    runtime = createStoryRuntime({ Story: StoryClass, json, emit, queries: providers });
    loaded = runtime.info.storia;
    return runtime.info;
  }

  ctx.story = {
    /** Carica assets/story/<nome>.json dal manifesto. Va chiamata prima di start() o restore(). */
    async load(name) {
      const manifest = await ctx.loader.loadManifest();
      const id = `${STORY_ASSET_PREFIX}${name}`;
      const entry = manifest.assets.find((a) => a.id === id);
      if (!entry) throw new StoryError(`Il manifesto non contiene «${id}»: manca story/${name}.ink oppure va eseguito node tools/story/build.mjs.`);
      return use(await ctx.loader.load(entry));
    },
    use,
    get loaded() { return loaded; },
    start: (knot) => need().start(knot),
    next: () => need().next(),
    choose: (index) => need().choose(index),
    snapshot: () => need().snapshot(),
    restore: (text) => need().restore(text),
    resolve: (outcome) => need().resolve(outcome),
    pending: () => need().pending(),
    choices: () => need().choices(),
    interact: (id) => need().interact(id),
    aside: (path) => need().aside(path),
    status: () => (runtime ? runtime.status() : 'idle'),
    setFragment: (id, state) => need().setFragment(id, state),
    fragmentState: (id) => need().fragmentState(id),
    /** Risposta del gioco a una domanda del copione (es. nove_minutes). Vale anche per le storie caricate dopo. */
    provide(name, fn) {
      providers[name] = fn;
      runtime?.provide(name, fn);
    },
    get ending() { return runtime ? runtime.ending : null; },
    get info() { return runtime ? runtime.info : null; },
  };

  // Un'interazione nel mondo prende la scelta «ispezione» corrispondente, se è aperta. La scena
  // «gioco», che ha emesso l'evento, chiama poi next() come dopo ogni scelta.
  bus.on('world:interact', ({ id } = {}) => {
    if (runtime && runtime.interact(id)) bus.emit('story:interact', { id });
  });
}
