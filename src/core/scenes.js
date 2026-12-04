// Gestore delle scene: una macchina a stati finiti con una scena attiva alla volta.
// Una scena è un oggetto con metodi facoltativi:
//   enter(params, ctx)  -> può essere async (caricamenti); la scena è attiva quando risolve
//   exit(ctx)           -> libera risorse e ascoltatori
//   update(dt, ctx)     -> logica a passo fisso
//   render(alpha, ctx)  -> disegno, interpolato
//   onAction(action, ctx) -> input astratto (vedi input.js)
// Le transizioni sono serializzate: una richiesta durante un cambio di scena attende il turno,
// così un doppio Invio non apre due scene.

export function createSceneManager({ bus, ctx = {} } = {}) {
  const registry = new Map();
  let current = null; // { id, scene }
  let queue = Promise.resolve();
  let transitioning = false;

  function register(id, factory) {
    if (registry.has(id)) throw new Error(`Scena già registrata: ${id}`);
    registry.set(id, factory);
  }

  /** Va alla scena `id`. Restituisce una promessa che risolve a scena attiva. */
  function go(id, params = {}) {
    const run = async () => {
      const factory = registry.get(id);
      if (!factory) throw new Error(`Scena sconosciuta: ${id}`);
      transitioning = true;
      const from = current?.id ?? null;
      bus?.emit('scene:leave', { from, to: id });
      try {
        if (current) await current.scene.exit?.(ctx);
        current = null;
        const scene = typeof factory === 'function' ? factory() : factory;
        await scene.enter?.(params, ctx);
        current = { id, scene };
        bus?.emit('scene:enter', { id, from, params });
      } finally {
        transitioning = false;
      }
    };
    const p = queue.then(run, run);
    queue = p.catch((err) => {
      bus?.emit('scene:error', { id, message: String(err?.message ?? err) });
    });
    return p;
  }

  function update(dt) {
    if (!transitioning) current?.scene.update?.(dt, ctx);
  }

  function render(alpha) {
    current?.scene.render?.(alpha, ctx);
  }

  function dispatch(action) {
    if (transitioning || !current) return false;
    const handled = current.scene.onAction?.(action, ctx);
    return handled !== false;
  }

  return {
    register,
    go,
    update,
    render,
    dispatch,
    get currentId() { return current?.id ?? null; },
    get busy() { return transitioning; },
    /** Promessa che risolve quando tutte le transizioni richieste sono finite. */
    settled: () => queue,
  };
}
