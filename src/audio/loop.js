// Scelta dei punti di loop e delle varianti: funzioni pure, provate in Node (test/audio.loop.test.js).

/**
 * Punti di loop in secondi per un AudioBufferSourceNode.
 * `loop` viene dai dati generati dalla pipeline: { startSample, endSample, sampleRate } contati sui
 * campioni del file. I secondi si ottengono dividendo per la frequenza del file, così restano giusti
 * anche se il browser ha decodificato a un'altra frequenza. Dati mancanti o incoerenti → file intero.
 */
export function loopPoints(loop, buffer) {
  const whole = { loopStart: 0, loopEnd: buffer.duration };
  if (!loop || !(loop.sampleRate > 0)) return whole;
  const start = Math.max(0, (loop.startSample ?? 0) / loop.sampleRate);
  const end = loop.endSample == null ? buffer.duration : Math.min(buffer.duration, loop.endSample / loop.sampleRate);
  if (!(end > start)) return whole;
  return { loopStart: start, loopEnd: end };
}

/** true se il buffer decodificato ha esattamente i campioni attesi (loop campione-accurato sul file intero). */
export function loopIsSampleExact(loop, buffer) {
  return !!loop && buffer.sampleRate === loop.sampleRate && buffer.length === loop.endSample && (loop.startSample ?? 0) === 0;
}

/**
 * Sceglie una variante fra `count` senza ripetere l'ultima (passi: mai due volte lo stesso campione).
 * `random` restituisce un numero in [0, 1).
 */
export function pickVariant(count, last = -1, random = Math.random) {
  if (!(count > 1)) return 0;
  const r = Math.min(0.999999, Math.max(0, random()));
  if (last < 0 || last >= count) return Math.floor(r * count);
  const i = Math.floor(r * (count - 1));
  return i >= last ? i + 1 : i;
}

/** Tiene in memoria al più `max` brani decodificati: restituisce gli id da liberare (i meno recenti). */
export function evictions(order, keep, max = 2) {
  const out = [];
  const live = order.filter((id) => !keep.includes(id));
  let total = order.length;
  for (const id of live) {
    if (total <= max) break;
    out.push(id);
    total--;
  }
  return out;
}

/**
 * Quale cue suonare per l'id chiesto. Un id che esiste resta com'è; una variante che non esiste
 * ancora («titolo-A», «titolo-B», «titolo-C» dopo un finale) ricade sul brano base togliendo
 * l'ultimo suffisso «-x»; se non esiste neppure quello, null (e il motore tace).
 */
export function resolveCue(id, cues) {
  if (typeof id !== 'string') return null;
  let name = id;
  while (name) {
    if (Object.hasOwn(cues, name)) return name;
    const cut = name.lastIndexOf('-');
    if (cut <= 0) return null;
    name = name.slice(0, cut);
  }
  return null;
}
