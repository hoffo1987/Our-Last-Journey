// Registro dei luoghi del diorama (CONTRATTI §3: loadArea(id) prende i dati da qui).
// La vertical slice ha un solo luogo; la Cattedrale e l'Archivio si aggiungono allo stesso modo.

import { PONTE } from './ponte.js';

export const AREE = Object.freeze({ ponte: PONTE });

export function area(id) {
  const a = AREE[id];
  if (!a) throw new Error(`Luogo sconosciuto: ${id}`);
  return a;
}

export { limita, interazioneVicina, zonaDiBattaglia } from './ponte.js';
