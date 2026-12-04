// Bus di eventi sincrono: il solo canale tra motore, scene, audio, VFX e telemetria.
// Nessun modulo chiama direttamente l'audio o il renderer: emette un evento, chi ascolta reagisce.
// Gli eventi di battaglia del motore (src/combat/events.js) passano di qui col prefisso "combat:".

export function createBus() {
  const handlers = new Map(); // tipo -> Set<fn>
  const any = new Set(); // ascoltatori di tutto (telemetria, log del bot)

  function on(type, fn) {
    if (typeof fn !== 'function') throw new TypeError(`Ascoltatore non valido per "${type}"`);
    if (!handlers.has(type)) handlers.set(type, new Set());
    handlers.get(type).add(fn);
    return () => off(type, fn);
  }

  function once(type, fn) {
    const stop = on(type, (payload) => {
      stop();
      fn(payload);
    });
    return stop;
  }

  function off(type, fn) {
    const set = handlers.get(type);
    if (!set) return;
    set.delete(fn);
    if (set.size === 0) handlers.delete(type);
  }

  function onAny(fn) {
    any.add(fn);
    return () => any.delete(fn);
  }

  /**
   * Emette un evento. Un ascoltatore che lancia non ferma gli altri: l'errore va a "bus:error"
   * (e in console), perché un effetto sonoro rotto non deve mai bloccare la battaglia.
   */
  function emit(type, payload = {}) {
    const set = handlers.get(type);
    const list = set ? [...set] : [];
    for (const fn of list) safeCall(fn, payload, type);
    for (const fn of [...any]) safeCall(fn, payload, type, true);
  }

  function safeCall(fn, payload, type, isAny = false) {
    try {
      if (isAny) fn(type, payload);
      else fn(payload);
    } catch (err) {
      if (type === 'bus:error') {
        // Evita la ricorsione: un errore nel gestore degli errori si registra e basta.
        globalThis.console?.error?.('[bus] errore nel gestore di bus:error', err);
        return;
      }
      globalThis.console?.error?.(`[bus] ascoltatore di "${type}" fallito`, err);
      emit('bus:error', { type, message: String(err?.message ?? err) });
    }
  }

  function listenerCount(type) {
    return handlers.get(type)?.size ?? 0;
  }

  return { on, once, off, onAny, emit, listenerCount };
}
