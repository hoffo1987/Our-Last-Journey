// PRNG seedato (sfc32). Lo stato sono quattro interi a 32 bit dentro lo stato di battaglia:
// serializzabile, clonabile, nessuna dipendenza dall'ambiente.

export function seedRng(seed) {
  const s = [0x9e3779b9 | 0, 0x243f6a88 | 0, 0xb7e15162 | 0, seed | 0];
  for (let i = 0; i < 15; i++) nextFloat(s);
  return s;
}

/** Avanza lo stato (array di 4 interi, mutato sul posto) e restituisce un numero in [0, 1). */
export function nextFloat(s) {
  let a = s[0] | 0, b = s[1] | 0, c = s[2] | 0, d = s[3] | 0;
  const t = (((a + b) | 0) + d) | 0;
  d = (d + 1) | 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) | 0;
  c = (c << 21) | (c >>> 11);
  c = (c + t) | 0;
  s[0] = a; s[1] = b; s[2] = c; s[3] = d;
  return (t >>> 0) / 4294967296;
}

/** PRNG indipendente per i bot (mai quello di battaglia). */
export function makeRng(seed) {
  const s = seedRng(seed);
  return {
    float: () => nextFloat(s),
    int: (n) => Math.floor(nextFloat(s) * n),
    pick: (arr) => arr[Math.floor(nextFloat(s) * arr.length)],
  };
}
