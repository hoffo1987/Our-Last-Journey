// Tabella evento → suono (CONTRATTI §0.1: la battaglia non chiama l'audio, emette `combat:<tipo>`).
// Ogni voce è una funzione pura del carico dell'evento e restituisce
//   { sfx: [{ id, gain?, pan?, delayMs? }], duck?: { db, ms } }
// oppure null quando l'evento, in questa fase, non ha un suono suo.
// Gli id sono quelli di SFX in src/data/music/cues.js (lo verifica test/audio.map.test.js).

import { EV } from '../combat/events.js';

/** Durata del suono «cadenza» (ms): per tutta la mossa la musica sta a −6 dB (A5). */
export const CADENZA_MS = 2800;
export const CADENZA_DUCK_DB = -6;

const one = (id, extra = {}) => ({ sfx: [{ id, ...extra }] });

export const COMBAT_MAP = Object.freeze({
  [EV.ENTRANCE]: () => ({ sfx: [{ id: 'colpo-critico' }, { id: 'campana-ponte', gain: 0.5, delayMs: 120 }] }), // NOVE cade dal campanile
  [EV.ACTION]: (e) => (e.unitId === 'nove' ? one('servo') : null),
  [EV.DAMAGE]: (e) => one(e.crit ? 'colpo-critico' : 'colpo'),
  [EV.KO]: () => one('ko'),
  [EV.COUNTER]: () => one('contrattacco'),
  [EV.INFRANTO]: () => one('infranto'),
  // La Risonanza che si crepa (NARRATIVA I.06): «la barra si crepa, con un suono».
  [EV.RESONANCE_REDUCED]: () => one('risonanza-incrinata'),
  // F1 si stacca dalla campana del Campanaro (NARRATIVA I.07): un rintocco piccolo, sotto il suono dell'Infranto.
  [EV.FRAGMENT_FOUND]: () => one('campana-ponte', { gain: 0.6, delayMs: 180 }),
  [EV.SFIATO]: () => one('sfiato'),
  [EV.INDUGIO]: () => one('ritardo'),
  [EV.SPRONE]: () => one('anticipo'),
  [EV.CADENZA]: () => ({ sfx: [{ id: 'cadenza' }], duck: { db: CADENZA_DUCK_DB, ms: CADENZA_MS } }),
});

// Senza suono proprio, per scelta (voce 1b-21): FRAGMENT_DECISION (la conferma la suona l'interfaccia),
// VAMPATA e FRAGMENT_EMBEDDED (manca un effetto dedicato fra i 20 della fase 2a: va nell'inventario del
// Gate 3), INDUGIO_LUCCHETTO (lo dice l'icona sull'Ordito), TELEGRAPH (anche del Rintocco finale: lo
// annuncia l'Ordito), RETRY_POINT e ATTEMPT_LOST (eventi di ripresa e di telemetria).
/** Gli eventi del motore che in questa fase restano senza suono proprio (elenco esplicito, non una svista). */
export const SILENT_EVENTS = Object.freeze(Object.values(EV).filter((t) => !(t in COMBAT_MAP)));

/** Azioni sonore per un evento di battaglia; null se non ce ne sono. Non lancia mai. */
export function soundsFor(type, payload = {}) {
  const fn = COMBAT_MAP[type];
  if (!fn) return null;
  try {
    return fn(payload ?? {}) ?? null;
  } catch {
    return null;
  }
}
