// Abilità degli eroi e dei nemici, come dati. Il kit degli eroi è la tabella unica di
// NARRATIVA §5.8 (voci 1b-12, 1b-13, 1b-14 del piano): niente altro è disponibile in battaglia.
// target: 'enemy' | 'allEnemies' | 'ally' (anche sé) | 'allyOther' | 'self'
// rank: 'rapid' | 'standard' | 'heavy'  ·  support: true = azione che ha per bersaglio un compagno.
// Intaccare la Risonanza (NARRATIVA §5.8, «Chi apre la Risonanza»):
//   risonanza: n            l'azione intacca di n, qualunque sia la postura (sostituisce l'1 dell'Affondo);
//   intaccaSuDebolezza: n   in più, intacca di n chi è debole all'elemento (solo le abilità di NOVE);
//   senza nessuno dei due   intacca solo un colpo di Kaelen in Affondo (RULES.affondo.extraRisonanza).

export const ABILITIES = {
  // ---------- Kaelen ----------
  k_strike: { id: 'k_strike', name: 'Colpo', target: 'enemy', element: 'physical', power: 1.0, rank: 'standard' },
  k_cover: { id: 'k_cover', name: 'Dietro di me', target: 'allyOther', posture: 'egida', effect: 'cover', support: true, rank: 'rapid' },
  k_cleave: { id: 'k_cleave', name: 'Spaccata', target: 'enemy', posture: 'affondo', element: 'physical', power: 1.5, risonanza: 2, rank: 'heavy' },
  k_step: { id: 'k_step', name: 'Passo Avanti', cadenza: true, target: 'enemy', element: 'physical', power: 2.8, risonanza: 3, rank: 'standard' },

  // ---------- Lyra (non intacca mai la Risonanza; non ha barriere) ----------
  l_ray: { id: 'l_ray', name: 'Raggio', target: 'enemy', element: 'light', power: 1.0, rank: 'standard' },
  l_frost: { id: 'l_frost', name: 'Brina', target: 'enemy', element: 'ice', power: 1.1, rank: 'standard' },
  // Indugio: sposta il nemico indietro di `slots` caselle dell'Ordito (una in più con F4 custodito).
  l_indugio: { id: 'l_indugio', name: 'Indugio', target: 'enemy', effect: 'delay', slots: 2, ordito: true, rank: 'standard' },
  l_sprone: { id: 'l_sprone', name: 'Sprone', target: 'allyOther', effect: 'haste', support: true, ordito: true, rank: 'standard' },
  l_heal: { id: 'l_heal', name: 'Cura', target: 'ally', effect: 'heal', amount: 60, support: true, rank: 'standard' },
  l_now: { id: 'l_now', name: 'Adesso', cadenza: true, target: 'allEnemies', element: 'light', power: 1.2, effect: 'adesso', ordito: true, rank: 'standard' },

  // ---------- NOVE (sulla debolezza intacca di 1: è l'unico a farlo) ----------
  n_arc: { id: 'n_arc', name: 'Arco', target: 'enemy', element: 'lightning', power: 1.1, heat: 30, fuorigiri: true, intaccaSuDebolezza: 1, rank: 'standard' },
  n_jet: { id: 'n_jet', name: 'Getto', target: 'enemy', element: 'fire', power: 1.1, heat: 30, fuorigiri: true, intaccaSuDebolezza: 1, rank: 'standard' },
  n_surge: { id: 'n_surge', name: 'Scarica', target: 'allEnemies', element: 'lightning', power: 0.75, heat: 45, fuorigiri: true, intaccaSuDebolezza: 1, rank: 'heavy' },
  n_vent: { id: 'n_vent', name: 'Sfiato', target: 'self', effect: 'vent', rank: 'standard' },
  n_full: { id: 'n_full', name: 'Cento per Cento', cadenza: true, target: 'allEnemies', element: 'lightning', power: 1.5, heatAs: 100, setHeat: 100, fuorigiri: true, intaccaSuDebolezza: 1, rank: 'standard' },

  // ---------- Comune ----------
  chiama: { id: 'chiama', name: 'Chiama', target: 'allyOther', effect: 'chiama', gauge: 10, support: true, rank: 'rapid' },

  // ---------- Nemici (tutte a rango standard: l'anteprima resta esatta) ----------
  s_hit: { id: 's_hit', name: 'Stridio', target: 'single', element: 'physical', power: 1.0 },
  s_toll: { id: 's_toll', name: 'Rintocco Sordo', target: 'single', element: 'physical', power: 2.0, heavy: true },
  c_swing: { id: 'c_swing', name: 'Batacchio', target: 'single', element: 'physical', power: 1.2 },
  c_peal: { id: 'c_peal', name: 'Scampanata', target: 'all', element: 'physical', power: 1.3, heavy: true },
  // Il Rintocco finale (voce 1b-04; I.07): su tutti, annunciato alla caduta di F1. Si attutisce, non si annulla.
  c_rintocco_finale: { id: 'c_rintocco_finale', name: 'Rintocco finale', target: 'all', element: 'physical', power: 1.6, heavy: true },
  x_fire: { id: 'x_fire', name: 'Scheggia rossa', target: 'single', element: 'fire', power: 1.0 },
  x_ice: { id: 'x_ice', name: 'Scheggia azzurra', target: 'single', element: 'ice', power: 1.0 },
  x_bolt: { id: 'x_bolt', name: 'Scheggia gialla', target: 'single', element: 'lightning', power: 1.0 },
  x_burst: { id: 'x_burst', name: 'Rifrazione', target: 'all', element: 'light', power: 1.1, heavy: true },
  co_note: { id: 'co_note', name: 'Nota tenuta', target: 'single', element: 'light', power: 1.1 },
  co_chorale: { id: 'co_chorale', name: 'Corale', target: 'all', element: 'light', power: 1.4, heavy: true, rageGain: 0.15, rageCap: 2 },
  m_postilla: { id: 'm_postilla', name: 'Postilla', target: 'single', element: 'light', power: 1.15 },
  m_chiosa: { id: 'm_chiosa', name: 'Chiosa', target: 'all', element: 'light', power: 0.57 },
  m_sentenza: { id: 'm_sentenza', name: 'Sentenza', target: 'single', element: 'light', power: 2.95, heavy: true },
  m_cancellatura: { id: 'm_cancellatura', name: 'Cancellatura', target: 'all', element: 'light', power: 1.85, heavy: true },
  m_confutazione: { id: 'm_confutazione', name: 'Confutazione', target: 'reaction', element: 'light', power: 1.0 },
  m_bagliore: { id: 'm_bagliore', name: 'Bagliore', target: 'all', element: 'light', power: 0.68 },
  m_vuoto: { id: 'm_vuoto', name: 'Raggio vuoto', target: 'single', element: 'light', power: 1.37 },
  m_aurora: { id: 'm_aurora', name: 'Aurora', target: 'all', element: 'light', power: 2.3, heavy: true, rageGain: 0.32, rageCap: 2.6 },
};

// Oggetti (voce 1b-17): il solo consumabile è il Tonico. Sono due in tutta la partita, dati da Brenn
// dopo E1 (NARRATIVA §8.2, I.08): né la Brace né il montacarichi li ricaricano.
export const ITEMS = {
  tonic: { id: 'tonic', name: 'Tonico di quarzo', target: 'ally', effect: 'heal', amount: 80, support: true, rank: 'rapid' },
};

/** Scorte all'avvio della partita (e della catena del simulatore): in E1 nessun oggetto. */
export const DEFAULT_ITEMS = { tonic: 0 };
/** I Tonici che Brenn dà dopo E1: tutti quelli della partita. */
export const TONICI_DI_BRENN = 2;
