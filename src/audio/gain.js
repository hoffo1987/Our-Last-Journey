// Calcoli di guadagno del motore audio: funzioni pure, provate in Node (test/audio.gain.test.js).

export const DUCK_ATTACK_MS = 60;
export const DUCK_RELEASE_MS = 300;

export function dbToGain(db) {
  return 10 ** (db / 20);
}

export function gainToDb(gain) {
  return gain > 0 ? 20 * Math.log10(gain) : -Infinity;
}

/**
 * Cursore del volume (0–1) → guadagno lineare. La curva è quadratica: a metà corsa il suono è
 * circa −12 dB, che all'orecchio è «metà», mentre una curva lineare sembrerebbe quasi immobile
 * nella parte alta. 0 è silenzio vero, 1 è il livello a cui i file sono stati misurati.
 */
export function volumeToGain(volume) {
  const v = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0;
  return v * v;
}

/**
 * Piano del ducking (A5): la musica scende a `db` in DUCK_ATTACK_MS, resta lì fino a `ms` dall'inizio,
 * poi risale in DUCK_RELEASE_MS. Restituisce i punti { t (secondi dall'inizio), gain } della rampa.
 * Un `db` positivo o non valido non alza mai la musica: il ducking abbassa soltanto.
 */
export function duckPlan(db = -6, ms = 0, { attackMs = DUCK_ATTACK_MS, releaseMs = DUCK_RELEASE_MS } = {}) {
  const depth = Number.isFinite(db) ? Math.min(0, db) : -6;
  const hold = Math.max(Number.isFinite(ms) ? ms : 0, attackMs);
  const gain = dbToGain(depth);
  return [
    { t: 0, gain: 1 },
    { t: attackMs / 1000, gain },
    { t: hold / 1000, gain },
    { t: (hold + releaseMs) / 1000, gain: 1 },
  ];
}

/** Guadagno di un effetto: quello della tabella per quello chiesto da chi lo emette, mai sopra 2 (+6 dB). */
export function sfxGain(tableGain = 1, requested = 1) {
  const g = (Number.isFinite(tableGain) ? tableGain : 1) * (Number.isFinite(requested) ? requested : 1);
  return Math.min(2, Math.max(0, g));
}

/** Panorama limitato a [-1, 1]; un valore non valido è il centro. */
export function clampPan(pan) {
  return Number.isFinite(pan) ? Math.min(1, Math.max(-1, pan)) : 0;
}

/**
 * Limitatore di sicurezza sull'uscita (DynamicsCompressorNode). La soglia a −3 dBFS sta sopra il
 * picco della musica ai volumi di default (−1 dBTP dei file, A2, meno 3,9 dB del bus) e sopra il picco
 * misurato di ogni effetto: lavora solo quando musica ed effetti si sommano. I 3 dB di margine
 * servono al transitorio: nella prova peggiore di e2e/audio.mjs l'uscita supera la soglia di circa 2 dB
 * prima che il compressore chiuda.
 */
export const LIMITER = Object.freeze({ thresholdDb: -3, kneeDb: 0, ratio: 20, attackS: 0.001, releaseS: 0.1 });

/**
 * Guadagno di recupero che il compressore Web Audio applica da sé (specifica: il reciproco del
 * guadagno della curva a fondo scala, elevato a 0,6). Il motore lo toglie con un guadagno a valle,
 * così sotto la soglia l'uscita è al livello dei file. Con ginocchio 0 la curva a 0 dBFS vale
 * soglia·(1 − 1/rapporto) dB.
 */
export function limiterMakeupDb({ thresholdDb, ratio } = LIMITER) {
  return -0.6 * thresholdDb * (1 - 1 / ratio);
}
