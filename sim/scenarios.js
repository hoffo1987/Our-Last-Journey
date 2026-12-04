// Scenari del Monte Carlo. Dichiarati PRIMA delle misure: ogni target ha uno scenario
// primario; gli altri sono riportati per trasparenza.

import { FRAGMENT_IDS } from '../src/data/combat/fragments.js';
import { TONICI_DI_BRENN } from '../src/data/combat/abilities.js';

const kept = Object.fromEntries(FRAGMENT_IDS.map((f) => [f, 'kept']));

export const FRAGMENT_SETS = {
  // 0 incastonati: sette Nozioni, sette Àncore.
  zero: { label: '0 incastonati (7 custoditi)', fragments: kept },
  // Tipico: tre incastonati dal menu (uno per eroe), quattro custoditi.
  typical: { label: '3 incastonati (tipico), 4 custoditi', fragments: { ...kept, F1: 'kaelen', F2: 'lyra', F5: 'nove' } },
  // 7 incastonati dal menu: nessuna Nozione, nessuna Àncora, nessuna Vampata disponibile.
  seven: { label: '7 incastonati dal menu', fragments: { F1: 'kaelen', F6: 'kaelen', F7: 'kaelen', F2: 'lyra', F4: 'lyra', F3: 'nove', F5: 'nove' } },
};

/**
 * Party all'ingresso del boss: vita piena, veglia di Kaelen, e i due Tonici di Brenn ancora interi
 * (il caso migliore: né la Brace né il montacarichi li ricaricano, voce 1b-17).
 */
export function bossParty(setId, pact) {
  return {
    fragments: FRAGMENT_SETS[setId].fragments,
    flags: { pact, vigil: 'kaelen' },
    heroes: { kaelen: { gauge: 50 } },
    items: { tonic: TONICI_DI_BRENN },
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
  B('typ_pact_greedy', 'typical', true, 'greedy', {}, 'Ignora Ordito e Infranto · tipico · Controcanto · senza Vampata (C4)'),
  B('typ_pact_greedy_v', 'typical', true, 'greedy', { vampata: 'emergency' }, "Ignora Ordito e Infranto · tipico · Vampata d'emergenza (C4+V)"),
  B('seven_pact_greedy', 'seven', true, 'greedy', {}, 'Ignora Ordito e Infranto · 7 incastonati dal menu (C4/7)'),
  B('typ_nopact_greedy', 'typical', false, 'greedy', {}, 'Ignora Ordito e Infranto · tipico · senza Controcanto'),
  B('typ_pact_random', 'typical', true, 'random', {}, 'Casuale · tipico (C5)'),
  B('zero_pact_random', 'zero', true, 'random', {}, 'Casuale · 0 incastonati (7 Vampate possibili)'),
  B('abl_noPosture', 'typical', true, 'expert', { noPosture: true }, 'Ablazione: esperta senza cambi di postura'),
  B('abl_noOrdito', 'typical', true, 'expert', { noOrdito: true }, 'Ablazione: esperta senza manipolazione dell’Ordito'),
  B('abl_noFuorigiri', 'typical', true, 'expert', { noFuorigiri: true }, 'Ablazione: esperta senza Fuorigiri (mai oltre 80 %)'),
  B('abl_noInfranto', 'typical', true, 'expert', { noInfranto: true }, "Ablazione: esperta che non cerca l'Infranto"),
];

// Catena E1 → E4 (D-23). Frammenti secondo beats.json, tutti custoditi: F1 da E1, F2 e F3 prima di E2,
// F4 e F6 prima di E3, F5 e F7 prima di E4 (PIANO_1B, S1).
export const CHAIN_FRAGMENT_PLAN = {
  E2: { F1: 'kept', F2: 'kept', F3: 'kept' },
  E3: { F4: 'kept', F6: 'kept' },
  E4: { F5: 'kept', F7: 'kept' },
};
export const CHAIN_SCENARIOS = [
  { id: 'chain_greedy', kind: 'chain', policy: 'greedy', opts: {}, label: 'Ignora Ordito e Infranto (greedy)' },
  { id: 'chain_expert', kind: 'chain', policy: 'expert', opts: {}, label: 'Esperta' },
  { id: 'chain_expert_noInfranto', kind: 'chain', policy: 'expert', opts: { noInfranto: true }, label: "Esperta che non cerca l'Infranto" },
  { id: 'chain_imperfect', kind: 'chain', policy: 'imperfect', opts: {}, label: 'Esperta imperfetta ε=0,2' },
  { id: 'chain_random', kind: 'chain', policy: 'random', opts: {}, label: 'Casuale' },
];

// Scenari da cui dipende un target a soglia: `npm run sim` li ripete su blocchi di semi disgiunti
// (BILANCIAMENTO §1.1) per mostrare che l'esito non dipende dal seme scelto.
export const REPLICATED = ['typ_pact_expert', 'typ_pact_expert_v', 'typ_pact_greedy', 'typ_pact_greedy_v', 'seven_pact_greedy',
  'typ_pact_random', 'zero_pact_random', 'typ_pact_imperfect_v', 'zero_pact_expert', 'seven_pact_expert', 'burn_pact_expert'];
export const REPLICA_STRIDE = 1_000_003; // base del blocco k = seme + k × passo (blocchi disgiunti finché battaglie < passo)
