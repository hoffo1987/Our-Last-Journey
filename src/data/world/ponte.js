// Il Ponte dei Rintocchi (Atto I): dati del diorama, senza dipendenze dal renderer.
//
// Sistema di riferimento: 1 unità = 1 metro (32 px degli sprite). x corre lungo il ponte da ovest
// (x < 0, da dove arrivano Kaelen e Lyra) a est (x > 0, verso la Cattedrale); z attraversa il
// ponte, con z > 0 verso la telecamera; y è l'altezza, il tavolato sta a y = 0.
//
// Il ponte è sospeso a due campate: le funi maestre salgono dalle due porte di testa al campanile,
// che sorge dal mare di nuvole a metà del ponte, sul lato lontano. Sette forche reggono le sette
// campane sul lato lontano del tavolato; la quarta pende da una mensola del campanile. Sul lato
// vicino alla telecamera non c'è parapetto alto ma una fila di colonnini con una fune bassa:
// un parapetto pieno coprirebbe i piedi degli sprite (telecamera inclinata).
//
// Il renderer (src/render/diorama.js) costruisce la geometria da queste liste: scatole, funi,
// piani con texture, figure piatte (campane, lampioni), luci. Niente qui tocca three.js, così i
// dati si provano in Node (test/world.ponte.test.js).

const META = 22; // metà lunghezza del tavolato sospeso
const LARGO = 2.8; // metà larghezza del tavolato
const Z_FONDO = -LARGO; // bordo lontano (parapetto alto)
const Z_FRONTE = LARGO; // bordo vicino (colonnini e fune)

/** Le sette campane, da ovest a est. La seconda è quella senza batacchio (beat 0:40). */
const X_CAMPANE = [-18, -12, -6, 0, 6, 12, 18];
const Z_CAMPANA = -1.35;
const Y_ANELLO = 4.9; // altezza dell'anello: la bocca resta a 3 m, sopra le teste

const CAMPANILE = {
  x: 0, z: -6.2, larghezza: 4.6, profondita: 5.0, altezza: 17.5,
  cella: { y: 12.2, altezza: 3.2 }, // la cella campanaria, aperta sui quattro lati
};

/** Altezza della fune maestra del lato lontano all'ascissa x (due campate a parabola). */
export function altezzaFune(x) {
  const t = Math.abs(x) / META; // 0 al campanile, 1 alla porta di testa
  const corda = 11.2 + (7.4 - 11.2) * t; // retta fra l'attacco al campanile e la porta
  const freccia = 5.2 * 4 * t * (1 - t); // abbassamento a metà campata
  return corda - freccia;
}

function scatola(mat, cx, cy, cz, w, h, d) {
  return { mat, c: [cx, cy, cz], d: [w, h, d] };
}

function costruisciScatole() {
  const s = [];
  // Travi sotto il tavolato e fasce laterali (il fianco che la telecamera vede sotto le assi).
  s.push(scatola('legno-scuro', 0, -0.3, Z_FRONTE + 0.06, META * 2, 0.6, 0.12));
  s.push(scatola('legno-scuro', 0, -0.3, Z_FONDO - 0.06, META * 2, 0.6, 0.12));
  for (let x = -META + 1; x <= META - 1; x += 2) s.push(scatola('legno-ombra', x, -0.45, 0, 0.3, 0.3, LARGO * 2 + 0.5));

  // Teste del ponte: due spalle di pietra che affondano nelle nuvole.
  for (const lato of [-1, 1]) {
    s.push(scatola('pietra-scura', lato * (META + 5), -15.3, 0, 10, 30, 9));
    // Porte di testa: due piloni ai lati del passaggio e un architrave.
    for (const z of [Z_FONDO - 0.7, Z_FRONTE + 0.7]) {
      s.push(scatola('pietra', lato * (META + 0.6), 3.9, z, 1.4, 7.8, 1.2));
      s.push(scatola('pietra-chiara', lato * (META + 0.6), 7.95, z, 1.7, 0.3, 1.5));
    }
    s.push(scatola('pietra', lato * (META + 0.6), 7.0, 0, 1.2, 0.9, LARGO * 2 + 1.6));
  }

  // Campanile: pila che sale dalle nuvole, fusto, cella aperta, cuspide a gradoni.
  const c = CAMPANILE;
  const zFronte = c.z + c.profondita / 2;
  s.push(scatola('pietra-scura', c.x, -15, c.z, c.larghezza + 1.2, 30, c.profondita + 1.2));
  s.push(scatola('pietra', c.x, c.cella.y / 2, c.z, c.larghezza, c.cella.y, c.profondita));
  s.push(scatola('pietra-chiara', c.x, c.cella.y + 0.15, c.z, c.larghezza + 0.5, 0.3, c.profondita + 0.5));
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    s.push(scatola('pietra', c.x + dx * (c.larghezza / 2 - 0.4), c.cella.y + 0.3 + c.cella.altezza / 2, c.z + dz * (c.profondita / 2 - 0.4), 0.8, c.cella.altezza, 0.8));
  }
  const yTetto = c.cella.y + 0.3 + c.cella.altezza;
  s.push(scatola('pietra-chiara', c.x, yTetto + 0.2, c.z, c.larghezza + 0.6, 0.4, c.profondita + 0.6));
  s.push(scatola('rame', c.x, yTetto + 0.9, c.z, c.larghezza - 0.6, 1.0, c.profondita - 0.6));
  s.push(scatola('rame', c.x, yTetto + 1.8, c.z, c.larghezza - 2.0, 0.8, c.profondita - 2.0));
  s.push(scatola('ottone', c.x, yTetto + 2.9, c.z, 0.18, 1.4, 0.18));
  // Passerella fra il tavolato e il portale del campanile, e la mensola della quarta campana.
  s.push(scatola('legno-scuro', c.x, -0.1, (Z_FONDO + zFronte) / 2, 2.2, 0.2, Z_FONDO - zFronte));
  s.push(scatola('ombra', c.x, 1.3, zFronte + 0.02, 1.5, 2.6, 0.06)); // il vano buio del portale
  s.push(scatola('legno-scuro', c.x, Y_ANELLO + 0.25, (zFronte + Z_CAMPANA) / 2 - 0.1, 0.22, 0.22, Z_CAMPANA - zFronte + 0.5));

  // Forche delle campane (tranne la quarta): un ritto dietro il parapetto e un braccio in avanti.
  for (const x of X_CAMPANE) {
    if (x === 0) continue;
    s.push(scatola('legno-scuro', x, (Y_ANELLO + 0.6) / 2 - 0.3, Z_FONDO - 0.25, 0.3, Y_ANELLO + 1.2, 0.3));
    s.push(scatola('legno-scuro', x, Y_ANELLO + 0.25, (Z_FONDO + Z_CAMPANA) / 2 + 0.05, 0.22, 0.22, Z_CAMPANA - Z_FONDO + 0.8));
    s.push(scatola('ottone', x, Y_ANELLO + 0.06, Z_CAMPANA, 0.08, 0.16, 0.08));
  }
  s.push(scatola('ottone', 0, Y_ANELLO + 0.06, Z_CAMPANA, 0.08, 0.16, 0.08));

  // Colonnini del lato vicino, bassi: la fune fra l'uno e l'altro è in `funi`.
  for (let x = -META + 1; x <= META - 1; x += 4) {
    s.push(scatola('pietra', x, 0.3, Z_FRONTE - 0.12, 0.26, 0.6, 0.26));
    s.push(scatola('pietra-chiara', x, 0.63, Z_FRONTE - 0.12, 0.34, 0.08, 0.34));
  }

  return s;
}

function costruisciFuni() {
  const funi = [];
  // Funi maestre del lato lontano: una per campata, con i tiranti verticali ogni due metri.
  for (const lato of [-1, 1]) {
    const punti = [];
    for (let i = 0; i <= 16; i++) {
      const x = lato * (META * i) / 16;
      punti.push([x, altezzaFune(x), Z_FONDO - 0.25]);
    }
    funi.push({ mat: 'fune', raggio: 0.07, punti });
  }
  for (let x = -META + 2; x <= META - 2; x += 2) {
    if (Math.abs(x) < 3) continue; // qui c'è il campanile
    funi.push({ mat: 'fune', raggio: 0.03, punti: [[x, altezzaFune(x), Z_FONDO - 0.25], [x, -0.2, Z_FONDO - 0.25]] });
  }
  // Fune bassa del lato vicino: festoni fra i colonnini.
  for (let x = -META + 1; x < META - 1; x += 4) {
    funi.push({ mat: 'fune', raggio: 0.035, punti: [[x, 0.56, Z_FRONTE - 0.12], [x + 2, 0.4, Z_FRONTE - 0.12], [x + 4, 0.56, Z_FRONTE - 0.12]] });
  }
  return funi;
}

/** Guglie di quarzo lontane: la Cattedrale che affiora a est (beat 6:40) e qualche scoglio a ovest. */
const GUGLIE = [[62, -60, 50, 5.5], [70, -66, 72, 7], [78, -58, 44, 5], [56, -78, 34, 4.5], [92, -88, 60, 8], [104, -60, 38, 6], [-74, -92, 30, 6], [-98, -72, 40, 7], [-40, -120, 24, 5]]
  .map(([x, z, altezza, raggio]) => Object.freeze({ mat: 'quarzo-lontano', x, z, base: -22, altezza: altezza + 22, raggio }));

const X_LANTERNE = [-21, -15, -9, -3.4, 3.4, 9, 15, 21];

export const PONTE = Object.freeze({
  id: 'ponte',
  nome: 'Il Ponte dei Rintocchi',
  atto: 1,
  lut: 'atto1',
  /** Id nel manifesto dei metadati delle texture (assets/textures/ponte.json). */
  texture: 'ponte-texture',
  /** Sprite che loadArea prepara per questo luogo (atlanti in assets/sprites/). */
  sprite: Object.freeze(['kaelen', 'lyra', 'nove', 'campanaro', 'sordina', 'sordina_prima', 'sordina_grave']),

  /** Zona dove gli attori possono camminare (rettangolo sul tavolato e sulle teste di pietra). */
  camminabile: { x: [-27, 27], z: [-1.9, 1.7] },
  partenza: { x: -20, z: 0.2, facing: 'e' },

  /** Piani orizzontali con texture ripetuta: { tex, x: [da, a], z: [da, a], y }. */
  suolo: [
    { tex: 'assi', x: [-META, META], z: [-LARGO, LARGO], y: 0 },
    { tex: 'pietra', x: [-META - 10, -META], z: [-4.5, 4.5], y: 0 },
    { tex: 'pietra', x: [META, META + 10], z: [-4.5, 4.5], y: 0 },
  ],
  /** Parapetti: piani verticali con la texture ripetuta in x. Solo sul lato lontano. */
  parapetti: [
    { tex: 'parapetto', x: [-META - 10, -3.3], z: Z_FONDO + 0.05 },
    { tex: 'parapetto', x: [3.3, META + 10], z: Z_FONDO + 0.05 },
  ],
  scatole: costruisciScatole(),
  funi: costruisciFuni(),
  guglie: GUGLIE,

  /** Colori dei materiali, dalla palette master (tools/assets/sprites/solaris_49.hex). */
  materiali: {
    'legno-scuro': { colore: 0x8c7468, tex: 'assi' },
    'legno-ombra': { colore: 0x2b1a14 },
    pietra: { colore: 0xc4c8d6, tex: 'pietra' },
    'pietra-chiara': { colore: 0xffffff, tex: 'pietra' },
    'pietra-scura': { colore: 0x5d5f72, tex: 'pietra' },
    rame: { colore: 0x145a5c },
    ottone: { colore: 0xb98e2e },
    fune: { colore: 0x2b1a14 },
    ombra: { colore: 0x0a0a10, senzaLuce: true },
    'quarzo-lontano': { colore: 0x8a5fb0, sfaccettato: true },
  },

  /** Le sette campane: figure piatte appese all'anello, che dondolano piano. */
  campane: X_CAMPANE.map((x, i) => Object.freeze({
    id: `campana-${i + 1}`, x, y: Y_ANELLO, z: Z_CAMPANA, senzaBatacchio: i === 1, fase: i * 0.9,
  })),
  /** Lampioni lungo il parapetto lontano: figura, vetri accesi e una luce puntiforme calda. */
  lanterne: X_LANTERNE.map((x, i) => Object.freeze({ id: `lanterna-${i + 1}`, x, z: Z_FONDO + 0.45, yLuce: 2.62 })),
  luceLanterna: { colore: 0xffb45e, intensita: 8, distanza: 10, decadimento: 1.5 },

  campanile: Object.freeze({
    ...CAMPANILE,
    /** Da dove cade NOVE (beat 2:40) e dove atterra: il bordo della cella verso il ponte. */
    caduta: Object.freeze({ da: [-0.8, CAMPANILE.cella.y + 0.4, CAMPANILE.z + CAMPANILE.profondita / 2 + 0.2], a: [-2.2, 0.9] }),
  }),

  /**
   * Punti d'interazione della storia. Gli id sono stabili: la scena «gioco» li manda nel bus come
   * `world:interact { id }`. `raggio` è la distanza entro cui il punto si attiva.
   */
  interazioni: Object.freeze([
    Object.freeze({ id: 'campana-senza-batacchio', x: -12, z: -1.0, raggio: 1.3, etichetta: 'La campana muta', guarda: 'n' }),
    Object.freeze({ id: 'brenn', x: 8.2, z: -1.3, raggio: 1.5, etichetta: 'Brenn, mercante di tavole', guarda: 'n' }),
    Object.freeze({ id: 'parapetto-f2', x: 13.4, z: -1.9, raggio: 1.1, etichetta: 'Il parapetto', guarda: 'n' }),
    Object.freeze({ id: 'uscita-cattedrale', x: 24.5, z: 0, raggio: 1.6, etichetta: 'Verso la Cattedrale', guarda: 'e' }),
  ]),

  /**
   * Posizioni di battaglia. Gli eroi stanno a ovest e guardano a est, i nemici a est e guardano a
   * ovest: è il verso in cui si attraversa il ponte, e gli sprite dei nemici nascono rivolti a est
   * e vanno specchiati. Le caselle si assegnano nell'ordine dato; `grande` è la casella di un
   * nemico largo (il Campanaro), che la telecamera tiene al centro della sua metà.
   */
  battaglie: Object.freeze({
    // E1: davanti al campanile, da cui cade NOVE.
    E1: Object.freeze({
      centro: [0.4, 0],
      eroi: [[-3.0, 0.1], [-4.3, -1.0], [-4.5, 1.2]],
      nemici: [[2.9, 0.0], [4.2, -1.1], [4.4, 1.1], [5.7, 0.0]],
      grande: [3.9, 0.0],
    }),
    // E2 «Il parapetto»: verso la testa est, dopo Brenn.
    E2: Object.freeze({
      centro: [14.4, 0],
      eroi: [[11.0, 0.1], [9.7, -1.0], [9.5, 1.2]],
      nemici: [[16.9, 0.0], [18.2, -1.1], [18.4, 1.1], [19.7, 0.0]],
      grande: [17.9, 0.0],
    }),
  }),
  battagliaPredefinita: 'E1',

  /**
   * Inquadrature. `bersaglio` è il punto guardato, `distanza` quella della telecamera dal
   * bersaglio (ed è anche il piano a fuoco), `inclinazione` l'angolo verso il basso e `imbardata`
   * la rotazione attorno all'asse verticale, in gradi; `fov` è verticale. Il campo stretto e la
   * distanza lunga danno la prospettiva schiacciata del diorama.
   */
  camere: Object.freeze({
    titolo: Object.freeze({ bersaglio: [8, 5, 0], distanza: 50, inclinazione: -2, imbardata: -12, fov: 22, deriva: { imbardata: 6, x: 2.5, periodo: 96 }, apertura: 0.7, fascia: 14 }),
    esplorazione: Object.freeze({ bersaglio: [0, 1.25, 0], distanza: 23, inclinazione: 24, imbardata: 0, fov: 20, segue: true, apertura: 1 }),
    battaglia: Object.freeze({ bersaglio: [0, 1.6, 0], distanza: 25.5, inclinazione: 19, imbardata: -5, fov: 20, apertura: 1 }),
    'primo-piano': Object.freeze({ bersaglio: [0, 1.0, 0], distanza: 11, inclinazione: 12, imbardata: 6, fov: 20, apertura: 1.6 }),
  }),

  /** Cielo al vespro e mare di nuvole (shader in src/render/cielo.js). */
  cielo: Object.freeze({
    zenit: 0x0b1026, alto: 0x141f4a, medio: 0x4d2d66, orizzonte: 0xe8606a, bagliore: 0xf3e08e,
    direzioneSole: [0.72, 0.035, -0.69], // basso, a est-nord-est: dietro la Cattedrale
    nuvoleY: -13, velatureY: -5.5,
    nebbia: { colore: 0x6b4a86, vicino: 60, lontano: 260 },
  }),
  luci: Object.freeze({
    cielo: { alto: 0xa5b3c7, basso: 0x7d4f37, intensita: 1.9 },
    sole: { colore: 0xffb98a, intensita: 1.5 },
  }),
});

/** Riporta un punto dentro la zona camminabile dell'area. Restituisce `out` ([x, z]). */
export function limita(area, x, z, out = [0, 0]) {
  const c = area.camminabile;
  out[0] = Math.min(c.x[1], Math.max(c.x[0], x));
  out[1] = Math.min(c.z[1], Math.max(c.z[0], z));
  return out;
}

/** Il punto d'interazione più vicino a (x, z) entro il suo raggio, o null. */
export function interazioneVicina(area, x, z) {
  let migliore = null;
  let dMin = Infinity;
  for (const p of area.interazioni) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d <= p.raggio && d < dMin) { migliore = p; dMin = d; }
  }
  return migliore;
}

/** Posizioni di battaglia di una zona: { centro, eroi, nemici, grande }. Lancia se la zona non esiste. */
export function zonaDiBattaglia(area, id = area.battagliaPredefinita) {
  const z = area.battaglie[id];
  if (!z) throw new Error(`Zona di battaglia sconosciuta nell'area «${area.id}»: ${id}`);
  return z;
}
