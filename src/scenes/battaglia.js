// Scena «battaglia» (CONTRATTI §5): uno scontro dal motore (src/combat) all'interfaccia
// (src/ui/battaglia.js), al renderer e all'audio.
//
//   Entrata:  scenes.go('battaglia', { encounterId, party, seed, riprova?, onEnd })
//             `riprova`: un punto di ripresa salvato (retryPoint del motore): lo scontro riparte da lì.
//   Uscita:   onEnd({ result: 'victory' | 'defeat', party: exportParty(state), testi, titolo? })
//             `testi`: il testo dei Frammenti caduti e decisi nello scontro (per il Cantario);
//             `titolo`: dopo una sconfitta il giocatore ha scelto «Torna al titolo».
//
// Il ciclo: se tocca a un eroe, il giocatore sceglie fra le azioni lecite di observe(); con il cursore
// sopra un'azione l'Ordito mostra observePreview(); altrimenti tocca al nemico. Gli eventi del motore
// si riproducono in coda, con tempi propri, ed escono sul bus come `combat:<tipo>`: renderer e audio
// li ascoltano da soli. L'interfaccia legge solo observe() e observePreview() (voce 1b-20).
//
// La storia: la scena trova la storia ferma su battle(id). Quando cade un Frammento (F1 in E1) dà
// l'esito «vittoria» a battle, legge il testo del Frammento e le due etichette, e risponde a
// fragment(id) con la scelta; poi la storia aspetta sequence(...) fino alla vittoria vera (copione,
// atto1.ink, nodo scontro.scheggia). Le battute di battaglia sono a-parte (batt_<id>.<occasione>),
// una volta sola per partita: un nuovo tentativo non le ripete (NARRATIVA §8.4).
//
// Riprova (voce 1b-18): dal punto di ripresa corrente (inizio dello scontro; in E1, del tempo in corso).
// La storia torna allo stato in cui aspettava battle(id), i Frammenti e la vita a quelli del punto.

import { h, mount, announce } from '../ui/dom.js';
import { createBattleUI, ETICHETTE } from '../ui/battaglia.js';
import { apriPausa } from '../ui/pausa.js';
import { createBattle, applyAction, runEnemyTurn, observe, observePreview, exportParty, retry, retryPoint, EV } from '../combat/index.js';
import { ENCOUNTERS } from '../data/combat/encounters.js';
import { ENEMIES } from '../data/combat/enemies.js';
import { FRAGMENTS } from '../data/combat/fragments.js';
import { HEROES } from '../data/combat/heroes.js';
import { scriviPartita, scorriTempo } from './partita.js';

/** Quanto resta sullo schermo ogni tipo d'evento prima del successivo (ms). */
const PAUSE = Object.freeze({
  [EV.ACTION]: 420, [EV.ENEMY_ACTION]: 480, [EV.DAMAGE]: 260, [EV.HEAL]: 260, [EV.ABSORB]: 260, [EV.KO]: 380,
  [EV.COUNTER]: 180, [EV.RESONANCE_REDUCED]: 260, [EV.INFRANTO]: 520, [EV.RESONANCE_RESTORED]: 260,
  [EV.SFIATO]: 700, [EV.INDUGIO]: 380, [EV.SPRONE]: 380, [EV.TELEGRAPH]: 320, [EV.FRAGMENT_FOUND]: 700,
  [EV.VAMPATA]: 600, [EV.POSTURE_CHANGE]: 250, [EV.COVER]: 300, [EV.ITEM_USED]: 300, [EV.HEAT_HELD]: 250,
  [EV.CADENZA]: 900,
});
const DURATA_BATTUTA = 2300;
const pulita = (a) => ({ type: a.type, ...(a.id != null && { id: a.id }), ...(a.target != null && { target: a.target }), ...(a.fragment != null && { fragment: a.fragment }) });
const bot = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('bot');
// Solo per i test (?bot=1&veloce=N): le pause fra gli eventi durano N volte meno. Il gioco non lo usa.
const VELOCE = (() => {
  if (!bot()) return 1;
  const n = Number(new URLSearchParams(location.search).get('veloce'));
  return Number.isFinite(n) && n >= 1 ? n : 1;
})();

export function createBattleScene() {
  let ctx = null;
  let p = null;
  let root = null;
  let ui = null;
  let partita = null;
  let enc = null;
  let state = null;
  let vista = null;
  let fase = 'ingresso';
  let snapStoria = null; // la storia ferma su battle(id): a questo stato torna «Riprova»
  let orologio = 0; // ms di scena, fermi in pausa
  let timers = [];
  let inPausa = false;
  let avviata = false;
  let chiusa = false;
  let nuoveVoci = new Set(); // voci del Lessico comparse per la prima volta in questo scontro
  let coda = []; // battute in attesa
  let battutaFino = 0;
  let battutaCorrente = null;
  let minutiAlPunto = 0;
  let testiDecisi = {};
  let tempoCorrente = null;
  let sconfittaAlle = 0;
  const misure = { riprove: [], sconfitte: 0, taciute: [] };
  const offs = [];
  let apertura = []; // gli eventi d'apertura del motore, riprodotti al primo update

  const attesa = (ms) => (ms <= 0 ? Promise.resolve() : new Promise((resolve) => { timers.push({ t: orologio + ms / VELOCE, resolve }); }));
  const segnaFase = (f) => { fase = f; if (root) root.dataset.fase = f; };
  const riduci = () => !!ctx?.settings?.reduceMotion;

  // ——— Nomi a schermo ———
  function nome(id) {
    if (!id) return '';
    if (HEROES[id]) return vista?.heroes.find((x) => x.id === id)?.name ?? HEROES[id].name;
    const n = /^e(\d+)$/.exec(id);
    const e = vista?.enemies.find((x) => x.id === id);
    if (!n || !enc) return e?.name ?? id;
    // Numerati per ondata, nell'ordine in cui entrano (gli id del motore sono progressivi: e1, e2…).
    const waves = ENCOUNTERS[enc].waves;
    let base = 0;
    for (const w of waves) {
      const k = Number(n[1]) - base - 1;
      if (k < w.enemies.length) {
        const nomeBase = e?.name ?? ENEMIES[w.enemies[k]]?.name ?? id;
        return w.enemies.length > 1 ? `${nomeBase} ${k + 1}` : nomeBase;
      }
      base += w.enemies.length;
    }
    return e?.name ?? id;
  }

  /** La riga del Lessico accanto al termine: alla sua prima comparsa nella partita, e per tutto questo scontro. */
  function lessico(id) {
    if (!partita) return false;
    if (!partita.lessico.has(id)) { partita.lessico.add(id); nuoveVoci.add(id); }
    return nuoveVoci.has(id);
  }

  // ——— Battute di battaglia (a-parte del copione) ———
  function battuta(occasione) {
    const chiave = `batt_${enc}.${occasione}`;
    if (!partita || partita.viste.has(chiave) || !ctx.story?.loaded) return;
    partita.viste.add(chiave);
    try {
      const { lines } = ctx.story.aside(chiave);
      coda.push(...lines.map((l) => ({ ...l, occasione })));
    } catch (err) {
      globalThis.console?.error?.(`[battaglia] ${err.message}`);
    }
  }

  /** Una battuta alla volta nella striscia, ognuna per il tempo di leggerla; poi la successiva. */
  function scorriBattute() {
    if (battutaCorrente && orologio < battutaFino) return;
    const b = coda.shift() ?? null;
    if (!b && !battutaCorrente) return;
    battutaCorrente = b;
    ui?.battuta(b);
    if (b) battutaFino = orologio + (DURATA_BATTUTA + b.text.length * 18) / VELOCE;
  }

  // ——— Salvataggio del punto di ripresa ———
  function salvaRipresa() {
    const punto = retryPoint(state, 'corrente');
    if (!punto || !partita) return;
    minutiAlPunto = partita.minutiNove;
    partita.riprova = { scontro: enc, checkpoint: partita.save.checkpoint, punto, storia: snapStoria };
    try { scriviPartita(ctx, partita); } catch (err) { globalThis.console?.error?.(`[battaglia] salvataggio: ${err.message}`); }
  }

  // ——— Scena nel diorama ———
  async function inScena(v, ms) {
    const r = ctx.render;
    const eroi = v.heroes.map((x) => x.id);
    await r.battle.enter({ zona: enc, eroi, nemici: v.enemies.map((e) => ({ id: e.id, sprite: e.defId })), ms }).catch((err) => globalThis.console?.error?.(`[battaglia] ${err.message}`));
    for (const id of eroi) {
      const a = r.actor(id);
      if (!a) continue;
      a.silhouette?.(false);
      const eroe = v.heroes.find((x) => x.id === id);
      a.play(eroe?.alive === false ? 'down' : 'idle').catch(() => {});
      a.face?.('e');
    }
  }

  // ——— Riproduzione degli eventi ———
  async function riproduci(eventi) {
    for (const ev of eventi) {
      if (chiusa) return;
      await evento(ev);
    }
  }

  async function evento(ev) {
    const t = ev.type;
    const r = ctx.render;
    if (t === EV.WAVE_START && ev.wave > 0) {
      const defs = ENCOUNTERS[enc].waves[ev.wave].enemies;
      tempoCorrente = ENCOUNTERS[enc].waves[ev.wave].tempo ?? null;
      const eroi = ev.heroes.map((id) => (id === 'nove' && !r.actor('nove') ? { id, sprite: id, fuoriScena: true } : id));
      ctx.bus.emit(`combat:${t}`, ev);
      await r.battle.add({ eroi, nemici: ev.enemies.map((id, i) => ({ id, sprite: defs[i] })) }).catch((err) => globalThis.console?.error?.(`[battaglia] ${err.message}`));
      ui.aggiorna(observe(state));
      if (tempoCorrente === 2) battuta('t2_ingresso');
      if (tempoCorrente === 4) battuta('t4_ingresso');
      await attesa(300);
      return;
    }
    if (t === EV.ENTRANCE) {
      // NOVE cade dal campanile: l'attore nasce nella sua casella e il renderer lo fa cadere (combat:entrance).
      if (!r.actor(ev.heroId)) {
        const z = r.battle.zona?.();
        const [x, zz] = z?.eroi?.[2] ?? [-4.5, 1.2];
        try { r.spawnActor(ev.heroId, ev.heroId, { x, z: zz, facing: 'e' }); } catch (err) { globalThis.console?.error?.(`[battaglia] ${err.message}`); }
      }
      ctx.bus.emit(`combat:${t}`, ev);
      if (partita && !partita.flags.noveInGioco) { partita.flags.noveInGioco = true; partita.minutiNove = 0; }
      battuta('t3_caduta');
      battuta('t3_ingresso');
      await attesa(1300);
      return;
    }
    ctx.bus.emit(`combat:${t}`, ev);
    switch (t) {
      case EV.ACTION:
        ui.racconta(`${nome(ev.unitId)} · ${ev.name}`);
        if (ev.unitId === 'nove' && tempoCorrente === 4 && vista?.enemies.some((e) => e.infranto)) battuta('t4_scarica');
        break;
      case EV.ENEMY_ACTION:
        ui.racconta(`${nome(ev.unitId)} · ${ev.name}`);
        ui.ritocca(ev.unitId, { telegraph: null });
        break;
      case EV.TELEGRAPH:
        ui.ritocca(ev.unitId, { telegraph: { abilityId: ev.abilityId, name: ev.name } });
        ui.annuncia(`${nome(ev.unitId)}: ${ev.name}`);
        if (tempoCorrente === 1) battuta('t1_annuncio');
        break;
      case EV.DAMAGE:
        ui.numero(ev.targetId, String(ev.amount), ev.amount === 0 ? 'rimbalzo' : ev.crit ? 'danno forte' : 'danno');
        ui.ritocca(ev.targetId, { dHp: -ev.amount });
        if (ev.amount === 0 && tempoCorrente === 4 && !ev.scripted) battuta('t4_rimbalzo');
        break;
      case EV.HEAL:
      case EV.ABSORB:
        ui.numero(ev.targetId, `+${ev.amount}`, 'cura');
        ui.ritocca(ev.targetId, { dHp: ev.amount });
        break;
      case EV.VAMPATA:
        ui.numero(ev.heroId, `+${ev.cura}`, 'cura');
        ui.ritocca(ev.heroId, { dHp: ev.cura });
        break;
      case EV.KO:
        if (ev.side === 'hero') ui.ritocca(ev.unitId, { alive: false });
        ui.annuncia(nome(ev.unitId));
        break;
      case EV.COUNTER:
        if (tempoCorrente === 1) battuta('t1_contrattacco');
        break;
      case EV.RESONANCE_REDUCED:
        ui.ritocca(ev.targetId, { shield: ev.shield });
        battuta('t4_crepa');
        break;
      case EV.INFRANTO:
        ui.ritocca(ev.targetId, { infranto: true, shield: 0, telegraph: null });
        ui.annuncia(`${nome(ev.targetId)}: Infranto`);
        break;
      case EV.RESONANCE_RESTORED:
        ui.ritocca(ev.targetId, { infranto: false, shield: ev.shield });
        break;
      case EV.HEAT_CHANGE:
        ui.ritocca(ev.unitId, { heat: ev.heat });
        break;
      case EV.OVERHEAT:
        ui.ritocca(ev.unitId, { overheated: true });
        if (tempoCorrente === 3) battuta('t3_calore');
        break;
      case EV.SFIATO:
        ui.ritocca(ev.unitId, { heat: 0, overheated: false });
        if (tempoCorrente === 3) battuta('t3_sfiato');
        break;
      case EV.SPRONE:
        if (ev.targetId === 'nove' && tempoCorrente === 4) battuta('t4_sprone');
        break;
      case EV.POSTURE_CHANGE:
        ui.ritocca(ev.unitId, { posture: ev.posture });
        break;
      case EV.RETRY_POINT:
        salvaRipresa();
        break;
      case EV.FRAGMENT_FOUND:
        ui.annuncia(FRAGMENTS[ev.fragment]?.title ?? '');
        break;
      default:
        break;
    }
    await attesa(PAUSE[t] ?? 0);
  }

  // ——— Il ciclo ———
  async function prosegui() {
    while (!chiusa) {
      vista = observe(state);
      ui.aggiorna(vista);
      if (vista.over) return esito();
      if (vista.decisione) { await decisione(); continue; }
      if (vista.actorSide === 'hero') return turnoEroe();
      segnaFase('nemico');
      await attesa(360);
      if (chiusa) return;
      const r = runEnemyTurn(state);
      state = r.state;
      await riproduci(r.events);
    }
  }

  function turnoEroe() {
    const eroe = vista.heroes.find((x) => x.id === vista.actorId);
    const azioni = vista.legalActions.map((a) => (a.type === 'embed' ? { ...a, titolo: FRAGMENTS[a.fragment]?.title } : a));
    // NOVE al La, senza nessuno che gli regga il calore: l'unica azione è lo Sfiato (I.05).
    if (eroe.id === 'nove' && tempoCorrente === 3 && azioni.length === 1 && azioni[0].id === 'n_vent') battuta('t3_copertura');
    segnaFase('comando');
    announce(`${ETICHETTE.turnoDi} ${eroe.name}`);
    if (misure.attesaPrimoComando) {
      misure.riprove.push(Math.round(performance.now() - misure.attesaPrimoComando));
      misure.attesaPrimoComando = 0;
    }
    ui.apriComandi(eroe, azioni);
  }

  function anteprima(azione, info = {}) {
    if (!azione || fase !== 'comando') { ui.anteprima(null); return; }
    try {
      const pv = observePreview(state, pulita(azione));
      ui.anteprima(vista.tempo === 1 ? null : pv.after);
    } catch (err) {
      ui.anteprima(null);
      globalThis.console?.error?.(`[battaglia] anteprima: ${err.message}`);
    }
    // I.04: il cursore su Indugio, con la Sordina che carica.
    if (info.cursore === 'l_indugio' && tempoCorrente === 2 && vista.enemies.some((e) => e.telegraph)) battuta('t2_indugio');
  }

  async function agisci(azione) {
    if (fase !== 'comando') return;
    segnaFase('eventi');
    let r;
    try {
      r = applyAction(state, pulita(azione));
    } catch (err) {
      globalThis.console?.error?.(`[battaglia] ${err.message}`);
      return prosegui();
    }
    state = r.state;
    await riproduci(r.events);
    return prosegui();
  }

  /** Il Frammento caduto dentro lo scontro (I.07): testo, poi la scelta; la storia riceve gli esiti. */
  async function decisione() {
    const d = vista.decisione;
    segnaFase('decisione');
    ui.chiudiComandi();
    let testo = null;
    let etichette = null;
    try {
      if (ctx.story?.loaded && ctx.story.pending()?.name === 'battle') ctx.story.resolve('vittoria');
      for (let i = 0; i < 8 && ctx.story?.loaded && !etichette; i++) {
        const r = ctx.story.next();
        for (const l of r.lines) if (l.meta?.frammento === d.fragment) testo = l.text;
        if (r.waiting?.name === 'fragment' && r.waiting.args[0] === d.fragment) etichette = r.waiting.labels ?? {};
        else if (r.waiting || r.done) break;
      }
    } catch (err) {
      globalThis.console?.error?.(`[battaglia] storia: ${err.message}`);
    }
    etichette ??= {};
    const azInc = vista.legalActions.find((a) => a.type === 'decisione' && a.id === 'incastona');
    const azCus = vista.legalActions.find((a) => a.type === 'decisione' && a.id === 'custodisci');
    // Il copione nomina Kaelen, come il campione (NARRATIVA I.07): il nome è quello di chi ha causato
    // l'Infranto, e per Lyra il pronome cambia («La rimette in forze ora»).
    const incastona = (etichette.incastona ?? azInc.name)
      .replace('Kaelen', d.heroName)
      .replace('Lo rimette', d.heroId === 'lyra' ? 'La rimette' : 'Lo rimette');
    const custodisci = etichette.custodisci ?? `${azCus.name}: ${d.notionText}`;
    const chiaveVista = `frammento:${d.fragment}`;
    const prima = !partita?.viste.has(chiaveVista);
    partita?.viste.add(chiaveVista);
    const scelta = await ui.sceltaFrammento({
      titolo: d.title,
      testo,
      conAvanti: prima,
      opzioni: [
        { id: 'incastona', testo: incastona, onFocus: () => { ui.rivela(null); ui.anteprima(observePreview(state, pulita(azInc)).after); } },
        { id: 'custodisci', testo: custodisci, onFocus: () => { const pv = observePreview(state, pulita(azCus)); ui.rivela(pv.rivela); ui.anteprima(pv.after); } },
      ],
      alleScelte: () => battuta('f1_scelta'),
    });
    const esito = scelta.id === 'incastona' ? d.heroId : 'kept';
    // Le battute sulla scelta (I.07) non sopravvivono alla scelta: quelle non ancora dette si tacciono.
    const taciute = coda.filter((b) => b.occasione === 'f1_scelta');
    if (taciute.length) {
      coda = coda.filter((b) => b.occasione !== 'f1_scelta');
      misure.taciute.push(...taciute.map((b) => b.text));
    }
    if (scelta.id === 'incastona') await ui.brucia(scelta.testoEl, { subito: riduci() });
    ui.rivela(null);
    ui.anteprima(null);
    ui.chiudiFrammento();
    testiDecisi[d.fragment] = testo;
    try {
      if (ctx.story?.loaded && ctx.story.pending()?.name === 'fragment') {
        ctx.story.setFragment(d.fragment, esito);
        ctx.story.resolve(esito);
        ctx.story.next(); // la storia passa ad aspettare la fine dello scontro (sequence)
      }
    } catch (err) {
      globalThis.console?.error?.(`[battaglia] storia: ${err.message}`);
    }
    segnaFase('eventi');
    const r = applyAction(state, pulita(scelta.id === 'incastona' ? azInc : azCus));
    state = r.state;
    await riproduci(r.events);
  }

  async function esito() {
    ui.chiudiComandi();
    if (vista.over === 'victory') {
      segnaFase('vittoria');
      try {
        if (ctx.story?.loaded && ctx.story.pending()?.name === 'sequence') ctx.story.resolve('fatto');
      } catch (err) {
        globalThis.console?.error?.(`[battaglia] storia: ${err.message}`);
      }
      if (partita) partita.riprova = null;
      await attesa(1000);
      // Le battute già in fila si finiscono di dire prima di lasciare lo scontro (al più otto secondi).
      for (let i = 0; i < 16 && (coda.length || battutaCorrente); i++) await attesa(500);
      chiusa = true;
      await ctx.render.battle.exit({ ms: riduci() ? 0 : 900 }).catch(() => {});
      p.onEnd?.({ result: 'victory', party: exportParty(state), testi: { ...testiDecisi } });
      return;
    }
    segnaFase('sconfitta');
    misure.sconfitte += 1;
    sconfittaAlle = performance.now();
    announce(ETICHETTE.caduto);
    await attesa(700);
    const scelta = await ui.sconfitta();
    if (scelta === 'riprova') return riprova();
    chiusa = true;
    p.onEnd?.({ result: 'defeat', party: exportParty(state), titolo: true });
  }

  /** «Riprova»: dal punto di ripresa corrente, con la storia ferma di nuovo su battle(id). */
  async function riprova() {
    segnaFase('ripresa');
    misure.attesaPrimoComando = sconfittaAlle || performance.now();
    const punto = retryPoint(state, 'corrente');
    state = retry(punto);
    if (partita) partita.minutiNove = minutiAlPunto;
    testiDecisi = {};
    if (snapStoria && ctx.story?.loaded) {
      try {
        ctx.story.restore(snapStoria);
        ctx.story.next(); // la regia del passo si ripete; il comando in attesa resta battle(id)
      } catch (err) {
        globalThis.console?.error?.(`[battaglia] storia: ${err.message}`);
      }
    }
    vista = observe(state);
    tempoCorrente = vista.tempo;
    ui.aggiorna(vista);
    await inScena(vista, riduci() ? 0 : 500);
    return prosegui();
  }

  async function pausa() {
    // Non mentre si entra, si riprende o si esce dallo scontro.
    if (inPausa || !partita || ['ingresso', 'ripresa', 'vittoria'].includes(fase)) return;
    inPausa = true;
    const v = await apriPausa(root, { ctx, partita });
    inPausa = false;
    if (v === 'titolo' || v === 'ricomincia') {
      chiusa = true;
      p.onEnd?.({ result: 'abbandono', party: exportParty(state), titolo: v === 'titolo', ricomincia: v === 'ricomincia' });
    }
  }

  async function avvia(apertura) {
    try {
      segnaFase('eventi');
      await riproduci(apertura);
      await prosegui();
    } catch (err) {
      globalThis.console?.error?.(`[battaglia] ${err.stack ?? err.message}`);
    }
  }

  return {
    async enter(params, c) {
      ctx = c;
      p = params;
      enc = params.encounterId;
      partita = ctx.partita ?? null;
      root = h('div', { class: 'scena scena-battaglia', dataset: { fase: 'ingresso', scontro: enc } });
      mount(ctx.ui, root);
      ui = createBattleUI({
        root,
        nome,
        lessico,
        onFocus: (a, info) => anteprima(a, info),
        onScegli: (a) => { agisci(a).catch((err) => globalThis.console?.error?.(`[battaglia] ${err.stack ?? err.message}`)); },
        suono: (id) => ctx.bus.emit('sfx', { id }),
      });
      if (ctx.story?.loaded && ctx.story.pending()?.name === 'battle') snapStoria = ctx.story.snapshot();
      if (params.riprova) {
        state = retry(params.riprova);
        minutiAlPunto = partita?.minutiNove ?? 0;
      } else {
        state = createBattle(enc, params.party ?? {}, params.seed ?? 1);
        apertura = state.openingEvents;
      }
      vista = observe(state);
      tempoCorrente = vista.tempo;
      ui.aggiorna(vista);
      await inScena(vista, riduci() ? 0 : 900);
      if (bot()) {
        globalThis.__SF_BATTAGLIA__ = Object.freeze({
          /** La vista del giocatore (observe), dichiarata per i test: è ciò che l'interfaccia disegna. */
          vista: () => (vista ? JSON.parse(JSON.stringify(vista)) : null),
          fase: () => fase,
          misure: () => ({ ...misure, riprove: [...misure.riprove], taciute: [...misure.taciute] }),
        });
      }
    },

    update(dt) {
      if (!avviata) {
        avviata = true;
        avvia(apertura);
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
      scorriBattute();
    },

    onAction(action) {
      if (action === 'menu') { pausa(); return true; }
      return ui?.handle(action) ?? false;
    },

    exit() {
      chiusa = true;
      for (const off of offs) off?.();
      for (const x of timers) x.resolve();
      timers = [];
      ui?.destroy();
      root?.remove();
      if (globalThis.__SF_BATTAGLIA__) delete globalThis.__SF_BATTAGLIA__;
    },
  };
}
