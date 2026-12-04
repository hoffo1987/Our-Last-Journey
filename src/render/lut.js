// LUT di colore per atto (CONTRATTI §3: setLut). Le curve sono funzioni pure, scritte qui; da
// queste `lut_build.mjs` genera i file .cube in assets/textures/lut/, che il renderer carica con
// LUTCubeLoader. Tutto il modulo gira anche in Node (test/render.lut.test.js).
//
// La LUT si applica dopo la conversione a sRGB (LUTPass è l'ultimo passo): ingressi e uscite
// sono valori sRGB in [0, 1].

export const LATO_LUT = 17;

const LUMA = [0.2126, 0.7152, 0.0722];
const blocca = (v) => Math.min(1, Math.max(0, v));
const misto = (a, b, t) => a + (b - a) * t;
const luma = (r, g, b) => r * LUMA[0] + g * LUMA[1] + b * LUMA[2];
/** Curva a S attorno a 0,5: k = 0 è l'identità, k = 1 è smoothstep. */
const contrasto = (v, k) => misto(v, v * v * (3 - 2 * v), k);

/**
 * Ricetta di un atto: tinta delle ombre e delle luci (split toning), saturazione, contrasto,
 * alzata del nero. `ombre` e `luci` sono moltiplicatori RGB pesati con la luminanza.
 */
export const RICETTE = Object.freeze({
  // Atto I, il Ponte al vespro: ombre indaco, luci ambrate, colori pieni.
  atto1: Object.freeze({ ombre: [0.90, 0.94, 1.14], luci: [1.07, 1.0, 0.90], saturazione: 1.10, contrasto: 0.30, nero: [0.012, 0.010, 0.030] }),
  // Atto II, la Cattedrale di quarzo: ombre turchesi, luci fredde, un velo di desaturazione.
  atto2: Object.freeze({ ombre: [0.86, 1.04, 1.10], luci: [0.96, 1.01, 1.06], saturazione: 0.90, contrasto: 0.22, nero: [0.008, 0.022, 0.028] }),
  // Atto III, l'Archivio e l'altare: ombre cremisi, luci d'oro pallido, contrasto duro.
  atto3: Object.freeze({ ombre: [1.12, 0.88, 0.92], luci: [1.05, 1.0, 0.86], saturazione: 0.82, contrasto: 0.55, nero: [0.026, 0.006, 0.012] }),
});

/** Applica la ricetta `nome` a un colore sRGB. Scrive in `out` e lo restituisce. */
export function grada(nome, r, g, b, out = [0, 0, 0]) {
  const q = RICETTE[nome];
  if (!q) throw new Error(`LUT sconosciuta: ${nome}`);
  const y = luma(r, g, b);
  const pesoOmbre = (1 - y) * (1 - y);
  const pesoLuci = y * y;
  const c = [r, g, b];
  for (let i = 0; i < 3; i++) {
    let v = c[i] * (1 + (q.ombre[i] - 1) * pesoOmbre + (q.luci[i] - 1) * pesoLuci);
    v = contrasto(blocca(v), q.contrasto);
    c[i] = v;
  }
  const y2 = luma(c[0], c[1], c[2]);
  for (let i = 0; i < 3; i++) {
    const v = misto(y2, c[i], q.saturazione);
    out[i] = blocca(q.nero[i] + v * (1 - q.nero[i]));
  }
  return out;
}

/** Testo di un file .cube (formato Adobe/Resolve: il rosso varia per primo). */
export function testoCube(nome, lato = LATO_LUT) {
  const righe = [
    `TITLE "Solaris Fracta - ${nome}"`,
    '# Generata da src/render/lut_build.mjs con le ricette di src/render/lut.js. Non modificare a mano.',
    `LUT_3D_SIZE ${lato}`,
    'DOMAIN_MIN 0.0 0.0 0.0',
    'DOMAIN_MAX 1.0 1.0 1.0',
  ];
  const out = [0, 0, 0];
  const n = lato - 1;
  for (let b = 0; b < lato; b++) for (let g = 0; g < lato; g++) for (let r = 0; r < lato; r++) {
    grada(nome, r / n, g / n, b / n, out);
    righe.push(`${out[0].toFixed(5)} ${out[1].toFixed(5)} ${out[2].toFixed(5)}`);
  }
  return `${righe.join('\n')}\n`;
}

/**
 * Mescola due tabelle RGBA della stessa misura in `dest` (per le transizioni fra LUT).
 * Nessuna allocazione: `dest` è riusata a ogni frame della transizione.
 */
export function mescolaTabelle(a, b, t, dest) {
  const n = dest.length;
  if (a.length !== n || b.length !== n) throw new Error('Tabelle LUT di misura diversa');
  for (let i = 0; i < n; i++) dest[i] = a[i] + (b[i] - a[i]) * t;
  return dest;
}
