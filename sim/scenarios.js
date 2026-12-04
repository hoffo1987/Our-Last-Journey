// Scenari del Monte Carlo. Dichiarati PRIMA delle misure: ogni target ha uno scenario
// primario; gli altri sono riportati per trasparenza.

import { FRAGMENT_IDS } from '../src/data/combat/fragments.js';

const kept = Object.fromEntries(FRAGMENT_IDS.map((f) => [f, 'kept']));

export const FRAGMENT_SETS = {
  // 0 incastonati: sette Nozioni, sette Àncore.
  zero: { label: '0 incastonati (7 custoditi)', fragments: kept },
  // Tipico: tre incastonati dal menu (uno per eroe), quattro custoditi.
  typical: { label: '3 incastonati (tipico), 4 custoditi', fragments: { ...kept, F1: 'kaelen', F2: 'lyra', F5: 'nove' } },
  // 7 incastonati dal menu: nessuna Nozione, nessuna Àncora, nessuna Vampata disponibile.
  seven: { label: '7 incastonati dal menu', fragments: { F1: 'kaelen', F6: 'kaelen', F7: 'kaelen', F2: 'lyra', F4: 'lyra', F3: 'nove', F5: 'nove' } },
};

/** Party all'ingresso del boss: dopo la Brace d'Eco (vita piena, scorte piene, veglia di Kaelen). */
export function bossParty(setId, pact) {
  return {
    fragments: FRAGMENT_SETS[setId].fragments,
    flags: { pact, vigil: 'kaelen' },
    heroes: { kaelen: { gauge: 50 } },
  };
}

const B = (id, set, pact, policy, opts, label) => ({ id, kind: 'boss', set, pact, policy, opts: opts ?? {}, label });

export const BOSS_SCENARIOS = [
  B('typ_pact_expert', 'typical', true, 'expert', {}, 'Esperta · tipico · Controcanto · senza Vampata'),
  B('typ_pact_expert_v', 'typical', true, 'expert', { vampata: 'emergency' }, "Esperta · tipico · Controcanto · Vampata d'emergenza"),
  B('typ_nopact_expert', 'typical', false, 'expert', {}, 'Esperta · tipico · senza Controcanto · senza Vampata'),
  B('typ_nopact_expert_v', 'typical', false, 'expert', { vampata: 'emergency' }, "Esperta · tipico · senza Controcanto · Vampata d'emergenza"),
  B('zero_pact_expert', 'zero', true, 'expert', {}, 'Esperta · 0 incastonati · Controcanto (M1)'),
  B('zero_nopact_expert', 'zero', false, 'expert', {}, 'Esperta · 0 incastonati · senza Controcanto'),
  B('seven_pact_expert', 'seven', true, 'expert', {}, 'Esperta · 7 incastonati dal menu · Controcanto (M2)'),
  B('seven_nopact_expert', 'seven', false, 'expert', {}, 'Esperta · 7 incastonati dal menu · senza Controcanto'),
  B('burn_pact_expert', 'zero', true, 'expert', { vampata: 'burn' }, 'Esperta · 7 incastonati IN BATTAGLIA (Vampate) · Controcanto (M2 con Vampata)'),
  B('burn_nopact_expert', 'zero', false, 'expert', { vampata: 'burn' }, 'Esperta · 7 incastonati IN BATTAGLIA (Vampate) · senza Controcanto'),
  B('typ_pact_imperfect_v', 'typical', true, 'imperfect', { vampata: 'emergency' }, "Esperta imperfetta ε=0,2 · tipico · Controcanto · Vampata d'emergenza (C12)"),
  B('typ_pact_imperfect', 'typical', true, 'imperfect', {}, 'Esperta imperfetta ε=0,2 · tipico · Controcanto · senza Vampata'),
  B('typ_nopact_imperfect_v', 'typical', false, 'imperfect', { vampata: 'emergency' }, "Esperta imperfetta ε=0,2 · tipico · senza Controcanto · Vampata d'emergenza"),
  B('typ_pact_greedy', 'typical', true, 'greedy', {}, 'Ignora Timeline e Break · tipico · Controcanto · senza Vampata (C4)'),
  B('typ_pact_greedy_v', 'typical', true, 'greedy', { vampata: 'emergency' }, "Ignora Timeline e Break · tipico · Vampata d'emergenza (C4+V)"),
  B('seven_pact_greedy', 'seven', true, 'greedy', {}, 'Ignora Timeline e Break · 7 incastonati dal menu (C4/7)'),
  B('typ_nopact_greedy', 'typical', false, 'greedy', {}, 'Ignora Timeline e Break · tipico · senza Controcanto'),
  B('typ_pact_random', 'typical', true, 'random', {}, 'Casuale · tipico (C5)'),
  B('zero_pact_random', 'zero', true, 'random', {}, 'Casuale · 0 incastonati (7 Vampate possibili)'),
  B('abl_noPosture', 'typical', true, 'expert', { noPosture: true }, 'Ablazione: esperta senza cambi di postura'),
  B('abl_noTimeline', 'typical', true, 'expert', { noTimeline: true }, 'Ablazione: esperta senza manipolazione della Timeline'),
  B('abl_noOverclock', 'typical', true, 'expert', { noOverclock: true }, 'Ablazione: esperta senza Overclock (mai oltre 80 %)'),
  B('abl_noBreak', 'typical', true, 'expert', { noBreak: true }, "Ablazione: esperta che non cerca l'Infranto"),
];

// Catena degli scontri normali (Atto I–II). Frammenti secondo il beat sheet, tutti custoditi.
export const CHAIN_FRAGMENT_PLAN = { E2: { F1: 'kept', F2: 'kept', F3: 'kept' }, E4: { F4: 'kept' } };
export const CHAIN_SCENARIOS = [
  { id: 'chain_greedy', kind: 'chain', policy: 'greedy', opts: {}, label: 'Ignora Timeline e Break (greedy)' },
  { id: 'chain_expert', kind: 'chain', policy: 'expert', opts: {}, label: 'Esperta' },
  { id: 'chain_expert_noBreak', kind: 'chain', policy: 'expert', opts: { noBreak: true }, label: "Esperta che non cerca l'Infranto" },
  { id: 'chain_imperfect', kind: 'chain', policy: 'imperfect', opts: {}, label: 'Esperta imperfetta ε=0,2' },
  { id: 'chain_random', kind: 'chain', policy: 'random', opts: {}, label: 'Casuale' },
];

// Scenari da cui dipende un target a soglia: `npm run sim` li ripete su blocchi di semi disgiunti
// (BILANCIAMENTO §1.1) per mostrare che l'esito non dipende dal seme scelto.
export const REPLICATED = ['typ_pact_expert', 'typ_pact_expert_v', 'typ_pact_greedy', 'typ_pact_greedy_v', 'seven_pact_greedy',
  'typ_pact_random', 'zero_pact_random', 'typ_pact_imperfect_v', 'zero_pact_expert', 'seven_pact_expert', 'burn_pact_expert'];
export const REPLICA_STRIDE = 1_000_003; // base del blocco k = seme + k × passo (blocchi disgiunti finché battaglie < passo)
