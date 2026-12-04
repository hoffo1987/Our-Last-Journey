// I quattro incontri (D-23, TARGET T5). fragmentsObtainable: i Frammenti che il giocatore può avere
// all'INIZIO dello scontro secondo docs/gate0/beats.json (facoltativi compresi); gli altri sono ignorati.
// test/encounters.test.js li confronta con il file dei beat.

export const ENCOUNTERS = {
  // E1 — Atto I, tutorial in quattro TEMPI dentro un'unica battaglia (voce 1b-03; NARRATIVA §8.2, I.03–I.07).
  // Ogni tempo dichiara il beat che gioca, gli eroi che entrano e le sole azioni lecite (`allowed`):
  // un'idea per tempo. `heroHpFloor` (nessun eroe cade) vale nei tempi 1–3, che sono lezioni di una
  // meccanica sola; nel tempo 4 non c'è. All'inizio di ogni tempo il motore scrive un punto di ripresa.
  // Nessun oggetto (i Tonici arrivano dopo, da Brenn), nessuna Cadenza (s'insegna in II.07).
  E1: {
    id: 'E1', name: 'Il Ponte delle Campane Sospese', kind: 'normal', fragmentsObtainable: [],
    waves: [
      { // Tempo 1 (I.03): Kaelen solo. Egida e contrattacco; il colpo pesante è annunciato.
        tempo: 1, beat: 'I.03', heroes: ['kaelen'], enemies: ['sordina_prima'], startCharging: { 0: 's_toll' },
        allowed: { kaelen: ['k_strike'] }, noStance: true, noItems: true, heroHpFloor: 1,
      },
      { // Tempo 2 (I.04): entra Lyra, compare l'Ordito; una Sordina sta già caricando. Solo il ritardo.
        tempo: 2, beat: 'I.04', heroes: ['lyra'], enemies: ['sordina', 'sordina'], startCharging: { 1: 's_toll' },
        allowed: { kaelen: ['k_strike'], lyra: ['l_ray', 'l_indugio'] }, noStance: true, noItems: true, heroHpFloor: 1,
      },
      { // Tempo 3 (I.05): NOVE cade dal campanile e con un colpo solo spazza le Sordine: delle quattro che
        // arrivano ne abbatte due (`abbatte`) e lascia le altre malconce; entra con il calore al La.
        // Kaelen lo copre con l'Egida che conosce già; NOVE sfiata. Un'idea sola: il Fuorigiri (Arco e
        // Scarica, che entrano nel menu qui) si paga con uno Sfiato. Nessun comando nuovo per Kaelen e Lyra.
        tempo: 3, beat: 'I.05', heroes: ['nove'], enemies: ['sordina', 'sordina', 'sordina', 'sordina'],
        entrance: { hero: 'nove', abbatte: 2, damageRatio: 0.6, heat: 100 },
        allowed: { kaelen: ['k_strike'], lyra: ['l_ray', 'l_indugio'], nove: ['n_arc', 'n_surge', 'n_vent'] },
        noStance: true, noItems: true, heroHpFloor: 1,
      },
      { // Tempo 4 (I.06): il Campanaro Sordo. Affondo (con la Spaccata), Risonanza, Infranto, poi Sprone →
        // Scarica; la Cura entra nel menu qui. Al suo primo Infranto cade F1 (I.07, voce 1b-04): lo scontro
        // aspetta la decisione, il suo prossimo colpo diventa il Rintocco finale, e «Dietro di me» compare,
        // evidenziato.
        tempo: 4, beat: 'I.06', heroes: [], enemies: ['campanaro'],
        allowed: { kaelen: ['k_strike', 'k_cleave'], lyra: ['l_ray', 'l_indugio', 'l_sprone', 'l_heal'], nove: ['n_arc', 'n_surge', 'n_vent'] },
        noItems: true,
        caduta: { fragment: 'F1', da: 'campanaro', beat: 'I.07', poi: 'c_rintocco_finale', sblocca: { kaelen: ['k_cover'] } },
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
