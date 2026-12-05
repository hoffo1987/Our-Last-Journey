// Scena «gioco»: l'esplorazione del Ponte e la storia dell'Atto I (CONTRATTI §4–§5).
//
//   Entrata:  scenes.go('gioco', { resume })   resume: un salvataggio (Continua) oppure null (nuova partita)
//             scenes.go('gioco', { ritorno })  ritorno: l'esito della scena «battaglia» (onEnd)
//
// La storia comanda, la scena esegue: ogni `story:command` del copione (atto1.ink) diventa regia sul
// diorama (camera, walk, play), audio (music e sfx li inoltra già l'installer della storia), un punto
// di controllo (checkpoint: si salva), oppure un'attesa (battle, fragment, sequence) a cui la scena
// risponde con ctx.story.resolve(esito). Le battute le mostra il dialogo (src/ui/dialogue.js).
//
// Fuori dalle battute, quando la storia offre solo interazioni nel mondo (il giro del Ponte dopo E1),
// Kaelen si muove con le frecce (o WASD) e gli altri lo seguono; vicino a un punto d'interazione
// compare il suo nome e Invio (o Spazio, Z) lo usa: `world:interact { id }` → la storia prende la
// scelta «ispezione» corrispondente. M apre la pausa.

import { h, mount, veil } from '../ui/dom.js';
import { createDialogue } from '../ui/dialogue.js';
import { apriPausa } from '../ui/pausa.js';
import { apriSceltaFrammento } from '../ui/frammento.js';
import { actionForKey } from '../core/input.js';
import { area as datiArea, limita, interazioneVicina } from '../data/world/index.js';
import { recoverAfterFight, riceviTonici } from '../combat/index.js';
import { FRAGMENTS } from '../data/combat/fragments.js';
import { HEROES } from '../data/combat/heroes.js';
import { creaPartita, scriviPartita, segnaFrammento, scorriTempo } from './partita.js';

const AREA = 'ponte';
const STORIA = 'solaris';
const PASSO = 4.2; // metri al secondo, Kaelen guidato dal giocatore
const SALVATO = 'Salvato.'; // interfaccia.json, «salvataggio»
const SEMI = Object.freeze({ E1: 7 }); // il seme del PRNG di ogni scontro: lo stesso a ogni partita
const EROI = Object.freeze(['kaelen', 'lyra', 'nove']);
// Chi segue Kaelen e a che distanza lungo il suo cammino (metri), con uno scarto di traverso.
const SEGUACI = Object.freeze([['lyra', 1.5, 0.35], ['nove', 2.9, -0.35]]);
const DIREZIONI = Object.freeze({ su: [0, -1], giu: [0, 1], sinistra: [-1, 0], destra: [1, 0] });
const bot = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('bot');

/** Torna al titolo, con il salvataggio riletto (il titolo mostra «Continua» da ctx.saveStatus). */
async function tornaAlTitolo(ctx) {
  ctx.saveStatus = ctx.saves.load();
  ctx.partita = null;
  await veil(false, { reduceMotion: ctx.settings.reduceMotion });
  await ctx.scenes.go('titolo');
  await veil(true, { reduceMotion: ctx.settings.reduceMotion });
}

/** «Ricomincia» dalla pausa, confermato: la partita si cancella e se ne apre una nuova. */
async function ricomincia(ctx) {
  ctx.saves.wipe();
  ctx.saveStatus = ctx.saves.load();
  ctx.partita = null;
  await ctx.startGame({ resume: null });
}

/** La fine di uno scontro (onEnd della scena «battaglia»). */
function fineBattaglia(ctx, esito) {
  if (esito.ricomincia) return ricomincia(ctx);
  if (esito.titolo) return tornaAlTitolo(ctx);
  return ctx.scenes.go('gioco', { ritorno: esito });
}

export function createGameScene() {
  let ctx = null;
  let r = null; // ctx.render
  let area = null;
  let params = {};
  let root = null;
  let dialogo = null;
  let partita = null;
  let suggerimento = null; // il nome del punto d'interazione vicino
  let avviso = null; // «Salvato.»
  let avvisoFino = 0;
  let pannello = null; // la scelta su un Frammento, aperta
  let modo = 'storia'; // 'storia' | 'sequenza' | 'frammento' | 'battaglia' | 'fine'
  let chiusa = false;
  let avviata = false;
  let inPausa = false;
  let orologio = 0; // ms di scena, fermi in pausa
  let timers = [];
  let camGen = 0;
  let inMarcia = false;
  let liberoPrima = false;
  let ultimoTasto = null;
  const premuti = new Set();
  const cammini = new Map(); // id attore → promessa del cammino chiesto dalla storia
  const scia = []; // il cammino di Kaelen: [[x, z], …], un punto ogni 25 cm
  const offs = [];
  const tmp = [0, 0, 0];
  const tmp2 = [0, 0, 0];
  const fuori = [0, 0];

  const riduci = () => !!ctx?.settings?.reduceMotion;
  const attesa = (ms) => (ms <= 0 ? Promise.resolve() : new Promise((resolve) => { timers.push({ t: orologio + ms, resolve }); }));
  const errore = (err) => globalThis.console?.error?.(`[gioco] ${err?.stack ?? err?.message ?? err}`);
  const suono = (id) => ctx.bus.emit('sfx', { id });

  // ——— Storia ———

  function avanza() {
    if (chiusa) return;
    try {
      ctx.story.next();
    } catch (err) {
      errore(err);
    }
  }

  /** Il giocatore può muoversi: la storia offre solo interazioni nel mondo e niente è aperto. */
  function puoMuovere() {
    if (chiusa || inPausa || pannello || modo !== 'storia' || !ctx.story.loaded) return false;
    if (dialogo.state().open || ctx.story.status() !== 'choice') return false;
    const scelte = ctx.story.choices();
    return scelte.length > 0 && scelte.every((c) => c.inspect);
  }

  function aperta(id) {
    return ctx.story.choices().some((c) => c.inspect === id && !c.disabled);
  }

  function comando(p) {
    if (chiusa) return;
    const [a0, a1, a2] = p.args ?? [];
    if (p.waiting) {
      // Le attese si risolvono fuori dal gestore: la storia sta ancora emettendo il passo.
      if (p.name === 'battle') battaglia(a0).catch(errore);
      else if (p.name === 'fragment') frammento(a0).catch(errore);
      else if (p.name === 'sequence') sequenza(a0).catch(errore);
      return;
    }
    switch (p.name) {
      case 'checkpoint': puntoDiControllo(a0); break;
      case 'camera': inquadra(a0); break;
      case 'walk': cammina(a0, a1, a2); break;
      case 'play': recita(a0, a1); break;
      case 'fx': Promise.resolve(r.fx?.(a0)).catch(errore); break;
      default: break; // music e sfx: li inoltra l'installer della storia; ending: lo tiene la storia
    }
  }

  // ——— Salvataggio ———

  function posizioneDiKaelen() {
    const k = r.actor('kaelen');
    if (!k) return partita.posizione;
    k.position(tmp);
    return { x: Math.round(tmp[0] * 100) / 100, z: Math.round(tmp[2] * 100) / 100 };
  }

  function salva(checkpoint = null) {
    try {
      partita.posizione = posizioneDiKaelen();
      scriviPartita(ctx, partita, { checkpoint, storia: ctx.story.snapshot() });
      mostraAvviso(SALVATO);
    } catch (err) {
      errore(err);
    }
  }

  function puntoDiControllo(id) {
    // Dentro il gestore, snapshot() è lo stato da cui il passo si ripete: riprendendo, la storia
    // riparte da qui, con la regia del passo.
    salva(id);
  }

  function mostraAvviso(testo) {
    avviso.textContent = testo;
    avviso.hidden = false;
    avvisoFino = orologio + 1800;
  }

  // ——— Regia sul diorama ———

  function genera(id, x, z, facing = 'e') {
    try {
      const [gx, gz] = limita(area, x, z, [0, 0]);
      return r.spawnActor(id, id, { x: gx, z: gz, facing });
    } catch (err) {
      errore(err);
      return null;
    }
  }

  function attendiCammini() {
    return Promise.all([...cammini.values()]);
  }

  /** Inquadratura: dopo i cammini in corso; l'ultima chiesta vince. Primo piano su chi non c'è: esplorazione. */
  function inquadra(preset, ms = riduci() ? 0 : 900) {
    const g = ++camGen;
    return attendiCammini().then(() => {
      if (g !== camGen || chiusa) return null;
      let p = preset;
      if (p.startsWith('primo-piano:') && !r.actor(p.slice('primo-piano:'.length))) p = 'esplorazione';
      if (p === 'esplorazione' && r.actor('kaelen')) r.follow('kaelen');
      return r.setCamera(p, { ms });
    }).catch(errore);
  }

  function volgi(id, versoId) {
    const a = r.actor(id);
    const b = r.actor(versoId);
    if (!a || !b) return;
    a.position(tmp); b.position(tmp2);
    a.face(tmp2[0] < tmp[0] ? 'w' : 'e');
  }

  function cammina(id, x, z) {
    const [tx, tz] = limita(area, x, z, [0, 0]);
    let a = r.actor(id);
    // Chi entra in scena arriva dalla capitale, a ovest, qualche passo prima del punto.
    if (!a) a = genera(id, tx - 6, tz + 0.8, 'e');
    if (!a) return;
    if (id === 'lyra') partita.flags.lyra = true;
    a.position(tmp);
    const d = Math.hypot(tx - tmp[0], tz - tmp[2]);
    const prima = id === 'lyra' && !partita.flags.lyraArrivata;
    const p = a.walkTo(tx, tz, { velocita: d > 7 ? 4.6 : 2.6 }).then(() => {
      if (chiusa || r.actor(id) !== a) return;
      if (prima) {
        // I.02: Lyra arriva al varco; i due si guardano.
        partita.flags.lyraArrivata = true;
        volgi('lyra', 'kaelen');
        volgi('kaelen', 'lyra');
      } else a.face('e');
    });
    cammini.set(id, p);
    p.finally(() => { if (cammini.get(id) === p) cammini.delete(id); });
  }

  function recita(id, anim) {
    // Brenn porge i due Tonici (I.08): la scena li aggiunge al party su questo gesto, una volta.
    if (id === 'brenn' && anim === 'porge' && !partita.flags.tonici) {
      partita.party = riceviTonici(partita.party);
      partita.flags.tonici = true;
    }
    r.actor(id)?.play(anim).catch(() => {});
  }

  /** I personaggi presenti all'ingresso nella scena (nuova partita, ripresa, ritorno da uno scontro). */
  function preparaAttori() {
    const ritorno = !!params.ritorno;
    if (!ritorno) for (const id of EROI) r.actor(id)?.remove();
    const pos = partita.posizione ?? area.partenza;
    let k = r.actor('kaelen');
    if (!k) k = genera('kaelen', pos.x, pos.z, area.partenza.facing);
    if (!k) return;
    k.position(tmp);
    const presenti = { lyra: !!partita.flags.lyra, nove: !!partita.flags.noveInGioco };
    for (const [id, dist, dz] of SEGUACI) {
      if (presenti[id] && !r.actor(id)) genera(id, tmp[0] - dist, tmp[2] + dz, 'e');
    }
    for (const id of EROI) {
      const a = r.actor(id);
      if (!a) continue;
      a.silhouette?.(false);
      a.play('idle').catch(() => {});
    }
    r.follow('kaelen');
  }

  // ——— Attese della storia ———

  async function battaglia(id) {
    modo = 'battaglia';
    premuti.clear();
    // Il copione porta i due al punto dello scontro prima di battle(): si aspetta che arrivino.
    await Promise.race([attendiCammini(), attesa(8000)]);
    if (chiusa) return;
    const riprova = partita.riprova?.scontro === id ? partita.riprova.punto : null;
    ctx.scenes.go('battaglia', {
      encounterId: id,
      party: partita.party,
      seed: SEMI[id] ?? 1,
      riprova,
      onEnd: (esito) => fineBattaglia(ctx, esito),
    }).catch(errore);
  }

  /** La scelta su un Frammento trovato sul Ponte (F2, F3): fuori dalla battaglia. */
  async function frammento(id) {
    modo = 'frammento';
    premuti.clear();
    fermaKaelen();
    const f = FRAGMENTS[id];
    const eroi = EROI.filter((x) => r.actor(x)).map((x) => ({ id: x, name: HEROES[x].name }));
    pannello = apriSceltaFrammento(root, {
      frammento: f,
      testo: id === 'F3' ? null : (partita.testi[id] ?? null), // F3 si sceglie senza poterlo leggere (I.09)
      eroi,
      lessico: (v) => { if (partita.lessico.has(v)) return false; partita.lessico.add(v); return true; },
      suono,
      riduci: riduci(),
    });
    root.dataset.frammento = id;
    const { esito } = await pannello.promessa;
    pannello = null;
    delete root.dataset.frammento;
    if (chiusa) return;
    segnaFrammento(partita, id, esito);
    try {
      ctx.story.setFragment(id, esito); // prima di next(): il passo che segue la conferma
      if (ctx.story.pending()?.name === 'fragment') ctx.story.resolve(esito);
    } catch (err) {
      errore(err);
    }
    modo = 'storia';
    avanza();
    // La scelta su un Frammento non si perde: si salva qui, con la storia tornata al giro del Ponte.
    if (ctx.story.status() === 'choice') salva();
  }

  async function sequenza(nome) {
    modo = 'sequenza';
    premuti.clear();
    fermaKaelen();
    root.dataset.sequenza = nome;
    try {
      if (nome === 'vespro') await vespro();
      else if (nome === 'uscita_ponte') await uscitaDalPonte();
    } catch (err) {
      errore(err);
    }
    delete root.dataset.sequenza;
    if (chiusa) return;
    modo = 'storia';
    try {
      if (ctx.story.pending()?.name === 'sequence') ctx.story.resolve('fatto');
    } catch (err) {
      errore(err);
    }
    avanza();
  }

  /**
   * I.01 · Vespro sul Ponte: quindici secondi senza testo. Le sette campane suonano da sole (la prima
   * l'ha chiesta il copione), la telecamera le guarda dall'alto e scende piano su Kaelen, al varco.
   */
  async function vespro() {
    inquadra('titolo', 0);
    for (let i = 1; i < 7; i++) attesa(i * 1600).then(() => { if (!chiusa) suono('campana-ponte'); });
    await attesa(7600);
    inquadra('esplorazione', riduci() ? 0 : 6000);
    await attesa(7400);
  }

  /** I.12 · Uscita dal Ponte: cinque secondi senza testo; il party va verso la Cattedrale, poi il buio. */
  async function uscitaDalPonte() {
    const xFine = area.camminabile.x[1];
    for (const [id, dietro] of [['kaelen', 0], ['lyra', 1.4], ['nove', 2.8]]) {
      const a = r.actor(id);
      if (!a) continue;
      a.position(tmp);
      a.walkTo(xFine - dietro, tmp[2], { velocita: 2.2 });
    }
    await attesa(3800);
    await veil(false, { reduceMotion: riduci() });
    await attesa(800);
  }

  async function fine() {
    if (modo === 'fine') return;
    modo = 'fine';
    premuti.clear();
    await attesa(400);
    if (chiusa) return;
    await tornaAlTitolo(ctx);
  }

  /** Di ritorno da uno scontro: Frammenti, vita (recupero fra gli scontri) e la storia che riprende. */
  function ritorno(esito) {
    if (esito.result === 'victory') {
      partita.testi = { ...partita.testi, ...(esito.testi ?? {}) };
      const nuovi = esito.party?.fragments ?? {};
      for (const [id, stato] of Object.entries(nuovi)) {
        if (stato !== 'missing' && stato !== partita.party.fragments[id]) segnaFrammento(partita, id, stato);
      }
      partita.party = recoverAfterFight({ ...esito.party, fragments: { ...partita.party.fragments } });
      partita.riprova = null;
    }
    // La storia aspetta ancora qualcosa dallo scontro solo se lo scontro è finito prima del previsto.
    try {
      const attesaStoria = ctx.story.pending();
      if (attesaStoria?.name === 'battle') ctx.story.resolve('vittoria');
      else if (attesaStoria?.name === 'sequence') ctx.story.resolve('fatto');
    } catch (err) {
      errore(err);
    }
    avanza();
  }

  function avvia() {
    try {
      if (params.ritorno) { ritorno(params.ritorno); return; }
      const s = params.resume ?? null;
      if (s?.riprova?.storia) ctx.story.restore(s.riprova.storia); // in mezzo a uno scontro: dal punto di ripresa
      else if (s?.story?.runtime) ctx.story.restore(s.story.runtime);
      else ctx.story.start();
      avanza();
    } catch (err) {
      errore(err);
    }
  }

  // ——— Esplorazione ———

  function fermaKaelen() {
    if (!inMarcia) return;
    inMarcia = false;
    const k = r.actor('kaelen');
    if (!k) return;
    k.position(tmp);
    k.walkTo(tmp[0], tmp[2]);
    k.play('idle').catch(() => {});
  }

  /** Il punto della scia di Kaelen a `dist` metri dietro di lui (null se la scia è più corta). */
  function dietro(kx, kz, dist) {
    let acc = 0;
    let px = kx;
    let pz = kz;
    for (let i = scia.length - 1; i >= 0; i--) {
      const [sx, sz] = scia[i];
      const seg = Math.hypot(sx - px, sz - pz);
      if (seg > 0 && acc + seg >= dist) {
        const f = (dist - acc) / seg;
        return [px + (sx - px) * f, pz + (sz - pz) * f];
      }
      acc += seg;
      px = sx; pz = sz;
    }
    return null;
  }

  function seguaci(kx, kz) {
    const ultimo = scia[scia.length - 1];
    if (!ultimo || Math.hypot(kx - ultimo[0], kz - ultimo[1]) > 0.25) {
      scia.push([kx, kz]);
      if (scia.length > 64) scia.shift();
    }
    for (const [id, dist, dz] of SEGUACI) {
      const a = r.actor(id);
      if (!a) continue;
      const t = dietro(kx, kz, dist);
      if (!t) continue;
      limita(area, t[0], t[1] + dz, fuori);
      a.position(tmp2);
      const d = Math.hypot(fuori[0] - tmp2[0], fuori[1] - tmp2[2]);
      if (d > 0.3) a.walkTo(fuori[0], fuori[1], { velocita: d > 1.2 ? PASSO * 1.3 : PASSO });
    }
  }

  function esplora() {
    const libero = puoMuovere();
    root.dataset.modo = libero ? 'esplora' : modo;
    const k = r.actor('kaelen');
    if (!libero || !k) {
      fermaKaelen();
      suggerimento.hidden = true;
      delete suggerimento.dataset.interazione;
      liberoPrima = false;
      return;
    }
    k.position(tmp);
    if (!liberoPrima) {
      // Si torna a camminare: la scia ricomincia da dove sono tutti adesso.
      liberoPrima = true;
      scia.length = 0;
      scia.push([tmp[0], tmp[2]]);
    }
    let dx = 0;
    let dz = 0;
    for (const a of premuti) { dx += DIREZIONI[a][0]; dz += DIREZIONI[a][1]; }
    const n = Math.hypot(dx, dz);
    if (n > 0) {
      limita(area, tmp[0] + (dx / n) * 0.6, tmp[2] + (dz / n) * 0.6, fuori);
      if (Math.hypot(fuori[0] - tmp[0], fuori[1] - tmp[2]) > 0.02) {
        k.walkTo(fuori[0], fuori[1], { velocita: PASSO });
        inMarcia = true;
      } else fermaKaelen();
    } else fermaKaelen();
    seguaci(tmp[0], tmp[2]);
    const p = interazioneVicina(area, tmp[0], tmp[2]);
    if (p && aperta(p.id)) {
      if (suggerimento.dataset.interazione !== p.id) {
        suggerimento.textContent = p.etichetta;
        suggerimento.dataset.interazione = p.id;
      }
      suggerimento.hidden = false;
    } else {
      suggerimento.hidden = true;
      delete suggerimento.dataset.interazione;
    }
  }

  function interagisci() {
    const id = suggerimento.hidden ? null : suggerimento.dataset.interazione;
    if (!id) return false;
    const p = area.interazioni.find((x) => x.id === id);
    fermaKaelen();
    premuti.clear();
    if (p?.guarda) r.actor('kaelen')?.face(p.guarda);
    suono('ui-conferma');
    ctx.bus.emit('world:interact', { id });
    return true;
  }

  async function pausa() {
    if (inPausa || modo === 'fine' || modo === 'battaglia') return;
    inPausa = true;
    premuti.clear();
    fermaKaelen();
    const v = await apriPausa(root, { ctx, partita });
    inPausa = false;
    if (chiusa) return;
    if (v === 'titolo') { chiusa = true; tornaAlTitolo(ctx).catch(errore); } else if (v === 'ricomincia') { chiusa = true; ricomincia(ctx).catch(errore); }
  }

  // ——— Tasti tenuti (il movimento) ———

  function suTasto(e) {
    ultimoTasto = e;
    const a = actionForKey(e.code);
    if (a && DIREZIONI[a]) premuti.add(a);
  }
  function suRilascio(e) {
    const a = actionForKey(e.code);
    if (a && DIREZIONI[a]) premuti.delete(a);
  }
  function suSfocatura() { premuti.clear(); }

  return {
    async enter(p, c) {
      ctx = c;
      r = ctx.render;
      params = p ?? {};
      area = datiArea(AREA);
      suggerimento = h('p', { class: 'pannello suggerimento', hidden: true, role: 'status' });
      avviso = h('p', { class: 'pannello avviso-salvato', hidden: true, role: 'status' });
      root = h('div', { class: 'scena scena-gioco', dataset: { modo: 'storia' } }, suggerimento, avviso);
      mount(ctx.ui, root);
      dialogo = createDialogue({
        root,
        bus: ctx.bus,
        settings: () => ctx.settings,
        onAdvance: () => avanza(),
        onChoose: (i) => {
          try { ctx.story.choose(i); } catch (err) { errore(err); return; }
          avanza();
        },
      });
      if (params.ritorno && ctx.partita) partita = ctx.partita;
      else {
        partita = creaPartita(params.resume ?? null);
        ctx.partita = partita;
      }
      await r.loadArea(AREA);
      if (ctx.story.loaded !== STORIA) await ctx.story.load(STORIA);
      ctx.story.provide('nove_minutes', () => Math.floor((ctx.partita?.minutiNove ?? 0) / 60000));
      ctx.story.provide('fragment_state', ([id]) => ctx.partita?.party.fragments[id] ?? 'missing');
      preparaAttori();
      if (!params.ritorno) await r.setCamera('esplorazione', { ms: 0 }).catch(errore);
      offs.push(
        ctx.bus.on('story:command', comando),
        ctx.bus.on('story:interact', () => queueMicrotask(avanza)),
        ctx.bus.on('story:end', () => { fine().catch(errore); }),
        ctx.bus.on('story:line', (l) => {
          // Il testo di un Frammento letto: va nel Cantario se lo si custodisce.
          if (typeof l.meta?.frammento === 'string') partita.testi[l.meta.frammento] = l.text;
        }),
      );
      window.addEventListener('keydown', suTasto, true);
      window.addEventListener('keyup', suRilascio, true);
      window.addEventListener('blur', suSfocatura);
      if (bot()) {
        globalThis.__SF_GIOCO__ = Object.freeze({
          /** Per i test: dove sta Kaelen e che cosa fa la scena (dichiarato nel resoconto). */
          posizione: () => { const k = r.actor('kaelen'); if (!k) return null; k.position(tmp); return { x: tmp[0], z: tmp[2] }; },
          modo: () => root?.dataset.modo ?? null,
          partita: () => (ctx.partita ? { fragments: { ...ctx.partita.party.fragments }, items: { ...ctx.partita.party.items }, cantario: ctx.partita.cantario.map((e) => ({ ...e })) } : null),
        });
      }
    },

    update(dt) {
      if (chiusa) return;
      if (!avviata) {
        avviata = true;
        avvia();
      }
      if (inPausa) return;
      orologio += dt * 1000;
      if (partita) scorriTempo(partita, dt * 1000);
      if (timers.length) {
        const pronti = timers.filter((x) => x.t <= orologio);
        if (pronti.length) {
          timers = timers.filter((x) => x.t > orologio);
          for (const x of pronti) x.resolve();
        }
      }
      if (!avviso.hidden && orologio >= avvisoFino) avviso.hidden = true;
      esplora();
    },

    onAction(action) {
      if (chiusa) return false;
      if (action === 'menu') { pausa().catch(errore); return true; }
      if (pannello) return pannello.handle(action);
      if (dialogo.state().open) return dialogo.handle(action, ultimoTasto);
      if (puoMuovere()) {
        if (DIREZIONI[action]) return true; // il movimento lo fanno i tasti tenuti (suTasto, suRilascio)
        if (action === 'conferma') return interagisci();
      }
      return false;
    },

    exit() {
      chiusa = true;
      for (const off of offs) off?.();
      offs.length = 0;
      window.removeEventListener('keydown', suTasto, true);
      window.removeEventListener('keyup', suRilascio, true);
      window.removeEventListener('blur', suSfocatura);
      for (const x of timers) x.resolve();
      timers = [];
      fermaKaelen();
      dialogo?.destroy();
      root?.remove();
      if (globalThis.__SF_GIOCO__) delete globalThis.__SF_GIOCO__;
    },
  };
}
