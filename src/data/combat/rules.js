// Regole globali del combattimento: tutti i numeri "di sistema" stanno qui.
// Il motore (src/combat) non contiene numeri di bilanciamento.

export const ELEMENTS = ['physical', 'fire', 'ice', 'lightning', 'light'];

export const RULES = {
  // --- Ordito (CTB deterministico) ---
  orditoSlots: 8, // caselle dell'Ordito: i prossimi otto turni dopo quello in corso. Sempre otto (D-19)
  ancoreMax: 7, // le Àncore sono i Frammenti custoditi: al massimo sette, l'ottava casella non la tiene nessuno
  indugioMin: 1, // l'Indugio sposta sempre almeno di una casella, anche su chi gli resiste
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
  infrantoDamageMult: 1.5,

  // --- Posture di Kaelen ---
  egida: { takenMult: 0.6, counterPower: 0.8 },
  affondo: { dealtMult: 1.4, takenMult: 1.3, extraRisonanza: 1 }, // in Affondo ogni suo colpo intacca di 1
  coverMult: 0.5, // «Dietro di me»

  // --- Fuorigiri di NOVE ---
  heat: {
    max: 100,
    overheatAbove: 80, // oltre questa soglia: surriscaldamento
    multPerPoint: 0.009, // danno Fulmine/Fuoco × (1 + calore × 0,009)
    sustainedClamp: 70, // se un compagno lo sostiene, il calore scende a 70 senza Sfiato
    overheatedTakenMult: 1.3,
    ventNotes: ['E4', 'G4', 'A4'], // le tre note dello Sfiato (le stesse della ninna nanna)
  },

  // --- Cadenza Finale ---
  cadenza: { max: 100, onAttack: 10, onWeakHit: 5, onInfranto: 10, onHitTaken: 12, onSupport: 6 },

  // --- Controcanto ---
  // Il suo valore è ciò che TIENE (dissolve l'Eclissi, richiama i cancellati, regge il calore, incrina di 2),
  // non il danno: tre colpi leggeri, e al più due volte per scontro («quello che uno perde, lo tengono
  // gli altri due»). Con colpi pieni e senza tetto, ripeterlo in Fase 1 batteva il boss ignorando
  // Ordito e Infranto (target C4, vedi BILANCIAMENTO §1).
  controcanto: {
    gaugeCost: 50, // a ciascuno dei tre
    perBattle: 2, // volte per scontro
    rank: 'heavy',
    risonanza: 2,
    hits: [
      { hero: 'kaelen', element: 'physical', power: 0.8 },
      { hero: 'lyra', element: 'light', power: 0.7 },
      { hero: 'nove', element: 'lightning', power: 0.7, heatAs: 100 },
    ],
  },

  // --- Registro di Malakor (Fase 1) ---
  registro: { effectMult: 0.5, reaction: 'm_confutazione', notePower: 0.12, maxNotes: 12 },

  // --- Eclissi di Memoria (Fase 2) ---
  eclipse: {
    stageAt: [1, 3, 5], // turni di Malakor (contatore) a cui scattano Penombra, Ombra, Totalità
    eraseEvery: 3, // in Totalità, ogni N turni di Malakor cancella un eroe se nessuno lo è
    clarityTurns: 1, // chi incastona vede chiaro (caselle 1–7) per un suo turno (voce 1b-05)
    dissolveRespite: 2, // dopo il Controcanto: turni di Malakor a cielo limpido prima che la Penombra ritorni
  },

  // --- Vampata (voce 1b-05, D-18): incastonare in battaglia rimette in forze il solo eroe che incastona.
  // cura: quota della vita massima resa (1 = vita piena; leva della taratura, fino a 0,5).
  // Una volta per eroe per scontro; il potenziamento vale dallo scontro successivo; il calore non cambia.
  vampata: { cura: 1 },

  // --- Tra gli scontri ---
  betweenFights: { recoverRatio: 0.3, reviveRatio: 0.3 },
  vigilGauge: 50, // chi veglia alla Brace entra nello scontro col boss con mezza Cadenza
};
