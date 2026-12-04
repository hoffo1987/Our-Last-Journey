// Telecamera del diorama: prospettica, a campo stretto e inclinata. Passa da un'inquadratura
// all'altra con un'entrata e un'uscita dolci, segue un attore in esplorazione, deriva piano sul
// titolo. Il piano a fuoco della profondità di campo segue la distanza dal bersaglio.

import { N_POSA, interpola, posaDa, posizioneCamera } from './inquadratura.js';

const RAD = Math.PI / 180;
const APERTURA_BASE = 0.0016;

export function creaCamera({ camera, bokeh }) {
  const posa = new Float64Array(N_POSA); // quella disegnata
  const da = new Float64Array(N_POSA);
  const a = new Float64Array(N_POSA); // l'inquadratura di arrivo, senza deriva
  const base = new Float64Array(N_POSA);
  const pos = [0, 0, 0];
  let t = 1;
  let durata = 0;
  let fine = null;
  let preset = null;
  let seguito = null; // api di un attore
  let limiteX = null; // [min, max] del bersaglio quando segue
  const punto = [0, 0, 0];
  let fovApplicato = -1;
  let avviata = false; // la prima inquadratura è sempre immediata

  function chiudi() {
    const f = fine;
    if (f) { fine = null; f(); }
  }

  /**
   * Passa all'inquadratura `p` (un oggetto di `area.camere`, eventualmente con il bersaglio
   * già spostato) in `ms` millisecondi. La promessa si risolve all'arrivo.
   */
  function imposta(p, { ms = 800 } = {}) {
    chiudi();
    preset = p;
    posaDa(p, base);
    bokeh.uniforms.fascia.value = p.fascia ?? 2.6;
    if (ms <= 0 || !avviata) {
      avviata = true;
      a.set(base); posa.set(base); t = 1;
      return Promise.resolve();
    }
    da.set(posa);
    t = 0;
    durata = ms / 1000;
    return new Promise((ok) => { fine = ok; });
  }

  function aggiorna(dt, tempo, scuotimento, fermo) {
    if (!preset) return;
    a.set(base);
    // In esplorazione il bersaglio insegue l'attore lungo il ponte.
    if (preset.segue && seguito) {
      seguito.position(punto);
      const x = limiteX ? Math.min(limiteX[1], Math.max(limiteX[0], punto[0])) : punto[0];
      base[0] += (x - base[0]) * (t < 1 ? 1 : 1 - Math.exp(-dt * 3.5));
      a[0] = base[0];
    }
    // Sul titolo, una deriva lenta (ferma con «Meno movimento»).
    if (preset.deriva && !fermo) {
      const fase = (tempo / preset.deriva.periodo) * Math.PI * 2;
      a[5] += preset.deriva.imbardata * Math.sin(fase);
      a[0] += preset.deriva.x * Math.sin(fase * 0.5 + 0.8);
    }
    if (t < 1) {
      t = Math.min(1, t + dt / durata);
      interpola(da, a, t, posa);
      if (t >= 1) chiudi();
    } else {
      posa.set(a);
    }
    posizioneCamera(posa, pos);
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(posa[0], posa[1], posa[2]);
    // La scossa sposta l'immagine sul piano dello schermo, dopo aver mirato.
    if (scuotimento[0] !== 0 || scuotimento[1] !== 0) {
      camera.translateX(scuotimento[0]);
      camera.translateY(scuotimento[1]);
    }
    if (posa[6] !== fovApplicato) {
      fovApplicato = posa[6];
      camera.fov = posa[6];
      camera.updateProjectionMatrix();
    }
    bokeh.uniforms.focus.value = posa[3];
    bokeh.uniforms.aperture.value = APERTURA_BASE * posa[7];
  }

  return {
    imposta,
    aggiorna,
    segui(attore, limite = null) { seguito = attore; limiteX = limite; },
    get seguito() { return seguito; },
    get preset() { return preset; },
    get inMovimento() { return t < 1; },
    /** Rotazione attorno alla verticale con cui le figure guardano la telecamera. */
    imbardata: () => posa[5] * RAD,
    /** Allungamento verticale che compensa lo scorcio delle figure dritte viste dall'alto. */
    stiramento: () => Math.min(1.16, 1 / Math.cos(posa[4] * RAD)),
    posa: () => Array.from(posa),
  };
}
