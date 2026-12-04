// Analisi dei lampi (TARGET P5, WCAG 2.2 criterio 2.3.1): implementazione nostra dell'algoritmo
// descritto in docs/gate0/TARGET.md §6, pixel per pixel. Modulo puro: gira in Node e nel browser
// (e2e/render.mjs lo importa nella pagina e gli passa i fotogrammi del gioco a 60 fps).
//
//   const a = creaAnalisi(larghezza, altezza);        // 60 fotogrammi = un secondo
//   a.fotogramma(rgba);                               // Uint8ClampedArray RGBA, uno per fotogramma
//   a.esito();                                        // { violazione, generale, rosso, … }
//   a.mappa();                                        // dove sono i pixel marcati
//
// Definizioni applicate:
//  - luminanza relativa L = 0,2126 R + 0,7152 G + 0,0722 B con R, G, B linearizzati da sRGB;
//  - transizione generale: variazione di L di almeno 0,10 rispetto all'ultimo estremo opposto,
//    con il più scuro dei due stati sotto 0,80;
//  - transizione rossa: variazione fra due stati di cui uno ha R/(R+G+B) ≥ 0,8 (valori lineari)
//    e la cui distanza nel diagramma CIE 1976 UCS (u′, v′) supera 0,2. Lo stato «non rosso» di
//    confronto è l'ultimo colore non rosso visto dal pixel; il nero puro, che non ha cromaticità,
//    prende quella del bianco D65;
//  - lampo: coppia di transizioni opposte dello stesso tipo. Le transizioni di un pixel si
//    alternano per costruzione, quindi «più di 3 lampi in un secondo» vuol dire almeno 8
//    transizioni nei 60 fotogrammi della finestra;
//  - area: rettangolo largo e alto un terzo del fotogramma, fatto scorrere a passi di 1/12 dei
//    suoi lati; violazione se in una posizione i pixel marcati superano il 25 % del rettangolo.
//
// Da riga di comando: node tools/lampi/analisi.mjs   → esegue i sette vettori di prova di TARGET
// e termina con codice 0 solo se danno tutti l'esito atteso.

const SOGLIA_L = 0.10;
const TETTO_SCURO = 0.80;
const ROSSO_MIN = 0.8;
const DISTANZA_UV = 0.2;
const TRANSIZIONI = 8; // più di 3 lampi = almeno 4 coppie
const QUOTA_AREA = 0.25;
const MAI = -100000;

const LINEARE = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LINEARE[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

// Cromaticità (u′, v′) di un colore sRGB a 8 bit; scrive in `uv`.
const uv = new Float64Array(2);
function cromaticita(r8, g8, b8) {
  const r = LINEARE[r8];
  const g = LINEARE[g8];
  const b = LINEARE[b8];
  const X = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b;
  const Y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b;
  const Z = 0.0193339 * r + 0.1191920 * g + 0.9503041 * b;
  const d = X + 15 * Y + 3 * Z;
  if (d < 1e-9) { uv[0] = 0.19783; uv[1] = 0.46832; return; } // nero: cromaticità del bianco D65
  uv[0] = (4 * X) / d;
  uv[1] = (9 * Y) / d;
}

export function creaAnalisi(larghezza, altezza, { fps = 60 } = {}) {
  const n = larghezza * altezza;
  const finestra = fps; // fotogrammi in un secondo
  // Luminanza: ultimo estremo e verso dell'ultima transizione (0 = ancora nessuna).
  const estremo = new Float32Array(n);
  const minimo = new Float32Array(n);
  const massimo = new Float32Array(n);
  const verso = new Int8Array(n);
  // Ultime TRANSIZIONI transizioni di ogni pixel (anello di numeri di fotogramma).
  const tempiL = new Int32Array(n * TRANSIZIONI).fill(MAI);
  const capoL = new Uint8Array(n);
  // Rosso: stato (1 = nel rosso), colore di confronto, anello delle transizioni.
  const nelRosso = new Uint8Array(n);
  const riferimento = new Uint8Array(n * 3);
  const uvRosso = new Float32Array(n * 2);
  const tempiR = new Int32Array(n * TRANSIZIONI).fill(MAI);
  const capoR = new Uint8Array(n);
  let rossiVisti = false;
  // Pixel marcati almeno una volta (lampi generali): per vedere dove un effetto lampeggia.
  const maiMarcato = new Uint8Array(n);
  // Area: immagine integrale dei pixel marcati, riusata.
  const integrale = new Uint32Array((larghezza + 1) * (altezza + 1));
  const rw = Math.max(1, Math.round(larghezza / 3));
  const rh = Math.max(1, Math.round(altezza / 3));
  const passoX = Math.max(1, Math.floor(rw / 12));
  const passoY = Math.max(1, Math.floor(rh / 12));

  let f = -1;
  const esito = {
    fotogrammi: 0,
    generale: { violazione: false, coperturaMax: 0, fotogramma: -1, rettangolo: null, pixelMarcatiMax: 0 },
    rosso: { violazione: false, coperturaMax: 0, fotogramma: -1, rettangolo: null, pixelMarcatiMax: 0 },
    transizioniMaxInUnSecondo: 0,
  };

  // Copertura massima del rettangolo scorrevole per i pixel con almeno 8 transizioni nella
  // finestra che finisce al fotogramma corrente.
  function area(tempi, capo, dove, mappa = null) {
    const limite = f - finestra + 1;
    let marcati = 0;
    const W = larghezza + 1;
    for (let y = 0; y < altezza; y++) {
      let riga = 0;
      const base = (y + 1) * W;
      for (let x = 0; x < larghezza; x++) {
        const p = y * larghezza + x;
        // capo[p] è la casella della transizione più vecchia fra le ultime otto.
        if (tempi[p * TRANSIZIONI + capo[p]] >= limite) { riga++; marcati++; if (mappa) mappa[p] = 1; }
        integrale[base + x + 1] = integrale[base - W + x + 1] + riga;
      }
    }
    if (marcati > dove.pixelMarcatiMax) dove.pixelMarcatiMax = marcati;
    if (!marcati) return;
    const superficie = rw * rh;
    for (let y = 0; y + rh <= altezza; y += passoY) {
      for (let x = 0; x + rw <= larghezza; x += passoX) {
        const s = integrale[(y + rh) * W + x + rw] - integrale[y * W + x + rw] - integrale[(y + rh) * W + x] + integrale[y * W + x];
        const quota = s / superficie;
        if (quota > dove.coperturaMax) {
          dove.coperturaMax = quota;
          dove.fotogramma = f;
          dove.rettangolo = [x, y, rw, rh];
        }
      }
    }
    if (dove.coperturaMax > QUOTA_AREA) dove.violazione = true;
  }

  function fotogramma(rgba) {
    if (rgba.length < n * 4) throw new Error(`Fotogramma di ${rgba.length} byte, attesi ${n * 4}`);
    f++;
    let nuoveL = false;
    let nuoveR = false;
    for (let p = 0, q = 0; p < n; p++, q += 4) {
      const r8 = rgba[q];
      const g8 = rgba[q + 1];
      const b8 = rgba[q + 2];
      const r = LINEARE[r8];
      const g = LINEARE[g8];
      const b = LINEARE[b8];
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      // — Lampi generali —
      if (f === 0) {
        estremo[p] = minimo[p] = massimo[p] = L;
      } else {
        const v = verso[p];
        let scatta = 0;
        if (v === 0) {
          if (L < minimo[p]) minimo[p] = L;
          if (L > massimo[p]) massimo[p] = L;
          if (L - minimo[p] >= SOGLIA_L && minimo[p] < TETTO_SCURO) scatta = 1;
          else if (massimo[p] - L >= SOGLIA_L && L < TETTO_SCURO) scatta = -1;
        } else if (v > 0) {
          if (L > estremo[p]) estremo[p] = L;
          else if (estremo[p] - L >= SOGLIA_L && L < TETTO_SCURO) scatta = -1;
        } else if (L < estremo[p]) estremo[p] = L;
        else if (L - estremo[p] >= SOGLIA_L && estremo[p] < TETTO_SCURO) scatta = 1;
        if (scatta) {
          verso[p] = scatta;
          estremo[p] = L;
          const k = p * TRANSIZIONI;
          tempiL[k + capoL[p]] = f;
          capoL[p] = (capoL[p] + 1) % TRANSIZIONI;
          nuoveL = true;
          // Quante delle ultime otto cadono nell'ultimo secondo (solo per il resoconto).
          if (esito.transizioniMaxInUnSecondo < TRANSIZIONI) {
            let c = 0;
            for (let j = 0; j < TRANSIZIONI; j++) if (tempiL[k + j] > f - finestra) c++;
            if (c > esito.transizioniMaxInUnSecondo) esito.transizioniMaxInUnSecondo = c;
          }
        }
      }

      // — Lampi rossi —
      const somma = r + g + b;
      const rosso = somma > 0 && r / somma >= ROSSO_MIN;
      if (rosso || nelRosso[p]) {
        rossiVisti = true;
        const k3 = p * 3;
        const k2 = p * 2;
        cromaticita(r8, g8, b8);
        const u = uv[0];
        const w = uv[1];
        let scatta = false;
        if (!nelRosso[p]) {
          // Entra nel rosso se è abbastanza lontano dall'ultimo colore non rosso.
          if (f === 0) {
            nelRosso[p] = 1;
          } else {
            cromaticita(riferimento[k3], riferimento[k3 + 1], riferimento[k3 + 2]);
            if (Math.hypot(u - uv[0], w - uv[1]) > DISTANZA_UV) { nelRosso[p] = 1; scatta = true; }
          }
          if (nelRosso[p]) { uvRosso[k2] = u; uvRosso[k2 + 1] = w; }
        } else if (rosso) {
          uvRosso[k2] = u; uvRosso[k2 + 1] = w;
        } else if (Math.hypot(u - uvRosso[k2], w - uvRosso[k2 + 1]) > DISTANZA_UV) {
          nelRosso[p] = 0;
          scatta = true;
        }
        if (scatta) {
          const k = p * TRANSIZIONI;
          tempiR[k + capoR[p]] = f;
          capoR[p] = (capoR[p] + 1) % TRANSIZIONI;
          nuoveR = true;
        }
      }
      if (!nelRosso[p]) {
        const k3 = p * 3;
        riferimento[k3] = r8; riferimento[k3 + 1] = g8; riferimento[k3 + 2] = b8;
      }
    }
    // L'insieme dei pixel marcati cresce solo quando arriva una transizione nuova: basta
    // rifare il conto dell'area in quei fotogrammi.
    if (nuoveL) area(tempiL, capoL, esito.generale, maiMarcato);
    if (nuoveR && rossiVisti) area(tempiR, capoR, esito.rosso);
    esito.fotogrammi = f + 1;
  }

  return {
    fotogramma,
    /** Mappa (1 byte per pixel) dei pixel che in almeno una finestra hanno avuto più di 3 lampi generali. */
    mappa: () => maiMarcato,
    /** Esito fin qui. `violazione` è vera se lo è quella generale o quella rossa. */
    esito() {
      return {
        fotogrammi: esito.fotogrammi,
        violazione: esito.generale.violazione || esito.rosso.violazione,
        generale: { ...esito.generale },
        rosso: { ...esito.rosso },
        transizioniMaxInUnSecondo: esito.transizioniMaxInUnSecondo,
        rettangolo: [rw, rh],
      };
    },
  };
}

// — Vettori di prova (TARGET §6, punto 6) —

function riempi(buf, w, h, colore, x0 = 0, y0 = 0, x1 = w, y1 = h) {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const q = (y * w + x) * 4;
      buf[q] = colore[0]; buf[q + 1] = colore[1]; buf[q + 2] = colore[2]; buf[q + 3] = 255;
    }
  }
}

/** Valore sRGB a 8 bit che dà la luminanza relativa `L` su un grigio. */
function grigio(L) {
  const c = L <= 0.0031308 ? L * 12.92 : 1.055 * L ** (1 / 2.4) - 0.055;
  const v = Math.round(c * 255);
  return [v, v, v];
}

// Alternanza a `lampi` lampi al secondo: il fotogramma k è «acceso» nella prima metà di ogni periodo.
const acceso = (k, lampi) => ((k * lampi * 2) / 60) % 2 < 1;

export const VETTORI = Object.freeze([
  { nome: 'fotogramma intero nero/bianco, 5 lampi al secondo', atteso: { generale: true, rosso: false },
    disegna(buf, w, h, k) { riempi(buf, w, h, acceso(k, 5) ? [255, 255, 255] : [0, 0, 0]); } },
  { nome: 'fotogramma intero nero/bianco, 3 lampi al secondo', atteso: { generale: false, rosso: false },
    disegna(buf, w, h, k) { riempi(buf, w, h, acceso(k, 3) ? [255, 255, 255] : [0, 0, 0]); } },
  { nome: 'quadrato pari al 20 % del campo, 5 lampi al secondo', atteso: { generale: false, rosso: false },
    disegna(buf, w, h, k) { riempi(buf, w, h, [0, 0, 0]); quadrato(buf, w, h, 0.20, acceso(k, 5) ? [255, 255, 255] : [0, 0, 0]); } },
  { nome: 'quadrato pari al 30 % del campo, 5 lampi al secondo', atteso: { generale: true, rosso: false },
    disegna(buf, w, h, k) { riempi(buf, w, h, [0, 0, 0]); quadrato(buf, w, h, 0.30, acceso(k, 5) ? [255, 255, 255] : [0, 0, 0]); } },
  { nome: 'rosso (255, 0, 0) e nero, 4 lampi al secondo', atteso: { generale: true, rosso: true },
    disegna(buf, w, h, k) { riempi(buf, w, h, acceso(k, 4) ? [255, 0, 0] : [0, 0, 0]); } },
  { nome: 'L = 0,85 e L = 1,0, 10 lampi al secondo', atteso: { generale: false, rosso: false },
    disegna(buf, w, h, k) { riempi(buf, w, h, acceso(k, 10) ? [255, 255, 255] : grigio(0.85)); } },
  { nome: 'rampa lenta dal nero al bianco e ritorno in 2 secondi', atteso: { generale: false, rosso: false },
    disegna(buf, w, h, k) {
      const t = (k % 120) / 60;
      riempi(buf, w, h, grigio(t < 1 ? t : 2 - t));
    } },
]);

// Quadrato con area pari a `quota` del rettangolo di un terzo × un terzo, nell'angolo in alto a
// sinistra (dove cade una posizione del rettangolo scorrevole).
function quadrato(buf, w, h, quota, colore) {
  const lato = Math.round(Math.sqrt(quota * Math.round(w / 3) * Math.round(h / 3)));
  riempi(buf, w, h, colore, 0, 0, Math.min(w, lato), Math.min(h, lato));
}

/**
 * Esegue i vettori di prova. Restituisce { ok, righe: [{ nome, atteso, ottenuto, ok }] }.
 * Va chiamata prima di ogni uso dello strumento (TARGET §6, punto 6).
 */
export function provaVettori({ larghezza = 384, altezza = 288, secondi = 3 } = {}) {
  const buf = new Uint8ClampedArray(larghezza * altezza * 4);
  const righe = [];
  for (const v of VETTORI) {
    const a = creaAnalisi(larghezza, altezza);
    for (let k = 0; k < secondi * 60; k++) {
      v.disegna(buf, larghezza, altezza, k);
      a.fotogramma(buf);
    }
    const e = a.esito();
    const ottenuto = { generale: e.generale.violazione, rosso: e.rosso.violazione };
    righe.push({
      nome: v.nome, atteso: v.atteso, ottenuto,
      copertura: { generale: e.generale.coperturaMax, rosso: e.rosso.coperturaMax },
      ok: ottenuto.generale === v.atteso.generale && ottenuto.rosso === v.atteso.rosso,
    });
  }
  return { ok: righe.every((r) => r.ok), righe };
}

// Esecuzione diretta in Node.
if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { ok, righe } = provaVettori();
  for (const r of righe) {
    const dice = (o) => `${o.generale ? 'violazione' : 'nessuna'}${o.rosso ? ' + rossa' : ''}`;
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.nome}: atteso ${dice(r.atteso)}, ottenuto ${dice(r.ottenuto)} (copertura ${(r.copertura.generale * 100).toFixed(1)} %)`);
  }
  process.exit(ok ? 0 : 1);
}
