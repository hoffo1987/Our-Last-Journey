// I cinque incontri (TARGET T5). fragmentsObtainable: Frammenti che il giocatore può avere
// trovato prima dello scontro secondo il beat sheet (NARRATIVA §6); gli altri sono ignorati.

export const ENCOUNTERS = {
  // E1 — Atto I, sequenza tutorial in quattro tempi (un'unica battaglia a ondate).
  E1: {
    id: 'E1', name: 'Il Ponte dei Rintocchi', kind: 'normal', fragmentsObtainable: [],
    waves: [
      { // Introduzione: Kaelen solo, due comandi. Finisce quasi a terra per costruzione.
        heroes: ['kaelen'], enemies: ['sordina_prima'],
        allowed: { kaelen: ['k_strike', 'k_brace'] }, noStance: true, noItems: true, heroHpFloor: 1,
      },
      { // Sviluppo: entra Lyra, appare la Timeline; una Sordina sta già caricando.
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
  // E2 — Atto I, breve, «senza aiuti».
  E2: { id: 'E2', name: 'Il parapetto', kind: 'normal', fragmentsObtainable: ['F1', 'F2', 'F3'],
    waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['sordina', 'sordina_grave', 'sordina'] }] },
  // E3 — Atto II, obbligatorio (D-04): Sordine di cristallo che assorbono un elemento.
  E3: { id: 'E3', name: 'Le tre porte', kind: 'normal', fragmentsObtainable: ['F1', 'F2', 'F3'],
    waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['cristallo_rosso', 'cristallo_giallo', 'cristallo_azzurro'] }] },
  // E4 — Atto II, opzionale: Il Corista (guardiano della cappella).
  E4: { id: 'E4', name: 'La cappella', kind: 'guardian', fragmentsObtainable: ['F1', 'F2', 'F3', 'F4'],
    waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['corista'] }] },
  // E5 — Atto III, Malakor in due fasi.
  E5: { id: 'E5', name: "L'altare dell'Ottavo", kind: 'boss', fragmentsObtainable: ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'],
    waves: [{ heroes: ['kaelen', 'lyra', 'nove'], enemies: ['malakor'] }] },
};
