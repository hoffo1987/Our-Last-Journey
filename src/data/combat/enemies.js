// Nemici. pattern: sequenza ciclica deterministica; { use } esegue, { charge } annuncia
// (il colpo arriva al turno successivo ed è visibile nell’Ordito).
// guard: moltiplicatore dei danni subiti finché la Risonanza è intatta (il «guscio» delle Sordine);
//   0 = i colpi rimbalzano: il nemico si ferisce solo da Infranto.
// resisteIndugio: caselle che l'Indugio perde su questo nemico (ne sposta comunque almeno una).

export const ENEMIES = {
  // --- E1 (tutorial). Le Sordine dei tempi 1–3 non hanno Risonanza (shield 0): la barra compare con il
  // Campanaro, nel tempo 4, dove la si insegna (un'idea per tempo, D-24). Vita e Risonanza dei nemici
  // di E1 sono le leve della sua taratura (C6: la politica cieca vince E1 almeno nel 95 % dei casi).
  sordina_prima: { // tempo 1: entra che sta già caricando (encounters.js), poi alterna
    id: 'sordina_prima', name: 'Sordina', family: 'sordina', maxHp: 60, atk: 20, def: 10, speed: 9,
    shield: 0, weak: ['ice', 'fire'],
    pattern: [{ use: 's_hit' }, { charge: 's_toll' }],
  },
  sordina: { // tempi 2 e 3
    id: 'sordina', name: 'Sordina', family: 'sordina', maxHp: 80, atk: 30, def: 10, speed: 9,
    shield: 0, weak: ['ice', 'fire'],
    pattern: [{ use: 's_hit' }, { use: 's_hit' }, { charge: 's_toll' }],
  },
  // tempo 4. guard 0: finché la sua Risonanza regge i colpi rimbalzano e non gli tolgono niente («Corazzato:
  // i colpi rimbalzano finché la Risonanza regge», I.06). Lo si ferisce solo da Infranto: così F1, che cade
  // al suo primo Infranto, cade in ogni partita, e alla caduta di F1 il Campanaro ha ancora tutta la vita:
  // il Rintocco finale che annuncia in quel momento arriva (I.07: «si attutisce, non si annulla»).
  // La sua vita è la leva: abbastanza da reggere la prima finestra d'Infranto, non tre.
  campanaro: {
    id: 'campanaro', name: 'Campanaro Sordo', family: 'sordina', maxHp: 340, atk: 40, def: 60, speed: 8,
    shield: 3, guard: 0, weak: ['lightning', 'ice'],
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
    shield: 5, guard: 0.7, weak: ['lightning', 'fire'], resisteIndugio: 1,
    pattern: [{ use: 'co_note' }, { charge: 'co_chorale' }],
  },
  malakor: {
    id: 'malakor', name: 'Malakor', family: 'archivista', boss: true, speed: 11, resisteIndugio: 1, crit: 0.22,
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
