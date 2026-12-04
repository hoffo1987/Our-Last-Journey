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
  [EV.DAMAGE]: (e) => {
    if (e.absorbedByBarrier) return { sfx: [{ id: 'barriera', gain: 0.6 }, { id: 'colpo', gain: 0.5 }] };
    return one(e.crit ? 'colpo-critico' : 'colpo');
  },
  [EV.KO]: () => one('ko'),
  [EV.COUNTER]: () => one('contrattacco'),
  [EV.BROKEN]: () => one('infranto'),
  [EV.CRACKED]: () => one('risonanza-incrinata'),
  [EV.BARRIER]: () => one('barriera'),
  [EV.SFIATO]: () => one('sfiato'),
  [EV.TIMELINE_DELAY]: () => one('ritardo'),
  [EV.TIMELINE_HASTE]: () => one('anticipo'),
  [EV.CADENZA]: () => ({ sfx: [{ id: 'cadenza' }], duck: { db: CADENZA_DUCK_DB, ms: CADENZA_MS } }),
});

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
