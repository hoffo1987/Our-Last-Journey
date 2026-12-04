// Abilità degli eroi e dei nemici, come dati.
// target: 'enemy' | 'allEnemies' | 'ally' (anche sé) | 'allyOther' | 'self' | 'koAlly'
// rank: 'rapid' | 'standard' | 'heavy'  ·  support: true = «azione di supporto»
// (sostiene NOVE surriscaldato, «chiama» un eroe cancellato dalla Totalità).

export const ABILITIES = {
  // ---------- Kaelen ----------
  k_strike: { id: 'k_strike', name: 'Colpo', target: 'enemy', element: 'physical', power: 1.0, rank: 'standard' },
  k_brace: { id: 'k_brace', name: 'Saldo', target: 'self', posture: 'egida', effect: 'brace', rank: 'rapid' },
  k_cover: { id: 'k_cover', name: 'Dietro di me', target: 'allyOther', posture: 'egida', effect: 'cover', support: true, rank: 'rapid' },
  k_cleave: { id: 'k_cleave', name: 'Spaccata', target: 'enemy', posture: 'frattura', element: 'physical', power: 1.5, forcedBreak: 1, rank: 'heavy' },
  k_step: { id: 'k_step', name: 'Passo Avanti', cadenza: true, target: 'enemy', element: 'physical', power: 2.8, forcedBreak: 3, applyCracked: true, selfBrace: true, rank: 'standard' },

  // ---------- Lyra ----------
  l_ray: { id: 'l_ray', name: 'Raggio', target: 'enemy', element: 'light', power: 1.0, rank: 'standard' },
  l_frost: { id: 'l_frost', name: 'Brina', target: 'enemy', element: 'ice', power: 1.1, rank: 'standard' },
  l_delay: { id: 'l_delay', name: 'Indugio', target: 'enemy', effect: 'delay', delay: 220, timeline: true, rank: 'standard' },
  l_haste: { id: 'l_haste', name: 'Sprone', target: 'allyOther', effect: 'haste', support: true, timeline: true, rank: 'standard' },
  l_barrier: { id: 'l_barrier', name: "Barriera d'Aether", target: 'ally', effect: 'barrier', amount: 70, turns: 2, support: true, rank: 'standard' },
  l_heal: { id: 'l_heal', name: 'Cura', target: 'ally', effect: 'heal', amount: 60, support: true, rank: 'standard' },
  l_now: { id: 'l_now', name: 'Adesso', cadenza: true, target: 'allEnemies', element: 'light', power: 1.2, effect: 'adesso', rimandoPower: 0.003, rimandoCap: 400, timeline: true, rank: 'standard' },

  // ---------- NOVE ----------
  n_arc: { id: 'n_arc', name: 'Arco', target: 'enemy', element: 'lightning', power: 1.1, heat: 30, overclock: true, rank: 'standard' },
  n_jet: { id: 'n_jet', name: 'Getto', target: 'enemy', element: 'fire', power: 1.1, heat: 30, overclock: true, rank: 'standard' },
  n_surge: { id: 'n_surge', name: 'Scarica', target: 'allEnemies', element: 'lightning', power: 0.75, heat: 45, overclock: true, rank: 'heavy' },
  n_vent: { id: 'n_vent', name: 'Sfiato', target: 'self', effect: 'vent', rank: 'standard' },
  n_full: { id: 'n_full', name: 'Cento per Cento', cadenza: true, target: 'allEnemies', element: 'lightning', power: 1.5, heatAs: 100, setHeat: 100, overclock: true, rank: 'standard' },

  // ---------- Comune ----------
  call: { id: 'call', name: 'Chiama', target: 'allyOther', effect: 'call', gauge: 10, support: true, rank: 'rapid' },

  // ---------- Nemici (tutte a rango standard: l'anteprima resta esatta) ----------
  s_hit: { id: 's_hit', name: 'Stridio', target: 'single', element: 'physical', power: 1.0 },
  s_toll: { id: 's_toll', name: 'Rintocco Sordo', target: 'single', element: 'physical', power: 2.0, heavy: true },
  s_first_toll: { id: 's_first_toll', name: 'Rintocco Sordo', target: 'single', element: 'physical', scripted: 'leaveAtFraction', fraction: 0.15, exhaust: true, heavy: true },
  g_toll: { id: 'g_toll', name: 'Rintocco Grave', target: 'all', element: 'physical', power: 1.2, heavy: true },
  c_swing: { id: 'c_swing', name: 'Batacchio', target: 'single', element: 'physical', power: 1.2 },
  c_peal: { id: 'c_peal', name: 'Scampanata', target: 'all', element: 'physical', power: 1.3, heavy: true },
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

export const ITEMS = {
  tonic: { id: 'tonic', name: 'Tonico di quarzo', target: 'ally', effect: 'heal', amount: 80, support: true, rank: 'rapid' },
  ember: { id: 'ember', name: "Scintilla d'Eco", target: 'koAlly', effect: 'revive', ratio: 0.5, support: true, rank: 'standard' },
};

export const DEFAULT_ITEMS = { tonic: 2, ember: 1 };
