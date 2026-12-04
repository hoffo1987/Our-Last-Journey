// Renderer del diorama: sprite in pixel con luce volumetrica e profondità di campo (CONTRATTI §3). `install(ctx)` crea il renderer three.js sul canvas
// `ctx.stage`, espone `ctx.render` e disegna a ogni evento `frame` del bus.
//
//   loadArea(id)                 diorama di un luogo (dati in src/data/world/)
//   setCamera(preset, { ms })    'esplorazione' | 'battaglia' | 'primo-piano:<attore>' | 'titolo'
//   spawnActor(id, spriteId, { x, z, facing }) → attore;  actor(id) → attore | null
//   battle.enter(layout), battle.add(layout), battle.exit()
//   fx(id, opts)                 'colpo' | 'infranto' | 'cadenza' | 'sfiato' | 'eclissi:0…3'
//   setLut(nome, { ms })         'atto1' | 'atto2' | 'atto3'
// In più: follow(id) (la telecamera d'esplorazione segue un attore), area(), stato().
//
// Il renderer ascolta anche gli eventi `combat:*` (CONTRATTI §1) e anima da sé gli attori che
// hanno lo stesso id dell'unità del motore; la scena di battaglia può spegnerlo con
// `ctx.render.battle.auto = false` e chiamare `fx` e `actor().play` a mano.
//
// Nel percorso di frame non si alloca: vettori, materiali e buffer sono creati una volta.

import * as THREE from 'three';
import { LUTCubeLoader } from 'three/addons/loaders/LUTCubeLoader.js';
import { area as datiArea, zonaDiBattaglia } from '../data/world/index.js';
import { EV } from '../combat/events.js';
import { creaDiorama } from './diorama.js';
import { creaPost } from './post.js';
import { creaAttori } from './attori.js';
import { creaCamera } from './camera.js';
import { creaFx } from './fx.js';
import { creaRenderMuto } from './muto.js';
import { mescolaTabelle } from './lut.js';

const MAX_PIXEL = 2_600_000; // tetto alla risoluzione interna (circa 2200 × 1200)
const CAMPIONI = 600;

const idAtlante = (spriteId) => `atlante-${spriteId.replaceAll('_', '-')}`;

function quantile(buf, n, q) {
  const count = Math.min(n, buf.length);
  if (!count) return 0;
  const arr = Array.from(buf.subarray(0, count)).sort((x, y) => x - y);
  return arr[Math.min(count - 1, Math.floor(q * count))];
}

export async function install(ctx) {
  const { bus } = ctx;
  let gl;
  try {
    gl = new THREE.WebGLRenderer({ canvas: ctx.stage, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    globalThis.console?.info?.(`[render] diorama non disponibile: ${err.message}`);
    ctx.render = creaRenderMuto(String(err.message));
    bus.emit('render:problem', { code: 'webgl', detail: String(err.message) });
    return ctx.render;
  }
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.NoToneMapping;
  gl.setClearColor(0x0b1026, 1);
  gl.info.autoReset = false; // i contatori si azzerano a mano, una volta per frame

  // — Scena: quattro gruppi fissi; il luogo e gli attori ci entrano come figli. —
  const scena = new THREE.Scene();
  const gruppi = { mondo: new THREE.Group(), figure: new THREE.Group(), aria: new THREE.Group(), luci: new THREE.Group() };
  scena.add(gruppi.mondo, gruppi.figure, gruppi.aria, gruppi.luci);
  const camera = new THREE.PerspectiveCamera(20, 16 / 9, 1, 900);
  const post = creaPost(gl, scena, camera);
  const cam = creaCamera({ camera, bokeh: post.bokeh });

  let diorama = null;
  let attori = null;
  let fx = null;
  let zona = null; // zona di battaglia attiva
  // nemici: id → indice di casella (−1 = grande); caduti: nemici sconfitti che si stanno dissolvendo
  // (la casella è già libera per le ondate, l'attore si toglie a dissolvenza finita o all'uscita).
  const inBattaglia = { eroi: [], nemici: new Map(), caduti: new Set() };
  /** Un attore è stato tolto, da chiunque: esce anche dai conti della battaglia. */
  function attoreTolto(id) {
    inBattaglia.nemici.delete(id);
    inBattaglia.caduti.delete(id);
    const i = inBattaglia.eroi.indexOf(id);
    if (i >= 0) inBattaglia.eroi.splice(i, 1);
  }
  const manifesto = { promessa: null };
  const immagini = new Map();
  const punto = [0, 0, 0];
  let tempo = 0;
  let ultimo = performance.now();
  let pausa = false;
  let persa = false;
  let larghezza = 0;
  let altezza = 0;
  let rapporto = 0;

  // — Misure (per e2e/render.mjs e per P2): tempo della logica e del disegno, per frame. —
  const tLogica = new Float32Array(CAMPIONI);
  const tDisegno = new Float32Array(CAMPIONI);
  const tTotale = new Float32Array(CAMPIONI);
  let nMisure = 0;
  let chiamate = 0;

  // — Asset —
  function voce(id) {
    manifesto.promessa ??= ctx.loader.loadManifest();
    return manifesto.promessa.then((m) => {
      const v = m.assets.find((a) => a.id === id);
      if (!v) throw new Error(`Asset assente dal manifesto: ${id}`);
      return v;
    });
  }
  const carica = (id) => voce(id).then((v) => ctx.loader.load(v));

  async function caricaSprite(spriteId) {
    if (attori.haSprite(spriteId)) return;
    const atlante = await carica(idAtlante(spriteId));
    const bitmap = await carica(atlante.image);
    attori.registra(spriteId, atlante, bitmap);
  }

  // — LUT: una tabella per atto; le transizioni mescolano le tabelle in un buffer fisso. —
  const lut = { tabelle: new Map(), attuale: null, da: null, a: null, t: 1, durata: 0, texture: null, richiesta: null };
  const lettoreCube = new LUTCubeLoader().setType(THREE.UnsignedByteType);

  async function tabella(nome) {
    if (!lut.tabelle.has(nome)) {
      const testo = await carica(`lut-${nome}`);
      const letta = lettoreCube.parse(testo);
      const dati = letta.texture3D.image.data;
      letta.texture3D.dispose();
      lut.tabelle.set(nome, { dati, lato: letta.size });
    }
    return lut.tabelle.get(nome);
  }

  function setLut(nome, { ms = 1200 } = {}) {
    lut.richiesta = nome;
    return tabella(nome).then((tab) => {
      if (lut.richiesta !== nome) return; // nel frattempo ne è stata chiesta un'altra
      if (!lut.texture || lut.texture.image.width !== tab.lato) {
        lut.texture?.dispose();
        const t = new THREE.Data3DTexture(new Uint8Array(tab.dati.length), tab.lato, tab.lato, tab.lato);
        t.format = THREE.RGBAFormat;
        t.type = THREE.UnsignedByteType;
        t.minFilter = t.magFilter = THREE.LinearFilter;
        t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
        t.generateMipmaps = false;
        lut.texture = t;
        lut.da = new Uint8Array(tab.dati.length);
        lut.attuale = null;
      }
      if (ms <= 0 || !lut.attuale) {
        lut.texture.image.data.set(tab.dati);
        lut.t = 1;
      } else {
        lut.da.set(lut.texture.image.data);
        lut.t = 0;
        lut.durata = ms / 1000;
      }
      lut.a = tab.dati;
      lut.attuale = nome;
      lut.texture.needsUpdate = true;
      post.lut.lut = lut.texture;
      post.lut.enabled = true;
    }).catch((err) => {
      globalThis.console?.error?.(`[render] LUT «${nome}» non caricata: ${err.message}`);
    });
  }

  function aggiornaLut(dt) {
    if (lut.t >= 1) return;
    lut.t = Math.min(1, lut.t + dt / lut.durata);
    mescolaTabelle(lut.da, lut.a, lut.t * lut.t * (3 - 2 * lut.t), lut.texture.image.data);
    lut.texture.needsUpdate = true;
  }

  // — Luoghi —
  let caricamento = Promise.resolve();

  /** Carica il luogo `id`. Con `attori: false` solo lo scenario (basta al titolo). */
  function loadArea(id, { attori: conAttori = true } = {}) {
    const fai = async () => {
      const dati = datiArea(id);
      if (!diorama || diorama.area.id !== id) {
        const meta = await carica(dati.texture);
        const ids = Object.values(meta.texture).map((t) => t.image);
        const bitmap = await Promise.all(ids.map(carica));
        ids.forEach((k, i) => immagini.set(k, bitmap[i]));
        smonta();
        diorama = creaDiorama(dati, meta, immagini);
        gruppi.mondo.add(diorama.mondo);
        gruppi.figure.add(diorama.figure);
        gruppi.aria.add(diorama.aria);
        gruppi.luci.add(diorama.luci);
        scena.fog = diorama.nebbia;
        attori = creaAttori({ figure: gruppi.figure, aria: gruppi.aria, macchia: diorama.macchia, allaRimozione: attoreTolto });
        fx = creaFx({ aria: gruppi.aria, luci: gruppi.luci, regia: post.regia, passoRegia: post.passoRegia, impostazioni: () => ctx.settings });
        await setLut(dati.lut, { ms: 0 });
        await cam.imposta(dati.camere.esplorazione, { ms: 0 });
        bus.emit('render:area', { id });
      }
      if (conAttori) await Promise.all((dati.sprite ?? []).map(caricaSprite));
    };
    caricamento = caricamento.then(fai, fai);
    return caricamento;
  }

  function smonta() {
    if (!diorama) return;
    attori.libera();
    fx.libera();
    for (const k of ['mondo', 'figure', 'aria', 'luci']) gruppi[k].remove(diorama[k]);
    diorama.libera();
    diorama = null;
    zona = null;
    inBattaglia.eroi.length = 0;
    inBattaglia.nemici.clear();
    inBattaglia.caduti.clear();
    cam.segui(null);
  }

  function esigi() {
    if (!diorama) throw new Error('Nessun luogo caricato: chiamare prima loadArea(id)');
    return diorama.area;
  }

  // — Telecamera —
  function setCamera(preset, { ms = 800 } = {}) {
    const dati = esigi();
    const [nome, arg] = preset.split(':');
    const base = dati.camere[nome];
    if (!base) return Promise.reject(new Error(`Inquadratura sconosciuta: ${preset}`));
    if (nome === 'battaglia') {
      const z = zona ?? zonaDiBattaglia(dati);
      return cam.imposta({ ...base, bersaglio: [z.centro[0], base.bersaglio[1], z.centro[1]] }, { ms });
    }
    if (nome === 'primo-piano') {
      const a = arg ? attori.get(arg) : null;
      if (!a) return Promise.reject(new Error(`Primo piano su un attore che non c'è: ${arg}`));
      a.position(punto);
      return cam.imposta({ ...base, bersaglio: [punto[0], base.bersaglio[1] * (a.altezza / 1.6), punto[2]] }, { ms });
    }
    if (nome === 'esplorazione') {
      const s = cam.seguito;
      const x = s ? s.position(punto)[0] : dati.partenza.x;
      return cam.imposta({ ...base, bersaglio: [x, base.bersaglio[1], base.bersaglio[2]] }, { ms });
    }
    return cam.imposta(base, { ms });
  }

  function follow(id) {
    const dati = esigi();
    const a = id ? attori.get(id) : null;
    if (id && !a) throw new Error(`Attore sconosciuto: ${id}`);
    cam.segui(a, a ? [dati.camminabile.x[0] + 6, dati.camminabile.x[1] - 6] : null);
  }

  // — Attori —
  function spawnActor(id, spriteId, opts = {}) {
    esigi();
    if (!attori.haSprite(spriteId)) throw new Error(`Sprite non caricato: ${spriteId} (loadArea carica quelli elencati nel luogo)`);
    return attori.spawn(id, spriteId, opts);
  }
  const actor = (id) => attori?.get(id) ?? null;

  // — Battaglia —
  const voceLayout = (v) => (typeof v === 'string' ? { id: v, sprite: v } : { sprite: v.id, ...v });

  function casellaLibera(grande) {
    const occupate = new Set(inBattaglia.nemici.values());
    if (grande && !occupate.has(-1) && !occupate.has(0)) return -1;
    for (let i = 0; i < zona.nemici.length; i++) {
      if (!occupate.has(i) && !(i === 0 && occupate.has(-1))) return i;
    }
    return -2;
  }

  /** Aggiunge eroi e nemici alla battaglia in corso (ondate). Gli eroi presenti camminano al loro posto. */
  async function aggiungi({ eroi = [], nemici = [] } = {}) {
    if (!zona) throw new Error('Nessuna battaglia in corso: chiamare prima battle.enter(layout)');
    const attese = [];
    for (const v of eroi.map(voceLayout)) {
      if (inBattaglia.eroi.includes(v.id)) continue;
      const i = inBattaglia.eroi.length;
      if (i >= zona.eroi.length) throw new Error(`Troppi eroi per la zona di battaglia (${zona.eroi.length} caselle)`);
      const [x, z] = zona.eroi[i];
      inBattaglia.eroi.push(v.id);
      let a = attori.get(v.id);
      if (a) attese.push(a.walkTo(x, z).then(() => a.face('e')));
      else if (!v.fuoriScena) a = spawnActor(v.id, v.sprite, { x, z, facing: 'e' });
    }
    for (const v of nemici.map(voceLayout)) {
      if (inBattaglia.nemici.has(v.id)) continue;
      const i = casellaLibera(v.grande ?? v.sprite === 'campanaro');
      if (i === -2) throw new Error(`Troppi nemici per la zona di battaglia (${zona.nemici.length} caselle)`);
      const [x, z] = i === -1 ? zona.grande : zona.nemici[i];
      // Un attore con lo stesso id si riusa solo se è proprio quel nemico, ancora in piedi (la storia
      // può averlo messo in scena prima); un caduto o un altro sprite si sostituisce: il motore
      // ricomincia da «e1» a ogni battaglia.
      let a = attori.get(v.id);
      if (a && (inBattaglia.caduti.has(v.id) || !a.visibile || a.sprite !== v.sprite)) { a.remove(); a = null; }
      inBattaglia.nemici.set(v.id, i);
      if (a) attese.push(a.walkTo(x, z).then(() => { if (attori.get(v.id) === a) a.face('w'); }));
      else spawnActor(v.id, v.sprite, { x, z, facing: 'w' });
    }
    await Promise.all(attese);
  }

  /** Toglie tutti i nemici della battaglia, in piedi o caduti. */
  function sgombra() {
    for (const id of [...inBattaglia.nemici.keys(), ...inBattaglia.caduti]) attori.get(id)?.remove();
    inBattaglia.nemici.clear();
    inBattaglia.caduti.clear();
    inCarica.clear(); infranti.clear();
  }

  const battle = {
    /** Se vero, il renderer anima da sé gli attori sugli eventi `combat:*`. */
    auto: true,
    /**
     * Entra in battaglia. layout = { zona?: 'E1', eroi: [...], nemici: [...] }; ogni voce è un id
     * (sprite omonimo) oppure { id, sprite, grande? }. Gli id sono quelli delle unità del motore
     * ('kaelen', 'e1'…), così gli eventi `combat:*` trovano il loro attore.
     */
    async enter(layout = {}) {
      const dati = esigi();
      sgombra(); // «Riprova» può rientrare senza essere uscita: i nemici di prima se ne vanno
      zona = zonaDiBattaglia(dati, layout.zona);
      inBattaglia.eroi.length = 0;
      await Promise.all([setCamera('battaglia', { ms: layout.ms ?? 900 }), aggiungi(layout)]);
    },
    add: aggiungi,
    /** Esce: toglie i nemici, scioglie l'Eclissi e torna all'inquadratura d'esplorazione. */
    async exit({ ms = 900 } = {}) {
      if (!zona) return;
      sgombra();
      inBattaglia.eroi.length = 0;
      zona = null;
      fx.avvia('eclissi:0').catch(() => {});
      await setCamera('esplorazione', { ms });
    },
    /** La zona attiva: { centro, eroi, nemici, grande } o null. */
    zona: () => zona,
  };

  // — Effetti —
  function puntoFx(opts) {
    const a = opts.su ? attori.get(opts.su) : null;
    if (a) {
      a.position(punto);
      punto[1] += a.altezza * 0.55;
    } else if (typeof opts.x === 'number' && typeof opts.z === 'number') {
      punto[0] = opts.x; punto[1] = opts.y ?? 1; punto[2] = opts.z;
    } else if (zona) {
      punto[0] = zona.centro[0]; punto[1] = 1.2; punto[2] = zona.centro[1];
    } else {
      const p = cam.posa();
      punto[0] = p[0]; punto[1] = p[1]; punto[2] = p[2];
    }
    return a;
  }

  /**
   * Avvia un effetto. opts: { su: idAttore } oppure { x, z, y? }; senza, il centro della battaglia
   * o dell'inquadratura. 'colpo' accetta anche { elemento, forte }.
   */
  function effetto(id, opts = {}) {
    if (!fx) return Promise.reject(new Error('Nessun luogo caricato: chiamare prima loadArea(id)'));
    const a = puntoFx(opts);
    if (id === 'colpo' && a) return colpo(a, opts, false);
    if (id === 'sfiato' && a) {
      a.play('sfiato').catch(() => {});
      return fx.avvia(id, punto, { ...opts, altezza: a.altezza });
    }
    return fx.avvia(id, punto, opts);
  }

  /**
   * Un colpo su una figura (P5). Lo sbiancarsi, la posa del colpo e l'anello sono per un pixel UN lampo:
   * si decide una volta sola, nel bilancio comune a tutta la regia (fx.lampoDiColpo, lampi.js), e vale
   * per tutti e tre. Negato, restano le scintille. `conPosa`: il colpo viene dal motore (EV.DAMAGE).
   * Chi è Infranto resta a terra nella sua posa: sbianca, ma non si rialza per prendere il colpo.
   */
  function colpo(a, opts, conPosa) {
    const lampo = fx.lampoDiColpo();
    if (lampo === 1 || (lampo === 2 && !a.lampeggia)) a.flash(1, !!ctx.settings.reduceFlash);
    if (conPosa && lampo > 0 && a.richiesta !== 'hurt' && !infranti.has(a.id)) {
      // Finita la posa del colpo la figura torna a ciò che stava facendo: chi caricava, alla carica.
      const id = a.id;
      a.play('hurt').then(() => { if (actor(id) === a && a.richiesta === 'idle' && inCarica.has(id)) a.play('carica').catch(silenzio); }, silenzio);
    }
    return fx.avvia('colpo', punto, { ...opts, lampo });
  }

  // — Eventi di battaglia (CONTRATTI §1: il renderer ascolta combat:<tipo>) —
  const silenzio = () => {};
  const inCarica = new Set(); // nemici con un colpo annunciato non ancora sferrato
  const infranti = new Set(); // nemici a terra, con la Risonanza in pezzi
  const reazioni = {
    [EV.DAMAGE]: ({ targetId, element, crit }) => {
      const a = actor(targetId);
      if (!a) return;
      // Una figura già nella posa del colpo non la ricomincia, e la posa parte solo con il lampo (P5).
      puntoFx({ su: targetId });
      colpo(a, { su: targetId, elemento: element, forte: !!crit }, true).catch(silenzio);
    },
    // Un annuncio arrivato mentre il nemico è Infranto (il Rintocco finale, alla caduta di F1: voce 1b-04)
    // non lo toglie dalla posa dell'Infranto: la carica si vede quando la Risonanza si ricompone.
    [EV.TELEGRAPH]: ({ unitId }) => {
      const a = actor(unitId);
      if (!a) return;
      inCarica.add(unitId);
      if (a.anim !== 'infranto') a.play('carica').catch(silenzio);
    },
    [EV.ENEMY_ACTION]: ({ unitId }) => { inCarica.delete(unitId); actor(unitId)?.play('attack').catch(silenzio); },
    [EV.ACTION]: ({ unitId }) => { actor(unitId)?.play('attack').catch(silenzio); },
    [EV.INFRANTO]: ({ targetId }) => {
      inCarica.delete(targetId); // l'Infranto annulla il colpo annunciato
      if (!actor(targetId)) return;
      infranti.add(targetId);
      effetto('infranto', { su: targetId }).catch(silenzio);
      actor(targetId).play('infranto').catch(silenzio);
    },
    [EV.RESONANCE_RESTORED]: ({ targetId }) => { infranti.delete(targetId); actor(targetId)?.play(inCarica.has(targetId) ? 'carica' : 'idle').catch(silenzio); },
    [EV.KO]: ({ unitId, side }) => {
      inCarica.delete(unitId); infranti.delete(unitId);
      const a = actor(unitId);
      if (!a) return;
      // Il nemico cade, si dissolve e poi l'attore si toglie davvero. `a.remove()` agisce solo su
      // questo attore: se nel frattempo la battaglia è ricominciata, quello nuovo con lo stesso id resta.
      if (side === 'enemy' && inBattaglia.nemici.has(unitId)) {
        inBattaglia.nemici.delete(unitId); // la casella è libera per l'ondata successiva
        inBattaglia.caduti.add(unitId);
      }
      a.play('down').then(() => (side === 'enemy' ? a.fadeOut().then(() => a.remove()) : null), silenzio);
    },
    [EV.SFIATO]: ({ unitId }) => { if (actor(unitId)) effetto('sfiato', { su: unitId }).catch(silenzio); },
    [EV.CADENZA]: () => { effetto('cadenza').catch(silenzio); },
    [EV.ECLIPSE_STAGE]: ({ stage }) => { effetto(`eclissi:${Math.min(3, Math.max(0, stage | 0))}`).catch(silenzio); },
    [EV.ECLIPSE_DISSOLVED]: () => { effetto('eclissi:0').catch(silenzio); },
    [EV.HERO_ERASED]: ({ heroId }) => { actor(heroId)?.silhouette(true); },
    [EV.HERO_CALLED]: ({ heroId }) => { actor(heroId)?.silhouette(false); },
    [EV.ENTRANCE]: ({ heroId }) => { if (actor(heroId)) cadutaDalCampanile(heroId).catch(silenzio); },
  };
  for (const [tipo, reazione] of Object.entries(reazioni)) {
    bus.on(`combat:${tipo}`, (carico) => { if (battle.auto && fx) reazione(carico ?? {}); });
  }

  /** NOVE cade dal campanile (beat 2:40) e atterra nella sua casella, o nel punto dato dal luogo. */
  async function cadutaDalCampanile(id, verso = null) {
    const dati = esigi();
    const a = attori.get(id);
    if (!a) throw new Error(`Attore sconosciuto: ${id}`);
    if (!dati.campanile?.caduta) throw new Error(`Il luogo «${dati.id}» non ha un campanile da cui cadere`);
    const i = inBattaglia.eroi.indexOf(id);
    const arrivo = verso ?? (zona && i >= 0 ? zona.eroi[i] : dati.campanile.caduta.a);
    a.face('e');
    await a.dropFrom(dati.campanile.caduta.da, arrivo[0], arrivo[1]);
    fx.impatto(arrivo[0], arrivo[1]);
    await a.play('hurt').catch(silenzio);
  }

  // — Ciclo —
  function dimensiona() {
    const w = ctx.stage.clientWidth;
    const h = ctx.stage.clientHeight;
    if (w === larghezza && h === altezza) return w > 0 && h > 0;
    larghezza = w; altezza = h;
    if (w === 0 || h === 0) return false;
    rapporto = Math.min(globalThis.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXEL / (w * h)));
    gl.setPixelRatio(rapporto);
    gl.setSize(w, h, false);
    post.dimensiona(w, h, rapporto);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    return true;
  }

  function passo(dt, disegna = true) {
    const t0 = performance.now();
    if (!diorama || persa || !dimensiona()) return;
    tempo += dt;
    attori.aggiorna(dt, cam.imbardata(), cam.stiramento());
    fx.aggiorna(dt, tempo);
    cam.aggiorna(dt, tempo, fx.scuotimento, ctx.settings.reduceMotion);
    diorama.aggiorna(tempo, cam.imbardata(), cam.stiramento());
    aggiornaLut(dt);
    const t1 = performance.now();
    if (!disegna) return; // solo la simulazione (le prove fanno passare il tempo senza disegnare)
    gl.info.reset();
    post.composer.render(dt);
    chiamate = gl.info.render.calls;
    const t2 = performance.now();
    tLogica[nMisure % CAMPIONI] = t1 - t0;
    tDisegno[nMisure % CAMPIONI] = t2 - t1;
    tTotale[nMisure % CAMPIONI] = t2 - t0;
    nMisure++;
  }

  bus.on('frame', () => {
    const ora = performance.now();
    const dt = Math.min(0.1, (ora - ultimo) / 1000);
    ultimo = ora;
    if (!pausa) passo(dt);
  });

  ctx.stage.addEventListener('webglcontextlost', (e) => { e.preventDefault(); persa = true; });
  ctx.stage.addEventListener('webglcontextrestored', () => { persa = false; });

  // — Scene: dietro il titolo, il ponte al vespro con una deriva lenta. —
  function titolo() {
    return loadArea('ponte', { attori: false }).then(() => {
      attori.rimuoviTutti();
      fx.azzera();
      zona = null;
      cam.segui(null);
      // Il titolo muta dopo un finale: con B (la città resta al buio) le lanterne sono spente,
      // con A (l'Accensione) ardono più forte.
      const stato = ctx.saveStatus;
      const finale = (stato?.status === 'ok' || stato?.status === 'ripristinato') ? stato.save?.cantario?.ending ?? null : null;
      diorama.accendiLanterne(finale === 'B' ? 0 : finale === 'A' ? 1.5 : 1);
      return setCamera('titolo', { ms: 0 });
    });
  }
  bus.on('scene:enter', ({ id }) => {
    const p = id === 'titolo' ? titolo() : caricamento.then(() => {
      if (!diorama) return null;
      diorama.accendiLanterne(1);
      return cam.preset === diorama.area.camere.titolo ? setCamera('esplorazione', { ms: 0 }) : null;
    });
    p.catch((err) => globalThis.console?.error?.(`[render] ${err.message}`));
  });

  function stato() {
    return {
      muto: false,
      area: diorama?.area.id ?? null,
      attori: attori?.ids() ?? [],
      camera: cam.posa(),
      inMovimento: cam.inMovimento,
      lut: lut.attuale,
      fx: fx?.stato() ?? null,
      battaglia: zona ? { eroi: [...inBattaglia.eroi], nemici: [...inBattaglia.nemici.keys()] } : null,
      pixel: [gl.domElement.width, gl.domElement.height],
      chiamate,
      memoria: { geometrie: gl.info.memory.geometries, texture: gl.info.memory.textures },
    };
  }

  ctx.render = {
    muto: false,
    loadArea,
    setCamera,
    follow,
    actor,
    spawnActor,
    battle,
    fx: effetto,
    setLut,
    /** Dati del luogo caricato (punti d'interazione, zone di battaglia, zona camminabile) o null. */
    area: () => diorama?.area ?? null,
    /** NOVE cade dal campanile: usata dalla storia fuori dalla battaglia. */
    dropFromBelfry: cadutaDalCampanile,
    stato,
  };

  // Solo per il bot (?bot=1): misure e passo manuale del tempo, per e2e/render.mjs.
  if (globalThis.location && new URLSearchParams(globalThis.location.search).has('bot')) {
    globalThis.__SF_RENDER__ = Object.freeze({
      api: ctx.render,
      stato,
      /** Tempi per frame in ms: logica del renderer (JS nostro), composer.render e la loro somma. */
      tempi() {
        return {
          campioni: Math.min(nMisure, CAMPIONI),
          logica: { p50: quantile(tLogica, nMisure, 0.5), p95: quantile(tLogica, nMisure, 0.95), max: quantile(tLogica, nMisure, 1) },
          disegno: { p50: quantile(tDisegno, nMisure, 0.5), p95: quantile(tDisegno, nMisure, 0.95), max: quantile(tDisegno, nMisure, 1) },
          totale: { p50: quantile(tTotale, nMisure, 0.5), p95: quantile(tTotale, nMisure, 0.95), max: quantile(tTotale, nMisure, 1) },
        };
      },
      azzeraTempi() { nMisure = 0; },
      /** Emette un evento di battaglia sul bus, come farebbe il motore (CONTRATTI §1). */
      evento(tipo, carico) { bus.emit(`combat:${tipo}`, carico); },
      /** Seme del caso degli effetti: le prove li ripetono identici. */
      seme(v) { fx?.seme(v); },
      /** Ferma il disegno automatico: il tempo avanza solo con passo(). */
      pausa(on) { pausa = !!on; ultimo = performance.now(); },
      /** Avanza di `ms` millisecondi e disegna un frame (deterministico nel tempo); con `disegna` falso solo la simulazione. */
      passo(ms, disegna = true) { passo(ms / 1000, disegna); },
    });
  }

  // Lo scenario del titolo si prepara subito: quando il velo si apre il ponte c'è già.
  await titolo().catch((err) => globalThis.console?.error?.(`[render] ${err.message}`));
  return ctx.render;
}
