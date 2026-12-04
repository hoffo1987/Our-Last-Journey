// Matematica delle inquadrature: dalla descrizione (bersaglio, distanza, inclinazione, imbardata)
// alla posizione della telecamera, e l'interpolazione fra due inquadrature. Pura, provata in Node.

const RAD = Math.PI / 180;

/** Stato numerico di un'inquadratura: [bx, by, bz, distanza, inclinazione, imbardata, fov, apertura]. */
export const N_POSA = 8;

export function posaDa(preset, out = new Float64Array(N_POSA)) {
  out[0] = preset.bersaglio[0];
  out[1] = preset.bersaglio[1];
  out[2] = preset.bersaglio[2];
  out[3] = preset.distanza;
  out[4] = preset.inclinazione;
  out[5] = preset.imbardata ?? 0;
  out[6] = preset.fov;
  out[7] = preset.apertura ?? 1;
  return out;
}

/** Posizione della telecamera per una posa. Scrive [x, y, z] in `out`. */
export function posizioneCamera(posa, out = [0, 0, 0]) {
  const incl = posa[4] * RAD;
  const imb = posa[5] * RAD;
  const orizz = posa[3] * Math.cos(incl);
  out[0] = posa[0] + orizz * Math.sin(imb);
  out[1] = posa[1] + posa[3] * Math.sin(incl);
  out[2] = posa[2] + orizz * Math.cos(imb);
  return out;
}

/** Entrata e uscita dolci (cubica). */
export function dolce(t) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export function interpola(da, a, t, out) {
  const k = dolce(t);
  for (let i = 0; i < N_POSA; i++) out[i] = da[i] + (a[i] - da[i]) * k;
  return out;
}

/** Altezza in metri del campo visibile alla distanza del bersaglio. */
export function altezzaVisibile(posa) {
  return 2 * posa[3] * Math.tan((posa[6] * RAD) / 2);
}

/** Quanti pixel dello schermo occupa un pixel degli sprite (32 px/m) sul piano a fuoco. */
export function pixelPerTexel(posa, altezzaSchermo, pxPerMetro = 32) {
  return altezzaSchermo / (altezzaVisibile(posa) * pxPerMetro);
}
