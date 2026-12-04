// I quattro incontri (D-23, TARGET T5). fragmentsObtainable: i Frammenti che il giocatore può avere
// all'INIZIO dello scontro secondo docs/gate0/beats.json (facoltativi compresi); gli altri sono ignorati.
// test/encounters.test.js li confronta con il file dei beat.

export const ENCOUNTERS = {
  // E1 — Atto I, sequenza tutorial in quattro tempi (un'unica battaglia a ondate).
  E1: {
    id: 'E1', name: 'Il Ponte delle Campane Sospese', kind: 'normal', fragmentsObtainable: [],
    waves: [
      { // Introduzione: Kaelen solo, due comandi. Finisce quasi a terra per costruzione.
        heroes: ['kaelen'], enemies: ['sordina_prima'],
        allowed: { kaelen: ['k_strike'] }, noStance: true, noItems: true, heroHpFloor: 1,
      },
      { // Sviluppo: entra Lyra, appare l’Ordito; una Sordina sta già caricando.
        heroes: ['lyra'], enemies: ['sordina', 'sordina'], startCharging: { 1: 's_toll' },
      },
      { // Svolta: NOVE cade dal campanile. Colpo enorme, poi surriscaldamento.
        heroes: ['nove'], enemies: ['sordina', 'sordina', 'sordina'],
        entrance: { hero: 'nove', damageRatio: 0.6, heat: 100 },
      },
      { // Conclusione: il Campanaro Sordo, corazzato.
        heroes: [], enemies: ['campanaro'],
      },
    ],
  },
  // E2 — Atto II, sagrato della Cattedrale: le Sordine di cristallo, ognuna assorbe un elemento.
  // (Il parapetto del Ponte, E2 della v1, è diventato un'ispezione: I.10, F2.)
  E2: { id: 'E2', name: 'Le Sordine di cristallo', kind: 'normal', fragmentsObtainable: ['F1', 'F2', 'F3'],
    waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['cristallo_rosso', 'cristallo_giallo', 'cristallo_azzurro'] }] },
  // E3 — Atto II, obbligatorio (D-23): il Corista con due Sordine di cristallo come accoliti.
  // Il falò (F4 dal puzzle, F6 dalla confidenza) viene prima; F5 cade alla sua caduta.
  E3: { id: 'E3', name: 'Il Corista', kind: 'normal', fragmentsObtainable: ['F1', 'F2', 'F3', 'F4', 'F6'],
    waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['cristallo_rosso', 'corista', 'cristallo_azzurro'] }] },
  // E4 — Atto III, Malakor in due fasi.
  E4: { id: 'E4', name: 'Malakor', kind: 'boss', fragmentsObtainable: ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'],
    waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['malakor'] }] },
};
