// Statistica minima per il rapporto: intervalli di confidenza al 95 %.

const Z = 1.959964;

/** Intervallo di Wilson per una proporzione. */
export function wilson(k, n) {
  if (n === 0) return { p: NaN, lo: NaN, hi: NaN, k, n };
  const p = k / n;
  const d = 1 + (Z * Z) / n;
  const c = p + (Z * Z) / (2 * n);
  const h = Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n));
  return { p, lo: Math.max(0, (c - h) / d), hi: Math.min(1, (c + h) / d), k, n };
}

/** Mediana con intervallo al 95 % per statistiche d'ordine (binomiale, approssimazione normale). */
export function medianCI(values) {
  const s = [...values].sort((a, b) => a - b);
  const n = s.length;
  if (n === 0) return { median: NaN, lo: NaN, hi: NaN, n };
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const h = (Z * Math.sqrt(n)) / 2;
  const lo = s[Math.max(0, Math.floor(n / 2 - h))];
  const hi = s[Math.min(n - 1, Math.ceil(n / 2 + h))];
  return { median, lo, hi, n };
}

/** Differenza di due proporzioni indipendenti (Newcombe, da due Wilson). */
export function diffProportions(a, b) {
  const d = a.p - b.p;
  const lo = d - Math.sqrt((a.p - a.lo) ** 2 + (b.hi - b.p) ** 2);
  const hi = d + Math.sqrt((a.hi - a.p) ** 2 + (b.p - b.lo) ** 2);
  return { d, lo, hi };
}

/** Bootstrap (PRNG seedato) del rapporto fra mediane: mediana(a) / mediana(b) − 1. */
export function medianRatioCI(a, b, rng, rounds = 1000) {
  const med = (v) => { const s = [...v].sort((x, y) => x - y); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const point = med(a) / med(b) - 1;
  const out = [];
  const draw = (v) => { const r = new Array(v.length); for (let i = 0; i < v.length; i++) r[i] = v[rng.int(v.length)]; return r; };
  for (let i = 0; i < rounds; i++) out.push(med(draw(a)) / med(draw(b)) - 1);
  out.sort((x, y) => x - y);
  return { ratio: point, lo: out[Math.floor(rounds * 0.025)], hi: out[Math.ceil(rounds * 0.975) - 1] };
}

/** Rapporto fra medie (durate aggregate) con bootstrap indipendente dei due campioni. */
export function sumRatioCI(a, b, rng, rounds = 1000) {
  const sum = (v) => v.reduce((x, y) => x + y, 0);
  const point = sum(a) / a.length / (sum(b) / b.length) - 1;
  const out = [];
  for (let i = 0; i < rounds; i++) {
    let sa = 0, sb = 0;
    for (let j = 0; j < a.length; j++) sa += a[rng.int(a.length)];
    for (let j = 0; j < b.length; j++) sb += b[rng.int(b.length)];
    out.push(sa / a.length / (sb / b.length) - 1);
  }
  out.sort((x, y) => x - y);
  return { ratio: point, lo: out[Math.floor(rounds * 0.025)], hi: out[Math.ceil(rounds * 0.975) - 1] };
}

/**
 * Esito di un target a banda [lo, hi] dato il valore misurato x e il suo intervallo al 95 % [ciLo, ciHi].
 *   pass   il valore puntuale è nella banda;
 *   solid  l'intervallo sta tutto dalla stessa parte delle soglie: l'esito non dipende dal seme.
 * Un esito non «solid» va riportato come «al limite», mai come PASS/FAIL netto.
 */
export function judge(x, ciLo, ciHi, lo, hi) {
  const pass = x >= lo && x <= hi;
  const solid = pass ? ciLo >= lo && ciHi <= hi : ciHi < lo || ciLo > hi;
  return { pass, solid };
}

export const verdictText = (j) => (j == null ? '—' : `${j.pass ? 'PASS' : 'FAIL'}${j.solid ? '' : ' (al limite)'}`);
