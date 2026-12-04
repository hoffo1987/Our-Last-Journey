// Fotosensibilità (TARGET P5, WCAG 2.3.1). Un «lampo» è una coppia di transizioni opposte di
// luminanza; un pixel non deve vederne più di tre in un secondo. Qui stanno le parti pure della
// regia degli effetti, provate in Node (test/render.pure.test.js):
//   - creaBilancio: ogni variazione di luminanza su una zona ampia (lampo a tutto schermo, buio
//     della Cadenza, luce degli effetti) prenota le sue transizioni; se in una finestra di un
//     secondo ce ne sarebbero troppe, la variazione non parte (restano le particelle);
//   - creaLimitatore: tetto a eventi per secondo (gli effetti a raffica si diradano);
//   - ondaScossa: la scossa della telecamera come un solo andare e tornare;
//   - creaLampiDiColpo: il lampo di un colpo (figura che sbianca, posa del colpo, anello) prenota le
//     sue transizioni nello STESSO bilancio delle variazioni ampie: più figure colpite insieme fanno
//     un lampo solo, e colpi e Infranti in raffica non si sommano oltre il tetto del bilancio;
//   - rampa: con «Meno lampi» i cambi di luminosità della regia diventano rampe.
// La misura vera, pixel per pixel, è in tools/lampi/analisi.mjs.

const CAPIENZA = 32;

/**
 * Bilancio delle transizioni di luminanza su zona ampia. `prenota(tMs, scarti)` chiede di
 * aggiungere una transizione a ogni istante tMs + scarti[k]; risponde true e le registra solo
 * se nessuna finestra lunga `finestraMs` ne conterrebbe più di `max`. `registra` le aggiunge
 * comunque (variazioni che la storia impone, come l'Eclissi). I tempi `tMs` non decrescono.
 */
export function creaBilancio({ max = 4, finestraMs = 1000 } = {}) {
  const tempi = new Float64Array(CAPIENZA);
  const prova = new Float64Array(CAPIENZA);
  let n = 0;
  let tetto = max;

  function sfoltisci(tMs) {
    // Le transizioni più vecchie di una finestra non contano più per nessuna richiesta futura.
    let j = 0;
    for (let i = 0; i < n; i++) if (tempi[i] > tMs - finestraMs) tempi[j++] = tempi[i];
    n = j;
  }
  function entra(tMs, scarti) {
    let m = 0;
    for (let i = 0; i < n; i++) prova[m++] = tempi[i];
    for (let k = 0; k < scarti.length && m < CAPIENZA; k++) prova[m++] = tMs + scarti[k];
    if (m - n < scarti.length) return false; // registro pieno: si rifiuta
    for (let a = 0; a < m; a++) {
      let c = 0;
      for (let b = 0; b < m; b++) if (prova[b] >= prova[a] && prova[b] < prova[a] + finestraMs) c++;
      if (c > tetto) return false;
    }
    return true;
  }
  function aggiungi(tMs, scarti) {
    for (let k = 0; k < scarti.length && n < CAPIENZA; k++) tempi[n++] = tMs + scarti[k];
  }
  return {
    prenota(tMs, scarti) {
      sfoltisci(tMs);
      if (!entra(tMs, scarti)) return false;
      aggiungi(tMs, scarti);
      return true;
    },
    registra(tMs, scarti) { sfoltisci(tMs); aggiungi(tMs, scarti); },
    /** Cambia il tetto (con «Meno lampi» è più basso). */
    set max(v) { tetto = v; },
    get max() { return tetto; },
    /** Massimo numero di transizioni registrate in una finestra (per le prove). */
    picco() {
      let peggio = 0;
      for (let a = 0; a < n; a++) {
        let c = 0;
        for (let b = 0; b < n; b++) if (tempi[b] >= tempi[a] && tempi[b] < tempi[a] + finestraMs) c++;
        if (c > peggio) peggio = c;
      }
      return peggio;
    },
    azzera() { n = 0; },
  };
}

/**
 * Scossa della telecamera: un solo andare e tornare, senza oscillazioni. Restituisce lo
 * spostamento (in frazione dell'ampiezza) a `t` secondi dall'inizio di una scossa lunga `durata`.
 */
export function ondaScossa(t, durata) {
  if (t <= 0 || t >= durata) return 0;
  const k = t / durata;
  return Math.sin(Math.PI * k) * (1 - k) * 1.6;
}

/** Generatore di numeri casuali con seme (mulberry32): gli effetti sono ripetibili nelle prove. */
export function creaCaso(seme = 0x5f3759df) {
  let s = seme >>> 0;
  const prossimo = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  prossimo.seme = (v) => { s = v >>> 0; };
  return prossimo;
}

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

/** Con «Meno lampi» la figura colpita non sbianca: la sua luce sale e cala a rampa e resta sotto 0,10 di luminanza. */
export const LAMPO_SPRITE_LIEVE = Object.freeze({ picco: 0.025, salitaAlSecondo: 0.125, caloAlSecondo: 0.0625 });

/**
 * I lampi dei colpi nel bilancio comune. Un colpo andato a segno fa variare la luminanza della zona del
 * bersaglio in tre modi insieme: la figura sbianca, prende la posa del colpo (il cui primo fotogramma è
 * schiarito) e parte l'anello. Per un pixel sono UN lampo, e quel lampo si somma a quelli della regia
 * (l'impulso dell'Infranto, la scossa): per questo non ha un limitatore suo, ma prenota le sue
 * transizioni nello stesso `bilancio` (creaBilancio) delle variazioni ampie. Con limitatori separati
 * (2 lampi di figura al secondo più 2 impulsi) quattro nemici colpiti a 5/s con due Infranti in mezzo
 * misuravano il 42 % di copertura in e2e/p5.mjs, sopra il limite del 25 %.
 * `chiedi(tMs, scarti)` risponde:
 *   1  parte un lampo nuovo: il bilancio ha concesso le sue transizioni (tMs + scarti[k]);
 *   2  la richiesta cade entro `fusioneMs` dall'inizio dell'ultimo lampo concesso (di un colpo, o un
 *      impulso della regia segnato con `impulso`): è lo stesso lampo, non costa transizioni, e può
 *      accendere solo le figure che non stanno già sbiancando;
 *   0  negato: niente sbiancarsi, niente posa del colpo, niente anello (restano le scintille).
 * `impulso(tMs)` segna l'inizio di un lampo che la regia ha già prenotato per conto suo.
 * I tempi devono essere non decrescenti. Vale per tutte le figure insieme, non per bersaglio.
 */
export function creaLampiDiColpo({ bilancio, fusioneMs = 100 }) {
  let inizio = -Infinity;
  return {
    chiedi(tMs, scarti) {
      if (tMs - inizio <= fusioneMs) return 2;
      if (!bilancio.prenota(tMs, scarti)) return 0;
      inizio = tMs;
      return 1;
    },
    impulso(tMs) { inizio = tMs; },
    azzera() { inizio = -Infinity; },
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
