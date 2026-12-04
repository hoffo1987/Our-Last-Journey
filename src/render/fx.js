// Effetti del diorama (CONTRATTI §3: fx): particelle e regia a tutto schermo.
//   colpo      scintille e un anello piccolo sul bersaglio
//   infranto   la Risonanza che si spezza: schegge di cristallo, onda d'urto, lampo
//   cadenza    il mondo arretra nel buio, tre battiti d'oro e la chiusa
//   sfiato     vapore e bagliore turchese di NOVE
//   eclissi:N  0 = il mondo torna; 1, 2, 3 = perde colore, si chiude, restano le sagome
//
// Fotosensibilità (TARGET P5, WCAG 2.3.1; misura in tools/lampi/analisi.mjs):
//  - ogni variazione di luminanza su una zona ampia (lampo a tutto schermo, buio della Cadenza,
//    luce degli effetti, anelli e aloni grandi) prenota le sue transizioni nel bilancio di
//    lampi.js: al massimo quattro al secondo (due lampi), due con «Meno lampi». Se non c'è posto,
//    l'effetto resta con le sole particelle e con anelli sotto la soglia di 0,1 di luminanza;
//  - le schegge hanno facce quasi dello stesso tono e girano piano: un pixel le vede passare,
//    non lampeggiare. Con «Meno lampi» sono meno, non girano, non si sommano alla luce e non
//    parte nessun lampo a tutto schermo; la luce degli effetti sale piano e resta bassa;
//  - la scossa della telecamera sposta i bordi di tutto il fotogramma e fa passare ogni linea
//    sottile due volte sugli stessi pixel: è un solo andare e tornare, corto (pochi pixel), al
//    massimo una al secondo, ed entra nello stesso bilancio; con «Meno movimento» non c'è.
// Gli effetti ripetuti a raffica si diradano da sé (meno schegge, niente anelli forti).
//
// Le particelle sono una sola mesh a istanze con memoria fissa: nessuna allocazione per frame.

import * as THREE from 'three';
import { creaBilancio, creaCaso, creaLampiDiColpo, creaLimitatore, ondaScossa, rampa } from './lampi.js';

const MAX = 320;
const FORMA = Object.freeze({ disco: 0, scheggia: 1, anello: 2, scia: 3 });

const VERTICE = /* glsl */`
  attribute vec3 aCentro;
  attribute vec2 aScala;
  attribute vec4 aColore;
  attribute vec4 aParam; // rotazione, forma, additivo, —
  varying vec2 vUv;
  varying vec4 vColore;
  varying vec2 vParam;
  void main() {
    vUv = position.xy * 2.0;
    vColore = aColore;
    vParam = aParam.yz;
    float c = cos(aParam.x);
    float s = sin(aParam.x);
    vec2 p = position.xy * aScala;
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    vec4 mv = viewMatrix * vec4(aCentro, 1.0);
    mv.xy += p;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAMMENTO = /* glsl */`
  varying vec2 vUv;
  varying vec4 vColore;
  varying vec2 vParam;
  void main() {
    float r = length(vUv);
    float a;
    vec3 c = vColore.rgb;
    if (vParam.x < 0.5) {            // disco morbido: vapore, aloni, faville
      a = smoothstep(1.0, 0.0, r);
      a *= a;
    } else if (vParam.x < 1.5) {     // scheggia: rombo allungato; le due facce hanno quasi lo stesso tono
      float d = abs(vUv.x) + abs(vUv.y);
      a = step(d, 1.0);
      c *= mix(0.94, 1.06, step(0.0, vUv.x * 0.6 + vUv.y));
      c += vec3(1.0) * step(d, 1.0) * step(0.86, d) * 0.1;
    } else if (vParam.x < 2.5) {     // anello: onda d'urto
      a = smoothstep(0.78, 0.92, r) * smoothstep(1.0, 0.94, r);
    } else {                         // scia: scintilla tirata
      a = smoothstep(1.0, 0.0, abs(vUv.x)) * smoothstep(1.0, 0.2, abs(vUv.y));
    }
    a *= vColore.a;
    if (a < 0.004) discard;
    // Alfa premoltiplicata: con «additivo» il colore si somma a ciò che c'è dietro.
    gl_FragColor = vec4(c * a, a * (1.0 - vParam.y));
  }
`;

/** Stadi dell'Eclissi: [desaturazione, vignetta, sagome]. */
export const STADI_ECLISSI = Object.freeze([
  Object.freeze([0, 0, 0]),
  Object.freeze([0.55, 0.38, 0]),
  Object.freeze([0.85, 0.6, 0.22]),
  Object.freeze([1, 0.78, 0.9]),
]);

export const ELENCO_FX = Object.freeze(['colpo', 'infranto', 'cadenza', 'sfiato', 'eclissi:0', 'eclissi:1', 'eclissi:2', 'eclissi:3']);

const TINTE = Object.freeze({
  oro: [0xf3e08e, 0xdcb94e, 0xffffff],
  cristallo: [0x8ae8d8, 0x3dbfb0, 0xffffff, 0x7a9be0],
  vapore: [0xf7f4ea, 0xd5dee9, 0xa5b3c7],
  fuoco: [0xe8606a, 0xdcb94e, 0xf3e08e],
  ghiaccio: [0x7a9be0, 0xd5dee9, 0xffffff],
  tuono: [0xf3e08e, 0xffffff, 0x8a5fb0],
});
const PER_ELEMENTO = Object.freeze({ fire: 'fuoco', fuoco: 'fuoco', ice: 'ghiaccio', ghiaccio: 'ghiaccio', thunder: 'tuono', tuono: 'tuono', lightning: 'tuono' });

// Scarti (ms) delle transizioni che ogni variazione ampia prenota: salita e discesa.
const SCARTI = Object.freeze({
  impulso: Object.freeze([0, 280]),
  impulsoLento: Object.freeze([150, 700]),
  anello: Object.freeze([60, 380]),
  bagliore: Object.freeze([0, 650]),
  buio: Object.freeze([120]),
  buioLento: Object.freeze([400]),
  risalita: Object.freeze([0]),
  scossa: Object.freeze([0, 120]),
  eclissi: Object.freeze([300]),
});
const DURATA_SCOSSA = 0.2;
/**
 * Alfa con cui un anello o un alone del colore più chiaro resta ben sotto 0,1 di luminanza.
 * Gli strati lievi si sommano fra loro: per questo ogni effetto ne mette uno solo per punto.
 */
const LIEVE = 0.1;

/**
 * @param opzioni.aria    gruppo fuori dalla profondità di campo
 * @param opzioni.luci    gruppo delle luci (sempre visibile)
 * @param opzioni.regia   uniformi del passo di regia
 * @param opzioni.passoRegia  il passo, da accendere solo quando serve
 * @param opzioni.impostazioni  () => { reduceFlash, reduceMotion }
 */
export function creaFx({ aria, luci, regia, passoRegia, impostazioni }) {
  // — Particelle —
  const centro = new Float32Array(MAX * 3);
  const scala = new Float32Array(MAX * 2);
  const colore = new Float32Array(MAX * 4);
  const param = new Float32Array(MAX * 4);
  // Stato della simulazione, per casella.
  const P = {
    vita: new Float32Array(MAX), durata: new Float32Array(MAX),
    x: new Float32Array(MAX), y: new Float32Array(MAX), z: new Float32Array(MAX),
    vx: new Float32Array(MAX), vy: new Float32Array(MAX), vz: new Float32Array(MAX),
    gravita: new Float32Array(MAX), attrito: new Float32Array(MAX),
    sx: new Float32Array(MAX), sy: new Float32Array(MAX), cresce: new Float32Array(MAX),
    rot: new Float32Array(MAX), giro: new Float32Array(MAX),
    r: new Float32Array(MAX), g: new Float32Array(MAX), b: new Float32Array(MAX), alfa: new Float32Array(MAX),
    forma: new Uint8Array(MAX), additivo: new Uint8Array(MAX), ritardo: new Float32Array(MAX),
  };
  let cursore = 0;
  let vive = 0;

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const attr = {
    centro: new THREE.InstancedBufferAttribute(centro, 3).setUsage(THREE.DynamicDrawUsage),
    scala: new THREE.InstancedBufferAttribute(scala, 2).setUsage(THREE.DynamicDrawUsage),
    colore: new THREE.InstancedBufferAttribute(colore, 4).setUsage(THREE.DynamicDrawUsage),
    param: new THREE.InstancedBufferAttribute(param, 4).setUsage(THREE.DynamicDrawUsage),
  };
  geo.setAttribute('aCentro', attr.centro);
  geo.setAttribute('aScala', attr.scala);
  geo.setAttribute('aColore', attr.colore);
  geo.setAttribute('aParam', attr.param);
  geo.instanceCount = 0;
  const materiale = new THREE.ShaderMaterial({
    vertexShader: VERTICE, fragmentShader: FRAMMENTO, transparent: true, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geo, materiale);
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.visible = false;
  aria.add(mesh);

  // Luce degli effetti: una sola, riusata (turchese per lo Sfiato, bianca per l'Infranto).
  const luce = new THREE.PointLight(0xffffff, 0, 12, 1.6);
  luci.add(luce);
  let forzaLuce = 0;
  let piccoLuce = 0;
  let salitaLuce = 0; // > 0 mentre la luce sale (con «Meno lampi» sale piano)
  let caloLuce = 4;

  const tinta = new THREE.Color();
  const caso = creaCaso();
  const casuale = (a, b) => a + caso() * (b - a);

  /** Fa nascere una particella. Tutti i campi hanno un valore predefinito. */
  function nasce(o) {
    const i = cursore;
    cursore = (cursore + 1) % MAX;
    P.durata[i] = o.durata ?? 0.6;
    P.vita[i] = P.durata[i];
    P.ritardo[i] = o.ritardo ?? 0;
    P.x[i] = o.x; P.y[i] = o.y; P.z[i] = o.z;
    P.vx[i] = o.vx ?? 0; P.vy[i] = o.vy ?? 0; P.vz[i] = o.vz ?? 0;
    P.gravita[i] = o.gravita ?? 0;
    P.attrito[i] = o.attrito ?? 0;
    P.sx[i] = o.sx ?? 0.2; P.sy[i] = o.sy ?? o.sx ?? 0.2;
    P.cresce[i] = o.cresce ?? 0;
    P.rot[i] = o.rot ?? 0; P.giro[i] = o.giro ?? 0;
    tinta.setHex(o.colore ?? 0xffffff);
    P.r[i] = tinta.r; P.g[i] = tinta.g; P.b[i] = tinta.b;
    P.alfa[i] = o.alfa ?? 1;
    P.forma[i] = o.forma ?? FORMA.disco;
    P.additivo[i] = o.additivo === false ? 0 : 1;
  }

  // — Regia —
  const bilancio = creaBilancio({ max: 4, finestraMs: 1100 });
  const raffiche = { grande: creaLimitatore({ max: 1, finestraMs: 1000 }) };
  // I lampi dei colpi stanno nello stesso bilancio degli impulsi e delle scosse (lampi.js, creaLampiDiColpo).
  const lampiColpo = creaLampiDiColpo({ bilancio });
  // Una scossa fa passare ogni linea sottile due volte sugli stessi pixel (andata e ritorno): una al secondo.
  const scosse = creaLimitatore({ max: 1, finestraMs: 1100 });
  let orologio = 0; // secondi, avanza con aggiorna()
  let lampoAttuale = 0;
  let caloLampo = 8;
  let buio = 0;
  let buioBersaglio = 0;
  const eclissi = [0, 0, 0];
  let stadio = 0;
  let scossaAmpiezza = 0;
  let scossaT = DURATA_SCOSSA;
  let scossaX = 0;
  let scossaY = 1;
  const scuotimento = [0, 0];
  let lampiConcessi = 0;
  let lampiNegati = 0;
  let variazioniNegate = 0;

  // Agenda degli effetti in corso: eventi a tempo e promesse da risolvere. Le voci nascono con
  // l'effetto (non per frame) e si tolgono quando scadono.
  const agenda = [];
  let attivi = 0;

  function tra(secondi, fn) { agenda.push({ t: orologio + secondi, fn }); }
  const meno = () => !!impostazioni().reduceFlash;

  /** Prenota le transizioni di una variazione ampia; false se nel secondo non c'è più posto. */
  function prenota(scarti) {
    bilancio.max = meno() ? 2 : 4;
    if (bilancio.prenota(orologio * 1000, scarti)) return true;
    variazioniNegate++;
    return false;
  }

  /**
   * Impulso di luce: lampo a tutto schermo e luce dell'effetto, che salgono e calano insieme
   * (per un pixel sono un lampo solo). Con «Meno lampi» il lampo non parte e la luce sale piano
   * e resta bassa. Risponde false se il bilancio lo nega: allora non parte niente.
   */
  function impulso(hexLampo, forzaLampo, calo, hexLuce, forzaDellaLuce, x, y, z, caloDellaLuce) {
    const ridotto = meno();
    if (!prenota(ridotto ? SCARTI.impulsoLento : SCARTI.impulso)) {
      if (forzaLampo > 0) lampiNegati++;
      return false;
    }
    lampiColpo.impulso(orologio * 1000); // il colpo che arriva insieme è lo stesso lampo
    if (forzaLampo > 0) {
      if (ridotto) lampiNegati++;
      else {
        lampiConcessi++;
        regia.uColoreLampo.value.setHex(hexLampo);
        lampoAttuale = Math.max(lampoAttuale, forzaLampo);
        caloLampo = calo;
      }
    }
    luce.color.setHex(hexLuce);
    luce.position.set(x, y, z);
    piccoLuce = ridotto ? forzaDellaLuce * 0.3 : forzaDellaLuce;
    caloLuce = ridotto ? caloDellaLuce * 0.6 : caloDellaLuce;
    if (ridotto) { salitaLuce = piccoLuce / 0.3; forzaLuce = Math.min(forzaLuce, piccoLuce); } else { salitaLuce = 0; forzaLuce = piccoLuce; }
    return true;
  }

  /** Velo di colore sotto la soglia di un lampo (meno di 0,1 di luminanza): i battiti della Cadenza. */
  function velo(hex, calo) {
    if (meno() || lampoAttuale > 0.1) return;
    regia.uColoreLampo.value.setHex(hex);
    lampoAttuale = 0.1;
    caloLampo = calo;
  }

  /** Anello d'urto: forte se il bilancio lo concede, altrimenti sotto soglia. */
  function anello(x, y, z, sx, cresce, durata, hex, alfaForte, ritardo = 0) {
    const forte = alfaForte > LIEVE && !meno() && prenota(SCARTI.anello);
    nasce({ x, y, z, sx, cresce, forma: FORMA.anello, colore: hex, durata, ritardo, alfa: forte ? alfaForte : Math.min(alfaForte, LIEVE) });
  }

  function scuoti(forza) {
    if (impostazioni().reduceMotion) return;
    if (scossaT < DURATA_SCOSSA) return;
    // Una al secondo, e solo se il bilancio la concede. Prima il limite delle scosse: se nega,
    // il bilancio non spende transizioni per una scossa che non parte.
    if (!scosse.consenti(orologio * 1000) || !prenota(SCARTI.scossa)) return;
    scossaAmpiezza = forza;
    scossaT = 0;
    const ang = casuale(0.9, 2.2) * (caso() < 0.5 ? 1 : -1); // soprattutto in verticale
    scossaX = Math.cos(ang);
    scossaY = Math.sin(ang);
  }

  /**
   * Il lampo di un colpo: 1 = nuovo (prenotato nel bilancio), 2 = fuso con quello appena partito,
   * 0 = negato. Chi colpisce una figura lo chiede UNA volta e con l'esito decide insieme lo sbiancarsi,
   * la posa del colpo (index.js) e l'anello (EFFETTI.colpo, che lo riceve in `o.lampo`).
   */
  function lampoDiColpo() {
    bilancio.max = meno() ? 2 : 4;
    const esito = lampiColpo.chiedi(orologio * 1000, meno() ? SCARTI.impulsoLento : SCARTI.impulso);
    if (esito === 0) variazioniNegate++;
    return esito;
  }

  function avvia(durata, costruisci) {
    attivi++;
    return new Promise((ok) => {
      costruisci();
      tra(durata, () => { attivi--; ok(); });
    });
  }

  // — Gli effetti —
  const EFFETTI = {
    colpo(p, o) {
      const nome = PER_ELEMENTO[o.elemento] ?? 'oro';
      const t = TINTE[nome];
      return avvia(0.32, () => {
        // A raffica (il bilancio dei lampi non ha più posto) restano solo le scintille.
        const pieno = (o.lampo ?? lampoDiColpo()) > 0;
        const n = pieno ? 9 : 5;
        for (let k = 0; k < n; k++) {
          const ang = casuale(0, Math.PI * 2);
          const v = casuale(2.5, 5.5);
          nasce({ x: p[0], y: p[1], z: p[2] + 0.1, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, attrito: 5, sx: casuale(0.3, 0.55), sy: 0.07, rot: ang, forma: FORMA.scia, colore: t[k % t.length], durata: casuale(0.16, 0.3) });
        }
        if (pieno) {
          const ridotto = meno();
          nasce({ x: p[0], y: p[1], z: p[2] + 0.1, sx: 0.3, cresce: 5.5, forma: FORMA.anello, colore: t[0], durata: 0.22, alfa: ridotto ? LIEVE : 0.9 });
          if (!ridotto) nasce({ x: p[0], y: p[1], z: p[2] + 0.1, sx: 0.9, cresce: -2, colore: t[2 % t.length], durata: 0.14, alfa: 0.7 });
        }
        if (o.forte) scuoti(0.06); // solo i colpi forti scuotono la telecamera
      });
    },

    infranto(p) {
      const t = TINTE.cristallo;
      return avvia(1.1, () => {
        const ridotto = meno();
        // Il primo Infranto del secondo è pieno; quelli che lo seguono a raffica hanno un quarto delle schegge.
        const pieno = raffiche.grande.consenti(orologio * 1000);
        const n = Math.round((ridotto ? 16 : 26) * (pieno ? 1 : 0.25));
        for (let k = 0; k < n; k++) {
          // Direzioni distribuite: le schegge si aprono a ventaglio invece di passare l'una sull'altra.
          const ang = ((k + casuale(0.15, 0.85)) / n) * Math.PI * 2;
          const su = Math.sin(ang) * 0.6 + 0.4;
          const v = casuale(2.2, 6.5);
          nasce({
            x: p[0] + Math.cos(ang) * 0.4, y: p[1] + Math.sin(ang) * 0.4, z: p[2] + 0.15 + casuale(0, 0.3),
            vx: Math.cos(ang) * v, vy: su * v * 0.9 + 1.5, vz: casuale(-0.6, 1.4), gravita: -11, attrito: 0.6,
            sx: casuale(0.09, 0.22), sy: casuale(0.22, 0.5), rot: ang + Math.PI / 2, giro: ridotto ? 0 : casuale(-2.5, 2.5),
            forma: FORMA.scheggia, colore: t[k % t.length], durata: casuale(0.55, 0.9),
            additivo: !ridotto && k % 3 === 0, alfa: ridotto ? 0.8 : 1,
          });
        }
        const luceOk = impulso(0xd5dee9, 0.5, 7, t[0], 60, p[0], p[1] + 0.4, p[2] + 1.2, 3.2);
        scuoti(0.08);
        // Un anello solo: forte se il bilancio lo concede, altrimenti lieve.
        anello(p[0], p[1], p[2] + 0.2, 0.5, 11, 0.34, t[0], 0.7);
        // Alone al centro: c'è solo con l'impulso, con cui sale e cala (per un pixel è lo stesso lampo).
        if (luceOk && !ridotto) nasce({ x: p[0], y: p[1], z: p[2] + 0.2, sx: 2.2, cresce: -4, colore: t[0], durata: 0.35, alfa: 0.45 });
        const brilli = Math.round((ridotto ? 5 : 10) * (pieno ? 1 : 0.4));
        for (let k = 0; k < brilli; k++) {
          nasce({ x: p[0] + casuale(-1.1, 1.1), y: p[1] + casuale(-0.7, 1.1), z: p[2] + 0.3, sx: 0.12, cresce: 0.5, colore: 0xffffff, durata: casuale(0.3, 0.6), ritardo: casuale(0.1, 0.5) });
        }
      });
    },

    cadenza(p) {
      const t = TINTE.oro;
      const faville = (n) => {
        for (let k = 0; k < n; k++) {
          nasce({
            x: p[0] + casuale(-3.2, 3.2), y: casuale(0.1, 0.5), z: p[2] + casuale(-1.4, 1.4),
            vy: casuale(1.6, 3.6), attrito: 0.4, sx: casuale(0.06, 0.13), cresce: -0.03,
            colore: t[k % t.length], durata: casuale(0.8, 1.4), ritardo: casuale(0, 0.18),
          });
        }
      };
      // Tre battiti lievi: faville, un anello e un velo d'oro sotto la soglia di un lampo.
      const battito = () => {
        faville(12);
        anello(p[0], p[1], p[2] + 0.2, 0.6, 7, 0.5, t[0], 0.07); // col velo sopra resta sotto soglia
        velo(0xf3e08e, 6);
      };
      return avvia(2.3, () => {
        const ridotto = meno();
        // Il mondo arretra nel buio, se il bilancio lo concede; risale insieme alla chiusa, così
        // per un pixel la risalita e il lampo sono una sola transizione.
        const alBuio = prenota(ridotto ? SCARTI.buioLento : SCARTI.buio);
        if (alBuio) buioBersaglio = ridotto ? 0.6 : 1;
        battito();
        tra(0.42, battito);
        tra(0.84, battito);
        // La chiusa: l'unico lampo vero della Cadenza.
        tra(1.38, () => {
          faville(ridotto ? 20 : 34);
          buioBersaglio = 0;
          const luceOk = impulso(0xf3e08e, 0.5, 6, t[0], 70, p[0], p[1] + 0.6, p[2] + 1.5, 2.6);
          if (alBuio && !luceOk) bilancio.registra(orologio * 1000, SCARTI.risalita); // il buio risale comunque
          scuoti(0.08);
          anello(p[0], p[1], p[2] + 0.2, 0.6, 16, 0.5, t[0], 0.8);
          const raggi = ridotto ? 8 : 16;
          for (let k = 0; k < raggi; k++) {
            const ang = (k / raggi) * Math.PI * 2;
            nasce({ x: p[0], y: p[1], z: p[2] + 0.2, vx: Math.cos(ang) * 7, vy: Math.sin(ang) * 7, attrito: 3, sx: 0.9, sy: 0.08, rot: ang, forma: FORMA.scia, colore: t[k % t.length], durata: 0.45, alfa: ridotto ? 0.7 : 1 });
          }
        });
      });
    },

    sfiato(p, o) {
      const t = TINTE.vapore;
      const alto = o.altezza ?? 1.7;
      const sbuffo = () => {
        for (let k = 0; k < 6; k++) {
          const lato = k % 2 ? 1 : -1;
          nasce({
            x: p[0] + lato * casuale(0.1, 0.3), y: alto + casuale(-0.1, 0.15), z: p[2] + 0.12,
            vx: lato * casuale(0.5, 1.6), vy: casuale(1.4, 2.8), vz: casuale(-0.2, 0.5), attrito: 1.4,
            sx: casuale(0.3, 0.5), cresce: casuale(0.9, 1.6), colore: t[k % t.length], durata: casuale(0.8, 1.3),
            alfa: 0.5, additivo: false,
          });
        }
      };
      return avvia(1.5, () => {
        sbuffo();
        tra(0.14, sbuffo); tra(0.3, sbuffo); tra(0.48, sbuffo); tra(0.7, sbuffo);
        // Bagliore turchese: il nucleo che si raffredda. Pieno se il bilancio lo concede.
        const pieno = prenota(SCARTI.bagliore);
        const ridotto = meno();
        nasce({ x: p[0], y: alto * 0.62, z: p[2] + 0.25, sx: 1.2, cresce: 1.4, colore: 0x3dbfb0, durata: 1.3, alfa: pieno ? (ridotto ? 0.35 : 0.55) : 0.2 });
        nasce({ x: p[0], y: alto * 0.62, z: p[2] + 0.25, sx: 0.5, cresce: 0.5, colore: 0x8ae8d8, durata: 0.9, alfa: pieno ? 0.8 : 0.3 });
        for (let k = 0; k < 8; k++) {
          nasce({ x: p[0] + casuale(-0.5, 0.5), y: casuale(0.4, 1.4), z: p[2] + 0.2, vy: casuale(0.4, 1.2), sx: 0.07, colore: 0x8ae8d8, durata: casuale(0.6, 1.2), ritardo: casuale(0, 0.6) });
        }
        if (pieno) {
          luce.color.setHex(0x3dbfb0);
          luce.position.set(p[0], alto * 0.7, p[2] + 0.9);
          piccoLuce = ridotto ? 14 : 46;
          caloLuce = ridotto ? 0.9 : 1.5;
          if (ridotto) { salitaLuce = piccoLuce / 0.3; forzaLuce = Math.min(forzaLuce, piccoLuce); } else { salitaLuce = 0; forzaLuce = piccoLuce; }
        }
      });
    },
  };

  function eclissiA(n) {
    if (!(n >= 0 && n < STADI_ECLISSI.length)) return Promise.reject(new Error(`Stadio dell'Eclissi non valido: ${n}`));
    // L'Eclissi la impone la storia: la sua rampa entra nel bilancio senza poter essere negata.
    if (n !== stadio) bilancio.registra(orologio * 1000, SCARTI.eclissi);
    stadio = n;
    // La promessa si risolve quando la rampa è arrivata (controllata in aggiorna).
    attivi++;
    return new Promise((ok) => { attese.push(ok); });
  }
  const attese = [];

  /**
   * Avvia un effetto. `punto` è [x, y, z] nel mondo (il renderer lo ricava dall'attore o dalla
   * zona di battaglia). Restituisce una promessa che si risolve quando l'effetto è finito.
   */
  function avviaFx(id, punto, opts = {}) {
    if (id.startsWith('eclissi:')) return eclissiA(Number(id.slice(8)));
    const f = EFFETTI[id];
    if (!f) return Promise.reject(new Error(`Effetto sconosciuto: ${id}`));
    return f(punto, opts);
  }

  function aggiorna(dt) {
    orologio += dt;
    // Agenda.
    for (let i = 0; i < agenda.length; i++) {
      if (agenda[i].t <= orologio) {
        const voce = agenda[i];
        agenda[i] = agenda[agenda.length - 1];
        agenda.length--;
        i--;
        voce.fn();
      }
    }
    // Particelle: integrazione e scrittura compatta nei buffer della GPU.
    let j = 0;
    for (let i = 0; i < MAX; i++) {
      if (P.vita[i] <= 0) continue;
      if (P.ritardo[i] > 0) { P.ritardo[i] -= dt; continue; }
      P.vita[i] -= dt;
      if (P.vita[i] <= 0) continue;
      const freno = Math.exp(-P.attrito[i] * dt);
      P.vx[i] *= freno; P.vy[i] *= freno; P.vz[i] *= freno;
      P.vy[i] += P.gravita[i] * dt;
      P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt;
      P.sx[i] = Math.max(0, P.sx[i] + P.cresce[i] * dt);
      if (P.forma[i] !== FORMA.scheggia && P.forma[i] !== FORMA.scia) P.sy[i] = P.sx[i];
      P.rot[i] += P.giro[i] * dt;
      const k = P.vita[i] / P.durata[i];
      centro[j * 3] = P.x[i]; centro[j * 3 + 1] = P.y[i]; centro[j * 3 + 2] = P.z[i];
      scala[j * 2] = P.sx[i]; scala[j * 2 + 1] = P.sy[i];
      colore[j * 4] = P.r[i]; colore[j * 4 + 1] = P.g[i]; colore[j * 4 + 2] = P.b[i];
      colore[j * 4 + 3] = P.alfa[i] * Math.min(1, k * 2.2);
      param[j * 4] = P.rot[i]; param[j * 4 + 1] = P.forma[i]; param[j * 4 + 2] = P.additivo[i];
      j++;
    }
    if (j > 0 || vive > 0) {
      attr.centro.needsUpdate = attr.scala.needsUpdate = attr.colore.needsUpdate = attr.param.needsUpdate = true;
    }
    vive = j;
    geo.instanceCount = j;
    mesh.visible = j > 0;

    // Regia.
    const ridotto = meno();
    lampoAttuale = ridotto ? 0 : lampoAttuale * Math.exp(-caloLampo * dt);
    if (lampoAttuale < 0.004) lampoAttuale = 0;
    buio = rampa(buio, buioBersaglio, ridotto ? 0.9 : 3.5, dt);
    const bersaglio = STADI_ECLISSI[stadio];
    const passo = ridotto ? 0.45 : 0.85;
    let arrivata = true;
    for (let i = 0; i < 3; i++) {
      eclissi[i] = rampa(eclissi[i], bersaglio[i], passo, dt);
      if (eclissi[i] !== bersaglio[i]) arrivata = false;
    }
    if (arrivata && attese.length) {
      attivi -= attese.length;
      for (let i = 0; i < attese.length; i++) attese[i]();
      attese.length = 0;
    }
    regia.uLampo.value = lampoAttuale;
    regia.uBuio.value = buio;
    regia.uDesat.value = eclissi[0];
    regia.uVignetta.value = eclissi[1];
    regia.uSagome.value = eclissi[2];
    passoRegia.enabled = lampoAttuale > 0 || buio > 0 || eclissi[0] > 0 || eclissi[1] > 0 || eclissi[2] > 0;

    // Luce degli effetti: sale (subito, o piano con «Meno lampi») e poi cala.
    if (salitaLuce > 0) {
      forzaLuce += salitaLuce * dt;
      if (forzaLuce >= piccoLuce) { forzaLuce = piccoLuce; salitaLuce = 0; }
    } else {
      forzaLuce *= Math.exp(-caloLuce * dt);
      if (forzaLuce < 0.05) forzaLuce = 0;
    }
    luce.intensity = forzaLuce;

    // Scossa della telecamera: un solo andare e tornare.
    if (scossaT < DURATA_SCOSSA && !impostazioni().reduceMotion) {
      scossaT += dt;
      const w = scossaAmpiezza * ondaScossa(scossaT, DURATA_SCOSSA);
      scuotimento[0] = w * scossaX;
      scuotimento[1] = w * scossaY;
    } else {
      scossaT = DURATA_SCOSSA;
      scuotimento[0] = 0;
      scuotimento[1] = 0;
    }
  }

  return {
    avvia: avviaFx,
    lampoDiColpo,
    aggiorna,
    /** Spostamento della telecamera per la scossa: [dx, dy] in metri. */
    scuotimento,
    /** Polvere d'impatto (la caduta di NOVE) e colpo di telecamera. */
    impatto(x, z) {
      for (let k = 0; k < 14; k++) {
        const ang = casuale(0, Math.PI * 2);
        nasce({ x, y: 0.15, z: z + 0.1, vx: Math.cos(ang) * casuale(1.5, 4), vy: casuale(0.3, 1.4), vz: Math.sin(ang) * 0.8, attrito: 2.6, sx: casuale(0.3, 0.6), cresce: 1.3, colore: 0xa5b3c7, durata: casuale(0.5, 0.9), alfa: 0.4, additivo: false });
      }
      scuoti(0.12);
      anello(x, 0.2, z + 0.1, 0.5, 8, 0.35, 0xd5dee9, 0.7);
    },
    stato() {
      return {
        attivi, particelle: vive, stadio, lampo: lampoAttuale, buio, eclissi: [eclissi[0], eclissi[1], eclissi[2]],
        scossa: scossaT < DURATA_SCOSSA ? scossaAmpiezza : 0, luce: forzaLuce, lampiConcessi, lampiNegati, variazioniNegate,
        transizioniNelSecondo: bilancio.picco(), regiaAccesa: passoRegia.enabled,
      };
    },
    /** Seme del caso degli effetti: le prove li ripetono identici. */
    seme(v) { caso.seme(v); },
    azzera() {
      stadio = 0; buioBersaglio = 0; buio = 0; lampoAttuale = 0; forzaLuce = 0; salitaLuce = 0;
      scossaT = DURATA_SCOSSA; scuotimento[0] = scuotimento[1] = 0;
      eclissi[0] = eclissi[1] = eclissi[2] = 0;
      P.vita.fill(0);
      lampiColpo.azzera();
    },
    libera() {
      geo.dispose();
      materiale.dispose();
      aria.remove(mesh);
      luci.remove(luce);
    },
  };
}
