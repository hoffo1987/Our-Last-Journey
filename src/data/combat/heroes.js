// Eroi: statistiche di base e abilità. Nessuna progressione a livelli (D-11).

export const HERO_IDS = ['kaelen', 'lyra', 'nove'];

export const HEROES = {
  kaelen: {
    id: 'kaelen', name: 'Kaelen', maxHp: 340, atk: 30, def: 30, speed: 10,
    posture: 'egida',
    abilities: ['k_strike', 'k_brace', 'k_cover', 'k_cleave', 'call'],
    cadenza: 'k_step',
  },
  lyra: {
    id: 'lyra', name: 'Lyra', maxHp: 225, atk: 30, def: 15, speed: 12,
    abilities: ['l_ray', 'l_frost', 'l_delay', 'l_haste', 'l_barrier', 'l_heal', 'call'],
    cadenza: 'l_now',
  },
  nove: {
    id: 'nove', name: 'NOVE', maxHp: 265, atk: 32, def: 20, speed: 9,
    abilities: ['n_arc', 'n_jet', 'n_surge', 'n_vent', 'call'],
    cadenza: 'n_full',
  },
};
