// Nemici. pattern: sequenza ciclica deterministica; { use } esegue, { charge } annuncia
// (il colpo arriva al turno successivo ed è visibile nella Timeline).
// guard: moltiplicatore dei danni subiti finché la Risonanza è intatta (il «guscio» delle Sordine).

export const ENEMIES = {
  sordina_prima: {
    id: 'sordina_prima', name: 'Sordina', family: 'sordina', maxHp: 60, atk: 20, def: 10, speed: 9,
    shield: 3, weak: ['ice', 'fire'], hpFloorUntilExhaust: true,
    pattern: [{ charge: 's_first_toll' }, { use: 's_hit' }],
  },
  sordina: {
    id: 'sordina', name: 'Sordina', family: 'sordina', maxHp: 150, atk: 34, def: 10, speed: 9,
    shield: 3, guard: 0.4, weak: ['ice', 'fire'],
    pattern: [{ use: 's_hit' }, { use: 's_hit' }, { charge: 's_toll' }],
  },
  sordina_grave: {
    id: 'sordina_grave', name: 'Sordina Grave', family: 'sordina', maxHp: 260, atk: 38, def: 20, speed: 8,
    shield: 4, guard: 0.4, weak: ['lightning', 'light'],
    pattern: [{ use: 's_hit' }, { charge: 'g_toll' }],
  },
  campanaro: {
    id: 'campanaro', name: 'Campanaro Sordo', family: 'sordina', maxHp: 400, atk: 40, def: 60, speed: 8,
    shield: 4, guard: 0.5, weak: ['lightning', 'ice'],
    pattern: [{ use: 'c_swing' }, { charge: 'c_peal' }],
  },
  cristallo_rosso: {
    id: 'cristallo_rosso', name: 'Sordina di cristallo rosso', family: 'cristallo', maxHp: 190, atk: 36, def: 15, speed: 10,
    shield: 3, guard: 0.4, weak: ['ice'], absorb: ['fire'],
    pattern: [{ use: 'x_fire' }, { use: 'x_fire' }, { charge: 'x_burst' }],
  },
  cristallo_giallo: {
    id: 'cristallo_giallo', name: 'Sordina di cristallo giallo', family: 'cristallo', maxHp: 190, atk: 36, def: 15, speed: 9,
    shield: 3, guard: 0.4, weak: ['fire'], absorb: ['lightning'],
    pattern: [{ use: 'x_bolt' }, { charge: 'x_burst' }, { use: 'x_bolt' }],
  },
  cristallo_azzurro: {
    id: 'cristallo_azzurro', name: 'Sordina di cristallo azzurro', family: 'cristallo', maxHp: 190, atk: 36, def: 15, speed: 8,
    shield: 3, guard: 0.4, weak: ['lightning'], absorb: ['ice'],
    pattern: [{ use: 'x_ice' }, { use: 'x_ice' }, { charge: 'x_burst' }],
  },
  corista: {
    id: 'corista', name: 'Il Corista', family: 'guardiano', maxHp: 1300, atk: 48, def: 25, speed: 13,
    shield: 5, guard: 0.7, weak: ['lightning', 'fire'], delayResist: 0.75,
    pattern: [{ use: 'co_note' }, { charge: 'co_chorale' }],
  },
  malakor: {
    id: 'malakor', name: 'Malakor', family: 'archivista', boss: true, speed: 11, delayResist: 0.5, crit: 0.22,
    phases: [
      {
        name: "L'Archivista", maxHp: 1850, atk: 79, def: 30, shield: 5, weak: ['fire', 'ice'], registro: true,
        pattern: [
          { use: 'm_postilla' }, { use: 'm_chiosa' }, { charge: 'm_sentenza' },
          { use: 'm_postilla' }, { use: 'm_chiosa' }, { charge: 'm_cancellatura' },
        ],
      },
      {
        name: 'Colui che non ha ieri', maxHp: 1500, atk: 84, def: 20, shield: 4, weak: ['lightning', 'physical'], resist: ['light'], eclipse: true,
        pattern: [{ use: 'm_bagliore' }, { use: 'm_vuoto' }, { charge: 'm_aurora' }],
      },
    ],
  },
};
