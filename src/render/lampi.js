// Fotosensibilità (TARGET P5): al massimo tre lampi al secondo, e con «Meno lampi» nessun lampo
// a tutto schermo. Funzioni pure, provate in Node (test/render.lampi.test.js).

/**
 * Limitatore a finestra scorrevole: `consenti(tMs)` dice se a quell'istante può partire un lampo
 * senza superare `max` lampi in `finestraMs`. I tempi devono essere non decrescenti.
 */
export function creaLimitatore({ max = 3, finestraMs = 1000 } = {}) {
  const tempi = new Float64Array(max).fill(-Infinity);
  let i = 0;
  return {
    consenti(tMs) {
      // tempi[i] è il più vecchio dei `max` ultimi lampi concessi.
      if (tMs - tempi[i] < finestraMs) return false;
      tempi[i] = tMs;
      i = (i + 1) % max;
      return true;
    },
    azzera() { tempi.fill(-Infinity); i = 0; },
  };
}

/**
 * Avvicina `attuale` a `bersaglio` senza superare `maxAlSecondo` di variazione: con «Meno lampi»
 * i cambi di luminosità della regia (buio della Cadenza, Eclissi) diventano rampe.
 */
export function rampa(attuale, bersaglio, maxAlSecondo, dt) {
  const passo = maxAlSecondo * dt;
  if (bersaglio > attuale) return Math.min(bersaglio, attuale + passo);
  return Math.max(bersaglio, attuale - passo);
}

/**
 * Conta le variazioni brusche in una serie di luminanze medie (una per frame, in [0, 1]):
 * un salto fra due frame consecutivi di almeno `soglia`. Restituisce il massimo numero di salti
 * in una finestra di un secondo. È la misura usata da e2e/render.mjs.
 */
export function variazioniBruscheAlSecondo(luminanze, fps, soglia = 0.1) {
  const salti = [];
  for (let k = 1; k < luminanze.length; k++) if (Math.abs(luminanze[k] - luminanze[k - 1]) >= soglia) salti.push(k / fps);
  let peggio = 0;
  for (let a = 0, b = 0; b < salti.length; b++) {
    while (salti[b] - salti[a] >= 1) a++;
    peggio = Math.max(peggio, b - a + 1);
  }
  return peggio;
}
