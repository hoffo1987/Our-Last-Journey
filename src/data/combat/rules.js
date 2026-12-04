// Regole globali del combattimento: tutti i numeri "di sistema" stanno qui.
// Il motore (src/combat) non contiene numeri di bilanciamento.

export const ELEMENTS = ['physical', 'fire', 'ice', 'lightning', 'light'];

export const RULES = {
  // --- Timeline (CTB deterministica) ---
  previewSlots: 8, // caselle di anteprima (9 con la Nozione di F2)
  timeBase: 1000, // tick(velocità) = round(timeBase / velocità)
  rank: { rapid: 2, standard: 3, heavy: 4 }, // ritardo = rango × tick
  initRank: 2, // primo turno: initRank × tick
  maxTurns: 600, // limite duro: oltre, la battaglia è persa (terminazione garantita)

  // --- Danni (l'unico posto dove entra il caso) ---
  variance: 0.05, // ±5 %
  critChance: 0.1,
  critMult: 1.5,
  weakMult: 1.3,
  resistMult: 0.5,
  absorbHealRatio: 0.5, // un elemento assorbito cura la metà del danno calcolato

  // --- Risonanza / Infranto ---
  brokenDamageMult: 1.5,
  crackedMult: 1.25, // Incrinato: +25 % ai danni elementali (non fisici)
  crackedTurns: 2, // in turni del bersaglio

  // --- Posture di Kaelen ---
  egida: { takenMult: 0.6, counterPower: 0.8 },
  frattura: { dealtMult: 1.4, takenMult: 1.3, extraBreak: 1 },
  braceMult: 0.5, // «Saldo»
  coverMult: 0.5, // «Dietro di me»

  // --- Overclock di NOVE ---
  heat: {
    max: 100,
    overheatAbove: 80, // oltre questa soglia: surriscaldamento
    multPerPoint: 0.009, // danno Fulmine/Fuoco × (1 + calore × 0,009)
    sustainedClamp: 70, // se un compagno lo sostiene, il calore scende a 70 senza Sfiato
    overheatedTakenMult: 1.3,
    ventNotes: ['E4', 'G4', 'A4'], // le tre note dello Sfiato (le stesse della ninna nanna)
  },

  // --- Cadenza Finale ---
  cadenza: { max: 100, onAttack: 10, onWeakHit: 5, onBreak: 10, onHitTaken: 12, onSupport: 6 },

  // --- Controcanto ---
  // Il suo valore è ciò che TIENE (dissolve l'Eclissi, richiama i cancellati, regge il calore, incrina di 2),
  // non il danno: tre colpi leggeri, e al più due volte per scontro («quello che uno perde, lo tengono
  // gli altri due»). Con colpi pieni e senza tetto, ripeterlo in Fase 1 batteva il boss ignorando
  // Timeline e Break (target C4, vedi BILANCIAMENTO §1).
  controcanto: {
    gaugeCost: 50, // a ciascuno dei tre
    perBattle: 2, // volte per scontro
    rank: 'heavy',
    forcedBreak: 2,
    hits: [
      { hero: 'kaelen', element: 'physical', power: 0.8 },
      { hero: 'lyra', element: 'light', power: 0.7 },
      { hero: 'nove', element: 'lightning', power: 0.7, heatAs: 100 },
    ],
  },

  // --- Registro di Malakor (Fase 1) ---
  registro: { effectMult: 0.5, reaction: 'm_confutazione', notePower: 0.12, maxNotes: 12, vampataNotes: 1 },

  // --- Eclissi di Memoria (Fase 2) ---
  eclipse: {
    stageAt: [1, 3, 5], // turni di Malakor (contatore) a cui scattano Penombra, Ombra, Totalità
    eraseEvery: 3, // in Totalità, ogni N turni di Malakor cancella un eroe se nessuno lo è
    clarityTurns: 2, // la Vampata fa vedere chiaro per due turni dell'eroe
    vampataAdvance: 4, // ogni Vampata in Fase 2 fa avanzare l'Eclissi di quattro passi…
    vampataRage: 0.45, // …e rende più forti i colpi di Malakor (moltiplicatore di danno, permanente)
    dissolveRespite: 2, // dopo il Controcanto: turni di Malakor a cielo limpido prima che la Penombra ritorni
  },

  // --- Tra gli scontri ---
  betweenFights: { recoverRatio: 0.3, reviveRatio: 0.3 },
  vigilGauge: 50, // chi veglia alla Brace entra nello scontro col boss con mezza Cadenza
};
